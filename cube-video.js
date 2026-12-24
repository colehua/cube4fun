// =========================================================================
// 🎬 The cube video player: shows a scramble or an algorithm move by move on
// the realistic cube (home-cube.js + play-cube.js). Used by timer.html and
// algorithms.html. mount() gives null when the device has no 3D.
// =========================================================================
(function () {
    'use strict';

    const WHITE_UP = { U: 'white', D: 'yellow', F: 'green', B: 'blue', L: 'orange', R: 'red' };
    const YELLOW_UP = { U: 'yellow', D: 'white', F: 'green', B: 'blue', L: 'red', R: 'orange' };
    const NAMES = { U: 'Top layer', D: 'Bottom layer', F: 'Front layer', B: 'Back layer', L: 'Left layer', R: 'Right layer', M: 'Middle slice', E: 'Belt slice', S: 'Standing slice', x: 'Whole cube', y: 'Whole cube', z: 'Whole cube' };
    const FOLLOWS = { M: 'L', E: 'D', S: 'F', x: 'R', y: 'U', z: 'F' };

    // "Rw2'" -> { side, layers, quarters, say }. null when it is not a move
    function readMove(text, N) {
        const m = /^([UDFBLRMESxyzudfblr])(w?)(2|3)?('?)$/.exec(String(text).replace(/[’`]/g, "'"));
        if (!m) return null;
        const wide = Boolean(m[2]) || 'udfblr'.includes(m[1]), name = 'udfblr'.includes(m[1]) ? m[1].toUpperCase() : m[1], side = FOLLOWS[name] || name;
        let quarters = m[3] === '2' ? 2 : m[3] === '3' ? -1 : 1; if (m[4]) quarters = quarters === 2 ? 2 : -quarters;
        const all = Array.from({ length: N }, (_, i) => i);
        const layers = 'xyz'.includes(name) ? all : 'MES'.includes(name) ? all.slice(1, -1) : all.slice(0, wide ? 2 : 1);
        const way = quarters === 2 ? 'half turn' : 'MES'.includes(name) || 'xyz'.includes(name) ? (quarters > 0 ? 'like ' + side : 'like ' + side + "'") : quarters > 0 ? 'clockwise' : 'counter-clockwise';
        return { side, layers, quarters, say: (wide ? NAMES[name].replace('layer', 'two layers') : NAMES[name]) + ' · ' + way, arrow: quarters === 2 ? '🔁' : quarters > 0 ? '↻' : '↺' };
    }
    const splitMoves = (text) => String(text || '').replace(/[()[\]{},]/g, ' ').split(/\s+/).filter(Boolean);
    const inverse = (moves) => moves.slice().reverse().map((m) => (/2'?$/.test(m) ? m.replace("'", '') : /'$/.test(m) ? m.slice(0, -1) : m + "'"));

    // which sticker goes where, worked out from the same places that the picture uses
    const maps = {};
    function turnFaces(faces, move, N) {
        const key = N + move.side + move.layers.join() + '|' + move.quarters;
        if (!maps[key]) {
            const { SIDES, placeOf, wayOf } = window.PlayCube, ways = move.layers.map((k) => wayOf(move.side, k, move.quarters, N)), axis = ways[0].axis, layers = ways.map((w) => w.layer), times = ((ways[0].quarters % 4) + 4) % 4;
            const spin = (v) => { let r = v; for (let t = 0; t < times; t++) { const a = (axis + 1) % 3, b = (axis + 2) % 3, q = r.slice(); q[a] = -r[b]; q[b] = r[a]; r = q; } return r.map((x) => x || 0); };
            const at = {}, list = [];
            for (const side in SIDES) for (let i = 0; i < N * N; i++) { const nor = [0, 0, 0]; nor[SIDES[side][0]] = SIDES[side][1]; const p = placeOf(side, Math.floor(i / N), i % N, N).map((v) => v * 2 - (N - 1)); at[p + '|' + nor] = [side, i]; list.push([side, i, p, nor]); }
            maps[key] = list.filter((e) => layers.includes((e[2][axis] + N - 1) / 2)).map(([side, i, p, nor]) => [side, i, ...at[spin(p) + '|' + spin(nor)]]);
        }
        const out = {}; for (const side in faces) out[side] = faces[side].slice();
        for (const [side, i, toSide, to] of maps[key]) out[toSide][to] = faces[side][i];
        return out;
    }
    const solvedFaces = (N, look) => Object.fromEntries(Object.keys(look).map((side) => [side, Array(N * N).fill(look[side])]));

    const CSS = `
        .cv { width: 100%; box-sizing: border-box; color: #fff; font-family: 'Outfit', 'Comic Neue', sans-serif; text-align: center; }
        .cv-stage { position: relative; height: clamp(250px, 62vw, 340px); border-radius: 16px; overflow: hidden; background: radial-gradient(circle at 50% 36%, #fff 0%, #dbe9f7 46%, #9fb9d4 100%); box-shadow: inset 0 -16px 36px rgba(20, 40, 80, .2); }
        .cv-stage canvas { display: block; width: 100%; height: 100%; touch-action: pan-y; cursor: grab; }
        .cv-now { position: absolute; left: 12px; top: 10px; text-align: left; pointer-events: none; color: #10233f; }
        .cv-now b { display: inline-block; min-width: 1.6em; padding: 2px 12px; border-radius: 12px; background: #10233f; color: #ffe84d; font-size: 2em; line-height: 1.25; text-align: center; }
        .cv-now span { display: block; margin-top: 4px; font-weight: 700; font-size: .95em; }
        .cv-count { position: absolute; right: 12px; top: 12px; padding: 3px 10px; border-radius: 10px; background: rgba(16, 35, 63, .82); color: #fff; font-weight: 700; font-size: .9em; pointer-events: none; }
        .cv-big { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); padding: 10px 22px; border: 0; border-radius: 999px; background: #0b7a3b; color: #fff; font: inherit; font-weight: 800; font-size: 1.1em; cursor: pointer; box-shadow: 0 6px 16px rgba(0, 0, 0, .35); white-space: nowrap; }
        .cv-big[hidden] { display: none; }
        .cv-seek { width: 100%; margin: 10px 0 4px; accent-color: #00e5ff; cursor: pointer; }
        .cv-moves { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px; max-height: 110px; overflow-y: auto; padding: 6px; border-radius: 10px; background: #18232f; }
        .cv-moves button { border: 0; border-radius: 7px; padding: 5px 8px; min-width: 34px; background: #2c3c4d; color: #dfe9f2; font: 700 1em monospace; cursor: pointer; }
        .cv-moves button.done { background: #1f5a3c; color: #d9ffe8; }
        .cv-moves button.now { background: #00e5ff; color: #06222b; }
        .cv-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 10px; }
        .cv-row button, .cv-row select { min-height: 42px; border: 2px solid #10233f; border-radius: 11px; padding: 6px 13px; background: #34495e; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
        .cv-row .cv-play { background: #0b7a3b; min-width: 108px; }
        .cv button:focus-visible, .cv select:focus-visible, .cv input:focus-visible { outline: 3px solid #ffe84d; outline-offset: 2px; }`;

    let ac = null;
    function click() { // plastic on plastic
        try {
            const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
            ac = ac || new AC(); const len = Math.floor(ac.sampleRate * 0.04), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
            for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
            const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = 0.15; s.buffer = buf; s.connect(g); g.connect(ac.destination); s.start();
        } catch (_) { /* no sound here */ }
    }

    function mount(host) {
        if (!host || !window.PlayCube) return null;
        const make = (tag, cls, text, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (parent) parent.appendChild(e); return e; };
        const root = make('div', 'cv'), stage = make('div', 'cv-stage', '', root), canvas = make('canvas', '', '', stage);
        canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Cube video. Drag to look around the cube.');
        const view = window.PlayCube.create(canvas, null, { watch: true });
        if (!view) return null;
        if (!document.getElementById('cv-css')) { const s = make('style', '', CSS); s.id = 'cv-css'; document.head.appendChild(s); }
        const now = make('div', 'cv-now', '', stage), badge = make('b', '', '', now), say = make('span', '', '', now), counter = make('div', 'cv-count', '', stage), big = make('button', 'cv-big', '', stage);
        const seek = make('input', 'cv-seek', '', root); seek.type = 'range'; seek.min = 0; seek.step = 1; seek.setAttribute('aria-label', 'Go to a move');
        const list = make('div', 'cv-moves', '', root), row = make('div', 'cv-row', '', root);
        const button = (text, label, fn, cls) => { const b = make('button', cls || '', text, row); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; b.addEventListener('click', fn); return b; };
        big.type = 'button';
        button('⏮', 'One move back', () => { pause(); go(step - 1); });
        const play = button('▶ Play', 'Play or pause', () => toggle(), 'cv-play');
        button('⏭', 'One move on', () => { pause(); go(step + 1); });
        button('🔄', 'Back to the start', () => { pause(); go(0); });
        const speed = make('select', '', '', row); speed.setAttribute('aria-label', 'Speed');
        for (const [v, t] of [[2.6, '🐌 Very slow'], [1.7, 'Slow'], [1.05, 'Normal'], [0.6, 'Fast'], [0.3, '⚡ Very fast']]) { const o = make('option', '', t, speed); o.value = v; if (v === 1.05) o.selected = true; }
        const sound = button('🔊', 'Sound on or off', () => { loud = !loud; sound.textContent = loud ? '🔊' : '🔇'; });
        host.appendChild(root);

        let N = 3, moves = [], states = [], step = 0, playing = false, timer = 0, loud = true, ending = '', chips = [];
        const pace = () => Number(speed.value) || 1.05;

        function paint() {
            const m = moves[step - 1], end = step >= moves.length;
            badge.textContent = m ? m.text : (moves.length ? 'Start' : '–'); say.textContent = m ? m.arrow + ' ' + m.say : (moves.length ? 'Look at the cube' : 'No moves here');
            counter.textContent = step + ' / ' + moves.length; seek.max = moves.length; seek.value = step;
            chips.forEach((c, i) => { c.className = i === step - 1 ? 'now' : i < step ? 'done' : ''; });
            const chip = chips[step - 1]; if (chip && list.scrollHeight > list.clientHeight) list.scrollTop = chip.offsetTop - list.offsetTop - list.clientHeight / 2 + 14;
            play.textContent = playing ? '⏸ Pause' : '▶ Play';
            big.hidden = playing || (step > 0 && !end) || !moves.length; big.textContent = end && step ? ending + ' ↻ Again' : '▶ Play the video';
        }
        // the cube goes to "step moves done": one move is played, a longer way is a jump
        function go(to) {
            to = Math.max(0, Math.min(moves.length, to)); if (to === step) { paint(); return; }
            const long = Math.min(0.75, pace() * 0.62);
            if (to === step + 1) { const m = moves[step]; view.show(states[to], N, [{ side: m.side, layers: m.layers, quarters: m.quarters, before: states[step], after: states[to] }], true, long); if (loud) click(); }
            else if (to === step - 1) { const m = moves[to]; view.show(states[to], N, [{ side: m.side, layers: m.layers, quarters: -m.quarters, before: states[step], after: states[to] }], true, long * 0.7); if (loud) click(); }
            else view.show(states[to], N, [], true);
            step = to; paint();
        }
        function next() {
            timer = 0; if (!playing) return;
            go(step + 1);
            if (step >= moves.length) { playing = false; paint(); return; }
            timer = setTimeout(next, pace() * 1000 * (Math.abs(moves[step - 1].quarters) === 2 ? 1.2 : 1));
        }
        function start() { if (playing || !moves.length) return; if (step >= moves.length) go(0); playing = true; paint(); timer = setTimeout(next, 450); }
        function pause() { playing = false; if (timer) clearTimeout(timer); timer = 0; paint(); }
        const toggle = () => (playing ? pause() : start());
        big.addEventListener('click', () => { if (step) go(0); start(); });
        seek.addEventListener('input', () => { pause(); go(Number(seek.value)); });

        return {
            // { moves: "R U R'", N: 2..7, look: 'white' | 'yellow', backwards: true = the video ends solved, ending: 'Solved!' }
            load(o) {
                pause(); N = o.N || 3; ending = o.ending || '✅ Done!';
                const look = o.look === 'yellow' ? YELLOW_UP : WHITE_UP, tokens = splitMoves(o.moves).filter((t) => readMove(t, N));
                moves = tokens.map((text) => Object.assign(readMove(text, N), { text }));
                let faces = solvedFaces(N, look);
                if (o.backwards) {
                    for (const t of inverse(tokens)) faces = turnFaces(faces, readMove(t, N), N);
                    if (N === 3) { // moves like y turn the whole cube: hold it so that the video starts with the usual top and front
                        const hold = {}; for (const side in look) hold[faces[side][4]] = look[side];
                        for (const side in faces) faces[side] = faces[side].map((c) => hold[c]);
                    }
                }
                states = [faces]; for (const m of moves) states.push(faces = turnFaces(faces, m, N));
                list.textContent = ''; chips = moves.map((m, i) => { const b = make('button', '', m.text, list); b.type = 'button'; b.title = m.say; b.addEventListener('click', () => { pause(); go(i); go(i + 1); }); return b; });
                step = 0; view.home(); view.show(states[0], N, [], true); paint();
            },
            start, pause, toggle, go,
            key(ev) { // true when the key belongs to the video
                if (ev.key === ' ') toggle(); else if (ev.key === 'ArrowRight') { pause(); go(step + 1); } else if (ev.key === 'ArrowLeft') { pause(); go(step - 1); } else return false;
                ev.preventDefault(); return true;
            },
            state: () => ({ N, step, playing, moves, states, faces: states[step] }), root, view
        };
    }
    window.CubeVideo = { mount, readMove, splitMoves, inverse, turnFaces, solvedFaces, WHITE_UP, YELLOW_UP };
})();
