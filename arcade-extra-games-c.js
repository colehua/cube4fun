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
        drawOverlay, drawMiniCubie, registerGame
    } = Extra.helpers;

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

        function draw(overlayTitle = '', overlaySub = '', accent = '#f59e0b') {
            // Pink/Teal Squid Playground backdrop
            ctx.fillStyle = '#1e1b4b'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, 62);

            if (phase === 'pick') {
                ctx.fillStyle = '#fde047'; ctx.font = '900 22px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`🍯 ROUND ${round}: PICK YOUR DALGONA TIN!`, W / 2, 40);
                for (let i = 0; i < 4; i++) {
                    const bx = 66 + i * 158, by = 148, bw = 136, bh = 210;
                    ctx.fillStyle = '#334155'; ctx.strokeStyle = ['#4ade80', '#38bdf8', '#facc15', '#f472b6'][i]; ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18); ctx.fill(); ctx.stroke();
                    // Shiny silver tin lid
                    ctx.fillStyle = '#cbd5e1';
                    ctx.beginPath(); ctx.arc(bx + bw / 2, by + 84, 48, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#0f172a'; ctx.font = '900 38px sans-serif';
                    ctx.fillText(['⭕', '🔺', '⭐', '☂️'][i], bx + bw / 2, by + 97);
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 15px Outfit, sans-serif';
                    ctx.fillText(SHAPES[i].name.slice(2), bx + bw / 2, by + 162);
                    ctx.fillStyle = '#fde047'; ctx.font = '800 13px Outfit, sans-serif';
                    ctx.fillText(`+${SHAPES[i].pts} pts • +${SHAPES[i].coins}💰`, bx + bw / 2, by + 188);
                }
                ctx.fillStyle = '#cbd5e1'; ctx.font = '700 14px Outfit, sans-serif';
                ctx.fillText('Tap any tin (or press 1, 2, 3, 4) to open your Honeycomb Cookie!', W / 2, H - 42);
            } else {
                const sh = SHAPES[shapeIdx];
                const pct = nodes.length ? Math.round((carvedCount / nodes.length) * 100) : 0;
                ctx.fillStyle = '#fde047'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'left';
                ctx.fillText(`🍯 ${sh.name} • Carved: ${pct}% / 90%`, 18, 38);
                ctx.fillStyle = timeLeft < 10 ? '#f87171' : '#38bdf8'; ctx.textAlign = 'right';
                ctx.fillText(`⏱️ ${Math.max(0, timeLeft).toFixed(1)}s`, W - 18, 38);

                // Silver Tin & Golden Honeycomb Cookie
                ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 6;
                ctx.beginPath(); ctx.arc(CX, CY, 168, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                const grad = ctx.createRadialGradient(CX - 35, CY - 35, 18, CX, CY, 152);
                grad.addColorStop(0, '#fcd34d'); grad.addColorStop(0.7, '#d97706'); grad.addColorStop(1, '#92400e');
                ctx.fillStyle = grad; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.arc(CX, CY, 148, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

                // Groove outline
                ctx.strokeStyle = 'rgba(120, 53, 15, 0.72)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
                ctx.beginPath();
                nodes.forEach((n, i) => { if (i === 0) ctx.moveTo(n.x, n.y); else ctx.lineTo(n.x, n.y); });
                if (sh.id !== 'umbrella') ctx.closePath();
                ctx.stroke();

                // Glowing carved segments vs uncarved guide dots
                for (const n of nodes) {
                    ctx.fillStyle = n.done ? '#4ade80' : 'rgba(254, 240, 138, 0.75)';
                    ctx.beginPath(); ctx.arc(n.x, n.y, n.done ? 5.5 : 3.2, 0, Math.PI * 2); ctx.fill();
                }

                // Carving Needle
                ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.moveTo(needle.x, needle.y); ctx.lineTo(needle.x + 28, needle.y - 34); ctx.stroke();
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath(); ctx.arc(needle.x, needle.y, 5, 0, Math.PI * 2); ctx.fill();
            }

            for (const sp of sparks) { ctx.fillStyle = sp.col; ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4); }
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
    // GAME 43: 🪢 SQUID TUG OF WAR (SKY-TOWER TEAM PULL + LEAN-BACK SURGE!)
    // Rapidly tap/Space to yank the rope + trigger ⚡ LEAN-BACK SURGE at 100%!
    // =========================================================================
    (function initTugwarGame() {
        const canvas = document.getElementById('canvas-tugwar');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_tugwar_best';

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, wins = 0, p2Wins = 0;
        let ropePos = 0; // -100 (P1 WIN) .. +100 (P2 / RIVALS WIN)
        let pullVel = 0, surgeMeter = 0, surgeActive = 0, p2SurgeMeter = 0, p2SurgeActive = 0, shakeT = 0, animT = 0;
        let popups = [];
        let onlineRole = 'none', onlineWinner = 0, guestPulls = 0, guestSurgeSeq = 0, hostLastPulls = 0, hostLastSurgeSeq = 0;
        const is2P = () => onlineRole !== 'none' || Boolean(global.Cube2P && global.Cube2P.isEnabled('tugwar'));

        function updateHud() {
            setElText('tugwar-score', score);
            setElText('tugwar-round', is2P() ? '2P' : round);
            setElText('tugwar-wins', is2P() ? `${wins}-${p2Wins}` : wins);
            setElText('tugwar-best', best);
        }

        function doPull() {
            if (!active || paused) return;
            const boost = surgeActive > 0 ? 2.4 : 1.0;
            pullVel -= 26 * boost;
            surgeMeter = Math.min(100, surgeMeter + 7.5);
            shakeT = 0.08;
            safeSfx('brick');
        }

        function doPullP2() {
            if (!active || paused) return;
            const boost = p2SurgeActive > 0 ? 2.4 : 1.0;
            pullVel += 26 * boost;
            p2SurgeMeter = Math.min(100, p2SurgeMeter + 7.5);
            shakeT = 0.08;
            safeSfx('brick');
        }

        function triggerSurge() {
            if (!active || paused || surgeMeter < 100) return;
            surgeMeter = 0;
            surgeActive = 2.4;
            pullVel -= 65;
            safeSfx('turbo');
            popups.push({ x: W * 0.32, y: 155, text: is2P() ? '⚡ P1 SURGE! 2.4x!' : '⚡ LEAN-BACK SURGE! 2.4x PULL!', color: '#4ade80', life: 52 });
        }

        function triggerSurgeP2() {
            if (!active || paused || p2SurgeMeter < 100) return;
            p2SurgeMeter = 0;
            p2SurgeActive = 2.4;
            pullVel += 65;
            safeSfx('turbo');
            popups.push({ x: W * 0.68, y: 155, text: '⚡ P2 SURGE! 2.4x!', color: '#fb7185', life: 52 });
        }

        function startTugwarGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('tugwar');
            active = true; paused = false;
            score = 0; round = 1; wins = 0; p2Wins = 0;
            ropePos = 0; pullVel = 0; surgeMeter = 25; surgeActive = 0; p2SurgeMeter = 25; p2SurgeActive = 0; popups = [];
            const pBtn = document.getElementById('btn-tugwar-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseTugwar() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-tugwar-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ TUG OF WAR PAUSED', 'Press P or Resume to keep pulling!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            const twoP = is2P();
            animT += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            if (onlineRole === 'guest') {
                for (let i = popups.length - 1; i >= 0; i--) {
                    popups[i].y -= 30 * dt; popups[i].life -= dt * 60;
                    if (popups[i].life <= 0) popups.splice(i, 1);
                }
                return;
            }
            if (surgeActive > 0) surgeActive = Math.max(0, surgeActive - dt);
            if (p2SurgeActive > 0) p2SurgeActive = Math.max(0, p2SurgeActive - dt);

            if (!twoP) {
                // Rival team pulls in rhythmic waves (1P vs CPU)
                const rivalWave = 1 + 0.35 * Math.sin(animT * (2.6 + round * 0.3));
                const rivalForce = (46 + round * 11) * rivalWave;
                pullVel += rivalForce * dt;
            }
            pullVel *= Math.pow(0.92, dt * 60);
            ropePos += pullVel * dt;

            if (ropePos <= -100) {
                wins++;
                const pts = 180 + round * 40;
                score += pts;
                const g = safeCoins(10, twoP ? '2P Tug of War P1 Win!' : `Tug of War Round ${round} Win!`, 'tugwar', false);
                safeSfx('fanfare');
                safeConfetti(26);
                if (twoP) {
                    active = false;
                    onlineWinner = 1;
                    if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('tugwar');
                    if (raf) cancelAnimationFrame(raf);
                    if (score > best) best = saveBestScore(BEST_KEY, score, 'tugwar-best');
                    updateHud();
                    draw('🏆 PLAYER 1 WINS!', `Green Team yanked Red Team off! (${wins}-${p2Wins}) • Tap for rematch!`, '#4ade80');
                    return;
                }
                popups.push({ x: W / 2, y: 120, text: `🏆 TEAM VICTORY! +${pts} (+${g || 10}💰)`, color: '#4ade80', life: 60 });
                round++;
                ropePos = 0; pullVel = 0; surgeMeter = 25; surgeActive = 0;
            } else if (ropePos >= 100) {
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, 'tugwar-best');
                if (twoP) {
                    p2Wins++;
                    onlineWinner = 2;
                    if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('tugwar');
                    safeCoins(10, '2P Tug of War P2 Win!', 'tugwar', false);
                    safeSfx('fanfare');
                    safeConfetti(26);
                    updateHud();
                    draw('🏆 PLAYER 2 WINS!', `Red Team yanked Green Team off! (${wins}-${p2Wins}) • Tap for rematch!`, '#fb7185');
                } else {
                    const b = Math.floor(score / 45);
                    if (b > 0) safeCoins(b, 'Squid Tug of War!', 'tugwar', false);
                    safeSfx('crash');
                    updateHud();
                    draw('🪢 PULLED OVER THE LEDGE!', `Won ${wins} matches • Score: ${score}`, '#f87171');
                }
                return;
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 30 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'tugwar-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#f97316') {
            const twoP = is2P();
            ctx.save();
            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 4);
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#0f172a'); sky.addColorStop(0.65, '#1e293b'); sky.addColorStop(1, '#020617');
            ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

            ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
            ctx.fillRect(W / 2 - 72, 240, 144, H - 240);

            ctx.fillStyle = '#475569'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
            ctx.fillRect(0, 278, W / 2 - 72, H - 278); ctx.strokeRect(0, 278, W / 2 - 72, H - 278);
            ctx.fillRect(W / 2 + 72, 278, W / 2 - 72, H - 278); ctx.strokeRect(W / 2 + 72, 278, W / 2 - 72, H - 278);

            const offset = ropePos * 1.15;
            const ropeY = 248;
            ctx.strokeStyle = (surgeActive > 0 || p2SurgeActive > 0) ? '#fde047' : '#d97706'; ctx.lineWidth = 9;
            ctx.beginPath(); ctx.moveTo(40 + offset * 0.4, ropeY); ctx.lineTo(W - 40 + offset * 0.4, ropeY); ctx.stroke();

            const flagX = W / 2 + offset;
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.moveTo(flagX, ropeY + 4); ctx.lineTo(flagX - 12, ropeY + 34); ctx.lineTo(flagX + 12, ropeY + 34); ctx.closePath(); ctx.fill();

            const lean = surgeActive > 0 ? -0.35 : -0.14;
            for (let i = 0; i < 5; i++) {
                const px = 76 + i * 44 + offset * 0.48;
                drawMiniCubie(ctx, px, 252, 30, {
                    body: '#065f46', stickers: ['#10b981', '#ffffff', '#34d399', '#047857'],
                    stroke: surgeActive > 0 ? '#fde047' : '#4ade80', rot: lean, lookX: -2
                });
            }
            const lean2 = p2SurgeActive > 0 ? 0.35 : 0.16;
            for (let i = 0; i < 5; i++) {
                const px = W - 76 - i * 44 + offset * 0.48;
                drawMiniCubie(ctx, px, 252, 30, {
                    body: '#881337', stickers: ['#f43f5e', '#fb7185', '#0f172a', '#e11d48'],
                    stroke: p2SurgeActive > 0 ? '#fde047' : '#f87171', rot: lean2, lookX: 2
                });
            }

            // Top Power Tug Progress Bar
            ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(80, 24, W - 160, 24, 12); ctx.fill();
            const norm = Math.max(0, Math.min(1, (100 - ropePos) / 200));
            ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.roundRect(80, 24, (W - 160) * norm, 24, 12); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(twoP ? '⬅️ PLAYER 1 (A / Space)   |   PLAYER 2 (L / ➡️ / Enter) ➡️' : `⬅️ YOUR TEAM (Round ${round})  |  RIVALS ➡️`, W / 2, 41);

            if (twoP) {
                // Split 2P Bottom Controls: Left = P1 Pull + Surge, Right = P2 Pull + Surge
                ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#86efac'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(18, H - 86, 206, 62, 14); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 16px DynaPuff, sans-serif';
                ctx.fillText('💪 P1 PULL (A/Space)', 121, H - 49);

                const p1Ready = surgeMeter >= 100;
                ctx.fillStyle = p1Ready ? '#eab308' : '#334155'; ctx.strokeStyle = p1Ready ? '#fef08a' : '#64748b';
                ctx.beginPath(); ctx.roundRect(232, H - 86, 118, 62, 14); ctx.fill(); ctx.stroke();
                ctx.fillStyle = p1Ready ? '#0f172a' : '#cbd5e1'; ctx.font = '900 13px DynaPuff, sans-serif';
                ctx.fillText(surgeActive > 0 ? '⚡ SURGING!' : (p1Ready ? '⚡ P1 (E)' : `⚡ ${Math.floor(surgeMeter)}%`), 291, H - 50);

                const p2Ready = p2SurgeMeter >= 100;
                ctx.fillStyle = p2Ready ? '#eab308' : '#334155'; ctx.strokeStyle = p2Ready ? '#fef08a' : '#64748b';
                ctx.beginPath(); ctx.roundRect(370, H - 86, 118, 62, 14); ctx.fill(); ctx.stroke();
                ctx.fillStyle = p2Ready ? '#0f172a' : '#cbd5e1'; ctx.font = '900 13px DynaPuff, sans-serif';
                ctx.fillText(p2SurgeActive > 0 ? '⚡ SURGING!' : (p2Ready ? '⚡ P2 (/)' : `⚡ ${Math.floor(p2SurgeMeter)}%`), 429, H - 50);

                ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fda4af';
                ctx.beginPath(); ctx.roundRect(496, H - 86, 206, 62, 14); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 16px DynaPuff, sans-serif';
                ctx.fillText('💪 P2 PULL (L/➡️)', 599, H - 49);
            } else {
                ctx.fillStyle = '#0ea5e9'; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(42, H - 84, 340, 62, 16); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 22px DynaPuff, sans-serif';
                ctx.fillText('💪 TAP / SPACE TO PULL!', 212, H - 46);

                const ready = surgeMeter >= 100;
                ctx.fillStyle = ready ? '#eab308' : '#334155';
                ctx.strokeStyle = ready ? '#fef08a' : '#64748b'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(402, H - 84, 276, 62, 16); ctx.fill(); ctx.stroke();
                ctx.fillStyle = ready ? '#0f172a' : '#cbd5e1'; ctx.font = '900 18px DynaPuff, sans-serif';
                ctx.fillText(surgeActive > 0 ? `⚡ SURGING ${surgeActive.toFixed(1)}s!` : (ready ? '⚡ LEAN-BACK SURGE! (E)' : `⚡ SURGE: ${Math.floor(surgeMeter)}%`), 540, H - 47);
            }

            ctx.font = '900 17px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
            }
            ctx.restore();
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
            ropePos = 0; surgeMeter = 25; p2SurgeMeter = 25; updateHud();
            draw(
                is2P() ? '🪢 TUG OF WAR — 2 PLAYERS!' : '🪢 SQUID TUG OF WAR!',
                is2P() ? 'P1: Mash A/Space (Surge: E) vs P2: Mash L/➡️/Enter (Surge: /) • Or tap left/right!' : 'Tap fast or mash SPACE to pull • Trigger ⚡ LEAN-BACK SURGE (E/Shift) at 100%!',
                '#f97316'
            );
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) {
                if (onlineRole !== 'none' && global.CubeJoin) { global.CubeJoin.rematch(); return; }
                startTugwarGame(); return;
            }
            if (paused) { togglePauseTugwar(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (onlineRole === 'guest') {
                if (pt.y >= H - 90 && pt.x >= 368 && pt.x <= 490 && p2SurgeMeter >= 100) {
                    guestSurgeSeq++; safeSfx('turbo'); if (global.CubeJoin) global.CubeJoin.pushNow('tugwar'); return;
                }
                guestPulls++; shakeT = 0.06; safeSfx('brick'); if (global.CubeJoin) global.CubeJoin.pushNow('tugwar'); return;
            }
            if (onlineRole === 'host') {
                if (pt.y >= H - 90 && pt.x >= 230 && pt.x <= 352 && surgeMeter >= 100) { triggerSurge(); return; }
                doPull(); return;
            }
            if (is2P()) {
                if (pt.y >= H - 90 && pt.x >= 230 && pt.x <= 352 && surgeMeter >= 100) { triggerSurge(); return; }
                if (pt.y >= H - 90 && pt.x >= 368 && pt.x <= 490 && p2SurgeMeter >= 100) { triggerSurgeP2(); return; }
                if (pt.x < W / 2) doPull(); else doPullP2();
                return;
            }
            if (pt.x >= 400 && pt.y >= H - 90 && surgeMeter >= 100) { triggerSurge(); return; }
            doPull();
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('tugwar') || isTypingTarget(e)) return;
            const k = e.key.toLowerCase();
            if (onlineRole === 'guest') {
                if (k === 'e' || e.key === '/' || e.key === 'Shift') {
                    e.preventDefault();
                    if (p2SurgeMeter >= 100) { guestSurgeSeq++; safeSfx('turbo'); if (global.CubeJoin) global.CubeJoin.pushNow('tugwar'); }
                    return;
                }
                if (e.key === ' ' || e.key === 'Enter' || k === 'a' || k === 'l' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    if (!active && global.CubeJoin) global.CubeJoin.rematch();
                    else if (!e.repeat) { guestPulls++; shakeT = 0.06; safeSfx('brick'); if (global.CubeJoin) global.CubeJoin.pushNow('tugwar'); }
                }
                return;
            }
            if (onlineRole === 'host') {
                if (k === 'e' || e.key === 'Shift') { e.preventDefault(); triggerSurge(); return; }
                if (e.key === ' ' || e.key === 'Enter' || k === 'a' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    if (!active && global.CubeJoin) global.CubeJoin.rematch();
                    else if (!e.repeat) doPull();
                }
                return;
            }
            if (is2P()) {
                if (e.key === ' ' || k === 'a' || k === 'w') {
                    e.preventDefault();
                    if (!active) startTugwarGame(); else if (!e.repeat) doPull();
                } else if (k === 'e' || k === 'q') {
                    e.preventDefault(); triggerSurge();
                } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp' || k === 'l' || e.key === 'Enter') {
                    e.preventDefault();
                    if (!active) startTugwarGame(); else if (!e.repeat) doPullP2();
                } else if (e.key === '/' || e.code === 'ShiftRight') {
                    e.preventDefault(); triggerSurgeP2();
                }
                return;
            }
            if (e.key === ' ' || e.key === 'ArrowLeft' || k === 'a') {
                e.preventDefault();
                if (!active) startTugwarGame(); else if (!e.repeat) doPull();
            } else if (k === 'e' || e.key === 'Shift') {
                e.preventDefault(); triggerSurge();
            }
        });

        global.startTugwarGame = startTugwarGame;
        global.togglePauseTugwar = togglePauseTugwar;
        if (global.Cube2P) global.Cube2P.mountToggle('tugwar', () => {
            setElText('tugwar-status', is2P()
                ? '👥 2P TUG OF WAR! P1: A/Space (Left) vs P2: L/➡️/Enter (Right) • Surge: E vs /!'
                : '🪢 Rapidly tap/Space to pull the rope! Hit ⚡ LEAN-BACK SURGE (E) at 100%!');
            if (!active) renderIdle(); else { updateHud(); draw(); }
        });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('tugwar', {
                title: '🪢 Squid Tug of War',
                desc: 'Online 2-Player Tug of War! Host (🟢 Left) vs Joiner (🔴 Right) • Mash Space/Tap to yank them off the ledge!',
                allowSolo: true,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlineWinner = 0;
                    guestPulls = 0; guestSurgeSeq = 0;
                    hostLastPulls = 0; hostLastSurgeSeq = 0;
                    startTugwarGame();
                    setElText('tugwar-status', onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🟢 Green Team vs ${ctxInfo.peerName} (🔴 Red) • Mash Space/Tap! Surge: E!`
                        : `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔴 Red Team vs ${ctxInfo.peerName} (🟢 Green) • Mash Space/Tap! Surge: E!`);
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onLocal2P() { onlineRole = 'none'; startTugwarGame(); },
                onSolo() { onlineRole = 'none'; startTugwarGame(); },
                packHostState() {
                    return {
                        rp: Number(ropePos.toFixed(1)), pv: Number(pullVel.toFixed(1)),
                        sm1: Math.round(surgeMeter), sa1: Number(surgeActive.toFixed(2)),
                        sm2: Math.round(p2SurgeMeter), sa2: Number(p2SurgeActive.toFixed(2)),
                        w1: wins, w2: p2Wins, over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.rp === 'number') ropePos = st.rp;
                    if (typeof st.pv === 'number') pullVel = st.pv;
                    if (typeof st.sm1 === 'number') surgeMeter = st.sm1;
                    if (typeof st.sa1 === 'number') surgeActive = st.sa1;
                    if (typeof st.sm2 === 'number') p2SurgeMeter = st.sm2;
                    if (typeof st.sa2 === 'number') p2SurgeActive = st.sa2;
                    if (typeof st.w1 === 'number') wins = st.w1;
                    if (typeof st.w2 === 'number') p2Wins = st.w2;
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (st.win === 2) { safeCoins(10, 'Online 2P Tug of War Win!', 'tugwar', false); safeConfetti(26); }
                        draw(st.win === 2 ? '🏆 YOU WIN! (RED TEAM)' : '🏆 GREEN TEAM WINS!', `Score (${wins}-${p2Wins}) • Press Rematch!`, st.win === 2 ? '#fb7185' : '#4ade80');
                    }
                },
                packGuestInput() { return { pulls: guestPulls, sSeq: guestSurgeSeq }; },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    if (typeof inp.pulls === 'number' && inp.pulls > hostLastPulls) {
                        const delta = Math.min(8, inp.pulls - hostLastPulls);
                        hostLastPulls = inp.pulls;
                        for (let i = 0; i < delta; i++) doPullP2();
                    }
                    if (inp.sSeq && inp.sSeq > hostLastSurgeSeq) {
                        hostLastSurgeSeq = inp.sSeq;
                        triggerSurgeP2();
                    }
                }
            });
        }
        global.__getTugwarState = () => ({ active, is2P: is2P(), ropePos, pullVel, wins, p2Wins, _testStep(dt) { update(dt); draw(); } });
        registerGame('tugwar', {
            start: startTugwarGame, togglePause: togglePauseTugwar,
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
                            draw(onlineWinner === 1 ? '🏆 YOU WON ALL 20 MARBLES!' : `🏆 ${onlinePeer} WON ALL 20 MARBLES!`, 'Press 🔄 Rematch in the live bar!', onlineWinner === 1 ? '#4ade80' : '#fb7185');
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
            // Warm sunset Korean Alleyway courtyard
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#7c2d12'); bg.addColorStop(0.45, '#b45309'); bg.addColorStop(1, '#451a03');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, 60);

            // Marble pouches HUD
            ctx.fillStyle = '#4ade80'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`YOU: ${myMarbles} 🔮`, 20, 38);
            ctx.fillStyle = '#fde047'; ctx.textAlign = 'center';
            ctx.fillText(`ROUND ${round} • WIN ALL 20 MARBLES!`, W / 2, 38);
            ctx.fillStyle = '#fb7185'; ctx.textAlign = 'right';
            ctx.fillText(`RIVAL: ${aiMarbles} 🔮`, W - 20, 38);

            // Draw visual marble trays
            for (let i = 0; i < myMarbles; i++) {
                ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(36 + (i % 10) * 20, 82 + Math.floor(i / 10) * 20, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            for (let i = 0; i < aiMarbles; i++) {
                ctx.fillStyle = '#f43f5e'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.arc(W - 36 - (i % 10) * 20, 82 + Math.floor(i / 10) * 20, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }

            if (mode === 'guess' || mode === 'reveal') {
                drawMiniCubie(ctx, 180, 215, 58, { body: '#065f46', stickers: ['#10b981', '#ffffff', '#34d399', '#047857'], lookX: 2.5 });
                drawMiniCubie(ctx, W - 180, 215, 58, { body: '#1e293b', stickers: ['#f43f5e', '#facc15', '#38bdf8', '#a855f7'], lookX: -2.5 });

                // Rival's closed hand mystery box
                ctx.fillStyle = 'rgba(15,23,42,0.88)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(W / 2 - 120, 148, 240, 118, 18); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
                if (mode === 'reveal') {
                    ctx.fillStyle = revealCol; ctx.font = '900 18px DynaPuff, sans-serif';
                    ctx.fillText(revealMsg, W / 2, 214);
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
                    ctx.fillStyle = sel ? '#eab308' : '#1e293b'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.roundRect(bx, by, 80, 40, 10); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = sel ? '#0f172a' : '#ffffff'; ctx.font = '900 15px Outfit, sans-serif';
                    ctx.fillText(`Bet ${wagers[i]}`, bx + 40, by + 26);
                }

                // ODD / EVEN Call Buttons
                ctx.fillStyle = '#2563eb'; ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(108, 362, 232, 74, 16); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 24px DynaPuff, sans-serif';
                ctx.fillText('1️⃣ ODD (O)', 224, 407);

                ctx.fillStyle = '#ec4899'; ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(380, 362, 232, 74, 16); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.fillText('2️⃣ EVEN (E)', 496, 407);
            } else if (mode === 'toss') {
                // Wall-Toss Bonus Round!
                ctx.fillStyle = '#d97706'; ctx.fillRect(60, 175, 580, 120);
                ctx.fillStyle = '#fde047'; ctx.fillRect(616, 168, 12, 134);
                ctx.fillStyle = '#ffffff'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('🎯 BONUS WALL-TOSS! Land closest to the GOLD LINE!', W / 2, 152);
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

                ctx.fillStyle = '#0ea5e9'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(210, 382, 300, 62, 16); ctx.fill(); ctx.stroke();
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
                        draw(st.win === 2 ? '🏆 YOU WON ALL 20 MARBLES!' : `🏆 ${onlinePeer} WON ALL 20 MARBLES!`, 'Press 🔄 Rematch in the live bar!', st.win === 2 ? '#4ade80' : '#fb7185');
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

        function draw(overlayTitle = '', overlaySub = '', accent = '#38bdf8') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('glassbridge'));

            if (use3D) {
                // =============================================================
                // 🧊 3D MODE: OVER-THE-SHOULDER 3D PERSPECTIVE GLASS BRIDGE! (WebGL2 GPU Batched!)
                // =============================================================
                const horY = 128;
                const GPU = global.CubeGPU;
                if (GPU) GPU.beginScene(ctx, W, H, { clear: '#090d1f' });
                C3.drawGradientRect(ctx, 0, 62, W, (H - 62) * 0.35, '#090d1f', '#1e1b4b');
                C3.drawGradientRect(ctx, 0, 62 + (H - 62) * 0.35, W, (H - 62) * 0.65 + 1, '#1e1b4b', '#020617');
                // Starry carnival abyss glow lights
                for (let s = 0; s < 16; s++) {
                    const r = 1.8 + (s % 2);
                    C3.drawEllipse(ctx, ((s * 67) % W), 80 + ((s * 41) % (H - 160)), r, r, 'rgba(244, 114, 182, 0.25)', null, 0, 8);
                }

                const cam = C3.makeForwardCam(W, H, { focal: 370, horizonY: horY, camH: 132, camX: 0, centerX: W * 0.5 });
                const stepToZ = (rowIdx) => (rowIdx - camRow) * 92 + 195;

                // Glowing 3D Steel Suspension Bridge Rails stretching to the horizon!
                const zNear = 70, zFar = stepToZ(STEPS + 0.6);
                for (const railX of [-166, -12, 12, 166]) {
                    const p0 = cam.project(railX, -6, zNear), p1 = cam.project(railX, -6, Math.max(zNear + 20, zFar));
                    C3.drawLine(ctx, p0.x, p0.y, p1.x, p1.y, Math.abs(railX) > 100 ? '#ec4899' : '#64748b', Math.abs(railX) > 100 ? 5 : 3);
                }

                // Draw Finish Platform first (farthest back!)
                let finishLabel = null;
                const zFin0 = stepToZ(STEPS), zFin1 = zFin0 + 110;
                if (zFin0 > 55) {
                    const fTL = cam.project(-175, 0, zFin1), fTR = cam.project(175, 0, zFin1);
                    const fBL = cam.project(-175, 0, zFin0), fBR = cam.project(175, 0, zFin0);
                    const fDL = cam.project(-175, -18, zFin0), fDR = cam.project(175, -18, zFin0);
                    C3.drawQuad(ctx, [fBL, fBR, fDR, fDL], '#15803d', '#fde047', 1.5);
                    C3.drawQuad(ctx, [fTL, fTR, fBR, fBL], '#16a34a', '#fde047', 2.5);
                    finishLabel = { x: (fBL.x + fBR.x) * 0.5, y: (fTL.y + fBL.y) * 0.5 + 4, sz: Math.max(10, Math.round(20 * fBL.s)) };
                }

                // Draw 14 3D Beveled Glass Stepping Stone Pairs from FAR -> NEAR!
                const paneLabels = [];
                for (let i = STEPS - 1; i >= 0; i--) {
                    const z0 = stepToZ(i), z1 = z0 + 74;
                    if (z1 < 65 || z0 > 1350) continue;
                    const row = bridge[i];
                    const isNext = i === stepIdx + 1;
                    for (let side = 0; side < 2; side++) {
                        const x0 = side === 0 ? -156 : 16, x1 = side === 0 ? -16 : 156;
                        const tFL = cam.project(x0, 0, z0), tFR = cam.project(x1, 0, z0);
                        const tBL = cam.project(x0, 0, z1), tBR = cam.project(x1, 0, z1);
                        if (row.broken[side]) {
                            C3.drawQuad(ctx, [tBL, tBR, tFR, tFL], 'rgba(239, 68, 68, 0.08)', 'rgba(248, 113, 113, 0.45)', 1.5);
                            continue;
                        }
                        const showGlint = (peekT > 0 && isNext && row.safe === side) || (row.revealed && row.safe === side);
                        // 3D Glass front thickness slab (-10 thickness)
                        const bFL = cam.project(x0, -10, z0), bFR = cam.project(x1, -10, z0);
                        C3.drawQuad(ctx, [tFL, tFR, bFR, bFL], showGlint ? 'rgba(14, 165, 233, 0.65)' : 'rgba(100, 116, 139, 0.45)', null);
                        // Top glass face
                        C3.drawQuad(
                            ctx,
                            [tBL, tBR, tFR, tFL],
                            showGlint ? 'rgba(56, 189, 248, 0.56)' : 'rgba(186, 230, 253, 0.24)',
                            isNext ? (showGlint ? '#38bdf8' : '#f472b6') : 'rgba(226, 232, 240, 0.65)',
                            isNext ? 3 : 1.6
                        );
                        if (tFL.s > 0.38) {
                            paneLabels.push({
                                x: (tFL.x + tFR.x + tBL.x + tBR.x) * 0.25,
                                y: (tFL.y + tFR.y + tBL.y + tBR.y) * 0.25 + 4,
                                sz: Math.max(9, Math.round(14 * tFL.s)),
                                text: `#${i + 1} ${side === 0 ? 'L' : 'R'}`
                            });
                        }
                    }
                }

                // Player 3D Rubik's Cube standing/leaping on current step!
                const p3X = stepIdx < 0 ? 0 : (playerSide === 0 ? -86 : 86);
                const p3Z = Math.max(95, stepToZ(stepIdx) + 37);
                const pHop = Math.sin((hopAnim / 0.2) * Math.PI) * 58;
                const pFoot = cam.project(p3X, 0, p3Z);
                const pBody = cam.project(p3X, 26 + pHop, p3Z);
                const pSz = Math.max(22, 42 * pBody.s);
                C3.drawEllipse(ctx, pFoot.x, pFoot.y, pSz * 0.52, pSz * 0.18, 'rgba(2, 6, 23, 0.45)', null, 0, 16);
                C3.drawObbyBox3D(ctx, pBody.x - pSz * 0.5, pBody.y - pSz * 0.5, pSz, pSz, pSz * 0.24, pSz * 0.18, '#065f46', {
                    top: '#4ade80', side: '#064e3b', front: '#065f46'
                });

                for (const sh of shards) {
                    C3.drawRect(ctx, sh.x - 4, sh.y - 4, 8, 8, 'rgba(186, 230, 253, 0.85)', null);
                }

                // Top HUD bar background
                C3.drawRect(ctx, 0, 0, W, 62, '#0f172a', null);
                if (GPU) GPU.endScene(ctx);

                // Crisp 2D labels + mini cubie face + HUD text
                if (finishLabel) {
                    ctx.fillStyle = '#ffffff'; ctx.font = `900 ${finishLabel.sz}px DynaPuff, sans-serif`; ctx.textAlign = 'center';
                    ctx.fillText('🏆 FINISH 🏆', finishLabel.x, finishLabel.y);
                }
                if (paneLabels.length) {
                    ctx.fillStyle = '#e2e8f0'; ctx.textAlign = 'center';
                    for (const pl of paneLabels) {
                        ctx.font = `800 ${pl.sz}px Outfit, sans-serif`;
                        ctx.fillText(pl.text, pl.x, pl.y);
                    }
                }
                drawMiniCubie(ctx, pBody.x, pBody.y, pSz, {
                    body: '#065f46', stickers: ['#10b981', '#ffffff', '#38bdf8', '#fde047'], stroke: '#4ade80', face: false
                });
                ctx.fillStyle = '#38bdf8'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'left';
                ctx.fillText(`🌉 ROUND ${round} • STEP ${Math.max(0, stepIdx + 1)}/${STEPS}`, 18, 39);
                ctx.fillStyle = timeLeft < 10 ? '#f87171' : '#fde047'; ctx.textAlign = 'right';
                ctx.fillText(`⏱️ ${Math.max(0, timeLeft).toFixed(1)}s`, W - 18, 39);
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
                            draw(`🛡️ ${onlinePeer} (DEFENDER) WINS!`, 'Defender tagged the Attacker 3 times • Press 🔄 Rematch!', '#fb7185');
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
                    draw('🏆 ATTACKER (YOU) WINS THE FINAL!', 'Conquered the Squid Court twice • Press 🔄 Rematch!', '#4ade80');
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

        function draw(overlayTitle = '', overlaySub = '', accent = '#f43f5e') {
            // Dramatic sandy rainy-night Squid Court
            ctx.fillStyle = '#785a3a'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.45)'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, 56);
            ctx.fillStyle = gateCleared ? '#4ade80' : '#fde047';
            ctx.font = '900 17px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(gateCleared ? '🏆 STEP INTO THE TOP VICTORY CIRCLE!' : '1️⃣ BREAK THROUGH THE GLOWING NECK GATE!', W / 2, 35);

            // Painted White Ojingeo (Squid) Court Lines!
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
            // Top Victory Circle
            ctx.fillStyle = gateCleared ? 'rgba(74, 222, 128, 0.38)' : 'rgba(255,255,255,0.12)';
            ctx.beginPath(); ctx.arc(GOAL_X, GOAL_Y, GOAL_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            // Triangle Body
            ctx.beginPath();
            ctx.moveTo(GOAL_X, GOAL_Y + GOAL_R);
            ctx.lineTo(W / 2 - 190, GATE_Y);
            ctx.lineTo(W / 2 + 190, GATE_Y);
            ctx.closePath(); ctx.stroke();
            // Bottom Square Defense Base
            ctx.strokeRect(W / 2 - 145, GATE_Y, 290, 126);
            // Glowing Neck Gate target zone
            ctx.fillStyle = gateCleared ? 'rgba(74, 222, 128, 0.25)' : 'rgba(250, 204, 21, 0.45)';
            ctx.fillRect(W / 2 - 58, GATE_Y - 8, 116, 16);

            // Stars
            for (const st of stars) {
                if (st.got) continue;
                ctx.fillStyle = '#fde047'; ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('⭐', st.x, st.y + 8);
            }

            // Defenders
            for (const d of defenders) {
                drawMiniCubie(ctx, d.x, d.y, 32, {
                    body: '#881337', stickers: ['#f43f5e', '#fb7185', '#0f172a', '#e11d48'], stroke: '#f87171'
                });
            }

            // Player Attacker (#456)
            if (invuln <= 0 || Math.floor(invuln * 14) % 2 === 0) {
                drawMiniCubie(ctx, me.x, me.y, 34, {
                    body: '#065f46', stickers: ['#10b981', '#ffffff', '#38bdf8', '#fde047'],
                    stroke: dashT > 0 ? '#fde047' : '#4ade80'
                });
            }

            // Dash button on bottom-right
            ctx.fillStyle = dashCd <= 0 ? '#0ea5e9' : '#334155'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(W - 156, H - 56, 138, 42, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(dashCd <= 0 ? '⚡ JUKE DASH' : `⏳ ${dashCd.toFixed(1)}s`, W - 87, H - 30);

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
            setupCourt(); updateHud();
            draw('🦑 SQUID GAME FINAL!', 'Drag or WASD through the Neck Gate • Dodge Defenders • Space for ⚡ JUKE DASH!', '#f43f5e');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startSquidfinalGame(); return; }
            if (paused) { togglePauseSquidfinal(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.x > W - 162 && pt.y > H - 62) { doJukeDash(); return; }
            ptrTarget = pt;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (e.buttons > 0 || e.pointerType === 'touch') ptrTarget = getCanvasPoint(canvas, e);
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
                        draw(st.win === 2 ? '🛡️ YOU (DEFENDER) WIN!' : `🏆 ${onlinePeer} (ATTACKER) WINS!`, 'Press 🔄 Rematch in the live bar!', st.win === 2 ? '#fb7185' : '#4ade80');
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
                            draw(onlineWinnerSlot === 0 ? '👑 YOU WON MINGLE!' : `👑 ${onlineWinnerName} WON MINGLE!`, 'Press 🔄 Rematch to spin again!', onlineWinnerSlot === 0 ? '#4ade80' : '#c084fc');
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

        function draw(overlayTitle = '', overlaySub = '', accent = '#c084fc') {
            ctx.fillStyle = '#1e1035'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, 56);

            // Top Banner
            ctx.fillStyle = phase === 'rush' ? '#fde047' : '#c084fc';
            ctx.font = '900 19px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(phase === 'spin' ? `🎠 SPINNING... GET READY! (Round ${round})` : `🚪 FORM GROUPS OF ${targetGroup}!  ⏱️ ${Math.max(0, phaseT).toFixed(1)}s`, W / 2, 36);

            // Center Spinning Neon Carousel Disc
            ctx.save();
            ctx.translate(CX, CY);
            ctx.rotate(spinAngle);
            for (let i = 0; i < 8; i++) {
                ctx.fillStyle = i % 2 === 0 ? '#581c87' : '#7e22ce';
                ctx.beginPath(); ctx.moveTo(0, 0);
                ctx.arc(0, 0, 96, (i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2);
                ctx.closePath(); ctx.fill();
            }
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(0, 0, 96, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();

            // Center Big Flashed Number!
            if (phase === 'rush') {
                ctx.fillStyle = 'rgba(15,23,42,0.85)';
                ctx.beginPath(); ctx.arc(CX, CY, 34, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fde047'; ctx.font = '900 38px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(String(targetGroup), CX, CY + 13);
            }

            // 8 Colored Outer Rooms
            for (const rm of rooms) {
                const exact = phase === 'rush' && rm.count === targetGroup;
                const over = phase === 'rush' && rm.count > targetGroup;
                ctx.fillStyle = exact ? 'rgba(34, 197, 94, 0.35)' : (over ? 'rgba(239, 68, 68, 0.3)' : 'rgba(15, 23, 42, 0.72)');
                ctx.strokeStyle = exact ? '#4ade80' : rm.col; ctx.lineWidth = me.room === rm.id ? 5 : 3;
                ctx.beginPath(); ctx.arc(rm.x, rm.y, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(phase === 'rush' ? `${rm.count}/${targetGroup}` : `🚪${rm.id + 1}`, rm.x, rm.y - 22);
            }

            // NPCs & Player (with name tags for Online Human Friends!)
            for (const n of npcs) {
                if (n.alive === false) continue;
                const isH = n.humanSlot > 0;
                drawMiniCubie(ctx, n.x, n.y, isH ? 28 : 20, { body: isH ? '#0f172a' : '#065f46', stickers: [n.col, '#ffffff', '#10b981', '#0f172a'], stroke: isH ? '#fde047' : undefined });
                if (isH && n.name) {
                    ctx.fillStyle = '#fde047'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(n.humanSlot === onlineSlot ? `${n.name} (YOU)` : n.name, n.x, n.y - 18);
                }
            }
            if (lives > 0 || onlineRole === 'none') {
                drawMiniCubie(ctx, me.x, me.y, 28, {
                    body: '#0f172a', stickers: ['#38bdf8', '#fde047', '#4ade80', '#f472b6'], stroke: '#fde047'
                });
            }

            // Call Buddy Button (Bottom Right)
            if (phase === 'rush') {
                ctx.fillStyle = '#ea580c'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(W - 172, H - 52, 156, 38, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('📣 CALL BUDDY (Space)', W - 94, H - 28);
            }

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
            setupSpin(); updateHud();
            draw('🎠 MINGLE CAROUSEL!', 'Wait for the Group Number • Sprint into a room with the EXACT count • Space calls a Buddy!', '#c084fc');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startMingleGame(); return; }
            if (paused) { togglePauseMingle(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (phase === 'rush' && pt.x > W - 178 && pt.y > H - 58) { callBuddyToMyRoom(); return; }
            ptrTarget = pt;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (e.buttons > 0 || e.pointerType === 'touch') ptrTarget = getCanvasPoint(canvas, e);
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
                        draw(iWon ? '👑 YOU WON MINGLE!' : `👑 ${st.wn || 'Host'} WON MINGLE!`, 'Press 🔄 Rematch to spin again!', iWon ? '#4ade80' : '#c084fc');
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

        function draw(overlayTitle = '', overlaySub = '', accent = '#facc15') {
            // Rainbow Running Track Arena (Squid Game Season 2!)
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
            const stripes = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
            for (let i = 0; i < 6; i++) {
                ctx.fillStyle = stripes[i]; ctx.globalAlpha = 0.16;
                ctx.fillRect(0, 74 + i * 68, W, 62);
            }
            ctx.globalAlpha = 1;

            // Top Relay Progress Stepper
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, 70);
            for (let i = 0; i < 5; i++) {
                const bx = 18 + i * 116;
                ctx.fillStyle = i < stage ? '#16a34a' : (i === stage ? '#eab308' : '#1e293b');
                ctx.beginPath(); ctx.roundRect(bx, 16, 108, 36, 10); ctx.fill();
                ctx.fillStyle = i === stage ? '#0f172a' : '#ffffff';
                ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(['1.Ddakji', '2.Stone', '3.Gonggi', '4.Top', '5.Jegi'][i], bx + 54, 39);
            }
            ctx.fillStyle = timeLeft < 12 ? '#f87171' : '#fde047';
            ctx.font = '900 20px Outfit, sans-serif'; ctx.textAlign = 'right';
            ctx.fillText(`⏱️ ${Math.max(0, timeLeft).toFixed(1)}s`, W - 16, 42);

            // Center Stage Arena
            ctx.fillStyle = '#ffffff'; ctx.font = '900 26px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(STAGES[stage], W / 2, 122);

            if (stage <= 2) {
                // Timing Meter Arena (Ddakji / Flying Stone / Gonggi)
                const desc = stage === 0 ? 'Tap/Space inside the GOLD ZONE to flip the tile!' : (stage === 1 ? 'Tap/Space when crosshair hits the STONE!' : `Catch 5 falling Gonggi Jacks! (${subProg}/5)`);
                ctx.fillStyle = '#cbd5e1'; ctx.font = '700 15px Outfit, sans-serif'; ctx.fillText(desc, W / 2, 154);

                // Visual icon
                ctx.font = '900 58px sans-serif';
                ctx.fillText(stage === 0 ? '🃏' : (stage === 1 ? '🪨' : '🎲'), W / 2, 238);

                // Bar track + sweet spot
                ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(110, 286, 500, 34, 17); ctx.fill();
                ctx.fillStyle = '#22c55e'; ctx.fillRect(110 + 500 * 0.34, 286, 500 * 0.32, 34);
                ctx.fillStyle = '#fde047'; ctx.fillRect(110 + bar * 484, 276, 16, 54);
            } else if (stage === 3) {
                ctx.fillStyle = '#cbd5e1'; ctx.font = '700 15px Outfit, sans-serif';
                ctx.fillText('MASH TAP / SPACE fast to wind the Spinning Top to 100%!', W / 2, 154);
                ctx.save(); ctx.translate(W / 2, 232); ctx.rotate(subProg * 0.25);
                drawMiniCubie(ctx, 0, 0, 56, { stickers: ['#38bdf8', '#fde047', '#ec4899', '#4ade80'] });
                ctx.restore();
                ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(130, 290, 460, 32, 16); ctx.fill();
                ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.roundRect(130, 290, 4.6 * subProg, 32, 16); ctx.fill();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 16px Outfit, sans-serif'; ctx.fillText(`${Math.floor(subProg)}% SPIN`, W / 2, 312);
            } else {
                ctx.fillStyle = '#cbd5e1'; ctx.font = '700 15px Outfit, sans-serif';
                ctx.fillText(`Tap/Space when the Jegi enters the GREEN KICK ZONE! (${subProg}/5 kicks)`, W / 2, 154);
                ctx.fillStyle = 'rgba(34, 197, 94, 0.28)'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(W / 2 - 90, 224, 180, 120, 16); ctx.fill(); ctx.stroke();
                ctx.font = '900 44px sans-serif'; ctx.fillText('🪶', W / 2, jegiY);
            }

            // Big Tap Action Button
            ctx.fillStyle = '#ec4899'; ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(W / 2 - 170, H - 78, 340, 56, 16); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 22px DynaPuff, sans-serif';
            ctx.fillText('⚡ TAP / SPACE ACTION!', W / 2, H - 43);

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

        function draw(overlayTitle = '', overlaySub = '', accent = '#3b82f6') {
            // Seoul Subway Station Tile Backdrop
            ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#334155'; ctx.fillRect(0, 240, W, H - 240);
            ctx.fillStyle = '#facc15'; ctx.fillRect(0, 236, W, 8);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, 56);
            ctx.fillStyle = '#fde047'; ctx.font = '900 19px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`🚇 SUBWAY DDAKJI DUEL • STREAK: ${streak} 🔥`, W / 2, 36);

            // Recruiter Cubie watching from the platform!
            drawMiniCubie(ctx, 130, 175, 56, { body: '#0f172a', stickers: ['#334155', '#ffffff', '#ef4444', '#1e293b'], stroke: '#94a3b8' });
            ctx.fillStyle = '#cbd5e1'; ctx.font = '800 12px Outfit, sans-serif'; ctx.fillText('RECRUITER', 130, 218);

            // Red Target Ddakji Paper Tile on the floor
            ctx.save();
            ctx.translate(W / 2, 295);
            const scaleY = Math.cos(tileFlipAngle);
            ctx.scale(1, Math.max(0.15, Math.abs(scaleY)));
            ctx.fillStyle = scaleY < 0 ? '#fde047' : '#ef4444';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(-52, -36, 104, 72, 10); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-52, -36); ctx.lineTo(52, 36); ctx.moveTo(52, -36); ctx.lineTo(-52, 36); ctx.stroke();
            ctx.restore();

            // Blue Player Ddakji Tile slamming down!
            ctx.fillStyle = '#2563eb'; ctx.strokeStyle = '#93c5fd'; ctx.lineWidth = 3;
            const bx = W / 2 + (aimVal - 0.5) * 140;
            ctx.beginPath(); ctx.roundRect(bx - 38, slamY - 26, 76, 52, 8); ctx.fill(); ctx.stroke();

            // Aim & Power Dual Bars at Bottom
            const drawMeter = (y, label, val, isActive) => {
                ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(140, y, 440, 24, 12); ctx.fill();
                ctx.fillStyle = isActive ? '#22c55e' : '#334155'; ctx.fillRect(140 + 440 * 0.35, y, 440 * 0.30, 24);
                ctx.fillStyle = '#fde047'; ctx.fillRect(140 + val * 428, y - 4, 12, 32);
                ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'right';
                ctx.fillText(label, 128, y + 17);
            };
            drawMeter(368, '1. AIM', aimVal, step === 'aim');
            drawMeter(408, '2. SLAM', powVal, step === 'power');

            ctx.fillStyle = '#e2e8f0'; ctx.font = '800 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(step === 'aim' ? 'TAP / SPACE to Lock AIM!' : (step === 'power' ? 'TAP / SPACE NOW to SLAM!' : 'WHAM!!'), W / 2, H - 14);

            ctx.font = '900 17px Outfit, sans-serif'; ctx.textAlign = 'center';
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
