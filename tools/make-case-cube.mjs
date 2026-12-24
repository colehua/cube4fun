/* Bakes the realistic cube of the algorithm pictures into case-cube-1.png. Run: node tools/make-case-cube.mjs
 * One cube, seen from its front top corner (yellow on top, front side on the left). Each tile has its own number, so case-pics.js can colour it.
 * One pixel: red = number * 6 (1..9 top, 10..18 front, 19..27 right, 28..30 left strips, 31..33 back strips, 34 black plastic, 35 shadow on the table), green = light, blue = shine.
 */
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'case-cube-1.png'), W = 600, H = 576, UNIT = 6 * 35 / Math.SQRT2, CX = 300, CY = 6 * (7 + 40.415);
const { sqrt, abs, max, min, round, pow } = Math, S2 = Math.SQRT1_2, S3 = 1 / sqrt(3), S6 = 1 / sqrt(6);
const R = [S2, 0, -S2], U = [-S6, 2 * S6, -S6], F = [S3, S3, S3]; // right, up, to the camera
const world = (a, b, c) => [0, 1, 2].map((k) => R[k] * a + U[k] * b + F[k] * c), unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const L = unit(world(-0.30, 0.52, 0.80));
const box = (x, y, z, a, b, c, r) => { const p = abs(x) - a + r, q = abs(y) - b + r, s = abs(z) - c + r, i = max(p, 0), j = max(q, 0), k = max(s, 0); return sqrt(i * i + j * j + k * k) + min(max(p, q, s), 0) - r; };
let D = 9, M = 0; const use = (d, m) => { if (d < D) { D = d; M = m; } }, C = 2 / 3, cell = (v) => max(-1, min(1, round(v / C)));
function at(x, y, z, floor = true) {
    D = 9; M = 0;
    const i = cell(x), j = cell(y), k = cell(z), u = x - i * C, v = y - j * C, w = z - k * C;
    use(box(u, v, w, 0.326, 0.326, 0.326, 0.075), 34); // a black small cube
    const tile = (a, b, c, m) => use(box(a, b, c - 0.318 + 0.10 * (a * a + b * b), 0.286, 0.286, 0.030, 0.026) * 0.93, m); // its coloured tile, a little round on top
    if (j === 1) tile(u, w, v, 1 + (k + 1) * 3 + (i + 1)); if (k === 1) tile(u, v, w, 10 + (1 - j) * 3 + (i + 1)); if (i === 1) tile(w, v, u, 19 + (1 - j) * 3 + (1 - k));
    // the strips behind the top show the two hidden sides
    if (x < -0.95) use(box(x + 1.235, y - 0.93, w, 0.175, 0.035, 0.268, 0.03), 28 + (k + 1)); if (z < -0.95) use(box(u, y - 0.93, z + 1.235, 0.268, 0.035, 0.175, 0.03), 31 + (i + 1));
    if (floor) use(y + 1.0, 35);
    return D;
}
// the light of a photo studio: a big soft window above, a second one on the right, a dark room below
function studio(d) { const a = d[0] * R[0] + d[1] * R[1] + d[2] * R[2], b = d[0] * U[0] + d[1] * U[1] + d[2] * U[2], c = d[0] * F[0] + d[1] * F[1] + d[2] * F[2], soft = (v, e0, e1) => { const t = max(0, min(1, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }; return 0.10 + 0.16 * soft(b, -0.4, 1) + 0.85 * soft(b, 0.50, 0.62) * soft(a, -0.62, -0.50) * (1 - soft(a, 0.10, 0.22)) * soft(c, -0.75, -0.5) + 0.35 * soft(a, 0.62, 0.74) * soft(b, -0.35, -0.2) * (1 - soft(b, 0.35, 0.5)); }
const px = Buffer.alloc(W * H * 3), t0 = Date.now(), e = 0.003;
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = (i + 0.5 - CX) / UNIT, b = (CY - j - 0.5) / UNIT; if (abs(a) > 2.3) continue; let t = 2.6, m = 0; const o = world(a, b, 0);
    for (let s = 0; s < 130 && t > -3.2; s++) { const d = at(o[0] + F[0] * t, o[1] + F[1] * t, o[2] + F[2] * t); if (d < 0.0016) { m = M; break; } t -= d * 0.93; }
    if (!m) continue; const p = o.map((v, q) => v + F[q] * t), n0 = j * W + i;
    if (m === 35) { // how dark is the table here: far from the light, and close to the cube
        let sh = 1, q = 0.04; for (let s = 0; s < 40 && q < 4; s++) { const d = at(p[0] + L[0] * q, p[1] + L[1] * q, p[2] + L[2] * q, false); sh = min(sh, max(0, 0.5 + 0.5 * d / (q * 0.16))); if (sh < 0.01) break; q += max(0.03, min(0.2, d)); }
        const near = max(0, 1 - at(p[0], p[1] + 0.05, p[2], false) / 0.42), dark = min(1, (1 - sh) * 0.40 * max(0, 1 - at(p[0], p[1], p[2], false) / 1.6) + 0.42 * near * near); if (dark > 0.012) { px[n0 * 3] = 35 * 6; px[n0 * 3 + 1] = round(dark * 255); } continue; }
    const n = unit([at(p[0] + e, p[1], p[2]) - at(p[0] - e, p[1], p[2]), at(p[0], p[1] + e, p[2]) - at(p[0], p[1] - e, p[2]), at(p[0], p[1], p[2] + e) - at(p[0], p[1], p[2] - e)]);
    const nd = n[0] * L[0] + n[1] * L[1] + n[2] * L[2], vn = max(0, n[0] * F[0] + n[1] * F[1] + n[2] * F[2]); let sh = nd > 0 ? 1 : 0, q = 0.03;
    if (sh) for (let s = 0; s < 26 && q < 2.4; s++) { const d = at(p[0] + n[0] * 0.012 + L[0] * q, p[1] + n[1] * 0.012 + L[1] * q, p[2] + n[2] * 0.012 + L[2] * q); sh = min(sh, max(0, 0.5 + 0.5 * d / (q * 0.12))); q += max(0.02, d); }
    let ao = 1; for (const s of [0.02, 0.05, 0.10, 0.20]) ao -= max(0, s - at(p[0] + n[0] * s, p[1] + n[1] * s, p[2] + n[2] * s)) / s * 0.24; ao = max(0.12, ao);
    const r = [0, 1, 2].map((k) => 2 * vn * n[k] - F[k]), fres = 0.05 + 0.60 * pow(1 - vn, 4), rl = max(0, r[0] * L[0] + r[1] * L[1] + r[2] * L[2]);
    const light = (0.60 + 0.10 * n[1]) * ao + 0.50 * max(0, nd) * sh, shine = (studio(r) * (fres + 0.10) * 0.9 + pow(rl, 60) * 0.75 * sh + pow(rl, 9) * 0.10 * sh) * min(1, ao * 1.25);
    px[n0 * 3] = m * 6; px[n0 * 3 + 1] = min(255, round(light * 190)); px[n0 * 3 + 2] = min(255, round(shine * 255));
}
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t, 'latin1'), d]), o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(zlib.crc32(b), d.length + 8); return o; };
const lines = []; for (let j = 0; j < H; j++) { const row = px.subarray(j * W * 3, (j + 1) * W * 3), up = j ? px.subarray((j - 1) * W * 3, j * W * 3) : Buffer.alloc(W * 3); let best = null, low = Infinity; for (let f = 0; f < 3; f++) { const o = Buffer.alloc(W * 3 + 1); o[0] = f; let sum = 0; for (let i = 0; i < row.length; i++) { const v = (row[i] - (f === 0 ? 0 : f === 1 ? (i > 2 ? row[i - 3] : 0) : up[i])) & 255; o[i + 1] = v; sum += v < 128 ? v : 256 - v; } if (sum < low) { low = sum; best = o; } } lines.push(best); }
const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
fs.writeFileSync(OUT, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(Buffer.concat(lines), { level: 9 })), chunk('IEND', Buffer.alloc(0))])); console.error(Date.now() - t0 + ' ms, ' + Math.round(fs.statSync(OUT).size / 1024) + ' KB');
