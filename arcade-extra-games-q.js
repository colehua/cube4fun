// =============================================================================
// 🎨 BEST DRAWING (GAME #190) — DRAW, STAR-VOTE, GROW LAYERS, SURVIVE THE LAVA!
// Modes: 🤖 Bot Match (you + bots), 👥 Local Pass-and-Play (2P/3P/5P on one
// device), 🌐 Online 2P (CubeJoin Host/Join). Player counts: 2, 3 or 5.
// Loop per level: everyone draws the secret prompt on paper (timer!) → the
// gallery shows EVERY drawing → everyone star-rates the others (1–5⭐) →
// stars you received become LAYERS on your tower (15 points = +15 layers)
// → lava at the bottom sinks `level` layers (Level 1 sinks 1, Level 2 sinks
// 2, ...). Run out of layers and you fall in the lava. Last player alive
// wins! Everyone starts with 5 layers. 🧊 3D Mode toggle included.
// =============================================================================
(function (global) {
    'use strict';

    function initBestDrawingGame() {
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;
        const canvas = document.getElementById('canvas-bestdrawing');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx || !H_API) return;
        canvas.style.touchAction = 'none';

        const {
            safeAudio, safeSfx, safeCoins, safeConfetti,
            readBestScore, saveBestScore, setElText, isPanelActive,
            isTypingTarget, getCanvasPoint, drawOverlay, drawMiniCubie, registerGame, playAgain = () => false
        } = H_API;

        const W = canvas.width;
        const H = canvas.height;
        const BEST_KEY = 'cube_bestdrawing_best';
        const PAPER_W = 600, PAPER_H = 300;
        const PAPER = { x: 70, y: 62, w: 600, h: 300 }; // 2D paper rect (screen) / 3D ground rect (world)
        const DRAW_SECS = 120, DRAW_LOCAL_SECS = 120, VOTE_SECS = 30, LAVA_SECS = 9; // 2-minute drawing countdown
        const BASE_LAYERS = 5;
        const WIN_COINS = 60, FINISH_COINS = 10, LOCAL_COINS = 20;
        const PLAYER_COLORS = ['#38bdf8', '#fb7185', '#4ade80', '#c084fc', '#facc15'];
        const LOCAL_AVATARS = ['🦊', '🐼', '🐸', '🦉', '🦄'];
        const BOT_DEFS = [
            { name: 'Bot Coco', avatar: '🤖' },
            { name: 'Bot Rex', avatar: '👾' },
            { name: 'Bot Pip', avatar: '🎨' },
            { name: 'Bot Zara', avatar: '👩‍🚀' }
        ];
        const BRUSH_COLORS = ['#111827', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#ffffff'];
        const BRUSH_SIZES = [3, 7, 13];
        // EASY topics only: one simple, familiar thing per prompt (no combos).
        const PROMPTS = [
            'Cat 🐱', 'Dog 🐶', 'Fish 🐠', 'Bird 🐦',
            'Butterfly 🦋', 'Apple 🍎', 'Flower 🌸', 'Rainbow 🌈',
            'Elephant 🐘', 'Banana 🍌', 'Ice cream 🍦', 'Heart ❤️',
            'Star ⭐', 'Sun ☀️', 'Tree 🌳', 'House 🏠',
            'Pizza 🍕', 'Cake 🎂', 'Robot 🤖', 'Rocket 🚀',
            'Car 🚗', 'Ghost 👻', 'Penguin 🐧', 'Frog 🐸'
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let phase = 'menu'; // menu | draw | vote | lava | gameover
        let mode = 'bot'; // bot | local | online
        let onlineRole = 'none'; // host | guest | none
        let meIdx = 0;
        let players = [];
        let level = 1, prompt = '', prevPrompt = '';
        let phaseTimer = 0, phaseElapsed = 0;
        let drawOrder = [], drawerPos = 0;
        let voterOrder = [], voterPos = 0;
        let votesBy = {}; // voterIdx -> { targetIdx: stars }
        let winnerIdx = -1, coinsAwarded = false, best = readBestScore(BEST_KEY);
        let curColor = 0, curSize = 1;
        let curStroke = null; // {col,size,pts:[[x,y],...]} — pushed into the drawing LIVE at stroke start
        let strokePointerId = null;
        let warned10 = false;
        let bannerText = '', bannerSub = '', bannerUntil = 0;
        let lastOnlineLevel = 1;
        let hostDone = false, guestDone = false;
        let hostVoteDone = false, guestVoteDone = false;
        let onlineBothVotedAt = -99;
        let menuMode = 'bot', menuCount = 2;
        let lastStarHits = [];
        let selectedVoteTarget = -1;
        let hoverStar = null; // { targetIdx, star }
        let lastHumanVoteAt = -99;
        let votePop = null; // { targetIdx, star, until }
        let animT = 0;
        let demoStrokes = [];
        const keys = Object.create(null);
        const STAR_RANK_LABELS = ['', '1★ Meh 😅', '2★ Okay 🙂', '3★ Good 👍', '4★ Great! 🔥', '5★ AMAZING! 🏆'];

        function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
        function mulberry32(a) {
            return function () {
                a |= 0; a = (a + 0x6D2B79F5) | 0;
                let t = Math.imul(a ^ (a >>> 15), 1 | a);
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
        }
        function pauseOthers(myId) {
            try { if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(myId); } catch (_) {}
            Extra.pauseAll(myId);
        }
        function setPauseBtn(id, isPaused) {
            const pBtn = document.getElementById('btn-' + id + '-pause');
            if (!pBtn) return;
            if (isPaused) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
            else { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
        }
        function playTone(freq, dur = 0.12, type = 'triangle', gain = 0.14) {
            try {
                const ac = typeof global.getAudioContext === 'function' ? global.getAudioContext() : null;
                if (!ac) return;
                const osc = ac.createOscillator();
                const g = ac.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, ac.currentTime);
                g.gain.setValueAtTime(Math.max(0.001, gain), ac.currentTime);
                g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
                osc.connect(g); g.connect(ac.destination);
                osc.start(); osc.stop(ac.currentTime + dur);
            } catch (_) {}
        }
        function rRect(c, x, y, w, h, r) {
            c.beginPath();
            if (c.roundRect) c.roundRect(x, y, w, h, r);
            else c.rect(x, y, w, h);
        }
        function drawStarShape(c, cx, cy, outerR, innerR, fillCol, strokeCol, lw) {
            c.beginPath();
            for (let i = 0; i < 10; i++) {
                const a = -Math.PI / 2 + (i * Math.PI) / 5;
                const r = i % 2 === 0 ? outerR : innerR;
                const px = cx + Math.cos(a) * r;
                const py = cy + Math.sin(a) * r;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath();
            if (fillCol) { c.fillStyle = fillCol; c.fill(); }
            if (strokeCol) { c.strokeStyle = strokeCol; c.lineWidth = lw || 1.8; c.stroke(); }
        }
        function showBanner(text, sub, ms) {
            bannerText = text;
            bannerSub = sub || '';
            bannerUntil = Date.now() + (ms || 2600);
        }
        function liveStars(idx) {
            let s = 0;
            for (const vk of Object.keys(votesBy)) {
                const v = (votesBy[vk] || {})[idx];
                if (typeof v === 'number') s += v;
            }
            return s;
        }
        function is3D() {
            try { return !!(global.Cube3D && global.Cube3D.isEnabled && global.Cube3D.isEnabled('bestdrawing')); } catch (_) { return false; }
        }
        function alivePlayers() { return players.filter(p => p.alive); }
        function myPlayer() { return players[meIdx] || players[0]; }
        function sinkFor(lv) { return lv; } // Level 1 sinks 1, Level 2 sinks 2, ...

        // The bots are kids too: a shaky hand, parts that sit a bit wrong, a line too short, sometimes a wrong colour or a forgotten part
        function kidHand(strokes, quality, seed) {
            const rng = mulberry32(seed ^ 0x5bd1e995), bad = clamp(1.15 - quality, 0.3, 1), some = (a) => (rng() - 0.5) * 2 * a * bad, cols = ['#ef4444', '#3b82f6', '#22c55e', '#f97316', '#ec4899', '#a855f7'], lean = some(0.09), out = [];
            strokes.forEach((s, n) => {
                if (n > 1 && strokes.length > 5 && rng() < 0.16 * bad) return; // forgotten
                const cx = s.pts.reduce((a, p) => a + p[0], 0) / s.pts.length, cy = s.pts.reduce((a, p) => a + p[1], 0) / s.pts.length, dx = some(15), dy = some(12), turn = some(0.2) + lean, sx = 1 + some(0.17), sy = 1 + some(0.17), w1 = rng() * 6, w2 = rng() * 6, c = Math.cos(turn), q = Math.sin(turn), end = s.pts.length > 9 && rng() < 0.4 * bad ? Math.ceil(s.pts.length * 0.9) : s.pts.length;
                out.push({ col: rng() < 0.12 * bad ? cols[Math.floor(rng() * cols.length)] : s.col, size: s.size, pts: s.pts.slice(0, end).map((p, i) => { const x = (p[0] - cx) * sx, y = (p[1] - cy) * sy; return [Math.round(clamp(cx + x * c - y * q + dx + Math.sin(i * 1.1 + w1) * 4.5 * bad, 6, PAPER_W - 6)), Math.round(clamp(cy + x * q + y * c + dy + Math.cos(i * 0.9 + w2) * 4.5 * bad, 6, PAPER_H - 6))]; }) });
            }); return out;
        }
        // ---------------- 🤖 Bot drawing generator (procedural kid doodles) ----------------
        function genBotDrawing(pr, quality, seed) {
            const rng = mulberry32(seed);
            const strokes = [];
            const jit = (v, amt) => v + (rng() - 0.5) * amt * (1.6 - quality);
            function S(col, size, pts) {
                if (pts.length < 2) return;
                strokes.push({ col, size, pts: pts.map(p => [Math.round(clamp(p[0], 6, PAPER_W - 6)), Math.round(clamp(p[1], 6, PAPER_H - 6))]) });
            }
            function line(x1, y1, x2, y2, col, size, bow) {
                const pts = []; const n = 7;
                for (let i = 0; i <= n; i++) {
                    const t = i / n;
                    pts.push([jit(x1 + (x2 - x1) * t, 3), jit(y1 + (y2 - y1) * t + (bow ? Math.sin(t * Math.PI) * bow : 0), 3)]);
                }
                S(col, size || 5, pts);
            }
            function circle(cx, cy, rx, ry, col, size, arc) {
                const pts = []; const a1 = arc ? arc[0] : 0, a2 = arc ? arc[1] : Math.PI * 2;
                const n = Math.max(8, Math.floor((a2 - a1) * 10));
                for (let i = 0; i <= n; i++) {
                    const a = a1 + (a2 - a1) * (i / n);
                    pts.push([jit(cx + Math.cos(a) * rx, 2), jit(cy + Math.sin(a) * ry, 2)]);
                }
                S(col, size || 5, pts);
            }
            function poly(pts, col, size, close) {
                const p = pts.slice();
                if (close && p.length) p.push(p[0]);
                S(col, size || 5, p.map(q => [jit(q[0], 3), jit(q[1], 3)]));
            }
            function zigzag(x1, y1, x2, y2, teeth, amp, col, size) {
                const pts = [];
                for (let i = 0; i <= teeth * 2; i++) {
                    const t = i / (teeth * 2);
                    const off = (i % 2 === 0 ? -amp : amp);
                    pts.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + off]);
                }
                S(col, size || 4, pts);
            }
            function sparkle(cx, cy, col) {
                const r = 12 + rng() * 10;
                line(cx - r, cy, cx + r, cy, col, 3); line(cx, cy - r, cx, cy + r, col, 3);
            }
            const K = '#111827', RED = '#ef4444', BLUE = '#3b82f6', GREEN = '#22c55e', ORANGE = '#f97316', PINK = '#ec4899', PURPLE = '#a855f7', YEL = '#eab308', BROWN = '#92400e';
            const low = pr.toLowerCase();
            const has = (...ws) => ws.some(w => low.includes(w));
            if (has('cat', 'café', 'cafe') && !has('dog', 'puppy')) {
                circle(300, 150, 85, 70, K, 6); // head
                poly([[235, 105], [250, 55], [285, 92]], K, 5, true); // ears
                poly([[365, 105], [350, 55], [315, 92]], K, 5, true);
                circle(268, 140, 9, 12, K, 5); circle(332, 140, 9, 12, K, 5); // eyes
                poly([[292, 165], [308, 165], [300, 178]], PINK, 5, true); // nose
                line(300, 178, 300, 190, K, 4);
                line(215, 165, 255, 170, K, 4); line(218, 185, 258, 180, K, 4);
                line(385, 165, 345, 170, K, 4); line(382, 185, 342, 180, K, 4);
                if (quality > 0.55) { circle(300, 195, 26, 14, K, 4, [0.15 * Math.PI, 0.85 * Math.PI]); circle(300, 195, 26, 14, K, 4, [1.15 * Math.PI, 1.85 * Math.PI]); }
                if (has('astronaut', 'space')) {
                    circle(300, 150, 105, 92, BLUE, 4); // helmet
                    line(300, 45, 300, 22, YEL, 4); sparkle(300, 16, YEL);
                    zigzag(90, 260, 510, 260, 8, 8, PURPLE, 4);
                    sparkle(110, 70, PURPLE); sparkle(500, 80, PINK);
                    if (quality > 0.7) { poly([[120, 240], [160, 200], [200, 240]], ORANGE, 5, true); }
                }
            } else if (has('pizza')) {
                circle(300, 155, 115, 105, ORANGE, 7);
                circle(300, 155, 92, 82, YEL, 5);
                for (let i = 0; i < 5; i++) circle(240 + rng() * 120, 110 + rng() * 90, 15, 15, RED, 5);
                line(300, 155, 300, 60, ORANGE, 4); line(300, 155, 215, 215, ORANGE, 4); line(300, 155, 385, 215, ORANGE, 4);
                if (has('volcano')) {
                    poly([[180, 90], [300, 25], [420, 90]], '#78716c', 6, true);
                    zigzag(270, 40, 330, 40, 3, 6, RED, 5);
                    zigzag(290, 40, 275, 150, 4, 8, ORANGE, 6);
                    circle(250, 22, 16, 12, '#d6d3d1', 4); circle(340, 18, 20, 13, '#d6d3d1', 4);
                }
                sparkle(120, 70, RED); sparkle(490, 240, RED);
            } else if (has('dragon') || has('dinosaur')) {
                circle(300, 190, 130, 55, GREEN, 6, [Math.PI * 1.05, Math.PI * 1.95]); // body arc top
                line(180, 205, 420, 205, GREEN, 6);
                circle(435, 150, 48, 40, GREEN, 6); // head
                poly([[405, 118], [398, 88], [425, 108]], YEL, 5, true);
                poly([[430, 112], [432, 82], [452, 104]], YEL, 5, true);
                circle(445, 145, 7, 9, K, 5);
                zigzag(425, 178, 485, 190, 4, 6, K, 4); // smile teeth
                poly([[250, 150], [205, 85], [300, 120]], PURPLE, 5, true); // wing
                poly([[350, 150], [395, 85], [395, 150]], PURPLE, 5, true);
                zigzag(180, 200, 90, 240, 4, 10, GREEN, 5); // tail
                circle(225, 215, 12, 24, GREEN, 5); circle(375, 215, 12, 24, GREEN, 5); // legs
                if (quality > 0.5) { zigzag(240, 140, 380, 140, 6, 7, YEL, 4); sparkle(120, 80, ORANGE); }
            } else if (has('unicorn')) {
                circle(300, 165, 75, 65, PINK, 6);
                poly([[300, 95], [284, 45], [318, 48]], YEL, 6, true); // horn
                zigzag(250, 90, 320, 110, 3, 9, PURPLE, 6); // mane
                circle(272, 155, 9, 12, K, 5); circle(328, 155, 9, 12, K, 5);
                circle(300, 195, 24, 15, K, 4, [0.2 * Math.PI, 0.8 * Math.PI]);
                line(225, 230, 375, 230, PURPLE, 6);
                line(245, 230, 245, 262, PINK, 5); line(355, 230, 355, 262, PINK, 5);
                sparkle(140, 90, PURPLE); sparkle(470, 110, BLUE); sparkle(450, 230, PINK);
                if (quality > 0.6) { circle(300, 230, 95, 55, BLUE, 4); }
            } else if (has('rocket')) {
                poly([[300, 40], [345, 150], [340, 230], [260, 230], [255, 150]], RED, 6, true);
                circle(300, 140, 26, 26, BLUE, 6);
                poly([[260, 210], [215, 260], [262, 252]], ORANGE, 5, true);
                poly([[340, 210], [385, 260], [338, 252]], ORANGE, 5, true);
                zigzag(282, 238, 318, 238, 2, 8, YEL, 6);
                zigzag(292, 240, 300, 278, 1, 6, ORANGE, 6);
                sparkle(150, 90, YEL); sparkle(460, 120, PURPLE); sparkle(170, 230, BLUE);
                if (has('banana')) {
                    circle(430, 180, 70, 55, YEL, 7, [Math.PI * 0.15, Math.PI * 0.85]);
                    circle(430, 172, 52, 40, YEL, 4, [Math.PI * 0.2, Math.PI * 0.8]);
                }
            } else if (has('robot')) {
                poly([[225, 105], [375, 105], [375, 185], [225, 185]], '#64748b', 6, true);
                line(300, 105, 300, 70, K, 5); circle(300, 60, 10, 10, RED, 5);
                circle(268, 140, 11, 11, BLUE, 6); circle(332, 140, 11, 11, BLUE, 6);
                line(260, 168, 340, 168, K, 5);
                poly([[215, 190], [385, 190], [385, 260], [215, 260]], '#94a3b8', 6, true);
                circle(300, 225, 16, 16, YEL, 5);
                line(215, 205, 165, 240, '#64748b', 6); line(385, 205, 435, 240, '#64748b', 6);
                line(245, 260, 245, 282, K, 5); line(355, 260, 355, 282, K, 5);
                if (has('dog', 'puppy', 'sleepy')) {
                    poly([[365, 120], [405, 110], [400, 160]], K, 5, true); // dog ear
                    circle(350, 175, 12, 9, K, 5);
                    zigzag(150, 90, 450, 90, 10, 10, BLUE, 4);
                    circle(150, 60, 16, 12, '#bae6fd', 4); circle(450, 55, 18, 12, '#bae6fd', 4);
                }
            } else if (has('fish')) {
                circle(280, 160, 115, 62, BLUE, 6);
                poly([[380, 160], [455, 105], [455, 215]], ORANGE, 6, true);
                circle(225, 148, 10, 12, K, 5);
                circle(260, 165, 42, 52, BLUE, 4, [Math.PI * 1.25, Math.PI * 1.75]);
                line(310, 105, 310, 215, '#bae6fd', 4);
                circle(130, 80, 12, 12, '#bae6fd', 4); circle(165, 55, 9, 9, '#bae6fd', 4); circle(110, 45, 7, 7, '#bae6fd', 4);
                zigzag(90, 262, 510, 262, 10, 8, BLUE, 4);
            } else if (has('bird')) {
                circle(290, 175, 85, 70, BLUE, 6);
                circle(360, 125, 48, 44, BLUE, 6);
                poly([[400, 122], [445, 135], [400, 148]], ORANGE, 6, true);
                circle(365, 118, 7, 9, K, 5);
                circle(275, 180, 42, 26, PURPLE, 5, [Math.PI * 0.1, Math.PI * 0.9]);
                line(225, 150, 150, 120, BLUE, 6); line(235, 170, 155, 165, BLUE, 6); // tail feathers
                line(270, 240, 262, 268, ORANGE, 5); line(315, 240, 322, 268, ORANGE, 5);
                zigzag(110, 272, 490, 272, 9, 7, GREEN, 5);
                if (quality > 0.55) sparkle(470, 80, YEL);
            } else if (has('butterfly')) {
                circle(240, 130, 62, 42, PINK, 6); circle(360, 130, 62, 42, PINK, 6);
                circle(245, 205, 52, 36, PURPLE, 6); circle(355, 205, 52, 36, PURPLE, 6);
                line(300, 105, 300, 235, K, 8);
                circle(300, 95, 17, 17, K, 6);
                line(292, 82, 262, 52, K, 4); line(308, 82, 338, 52, K, 4);
                circle(262, 48, 7, 7, PURPLE, 4); circle(338, 48, 7, 7, PURPLE, 4);
                circle(240, 130, 14, 14, YEL, 4); circle(360, 130, 14, 14, YEL, 4);
                sparkle(120, 90, PINK); sparkle(480, 100, PURPLE);
            } else if (has('apple')) {
                circle(300, 172, 82, 74, RED, 7);
                circle(272, 150, 34, 30, RED, 4, [Math.PI * 1.1, Math.PI * 1.7]);
                line(300, 105, 308, 68, BROWN, 7);
                circle(345, 72, 30, 16, GREEN, 5, [0, Math.PI * 2]);
                poly([[315, 78], [360, 58], [352, 92]], GREEN, 5, true);
                circle(262, 158, 7, 9, '#ffffff', 4);
                line(150, 262, 300, 262, BROWN, 5); line(300, 262, 450, 262, BROWN, 5);
            } else if (has('flower')) {
                line(300, 268, 300, 150, GREEN, 6);
                line(300, 215, 250, 195, GREEN, 5); line(300, 235, 352, 215, GREEN, 5);
                for (let i = 0; i < 6; i++) {
                    const a = i * Math.PI / 3;
                    circle(300 + Math.cos(a) * 52, 122 + Math.sin(a) * 52, 34, 34, PINK, 5);
                }
                circle(300, 122, 24, 24, YEL, 6);
                circle(292, 118, 4, 4, ORANGE, 3); circle(310, 118, 4, 4, ORANGE, 3);
                zigzag(120, 272, 480, 272, 9, 7, GREEN, 5);
                sparkle(150, 90, PURPLE); sparkle(460, 110, PINK);
            } else if (has('rainbow')) {
                const cols = [RED, ORANGE, YEL, GREEN, BLUE, PURPLE];
                cols.forEach((c, i) => circle(300, 250, 185 - i * 24, 185 - i * 24, c, 8, [Math.PI, Math.PI * 2]));
                circle(105, 250, 42, 26, '#e2e8f0', 5); circle(145, 242, 34, 22, '#e2e8f0', 5);
                circle(495, 250, 42, 26, '#e2e8f0', 5); circle(455, 242, 34, 22, '#e2e8f0', 5);
                sparkle(110, 90, YEL); sparkle(500, 80, PINK);
            } else if (has('elephant')) {
                const GREY = '#94a3b8';
                circle(285, 170, 105, 78, GREY, 6);
                circle(385, 150, 62, 58, GREY, 6);
                circle(365, 140, 34, 38, '#64748b', 5); // ear
                circle(400, 140, 7, 9, K, 5);
                line(440, 165, 468, 205, GREY, 9); line(468, 205, 455, 245, GREY, 9); // trunk
                line(225, 235, 225, 268, GREY, 8); line(340, 235, 340, 268, GREY, 8);
                line(183, 160, 150, 205, GREY, 5); // tail
                circle(460, 150, 18, 22, GREY, 5, [Math.PI * 0.2, Math.PI * 0.9]); // cheek arc
            } else if (has('banana')) {
                circle(290, 150, 150, 120, YEL, 9, [Math.PI * 0.18, Math.PI * 0.82]);
                circle(290, 142, 122, 95, YEL, 5, [Math.PI * 0.22, Math.PI * 0.78]);
                line(408, 128, 425, 100, BROWN, 7);
                circle(180, 230, 46, 36, YEL, 6, [Math.PI * 0.25, Math.PI * 0.8]);
                line(212, 205, 222, 182, BROWN, 5);
                sparkle(110, 90, YEL); sparkle(480, 230, ORANGE);
            } else if (has('ice')) {
                poly([[250, 150], [350, 150], [300, 262]], ORANGE, 6, true);
                zigzag(262, 185, 338, 185, 3, 7, BROWN, 4); zigzag(278, 215, 322, 215, 2, 7, BROWN, 4);
                circle(300, 128, 52, 46, PINK, 6);
                circle(300, 88, 36, 32, '#ffffff', 5);
                circle(300, 48, 11, 11, RED, 5);
                line(300, 60, 300, 48, GREEN, 4);
                sparkle(140, 110, PINK); sparkle(460, 130, BLUE);
            } else if (has('heart')) {
                const pts = [];
                for (let i = 0; i <= 28; i++) {
                    const t = i / 28 * Math.PI * 2;
                    const hx = 16 * Math.pow(Math.sin(t), 3);
                    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
                    pts.push([300 + hx * 9, 165 - hy * 9]);
                }
                S(RED, 8, pts);
                sparkle(140, 90, PINK); sparkle(460, 100, RED); sparkle(450, 230, PURPLE);
            } else if (has('star')) {
                const pts = [];
                for (let i = 0; i <= 10; i++) {
                    const a = -Math.PI / 2 + i * Math.PI / 5;
                    const rr = i % 2 === 0 ? 120 : 54;
                    pts.push([300 + Math.cos(a) * rr, 160 + Math.sin(a) * rr]);
                }
                poly(pts, YEL, 7, true);
                circle(272, 150, 8, 10, K, 5); circle(328, 150, 8, 10, K, 5);
                circle(300, 190, 24, 14, K, 5, [0.15 * Math.PI, 0.85 * Math.PI]);
                sparkle(120, 90, YEL); sparkle(480, 110, PURPLE); sparkle(470, 240, PINK);
            } else if (has('sun')) {
                circle(300, 155, 62, 62, YEL, 7);
                for (let i = 0; i < 8; i++) {
                    const a = i * Math.PI / 4;
                    line(300 + Math.cos(a) * 78, 155 + Math.sin(a) * 78, 300 + Math.cos(a) * 108, 155 + Math.sin(a) * 108, ORANGE, 6);
                }
                circle(278, 145, 7, 9, K, 4); circle(322, 145, 7, 9, K, 4);
                circle(300, 162, 26, 15, K, 5, [0.15 * Math.PI, 0.85 * Math.PI]);
                zigzag(90, 268, 510, 268, 10, 7, GREEN, 5);
            } else if (has('tree')) {
                line(292, 268, 296, 150, BROWN, 10); line(308, 268, 304, 150, BROWN, 10);
                line(298, 185, 250, 140, BROWN, 7); line(302, 175, 352, 135, BROWN, 7);
                circle(300, 118, 82, 66, GREEN, 6);
                circle(235, 145, 48, 40, GREEN, 5); circle(365, 145, 48, 40, GREEN, 5);
                circle(260, 110, 9, 9, RED, 4); circle(330, 95, 9, 9, RED, 4); circle(300, 150, 9, 9, RED, 4);
                zigzag(120, 272, 480, 272, 9, 7, GREEN, 5);
            } else if (has('house')) {
                poly([[210, 262], [210, 150], [390, 150], [390, 262]], BLUE, 6, true);
                poly([[185, 155], [300, 75], [415, 155]], RED, 7, true);
                poly([[282, 262], [282, 195], [318, 195], [318, 262]], BROWN, 5, true);
                poly([[228, 185], [268, 185], [268, 222], [228, 222]], YEL, 5, true);
                line(248, 185, 248, 222, BROWN, 4); line(228, 203, 268, 203, BROWN, 4);
                poly([[340, 95], [340, 60], [372, 60], [372, 105]], '#78716c', 5, true);
                circle(115, 72, 30, 30, ORANGE, 5);
                zigzag(90, 266, 510, 266, 10, 7, GREEN, 5);
            } else if (has('castle')) {
                poly([[190, 260], [190, 120], [410, 120], [410, 260]], '#78716c', 6, true);
                poly([[175, 130], [175, 75], [225, 75], [225, 130]], '#78716c', 6, true);
                poly([[375, 130], [375, 75], [425, 75], [425, 130]], '#78716c', 6, true);
                poly([[275, 120], [275, 55], [325, 55], [325, 120]], '#78716c', 6, true);
                poly([[325, 55], [365, 68], [325, 82]], RED, 5, true);
                poly([[200, 75], [235, 86], [200, 98]], BLUE, 5, true);
                poly([[275, 260], [275, 195], [300, 175], [325, 195], [325, 260]], BROWN, 6, true);
                circle(245, 165, 13, 16, YEL, 5); circle(355, 165, 13, 16, YEL, 5);
                zigzag(90, 262, 510, 262, 10, 6, GREEN, 5);
                if (has('ice', 'mermaid')) { sparkle(140, 80, BLUE); sparkle(470, 95, PINK); circle(300, 165, 30, 30, PINK, 5); }
            } else if (has('cake')) {
                poly([[180, 250], [180, 195], [420, 195], [420, 250]], PINK, 6, true);
                poly([[210, 195], [210, 140], [390, 140], [390, 195]], RED, 6, true);
                poly([[240, 140], [240, 95], [360, 95], [360, 140]], ORANGE, 6, true);
                for (const cx of [260, 300, 340]) { line(cx, 95, cx, 72, BLUE, 5); circle(cx, 62, 7, 11, YEL, 4); }
                for (let i = 0; i < 6; i++) circle(220 + rng() * 160, 215 + rng() * 20, 6, 6, PURPLE, 4);
                if (has('monster')) {
                    circle(265, 165, 12, 12, '#ffffff', 5); circle(335, 165, 12, 12, '#ffffff', 5);
                    circle(265, 165, 5, 5, K, 4); circle(335, 165, 5, 5, K, 4);
                    zigzag(260, 250, 340, 250, 4, 7, K, 5);
                }
            } else if (has('frog')) {
                circle(300, 170, 110, 75, GREEN, 6);
                circle(245, 108, 26, 24, GREEN, 6); circle(355, 108, 26, 24, GREEN, 6);
                circle(245, 108, 13, 12, '#ffffff', 5); circle(355, 108, 13, 12, '#ffffff', 5);
                circle(245, 110, 6, 7, K, 4); circle(355, 110, 6, 7, K, 4);
                circle(300, 185, 55, 28, K, 5, [0.15 * Math.PI, 0.85 * Math.PI]);
                line(190, 245, 410, 245, GREEN, 6);
                zigzag(120, 270, 480, 270, 9, 8, BLUE, 4);
                if (quality > 0.55) { circle(150, 110, 8, 8, PINK, 4); circle(450, 110, 8, 8, PINK, 4); }
            } else if (has('penguin')) {
                circle(300, 165, 70, 95, K, 6);
                circle(300, 180, 42, 62, '#ffffff', 5);
                circle(272, 120, 8, 10, '#ffffff', 5); circle(328, 120, 8, 10, '#ffffff', 5);
                poly([[288, 140], [312, 140], [300, 156]], ORANGE, 5, true);
                poly([[232, 160], [190, 205], [235, 205]], K, 5, true);
                poly([[368, 160], [410, 205], [365, 205]], K, 5, true);
                line(270, 262, 255, 262, ORANGE, 6); line(330, 262, 345, 262, ORANGE, 6);
                zigzag(120, 270, 480, 270, 9, 7, '#e0f2fe', 4);
                sparkle(150, 80, BLUE);
            } else if (has('snowman')) {
                circle(300, 205, 62, 55, BLUE, 6);
                circle(300, 130, 42, 40, BLUE, 6);
                circle(285, 122, 5, 6, K, 4); circle(315, 122, 5, 6, K, 4);
                poly([[300, 132], [332, 140], [300, 148]], ORANGE, 5, true);
                line(255, 150, 345, 150, RED, 6); line(345, 150, 330, 185, RED, 6);
                line(242, 185, 185, 160, BROWN, 5); line(358, 185, 415, 160, BROWN, 5);
                circle(300, 195, 6, 6, K, 4); circle(300, 218, 6, 6, K, 4);
                zigzag(90, 265, 510, 265, 10, 6, '#e0f2fe', 5);
                circle(140, 70, 18, 18, YEL, 4); sparkle(470, 80, BLUE);
            } else if (has('car')) {
                poly([[170, 210], [200, 150], [400, 150], [430, 210]], RED, 6, true);
                poly([[215, 150], [255, 105], [350, 105], [390, 150]], BLUE, 5, true);
                line(300, 105, 300, 150, BLUE, 4);
                circle(225, 215, 28, 28, K, 7); circle(375, 215, 28, 28, K, 7);
                circle(225, 215, 10, 10, '#d6d3d1', 5); circle(375, 215, 10, 10, '#d6d3d1', 5);
                if (has('underwater')) {
                    zigzag(80, 60, 520, 60, 10, 9, BLUE, 5);
                    circle(140, 120, 12, 12, '#bae6fd', 4); circle(470, 140, 15, 15, '#bae6fd', 4); circle(420, 90, 9, 9, '#bae6fd', 4);
                    poly([[380, 250], [430, 250], [440, 272], [370, 272]], GREEN, 5, true);
                }
            } else if (has('octopus') || has('pirate')) {
                circle(300, 140, 75, 65, PURPLE, 6, [Math.PI, Math.PI * 2]);
                line(225, 140, 225, 185, PURPLE, 6); line(375, 140, 375, 185, PURPLE, 6);
                for (let i = 0; i < 4; i++) {
                    const x = 255 + i * 30;
                    zigzag(x, 180, x, 235, 2, 9, PURPLE, 6);
                }
                circle(272, 125, 9, 11, '#ffffff', 5); circle(328, 125, 9, 11, '#ffffff', 5);
                circle(272, 127, 4, 5, K, 4); circle(328, 127, 4, 5, K, 4);
                if (has('pirate')) {
                    line(235, 95, 365, 95, K, 8);
                    circle(300, 82, 42, 26, K, 6, [Math.PI, Math.PI * 2]);
                    poly([[360, 80], [405, 92], [360, 105]], RED, 5, true);
                }
                zigzag(120, 265, 480, 265, 9, 8, BLUE, 5);
            } else if (has('ghost')) {
                poly([[240, 240], [240, 130], [260, 85], [300, 70], [340, 85], [360, 130], [360, 240]], '#94a3b8', 6, true);
                zigzag(240, 240, 360, 240, 4, 10, '#94a3b8', 6);
                circle(272, 135, 10, 13, K, 5); circle(328, 135, 10, 13, K, 5);
                circle(300, 175, 16, 20, K, 5);
                if (has('spaghetti')) {
                    circle(300, 225, 45, 22, YEL, 5);
                    zigzag(265, 205, 335, 205, 4, 8, ORANGE, 5);
                    line(300, 195, 300, 205, RED, 5);
                }
            } else if (has('balloon') || has('giraffe')) {
                circle(330, 120, 85, 100, RED, 6);
                poly([[330, 220], [318, 245], [342, 245]], YEL, 5, true);
                zigzag(330, 245, 315, 285, 2, 8, K, 4);
                // giraffe head + neck
                poly([[180, 285], [185, 170], [225, 150], [240, 285]], YEL, 6, true);
                circle(215, 140, 42, 34, YEL, 6);
                circle(200, 132, 7, 8, K, 5); circle(232, 132, 7, 8, K, 5);
                poly([[190, 108], [180, 82], [202, 100]], YEL, 5, true);
                poly([[240, 108], [250, 82], [228, 100]], YEL, 5, true);
                circle(182, 78, 8, 8, BROWN, 4); circle(252, 78, 8, 8, BROWN, 4);
                circle(212, 185, 14, 18, BROWN, 5); circle(228, 235, 16, 20, BROWN, 5);
                zigzag(90, 288, 510, 288, 10, 6, GREEN, 5);
            } else if (has('cactus')) {
                poly([[275, 270], [275, 110], [325, 110], [325, 270]], GREEN, 6, true);
                poly([[275, 170], [225, 170], [225, 130], [255, 130], [255, 205], [275, 205]], GREEN, 5, true);
                poly([[325, 150], [375, 150], [375, 110], [345, 110], [345, 185], [325, 185]], GREEN, 5, true);
                circle(292, 145, 5, 6, K, 4); circle(308, 145, 5, 6, K, 4);
                circle(300, 165, 13, 8, K, 4, [0.2 * Math.PI, 0.8 * Math.PI]);
                zigzag(150, 272, 450, 272, 8, 7, YEL, 4);
                circle(300, 95, 13, 13, PINK, 5);
                sparkle(150, 110, ORANGE); sparkle(450, 120, PURPLE);
            } else if (has('pig')) {
                circle(300, 170, 105, 80, PINK, 6);
                poly([[235, 115], [225, 80], [265, 98]], PINK, 5, true);
                poly([[365, 115], [375, 80], [335, 98]], PINK, 5, true);
                circle(262, 155, 10, 12, K, 5); circle(338, 155, 10, 12, K, 5);
                circle(300, 190, 28, 20, PINK, 6);
                circle(290, 190, 5, 7, K, 4); circle(310, 190, 5, 7, K, 4);
                zigzag(195, 150, 240, 205, 3, 8, PINK, 5); zigzag(405, 150, 360, 205, 3, 8, PINK, 5);
                circle(300, 205, 40, 20, K, 4, [0.15 * Math.PI, 0.85 * Math.PI]);
                line(240, 245, 240, 268, PINK, 6); line(360, 245, 360, 268, PINK, 6);
                poly([[195, 180], [150, 160], [160, 205], [195, 220]], PINK, 5, true);
            } else if (has('dog', 'puppy', 'panda')) {
                circle(300, 165, 90, 75, has('panda') ? '#f8fafc' : '#d6a35c', 6);
                if (has('panda')) {
                    circle(222, 108, 28, 28, K, 7); circle(378, 108, 28, 28, K, 7);
                    circle(262, 150, 20, 24, K, 6); circle(338, 150, 20, 24, K, 6);
                    circle(262, 150, 8, 10, '#ffffff', 5); circle(338, 150, 8, 10, '#ffffff', 5);
                    circle(262, 152, 4, 5, K, 4); circle(338, 152, 4, 5, K, 4);
                } else {
                    poly([[222, 120], [205, 185], [245, 200], [258, 135]], '#92400e', 6, true);
                    poly([[378, 120], [395, 185], [355, 200], [342, 135]], '#92400e', 6, true);
                    circle(265, 150, 9, 11, K, 5); circle(335, 150, 9, 11, K, 5);
                }
                circle(300, 185, 17, 12, K, 6);
                circle(300, 208, 34, 18, K, 4, [0.15 * Math.PI, 0.85 * Math.PI]);
                if (has('superhero')) {
                    poly([[300, 240], [255, 262], [300, 292], [345, 262]], RED, 5, true);
                    line(300, 92, 300, 72, YEL, 5); sparkle(300, 64, YEL);
                }
                if (has('picnic')) {
                    poly([[120, 255], [480, 255], [480, 278], [120, 278]], RED, 5, true);
                    zigzag(120, 255, 480, 255, 12, 5, '#ffffff', 4);
                    circle(160, 240, 18, 14, BROWN, 5); poly([[430, 228], [455, 228], [442, 250]], '#ffffff', 5, true);
                }
            } else if (has('treehouse')) {
                line(290, 270, 300, 140, BROWN, 8); line(310, 270, 300, 140, BROWN, 8);
                circle(300, 105, 95, 60, GREEN, 6);
                circle(240, 120, 45, 35, GREEN, 4); circle(360, 120, 45, 35, GREEN, 4);
                poly([[335, 165], [395, 165], [395, 230], [335, 230]], BROWN, 6, true);
                poly([[325, 165], [365, 135], [405, 165]], RED, 6, true);
                poly([[350, 230], [350, 198], [380, 198], [380, 230]], YEL, 5, true);
                for (let i = 0; i < 5; i++) circle(250 + rng() * 100, 150 + rng() * 90, 8, 8, RED, 4);
                zigzag(120, 272, 480, 272, 9, 7, GREEN, 5);
            } else {
                // Generic happy scene: sun, house, tree, grass, stick family
                circle(105, 70, 32, 32, ORANGE, 5);
                for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; line(105 + Math.cos(a) * 42, 70 + Math.sin(a) * 42, 105 + Math.cos(a) * 58, 70 + Math.sin(a) * 58, YEL, 4); }
                poly([[380, 190], [380, 110], [470, 110], [470, 190]], BLUE, 6, true);
                poly([[365, 112], [425, 62], [485, 112]], RED, 6, true);
                poly([[408, 190], [408, 150], [442, 150], [442, 190]], BROWN, 5, true);
                circle(425, 128, 11, 11, YEL, 5);
                line(225, 260, 225, 185, BROWN, 7);
                circle(225, 155, 48, 38, GREEN, 6);
                zigzag(80, 268, 520, 268, 14, 7, GREEN, 5);
                const fig = (x, s, col) => {
                    circle(x, 205 * s / 1.6, 14 * s, 14 * s, col, 5);
                    line(x, 220 * s / 1.6, x, 252 * s / 1.6, col, 5);
                    line(x, 232 * s / 1.6, x - 18 * s, 244 * s / 1.6, col, 5);
                    line(x, 232 * s / 1.6, x + 18 * s, 244 * s / 1.6, col, 5);
                    line(x, 252 * s / 1.6, x - 14 * s, 272, col, 5);
                    line(x, 252 * s / 1.6, x + 14 * s, 272, col, 5);
                };
                if (quality > 0.45) fig(285, 1.5, PURPLE);
                if (quality > 0.65) { fig(335, 1.2, RED); sparkle(500, 70, PINK); }
                if (quality > 0.8) { circle(540, 200, 22, 22, PINK, 5); sparkle(540, 200, PINK); }
            }
            // Extras by quality: sparkles / hearts / ground flowers
            if (quality > 0.75) { sparkle(90 + rng() * 60, 60 + rng() * 50, YEL); sparkle(450 + rng() * 60, 50 + rng() * 40, PURPLE); }
            if (quality > 0.55) {
                for (let i = 0; i < 3; i++) {
                    const fx = 120 + rng() * 360, fy = 258 + rng() * 16;
                    line(fx, fy, fx, fy + 12, GREEN, 3);
                    circle(fx, fy - 2, 5, 5, PINK, 3);
                }
            }
            return strokes;
        }
        function drawingQuality(strokes) {
            let pts = 0, minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
            for (const s of strokes) for (const p of s.pts) {
                pts++;
                if (p[0] < minx) minx = p[0]; if (p[1] < miny) miny = p[1];
                if (p[0] > maxx) maxx = p[0]; if (p[1] > maxy) maxy = p[1];
            }
            const area = pts ? ((maxx - minx) * (maxy - miny)) / (PAPER_W * PAPER_H) : 0;
            return clamp(strokes.length * 0.06 + pts * 0.004 + area * 0.8, 0.15, 1);
        }

        // ---------------- Match setup ----------------
        function pickPrompt() {
            let next = prompt;
            while (next === prompt || next === prevPrompt && PROMPTS.length > 2) next = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
            prevPrompt = prompt;
            prompt = next;
        }
        function makePlayer(name, avatar, kind, idx) {
            return {
                name, avatar, kind, idx,
                color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
                layers: BASE_LAYERS, totalStars: 0, roundStars: 0, beforeStarsLayers: BASE_LAYERS, preSinkLayers: BASE_LAYERS,
                alive: true, drawing: [], quality: kind === 'bot' ? 0.2 + Math.random() * 0.45 : 0.6,
                voteAt: 0, votedDone: false
            };
        }
        function updateHud(msg) {
            const me = myPlayer();
            setElText('bestdrawing-score', me ? me.totalStars : 0);
            setElText('bestdrawing-level', `Level ${level} • 🌋 Sink ${sinkFor(level)}`);
            setElText('bestdrawing-hp', me ? `🧱×${me.layers}` : `🧱×${BASE_LAYERS}`);
            setElText('bestdrawing-best', best);
            if (msg !== undefined) setElText('bestdrawing-status', msg);
        }
        function setupDrawPhase() {
            phase = 'draw';
            phaseElapsed = 0;
            phaseTimer = mode === 'local' ? DRAW_LOCAL_SECS : DRAW_SECS;
            votesBy = {};
            hostDone = false; guestDone = false;
            hostVoteDone = false; guestVoteDone = false;
            onlineBothVotedAt = -99;
            warned10 = false;
            curStroke = null; strokePointerId = null;
            for (const p of players) {
                p.drawing = [];
                p.roundStars = 0;
                p.votedDone = false;
                if (p.kind === 'bot') {
                    p.quality = clamp(p.quality + (Math.random() - 0.5) * 0.15, 0.15, 0.7);
                    const seed = (Math.random() * 4294967296) >>> 0; p.drawing = kidHand(genBotDrawing(prompt, p.quality, seed), p.quality, seed);
                }
            }
            drawOrder = players.filter(p => p.alive).map(p => p.idx);
            drawerPos = 0;
            if (mode === 'local') {
                updateHud(`👥 Player 1 (${players[drawOrder[0]].avatar}) — draw “${prompt}”! Pass the device, others don't peek! 👀`);
            } else {
                updateHud(`🎨 Draw “${prompt}”! You have ${DRAW_SECS}s — then everyone ranks 1–5⭐!`);
            }
            syncStarRankerDOM();
            safeSfx('tick');
        }
        function startMatch(m, count) {
            mode = m;
            onlineRole = 'none';
            meIdx = 0;
            level = 1; prompt = ''; prevPrompt = '';
            winnerIdx = -1; coinsAwarded = false;
            players = [];
            if (m === 'bot') {
                players.push(makePlayer('YOU', '🧑‍🎨', 'you', 0));
                for (let i = 1; i < count; i++) players.push(makePlayer(BOT_DEFS[i - 1].name, BOT_DEFS[i - 1].avatar, 'bot', i));
            } else {
                for (let i = 0; i < count; i++) players.push(makePlayer(`Player ${i + 1}`, LOCAL_AVATARS[i], 'local', i));
            }
            pickPrompt();
            setupDrawPhase();
            updateHud();
        }
        function startOnlineMatch(ctxInfo) {
            mode = 'online';
            onlineRole = (ctxInfo && ctxInfo.role === 'guest') ? 'guest' : 'host';
            meIdx = onlineRole === 'guest' ? 1 : 0;
            level = 1; lastOnlineLevel = 1; prompt = ''; prevPrompt = '';
            winnerIdx = -1; coinsAwarded = false;
            hostDone = false; guestDone = false;
            hostVoteDone = false; guestVoteDone = false;
            onlineBothVotedAt = -99;
            votesBy = {}; selectedVoteTarget = -1; hoverStar = null; votePop = null;
            const roster = (ctxInfo && Array.isArray(ctxInfo.roster)) ? ctxInfo.roster : [];
            const hostEntry = roster.find(r => r.slot === 0) || roster[0] || null;
            const guestEntry = roster.find(r => r.slot === 1) || roster.find(r => r.slot > 0) || roster[1] || null;
            const myRealName = (ctxInfo && ctxInfo.myName) ? String(ctxInfo.myName).trim() : '';
            const peerRealName = (ctxInfo && ctxInfo.peerName) ? String(ctxInfo.peerName).trim() : '';
            // Always bind Host (slot 0) to Host's real name and Guest (slot 1) to Guest's real name — NEVER swap them!
            const hostName = onlineRole === 'host'
                ? (myRealName || (hostEntry && hostEntry.name) || 'Host')
                : ((hostEntry && hostEntry.name) || peerRealName || 'Host');
            const guestName = onlineRole === 'guest'
                ? (myRealName || (guestEntry && guestEntry.name) || 'Player 2')
                : ((guestEntry && guestEntry.name) || peerRealName || 'Player 2');
            players = [
                makePlayer(hostName, '🔵', 'online', 0),
                makePlayer(guestName, '🔴', 'online', 1)
            ];
            if (onlineRole === 'host') {
                pickPrompt();
                setupDrawPhase();
            } else {
                phase = 'draw'; phaseTimer = DRAW_SECS; phaseElapsed = 0;
            }
            const meP = players[meIdx];
            const rivalP = players[meIdx === 0 ? 1 : 0];
            updateHud(`🌐 Online Best Drawing — You are ${meP.avatar} ${meP.name} vs ${rivalP.avatar} ${rivalP.name}! Draw “${prompt || '...'}”!`);
        }
        function drawerPlayer() {
            if (mode === 'local') return players[drawOrder[drawerPos]];
            return players[meIdx];
        }
        function currentVoterIdx() {
            if (mode === 'local') return voterOrder[voterPos];
            return meIdx;
        }
        function ratedAll(voterIdx) {
            const v = votesBy[voterIdx] || {};
            return alivePlayers().every(p => p.idx === voterIdx || typeof v[p.idx] === 'number');
        }
        function ratableRivals(voterIdx) {
            return alivePlayers().filter(p => p.idx !== voterIdx);
        }
        function nextUnratedRival(voterIdx) {
            const v = votesBy[voterIdx] || {};
            return ratableRivals(voterIdx).find(p => typeof v[p.idx] !== 'number') || null;
        }
        function ensureSelectedVoteTarget() {
            const voter = currentVoterIdx();
            const rivals = ratableRivals(voter);
            if (!rivals.length) { selectedVoteTarget = -1; return null; }
            if (!rivals.some(p => p.idx === selectedVoteTarget)) {
                const unrated = nextUnratedRival(voter);
                selectedVoteTarget = unrated ? unrated.idx : rivals[0].idx;
            }
            return players[selectedVoteTarget] || rivals[0];
        }
        function syncStarRankerDOM() {
            if (typeof document === 'undefined') return;
            const box = document.getElementById('bestdrawing-star-ranker');
            if (!box) return;
            const voter = currentVoterIdx();
            const rivals = phase === 'vote' ? ratableRivals(voter) : [];
            if (phase !== 'vote' || !rivals.length) {
                box.style.display = 'none';
                return;
            }
            box.style.display = 'block';
            const target = ensureSelectedVoteTarget();
            const myVotes = votesBy[voter] || {};
            const ratedCount = rivals.filter(p => typeof myVotes[p.idx] === 'number').length;
            const unratedCount = rivals.length - ratedCount;
            const curRating = target ? (myVotes[target.idx] || 0) : 0;
            const targetEl = document.getElementById('bestdrawing-rank-target');
            if (targetEl && target) {
                const vp = players[voter];
                const whoPrefix = (mode === 'local' || mode === 'online') && vp ? `${vp.avatar} ${vp.name} (YOU): ` : '';
                targetEl.textContent = `${whoPrefix}Rate ${target.avatar} ${target.name}'s drawing (${ratedCount}/${rivals.length} ranked)`;
            }
            const capEl = document.getElementById('bestdrawing-rank-caption');
            if (capEl) {
                const myDoneOnline = mode === 'online' && ((onlineRole === 'host' && hostVoteDone) || (onlineRole === 'guest' && guestVoteDone));
                if (myDoneOnline && target) {
                    capEl.textContent = `✅ Rated ${target.name} ${curRating}⭐ — waiting for ${target.name} to finish!`;
                } else {
                    capEl.textContent = curRating > 0 ? `${STAR_RANK_LABELS[curRating]} • Tap ✅ DONE RATING!` : 'Tap 1 to 5 stars!';
                }
            }
            const rivalsEl = document.getElementById('bestdrawing-rank-rivals');
            if (rivalsEl && typeof document.createElement === 'function') {
                rivalsEl.innerHTML = '';
                for (const r of rivals) {
                    const b = document.createElement('button');
                    b.type = 'button';
                    const rv = myVotes[r.idx] || 0;
                    const isSel = target && r.idx === target.idx;
                    b.textContent = `${r.avatar} ${r.name}${rv ? ` ⭐${rv}` : ' (rate!)'}`;
                    b.style.cssText = `font-size:0.85rem;font-weight:800;padding:4px 10px;border-radius:999px;cursor:pointer;border:2px solid ${isSel ? '#facc15' : (rv ? '#22c55e' : '#64748b')};background:${isSel ? '#422006' : 'rgba(30,41,59,0.9)'};color:${isSel ? '#fde047' : '#e2e8f0'};`;
                    b.addEventListener('click', () => {
                        selectedVoteTarget = r.idx;
                        safeSfx('tick');
                        syncStarRankerDOM();
                        draw();
                    });
                    rivalsEl.appendChild(b);
                }
            }
            const starBtns = box.querySelectorAll ? box.querySelectorAll('.bd-star-btn') : [];
            for (const btn of starBtns) {
                const s = parseInt(btn.getAttribute('data-star') || '0', 10);
                const lit = s > 0 && s <= curRating;
                btn.setAttribute('aria-pressed', lit ? 'true' : 'false');
                btn.style.background = lit ? 'linear-gradient(135deg,#facc15,#f59e0b)' : 'rgba(30,41,59,0.95)';
                btn.style.color = lit ? '#0f172a' : '#fde047';
                btn.style.borderColor = lit ? '#fef08a' : '#f59e0b';
                btn.style.boxShadow = lit ? '0 0 12px rgba(250,204,21,0.6)' : 'none';
            }
            const doneBtn = document.getElementById('bestdrawing-rank-done');
            if (doneBtn) {
                const myDoneOnline = mode === 'online' && ((onlineRole === 'host' && hostVoteDone) || (onlineRole === 'guest' && guestVoteDone));
                if (myDoneOnline && target) {
                    doneBtn.textContent = `⏳ WAITING FOR ${target.name.toUpperCase()}...`;
                    doneBtn.style.background = '#0284c7';
                    doneBtn.style.borderColor = '#7dd3fc';
                } else if (unratedCount === 0) {
                    doneBtn.textContent = mode === 'local' && players[voter] ? `✅ ${players[voter].name} DONE` : '✅ DONE RATING';
                    doneBtn.style.background = '#16a34a';
                    doneBtn.style.borderColor = '#86efac';
                } else {
                    doneBtn.textContent = `⭐ Rate ${unratedCount} left`;
                    doneBtn.style.background = '#334155';
                    doneBtn.style.borderColor = '#f59e0b';
                }
            }
        }
        function botsAllVoted() {
            return players.every(p => p.kind !== 'bot' || !p.alive || p.votedDone || votesBy[p.idx]);
        }

        // ---------------- Phase transitions ----------------
        function finishDrawPhase() {
            commitStroke();
            if (mode === 'local' && drawerPos < drawOrder.length - 1) {
                drawerPos++;
                const np = players[drawOrder[drawerPos]];
                phaseTimer = DRAW_LOCAL_SECS;
                phaseElapsed = 0;
                warned10 = false;
                curStroke = null; strokePointerId = null;
                safeSfx('tick');
                playTone(660, 0.12, 'triangle', 0.14);
                updateHud(`👥 Pass to ${np.avatar} ${np.name}! Draw “${prompt}”! (${drawerPos + 1}/${drawOrder.length})`);
                return;
            }
            startVotePhase();
        }
        function startVotePhase() {
            phase = 'vote';
            phaseElapsed = 0;
            phaseTimer = VOTE_SECS;
            votesBy = {};
            hostVoteDone = false;
            guestVoteDone = false;
            onlineBothVotedAt = -99;
            selectedVoteTarget = -1;
            hoverStar = null;
            lastHumanVoteAt = -99;
            votePop = null;
            voterOrder = alivePlayers().map(p => p.idx);
            voterPos = 0;
            for (const p of players) {
                p.votedDone = false;
                if (p.kind === 'bot') p.voteAt = 1.5 + p.idx * 2.2 + Math.random() * 2;
            }
            ensureSelectedVoteTarget();
            safeSfx('fanfare');
            const myRival = mode === 'online' ? players[meIdx === 0 ? 1 : 0] : null;
            showBanner(
                '⭐ 5-STAR RATING!',
                myRival
                    ? `Rate ${myRival.avatar} ${myRival.name}'s drawing 1–5⭐, then tap ✅ DONE RATING!`
                    : 'Tap 1–5 stars to rank every rival drawing — stars become tower layers!',
                2100
            );
            playTone(587, 0.14, 'triangle', 0.15);
            setTimeout(() => playTone(880, 0.18, 'triangle', 0.15), 130);
            if (mode === 'local') {
                const v = players[voterOrder[0]];
                updateHud(`⭐ 5-STAR RATING! ${v.avatar} ${v.name} rates every drawing 1–5⭐!`);
            } else if (myRival) {
                updateHud(`⭐ RATE ${myRival.avatar} ${myRival.name}'S DRAWING (1–5⭐), then tap ✅ DONE RATING so both towers grow!`);
            } else {
                updateHud(`⭐ 5-STAR RANKING! Tap 1–5⭐ on the star bar or under each drawing — stars become layers!`);
            }
            syncStarRankerDOM();
            if (mode === 'online' && onlineRole === 'host' && global.CubeJoin && typeof global.CubeJoin.pushNow === 'function') {
                global.CubeJoin.pushNow('bestdrawing');
            }
        }
        function castVote(voterIdx, targetIdx, stars) {
            if (phase !== 'vote') return false;
            const voter = players[voterIdx], target = players[targetIdx];
            if (!voter || !target || !voter.alive || !target.alive || voterIdx === targetIdx) return false;
            stars = clamp(Math.round(stars), 1, 5);
            if (!votesBy[voterIdx]) votesBy[voterIdx] = {};
            votesBy[voterIdx][targetIdx] = stars;
            if (voterIdx === currentVoterIdx()) {
                lastHumanVoteAt = phaseElapsed;
                votePop = { targetIdx, star: stars, until: Date.now() + 900 };
                const nextUnrated = nextUnratedRival(voterIdx);
                selectedVoteTarget = nextUnrated ? nextUnrated.idx : targetIdx;
                // Allow changing your mind before confirming; reset confirmation so tapping a new star doesn't snap away instantly
                if (mode === 'online') {
                    if (onlineRole === 'host') hostVoteDone = false;
                    else if (onlineRole === 'guest') guestVoteDone = false;
                    onlineBothVotedAt = -99;
                }
            }
            safeSfx('coin');
            playTone(460 + stars * 95, 0.11, 'triangle', 0.14);
            if (mode === 'local' && voterIdx === currentVoterIdx() && ratedAll(voterIdx)) advanceLocalVoter();
            if (mode === 'online' && global.CubeJoin && typeof global.CubeJoin.pushNow === 'function') {
                global.CubeJoin.pushNow('bestdrawing');
            }
            if (mode === 'online' && voterIdx === meIdx) {
                updateHud(`⭐ Selected ${stars}★ for ${target.avatar} ${target.name}! Tap ✅ DONE RATING when ready!`);
            } else {
                updateHud();
            }
            syncStarRankerDOM();
            return true;
        }
        function handleVoteDoneClick() {
            if (phase !== 'vote') return;
            const voter = currentVoterIdx();
            if (mode === 'local') {
                advanceLocalVoter();
                syncStarRankerDOM();
                draw();
                return;
            }
            if (mode === 'bot') {
                if (!ratedAll(0)) {
                    const nr = nextUnratedRival(0);
                    if (nr) selectedVoteTarget = nr.idx;
                    playTone(330, 0.12, 'sine', 0.13);
                    showBanner('⭐ RANK EVERY RIVAL FIRST!', nr ? `Tap 1–5 stars below for ${nr.avatar} ${nr.name}!` : 'Tap 1–5 stars to rank!', 1800);
                    updateHud(nr ? `⭐ Tap 1–5 stars to rank ${nr.avatar} ${nr.name} first!` : '⭐ Rate every rival drawing 1–5⭐!');
                    syncStarRankerDOM();
                    draw();
                    return;
                }
                for (const p of players) {
                    if (p.kind === 'bot' && p.alive && !p.votedDone) botCastVotes(p);
                }
                finishVotePhase();
                draw();
                return;
            }
            if (mode === 'online') {
                if (!ratedAll(meIdx)) {
                    const nr = nextUnratedRival(meIdx);
                    if (nr) selectedVoteTarget = nr.idx;
                    playTone(330, 0.12, 'sine', 0.13);
                    showBanner('⭐ RATE YOUR FRIEND FIRST!', nr ? `Tap 1–5 stars below for ${nr.avatar} ${nr.name}!` : 'Tap 1–5 stars!', 1800);
                    syncStarRankerDOM();
                    draw();
                    return;
                }
                const rivalP = players[meIdx === 0 ? 1 : 0];
                const myStars = (votesBy[meIdx] && rivalP) ? (votesBy[meIdx][rivalP.idx] || 0) : 0;
                if (onlineRole === 'host') hostVoteDone = true;
                else if (onlineRole === 'guest') guestVoteDone = true;
                if (onlineRole === 'host' && allVotesIn() && hostVoteDone && guestVoteDone) {
                    finishVotePhase();
                } else {
                    updateHud(`✅ You gave ${rivalP ? rivalP.name : 'your friend'} ${myStars}⭐! Waiting for ${rivalP ? rivalP.name : 'your friend'} to finish rating...`);
                }
                if (global.CubeJoin && typeof global.CubeJoin.pushNow === 'function') global.CubeJoin.pushNow('bestdrawing');
                syncStarRankerDOM();
                draw();
            }
        }
        function botCastVotes(bot) {
            if (!votesBy[bot.idx]) votesBy[bot.idx] = {};
            for (const t of alivePlayers()) {
                if (t.idx === bot.idx) continue;
                const perceived = t.kind === 'bot' ? t.quality : drawingQuality(t.drawing);
                let stars = Math.round(1 + perceived * 3.4 + (Math.random() - 0.55) * 1.6);
                // Bots are a little stingy with the leader
                if (t.totalStars > 12) stars -= 1;
                votesBy[bot.idx][t.idx] = clamp(stars, 1, 5);
            }
            bot.votedDone = true;
        }
        function advanceLocalVoter() {
            if (voterPos < voterOrder.length - 1) {
                voterPos++;
                phaseTimer = VOTE_SECS;
                selectedVoteTarget = -1;
                hoverStar = null;
                ensureSelectedVoteTarget();
                const v = players[voterOrder[voterPos]];
                safeSfx('tick');
                showBanner(`⭐ ${v.avatar} ${v.name}'S TURN!`, 'Tap 1–5 stars to rank every rival drawing!', 1700);
                updateHud(`⭐ 5-STAR RANKING! ${v.avatar} ${v.name} rates every drawing 1–5⭐!`);
                syncStarRankerDOM();
            } else {
                finishVotePhase();
            }
        }
        function allVotesIn() {
            if (mode === 'bot') return ratedAll(0) && botsAllVoted();
            if (mode === 'online' && onlineRole === 'host') {
                const guestVotes = votesBy[1] || {};
                const guestDoneVotes = alivePlayers().every(p => p.idx === 1 || typeof guestVotes[p.idx] === 'number');
                return ratedAll(0) && guestDoneVotes;
            }
            return false;
        }
        function finishVotePhase() {
            if (phase !== 'vote') return;
            for (const p of players) {
                p.roundStars = 0;
                p.beforeStarsLayers = p.layers;
                if (!p.alive) continue;
                for (const voterKey of Object.keys(votesBy)) {
                    const s = votesBy[voterKey][p.idx];
                    if (typeof s === 'number') p.roundStars += s;
                }
                p.layers += p.roundStars;
                p.totalStars += p.roundStars;
                p.preSinkLayers = p.layers;
            }
            const me = myPlayer();
            if (me && mode !== 'online' || me) {
                if (me && me.totalStars > best) best = saveBestScore(BEST_KEY, me.totalStars, 'bestdrawing-best');
            }
            phase = 'lava';
            phaseElapsed = 0;
            phaseTimer = LAVA_SECS;
            hoverStar = null;
            selectedVoteTarget = -1;
            syncStarRankerDOM();
            safeSfx('fanfare');
            const myGain = me ? me.roundStars : 0;
            showBanner('⭐ TOWERS GROWING!', `You got +${myGain} points! Watch your tower grow, then lava sinks ${sinkFor(level)}!`, 2900);
            playTone(587, 0.18, 'triangle', 0.15);
            setTimeout(() => playTone(880, 0.22, 'triangle', 0.15), 160);
            updateHud(`⭐ Level ${level}: You got +${myGain} points — your tower grows +${myGain} layers, then lava sinks ${sinkFor(level)}!`);
            if (mode === 'online' && onlineRole === 'host' && global.CubeJoin && typeof global.CubeJoin.pushNow === 'function') {
                global.CubeJoin.pushNow('bestdrawing');
            }
        }
        function finishLavaPhase() {
            const sink = sinkFor(level);
            for (const p of players) {
                if (!p.alive) continue;
                p.layers -= sink;
                if (p.layers <= 0) {
                    p.layers = 0;
                    p.alive = false;
                    safeSfx('crash');
                }
            }
            const alive = alivePlayers();
            if (alive.length <= 1) {
                if (alive.length === 1) winnerIdx = alive[0].idx;
                else {
                    // Everyone sank together: most layers before the sink, then most total stars wins.
                    let bestP = null;
                    for (const p of players) {
                        if (!bestP || p.preSinkLayers > bestP.preSinkLayers || (p.preSinkLayers === bestP.preSinkLayers && p.totalStars > bestP.totalStars)) bestP = p;
                    }
                    winnerIdx = bestP ? bestP.idx : -1;
                }
                gameOverNow();
                return;
            }
            level++;
            pickPrompt();
            setupDrawPhase();
            showBanner(`🏁 LEVEL ${level}!`, `✏️ Draw: ${prompt} — lava will sink ${sinkFor(level)} layers!`, 2600);
            updateHud(`🏁 Level ${level}! 🌋 Lava will sink ${sinkFor(level)} layers this time! Draw “${prompt}”!`);
            if (mode === 'online' && onlineRole === 'host' && global.CubeJoin && typeof global.CubeJoin.pushNow === 'function') {
                global.CubeJoin.pushNow('bestdrawing');
            }
        }
        function awardCoinsOnce() {
            if (coinsAwarded) return;
            coinsAwarded = true;
            const w = players[winnerIdx];
            if (!w) return;
            if (mode === 'bot') {
                if (winnerIdx === 0) safeCoins(WIN_COINS, 'Best Drawing Champion! 🏆', 'bestdrawing', false);
                else safeCoins(FINISH_COINS, 'Best Drawing match finished!', 'bestdrawing', true);
            } else if (mode === 'local') {
                safeCoins(LOCAL_COINS, `Best Drawing: ${w.name} wins!`, 'bestdrawing', false);
            } else if (mode === 'online') {
                if (winnerIdx === meIdx) safeCoins(WIN_COINS, 'Best Drawing Online Win! 🏆', 'bestdrawing', false);
                else safeCoins(FINISH_COINS, 'Best Drawing Online match finished!', 'bestdrawing', true);
            }
            if (mode === 'bot' && winnerIdx === 0) { safeConfetti(40); safeSfx('fanfare'); }
        }
        function gameOverNow() {
            phase = 'gameover';
            phaseElapsed = 0;
            phaseTimer = 0;
            hoverStar = null;
            syncStarRankerDOM();
            const me = myPlayer();
            if (me && me.totalStars > best) best = saveBestScore(BEST_KEY, me.totalStars, 'bestdrawing-best');
            awardCoinsOnce();
            const w = players[winnerIdx];
            safeSfx('fanfare');
            updateHud(`🏆 ${w ? `${w.avatar} ${w.name} wins Best Drawing!` : 'Match over!'} Last one standing wins!`);
            if (mode === 'online' && onlineRole === 'host' && global.CubeJoin && typeof global.CubeJoin.pushNow === 'function') {
                global.CubeJoin.pushNow('bestdrawing');
            }
        }
        // Live-commit strokes: the stroke object is pushed into the player's
        // drawing the moment drawing starts, so NO interruption (timer end,
        // pointercancel, window blur, phase change) can ever delete a stroke
        // that is already on the paper.
        function beginStroke(lp, pid) {
            if (curStroke) return false; // one active stroke at a time (second touch ignored)
            const dp = drawerPlayer();
            if (!dp) return false;
            curStroke = { col: BRUSH_COLORS[curColor], size: BRUSH_SIZES[curSize], pts: [[lp.x, lp.y]] };
            strokePointerId = (pid === undefined ? null : pid);
            dp.drawing.push(curStroke);
            return true;
        }
        function extendStroke(lp, pid) {
            if (!curStroke) return;
            if (pid !== undefined && strokePointerId !== null && pid !== strokePointerId) return;
            const last = curStroke.pts[curStroke.pts.length - 1];
            if (Math.hypot(lp.x - last[0], lp.y - last[1]) >= 2) curStroke.pts.push([lp.x, lp.y]);
        }
        function commitStroke() {
            curStroke = null;
            strokePointerId = null;
        }

        // ---------------- Update loop ----------------
        function update(dt) {
            animT += dt;
            phaseElapsed += dt;
            if (phase === 'menu' || phase === 'gameover') return;
            if (mode === 'online' && onlineRole === 'guest') return; // host drives phases
            phaseTimer -= dt;
            if (phase === 'draw') {
                if (phaseTimer <= 10 && phaseTimer > 0 && !warned10) {
                    warned10 = true;
                    playTone(880, 0.12, 'square', 0.12);
                    showBanner('⚠️ 10 SECONDS LEFT!', 'Finish your drawing — your paper is saved!', 1800);
                }
                if (mode === 'online' && onlineRole === 'host' && hostDone && guestDone) { finishDrawPhase(); return; }
                if (phaseTimer <= 0) finishDrawPhase();
            } else if (phase === 'vote') {
                if (mode === 'bot') {
                    for (const p of players) {
                        if (p.kind === 'bot' && p.alive && !p.votedDone && phaseElapsed >= p.voteAt) botCastVotes(p);
                    }
                    // Brief 1.1s star-glow reveal after your last vote (or instant via DONE VOTING)
                    if (allVotesIn() && (phaseElapsed - lastHumanVoteAt) >= 1.1) { finishVotePhase(); return; }
                } else if (mode === 'online' && onlineRole === 'host') {
                    // Finish cleanly as soon as BOTH players have rated each other AND tapped ✅ DONE RATING (or when the timer hits 0).
                    if (allVotesIn() && hostVoteDone && guestVoteDone) {
                        finishVotePhase();
                        return;
                    }
                } else if (mode === 'local') {
                    if (phaseTimer <= 0) { advanceLocalVoter(); return; }
                }
                if (phaseTimer <= 0) finishVotePhase();
            } else if (phase === 'lava') {
                if (phaseTimer <= 0) finishLavaPhase();
            }
        }

        // ---------------- Layout helpers ----------------
        function tilesFor(n) {
            // Framed gallery cards cleanly inside y = 54..380 (never colliding with top strip or bottom 5-star ranking dock)
            if (n <= 1) return [{ x: 200, y: 64, w: 380, h: 304 }];
            if (n === 2) return [
                { x: 30, y: 64, w: 348, h: 304 }, { x: 402, y: 64, w: 348, h: 304 }
            ];
            if (n === 3) return [
                { x: 18, y: 68, w: 238, h: 294 }, { x: 271, y: 68, w: 238, h: 294 }, { x: 524, y: 68, w: 238, h: 294 }
            ];
            if (n === 4) return [
                { x: 84, y: 54, w: 294, h: 158 }, { x: 402, y: 54, w: 294, h: 158 },
                { x: 84, y: 222, w: 294, h: 158 }, { x: 402, y: 222, w: 294, h: 158 }
            ];
            return [
                { x: 18, y: 54, w: 238, h: 158 }, { x: 271, y: 54, w: 238, h: 158 }, { x: 524, y: 54, w: 238, h: 158 },
                { x: 144, y: 222, w: 238, h: 158 }, { x: 398, y: 222, w: 238, h: 158 }
            ];
        }
        function fitQuad(tile) {
            const qw = Math.min(tile.w - 8, (tile.h - 6) * 2);
            const qh = Math.min(tile.h - 6, qw / 2);
            return { x: tile.x + (tile.w - qw) / 2, y: tile.y + (tile.h - qh) / 2, w: qw, h: qh };
        }
        function bilerp(q, u, v) {
            // q: [TL,TR,BR,BL]
            const top = { x: q[0].x + (q[1].x - q[0].x) * u, y: q[0].y + (q[1].y - q[0].y) * u };
            const bot = { x: q[3].x + (q[2].x - q[3].x) * u, y: q[3].y + (q[2].y - q[3].y) * u };
            return { x: top.x + (bot.x - top.x) * v, y: top.y + (bot.y - top.y) * v };
        }
        function drawStrokesOnQuad(strokes, quad, frac, widthScale) {
            // quad: [TL,TR,BR,BL] screen points for paper corners
            ctx.save();
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            let budget = frac >= 1 ? Infinity : null;
            let totalPts = 0;
            if (budget === null) {
                for (const s of strokes) totalPts += s.pts.length;
                budget = Math.floor(totalPts * frac);
            }
            for (const s of strokes) {
                if (budget <= 0) break;
                ctx.strokeStyle = s.col;
                ctx.lineWidth = Math.max(1, s.size * widthScale);
                ctx.beginPath();
                const n = Math.min(s.pts.length, budget);
                for (let i = 0; i < n; i++) {
                    const p = bilerp(quad, clamp(s.pts[i][0] / PAPER_W, 0, 1), clamp(s.pts[i][1] / PAPER_H, 0, 1));
                    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
                }
                if (n === 1) {
                    const p = bilerp(quad, clamp(s.pts[0][0] / PAPER_W, 0, 1), clamp(s.pts[0][1] / PAPER_H, 0, 1));
                    ctx.moveTo(p.x - 0.1, p.y); ctx.lineTo(p.x + 0.1, p.y);
                }
                ctx.stroke();
                budget -= n;
            }
            ctx.restore();
        }
        function rectQuad(r) {
            return [{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.h }, { x: r.x, y: r.y + r.h }];
        }

        // ---------------- Drawing: shared bits ----------------
        function drawTopStrip(titleLeft, timerText) {
            ctx.save();
            ctx.fillStyle = 'rgba(12, 18, 38, 0.94)';
            ctx.fillRect(0, 0, W, 48);
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(0, 48); ctx.lineTo(W, 48); ctx.stroke();
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'left';
            ctx.fillStyle = '#a5b4fc';
            ctx.font = '900 13px Outfit, sans-serif';
            ctx.fillText(titleLeft, 16, 24);
            ctx.textAlign = 'center';
            ctx.fillStyle = phaseTimer <= 10 && phaseTimer > 0 ? '#f87171' : '#fde047';
            ctx.font = '900 17px Outfit, sans-serif';
            ctx.fillText(timerText, W * 0.56, 24);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '800 12px Outfit, sans-serif';
            const meP = players[meIdx];
            ctx.fillText(`Lv${level} 🌋-${sinkFor(level)} 🧱${meP ? meP.layers : BASE_LAYERS}`, W - 16, 24);
            ctx.restore();
        }
        function toolbarButtons() {
            const btns = [];
            BRUSH_COLORS.forEach((c, i) => btns.push({ id: 'color-' + i, kind: 'color', i, cx: 92 + i * 36, cy: 398, r: 14 }));
            BRUSH_SIZES.forEach((s, i) => btns.push({ id: 'size-' + i, kind: 'size', i, cx: 420 + i * 36, cy: 398, r: 13 }));
            btns.push({ id: 'undo', kind: 'rect', x: 516, y: 380, w: 64, h: 32, label: '↩ Undo' });
            btns.push({ id: 'clear', kind: 'rect', x: 516, y: 418, w: 64, h: 32, label: '🗑 Clear' });
            const myDrawDoneOnline = mode === 'online' && ((onlineRole === 'host' && hostDone) || (onlineRole === 'guest' && guestDone));
            btns.push({ id: 'done', kind: 'rect', x: 682, y: 388, w: 88, h: 66, label: myDrawDoneOnline ? '⏳ WAIT' : (mode === 'local' ? '✅ DONE' : '✅ DONE!'), waiting: myDrawDoneOnline });
            return btns;
        }
        function drawToolbar() {
            ctx.save();
            ctx.fillStyle = 'rgba(12, 18, 38, 0.9)';
            ctx.fillRect(0, 372, W, 108);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const b of toolbarButtons()) {
                if (b.kind === 'color') {
                    ctx.beginPath(); ctx.arc(b.cx, b.cy, b.r, 0, Math.PI * 2);
                    ctx.fillStyle = BRUSH_COLORS[b.i]; ctx.fill();
                    ctx.strokeStyle = b.i === curColor ? '#fde047' : 'rgba(255,255,255,0.5)';
                    ctx.lineWidth = b.i === curColor ? 4 : 1.5; ctx.stroke();
                } else if (b.kind === 'size') {
                    ctx.beginPath(); ctx.arc(b.cx, b.cy, b.r, 0, Math.PI * 2);
                    ctx.fillStyle = b.i === curSize ? '#38bdf8' : 'rgba(148,163,184,0.35)'; ctx.fill();
                    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5; ctx.stroke();
                    ctx.fillStyle = '#0f172a';
                    ctx.beginPath(); ctx.arc(b.cx, b.cy, BRUSH_SIZES[b.i] / 2, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.fillStyle = b.id === 'done' ? (b.waiting ? '#0284c7' : '#16a34a') : 'rgba(30,41,59,0.95)';
                    rRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
                    ctx.strokeStyle = b.id === 'done' ? (b.waiting ? '#7dd3fc' : '#86efac') : '#64748b'; ctx.lineWidth = 2; ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    ctx.font = `900 ${b.id === 'done' ? 15 : 12}px Outfit, sans-serif`;
                    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
                }
            }
            ctx.restore();
        }
        function camArena() {
            const C3 = global.Cube3D;
            return C3.makeTiltedCam(W, H, {
                cx: W * 0.5, cy: H * 0.5, halfW: W * 0.5, halfH: H * 0.5,
                screenCx: W * 0.5, screenCy: H * 0.54, depthBase: 2.9, tiltStrength: 0.62,
                scaleX: 0.88, tiltY: 0.74, heightScale: 1.0
            });
        }
        function drawPaperPhase() {
            const dp = drawerPlayer();
            const strokes = dp ? dp.drawing.slice() : [];
            if (curStroke) strokes.push(curStroke);
            if (is3D() && global.Cube3D) {
                const C3 = global.Cube3D;
                const cam = camArena();
                C3.drawBox(ctx, cam, PAPER.x, PAPER.y, PAPER.x + PAPER.w, PAPER.y + PAPER.h, 0, 12, '#f8fafc', {
                    top: '#ffffff', front: '#cbd5e1', side: '#94a3b8', stroke: '#334155', lw: 2
                });
                const q = [
                    cam.project(PAPER.x, PAPER.y, 13), cam.project(PAPER.x + PAPER.w, PAPER.y, 13),
                    cam.project(PAPER.x + PAPER.w, PAPER.y + PAPER.h, 13), cam.project(PAPER.x, PAPER.y + PAPER.h, 13)
                ];
                const pc = cam.project(PAPER.x + PAPER.w / 2, PAPER.y + PAPER.h / 2, 13);
                drawStrokesOnQuad(strokes, q, 1, Math.max(0.4, pc.s || 1));
            } else {
                ctx.save();
                ctx.fillStyle = '#ffffff';
                rRect(ctx, PAPER.x - 6, PAPER.y - 6, PAPER.w + 12, PAPER.h + 12, 12); ctx.fill();
                ctx.strokeStyle = '#334155'; ctx.lineWidth = 3; ctx.stroke();
                ctx.beginPath(); ctx.rect(PAPER.x, PAPER.y, PAPER.w, PAPER.h); ctx.clip();
                drawStrokesOnQuad(strokes, rectQuad(PAPER), 1, 1);
                ctx.restore();
            }
            drawToolbar();
        }
        function screenToPaper(pt) {
            if (is3D() && global.Cube3D) {
                const cam = camArena();
                const w = cam.unproject(pt.x, pt.y);
                const lx = (w.x - PAPER.x) / PAPER.w * PAPER_W;
                const ly = (w.y - PAPER.y) / PAPER.h * PAPER_H;
                if (lx < 0 || ly < 0 || lx > PAPER_W || ly > PAPER_H) return null;
                return { x: lx, y: ly };
            }
            const lx = (pt.x - PAPER.x) / PAPER.w * PAPER_W;
            const ly = (pt.y - PAPER.y) / PAPER.h * PAPER_H;
            if (lx < 0 || ly < 0 || lx > PAPER_W || ly > PAPER_H) return null;
            return { x: lx, y: ly };
        }
        function inRect(pt, r) { return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h; }

        // ---------------- Gallery / 5-Star Ranking drawing ----------------
        function drawGalleryTile(p, tile, idx, frac, showStarsRow) {
            const voter = currentVoterIdx();
            const canRate = p.idx !== voter;
            const isCompact = tile.h < 190;
            const footerH = isCompact ? 54 : 74;
            const pad = 8;
            const paperArea = { x: tile.x + pad, y: tile.y + 6, w: tile.w - pad * 2, h: tile.h - footerH - 8 };
            const isSelected = showStarsRow && canRate && p.idx === selectedVoteTarget;
            const mine = (votesBy[voter] || {})[p.idx] || 0;
            const hovered = (hoverStar && hoverStar.targetIdx === p.idx) ? hoverStar.star : 0;
            const displayStars = hovered || mine;

            // Framed dark card container (zero white-on-white or row overlap in BOTH 2D & 3D)
            ctx.save();
            ctx.fillStyle = isSelected ? 'rgba(30, 27, 75, 0.95)' : 'rgba(15, 23, 42, 0.92)';
            rRect(ctx, tile.x, tile.y, tile.w, tile.h, 12);
            ctx.fill();
            ctx.strokeStyle = isSelected ? '#facc15' : p.color;
            ctx.lineWidth = isSelected ? 3.5 : 2.5;
            if (isSelected) { ctx.shadowColor = 'rgba(250, 204, 21, 0.45)'; ctx.shadowBlur = 12; }
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();

            // Drawing paper inside top of card (3D perspective slab in 3D mode, crisp flat sheet in 2D mode)
            if (is3D() && global.Cube3D) {
                const depth = isCompact ? 6 : 9;
                const insetX = isCompact ? 7 : 11;
                const px0 = paperArea.x + 2, px1 = paperArea.x + paperArea.w - 2;
                const py0 = paperArea.y + 2, py1 = paperArea.y + paperArea.h - depth - 2;
                const tl = { x: px0 + insetX, y: py0 };
                const tr = { x: px1 - insetX, y: py0 };
                const br = { x: px1, y: py1 };
                const bl = { x: px0, y: py1 };
                // Drop shadow
                ctx.save();
                ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
                ctx.beginPath();
                ctx.moveTo(bl.x + 4, bl.y + depth + 4); ctx.lineTo(br.x + 4, br.y + depth + 4);
                ctx.lineTo(tr.x + 4, tr.y + depth + 4); ctx.lineTo(tl.x + 4, tl.y + depth + 4);
                ctx.closePath(); ctx.fill();
                // Extruded front face
                ctx.fillStyle = '#cbd5e1';
                ctx.beginPath();
                ctx.moveTo(bl.x, bl.y); ctx.lineTo(br.x, br.y);
                ctx.lineTo(br.x, br.y + depth); ctx.lineTo(bl.x, bl.y + depth);
                ctx.closePath(); ctx.fill();
                ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1; ctx.stroke();
                // Top paper quad
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(tl.x, tl.y); ctx.lineTo(tr.x, tr.y);
                ctx.lineTo(br.x, br.y); ctx.lineTo(bl.x, bl.y);
                ctx.closePath(); ctx.fill();
                ctx.strokeStyle = p.color; ctx.lineWidth = 1.6; ctx.stroke();
                ctx.clip();
                // Keep 2:1 aspect ratio inside the tilted quad
                const innerQ = [
                    bilerp([tl, tr, br, bl], 0.04, 0.05),
                    bilerp([tl, tr, br, bl], 0.96, 0.05),
                    bilerp([tl, tr, br, bl], 0.96, 0.95),
                    bilerp([tl, tr, br, bl], 0.04, 0.95)
                ];
                drawStrokesOnQuad(p.drawing, innerQ, frac, (paperArea.w / PAPER_W) * 1.15);
                ctx.restore();
            } else {
                const fq = fitQuad(paperArea);
                ctx.save();
                ctx.fillStyle = '#ffffff';
                rRect(ctx, paperArea.x, paperArea.y, paperArea.w, paperArea.h, 8); ctx.fill();
                ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.8; ctx.stroke();
                ctx.beginPath(); ctx.rect(fq.x, fq.y, fq.w, fq.h); ctx.clip();
                drawStrokesOnQuad(p.drawing, rectQuad(fq), frac, fq.w / PAPER_W);
                ctx.restore();
            }

            // Selected spotlight pill on top-right corner of card
            if (isSelected) {
                ctx.save();
                ctx.fillStyle = '#facc15';
                rRect(ctx, tile.x + tile.w - 94, tile.y + 8, 86, 18, 9); ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 10px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('⭐ RATE THIS', tile.x + tile.w - 51, tile.y + 17);
                ctx.restore();
            }

            // High-contrast nameplate row (always on dark card backdrop, NEVER on white paper)
            const nameY = paperArea.y + paperArea.h + (isCompact ? 13 : 19);
            const isMineCard = (p.idx === meIdx && mode !== 'local') || (mode === 'local' && p.idx === voter);
            const displayName = `${p.avatar} ${p.name}${isMineCard ? ' (YOU)' : ''}`;
            ctx.save();
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'left';
            ctx.fillStyle = isMineCard ? '#7dd3fc' : '#ffffff';
            ctx.font = `900 ${isCompact ? 12 : 14}px Outfit, sans-serif`;
            ctx.fillText(displayName, tile.x + 12, nameY);
            // Live star count pill on right (in online 2P hide rival's secret vote on YOUR card until both finish so rating is fair and never confusing!)
            const totalS = (mode === 'online' && !canRate) ? null : liveStars(p.idx);
            const pillW = isCompact ? 46 : 54, pillH = isCompact ? 18 : 21;
            const pillX = tile.x + tile.w - pillW - 10, pillY = nameY - pillH / 2;
            ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
            rRect(ctx, pillX, pillY, pillW, pillH, 9); ctx.fill();
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)'; ctx.lineWidth = 1.2; ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fde047';
            ctx.font = `900 ${isCompact ? 11 : 12}px Outfit, sans-serif`;
            ctx.fillText(totalS === null ? '⭐ ?' : `⭐ ${totalS}`, pillX + pillW / 2, nameY + 0.5);
            ctx.restore();

            // Card footer: YOUR DRAWING badge OR interactive 5-star vector ranking bar
            if (showStarsRow) {
                const starY = tile.y + tile.h - (isCompact ? 18 : 25);
                if (!canRate) {
                    const otherP = mode === 'online' ? players[p.idx === 0 ? 1 : 0] : null;
                    ctx.save();
                    const bx = tile.x + 10, bw = tile.w - 20, bh = isCompact ? 24 : 30;
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
                    rRect(ctx, bx, starY - bh / 2, bw, bh, 8); ctx.fill();
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'; ctx.lineWidth = 1.4; ctx.stroke();
                    ctx.fillStyle = '#7dd3fc';
                    ctx.font = `800 ${isCompact ? 11 : 12}px Outfit, sans-serif`;
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(
                        tile.w >= 280
                            ? (otherP ? `🧑‍🎨 YOUR DRAWING — ${otherP.name} rates you!` : '🧑‍🎨 YOUR DRAWING — others rank you!')
                            : '🧑‍🎨 YOUR DRAWING',
                        tile.x + tile.w / 2, starY
                    );
                    ctx.restore();
                } else {
                    // Clicking the drawing paper selects this rival in the big bottom 5-star dock
                    lastStarHits.push({
                        rect: { x: paperArea.x, y: paperArea.y, w: paperArea.w, h: paperArea.h },
                        x: paperArea.x + paperArea.w / 2, y: paperArea.y + paperArea.h / 2,
                        selectTarget: p.idx, targetIdx: -3, star: 0, source: 'card-select'
                    });
                    const barX = tile.x + 10, barW = tile.w - 20, barH = isCompact ? 26 : 34;
                    ctx.save();
                    ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
                    rRect(ctx, barX, starY - barH / 2, barW, barH, 9); ctx.fill();
                    ctx.strokeStyle = mine > 0 ? '#facc15' : 'rgba(251, 191, 36, 0.65)';
                    ctx.lineWidth = mine > 0 ? 1.8 : 1.3; ctx.stroke();

                    const badgeW = isCompact ? 42 : 52;
                    const starsAreaW = barW - badgeW - 8;
                    const step = starsAreaW / 5;
                    const outerR = isCompact ? 9.5 : 13;
                    const innerR = outerR * 0.46;
                    const popActive = votePop && votePop.targetIdx === p.idx && Date.now() < votePop.until;

                    for (let s = 1; s <= 5; s++) {
                        const sx = barX + 6 + step * (s - 0.5);
                        const lit = s <= displayStars;
                        const popBoost = (popActive && s <= votePop.star) ? 1.8 : 0;
                        drawStarShape(
                            ctx, sx, starY,
                            outerR + popBoost, innerR + popBoost * 0.45,
                            lit ? '#facc15' : '#1e293b',
                            lit ? '#fef08a' : '#fbbf24',
                            lit ? 1.8 : 1.5
                        );
                        lastStarHits.push({
                            rect: { x: sx - step * 0.5, y: starY - barH * 0.52, w: step, h: barH * 1.04 },
                            x: sx, y: starY, targetIdx: p.idx, star: s, source: 'card'
                        });
                    }
                    // Right status tag on card star bar
                    const tagCx = barX + barW - badgeW / 2 - 4;
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.font = `900 ${isCompact ? 10 : 12}px Outfit, sans-serif`;
                    ctx.fillStyle = mine > 0 ? '#fde047' : '#fbbf24';
                    ctx.fillText(mine > 0 ? `${mine}/5★` : 'RATE!', tagCx, starY + 0.5);
                    ctx.restore();
                }
            }
        }
        function drawVoteDock() {
            const voter = currentVoterIdx();
            const vp = players[voter];
            const rivals = ratableRivals(voter);
            const target = ensureSelectedVoteTarget();
            const myVotes = votesBy[voter] || {};
            const ratedCount = rivals.filter(p => typeof myVotes[p.idx] === 'number').length;
            const unratedCount = rivals.length - ratedCount;
            const targetIdx = target ? target.idx : -1;
            const curRating = target ? (myVotes[target.idx] || 0) : 0;
            const hovered = (hoverStar && hoverStar.targetIdx === targetIdx) ? hoverStar.star : 0;
            const shownStars = hovered || curRating;

            const dock = { x: 14, y: 390, w: W - 28, h: 82 };
            ctx.save();
            const dg = ctx.createLinearGradient(dock.x, dock.y, dock.x, dock.y + dock.h);
            dg.addColorStop(0, '#1e1b4b');
            dg.addColorStop(1, '#0f172a');
            ctx.fillStyle = dg;
            rRect(ctx, dock.x, dock.y, dock.w, dock.h, 14); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.stroke();

            // Left block: 5-STAR RANKING header + active target + rival switcher
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fde047';
            ctx.font = '900 11px Outfit, sans-serif';
            ctx.fillText(mode === 'online' && vp ? `⭐ YOU: ${vp.avatar} ${vp.name}` : '⭐ 5-STAR RANKING', 28, 407);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 15px Outfit, sans-serif';
            ctx.fillText(target ? `Rate ${target.avatar} ${target.name}` : 'All ranked!', 28, 430);

            if (rivals.length > 1 && target) {
                const rPos = Math.max(0, rivals.findIndex(r => r.idx === target.idx));
                const prevRect = { x: 28, y: 445, w: 26, h: 20 };
                const nextRect = { x: 186, y: 445, w: 26, h: 20 };
                for (const nb of [{ r: prevRect, lbl: '◀', dir: -1 }, { r: nextRect, lbl: '▶', dir: 1 }]) {
                    ctx.fillStyle = 'rgba(51, 65, 85, 0.95)';
                    rRect(ctx, nb.r.x, nb.r.y, nb.r.w, nb.r.h, 6); ctx.fill();
                    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.2; ctx.stroke();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 11px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(nb.lbl, nb.r.x + nb.r.w / 2, nb.r.y + nb.r.h / 2);
                    lastStarHits.push({ rect: nb.r, x: nb.r.x + 13, y: nb.r.y + 10, cycle: nb.dir, targetIdx: -4, star: 0, source: 'dock-nav' });
                }
                ctx.textAlign = 'center';
                ctx.fillStyle = unratedCount === 0 ? '#86efac' : '#cbd5e1';
                ctx.font = '800 11px Outfit, sans-serif';
                ctx.fillText(unratedCount === 0 ? `✅ ${ratedCount}/${rivals.length} ranked!` : `Rival ${rPos + 1}/${rivals.length} • ${unratedCount} left`, 120, 455);
            } else {
                ctx.textAlign = 'left';
                ctx.fillStyle = unratedCount === 0 ? '#86efac' : '#cbd5e1';
                ctx.font = '800 11px Outfit, sans-serif';
                ctx.fillText(unratedCount === 0 ? '✅ Ranked! Tap DONE or change stars' : 'Tap 1–5 stars (or keys 1–5)', 28, 455);
            }

            // Center block: BIG 5-STAR RANKING BUTTONS (1★ .. 5★)
            const starBtnW = 60, starBtnH = 46, starGap = 6;
            const totalStarsW = 5 * starBtnW + 4 * starGap; // 324
            const startX = 246;
            const starTopY = 418;
            const centerX = startX + totalStarsW / 2;

            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.font = '900 12px Outfit, sans-serif';
            ctx.fillStyle = shownStars > 0 ? '#fde047' : '#fbbf24';
            ctx.fillText(shownStars > 0 ? STAR_RANK_LABELS[shownStars] : '👇 TAP A STAR TO RANK 1–5 ⭐', centerX, 405);

            for (let s = 1; s <= 5; s++) {
                const bx = startX + (s - 1) * (starBtnW + starGap);
                const btnRect = { x: bx, y: starTopY, w: starBtnW, h: starBtnH };
                const lit = s <= shownStars;
                ctx.fillStyle = lit ? 'rgba(250, 204, 21, 0.24)' : 'rgba(30, 41, 59, 0.95)';
                rRect(ctx, btnRect.x, btnRect.y, btnRect.w, btnRect.h, 10); ctx.fill();
                ctx.strokeStyle = lit ? '#facc15' : '#64748b';
                ctx.lineWidth = lit ? 2.4 : 1.5; ctx.stroke();
                drawStarShape(
                    ctx, bx + starBtnW / 2, starTopY + 18,
                    12.5, 5.8,
                    lit ? '#facc15' : '#0f172a',
                    lit ? '#fef08a' : '#fbbf24',
                    lit ? 2 : 1.6
                );
                ctx.fillStyle = lit ? '#fef08a' : '#cbd5e1';
                ctx.font = '900 11px Outfit, sans-serif';
                ctx.fillText(`${s}`, bx + starBtnW / 2, starTopY + 37);
                if (targetIdx >= 0) {
                    lastStarHits.push({
                        rect: btnRect,
                        x: bx + starBtnW / 2, y: starTopY + starBtnH / 2,
                        targetIdx, star: s, source: 'dock'
                    });
                }
            }

            // Right block: Working DONE RATING button
            const myDoneOnline = mode === 'online' && ((onlineRole === 'host' && hostVoteDone) || (onlineRole === 'guest' && guestVoteDone));
            const doneRect = { x: 590, y: 404, w: 164, h: 54 };
            ctx.fillStyle = myDoneOnline ? '#0284c7' : (unratedCount === 0 ? '#16a34a' : '#334155');
            rRect(ctx, doneRect.x, doneRect.y, doneRect.w, doneRect.h, 12); ctx.fill();
            ctx.strokeStyle = myDoneOnline ? '#7dd3fc' : (unratedCount === 0 ? '#86efac' : '#f59e0b');
            ctx.lineWidth = 2.4; ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = `900 ${myDoneOnline ? 12 : 14}px Outfit, sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const doneLabel = myDoneOnline
                ? `⏳ WAITING...`
                : (unratedCount === 0
                    ? (mode === 'local' ? `✅ ${vp ? vp.name : ''} DONE` : '✅ DONE RATING')
                    : `⭐ RATE ${unratedCount} LEFT`);
            ctx.fillText(doneLabel, doneRect.x + doneRect.w / 2, doneRect.y + doneRect.h / 2);
            lastStarHits.push({
                rect: doneRect,
                x: doneRect.x + doneRect.w / 2, y: doneRect.y + doneRect.h / 2,
                done: true, targetIdx: -1, star: 0, source: 'dock-done'
            });
            ctx.restore();
        }
        function drawGallery() {
            const list = alivePlayers();
            const tiles = tilesFor(list.length);
            lastStarHits = [];
            const showStars = phase === 'vote';
            if (showStars) ensureSelectedVoteTarget();
            list.forEach((p, i) => {
                // Reveal starts at 35% so NO tile ever looks blank/deleted at first glance
                const frac = clamp(0.35 + (phaseElapsed - i * 0.45) / 2.6, 0, 1);
                drawGalleryTile(p, tiles[i] || tiles[0], i, frac, showStars);
            });
            if (phase === 'vote') {
                drawVoteDock();
            }
        }

        // ---------------- Lava phase drawing (Stage 1: GROW towers by star points! Stage 2: Lava sinks!) ----------------
        function drawLava() {
            const sink = sinkFor(level);
            const GROW_SECS = 3.2;
            const isGrowingStage = phaseElapsed < GROW_SECS;
            const growRaw = clamp(phaseElapsed / 2.4, 0, 1);
            const growEase = 1 - Math.pow(1 - growRaw, 3);
            const sinkProg = isGrowingStage ? 0 : clamp((phaseElapsed - GROW_SECS) / Math.max(0.5, LAVA_SECS - GROW_SECS), 0, 1);
            const n = Math.max(1, players.length);
            ctx.save();
            if (is3D() && global.Cube3D) {
                const C3 = global.Cube3D;
                const cam = camArena();
                const GPU = global.CubeGPU;
                if (GPU) GPU.beginScene(ctx, W, H);
                // Lava slab
                C3.drawBox(ctx, cam, 16, 330, W - 16, H - 14, 0, 10, '#f97316', {
                    top: '#fb9234', front: '#c2410c', side: '#9a3412', stroke: '#7c2d12', lw: 1.5
                });
                // Bubbles
                for (let i = 0; i < 14; i++) {
                    const bx = 40 + ((i * 173 + animT * 30) % (W - 80));
                    const by = 345 + (i * 37) % 95;
                    const bp = cam.project(bx, by, 12);
                    const br = Math.max(1.5, (3 + (i % 4)) * bp.s);
                    C3.drawEllipse(ctx, bp.x, bp.y, br, br, 'rgba(254,215,170,0.8)', null, 0, 10);
                }
                const maxLayers = Math.max(5, ...players.map(p => Math.max(p.preSinkLayers, p.layers, 1)));
                const layerH = clamp(150 / maxLayers, 1.6, 7);
                const towerLabels = [];
                players.forEach((p, i) => {
                    const cx = (i + 0.5) * (W / n);
                    const tw = Math.min(64, W / n - 34);
                    const baseL = typeof p.beforeStarsLayers === 'number' ? p.beforeStarsLayers : Math.max(0, p.preSinkLayers - (p.roundStars || 0));
                    const addedL = p.alive ? (p.roundStars || 0) * growEase : 0;
                    const curVisibleLayers = p.alive ? (baseL + addedL) : p.layers;
                    const sinkPx = p.alive ? sink * layerH * sinkProg : 0;
                    const z0 = 10 - sinkPx;
                    const baseH = Math.max(0, baseL) * layerH;
                    const addedH = Math.max(0, addedL) * layerH;
                    const towerH = Math.max(0, curVisibleLayers) * layerH;
                    if (p.alive && baseH > 0) {
                        C3.drawBox(ctx, cam, cx - tw / 2, 330 - 34, cx + tw / 2, 330 + 34, z0, z0 + baseH, p.color, {
                            top: C3.shade(p.color, 1.2), front: p.color, side: C3.shade(p.color, 0.7), stroke: 'rgba(2,6,23,0.5)', lw: 1.2
                        });
                    }
                    if (p.alive && addedH > 0.2) {
                        // Newly grown star-point layers glow golden as your tower grows upward!
                        C3.drawBox(ctx, cam, cx - tw / 2, 330 - 34, cx + tw / 2, 330 + 34, z0 + baseH, z0 + baseH + addedH, '#facc15', {
                            top: '#fef08a', front: '#facc15', side: '#ca8a04', stroke: 'rgba(2,6,23,0.5)', lw: 1.2
                        });
                    }
                    if (p.alive && towerH > 0) {
                        for (let li = 1; li < Math.floor(towerH / layerH); li++) {
                            const a = cam.project(cx - tw / 2, 330 + 34, z0 + li * layerH);
                            const b = cam.project(cx + tw / 2, 330 + 34, z0 + li * layerH);
                            C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(2,6,23,0.35)', 1);
                        }
                    }
                    const topP = cam.project(cx, 330, z0 + towerH + 14);
                    towerLabels.push({ p, topP, shownLayers: Math.max(0, Math.round(curVisibleLayers - sink * sinkProg)) });
                });
                if (GPU) GPU.endScene(ctx);
                for (const tl of towerLabels) {
                    const { p, topP, shownLayers } = tl;
                    const isMeT = p.idx === meIdx && mode !== 'local';
                    ctx.font = `${Math.round(30 * topP.s)}px sans-serif`;
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(p.alive ? p.avatar : '💀', topP.x, topP.y);
                    ctx.font = '900 12px Outfit, sans-serif'; ctx.fillStyle = isMeT ? '#7dd3fc' : '#fff';
                    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 4;
                    ctx.fillText(`${p.name}${isMeT ? ' (YOU)' : ''}`, topP.x, topP.y - 24);
                    ctx.fillStyle = '#fde047';
                    ctx.fillText(p.alive ? `🧱 ${shownLayers}  ⭐+${p.roundStars}` : '🌋 SUNK!', topP.x, topP.y - 40);
                    ctx.shadowBlur = 0;
                }
                const meP3d = myPlayer();
                ctx.fillStyle = 'rgba(12, 18, 38, 0.88)';
                rRect(ctx, 18, H - 42, W - 190, 32, 9); ctx.fill();
                ctx.strokeStyle = isGrowingStage ? '#facc15' : '#f97316'; ctx.lineWidth = 1.8; ctx.stroke();
                ctx.fillStyle = '#fff';
                ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(
                    isGrowingStage
                        ? `⭐ YOUR TOWER GREW +${meP3d ? meP3d.roundStars : 0} LAYERS FROM RATING POINTS!`
                        : `🌋 LAVA SINKS ${sink} LAYER${sink > 1 ? 'S' : ''} — CAN YOU SURVIVE?`,
                    18 + (W - 190) / 2, H - 26
                );
            } else {
                const lavaY = H - 54;
                const maxLayers = Math.max(5, ...players.map(p => Math.max(p.preSinkLayers, p.layers, 1)));
                const layerH = clamp(250 / maxLayers, 3, 12);
                players.forEach((p, i) => {
                    const cx = (i + 0.5) * (W / n);
                    const tw = Math.min(92, W / n - 26);
                    const baseL = typeof p.beforeStarsLayers === 'number' ? p.beforeStarsLayers : Math.max(0, p.preSinkLayers - (p.roundStars || 0));
                    const addedL = p.alive ? (p.roundStars || 0) * growEase : 0;
                    const curVisibleLayers = p.alive ? (baseL + addedL) : p.layers;
                    const sinkPx = p.alive ? sink * layerH * sinkProg : 0;
                    const towerH = Math.max(0, curVisibleLayers) * layerH;
                    const topY = lavaY - towerH + sinkPx;
                    const totalBlocks = Math.floor(curVisibleLayers);
                    const baseBlocks = Math.floor(baseL);
                    for (let li = 0; li < totalBlocks; li++) {
                        const by = lavaY - (li + 1) * layerH + sinkPx;
                        const isNewStarBlock = li >= baseBlocks;
                        ctx.fillStyle = isNewStarBlock
                            ? (li % 2 ? '#eab308' : '#facc15')
                            : (li % 2 ? C3Shade(p.color, 0.82) : p.color);
                        ctx.fillRect(cx - tw / 2, by, tw, layerH - 1);
                        ctx.strokeStyle = 'rgba(2,6,23,0.35)'; ctx.lineWidth = 1;
                        ctx.strokeRect(cx - tw / 2, by, tw, layerH - 1);
                    }
                    const isMeT = p.idx === meIdx && mode !== 'local';
                    ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(p.alive ? p.avatar : '💀', cx, topY - 22);
                    ctx.font = '900 13px Outfit, sans-serif'; ctx.fillStyle = isMeT ? '#7dd3fc' : '#fff';
                    ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 4;
                    ctx.fillText(`${p.name}${isMeT ? ' (YOU)' : ''}`, cx, topY - 46);
                    ctx.fillStyle = '#fde047';
                    const shownLayers = p.alive ? Math.max(0, Math.round(curVisibleLayers - sink * sinkProg)) : 0;
                    ctx.fillText(p.alive ? `🧱${shownLayers}  ⭐+${p.roundStars}` : '🌋 SUNK!', cx, topY - 62);
                    ctx.shadowBlur = 0;
                });
                // Lava pool (foreground, covers sunk bases)
                const grad = ctx.createLinearGradient(0, lavaY, 0, H);
                grad.addColorStop(0, '#fb9234'); grad.addColorStop(1, '#dc2626');
                ctx.fillStyle = grad;
                ctx.fillRect(0, lavaY, W, H - lavaY);
                ctx.fillStyle = 'rgba(254,215,170,0.85)';
                for (let i = 0; i < 16; i++) {
                    const bx = (i * 97 + animT * 24) % W;
                    const by = lavaY + 8 + (i * 31) % 34;
                    ctx.beginPath(); ctx.arc(bx, by, 3 + (i % 4) * 2, 0, Math.PI * 2); ctx.fill();
                }
                const meP = myPlayer();
                ctx.fillStyle = '#fff';
                ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(
                    isGrowingStage
                        ? `⭐ YOUR TOWER GREW +${meP ? meP.roundStars : 0} LAYERS FROM RATING POINTS!`
                        : `🌋 LAVA SINKS ${sink} LAYER${sink > 1 ? 'S' : ''} — CAN YOU SURVIVE?`,
                    W / 2, lavaY + 24
                );
            }
            // Skip button — drawn for solo/local/host in BOTH 2D and 3D (hidden on online Guest since Host drives phase)
            if (!(mode === 'online' && onlineRole === 'guest')) {
                const skip = { x: W - 158, y: H - 42, w: 140, h: 32 };
                ctx.fillStyle = 'rgba(12,18,38,0.9)';
                rRect(ctx, skip.x, skip.y, skip.w, skip.h, 9); ctx.fill();
                ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#fff'; ctx.font = '900 13px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🌋 SINK NOW ▶▶', skip.x + skip.w / 2, skip.y + 16);
                lastStarHits = [{ rect: skip, targetIdx: -2, star: 0, done: false, x: skip.x + skip.w / 2, y: skip.y + skip.h / 2 }];
            } else {
                lastStarHits = [];
            }
            ctx.restore();
        }
        function C3Shade(hex, mult) {
            if (global.Cube3D && global.Cube3D.shade) return global.Cube3D.shade(hex, mult);
            return hex;
        }

        // ---------------- Menu / gameover drawing ----------------
        function menuButtons() {
            return [
                { id: 'mode-bot', x: 110, y: 148, w: 262, h: 56 },
                { id: 'mode-local', x: 408, y: 148, w: 262, h: 56 },
                { id: 'count-2', x: 130, y: 238, w: 150, h: 52 },
                { id: 'count-3', x: 315, y: 238, w: 150, h: 52 },
                { id: 'count-5', x: 500, y: 238, w: 150, h: 52 },
                { id: 'start', x: 240, y: 322, w: 300, h: 62 }
            ];
        }
        function drawMenu() {
            ctx.save();
            // Menu card
            ctx.fillStyle = 'rgba(12,18,38,0.93)';
            rRect(ctx, 70, 44, W - 140, 384, 18); ctx.fill();
            ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3; ctx.stroke();
            // A sheet of paper with a sample doodle on each side of the title
            for (const fq of [{ x: 92, y: 62, w: 136, h: 68 }, { x: W - 228, y: 62, w: 136, h: 68 }]) {
                ctx.fillStyle = '#ffffff'; rRect(ctx, fq.x - 5, fq.y - 5, fq.w + 10, fq.h + 10, 8); ctx.fill();
                ctx.save(); ctx.beginPath(); ctx.rect(fq.x, fq.y, fq.w, fq.h); ctx.clip();
                drawStrokesOnQuad(demoStrokes, rectQuad(fq), 1, fq.w / PAPER_W); ctx.restore();
            }
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 30px DynaPuff, Outfit, sans-serif';
            ctx.fillText('🎨 BEST DRAWING!', W / 2, 84);
            ctx.font = '800 13px Outfit, sans-serif'; ctx.fillStyle = '#cbd5e1';
            ctx.fillText('Draw it • 5-Star Rank it', W / 2, 108);
            ctx.fillText('Grow layers • Don\'t sink in lava!', W / 2, 126);
            ctx.font = '900 13px Outfit, sans-serif'; ctx.fillStyle = '#fde047';
            ctx.fillText('HOW MANY PLAYERS?  (you + bots / friends — 2P, 3P or 5P)', W / 2, 222);
            for (const b of menuButtons()) {
                const activeMode = (b.id === 'mode-bot' && menuMode === 'bot') || (b.id === 'mode-local' && menuMode === 'local');
                const activeCount = b.id === 'count-' + menuCount;
                ctx.fillStyle = b.id === 'start' ? '#16a34a' : (activeMode || activeCount ? '#7c3aed' : 'rgba(30,41,59,0.95)');
                rRect(ctx, b.x, b.y, b.w, b.h, 14); ctx.fill();
                ctx.strokeStyle = b.id === 'start' ? '#86efac' : (activeMode || activeCount ? '#c4b5fd' : '#64748b');
                ctx.lineWidth = 2.5; ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = `900 ${b.id === 'start' ? 20 : 16}px Outfit, sans-serif`;
                const label = {
                    'mode-bot': '🤖 BOT MATCH', 'mode-local': '👥 LOCAL 2P/3P/5P',
                    'count-2': '2 PLAYERS', 'count-3': '3 PLAYERS', 'count-5': '5 PLAYERS',
                    'start': '▶ START DRAWING!'
                }[b.id];
                ctx.fillText(label, b.x + b.w / 2, b.y + b.h / 2);
            }
            ctx.font = '800 12px Outfit, sans-serif'; ctx.fillStyle = '#94a3b8';
            ctx.fillText('🌐 Online 2P with a friend: tap 🏠 Host / Join above!', W / 2, 404);
            ctx.restore();
        }
        function drawGameOver() {
            const w = players[winnerIdx];
            ctx.save();
            ctx.fillStyle = 'rgba(12,18,38,0.92)';
            rRect(ctx, 80, 48, W - 160, 384, 18); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; ctx.stroke();
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fde047';
            ctx.font = '900 30px DynaPuff, Outfit, sans-serif';
            ctx.fillText('🏆 BEST DRAWING CHAMPION!', W / 2, 86);
            ctx.font = '50px sans-serif';
            ctx.fillText(w ? w.avatar : '🎨', W / 2, 138);
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 22px Outfit, sans-serif';
            const wIsMe = w && w.idx === meIdx && mode !== 'local';
            ctx.fillText(w ? `${w.name}${wIsMe ? ' (YOU)' : ''} WINS!` : 'MATCH OVER!', W / 2, 180);
            const standings = players.slice().sort((a, b) =>
                (b.alive - a.alive) || (b.totalStars - a.totalStars) || (b.preSinkLayers - a.preSinkLayers));
            const medals = ['🥇', '🥈', '🥉', '4.', '5.'];
            ctx.font = '800 14px Outfit, sans-serif';
            standings.forEach((p, i) => {
                const isMeS = p.idx === meIdx && mode !== 'local';
                ctx.fillStyle = i === 0 ? '#fde047' : (isMeS ? '#7dd3fc' : '#cbd5e1');
                ctx.fillText(`${medals[i] || (i + 1) + '.'} ${p.avatar} ${p.name}${isMeS ? ' (YOU)' : ''} — ⭐${p.totalStars} stars • ${p.alive ? '🧱' + p.layers + ' layers left' : '🌋 sunk at level ' + level}`, W / 2, 214 + i * 26);
            });
            for (const b of [{ id: 'again', x: 180, y: 368, w: 190, h: 48 }, { id: 'menu', x: 410, y: 368, w: 190, h: 48 }]) {
                ctx.fillStyle = b.id === 'again' ? '#16a34a' : 'rgba(30,41,59,0.95)';
                rRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
                ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#fff'; ctx.font = '900 16px Outfit, sans-serif';
                ctx.fillText(b.id === 'again' ? '🔁 PLAY AGAIN' : '🏠 MENU', b.x + b.w / 2, b.y + b.h / 2);
            }
            ctx.restore();
        }

        // ---------------- Master draw ----------------
        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#131a33');
            bg.addColorStop(1, '#0b1120');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);
            if (phase === 'menu') {
                drawMenu();
            } else if (phase === 'draw') {
                const dp = drawerPlayer();
                const who = mode === 'local'
                    ? `${dp ? dp.avatar + ' ' + dp.name : ''} drawing:`
                    : (mode === 'online' && dp ? `✏️ ${dp.avatar} ${dp.name} (YOU):` : '✏️ Draw:');
                drawTopStrip(`${who} ${prompt}`, `⏱ ${Math.max(0, Math.ceil(phaseTimer))}s`);
                drawPaperPhase();
            } else if (phase === 'vote') {
                const voter = players[currentVoterIdx()];
                const who = mode === 'local'
                    ? `${voter ? voter.avatar + ' ' + voter.name : ''} 5-star ranking:`
                    : (mode === 'online' && voter ? `⭐ ${voter.avatar} ${voter.name} (YOU) rating:` : '⭐ 5-Star Ranking:');
                drawTopStrip(`${who} ${prompt}`, `⏱ ${Math.max(0, Math.ceil(phaseTimer))}s`);
                drawGallery();
            } else if (phase === 'lava') {
                drawTopStrip(`🌋 Level ${level} results`, `Sink ${sinkFor(level)}`);
                drawLava();
            } else if (phase === 'gameover') {
                drawGameOver();
            }
            // Phase banner (time up / lava / next level) — transitions never look like a deletion
            if (bannerText && Date.now() < bannerUntil && phase !== 'menu' && phase !== 'gameover') {
                const remain = bannerUntil - Date.now();
                const slim = phase === 'vote';
                const bh = slim ? 44 : 62;
                const by = slim ? 50 : 60;
                ctx.save();
                ctx.globalAlpha = Math.max(0, Math.min(1, remain / 500));
                ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = slim ? 2.2 : 3;
                rRect(ctx, W * 0.5 - 280, by, 560, bh, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = `900 ${slim ? 17 : 23}px DynaPuff, sans-serif`;
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(bannerText, W * 0.5, by + (slim ? 16 : 26));
                if (bannerSub) {
                    ctx.fillStyle = '#bae6fd';
                    ctx.font = `800 ${slim ? 11.5 : 13}px Outfit, sans-serif`;
                    ctx.fillText(bannerSub, W * 0.5, by + (slim ? 33 : 48));
                }
                ctx.restore();
            }
            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#f43f5e');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            update(dt);
            if (!active) return;
            draw();
            raf = requestAnimationFrame(loop);
        }
        function renderIdle() {
            phase = 'menu';
            hoverStar = null;
            syncStarRankerDOM();
            // The menu IS the idle screen — no overlay box hiding its buttons.
            draw();
        }
        function start() {
            if (mode === 'online' && onlineRole !== 'none' && global.CubeJoin && typeof global.CubeJoin.isOnlineActive === 'function' && global.CubeJoin.isOnlineActive('bestdrawing')) {
                // Never reset an active Online 2P match back to Bot mode if the player taps the bezel Start button!
                if (phase === 'gameover' && playAgain('bestdrawing')) return;
                paused = false;
                setPauseBtn('bestdrawing', false);
                lastTs = performance.now();
                if (!raf) raf = requestAnimationFrame(loop);
                return;
            }
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('bestdrawing');
            active = true; paused = false;
            phase = 'menu';
            mode = 'bot'; onlineRole = 'none'; meIdx = 0;
            players = [];
            hoverStar = null;
            setPauseBtn('bestdrawing', false);
            syncStarRankerDOM();
            safeSfx('fanfare');
            updateHud('🎨 Best Drawing! Pick Bot or Local, choose 2P/3P/5P, then START!');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn('bestdrawing', paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ BEST DRAWING PAUSED', 'Press Resume to keep drawing!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        // ---------------- Pointer / keyboard ----------------
        function hitDoneRect(pt) {
            const hits = lastStarHits;
            // Prioritize interactive controls (stars, done, rival arrows) over card-paper select
            let fallback = null;
            for (const h of hits) {
                const inside = h.rect ? inRect(pt, h.rect) : (Math.hypot(pt.x - h.x, pt.y - h.y) <= 17);
                if (!inside) continue;
                if (h.selectTarget !== undefined) { if (!fallback) fallback = h; continue; }
                return h;
            }
            return fallback;
        }
        function cycleVoteTarget(dir) {
            const voter = currentVoterIdx();
            const rivals = ratableRivals(voter);
            if (!rivals.length) return;
            const cur = rivals.findIndex(r => r.idx === selectedVoteTarget);
            const next = (cur < 0 ? 0 : (cur + dir + rivals.length) % rivals.length);
            selectedVoteTarget = rivals[next].idx;
            safeSfx('tick');
            syncStarRankerDOM();
            draw();
        }
        function handleCanvasPointerDown(pt, pointerId) {
            if (!active && phase !== 'menu') { start(); return; }
            if (paused) { togglePause(); return; }
            if (phase === 'menu') {
                for (const b of menuButtons()) {
                    if (!inRect(pt, b)) continue;
                    safeSfx('tick');
                    if (b.id === 'mode-bot') menuMode = 'bot';
                    else if (b.id === 'mode-local') menuMode = 'local';
                    else if (b.id === 'count-2') menuCount = 2;
                    else if (b.id === 'count-3') menuCount = 3;
                    else if (b.id === 'count-5') menuCount = 5;
                    else if (b.id === 'start') {
                        if (raf) cancelAnimationFrame(raf);
                        active = true; paused = false;
                        pauseOthers('bestdrawing');
                        setPauseBtn('bestdrawing', false);
                        startMatch(menuMode, menuCount);
                        lastTs = performance.now();
                        raf = requestAnimationFrame(loop);
                        return;
                    }
                    draw();
                    return;
                }
                return;
            }
            if (phase === 'gameover') {
                const again = { x: 180, y: 368, w: 190, h: 48 };
                const menu = { x: 410, y: 368, w: 190, h: 48 };
                if (inRect(pt, again)) {
                    const m = mode === 'online' ? 'bot' : mode;
                    const c = players.length >= 2 ? players.length : 2;
                    if (mode === 'online' && global.CubeJoin && typeof global.CubeJoin.rematch === 'function') { global.CubeJoin.rematch(); return; }
                    startMatch(m, c);
                    draw();
                    return;
                }
                if (inRect(pt, menu)) { phase = 'menu'; players = []; syncStarRankerDOM(); draw(); return; }
                return;
            }
            if (phase === 'draw') {
                // A second touch while drawing is IGNORED (no accidental Clear/Done/overwrite)
                if (curStroke && pointerId !== undefined && pointerId !== strokePointerId) return;
                // Toolbar first
                for (const b of toolbarButtons()) {
                    const hit = b.kind === 'rect' ? inRect(pt, b) : Math.hypot(pt.x - b.cx, pt.y - b.cy) <= b.r + 5;
                    if (!hit) continue;
                    safeSfx('tick');
                    if (b.kind === 'color') curColor = b.i;
                    else if (b.kind === 'size') curSize = b.i;
                    else if (b.id === 'undo') { const dp = drawerPlayer(); if (dp) dp.drawing.pop(); }
                    else if (b.id === 'clear') { const dp = drawerPlayer(); if (dp) dp.drawing = []; curStroke = null; strokePointerId = null; }
                    else if (b.id === 'done') {
                        commitStroke();
                        if (mode === 'online' && onlineRole === 'guest') {
                            guestDone = true;
                            updateHud('✅ Done! Waiting for the Host...');
                            if (global.CubeJoin) global.CubeJoin.pushNow('bestdrawing');
                        } else if (mode === 'online' && onlineRole === 'host') {
                            hostDone = true;
                            if (guestDone) finishDrawPhase();
                            else updateHud('✅ Host done! Waiting for your friend to finish drawing...');
                        } else {
                            finishDrawPhase();
                        }
                    }
                    draw();
                    return;
                }
                const lp = screenToPaper(pt);
                if (lp && beginStroke(lp, pointerId)) {
                    if (pointerId !== undefined) {
                        try { canvas.setPointerCapture(pointerId); } catch (_) {}
                    }
                }
                return;
            }
            if (phase === 'vote') {
                const hit = hitDoneRect(pt);
                if (hit) {
                    if (hit.done) {
                        handleVoteDoneClick();
                        return;
                    }
                    if (hit.cycle) {
                        cycleVoteTarget(hit.cycle);
                        return;
                    }
                    if (hit.selectTarget !== undefined) {
                        selectedVoteTarget = hit.selectTarget;
                        safeSfx('tick');
                        syncStarRankerDOM();
                        draw();
                        return;
                    }
                    if (hit.targetIdx >= 0 && hit.star >= 1 && hit.star <= 5) {
                        castVote(currentVoterIdx(), hit.targetIdx, hit.star);
                        draw();
                    }
                }
                return;
            }
            if (phase === 'lava') {
                const hit = lastStarHits.find(h => h.targetIdx === -2);
                if (hit && hit.rect && inRect(pt, hit.rect)) {
                    if (mode === 'online' && onlineRole === 'guest') return;
                    phaseTimer = 0;
                    update(0);
                    draw();
                }
                return;
            }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const pt = getCanvasPoint(canvas, e);
            handleCanvasPointerDown(pt, e.pointerId);
        });
        canvas.addEventListener('pointermove', (e) => {
            const pt = getCanvasPoint(canvas, e);
            if (phase === 'vote' && active && !paused) {
                const hit = hitDoneRect(pt);
                const nextHover = (hit && hit.star >= 1 && hit.star <= 5 && hit.targetIdx >= 0)
                    ? { targetIdx: hit.targetIdx, star: hit.star } : null;
                const changed = (Boolean(nextHover) !== Boolean(hoverStar))
                    || (nextHover && hoverStar && (nextHover.targetIdx !== hoverStar.targetIdx || nextHover.star !== hoverStar.star));
                hoverStar = nextHover;
                if (canvas.style) canvas.style.cursor = hit ? 'pointer' : 'default';
                if (changed) draw();
                return;
            }
            if (canvas.style) canvas.style.cursor = phase === 'draw' ? 'crosshair' : 'default';
            if (!active || paused || !curStroke || phase !== 'draw') return;
            if (strokePointerId !== null && e.pointerId !== strokePointerId) return;
            const lp = screenToPaper(pt);
            if (!lp) return;
            extendStroke(lp, e.pointerId);
        });
        canvas.addEventListener('pointerleave', () => {
            if (hoverStar) { hoverStar = null; if (phase === 'vote') draw(); }
        });
        const endPtr = (e) => {
            if (e && strokePointerId !== null && e.pointerId !== strokePointerId) return;
            commitStroke();
        };
        canvas.addEventListener('pointerup', endPtr);
        canvas.addEventListener('pointercancel', endPtr);
        // Losing focus must never lose the in-progress stroke (it is already live in the drawing)
        window.addEventListener('blur', () => commitStroke());
        document.addEventListener('visibilitychange', () => { if (document.hidden) commitStroke(); });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('bestdrawing') || isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePause(); return; }
            keys[e.code] = true;
            if (!e.repeat && !curStroke && phase === 'draw' && (e.code === 'KeyU' || (e.code === 'KeyZ' && (e.ctrlKey || e.metaKey)))) {
                const dp = drawerPlayer(); if (dp) dp.drawing.pop(); draw();
            } else if (/^Digit[1-9]$/.test(e.code)) {
                const n = parseInt(e.code.slice(5), 10);
                if (phase === 'vote' && n >= 1 && n <= 5) {
                    const target = ensureSelectedVoteTarget();
                    if (target) { castVote(currentVoterIdx(), target.idx, n); draw(); }
                } else if (phase === 'draw') {
                    const ci = n - 1;
                    if (ci >= 0 && ci < BRUSH_COLORS.length) { curColor = ci; draw(); }
                }
            } else if (phase === 'vote' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
                cycleVoteTarget(e.code === 'ArrowLeft' ? -1 : 1);
            } else if (e.code === 'Space' || e.code === 'Enter') {
                if (!active && phase === 'menu') {
                    active = true; paused = false;
                    pauseOthers('bestdrawing');
                    setPauseBtn('bestdrawing', false);
                    startMatch(menuMode, menuCount);
                    lastTs = performance.now();
                    if (!raf) raf = requestAnimationFrame(loop);
                }
                else if (!active) start();
                else if (phase === 'menu') { startMatch(menuMode, menuCount); }
                // In draw phase Space/Enter do NOTHING — only the DONE button or the timer ends drawing (no accidental wipe)
            }
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        // ---------------- Online 2P adapter (CubeJoin) ----------------
        function packPlayersMeta() {
            return players.map(p => ({
                name: p.name, avatar: p.avatar, layers: p.layers, alive: p.alive,
                totalStars: p.totalStars, roundStars: p.roundStars,
                beforeStarsLayers: typeof p.beforeStarsLayers === 'number' ? p.beforeStarsLayers : p.layers,
                preSinkLayers: p.preSinkLayers
            }));
        }
        function packHostState() {
            const sendDrawings = phase === 'vote' || ((phase === 'lava' || phase === 'gameover') && phaseElapsed < 2.5);
            return {
                phase, level, prompt,
                timer: Number(Math.max(0, phaseTimer).toFixed(1)),
                phaseElapsed: Number(phaseElapsed.toFixed(2)),
                sink: sinkFor(level),
                players: packPlayersMeta(),
                votesBy: JSON.parse(JSON.stringify(votesBy)),
                hostVoteDone: Boolean(hostVoteDone),
                guestVoteDone: Boolean(guestVoteDone),
                winnerIdx,
                drawings: sendDrawings ? players.map(p => p.drawing) : null,
                hostName: players[0] ? players[0].name : 'Host',
                guestName: players[1] ? players[1].name : 'Player 2'
            };
        }
        function applyHostState(st) {
            if (!st || mode !== 'online' || onlineRole !== 'guest') return;
            const prevPhase = phase;
            const phaseChanged = st.phase !== phase;
            const levelChanged = typeof st.level === 'number' && st.level !== lastOnlineLevel;
            if (typeof st.phase === 'string') phase = st.phase;
            if (typeof st.level === 'number') level = st.level;
            if (typeof st.prompt === 'string' && st.prompt) prompt = st.prompt;
            if (typeof st.timer === 'number') phaseTimer = st.timer;
            if (typeof st.hostVoteDone === 'boolean') hostVoteDone = st.hostVoteDone;
            // Clear drawings, done flags & old votes cleanly on every genuine new level!
            if (levelChanged) {
                lastOnlineLevel = st.level;
                guestDone = false;
                guestVoteDone = false;
                hostVoteDone = false;
                votesBy = {};
                players.forEach(p => { p.drawing = []; p.roundStars = 0; });
            }
            if (Array.isArray(st.players)) {
                st.players.forEach((mp, i) => {
                    const p = players[i];
                    if (!p) return;
                    // Update rival's name from Host; NEVER overwrite Guest's own name with Host's name!
                    if (mp.name && i !== meIdx) p.name = mp.name;
                    if (mp.avatar) p.avatar = mp.avatar;
                    if (typeof mp.layers === 'number') p.layers = mp.layers;
                    if (typeof mp.totalStars === 'number') p.totalStars = mp.totalStars;
                    if (typeof mp.roundStars === 'number') p.roundStars = mp.roundStars;
                    if (typeof mp.beforeStarsLayers === 'number') p.beforeStarsLayers = mp.beforeStarsLayers;
                    if (typeof mp.preSinkLayers === 'number') p.preSinkLayers = mp.preSinkLayers;
                    p.alive = mp.alive !== false;
                });
            }
            if (phaseChanged) {
                phaseElapsed = (typeof st.phaseElapsed === 'number' && phase === 'lava') ? st.phaseElapsed : 0;
                curStroke = null; strokePointerId = null; // live stroke stays in the drawing (already pushed)
                if (phase === 'vote') {
                    guestVoteDone = false;
                    votesBy = {};
                    selectedVoteTarget = -1;
                    hoverStar = null;
                    votePop = null;
                    ensureSelectedVoteTarget();
                } else if (phase === 'lava') {
                    const meP = myPlayer();
                    showBanner('⭐ TOWERS GROWING!', `You got +${meP ? meP.roundStars : 0} points! Watch your tower grow!`, 2800);
                }
            } else if (phase === 'lava' && typeof st.phaseElapsed === 'number' && Math.abs(st.phaseElapsed - phaseElapsed) > 0.7) {
                phaseElapsed = st.phaseElapsed;
            }
            if (st.votesBy && typeof st.votesBy === 'object') {
                // Preserve local guest votes cast on the same level/vote phase before Host echoes them back
                const myLocalVotes = (!levelChanged && prevPhase === 'vote' && phase === 'vote' && votesBy[meIdx])
                    ? Object.assign({}, votesBy[meIdx]) : null;
                votesBy = JSON.parse(JSON.stringify(st.votesBy));
                if (myLocalVotes) {
                    if (!votesBy[meIdx]) votesBy[meIdx] = {};
                    for (const k of Object.keys(myLocalVotes)) {
                        votesBy[meIdx][k] = myLocalVotes[k];
                    }
                }
            }
            if (Array.isArray(st.drawings)) {
                // Receive Host's drawing for the gallery; NEVER overwrite Guest's own local drawing with a stale/empty Host copy!
                st.drawings.forEach((d, i) => {
                    if (!players[i] || !Array.isArray(d)) return;
                    if (i !== meIdx || players[i].drawing.length === 0) players[i].drawing = d;
                });
            }
            if (typeof st.winnerIdx === 'number') winnerIdx = st.winnerIdx;
            if (phase === 'gameover' && winnerIdx >= 0) {
                const me = myPlayer();
                if (me && me.totalStars > best) best = saveBestScore(BEST_KEY, me.totalStars, 'bestdrawing-best');
                awardCoinsOnce();
            }
            updateHud();
            syncStarRankerDOM();
        }
        function packGuestInput() {
            const me = myPlayer();
            const myVotes = (phase === 'vote' && meIdx >= 0 && votesBy[meIdx]) ? votesBy[meIdx] : {};
            return {
                level,
                phase,
                name: me ? me.name : '',
                drawing: (phase === 'draw' || phase === 'vote') && me ? me.drawing : [],
                votes: myVotes,
                voteLevel: phase === 'vote' ? level : 0,
                done: phase === 'draw' ? guestDone : false,
                voteDone: phase === 'vote' ? guestVoteDone : false
            };
        }
        function applyGuestInput(inp) {
            if (!inp || mode !== 'online' || onlineRole !== 'host') return;
            if (inp.name && players[1] && String(inp.name).trim()) {
                players[1].name = String(inp.name).trim();
            }
            const sameLevel = (typeof inp.level !== 'number' || inp.level === level);
            if (sameLevel && (phase === 'draw' || phase === 'vote')) {
                if (Array.isArray(inp.drawing) && players[1]) {
                    if (phase === 'draw') players[1].drawing = inp.drawing;
                    else if (inp.drawing.length > 0 && (phaseElapsed < 3.0 || players[1].drawing.length === 0)) players[1].drawing = inp.drawing;
                }
                if (phase === 'draw' && inp.done) guestDone = true;
            }
            const validVoteLevel = (typeof inp.voteLevel === 'number')
                ? (inp.voteLevel === level)
                : sameLevel;
            if (phase === 'vote' && validVoteLevel && inp.votes && typeof inp.votes === 'object') {
                const hasValidStar = Object.keys(inp.votes).some(k => typeof inp.votes[k] === 'number' && inp.votes[k] >= 1 && inp.votes[k] <= 5);
                if (hasValidStar) votesBy[1] = Object.assign({}, inp.votes);
                if (inp.voteDone) guestVoteDone = true;
            }
        }

        // ---------------- Test/debug hook ----------------
        global.__getBestDrawingState = () => ({
            active, paused, phase, mode, onlineRole, meIdx,
            level, prompt, phaseTimer: Math.round(phaseTimer * 10) / 10,
            drawSecs: DRAW_SECS, drawLocalSecs: DRAW_LOCAL_SECS, voteSecs: VOTE_SECS, lavaSecs: LAVA_SECS,
            baseLayers: BASE_LAYERS, sink: sinkFor(level),
            players: players.map(p => ({
                name: p.name, kind: p.kind, avatar: p.avatar, layers: p.layers, alive: p.alive,
                totalStars: p.totalStars, roundStars: p.roundStars, beforeStarsLayers: p.beforeStarsLayers, preSinkLayers: p.preSinkLayers,
                strokeCount: p.drawing.length, pointCount: p.drawing.reduce((a, s) => a + s.pts.length, 0),
                quality: Math.round(drawingQuality(p.drawing) * 100) / 100
            })),
            votesBy: JSON.parse(JSON.stringify(votesBy)),
            currentDrawer: drawerPlayer() ? drawerPlayer().idx : -1,
            currentVoter: (phase === 'vote') ? currentVoterIdx() : -1,
            selectedVoteTarget,
            starHits: lastStarHits.map(h => ({
                x: Math.round(h.x), y: Math.round(h.y),
                targetIdx: h.targetIdx, star: h.star || 0,
                done: Boolean(h.done), cycle: h.cycle || 0,
                selectTarget: h.selectTarget !== undefined ? h.selectTarget : -1,
                source: h.source || '',
                rect: h.rect ? { x: Math.round(h.rect.x), y: Math.round(h.rect.y), w: Math.round(h.rect.w), h: Math.round(h.rect.h) } : null
            })),
            winnerIdx, winnerName: winnerIdx >= 0 && players[winnerIdx] ? players[winnerIdx].name : '',
            mode3d: is3D(),
            _testStep(dt) { update(dt); draw(); },
            _testBotDrawing: (pr, quality, seed) => [genBotDrawing(pr, quality, seed), kidHand(genBotDrawing(pr, quality, seed), quality, seed)],
            _testStartBot(count) { startMatch('bot', count); draw(); },
            _testStartLocal(count) { startMatch('local', count); draw(); },
            _testClickCanvas(x, y) { handleCanvasPointerDown({ x, y }, 1); },
            _testStroke(pts, colIdx, sizeIdx) {
                const dp = drawerPlayer();
                if (!dp || phase !== 'draw') return false;
                dp.drawing.push({
                    col: BRUSH_COLORS[colIdx != null ? colIdx : curColor],
                    size: BRUSH_SIZES[sizeIdx != null ? sizeIdx : curSize],
                    pts: (pts || [[100, 100], [200, 150]]).map(p => [p[0], p[1]])
                });
                draw();
                return true;
            },
            // Real pointer-lifecycle helpers (begin = live-committed stroke)
            _testBeginStroke(x, y, pid) { const ok = phase === 'draw' && beginStroke({ x, y }, pid); draw(); return ok; },
            _testExtendStroke(x, y, pid) { extendStroke({ x, y }, pid); draw(); },
            _testEndStroke(pid) { if (pid === undefined || strokePointerId === null || pid === strokePointerId) commitStroke(); draw(); },
            _testVote(voterIdx, targetIdx, stars) { const ok = castVote(voterIdx, targetIdx, stars); draw(); return ok; },
            _testConfirmVote() { handleVoteDoneClick(); draw(); },
            _testForcePhaseEnd() {
                if (phase === 'draw') finishDrawPhase();
                else if (phase === 'vote') {
                    if (mode === 'local') { while (phase === 'vote') advanceLocalVoter(); }
                    else finishVotePhase();
                } else if (phase === 'lava') finishLavaPhase();
                draw();
            },
            _testSet3D(on) {
                if (global.Cube3D && global.Cube3D.setEnabled) global.Cube3D.setEnabled('bestdrawing', !!on);
                draw();
                return is3D();
            },
            _packHostState: packHostState,
            _applyHostState: applyHostState,
            _packGuestInput: packGuestInput,
            _applyGuestInput: applyGuestInput
        });

        demoStrokes = genBotDrawing('Happy dragon', 0.85, 1234567);

        if (global.Cube3D) global.Cube3D.mountToggle('bestdrawing', () => { if (active) draw(); else renderIdle(); });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('bestdrawing', {
                title: '🎨 Best Drawing',
                desc: 'Draw the prompt, star-vote every drawing, grow layers with your stars — lava sinks more each level! 2P online, 3P/5P vs bots or local.',
                allowSolo: false,
                allowLocal2P: false,
                embedInStage: true,
                botLabel: '🤖 Bot Match (you + bots):',
                botModes: [
                    { id: 'bot2', label: '🤖 Bot Match 2P (1 bot)', cls: 'bot-easy' },
                    { id: 'bot3', label: '🤖 Bot Match 3P (2 bots)', cls: 'bot-medium' },
                    { id: 'bot5', label: '🤖 Bot Match 5P (4 bots)', cls: 'bot-hard' }
                ],
                onBotMode(diff) {
                    const n = diff === 'bot5' ? 5 : diff === 'bot3' ? 3 : 2;
                    active = true; paused = false;
                    startMatch('bot', n);
                    lastTs = performance.now();
                    if (!raf) raf = requestAnimationFrame(loop);
                },
                onStartMatch(ctxInfo) {
                    active = true; paused = false;
                    startOnlineMatch(ctxInfo);
                    lastTs = performance.now();
                    if (!raf) raf = requestAnimationFrame(loop);
                    draw();
                },
                onStopMatch(info) {
                    onlineRole = 'none';
                    active = false;
                    if (raf) { cancelAnimationFrame(raf); raf = null; }
                    if (info && info.why) { mode = 'bot'; meIdx = 0; players = []; renderIdle(); }
                },
                onLocal2P() {
                    active = true; paused = false;
                    startMatch('local', 2);
                    lastTs = performance.now();
                    if (!raf) raf = requestAnimationFrame(loop);
                },
                packHostState,
                applyHostState,
                packGuestInput,
                applyGuestInput
            });
        }

        // Wire optional DOM 5-Star Ranking Bar below canvas (shows automatically during vote phase)
        if (typeof document !== 'undefined') {
            const rankBox = document.getElementById('bestdrawing-star-ranker');
            if (rankBox && typeof rankBox.querySelectorAll === 'function') {
                const starBtns = rankBox.querySelectorAll('.bd-star-btn');
                for (const btn of starBtns) {
                    btn.addEventListener('click', () => {
                        if (phase !== 'vote') return;
                        const s = parseInt(btn.getAttribute('data-star') || '0', 10);
                        const target = ensureSelectedVoteTarget();
                        if (target && s >= 1 && s <= 5) {
                            castVote(currentVoterIdx(), target.idx, s);
                            draw();
                        }
                    });
                }
            }
            const doneBtn = document.getElementById('bestdrawing-rank-done');
            if (doneBtn) doneBtn.addEventListener('click', () => handleVoteDoneClick());
        }

        registerGame('bestdrawing', {
            start, togglePause,
            stop() { active = false; paused = false; hoverStar = null; if (raf) cancelAnimationFrame(raf); setPauseBtn('bestdrawing', false); syncStarRankerDOM(); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive('bestdrawing')) renderIdle();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBestDrawingGame);
        else initBestDrawingGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
