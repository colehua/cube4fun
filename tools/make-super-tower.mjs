/* Paints the SUPER TOWER of Cube Hole.io into super-tower.png: a twisted glass skyscraper with lit windows, a golden crown and an antenna.
 * Run: node tools/make-super-tower.mjs   (less than a minute)
 * The camera looks from the same side and height as the other houses of the city (tools/make-arcade-props.mjs), so the shadows and the slope fit together.
 */
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = 200, W = 300, H = 920, GX = 150, GY = 800; // points for one step of the model, size of the picture, and where the middle of the ground floor is
const { sqrt, abs, max, min, sin, cos, floor, pow, exp } = Math, clamp = (v, a, b) => max(a, min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const TURN = 0.42, TILT = 0.80, TOP = 5.35;
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const box = (x, y, z, a, b, c, r = 0.01) => { const p = abs(x) - a + r, q = abs(y) - b + r, s = abs(z) - c + r, i = max(p, 0), j = max(q, 0), k = max(s, 0); return sqrt(i * i + j * j + k * k) + min(max(p, q, s), 0) - r; };
const tube = (x, y, z, r, h) => { const p = sqrt(x * x + z * z) - r, q = abs(y) - h, i = max(p, 0), j = max(q, 0); return sqrt(i * i + j * j) + min(max(p, q), 0); };
const ball = (x, y, z, r) => sqrt(x * x + y * y + z * z) - r;
// the shaft: a square with round corners, it turns and gets thinner on its way up
const LOW = 0.32, HIGH = 4.35, wide = (y) => { const t = clamp((y - LOW) / (HIGH - LOW), 0, 1); return 0.375 - 0.155 * pow(t, 1.25); }, angle = (y) => 1.15 * clamp((y - LOW) / (HIGH - LOW), 0, 1);
const spin = (x, y, z) => { const a = angle(y), c = cos(a), s = sin(a); return [x * c + z * s, -x * s + z * c]; };
let D = 9, M = 0; const use = (d, m) => { if (d < D) { D = d; M = m; } };
// materials: 0 pavement, 1 stone, 2 glass, 3 gold, 4 steel, 5 red light, 6 dark band, 7 leaves, 8 roof
function scene(x, y, z) {
    D = 9; M = 0;
    use(box(x, y - 0.012, z, 0.56, 0.018, 0.56), 0);
    if (y < 0.7) {
        use(box(x, y - 0.17, z, 0.47, 0.16, 0.47, 0.015), 1); use(box(x, y - 0.335, z, 0.485, 0.012, 0.485), 3); { const r = box(x, y - 0.35, z, 0.455, 0.022, 0.455, 0.004); if (-r > D) { D = -r; M = 8; } }
        for (const [a, b] of [[-0.40, 0.40], [0.40, 0.40], [0.40, -0.40], [0, 0.415], [0.415, 0], [-0.21, 0.41], [0.21, 0.41], [0.41, 0.21], [0.41, -0.2]]) use(ball(x - a, y - 0.385, z - b, 0.05), 7);
    }
    if (y > LOW - 0.3 && y < HIGH + 0.4) {
        const w = wide(y), [u, v] = spin(x, y, z), r = 0.42 * w, i = max(abs(u) - w + r, 0), j = max(abs(v) - w + r, 0); let d = sqrt(i * i + j * j) + min(max(abs(u) - w + r, abs(v) - w + r), 0) - r;
        d = max(d, y - HIGH, LOW - 0.05 - y) * 0.82; use(d, 2);
        for (const b of [1.13, 1.94, 2.75, 3.56]) { const w2 = wide(b); use(max(sqrt(i * i + j * j) + min(max(abs(u) - w + r, abs(v) - w + r), 0) - r - 0.006 - 0 * w2, abs(y - b) - 0.034) * 0.82, 6); }
        const deck = wide(3.98) + 0.055; { const r2 = 0.42 * deck, i2 = max(abs(u) - deck + r2, 0), j2 = max(abs(v) - deck + r2, 0), q = sqrt(i2 * i2 + j2 * j2) + min(max(abs(u) - deck + r2, abs(v) - deck + r2), 0) - r2; use(max(q, abs(y - 3.98) - 0.045) * 0.82, 3); }
        { const c = wide(HIGH) - 0.004, r3 = 0.42 * c, i3 = max(abs(u) - c + r3, 0), j3 = max(abs(v) - c + r3, 0), q = sqrt(i3 * i3 + j3 * j3) + min(max(abs(u) - c + r3, abs(v) - c + r3), 0) - r3; use(max(q, -(q + 0.022), abs(y - HIGH - 0.05) - 0.13) * 0.82, 3); }
    }
    if (y > HIGH - 0.4) { const t = clamp((y - HIGH) / (TOP - HIGH), 0, 1); use(tube(x, y - (HIGH + TOP) / 2, z, 0.034 - 0.024 * t, (TOP - HIGH) / 2) * 0.9, 4); use(tube(x, y - HIGH - 0.16, z, 0.085, 0.05) * 0.9, 4); use(ball(x, y - TOP, z, 0.030), 5); use(ball(x, y - HIGH - 0.55, z, 0.030), 5); }
    return D;
}
const COL = [[0.60, 0.59, 0.56], [0.86, 0.82, 0.74], [0.13, 0.26, 0.42], [1.0, 0.76, 0.26], [0.72, 0.76, 0.82], [1, 0.16, 0.14], [0.16, 0.20, 0.27], [0.20, 0.46, 0.17], [0.40, 0.42, 0.46]], SHINE = [0.05, 0.10, 0.92, 0.70, 0.75, 0.2, 0.35, 0.03, 0.05], METAL = [0, 0, 0.1, 0.75, 0.7, 0, 0.1, 0, 0];
const ct = cos(TURN), st = sin(TURN), cp = cos(TILT), sp = sin(TILT), R = [ct, 0, st], F = [-st * cp, sp, ct * cp], U = [st * sp, cp, -ct * sp], Lc = [-0.46, 0.68, 0.57], L = [0, 1, 2].map((k) => R[k] * Lc[0] + U[k] * Lc[1] + F[k] * Lc[2]);
const nz3 = (x, y, z) => { const a = floor(x), b = floor(y), c = floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b), w = s(z - c), l = (p, q, t) => p + (q - p) * t; return l(l(l(h3(a, b, c), h3(a + 1, b, c), u), l(h3(a, b + 1, c), h3(a + 1, b + 1, c), u), v), l(l(h3(a, b, c + 1), h3(a + 1, b, c + 1), u), l(h3(a, b + 1, c + 1), h3(a + 1, b + 1, c + 1), u), v), w); };
const sky = (up, x = 0, z = 0) => { const t = clamp(up * 0.9 + 0.35, 0, 1), c = clamp((nz3(x * 2.2 + 5, up * 5, z * 2.2) * 0.65 + nz3(x * 6, up * 13, z * 6 + 3) * 0.35 - 0.46) * 3, 0, 1); return [mix(mix(0.40, 0.52, t), 1, c * 0.7), mix(mix(0.50, 0.76, t), 1, c * 0.7), mix(mix(0.62, 1.02, t), 1.04, c * 0.7)]; };
function look(px, py) { // one ray: [r, g, b, a]
    const u = (px - GX) / S, v = (GY - py) / S, ox = R[0] * u + U[0] * v, oy = R[1] * u + U[1] * v, oz = R[2] * u + U[2] * v; let t = 7.5, hit = false;
    for (let s = 0; s < 150 && t > -2; s++) { const y = oy + F[1] * t; if (y > TOP + 0.1) { t -= (y - TOP - 0.05) / F[1]; continue; } if (y < -0.05) break; const d = scene(ox + F[0] * t, y, oz + F[2] * t); if (d < 0.0016) { hit = true; break; } t -= d * 0.9; }
    if (!hit) return null;
    const x = ox + F[0] * t, y = oy + F[1] * t, z = oz + F[2] * t, e = 0.0018; scene(x, y, z); const m = M;
    let nx = scene(x + e, y, z) - scene(x - e, y, z), ny = scene(x, y + e, z) - scene(x, y - e, z), nz = scene(x, y, z + e) - scene(x, y, z - e); const nl = sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    let col = COL[m].slice(), shine = SHINE[m], glow = 0; const metal = METAL[m];
    if (m === 2 && ny < 0.8) { // glass wall: floors, posts, some windows with light
        const w = wide(y), [p, q] = spin(x, y, z), side = abs(p) > abs(q) ? (p > 0 ? 0 : 1) : (q > 0 ? 2 : 3), along = (side < 2 ? q : p) / w, f = (y - LOW) / 0.052, fl = floor(f), fr = f - fl, c = (along + 1) * 4.5, cl = floor(c), cr = c - cl, rnd = h3(cl + side * 31, fl, 7), lit = h3(cl + side * 17, fl, 3);
        if (fr < 0.20) { col = [0.78, 0.83, 0.88]; shine = 0.35; } else if (cr < 0.10 || cr > 0.90) { col = [0.62, 0.68, 0.76]; shine = 0.4; }
        else { const k = 0.80 + 0.55 * rnd; col = [0.14 * k, 0.33 * k, 0.55 * k]; if (lit > 0.90) { col = [1.0, 0.84, 0.50]; glow = 0.62; shine = 0.25; } }
    } else if (m === 1 && abs(ny) < 0.5) { // the shops on the ground floor
        const along = abs(nx) > abs(nz) ? z : x, c = (along + 0.47) / 0.094, cr = c - floor(c); if (y > 0.05 && y < 0.17 && cr > 0.12 && cr < 0.88) { col = [1.0, 0.86, 0.56]; glow = 0.55; shine = 0.5; } else if (y > 0.21 && y < 0.29 && cr > 0.2 && cr < 0.8) { col = [0.14, 0.22, 0.34]; shine = 0.8; } else if (y > 0.175 && y < 0.205) { col = floor(c) % 2 ? [0.80, 0.16, 0.16] : [0.95, 0.94, 0.90]; }
    } else if (m === 0) { const a = x / 0.08, b = z / 0.08; if (min(a - floor(a), b - floor(b)) < 0.10) col = [0.48, 0.47, 0.45]; }
    else if (m === 3 && abs(y - 3.98) < 0.022) { const a = Math.atan2(z, x) * 9; if (a - floor(a) > 0.18) { col = [1, 0.92, 0.66]; glow = 0.5; } }
    else if (m === 5) glow = 1; else if (m === 7) { const k = 0.8 + 0.5 * h3(floor(x * 60), floor(y * 60), floor(z * 60)); col = col.map((q) => q * k); }
    const nd = nx * L[0] + ny * L[1] + nz * L[2]; let sh = 1; if (nd > 0) { let q = 0.03; for (let s = 0; s < 26 && q < 3; s++) { const d = scene(x + nx * 0.012 + L[0] * q, y + ny * 0.012 + L[1] * q, z + nz * 0.012 + L[2] * q); if (d < 0.0015) { sh = 0; break; } sh = min(sh, 10 * d / q); q += clamp(d, 0.02, 0.25); } }
    let ao = 1; for (let s = 1; s < 4; s++) ao -= (s * 0.05 - scene(x + nx * s * 0.05, y + ny * s * 0.05, z + nz * s * 0.05)) * (1.5 / s); ao = clamp(ao, 0.3, 1);
    const vn = max(0, nx * F[0] + ny * F[1] + nz * F[2]), rx = 2 * vn * nx - F[0], ry = 2 * vn * ny - F[1], rz = 2 * vn * nz - F[2], rl = max(0, rx * L[0] + ry * L[1] + rz * L[2]), fres = shine * ((m === 2 ? 0.34 : 0.10) + 0.55 * pow(1 - vn, 3) + 0.28 * metal), env = sky(ry, rx + (m === 2 ? y * 0.25 : 0), rz), up = nx * U[0] + ny * U[1] + nz * U[2];
    const lit = (0.40 + 0.18 * up) * ao + 0.80 * max(0, nd) * sh, spec = (pow(rl, 60) * 0.9 + pow(rl, 9) * 0.16) * sh * shine, haze = 0; void haze; void exp;
    return [0, 1, 2].map((k) => clamp(mix(col[k] * lit * (1 - 0.45 * metal) + env[k] * fres * ao + (metal ? col[k] * env[k] * 0.55 * metal * ao : 0) + spec * (metal ? col[k] : 1), col[k], glow), 0, 1)).concat(1);
}
const px = Buffer.alloc(W * H * 4), A = 2; let t0 = Date.now(), first = H;
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { // every point is the middle of four rays: smooth edges
    let r = 0, g = 0, b = 0, a = 0; for (let q = 0; q < A; q++) for (let p = 0; p < A; p++) { const c = look(i + (p + 0.5) / A, j + (q + 0.5) / A); if (c) { r += c[0] * c[0]; g += c[1] * c[1]; b += c[2] * c[2]; a++; } }
    if (!a) continue; first = min(first, j); const k = (j * W + i) * 4, f = (v) => Math.round(sqrt(v / a) * 63) * 255 / 63; px[k] = f(r); px[k + 1] = f(g); px[k + 2] = f(b); px[k + 3] = Math.round(255 * a / (A * A)); // 64 steps of each colour keep the file small
}
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), d.length + 8); return o; };
const lines = []; let up = Buffer.alloc(W * 4);
for (let j = 0; j < H; j++) { const row = px.subarray(j * W * 4, (j + 1) * W * 4); let best = null, low = Infinity; for (let f = 0; f < 5; f++) { const o = Buffer.alloc(W * 4 + 1); o[0] = f; let sum = 0; for (let i = 0; i < row.length; i++) { const l = i > 3 ? row[i - 4] : 0, u = up[i], c = i > 3 ? up[i - 4] : 0, p = l + u - c, pa = abs(p - l), pb = abs(p - u), pc = abs(p - c), pr = pa <= pb && pa <= pc ? l : pb <= pc ? u : c, v = (row[i] - [0, l, u, (l + u) >> 1, pr][f]) & 255; o[i + 1] = v; sum += v < 128 ? v : 256 - v; } if (sum < low) { low = sum; best = o; } } lines.push(best); up = row; }
const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 6;
const file = path.join(process.env.OUT || ROOT, 'super-tower.png'); fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(lines), { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
console.log(`super-tower.png ${W}x${H}, ${Math.round(fs.statSync(file).size / 1024)} KB, first line ${first}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
