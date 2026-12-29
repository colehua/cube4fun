// =========================================================================
// 🧊 The big 3D cube of the home page. No library: one small WebGL program.
// Drag a sticker to turn a layer, drag next to the cube to look around.
// =========================================================================
(function () {
    'use strict';

    // ---- the puzzle: 26 pieces. home = where the piece belongs, pos = where it is, m = how it is turned (3x3, columns)
    const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const COLOURS = [[0.72, 0.03, 0.05], [1.0, 0.28, 0.02], [0.94, 0.95, 0.96], [1.0, 0.80, 0.02], [0.01, 0.50, 0.17], [0.02, 0.17, 0.66]]; // +x red, -x orange, +y white, -y yellow, +z green, -z blue
    const turned = (v, axis, dir) => { const a = (axis + 1) % 3, b = (axis + 2) % 3, r = v.slice(); r[a] = -dir * v[b]; r[b] = dir * v[a]; return r; };

    function createPuzzle() {
        const pieces = [];
        for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) pieces.push({ home: [x, y, z], pos: [x, y, z], m: AXES.map((c) => c.slice()) });
        return {
            pieces,
            turn(axis, layer, dir) {
                for (const p of pieces) if (p.pos[axis] === layer) { p.pos = turned(p.pos, axis, dir); p.m = p.m.map((c) => turned(c, axis, dir)); }
            },
            // the colour number that shows on each of the 54 places
            stickers() {
                const out = [];
                for (let axis = 0; axis < 3; axis++) for (const s of [1, -1]) for (const p of pieces) {
                    if (p.pos[axis] !== s) continue;
                    const own = p.m.findIndex((c) => c[axis] !== 0);
                    out.push([axis * 2 + (s < 0 ? 1 : 0), own * 2 + (p.m[own][axis] * s < 0 ? 1 : 0)]);
                }
                return out;
            },
            solved() { const seen = {}; return this.stickers().every(([side, colour]) => (seen[side] === undefined ? (seen[side] = colour, true) : seen[side] === colour)); }
        };
    }
    // R R -> R2, R R' -> nothing: the way back is short
    function shortWay(moves) {
        const out = [];
        for (const [axis, layer, dir] of moves) {
            const last = out[out.length - 1];
            if (last && last[0] === axis && last[1] === layer) { last[2] = (last[2] + dir + 6) % 4 - 2; if (last[2] === -2) last[2] = 2; if (last[2] === 0) out.pop(); } else out.push([axis, layer, dir]);
        }
        return out;
    }
    function randomMoves(n) {
        const out = [];
        while (out.length < n) { const m = [Math.floor(Math.random() * 3), Math.random() < 0.5 ? 1 : -1, Math.random() < 0.5 ? 1 : -1]; if (!out.length || out[out.length - 1][0] !== m[0]) out.push(m); }
        return out;
    }
    const api = { createPuzzle, shortWay, randomMoves, COLOURS };
    window.HomeCube = api;

    // ---- small matrices, 3x3 in columns
    const mul = (a, b) => { const r = new Array(9); for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r[c * 3 + i] = a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2]; return r; };
    const around = (axis, t) => { const s = Math.sin(t), c = Math.cos(t); return axis === 0 ? [1, 0, 0, 0, c, s, 0, -s, c] : axis === 1 ? [c, 0, -s, 0, 1, 0, s, 0, c] : [c, s, 0, -s, c, 0, 0, 0, 1]; };
    const times = (m, v) => [0, 1, 2].map((i) => m[i] * v[0] + m[3 + i] * v[1] + m[6 + i] * v[2]);
    const back = (m, v) => [0, 1, 2].map((i) => m[i * 3] * v[0] + m[i * 3 + 1] * v[1] + m[i * 3 + 2] * v[2]);

    // ---- free turn: the cube is one 3x3 matrix that follows the finger, so every side can come to the top or to the bottom
    const tidy = (m) => { // many small turns make small errors: keep the three directions straight and of length 1
        const x = m.slice(0, 3), lx = Math.hypot(...x), a = x.map((v) => v / lx), y = m.slice(3, 6), d = a[0] * y[0] + a[1] * y[1] + a[2] * y[2], q = y.map((v, i) => v - d * a[i]), ly = Math.hypot(...q), b = q.map((v) => v / ly);
        return [...a, ...b, a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    };
    const roll = (view, right, down) => tidy(mul(mul(around(0, down), around(1, right)), view)); // right and down: as you see them on the screen
    // a part of the way from one view to another, k = 0 to 1
    function between(a, b, k) {
        const t = [0, 1, 2].map((i) => a.slice(i * 3, i * 3 + 3)), d = new Array(9).fill(0); // d = b * (a turned back)
        for (let i = 0; i < 3; i++) for (let c = 0; c < 3; c++) for (let q = 0; q < 3; q++) d[c * 3 + i] += b[q * 3 + i] * t[q][c];
        const angle = Math.acos(Math.max(-1, Math.min(1, (d[0] + d[4] + d[8] - 1) / 2))); if (angle < 1e-4) return b.slice();
        let n = [d[5] - d[7], d[6] - d[2], d[1] - d[3]]; const l = Math.hypot(...n);
        if (l > 1e-3) n = n.map((v) => v / l); else { const w = [d[0], d[4], d[8]], m = w.indexOf(Math.max(...w)), z = [d[m * 3], d[m * 3 + 1], d[m * 3 + 2]]; z[m] += 1; const h = Math.hypot(...z); n = z.map((v) => v / h); } // exactly half a turn
        const s = Math.sin(angle * k), c = Math.cos(angle * k), o = 1 - c, [x, y, z] = n;
        return tidy(mul([c + x * x * o, x * y * o + z * s, x * z * o - y * s, x * y * o - z * s, c + y * y * o, y * z * o + x * s, x * z * o + y * s, y * z * o - x * s, c + z * z * o], a));
    }
    // ---- a turn with a stop: left and right goes round and round, up and down stops before the side above could come to the bottom
    const STOP = 1.30; // how far you can tilt it
    const lift = (axis, s) => (axis === 1 ? (s > 0 ? around(0, 0) : around(2, Math.PI)) : axis === 0 ? around(2, s * Math.PI / 2) : around(0, s * -Math.PI / 2)); // brings this side to the top
    // yaw, pitch: how you look at it. top: the side (a direction, like [0, -1, 0]) that can never come to the bottom
    function turntable(top, yaw, pitch) {
        let side = null;
        const o = { yaw, pitch, top: null, stopped: 0, view: () => mul(mul(around(0, o.pitch), around(1, o.yaw)), side) };
        o.lift = (t) => { const axis = t.findIndex((v) => v); o.top = t.slice(); side = lift(axis, t[axis]); };
        o.move = (right, down) => { const p = o.pitch + down; o.yaw += right; o.pitch = Math.max(-STOP, Math.min(STOP, p)); o.stopped = Math.abs(p) > STOP ? Math.sign(p) : 0; return o.stopped; };
        // another side goes up: from the four ways to stand like that, the one that needs the shortest turn from the view of now
        o.hold = (t, now, yaw0, pitch0) => { let best = null, near = -9; o.lift(t); o.pitch = pitch0; for (let k = 0; k < 4; k++) { o.yaw = yaw0 + k * Math.PI / 2; const same = o.view().reduce((n, c, i) => n + c * now[i], 0); if (same > near + 1e-6) { near = same; best = o.yaw; } } o.yaw = best; };
        o.lift(top); return o;
    }
    Object.assign(api, { roll, between, turntable, STOP });

    const LIGHT = `
        vec3 studio(vec3 d) { // the room that the plastic mirrors: a big lamp above, one at each side, a soft floor
            float up = d.y * 0.5 + 0.5;
            vec3 c = mix(vec3(0.05, 0.05, 0.10), vec3(0.24, 0.30, 0.50), up);
            vec2 a = d.xz / max(0.15, d.y + 0.25);
            c += vec3(1.75, 1.70, 1.60) * smoothstep(0.75, 0.55, abs(a.x + 0.25)) * smoothstep(0.62, 0.45, abs(a.y - 0.35)) * step(0.05, d.y);
            c += vec3(0.55, 0.75, 1.25) * smoothstep(0.30, 0.12, abs(d.y - 0.12)) * smoothstep(0.55, 0.85, -d.x);
            c += vec3(1.20, 0.55, 0.85) * smoothstep(0.34, 0.10, abs(d.y + 0.02)) * smoothstep(0.62, 0.90, d.x);
            return c;
        }`;
    const VS = `
        attribute vec3 aPos; attribute vec3 aNor; attribute vec3 aFace;
        uniform mat3 uTurn; uniform mat3 uLook; uniform vec3 uMove; uniform vec2 uLens; uniform float uSize; // uSize: how big one piece is
        varying vec3 vNor; varying vec3 vPos; varying vec3 vFace; varying vec3 vIn;
        void main() {
            vec3 p = uLook * (uTurn * (aPos * uSize + uMove));
            vNor = uLook * (uTurn * aNor); vPos = p; vFace = aFace; vIn = uTurn * (aPos * uSize + uMove);
            float z = 10.0 - p.z;
            gl_Position = vec4(p.xy * uLens, (z - 8.0) * 0.2 * z * 0.5, z);
        }`;
    const FS = `
        precision highp float;
        varying vec3 vNor; varying vec3 vPos; varying vec3 vFace; varying vec3 vIn;
        uniform vec3 uCol[6]; uniform float uSize;
        ${LIGHT}
        void main() {
            vec3 n = normalize(vNor), eye = normalize(vec3(0.0, 0.0, 10.0) - vPos);
            vec2 q = abs(vFace.xy) - 0.265; // the sticker: a square with round corners
            float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.145;
            vec3 paint = vec3(-1.0);
            for (int i = 0; i < 6; i++) if (abs(float(i) - vFace.z) < 0.5) paint = uCol[i];
            float has = step(0.0, paint.r) * smoothstep(0.012, -0.004, edge);
            vec3 base = mix(vec3(0.018, 0.018, 0.022), max(paint, 0.0), has);
            float rim = smoothstep(0.035, 0.0, abs(edge - 0.012)) * step(0.0, paint.r); // a fine line around each sticker
            base *= 1.0 - 0.45 * rim;
            vec3 key = normalize(vec3(-0.45, 0.85, 0.62));
            float day = max(0.0, dot(n, key)), sky = 0.5 + 0.5 * n.y;
            float deep = clamp((1.5 + 0.06 * uSize - max(max(abs(vIn.x), abs(vIn.y)), abs(vIn.z))) * 2.2 / uSize, 0.0, 0.85); // dark between the pieces
            vec3 c = base * (0.30 + 0.42 * sky + 0.95 * day);
            float fres = pow(1.0 - max(0.0, dot(n, eye)), 4.0);
            vec3 mirror = studio(reflect(-eye, n));
            c += mirror * (0.045 + 0.50 * fres) * mix(0.8, 1.0, has);
            c += vec3(1.0, 0.98, 0.92) * pow(max(0.0, dot(n, normalize(key + eye))), 90.0) * 0.55;
            c *= 1.0 - deep;
            c = c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14);
            gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
        }`;
    const FLOOR_VS = 'attribute vec2 aPos; uniform vec2 uLens; varying vec2 vAt; void main() { vAt = aPos; vec3 p = vec3(aPos.x * 5.5, -2.95, aPos.y * 4.0); float z = 10.0 - p.z; gl_Position = vec4((p.xy + vec2(0.0, 0.0)) * uLens, z * 0.98, z); }';
    const FLOOR_FS = 'precision mediump float; varying vec2 vAt; uniform float uTilt; void main() { float d = length(vAt * vec2(1.0, 1.05)); float s = smoothstep(0.95, 0.0, d); gl_FragColor = vec4(0.0, 0.0, 0.02, 0.62 * s * s); }';

    // a box with round edges: 6 sides, each a small net
    function roundBox(half, round, n) {
        const pos = [], idx = [];
        for (let axis = 0; axis < 3; axis++) for (const s of [1, -1]) {
            const first = pos.length / 9, u = (axis + 1) % 3, v = (axis + 2) % 3;
            for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
                const spread = (k) => { const t = k / n * 2 - 1; return Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.8)) * half; }, p = [0, 0, 0];
                p[axis] = s * half; p[u] = spread(i) * s; p[v] = spread(j);
                const core = p.map((c) => Math.max(-(half - round), Math.min(half - round, c))), d = p.map((c, k) => c - core[k]), l = Math.hypot(d[0], d[1], d[2]) || 1, nor = d.map((c) => c / l);
                pos.push(core[0] + nor[0] * round, core[1] + nor[1] * round, core[2] + nor[2] * round, nor[0], nor[1], nor[2], p[u], p[v], axis * 2 + (s < 0 ? 1 : 0));
            }
            for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = first + j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
        }
        return { pos: new Float32Array(pos), idx: new Uint16Array(idx) };
    }
    Object.assign(api, { roundBox, VS, FS, FLOOR_VS, FLOOR_FS }); // play-cube.js uses the same plastic

    // the colour is a small painted picture of a sticker: a dark mode (of this site or of the browser) can never change it
    function paintSticker(rgb) {
        const p = document.createElement('canvas'); p.width = p.height = 96; p.setAttribute('aria-hidden', 'true');
        const x = p.getContext('2d'); if (!x || !x.createLinearGradient) return p;
        x.fillStyle = 'rgb(' + rgb + ')'; x.fillRect(0, 0, 96, 96);
        const light = x.createLinearGradient(0, 0, 0, 96); light.addColorStop(0, 'rgba(255,255,255,0.42)'); light.addColorStop(0.36, 'rgba(255,255,255,0.08)'); light.addColorStop(0.6, 'rgba(0,0,0,0)'); light.addColorStop(1, 'rgba(0,0,0,0.13)');
        x.fillStyle = light; x.fillRect(0, 0, 96, 96); return p;
    }
    const screenColour = (k) => COLOURS[k].map((v) => Math.round(255 * Math.pow(v, 0.45)));
    Object.assign(api, { paintSticker, screenColour });

    function start() {
        const canvas = document.getElementById('home-cube');
        if (!canvas || typeof canvas.getContext !== 'function') return;
        const say = document.getElementById('home-cube-say'), stage = canvas.parentElement;
        const gl = canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'low-power' });
        if (!gl) { if (stage) stage.classList.add('no-3d'); return; }

        let prog, floorProg, at, box, vbo, ibo, floorBuf;
        function build() {
            const make = (vs, fs) => {
                const p = gl.createProgram();
                for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
                gl.linkProgram(p);
                return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
            };
            prog = make(VS, FS); floorProg = make(FLOOR_VS, FLOOR_FS);
            if (!prog) { if (stage) stage.classList.add('no-3d'); return false; }
            at = { pos: gl.getAttribLocation(prog, 'aPos'), nor: gl.getAttribLocation(prog, 'aNor'), face: gl.getAttribLocation(prog, 'aFace') };
            for (const n of ['uTurn', 'uLook', 'uMove', 'uLens', 'uCol', 'uSize']) at[n] = gl.getUniformLocation(prog, n);
            box = roundBox(0.488, 0.085, 10);
            vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, box.pos, gl.STATIC_DRAW);
            ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, box.idx, gl.STATIC_DRAW);
            floorBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, floorBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
            return true;
        }
        if (!build()) return;

        const calm = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches), YAW = -0.62;
        const puzzle = createPuzzle();
        let goal = null, table = turntable([0, -1, 0], YAW, 0.50), view = table.view(), held = 3, spin = 0, fall = 0, turn = null, queue = [], history = [], seen = true, frame = 0, last = 0, idle = 0, demo = !calm, playing = false, moves = 0, t0 = 0, lens = [1, 1], grab = null, lost = false;
        const tell = (text) => { if (say) say.textContent = text; };
        const wake = () => { if (!frame && seen && !lost) { last = 0; frame = requestAnimationFrame(tick); } };

        function click() { // a short click of plastic, only after you touched the cube
            try {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return;
                const ac = api.sound || (api.sound = new AC()), len = Math.floor(ac.sampleRate * 0.035), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
                for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
                const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0.16; s.buffer = buf; s.connect(g); g.connect(ac.destination); s.start();
            } catch (_) { /* no sound here */ }
        }
        const push = (list, fast, who) => { for (const [axis, layer, dir] of list) queue.push({ axis, layer, dir, fast, who }); wake(); };

        function finished(t) {
            const n = Math.abs(t.dir), s = Math.sign(t.dir);
            for (let i = 0; i < n; i++) puzzle.turn(t.axis, t.layer, s);
            history = shortWay(history.concat([[t.axis, t.layer, t.dir]]));
            if (t.who === 'you') {
                click();
                if (playing) {
                    if (!moves) t0 = Date.now();
                    moves++;
                    if (puzzle.solved()) {
                        const sec = Math.round((Date.now() - t0) / 1000);
                        playing = false; history = []; spin = 9;
                        tell('🎉 SOLVED! ' + moves + ' turns, ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + '. You are a real cuber!');
                        party();
                    } else tell('🧩 ' + moves + (moves === 1 ? ' turn' : ' turns') + '... you can do it!');
                }
            } else if (t.who === 'solve' && !queue.length && puzzle.solved()) { history = []; tell('✨ Solved! Press Scramble and try it yourself.'); spin = 5; }
        }
        function party() {
            if (calm || !stage || typeof stage.animate !== 'function') return;
            for (let i = 0; i < 26; i++) {
                const e = document.createElement('i'), c = COLOURS[i % 6].map((v) => Math.round(255 * Math.pow(v, 0.45)));
                e.className = 'home-confetti'; e.style.background = 'rgb(' + c + ')'; e.style.left = 50 + (Math.random() - 0.5) * 30 + '%';
                stage.appendChild(e);
                e.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: 'translate(' + (Math.random() - 0.5) * 420 + 'px,' + (-60 - Math.random() * 160) + 'px) rotate(300deg)', opacity: 1, offset: 0.4 }, { transform: 'translate(' + (Math.random() - 0.5) * 520 + 'px,260px) rotate(900deg)', opacity: 0 }], { duration: 1500 + Math.random() * 900, easing: 'ease-out' }).onfinish = () => e.remove();
            }
        }

        function draw() {
            const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
            if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
            const f = 3.45; lens = w > h ? [f * h / w, f] : [f, f * w / h];
            gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            if (floorProg) {
                gl.useProgram(floorProg); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
                const a = gl.getAttribLocation(floorProg, 'aPos'); gl.bindBuffer(gl.ARRAY_BUFFER, floorBuf); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
                gl.uniform2f(gl.getUniformLocation(floorProg, 'uLens'), lens[0], lens[1]); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disableVertexAttribArray(a); gl.disable(gl.BLEND);
            }
            gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
            gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
            [[at.pos, 0], [at.nor, 12], [at.face, 24]].forEach(([a, off]) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, off); });
            gl.uniformMatrix3fv(at.uLook, false, view); gl.uniform2f(at.uLens, lens[0], lens[1]); gl.uniform1f(at.uSize, 1);
            const live = turn || (grab && grab.layer !== undefined ? grab : null);
            for (const p of puzzle.pieces) {
                let m = [].concat(p.m[0], p.m[1], p.m[2]);
                if (live && p.pos[live.axis] === live.layer) m = mul(around(live.axis, live.angle), m);
                const cols = new Float32Array(18).fill(-1);
                for (let axis = 0; axis < 3; axis++) if (p.home[axis]) cols.set(COLOURS[axis * 2 + (p.home[axis] < 0 ? 1 : 0)], (axis * 2 + (p.home[axis] < 0 ? 1 : 0)) * 3);
                gl.uniformMatrix3fv(at.uTurn, false, m); gl.uniform3f(at.uMove, p.home[0], p.home[1], p.home[2]); gl.uniform3fv(at.uCol, cols);
                gl.drawElements(gl.TRIANGLES, box.idx.length, gl.UNSIGNED_SHORT, 0);
            }
        }

        function tick(now) {
            frame = 0;
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
            if (!turn && queue.length) { const q = queue.shift(); turn = { axis: q.axis, layer: q.layer, dir: q.dir, who: q.who, angle: q.from || 0, from: q.from || 0, t: 0, long: (q.fast ? 0.11 : 0.34) * (Math.abs(q.dir) === 2 ? 1.5 : 1) }; }
            if (turn) {
                turn.t += dt / turn.long; const k = Math.min(1, turn.t), e = k * k * (3 - 2 * k), end = turn.dir * Math.PI / 2;
                turn.angle = turn.from + (end - turn.from) * e;
                if (k >= 1) { const done = turn; turn = null; if (done.dir) finished(done); }
            }
            if (!grab && !goal) { if (table.move(spin * dt, fall * dt)) fall = 0; spin *= Math.exp(-dt * 1.6); fall *= Math.exp(-dt * 1.6); if (demo) table.yaw += dt * 0.28; }
            view = table.view();
            if (goal) { goal.t = Math.min(1, goal.t + dt / (calm ? 0.01 : 0.7)); const e = goal.t * goal.t * (3 - 2 * goal.t); view = goal.t < 1 ? between(goal.from, view, e) : view; if (goal.t >= 1) goal = null; }
            if (demo && !turn && !queue.length) { idle += dt; if (idle > 1.4) { idle = 0; if (history.length > 11) push(history.slice().reverse().map(([a, l, d]) => [a, l, Math.abs(d) === 2 ? 2 : -d]), false, 'demo'); else push(randomMoves(1), false, 'demo'); } }
            draw();
            if (turn || queue.length || demo || goal || Math.abs(spin) + Math.abs(fall) > 0.02 || grab) { if (seen && !lost) frame = requestAnimationFrame(tick); }
        }

        // ---- touch and mouse
        function hit(ev) {
            const r = canvas.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width * 2 - 1) / lens[0], y = (1 - (ev.clientY - r.top) / r.height * 2) / lens[1];
            const o = back(view, [0, 0, 10]), d = back(view, [x, y, -1]); let best = null;
            for (let axis = 0; axis < 3; axis++) {
                const s = d[axis] < 0 ? 1 : -1, t = (s * 1.49 - o[axis]) / d[axis], p = o.map((c, k) => c + d[k] * t);
                if (t > 0 && p.every((c, k) => k === axis || Math.abs(c) <= 1.5)) best = { axis, side: s, p };
            }
            return best;
        }
        const stopDemo = () => { if (demo) { demo = false; queue = queue.filter((q) => q.who !== 'demo'); tell('👆 Drag a sticker to turn it. Drag next to the cube to look around.'); } };
        canvas.addEventListener('pointerdown', (ev) => {
            stopDemo(); spin = fall = 0;
            grab = { x: ev.clientX, y: ev.clientY, lx: ev.clientX, on: turn || queue.length ? null : hit(ev), angle: 0 };
            try { canvas.setPointerCapture(ev.pointerId); } catch (_) { /* old browser */ }
            wake();
        });
        canvas.addEventListener('pointermove', (ev) => {
            if (!grab) return;
            const dx = ev.clientX - grab.x, dy = ev.clientY - grab.y;
            if (!grab.on) {
                const stop = table.move(dx * 0.009, dy * 0.009); spin = dx * 0.35; fall = stop ? 0 : dy * 0.35; grab.x = ev.clientX; grab.y = ev.clientY;
                if (stop && !grab.told && !playing) { grab.told = true; tell('🔒 Stop! ' + big(held) + ' cannot go to the bottom. Press the 🔒 button to choose another colour.'); }
                return;
            }
            if (grab.layer === undefined) {
                if (Math.hypot(dx, dy) < 9) return;
                let best = 0;
                for (let k = 0; k < 3; k++) if (k !== grab.on.axis) {
                    const t = times(view, AXES[k]), l = Math.hypot(t[0], t[1]) || 1, along = (dx * t[0] - dy * t[1]) / l;
                    if (Math.abs(along) > Math.abs(best)) {
                        best = along; const axis = 3 - grab.on.axis - k; // side x way = the axis that turns
                        grab.axis = axis; grab.layer = Math.max(-1, Math.min(1, Math.round(grab.on.p[axis]))); grab.way = [t[0] / l, t[1] / l]; grab.sign = ((k - grab.on.axis + 3) % 3 === 1 ? 1 : -1) * grab.on.side;
                    }
                }
            }
            const size = canvas.getBoundingClientRect(), unit = Math.min(size.width, size.height) * 0.30;
            grab.angle = Math.max(-1.75, Math.min(1.75, (dx * grab.way[0] - dy * grab.way[1]) / unit * grab.sign));
        });
        const drop = () => {
            if (!grab) return;
            const g = grab; grab = null;
            if (g.layer !== undefined) {
                const dir = Math.abs(g.angle) > 0.32 ? Math.sign(g.angle) : 0;
                queue.unshift({ axis: g.axis, layer: g.layer, dir, from: g.angle, fast: true, who: 'you' });
            }
            wake();
        };
        canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
        const button = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener('click', fn); };
        button('home-cube-mix', () => { stopDemo(); if (queue.length || turn) return; playing = true; moves = 0; push(randomMoves(22), true, 'mix'); tell('🔀 Mixed! Can you solve it? The clock starts with your first turn.'); });
        // 🔒 which colour can never go to the bottom? The button opens six colours. At the start it is yellow, so white is at the bottom
        const NAMES = ['red', 'orange', 'white', 'yellow', 'green', 'blue'], open = document.getElementById('home-cube-down'), shelf = document.getElementById('home-cube-colours'), dots = [];
        function big(k) { return NAMES[k][0].toUpperCase() + NAMES[k].slice(1); }
        function hold(k) {
            stopDemo(); spin = fall = 0; grab = null; held = k;
            const middle = (c) => puzzle.pieces.find((p) => p.home[c >> 1] === (c & 1 ? -1 : 1) && Math.abs(p.home[0]) + Math.abs(p.home[1]) + Math.abs(p.home[2]) === 1).pos; // the middle piece of that colour, wherever it is now
            const from = view.slice(), top = middle(k), low = [0, 1, 2, 3, 4, 5].find((c) => middle(c).every((v, i) => v === -top[i]));
            table.hold(top, from, YAW, 0.50); goal = { from, t: 0 }; dots.forEach((d, i) => d.setAttribute('aria-pressed', String(i === k)));
            tell('🔒 ' + big(k) + ' cannot go to the bottom now. The ' + NAMES[low] + ' side is at the bottom.'); wake();
        }
        if (open && shelf) {
            NAMES.forEach((name, k) => {
                const d = document.createElement('button'), rgb = screenColour(k);
                d.type = 'button'; d.className = 'home-dot'; d.title = name; d.setAttribute('aria-label', big(k) + ' cannot go to the bottom'); d.setAttribute('aria-pressed', String(k === held)); d.style.background = 'rgb(' + rgb + ')'; d.appendChild(paintSticker(rgb));
                d.addEventListener('click', () => { if (turn || queue.some((q) => q.who !== 'demo')) return; hold(k); }); dots.push(d); shelf.appendChild(d);
            });
            open.addEventListener('click', () => { shelf.hidden = !shelf.hidden; open.setAttribute('aria-expanded', String(!shelf.hidden)); if (!shelf.hidden) tell('🔒 Which colour can NOT go to the bottom?'); });
        }
        button('home-cube-solve', () => {
            stopDemo(); if (queue.length || turn) return; playing = false;
            if (!history.length) { tell('✅ It is solved already. Press Scramble first!'); return; }
            tell('🤖 Watch the way back...'); push(history.slice().reverse().map(([a, l, d]) => [a, l, Math.abs(d) === 2 ? 2 : -d]), true, 'solve');
        });
        canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
        canvas.addEventListener('webglcontextrestored', () => { lost = false; if (build()) wake(); });
        if (typeof IntersectionObserver === 'function') new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting && !document.hidden; wake(); }).observe(canvas);
        document.addEventListener('visibilitychange', () => { seen = !document.hidden; wake(); });
        window.addEventListener('resize', wake);
        Object.assign(api, { puzzle, state: () => ({ turn, queue, history, playing, moves, demo, view: view.slice(), goal, held, tilt: table.pitch }), draw, hold });
        wake();
    }

    // ---- Cole's best official times come from the BC rankings page, so they are always the same as there
    function bestTimes() {
        const row = document.getElementById('home-times');
        if (!row || typeof fetch !== 'function') return;
        fetch('bc-rankings.html').then((r) => (r.ok ? r.text() : '')).then((html) => {
            const m = html.match(/<script[^>]*id="bc-rankings-snapshot"[^>]*>([\s\S]*?)<\/script>/);
            if (!m) return;
            const all = JSON.parse(m[1]).rankings || {};
            row.querySelectorAll('[data-event]').forEach((card) => {
                const best = (all[card.dataset.event] || {})[card.dataset.kind];
                if (!best || !best.time) return;
                card.querySelector('b').textContent = best.time; card.querySelector('small').textContent = '#' + best.rank + ' in BC';
            });
        }).catch(() => { /* offline: the written times stay */ });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { start(); bestTimes(); }); else { start(); bestTimes(); }
})();
