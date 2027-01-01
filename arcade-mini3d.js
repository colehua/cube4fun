// =============================================================================
// 🧊 MINI 3D: a small 3D engine for the arcade games (Cube a Garden, Gobblox Escape)
//   Mini3D.builder()  — makes shapes: boxes with round edges, balls, tubes, discs, signs with stickers
//   Mini3D.stage(...) — the picture on the page: full screen, light, sky, mist, shadows, the game loop and sounds
// =============================================================================
(function (global) {
    'use strict';
    const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
    const known = new Map(), readColour = (c) => { // '#rrggbb', '#rgb', 'rgb(…)' and 'hsl(…)'
        const m = /^(rgb|hsl)a?\(([^)]*)\)/.exec(c); if (!m) { const n = parseInt(c.length < 6 ? c.slice(1, 4).replace(/./g, '$&$&') : c.slice(1, 7), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
        const [p, q, r] = m[2].split(/[ ,/]+/).filter(Boolean).map(parseFloat); if (m[1] === 'rgb') return [p / 255, q / 255, r / 255];
        const l = r / 100, a = q / 100 * Math.min(l, 1 - l), part = (n) => { const k = ((n + p / 30) % 12 + 12) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [part(0), part(8), part(4)];
    }, hex = (c) => { if (typeof c !== 'string') return c; let v = known.get(c); if (!v) { if (known.size > 5000) known.clear(); known.set(c, v = readColour(c)); } return v; }; // every colour is read only once
    const CUBE = ['#f8fafc', '#ef4444', '#2563eb', '#22c55e', '#f97316', '#facc15'];

    // ---- Shapes. Every corner: place 3, direction 3, colour 3, own light 1. simple = for things that are far away: no cut edges, fewer corners
    function builder(simple) {
        const out = []; let m = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; const stack = [];
        const times = (r, t) => { const [a, b, c, d, e, f, g, h, i, x, y, z] = m, q = []; for (let k = 0; k < 9; k += 3) q.push(r[k] * a + r[k + 1] * d + r[k + 2] * g, r[k] * b + r[k + 1] * e + r[k + 2] * h, r[k] * c + r[k + 1] * f + r[k + 2] * i); m = [...q, t[0] * a + t[1] * d + t[2] * g + x, t[0] * b + t[1] * e + t[2] * h + y, t[0] * c + t[1] * f + t[2] * i + z]; };
        const spot = (px, py, pz, vx, vy, vz, c, glow) => { const nx = vx * m[0] + vy * m[3] + vz * m[6], ny = vx * m[1] + vy * m[4] + vz * m[7], nz = vx * m[2] + vy * m[5] + vz * m[8], l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; out.push(px * m[0] + py * m[3] + pz * m[6] + m[9], px * m[1] + py * m[4] + pz * m[7] + m[10], px * m[2] + py * m[5] + pz * m[8] + m[11], nx / l, ny / l, nz / l, c[0], c[1], c[2], glow || 0); };
        const put = (p, n, c, glow) => spot(p[0], p[1], p[2], n[0], n[1], n[2], c, glow);
        const quad = (a, b, c, d, n, col, glow, col2) => { const k = col2 || col; put(a, n, col, glow); put(b, n, col, glow); put(c, n, k, glow); put(a, n, col, glow); put(c, n, k, glow); put(d, n, k, glow); };
        const api = {
            data: out, simple: Boolean(simple),
            save() { stack.push(m); return api; }, load() { m = stack.pop(); return api; },
            move(x, y, z) { times([1, 0, 0, 0, 1, 0, 0, 0, 1], [x, y, z]); return api; },
            turnY(a) { const s = Math.sin(a), c = Math.cos(a); times([c, 0, -s, 0, 1, 0, s, 0, c], [0, 0, 0]); return api; },
            turnX(a) { const s = Math.sin(a), c = Math.cos(a); times([1, 0, 0, 0, c, s, 0, -s, c], [0, 0, 0]); return api; },
            turnZ(a) { const s = Math.sin(a), c = Math.cos(a); times([c, s, 0, -s, c, 0, 0, 0, 1], [0, 0, 0]); return api; },
            size(x, y = x, z = x) { times([x, 0, 0, 0, y, 0, 0, 0, z], [0, 0, 0]); return api; },
            // a box around (x, y, z) with cut edges. o: glow, cut, low = colour at the bottom
            box(x, y, z, w, h, d, colour, o = {}) {
                const c = hex(colour), lo = o.low ? hex(o.low) : c.map((v) => v * 0.80), X = w / 2, Y = h / 2, Z = d / 2, e = simple ? 0 : Math.min(o.cut === undefined ? 0.06 : o.cut, X * 0.8, Y * 0.8, Z * 0.8), g = o.glow || 0;
                const P = (a, b, k) => [x + a, y + b, z + k], up = Y - e, sx = X - e, sz = Z - e;
                quad(P(-sx, Y, sz), P(sx, Y, sz), P(sx, Y, -sz), P(-sx, Y, -sz), [0, 1, 0], c, g); if (!o.noBottom && !(simple && w * d < 2)) quad(P(-sx, -Y, -sz), P(sx, -Y, -sz), P(sx, -Y, sz), P(-sx, -Y, sz), [0, -1, 0], lo, g);
                quad(P(-sx, -up, Z), P(sx, -up, Z), P(sx, up, Z), P(-sx, up, Z), [0, 0, 1], lo, g, c); quad(P(sx, -up, -Z), P(-sx, -up, -Z), P(-sx, up, -Z), P(sx, up, -Z), [0, 0, -1], lo, g, c);
                quad(P(X, -up, sz), P(X, -up, -sz), P(X, up, -sz), P(X, up, sz), [1, 0, 0], lo, g, c); quad(P(-X, -up, -sz), P(-X, -up, sz), P(-X, up, sz), P(-X, up, -sz), [-1, 0, 0], lo, g, c);
                if (e > 0.001) {
                    for (const s of [-1, 1]) for (const t of [-1, 1]) {
                        const k = s > 0 ? c : lo; // the twelve cut edges and the eight corners
                        quad(...(s * t > 0 ? [P(-sx, s * up, t * Z), P(sx, s * up, t * Z), P(sx, s * Y, t * sz), P(-sx, s * Y, t * sz)] : [P(-sx, s * Y, t * sz), P(sx, s * Y, t * sz), P(sx, s * up, t * Z), P(-sx, s * up, t * Z)]), [0, s, t], k, g);
                        quad(...(s * t > 0 ? [P(t * sx, s * Y, -sz), P(t * sx, s * Y, sz), P(t * X, s * up, sz), P(t * X, s * up, -sz)] : [P(t * X, s * up, -sz), P(t * X, s * up, sz), P(t * sx, s * Y, sz), P(t * sx, s * Y, -sz)]), [t, s, 0], k, g);
                        quad(...(s * t > 0 ? [P(s * X, -up, t * sz), P(s * X, up, t * sz), P(s * sx, up, t * Z), P(s * sx, -up, t * Z)] : [P(s * sx, -up, t * Z), P(s * sx, up, t * Z), P(s * X, up, t * sz), P(s * X, -up, t * sz)]), [s, 0, t], k.map((v, i) => (lo[i] + c[i]) / 2), g);
                        for (const q of [-1, 1]) { const a = P(q * X, s * up, t * sz), b = P(q * sx, s * Y, t * sz), d2 = P(q * sx, s * up, t * Z), n = [q, s, t]; put(a, n, k, g); put(b, n, k, g); put(d2, n, k, g); }
                    }
                }
                return api;
            },
            // a round body around the y axis: rings = [[height, radius], ...]
            lathe(x, y, z, rings, colour, o = {}) {
                const seg = simple ? Math.max(5, Math.ceil((o.seg || 12) * 0.55)) : o.seg || 12, c = hex(colour), c2 = o.top ? hex(o.top) : c, g = o.glow || 0, n = rings.length - 1, S = [], K = [], tone = (t) => (c === c2 ? c : c.map((v, j) => mix(v, c2[j], t))); for (let k = 0; k <= seg; k++) { const a = k / seg * TAU; S.push(Math.sin(a)); K.push(Math.cos(a)); }
                for (let i = 0; i < n; i++) {
                    const p = rings[Math.max(0, i - 1)], [h0, r0] = rings[i], [h1, r1] = rings[i + 1], q = rings[Math.min(n, i + 2)], y0 = y + h0, y1 = y + h1, u0 = h1 - p[0], v0 = p[1] - r1, u1 = q[0] - h0, v1 = r0 - q[1], k0 = tone(i / n), k1 = tone((i + 1) / n);
                    for (let k = 0; k < seg; k++) {
                        const s0 = S[k], c0 = K[k], s1 = S[k + 1], c1 = K[k + 1];
                        if (r0 > 0.0005) { spot(x + s0 * r0, y0, z + c0 * r0, s0 * u0, v0, c0 * u0, k0, g); spot(x + s1 * r0, y0, z + c1 * r0, s1 * u0, v0, c1 * u0, k0, g); spot(x + s1 * r1, y1, z + c1 * r1, s1 * u1, v1, c1 * u1, k1, g); }
                        if (r1 > 0.0005) { spot(x + s0 * r0, y0, z + c0 * r0, s0 * u0, v0, c0 * u0, k0, g); spot(x + s1 * r1, y1, z + c1 * r1, s1 * u1, v1, c1 * u1, k1, g); spot(x + s0 * r1, y1, z + c0 * r1, s0 * u1, v1, c0 * u1, k1, g); }
                    }
                }
                return api;
            },
            ball(x, y, z, r, colour, o = {}) { const n = simple ? Math.max(4, Math.ceil((o.steps || 8) * 0.55)) : o.steps || 8, ry = o.ry || r, rings = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; rings.push([Math.sin(a) * ry, Math.max(0, Math.cos(a) * r)]); } return api.lathe(x, y, z, rings, colour, { seg: o.seg || 12, ...o }); },
            tube(x, y, z, h, r0, r1, colour, o = {}) { return api.lathe(x, y, z, [[0, 0], [0.0001, r0], [h, r1], [h + 0.0001, 0]], colour, o); },
            // a small twisty cube with stickers. n = 2 or 3; s = half the size; pick(face, k) = number of the colour
            twisty(x, y, z, s, n = 3, pick, o = {}) {
                if (simple && s < 0.3) n = 2; // so small and so far away: four stickers are enough
                api.box(x, y, z, s * 2, s * 2, s * 2, '#14151c', { cut: s * 0.14 }); const w = s * 2 / n * 0.42, F = [[0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, -1, 0]], L = s * 1.012;
                F.forEach((f, q) => { const u = f[1] ? [1, 0, 0] : [f[2], 0, -f[0]], v = f[1] ? [0, 0, -f[1]] : [0, 1, 0]; for (let i = 0; i < n * n; i++) { const a = ((i % n) - (n - 1) / 2) * s * 2 / n, b = (Math.floor(i / n) - (n - 1) / 2) * s * 2 / n, at = (e, g) => [0, 1, 2].map((k) => [x, y, z][k] + f[k] * L + u[k] * (a + e * w) + v[k] * (b + g * w)); quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), f, hex(CUBE[pick ? pick(q, i) : q]), o.glow || 0); } });
                return api;
            },
            tri(a, b, c, n, colour, glow) { const k = hex(colour); put(a, n, k, glow); put(b, n, k, glow); put(c, n, k, glow); return api; },
            quad(a, b, c, d, n, colour, glow, colour2) { quad(a, b, c, d, n, hex(colour), glow, colour2 && hex(colour2)); return api; }
        };
        return api;
    }

    // ---- The shaders: sun, sky light from above, warm light from the ground, four lamps, a soft shine and mist
    const VS = `
attribute vec3 aPos; attribute vec3 aNor; attribute vec4 aCol;
uniform mat4 uCam; uniform mat4 uAt;
varying vec3 vNor; varying vec3 vWorld; varying vec4 vCol;
void main() { vec4 w = uAt * vec4(aPos, 1.0); vec4 n = uAt * vec4(aNor, 0.0); vNor = n.xyz; vWorld = w.xyz; vCol = aCol; gl_Position = uCam * w; }`;
    const FS = `
precision mediump float;
uniform vec3 uEye; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uGround; uniform vec3 uMist; uniform vec4 uTint; uniform vec4 uLook;
uniform vec4 uLamp0; uniform vec4 uLamp1; uniform vec4 uLamp2; uniform vec3 uLampCol0; uniform vec3 uLampCol1; uniform vec3 uLampCol2;
varying vec3 vNor; varying vec3 vWorld; varying vec4 vCol;
void main() {
  vec3 n = normalize(vNor); vec3 toEye = uEye - vWorld; float far = length(toEye); vec3 e = toEye / far;
  float sun = max(dot(n, uSun), 0.0); float up = n.y * 0.5 + 0.5;
  vec3 light = mix(uGround, uSky, up) + uSunCol * sun;
  vec3 d0 = uLamp0.xyz - vWorld; float l0 = max(1.0 - length(d0) * uLamp0.w, 0.0); light = light + uLampCol0 * (l0 * l0 * (0.35 + 0.65 * max(dot(n, normalize(d0)), 0.0)));
  vec3 d1 = uLamp1.xyz - vWorld; float l1 = max(1.0 - length(d1) * uLamp1.w, 0.0); light = light + uLampCol1 * (l1 * l1 * (0.35 + 0.65 * max(dot(n, normalize(d1)), 0.0)));
  vec3 d2 = uLamp2.xyz - vWorld; float l2 = max(1.0 - length(d2) * uLamp2.w, 0.0); light = light + uLampCol2 * (l2 * l2 * (0.35 + 0.65 * max(dot(n, normalize(d2)), 0.0)));
  vec3 g = floor(vWorld * uLook.z); float grain = fract(sin(dot(g, vec3(12.9, 78.2, 37.7))) * 437.5) - 0.5;
  vec3 col = vCol.rgb * uTint.rgb * (1.0 + grain * uLook.w);
  float shine = pow(max(dot(n, normalize(e + uSun)), 0.0), 40.0) * 0.35 * sun; float rim = pow(1.0 - max(dot(n, e), 0.0), 3.0) * 0.12;
  float glow = clamp(vCol.a + uLook.x, 0.0, 1.0);
  vec3 lit = mix(col * light + uSunCol * shine + uSky * rim, col * 1.25, glow);
  float mist = clamp((far - uLook.y) / (uTint.a * 1000.0 - uLook.y), 0.0, 1.0);
  gl_FragColor = vec4(mix(lit, uMist, mist * mist), uGlass());
}`.replace('uGlass()', 'uGlassA').replace('uniform vec4 uLook;', 'uniform vec4 uLook; uniform float uGlassA;');
    const SKY_VS = `
attribute vec3 aPos; varying vec3 vDir; uniform vec3 uRight; uniform vec3 uUp; uniform vec3 uAhead;
void main() { vDir = uAhead + uRight * aPos.x + uUp * aPos.y; gl_Position = vec4(aPos.xy, 0.9999, 1.0); }`;
    const SKY_FS = `
precision mediump float;
varying vec3 vDir; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uLow; uniform vec3 uSun; uniform vec3 uSunCol; uniform vec2 uStars;
void main() {
  vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0);
  vec3 col = mix(uMid, uTop, pow(h, 0.55)); col = mix(col, uLow, clamp(0.0 - d.y * 5.0, 0.0, 1.0));
  float s = max(dot(d, uSun), 0.0); col = col + uSunCol * (pow(s, 900.0) * 1.6 + pow(s, 12.0) * 0.18);
  vec3 g = floor(d * 90.0); float star = fract(sin(dot(g, vec3(17.3, 59.1, 31.7))) * 917.3); col = col + vec3(1.0, 0.95, 0.85) * (step(0.9965, star) * uStars.x * step(0.05, d.y) * (0.6 + 0.4 * sin(uStars.y * 2.0 + star * 6000.0)));
  gl_FragColor = vec4(col, 1.0);
}`;
    const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // the camera: eye, the point it looks at, how wide it sees (up and down)
    function camera(eye, at, fov, wide, near = 0.05, end = 260) {
        const ahead = norm([at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]]), right = norm(cross(ahead, [0, 1, 0])), up = cross(right, ahead), f = 1 / Math.tan(fov / 2), A = (end + near) / (near - end), B = 2 * end * near / (near - end);
        const V = [right[0], up[0], -ahead[0], 0, right[1], up[1], -ahead[1], 0, right[2], up[2], -ahead[2], 0, -dot(right, eye), -dot(up, eye), dot(ahead, eye), 1], P = [f / wide, 0, 0, 0, 0, f, 0, 0, 0, 0, A, -1, 0, 0, B, 0], M = new Array(16).fill(0);
        for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) M[c * 4 + r] += P[k * 4 + r] * V[c * 4 + k];
        return { M, eye, ahead, right, up, f, wide };
    }
    // a place on the glass (0..1 from the top left) -> the line into the world
    const lineFrom = (cam, x, y) => norm([0, 1, 2].map((k) => cam.ahead[k] + cam.right[k] * (x * 2 - 1) * cam.wide / cam.f + cam.up[k] * (1 - y * 2) / cam.f));
    const project = (cam, p) => { const M = cam.M, w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return w <= 0.05 ? null : [(1 + (M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w) / 2, (1 - (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w) / 2, w]; };
    // where a thing stands: place, turn around y, lean forward, lean to the side, size
    function place(x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx, lean = 0, roll = 0) {
        const c = Math.cos(yaw), s = Math.sin(yaw), cl = Math.cos(lean), sl = Math.sin(lean), cr = Math.cos(roll), sr = Math.sin(roll);
        const X = [c * cr + s * sl * sr, cl * sr, -s * cr + c * sl * sr], Y = [-c * sr + s * sl * cr, cl * cr, s * sr + c * sl * cr], Z = [s * cl, -sl, c * cl];
        return [X[0] * sx, X[1] * sx, X[2] * sx, 0, Y[0] * sy, Y[1] * sy, Y[2] * sy, 0, Z[0] * sz, Z[1] * sz, Z[2] * sz, 0, x, y, z, 1];
    }

    // ---- Drawing
    function painter(canvas) {
        const ask = { alpha: false, antialias: true, powerPreference: 'high-performance' }, gl = canvas.getContext('webgl', ask) || canvas.getContext('experimental-webgl', ask); if (!gl || typeof gl.createShader !== 'function') return null;
        const program = (vs, fs, names) => {
            const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null; gl.attachShader(p, sh); }
            gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; const u = {}; names.forEach((n) => { u[n] = gl.getUniformLocation(p, n); }); return { p, u, a: ['aPos', 'aNor', 'aCol'].map((n) => gl.getAttribLocation(p, n)) };
        };
        const MAIN = ['uCam', 'uAt', 'uEye', 'uSun', 'uSunCol', 'uSky', 'uGround', 'uMist', 'uTint', 'uLook', 'uGlassA', 'uLamp0', 'uLamp1', 'uLamp2', 'uLampCol0', 'uLampCol1', 'uLampCol2'], SKY = ['uRight', 'uUp', 'uAhead', 'uTop', 'uMid', 'uLow', 'uSun', 'uSunCol', 'uStars'];
        const main = program(VS, FS, MAIN), sky = program(SKY_VS, SKY_FS, SKY); if (!main || !sky) return null;
        const skyBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW);
        const loose = gl.createBuffer(); let env = null, last = null, looks = '';
        const point = (buf) => { if (last === buf) return; last = buf; gl.bindBuffer(gl.ARRAY_BUFFER, buf); [[3, 0], [3, 12], [4, 24]].forEach(([n, off], k) => { gl.enableVertexAttribArray(main.a[k]); gl.vertexAttribPointer(main.a[k], n, gl.FLOAT, false, 40, off); }); };
        const state = (o) => { // colour, own light, glass
            const t = o.tint || [1, 1, 1], glass = o.glass === undefined ? 1 : o.glass, key = `${t}|${o.glow || 0}|${glass}|${o.grain === undefined ? 1 : o.grain}`; if (key === looks) return; looks = key;
            gl.uniform4f(main.u.uTint, t[0], t[1], t[2], env.far / 1000); gl.uniform4f(main.u.uLook, o.glow || 0, env.near, env.grainSize || 7, (env.grain === undefined ? 0.10 : env.grain) * (o.grain === undefined ? 1 : o.grain)); gl.uniform1f(main.u.uGlassA, glass);
        };
        const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        return {
            gl, drawn: 0,
            mesh(make) { let b = make; if (typeof make === 'function') make(b = builder()); const buf = gl.createBuffer(), data = b.data instanceof Float32Array ? b.data : new Float32Array(b.data); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); last = null; return { buf, n: data.length / 10 }; },
            drop(mesh) { if (mesh && mesh.buf) { gl.deleteBuffer(mesh.buf); mesh.buf = null; mesh.n = 0; last = null; } },
            // env: sun [direction], sunCol, sky, ground, mist, near, far, top, mid, low, stars, lamps [{at, reach, col}]
            begin(cam, e, time) {
                env = e; looks = ''; last = null; this.drawn = 0; gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.DEPTH_TEST); gl.clearColor(e.mist[0], e.mist[1], e.mist[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
                const sun = norm(e.sun), v3 = (u, v) => gl.uniform3f(u, v[0], v[1], v[2]);
                gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(sky.p); v3(sky.u.uRight, cam.right.map((v) => v * cam.wide / cam.f)); v3(sky.u.uUp, cam.up.map((v) => v / cam.f)); v3(sky.u.uAhead, cam.ahead); v3(sky.u.uTop, e.top); v3(sky.u.uMid, e.mid); v3(sky.u.uLow, e.low || e.mist); v3(sky.u.uSun, sun); v3(sky.u.uSunCol, e.sunCol); gl.uniform2f(sky.u.uStars, e.stars || 0, time % 1000);
                gl.bindBuffer(gl.ARRAY_BUFFER, skyBuf); main.a.forEach((a) => { if (a >= 0 && a !== sky.a[0]) gl.disableVertexAttribArray(a); }); gl.enableVertexAttribArray(sky.a[0]); gl.vertexAttribPointer(sky.a[0], 3, gl.FLOAT, false, 12, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!main.a.includes(sky.a[0])) gl.disableVertexAttribArray(sky.a[0]);
                gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.useProgram(main.p); gl.uniformMatrix4fv(main.u.uCam, false, new Float32Array(cam.M)); v3(main.u.uEye, cam.eye); v3(main.u.uSun, sun); v3(main.u.uSunCol, e.sunCol); v3(main.u.uSky, e.sky); v3(main.u.uGround, e.ground); v3(main.u.uMist, e.mist);
                for (let k = 0; k < 3; k++) { const l = (e.lamps || [])[k]; gl.uniform4f(main.u['uLamp' + k], ...(l ? [...l.at, 1 / l.reach] : [0, -999, 0, 1])); v3(main.u['uLampCol' + k], l ? l.col : [0, 0, 0]); }
            },
            draw(mesh, at, o = {}) { if (!mesh || !mesh.n) return; point(mesh.buf); state(o); gl.uniformMatrix4fv(main.u.uAt, false, new Float32Array(at || ID)); gl.drawArrays(gl.TRIANGLES, 0, mesh.n); this.drawn++; },
            // shapes that are new in every picture
            loose(b, o = {}) { if (!b.data.length) return; const d = new Float32Array(b.data); last = null; gl.bindBuffer(gl.ARRAY_BUFFER, loose); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); point(loose); last = null; state(o); gl.uniformMatrix4fv(main.u.uAt, false, new Float32Array(ID)); gl.drawArrays(gl.TRIANGLES, 0, d.length / 10); this.drawn++; },
            glass(on, bothSides) { if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); if (bothSides) gl.disable(gl.CULL_FACE); } else { gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE); } }
        };
    }

    // ---- The stage of a game. o: canvas, step(dt), draw(painter), size changes, sounds
    const CSS = `.m3-stage{position:relative;width:100%;aspect-ratio:780/480;overflow:hidden;background:#0b1220;touch-action:none;user-select:none;-webkit-user-select:none;font-family:'DynaPuff','Outfit',system-ui,sans-serif;color:#fff;container-type:inline-size}
.m3-stage canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline-offset:-3px}
body.switch-fullscreen-mode .m3-stage{width:100%!important;height:100%!important;height:100cqh!important;aspect-ratio:auto!important}
.m3-stage button{font-family:inherit;touch-action:manipulation;cursor:pointer}
.m3-note{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:20px;font-size:1.1rem;z-index:9;background:#0f172a}`;
    function stage(o) {
        const box = o.box, canvas = o.canvas; if (!box || !canvas) return null;
        if (!stage.styled && document.head) { const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); stage.styled = true; }
        let P = null, lost = false, raf = 0, lastT = 0, slow = 0, detail = 1; const S = { ok: false, get painter() { return P; }, w: 780, h: 480, running: false, time: 0 };
        const start3d = () => { try { P = painter(canvas); } catch (_) { P = null; } S.ok = Boolean(P); if (P && o.load) o.load(P); return S.ok; };
        S.ready = () => { if (P) return true; if (start3d()) return true; if (!S.told) { S.told = true; const n = document.createElement('div'); n.className = 'm3-note'; n.textContent = '🧊 This game needs 3D pictures (WebGL). Please switch them on in your browser, or try another browser.'; box.appendChild(n); } return false; };
        canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); canvas.addEventListener('webglcontextrestored', () => { lost = false; P = null; start3d(); });
        S.fit = () => { const r = box.getBoundingClientRect ? box.getBoundingClientRect() : { width: 780, height: 480 }, k = Math.min(1.75, global.devicePixelRatio || 1) * detail, w = Math.max(160, Math.round((r.width || 780) * k)), h = Math.max(100, Math.round((r.height || 480) * k)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } S.w = r.width || 780; S.h = r.height || 480; S.wide = w / h; };
        S.paint = () => { if (!S.ready() || lost) return false; S.fit(); o.draw(P, S); return true; };
        const frame = (now) => {
            if (!S.running) return; raf = requestAnimationFrame(frame); const gap = Math.min(0.25, Math.max(0, (now - lastT) / 1000)), dt = Math.min(0.05, gap); lastT = now; S.time += dt; o.step(dt);
            if (!S.running) return; S.paint(); slow = slow * 0.95 + gap * 0.05; if (slow > 0.034 && detail > 0.55 && S.time > 2) { detail *= 0.85; slow = 0.02; } // a slow computer gets a smaller picture
        };
        S.go = () => { if (S.running) return; S.running = true; lastT = performance.now(); raf = requestAnimationFrame(frame); }; S.halt = () => { S.running = false; if (raf) cancelAnimationFrame(raf); raf = 0; };
        S.tone = (freq, dur = 0.12, type = 'triangle', gain = 0.10, to, wait = 0) => {
            try { const ac = typeof global.getAudioContext === 'function' ? global.getAudioContext() : null; if (!ac) return; const osc = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait; osc.type = type; osc.frequency.setValueAtTime(Math.max(30, freq), t); if (to) osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur); g.gain.setValueAtTime(Math.max(0.001, gain), t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); osc.connect(g); g.connect(ac.destination); osc.start(t); osc.stop(t + dur + 0.02); } catch (_) {}
        };
        S.tune = (notes, len = 0.09, type = 'triangle', gain = 0.09) => notes.forEach((f, i) => S.tone(f, len * 1.8, type, gain, 0, i * len));
        if (typeof global.ResizeObserver === 'function') { let wait = 0; new global.ResizeObserver(() => { if (wait || S.running || !P || lost) return; wait = requestAnimationFrame(() => { wait = 0; if (S.running || !P || lost || !(box.getBoundingClientRect().width > 9)) return; try { S.paint(); } catch (_) {} }); }).observe(box); } // a game that rests also gets a new picture when its window changes, so nothing looks stretched
        S.at = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / (r.width || 1), (e.clientY - r.top) / (r.height || 1)]; };
        S.label = (paused, id) => { const b = document.getElementById(`btn-${id}-pause`); if (b) { b.classList.toggle('paused', Boolean(paused)); b.textContent = paused ? '▶ Resume' : '⏸️ Pause'; } };
        return S;
    }
    // ---- Walking controls for a game with a person in it: left thumb stick, look around, jump button, keys
    const CONTROL_CSS = `.m3-jump{position:absolute;right:14px;bottom:18px;width:84px;height:84px;border-radius:50%;z-index:3;color:#fff;font-weight:800;font-size:16px;border:3px solid rgba(255,255,255,.75);background:rgba(14,116,190,.7);touch-action:none!important;user-select:none;-webkit-user-select:none;display:none}.m3-touch .m3-jump{display:block}.m3-jump[hidden]{display:none!important}.m3-jump:active{transform:scale(.93)}
.m3-stick{position:absolute;width:104px;height:104px;margin:-52px 0 0 -52px;border-radius:50%;background:rgba(255,255,255,.18);border:3px solid rgba(255,255,255,.5);pointer-events:none;z-index:2}.m3-stick i{position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:rgba(255,255,255,.8)}.m3-stick[hidden]{display:none}`;
    // o: box, canvas, at(e) -> [0..1, 0..1], live() -> is the game running, mine(e) -> is this key press for the game, tap(x, y), key(k, e) -> true if used, up(k)
    function controls(o) {
        const { box, canvas } = o, C = { yaw: 0, pitch: 0.42, held: {}, stick: null, look: null, touch: false, jump: false, low: 0.02, high: 1.35 }; if (!controls.styled && document.head) { const s = document.createElement('style'); s.textContent = CONTROL_CSS; document.head.appendChild(s); controls.styled = true; }
        const part = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; e.hidden = true; e.innerHTML = html; if (box.appendChild) box.appendChild(e); return e; }, btn = part('button', 'm3-jump', '⤴<br>JUMP'), ring = part('div', 'm3-stick', '<i></i>'); btn.type = 'button'; C.button = btn;
        const knob = (x, y) => { const i = ring.firstElementChild; if (i && i.style) i.style.transform = `translate(${(x * 40).toFixed(0)}px,${(y * 40).toFixed(0)}px)`; }, find = (e) => (C.stick && C.stick.id === e.pointerId ? C.stick : C.look && C.look.id === e.pointerId ? C.look : null);
        const finger = () => { if (!C.touch) { C.touch = true; if (box.classList) box.classList.add('m3-touch'); } }; try { if (global.matchMedia && global.matchMedia('(pointer: coarse)').matches) finger(); } catch (_) {} // a phone or a tablet: the JUMP button is there from the first second
        btn.addEventListener('pointerdown', (e) => { if (e.preventDefault) e.preventDefault(); if (o.live()) { C.jump = true; C.held.jump = 1; } }); for (const w of ['pointerup', 'pointercancel', 'pointerleave']) btn.addEventListener(w, () => { delete C.held.jump; });
        canvas.addEventListener('pointerdown', (e) => {
            if (!o.live()) return; if (e.pointerType === 'touch') finger(); try { canvas.setPointerCapture(e.pointerId); } catch (_) {} const [x, y] = o.at(e), p = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: 0, dx: 0, dy: 0, tx: x, ty: y };
            if (e.pointerType === 'touch' && !C.stick && x < 0.45 && y > 0.3) { C.stick = p; const b = box.getBoundingClientRect(); ring.style.left = `${e.clientX - b.left}px`; ring.style.top = `${e.clientY - b.top}px`; knob(0, 0); ring.hidden = false; } else if (!C.look) C.look = p;
        });
        canvas.addEventListener('pointermove', (e) => {
            const p = find(e); if (!p || !o.live()) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.moved = Math.max(p.moved, Math.hypot(e.clientX - p.x0, e.clientY - p.y0));
            if (p === C.stick) { const X = e.clientX - p.x0, Y = e.clientY - p.y0, k = Math.max(44, Math.hypot(X, Y)); p.dx = X / k; p.dy = Y / k; knob(p.dx, p.dy); return; } p.x = e.clientX; p.y = e.clientY; if (p.moved > 5) { C.yaw -= dx * 0.0065; C.pitch = clamp(C.pitch + dy * 0.005, C.low, C.high); }
        });
        const lift = (e, no) => { const p = find(e); if (!p) return; if (p === C.stick) { C.stick = null; ring.hidden = true; } else C.look = null; if (!no && p.moved < 9 && o.tap && o.live()) o.tap(p.tx, p.ty); };
        canvas.addEventListener('pointerup', (e) => lift(e)); canvas.addEventListener('pointercancel', (e) => lift(e, true)); canvas.addEventListener('lostpointercapture', (e) => lift(e, true));
        document.addEventListener('keydown', (e) => {
            if (!o.mine(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = String(e.key || '').toLowerCase(); if (o.key && o.key(k, e)) { e.preventDefault(); return; } if (!o.live() || (e.target && e.target.tagName === 'BUTTON' && (k === ' ' || k === 'enter'))) return;
            if (/^(arrow(left|right|up|down)|[wasdqe])$/.test(k)) { e.preventDefault(); C.held[k] = 1; } else if (k === ' ') { e.preventDefault(); if (!e.repeat) C.jump = true; C.held.jump = 1; }
        });
        document.addEventListener('keyup', (e) => { const k = String(e.key || '').toLowerCase(); delete C.held[k]; if (k === ' ') delete C.held.jump; if (o.up) o.up(k); });
        C.free = () => { C.held = {}; C.stick = null; C.look = null; C.jump = false; ring.hidden = true; }; C.show = (on) => { btn.hidden = !on; }; if (global.addEventListener) global.addEventListener('blur', C.free);
        // where to walk in the world: [x, z], length 0 to 1. Also turns the picture with Q and E
        C.walk = (dt) => {
            const h = C.held; let f = (h.w || h.arrowup ? 1 : 0) - (h.s || h.arrowdown ? 1 : 0), q = (h.d || h.arrowright ? 1 : 0) - (h.a || h.arrowleft ? 1 : 0); if (C.stick) { f = -C.stick.dy; q = C.stick.dx; } C.yaw += ((h.q ? 1 : 0) - (h.e ? 1 : 0)) * dt * 2;
            const len = Math.hypot(f, q); if (len < 0.12) return [0, 0]; const k = Math.min(1, len) / len, s = Math.sin(C.yaw), c = Math.cos(C.yaw); return [(-s * f + c * q) * k, (-c * f - s * q) * k];
        };
        return C;
    }
    global.Mini3D = { builder, camera, lineFrom, project, place, painter, stage, controls, hex, norm, clamp, mix, CUBE, TAU, shaders: { VS, FS, SKY_VS, SKY_FS } };
})(typeof window !== 'undefined' ? window : globalThis);
