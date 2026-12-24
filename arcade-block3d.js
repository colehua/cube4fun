/* Cube4Fun Block World
 * A small 3D engine for the arcade: flat faces with light, a camera, block people with cube heads, arenas with a crowd.
 * A game keeps its own flat numbers (x to the right, y down); this file shows them as a real place seen from above.
 *   const S = Block3D(ctx, W, H, { pitch, room }); S.begin(); S.still('floor', fn); S.add(x, y, z, fn); S.person({...}); S.end(); S.ground(point)
 */
(function (global) {
    'use strict';
    if (typeof document === 'undefined' || global.Block3D) return;
    const TAU = Math.PI * 2, NEAR = 14, CUBE = ['#ef4444', '#f97316', '#22c55e', '#2563eb', '#f8fafc', '#facc15'], LIGHT = [-0.35, 0.42, 0.84], LN = Math.hypot(...LIGHT);
    const HUES = [['#facc15', '#3b82f6', '#22c55e', '#f97316', '#f8fafc', '#ef4444'], ['#ef4444', '#fb923c', '#fde047', '#f8fafc', '#38bdf8', '#a855f7'], ['#38bdf8', '#a855f7', '#ec4899', '#f8fafc', '#4ade80', '#fde047'], ['#4ade80', '#14b8a6', '#22d3ee', '#fde047', '#f472b6', '#f8fafc'], ['#f472b6', '#fb7185', '#fde047', '#a78bfa', '#60a5fa', '#f8fafc']];
    let owner = null; const shades = Object.create(null), balls = Object.create(null), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
    const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
    function lit(col, m) { const q = Math.round(m * 20) / 20, key = col + q; if (shades[key]) return shades[key]; let h = String(col).slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); if (col[0] !== '#' || !Number.isFinite(n)) return col; const f = (v) => Math.round(q <= 1 ? v * q : v + (255 - v) * (q - 1)); return (shades[key] = `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`); }
    function ballPic(col) { if (balls[col]) return balls[col]; const c = newCanvas(96, 96), g = c.getContext('2d'), r = g && g.createRadialGradient ? g.createRadialGradient(36, 30, 4, 48, 48, 47) : null; if (r && r.addColorStop) { r.addColorStop(0, lit(col, 1.55)); r.addColorStop(0.35, lit(col, 1.1)); r.addColorStop(0.75, lit(col, 0.85)); r.addColorStop(1, lit(col, 0.55)); g.fillStyle = r; g.beginPath(); g.arc(48, 48, 47, 0, TAU); g.fill(); } return (balls[col] = c); }
    const dice = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const inFace = (p, u, v) => [0, 1, 2].map((k) => (p[0][k] * (1 - u) + p[1][k] * u) * (1 - v) + (p[3][k] * (1 - u) + p[2][k] * u) * v);
    const patch = (p, u0, v0, u1, v1) => [inFace(p, u0, v0), inFace(p, u1, v0), inFace(p, u1, v1), inFace(p, u0, v1)];
    const disc = (x, y, z, r, n = 40, ry = r) => { const p = []; for (let i = 0; i < n; i++) p.push([x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * ry, z]); return p; };
    const flat = (x0, y0, x1, y1, z) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];

    global.Block3D = function Block3D(main, W, H, o = {}) {
        let ctx = main, clock = 0, last = 0, queue = [], shown = [], stills = Object.create(null), api = null;
        const cam = { x: o.x === undefined ? W / 2 : o.x, y: o.y === undefined ? H / 2 : o.y, z: o.z || 0, yaw: 0, pitch: o.pitch || 0.92, F: o.F || W * 0.95, cx: W / 2, cy: o.cy || H * 0.52, dist: o.dist || 700, R: [1, 0, 0], U: [0, 0, 1], D: [0, -1, 0], ex: 0, ey: 0, ez: 0 };
        function aim() { const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); cam.D = [s * cp, -c * cp, -sp]; cam.R = [c, s, 0]; cam.U = [s * sp, -c * sp, cp]; cam.ex = cam.x - cam.D[0] * cam.dist; cam.ey = cam.y - cam.D[1] * cam.dist; cam.ez = cam.z - cam.D[2] * cam.dist; }
        const see = (x, y, z) => { const a = x - cam.ex, b = y - cam.ey, c = z - cam.ez; return [a * cam.R[0] + b * cam.R[1], a * cam.U[0] + b * cam.U[1] + c * cam.U[2], a * cam.D[0] + b * cam.D[1] + c * cam.D[2]]; };
        const spot = (x, y, z = 0) => { const v = see(x, y, z); if (v[2] < NEAR) return null; const s = cam.F / v[2]; return { x: cam.cx + v[0] * s, y: cam.cy - v[1] * s, s, d: v[2] }; };
        // The camera moves back until the whole field [x0, y0, x1, y1] is in the picture
        function fit(x0, y0, x1, y1, room = 12, top = 40) { cam.x = (x0 + x1) / 2; cam.y = (y0 + y1) / 2; for (let d = 260; d < 2400; d += 10) { cam.dist = d; aim(); const c = [[x0, y0, 0], [x1, y0, 0], [x0, y1, 0], [x1, y1, 0]].map((p) => spot(...p)); if (c.some((p) => !p)) continue; const lo = Math.min(...c.map((p) => p.y)), hi = Math.max(...c.map((p) => p.y)); if (c.every((p) => p.x > room && p.x < W - room) && hi - lo < H - room - top) { cam.cy += (top + (H - room - top - (hi - lo)) / 2) - lo; break; } } stills = Object.create(null); }
        // The place on the floor under a point of the picture
        function ground(pt) { const a = (pt.x - cam.cx) / cam.F, b = (cam.cy - pt.y) / cam.F, d = [0, 1, 2].map((k) => cam.D[k] + cam.R[k] * a + cam.U[k] * b); if (d[2] > -0.02) return { x: pt.x, y: 0 }; const t = -cam.ez / d[2]; return { x: cam.ex + d[0] * t, y: cam.ey + d[1] * t }; }
        function trace(pts) {
            const v = pts.map((p) => see(p[0], p[1], p[2])), n = v.length; let first = true; const put = (q) => { const s = cam.F / q[2], x = cam.cx + q[0] * s, y = cam.cy - q[1] * s; if (first) { ctx.moveTo(x, y); first = false; } else ctx.lineTo(x, y); };
            for (let i = 0; i < n; i++) { const a = v[i], b = v[(i + 1) % n], ia = a[2] >= NEAR, ib = b[2] >= NEAR; if (ia) put(a); if (ia !== ib) { const t = (NEAR - a[2]) / (b[2] - a[2]); put([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]); } } if (!first) ctx.closePath();
        }
        function face(pts, fill, edge, lw = 0.7) { ctx.beginPath(); trace(pts); ctx.fillStyle = fill; ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = lw; ctx.stroke(); } }
        function many(list, fill) { if (!list.length) return; ctx.beginPath(); for (const p of list) trace(p); ctx.fillStyle = fill; ctx.fill(); }
        function band(x, y, z, r0, r1, col, k = 1, n = 48) { ctx.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1.05) / n * TAU, q = (r, t) => [x + Math.cos(t) * r, y + Math.sin(t) * r * k, z]; trace([q(r0, a), q(r1, a), q(r1, b), q(r0, b)]); } ctx.fillStyle = col; ctx.fill(); }
        function line(x0, y0, x1, y1, w, col, z = 0.6) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2; face([[x0 + nx, y0 + ny, z], [x1 + nx, y1 + ny, z], [x1 - nx, y1 - ny, z], [x0 - nx, y0 - ny, z]], col); }
        function block(c, A, B, C, col, deco) {
            const ax = [A, B, C], corner = (i, j, k) => [c[0] + A[0] * i + B[0] * j + C[0] * k, c[1] + A[1] * i + B[1] * j + C[1] * k, c[2] + A[2] * i + B[2] * j + C[2] * k];
            for (let f = 0; f < 6; f++) {
                const n = ax[f >> 1], s = f & 1 ? -1 : 1, m = [c[0] + n[0] * s, c[1] + n[1] * s, c[2] + n[2] * s]; if ((cam.ex - m[0]) * n[0] * s + (cam.ey - m[1]) * n[1] * s + (cam.ez - m[2]) * n[2] * s <= 0) continue;
                const l = Math.hypot(...n) || 1, br = 0.80 + 0.26 * (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * s / l / LN, p = f < 2 ? [corner(s, -1, -1), corner(s, 1, -1), corner(s, 1, 1), corner(s, -1, 1)] : f < 4 ? [corner(-1, s, -1), corner(1, s, -1), corner(1, s, 1), corner(-1, s, 1)] : [corner(-1, -1, s), corner(1, -1, s), corner(1, 1, s), corner(-1, 1, s)], fill = lit(Array.isArray(col) ? col[f] : col, br);
                face(p, fill, fill); if (deco) deco(f, br, p);
            }
        }
        const box = (x, y, z, hx, hy, hz, col, deco, turn = 0) => { const c = Math.cos(turn), s = Math.sin(turn); block([x, y, z + hz], [c * hx, s * hx, 0], [-s * hy, c * hy, 0], [0, 0, hz], col, deco); };
        const stickers = (cols, seed = 0, n = 3) => (f, br, p) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const g = 0.10 / n; face(patch(p, i / n + g, j / n + g, (i + 1) / n - g, (j + 1) / n - g), lit(cols[(i * 5 + j * 3 + f * 7 + seed * 11 + ((i * j + f + seed) % 3)) % cols.length], br)); } };
        function ball(x, y, z, r, col, k = 1) { const p = spot(x, y, z); if (!p) return; const q = r * p.s; if (q < 0.4 || q > 900) return; ctx.drawImage(ballPic(col), p.x - q, p.y - q * k, q * 2, q * 2 * k); }
        function cone(x, y, z, r, h, col, n = 10) { const top = [x, y, z + h]; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, nx = Math.cos(m), ny = Math.sin(m); if ((cam.ex - x - nx * r * 0.6) * nx + (cam.ey - y - ny * r * 0.6) * ny + (cam.ez - z - h * 0.4) * (r / h) < 0) continue; const f = lit(col, 0.84 + 0.2 * (nx * LIGHT[0] + ny * LIGHT[1])); face([[x + Math.cos(a) * r, y + Math.sin(a) * r, z], [x + Math.cos(b) * r, y + Math.sin(b) * r, z], top], f, f); } }
        function pipe(x, y, z, r0, r1, h, col, n = 10) { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, m = (a + b) / 2, nx = Math.cos(m), ny = Math.sin(m); if ((cam.ex - x - nx * r0) * nx + (cam.ey - y - ny * r0) * ny < 0) continue; const f = lit(col, 0.84 + 0.2 * (nx * LIGHT[0] + ny * LIGHT[1])); face([[x + Math.cos(a) * r0, y + Math.sin(a) * r0, z], [x + Math.cos(b) * r0, y + Math.sin(b) * r0, z], [x + Math.cos(b) * r1, y + Math.sin(b) * r1, z + h], [x + Math.cos(a) * r1, y + Math.sin(a) * r1, z + h]], f, f); } if (cam.ez > z + h) { const f = lit(col, 1.02); face(disc(x, y, z + h, r1, n + 6), f, f); } }
        const shadow = (x, y, z, r, a = 0.30) => face(disc(x, y, z + 0.4, r, 14), `rgba(8,12,26,${a})`);
        // small random marks on a floor: sand, dust, grass
        function specks(x0, y0, x1, y1, n, cols, size, seed = 7, inside = null) { const r = dice(seed), sets = cols.map(() => []); for (let i = 0; i < n; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), s = size * (0.4 + r()); if (inside && !inside(x, y)) continue; sets[Math.floor(r() * cols.length)].push([[x - s, y, 0.3], [x, y - s * 0.5, 0.3], [x + s, y, 0.3], [x, y + s * 0.5, 0.3]]); } sets.forEach((l, i) => many(l, cols[i])); }
        function planks(x0, y0, x1, y1, wide, cols, seed = 3) { const r = dice(seed); for (let y = y0, i = 0; y < y1; y += wide, i++) { face(flat(x0, y, x1, Math.min(y1, y + wide), 0.2), cols[i % cols.length], cols[i % cols.length]); const l = []; for (let x = x0 + r() * 90; x < x1; x += 90 + r() * 80) l.push(flat(x, y, x + 1.4, Math.min(y1, y + wide), 0.4)); for (let k = 0; k < 7; k++) { const x = x0 + r() * (x1 - x0), q = y + 2 + r() * (wide - 4); l.push(flat(x, q, Math.min(x1, x + 30 + r() * 60), q + 0.7, 0.4)); } l.push(flat(x0, y, x1, y + 0.9, 0.4)); many(l, 'rgba(30,14,4,0.22)'); } }
        // rows of cube people who watch; side: 'n', 's', 'w', 'e' or an oval { rx, ry }
        function crowd(list, seed = 1) { const r = dice(seed); const l = list.map((q) => ({ ...q, i: Math.floor(r() * 99), d: see(q.x, q.y, q.z)[2] })).sort((a, b) => b.d - a.d); for (const q of l) { const s = q.s || 1, c = ['#2f7de1', '#d63c3c', '#20a464', '#8a4fd8', '#f08a24', '#e2539b', '#f4f4f6', '#f2c230'][q.i % 8]; box(q.x, q.y, q.z, 7 * s, 5 * s, 8 * s, c); box(q.x, q.y, q.z + 16 * s, 6.2 * s, 6.2 * s, 6.2 * s, '#14161d', stickers(HUES[q.i % 5], q.i, 2)); } }
        function row(x0, y0, x1, y1, z, n, s) { const l = []; for (let i = 0; i < n; i++) l.push({ x: x0 + (x1 - x0) * (i + 0.5) / n, y: y0 + (y1 - y0) * (i + 0.5) / n, z, s }); return l; }

        // ---- a block person. a: { x, y, z, shirt, pants, look, me, size, hat, pose, hold, off, belt, bare, hurt, name, hp, col, face }
        const moves = new WeakMap();
        function person(a, key) {
            const id = key || a; let m = moves.get(id); if (!m) moves.set(id, m = { x: a.x, y: a.y, face: a.face === undefined ? Math.PI / 2 : a.face, walk: 0, speed: 0, at: clock });
            const dx = a.x - m.x, dy = a.y - m.y, far = Math.hypot(dx, dy); if (clock !== m.at) { m.speed = m.speed * 0.75 + Math.min(12, far) * 0.25; if (far > 0.35 && far < 40 && a.face === undefined) m.want = Math.atan2(dy, dx); m.at = clock; m.x = a.x; m.y = a.y; } if (a.face !== undefined) m.want = a.face;
            if (m.want !== undefined) { let t = m.want - m.face; while (t > Math.PI) t -= TAU; while (t < -Math.PI) t += TAU; m.face += t * (a.face === undefined ? 0.22 : 0.4); } m.walk += m.speed * 0.10;
            const z = a.z || 0; if (!a.noShadow) add(a.x, a.y, -60, () => shadow(a.x, a.y, a.floor || 0, 13 * (a.size || 1), 0.34), true); add(a.x, a.y, z + 20, () => body(a, m, z)); const p = spot(a.x, a.y, z + (a.tall || 58) * (a.size || 1)); if (p) shown.push([a, p]);
        }
        function body(a, m, z) {
            const k = a.size || 1, w = a.wide || 1, lie = a.pose === 'lie', Fw = [Math.cos(m.face), Math.sin(m.face), 0], R = [-Fw[1], Fw[0], 0], U = [0, 0, 1], go = Math.min(1, m.speed / 2), sw = Math.sin(m.walk) * go, skin = a.skin || '#ffd9a8', shirt = a.shirt || '#2f7de1', pants = a.pants || '#274690', bend = lie ? 0 : a.lean || 0;
            const up = lie ? [-Fw[0] * 0.99, -Fw[1] * 0.99, 0.12] : [Fw[0] * bend, Fw[1] * bend, Math.sqrt(1 - bend * bend)], fo = lie ? U : [Fw[0] * up[2], Fw[1] * up[2], -bend], z0 = lie ? z + 5 * k : z;
            const at = (r, f, u) => [0, 1, 2].map((i) => [a.x, a.y, z0][i] + (R[i] * r * w + fo[i] * f + up[i] * u) * k), mul = (d, h) => [d[0] * h * k, d[1] * h * k, d[2] * h * k], parts = [];
            const limb = (r, u, len, hr, hf, ang, col, end, extra) => { const c = Math.cos(ang), s = Math.sin(ang), dn = [0, 1, 2].map((i) => fo[i] * s - up[i] * c), fd = [0, 1, 2].map((i) => fo[i] * c + up[i] * s), q = at(r, 0, u), to = (t) => [0, 1, 2].map((i) => q[i] + dn[i] * t * k); parts.push([to(len / 2), () => { block(to(len / 2), mul(R, hr * w), mul(fd, hf), mul(dn, len / 2), col); if (end) block(to(len - 1.6), mul(R, hr * w + 0.3), mul(fd, hf + 0.3 + (end[1] || 0)), mul(dn, 1.9 + (end[2] || 0)), end[0]); if (extra) extra(to(len), dn, fd); }]); };
            const pose = a.pose || '', wave = Math.sin(clock * 9 + (a.look || 0)), armR = pose === 'punch' ? 1.6 : pose === 'throw' ? 2.7 : pose === 'swing' ? 1.1 + (a.swing || 0) * 1.6 : pose === 'guard' ? 1.35 : pose === 'cheer' ? 2.6 + wave * 0.4 : pose === 'hold' ? 1.25 : pose === 'push' ? 1.5 : -sw * 0.9, armL = pose === 'guard' || pose === 'push' ? 1.45 : pose === 'cheer' ? 2.6 - wave * 0.4 : pose === 'hold' ? 1.25 : pose === 'jab' ? 1.6 : sw * 0.9;
            const bare = a.bare, sleeve = bare ? skin : shirt, glove = a.gloves; limb(4, 16, 16, 3.7, 3.7, sw * 0.85 + (a.stance || 0), bare ? skin : pants, [a.shoes || '#20242e', 1.2]); limb(-4, 16, 16, 3.7, 3.7, -sw * 0.85 - (a.stance || 0), bare ? skin : pants, [a.shoes || '#20242e', 1.2]);
            const mid = at(0, 0, 24); parts.push([mid, () => { block(mid, mul(R, 8 * w), mul(fo, 4 * (a.deep || 1)), mul(up, 8), bare ? skin : shirt, (f, br, p) => { if (a.belt && f < 4) face(patch(p, 0, 0, 1, 0.30), lit(a.belt, br)); else if (f < 4) face(patch(p, 0, 0, 1, 0.10), lit('#1b1f2a', br)); if (f === 2 && a.badge !== false && !bare) { face(patch(p, 0.30, 0.34, 0.70, 0.80), lit('#111827', br)); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) face(patch(p, 0.33 + i * 0.18, 0.38 + j * 0.21, 0.49 + i * 0.18, 0.56 + j * 0.21), lit(CUBE[(i + j * 2 + (a.look || 0)) % 6], br)); } if (bare && f === 2) { many([patch(p, 0.12, 0.55, 0.46, 0.60), patch(p, 0.54, 0.55, 0.88, 0.60)], 'rgba(120,60,30,0.35)'); } if (a.armor && f < 4) { face(patch(p, 0.08, 0.32, 0.92, 0.94), lit(a.armor, br * 1.05), lit(a.armor, br * 0.7)); face(patch(p, 0.46, 0.32, 0.54, 0.94), lit(a.armor, br * 1.3)); } }); if (a.belly) { block(at(0, 4, 24), mul(R, 7 * w), mul(fo, 5 * (a.deep || 1)), mul(up, 5.4), skin, (f, br, p) => { if (f === 2) face(patch(p, 0.46, 0.34, 0.54, 0.5), lit(skin, br * 0.7)); }); }
                if (a.belt) block(at(0, 4.4 * (a.deep || 1), 14.5), mul(R, 2.6), mul(fo, 0.8), mul(up, 4.5), a.belt); }]);
            const hand = glove ? [glove, 1.5, 1.2] : [skin, 0]; limb(10.6, 31, 15, 2.6, 3, armR, sleeve, hand, a.hold ? (tip, dn, fd) => tool(a.hold, tip, dn, fd, R, k, a) : null); limb(-10.6, 31, 15, 2.6, 3, armL, sleeve, hand, a.off ? (tip, dn, fd) => tool(a.off, tip, dn, fd, R, k, a) : null);
            const pal = a.me && ownSkin() ? ownSkin() : a.cols || (a.look ? HUES[a.look % 5] : CUBE), head = at(0, 0, 40.5), near = spot(...head); let look = Math.PI / 2 + cam.yaw - m.face; while (look > Math.PI) look -= TAU; while (look < -Math.PI) look += TAU; look = lie || Math.abs(look) > 2.4 ? 0 : clamp(look, -0.75, 0.75); const lc = Math.cos(look), ls = Math.sin(look), HF = [0, 1, 2].map((i) => fo[i] * lc + R[i] * ls), HR = [0, 1, 2].map((i) => R[i] * lc - fo[i] * ls), hat3 = (r, f, u) => [0, 1, 2].map((i) => head[i] + (HR[i] * r + HF[i] * f + up[i] * (u - 40.5)) * k); parts.push([head, () => { block(head, mul(HR, 8.4), mul(HF, 8.4), mul(up, 8.4), a.headBase || '#14161d', (f, br, p) => { if (a.plainHead) face(patch(p, 0.05, 0.05, 0.95, 0.95), lit(a.plainHead, br)); else stickers(pal, a.look || 0, near && near.s * k > 0.5 ? 3 : 2)(f, br, p); if (f === 2) smile(p, a); }); hat(a.hat, hat3, mul, HR, HF, up, a); }]);
            parts.map((q) => [see(...q[0])[2], q[1]]).sort((p, q) => q[0] - p[0]).forEach((q) => q[1]());
        }
        function tool(kind, tip, dn, fd, R, k, a) {
            const P = (d, f = 0, r = 0) => [0, 1, 2].map((i) => tip[i] + (dn[i] * d + fd[i] * f + R[i] * r) * k), m = (d, h) => [d[0] * h * k, d[1] * h * k, d[2] * h * k];
            if (kind === 'sword') { block(P(-1, 3), m(R, 1.3), m(fd, 4.5), m(dn, 1.3), '#6b4526'); block(P(-1, 8), m(R, 4.6), m(fd, 1), m(dn, 1.4), '#facc15'); block(P(-1, 22), m(R, 0.8), m(fd, 13), m(dn, 2), '#dbe4f0'); }
            else if (kind === 'shield') { block(P(-4, 0, -3.4), m(R, 1.2), m(fd, 8.5), m(dn, 9.5), a.shieldCol || '#b91c1c', (f, br, p) => { if (f < 2) { face(patch(p, 0.10, 0.08, 0.90, 0.92), lit('#facc15', br)); face(patch(p, 0.18, 0.15, 0.82, 0.85), lit(a.shieldCol || '#b91c1c', br)); face(patch(p, 0.38, 0.36, 0.62, 0.64), lit('#facc15', br * 1.1)); } }); }
            else if (kind === 'ball') { const p = P(4, 0); ball(p[0], p[1], p[2], 8 * k, a.ballCol || '#ef4444'); }
            else if (kind === 'spear') { block(P(0, 10), m(R, 0.9), m(fd, 24), m(dn, 0.9), '#8a5a30'); block(P(0, 38), m(R, 1.6), m(fd, 5), m(dn, 1.6), '#dbe4f0'); }
            else if (kind === 'bow') { block(P(0, 5), m(R, 0.9), m(fd, 1.2), m(dn, 13), '#8a5a30'); block(P(0, 2), m(R, 0.3), m(fd, 0.3), m(dn, 12), '#f8fafc'); }
            else if (kind === 'racket') { block(P(4, 0), m(R, 1), m(fd, 1), m(dn, 5), '#1f2937'); block(P(16, 0), m(R, 6.5), m(fd, 0.8), m(dn, 8), a.racketCol || '#ef4444', (f, br, p) => { if (f === 2 || f === 3) { face(patch(p, 0.14, 0.12, 0.86, 0.88), 'rgba(248,250,252,0.85)'); const l = []; for (let i = 1; i < 5; i++) { l.push(patch(p, 0.14, 0.12 + i * 0.15, 0.86, 0.13 + i * 0.15), patch(p, 0.14 + i * 0.14, 0.12, 0.16 + i * 0.14, 0.88)); } many(l, 'rgba(30,41,59,0.6)'); } }); }
        }
        function smile(p, a) {
            const at = (u, v) => spot(...inFace(p, u, v)), l = at(0.29, 0.62), r = at(0.71, 0.62), w = l && r ? Math.hypot(r.x - l.x, r.y - l.y) : 0; if (w < 2) return; const dizzy = a.hurt, mad = a.mad;
            for (const e of [l, r]) { ctx.fillStyle = mad ? '#fff3b0' : '#ffffff'; ctx.beginPath(); ctx.arc(e.x, e.y, w * 0.33, 0, TAU); ctx.fill(); ctx.fillStyle = mad ? '#b91c1c' : '#10131c'; ctx.beginPath(); ctx.arc(e.x, e.y, w * (dizzy ? 0.09 : 0.18), 0, TAU); ctx.fill(); }
            const m0 = at(0.30, mad ? 0.18 : 0.30), m1 = at(0.5, dizzy || mad ? 0.36 : 0.14), m2 = at(0.70, mad ? 0.18 : 0.30); if (!m0 || !m1 || !m2) return; ctx.strokeStyle = '#10131c'; ctx.lineWidth = Math.max(1, w * 0.17); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(m0.x, m0.y); ctx.quadraticCurveTo(m1.x, m1.y, m2.x, m2.y); ctx.stroke();
            if (mad) { const q = [at(0.10, 0.94), at(0.44, 0.78), at(0.56, 0.78), at(0.90, 0.94)]; if (q.every(Boolean)) { ctx.beginPath(); ctx.moveTo(q[0].x, q[0].y); ctx.lineTo(q[1].x, q[1].y); ctx.moveTo(q[2].x, q[2].y); ctx.lineTo(q[3].x, q[3].y); ctx.stroke(); } }
        }
        function hat(kind, at, mul, R, F, U, a) {
            if (!kind) return; const col = a.hatCol || a.shirt || '#ef4444', b = (r, f, u, hr, hf, hu, c, d) => block(at(r, f, u), mul(R, hr), mul(F, hf), mul(U, hu), c, d);
            if (kind === 'cap') { b(0, 0, 50.6, 8.8, 8.8, 2.2, col); b(0, 12, 49.4, 7, 4, 0.7, col); }
            else if (kind === 'band') { b(0, 0, 46, 8.9, 8.9, 1.4, col); b(3, -10, 45, 1.6, 2, 3, col); }
            else if (kind === 'crown') { b(0, 0, 51, 7.4, 7.4, 2, '#facc15'); for (const [r, f] of [[-6, -6], [6, -6], [-6, 6], [6, 6], [0, 6], [0, -6]]) b(r, f, 55, 1.4, 1.4, 2.6, '#fbbf24'); }
            else if (kind === 'helmet') { b(0, -0.6, 48.5, 9.4, 9.4, 3, col); b(0, -5, 42, 9.4, 5, 5, col); b(0, -1, 54, 1.4, 9, 3.4, '#dc2626'); }
            else if (kind === 'topknot') { b(0, -2, 50.2, 6, 6, 1.6, '#1b1c24'); b(0, -4, 53, 2.6, 3.4, 2.4, '#1b1c24'); }
            else if (kind === 'horns') for (const s of [-1, 1]) { b(s * 9, 0, 48, 2.4, 1.8, 1.8, '#f5e9cf'); b(s * 11, 0, 52, 1.4, 1.4, 3, '#f5e9cf'); }
            else if (kind === 'mane') { b(0, -4, 41, 12, 4, 12, '#a34a12'); b(-6, 0, 51, 2.4, 1.4, 2.6, '#d98a3a'); b(6, 0, 51, 2.4, 1.4, 2.6, '#d98a3a'); }
            else if (kind === 'hood') { b(0, -1.4, 49.6, 9.4, 9.4, 1.6, col); b(0, -8.2, 41, 9.4, 1.6, 9, col); }
            else if (kind === 'headgear') { b(0, 0, 49.8, 9.2, 9.2, 1.6, col); for (const s of [-1, 1]) b(s * 9, 0, 41, 1.2, 5, 6, col); }
        }
        let skinAt = -9, skinIs = null;
        function ownSkin() { if (clock - skinAt > 0.4 || clock < skinAt) { skinAt = clock; skinIs = null; try { const p = global.CubeSkin && global.CubeSkin.getPalette ? global.CubeSkin.getPalette() : null; if (p && p.isCustom && Array.isArray(p.stickers9)) skinIs = p.stickers9; } catch (_) {} } return skinIs; }

        // ---- the order of one picture
        function add(x, y, z, f, floor) { const d = see(x, y, z)[2]; if (d > NEAR) queue.push([floor ? 1e6 : d, f]); }
        function begin() { if (owner !== api) { if (owner) owner.free(); owner = api; } const now = (global.performance && performance.now ? performance.now() : Date.now()) / 1000; clock += clamp(now - last, 0, 0.05) || 0.016; last = now; queue = []; shown = []; aim(); ctx = main; main.save(); main.lineJoin = 'round'; }
        function end() { queue.sort((a, b) => b[0] - a[0]); const q = queue; queue = []; for (const e of q) e[1](); tags(); main.restore(); }
        // a part that never changes is painted once and then copied
        function still(key, paint) { let c = stills[key]; if (!c) { c = stills[key] = newCanvas(W * 1.5, H * 1.5); const g = c.getContext('2d'); if (g) { ctx = g; g.save(); g.scale(1.5, 1.5); g.lineJoin = 'round'; paint(); g.restore(); ctx = main; } } main.drawImage(c, 0, 0, W, H); }
        function tags() {
            ctx.textAlign = 'center'; for (const [a, p] of shown) { const s = clamp(p.s, 0.7, 1.3); let y = p.y; if (a.hp !== undefined && a.hp < 1) { const w = 34 * s; ctx.fillStyle = 'rgba(8,12,24,0.8)'; ctx.fillRect(p.x - w / 2, y, w, 5 * s); ctx.fillStyle = a.hp > 0.5 ? '#4ade80' : a.hp > 0.25 ? '#facc15' : '#ef4444'; ctx.fillRect(p.x - w / 2 + 0.8, y + 0.8, (w - 1.6) * clamp(a.hp, 0, 1), 5 * s - 1.6); y -= 3; } if (a.name) { ctx.font = `800 ${Math.round(12 * s)}px Outfit, sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,12,24,0.75)'; ctx.strokeText(a.name, p.x, y); ctx.fillStyle = a.nameCol || '#ffffff'; ctx.fillText(a.name, p.x, y); } }
        }
        function words(text, x, y, z, size, col) { const p = spot(x, y, z); if (!p) return; ctx.font = `900 ${size}px Outfit, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = Math.max(2.5, size * 0.22); ctx.strokeStyle = 'rgba(8,12,24,0.8)'; ctx.strokeText(text, p.x, p.y); ctx.fillStyle = col; ctx.fillText(text, p.x, p.y); }
        function sky(top, low, horizon = H) { const g = ctx.createLinearGradient(0, 0, 0, horizon); if (g && g.addColorStop) { g.addColorStop(0, top); g.addColorStop(1, low); } ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
        if (o.fit) fit(...o.fit); aim();
        api = { W, H, cam, free() { stills = Object.create(null); }, aim, fit, ground, spot, see, face, many, band, line, block, box, ball, cone, pipe, shadow, specks, planks, crowd, row, person, add, begin, end, still, words, sky, stickers, patch, disc, flat, lit, dice, CUBE, HUES, get ctx() { return ctx; }, get clock() { return clock; } };
        return api;
    };
})(typeof window !== 'undefined' ? window : globalThis);
