// =========================================================================
// 🧊 The cube of the Virtual Cube Playground, 2x2 to 7x7. It uses the plastic
// and the light of home-cube.js. The page keeps the colours; this file only
// shows them, plays the turns and reads the finger.
// =========================================================================
(function () {
    'use strict';

    const SIDES = { R: [0, 1], L: [0, -1], U: [1, 1], D: [1, -1], F: [2, 1], B: [2, -1] };
    const NUMBER = { red: 0, orange: 1, white: 2, yellow: 3, green: 4, blue: 5 };
    // where sticker (row r, column c) of a side sits: the piece at [x, y, z], each 0 .. N-1
    function placeOf(side, r, c, N) {
        const e = N - 1;
        return side === 'F' ? [c, e - r, e] : side === 'B' ? [e - c, e - r, 0] : side === 'R' ? [e, e - r, e - c] : side === 'L' ? [0, e - r, c] : side === 'U' ? [c, e, r] : [c, 0, e - r];
    }
    // "side, layer k from that side, clockwise quarter turns" -> axis, layer, angle in quarters
    function wayOf(side, k, quarters, N) { const [axis, s] = SIDES[side]; return { axis, layer: s > 0 ? N - 1 - k : k, quarters: -s * quarters || 0 }; }

    const mul = (a, b) => { const r = new Array(9); for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r[c * 3 + i] = a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2]; return r; };
    const around = (axis, t) => { const s = Math.sin(t), c = Math.cos(t); return axis === 0 ? [1, 0, 0, 0, c, s, 0, -s, c] : axis === 1 ? [c, 0, -s, 0, 1, 0, s, 0, c] : [c, s, 0, -s, c, 0, 0, 0, 1]; };
    const back = (m, v) => [0, 1, 2].map((i) => m[i * 3] * v[0] + m[i * 3 + 1] * v[1] + m[i * 3 + 2] * v[2]);
    const STILL = [1, 0, 0, 0, 1, 0, 0, 0, 1];

    // hands: { tap(side), untap(side), turn(axis, layer, quarters), stop() }. Returns null when the device has no 3D.
    // watch: a video, the finger only looks around
    function create(canvas, hands, { watch = false } = {}) {
        const kit = window.HomeCube;
        if (!kit || !kit.VS || !canvas || typeof canvas.getContext !== 'function') return null;
        const gl = canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'low-power' });
        if (!gl) return null;
        const calm = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        let prog, floorProg, at, floorAt, vbo, ibo, floorBuf, count = 0, fine = 0;
        let N = 3, shown = null, pieces = [], queue = [], turn = null, grab = null, handed = null;
        // in a video you can look at it from every side. In the playground the tilt has a stop: the side above can never come to the bottom
        const front = (yaw) => mul(around(0, 0.5), around(1, yaw)), table = watch ? null : kit.turntable([0, 1, 0], calm ? -0.68 : -1.9, 0.5);
        const look = (right, down) => { if (!table) { view = kit.roll(view, right, down); return 0; } const stop = table.move(right, down); view = table.view(); return stop; };
        let view = front(calm || watch ? -0.68 : -1.9), spin = 0, fall = 0, intro = calm || watch ? 0 : 1, frame = 0, last = 0, lens = [1, 1], lost = false;

        function build() {
            const make = (vs, fs) => {
                const p = gl.createProgram();
                for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
                gl.linkProgram(p);
                return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null;
            };
            prog = make(kit.VS, kit.FS); floorProg = make(kit.FLOOR_VS, kit.FLOOR_FS);
            if (!prog) return false;
            at = { pos: gl.getAttribLocation(prog, 'aPos'), nor: gl.getAttribLocation(prog, 'aNor'), face: gl.getAttribLocation(prog, 'aFace') };
            for (const n of ['uTurn', 'uLook', 'uMove', 'uLens', 'uCol', 'uSize']) at[n] = gl.getUniformLocation(prog, n);
            if (floorProg) floorAt = { pos: gl.getAttribLocation(floorProg, 'aPos'), lens: gl.getUniformLocation(floorProg, 'uLens') };
            vbo = gl.createBuffer(); ibo = gl.createBuffer(); fine = 0;
            floorBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, floorBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
            return true;
        }
        if (!build()) return null;

        function shape() { // big cubes have small pieces: a simpler box is enough for them
            const want = N <= 3 ? 10 : N <= 5 ? 7 : 5;
            if (want === fine) return;
            const box = kit.roundBox(0.488, 0.085, want); fine = want; count = box.idx.length;
            gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, box.pos, gl.STATIC_DRAW);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, box.idx, gl.STATIC_DRAW);
        }
        function dress(faces) { // colours of the page -> colours of the pieces
            shown = faces;
            const all = new Map();
            for (const side in SIDES) {
                const [axis, s] = SIDES[side];
                for (let i = 0; i < N * N; i++) {
                    const p = placeOf(side, Math.floor(i / N), i % N, N), key = p.join();
                    if (!all.has(key)) all.set(key, { p, move: p.map((v) => (v - (N - 1) / 2) * 3 / N), cols: new Float32Array(18).fill(-1) });
                    all.get(key).cols.set(kit.COLOURS[NUMBER[faces[side][i]]], (axis * 2 + (s < 0 ? 1 : 0)) * 3);
                }
            }
            pieces = [...all.values()];
        }
        const wake = () => { if (!frame && !lost) { last = 0; frame = requestAnimationFrame(tick); } };
        const flush = () => { const end = queue.length ? queue[queue.length - 1] : turn; queue = []; turn = null; if (end) dress(end.after); };

        function draw() {
            const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
            if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
            const f = 3.6; lens = w > h ? [f * h / w, f] : [f, f * w / h];
            gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            if (floorProg) {
                gl.useProgram(floorProg); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
                gl.bindBuffer(gl.ARRAY_BUFFER, floorBuf); gl.enableVertexAttribArray(floorAt.pos); gl.vertexAttribPointer(floorAt.pos, 2, gl.FLOAT, false, 0, 0);
                gl.uniform2f(floorAt.lens, lens[0], lens[1]); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disableVertexAttribArray(floorAt.pos); gl.disable(gl.BLEND);
            }
            shape();
            gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
            gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
            [[at.pos, 0], [at.nor, 12], [at.face, 24]].forEach(([a, off]) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, off); });
            gl.uniformMatrix3fv(at.uLook, false, view); gl.uniform2f(at.uLens, lens[0], lens[1]); gl.uniform1f(at.uSize, 3 / N);
            const live = turn || (grab && grab.layers ? grab : null), moved = live && around(live.axis, live.angle);
            for (const q of pieces) {
                gl.uniformMatrix3fv(at.uTurn, false, live && live.layers.includes(q.p[live.axis]) ? moved : STILL);
                gl.uniform3f(at.uMove, q.move[0], q.move[1], q.move[2]); gl.uniform3fv(at.uCol, q.cols);
                gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
            }
        }
        function tick(now) {
            frame = 0;
            const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
            let left = dt;
            while (left > 0 && (turn || queue.length)) { // many quick turns may fit into one picture
                if (!turn) { turn = queue.shift(); dress(turn.before); turn.t = 0; turn.angle = turn.from; }
                const step = Math.min(left, (1 - turn.t) * turn.long); turn.t = Math.min(1, turn.t + step / turn.long + 1e-9); left -= step;
                const k = turn.t, e = k * k * (3 - 2 * k), end = turn.quarters * Math.PI / 2;
                turn.angle = turn.from + (end - turn.from) * e;
                if (k >= 1) { const done = turn; turn = null; dress(done.after); }
            }
            if (intro > 0 && !grab) { intro = Math.max(0, intro - dt / 1.1); if (table) table.yaw = -0.68 - 1.22 * intro * intro * intro; view = table ? table.view() : front(-0.68); }
            if (!grab) { if (Math.abs(spin) + Math.abs(fall) > 0.001 && look(spin * dt, fall * dt)) fall = 0; spin *= Math.exp(-dt * 1.7); fall *= Math.exp(-dt * 1.7); }
            draw();
            if (turn || queue.length || intro > 0 || Math.abs(spin) + Math.abs(fall) > 0.02) wakeNext();
        }
        const wakeNext = () => { if (!frame && !lost) frame = requestAnimationFrame(tick); };

        // which sticker is under the finger
        function hit(ev) {
            const r = canvas.getBoundingClientRect(), x = ((ev.clientX - r.left) / r.width * 2 - 1) / lens[0], y = (1 - (ev.clientY - r.top) / r.height * 2) / lens[1];
            const o = back(view, [0, 0, 10]), d = back(view, [x, y, -1]);
            for (const side in SIDES) {
                const [axis, s] = SIDES[side]; if (d[axis] * s >= 0) continue;
                const t = (s * 1.49 - o[axis]) / d[axis], p = o.map((c, k) => c + d[k] * t);
                if (t > 0 && p.every((c, k) => k === axis || Math.abs(c) <= 1.5)) return { side, axis, s, p };
            }
            return null;
        }
        canvas.addEventListener('pointerdown', (ev) => {
            if (grab || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
            if (!watch) flush();
            spin = fall = 0; intro = 0;
            grab = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, on: watch ? null : hit(ev), angle: 0 };
            try { canvas.setPointerCapture(ev.pointerId); } catch (_) { /* old browser */ }
            wake();
        });
        canvas.addEventListener('pointermove', (ev) => {
            if (!grab || ev.pointerId !== grab.id) return;
            const dx = ev.clientX - grab.x, dy = ev.clientY - grab.y;
            if (!grab.on) {
                const stop = look(dx * 0.009, dy * 0.009); spin = dx * 0.3; fall = stop ? 0 : dy * 0.3; grab.x = ev.clientX; grab.y = ev.clientY; wake();
                if (stop && !grab.told) { grab.told = true; if (hands && hands.stop) hands.stop(); }
                return;
            }
            if (!grab.layers) {
                if (Math.hypot(dx, dy) < 9) return;
                let best = 0;
                for (let k = 0; k < 3; k++) if (k !== grab.on.axis) {
                    const t = view.slice(k * 3, k * 3 + 2), l = Math.hypot(t[0], t[1]) || 1, along = (dx * t[0] - dy * t[1]) / l;
                    if (Math.abs(along) <= Math.abs(best)) continue;
                    best = along; const axis = 3 - grab.on.axis - k; // side x way = the axis that turns
                    grab.axis = axis; grab.layers = [Math.max(0, Math.min(N - 1, Math.floor((grab.on.p[axis] + 1.5) * N / 3)))];
                    grab.way = [t[0] / l, t[1] / l]; grab.sign = ((k - grab.on.axis + 3) % 3 === 1 ? 1 : -1) * grab.on.s;
                }
                if (!grab.layers) return;
            }
            const size = canvas.getBoundingClientRect(), unit = Math.min(size.width, size.height) * 0.30;
            grab.angle = Math.max(-1.75, Math.min(1.75, (dx * grab.way[0] - dy * grab.way[1]) / unit * grab.sign));
            wake();
        });
        function drop(ev, cancelled) {
            if (!grab || ev.pointerId !== grab.id) return;
            const g = grab; grab = null;
            if (g.layers) {
                const way = !cancelled && Math.abs(g.angle) > 0.32 ? Math.sign(g.angle) : 0;
                if (way) { handed = g.angle; hands.turn(g.axis, g.layers[0], way); handed = null; } else queue.push({ axis: g.axis, layers: g.layers, quarters: 0, before: shown, after: shown, from: g.angle, long: 0.12 });
            } else if (g.on && !cancelled) hands.tap(g.on.side);
            wake();
        }
        canvas.addEventListener('pointerup', (ev) => drop(ev, false)); canvas.addEventListener('pointercancel', (ev) => drop(ev, true));
        canvas.addEventListener('contextmenu', (ev) => { if (watch) return; ev.preventDefault(); grab = null; const on = hit(ev); if (on) hands.untap(on.side); });
        canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); lost = true; });
        canvas.addEventListener('webglcontextrestored', () => { lost = false; if (build()) wake(); });
        window.addEventListener('resize', wake);
        if (typeof ResizeObserver === 'function') new ResizeObserver(wake).observe(canvas);

        return {
            // faces: the colours now. turns: how we came there [{ side, layers, quarters, before, after }]. fresh: forget what was playing
            show(faces, order, turns, fresh, pace) { // pace: seconds for one turn
                if (fresh || order !== N) { queue = []; turn = null; }
                N = order;
                if ((calm && !watch) || !turns.length) { queue = []; turn = null; dress(faces); wake(); return; }
                const long = pace || (turns.length > 3 ? Math.max(0.02, Math.min(0.12, 1.8 / turns.length)) : 0.2);
                for (const t of turns) {
                    const ways = t.layers.map((k) => wayOf(t.side, k, t.quarters, N));
                    queue.push({ axis: ways[0].axis, layers: ways.map((v) => v.layer), quarters: ways[0].quarters, before: t.before, after: t.after, from: handed || 0, long: long * (Math.abs(t.quarters) === 2 ? 1.4 : 1) });
                }
                if (queue.length > 3 && turns.length <= 3) for (const q of queue) q.long = Math.min(q.long, 0.07); // fast fingers: catch up
                wake();
            },
            home() { if (table) { table.yaw = -0.68; table.pitch = 0.5; } view = front(-0.68); spin = fall = 0; intro = 0; wake(); },
            dance() { if (!calm) { spin = 9; wake(); } },
            state: () => ({ N, shown, pieces, queue, turn, view: view.slice(), grab, lens }), draw
        };
    }
    window.PlayCube = { create, placeOf, wayOf, SIDES };
})();
