// =============================================================================
// 🧊 6 BRAND-NEW COMPLETELY DIFFERENT 3D ARCADE GAMES (#181 - #186)
// Every game has a unique gameplay mechanic + clean, non-weird 3D Mode toggle!
// 181. 🚂 Train Roof Chase (trainescape)  — 3D moving train boxcar roof parkour
// 182. 🌋 Floor Is Lava Room (floorislava)— 3D living-room furniture lava hop
// 183. 🏰 Castle Catapult (siegecatapult) — 3D physics siege catapult demolition
// 184. 🛸 UFO Tractor Beam (ufoabduct)    — 3D flying saucer farm abduction
// 185. ⛵ Pirate Sea Battle (pirateship)  — 3D broadside galleon naval combat
// 186. ⛷️ Alpine Downhill (snowboard)     — 3D slalom gates, ramps & avalanche
// =============================================================================
(function (global) {
    'use strict';

    function bootSixNew3DGames() {
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;
        if (!H_API) return;

        const {
            safeAudio, safeSfx, safeCoins, safeConfetti,
            readBestScore, saveBestScore, setElText, isPanelActive,
            isTypingTarget, getCanvasPoint, drawOverlay, drawMiniCubie,
            registerGame
        } = H_API;

        function pauseOthersClean(id) {
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(id);
            if (Extra && typeof Extra.pauseAll === 'function') Extra.pauseAll(id);
        }

        // =====================================================================
        // GAME #181: 🚂 TRAIN ROOF CHASE (trainescape)
        // Leap across 3 parallel speeding express trains, jump open car gaps,
        // duck under low canyon tunnel arches & dodge rolling cargo barrels!
        // =====================================================================
        (function initTrainEscape() {
            const canvas = document.getElementById('canvas-trainescape');
            const ctx = canvas ? canvas.getContext('2d') : null;
            if (!canvas || !ctx) return;

            const W = canvas.width, H = canvas.height;
            const BEST_KEY = 'cube_trainescape_best';
            const LANES = [-150, 0, 150];

            let active = false, paused = false, raf = null, lastTs = 0;
            let score = 0, best = readBestScore(BEST_KEY), dist = 0, speed = 290, lives = 3;
            let lane = 1, px = 0, py = 0, vy = 0, duckT = 0, invuln = 0;
            let hazards = [], briefcases = [], animT = 0; // hazards: gap | bridge | barrel
            const keys = Object.create(null);
            let swipe = null;

            function updateHud() {
                setElText('trainescape-score', Math.floor(score));
                setElText('trainescape-stat2', `${Math.floor(dist)}m`);
                setElText('trainescape-stat3', lives > 0 ? '❤️'.repeat(lives) : '💀');
                setElText('trainescape-best', best);
            }

            function spawnWave(zStart) {
                const r = Math.random();
                if (r < 0.34) {
                    // Low tunnel arch spanning 2 lanes (duck or dodge!)
                    const safeL = Math.floor(Math.random() * 3);
                    for (let l = 0; l < 3; l++) {
                        if (l !== safeL) hazards.push({ kind: 'bridge', lane: l, z: zStart, len: 68, hit: false });
                    }
                } else if (r < 0.68) {
                    // Open coupling gap between train cars (jump or switch train!)
                    const gapL = Math.floor(Math.random() * 3);
                    hazards.push({ kind: 'gap', lane: gapL, z: zStart, len: 92, hit: false });
                } else {
                    // Rolling cargo barrel speeding down one train roof!
                    const bL = Math.floor(Math.random() * 3);
                    hazards.push({ kind: 'barrel', lane: bL, z: zStart, len: 38, vz: 130, hit: false });
                }
                const cL = Math.floor(Math.random() * 3);
                briefcases.push({ lane: cL, z: zStart + 120, got: false });
            }

            function start() {
                safeAudio();
                if (raf) cancelAnimationFrame(raf);
                pauseOthersClean('trainescape');
                active = true; paused = false;
                score = 0; dist = 0; speed = 295; lives = 3;
                lane = 1; px = 0; py = 0; vy = 0; duckT = 0; invuln = 0;
                hazards = []; briefcases = [];
                for (let z = 460; z < 1900; z += 260) spawnWave(z);
                const pb = document.getElementById('btn-trainescape-pause');
                if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; }
                updateHud(); safeSfx('fanfare');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }

            function togglePause() {
                if (!active) return;
                paused = !paused;
                const pb = document.getElementById('btn-trainescape-pause');
                if (paused) {
                    if (raf) cancelAnimationFrame(raf);
                    if (pb) { pb.classList.add('paused'); pb.textContent = '▶ Resume'; }
                    draw('⏸️ PAUSED', 'Press P or Resume to keep leaping trains!');
                } else {
                    if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; }
                    lastTs = performance.now(); raf = requestAnimationFrame(loop);
                }
            }

            function doJump() { if (py <= 1) { vy = 490; duckT = 0; safeSfx('jump'); } }
            function doDuck() { duckT = 0.52; if (py > 0) vy = Math.min(vy, -380); safeSfx('slice'); }
            function moveLane(dir) { lane = Math.max(0, Math.min(2, lane + dir)); }

            function hurt(msg) {
                if (invuln > 0) return;
                lives--; invuln = 1.15; safeSfx('bonk');
                updateHud();
                if (lives <= 0) {
                    active = false; if (raf) cancelAnimationFrame(raf);
                    best = saveBestScore(BEST_KEY, Math.floor(score), 'trainescape-best');
                    const c = Math.floor(score / 45);
                    if (c > 0) safeCoins(c, 'Train Roof Chase!', 'trainescape', false);
                    safeSfx('crash');
                    draw('🚂 WIPED OUT!', `${msg} • ${Math.floor(dist)}m • Score: ${Math.floor(score)}`, '#f87171');
                }
            }

            function update(dt) {
                animT += dt;
                speed = Math.min(540, speed + dt * 5.2);
                dist += speed * dt * 0.06;
                score += dt * 16;
                if (invuln > 0) invuln = Math.max(0, invuln - dt);
                if (duckT > 0) duckT = Math.max(0, duckT - dt);

                const targetX = LANES[lane];
                px += (targetX - px) * Math.min(1, dt * 14);
                vy -= 1420 * dt;
                py = Math.max(0, py + vy * dt);
                if (py === 0 && vy < 0) vy = 0;

                for (let i = hazards.length - 1; i >= 0; i--) {
                    const h = hazards[i];
                    h.z -= (speed + (h.vz || 0)) * dt;
                    if (!h.hit && Math.abs(h.z - 155) < h.len * 0.55 && Math.abs(LANES[h.lane] - px) < 52) {
                        if (h.kind === 'gap' && py < 14) { h.hit = true; hurt('Fell between train cars!'); if (!active) return; }
                        else if (h.kind === 'bridge' && duckT <= 0) { h.hit = true; hurt('Bonked a low tunnel arch!'); if (!active) return; }
                        else if (h.kind === 'barrel' && py < 30) { h.hit = true; hurt('Hit a rolling cargo barrel!'); if (!active) return; }
                    }
                    if (h.z < -80) hazards.splice(i, 1);
                }
                for (let i = briefcases.length - 1; i >= 0; i--) {
                    const b = briefcases[i];
                    b.z -= speed * dt;
                    if (!b.got && Math.abs(b.z - 155) < 34 && Math.abs(LANES[b.lane] - px) < 50) {
                        b.got = true; score += 45;
                        safeCoins(2, 'Gold Briefcase!', 'trainescape', true);
                    }
                    if (b.z < -40 || b.got) briefcases.splice(i, 1);
                }
                let maxZ = 0;
                for (const h of hazards) if (h.z > maxZ) maxZ = h.z;
                if (maxZ < 1680) spawnWave(Math.max(1750, maxZ + 255));

                if (score > best) best = saveBestScore(BEST_KEY, Math.floor(score), 'trainescape-best');
                updateHud();
            }

            const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.40, x: 0, y: -40, z: 30, dist: 330, F: 600, cy: 300 }) : null;
            // Evening in the canyon: a warm sky and red table mountains
            function canyon() { S.sky('#33579e', '#ffcf8a', 150); const g = S.ctx.createRadialGradient(250, 92, 6, 250, 92, 150); if (g && g.addColorStop) { g.addColorStop(0, '#fffbe0'); g.addColorStop(0.2, '#ffeaa0'); g.addColorStop(0.24, 'rgba(255,214,130,0.5)'); g.addColorStop(1, 'rgba(255,190,120,0)'); } S.ctx.fillStyle = g; S.ctx.fillRect(0, 0, W, 260); for (let [x, w, h, c] of [[-60, 190, 74, '#a3512f'], [170, 120, 52, '#b4613a'], [430, 150, 66, '#a8552f'], [560, 230, 92, '#96472a'], [330, 90, 40, '#bd6c44']]) { const y = 96; h *= 0.72; S.ctx.fillStyle = c; S.ctx.beginPath(); S.ctx.moveTo(x - 26, y); S.ctx.lineTo(x + 6, y - h); S.ctx.lineTo(x + w - 6, y - h); S.ctx.lineTo(x + w + 26, y); S.ctx.closePath(); S.ctx.fill(); S.ctx.fillStyle = 'rgba(255,205,150,0.28)'; S.ctx.fillRect(x + 4, y - h, w - 8, 5); S.ctx.fillStyle = 'rgba(70,24,12,0.22)'; for (let i = 1; i < 4; i++) S.ctx.fillRect(x - 6 * i + 4, y - h + i * h * 0.24, w + 12 * i - 8, 3); } }
            function draw(overlayTitle = '', overlaySub = '', accent = '#f59e0b') {
                const C3 = global.Cube3D;
                const use3D = Boolean(C3 && C3.isEnabled('trainescape'));
                if (use3D && S) {
                    // The train is seen from behind the runner: y goes away from you, 155 is where the runner is
                    const way = dist / 0.06, Y = (z) => 155 - z, FAR = -1650, loopY = (i, gap, n) => ((i * gap + way) % (gap * n) + gap * n) % (gap * n) + FAR; S.cam.x = px * 0.62; S.begin(); S.still('canyon', canyon);
                    S.face(S.flat(-2600, FAR - 500, 2600, 320, -86), '#d08a4c'); const stones = []; for (let i = 0; i < 90; i++) { const y = loopY(i, 21, 90), x = (i % 2 ? 1 : -1) * (240 + (i * 97) % 900), r = 5 + (i * 7) % 11; stones.push(S.flat(x, y, x + r * 2, y + r, -85)); } S.many(stones, 'rgba(110,56,24,0.35)');
                    for (const lx of LANES) { S.face(S.flat(lx - 62, FAR, lx + 62, 320, -84), '#6f6a68'); const ties = []; for (let i = 0; i < 34; i++) { const y = loopY(i, 54, 34); ties.push(S.flat(lx - 50, y, lx + 50, y + 15, -83)); } S.many(ties, '#4a2f1c'); }
                    for (let i = 0; i < 12; i++) { const y = loopY(i, 160, 12); for (const s of [-1, 1]) S.add(s * 262, y, 0, () => { const x = s * 262; S.box(x, y, -86, 4, 4, 100, '#6b4526'); S.box(x, y, 92, 30, 3, 3, '#6b4526'); for (const d of [-24, 0, 24]) S.box(x + d, y, 98, 2, 2, 4, '#7dd3fc'); }); if (i % 2) { const x = (i % 4 === 1 ? -1 : 1) * (350 + (i * 61) % 180); S.add(x, y, -20, () => { const g = '#3f8f4b'; S.pipe(x, y, -86, 13, 12, 92, g, 10); S.ball(x, y, 6, 12.5, g); for (const d of [-1, 1]) { S.box(x + d * 20, y, -52 + d * 8, 12, 6, 6, g); S.pipe(x + d * 28, y, -52 + d * 8, 7, 6, 36, g, 8); S.ball(x + d * 28, y, -16 + d * 8, 6.5, g); } }); } }
                    // the cars: a lane is a long train that is cut where a gap is
                    const cols = ['#c8352f', '#2458c5', '#1c9a62']; for (const l of [0, 2, 1].sort((a, b) => Math.abs(LANES[b] - S.cam.x) - Math.abs(LANES[a] - S.cam.x))) {
                        const lx = LANES[l], cuts = hazards.filter((h) => h.kind === 'gap' && h.lane === l).map((h) => [Y(h.z + h.len * 0.5), Y(h.z - h.len * 0.5)]).sort((a, b) => a[0] - b[0]); let y0 = FAR; const cars = []; for (const c of cuts) { if (c[0] > y0) cars.push([y0, c[0]]); y0 = Math.max(y0, c[1]); } if (y0 < 330) cars.push([y0, 330]);
                        cars.forEach(([a, b], k) => { const m = (a + b) / 2, c = cols[l]; S.box(lx, m, -66, 50, (b - a) / 2, 33, [c, c, c, c, '#c9ced8', c]); const rib = [], seam = [], win = []; for (let i = 0; i < 60; i++) { const y = loopY(i, 30, 60); if (y < a + 2 || y > b - 5) continue; (i % 9 ? rib : seam).push(S.flat(lx - 50, y, lx + 50, y + (i % 9 ? 3 : 7), 0.3)); if (i % 3 === 0) for (const s of [-1, 1]) win.push([[lx + s * 50.3, y, -44], [lx + s * 50.3, y + 26, -44], [lx + s * 50.3, y + 26, -18], [lx + s * 50.3, y, -18]]); } S.many(rib, 'rgba(60,70,90,0.30)'); S.many(seam, 'rgba(20,26,40,0.60)'); S.many([S.flat(lx - 50, a, lx - 45, b, 0.4), S.flat(lx + 45, a, lx + 50, b, 0.4)], S.lit(c, 1.15)); const side = lx > S.cam.x ? -1 : 1; S.many(win.filter((_, i) => (i % 2 ? 1 : -1) === side), '#ffe9a8');
                            if (k < cars.length - 1) { S.face([[lx - 34, b + 0.4, -60], [lx + 34, b + 0.4, -60], [lx + 34, b + 0.4, -10], [lx - 34, b + 0.4, -10]], S.lit(c, 0.55)); S.box(lx, b + 46, -62, 7, 46, 4, '#3b4252'); S.face(S.flat(lx - 50, b - 12, lx + 50, b, 0.6), '#facc15'); } });
                    }
                    for (const h of hazards) { const lx = LANES[h.lane], y = Y(h.z); if (y < FAR || y > 260 || h.kind === 'gap') continue; if (h.kind === 'bridge') S.add(lx, y, 40, () => { for (const s of [-1, 1]) S.box(lx + s * 60, y, -84, 5, 7, 84, '#64748b'); S.box(lx, y, 40, 66, 9, 21, '#facc15', (f, br, p) => { if (f !== 2) return; S.many([0, 1, 2, 3, 4, 5].map((k) => { const q = (u, v) => S.patch(p, u, v, u, v)[0], a = k / 6; return [q(a, 0), q(a + 0.07, 0), q(a + 0.14, 0.24), q(a + 0.07, 0.24)]; }), '#111827'); }); S.words('DUCK!', lx, y + 10, 58, 20, '#ffffff'); S.words('⬇', lx, y + 10, 24, 16, '#fde047'); });
                        else S.add(lx, y, 20, () => { S.shadow(lx, y, 1, 26, 0.4); S.barrel(lx, y, 22, 22, 32, -h.z * 0.05, '#a8622a'); }); }
                    for (const b of briefcases) { const x = LANES[b.lane], y = Y(b.z), z = 24 + Math.sin(animT * 6) * 5; if (y < FAR || y > 240) continue; S.add(x, y, z, () => { S.shadow(x, y, 1, 14, 0.3); S.box(x, y, z - 10, 17, 6, 11, '#facc15', (f, br, p) => { if (f < 4) { S.face(S.patch(p, 0, 0.44, 1, 0.52), S.lit('#a16207', br)); S.face(S.patch(p, 0.42, 0.36, 0.58, 0.6), S.lit('#fff7c2', br)); } }, animT * 2.4); S.box(x, y, z + 12, 6, 2, 2, '#92600a', null, animT * 2.4); }); }
                    if (invuln <= 0 || Math.floor(invuln * 14) % 2 === 0) { S.add(px, 0, 0, () => S.shadow(px, 0, 0.6, 17, 0.42)); S.person({ x: px, y: 0, z: py, me: true, size: 1.12, shirt: '#f97316', pants: '#1e3a8a', hat: 'cap', hatCol: '#ef4444', run: py > 1 ? 1.2 : 5.4, pose: duckT > 0 || py > 1 ? 'balance' : '', flip: duckT > 0 ? -1.18 : 0.14, pivot: duckT > 0 ? 6 : 0, noShadow: true, face: -Math.PI / 2 + Math.max(-0.5, Math.min(0.5, (LANES[lane] - px) * 0.012)) }, canvas); }
                    S.end(); ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.22)'; for (let i = 0; i < 14; i++) { const t = (animT * 1.7 + i * 0.37) % 1, a = i * 2.4, r = 150 + t * 420; ctx.fillRect(W / 2 + Math.cos(a) * r, H * 0.4 + Math.sin(a) * r * 0.7, 2 + t * 3, 2); } ctx.restore();
                } else {
                    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, W, H);
                    const laneX = (l) => W * 0.5 + LANES[l];
                    const tCols = ['#ef4444', '#2563eb', '#10b981'];
                    for (let l = 0; l < 3; l++) {
                        ctx.fillStyle = tCols[l]; ctx.fillRect(laneX(l) - 48, 0, 96, H);
                    }
                    const zToY = (z) => H - 72 - (z - 155) * 0.34;
                    for (const h of hazards) {
                        const y = zToY(h.z); if (y < -40 || y > H + 40) continue;
                        ctx.fillStyle = h.kind === 'gap' ? '#020617' : (h.kind === 'bridge' ? '#facc15' : '#b45309');
                        ctx.fillRect(laneX(h.lane) - 44, y - 16, 88, 32);
                    }
                    for (const b of briefcases) {
                        const y = zToY(b.z);
                        ctx.fillStyle = '#facc15'; ctx.fillRect(laneX(b.lane) - 10, y - 8, 20, 16);
                    }
                    drawMiniCubie(ctx, W * 0.5 + px, H - 72 - py * 0.12, duckT > 0 ? 22 : 34, { stroke: '#fde047' });
                }
                if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            }

            function loop(ts) {
                if (!active || paused) return;
                const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
                lastTs = ts; update(dt);
                if (!active) return;
                draw(); raf = requestAnimationFrame(loop);
            }
            function renderIdle() {
                lane = 1; px = 0; py = 0; hazards = []; briefcases = [];
                for (let z = 420; z < 1600; z += 280) spawnWave(z);
                updateHud();
                draw('🚂 TRAIN ROOF CHASE 3D!', 'A/D Switch Trains • W/Space Jump Gaps & Barrels • S/Down Duck Low Bridges!', '#f59e0b');
            }

            canvas.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                if (!active) { start(); return; }
                if (paused) { togglePause(); return; }
                const pt = getCanvasPoint(canvas, e);
                swipe = { x: pt.x, y: pt.y, done: false };
            });
            canvas.addEventListener('pointermove', (e) => {
                if (!swipe || swipe.done || !active || paused) return;
                const pt = getCanvasPoint(canvas, e);
                const dx = pt.x - swipe.x, dy = pt.y - swipe.y;
                if (Math.hypot(dx, dy) > 26) {
                    swipe.done = true;
                    if (Math.abs(dx) > Math.abs(dy)) moveLane(dx > 0 ? 1 : -1);
                    else if (dy < 0) doJump();
                    else doDuck();
                }
            });
            canvas.addEventListener('pointerup', () => { if (swipe && !swipe.done && active && !paused) doJump(); swipe = null; });
            window.addEventListener('keydown', (e) => {
                if (!isPanelActive('trainescape') || isTypingTarget(e)) return;
                if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
                if (e.code === 'KeyP') { togglePause(); return; }
                if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
                if (!e.repeat) {
                    if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveLane(-1);
                    if (e.code === 'ArrowRight' || e.code === 'KeyD') moveLane(1);
                    if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') doJump();
                    if (e.code === 'ArrowDown' || e.code === 'KeyS') doDuck();
                }
            });

            if (global.Cube3D) global.Cube3D.mountToggle('trainescape', () => { if (!active) renderIdle(); else draw(); });
            registerGame('trainescape', {
                start, togglePause,
                stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
                isActive: () => active, isPaused: () => paused, renderIdle,
                reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
            });
        })();

        // =====================================================================
        // GAME #182: 🌋 FLOOR IS LAVA ROOM ESCAPE (floorislava)
        // Hop across 3D living-room sofas, tables, bookshelves & ottomans above
        // bubbling molten lava, grab Golden Keys & reach the Attic Escape Door!
        // =====================================================================
        (function initFloorIsLava() {
            const canvas = document.getElementById('canvas-floorislava');
            const ctx = canvas ? canvas.getContext('2d') : null;
            if (!canvas || !ctx) return;

            const W = canvas.width, H = canvas.height;
            const BEST_KEY = 'cube_floorislava_best';

            let active = false, paused = false, raf = null, lastTs = 0;
            let score = 0, best = readBestScore(BEST_KEY), room = 1, keysGot = 0, keysNeed = 3, lives = 3;
            let p = { x: 110, y: 240, z: 22, vx: 0, vy: 0, vz: 0 };
            let furniture = [], keyItems = [], door = { x: W - 90, y: 240 }, animT = 0;
            const keys = Object.create(null);
            let drag = null;

            function getCam() {
                const C3 = global.Cube3D;
                return C3 ? C3.makeTiltedCam(W, H, {
                    screenCy: H * 0.56, depthBase: 2.85, tiltStrength: 0.58,
                    scaleX: 0.88, tiltY: 0.72, heightScale: 0.92
                }) : null;
            }

            function updateHud() {
                setElText('floorislava-score', score);
                setElText('floorislava-stat2', `Room ${room} • 🔑 ${keysGot}/${keysNeed}`);
                setElText('floorislava-stat3', lives > 0 ? '❤️'.repeat(lives) : '💀');
                setElText('floorislava-best', best);
            }

            function buildRoom(rm) {
                room = rm; keysGot = 0; keysNeed = Math.min(5, 2 + rm);
                furniture = [
                    { name: 'Sofa', x: 110, y: 240, w: 108, d: 78, h: 24, col: '#2563eb', drift: 0, baseY: 240, ph: 0 },
                    { name: 'Table', x: 255, y: 155, w: 96, d: 68, h: 26, col: '#b45309', drift: 26, baseY: 155, ph: 0.5 },
                    { name: 'Ottoman', x: 265, y: 330, w: 84, d: 74, h: 20, col: '#ec4899', drift: -22, baseY: 330, ph: 1.4 },
                    { name: 'Counter', x: 415, y: 235, w: 108, d: 78, h: 30, col: '#14b8a6', drift: 30, baseY: 235, ph: 2.2 },
                    { name: 'Bed', x: 560, y: 150, w: 104, d: 76, h: 24, col: '#a855f7', drift: -24, baseY: 150, ph: 3.1 },
                    { name: 'Desk', x: 565, y: 330, w: 98, d: 72, h: 26, col: '#eab308', drift: 20, baseY: 330, ph: 4.0 },
                    { name: 'Rug Pad', x: W - 92, y: 240, w: 96, d: 88, h: 26, col: '#22c55e', drift: 0, baseY: 240, ph: 0 }
                ];
                p = { x: 110, y: 240, z: 24, vx: 0, vy: 0, vz: 0 };
                door = { x: W - 92, y: 240 };
                keyItems = [];
                const idxs = [1, 2, 3, 4, 5];
                for (let i = 0; i < keysNeed; i++) {
                    const f = furniture[idxs[i % idxs.length]];
                    keyItems.push({ f, got: false });
                }
                updateHud();
            }

            function start() {
                safeAudio(); if (raf) cancelAnimationFrame(raf);
                pauseOthersClean('floorislava');
                active = true; paused = false; score = 0; lives = 3;
                buildRoom(1);
                const pb = document.getElementById('btn-floorislava-pause');
                if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; }
                safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }

            function togglePause() {
                if (!active) return; paused = !paused;
                const pb = document.getElementById('btn-floorislava-pause');
                if (paused) { if (raf) cancelAnimationFrame(raf); if (pb) { pb.classList.add('paused'); pb.textContent = '▶ Resume'; } draw('⏸️ PAUSED', 'Press P or Resume!'); }
                else { if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; } lastTs = performance.now(); raf = requestAnimationFrame(loop); }
            }

            // A jump keeps the way you run. A press shortly before you land or just after the edge counts too
            let want = 0, coyote = 0, jumpHeld = false;
            function jump() { want = 0.16; }
            const JUMP_BTN = { x: W - 66, y: H - 62, r: 46 };

            function getSupportFurniture(x, y) { return furniture.find((f) => Math.abs(x - f.x) <= f.w * 0.5 + 10 && Math.abs(y - f.y) <= f.d * 0.5 + 10) || null; }
            function getSupportHeight(x, y) {
                for (const f of furniture) {
                    if (Math.abs(x - f.x) <= f.w * 0.5 + 10 && Math.abs(y - f.y) <= f.d * 0.5 + 10) return f.h;
                }
                return 0;
            }

            function update(dt) {
                animT += dt;
                for (const f of furniture) {
                    if (f.drift) { const y = f.baseY + Math.sin(animT * (1.1 + Math.min(8, room) * 0.14) + f.ph) * f.drift; f.dy = y - f.y; f.y = y; }
                }
                let mx = 0, my = 0;
                if (keys.KeyD || keys.ArrowRight) mx += 1;
                if (keys.KeyA || keys.ArrowLeft) mx -= 1;
                if (keys.KeyS || keys.ArrowDown) my += 1;
                if (keys.KeyW || keys.ArrowUp) my -= 1;
                if (drag) { mx += drag.dx; my += drag.dy; }
                const ml = Math.hypot(mx, my);
                if (ml > 0.05) { mx = (mx / Math.max(1, ml)) * 225; my = (my / Math.max(1, ml)) * 225; }
                // Full steering on the ground and in the air, in every direction. In the air the speed stays when you let go, so you fly on
                const stand = getSupportFurniture(p.x, p.y), ground = p.z <= (stand ? stand.h : 0) + 2 && p.vz <= 0;
                coyote = ground ? 0.1 : Math.max(0, coyote - dt); want = Math.max(0, want - dt);
                const steer = ground ? 16 : ml > 0.05 ? 9 : 0.9, k = Math.min(1, steer * dt); p.vx += (mx - p.vx) * k; p.vy += (my - p.vy) * k;
                if (ground && stand && stand.drift) p.y += stand.dy || 0; // you ride on the furniture
                if (jumpHeld && ground) want = 0.05;
                if (want > 0 && coyote > 0) { p.vz = 335; want = 0; coyote = 0; if (ml > 0.05) { p.vx = mx * 1.12; p.vy = my * 1.12; } safeSfx('jump'); }
                p.x = Math.max(32, Math.min(W - 32, p.x + p.vx * dt));
                p.y = Math.max(58, Math.min(H - 40, p.y + p.vy * dt));
                p.vz -= 780 * dt;
                p.z += p.vz * dt;
                const sup = getSupportHeight(p.x, p.y);
                if (p.z <= sup) {
                    p.z = sup; p.vz = 0;
                    if (sup === 0) {
                        // Touched bubbling Lava!
                        lives--; safeSfx('bonk');
                        updateHud();
                        if (lives <= 0) {
                            active = false; if (raf) cancelAnimationFrame(raf);
                            best = saveBestScore(BEST_KEY, score, 'floorislava-best');
                            const c = Math.floor(score / 40); if (c > 0) safeCoins(c, 'Floor Is Lava!', 'floorislava', false);
                            safeSfx('crash');
                            draw('🌋 MELTED IN LAVA!', `Reached Room ${room} • Score: ${score}`, '#f87171');
                            return;
                        }
                        p.x = 110; p.y = 240; p.z = 26; p.vz = p.vx = p.vy = 0; want = 0;
                    }
                }
                for (const k of keyItems) {
                    if (!k.got && Math.hypot(p.x - k.f.x, p.y - k.f.y) < 36) {
                        k.got = true; keysGot++; score += 50;
                        safeCoins(2, 'Room Key!', 'floorislava', true);
                    }
                }
                if (keysGot >= keysNeed && Math.hypot(p.x - door.x, p.y - door.y) < 42) {
                    score += 180;
                    safeCoins(10, `Escaped Lava Room ${room}!`, 'floorislava', false);
                    safeSfx('fanfare'); safeConfetti(22);
                    buildRoom(room + 1);
                }
                if (score > best) best = saveBestScore(BEST_KEY, score, 'floorislava-best');
                updateHud();
            }

            const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.82, fit: [14, 30, W - 14, H - 10, 2, 92] }) : null;
            // The living room: wallpaper, windows, pictures, lamps and a floor of lava with a dark crust
            function livingRoom() {
                S.sky('#1b120c', '#2a1a10'); S.face([[-20, 30, 0], [W + 20, 30, 0], [W + 20, 30, 170], [-20, 30, 170]], '#5c7fa8'); const st = []; for (let x = 0; x < W; x += 34) st.push([[x, 31, 26], [x + 12, 31, 26], [x + 12, 31, 170], [x, 31, 170]]); S.many(st, 'rgba(255,255,255,0.10)'); S.face([[-20, 32, 0], [W + 20, 32, 0], [W + 20, 32, 26], [-20, 32, 26]], '#f1ead9');
                for (const x of [210, 560]) { S.face([[x - 46, 33, 60], [x + 46, 33, 60], [x + 46, 33, 134], [x - 46, 33, 134]], '#f8fafc'); S.face([[x - 40, 34, 66], [x + 40, 34, 66], [x + 40, 34, 128], [x - 40, 34, 128]], '#2a3f78'); S.many([[[x - 2, 35, 66], [x + 2, 35, 66], [x + 2, 35, 128], [x - 2, 35, 128]], [[x - 40, 35, 95], [x + 40, 35, 95], [x + 40, 35, 99], [x - 40, 35, 99]]], '#f8fafc'); for (const s of [-1, 1]) S.face([[x + s * 62, 36, 50], [x + s * 36, 36, 50], [x + s * 44, 36, 140], [x + s * 62, 36, 140]], '#c2410c'); }
                S.face([[352, 33, 64], [430, 33, 64], [430, 33, 124], [352, 33, 124]], '#8a5a30'); for (let i = 0; i < 9; i++) S.face([[362 + (i % 3) * 20, 34, 70 + Math.floor(i / 3) * 17], [380 + (i % 3) * 20, 34, 70 + Math.floor(i / 3) * 17], [380 + (i % 3) * 20, 34, 85 + Math.floor(i / 3) * 17], [362 + (i % 3) * 20, 34, 85 + Math.floor(i / 3) * 17]], S.CUBE[(i * 5) % 6]);
                for (const s of [0, 1]) { const x = s ? W - 14 : 14; S.face([[x, 30, 0], [x, H + 30, 0], [x, H + 30, 150], [x, 30, 170]], s ? '#4a688c' : '#50709a'); S.face([[x + (s ? -1 : 1), 30, 0], [x + (s ? -1 : 1), H + 30, 0], [x + (s ? -1 : 1), H + 30, 22], [x + (s ? -1 : 1), 30, 26]], '#d9d0bc'); }
                S.face(S.flat(14, 30, W - 14, H + 30, 0), '#f0560f'); const r = S.dice(9), c = [], d = []; for (let i = 0; i < 150; i++) { const x = 24 + r() * (W - 60), y = 44 + r() * (H - 50), a = 10 + r() * 24, p = []; for (let k = 0; k < 7; k++) { const t = k / 7 * Math.PI * 2, q = a * (0.6 + r() * 0.5); p.push([Math.max(16, Math.min(W - 16, x + Math.cos(t) * q)), Math.max(32, y + Math.sin(t) * q * 0.7), 0.2]); } (i % 3 ? c : d).push(p); } S.many(c, 'rgba(96,22,8,0.62)'); S.many(d, 'rgba(255,180,40,0.42)');
            }
            function piece(f) {
                const { x, y, w, d, h, col } = f, hw = w / 2, hd = d / 2, wood = '#a4662f'; S.band(x, y, 0.6, Math.max(hw, hd) * 0.9, Math.max(hw, hd) * 1.12, 'rgba(255,220,90,0.35)', d / w, 24);
                const legs = (t) => { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) S.box(x + a * (hw - 6), y + b * (hd - 6), 0, 4.5, 4.5, t / 2, wood); };
                if (f.name === 'Sofa') { S.box(x, y, 0, hw, hd, h / 2 - 3, S.lit(col, 0.8)); for (const s of [-1, 1]) S.box(x + s * hw * 0.44, y + 5, h - 6, hw * 0.42, hd - 9, 3, col); S.box(x, y - hd + 7, h, hw, 7, 13, col, (n, br, p) => { if (n === 2) S.many([S.patch(p, 0.49, 0.05, 0.51, 1)], 'rgba(0,0,0,0.3)'); }); for (const s of [-1, 1]) S.box(x + s * (hw - 6), y, h, 6, hd, 6, S.lit(col, 0.9)); S.box(x + hw * 0.5, y - hd + 17, h, 10, 4, 9, '#facc15', null, 0.2); }
                else if (f.name === 'Bed') { S.box(x, y, 0, hw, hd, 6, wood); S.box(x, y, 12, hw - 2, hd - 2, (h - 12) / 2, '#f8fafc'); S.box(x + 12, y, h - 7, hw - 12, hd, 3.6, col, (n, br, p) => { if (n === 4) S.many([0.2, 0.45, 0.7].map((u) => S.patch(p, u, 0, u + 0.08, 1)), 'rgba(255,255,255,0.35)'); }); S.box(x - hw + 15, y, h - 1, 10, hd * 0.6, 3, '#ffffff'); S.box(x - hw - 2, y, 0, 3, hd, 27, wood); }
                else if (f.name === 'Table') { legs(h - 5); S.box(x, y, h - 5, hw, hd, 2.5, '#c07a3a', (n, br, p) => { if (n === 4) { S.many([0.2, 0.4, 0.6, 0.8].map((v) => S.patch(p, 0, v, 1, v + 0.015)), 'rgba(60,30,8,0.45)'); S.face(S.patch(p, 0.3, 0.2, 0.7, 0.8), '#e8edf5'); S.many([0, 1, 2].map((k) => S.patch(p, 0.32 + k * 0.13, 0.24, 0.42 + k * 0.13, 0.76)), '#ef4444'); } }); }
                else if (f.name === 'Ottoman') { S.box(x, y, 0, hw - 4, hd - 4, 3, wood); S.box(x, y, 6, hw, hd, (h - 6) / 2, col, (n, br, p) => { if (n === 4) { S.many([S.patch(p, 0.49, 0, 0.51, 1), S.patch(p, 0, 0.49, 1, 0.51)], 'rgba(120,10,70,0.4)'); S.face(S.patch(p, 0.46, 0.45, 0.54, 0.55), '#fde047'); } }); }
                else if (f.name === 'Counter') { S.box(x, y, 0, hw - 3, hd - 3, h / 2 - 2, col, (n, br, p) => { if (n === 2) for (const u of [0.05, 0.36, 0.67]) { S.face(S.patch(p, u, 0.12, u + 0.27, 0.88), S.lit(col, 1.2)); S.face(S.patch(p, u + 0.11, 0.7, u + 0.17, 0.78), '#f8fafc'); } }); S.box(x, y, h - 4, hw, hd, 2, '#f4f1ea', (n, br, p) => { if (n === 4) S.face(S.patch(p, 0.62, 0.55, 0.9, 0.9), '#94a3b8'); }); S.box(x - hw + 13, y - hd + 10, h, 7, 6, 9, '#dc2626'); }
                else if (f.name === 'Desk') { legs(h - 4); S.box(x, y, h - 4, hw, hd, 2, '#d9a441'); S.box(x - hw + 16, y, 4, 13, hd - 5, (h - 8) / 2, '#b07f28', (n, br, p) => { if (n === 2) S.many([0.3, 0.64].map((v) => S.patch(p, 0.1, v, 0.9, v + 0.05)), '#5b3a10'); }); S.box(x + 14, y - hd + 9, h + 4, 17, 2, 10, '#1f2937', (n, br, p) => { if (n === 2) S.face(S.patch(p, 0.06, 0.08, 0.94, 0.92), '#38bdf8'); }); S.box(x + 14, y - hd + 9, h, 5, 4, 2, '#374151'); }
                else { const open = keysGot >= keysNeed; S.box(x, y, 0, hw, hd, h / 2, '#8a5a30'); S.box(x, y, h - 1, hw, hd, 1, col, (n, br, p) => { if (n === 4) { S.face(S.patch(p, 0.08, 0.08, 0.92, 0.92), '#86efac'); S.face(S.patch(p, 0.16, 0.16, 0.84, 0.84), col); } }); const z = h; S.box(x, y - 26, z, 26, 4, 36, '#6b4526'); S.face([[x - 19, y - 21.6, z], [x + 19, y - 21.6, z], [x + 19, y - 21.6, z + 64], [x - 19, y - 21.6, z + 64]], open ? '#fff7c2' : '#9a6233', '#fde047', 1.4); if (open) { S.face([[x - 19, y - 21, z], [x - 19, y - 1, z + 1], [x - 19, y - 1, z + 62], [x - 19, y - 21, z + 64]], '#22c55e'); } else { S.many([[[x - 14, y - 21, z + 8], [x + 14, y - 21, z + 8], [x + 14, y - 21, z + 30], [x - 14, y - 21, z + 30]], [[x - 14, y - 21, z + 36], [x + 14, y - 21, z + 36], [x + 14, y - 21, z + 58], [x - 14, y - 21, z + 58]]], '#84522a'); S.ball(x + 13, y - 20, z + 32, 3, '#facc15'); } }
            }
            function draw(overlayTitle = '', overlaySub = '', accent = '#f97316') {
                const C3 = global.Cube3D;
                const use3D = Boolean(C3 && C3.isEnabled('floorislava'));
                ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, W, H);
                if (use3D && S) {
                    S.begin(); S.still('room', livingRoom); const t = animT, glow = [], hot = [];
                    // the lava moves: bright veins, bubbles that grow and pop
                    for (let i = 0; i < 44; i++) { const x = 40 + (i * 157) % (W - 90), y = 56 + (i * 89) % (H - 100), w = 16 + (i * 13) % 26, h = 4 + Math.sin(t * 1.6 + i) * 3; (i % 2 ? glow : hot).push([[x - w, y + Math.sin(t + i) * 5, 0.5], [x, y - h, 0.5], [x + w, y + Math.cos(t + i) * 5, 0.5], [x, y + h, 0.5]]); } S.many(glow, 'rgba(255,214,70,0.55)'); S.many(hot, 'rgba(255,120,20,0.6)');
                    for (let i = 0; i < 16; i++) { const k = (t * 0.5 + i * 0.37) % 1, x = 50 + (i * 211) % (W - 100), y = 70 + (i * 131) % (H - 130); S.add(x, y, 0, () => { if (k < 0.8) S.ball(x, y, 2, 3 + k * 12, '#ffb02e', 0.7); else S.band(x, y, 1, 10 + (k - 0.8) * 60, 13 + (k - 0.8) * 70, 'rgba(255,226,120,0.8)', 1, 16); }); }
                    for (const f of furniture) S.add(f.x, f.y - f.d * 0.32, -6, () => piece(f));
                    for (const k of keyItems) if (!k.got) { const x = k.f.x, y = k.f.y, z = k.f.h + 20 + Math.sin(t * 5) * 4; S.add(x, y, z, () => { S.shadow(x, y, k.f.h, 9, 0.3); const f = S.frame(x, y, z, t * 2.2), g = '#facc15'; f.put(0, 0, 9, 7, 2, 2, g).put(0, 0, 1, 7, 2, 2, g).put(-6, 0, 5, 2, 2, 4, g).put(6, 0, 5, 2, 2, 4, g).put(0, 0, -8, 1.8, 1.8, 8, '#eab308').put(4, 0, -13, 3, 1.6, 1.4, g).put(4, 0, -8, 3, 1.6, 1.4, g); f.draw(); }); }
                    const sup = getSupportHeight(p.x, p.y); S.person({ x: p.x, y: p.y, z: p.z, floor: sup, me: true, size: 0.95, shirt: '#22c55e', pants: '#1e3a8a', pose: p.z > sup + 3 ? 'cheer' : '' }, canvas);
                    S.end(); const open = keysGot >= keysNeed; S.words(open ? '🚪 ESCAPE!' : `🔒 ${keysGot}/${keysNeed}`, door.x, door.y - 26, 104, 15, open ? '#4ade80' : '#fde047');
                    ctx.save(); ctx.fillStyle = 'rgba(255,170,60,0.9)'; for (let i = 0; i < 26; i++) { const k = (t * 0.35 + i * 0.137) % 1, x = (i * 97 + Math.sin(t * 2 + i) * 14) % W; ctx.globalAlpha = 1 - k; ctx.fillRect(x, H - k * H * 0.8, 3, 3); } ctx.restore();
                } else {
                    ctx.fillStyle = '#ea580c'; ctx.fillRect(0, 0, W, H);
                    for (const f of furniture) {
                        ctx.fillStyle = f.col; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                        ctx.fillRect(f.x - f.w / 2, f.y - f.d / 2, f.w, f.d); ctx.strokeRect(f.x - f.w / 2, f.y - f.d / 2, f.w, f.d);
                    }
                    for (const k of keyItems) if (!k.got) { ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔑', k.f.x, k.f.y + 6); }
                    drawMiniCubie(ctx, p.x, p.y - p.z * 0.4, 28);
                }
                if (active && !overlayTitle) { // the jump button and the stick under the finger
                    ctx.save(); ctx.globalAlpha = jumpHeld !== false ? 0.95 : 0.7; ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#dcfce7'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(JUMP_BTN.x, JUMP_BTN.y, JUMP_BTN.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ffffff'; ctx.font = '800 19px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('JUMP', JUMP_BTN.x, JUMP_BTN.y);
                    if (drag && drag.far > 9) { ctx.globalAlpha = 0.45; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(drag.sx, drag.sy, 52, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(drag.sx + drag.dx * 40, drag.sy + drag.dy * 40, 20, 0, Math.PI * 2); ctx.fill(); }
                    ctx.restore();
                }
                if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            }

            function loop(ts) {
                if (!active || paused) return;
                const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
                lastTs = ts; update(dt); if (!active) return; draw(); raf = requestAnimationFrame(loop);
            }
            function renderIdle() { buildRoom(1); draw('🌋 FLOOR IS LAVA 3D!', 'WASD/Drag Move • Space/Tap Jump across 3D Sofas & Tables • Grab 🔑 Keys to Escape!', '#f97316'); }

            // One finger (or the mouse) steers. The button, or any second finger, jumps, and you go on running
            canvas.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                if (!active) { start(); return; }
                if (paused) { togglePause(); return; }
                const pt = getCanvasPoint(canvas, e);
                if (drag || Math.hypot(pt.x - JUMP_BTN.x, pt.y - JUMP_BTN.y) < JUMP_BTN.r + 14) { jump(); jumpHeld = e.pointerId; return; }
                drag = { id: e.pointerId, sx: pt.x, sy: pt.y, dx: 0, dy: 0, at: animT, far: 0 };
                try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            });
            canvas.addEventListener('pointermove', (e) => {
                if (!drag || e.pointerId !== drag.id || !active || paused) return;
                const pt = getCanvasPoint(canvas, e), x = pt.x - drag.sx, y = pt.y - drag.sy, m = Math.hypot(x, y);
                drag.dx = x / Math.max(36, m); drag.dy = y / Math.max(36, m); drag.far = Math.max(drag.far, m);
                if (m > 60) { drag.sx = pt.x - x / m * 60; drag.sy = pt.y - y / m * 60; } // the stick follows the finger, so you can turn at once
            });
            const letGo = (e) => {
                if (jumpHeld === e.pointerId) jumpHeld = false;
                if (drag && e.pointerId === drag.id) { if (e.type === 'pointerup' && drag.far < 9 && animT - drag.at < 0.35) jump(); drag = null; }
            };
            for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, letGo);
            window.addEventListener('keydown', (e) => {
                if (!isPanelActive('floorislava') || isTypingTarget(e)) return;
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
                if (e.code === 'KeyP') { togglePause(); return; }
                if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
                if (e.code === 'Space') { if (!e.repeat) jump(); jumpHeld = 'key'; }
                keys[e.code] = true;
            });
            window.addEventListener('keyup', (e) => { keys[e.code] = false; if (e.code === 'Space' && jumpHeld === 'key') jumpHeld = false; });
            window.addEventListener('blur', () => { for (const k of Object.keys(keys)) keys[k] = false; drag = null; jumpHeld = false; });

            if (global.Cube3D) global.Cube3D.mountToggle('floorislava', () => { if (!active) renderIdle(); else draw(); });
            global.__getLavaRoomState = () => ({ p, furniture, keyItems, room, lives, keysGot, keysNeed, drag, active, support: getSupportHeight(p.x, p.y), put(x, y, z) { p.x = x; p.y = y; p.z = z; p.vx = p.vy = p.vz = 0; } });
            registerGame('floorislava', {
                start, togglePause,
                stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
                isActive: () => active, isPaused: () => paused, renderIdle,
                reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
            });
        })();

        // =====================================================================
        // GAME #183: 🏰 CASTLE CATAPULT SIEGE (siegecatapult)
        // Aim a 3D Medieval Catapult (Boulder / Fireball / Cluster Bomb) to smash
        // 3D Stone & Wood Castle Towers and topple all Crown Knights!
        // =====================================================================
        (function initSiegeCatapult() {
            const canvas = document.getElementById('canvas-siegecatapult');
            const ctx = canvas ? canvas.getContext('2d') : null;
            if (!canvas || !ctx) return;

            const W = canvas.width, H = canvas.height;
            const BEST_KEY = 'cube_siegecatapult_best';
            const GROUND_Y = H - 56;
            const CAT_X = 110, CAT_Y = GROUND_Y - 18;

            let active = false, paused = false, raf = null, lastTs = 0;
            let score = 0, best = readBestScore(BEST_KEY), level = 1, ammoLeft = 6, ammoType = 0;
            const AMMO = [
                { name: 'Boulder', icon: '🪨', col: '#94a3b8', r: 12, dmg: 2 },
                { name: 'Fireball', icon: '🔥', col: '#f97316', r: 13, dmg: 3, blast: 68 },
                { name: 'Cluster', icon: '💣', col: '#a855f7', r: 11, dmg: 2, split: true }
            ];
            let blocks = [], knights = [], projs = [], parts = [], drag = null, armAnim = 0;

            function updateHud() {
                setElText('siegecatapult-score', score);
                setElText('siegecatapult-stat2', `Castle ${level} • ${AMMO[ammoType].icon} ×${ammoLeft}`);
                setElText('siegecatapult-stat3', `👑 ${knights.filter(k => k.alive).length} left`);
                setElText('siegecatapult-best', best);
            }

            function buildCastle(lv) {
                level = lv; ammoLeft = 5 + Math.min(4, Math.floor(lv / 2));
                blocks = []; knights = []; projs = []; parts = [];
                const cols = Math.min(4, 2 + Math.floor((lv - 1) / 2));
                const baseX = W - 260;
                for (let c = 0; c < cols; c++) {
                    const tx = baseX + c * 54;
                    const tiers = 2 + ((c + lv) % 2);
                    for (let t = 0; t < tiers; t++) {
                        const isKeg = (t === 0 && c === 1);
                        blocks.push({
                            x: tx, y: GROUND_Y - 46 * (t + 1), w: 46, h: 44,
                            hp: isKeg ? 1 : (t === 0 ? 2 : 1),
                            kind: isKeg ? 'keg' : (t % 2 === 0 ? 'stone' : 'wood')
                        });
                    }
                    knights.push({ x: tx + 23, y: GROUND_Y - 46 * tiers - 14, alive: true });
                }
                updateHud();
            }

            function start() {
                safeAudio(); if (raf) cancelAnimationFrame(raf);
                pauseOthersClean('siegecatapult');
                active = true; paused = false; score = 0; ammoType = 0;
                buildCastle(1);
                const pb = document.getElementById('btn-siegecatapult-pause');
                if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; }
                safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }

            function togglePause() {
                if (!active) return; paused = !paused;
                const pb = document.getElementById('btn-siegecatapult-pause');
                if (paused) { if (raf) cancelAnimationFrame(raf); if (pb) { pb.classList.add('paused'); pb.textContent = '▶ Resume'; } draw('⏸️ PAUSED', 'Press P or Resume!'); }
                else { if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; } lastTs = performance.now(); raf = requestAnimationFrame(loop); }
            }

            function fireShot(vx, vy) {
                if (ammoLeft <= 0) return;
                ammoLeft--; armAnim = 1.0;
                const cfg = AMMO[ammoType];
                projs.push({ x: CAT_X + 16, y: CAT_Y - 24, vx, vy, r: cfg.r, col: cfg.col, dmg: cfg.dmg, blast: cfg.blast || 0, split: Boolean(cfg.split), didSplit: false });
                ammoType = (ammoType + 1) % AMMO.length;
                safeSfx('jump'); updateHud();
            }

            function explodeAt(ex, ey, rad) {
                safeSfx('explosion');
                for (let i = 0; i < 16; i++) {
                    const a = Math.random() * Math.PI * 2, s = 80 + Math.random() * 190;
                    parts.push({ x: ex, y: ey, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, col: '#fb923c', life: 0.45 });
                }
                for (let i = blocks.length - 1; i >= 0; i--) {
                    const b = blocks[i];
                    if (Math.hypot(b.x + b.w / 2 - ex, b.y + b.h / 2 - ey) < rad + 26) {
                        const wasKeg = b.kind === 'keg';
                        blocks.splice(i, 1); score += 25;
                        if (wasKeg) explodeAt(b.x + b.w / 2, b.y + b.h / 2, 82);
                    }
                }
                for (const k of knights) {
                    if (k.alive && Math.hypot(k.x - ex, k.y - ey) < rad + 24) {
                        k.alive = false; score += 80; safeCoins(3, 'Knight Toppled!', 'siegecatapult', true);
                    }
                }
            }

            function update(dt) {
                if (armAnim > 0) armAnim = Math.max(0, armAnim - dt * 3.5);
                for (let i = projs.length - 1; i >= 0; i--) {
                    const pr = projs[i];
                    pr.vy += 560 * dt;
                    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
                    if (pr.split && !pr.didSplit && pr.vy > -40 && pr.x > W * 0.42) {
                        pr.didSplit = true;
                        projs.push({ x: pr.x, y: pr.y, vx: pr.vx * 1.05, vy: pr.vy - 95, r: 9, col: '#c084fc', dmg: 2, blast: 42, split: false, didSplit: true });
                        projs.push({ x: pr.x, y: pr.y, vx: pr.vx * 0.94, vy: pr.vy + 75, r: 9, col: '#c084fc', dmg: 2, blast: 42, split: false, didSplit: true });
                    }
                    let hit = false;
                    for (let j = blocks.length - 1; j >= 0; j--) {
                        const b = blocks[j];
                        if (pr.x + pr.r > b.x && pr.x - pr.r < b.x + b.w && pr.y + pr.r > b.y && pr.y - pr.r < b.y + b.h) {
                            hit = true;
                            b.hp -= pr.dmg;
                            if (b.kind === 'keg' || pr.blast > 0) explodeAt(pr.x, pr.y, pr.blast || 78);
                            if (b.hp <= 0) { blocks.splice(j, 1); score += 20; safeSfx('brick'); }
                            break;
                        }
                    }
                    for (const k of knights) {
                        if (k.alive && Math.hypot(pr.x - k.x, pr.y - k.y) < pr.r + 16) {
                            k.alive = false; score += 80; hit = true;
                            safeCoins(3, 'Direct Siege Hit!', 'siegecatapult', true);
                            if (pr.blast > 0) explodeAt(pr.x, pr.y, pr.blast);
                        }
                    }
                    if (hit || pr.y > GROUND_Y || pr.x > W + 30) {
                        if (pr.blast > 0 && pr.y >= GROUND_Y) explodeAt(pr.x, GROUND_Y - 10, pr.blast);
                        projs.splice(i, 1);
                    }
                }
                // Gravity on unsupported blocks & knights
                for (const b of blocks) {
                    const hasBelow = b.y + b.h >= GROUND_Y - 2 || blocks.some(o => o !== b && Math.abs(o.x - b.x) < 28 && o.y >= b.y + b.h - 4 && o.y <= b.y + b.h + 8);
                    if (!hasBelow) b.y = Math.min(GROUND_Y - b.h, b.y + 240 * dt);
                }
                for (const k of knights) {
                    if (!k.alive) continue;
                    const supported = k.y + 14 >= GROUND_Y - 2 || blocks.some(b => Math.abs(b.x + b.w / 2 - k.x) < 26 && Math.abs(b.y - (k.y + 14)) < 10);
                    if (!supported) {
                        k.y += 280 * dt;
                        if (k.y >= GROUND_Y - 14) { k.alive = false; score += 70; safeSfx('bonk'); }
                    }
                }
                for (let i = parts.length - 1; i >= 0; i--) {
                    const pt = parts[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 420 * dt; pt.life -= dt;
                    if (pt.life <= 0) parts.splice(i, 1);
                }
                if (knights.every(k => !k.alive) && projs.length === 0) {
                    score += 150 + ammoLeft * 25;
                    safeCoins(12, `Castle ${level} Demolished!`, 'siegecatapult', false);
                    safeSfx('fanfare'); safeConfetti(24);
                    buildCastle(level + 1);
                } else if (ammoLeft <= 0 && projs.length === 0) {
                    active = false; if (raf) cancelAnimationFrame(raf);
                    best = saveBestScore(BEST_KEY, score, 'siegecatapult-best');
                    safeSfx('crash');
                    draw('🏰 OUT OF AMMO!', `Reached Castle ${level} • Score: ${score} • Tap START to try again!`, '#f87171');
                    return;
                }
                if (score > best) best = saveBestScore(BEST_KEY, score, 'siegecatapult-best');
                updateHud();
            }

            function draw(overlayTitle = '', overlaySub = '', accent = '#facc15') {
                const C3 = global.Cube3D;
                const use3D = Boolean(C3 && C3.isEnabled('siegecatapult'));
                const GPU = use3D ? global.CubeGPU : null;
                if (GPU) GPU.beginScene(ctx, W, H, { clear: '#0284c7' });
                if (use3D) {
                    C3.drawGradientRect(ctx, 0, 0, W, GROUND_Y, '#0284c7', '#bae6fd');
                    C3.drawRect(ctx, 0, GROUND_Y, W, H - GROUND_Y, '#15803d', null);
                    C3.drawQuad(ctx, [{ x: 0, y: GROUND_Y }, { x: W, y: GROUND_Y }, { x: W, y: GROUND_Y - 16 }, { x: 0, y: GROUND_Y - 16 }], '#22c55e', null);
                    C3.drawObbyBox3D(ctx, CAT_X - 32, CAT_Y, 64, 18, 12, 9, '#92400e', { top: '#b45309', side: '#78350f' });
                    const armAng = -2.2 + armAnim * 1.4;
                    C3.drawLine(ctx, CAT_X, CAT_Y, CAT_X + Math.cos(armAng) * 44, CAT_Y + Math.sin(armAng) * 44, '#d97706', 6);
                    if (drag) {
                        const vx = Math.max(180, Math.min(720, (drag.sx - drag.cx) * 3.8));
                        const vy = Math.max(-620, Math.min(-160, (drag.sy - drag.cy) * 3.8));
                        for (let t = 0.08; t < 1.1; t += 0.09) {
                            const tx = CAT_X + 16 + vx * t, ty = CAT_Y - 24 + vy * t + 0.5 * 560 * t * t;
                            if (ty < GROUND_Y) C3.drawEllipse(ctx, tx, ty, 3.5, 3.5, 'rgba(254, 240, 138, 0.85)', null, 0, 10);
                        }
                    }
                    const kegIcons = [];
                    const real = global.CubeProps?.ready(); if (real && GPU) GPU.endScene(ctx);
                    if (real) for (const [tx, s] of [[60, 120], [235, 96], [330, 130], [W - 40, 110]]) global.CubeProps.draw(ctx, s > 115 ? 'tree' : 'pine', tx, GROUND_Y - 8 - s * 0.46, s, { shadow: 0.46 });
                    for (const b of blocks) {
                        if (real && global.CubeProps.fit(ctx, b.kind === 'keg' ? 'barrel' : 'crate', b.x + b.w / 2 + 2, b.y + b.h / 2 - 2, b.w + 4, b.h + 4, { colors: ['#d8262f'] })) { if (b.kind === 'stone') { ctx.fillStyle = 'rgba(120,132,150,0.72)'; ctx.fillRect(b.x + 1, b.y + 1, b.w - 1, b.h - 1); } continue; }
                        const col = b.kind === 'keg' ? '#dc2626' : (b.kind === 'stone' ? '#64748b' : '#b45309');
                        C3.drawObbyBox3D(ctx, b.x, b.y, b.w, b.h, 14, 10, col);
                        if (b.kind === 'keg') kegIcons.push({ x: b.x + b.w / 2, y: b.y + 26 });
                    }
                    for (const pr of projs) if (!(real && global.CubeProps.draw(ctx, 'rock', pr.x, pr.y, pr.r * 2.3, { angle: pr.x * 0.04 }))) C3.drawEllipse(ctx, pr.x, pr.y, pr.r, pr.r, pr.col, '#0f172a', 2, 16);
                    for (const pt of parts) C3.drawRect(ctx, pt.x - 3, pt.y - 3, 6, 6, pt.col, null);
                    if (GPU) GPU.endScene(ctx);
                    for (const kg of kegIcons) {
                        ctx.fillStyle = '#fde047'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
                        ctx.fillText('🧨', kg.x, kg.y);
                    }
                    for (const k of knights) {
                        if (!k.alive) continue;
                        drawMiniCubie(ctx, k.x, k.y, 26, { stickers: ['#94a3b8', '#ef4444', '#facc15', '#475569'] });
                        ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👑', k.x, k.y - 16);
                    }
                } else {
                    const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
                    sky.addColorStop(0, '#0284c7'); sky.addColorStop(1, '#bae6fd');
                    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, GROUND_Y);
                    ctx.fillStyle = '#15803d'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
                    ctx.fillStyle = '#92400e'; ctx.fillRect(CAT_X - 30, CAT_Y, 60, 18);
                    ctx.strokeStyle = '#d97706'; ctx.lineWidth = 6;
                    const armAng = -2.2 + armAnim * 1.4;
                    ctx.beginPath(); ctx.moveTo(CAT_X, CAT_Y); ctx.lineTo(CAT_X + Math.cos(armAng) * 44, CAT_Y + Math.sin(armAng) * 44); ctx.stroke();
                    if (drag) {
                        const vx = Math.max(180, Math.min(720, (drag.sx - drag.cx) * 3.8));
                        const vy = Math.max(-620, Math.min(-160, (drag.sy - drag.cy) * 3.8));
                        ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
                        for (let t = 0.08; t < 1.1; t += 0.09) {
                            const tx = CAT_X + 16 + vx * t, ty = CAT_Y - 24 + vy * t + 0.5 * 560 * t * t;
                            if (ty < GROUND_Y) { ctx.beginPath(); ctx.arc(tx, ty, 3.5, 0, Math.PI * 2); ctx.fill(); }
                        }
                    }
                    for (const b of blocks) {
                        const col = b.kind === 'keg' ? '#dc2626' : (b.kind === 'stone' ? '#64748b' : '#b45309');
                        ctx.fillStyle = col; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeStyle = '#0f172a'; ctx.strokeRect(b.x, b.y, b.w, b.h);
                        if (b.kind === 'keg') { ctx.fillStyle = '#fde047'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🧨', b.x + b.w / 2, b.y + 26); }
                    }
                    for (const k of knights) {
                        if (!k.alive) continue;
                        drawMiniCubie(ctx, k.x, k.y, 26, { stickers: ['#94a3b8', '#ef4444', '#facc15', '#475569'] });
                        ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('👑', k.x, k.y - 16);
                    }
                    for (const pr of projs) {
                        ctx.fillStyle = pr.col; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    }
                    for (const pt of parts) { ctx.fillStyle = pt.col; ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6); }
                }
                if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            }

            function loop(ts) {
                if (!active || paused) return;
                const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
                lastTs = ts; update(dt); if (!active) return; draw(); raf = requestAnimationFrame(loop);
            }
            function renderIdle() { buildCastle(1); draw('🏰 CASTLE CATAPULT 3D!', 'Pull back & release (or Space) to launch Boulders, Fireballs & Cluster Bombs!', '#facc15'); }

            canvas.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                if (!active) { start(); return; }
                if (paused) { togglePause(); return; }
                const pt = getCanvasPoint(canvas, e);
                drag = { sx: pt.x, sy: pt.y, cx: pt.x, cy: pt.y };
            });
            canvas.addEventListener('pointermove', (e) => {
                if (!drag || !active || paused) return;
                const pt = getCanvasPoint(canvas, e);
                drag.cx = pt.x; drag.cy = pt.y;
            });
            canvas.addEventListener('pointerup', () => {
                if (!drag || !active || paused) { drag = null; return; }
                const vx = Math.max(220, Math.min(720, (drag.sx - drag.cx) * 3.8));
                const vy = Math.max(-620, Math.min(-180, (drag.sy - drag.cy) * 3.8));
                drag = null;
                fireShot(vx, vy);
            });
            window.addEventListener('keydown', (e) => {
                if (!isPanelActive('siegecatapult') || isTypingTarget(e)) return;
                if (e.code === 'KeyP') { togglePause(); return; }
                if (e.code === 'Space') { e.preventDefault(); if (!active) start(); else if (!e.repeat) fireShot(465, -420); }
            });

            if (global.Cube3D) global.Cube3D.mountToggle('siegecatapult', () => { if (!active) renderIdle(); else draw(); });
            registerGame('siegecatapult', {
                start, togglePause,
                stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
                isActive: () => active, isPaused: () => paused, renderIdle,
                reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
            });
        })();

        // =====================================================================
        // GAME #184: 🛸 UFO TRACTOR BEAM RUSH (ufoabduct)
        // Pilot a 3D Flying Saucer over a moonlit farm, shine your 3D Cone Beam
        // to levitate Cows & Golden Cubes while dodging Police Choppers!
        // =====================================================================
        (function initUfoAbduct() {
            const canvas = document.getElementById('canvas-ufoabduct');
            const ctx = canvas ? canvas.getContext('2d') : null;
            if (!canvas || !ctx) return;

            const W = canvas.width, H = canvas.height;
            const BEST_KEY = 'cube_ufoabduct_best';

            let active = false, paused = false, raf = null, lastTs = 0;
            let score = 0, best = readBestScore(BEST_KEY), abducted = 0, lives = 3, animT = 0;
            let ufo = { x: W / 2, y: H / 2, beam: false };
            let targets = [], choppers = [];
            const keys = Object.create(null);
            let ptr = null;

            function getCam() {
                const C3 = global.Cube3D;
                return C3 ? C3.makeTiltedCam(W, H, {
                    screenCy: H * 0.56, depthBase: 2.9, tiltStrength: 0.55,
                    scaleX: 0.88, tiltY: 0.72, heightScale: 0.92
                }) : null;
            }

            function updateHud() {
                setElText('ufoabduct-score', score);
                setElText('ufoabduct-stat2', `🐄 ${abducted} Beamed`);
                setElText('ufoabduct-stat3', lives > 0 ? '❤️'.repeat(lives) : '💀');
                setElText('ufoabduct-best', best);
            }

            function spawnTargets() {
                while (targets.length < 7) {
                    const gold = Math.random() < 0.25;
                    targets.push({
                        x: 90 + Math.random() * (W - 180),
                        y: 90 + Math.random() * (H - 180),
                        z: 0, gold,
                        vx: (Math.random() - 0.5) * 28,
                        vy: (Math.random() - 0.5) * 22
                    });
                }
            }

            function start() {
                safeAudio(); if (raf) cancelAnimationFrame(raf);
                pauseOthersClean('ufoabduct');
                active = true; paused = false; score = 0; abducted = 0; lives = 3;
                ufo = { x: W / 2, y: H / 2, beam: false };
                targets = []; spawnTargets();
                choppers = [
                    { x: 120, y: 120, vx: 85, vy: 60 },
                    { x: W - 120, y: H - 120, vx: -90, vy: -55 }
                ];
                const pb = document.getElementById('btn-ufoabduct-pause');
                if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; }
                updateHud(); safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }

            function togglePause() {
                if (!active) return; paused = !paused;
                const pb = document.getElementById('btn-ufoabduct-pause');
                if (paused) { if (raf) cancelAnimationFrame(raf); if (pb) { pb.classList.add('paused'); pb.textContent = '▶ Resume'; } draw('⏸️ PAUSED', 'Press P or Resume!'); }
                else { if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; } lastTs = performance.now(); raf = requestAnimationFrame(loop); }
            }

            function update(dt) {
                animT += dt;
                let mx = 0, my = 0;
                if (keys.KeyD || keys.ArrowRight) mx += 1;
                if (keys.KeyA || keys.ArrowLeft) mx -= 1;
                if (keys.KeyS || keys.ArrowDown) my += 1;
                if (keys.KeyW || keys.ArrowUp) my -= 1;
                if (ptr) {
                    const dx = ptr.x - ufo.x, dy = ptr.y - ufo.y;
                    if (Math.hypot(dx, dy) > 10) { mx = dx / 70; my = dy / 70; }
                }
                const ml = Math.hypot(mx, my);
                if (ml > 0.05) {
                    ufo.x = Math.max(48, Math.min(W - 48, ufo.x + (mx / Math.max(1, ml)) * 255 * dt));
                    ufo.y = Math.max(54, Math.min(H - 54, ufo.y + (my / Math.max(1, ml)) * 255 * dt));
                }
                ufo.beam = Boolean(keys.Space || ptr);

                for (let i = targets.length - 1; i >= 0; i--) {
                    const t = targets[i];
                    const d = Math.hypot(t.x - ufo.x, t.y - ufo.y);
                    if (ufo.beam && d < 64) {
                        t.x += (ufo.x - t.x) * Math.min(1, dt * 6);
                        t.y += (ufo.y - t.y) * Math.min(1, dt * 6);
                        t.z += 125 * dt;
                        if (t.z >= 96) {
                            targets.splice(i, 1);
                            abducted++;
                            score += t.gold ? 80 : 30;
                            safeCoins(t.gold ? 4 : 1, t.gold ? 'Golden Cube Abducted!' : 'Cow Beamed!', 'ufoabduct', true);
                            continue;
                        }
                    } else {
                        t.z = Math.max(0, t.z - 160 * dt);
                        t.x += t.vx * dt; t.y += t.vy * dt;
                        if (t.x < 70 || t.x > W - 70) t.vx *= -1;
                        if (t.y < 70 || t.y > H - 70) t.vy *= -1;
                    }
                }
                spawnTargets();

                for (const ch of choppers) {
                    ch.x += ch.vx * dt; ch.y += ch.vy * dt;
                    if (ch.x < 50 || ch.x > W - 50) ch.vx *= -1;
                    if (ch.y < 50 || ch.y > H - 50) ch.vy *= -1;
                    if (Math.hypot(ch.x - ufo.x, ch.y - ufo.y) < 34) {
                        ch.x = ch.x < W / 2 ? W - 65 : 65;
                        lives--; safeSfx('bonk'); updateHud();
                        if (lives <= 0) {
                            active = false; if (raf) cancelAnimationFrame(raf);
                            best = saveBestScore(BEST_KEY, score, 'ufoabduct-best');
                            safeSfx('crash');
                            draw('🛸 UFO INTERCEPTED!', `Beamed ${abducted} Targets • Score: ${score}`, '#f87171');
                            return;
                        }
                    }
                }
                if (score > best) best = saveBestScore(BEST_KEY, score, 'ufoabduct-best');
                updateHud();
            }

            function draw(overlayTitle = '', overlaySub = '', accent = '#38bdf8') {
                const C3 = global.Cube3D;
                const use3D = Boolean(C3 && C3.isEnabled('ufoabduct'));
                ctx.fillStyle = '#050816'; ctx.fillRect(0, 0, W, H);
                if (use3D) {
                    const cam = getCam();
                    const GPU = global.CubeGPU;
                    if (GPU) GPU.beginScene(ctx, W, H, { clear: '#050816' });
                    // Moonlit 3D Farm Pasture & Red Barn
                    C3.drawBox(ctx, cam, 30, 36, W - 30, H - 30, -16, 0, '#14532d', { top: '#166534', front: '#052e16', stroke: '#22c55e' });
                    C3.drawBox(ctx, cam, 54, 52, 128, 108, 0, 44, '#b91c1c', { top: '#dc2626', stroke: '#fef08a' });
                    // Targets (Cows & Golden Cubes rising smoothly in 3D Z!)
                    const real = global.CubeProps?.ready(), sprites = [];
                    const show = (name, x, y, z, size, o) => { const q = cam.project(x, y, z); sprites.push([name, q.x, q.y, size * q.s, o]); };
                    if (real) for (const [tx, ty] of [[200, 60], [330, 48], [470, 56], [620, 50], [W - 60, 120], [W - 54, 250], [52, 260], [64, 380]]) show((tx + ty) % 4 ? 'pine' : 'tree', tx, ty, 26, 74, { shadow: 0.46 });
                    for (const t of targets) {
                        C3.drawShadow(ctx, cam, t.x, t.y, 12, 9, 0.36);
                        if (real) { show(t.gold ? 'cube' : 'cow', t.x, t.y, t.z + 12, t.gold ? 34 : 46, t.gold ? { colors: ['#7a5200', '#ffd23a', '#ffc21a', '#ffe27a', '#f5ad12'] } : { flip: t.x > ufo.x, angle: Math.min(0.6, t.z * 0.01) }); continue; }
                        if (t.gold) C3.drawRubikCube3D(ctx, cam, t.x, t.y, t.z, 22, { topColors: ['#fde047','#f59e0b','#fde047','#f59e0b','#ffffff','#f59e0b','#fde047','#f59e0b','#fde047'] });
                        else {
                            C3.drawBox(ctx, cam, t.x - 10, t.y - 7, t.x + 10, t.y + 7, t.z, t.z + 14, '#f8fafc', { top: '#ffffff', front: '#e2e8f0', stroke: '#0f172a' });
                        }
                    }
                    // Glowing Translucent 3D Tractor Beam Cone!
                    const uTop = cam.project(ufo.x, ufo.y, 104);
                    const uGround = cam.project(ufo.x, ufo.y, 0);
                    if (ufo.beam) {
                        C3.drawQuad(ctx, [
                            { x: uTop.x - 16, y: uTop.y }, { x: uTop.x + 16, y: uTop.y },
                            { x: uGround.x + 56 * uGround.sx, y: uGround.y }, { x: uGround.x - 56 * uGround.sx, y: uGround.y }
                        ], 'rgba(56, 189, 248, 0.32)', null);
                        C3.drawQuad(ctx, [
                            { x: uTop.x - 12, y: uTop.y }, { x: uTop.x + 12, y: uTop.y },
                            { x: (uTop.x + uGround.x) * 0.5 + 32 * uGround.sx, y: (uTop.y + uGround.y) * 0.5 },
                            { x: (uTop.x + uGround.x) * 0.5 - 32 * uGround.sx, y: (uTop.y + uGround.y) * 0.5 }
                        ], 'rgba(56, 189, 248, 0.34)', null);
                    }
                    // Police Choppers
                    for (const ch of choppers) {
                        C3.drawShadow(ctx, cam, ch.x, ch.y, 16, 10, 0.3);
                        if (real) show('heli', ch.x, ch.y, 92, 66, { colors: ['#26438f'], flip: ch.x > ufo.x }); else C3.drawCylinder3D(ctx, cam, ch.x, ch.y, 15, 86, 98, '#ef4444', '#1e3a8a', '#ffffff');
                    }
                    // Hovering 3D Flying Saucer!
                    C3.drawShadow(ctx, cam, ufo.x, ufo.y, 26, 18, 0.32);
                    if (real) show('saucer', ufo.x, ufo.y, 108, 98, { colors: ['#38bdf8'] });
                    else { C3.drawCylinder3D(ctx, cam, ufo.x, ufo.y, 32, 96, 106, '#94a3b8', '#475569', '#38bdf8');
                    C3.drawCylinder3D(ctx, cam, ufo.x, ufo.y, 15, 106, 118, '#38bdf8', '#0284c7', '#e0f2fe'); }
                    if (GPU) GPU.endScene(ctx);
                    for (const s of sprites) global.CubeProps.draw(ctx, s[0], s[1], s[2], s[3], s[4]);
                } else {
                    ctx.fillStyle = '#166534'; ctx.fillRect(24, 24, W - 48, H - 48);
                    for (const t of targets) { ctx.fillStyle = t.gold ? '#facc15' : '#ffffff'; ctx.fillRect(t.x - 10, t.y - 8, 20, 16); }
                    if (ufo.beam) { ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.beginPath(); ctx.arc(ufo.x, ufo.y, 60, 0, Math.PI * 2); ctx.fill(); }
                    for (const ch of choppers) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(ch.x, ch.y, 16, 0, Math.PI * 2); ctx.fill(); }
                    ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(ufo.x, ufo.y, 24, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ufo.x, ufo.y, 11, 0, Math.PI * 2); ctx.fill();
                }
                if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            }

            function loop(ts) {
                if (!active || paused) return;
                const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
                lastTs = ts; update(dt); if (!active) return; draw(); raf = requestAnimationFrame(loop);
            }
            function renderIdle() { ufo = { x: W / 2, y: H / 2, beam: true }; targets = []; spawnTargets(); choppers = []; updateHud(); draw('🛸 UFO TRACTOR BEAM 3D!', 'Hold Mouse/Finger or WASD + Space to beam up Cows & Golden Cubes • Dodge Choppers!', '#38bdf8'); }

            const mapPt = (e) => { const pt = getCanvasPoint(canvas, e); return (global.Cube3D && global.Cube3D.isEnabled('ufoabduct')) ? getCam().unproject(pt.x, pt.y) : pt; };
            canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) { start(); return; } if (paused) { togglePause(); return; } ptr = mapPt(e); });
            canvas.addEventListener('pointermove', (e) => { if (!ptr || !active || paused) return; ptr = mapPt(e); });
            canvas.addEventListener('pointerup', () => { ptr = null; });
            window.addEventListener('keydown', (e) => {
                if (!isPanelActive('ufoabduct') || isTypingTarget(e)) return;
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
                if (e.code === 'KeyP') { togglePause(); return; }
                if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
                keys[e.code] = true;
            });
            window.addEventListener('keyup', (e) => { keys[e.code] = false; });

            if (global.Cube3D) global.Cube3D.mountToggle('ufoabduct', () => { if (!active) renderIdle(); else draw(); });
            registerGame('ufoabduct', {
                start, togglePause,
                stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
                isActive: () => active, isPaused: () => paused, renderIdle,
                reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
            });
        })();

        // =====================================================================
        // GAME #185: ⛵ PIRATE SEA BATTLE (pirateship)
        // Sail a 3D Pirate Galleon around tropical islands & fire Left/Right
        // Broadside Cannon Volleys to sink Skeleton Frigates & grab Treasure!
        // =====================================================================
        (function initPirateShip() {
            const canvas = document.getElementById('canvas-pirateship');
            const ctx = canvas ? canvas.getContext('2d') : null;
            if (!canvas || !ctx) return;

            const W = canvas.width, H = canvas.height;
            const BEST_KEY = 'cube_pirateship_best';

            let active = false, paused = false, raf = null, lastTs = 0;
            let score = 0, best = readBestScore(BEST_KEY), sunk = 0, hp = 5, animT = 0;
            let ship = { x: W / 2, y: H * 0.65, ang: -Math.PI / 2, fireCd: 0 };
            let enemies = [], balls = [], chests = [], islands = [];
            const keys = Object.create(null);

            function getCam() {
                const C3 = global.Cube3D;
                return C3 ? C3.makeTiltedCam(W, H, {
                    screenCy: H * 0.54, depthBase: 2.9, tiltStrength: 0.56,
                    scaleX: 0.88, tiltY: 0.72, heightScale: 0.90
                }) : null;
            }

            function updateHud() {
                setElText('pirateship-score', score);
                setElText('pirateship-stat2', `🏴‍☠️ ${sunk} Sunk`);
                setElText('pirateship-stat3', hp > 0 ? '❤️'.repeat(hp) : '💀');
                setElText('pirateship-best', best);
            }

            function spawnEnemy() {
                const side = Math.floor(Math.random() * 4);
                const x = side === 0 ? 40 : (side === 1 ? W - 40 : 120 + Math.random() * (W - 240));
                const y = side === 2 ? 40 : (side === 3 ? H - 40 : 90 + Math.random() * (H - 180));
                enemies.push({ x, y, ang: Math.atan2(ship.y - y, ship.x - x), hp: 2, fireCd: 1.8 });
            }

            function fireBroadside() {
                if (!active || paused || ship.fireCd > 0) return;
                ship.fireCd = 0.45;
                safeSfx('explosion');
                // Fire 3-cannon broadsides from BOTH port and starboard!
                for (const dir of [-1, 1]) {
                    const a = ship.ang + dir * Math.PI * 0.5;
                    for (const spread of [-0.14, 0, 0.14]) {
                        balls.push({ x: ship.x, y: ship.y, z: 16, vx: Math.cos(a + spread) * 320, vy: Math.sin(a + spread) * 320, vz: 90, fromMe: true, life: 1.3 });
                    }
                }
            }

            function start() {
                safeAudio(); if (raf) cancelAnimationFrame(raf);
                pauseOthersClean('pirateship');
                active = true; paused = false; score = 0; sunk = 0; hp = 5;
                ship = { x: W / 2, y: H * 0.65, ang: -Math.PI / 2, fireCd: 0 };
                islands = [{ x: 185, y: 175, r: 44 }, { x: W - 195, y: 280, r: 46 }];
                enemies = []; balls = []; chests = [];
                spawnEnemy(); spawnEnemy();
                const pb = document.getElementById('btn-pirateship-pause');
                if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; }
                updateHud(); safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }

            function togglePause() {
                if (!active) return; paused = !paused;
                const pb = document.getElementById('btn-pirateship-pause');
                if (paused) { if (raf) cancelAnimationFrame(raf); if (pb) { pb.classList.add('paused'); pb.textContent = '▶ Resume'; } draw('⏸️ PAUSED', 'Press P or Resume!'); }
                else { if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; } lastTs = performance.now(); raf = requestAnimationFrame(loop); }
            }

            function update(dt) {
                animT += dt;
                if (ship.fireCd > 0) ship.fireCd = Math.max(0, ship.fireCd - dt);
                if (keys.KeyA || keys.ArrowLeft) ship.ang -= 2.6 * dt;
                if (keys.KeyD || keys.ArrowRight) ship.ang += 2.6 * dt;
                const thrust = (keys.KeyW || keys.ArrowUp) ? 175 : ((keys.KeyS || keys.ArrowDown) ? 65 : 115);
                ship.x = Math.max(46, Math.min(W - 46, ship.x + Math.cos(ship.ang) * thrust * dt));
                ship.y = Math.max(46, Math.min(H - 46, ship.y + Math.sin(ship.ang) * thrust * dt));
                for (const isl of islands) {
                    const dx = ship.x - isl.x, dy = ship.y - isl.y, d = Math.hypot(dx, dy) || 1;
                    if (d < isl.r + 22) { ship.x = isl.x + (dx / d) * (isl.r + 22); ship.y = isl.y + (dy / d) * (isl.r + 22); }
                }

                for (let i = enemies.length - 1; i >= 0; i--) {
                    const en = enemies[i];
                    const wantA = Math.atan2(ship.y - en.y, ship.x - en.x);
                    const diff = Math.atan2(Math.sin(wantA - en.ang), Math.cos(wantA - en.ang));
                    en.ang += diff * Math.min(1, dt * 2.2);
                    en.x = Math.max(40, Math.min(W - 40, en.x + Math.cos(en.ang) * 85 * dt));
                    en.y = Math.max(40, Math.min(H - 40, en.y + Math.sin(en.ang) * 85 * dt));
                    en.fireCd -= dt;
                    if (en.fireCd <= 0 && Math.hypot(ship.x - en.x, ship.y - en.y) < 340) {
                        en.fireCd = 2.1;
                        balls.push({ x: en.x, y: en.y, z: 14, vx: Math.cos(wantA) * 230, vy: Math.sin(wantA) * 230, vz: 85, fromMe: false, life: 1.8 });
                    }
                }
                while (enemies.length < Math.min(5, 2 + Math.floor(sunk / 3))) spawnEnemy();

                for (let i = balls.length - 1; i >= 0; i--) {
                    const b = balls[i];
                    b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 210 * dt; b.z = Math.max(0, b.z + b.vz * dt);
                    if (b.life <= 0 || b.z <= 0) { balls.splice(i, 1); continue; }
                    if (b.fromMe) {
                        for (let j = enemies.length - 1; j >= 0; j--) {
                            if (Math.hypot(b.x - enemies[j].x, b.y - enemies[j].y) < 26) {
                                enemies[j].hp--; balls.splice(i, 1);
                                if (enemies[j].hp <= 0) {
                                    chests.push({ x: enemies[j].x, y: enemies[j].y });
                                    enemies.splice(j, 1); sunk++; score += 90;
                                    safeCoins(3, 'Skeleton Ship Sunk!', 'pirateship', true);
                                }
                                break;
                            }
                        }
                    } else if (Math.hypot(b.x - ship.x, b.y - ship.y) < 22) {
                        balls.splice(i, 1); hp--; safeSfx('bonk'); updateHud();
                        if (hp <= 0) {
                            active = false; if (raf) cancelAnimationFrame(raf);
                            best = saveBestScore(BEST_KEY, score, 'pirateship-best');
                            safeSfx('crash');
                            draw('⚓ SHIP SUNK!', `Sunk ${sunk} Ships • Score: ${score}`, '#f87171');
                            return;
                        }
                    }
                }
                for (let i = chests.length - 1; i >= 0; i--) {
                    if (Math.hypot(ship.x - chests[i].x, ship.y - chests[i].y) < 34) {
                        chests.splice(i, 1); score += 60;
                        safeCoins(4, 'Pirate Treasure Chest!', 'pirateship', true);
                    }
                }
                if (score > best) best = saveBestScore(BEST_KEY, score, 'pirateship-best');
                updateHud();
            }

            function draw(overlayTitle = '', overlaySub = '', accent = '#38bdf8') {
                const C3 = global.Cube3D;
                const use3D = Boolean(C3 && C3.isEnabled('pirateship'));
                ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, W, H);
                if (use3D) {
                    const cam = getCam();
                    const GPU = global.CubeGPU;
                    if (GPU) GPU.beginScene(ctx, W, H, { clear: '#0369a1' });
                    C3.drawBox(ctx, cam, 20, 24, W - 20, H - 20, -16, 0, '#0284c7', { top: '#0ea5e9', front: '#075985', stroke: '#7dd3fc' });
                    // 3D Tropical Islands with Palm Trees
                    const palmQueue = [], real = global.CubeProps?.ready(), sprites = [];
                    const show = (name, x, y, z, size, o) => { const q = cam.project(x, y, z); sprites.push([name, q.x, q.y, size * q.s, o, y]); };
                    for (const isl of islands) {
                        C3.drawCylinder3D(ctx, cam, isl.x, isl.y, isl.r, 0, 10, '#fde68a', '#d97706', '#92400e');
                        C3.drawCylinder3D(ctx, cam, isl.x, isl.y, isl.r * 0.65, 10, 16, '#22c55e', '#15803d', null);
                        if (real) { show('palm', isl.x - 10, isl.y - 6, 52, 92, {}); show('palm', isl.x + 16, isl.y + 4, 44, 72, { flip: true }); show('rock', isl.x + isl.r * 0.5, isl.y + isl.r * 0.45, 14, 22, {}); continue; }
                        C3.drawCylinder3D(ctx, cam, isl.x, isl.y, 5, 16, 46, '#92400e', '#78350f', null);
                        const pt = cam.project(isl.x, isl.y, 48);
                        palmQueue.push({ x: pt.x, y: pt.y + 6 });
                    }
                    // Treasure chests
                    for (const ch of chests) {
                        if (real) { show('chest', ch.x, ch.y, 10, 36, { shadow: 0.42 }); continue; }
                        C3.drawBox(ctx, cam, ch.x - 10, ch.y - 8, ch.x + 10, ch.y + 8, 0, 14, '#f59e0b', { top: '#fde047', stroke: '#78350f' });
                    }
                    // 3D Galleons (Player & Skeleton Frigates)
                    const drawShip3D = (s, hull, sail) => {
                        if (real) { show('galleon', s.x, s.y, 26, s === ship ? 88 : 80, { colors: [sail, s === ship ? '#2f6fe0' : '#16181f'], flip: Math.cos(s.ang || 0) < 0, angle: Math.sin(animT * 2 + s.x * 0.02) * 0.05 }); return; }
                        C3.drawShadow(ctx, cam, s.x, s.y, 22, 16, 0.3);
                        C3.drawBox(ctx, cam, s.x - 18, s.y - 12, s.x + 18, s.y + 12, 0, 14, hull, { stroke: '#0f172a' });
                        C3.drawBox(ctx, cam, s.x - 3, s.y - 3, s.x + 3, s.y + 3, 14, 48, '#78350f');
                        const sL = cam.project(s.x - 14, s.y, 44), sR = cam.project(s.x + 14, s.y, 44);
                        const sBR = cam.project(s.x + 14, s.y, 20), sBL = cam.project(s.x - 14, s.y, 20);
                        C3.drawQuad(ctx, [sL, sR, sBR, sBL], sail, '#0f172a', 1.4);
                    };
                    for (const en of enemies) drawShip3D(en, '#334155', '#ef4444');
                    drawShip3D(ship, '#92400e', '#ffffff');
                    // Arcing 3D Cannonballs
                    for (const b of balls) {
                        const sh = cam.project(b.x, b.y, 0), bp = cam.project(b.x, b.y, b.z);
                        C3.drawEllipse(ctx, sh.x, sh.y, 4, 2, 'rgba(2,6,23,0.3)', null, 0, 10);
                        C3.drawEllipse(ctx, bp.x, bp.y, 5 * bp.s, 5 * bp.s, b.fromMe ? '#fde047' : '#ef4444', null, 0, 10);
                    }
                    if (GPU) GPU.endScene(ctx);
                    for (const s of sprites.sort((a, b) => a[5] - b[5])) global.CubeProps.draw(ctx, s[0], s[1], s[2], s[3], s[4]);
                    ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
                    for (const pl of palmQueue) ctx.fillText('🌴', pl.x, pl.y);
                } else {
                    for (const isl of islands) { ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(isl.x, isl.y, isl.r, 0, Math.PI * 2); ctx.fill(); }
                    for (const ch of chests) { ctx.fillStyle = '#facc15'; ctx.fillRect(ch.x - 8, ch.y - 8, 16, 16); }
                    for (const en of enemies) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(en.x, en.y, 16, 0, Math.PI * 2); ctx.fill(); }
                    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(ship.x, ship.y, 18, 0, Math.PI * 2); ctx.fill();
                    for (const b of balls) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
                }
                if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            }

            function loop(ts) {
                if (!active || paused) return;
                const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
                lastTs = ts; update(dt); if (!active) return; draw(); raf = requestAnimationFrame(loop);
            }
            function renderIdle() { islands = [{ x: 185, y: 175, r: 44 }, { x: W - 195, y: 280, r: 46 }]; ship = { x: W / 2, y: H * 0.65, ang: -1.57, fireCd: 0 }; enemies = []; balls = []; chests = []; updateHud(); draw('⛵ PIRATE SEA BATTLE 3D!', 'A/D Steer Galleon • Space / Tap to fire Broadside Cannons • Sink Skeleton Ships!', '#38bdf8'); }

            canvas.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                if (!active) { start(); return; }
                if (paused) { togglePause(); return; }
                const pt = getCanvasPoint(canvas, e);
                if (Math.abs(pt.x - W / 2) < 120) fireBroadside();
                else ship.ang += (pt.x < W / 2 ? -0.5 : 0.5);
            });
            window.addEventListener('keydown', (e) => {
                if (!isPanelActive('pirateship') || isTypingTarget(e)) return;
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
                if (e.code === 'KeyP') { togglePause(); return; }
                if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
                if (e.code === 'Space' && !e.repeat) fireBroadside();
                keys[e.code] = true;
            });
            window.addEventListener('keyup', (e) => { keys[e.code] = false; });

            if (global.Cube3D) global.Cube3D.mountToggle('pirateship', () => { if (!active) renderIdle(); else draw(); });
            registerGame('pirateship', {
                start, togglePause,
                stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
                isActive: () => active, isPaused: () => paused, renderIdle,
                reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
            });
        })();

        // =====================================================================
        // GAME #186: ⛷️ ALPINE DOWNHILL 3D (snowboard)
        // Carve down a snowy 3D mountain slope through slalom gates, launch off
        // 3D Snow Ramps for 360° Trick Spins & dodge Alpine Pine Trees!
        // =====================================================================
        (function initSnowboard3D() {
            const canvas = document.getElementById('canvas-snowboard');
            const ctx = canvas ? canvas.getContext('2d') : null;
            if (!canvas || !ctx) return;

            const W = canvas.width, H = canvas.height;
            const BEST_KEY = 'cube_snowboard_best';

            let active = false, paused = false, raf = null, lastTs = 0;
            let score = 0, best = readBestScore(BEST_KEY), gatesHit = 0, lives = 3;
            let px = 0, vx = 0, airY = 0, airVy = 0, spinAng = 0, speed = 320, invuln = 0, animT = 0;
            let objs = [], popups = []; // kind: tree | gate | ramp
            const keys = Object.create(null);
            let dragX = null;

            function updateHud() {
                setElText('snowboard-score', Math.floor(score));
                setElText('snowboard-stat2', `🚩 ${gatesHit} Gates`);
                setElText('snowboard-stat3', lives > 0 ? '❤️'.repeat(lives) : '💀');
                setElText('snowboard-best', best);
            }

            function spawnRow(z) {
                const r = Math.random();
                if (r < 0.36) {
                    objs.push({ kind: 'gate', x: (Math.random() - 0.5) * 320, z, hit: false });
                } else if (r < 0.58) {
                    objs.push({ kind: 'ramp', x: (Math.random() - 0.5) * 300, z, hit: false });
                }
                const treeX = (Math.random() - 0.5) * 440;
                objs.push({ kind: 'tree', x: treeX, z: z + 55, hit: false });
            }

            function start() {
                safeAudio(); if (raf) cancelAnimationFrame(raf);
                pauseOthersClean('snowboard');
                active = true; paused = false; score = 0; gatesHit = 0; lives = 3;
                px = 0; vx = 0; airY = 0; airVy = 0; spinAng = 0; speed = 330; invuln = 0;
                objs = []; popups = [];
                for (let z = 360; z < 1750; z += 170) spawnRow(z);
                const pb = document.getElementById('btn-snowboard-pause');
                if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; }
                updateHud(); safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }

            function togglePause() {
                if (!active) return; paused = !paused;
                const pb = document.getElementById('btn-snowboard-pause');
                if (paused) { if (raf) cancelAnimationFrame(raf); if (pb) { pb.classList.add('paused'); pb.textContent = '▶ Resume'; } draw('⏸️ PAUSED', 'Press P or Resume!'); }
                else { if (pb) { pb.classList.remove('paused'); pb.textContent = '⏸️ Pause'; } lastTs = performance.now(); raf = requestAnimationFrame(loop); }
            }

            function update(dt) {
                animT += dt;
                speed = Math.min(580, speed + dt * 6.5);
                score += dt * 18;
                if (invuln > 0) invuln = Math.max(0, invuln - dt);

                let steer = 0;
                if (keys.KeyA || keys.ArrowLeft) steer -= 1;
                if (keys.KeyD || keys.ArrowRight) steer += 1;
                if (dragX !== null) steer = Math.max(-1, Math.min(1, (dragX - (W / 2 + px * 0.7)) / 90));
                vx += (steer * 330 - vx) * Math.min(1, dt * 10);
                px = Math.max(-240, Math.min(240, px + vx * dt));

                if (airY > 0 || airVy > 0) {
                    airVy -= 920 * dt;
                    airY += airVy * dt;
                    spinAng += dt * 11;
                    if (airY <= 0) { airY = 0; airVy = 0; spinAng = 0; }
                }

                for (let i = objs.length - 1; i >= 0; i--) {
                    const o = objs[i];
                    o.z -= speed * dt;
                    if (!o.hit && Math.abs(o.z - 150) < 32) {
                        if (o.kind === 'gate' && Math.abs(o.x - px) < 62) {
                            o.hit = true; gatesHit++; score += 65;
                            safeCoins(2, 'Slalom Gate!', 'snowboard', true);
                            popups.push({ text: '🚩 +65 SLALOM!', col: '#4ade80', life: 0.7 });
                        } else if (o.kind === 'ramp' && Math.abs(o.x - px) < 46 && airY < 10) {
                            o.hit = true; airVy = 385; score += 90;
                            safeSfx('jump');
                            popups.push({ text: '🌀 360° TRICK! +90', col: '#38bdf8', life: 0.85 });
                        } else if (o.kind === 'tree' && Math.abs(o.x - px) < 30 && airY < 26 && invuln <= 0) {
                            o.hit = true; lives--; invuln = 1.2; safeSfx('bonk'); updateHud();
                            if (lives <= 0) {
                                active = false; if (raf) cancelAnimationFrame(raf);
                                best = saveBestScore(BEST_KEY, Math.floor(score), 'snowboard-best');
                                safeSfx('crash');
                                draw('⛷️ SNOW WIPEOUT!', `Gates: ${gatesHit} • Score: ${Math.floor(score)}`, '#f87171');
                                return;
                            }
                        }
                    }
                    if (o.z < -40) objs.splice(i, 1);
                }
                let maxZ = 0;
                for (const o of objs) if (o.z > maxZ) maxZ = o.z;
                if (maxZ < 1620) spawnRow(maxZ + 165);
                for (let i = popups.length - 1; i >= 0; i--) { popups[i].life -= dt; if (popups[i].life <= 0) popups.splice(i, 1); }
                if (score > best) best = saveBestScore(BEST_KEY, Math.floor(score), 'snowboard-best');
                updateHud();
            }

            function draw(overlayTitle = '', overlaySub = '', accent = '#38bdf8') {
                const C3 = global.Cube3D;
                const use3D = Boolean(C3 && C3.isEnabled('snowboard'));
                if (use3D) {
                    const horY = 144;
                    const cam = C3.makeForwardCam(W, H, { focal: 430, horizonY: horY, camH: 118, camX: px * 0.45, centerX: W * 0.5 });
                    const GPU = global.CubeGPU;
                    if (GPU) GPU.beginScene(ctx, W, H, { clear: '#0284c7' });
                    C3.drawGradientRect(ctx, 0, 0, W, horY, '#0284c7', '#e0f2fe');
                    // Crisp snowy mountain peaks on horizon
                    C3.drawQuad(ctx, [{ x: 0, y: horY }, { x: 140, y: 62 }, { x: 290, y: horY }], '#cbd5e1', null);
                    C3.drawQuad(ctx, [{ x: 290, y: horY }, { x: 440, y: 48 }, { x: 610, y: horY }], '#cbd5e1', null);
                    C3.drawQuad(ctx, [{ x: 610, y: horY }, { x: 740, y: 74 }, { x: W, y: horY }], '#cbd5e1', null);
                    // Wide bright snowy downhill slope!
                    const sFL = cam.project(-680, 0, 1750), sFR = cam.project(680, 0, 1750);
                    const sNL = cam.project(-680, 0, 24), sNR = cam.project(680, 0, 24);
                    C3.drawQuad(ctx, [sFL, sFR, sNR, sNL], '#f1f5f9', null);
                    // Groomed slope trail lines
                    for (const sx of [-260, 260]) {
                        const a = cam.project(sx, 0.5, 1750), b = cam.project(sx, 0.5, 24);
                        C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(56, 189, 248, 0.45)', 3);
                    }
                    // Painter-sort trees, ramps, gates & snowboarder far -> near!
                    const list = objs.filter(o => o.z > 24 && o.z < 1700).map(o => ({ kind: 'o', z: o.z, o }));
                    list.push({ kind: 'p', z: 150 });
                    list.sort((a, b) => b.z - a.z);
                    const real = global.CubeProps?.ready(); if (real && GPU) GPU.endScene(ctx);
                    for (const it of list) {
                        if (it.kind === 'o') {
                            const o = it.o;
                            if (o.kind === 'tree') {
                                const fp = cam.project(o.x, 0, o.z);
                                const sc = fp.s;
                                if (real && global.CubeProps.draw(ctx, 'snowpine', fp.x, fp.y - 56 * sc, 122 * sc, { shadow: 0.46 })) continue;
                                C3.drawRect(ctx, fp.x - 5 * sc, fp.y - 24 * sc, 10 * sc, 24 * sc, '#78350f', null);
                                C3.drawQuad(ctx, [{ x: fp.x, y: fp.y - 96 * sc }, { x: fp.x - 32 * sc, y: fp.y - 20 * sc }, { x: fp.x + 32 * sc, y: fp.y - 20 * sc }], '#15803d', null);
                                C3.drawQuad(ctx, [{ x: fp.x, y: fp.y - 96 * sc }, { x: fp.x - 13 * sc, y: fp.y - 65 * sc }, { x: fp.x + 13 * sc, y: fp.y - 65 * sc }], '#ffffff', null);
                            } else if (o.kind === 'gate') {
                                for (const dx of [-52, 52]) {
                                    const b = cam.project(o.x + dx, 0, o.z), t = cam.project(o.x + dx, 68, o.z);
                                    C3.drawLine(ctx, b.x, b.y, t.x, t.y, o.hit ? '#22c55e' : '#ef4444', Math.max(2, 5 * b.s));
                                    C3.drawRect(ctx, t.x, t.y, 18 * b.s, 11 * b.s, o.hit ? '#4ade80' : '#f97316', null);
                                }
                            } else {
                                // Blue/white 3D Snow Jump Ramp!
                                const rBL = cam.project(o.x - 38, 0, o.z - 26), rBR = cam.project(o.x + 38, 0, o.z - 26);
                                const rTL = cam.project(o.x - 38, 28, o.z + 26), rTR = cam.project(o.x + 38, 28, o.z + 26);
                                C3.drawQuad(ctx, [rTL, rTR, rBR, rBL], '#38bdf8', '#0284c7', 1.8);
                            }
                        } else {
                            if (invuln <= 0 || Math.floor(invuln * 14) % 2 === 0) {
                                const sh = cam.project(px, 0.5, 150);
                                C3.drawEllipse(ctx, sh.x, sh.y, 26 * sh.s, 9 * sh.s, 'rgba(15, 23, 42, 0.30)', null, 0, 14);
                                if (GPU) GPU.flush(ctx);
                                const pp = cam.project(px, 26 + airY * 0.55, 150);
                                ctx.save(); ctx.translate(pp.x, pp.y); ctx.rotate(spinAng + vx * 0.0009);
                                // Neon Snowboard deck under 3D Rubik's Cube!
                                ctx.fillStyle = '#0284c7'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                                ctx.beginPath(); ctx.roundRect(-24, 14, 48, 12, 6); ctx.fill(); ctx.stroke();
                                drawMiniCubie(ctx, 0, -4, 38, { face: false });
                                ctx.restore();
                            }
                        }
                    }
                    if (GPU) GPU.endScene(ctx);
                    ctx.font = '900 17px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                    popups.forEach((pp, i) => { ctx.fillStyle = pp.col; ctx.fillText(pp.text, W / 2, 72 + i * 24); });
                } else {
                    ctx.fillStyle = '#e2e8f0'; ctx.fillRect(0, 0, W, H);
                    const zToY = (z) => H - 72 - (z - 150) * 0.32;
                    for (const o of objs) {
                        const y = zToY(o.z); if (y < -30 || y > H + 30) continue;
                        ctx.fillStyle = o.kind === 'tree' ? '#15803d' : (o.kind === 'gate' ? '#ef4444' : '#38bdf8');
                        ctx.fillRect(W / 2 + o.x - 16, y - 12, 32, 24);
                    }
                    drawMiniCubie(ctx, W / 2 + px, H - 72 - airY * 0.2, 30);
                }
                if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            }

            function loop(ts) {
                if (!active || paused) return;
                const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
                lastTs = ts; update(dt); if (!active) return; draw(); raf = requestAnimationFrame(loop);
            }
            function renderIdle() { px = 0; objs = []; for (let z = 320; z < 1600; z += 180) spawnRow(z); updateHud(); draw('⛷️ ALPINE DOWNHILL 3D!', 'A/D or Drag to carve through 🚩 Slalom Gates, hit 3D Snow Ramps & dodge Pine Trees!', '#38bdf8'); }

            canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) { start(); return; } if (paused) { togglePause(); return; } dragX = getCanvasPoint(canvas, e).x; });
            canvas.addEventListener('pointermove', (e) => { if (dragX !== null && active && !paused) dragX = getCanvasPoint(canvas, e).x; });
            canvas.addEventListener('pointerup', () => { dragX = null; });
            window.addEventListener('keydown', (e) => {
                if (!isPanelActive('snowboard') || isTypingTarget(e)) return;
                if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
                if (e.code === 'KeyP') { togglePause(); return; }
                if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
                keys[e.code] = true;
            });
            window.addEventListener('keyup', (e) => { keys[e.code] = false; });

            if (global.Cube3D) global.Cube3D.mountToggle('snowboard', () => { if (!active) renderIdle(); else draw(); });
            registerGame('snowboard', {
                start, togglePause,
                stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
                isActive: () => active, isPaused: () => paused, renderIdle,
                reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
            });
        })();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootSixNew3DGames);
        else bootSixNew3DGames();
    }
})(typeof window !== 'undefined' ? window : globalThis);
