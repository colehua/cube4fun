// ⚔️ The look of Cube Ninja: real 3D puzzles on a flat canvas. A cut goes through the puzzle exactly where the blade went,
// and you see the dark plastic inside. Everything here only draws; the rules of the game live in rocket-vault.html.
(function (global) {
    'use strict';
    const { sin, cos, PI, hypot, max, min, abs, floor, sqrt } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v));
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), mid = (P) => [0, 1, 2].map((k) => P.reduce((s, p) => s + p[k], 0) / P.length);
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const COL = { w: rgb('#f8fafc'), y: rgb('#ffd90f'), g: rgb('#12b551'), b: rgb('#1766e8'), r: rgb('#dc2030'), o: rgb('#ff7a0f'), body: rgb('#15171d'), cap: rgb('#2b2f3a') };
    const pick = (a) => a[floor(Math.random() * a.length)];

    // ---------- Puzzles: a body with flat sides, stickers on every side ----------
    const inset = (P, k, c = mid(P)) => P.map((p) => mix(p, c, k));
    const soft = (P, q = 0.16) => { const out = []; P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length]; out.push(mix(p, a, q), mix(p, mix(a, b, 0.5), q * 0.32), mix(p, b, q)); }); return out; }; // round corners
    const raise = (P, n, h = 0.012) => P.map((p) => p.map((v, k) => v + n[k] * h));
    function side(poly, stickers) { const c = mid(poly), n = unit(c); return { n, poly, stickers: stickers.map(([p, col, gap = 0.09]) => ({ col, poly: raise(soft(inset(p, gap)), n) })) }; }
    const SIDES = [['w', [0, -1, 0]], ['y', [0, 1, 0]], ['g', [0, 0, 1]], ['b', [0, 0, -1]], ['r', [1, 0, 0]], ['o', [-1, 0, 0]]];
    const frame = (n) => { const u = abs(n[1]) > 0.5 ? [1, 0, 0] : [0, 1, 0], v = cross(n, u); return [u, v]; };
    function cube(n, look) {
        const mixed = look === 'mixed', keys = 'wygbro'.split(''), one = look && !mixed ? rgb(look) : null;
        return SIDES.map(([key, a]) => {
            const [u, v] = frame(a), s = 0.62, at = (x, y) => a.map((q, k) => (q + u[k] * x + v[k] * y) * s), tiles = [], w = 2 / n;
            for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -1 + i * w, y = -1 + j * w; tiles.push([[at(x, y), at(x + w, y), at(x + w, y + w), at(x, y + w)], one || COL[mixed ? pick(keys) : key], 0.1]); }
            return side([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], tiles);
        });
    }
    function skewb() { return SIDES.map(([key, a], f) => { const [u, v] = frame(a), at = (x, y) => a.map((q, k) => (q + u[k] * x + v[k] * y) * 0.62), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]], M = [[0, -1], [1, 0], [0, 1], [-1, 0]]; return side(P.map((p) => at(...p)), [[M.map((p) => at(...p)), COL[key], 0.08], ...P.map((p, i) => [[at(...p), at(...M[i]), at(...M[(i + 3) % 4])], COL['wygbro'[(f + i + 1) % 6]], 0.16])]); }); }
    function pyramid() {
        const V = [[0, -1.08, 0], [0.94, 0.42, 0.54], [-0.94, 0.42, 0.54], [0, 0.42, -1.08]], F = [[0, 1, 2, 'g'], [0, 3, 1, 'r'], [0, 2, 3, 'b'], [1, 3, 2, 'y']];
        return F.map(([a, b, c, key]) => { const A = V[a], B = V[b], C = V[c], p = (i, j) => A.map((v, k) => v + (B[k] - v) * i / 3 + (C[k] - v) * j / 3), T = []; for (let i = 0; i < 3; i++) for (let j = 0; i + j < 3; j++) { T.push([[p(i, j), p(i + 1, j), p(i, j + 1)], COL[key], 0.15]); if (i + j < 2) T.push([[p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], COL[key], 0.15]); } return side([A, B, C], T); });
    }
    function mega() { // twelve sides with five corners each
        const g = (1 + sqrt(5)) / 2, N = []; for (const s of [-1, 1]) for (const t of [-1, 1]) N.push([0, s, t * g], [s, t * g, 0], [t * g, 0, s]); const C = ['#f8fafc', '#ffd90f', '#12b551', '#1766e8', '#dc2030', '#ff7a0f', '#8b2fd6', '#f472b6', '#7dd3fc', '#a3e635', '#94a3b8', '#fde9b0'].map(rgb);
        return N.map((raw, f) => {
            const n = unit(raw), near = N.map(unit).filter((q) => dot(q, n) > 0.3 && dot(q, n) < 0.9), [u, v] = [unit(cross(n, near[0])), unit(cross(n, cross(n, near[0])))], R = 0.86, r = R * 0.7639 * 1; // the corner lies in the middle between two neighbours
            const P = near.map((q) => ({ q, a: Math.atan2(dot(q, v), dot(q, u)) })).sort((a, b) => a.a - b.a).map((o, i, A) => { const q = unit([0, 1, 2].map((k) => n[k] + o.q[k] + A[(i + 1) % 5].q[k])), h = R / dot(q, n); return q.map((w) => w * h); }), c = mid(P), T = [[inset(P, 0.56, c), C[f], 0.05]]; void r;
            P.forEach((p, i) => { const a = P[(i + 4) % 5], b = P[(i + 1) % 5], x = mix(p, b, 0.36), y = mix(p, a, 0.36), z = mix(p, c, 0.44), x2 = mix(p, b, 0.64), z2 = mix(b, c, 0.44); T.push([[p, x, z, y], C[f], 0.12], [[x, x2, z2, z], C[f], 0.12]); });
            return side(P, T);
        });
    }
    const KINDS = { two: () => cube(2), three: () => cube(3), mixed: () => cube(3, 'mixed'), four: () => cube(4), five: () => cube(5, 'mixed'), skewb, pyramid, mega, gold: () => cube(3, '#ffc42e'), ice: () => cube(3, '#8fe3ff'), party: () => cube(3, 'mixed'), hyper: () => cube(3) };
    const kept = {}, solid = (kind) => (kind === 'mixed' || kind === 'five' ? KINDS[kind]() : kept[kind] || (kept[kind] = (KINDS[kind] || KINDS.three)()));

    // ---------- Turning ----------
    const turn = (ax, a) => { const [x, y, z] = unit(ax), c = cos(a), s = sin(a), t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
    const mul = (A, B) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]); return o; };
    const go = (M, p) => [M[0] * p[0] + M[1] * p[1] + M[2] * p[2], M[3] * p[0] + M[4] * p[1] + M[5] * p[2], M[6] * p[0] + M[7] * p[1] + M[8] * p[2]], back = (M, p) => [M[0] * p[0] + M[3] * p[1] + M[6] * p[2], M[1] * p[0] + M[4] * p[1] + M[7] * p[2], M[2] * p[0] + M[5] * p[1] + M[8] * p[2]];
    function body(kind, spin = 1) { const r = () => Math.random() - 0.5; return { kind, solid: solid(kind), m: mul(turn([1, 0, 0], 0.5 + r()), turn([0, 1, 0], r() * 6)), axis: unit([0.7 + r(), r() * 1.6, r()]), rate: (0.028 + Math.random() * 0.03) * spin * (Math.random() < 0.5 ? -1 : 1) }; }
    const spin = (o, dt = 1) => { o.m = mul(turn(o.axis, o.rate * dt), o.m); };

    // ---------- The cut ----------
    function slicePoly(P, n, d) { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = dot(a, n) - d, v = dot(b, n) - d; if (u >= 0) out.push(a); if ((u >= 0) !== (v >= 0)) out.push(mix(a, b, u / (u - v))); } return out; }
    function cut(o, angle, off = 0) { // two halves; `angle` is the way of the blade on the screen
        const n = back(o.m, [-sin(angle), cos(angle), 0]);
        return [-1, 1].map((dir) => {
            const N = n.map((v) => v * dir), D = off * dir, faces = [], rim = [];
            for (const f of o.solid) { const poly = slicePoly(f.poly, N, D); if (poly.length < 3) continue; for (const p of poly) if (abs(dot(p, N) - D) < 1e-6) rim.push(p); faces.push({ n: f.n, poly, stickers: f.stickers.map((s) => ({ col: s.col, poly: slicePoly(s.poly, N, D) })).filter((s) => s.poly.length > 2) }); }
            if (rim.length > 2) { const c = mid(rim), [u, v] = [unit(rim[0].map((q, k) => q - c[k])), null], w = cross(N, u), all = rim.map((p) => { const q = p.map((e, k) => e - c[k]); return { p, a: Math.atan2(dot(q, w), dot(q, u)) }; }).sort((a, b) => a.a - b.a), poly = all.filter((e, i) => !i || hypot(...e.p.map((x, k) => x - all[i - 1].p[k])) > 1e-4).map((e) => e.p); void v; if (poly.length > 2) faces.push({ n: N.map((q) => -q), poly, inside: true, stickers: [] }); }
            return { kind: o.kind, solid: faces, m: o.m, axis: unit([Math.random() - 0.5, Math.random() - 0.5, dir * 1.4]), rate: 0.07 + Math.random() * 0.05, dir };
        });
    }

    // ---------- Painting ----------
    const LIGHT = unit([-0.45, -0.75, 0.62]), EYE = 5.2;
    const paint = (c, k, add = 0, a = 1) => `rgba(${c.map((v) => clamp(Math.round(v * k + add), 0, 255)).join(',')},${a})`;
    function trace(ctx, P) { ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); }
    function draw(ctx, o, x, y, r, opt = {}) { // opt.tint(col) changes the colours, opt.ice makes it look like ice
        const flat = (P) => P.map((p) => { const q = go(o.m, p), f = EYE / (EYE - q[2]); return [x + q[0] * r * f, y + q[1] * r * f]; });
        for (const f of o.solid) {
            const n = go(o.m, f.n), c = go(o.m, f.poly[0]); if (n[0] * -c[0] + n[1] * -c[1] + n[2] * (EYE - c[2]) <= 0) continue; const l = max(0, dot(n, LIGHT)), k = 0.42 + l * 0.72, shine = max(0, 2 * l * n[2] - LIGHT[2]) ** 10 * 90, P = flat(f.poly);
            trace(ctx, P); if (f.inside) { inner(ctx, P, k, x, y, r); continue; } ctx.fillStyle = paint(opt.ice ? [150, 215, 240] : COL.body, 0.7 + l * 0.9, shine * 0.3, opt.ice ? 0.75 : 1); ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = max(1, r * 0.05); ctx.strokeStyle = paint(opt.ice ? [226, 247, 255] : [52, 56, 68], 0.7 + l * 0.8, 0); ctx.stroke();
            for (const s of f.stickers) { const S = flat(s.poly), col = opt.tint ? opt.tint(s.col) : s.col; trace(ctx, S); ctx.fillStyle = paint(col, k, shine); ctx.fill(); }
            if (l > 0.35) { // the light slides over the side
                const a = P[0], b = P[floor(P.length / 2)], g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, `rgba(255,255,255,${(0.34 * l).toFixed(3)})`); g.addColorStop(0.45, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); trace(ctx, P); ctx.fillStyle = g; ctx.fill();
            }
        }
    }
    function inner(ctx, P, k, x, y, r) { // the inside of a cut puzzle: dark plastic, the lines of the layers, the white core
        const c = [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length], small = (q) => P.map((p) => [c[0] + (p[0] - c[0]) * q, c[1] + (p[1] - c[1]) * q]);
        ctx.fillStyle = paint(COL.cap, k * 1.3); ctx.fill(); ctx.lineWidth = max(1, r * 0.05); ctx.strokeStyle = '#ffe9a8'; ctx.stroke(); // the hot edge of the cut
        trace(ctx, small(0.82)); ctx.fillStyle = paint([74, 80, 96], k); ctx.fill(); trace(ctx, small(0.74)); ctx.fillStyle = paint([34, 37, 47], k); ctx.fill();
        ctx.strokeStyle = paint([92, 99, 118], k); ctx.lineWidth = max(1, r * 0.045); for (const p of small(0.74)) { ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); }
        trace(ctx, small(0.34)); ctx.fillStyle = paint([226, 232, 240], k); ctx.fill(); trace(ctx, small(0.16)); ctx.fillStyle = paint([148, 163, 184], k); ctx.fill(); void x; void y;
    }
    function bomb(ctx, x, y, r, a, t) { // an iron ball with a cap, a rope and a real burning end
        ctx.save(); ctx.translate(x, y); ctx.rotate(a); const g = ctx.createRadialGradient(-r * 0.38, -r * 0.42, r * 0.08, 0, 0, r * 1.05); g.addColorStop(0, '#9aa3b5'); g.addColorStop(0.16, '#4b5263'); g.addColorStop(0.55, '#1c2029'); g.addColorStop(1, '#07080c');
        ctx.fillStyle = '#4b5263'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-r * 0.3, -r * 1.2, r * 0.6, r * 0.36, r * 0.08) : ctx.rect(-r * 0.3, -r * 1.2, r * 0.6, r * 0.36); ctx.fill(); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(248,113,113,.55)'; ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.arc(0, 0, r * 0.97, 0.3, 2.1); ctx.stroke(); // red light from below: careful!
        ctx.strokeStyle = '#ef4444'; ctx.lineCap = 'round'; ctx.lineWidth = r * 0.17; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-r * 0.3 * s, -r * 0.24); ctx.lineTo(r * 0.3 * s, r * 0.36); ctx.stroke(); }
        ctx.strokeStyle = '#c8a36b'; ctx.lineWidth = r * 0.13; ctx.beginPath(); ctx.moveTo(0, -r * 1.15); ctx.quadraticCurveTo(r * 0.1, -r * 1.6, r * 0.5, -r * 1.55); ctx.stroke(); const fx = r * 0.52, fy = -r * 1.55, q = r * (0.5 + sin(t * 0.9) * 0.1), h = ctx.createRadialGradient(fx, fy, 0, fx, fy, q); h.addColorStop(0, '#ffffff'); h.addColorStop(0.25, '#fff3a0'); h.addColorStop(0.55, 'rgba(255,140,20,.75)'); h.addColorStop(1, 'rgba(255,80,0,0)'); ctx.fillStyle = h; ctx.beginPath(); ctx.arc(fx, fy, q, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = max(1, r * 0.05); for (let i = 0; i < 5; i++) { const b = t * 0.7 + i * 2.4, l = r * (0.3 + 0.35 * abs(sin(t * 0.5 + i * 1.7))); ctx.beginPath(); ctx.moveTo(fx + cos(b) * l * 0.5, fy + sin(b) * l * 0.5); ctx.lineTo(fx + cos(b) * l, fy + sin(b) * l); ctx.stroke(); } ctx.restore();
    }
    function blade(ctx, pts, life = 12) { // steel light: wide in the middle, sharp at both ends
        const P = pts.filter((p, i) => !i || hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y) > 1.5); if (P.length < 2) return; const n = P.length;
        for (const [w, col] of [[17, 'rgba(56,189,248,.28)'], [10, 'rgba(165,233,255,.75)'], [4.5, '#ffffff']]) {
            const L = [], R = []; P.forEach((p, i) => { const a = P[max(0, i - 1)], b = P[min(n - 1, i + 1)], d = hypot(b.x - a.x, b.y - a.y) || 1, q = w * (i === n - 1 ? 0 : (0.25 + 0.75 * i / (n - 1))) * clamp(p.life / life, 0, 1) / 2; L.push([p.x - (b.y - a.y) / d * q, p.y + (b.x - a.x) / d * q]); R.unshift([p.x + (b.y - a.y) / d * q, p.y - (b.x - a.x) / d * q]); }); trace(ctx, L.concat(R)); ctx.fillStyle = col; ctx.fill();
        }
    }
    function glow(ctx, x, y, r, c, a = 0.5) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, paint(c, 1, 0, a)); g.addColorStop(1, paint(c, 1, 0, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }

    // ---------- The room: a wooden dojo with a big window to space ----------
    function room(g, w, h) {
        const rnd = ((s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; })(77), box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(x, y, a, b); }, wood = (x, y, a, b, c1, c2, down) => { const q = down ? g.createLinearGradient(x, y, x + a, y) : g.createLinearGradient(x, y, x, y + b); q.addColorStop(0, c1); q.addColorStop(0.5, c2); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(x, y, a, b); };
        let q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#070b24'); q.addColorStop(0.6, '#1b1650'); q.addColorStop(1, '#3a1d5c'); g.fillStyle = q; g.fillRect(0, 0, w, h);
        glow(g, w * 0.3, h * 0.36, h * 0.6, [124, 58, 237], 0.4); glow(g, w * 0.66, h * 0.22, h * 0.5, [14, 116, 194], 0.38); for (let i = 0; i < 170; i++) { const s = rnd() * 1.7 + 0.4; g.fillStyle = `rgba(255,255,255,${(0.25 + rnd() * 0.7).toFixed(2)})`; g.beginPath(); g.arc(rnd() * w, rnd() * h * 0.8, s, 0, TAU); g.fill(); }
        const px = w * 0.76, py = h * 0.36, pr = h * 0.2; q = g.createRadialGradient(px - pr * 0.45, py - pr * 0.45, pr * 0.1, px, py, pr); q.addColorStop(0, '#ffe3b0'); q.addColorStop(0.45, '#e08a4a'); q.addColorStop(1, '#4a1f3d'); g.fillStyle = q; g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,226,180,.55)'; g.lineWidth = pr * 0.13; g.beginPath(); g.ellipse(px, py, pr * 1.7, pr * 0.36, -0.25, -0.35, PI + 0.35); g.stroke();
        const f = h * 0.86, post = max(16, w * 0.022); wood(0, f, w, h - f, '#6b4022', '#8d5a33'); for (let i = 0; i < 13; i++) { const a = w / 2 + (i - 6) * w * 0.075, b = w / 2 + (i - 6) * w * 0.14; g.strokeStyle = 'rgba(40,20,8,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a, f); g.lineTo(b, h); g.stroke(); } box(0, f - 3, w, 4, '#3a200f');
        for (const s of [0, 1]) { const x = s ? w * 0.86 : 0; g.fillStyle = 'rgba(250,238,212,.93)'; g.fillRect(x, 0, w * 0.14, f - 2); const e = g.createLinearGradient(x, 0, x + w * 0.14, 0); e.addColorStop(s ? 1 : 0, 'rgba(120,72,30,.5)'); e.addColorStop(s ? 0 : 1, 'rgba(255,214,140,.15)'); g.fillStyle = e; g.fillRect(x, 0, w * 0.14, f - 2); for (let i = 0; i < 4; i++) box(x + w * 0.14 * i / 3 - 2, 0, 4, f, '#5a3317'); for (let j = 1; j < 6; j++) box(x, f * j / 6 - 2, w * 0.14, 4, '#5a3317'); wood(s ? w * 0.86 - post : w * 0.14, 0, post, f, '#4a2811', '#9a5f33', true); }
        wood(0, 0, w, h * 0.055, '#4a2811', '#9a5f33'); for (const x of [0.235, 0.62]) { const lx = w * x, ly = h * 0.17, lr = h * 0.062; g.strokeStyle = '#2a160a'; g.lineWidth = 2; g.beginPath(); g.moveTo(lx, h * 0.05); g.lineTo(lx, ly - lr); g.stroke(); glow(g, lx, ly, lr * 3.4, [255, 150, 60], 0.45); q = g.createRadialGradient(lx, ly, 1, lx, ly, lr * 1.2); q.addColorStop(0, '#fff1b8'); q.addColorStop(0.5, '#ff8a3c'); q.addColorStop(1, '#b91c1c'); g.fillStyle = q; g.beginPath(); g.ellipse(lx, ly, lr * 1.05, lr, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,20,10,.5)'; g.lineWidth = 1; for (let k = -2; k < 3; k++) { g.beginPath(); g.ellipse(lx, ly, abs(k) * lr * 0.42 + 1, lr, 0, 0, TAU); g.stroke(); } box(lx - lr * 0.4, ly - lr * 1.12, lr * 0.8, lr * 0.2, '#2a160a'); box(lx - lr * 0.4, ly + lr * 0.92, lr * 0.8, lr * 0.2, '#2a160a'); }
        q = g.createRadialGradient(w / 2, h * 0.45, h * 0.3, w / 2, h * 0.5, w * 0.62); q.addColorStop(0, 'rgba(5,6,20,0)'); q.addColorStop(1, 'rgba(5,6,20,.6)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    }
    let store = null;
    function scene(ctx, w, h) { // painted once for every size, then only copied
        if (!store || store.width !== w || store.height !== h) { const c = global.document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (!g) return; room(g, w, h); store = c; } ctx.drawImage(store, 0, 0);
    }
    global.NinjaArt = { KINDS, body, spin, cut, draw, bomb, blade, glow, scene, room, rgb };
})(typeof window !== 'undefined' ? window : globalThis);
