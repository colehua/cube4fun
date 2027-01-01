// =========================================================================
// 🦑 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK C (ALL SQUID GAMES: 42–49)
// 42. Dalgona Cookie       43. Squid Tug of War      44. Squid Marbles
// 45. Glass Stepping Stones 46. Squid Game Final     47. Mingle Carousel
// 48. 6-Legged Pentathlon  49. Ddakji Tile Flip
// (Combined with upgraded Game 32 Red Light, Green Light = ALL 9 Squid Games!)
// =========================================================================
(function (global) {
    'use strict';

    const Extra = global.ExtraArcadeGames;
    if (!Extra || !Extra.helpers) return;
    const {
        safeSfx, safeAudio, safeCoins, safeConfetti,
        saveBestScore, readBestScore, setElText,
        isPanelActive, isTypingTarget, getCanvasPoint,
        drawOverlay, drawMiniCubie, registerGame, playAgain = () => false, againText = () => 'Tap or press START to play again!'
    } = Extra.helpers;

    // 🧊 A real 3D picture (arcade-look3d.js); without 3D a game draws its old one
    const look3D = (id, ctx, state) => Boolean(global.Look3D && global.Look3D.draw(id, ctx, ctx.canvas.width, ctx.canvas.height, state)), skin3D = () => (global.CubeSkin && global.CubeSkin.isCustom() ? global.CubeSkin.getPalette() : null);

    function pauseOthers(myId) {
        try {
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(myId);
        } catch (_) {}
        Extra.pauseAll(myId);
    }

    // =========================================================================
    // GAME 42: 🍯 DALGONA COOKIE (HONEYCOMB CARVING CHALLENGE!)
    // Pick Circle, Triangle, Star or Umbrella — trace the glowing groove carefully!
    // =========================================================================
    (function initDalgonaGame() {
        const canvas = document.getElementById('canvas-dalgona');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_dalgona_best';
        const CX = W / 2, CY = H / 2 + 16;
        const SHAPES = [
            { id: 'circle', name: '⭕ Circle', tol: 22, pts: 150, coins: 6 },
            { id: 'triangle', name: '🔺 Triangle', tol: 20, pts: 200, coins: 8 },
            { id: 'star', name: '⭐ Star', tol: 18, pts: 280, coins: 12 },
            { id: 'umbrella', name: '☂️ Umbrella', tol: 16, pts: 380, coins: 16 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let phase = 'pick'; // 'pick' | 'carve'
        let score = 0, best = readBestScore(BEST_KEY), round = 1, cracks = 3, timeLeft = 45;
        let shapeIdx = 0, nodes = [], carvedCount = 0, needle = { x: CX, y: CY - 105, down: false };
        let crackCd = 0, sparks = [], popups = [], keys = { l: false, r: false, u: false, d: false };

        function updateHud() {
            setElText('dalgona-score', score);
            setElText('dalgona-round', round);
            setElText('dalgona-cracks', cracks > 0 ? '🍪'.repeat(cracks) : '💔');
            setElText('dalgona-best', best);
        }

        function samplePoly(verts, totalPts, closed = true) {
            const out = [];
            const segs = closed ? verts.length : verts.length - 1;
            const perSeg = Math.max(4, Math.floor(totalPts / segs));
            for (let i = 0; i < segs; i++) {
                const a = verts[i], b = verts[(i + 1) % verts.length];
                for (let k = 0; k < perSeg; k++) {
                    const t = k / perSeg;
                    out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, done: false });
                }
            }
            return out;
        }

        function buildShapeNodes(id) {
            if (id === 'circle') {
                const pts = [];
                for (let i = 0; i < 64; i++) {
                    const a = (i / 64) * Math.PI * 2 - Math.PI / 2;
                    pts.push({ x: CX + Math.cos(a) * 102, y: CY + Math.sin(a) * 102, done: false });
                }
                return pts;
            }
            if (id === 'triangle') {
                const verts = [];
                for (let i = 0; i < 3; i++) {
                    const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
                    verts.push({ x: CX + Math.cos(a) * 116, y: CY + 12 + Math.sin(a) * 116 });
                }
                return samplePoly(verts, 66, true);
            }
            if (id === 'star') {
                const verts = [];
                for (let i = 0; i < 10; i++) {
                    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
                    const r = i % 2 === 0 ? 114 : 50;
                    verts.push({ x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r });
                }
                return samplePoly(verts, 80, true);
            }
            // Umbrella canopy + handle hook!
            const pts = [];
            for (let i = 0; i <= 32; i++) {
                const a = Math.PI + (i / 32) * Math.PI;
                pts.push({ x: CX + Math.cos(a) * 106, y: CY - 12 + Math.sin(a) * 92, done: false });
            }
            const bottom = samplePoly([
                { x: CX + 106, y: CY - 12 }, { x: CX + 12, y: CY - 12 },
                { x: CX + 12, y: CY + 82 }, { x: CX - 14, y: CY + 104 },
                { x: CX - 34, y: CY + 86 }, { x: CX - 10, y: CY + 78 },
                { x: CX - 10, y: CY - 12 }, { x: CX - 106, y: CY - 12 }
            ], 56, false);
            return pts.concat(bottom);
        }

        function startCarving(idx) {
            shapeIdx = Math.max(0, Math.min(SHAPES.length - 1, idx));
            nodes = buildShapeNodes(SHAPES[shapeIdx].id);
            carvedCount = 0;
            cracks = 3;
            timeLeft = Math.max(28, 48 - (round - 1) * 3);
            crackCd = 0;
            needle = { x: nodes[0].x, y: nodes[0].y, down: false };
            phase = 'carve';
            safeSfx('score');
            updateHud();
        }

        function startDalgonaGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('dalgona');
            active = true; paused = false;
            score = 0; round = 1; cracks = 3; timeLeft = 45;
            sparks = []; popups = [];
            phase = 'pick';
            const pBtn = document.getElementById('btn-dalgona-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseDalgona() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-dalgona-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ DALGONA PAUSED', 'Steady hands! Press P or Resume to carve!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function finishDalgona(msg) {
            active = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, 'dalgona-best');
            const b = Math.floor(score / 50);
            if (b > 0) safeCoins(b, 'Dalgona Cookie!', 'dalgona', false);
            safeSfx('crash');
            updateHud();
            draw('🍪 COOKIE CRACKED!', `${msg} • Score: ${score} (Round ${round})`, '#f87171');
        }

        function traceAt(px, py) {
            if (phase !== 'carve' || !active || paused) return;
            needle.x = px; needle.y = py;
            const sh = SHAPES[shapeIdx];
            const tol = Math.max(13, sh.tol - Math.min(4, (round - 1)));
            let minD = 9999;
            for (const n of nodes) {
                const d = Math.hypot(px - n.x, py - n.y);
                if (d < minD) minD = d;
                if (!n.done && d <= tol) {
                    n.done = true;
                    carvedCount++;
                    score += 3;
                    sparks.push({ x: n.x, y: n.y, vx: (Math.random() - 0.5) * 90, vy: (Math.random() - 0.5) * 90, col: '#fde047', life: 0.35 });
                }
            }
            // Only penalize if player slips noticeably far off the groove inside the cookie!
            const distCenter = Math.hypot(px - CX, py - CY);
            if (distCenter < 155 && minD > tol + 16 && crackCd <= 0) {
                cracks--;
                crackCd = 0.7;
                safeSfx('bonk');
                popups.push({ x: px, y: py - 18, text: '💥 CRACK! Stay on groove!', color: '#f87171', life: 42 });
                updateHud();
                if (cracks <= 0) finishDalgona('Your honeycomb broke apart!');
            }
        }

        function update(dt) {
            if (crackCd > 0) crackCd = Math.max(0, crackCd - dt);
            if (phase === 'carve') {
                timeLeft -= dt;
                if (timeLeft <= 0) { finishDalgona('Ran out of time to carve!'); return; }
                // Keyboard needle steering support
                const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
                const ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
                if (kx !== 0 || ky !== 0) {
                    needle.x = Math.max(60, Math.min(W - 60, needle.x + kx * 185 * dt));
                    needle.y = Math.max(80, Math.min(H - 40, needle.y + ky * 185 * dt));
                    traceAt(needle.x, needle.y);
                }
                const pct = nodes.length ? carvedCount / nodes.length : 0;
                if (pct >= 0.90) {
                    const sh = SHAPES[shapeIdx];
                    const bonus = sh.pts + Math.floor(timeLeft * 5) + cracks * 25;
                    score += bonus;
                    const g = safeCoins(sh.coins, `Carved ${sh.name}!`, 'dalgona', false);
                    safeSfx('fanfare');
                    safeConfetti(24);
                    popups.push({ x: CX, y: CY - 130, text: `🍯 CLEAN POP-OUT! +${bonus} (+${g || sh.coins}💰)`, color: '#4ade80', life: 68 });
                    round++;
                    phase = 'pick';
                }
            }
            for (let i = sparks.length - 1; i >= 0; i--) {
                sparks[i].x += sparks[i].vx * dt; sparks[i].y += sparks[i].vy * dt; sparks[i].life -= dt;
                if (sparks[i].life <= 0) sparks.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 30 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'dalgona-best');
            updateHud();
        }

        // Straight from above: a point of the table is at the same place in the picture
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: Math.PI / 2, x: W / 2, y: H / 2, z: 0, dist: 640, F: 640, cy: H / 2 }) : null;
        function table() { S.planks(-60, -60, W + 60, H + 60, 46, ['#a5672f', '#9a5e2a', '#b07038', '#a0632d'], 5); const c = S.ctx, g = c.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 460); if (g && g.addColorStop) { g.addColorStop(0, 'rgba(255,236,190,0.18)'); g.addColorStop(1, 'rgba(24,8,0,0.55)'); } c.fillStyle = g; c.fillRect(0, 0, W, H); }
        // the shape as points around (0, 0), about 40 wide
        function outline(k) { if (k === 0) return S.disc(0, 0, 0, 26, 30); if (k === 1) return [[0, -28, 0], [28, 22, 0], [-28, 22, 0]]; if (k === 2) { const l = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 30; l.push([Math.cos(a) * r, Math.sin(a) * r, 0]); } return l; } const l = []; for (let i = 0; i <= 14; i++) { const a = Math.PI + i / 14 * Math.PI; l.push([Math.cos(a) * 29, -2 + Math.sin(a) * 25, 0]); } return l.concat([[4, -2, 0], [4, 22, 0], [-2, 29, 0], [-10, 25, 0], [-9, 20, 0], [-3, 21, 0], [-1, -2, 0]]); }
        function honey(x, y, z, r, seed) { S.pipe(x, y, z, r, r - 2, 5, '#b86a12', 44); const c = S.ctx, p = S.spot(x, y, z + 5), q = r * p.s, g = c.createRadialGradient(p.x - q * 0.3, p.y - q * 0.3, q * 0.08, p.x, p.y, q); if (g && g.addColorStop) { g.addColorStop(0, '#ffd873'); g.addColorStop(0.6, '#e9a02c'); g.addColorStop(1, '#b8690f'); } c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, q - 1, 0, Math.PI * 2); c.fill(); const d = S.dice(seed); for (let i = 0; i < r * 2.2; i++) { const a = d() * 6.28, k = Math.sqrt(d()) * (q - 5), s = 0.5 + d() * 1.7; c.fillStyle = i % 3 ? 'rgba(130,66,6,0.38)' : 'rgba(255,240,180,0.5)'; c.beginPath(); c.arc(p.x + Math.cos(a) * k, p.y + Math.sin(a) * k, s, 0, Math.PI * 2); c.fill(); } }
        function tins() {
            table(); for (let i = 0; i < 4; i++) { const x = 134 + i * 158, y = 226, col = ['#22c55e', '#38bdf8', '#facc15', '#f472b6'][i]; S.shadow(x + 7, y + 10, 0, 68, 0.42); S.pipe(x, y, 0, 65, 64, 9, '#aeb8c6', 40); S.band(x, y, 9.4, 55, 64, '#e3e9f1', 1, 44); S.band(x, y, 9.6, 59, 60.5, '#8492a6', 1, 44); S.face(S.disc(x, y, 5, 55, 40), '#7c889a'); honey(x, y, 2, 51, i + 3); const pts = outline(i).map(([a, b]) => [x + a * 1.12, y + b * 1.12, 7.4]); S.face(pts.map((p) => [p[0] + 1.4, p[1] + 1.6, 7.3]), 'rgba(255,236,170,0.75)'); S.face(pts, 'rgba(120,58,6,0.55)', '#6b3204', 2.4); S.face(S.flat(x - 62, y + 78, x + 62, y + 128, 0.4), '#fff7e2', col, 3); }
        }
        function plate() { table(); S.shadow(CX + 10, CY + 14, 0, 176, 0.45); S.pipe(CX, CY, 0, 169, 168, 5, '#aeb8c6', 60); S.band(CX, CY, 5.4, 152, 168, '#dfe6ef', 1, 64); S.band(CX, CY, 5.6, 159, 161, '#8492a6', 1, 64); S.face(S.disc(CX, CY, 0.4, 154, 50), '#77839a'); honey(CX, CY, -5, 148, 12); }
        function draw(overlayTitle = '', overlaySub = '', accent = '#f59e0b') {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            S.begin(); ctx.textBaseline = 'alphabetic'; const bar = () => { ctx.fillStyle = 'rgba(10,18,38,0.90)'; ctx.fillRect(0, 0, W, 54); };
            if (phase === 'pick') {
                S.still('tins', tins); S.end(); bar(); ctx.fillStyle = '#fde047'; ctx.font = '900 22px DynaPuff, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`🍯 ROUND ${round}: PICK YOUR DALGONA TIN!`, W / 2, 36);
                for (let i = 0; i < 4; i++) { const x = 134 + i * 158; ctx.fillStyle = '#4a2508'; ctx.font = '900 16px Outfit, sans-serif'; ctx.fillText(SHAPES[i].name.slice(2).trim(), x, 325); ctx.fillStyle = '#9a4a06'; ctx.font = '800 13px Outfit, sans-serif'; ctx.fillText(`+${SHAPES[i].pts} pts • +${SHAPES[i].coins}💰`, x, 345); }
                ctx.fillStyle = 'rgba(10,18,38,0.72)'; ctx.beginPath(); ctx.roundRect(W / 2 - 250, H - 64, 500, 32, 12); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.font = '700 14px Outfit, sans-serif'; ctx.fillText('Tap any tin (or press 1, 2, 3, 4) to open your Honeycomb Cookie!', W / 2, H - 43);
            } else {
                S.still('plate', plate); const sh = SHAPES[shapeIdx], pct = nodes.length ? Math.round((carvedCount / nodes.length) * 100) : 0, way = () => { ctx.beginPath(); nodes.forEach((n, i) => (i ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y))); if (sh.id !== 'umbrella') ctx.closePath(); };
                // the pressed line in the sugar: a light edge, a dark edge, and the cut parts go deep
                ctx.lineCap = 'round'; ctx.lineJoin = 'round'; way(); ctx.fillStyle = 'rgba(255,222,130,0.16)'; ctx.fill(); ctx.save(); ctx.translate(1.6, 2); ctx.strokeStyle = 'rgba(255,240,190,0.7)'; ctx.lineWidth = 9; way(); ctx.stroke(); ctx.restore(); ctx.strokeStyle = '#a45a0c'; ctx.lineWidth = 9; way(); ctx.stroke(); ctx.strokeStyle = '#8a4806'; ctx.lineWidth = 5; way(); ctx.stroke();
                for (const n of nodes) { if (n.done) { ctx.fillStyle = '#3d1c02'; ctx.beginPath(); ctx.arc(n.x, n.y, 5.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(n.x, n.y, 2.6, 0, Math.PI * 2); ctx.fill(); } else { ctx.fillStyle = 'rgba(255,246,196,0.95)'; ctx.beginPath(); ctx.arc(n.x, n.y, 2.8, 0, Math.PI * 2); ctx.fill(); } }
                const r = S.dice(31); for (let k = cracks; k < 3; k++) { let a = r() * 6.28, x = CX + Math.cos(a) * 146, y = CY + Math.sin(a) * 146; ctx.beginPath(); ctx.moveTo(x, y); for (let i = 0; i < 6; i++) { a += (r() - 0.5) * 1.1; x -= Math.cos(a) * 17; y -= Math.sin(a) * 17; ctx.lineTo(x, y); } ctx.strokeStyle = 'rgba(255,236,180,0.7)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#4a2204'; ctx.lineWidth = 2.6; ctx.stroke(); }
                S.shadow(needle.x + 12, needle.y + 6, 0.2, 7, 0.3); const f = S.frame(needle.x, needle.y, 0, -0.9, -0.62); f.put(26, 0, 0, 26, 1.3, 1.3, '#eef3f9').put(4, 0, 0, 4, 0.8, 0.8, '#ffffff').put(66, 0, 0, 17, 4.6, 4.6, '#dc2626').put(85, 0, 0, 3, 5, 5, '#facc15'); f.draw(); S.end();
                bar(); ctx.fillStyle = '#fde047'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`🍯 ${sh.name} • Carved: ${pct}% / 90%`, 18, 34); ctx.fillStyle = timeLeft < 10 ? '#f87171' : '#7dd3fc'; ctx.textAlign = 'right'; ctx.fillText(`⏱️ ${Math.max(0, timeLeft).toFixed(1)}s`, W - 18, 34); ctx.fillStyle = 'rgba(10,18,38,0.72)'; ctx.beginPath(); ctx.roundRect(18, 72, 112, 30, 10); ctx.fill(); ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '800 14px Outfit, sans-serif'; ctx.fillText(`🍪 ${'●'.repeat(Math.max(0, cracks))}${'○'.repeat(Math.max(0, 3 - cracks))}`, 74, 92);
            }
            for (const sp of sparks) { ctx.fillStyle = sp.col; ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4); } ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center'; for (const pp of popups) { ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(pp.text, pp.x, pp.y); ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y); }
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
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
            phase = 'pick'; updateHud();
            draw('🍯 DALGONA HONEYCOMB!', 'Pick Circle, Triangle, Star or Umbrella • Trace the groove carefully to pop it out!', '#facc15');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startDalgonaGame(); return; }
            if (paused) { togglePauseDalgona(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (phase === 'pick') {
                for (let i = 0; i < 4; i++) {
                    const bx = 66 + i * 158;
                    if (pt.x >= bx && pt.x <= bx + 136 && pt.y >= 140 && pt.y <= 365) { startCarving(i); return; }
                }
            } else {
                needle.down = true;
                traceAt(pt.x, pt.y);
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || phase !== 'carve') return;
            if (needle.down || e.buttons > 0 || e.pointerType === 'touch') {
                const pt = getCanvasPoint(canvas, e);
                traceAt(pt.x, pt.y);
            }
        });
        canvas.addEventListener('pointerup', () => { needle.down = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('dalgona') || isTypingTarget(e)) return;
            if (phase === 'pick' && active && ['1', '2', '3', '4'].includes(e.key)) { startCarving(parseInt(e.key, 10) - 1); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.l = true; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.r = true; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.u = true; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.d = true; }
            if (e.key === ' ' && !active) { e.preventDefault(); startDalgonaGame(); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
        });

        global.startDalgonaGame = startDalgonaGame;
        global.togglePauseDalgona = togglePauseDalgona;
        registerGame('dalgona', {
            start: startDalgonaGame, togglePause: togglePauseDalgona,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 44: 🔮 SQUID MARBLES (ODD/EVEN WAGER + WALL-TOSS FLICK DUEL!)
    // Win all 20 Marbles from Rival Cubie using smart Odd/Even calls & Tosses!
    // =========================================================================
    (function initMarblesGame() {
        const canvas = document.getElementById('canvas-marbles');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_marbles_best';

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1;
        let myMarbles = 10, aiMarbles = 10, wager = 2, turnNum = 1;
        let mode = 'guess'; // 'guess' | 'toss' | 'reveal'
        let revealT = 0, revealMsg = '', revealCol = '#fde047', rivalHidden = 0;
        // Toss mini-game state
        let tossAim = 0.5, tossDir = 1, myTossX = 0, aiTossX = 0, tossing = false, marbleX = 110, marbleVx = 0;
        let onlineRole = 'none', onlinePeer = 'Rival', onlineTurn = 0, onlinePhase = 'hide', onlineHidden = 0;
        let onlineWinner = 0, onlineSeq = 0, guestActSeq = 0, hostLastActSeq = 0, guestLastAct = null;

        function updateHud() {
            setElText('marbles-score', score);
            setElText('marbles-mine', myMarbles);
            setElText('marbles-round', round);
            setElText('marbles-best', best);
        }

        function resetRound() {
            myMarbles = 10; aiMarbles = 10; wager = 2; turnNum = 1;
            mode = 'guess'; revealT = 0; tossing = false;
        }

        function startMarblesGame() {
            if (playAgain('marbles')) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('marbles');
            active = true; paused = false;
            score = 0; round = 1;
            resetRound();
            const pBtn = document.getElementById('btn-marbles-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseMarbles() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-marbles-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ MARBLES PAUSED', 'Press P or Resume to continue the duel!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function applyMarbleDelta(delta, label) {
            myMarbles = Math.max(0, Math.min(20, myMarbles + delta));
            aiMarbles = 20 - myMarbles;
            wager = Math.max(1, Math.min(wager, Math.min(5, myMarbles || 1, aiMarbles || 1)));
            revealMsg = label;
            revealCol = delta >= 0 ? '#4ade80' : '#f87171';
            revealT = 1.65;
            mode = 'reveal';
            if (delta > 0) { score += delta * 35; safeSfx('score'); }
            else safeSfx('bonk');
            updateHud();
        }

        function submitOnlineHide(cnt) {
            if (!active || paused || onlineRole === 'none' || mode !== 'guess' || onlinePhase !== 'hide') return;
            const myTurnToHide = (onlineRole === 'host' && onlineTurn === 1) || (onlineRole === 'guest' && onlineTurn === 0);
            if (!myTurnToHide) return;
            const pool = onlineRole === 'host' ? myMarbles : aiMarbles;
            const clean = Math.max(1, Math.min(cnt, Math.min(5, pool)));
            if (onlineRole === 'host') {
                onlineHidden = clean;
                onlinePhase = 'guess';
                onlineSeq++;
                safeSfx('brick');
                if (global.CubeJoin) global.CubeJoin.pushNow('marbles');
            } else {
                guestActSeq++;
                guestLastAct = { kind: 'hide', val: clean };
                safeSfx('brick');
                if (global.CubeJoin) global.CubeJoin.pushNow('marbles');
            }
        }

        function submitGuess(isOdd) {
            if (!active || paused || mode !== 'guess') return;
            if (onlineRole !== 'none') {
                if (onlinePhase !== 'guess') return;
                const myTurnToGuess = (onlineRole === 'host' && onlineTurn === 0) || (onlineRole === 'guest' && onlineTurn === 1);
                if (!myTurnToGuess) return;
                const stake = Math.max(1, Math.min(wager, myMarbles, aiMarbles));
                if (onlineRole === 'guest') {
                    guestActSeq++;
                    guestLastAct = { kind: 'guess', isOdd: Boolean(isOdd), stake };
                    safeSfx('brick');
                    if (global.CubeJoin) global.CubeJoin.pushNow('marbles');
                    return;
                }
                const actualOdd = (onlineHidden % 2 === 1);
                const right = actualOdd === Boolean(isOdd);
                const delta = right ? stake : -stake;
                applyMarbleDelta(delta, right
                    ? `🎉 HOST GUESSED RIGHT! Hidden: ${onlineHidden} (${actualOdd ? 'ODD' : 'EVEN'}) • Host +${stake} 🔮`
                    : `😬 HOST MISSED! Hidden: ${onlineHidden} (${actualOdd ? 'ODD' : 'EVEN'}) • ${onlinePeer} +${stake} 🔮`);
                onlineSeq++;
                if (global.CubeJoin) global.CubeJoin.pushNow('marbles');
                return;
            }
            const stake = Math.max(1, Math.min(wager, myMarbles, aiMarbles));
            rivalHidden = 1 + Math.floor(Math.random() * Math.min(5, aiMarbles));
            const actualOdd = (rivalHidden % 2 === 1);
            if (actualOdd === isOdd) {
                applyMarbleDelta(stake, `🎉 RIGHT! Rival held ${rivalHidden} (${actualOdd ? 'ODD' : 'EVEN'})! +${stake} 🔮`);
            } else {
                applyMarbleDelta(-stake, `😬 WRONG! Rival held ${rivalHidden} (${actualOdd ? 'ODD' : 'EVEN'})! -${stake} 🔮`);
            }
        }

        function launchToss() {
            if (!active || paused || mode !== 'toss' || tossing) return;
            tossing = true;
            marbleX = 110;
            marbleVx = 310 + tossAim * 410;
            safeSfx('slice');
        }

        function update(dt) {
            if (onlineRole === 'guest') {
                updateHud();
                return;
            }
            if (mode === 'reveal') {
                revealT -= dt;
                if (revealT <= 0) {
                    if (onlineRole === 'host') {
                        if (myMarbles >= 20 || aiMarbles >= 20) {
                            onlineWinner = myMarbles >= 20 ? 1 : 2;
                            active = false;
                            if (raf) cancelAnimationFrame(raf);
                            if (onlineWinner === 1) { safeCoins(20, 'Online Squid Marbles Win!', 'marbles', false); safeConfetti(28); safeSfx('fanfare'); }
                            else safeSfx('crash');
                            onlineSeq++;
                            if (global.CubeJoin) global.CubeJoin.pushNow('marbles');
                            draw(onlineWinner === 1 ? '🏆 YOU WON ALL 20 MARBLES!' : `🏆 ${onlinePeer} WON ALL 20 MARBLES!`, againText('marbles'), onlineWinner === 1 ? '#4ade80' : '#fb7185');
                            return;
                        }
                        onlineTurn = onlineTurn === 0 ? 1 : 0;
                        onlinePhase = 'hide';
                        onlineHidden = 0;
                        mode = 'guess';
                        onlineSeq++;
                        if (global.CubeJoin) global.CubeJoin.pushNow('marbles');
                    } else if (myMarbles >= 20) {
                        score += 250;
                        safeCoins(12, `Squid Marbles Round ${round} Clear!`, 'marbles', false);
                        safeSfx('fanfare'); safeConfetti(26);
                        round++; resetRound();
                    } else if (myMarbles <= 0) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        best = saveBestScore(BEST_KEY, score, 'marbles-best');
                        const b = Math.floor(score / 45);
                        if (b > 0) safeCoins(b, 'Squid Marbles!', 'marbles', false);
                        safeSfx('crash');
                        updateHud();
                        draw('🔮 OUT OF MARBLES!', `Cleared ${round - 1} Duels • Score: ${score}`, '#f87171');
                        return;
                    } else {
                        turnNum++;
                        if (turnNum % 3 === 0) {
                            mode = 'toss'; tossing = false; tossAim = 0.2; tossDir = 1;
                            aiTossX = 500 + Math.random() * 115;
                            marbleX = 110; marbleVx = 0;
                        } else {
                            mode = 'guess';
                        }
                    }
                }
            } else if (mode === 'toss') {
                if (!tossing) {
                    tossAim += tossDir * (1.25 + round * 0.14) * dt;
                    if (tossAim >= 1) { tossAim = 1; tossDir = -1; }
                    if (tossAim <= 0) { tossAim = 0; tossDir = 1; }
                } else {
                    marbleX += marbleVx * dt;
                    marbleVx *= Math.pow(0.935, dt * 60);
                    if (marbleX > 635) { marbleX = 635; marbleVx = -Math.abs(marbleVx) * 0.55; safeSfx('bonk'); }
                    if (Math.abs(marbleVx) < 12) {
                        tossing = false;
                        myTossX = marbleX;
                        const wallX = 620;
                        const myDist = Math.abs(wallX - myTossX);
                        const aiDist = Math.abs(wallX - aiTossX);
                        const stake = Math.min(4, Math.max(1, Math.min(myMarbles, aiMarbles)));
                        if (myDist <= aiDist) applyMarbleDelta(stake, `🎯 CLOSEST TO WALL! Won +${stake} 🔮!`);
                        else applyMarbleDelta(-stake, `😬 Rival landed closer! Lost -${stake} 🔮!`);
                    }
                }
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'marbles-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#38bdf8') {
            const real3D = look3D('marbles', ctx, { live: active, me: myMarbles, rival: aiMarbles, mode, reveal: mode === 'reveal', right: revealCol === '#4ade80', hidden: onlineRole !== 'none' ? onlineHidden : rivalHidden, wager, aim: tossAim, going: tossing, x: marbleX, ai: aiTossX, skin: skin3D() });
            if (!real3D) {
            // Warm sunset Korean Alleyway courtyard
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#7c2d12'); bg.addColorStop(0.45, '#b45309'); bg.addColorStop(1, '#451a03');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, 60);

            }
            // Marble pouches HUD
            ctx.fillStyle = '#4ade80'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`YOU: ${myMarbles} 🔮`, 20, 38);
            ctx.fillStyle = '#fde047'; ctx.textAlign = 'center';
            ctx.fillText(`ROUND ${round} • WIN ALL 20 MARBLES!`, W / 2, 38);
            ctx.fillStyle = '#fb7185'; ctx.textAlign = 'right';
            ctx.fillText(`RIVAL: ${aiMarbles} 🔮`, W - 20, 38);

            if (!real3D) {
            // Draw visual marble trays
            for (let i = 0; i < myMarbles; i++) {
                ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(36 + (i % 10) * 20, 82 + Math.floor(i / 10) * 20, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            for (let i = 0; i < aiMarbles; i++) {
                ctx.fillStyle = '#f43f5e'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(W - 36 - (i % 10) * 20, 82 + Math.floor(i / 10) * 20, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }

            }
            if (mode === 'guess' || mode === 'reveal') {
                if (!real3D) {
            drawMiniCubie(ctx, 180, 215, 58, { useSkin: true, body: '#065f46', stickers: ['#10b981', '#ffffff', '#34d399', '#047857'], lookX: 2.5 });
                drawMiniCubie(ctx, W - 180, 215, 58, { body: '#1e293b', stickers: ['#f43f5e', '#facc15', '#38bdf8', '#a855f7'], lookX: -2.5 });

                // Rival's closed hand mystery box
                ctx.fillStyle = 'rgba(15,23,42,0.88)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(W / 2 - 120, 148, 240, 118, 18); ctx.fill(); ctx.stroke();
            }
            ctx.fillStyle = '#ffffff'; ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
                if (mode === 'reveal') {
                    ctx.fillStyle = revealCol; ctx.font = '900 18px DynaPuff, sans-serif';
                    if (real3D) ctx.fillText(revealMsg, W / 2, 196, 392); else ctx.fillText(revealMsg, W / 2, 214);
                } else if (onlineRole !== 'none') {
                    const iHide = (onlineRole === 'host' && onlineTurn === 1) || (onlineRole === 'guest' && onlineTurn === 0);
                    const iGuess = !iHide;
                    if (onlinePhase === 'hide') {
                        ctx.fillText(iHide ? '🙈 YOUR TURN TO HIDE!' : `⏳ ${onlinePeer} is hiding marbles...`, W / 2, 182);
                        ctx.fillStyle = '#fde047'; ctx.font = '900 22px DynaPuff, sans-serif';
                        ctx.fillText(iHide ? 'TAP 1, 2, 3, or 5 BELOW!' : 'GET READY TO GUESS!', W / 2, 224);
                    } else {
                        ctx.fillText(iGuess ? `🔮 ${onlinePeer} hid marbles!` : `⏳ ${onlinePeer} is guessing...`, W / 2, 182);
                        ctx.fillStyle = '#fde047'; ctx.font = '900 28px DynaPuff, sans-serif';
                        ctx.fillText(iGuess ? 'ODD or EVEN?' : 'HOLD BREATH...', W / 2, 224);
                        ctx.fillStyle = '#94a3b8'; ctx.font = '800 13px Outfit, sans-serif';
                        ctx.fillText(`Wager: ${Math.min(wager, myMarbles, aiMarbles)} 🔮`, W / 2, 250);
                    }
                } else {
                    ctx.fillText('Rival hides 1–5 🔮!', W / 2, 182);
                    ctx.fillStyle = '#fde047'; ctx.font = '900 30px DynaPuff, sans-serif';
                    ctx.fillText('ODD or EVEN?', W / 2, 224);
                    ctx.fillStyle = '#94a3b8'; ctx.font = '800 13px Outfit, sans-serif';
                    ctx.fillText(`Current Wager: ${Math.min(wager, myMarbles, aiMarbles)} 🔮`, W / 2, 250);
                }

                // Wager selector buttons (1, 2, 3, 5)
                const wagers = [1, 2, 3, 5];
                for (let i = 0; i < wagers.length; i++) {
                    const bx = 172 + i * 96, by = 294;
                    const sel = wager === wagers[i];
                    if (!real3D) {
                        ctx.fillStyle = sel ? '#eab308' : '#1e293b'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                        ctx.beginPath(); ctx.roundRect(bx, by, 80, 40, 10); ctx.fill(); ctx.stroke();
                    }
                    ctx.fillStyle = sel ? '#0f172a' : '#ffffff'; ctx.font = '900 15px Outfit, sans-serif';
                    ctx.fillText(`Bet ${wagers[i]}`, bx + 40, by + 26);
                }

                // ODD / EVEN Call Buttons
                if (!real3D) {
                    ctx.fillStyle = '#2563eb'; ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.roundRect(108, 362, 232, 74, 16); ctx.fill(); ctx.stroke();
                }
                ctx.fillStyle = '#ffffff'; ctx.font = '900 24px DynaPuff, sans-serif';
                ctx.fillText('1️⃣ ODD (O)', 224, 407);

                if (!real3D) {
                    ctx.fillStyle = '#ec4899'; ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.roundRect(380, 362, 232, 74, 16); ctx.fill(); ctx.stroke();
                }
                ctx.fillStyle = '#ffffff';
                ctx.fillText('2️⃣ EVEN (E)', 496, 407);
            } else if (mode === 'toss') {
                // Wall-Toss Bonus Round!
                if (!real3D) {
                    ctx.fillStyle = '#d97706'; ctx.fillRect(60, 175, 580, 120);
                    ctx.fillStyle = '#fde047'; ctx.fillRect(616, 168, 12, 134);
                }
                ctx.fillStyle = '#ffffff'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('🎯 BONUS WALL-TOSS! Land closest to the GOLD LINE!', W / 2, 152);
                if (!real3D) {
                // Rival marble marker
                ctx.fillStyle = '#f43f5e'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(aiTossX, 210, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                // Player marble
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath(); ctx.arc(marbleX, 252, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

                // Power bar
                ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(140, 330, 440, 28, 14); ctx.fill();
                ctx.fillStyle = '#22c55e'; ctx.fillRect(365, 330, 88, 28);
                ctx.fillStyle = '#fde047'; ctx.fillRect(140 + tossAim * 428, 324, 12, 40);
                }
                if (!real3D) {
                    ctx.fillStyle = '#0ea5e9'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.roundRect(210, 382, 300, 62, 16); ctx.fill(); ctx.stroke();
                }
                ctx.fillStyle = '#ffffff'; ctx.font = '900 22px DynaPuff, sans-serif';
                ctx.fillText('🔮 TAP / SPACE TO FLICK!', W / 2, 420);
            }
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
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
            resetRound(); updateHud();
            draw('🔮 SQUID MARBLES DUEL!', 'Bet marbles & call ODD or EVEN + play Wall-Toss rounds • Win all 20 Marbles!', '#38bdf8');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startMarblesGame(); return; }
            if (paused) { togglePauseMarbles(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (mode === 'toss') { launchToss(); return; }
            if (mode !== 'guess') return;
            const wagers = [1, 2, 3, 5];
            for (let i = 0; i < wagers.length; i++) {
                const bx = 172 + i * 96;
                if (pt.x >= bx && pt.x <= bx + 80 && pt.y >= 290 && pt.y <= 340) {
                    if (onlineRole !== 'none' && onlinePhase === 'hide') {
                        submitOnlineHide(wagers[i]);
                        return;
                    }
                    wager = wagers[i]; safeSfx('brick'); return;
                }
            }
            if (pt.y >= 355 && pt.x >= 100 && pt.x <= 345) submitGuess(true);
            else if (pt.y >= 355 && pt.x >= 375 && pt.x <= 620) submitGuess(false);
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('marbles') || isTypingTarget(e)) return;
            if (!active && e.key === ' ') { e.preventDefault(); startMarblesGame(); return; }
            if (mode === 'toss' && e.key === ' ') { e.preventDefault(); launchToss(); return; }
            if (mode === 'guess') {
                if (e.key === '1') wager = 1;
                if (e.key === '2') wager = 2;
                if (e.key === '3') wager = 3;
                if (e.key === '5') wager = 5;
                if (e.key === 'o' || e.key === 'O' || e.key === 'ArrowLeft') { e.preventDefault(); submitGuess(true); }
                if (e.key === 'e' || e.key === 'E' || e.key === 'ArrowRight') { e.preventDefault(); submitGuess(false); }
            }
        });

        global.startMarblesGame = startMarblesGame;
        global.togglePauseMarbles = togglePauseMarbles;
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('marbles', {
                title: '🔮 Squid Marbles',
                desc: 'Online 2-Player Odd/Even Marbles Duel! Take turns hiding marbles and guessing ODD or EVEN to win all 20!',
                allowSolo: true,
                allowLocal2P: false,
                soloLabel: '🤖 1P vs Rival Bot',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlinePeer = ctxInfo.peerName || 'Rival';
                    onlineTurn = 0; onlinePhase = 'hide'; onlineHidden = 0; onlineWinner = 0;
                    onlineSeq = 1; guestActSeq = 0; hostLastActSeq = 0; guestLastAct = null;
                    startMarblesGame();
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onSolo() { onlineRole = 'none'; startMarblesGame(); },
                packHostState() {
                    return {
                        seq: onlineSeq, m1: myMarbles, m2: aiMarbles,
                        turn: onlineTurn, ph: onlinePhase, md: mode,
                        rm: revealMsg, rc: revealCol,
                        over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.m1 === 'number') myMarbles = st.m1;
                    if (typeof st.m2 === 'number') aiMarbles = st.m2;
                    if (typeof st.turn === 'number') onlineTurn = st.turn;
                    if (st.ph) onlinePhase = st.ph;
                    if (st.md) mode = st.md;
                    if (typeof st.rm === 'string') revealMsg = st.rm;
                    if (st.rc) revealCol = st.rc;
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (st.win === 2) { safeCoins(20, 'Online Squid Marbles Win!', 'marbles', false); safeConfetti(28); safeSfx('fanfare'); }
                        draw(st.win === 2 ? '🏆 YOU WON ALL 20 MARBLES!' : `🏆 ${onlinePeer} WON ALL 20 MARBLES!`, againText('marbles'), st.win === 2 ? '#4ade80' : '#fb7185');
                    }
                },
                packGuestInput() { return { seq: guestActSeq, act: guestLastAct }; },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host' || !inp.seq || inp.seq <= hostLastActSeq || !inp.act) return;
                    hostLastActSeq = inp.seq;
                    const a = inp.act;
                    if (a.kind === 'hide' && onlinePhase === 'hide' && onlineTurn === 0 && mode === 'guess') {
                        onlineHidden = Math.max(1, Math.min(5, Math.min(aiMarbles, Math.floor(Number(a.val) || 1))));
                        onlinePhase = 'guess';
                        onlineSeq++;
                        safeSfx('brick');
                        if (global.CubeJoin) global.CubeJoin.pushNow('marbles');
                    } else if (a.kind === 'guess' && onlinePhase === 'guess' && onlineTurn === 1 && mode === 'guess') {
                        const stake = Math.max(1, Math.min(Math.floor(Number(a.stake) || 1), myMarbles, aiMarbles));
                        const actualOdd = (onlineHidden % 2 === 1);
                        const guestRight = actualOdd === Boolean(a.isOdd);
                        const delta = guestRight ? -stake : stake;
                        applyMarbleDelta(delta, guestRight
                            ? `🎉 ${onlinePeer} GUESSED RIGHT! Hidden: ${onlineHidden} • ${onlinePeer} +${stake} 🔮`
                            : `😬 ${onlinePeer} MISSED! Hidden: ${onlineHidden} • Host +${stake} 🔮`);
                        onlineSeq++;
                        if (global.CubeJoin) global.CubeJoin.pushNow('marbles');
                    }
                }
            });
        }
        registerGame('marbles', {
            start: startMarblesGame, togglePause: togglePauseMarbles,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 45: 🌉 GLASS STEPPING STONES (14-PAIR NEON BRIDGE + GLINT PEEK!)
    // Hop Left or Right across 14 glowing glass pairs — use 🔍 Glint Peek wisely!
    // =========================================================================
    (function initGlassbridgeGame() {
        const canvas = document.getElementById('canvas-glassbridge');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_glassbridge_best';
        const STEPS = 14;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, lives = 3, peeks = 3, timeLeft = 55;
        let stepIdx = -1, playerSide = 0, bridge = [], peekT = 0, camRow = 0, hopAnim = 0;
        let popups = [], shards = [];

        function updateHud() {
            setElText('glassbridge-score', score);
            setElText('glassbridge-step', `${Math.max(0, stepIdx + 1)}/${STEPS}`);
            setElText('glassbridge-lives', lives > 0 ? '❤️'.repeat(lives) : '💀');
            setElText('glassbridge-best', best);
        }

        function setupBridge() {
            bridge = [];
            for (let i = 0; i < STEPS; i++) {
                bridge.push({ safe: Math.random() < 0.5 ? 0 : 1, broken: [false, false], revealed: i < 2 });
            }
            stepIdx = -1; playerSide = 0; camRow = 0; peeks = 3; peekT = 0;
            timeLeft = Math.max(36, 56 - (round - 1) * 3);
        }

        function startGlassbridgeGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('glassbridge');
            active = true; paused = false;
            score = 0; round = 1; lives = 3;
            popups = []; shards = [];
            setupBridge();
            const pBtn = document.getElementById('btn-glassbridge-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseGlassbridge() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-glassbridge-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ GLASS BRIDGE PAUSED', 'Press P or Resume to keep crossing!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function useGlintPeek() {
            if (!active || paused || peeks <= 0 || peekT > 0) return;
            peeks--;
            peekT = 1.6;
            safeSfx('score');
            popups.push({ x: W / 2, y: 120, text: '🔍 TEMPERED GLINT REVEALED!', color: '#38bdf8', life: 45 });
        }

        function jumpToSide(side) {
            if (!active || paused) return;
            const next = stepIdx + 1;
            if (next >= STEPS) return;
            const tile = bridge[next];
            hopAnim = 0.2;
            if (tile.safe === side) {
                stepIdx = next;
                playerSide = side;
                tile.revealed = true;
                score += 40;
                safeSfx('jump');
                popups.push({ x: side === 0 ? W / 2 - 90 : W / 2 + 90, y: 260, text: '✨ TEMPERED! +40', color: '#4ade80', life: 32 });
                if (stepIdx >= STEPS - 1) {
                    const bonus = 240 + Math.floor(timeLeft * 5);
                    score += bonus;
                    const g = safeCoins(14, `Crossed Glass Bridge Round ${round}!`, 'glassbridge', false);
                    safeSfx('fanfare'); safeConfetti(28);
                    popups.push({ x: W / 2, y: 160, text: `🏆 BRIDGE CROSSED! +${bonus} (+${g || 14}💰)`, color: '#fde047', life: 64 });
                    round++;
                    setupBridge();
                }
            } else {
                tile.broken[side] = true;
                tile.revealed = true;
                lives--;
                safeSfx('explosion');
                for (let k = 0; k < 14; k++) {
                    shards.push({
                        x: (side === 0 ? W / 2 - 92 : W / 2 + 92) + (Math.random() - 0.5) * 60,
                        y: 265, vx: (Math.random() - 0.5) * 180, vy: -80 + Math.random() * 160, life: 0.65
                    });
                }
                popups.push({ x: side === 0 ? W / 2 - 90 : W / 2 + 90, y: 245, text: '💥 SHATTERED! -1 ❤️', color: '#f87171', life: 46 });
                if (lives <= 0) {
                    active = false;
                    if (raf) cancelAnimationFrame(raf);
                    best = saveBestScore(BEST_KEY, score, 'glassbridge-best');
                    const b = Math.floor(score / 45);
                    if (b > 0) safeCoins(b, 'Glass Stepping Stones!', 'glassbridge', false);
                    safeSfx('crash');
                    updateHud();
                    draw('🌉 FELL THROUGH THE GLASS!', `Reached Step ${next + 1}/${STEPS} (Round ${round}) • Score: ${score}`, '#f87171');
                    return;
                }
            }
            updateHud();
        }

        function update(dt) {
            timeLeft -= dt;
            if (peekT > 0) peekT = Math.max(0, peekT - dt);
            if (hopAnim > 0) hopAnim = Math.max(0, hopAnim - dt);
            const targetCam = Math.max(0, stepIdx - 1);
            camRow += (targetCam - camRow) * Math.min(1, dt * 7);
            if (timeLeft <= 0) {
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, 'glassbridge-best');
                safeSfx('crash');
                draw('⏱️ TIME UP ON THE BRIDGE!', `Reached Step ${Math.max(0, stepIdx + 1)}/${STEPS} • Score: ${score}`, '#f87171');
                return;
            }
            for (let i = shards.length - 1; i >= 0; i--) {
                shards[i].x += shards[i].vx * dt; shards[i].y += shards[i].vy * dt; shards[i].vy += 420 * dt; shards[i].life -= dt;
                if (shards[i].life <= 0) shards.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 32 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'glassbridge-best');
            updateHud();
        }

        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.40, x: 0, y: -290, z: 0, dist: 400, F: 470, cy: 268 }) : null;
        // The hall: striped walls, strings of lamps, and far below a soft pit full of foam cubes
        function hall() {
            const c = S.ctx; S.sky('#1a1147', '#4a1d6b', 190); for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? 'rgba(236,72,153,0.20)' : 'rgba(80,60,190,0.22)'; c.beginPath(); c.moveTo(W / 2 + (i - 12) * 16, 0); c.lineTo(W / 2 + (i - 11) * 16, 0); c.lineTo(W / 2 + (i - 11) * 46, 210); c.lineTo(W / 2 + (i - 12) * 46, 210); c.closePath(); c.fill(); }
            for (const [y, d] of [[70, 34], [104, 26]]) for (let i = 0; i <= 18; i++) { const x = i * W / 18, q = y + Math.sin((i % 6) / 6 * Math.PI) * d, g = c.createRadialGradient(x, q, 1, x, q, 13); if (g && g.addColorStop) { g.addColorStop(0, '#fffbe0'); g.addColorStop(0.3, ['#fde047', '#f472b6', '#38bdf8'][i % 3]); g.addColorStop(1, 'rgba(255,255,255,0)'); } c.fillStyle = g; c.fillRect(x - 14, q - 14, 28, 28); }
            S.face(S.flat(-1800, -1800, 1800, 400, -330), '#2a1a5e'); const r = S.dice(8), l = []; for (let i = 0; i < 420; i++) l.push([-900 + r() * 1800, -1500 + r() * 1650, r()]); l.sort((a, b) => a[1] - b[1]).forEach(([x, y, q], i) => S.box(x, y, -330 + q * 16, 24, 24, 20, S.CUBE[i % 6], null, q * 3));
        }
        function draw(overlayTitle = '', overlaySub = '', accent = '#38bdf8') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('glassbridge'));

            if (use3D && S) {
                const Y = (row) => -((row - camRow) * 92 + 195); S.begin(); S.still('hall', hall); const t = S.clock;
                for (const s of [-1, 1]) for (const x of [16, 156]) { const a = Y(-1), b = Y(STEPS + 1.2); S.box(s * x, (a + b) / 2, -20, 4, Math.abs(b - a) / 2, 5, x > 100 ? '#e0408f' : '#8b98ad'); }
                for (let i = STEPS + 1; i >= -1; i--) { const y = Y(i) + 9; if (y > 60 || y < -1700) continue; S.add(0, y - 60, -16, () => { S.box(0, y, -22, 176, 3.4, 4, '#75829a'); for (const s of [-1, 1]) { S.box(s * 174, y, -20, 3, 3, 34, '#c7d0de'); S.ball(s * 174, y, 52, 7, (i + Math.floor(t * 3)) % 2 ? '#fde047' : '#fff7d1'); } }); }
                for (const s of [-1, 1]) S.add(s * 174, -900, 30, () => S.box(s * 174, (Y(-1) + Y(STEPS + 1)) / 2, 30, 1.6, 92 * (STEPS + 2) / 2, 1.6, '#f3a6cc'));
                { const y0 = Y(STEPS), y1 = y0 - 150; if (y0 > -1900) S.add(0, (y0 + y1) / 2, -4, () => { S.box(0, (y0 + y1) / 2, -26, 182, 75, 13, '#16a34a', (f, br, p) => { if (f === 4) { S.many([S.patch(p, 0, 0.86, 1, 1)], '#facc15'); } }); for (const s of [-1, 1]) S.box(s * 150, y1 + 30, 0, 9, 9, 70, '#facc15'); S.box(0, y1 + 30, 140, 160, 8, 18, '#dc2626'); const q = S.spot(0, y1 + 40, 158); if (q && q.s > 0.2) S.words('🏆 FINISH 🏆', 0, y1 + 40, 158, Math.min(30, 34 * q.s), '#ffffff'); }); }
                const y00 = Y(-1); if (y00 < 260) S.add(0, y00 + 20, -12, () => S.box(0, y00 + 50, -26, 182, 66, 13, '#4b3a86', (f, br, p) => { if (f === 4) S.many([S.patch(p, 0, 0, 1, 0.12)], '#facc15'); }));
                for (let i = STEPS - 1; i >= 0; i--) { const a = Y(i), b = a - 74, y = (a + b) / 2, row = bridge[i], next = i === stepIdx + 1; if (a > 90 || b < -1700) continue; for (let side = 0; side < 2; side++) { const x = side ? 86 : -86; S.add(x, y - 24, -4, () => {
                    if (row.broken[side]) { const l = [], r = S.dice(i * 9 + side); for (let k = 0; k < 9; k++) { const u = -66 + k * 16.5, h = 8 + r() * 15, e = k % 2 ? a : b, d = k % 2 ? -h : h; l.push([[x + u - 8, e, 0], [x + u + 8, e, 0], [x + u + (r() - 0.5) * 10, e + d, 0]]); } S.many(l, 'rgba(186,230,253,0.75)'); return; }
                    const glint = (peekT > 0 && next && row.safe === side) || (row.revealed && row.safe === side), base = glint ? 'rgba(56,200,255,0.62)' : 'rgba(196,232,255,0.30)'; S.box(x, y, -9, 69, 37, 4.5, [glint ? 'rgba(14,140,200,0.8)' : 'rgba(150,190,220,0.55)', glint ? 'rgba(14,140,200,0.8)' : 'rgba(150,190,220,0.55)', glint ? 'rgba(20,160,220,0.85)' : 'rgba(170,210,235,0.62)', 'rgba(120,160,190,0.4)', base, base], (f, br, p) => { if (f !== 4) return; S.many([[S.patch(p, 0.10, 0, 0.10, 0)[0], S.patch(p, 0.26, 0, 0.26, 0)[0], S.patch(p, 0.46, 1, 0.46, 1)[0], S.patch(p, 0.30, 1, 0.30, 1)[0]], [S.patch(p, 0.34, 0, 0.34, 0)[0], S.patch(p, 0.39, 0, 0.39, 0)[0], S.patch(p, 0.59, 1, 0.59, 1)[0], S.patch(p, 0.54, 1, 0.54, 1)[0]]], glint ? 'rgba(255,255,255,0.42)' : 'rgba(255,255,255,0.20)'); S.face(p, 'rgba(255,255,255,0)', next ? (glint ? '#7ee3ff' : '#ff8ac6') : 'rgba(240,248,255,0.75)', next ? 3.4 : 1.4); });
                    const q = S.spot(x, a - 10, 0); if (q && q.s > 0.42) S.words(`${i + 1}${side ? 'R' : 'L'}`, x, a - 14, 0.5, Math.round(15 * q.s), '#ffffff'); }, false); } }
                const hop = Math.sin((hopAnim / 0.2) * Math.PI) * 46, px = stepIdx < 0 ? 0 : playerSide === 0 ? -86 : 86, py = Y(stepIdx) - 37; S.person({ x: px, y: py, z: hop, floor: 0.4, me: true, shirt: '#0f9d76', pants: '#0b7a5c', shoes: '#f8fafc', size: 1.45, face: -Math.PI / 2, pose: hopAnim > 0 ? 'cheer' : 'balance' }, canvas);
                S.end(); ctx.textBaseline = 'alphabetic'; for (const s of shards) { ctx.fillStyle = 'rgba(200,238,255,0.9)'; ctx.beginPath(); ctx.moveTo(s.x - 7, s.y + 4); ctx.lineTo(s.x + 2, s.y - 8); ctx.lineTo(s.x + 7, s.y + 5); ctx.closePath(); ctx.fill(); }
                ctx.fillStyle = 'rgba(10,18,38,0.88)'; ctx.fillRect(0, 0, W, 54); ctx.fillStyle = '#7dd3fc'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`🌉 ROUND ${round} • STEP ${Math.max(0, stepIdx + 1)}/${STEPS}`, 18, 34); ctx.fillStyle = timeLeft < 10 ? '#f87171' : '#fde047'; ctx.textAlign = 'right'; ctx.fillText(`⏱️ ${Math.max(0, timeLeft).toFixed(1)}s`, W - 18, 34);
            } else {
            // Starry Squid Carnival Big-Top Arena
            ctx.fillStyle = '#090d1f'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(236, 72, 153, 0.14)';
            ctx.fillRect(W / 2 - 185, 62, 12, H - 62);
            ctx.fillRect(W / 2 + 173, 62, 12, H - 62);

            // Top HUD
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, 62);
            ctx.fillStyle = '#38bdf8'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`🌉 ROUND ${round} • STEP ${Math.max(0, stepIdx + 1)}/${STEPS}`, 18, 39);
            ctx.fillStyle = timeLeft < 10 ? '#f87171' : '#fde047'; ctx.textAlign = 'right';
            ctx.fillText(`⏱️ ${Math.max(0, timeLeft).toFixed(1)}s`, W - 18, 39);

            // Bridge rails & 14 Glass Pairs scrolling vertically
            const baseY = 345;
            const rowGap = 62;
            for (let i = 0; i < STEPS; i++) {
                const y = baseY - (i - camRow) * rowGap;
                if (y < 68 || y > H + 30) continue;
                const row = bridge[i];
                const isNext = i === stepIdx + 1;
                for (let side = 0; side < 2; side++) {
                    const x = side === 0 ? W / 2 - 154 : W / 2 + 14;
                    if (row.broken[side]) {
                        ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)'; ctx.lineWidth = 2;
                        ctx.strokeRect(x, y, 140, 48);
                        continue;
                    }
                    const showGlint = (peekT > 0 && isNext && row.safe === side) || (row.revealed && row.safe === side);
                    ctx.fillStyle = showGlint ? 'rgba(56, 189, 248, 0.45)' : 'rgba(148, 163, 184, 0.25)';
                    ctx.strokeStyle = isNext ? (showGlint ? '#38bdf8' : '#f472b6') : 'rgba(226, 232, 240, 0.55)';
                    ctx.lineWidth = isNext ? 3.5 : 2;
                    ctx.beginPath(); ctx.roundRect(x, y, 140, 48, 10); ctx.fill(); ctx.stroke();
                    // Subtle glass reflection shine
                    ctx.fillStyle = showGlint ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.14)';
                    ctx.fillRect(x + 14, y + 8, 42, 8);
                    ctx.fillStyle = '#e2e8f0'; ctx.font = '800 12px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(`#${i + 1} ${side === 0 ? 'L' : 'R'}`, x + 70, y + 32);
                }
            }

            // Finish platform at step STEPS
            const finY = baseY - (STEPS - camRow) * rowGap;
            if (finY > 50 && finY < H) {
                ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(W / 2 - 165, finY, 330, 46, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 17px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('🏆 WINNER PLATFORM 🏆', W / 2, finY + 29);
            }

            // Player Cubie standing on current step (or start ledge)
            const px = stepIdx < 0 ? W / 2 : (playerSide === 0 ? W / 2 - 84 : W / 2 + 84);
            const py = baseY - (stepIdx - camRow) * rowGap + 24 - Math.sin((hopAnim / 0.2) * Math.PI) * 24;
            drawMiniCubie(ctx, px, Math.min(H - 96, py), 34, {
                useSkin: true,
                body: '#065f46', stickers: ['#10b981', '#ffffff', '#38bdf8', '#fde047'], stroke: '#4ade80'
            });

            for (const sh of shards) {
                ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
                ctx.fillRect(sh.x - 4, sh.y - 4, 8, 8);
            }
            }

            // Bottom Control Bar: LEFT | GLINT PEEK | RIGHT
            ctx.fillStyle = '#2563eb'; ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(24, H - 64, 200, 48, 14); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('⬅️ JUMP LEFT (A)', 124, H - 34);

            ctx.fillStyle = peeks > 0 ? '#0ea5e9' : '#334155'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(244, H - 64, 232, 48, 14); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 16px DynaPuff, sans-serif';
            ctx.fillText(`🔍 GLINT PEEK (${peeks}) [Space]`, W / 2, H - 35);

            ctx.fillStyle = '#ec4899'; ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(W - 224, H - 64, 200, 48, 14); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 18px DynaPuff, sans-serif';
            ctx.fillText('JUMP RIGHT (D) ➡️', W - 124, H - 34);

            ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
            }
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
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
            setupBridge(); updateHud();
            draw('🌉 GLASS STEPPING STONES!', 'Tap LEFT / RIGHT (or A/D) to cross 14 glass pairs • Use 🔍 GLINT PEEK (Space) to spot tempered tiles!', '#38bdf8');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGlassbridgeGame(); return; }
            if (paused) { togglePauseGlassbridge(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.y >= H - 70 && pt.x >= 240 && pt.x <= 480) { useGlintPeek(); return; }
            if (pt.x < W / 2) jumpToSide(0); else jumpToSide(1);
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('glassbridge') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); if (!active) startGlassbridgeGame(); else jumpToSide(0); }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); if (!active) startGlassbridgeGame(); else jumpToSide(1); }
            if (e.key === ' ') { e.preventDefault(); if (!active) startGlassbridgeGame(); else useGlintPeek(); }
        });

        global.startGlassbridgeGame = startGlassbridgeGame;
        global.togglePauseGlassbridge = togglePauseGlassbridge;
        if (global.Cube3D) global.Cube3D.mountToggle('glassbridge', () => { if (!active) renderIdle(); else draw(); });
        registerGame('glassbridge', {
            start: startGlassbridgeGame, togglePause: togglePauseGlassbridge,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 46: 🦑 SQUID GAME FINAL (OJINGEO COURT DASH & DUEL!)
    // Break through the Neck Gate, juke Defender Cubies & stomp the Victory Circle!
    // =========================================================================
    (function initSquidfinalGame() {
        const canvas = document.getElementById('canvas-squidfinal');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_squidfinal_best';
        const GOAL_X = W / 2, GOAL_Y = 104, GOAL_R = 34;
        const GATE_Y = 304;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, lives = 3;
        let gateCleared = false, invuln = 0, dashT = 0, dashCd = 0;
        let me = { x: W / 2, y: H - 56, vx: 0, vy: 0 };
        let defenders = [], stars = [], popups = [];
        let ptrTarget = null, keys = { l: false, r: false, u: false, d: false };
        let onlineRole = 'none', onlinePeer = 'Friend', onlineWinner = 0, guestMove = { ix: 0, iy: 0 };

        function updateHud() {
            setElText('squidfinal-score', score);
            setElText('squidfinal-round', round);
            setElText('squidfinal-lives', lives > 0 ? '❤️'.repeat(lives) : '💀');
            setElText('squidfinal-best', best);
        }

        function setupCourt() {
            me = { x: W / 2, y: H - 54, vx: 0, vy: 0 };
            gateCleared = false; invuln = 1.0; dashT = 0; dashCd = 0;
            defenders = [];
            const cnt = onlineRole !== 'none' ? 1 : Math.min(5, 2 + Math.floor(round / 2));
            for (let i = 0; i < cnt; i++) {
                defenders.push({
                    x: onlineRole !== 'none' ? W / 2 : (W / 2 + (i % 2 === 0 ? -105 : 105)),
                    y: 165 + i * 44,
                    spd: onlineRole !== 'none' ? 215 : (105 + round * 14 + i * 10)
                });
            }
            stars = [
                { x: W / 2 - 90, y: 245, got: false },
                { x: W / 2 + 90, y: 245, got: false },
                { x: W / 2, y: 195, got: false }
            ];
        }

        function doJukeDash() {
            if (!active || paused || dashCd > 0) return;
            dashT = 0.28; dashCd = 1.6; invuln = Math.max(invuln, 0.32);
            safeSfx('turbo');
        }

        function startSquidfinalGame() {
            if (playAgain('squidfinal')) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('squidfinal');
            active = true; paused = false;
            score = 0; round = 1; lives = 3; ptrTarget = null; popups = [];
            setupCourt();
            const pBtn = document.getElementById('btn-squidfinal-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseSquidfinal() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-squidfinal-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ SQUID FINAL PAUSED', 'Press P or Resume to conquer the court!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (onlineRole === 'guest') {
                updateHud();
                return;
            }
            if (invuln > 0) invuln = Math.max(0, invuln - dt);
            if (dashT > 0) dashT = Math.max(0, dashT - dt);
            if (dashCd > 0) dashCd = Math.max(0, dashCd - dt);

            let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            let iy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
            if (ix === 0 && iy === 0 && ptrTarget) {
                const dx = ptrTarget.x - me.x, dy = ptrTarget.y - me.y, d = Math.hypot(dx, dy);
                if (d > 8) { ix = dx / d; iy = dy / d; }
            } else if (ix !== 0 || iy !== 0) {
                const m = Math.hypot(ix, iy); ix /= m; iy /= m;
            }
            const spd = dashT > 0 ? 420 : 215;
            me.x = Math.max(66, Math.min(W - 66, me.x + ix * spd * dt));
            me.y = Math.max(64, Math.min(H - 30, me.y + iy * spd * dt));

            // Phase 1: Cross the center Neck Gate!
            if (!gateCleared && me.y < GATE_Y && Math.abs(me.x - W / 2) < 62) {
                gateCleared = true;
                score += 60;
                safeSfx('score');
                popups.push({ x: W / 2, y: GATE_Y - 12, text: '⚡ NECK GATE BROKEN! CHARGE THE CIRCLE!', color: '#4ade80', life: 48 });
            }

            // Collect bonus court stars
            for (const st of stars) {
                if (!st.got && Math.hypot(me.x - st.x, me.y - st.y) < 28) {
                    st.got = true; score += 45;
                    safeCoins(2, 'Squid Court Star!', 'squidfinal', true);
                    safeSfx('score');
                    popups.push({ x: st.x, y: st.y - 12, text: '+45 ⭐', color: '#fde047', life: 32 });
                }
            }

            // Defenders chase player inside court (or real Guest human Defender in Online 2P!)
            for (let di = 0; di < defenders.length; di++) {
                const d = defenders[di];
                if (onlineRole === 'host' && di === 0) {
                    const gix = Math.max(-1, Math.min(1, Number(guestMove.ix) || 0));
                    const giy = Math.max(-1, Math.min(1, Number(guestMove.iy) || 0));
                    d.x = Math.max(76, Math.min(W - 76, d.x + gix * 230 * dt));
                    d.y = Math.max(106, Math.min(H - 86, d.y + giy * 230 * dt));
                } else {
                    const dx = me.x - d.x, dy = me.y - d.y, dist = Math.hypot(dx, dy) || 1;
                    d.x += (dx / dist) * d.spd * dt;
                    d.y += (dy / dist) * d.spd * dt;
                    d.y = Math.max(115, Math.min(H - 96, d.y));
                }
                const dist = Math.hypot(me.x - d.x, me.y - d.y);
                if (invuln <= 0 && dist < 30) {
                    lives--; invuln = 1.4;
                    me.x = W / 2; me.y = H - 54; gateCleared = false;
                    safeSfx('explosion');
                    popups.push({ x: W / 2, y: H - 90, text: '💥 TAGGED OUT! -1 ❤️', color: '#f87171', life: 48 });
                    if (lives <= 0) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (onlineRole === 'host') {
                            onlineWinner = 2;
                            if (global.CubeJoin) global.CubeJoin.pushNow('squidfinal');
                            draw(`🛡️ ${onlinePeer} (DEFENDER) WINS!`, `Defender tagged the Attacker 3 times • ${againText('squidfinal')}`, '#fb7185');
                            return;
                        }
                        best = saveBestScore(BEST_KEY, score, 'squidfinal-best');
                        const b = Math.floor(score / 45);
                        if (b > 0) safeCoins(b, 'Squid Game Final!', 'squidfinal', false);
                        safeSfx('crash');
                        updateHud();
                        draw('🦑 ELIMINATED ON THE COURT!', `Cleared ${round - 1} Finals • Score: ${score}`, '#f87171');
                        return;
                    }
                }
            }

            // Stomp the Victory Circle at the head of the Squid!
            if (gateCleared && Math.hypot(me.x - GOAL_X, me.y - GOAL_Y) < GOAL_R + 12) {
                const bonus = 220 + round * 30;
                score += bonus;
                const g = safeCoins(14, `Squid Final Round ${round} Champion!`, 'squidfinal', false);
                safeSfx('fanfare'); safeConfetti(28);
                popups.push({ x: GOAL_X, y: GOAL_Y + 34, text: `🏆 SQUID CHAMPION! +${bonus} (+${g || 14}💰)`, color: '#fde047', life: 64 });
                if (onlineRole === 'host' && round >= 2) {
                    onlineWinner = 1;
                    active = false;
                    if (raf) cancelAnimationFrame(raf);
                    if (global.CubeJoin) global.CubeJoin.pushNow('squidfinal');
                    draw('🏆 ATTACKER (YOU) WINS THE FINAL!', `Conquered the Squid Court twice • ${againText('squidfinal')}`, '#4ade80');
                    return;
                }
                round++;
                setupCourt();
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 30 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'squidfinal-best');
            updateHud();
        }

        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.86, fit: [96, 62, W - 96, H - 14, 2, 132] }) : null;
        // The school yard: sand, painted squid lines, a school house, trees, a slide and swings
        function yard() {
            S.sky('#4aa3e8', '#d9f0ff', 120); S.face(S.flat(-900, -900, W + 900, H + 400, -1), '#6fb258'); S.face(S.flat(-60, 24, W + 60, H + 200, 0), '#e2bd80'); S.specks(-60, 24, W + 60, H + 60, 1500, ['rgba(140,90,40,0.20)', 'rgba(255,240,205,0.36)', 'rgba(110,70,30,0.12)'], 3.4, 8);
            S.box(W / 2, -120, 0, 250, 40, 46, '#c8553d', (f, br, p) => { if (f !== 2) return; const w = [], b = []; for (let a = 0; a < 9; a++) for (let k = 0; k < 2; k++) if (a !== 4 || k) { w.push(S.patch(p, 0.035 + a * 0.107, 0.16 + k * 0.42, 0.105 + a * 0.107, 0.42 + k * 0.42)); b.push(S.patch(p, 0.066 + a * 0.107, 0.16 + k * 0.42, 0.071 + a * 0.107, 0.42 + k * 0.42)); } S.many(w, '#bfe6ff'); S.many(b, '#f8fafc'); S.face(S.patch(p, 0.455, 0, 0.545, 0.42), '#5b3a26'); }); S.box(W / 2, -120, 92, 258, 46, 5, '#7c3a2c'); S.box(W / 2, -96, 97, 26, 10, 14, '#f8fafc', (f, br, p) => { if (f === 2) { S.face(S.patch(p, 0.2, 0.1, 0.8, 0.9), '#1e293b'); S.face(S.patch(p, 0.47, 0.45, 0.53, 0.85), '#ffffff'); S.face(S.patch(p, 0.47, 0.45, 0.7, 0.55), '#ffffff'); } });
            for (let i = 0; i < 24; i++) { const x = -60 + i * 36; S.box(x, 18, 0, 3, 3, 13, '#f8fafc'); } S.box(W / 2, 18, 18, W / 2 + 70, 1.6, 2, '#f8fafc'); [[-20, -30], [50, -46], [W - 50, -46], [W + 24, -30]].forEach(([x, y], i) => S.sprite(i % 2 ? 'pine' : 'tree', x, y, 0, 118, { shadow: 0.3 }));
            for (const s of [-1, 1]) S.crowd(S.row(s < 0 ? -20 : W + 20, 60, s < 0 ? -20 : W + 20, 400, 0, 11, 1), s + 3);
            const L = (a, b, c, d) => S.line(a, b, c, d, 6, '#ffffff', 0.6), gx = GOAL_X, gy = GOAL_Y + GOAL_R, x0 = W / 2; S.band(GOAL_X, GOAL_Y, 0.6, GOAL_R - 3, GOAL_R + 3, '#ffffff'); L(gx, gy, x0 - 190, GATE_Y); L(gx, gy, x0 + 190, GATE_Y); L(x0 - 190, GATE_Y, x0 - 58, GATE_Y); L(x0 + 58, GATE_Y, x0 + 190, GATE_Y); L(x0 - 145, GATE_Y, x0 - 145, GATE_Y + 126); L(x0 + 145, GATE_Y, x0 + 145, GATE_Y + 126); L(x0 - 145, GATE_Y + 126, x0 + 145, GATE_Y + 126);
        }
        function draw(overlayTitle = '', overlaySub = '', accent = '#f43f5e') {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            S.begin(); S.still('yard' + (global.CubeProps?.ready() ? 1 : 0), yard); const t = S.clock, glow = 0.35 + 0.2 * Math.sin(t * 5);
            S.face(S.disc(GOAL_X, GOAL_Y, 0.4, GOAL_R - 4), gateCleared ? `rgba(74,222,128,${0.3 + glow})` : 'rgba(255,255,255,0.25)'); S.face(S.flat(W / 2 - 58, GATE_Y - 10, W / 2 + 58, GATE_Y + 10, 0.5), gateCleared ? 'rgba(74,222,128,0.45)' : `rgba(250,204,21,${0.25 + glow})`);
            for (const s of [-1, 1]) S.add(W / 2 + s * 62, GATE_Y, 10, () => { const c = gateCleared ? '#22c55e' : '#facc15'; S.shadow(W / 2 + s * 62, GATE_Y, 0.4, 9, 0.3); S.pipe(W / 2 + s * 62, GATE_Y, 0, 5, 5, 38, c, 10); S.ball(W / 2 + s * 62, GATE_Y, 42, 7, '#ffffff'); });
            if (gateCleared) S.add(GOAL_X, GOAL_Y - 2, 30, () => { S.star(GOAL_X, GOAL_Y, 78 + Math.sin(t * 4) * 5, 14, t * 2, '#fde047'); });
            for (const s of stars) if (!s.got) { const z = 24 + Math.sin(t * 3 + s.x) * 4; S.add(s.x, s.y, z, () => { S.shadow(s.x, s.y, 0.4, 11, 0.3); S.star(s.x, s.y, z, 14, t * 2, '#fde047'); }); }
            defenders.forEach((d, i) => S.person({ x: d.x, y: d.y, look: i + 1, shirt: '#e11d63', pants: '#9f1239', hat: 'band', hatCol: '#ffffff', pose: Math.hypot(d.x - me.x, d.y - me.y) < 90 ? 'push' : '', mad: true, size: 1.05, name: onlineRole !== 'none' && i === 0 ? (onlineRole === 'guest' ? 'YOU' : onlinePeer) : '' }, d));
            if (invuln <= 0 || Math.floor(invuln * 14) % 2 === 0) { S.person({ x: me.x, y: me.y, me: onlineRole !== 'guest', shirt: '#0f9d76', pants: '#0b7a5c', shoes: '#f8fafc', size: 1.05, lean: dashT > 0 ? 0.4 : 0 }, canvas); if (dashT > 0) S.add(me.x, me.y + 4, 10, () => { for (let i = 0; i < 4; i++) S.ball(me.x + (Math.random() - 0.5) * 22, me.y + 14 + i * 6, 6, 6 - i, '#ffe2b0', 0.7); }); }
            S.end(); for (const p of popups) S.words(p.text, p.x, p.y, 60, 16, p.color);
            ctx.fillStyle = 'rgba(10,18,38,0.88)'; ctx.fillRect(0, 0, W, 46); ctx.fillStyle = gateCleared ? '#4ade80' : '#fde047'; ctx.font = '900 17px DynaPuff, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(gateCleared ? '🏆 STEP INTO THE TOP VICTORY CIRCLE!' : '1️⃣ BREAK THROUGH THE GLOWING NECK GATE!', W / 2, 30);
            ctx.fillStyle = dashCd <= 0 ? '#0284c7' : '#334155'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(W - 156, H - 56, 138, 42, 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.font = '900 14px Outfit, sans-serif'; ctx.fillText(dashCd <= 0 ? '⚡ JUKE DASH' : `⏳ ${dashCd.toFixed(1)}s`, W - 87, H - 30);
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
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
            setupCourt(); updateHud();
            draw('🦑 SQUID GAME FINAL!', 'Drag or WASD through the Neck Gate • Dodge Defenders • Space for ⚡ JUKE DASH!', '#f43f5e');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startSquidfinalGame(); return; }
            if (paused) { togglePauseSquidfinal(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.x > W - 162 && pt.y > H - 62) { doJukeDash(); return; }
            ptrTarget = S ? S.ground(pt) : pt;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (e.buttons > 0 || e.pointerType === 'touch') { const pt = getCanvasPoint(canvas, e); ptrTarget = S ? S.ground(pt) : pt; }
        });
        canvas.addEventListener('pointerup', () => { ptrTarget = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('squidfinal') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.l = true; ptrTarget = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.r = true; ptrTarget = null; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.u = true; ptrTarget = null; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.d = true; ptrTarget = null; }
            if (e.key === ' ') { e.preventDefault(); if (!active) startSquidfinalGame(); else doJukeDash(); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
        });

        global.startSquidfinalGame = startSquidfinalGame;
        global.togglePauseSquidfinal = togglePauseSquidfinal;
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('squidfinal', {
                title: '🦑 Squid Game Final',
                desc: 'Online 2-Player Ojingeo Court! Host = 🟢 Attacker vs Joiner = 🔴 Defender (replace the robot defender)!',
                allowSolo: true,
                allowLocal2P: false,
                soloLabel: '🤖 1P vs AI Defenders',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlinePeer = ctxInfo.peerName || 'Friend';
                    onlineWinner = 0; guestMove = { ix: 0, iy: 0 };
                    startSquidfinalGame();
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onSolo() { onlineRole = 'none'; startSquidfinalGame(); },
                packHostState() {
                    return {
                        m: [Math.round(me.x), Math.round(me.y), gateCleared ? 1 : 0, dashT > 0 ? 1 : 0],
                        df: defenders.map(d => [Math.round(d.x), Math.round(d.y)]),
                        lv: lives, rd: round, sc: score,
                        over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.m)) { me.x = st.m[0]; me.y = st.m[1]; gateCleared = st.m[2] !== 0; dashT = st.m[3] ? 0.15 : 0; }
                    if (Array.isArray(st.df)) {
                        while (defenders.length < st.df.length) defenders.push({ x: W / 2, y: 180, spd: 215 });
                        for (let i = 0; i < st.df.length; i++) { defenders[i].x = st.df[i][0]; defenders[i].y = st.df[i][1]; }
                    }
                    if (typeof st.lv === 'number') lives = st.lv;
                    if (typeof st.rd === 'number') round = st.rd;
                    if (typeof st.sc === 'number') score = st.sc;
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (st.win === 2) { safeCoins(20, 'Online Squid Defender Win!', 'squidfinal', false); safeConfetti(28); safeSfx('fanfare'); }
                        draw(st.win === 2 ? '🛡️ YOU (DEFENDER) WIN!' : `🏆 ${onlinePeer} (ATTACKER) WINS!`, againText('squidfinal'), st.win === 2 ? '#fb7185' : '#4ade80');
                    }
                },
                packGuestInput() {
                    let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
                    let iy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
                    if (!ix && !iy && ptrTarget && defenders[0]) {
                        const dx = ptrTarget.x - defenders[0].x, dy = ptrTarget.y - defenders[0].y, d = Math.hypot(dx, dy);
                        if (d > 8) { ix = dx / d; iy = dy / d; }
                    } else if (ix || iy) { const m = Math.hypot(ix, iy); ix /= m; iy /= m; }
                    return { ix: Number(ix.toFixed(2)), iy: Number(iy.toFixed(2)) };
                },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    guestMove.ix = Number(inp.ix) || 0;
                    guestMove.iy = Number(inp.iy) || 0;
                }
            });
        }
        registerGame('squidfinal', {
            start: startSquidfinalGame, togglePause: togglePauseSquidfinal,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 47: 🎠 MINGLE CAROUSEL (SEASON 2 SPINNING ROOM-GROUP SURVIVAL!)
    // Dance on the neon carousel, read the flashed Group Number & fill a room!
    // =========================================================================
    (function initMingleGame() {
        const canvas = document.getElementById('canvas-mingle');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_mingle_best';
        const CX = W / 2, CY = H / 2 + 16;
        const ROOM_R = 178, ROOM_COUNT = 8;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, lives = 3;
        let phase = 'spin'; // 'spin' | 'rush' | 'result'
        let phaseT = 3.0, spinAngle = 0, targetGroup = 3;
        let me = { x: CX, y: CY, room: -1 };
        let npcs = [], rooms = [], popups = [];
        let ptrTarget = null, keys = { l: false, r: false, u: false, d: false };
        let onlineRole = 'none', onlineSlot = 0, onlineRoster = [], onlineWinnerSlot = -1, onlineWinnerName = '';
        let guestInputs = Object.create(null), guestBuddySeq = 0, hostLastBuddySeq = Object.create(null);
        let humanLives = Object.create(null);

        function updateHud() {
            setElText('mingle-score', score);
            setElText('mingle-round', round);
            setElText('mingle-lives', lives > 0 ? '❤️'.repeat(lives) : '💀');
            setElText('mingle-best', best);
        }

        function initRooms() {
            rooms = [];
            const cols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];
            for (let i = 0; i < ROOM_COUNT; i++) {
                const a = (i / ROOM_COUNT) * Math.PI * 2 - Math.PI / 2;
                rooms.push({ id: i, x: CX + Math.cos(a) * ROOM_R, y: CY + Math.sin(a) * ROOM_R, col: cols[i], count: 0 });
            }
        }

        function setupSpin() {
            initRooms();
            phase = 'spin'; phaseT = 2.6;
            me = { x: CX, y: CY + 40, room: -1 };
            npcs = [];
            const humanCols = ['#f43f5e', '#4ade80', '#c084fc'];
            for (let i = 0; i < 14; i++) {
                const a = (i / 14) * Math.PI * 2;
                const rosterEntry = (onlineRole !== 'none' && i < 3) ? onlineRoster.find(r => r.slot === i + 1) : null;
                npcs.push({
                    x: CX + Math.cos(a) * (35 + (i % 3) * 24),
                    y: CY + Math.sin(a) * (35 + (i % 3) * 24),
                    angle: a, dist: 36 + (i % 3) * 22,
                    goalRoom: -1, room: -1,
                    humanSlot: rosterEntry ? rosterEntry.slot : 0,
                    name: rosterEntry ? rosterEntry.name : '',
                    alive: rosterEntry ? ((humanLives[rosterEntry.slot] ?? 3) > 0) : true,
                    col: rosterEntry ? humanCols[i % humanCols.length] : ['#38bdf8', '#facc15', '#4ade80', '#f472b6', '#a855f7'][i % 5]
                });
            }
        }

        function callBuddyToRoomFor(actorX, actorY, actorRoom) {
            if (!active || paused || phase !== 'rush' || actorRoom < 0) return;
            let bestNpc = null, bestD = 9999;
            for (const n of npcs) {
                if (n.humanSlot > 0 || n.goalRoom === actorRoom) continue;
                const d = Math.hypot(n.x - actorX, n.y - actorY);
                if (d < bestD) { bestD = d; bestNpc = n; }
            }
            if (bestNpc) {
                bestNpc.goalRoom = actorRoom;
                safeSfx('score');
                popups.push({ x: actorX, y: actorY - 26, text: '📣 CALLED BUDDY!', color: '#fde047', life: 34 });
            }
        }

        function callBuddyToMyRoom() {
            if (onlineRole === 'guest') {
                guestBuddySeq++;
                if (global.CubeJoin) global.CubeJoin.pushNow('mingle');
                return;
            }
            callBuddyToRoomFor(me.x, me.y, me.room);
        }

        function startMingleGame() {
            if (playAgain('mingle')) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('mingle');
            active = true; paused = false;
            score = 0; round = 1; lives = 3; ptrTarget = null; popups = [];
            setupSpin();
            const pBtn = document.getElementById('btn-mingle-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseMingle() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-mingle-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ MINGLE PAUSED', 'Press P or Resume to spin again!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (onlineRole === 'guest') {
                updateHud();
                return;
            }
            phaseT -= dt;
            if (phase === 'spin') {
                spinAngle += 1.6 * dt;
                for (const n of npcs) {
                    n.angle += 1.6 * dt;
                    n.x = CX + Math.cos(n.angle) * n.dist;
                    n.y = CY + Math.sin(n.angle) * n.dist;
                }
                const ma = Math.atan2(me.y - CY, me.x - CX) + 1.4 * dt;
                const md = Math.min(72, Math.hypot(me.x - CX, me.y - CY));
                me.x = CX + Math.cos(ma) * md;
                me.y = CY + Math.sin(ma) * md;
                if (phaseT <= 0) {
                    phase = 'rush';
                    targetGroup = [2, 3, 4, 5][Math.floor(Math.random() * 4)];
                    phaseT = Math.max(5.5, 8.2 - (round - 1) * 0.3);
                    // Distribute NPCs across rooms so at least several rooms have exact or near-exact openings!
                    const picks = [0, 1, 2, 3, 4, 5, 6, 7];
                    for (let i = 0; i < npcs.length; i++) {
                        npcs[i].goalRoom = picks[Math.floor(i / Math.max(1, targetGroup - 1)) % picks.length];
                    }
                    safeSfx('warning');
                    popups.push({ x: CX, y: 108, text: `📣 GROUPS OF ${targetGroup}!! RUN TO A ROOM!`, color: '#fde047', life: 60 });
                }
            } else if (phase === 'rush') {
                let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
                let iy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
                if (ix === 0 && iy === 0 && ptrTarget) {
                    const dx = ptrTarget.x - me.x, dy = ptrTarget.y - me.y, d = Math.hypot(dx, dy);
                    if (d > 8) { ix = dx / d; iy = dy / d; }
                } else if (ix !== 0 || iy !== 0) {
                    const m = Math.hypot(ix, iy); ix /= m; iy /= m;
                }
                me.x = Math.max(40, Math.min(W - 40, me.x + ix * 245 * dt));
                me.y = Math.max(72, Math.min(H - 36, me.y + iy * 245 * dt));

                for (const rm of rooms) rm.count = 0;
                me.room = -1;
                for (const rm of rooms) {
                    if (Math.hypot(me.x - rm.x, me.y - rm.y) < 42) { me.room = rm.id; rm.count++; break; }
                }
                for (const n of npcs) {
                    if (n.humanSlot > 0 && onlineRole === 'host') {
                        if (!n.alive) { n.room = -1; continue; }
                        const gi = guestInputs[n.humanSlot] || { ix: 0, iy: 0 };
                        n.x = Math.max(40, Math.min(W - 40, n.x + (Number(gi.ix) || 0) * 245 * dt));
                        n.y = Math.max(72, Math.min(H - 36, n.y + (Number(gi.iy) || 0) * 245 * dt));
                        n.room = -1;
                        for (const rm of rooms) {
                            if (Math.hypot(n.x - rm.x, n.y - rm.y) < 42) { n.room = rm.id; rm.count++; break; }
                        }
                        continue;
                    }
                    const rm = rooms[n.goalRoom];
                    const dx = rm.x - n.x, dy = rm.y - n.y, d = Math.hypot(dx, dy) || 1;
                    if (d > 14) { n.x += (dx / d) * 145 * dt; n.y += (dy / d) * 145 * dt; }
                    n.room = (d < 42) ? rm.id : -1;
                    if (n.room >= 0) rooms[n.room].count++;
                }

                if (phaseT <= 0) {
                    if (onlineRole === 'host') {
                        const myOk = me.room >= 0 && rooms[me.room].count === targetGroup;
                        if (lives > 0 && !myOk) lives--;
                        humanLives[0] = lives;
                        for (const n of npcs) {
                            if (n.humanSlot > 0 && n.alive) {
                                const ok = n.room >= 0 && rooms[n.room].count === targetGroup;
                                if (!ok) humanLives[n.humanSlot] = Math.max(0, (humanLives[n.humanSlot] ?? 3) - 1);
                                n.alive = humanLives[n.humanSlot] > 0;
                            }
                        }
                        const aliveH = [];
                        if (lives > 0) aliveH.push({ slot: 0, name: (onlineRoster.find(r => r.slot === 0) || {}).name || 'Host' });
                        for (const n of npcs) if (n.humanSlot > 0 && n.alive) aliveH.push({ slot: n.humanSlot, name: n.name });
                        if (aliveH.length <= 1) {
                            onlineWinnerSlot = aliveH.length === 1 ? aliveH[0].slot : 0;
                            onlineWinnerName = aliveH.length === 1 ? aliveH[0].name : 'Draw';
                            active = false;
                            if (raf) cancelAnimationFrame(raf);
                            if (onlineWinnerSlot === 0) { safeCoins(20, 'Online Mingle Win!', 'mingle', false); safeConfetti(28); safeSfx('fanfare'); }
                            else safeSfx('crash');
                            if (global.CubeJoin) global.CubeJoin.pushNow('mingle');
                            draw(onlineWinnerSlot === 0 ? '👑 YOU WON MINGLE!' : `👑 ${onlineWinnerName} WON MINGLE!`, againText('mingle'), onlineWinnerSlot === 0 ? '#4ade80' : '#c084fc');
                            return;
                        }
                        round++;
                        setupSpin();
                    } else {
                    const myCount = me.room >= 0 ? rooms[me.room].count : 0;
                    if (me.room >= 0 && myCount === targetGroup) {
                        const pts = 160 + round * 30;
                        score += pts;
                        const g = safeCoins(8, `Mingle Round ${round} Safe!`, 'mingle', false);
                        safeSfx('fanfare'); safeConfetti(22);
                        popups.push({ x: CX, y: CY, text: `🎉 EXACT GROUP OF ${targetGroup}! +${pts} (+${g || 8}💰)`, color: '#4ade80', life: 66 });
                        round++;
                        setupSpin();
                    } else {
                        lives--;
                        safeSfx('explosion');
                        popups.push({ x: CX, y: CY, text: me.room < 0 ? '❌ CAUGHT OUTSIDE! -1 ❤️' : `❌ HAD ${myCount}/${targetGroup}! -1 ❤️`, color: '#f87171', life: 60 });
                        if (lives <= 0) {
                            active = false;
                            if (raf) cancelAnimationFrame(raf);
                            best = saveBestScore(BEST_KEY, score, 'mingle-best');
                            const b = Math.floor(score / 45);
                            if (b > 0) safeCoins(b, 'Mingle Carousel!', 'mingle', false);
                            safeSfx('crash');
                            updateHud();
                            draw('🎠 DOORS LOCKED!', `Survived ${round - 1} Mingle Spins • Score: ${score}`, '#f87171');
                            return;
                        }
                        setupSpin();
                    }
                    }
                }
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 26 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'mingle-best');
            updateHud();
        }

        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.92, fit: [112, 34, W - 112, H - 2, 2, 74] }) : null;
        // A big circus tent: striped cloth, a floor with a star, rows of guests
        function tent() {
            S.sky('#3b1657', '#8b2f7a', 130); const n = 30, R = 560, cx = CX, cy = CY; for (let i = 0; i < n; i++) { const a = Math.PI + i / n * Math.PI, b = Math.PI + (i + 1) / n * Math.PI, p = (q, z) => [cx + Math.cos(q) * R, cy + Math.sin(q) * R * 0.66, z], f = i % 2 ? '#f6e7d0' : '#c81e4a'; S.face([p(a, 0), p(b, 0), p(b, 330), p(a, 330)], S.lit(f, 0.62 + 0.3 * Math.sin((i + 0.5) / n * Math.PI))); }
            S.face(S.flat(-900, -124, W + 900, H + 500, -1.2), '#3d2a63'); S.face(S.disc(cx, cy, -0.6, 300, 64), '#54398a'); S.band(cx, cy, 0, 288, 300, '#facc15', 1, 72); const l = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; l.push([[cx, cy, 0], [cx + Math.cos(a) * 286, cy + Math.sin(a) * 286, 0], [cx + Math.cos(a + 0.196) * 286, cy + Math.sin(a + 0.196) * 286, 0]]); } S.many(l, 'rgba(255,255,255,0.07)');
            for (let i = 0; i < 13; i++) { const x = cx - 420 + i * 70, z = 236 - Math.sin(i / 12 * Math.PI) * 38; S.ball(x, cy - 330, z, 8, ['#fde047', '#38bdf8', '#f472b6', '#4ade80'][i % 4]); } S.crowd(S.row(60, -46, W - 60, -46, 30, 17, 1.1).concat(S.row(80, -18, W - 80, -18, 12, 16, 1.1)), 5);
        }
        function hut(r) {
            const a0 = Math.atan2(CY - r.y, CX - r.x), exact = phase === 'rush' && r.count === targetGroup, over = phase === 'rush' && r.count > targetGroup, col = exact ? '#22c55e' : over ? '#ef4444' : r.col;
            for (let i = 0; i < 13; i++) { const a = a0 + 0.62 + i / 12 * (Math.PI * 2 - 1.24), x = r.x + Math.cos(a) * 42, y = r.y + Math.sin(a) * 42; S.add(x, y, 6, () => S.box(x, y, 0, 3.4, 10.6, 9, i % 2 ? r.col : S.lit(r.col, 1) && '#f8fafc', null, a)); }
            const px = r.x - Math.cos(a0) * 44, py = r.y - Math.sin(a0) * 44; S.add(px, py, 30, () => { S.pipe(px, py, 0, 2.6, 2.2, 46, '#e2e8f0', 8); S.box(px, py, 46, 19, 3, 11, col, (f, br, p) => { if (f === 2) S.face(S.patch(p, 0.06, 0.1, 0.94, 0.9), S.lit(col, 0.72)); }); S.words(phase === 'rush' ? `${r.count}/${targetGroup}` : `🚪${r.id + 1}`, px, py + 4, 57, 15, '#ffffff'); });
        }
        function draw(overlayTitle = '', overlaySub = '', accent = '#c084fc') {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            S.begin(); S.still('tent', tent); const t = S.clock;
            for (const r of rooms) { const on = phase === 'rush' && r.count === targetGroup; S.face(S.disc(r.x, r.y, 0.4, 40, 30), on ? '#4ade80' : S.lit(r.col, 0.85)); S.band(r.x, r.y, 0.6, 26, 30, 'rgba(255,255,255,0.45)', 1, 28); if (me.room === r.id) S.band(r.x, r.y, 0.8, 34, 39, '#fde047', 1, 30); hut(r); }
            // the carousel turns: a round stage with coloured fields, lamps, a mast and a star
            S.shadow(CX + 4, CY + 6, 0, 100, 0.4); S.pipe(CX, CY, 0, 98, 98, 7, '#f1c40f', 40); for (let i = 0; i < 12; i++) { const a = spinAngle + i / 12 * Math.PI * 2, l = [[CX, CY, 7.3]]; for (let k = 0; k <= 4; k++) { const b = a + k / 4 * Math.PI / 6; l.push([CX + Math.cos(b) * 93, CY + Math.sin(b) * 93, 7.3]); } S.face(l, ['#7e22ce', '#db2777', '#4f46e5'][i % 3]); } S.band(CX, CY, 7.6, 87, 93, '#fff2c2', 1, 40); for (let i = 0; i < 16; i++) { const a = spinAngle + i / 16 * Math.PI * 2; S.ball(CX + Math.cos(a) * 97, CY + Math.sin(a) * 97, 6, 3.6, (i + Math.floor(t * 4)) % 2 ? '#ffffff' : '#fde047'); }
            S.add(CX, CY, 30, () => { S.pipe(CX, CY, 7, 9, 6, 58, '#f8fafc', 12); for (let k = 0; k < 4; k++) S.band(CX, CY, 14 + k * 13, 7.6, 9.4, '#ef4444', 1, 14); if (phase === 'rush') { const hid = me.y < CY + 8 && me.y > CY - 90 && Math.abs(me.x - CX) < 40; ctx.globalAlpha = hid ? 0.45 : 1; S.ball(CX, CY, 84, 25, '#1e293b'); ctx.globalAlpha = 1; S.words(String(targetGroup), CX, CY + 20, 84, 38, '#fde047'); } else S.star(CX, CY, 82, 18, t * 2, '#fde047'); });
            const up = (x, y) => (Math.hypot(x - CX, y - CY) < 98 ? 7 : 0), cols = ['#1d9bd1', '#e0a910', '#22a35a', '#d9468f', '#8b46d8'];
            npcs.forEach((n, i) => { if (n.alive === false) return; const hu = n.humanSlot > 0, z = up(n.x, n.y), out = !hu && phase === 'rush' && n.room >= 0 ? 1 : 0; n.far = (n.far || 0) + (out - (n.far || 0)) * 0.08; S.person({ x: n.x + Math.cos(i * 2.4) * 19 * n.far, y: n.y + Math.sin(i * 2.4) * 19 * n.far, z, floor: z, look: i + 1, me: hu && n.humanSlot === onlineSlot, shirt: hu ? n.col : cols[i % 5], pants: '#0f766e', size: hu ? 0.86 : 0.68, name: hu ? (n.humanSlot === onlineSlot ? `${n.name} (YOU)` : n.name) : '', pose: phase === 'spin' && i % 4 === 0 ? 'cheer' : '' }, n); });
            if (lives > 0 || onlineRole === 'none') { const z = up(me.x, me.y); S.person({ x: me.x, y: me.y, z, floor: z, me: onlineRole !== 'guest', shirt: '#f97316', pants: '#1e3a8a', size: 0.88 }, canvas); S.add(me.x, me.y - 14, 0, () => S.band(me.x, me.y, z + 0.7, 15, 19, '#fde047', 1, 26), true); }
            S.end(); for (const p of popups) S.words(p.text, p.x, p.y, 70, 16, p.color);
            ctx.fillStyle = 'rgba(12,8,34,0.88)'; ctx.fillRect(0, 0, W, 46); ctx.fillStyle = phase === 'rush' ? '#fde047' : '#e9b8ff'; ctx.font = '900 19px DynaPuff, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(phase === 'spin' ? `🎠 SPINNING... GET READY! (Round ${round})` : `🚪 FORM GROUPS OF ${targetGroup}!  ⏱️ ${Math.max(0, phaseT).toFixed(1)}s`, W / 2, 31);
            if (phase === 'rush') { ctx.fillStyle = '#ea580c'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(W - 172, H - 52, 156, 38, 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.fillText('📣 CALL BUDDY (Space)', W - 94, H - 28); }
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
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
            setupSpin(); updateHud();
            draw('🎠 MINGLE CAROUSEL!', 'Wait for the Group Number • Sprint into a room with the EXACT count • Space calls a Buddy!', '#c084fc');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startMingleGame(); return; }
            if (paused) { togglePauseMingle(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (phase === 'rush' && pt.x > W - 178 && pt.y > H - 58) { callBuddyToMyRoom(); return; }
            ptrTarget = S ? S.ground(pt) : pt;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (e.buttons > 0 || e.pointerType === 'touch') { const pt = getCanvasPoint(canvas, e); ptrTarget = S ? S.ground(pt) : pt; }
        });
        canvas.addEventListener('pointerup', () => { ptrTarget = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('mingle') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.l = true; ptrTarget = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.r = true; ptrTarget = null; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.u = true; ptrTarget = null; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.d = true; ptrTarget = null; }
            if (e.key === ' ') { e.preventDefault(); if (!active) startMingleGame(); else callBuddyToMyRoom(); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
        });

        global.startMingleGame = startMingleGame;
        global.togglePauseMingle = togglePauseMingle;
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('mingle', {
                title: '🎠 Mingle Carousel',
                desc: 'Online 2P–4P + 14 NPCs! Spin on the same carousel with real friends and sprint into exact-number rooms!',
                allowSolo: true,
                allowLocal2P: false,
                allowMultiCount: true,
                soloLabel: '🤖 1P + 14 NPCs',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlineSlot = ctxInfo.mySlot || 0;
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    onlineWinnerSlot = -1; onlineWinnerName = '';
                    guestInputs = Object.create(null); hostLastBuddySeq = Object.create(null); guestBuddySeq = 0;
                    humanLives = { 0: 3, 1: 3, 2: 3, 3: 3 };
                    startMingleGame();
                },
                onStopMatch() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onPeerLeft(s) { if (onlineRole !== 'host') return; const n = npcs.find((q) => q.humanSlot === s); if (n) { n.humanSlot = 0; n.alive = true; n.name = ''; if (!rooms[n.goalRoom]) n.goalRoom = Math.floor(Math.random() * rooms.length); } humanLives[s] = 0; delete guestInputs[s]; }, // a robot takes the place
                onSolo() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; startMingleGame(); },
                packHostState() {
                    return {
                        ph: phase, pt: Number(phaseT.toFixed(2)), sa: Number(spinAngle.toFixed(2)), tg: targetGroup, rd: round,
                        me: [Math.round(me.x), Math.round(me.y), me.room, lives],
                        rc: rooms.map(r => r.count),
                        ns: npcs.map(n => [Math.round(n.x), Math.round(n.y), n.room, n.humanSlot || 0, n.alive === false ? 0 : 1, n.name || '']),
                        hl: humanLives,
                        over: !active && onlineWinnerSlot >= 0, win: onlineWinnerSlot, wn: onlineWinnerName
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (st.ph) phase = st.ph;
                    if (typeof st.pt === 'number') phaseT = st.pt;
                    if (typeof st.sa === 'number') spinAngle = st.sa;
                    if (typeof st.tg === 'number') targetGroup = st.tg;
                    if (typeof st.rd === 'number') round = st.rd;
                    if (Array.isArray(st.me)) { me.x = st.me[0]; me.y = st.me[1]; me.room = st.me[2]; }
                    if (st.hl && typeof st.hl[onlineSlot] === 'number') lives = st.hl[onlineSlot];
                    if (Array.isArray(st.rc)) for (let i = 0; i < Math.min(rooms.length, st.rc.length); i++) rooms[i].count = st.rc[i];
                    if (Array.isArray(st.ns)) {
                        for (let i = 0; i < Math.min(npcs.length, st.ns.length); i++) {
                            const row = st.ns[i];
                            npcs[i].x = row[0]; npcs[i].y = row[1]; npcs[i].room = row[2];
                            npcs[i].humanSlot = row[3] || 0; npcs[i].alive = row[4] !== 0;
                            if (row[5]) npcs[i].name = row[5];
                        }
                    }
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        const iWon = st.win === onlineSlot;
                        if (iWon) { safeCoins(20, 'Online Mingle Win!', 'mingle', false); safeConfetti(28); safeSfx('fanfare'); }
                        draw(iWon ? '👑 YOU WON MINGLE!' : `👑 ${st.wn || 'Host'} WON MINGLE!`, againText('mingle'), iWon ? '#4ade80' : '#c084fc');
                    }
                },
                packGuestInput() {
                    const myNpc = npcs.find(n => n.humanSlot === onlineSlot) || me;
                    let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
                    let iy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
                    if (!ix && !iy && ptrTarget) {
                        const dx = ptrTarget.x - myNpc.x, dy = ptrTarget.y - myNpc.y, d = Math.hypot(dx, dy);
                        if (d > 8) { ix = dx / d; iy = dy / d; }
                    } else if (ix || iy) { const m = Math.hypot(ix, iy); ix /= m; iy /= m; }
                    return { ix: Number(ix.toFixed(2)), iy: Number(iy.toFixed(2)), bSeq: guestBuddySeq };
                },
                applyGuestInput(inp, slot) {
                    if (!inp || onlineRole !== 'host') return;
                    const s = slot || 1;
                    guestInputs[s] = { ix: Number(inp.ix) || 0, iy: Number(inp.iy) || 0 };
                    if (inp.bSeq && inp.bSeq > (hostLastBuddySeq[s] || 0)) {
                        hostLastBuddySeq[s] = inp.bSeq;
                        const gn = npcs.find(n => n.humanSlot === s && n.alive);
                        if (gn) callBuddyToRoomFor(gn.x, gn.y, gn.room);
                    }
                }
            });
        }
        registerGame('mingle', {
            start: startMingleGame, togglePause: togglePauseMingle,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 48: 🎯 6-LEGGED PENTATHLON (SEASON 2 5-STAGE RELAY!)
    // Clear all 5 Korean mini-games before the relay timer runs out:
    // ① Ddakji • ② Flying Stone • ③ Gonggi • ④ Spinning Top • ⑤ Jegi!
    // =========================================================================
    (function initPentathlonGame() {
        const canvas = document.getElementById('canvas-pentathlon');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_pentathlon_best';
        const STAGES = ['🃏 1. DDAKJI', '🪨 2. FLYING STONE', '🎲 3. GONGGI', '🌀 4. SPINNING TOP', '🪶 5. JEGI KICKS'];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, stage = 0, timeLeft = 75;
        let bar = 0, barDir = 1, subProg = 0, jegiY = 120, jegiVy = 0, popups = [];

        function updateHud() {
            setElText('pentathlon-score', score);
            setElText('pentathlon-stage', `${stage + 1}/5`);
            setElText('pentathlon-round', round);
            setElText('pentathlon-best', best);
        }

        function resetStage(st) {
            stage = st; bar = 0.1; barDir = 1; subProg = 0;
            jegiY = 135; jegiVy = 0;
        }

        function startPentathlonGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('pentathlon');
            active = true; paused = false;
            score = 0; round = 1; timeLeft = 75; popups = [];
            resetStage(0);
            const pBtn = document.getElementById('btn-pentathlon-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePausePentathlon() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-pentathlon-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ PENTATHLON PAUSED', 'Press P or Resume to finish the 5-stage relay!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function advanceStage(label) {
            score += 90 + round * 15;
            safeSfx('score');
            popups.push({ x: W / 2, y: 155, text: label, color: '#4ade80', life: 48 });
            if (stage >= 4) {
                const bon = 240 + Math.floor(timeLeft * 4);
                score += bon;
                const g = safeCoins(15, `Pentathlon Relay Round ${round} Clear!`, 'pentathlon', false);
                safeSfx('fanfare'); safeConfetti(30);
                popups.push({ x: W / 2, y: 115, text: `🏆 ALL 5 CLEAR! +${bon} (+${g || 15}💰)`, color: '#fde047', life: 68 });
                round++;
                timeLeft = Math.max(48, 76 - (round - 1) * 5);
                resetStage(0);
            } else {
                resetStage(stage + 1);
            }
            updateHud();
        }

        function doAction() {
            if (!active || paused) return;
            if (stage === 0) {
                // Ddakji: hit sweet spot 0.36..0.64
                if (bar >= 0.34 && bar <= 0.66) advanceStage('🃏 DDAKJI FLIPPED! NEXT!');
                else { safeSfx('bonk'); popups.push({ x: W / 2, y: 210, text: 'Missed sweet spot — try again!', color: '#f87171', life: 32 }); }
            } else if (stage === 1) {
                // Flying Stone: hit crosshair 0.37..0.63
                if (bar >= 0.36 && bar <= 0.64) advanceStage('🪨 STONE KNOCKED DOWN! NEXT!');
                else { safeSfx('bonk'); popups.push({ x: W / 2, y: 210, text: 'Throw wider/closer!', color: '#f87171', life: 32 }); }
            } else if (stage === 2) {
                // Gonggi: catch 5 jacks in ring (bar 0.28..0.72)
                if (bar >= 0.28 && bar <= 0.72) {
                    subProg++; safeSfx('brick');
                    popups.push({ x: W / 2, y: 195, text: `🎲 CAUGHT ${subProg}/5!`, color: '#38bdf8', life: 28 });
                    if (subProg >= 5) advanceStage('🎲 GONGGI 5/5 PERFECT! NEXT!');
                } else {
                    safeSfx('bonk'); popups.push({ x: W / 2, y: 210, text: 'Dropped jack! Catch in green!', color: '#f87171', life: 28 });
                }
            } else if (stage === 3) {
                // Spinning Top: mash rapid taps to wind to 100%!
                subProg = Math.min(100, subProg + 14);
                safeSfx('brick');
                if (subProg >= 100) advanceStage('🌀 TOP SPINNING STRONG! FINAL STAGE!');
            } else if (stage === 4) {
                // Jegi: kick when shuttlecock is in lower kick zone (y 220..340)
                if (jegiY >= 210 && jegiY <= 355) {
                    subProg++; jegiVy = -370; safeSfx('jump');
                    popups.push({ x: W / 2, y: 210, text: `🪶 KICK ${subProg}/5!`, color: '#fde047', life: 28 });
                    if (subProg >= 5) advanceStage('🪶 5 JEGI KICKS! RELAY WON!');
                } else {
                    safeSfx('bonk');
                }
            }
        }

        function update(dt) {
            timeLeft -= dt;
            if (timeLeft <= 0) {
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, 'pentathlon-best');
                const b = Math.floor(score / 45);
                if (b > 0) safeCoins(b, '6-Legged Pentathlon!', 'pentathlon', false);
                safeSfx('crash');
                updateHud();
                draw('⏱️ RELAY TIME UP!', `Reached ${STAGES[stage]} (Round ${round}) • Score: ${score}`, '#f87171');
                return;
            }
            const spd = 1.45 + round * 0.16 + stage * 0.12;
            bar += barDir * spd * dt;
            if (bar >= 1) { bar = 1; barDir = -1; }
            if (bar <= 0) { bar = 0; barDir = 1; }

            if (stage === 3) {
                subProg = Math.max(0, subProg - 22 * dt);
            } else if (stage === 4) {
                jegiVy += 560 * dt;
                jegiY += jegiVy * dt;
                if (jegiY > 365) {
                    jegiY = 140; jegiVy = 0; subProg = Math.max(0, subProg - 1);
                    safeSfx('bonk');
                    popups.push({ x: W / 2, y: 260, text: 'Oops! Dropped Jegi!', color: '#f87171', life: 30 });
                }
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 28 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'pentathlon-best');
            updateHud();
        }

        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.30, x: W / 2, y: 0, z: 60, dist: 330, F: 560, cy: 222 }) : null;
        // The sports ground: a rainbow running track, grass, stands full of guests and flags
        function arena() {
            S.sky('#3f9ae6', '#dff3ff', 170); const x = W / 2; S.face(S.flat(-1500, -900, W + 1500, 400, -1), '#5fb050'); ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'].forEach((c, i) => { S.face(S.flat(-1500, -150 + i * 44, W + 1500, -110 + i * 44, 0), c); }); const l = []; for (let i = 0; i < 7; i++) l.push(S.flat(-1500, -154 + i * 44, W + 1500, -150 + i * 44, 0.2)); S.many(l, '#ffffff'); S.specks(-300, -150, W + 300, 114, 500, ['rgba(0,0,0,0.10)', 'rgba(255,255,255,0.12)'], 4, 4);
            for (let r = 0; r < 5; r++) { const y = -300 - r * 34, z = r * 24; S.box(x, y, z, 640, 17, 12, r % 2 ? '#aab4c4' : '#c5cedb'); } const list = []; for (let r = 4; r >= 0; r--) list.push(...S.row(x - 560, -300 - r * 34, x + 560, -300 - r * 34, 24 + r * 24, 32, 1.25)); S.crowd(list, 9); S.box(x, -276, 0, 640, 3, 17, '#1d4ed8', (f, br, p) => { if (f === 2) for (let i = 0; i < 16; i++) S.face(S.patch(p, i / 16 + 0.01, 0.2, i / 16 + 0.05, 0.8), S.CUBE[i % 6]); });
            for (let i = 0; i < 9; i++) { const q = x - 480 + i * 120; S.pipe(q, -480, 120, 2, 2, 90, '#f8fafc', 6); S.face([[q, -479, 208], [q + 44, -479, 198], [q, -479, 184]], S.CUBE[i % 6]); }
        }
        function draw(overlayTitle = '', overlaySub = '', accent = '#facc15') {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            S.begin(); S.still('arena', arena); const t = S.clock, x = W / 2, tile = (X, Y, Z, a, tilt, c) => { const f = S.frame(X, Y, Z, a, tilt); f.put(0, 0, 0, 17, 17, 3, c, (n, br, p) => { if (n === 4) { S.many([[p[0], p[1], [0, 1, 2].map((k) => (p[0][k] + p[2][k]) / 2)]], 'rgba(255,255,255,0.28)'); S.many([[p[2], p[3], [0, 1, 2].map((k) => (p[0][k] + p[2][k]) / 2)]], 'rgba(0,0,0,0.18)'); } }); f.draw(); };
            const hero = (X, o) => S.person({ x: X, y: 0, me: true, shirt: '#f97316', pants: '#1e3a8a', shoes: '#f8fafc', size: 1.5, ...o }, canvas);
            for (const [q, i] of [[-250, 1], [-190, 2], [190, 3], [250, 4]]) S.person({ x: x + q, y: -96, look: i, shirt: '#0f9d76', pants: '#0b7a5c', size: 1.3, pose: Math.sin(t * 0.9 + i * 2) > 0.2 ? 'cheer' : '', face: Math.PI / 2 }, stage + ':' + i in mates ? mates[stage + ':' + i] : (mates[stage + ':' + i] = {}));
            if (stage === 0) { hero(x - 62, { face: 0.35, pose: 'swing', swing: Math.sin(bar * Math.PI) }); S.add(x + 40, 20, 4, () => { S.shadow(x + 40, 20, 0.3, 26, 0.35); tile(x + 40, 20, 4, 0.3, 0, '#ef4444'); }); const z = 58 + Math.sin(bar * Math.PI) * 38; S.add(x - 16, 14, z, () => tile(x - 16 + bar * 26, 14, z, 0.4, 0.5, '#2563eb')); }
            else if (stage === 1) { hero(x - 150, { face: 0, pose: 'throw' }); S.add(x - 128, 4, 78, () => S.ball(x - 128, 4, 80, 9, '#8d99ae')); S.add(x + 110, 0, 20, () => { S.shadow(x + 110, 0, 0.3, 24, 0.35); S.box(x + 110, 0, 0, 13, 10, 24, '#8d99ae', (f, br, p) => { if (f === 2) { S.face(S.patch(p, 0.15, 0.2, 0.85, 0.8), S.lit('#ffffff', br)); S.face(S.patch(p, 0.3, 0.35, 0.7, 0.65), S.lit('#ef4444', br)); } }); }); const cx = x + 110 + (bar - 0.5) * 230, hit = bar >= 0.36 && bar <= 0.64, p = S.spot(cx, 12, 25); if (p) S.add(cx, 60, 25, () => { ctx.strokeStyle = hit ? '#22c55e' : '#111827'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2); ctx.moveTo(p.x - 32, p.y); ctx.lineTo(p.x + 32, p.y); ctx.moveTo(p.x, p.y - 32); ctx.lineTo(p.x, p.y + 32); ctx.stroke(); }); }
            else if (stage === 2) { hero(x - 20, { pose: 'hold', face: Math.PI / 2 }); for (let i = 0; i < 5; i++) { const got = i < subProg, up = i === subProg ? Math.sin(bar * Math.PI) * 74 : 0, X = got ? x - 32 + i * 6 : x + 38 + (i - subProg) * 26, Y = got ? 26 : 22, Z = got ? 52 + (i % 2) * 5 : 6 + up; S.add(X, Y + 2, Z, () => { S.shadow(X, Y, 0.3, 8, 0.3); S.ball(X, Y, Z, 8, S.CUBE[i]); }); } }
            else if (stage === 3) { hero(x - 96, { face: 0.1, pose: 'swing', swing: Math.abs(Math.sin(t * 7)) * subProg / 100 }); const X = x + 34, wob = (1 - subProg / 100) * 0.34, a = t * (3 + subProg * 0.3), lx = Math.cos(t * 3) * wob, ly = Math.sin(t * 3) * wob, ring = (z, r) => { const l = []; for (let i = 0; i < 20; i++) { const b = i / 20 * Math.PI * 2; l.push([X + lx * z + Math.cos(b) * r, 14 + ly * z + Math.sin(b) * r, z]); } return l; }; S.add(X, 14, 20, () => { S.shadow(X, 14, 0.3, 34, 0.35); for (let k = 0; k < 9; k++) S.face(ring(2 + k * 4.4, 3 + k * 4.1), S.lit('#b9763a', 0.7 + k * 0.03)); const top = ring(43, 37); S.face(top, '#e0a45c', '#7a4a1e', 1.4); for (let i = 0; i < 6; i++) { const l = [[X + lx * 44, 14 + ly * 44, 44]]; for (let k = 0; k <= 3; k++) { const b = a + i * 1.047 + k * 0.26; l.push([X + lx * 44 + Math.cos(b) * 32, 14 + ly * 44 + Math.sin(b) * 32, 44]); } S.face(l, S.CUBE[i]); } S.pipe(X + lx * 46, 14 + ly * 46, 44, 4, 3, 14, '#7a4a1e', 8); if (subProg > 40) S.band(X, 14, 8, 44, 47, `rgba(255,255,255,${subProg / 160})`, 1, 36); }); }
            else { const q = S.spot(x, 6, 0), z = Math.max(8, (q.y - jegiY) / (q.s * Math.cos(S.cam.pitch))); hero(x - 34, { face: 0.7, pose: 'balance' }); S.add(x, 8, z, () => { S.shadow(x, 6, 0.3, 14, 0.35); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + t * 4; S.face([[x, 6, z + 2], [x + Math.cos(a) * 12, 6 + Math.sin(a) * 12, z + 34], [x + Math.cos(a + 0.5) * 13, 6 + Math.sin(a + 0.5) * 13, z + 32]], S.CUBE[i % 6]); } S.pipe(x, 6, z - 5, 9, 9, 5, '#facc15', 12); S.pipe(x, 6, z, 5, 4, 4, '#94a3b8', 10); }); }
            S.end(); const pill = (x0, y, w, h, c, r = 12) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x0, y, w, h, r); ctx.fill(); }; ctx.textBaseline = 'alphabetic';
            if (stage === 4) { ctx.fillStyle = 'rgba(34,197,94,0.20)'; ctx.strokeStyle = '#16a34a'; ctx.lineWidth = 3; ctx.setLineDash([9, 7]); ctx.beginPath(); ctx.roundRect(W / 2 - 58, 212, 116, 140, 16); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); }
            ctx.fillStyle = 'rgba(10,18,38,0.90)'; ctx.fillRect(0, 0, W, 62); ctx.textAlign = 'center'; for (let i = 0; i < 5; i++) { const bx = 18 + i * 116; pill(bx, 13, 108, 36, i < stage ? '#16a34a' : i === stage ? '#eab308' : '#1e293b', 10); ctx.fillStyle = i === stage ? '#0f172a' : '#ffffff'; ctx.font = '900 12px Outfit, sans-serif'; ctx.fillText(['1.Ddakji', '2.Stone', '3.Gonggi', '4.Top', '5.Jegi'][i], bx + 54, 36); }
            ctx.fillStyle = timeLeft < 12 ? '#f87171' : '#fde047'; ctx.font = '900 20px Outfit, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`⏱️ ${Math.max(0, timeLeft).toFixed(1)}s`, W - 16, 39);
            const desc = ['Tap/Space inside the GREEN ZONE to flip the tile!', 'Tap/Space when the crosshair hits the STONE!', `Catch 5 Gonggi stones in the green zone! (${subProg}/5)`, 'MASH TAP / SPACE fast to wind the Spinning Top to 100%!', `Tap/Space when the Jegi enters the GREEN KICK ZONE! (${subProg}/5 kicks)`][stage]; pill(W / 2 - 262, 68, 524, 50, 'rgba(10,18,38,0.72)', 14); ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = '900 19px DynaPuff, sans-serif'; ctx.fillText(STAGES[stage], W / 2, 90); ctx.fillStyle = '#dbe7f6'; ctx.font = '700 13px Outfit, sans-serif'; ctx.fillText(desc, W / 2, 109);
            if (stage <= 2) { const lo = [0.34, 0.36, 0.28][stage], hi = [0.66, 0.64, 0.72][stage]; pill(106, 346, 508, 30, '#0f172a', 15); ctx.fillStyle = '#22c55e'; ctx.fillRect(110 + 484 * lo + 8, 350, 484 * (hi - lo), 22); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(110 + 484 * lo + 8, 350, 484 * (hi - lo), 8); pill(110 + bar * 484, 342, 16, 38, '#fde047', 6); }
            else if (stage === 3) { pill(126, 346, 468, 30, '#0f172a', 15); if (subProg > 2) pill(130, 350, 4.6 * subProg, 22, '#38bdf8', 11); ctx.fillStyle = '#ffffff'; ctx.font = '900 15px Outfit, sans-serif'; ctx.fillText(`${Math.floor(subProg)}% SPIN`, W / 2, 366); }
            ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 3; pill(W / 2 - 170, H - 72, 340, 54, '#db2777', 16); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.font = '900 22px DynaPuff, sans-serif'; ctx.fillText('⚡ TAP / SPACE ACTION!', W / 2, H - 38);
            ctx.font = '900 16px Outfit, sans-serif'; for (const pp of popups) { ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(pp.text, pp.x, pp.y); ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y); }
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
        }
        const mates = Object.create(null);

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
            resetStage(0); updateHud();
            draw('🎯 6-LEGGED PENTATHLON!', 'Beat all 5 Season-2 relay mini-games (Ddakji, Stone, Gonggi, Top, Jegi) before time runs out!', '#facc15');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startPentathlonGame(); return; }
            if (paused) { togglePausePentathlon(); return; }
            doAction();
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('pentathlon') || isTypingTarget(e)) return;
            if (e.key === ' ') {
                e.preventDefault();
                if (!active) startPentathlonGame(); else if (!e.repeat) doAction();
            }
        });

        global.startPentathlonGame = startPentathlonGame;
        global.togglePausePentathlon = togglePausePentathlon;
        registerGame('pentathlon', {
            start: startPentathlonGame, togglePause: togglePausePentathlon,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 49: 🃏 DDAKJI TILE FLIP (SUBWAY RECRUITER SLAM DUEL!)
    // Lock Angle + Slam Power in the Gold Zone to flip the Recruiter's Tile!
    // =========================================================================
    (function initDdakjiGame() {
        const canvas = document.getElementById('canvas-ddakji');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_ddakji_best';

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), streak = 0, lives = 3;
        let step = 'aim'; // 'aim' | 'power' | 'anim'
        let aimVal = 0.5, aimDir = 1, powVal = 0.5, powDir = 1;
        let animT = 0, flipped = false, tileFlipAngle = 0, slamY = 120, popups = [];

        function updateHud() {
            setElText('ddakji-score', score);
            setElText('ddakji-streak', streak);
            setElText('ddakji-lives', lives > 0 ? '❤️'.repeat(lives) : '💀');
            setElText('ddakji-best', best);
        }

        function resetSlam() {
            step = 'aim'; aimVal = 0.2; aimDir = 1; powVal = 0.1; powDir = 1;
            tileFlipAngle = 0; slamY = 120; flipped = false;
        }

        function startDdakjiGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('ddakji');
            active = true; paused = false;
            score = 0; streak = 0; lives = 3; popups = [];
            resetSlam();
            const pBtn = document.getElementById('btn-ddakji-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseDdakji() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-ddakji-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ DDAKJI PAUSED', 'Press P or Resume to keep flipping!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function lockStep() {
            if (!active || paused) return;
            if (step === 'aim') {
                step = 'power'; safeSfx('brick');
            } else if (step === 'power') {
                step = 'anim'; animT = 0.95; slamY = 120;
                const aimErr = Math.abs(aimVal - 0.5);
                const powErr = Math.abs(powVal - 0.5);
                const combined = aimErr + powErr;
                const threshold = Math.max(0.24, 0.42 - streak * 0.015);
                flipped = combined <= threshold;
                if (flipped) {
                    streak++;
                    const superFlip = combined < 0.14;
                    const pts = (superFlip ? 180 : 100) + streak * 25;
                    score += pts;
                    const g = safeCoins(superFlip ? 6 : 3, 'Ddakji Tile Flipped!', 'ddakji', true);
                    safeSfx('fanfare');
                    if (superFlip) safeConfetti(16);
                    popups.push({ x: W / 2, y: 200, text: superFlip ? `⚡ SUPER FLIP!! +${pts} (+${g || 6}💰)` : `🃏 FLIPPED! x${streak} +${pts}`, color: '#4ade80', life: 54 });
                } else {
                    lives--; streak = 0;
                    safeSfx('bonk');
                    popups.push({ x: W / 2, y: 200, text: '💨 DID NOT FLIP! -1 ❤️', color: '#f87171', life: 48 });
                }
                updateHud();
            }
        }

        function update(dt) {
            const spd = 1.35 + Math.min(1.4, streak * 0.14);
            if (step === 'aim') {
                aimVal += aimDir * spd * dt;
                if (aimVal >= 1) { aimVal = 1; aimDir = -1; }
                if (aimVal <= 0) { aimVal = 0; aimDir = 1; }
            } else if (step === 'power') {
                powVal += powDir * (spd * 1.25) * dt;
                if (powVal >= 1) { powVal = 1; powDir = -1; }
                if (powVal <= 0) { powVal = 0; powDir = 1; }
            } else if (step === 'anim') {
                animT -= dt;
                slamY = Math.min(280, slamY + 950 * dt);
                if (flipped && slamY >= 260) tileFlipAngle = Math.min(Math.PI, tileFlipAngle + 9.5 * dt);
                if (animT <= 0) {
                    if (lives <= 0) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        best = saveBestScore(BEST_KEY, score, 'ddakji-best');
                        const b = Math.floor(score / 45);
                        if (b > 0) safeCoins(b, 'Ddakji Subway Duel!', 'ddakji', false);
                        safeSfx('crash');
                        updateHud();
                        draw('🃏 RECRUITER WINS!', `Final Score: ${score} • Best: ${best}`, '#f87171');
                        return;
                    }
                    resetSlam();
                }
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 28 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'ddakji-best');
            updateHud();
        }

        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.40, x: W / 2, y: 0, z: 40, dist: 360, F: 620, cy: 232 }) : null;
        // The subway station: tiled walls with a sign, the rails, and the platform with its yellow line
        function station() {
            const x = W / 2; S.sky('#1d2433', '#2a3346', H); S.face([[-700, -330, -60], [W + 700, -330, -60], [W + 700, -330, 330], [-700, -330, 330]], '#e8e2d2'); const l = []; for (let i = 0; i < 60; i++) l.push([[-700 + i * 36, -329, -60], [-698.5 + i * 36, -329, -60], [-698.5 + i * 36, -329, 330], [-700 + i * 36, -329, 330]]); for (let k = 0; k < 16; k++) l.push([[-700, -329, -40 + k * 24], [W + 700, -329, -40 + k * 24], [W + 700, -329, -38.5 + k * 24], [-700, -329, -38.5 + k * 24]]); S.many(l, 'rgba(110,96,70,0.28)'); S.face([[-700, -328, 176], [W + 700, -328, 176], [W + 700, -328, 200], [-700, -328, 200]], '#1d4ed8');
            S.box(x, -326, 128, 128, 2, 20, '#1e3a8a', (f, br, p) => { if (f === 2) S.face(S.patch(p, 0.02, 0.1, 0.98, 0.9), '#f8fafc'); }); S.words('CUBE CITY', x, -322, 148, 21, '#1d4ed8'); for (const q of [-280, 280]) S.box(x + q, -326, 60, 46, 2, 38, '#374151', (f, br, p) => { if (f === 2) { S.face(S.patch(p, 0.05, 0.06, 0.95, 0.94), q < 0 ? '#fde68a' : '#bfdbfe'); for (let i = 0; i < 9; i++) S.face(S.patch(p, 0.32 + (i % 3) * 0.13, 0.28 + Math.floor(i / 3) * 0.17, 0.43 + (i % 3) * 0.13, 0.43 + Math.floor(i / 3) * 0.17), S.CUBE[(i * 5) % 6]); } });
            S.face(S.flat(-700, -330, W + 700, -150, -60), '#2b2723'); for (const y of [-280, -205]) { const t = []; for (let i = 0; i < 70; i++) t.push(S.flat(-700 + i * 30, y - 26, -688 + i * 30, y + 26, -58)); S.many(t, '#4a3a2c'); S.box(x, y - 14, -57, 900, 2, 3, '#b9c2cf'); S.box(x, y + 14, -57, 900, 2, 3, '#b9c2cf'); }
        }
        function platform() { const x = W / 2; S.box(x, 100, -60, 900, 250, 30, '#a9b0bc'); const a = [], b = []; for (let i = -9; i < 24; i++) for (let k = 0; k < 7; k++) ((i + k) % 2 ? a : b).push(S.flat(i * 48, -112 + k * 44, i * 48 + 48, -68 + k * 44, 0.3)); S.many(a, '#c3c9d3'); S.many(b, '#b3bac6'); S.face(S.flat(-700, -140, W + 700, -122, 0.5), '#facc15'); const d = []; for (let i = -40; i < 90; i++) d.push(S.disc(i * 14, -131, 0.8, 3.4, 8)); S.many(d, '#d9a406'); }
        function draw(overlayTitle = '', overlaySub = '', accent = '#3b82f6') {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            S.begin(); S.still('station', station); const t = S.clock, x = W / 2, run = (t * 0.085) % 1, tx = run < 0.28 ? -1900 + (1 - Math.pow(1 - run / 0.28, 3)) * (1900 + x) : run < 0.72 ? x : x + Math.pow((run - 0.72) / 0.28, 3) * 2600;
            // the train comes in, waits with open lamps and goes on
            for (let c = -1; c <= 1; c++) { const q = tx + c * 372; if (q < -520 || q > W + 520) continue; S.box(q, -205, -48, 182, 34, 82, '#dfe5ee', (f, br, p) => { if (f !== 2) return; S.face(S.patch(p, 0, 0.30, 1, 0.40), '#16a34a'); S.face(S.patch(p, 0, 0.43, 1, 0.47), '#facc15'); const w = [], d = [], m = []; for (let i = 0; i < 4; i++) { d.push(S.patch(p, 0.045 + i * 0.25, 0.24, 0.125 + i * 0.25, 0.86)); m.push(S.patch(p, 0.083 + i * 0.25, 0.24, 0.087 + i * 0.25, 0.86)); w.push(S.patch(p, 0.15 + i * 0.25, 0.54, 0.275 + i * 0.25 > 1 ? 0.99 : 0.275 + i * 0.25, 0.82)); } S.many(d, '#aab6c6'); S.many(w, '#ffefc0'); S.many(m, '#475569'); }); S.box(q, -205, 116, 176, 28, 4, '#aab6c6'); }
            platform(); for (const q of [-270, 270]) S.add(x + q, -84, 60, () => { S.box(x + q, -84, 0, 15, 15, 130, '#5a7ea8', (f, br, p) => { if (f < 4) S.face(S.patch(p, 0, 0, 1, 0.06), S.lit('#facc15', br)); }); });
            const X = x + (aimVal - 0.5) * 140, z = Math.max(4, (280 - slamY) * 0.60 + 4), hit = step === 'anim' && slamY >= 260, hop = hit && flipped ? Math.sin(tileFlipAngle) * 46 : 0, paper = (n, br, p) => { if (n < 4) return; const c = [0, 1, 2].map((k) => (p[0][k] + p[2][k]) / 2); S.many([[p[0], p[1], c]], 'rgba(255,255,255,0.30)'); S.many([[p[2], p[3], c]], 'rgba(0,0,0,0.20)'); S.many([[p[1], p[2], c]], 'rgba(0,0,0,0.08)'); };
            S.add(x, 12, 4, () => { S.shadow(x, 14, 0.4, 34 - hop * 0.2, 0.36); const f = S.frame(x, 12, 5 + hop, 0.12, 0, hit && flipped ? tileFlipAngle : 0); f.put(0, 0, 0, 30, 24, 4, ['#dc2626', '#dc2626', '#dc2626', '#dc2626', '#ef4444', '#facc15'], paper); f.draw(); });
            S.add(X, hit ? 34 : 18, z + 6, () => { S.shadow(X, 14, 0.5, 26, 0.18 + (1 - z / 110) * 0.2); const f = S.frame(hit ? X + 34 : X, hit ? 30 : 14, z, -0.1, hit ? 0 : 0.16); f.put(0, 0, 0, 25, 20, 4, '#2563eb', paper); f.draw(); }); if (hit && animT > 0.5) S.add(x, 40, 6, () => { for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 40 + (0.8 - animT) * 130; S.ball(x + Math.cos(a) * r, 16 + Math.sin(a) * r * 0.6, 6, 7, '#e9edf3', 0.7); } });
            S.person({ x: x - 158, y: -26, shirt: '#1f2937', pants: '#111827', cols: ['#334155', '#f8fafc', '#ef4444', '#94a3b8'], size: 1.42, face: 0.45, pose: hit && !flipped ? 'cheer' : '', name: 'RECRUITER' }, S); S.person({ x: x + 158, y: -26, me: true, shirt: '#0f9d76', pants: '#0b7a5c', shoes: '#f8fafc', size: 1.42, face: Math.PI - 0.45, pose: step === 'anim' ? (flipped && hit ? 'cheer' : 'punch') : step === 'power' ? 'throw' : 'hold' }, canvas);
            S.end(); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(10,18,38,0.88)'; ctx.fillRect(0, 0, W, 44); ctx.fillStyle = '#fde047'; ctx.font = '900 19px DynaPuff, sans-serif'; ctx.fillText(`🚇 SUBWAY DDAKJI DUEL • STREAK: ${streak} 🔥`, W / 2, 30);
            ctx.fillStyle = 'rgba(10,18,38,0.80)'; ctx.beginPath(); ctx.roundRect(56, 352, W - 112, 102, 16); ctx.fill();
            const drawMeter = (y, label, val, on) => { ctx.fillStyle = '#020617'; ctx.beginPath(); ctx.roundRect(140, y, 440, 24, 12); ctx.fill(); ctx.fillStyle = on ? '#22c55e' : '#334155'; ctx.fillRect(140 + 440 * 0.35, y + 2, 440 * 0.30, 20); if (on) { ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(140 + 440 * 0.35, y + 2, 440 * 0.30, 7); } ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.roundRect(140 + val * 428, y - 4, 12, 32, 5); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'right'; ctx.fillText(label, 130, y + 17); };
            drawMeter(364, '1. AIM', aimVal, step === 'aim'); drawMeter(402, '2. SLAM', powVal, step === 'power'); ctx.fillStyle = '#e2e8f0'; ctx.font = '800 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(step === 'aim' ? 'TAP / SPACE to Lock AIM!' : step === 'power' ? 'TAP / SPACE NOW to SLAM!' : 'WHAM!!', W / 2, H - 15);
            ctx.font = '900 17px Outfit, sans-serif'; for (const pp of popups) { ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(pp.text, pp.x, pp.y); ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y); }
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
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
            resetSlam(); updateHud();
            draw('🃏 DDAKJI TILE FLIP!', 'Tap/Space to lock AIM, then tap again in the GREEN ZONE to SLAM-FLIP the tile!', '#3b82f6');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startDdakjiGame(); return; }
            if (paused) { togglePauseDdakji(); return; }
            lockStep();
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('ddakji') || isTypingTarget(e)) return;
            if (e.key === ' ') { e.preventDefault(); if (!active) startDdakjiGame(); else if (!e.repeat) lockStep(); }
        });

        global.startDdakjiGame = startDdakjiGame;
        global.togglePauseDdakji = togglePauseDdakji;
        registerGame('ddakji', {
            start: startDdakjiGame, togglePause: togglePauseDdakji,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    Extra.initAll();
})(window);
