// =============================================================================
// 🧊 LOOK 3D: real 3D things for the flat games. The plane of a game stays exactly where it was: a thing that stands on the
//   point (x, y) of the game is drawn on this point, but now it has a height, light and a soft shadow. Rules, fingers and keys never change.
//   const L = Look3D.begin(ctx, W, H, { view, eye, far }); if (L) { L.put(mesh, x, y, { … }); L.end(); } else { the old flat picture }
//   view 'top': you look down on a table. view 'side': you look at a stage, and the things have a depth.
// =============================================================================
(function (global) {
    'use strict';
    const { min, max, abs, sin, cos, sqrt, round } = Math, FLOATS = 20, SHADE = 3;
    let cv = null, gl = null, prog = null, place = null, shape = null, inst = null, lost = 0, wrong = 0, count = 0; const meshes = new Map();
    const VERT = `attribute vec3 aPos; attribute vec3 aNor; attribute vec4 aCol; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC; attribute vec4 iT; attribute vec4 iL;
uniform mat4 uVP; uniform vec3 uUp; uniform vec4 uSlide; varying vec3 vN; varying vec3 vP; varying vec4 vC; varying vec4 vL;
void main() {
  vec4 q = vec4(aPos, 1.0); vec3 p = vec3(dot(iA, q), dot(iB, q), dot(iC, q));
  if (uSlide.w > -9000.0) { float h = dot(p, uUp) - uSlide.w; p = p - uUp * h + uSlide.xyz * max(h, 0.0); }
  vec3 a = vec3(iA.x, iB.x, iC.x), b = vec3(iA.y, iB.y, iC.y), c = vec3(iA.z, iB.z, iC.z);
  vN = a * (aNor.x / max(dot(a, a), 1e-6)) + b * (aNor.y / max(dot(b, b), 1e-6)) + c * (aNor.z / max(dot(c, c), 1e-6));
  vP = p; vC = vec4(aCol.rgb * iT.rgb, clamp(aCol.a + iT.a, 0.0, 1.0)); vL = iL; gl_Position = uVP * vec4(p, 1.0);
}`, FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN; varying vec3 vP; varying vec4 vC; varying vec4 vL; uniform vec3 uSun; uniform vec3 uSunC; uniform vec3 uSky; uniform vec3 uLow; uniform vec3 uEye; uniform vec3 uTop; uniform vec4 uShade;
void main() {
  if (uShade.a > 0.0) { gl_FragColor = vec4(uShade.rgb * uShade.a, uShade.a); return; }
  vec3 n = normalize(vN), v = normalize((uEye - vP) * 0.01), h = normalize(uSun + v); float d = max(dot(n, uSun), 0.0), up = dot(n, uTop) * 0.5 + 0.5, f = max(dot(n, v), 0.0), r = 1.0 - f;
  vec3 o = vC.rgb * (mix(uLow, uSky, up) + uSunC * (d + f * 0.16)) + uSunC * (pow(max(dot(n, h), 0.0), 30.0) * vL.x) + uSky * (r * r * r * r * vL.x * 0.3);
  o = mix(o, vC.rgb * 1.12, vC.a); if (vL.y < 0.995 && dot(n, v) < 0.0) discard; gl_FragColor = vec4(min(o, vec3(1.0)) * vL.y, vL.y);
}`;
    function wake() { // one hidden picture for all games
        if (gl) return true; const M = global.Mini3D; if (lost > 3 || wrong > 2 || !M || !M.builder || typeof document === 'undefined') return false;
        try {
            cv = document.createElement('canvas'); cv.width = cv.height = 16; const o = { alpha: true, premultipliedAlpha: true, antialias: true, stencil: true, depth: true }; let g = cv.getContext('webgl2', o), more = null;
            if (g && typeof g.drawArraysInstanced === 'function') more = { each: (a, n) => g.vertexAttribDivisor(a, n), draw: (n, k) => g.drawArraysInstanced(g.TRIANGLES, 0, n, k) }; else { g = cv.getContext('webgl', o); const x = g && g.getExtension && g.getExtension('ANGLE_instanced_arrays'); if (x) more = { each: (a, n) => x.vertexAttribDivisorANGLE(a, n), draw: (n, k) => x.drawArraysInstancedANGLE(g.TRIANGLES, 0, n, k) }; }
            if (!more) { lost = 9; return false; }
            const part = (t, s) => { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error(`Look3D: ${g.getShaderInfoLog(q)}`); return q; }, p = g.createProgram(); g.attachShader(p, part(g.VERTEX_SHADER, VERT)); g.attachShader(p, part(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(`Look3D: ${g.getProgramInfoLog(p)}`);
            g.useProgram(p); place = {}; for (const k of ['uVP', 'uUp', 'uSlide', 'uSun', 'uSunC', 'uSky', 'uLow', 'uEye', 'uTop', 'uShade']) place[k] = g.getUniformLocation(p, k); shape = {}; for (const k of ['aPos', 'aNor', 'aCol', 'iA', 'iB', 'iC', 'iT', 'iL']) { shape[k] = g.getAttribLocation(p, k); if (shape[k] >= 0) g.enableVertexAttribArray(shape[k]); }
            inst = { ...more, buf: g.createBuffer(), size: 0, data: new Float32Array(FLOATS * 64) }; prog = p; gl = g; meshes.clear();
            if (cv.addEventListener) cv.addEventListener('webglcontextlost', (e) => { if (e && e.preventDefault) e.preventDefault(); gl = null; lost++; meshes.clear(); }); return true;
        } catch (e) { lost = 9; gl = null; if (global.console && console.warn) console.warn(e.message); return false; }
    }
    // ---- shapes: key → { buf, n }. They are built once, with the builder of Mini3D (y = up, the unit is free)
    //   fit: 'mid' = the middle is the point, 'stand' = it stands on the point; both make the longest side 1, so the size is its size in the game
    function mesh(key, build, fit) {
        const old = meshes.get(key); if (old) { old.used = count; return old; } if (!wake()) return null; const b = global.Mini3D.builder(); build(b); const d = Float32Array.from(b.data); if (!d.length) return null;
        if (fit) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < d.length; i += 10) for (let k = 0; k < 3; k++) { lo[k] = min(lo[k], d[i + k]); hi[k] = max(hi[k], d[i + k]); } const q = 1 / max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-6), m = [0, 1, 2].map((k) => (k === 1 && fit === 'stand' ? lo[1] : (lo[k] + hi[k]) / 2)); for (let i = 0; i < d.length; i += 10) for (let k = 0; k < 3; k++) d[i + k] = (d[i + k] - m[k]) * q; }
        if (meshes.size > 420) for (const [k, m] of [...meshes].sort((p, q) => p[1].used - q[1].used).slice(0, 120)) { if (m.used >= count - 2) break; gl.deleteBuffer(m.buf); meshes.delete(k); }
        const m = { buf: gl.createBuffer(), n: d.length / 10, used: count, key }; gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); meshes.set(key, m); return m;
    }
    const near = (v) => round(v * 2) / 2, box = (w, d, h, cut, c = '#ffffff') => mesh(`box ${near(w)} ${near(d)} ${near(h)} ${near(cut)} ${c}`, (b) => b.box(0, h / 2, 0, w, h, d, c, { cut })); // stands on the table: width, depth, height
    const block = (w, h, d, cut, c = '#ffffff') => mesh(`block ${near(w)} ${near(h)} ${near(d)} ${near(cut)} ${c}`, (b) => b.box(0, 0, 0, w, h, d, c, { cut })); // the point is its middle: width, height, depth
    const ball = (r, c = '#ffffff', seg = 20) => mesh(`ball ${near(r)} ${c} ${seg}`, (b) => b.ball(0, 0, 0, r, c, { seg, steps: round(seg * 0.6) }));
    // every thing and every figure of the picture books (apple, rocket, tree, cat …); how: 'mid' or 'stand'
    const book = () => { const A = global.BookArt; return A && A._in ? A._in : null; }, thing = (name, how = 'mid', c) => (book() ? mesh(`thing ${name} ${how} ${c || ''}`, (b) => book().putThing(book().pencil(b), { name, at: [0, 0, 0], ...(c ? { c } : {}) }), how) : null);
    const actor = (o, how = 'mid') => (book() ? mesh(`actor ${how} ${JSON.stringify(o)}`, (b) => book().actor(b, { x: 0, y: 0, z: 0, yaw: 0, ...o }), how) : null);
    const colour = (c) => global.Mini3D.hex(c);

    // ---- one picture
    const LIGHT = { top: { sun: [-0.45, 0.8, 0.3], up: [0, 1, 0] }, side: { sun: [-0.42, 0.72, 0.55], up: [0, 0, 1] } }, ONE = [1, 1, 1];
    const clock = () => (global.performance && performance.now ? performance.now() : 0); let now = null, slow = 0, last = 0, beat = 0, asked = false, detail = 1, calm = 0, tired = 0, still = false, busy = 0, over = null; const L = {
        mesh, box, block, ball, thing, actor,
        // x, y = the place in the game. z = height over the table (or towards you on a stage). size, sx, sy, sz = how big; turn = like ctx.rotate; yaw, lean, roll = more turns; m = an own turn [9 numbers], shadow = false or a simpler shape that throws the shadow (a shape can also bring one along: m.cast)
        put(m, x, y, o = {}) {
            if (!m || !now) return L; const side = now.side, k = o.size === undefined ? 1 : o.size, kx = k * (o.sx || 1), ky = k * (o.sy || 1), kz = k * (o.sz || 1); let R = o.m;
            if (!R) { const a = -(o.turn || 0), w = o.yaw || 0, e = o.lean || 0, r = o.roll || 0; if (!w && !e && !r) { const c = cos(a), s = sin(a); R = side ? [c, -s, 0, s, c, 0, 0, 0, 1] : [c, 0, s, 0, 1, 0, -s, 0, c]; } else R = side ? mul(turnZ(a + r), mul(turnY(w), turnX(e))) : mul(turnY(a + w), mul(turnX(e), turnZ(r))); }
            const X = x, Y = side ? -y : o.z || 0, Z = side ? o.z || 0 : y, t = o.tint ? colour(o.tint) : ONE, glass = o.alpha !== undefined && o.alpha < 0.995, list = glass ? now.glass : now.solid; let l = list.get(m); if (!l) list.set(m, l = []); m.used = count;
            l.push(R[0] * kx, R[1] * ky, R[2] * kz, X, R[3] * kx, R[4] * ky, R[5] * kz, Y, R[6] * kx, R[7] * ky, R[8] * kz, Z, t[0], t[1], t[2], o.glow || 0, o.gloss === undefined ? 0.28 : o.gloss, glass ? max(0, o.alpha) : 1, o.shadow === false ? 0 : 1, 0); if (o.shadow !== false && !glass) { const q = o.shadow && o.shadow.buf ? o.shadow : m.cast || m; q.used = count; let s = now.cast.get(q); if (!s) now.cast.set(q, s = []); for (let i = l.length - FLOATS; i < l.length; i++) s.push(l[i]); } return L;
        },
        at(x, y, z = 0) { const k = now.D / max(1, now.D - z); return [now.ex + (x - now.ex) * k, now.ey + (y - now.ey) * k, k]; }, // where a point of the 3D world is in the flat picture: for words and sparks
        end() {
            const n = now; now = null; if (!n || !gl) return false; try { paint(n); } catch (e) { wrong++; gl = null; meshes.clear(); if (global.console && console.warn) console.warn('Look3D', e); return false; } if (!gl) return false;
            const c = n.ctx; c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.shadowBlur = 0; c.drawImage(cv, 0, 0, n.w, n.h, 0, 0, n.W, n.H); c.restore(); return true;
        }
    };
    const mul = (a, b) => [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j])), turnX = (a) => [1, 0, 0, 0, cos(a), -sin(a), 0, sin(a), cos(a)], turnY = (a) => [cos(a), 0, sin(a), 0, 1, 0, -sin(a), 0, cos(a)], turnZ = (a) => [cos(a), -sin(a), 0, sin(a), cos(a), 0, 0, 0, 1];
    // o: view 'top' or 'side', eye [x, y] = over which point you stand (default: a little below the middle), far = how far away you are, high and low = the highest and the deepest thing, wall = where shadows fall (side), shade = how dark they are, sun, sky, ground, sunCol
    function begin(ctx, W, H, o = {}) {
        if (!ctx || !(W > 0 && H > 0) || !wake()) return null; if (gl.isContextLost && gl.isContextLost()) { gl = null; lost++; return null; } count++;
        const t = clock(), gap = (beat > last ? beat : t) - last; last = still ? 0 : t; if (!asked && global.requestAnimationFrame) { asked = true; global.requestAnimationFrame(() => { asked = false; beat = clock(); }); } // a calm game draws only when you tap: what counts is how long the browser needs until the next picture, not how long you think
        if (!still && gap > 4 && gap < 250) { slow += (gap - slow) * 0.05; calm += gap; tired = slow > 75 && detail < 0.56 ? tired + gap : 0; if (calm > 2200) { if (slow > 36 && detail > 0.55) { detail -= 0.15; calm = 0; } else if (slow < 19 && detail < 1) { detail = min(1, detail + 0.15); calm = -6000; } } } // a slow computer gets a smaller picture (and the old flat pictures when 7 seconds with the smallest one are still much too slow)
        const side = o.view === 'side', S = LIGHT[side ? 'side' : 'top'], T = ctx.getTransform ? ctx.getTransform() : null, kx = T ? sqrt(T.a * T.a + T.b * T.b) || 1 : 1, k = min(kx, 1600 / W) * detail, D = o.far || max(W, H) * 1.6, eye = o.eye || [W / 2, side ? H * 0.42 : H * 0.86], sun = o.sun || S.sun, l = Math.hypot(...sun);
        now = { ctx, W, H, side, w: max(16, round(W * k)), h: max(16, round(H * k)), D, ex: eye[0], ey: eye[1], high: o.high || D * 0.5, low: o.low || D * 0.4, wall: o.wall || 0, shade: o.shade === undefined ? 0.34 : o.shade, sun: sun.map((v) => v / l), up: S.up, sky: o.sky || [0.58, 0.62, 0.7], ground: o.ground || [0.33, 0.32, 0.36], sunCol: o.sunCol || [0.62, 0.58, 0.5], solid: new Map(), glass: new Map(), cast: new Map() }; return L;
    }
    function paint(n) {
        const g = gl; if (cv.width < n.w || cv.height < n.h || cv.width > n.w * 2.2) { cv.width = n.w; cv.height = n.h; } n.y0 = cv.height - n.h; g.viewport(0, n.y0, n.w, n.h); g.useProgram(prog); g.disable(g.SCISSOR_TEST); g.stencilMask(255); g.depthMask(true); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT);
        // the plane of the game fills the picture exactly: X = 2x / W - 1, Y = 1 - 2y / H; higher things move away from the point below the eye
        const { W, H, D, ex, ey, side } = n, a = max(D * 0.06, D - n.high), b = D + n.low, c1 = (b + a) / (b - a), c2 = 2 * a * b / (b - a), kx = -(2 * ex / W - 1) / D, ky = -(1 - 2 * ey / H) / D, kz = -c1 / D, z0 = c1 - c2 / D; // columns of the matrix
        g.uniformMatrix4fv(place.uVP, false, side ? [2 / W, 0, 0, 0, 0, 2 / H, 0, 0, kx, ky, kz, -1 / D, -1, 1, z0, 1] : [2 / W, 0, 0, 0, kx, ky, kz, -1 / D, 0, -2 / H, 0, 0, -1, 1, z0, 1]);
        g.uniform3f(place.uUp, ...n.up); g.uniform3f(place.uSun, ...n.sun); g.uniform3f(place.uSunC, ...n.sunCol); g.uniform3f(place.uSky, ...n.sky); g.uniform3f(place.uLow, ...n.ground); g.uniform3f(place.uTop, 0, 1, 0); g.uniform3f(place.uEye, ...(side ? [ex, -ey, D] : [ex, D, ey])); g.uniform4f(place.uSlide, 0, 0, 0, -9999); g.uniform4f(place.uShade, 0, 0, 0, 0);
        g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.disable(g.STENCIL_TEST); g.disable(g.CULL_FACE); all(n.solid);
        g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false);
        if (n.shade > 0 && n.cast.size) { // a soft shadow = three thin ones from three near suns, and every point gets each of them one time only
            const thin = 1 - (1 - min(0.95, n.shade)) ** (1 / SHADE), [x, y, z] = n.sun, down = side ? max(0.2, z) : max(0.2, y); g.enable(g.STENCIL_TEST); g.uniform4f(place.uShade, 0.02, 0.03, 0.09, thin);
            for (let i = 0; i < SHADE; i++) { const k = 1 + (i - 1) * 0.16, j = (i - 1) * 0.07; g.stencilMask(1 << i); g.stencilFunc(g.EQUAL, 0, 1 << i); g.stencilOp(g.KEEP, g.KEEP, g.INVERT); if (side) g.uniform4f(place.uSlide, -x / down * k + j, -y / down * k, 0, n.wall); else g.uniform4f(place.uSlide, -x / down * k + j, 0, -z / down * k, 0); all(n.cast); } g.disable(g.STENCIL_TEST); g.uniform4f(place.uShade, 0, 0, 0, 0); g.uniform4f(place.uSlide, 0, 0, 0, -9999);
        }
        if (n.glass.size) all(n.glass); g.depthMask(true);
    }
    function all(list) { // every shape one time, with all its places
        const g = gl; for (const [m, l] of list) {
            const k = l.length / FLOATS; if (!k) continue; if (inst.data.length < l.length) inst.data = new Float32Array(l.length * 2); inst.data.set(l); const part = inst.data.subarray(0, l.length);
            g.bindBuffer(g.ARRAY_BUFFER, m.buf); for (const [a, size, at] of [['aPos', 3, 0], ['aNor', 3, 12], ['aCol', 4, 24]]) if (shape[a] >= 0) { g.vertexAttribPointer(shape[a], size, g.FLOAT, false, 40, at); inst.each(shape[a], 0); }
            g.bindBuffer(g.ARRAY_BUFFER, inst.buf); g.bufferData(g.ARRAY_BUFFER, part, g.DYNAMIC_DRAW); ['iA', 'iB', 'iC', 'iT', 'iL'].forEach((a, i) => { if (shape[a] >= 0) { g.vertexAttribPointer(shape[a], 4, g.FLOAT, false, FLOATS * 4, i * 16); inst.each(shape[a], 1); } }); inst.draw(m.n, k);
        }
    }
    // ---- the games: Look3D.game('snake', (L, ctx, W, H, s, t) => { … }) paints one picture. L.start({ view … }) begins the 3D part; without 3D the game draws its old flat picture
    // Every game with such a picture gets the button 🧊 3D / 🖼️ 2D of the older 3D games, with the same setting
    // The games of the catalog (m_…) share one stage, so they share one button too
    const painters = {}, asks = {}, mounted = {}, keyOf = (id) => (/^m_/.test(id) ? 'mega200' : id), want = (id) => { const C = global.Cube3D; return !(C && C.isEnabled) || C.isEnabled(keyOf(id)); }, set = (id, v) => { if (global.Cube3D && global.Cube3D.setEnabled) global.Cube3D.setEnabled(keyOf(id), v); };
    function again(id) { // the button: a game that waits for a tap paints itself only after a pause
        const g = global.ExtraArcadeGames && global.ExtraArcadeGames.registry && global.ExtraArcadeGames.registry[id], t = clock(), runs = () => g && g.isActive && g.isActive();
        if (!runs()) { if (typeof global.paintIdleGame === 'function') global.paintIdleGame(id); return; }
        setTimeout(() => { if (!(asks[id] > t) && runs() && !g.isPaused()) { g.togglePause(); g.togglePause(); } }, 120);
    }
    const game = (id, fn) => { const k = keyOf(id); if (!mounted[k] && global.Cube3D && global.Cube3D.mountToggle) { mounted[k] = true; try { global.Cube3D.mountToggle(k, () => { if (k === id) again(id); }); } catch (_) {} } painters[id] = fn; }, // the catalog paints all the time, so it needs no help after the button
         has = (id) => Boolean(painters[id]), on = (id) => has(id) && tired < 7000 && want(id) && wake();

    function draw(id, ctx, W, H, s = {}) {
        asks[id] = clock(); if (!on(id)) { if (over === ctx) over = null; return false; } const t = (global.performance && performance.now ? performance.now() : Date.now()) / 1000, kit = { ...L, start: (o) => { const q = begin(ctx, W, H, o); if (!q) throw 0; return q; } };
        ctx.save(); busy++; try { painters[id](kit, ctx, W, H, s, t); if (now) kit.end(); ctx.restore(); busy--; over = ctx; return true; } catch (e) { now = null; busy--; if (over === ctx) over = null; ctx.restore(); if (e) { delete painters[id]; if (global.console && console.warn) console.warn(`Look3D ${id}`, e); } return false; }
    }
    global.Look3D = { begin, game, has, on, set, draw, mesh, box, block, ball, thing, actor, colour, plain(paint) { busy++; try { paint(); } finally { busy--; } }, quiet(v) { still = Boolean(v); }, onTop: (ctx) => over === ctx, get busy() { return busy > 0; }, get ready() { return wake(); }, get detail() { return detail; }, _in: { meshes, VERT, FRAG, painters, reset() { gl = null; lost = wrong = 0; slow = last = beat = calm = tired = busy = 0; asked = false; detail = 1; meshes.clear(); }, get tired() { return tired; } } };
})(typeof window !== 'undefined' ? window : globalThis);
