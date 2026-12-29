/* Paints the SUPER TOWER of Cube Hole.io into super-tower.png: 500 floors in eight parts, with a sky restaurant, a gate, golden rings, a helicopter place, a ball of glass and a crown.
 * Run: node tools/make-super-tower.mjs   (about two minutes, two threads)
 * The camera looks from the same side and height as the other houses of the city (tools/make-arcade-props.mjs), so the shadows and the slope fit together.
 */
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const FILE = fileURLToPath(import.meta.url), ROOT = path.join(path.dirname(FILE), '..');
const S = 160, W = 240, H = 3456, GX = 120, GY = 3360; // points for one step of the model, size of the picture, and where the middle of the ground floor is
const { sqrt, abs, max, min, sin, cos, floor, pow } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const TURN = 0.42, TILT = 0.80, LOW = 0.32, FLOOR = 0.052, HIGH = LOW + FLOOR * 500, TOP = 30, ROUND = 0.86; // 500 floors, then the crown and the antenna; nothing is wider than ROUND
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const box = (x, y, z, a, b, c, r = 0.01) => { const p = abs(x) - a + r, q = abs(y) - b + r, s = abs(z) - c + r, i = max(p, 0), j = max(q, 0), k = max(s, 0); return sqrt(i * i + j * j + k * k) + min(max(p, q, s), 0) - r; };
const tube = (x, y, z, r, h) => { const p = sqrt(x * x + z * z) - r, q = abs(y) - h, i = max(p, 0), j = max(q, 0); return sqrt(i * i + j * j) + min(max(p, q), 0); };
const ball = (x, y, z, r) => sqrt(x * x + y * y + z * z) - r;
const ring = (x, y, z, R, r, lean, way) => { const c = cos(lean), s = sin(lean), a = x * cos(way) + z * sin(way), b = z * cos(way) - x * sin(way), v = y * c - a * s, u = y * s + a * c, q = sqrt(u * u + b * b) - R; return sqrt(q * q + v * v) - r; }; // a ring around the tower
// the parts of the shaft: from, to, half width below and above, how round (1 = a tube), turn below and above, look of the glass
const PARTS = [[LOW, 3.7, 0.405, 0.365, 0.40, 0, 0.95, 0], [3.7, 7.1, 0.335, 0.312, 0.16, 0, 0, 1], [7.1, 10.6, 0.300, 0.284, 1, 0, 0, 2], [11.2, 14.6, 0.272, 0.250, 0.40, 0.9, -0.1, 3], [14.6, 18.0, 0.235, 0.220, 0.22, 0, 0, 4], [18.0, 21.3, 0.206, 0.192, 1, 0, 0, 5], [21.3, 24.2, 0.176, 0.160, 0.40, 0, 0.8, 6], [24.2, HIGH, 0.146, 0.118, 0.30, 0, 0.35, 7]];
const PLANTS = [[-1, 1], [1, 1], [1, -1], [0, 1.02], [1.02, 0], [-0.52, 1.01], [0.52, 1.01], [1.01, 0.52], [1.01, -0.5]];
const flat = (u, v, w, r) => { const i = max(abs(u) - w + r, 0), j = max(abs(v) - w + r, 0); return sqrt(i * i + j * j) + min(max(abs(u) - w + r, abs(v) - w + r), 0) - r; }; // a square with round corners
const wide = (p, y) => mix(p[2], p[3], clamp((y - p[0]) / (p[1] - p[0]), 0, 1)), angle = (p, y) => mix(p[5], p[6], clamp((y - p[0]) / (p[1] - p[0]), 0, 1));
let D = 9, M = 0, PART = PARTS[0]; const use = (d, m) => { if (d < D) { D = d; M = m; } };
// materials: 0 pavement, 1 stone, 2 glass, 3 gold, 4 steel, 5 red light, 6 dark, 7 leaves, 8 roof, 9 restaurant, 10 white, 11 water
function scene(x, y, z) {
    D = 9; M = 0;
    if (y < 1) {
        use(box(x, y - 0.012, z, 0.56, 0.018, 0.56), 0); use(box(x, y - 0.17, z, 0.47, 0.16, 0.47, 0.015), 1); use(box(x, y - 0.335, z, 0.485, 0.012, 0.485), 3); { const r = box(x, y - 0.35, z, 0.455, 0.022, 0.455, 0.004); if (-r > D) { D = -r; M = 8; } }
        for (const [a, b] of PLANTS) use(ball(x - a * 0.41, y - 0.385, z - b * 0.41, 0.048), 7);
    }
    for (const p of PARTS) { // the glass shaft
        if (y < p[0] - 0.4 || y > p[1] + 0.4) continue;
        const w = wide(p, y), a = angle(p, y), c = cos(a), s = sin(a), d = max(flat(x * c + z * s, -x * s + z * c, w, p[4] * w), y - p[1], p[0] - y) * 0.84; if (d < D) { D = d; M = 2; PART = p; }
    }
    for (const p of PARTS) { // a terrace with a golden edge and plants at the top of each part
        const b = p[1]; if (abs(y - b) > 0.5 || b === HIGH) continue; const w = p[3] + 0.045, r = p[4] * w, a = p[6], c = cos(a), s = sin(a), u = x * c + z * s, v = -x * s + z * c, q = flat(u, v, w, r);
        use(max(q, abs(y - b) - 0.030), 10); use(max(q - 0.010, abs(y - b - 0.034) - 0.012), 3); { const hole = max(q + 0.014, abs(y - b - 0.045) - 0.022); if (-hole > D) { D = -hole; M = 8; } }
        const k = p[4] === 1 ? w * 0.80 : w - 0.030; for (const [i, j] of PLANTS) { const m = p[4] === 1 ? 1 / Math.hypot(i, j) : 1; use(ball(u - i * k * m, y - b - 0.045, v - j * k * m, 0.024), 7); }
    }
    if (abs(y - 7.0) < 0.6) { const r = sqrt(x * x + z * z), q = max(r - 0.62 + abs(y - 7.02) * 2.1, 0), d = (r - 0.62 + abs(y - 7.02) * 2.1) * 0.42; void q; use(max(d, abs(y - 7.02) - 0.13), 9); use(ring(x, y - 7.02, z, 0.615, 0.022, 0, 0), 3); } // the sky restaurant: a big saucer
    if (y > 10.2 && y < 11.6) { // the gate: four pillars, a garden and a pool; you can look through it
        use(tube(x, y - 10.9, z, 0.075, 0.34), 4); for (const [a, b] of [[-0.18, 0.18], [0.18, 0.18], [0.18, -0.18], [-0.18, -0.18]]) use(tube(x - a, y - 10.9, z - b, 0.030, 0.34), 3);
        for (let k = 0; k < 7; k++) { const a = k * 0.9; use(ball(x - cos(a) * 0.235, y - 10.70, z - sin(a) * 0.235, 0.042), 7); } use(box(x, y - 11.19, z, 0.292, 0.028, 0.292, 0.02), 10); use(box(x, y - 11.215, z, 0.300, 0.010, 0.300), 3);
    }
    if (abs(y - 14.6) < 0.5) { use(ring(x, y - 14.55, z, 0.46, 0.022, 0.30, 0.5), 3); use(ring(x, y - 14.55, z, 0.46, 0.022, -0.30, 0.5), 3); } // two golden rings
    if (abs(y - 17.7) < 0.7) { const a = x + 0.30, b = z - 0.34; use(tube(a, y - 17.62, b, 0.215, 0.018), 6); use(max(tube(a, y - 17.63, b, 0.222, 0.014), -(sqrt(a * a + b * b) - 0.200)), 3); { const h = min(max(abs(abs(a) - 0.055) - 0.014, abs(b) - 0.09), max(abs(b) - 0.014, abs(a) - 0.055)); if (max(h, abs(y - 17.638) - 0.004) < D) use(max(h, abs(y - 17.638) - 0.004), 10); } const t = clamp((y - 17.2) / 0.4, 0, 1); use(tube(x + 0.30 * t, y - 17.4, z - 0.34 * t, 0.028, 0.2) * 0.7, 4); } // the place for a helicopter
    if (abs(y - 21.3) < 0.4) use(ring(x, y - 21.24, z, 0.345, 0.030, 0, 0), 3);
    if (abs(y - 21.3) < 0.4) for (let k = 0; k < 4; k++) { const a = 0.4 + k * Math.PI / 2, u = x * cos(a) + z * sin(a), v = z * cos(a) - x * sin(a); use(box(u - 0.24, y - 21.24, v, 0.10, 0.012, 0.012, 0.004), 3); }
    if (abs(y - 24.2) < 0.7) { use(ball(x, y - 24.2, z, 0.285) * 0.9, 9); use(ring(x, y - 24.2, z, 0.288, 0.020, 0, 0), 3); } // a ball of glass
    if (y > HIGH - 0.5) { // the crown and the antenna
        const a = PARTS[7][6], c = cos(a), s = sin(a), u = x * c + z * s, v = -x * s + z * c, w = 0.125 + 0.05 * clamp((y - HIGH) / 0.5, 0, 1), q = flat(u, v, w, 0.3 * w), cut = 0.10 * abs(sin(Math.atan2(v, u) * 4)); use(max(q, -(q + 0.018), abs(y - HIGH - 0.24) - 0.27, y - HIGH - 0.50 + cut) * 0.8, 3);
        const t = clamp((y - HIGH) / (TOP - HIGH), 0, 1); use(tube(x, y - (HIGH + TOP) / 2, z, 0.040 - 0.030 * t, (TOP - HIGH) / 2) * 0.9, y % 0.8 < 0.4 ? 10 : 4); use(tube(x, y - HIGH - 0.12, z, 0.080, 0.06) * 0.9, 4); use(ball(x, y - TOP, z, 0.052), 5); for (const b of [27.4, 28.7]) { use(tube(x, y - b, z, 0.050, 0.02), 6); use(ball(x, y - b - 0.05, z, 0.040), 5); }
    }
    return D;
}
const COL = [[0.60, 0.59, 0.56], [0.86, 0.82, 0.74], [0.13, 0.26, 0.42], [1.0, 0.76, 0.26], [0.72, 0.76, 0.82], [1, 0.16, 0.14], [0.17, 0.20, 0.27], [0.20, 0.46, 0.17], [0.42, 0.44, 0.47], [0.20, 0.36, 0.52], [0.90, 0.92, 0.95], [0.2, 0.6, 0.8]], SHINE = [0.05, 0.10, 0.92, 0.70, 0.75, 0.2, 0.35, 0.05, 0.1, 0.85, 0.25, 0.9], METAL = [0, 0, 0, 1, 0.7, 0, 0.2, 0, 0, 0, 0, 0];
const GLASS = [[0.14, 0.33, 0.55], [0.09, 0.42, 0.46], [0.30, 0.25, 0.58], [0.12, 0.30, 0.60], [0.56, 0.38, 0.18], [0.08, 0.44, 0.40], [0.13, 0.20, 0.46], [0.40, 0.62, 0.80]];
const ct = cos(TURN), st = sin(TURN), cp = cos(TILT), sp = sin(TILT), R = [ct, 0, st], F = [-st * cp, sp, ct * cp], U = [st * sp, cp, -ct * sp], Lc = [-0.46, 0.68, 0.57], L = [0, 1, 2].map((k) => R[k] * Lc[0] + U[k] * Lc[1] + F[k] * Lc[2]);
const nz3 = (x, y, z) => { const a = floor(x), b = floor(y), c = floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b), w = s(z - c), l = (p, q, t) => p + (q - p) * t; return l(l(l(h3(a, b, c), h3(a + 1, b, c), u), l(h3(a, b + 1, c), h3(a + 1, b + 1, c), u), v), l(l(h3(a, b, c + 1), h3(a + 1, b, c + 1), u), l(h3(a, b + 1, c + 1), h3(a + 1, b + 1, c + 1), u), v), w); };
const sky = (up, x = 0, z = 0) => { const t = clamp(up * 0.9 + 0.35, 0, 1), c = clamp((nz3(x * 2.2 + 5, up * 5, z * 2.2) * 0.65 + nz3(x * 6, up * 13, z * 6 + 3) * 0.35 - 0.46) * 3, 0, 1); return [mix(mix(0.40, 0.52, t), 1, c * 0.7), mix(mix(0.52, 0.70, t), 1, c * 0.7), mix(mix(0.62, 0.95, t), 1, c * 0.7)]; };
function look(px, py) { // one ray: [r, g, b, 1] or null
    const u = (px - GX) / S, v = (GY - py) / S, ox = R[0] * u + U[0] * v, oy = R[1] * u + U[1] * v, oz = R[2] * u + U[2] * v, A = F[0] * F[0] + F[2] * F[2], B = ox * F[0] + oz * F[2], C = ox * ox + oz * oz - ROUND * ROUND, q0 = B * B - A * C; if (q0 <= 0) return null;
    let t = min((-B + sqrt(q0)) / A, (TOP + 0.1 - oy) / F[1]), hit = false; const end = max((-B - sqrt(q0)) / A, (-0.04 - oy) / F[1]);
    for (let s = 0; s < 220 && t > end; s++) { const d = scene(ox + F[0] * t, oy + F[1] * t, oz + F[2] * t); if (d < 0.0016) { hit = true; break; } t -= d * 0.9; }
    if (!hit) return null;
    const x = ox + F[0] * t, y = oy + F[1] * t, z = oz + F[2] * t, e = 0.0018; scene(x, y, z); const m = M, part = PART;
    let nx = scene(x + e, y, z) - scene(x - e, y, z), ny = scene(x, y + e, z) - scene(x, y - e, z), nz = scene(x, y, z + e) - scene(x, y, z - e); const nl = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    let col = COL[m].slice(), shine = SHINE[m], glow = 0; const metal = METAL[m];
    if (m === 2 && ny < 0.8) { // glass wall: floors, posts, some windows with light
        const look2 = part[7], w = wide(part, y), a = angle(part, y), p = x * cos(a) + z * sin(a), q = -x * sin(a) + z * cos(a), round = part[4] === 1, side = round ? 5 : abs(p) > abs(q) ? (p > 0 ? 0 : 1) : (q > 0 ? 2 : 3), along = round ? Math.atan2(q, p) / 0.785 : (side < 2 ? q : p) / w, f = (y - LOW) / FLOOR, fl = floor(f), fr = f - fl, n = round ? 5 : max(3, Math.round(w * 22)), c = (along + 1) * n / 2, cl = floor(c), cr = c - cl, rnd = h3(cl + side * 31, fl, 7), lit = h3(cl + side * 17, fl, 3), tone = GLASS[look2];
        const post = look2 === 1 ? 0.17 : look2 === 2 || look2 === 5 ? 0.05 : 0.10, line = look2 === 1 ? 0.10 : 0.20, cross = look2 === 4 || look2 === 6 ? min(abs((along * 1.5 + y * 1.9) - Math.round(along * 1.5 + y * 1.9)), abs((along * 1.5 - y * 1.9) - Math.round(along * 1.5 - y * 1.9))) : 1;
        if (fl % 25 === 24) { col = [0.15, 0.19, 0.26]; shine = 0.3; } // a dark floor with machines after every 24 floors
        else if (cross < 0.075) { col = look2 === 4 ? [0.94, 0.93, 0.90] : [0.98, 0.76, 0.30]; shine = 0.4; } // slanted beams
        else if (fr < line) { col = [0.78, 0.83, 0.88]; shine = 0.35; } else if (cr < post || cr > 1 - post) { col = look2 === 1 ? [0.90, 0.93, 0.95] : [0.62, 0.68, 0.76]; shine = 0.4; }
        else { const k = 0.80 + 0.55 * rnd; col = tone.map((g) => g * k); if (lit > (look2 === 7 ? 0.72 : 0.90)) { col = lit > 0.985 ? [0.75, 0.92, 1.0] : [1.0, 0.84, 0.50]; glow = 0.62; shine = 0.25; } }
    } else if (m === 1 && abs(ny) < 0.5) { // the shops on the ground floor
        const along = abs(nx) > abs(nz) ? z : x, c = (along + 0.47) / 0.094, cr = c - floor(c); if (y > 0.05 && y < 0.17 && cr > 0.12 && cr < 0.88) { col = [1.0, 0.86, 0.56]; glow = 0.55; shine = 0.5; } else if (y > 0.21 && y < 0.29 && cr > 0.2 && cr < 0.8) { col = [0.14, 0.22, 0.34]; shine = 0.8; } else if (y > 0.175 && y < 0.205) { col = floor(c) % 2 ? [0.80, 0.16, 0.16] : [0.95, 0.94, 0.90]; }
    } else if (m === 0) { const a = x / 0.08, b = z / 0.08; if (min(a - floor(a), b - floor(b)) < 0.10) col = [0.48, 0.47, 0.45]; }
    else if (m === 9) { const a = Math.atan2(z, x) * (y > 20 ? 4 : 7), k = a - floor(a), b = y > 20 ? (y - 24.2) / 0.095 : (y - 7.02) / 0.045, j = b - floor(b); if (k < 0.12 || j < 0.16) { col = [0.86, 0.89, 0.93]; shine = 0.4; } else if (abs(y - 7.02) < 0.05 || y > 20 && h3(floor(a), floor(b), 4) > 0.62) { col = [1, 0.88, 0.58]; glow = 0.6; } }
    else if (m === 5) glow = 1; else if (m === 7) { const k = 0.8 + 0.5 * h3(floor(x * 60), floor(y * 60), floor(z * 60)); col = col.map((q) => q * k); }
    const nd = nx * L[0] + ny * L[1] + nz * L[2]; let sh = 1; if (nd > 0) { let q = 0.03; for (let s = 0; s < 26 && q < 2.6; s++) { const a = x + nx * 0.012 + L[0] * q, b = z + nz * 0.012 + L[2] * q; if (a * a + b * b > ROUND * ROUND) break; const d = scene(a, y + ny * 0.012 + L[1] * q, b); if (d < 0.0015) { sh = 0; break; } sh = min(sh, 10 * d / q); q += clamp(d, 0.02, 0.25); } }
    let ao = 1; for (let s = 1; s < 4; s++) ao -= (s * 0.05 - scene(x + nx * s * 0.05, y + ny * s * 0.05, z + nz * s * 0.05)) * (1.5 / s); ao = clamp(ao, 0.3, 1);
    const glassy = m === 2 || m === 9, vn = max(0, nx * F[0] + ny * F[1] + nz * F[2]), rx = 2 * vn * nx - F[0], ry = 2 * vn * ny - F[1], rz = 2 * vn * nz - F[2], rl = max(0, rx * L[0] + ry * L[1] + rz * L[2]), fres = shine * ((glassy ? 0.34 : 0.10) + 0.55 * pow(1 - vn, 3) + 0.28 * metal), env = sky(ry, rx + (glassy ? y * 0.25 : 0), rz), up = nx * U[0] + ny * U[1] + nz * U[2];
    const lit = (0.40 + 0.18 * up) * ao + 0.80 * max(0, nd) * sh, spec = (pow(rl, 60) * 0.9 + pow(rl, 9) * 0.16) * sh * shine;
    return [0, 1, 2].map((k) => clamp(mix(col[k] * lit * (1 - 0.45 * metal) + env[k] * fres * ao + (metal ? col[k] * env[k] * 0.55 * metal * ao : 0) + spec * (metal ? col[k] : 1), col[k], glow), 0, 1)).concat(1);
}
const N = Number(process.env.THREADS || 2), A = 2;
if (!isMainThread) { // paints every N-th line; every point is the middle of four rays: smooth edges
    const out = Buffer.alloc(Math.ceil(H / N) * W * 4);
    for (let j = workerData, l = 0; j < H; j += N, l++) for (let i = 0; i < W; i++) {
        let r = 0, g = 0, b = 0, a = 0; for (let q = 0; q < A; q++) for (let p = 0; p < A; p++) { const c = look(i + (p + 0.5) / A, j + (q + 0.5) / A); if (c) { r += c[0] * c[0]; g += c[1] * c[1]; b += c[2] * c[2]; a++; } }
        if (!a) continue; const k = (l * W + i) * 4, f = (v) => Math.round(sqrt(v / a) * 63) * 255 / 63; out[k] = f(r); out[k + 1] = f(g); out[k + 2] = f(b); out[k + 3] = Math.round(255 * a / (A * A)); // 64 steps of each colour keep the file small
    }
    parentPort.postMessage(out);
} else {
    const t0 = Date.now(), parts = await Promise.all(Array.from({ length: N }, (_, k) => new Promise((ok, bad) => { const w = new Worker(FILE, { workerData: k }); w.once('message', (b) => ok(Buffer.from(b))); w.once('error', bad); }))), px = Buffer.alloc(W * H * 4); for (let j = 0; j < H; j++) parts[j % N].copy(px, j * W * 4, floor(j / N) * W * 4, (floor(j / N) + 1) * W * 4);
    const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), d.length + 8); return o; };
    const lines = []; let up = Buffer.alloc(W * 4), first = -1;
    for (let j = 0; j < H; j++) { const row = px.subarray(j * W * 4, (j + 1) * W * 4); if (first < 0 && row.some((v) => v)) first = j; let best = null, low = Infinity; for (let f = 0; f < 5; f++) { const o = Buffer.alloc(W * 4 + 1); o[0] = f; let sum = 0; for (let i = 0; i < row.length; i++) { const l = i > 3 ? row[i - 4] : 0, u = up[i], c = i > 3 ? up[i - 4] : 0, p = l + u - c, pa = abs(p - l), pb = abs(p - u), pc = abs(p - c), pr = pa <= pb && pa <= pc ? l : pb <= pc ? u : c, v = (row[i] - [0, l, u, (l + u) >> 1, pr][f]) & 255; o[i + 1] = v; sum += v < 128 ? v : 256 - v; } if (sum < low) { low = sum; best = o; } } lines.push(best); up = row; }
    const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
    const file = path.join(process.env.OUT || ROOT, 'super-tower.png'); fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(lines), { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
    console.log(`super-tower.png ${W}x${H}, ${Math.round(fs.statSync(file).size / 1024)} KB, first line ${first}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
