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

            function draw(overlayTitle = '', overlaySub = '', accent = '#f59e0b') {
                const C3 = global.Cube3D;
                const use3D = Boolean(C3 && C3.isEnabled('trainescape'));
                if (use3D) {
                    const horY = 148;
                    const cam = C3.makeForwardCam(W, H, { focal: 420, horizonY: horY, camH: 132, camX: px * 0.35, centerX: W * 0.5 });
                    const GPU = global.CubeGPU;
                    if (GPU) GPU.beginScene(ctx, W, H, { clear: '#1e3a8a' });
                    // Sunset canyon sky + mesa cliffs
                    C3.drawGradientRect(ctx, 0, 0, W, horY * 0.65, '#1e3a8a', '#f97316');
                    C3.drawGradientRect(ctx, 0, horY * 0.65, W, horY * 0.35 + 1, '#f97316', '#fde047');
                    // Canyon ground
                    C3.drawRect(ctx, 0, horY, W, H - horY, '#92400e', null);
                    // 3 parallel 3D train tracks & speeding boxcar roofs!
                    const trainCols = ['#ef4444', '#2563eb', '#10b981'];
                    for (let l = 0; l < 3; l++) {
                        const lx = LANES[l];
                        // Gravel track bed
                        const tlF = cam.project(lx - 58, -52, 1800), trF = cam.project(lx + 58, -52, 1800);
                        const tlN = cam.project(lx - 58, -52, 26), trN = cam.project(lx + 58, -52, 26);
                        C3.drawQuad(ctx, [tlF, trF, trN, tlN], '#334155', '#1e293b', 1);
                        // Continuous 3D boxcar roof deck (gaps drawn over it!)
                        const rlF = cam.project(lx - 50, 0, 1800), rrF = cam.project(lx + 50, 0, 1800);
                        const rlN = cam.project(lx - 50, 0, 26), rrN = cam.project(lx + 50, 0, 26);
                        C3.drawQuad(ctx, [rlF, rrF, rrN, rlN], trainCols[l], '#0f172a', 1.5);
                        // Moving roof rib seams
                        const off = (animT * speed) % 90;
                        for (let z = 90 - off; z < 1600; z += 90) {
                            if (z < 28) continue;
                            const a = cam.project(lx - 50, 0.5, z), b = cam.project(lx + 50, 0.5, z);
                            C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(255,255,255,0.22)', 1.5);
                        }
                    }
                    // Painter-sort hazards, briefcases & player far -> near!
                    const list = [], real = global.CubeProps?.ready(); if (real && GPU) GPU.endScene(ctx);
                    for (const h of hazards) if (h.z > 24 && h.z < 1750) list.push({ kind: 'h', z: h.z, h });
                    for (const b of briefcases) if (b.z > 24 && b.z < 1750) list.push({ kind: 'b', z: b.z, b });
                    list.push({ kind: 'p', z: 155 });
                    list.sort((a, b) => b.z - a.z);

                    for (const it of list) {
                        if (it.kind === 'h') {
                            const h = it.h, lx = LANES[h.lane];
                            const zN = Math.max(25, h.z - h.len * 0.5), zF = Math.max(zN + 4, h.z + h.len * 0.5);
                            if (h.kind === 'gap') {
                                const a = cam.project(lx - 51, 0.5, zF), b = cam.project(lx + 51, 0.5, zF);
                                const c = cam.project(lx + 51, 0.5, zN), d = cam.project(lx - 51, 0.5, zN);
                                C3.drawQuad(ctx, [a, b, c, d], '#0f172a', '#facc15', 2);
                            } else if (h.kind === 'bridge') {
                                // Elevated yellow/black warning beam — DUCK UNDER IT!
                                const fTL = cam.project(lx - 56, 78, zN), fTR = cam.project(lx + 56, 78, zN);
                                const fBL = cam.project(lx - 56, 36, zN), fBR = cam.project(lx + 56, 36, zN);
                                const pL = cam.project(lx - 56, 0, zN), pR = cam.project(lx + 56, 0, zN);
                                const pw = Math.max(2, 6 * fBL.s);
                                C3.drawLine(ctx, pL.x, pL.y, fTL.x, fTL.y, '#64748b', pw);
                                C3.drawLine(ctx, pR.x, pR.y, fTR.x, fTR.y, '#64748b', pw);
                                C3.drawQuad(ctx, [fTL, fTR, fBR, fBL], '#facc15', '#0f172a', 2);
                                const mid = cam.project(lx, 56, zN);
                                if (mid.s > 0.25) {
                                    if (GPU) GPU.flush(ctx);
                                    ctx.fillStyle = '#0f172a'; ctx.font = `900 ${Math.round(18 * mid.s)}px Outfit, sans-serif`; ctx.textAlign = 'center';
                                    ctx.fillText('DUCK!', mid.x, mid.y + 4);
                                }
                            } else {
                                // Rolling brown wooden cargo barrel!
                                const bp = cam.project(lx, 18, h.z);
                                const br = Math.max(6, 22 * bp.s);
                                if (!(real && global.CubeProps.draw(ctx, 'barrel', bp.x, bp.y, br * 2.7, { colors: ['#a8622a'], angle: Math.PI / 2 }))) {
                                C3.drawRect(ctx, bp.x - br * 1.15, bp.y - br, br * 2.3, br * 2, '#b45309', '#fef08a', 2);
                                }
                            }
                        } else if (it.kind === 'b') {
                            const bp = cam.project(LANES[it.b.lane], 24 + Math.sin(animT * 6) * 5, it.b.z);
                            const r = Math.max(5, 16 * bp.s);
                            if (!(real && global.CubeProps.draw(ctx, 'chest', bp.x, bp.y, r * 3))) {
                            C3.drawRect(ctx, bp.x - r, bp.y - r * 0.75, r * 2, r * 1.5, '#facc15', '#78350f', 2);
                            }
                        } else {
                            if (invuln <= 0 || Math.floor(invuln * 14) % 2 === 0) {
                                const sh = cam.project(px, 0.5, 155);
                                C3.drawEllipse(ctx, sh.x, sh.y, 24 * sh.s, 9 * sh.s, 'rgba(2, 6, 23, 0.42)', null, 0, 14);
                                const hC = duckT > 0 ? 22 : 42;
                                const pp = cam.project(px, py + hC * 0.55, 155);
                                const sz = Math.max(20, 44 * pp.s);
                                const shH = duckT > 0 ? sz * 0.55 : sz;
                                const trSk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                                if (!real) C3.drawObbyBox3D(ctx, pp.x - sz * 0.5, pp.y - shH * 0.5, sz, shH, 10, 8, trSk ? trSk.body : '#0f172a', { top: trSk ? trSk.primary : '#facc15', side: trSk ? trSk.side : '#22c55e', front: trSk ? trSk.body : '#0f172a' });
                                if (GPU) GPU.flush(ctx);
                                drawMiniCubie(ctx, pp.x, pp.y, Math.min(sz, shH) * (real ? 1.15 : 1), { stroke: duckT > 0 ? '#38bdf8' : '#fde047', face: false });
                            }
                        }
                    }
                    if (GPU) GPU.endScene(ctx);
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

            function jump() { if (p.z <= getSupportHeight(p.x, p.y) + 2) { p.vz = 320; safeSfx('jump'); } }

            function getSupportHeight(x, y) {
                for (const f of furniture) {
                    if (Math.abs(x - f.x) <= f.w * 0.5 + 10 && Math.abs(y - f.y) <= f.d * 0.5 + 10) return f.h;
                }
                return 0;
            }

            function update(dt) {
                animT += dt;
                for (const f of furniture) {
                    if (f.drift) f.y = f.baseY + Math.sin(animT * (1.1 + room * 0.14) + f.ph) * f.drift;
                }
                let mx = 0, my = 0;
                if (keys.KeyD || keys.ArrowRight) mx += 1;
                if (keys.KeyA || keys.ArrowLeft) mx -= 1;
                if (keys.KeyS || keys.ArrowDown) my += 1;
                if (keys.KeyW || keys.ArrowUp) my -= 1;
                if (drag) { mx += drag.dx; my += drag.dy; }
                const ml = Math.hypot(mx, my);
                if (ml > 0.05) { mx = (mx / Math.max(1, ml)) * 225; my = (my / Math.max(1, ml)) * 225; }
                p.x = Math.max(32, Math.min(W - 32, p.x + mx * dt));
                p.y = Math.max(58, Math.min(H - 40, p.y + my * dt));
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
                        p.x = 110; p.y = 240; p.z = 26; p.vz = 0;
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

            function draw(overlayTitle = '', overlaySub = '', accent = '#f97316') {
                const C3 = global.Cube3D;
                const use3D = Boolean(C3 && C3.isEnabled('floorislava'));
                ctx.fillStyle = '#09090b'; ctx.fillRect(0, 0, W, H);
                if (use3D) {
                    const cam = getCam();
                    const GPU = global.CubeGPU;
                    if (GPU) GPU.beginScene(ctx, W, H, { clear: '#09090b' });
                    // Glowing bubbling 3D molten lava floor!
                    C3.drawBox(ctx, cam, 24, 34, W - 24, H - 24, -18, 0, '#ea580c', { top: '#f97316', front: '#9a3412', side: '#7c2d12', stroke: '#fde047' });
                    // Shimmering lava pools
                    for (let i = 0; i < 8; i++) {
                        const lx = 90 + i * 86, ly = 110 + ((i * 97 + Math.sin(animT * 2 + i) * 30) % 240);
                        const lp = cam.project(lx, ly, 0.5);
                        C3.drawEllipse(ctx, lp.x, lp.y, 20 * lp.sx, 10 * lp.sy, 'rgba(254, 240, 138, 0.38)', null, 0, 14);
                    }
                    // Painter-sort 3D furniture + keys + escape door + player!
                    const ents = furniture.map(f => ({ kind: 'f', y: f.y, f }));
                    ents.push({ kind: 'p', y: p.y + 4 });
                    ents.sort((a, b) => a.y - b.y);
                    const iconQueue = [];
                    for (const e of ents) {
                        if (e.kind === 'f') {
                            const f = e.f;
                            C3.drawBox(ctx, cam, f.x - f.w * 0.5, f.y - f.d * 0.5, f.x + f.w * 0.5, f.y + f.d * 0.5, 0, f.h, f.col, { stroke: '#0f172a', lw: 1.5 });
                            if (f.name === 'Rug Pad') {
                                const unlocked = keysGot >= keysNeed;
                                C3.drawBox(ctx, cam, f.x - 16, f.y - 12, f.x + 16, f.y + 12, f.h, f.h + 44, unlocked ? '#22c55e' : '#64748b', { stroke: '#fde047' });
                                const dp = cam.project(f.x, f.y, f.h + 52);
                                iconQueue.push({ kind: 'door', x: dp.x, y: dp.y, unlocked });
                            }
                            for (const k of keyItems) {
                                if (!k.got && k.f === f) {
                                    const kp = cam.project(f.x, f.y, f.h + 18 + Math.sin(animT * 6) * 5);
                                    iconQueue.push({ kind: 'key', x: kp.x, y: kp.y });
                                }
                            }
                        } else {
                            C3.drawRubikCube3D(ctx, cam, p.x, p.y, p.z, 26);
                        }
                    }
                    if (GPU) GPU.endScene(ctx);
                    for (const ic of iconQueue) {
                        ctx.textAlign = 'center';
                        if (ic.kind === 'door') {
                            ctx.fillStyle = ic.unlocked ? '#4ade80' : '#fde047'; ctx.font = '900 12px Outfit, sans-serif';
                            ctx.fillText(ic.unlocked ? '🚪 ESCAPE!' : `🔒 ${keysGot}/${keysNeed}`, ic.x, ic.y);
                        } else {
                            ctx.font = '22px sans-serif';
                            ctx.fillText('🔑', ic.x, ic.y);
                        }
                    }
                } else {
                    ctx.fillStyle = '#ea580c'; ctx.fillRect(0, 0, W, H);
                    for (const f of furniture) {
                        ctx.fillStyle = f.col; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                        ctx.fillRect(f.x - f.w / 2, f.y - f.d / 2, f.w, f.d); ctx.strokeRect(f.x - f.w / 2, f.y - f.d / 2, f.w, f.d);
                    }
                    for (const k of keyItems) if (!k.got) { ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔑', k.f.x, k.f.y + 6); }
                    drawMiniCubie(ctx, p.x, p.y - p.z * 0.4, 28);
                }
                if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
            }

            function loop(ts) {
                if (!active || paused) return;
                const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
                lastTs = ts; update(dt); if (!active) return; draw(); raf = requestAnimationFrame(loop);
            }
            function renderIdle() { buildRoom(1); draw('🌋 FLOOR IS LAVA 3D!', 'WASD/Drag Move • Space/Tap Jump across 3D Sofas & Tables • Grab 🔑 Keys to Escape!', '#f97316'); }

            canvas.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                if (!active) { start(); return; }
                if (paused) { togglePause(); return; }
                const pt = getCanvasPoint(canvas, e);
                if (pt.x > W - 130 && pt.y > H - 120) { jump(); return; }
                drag = { id: e.pointerId, sx: pt.x, sy: pt.y, dx: 0, dy: 0 };
            });
            canvas.addEventListener('pointermove', (e) => {
                if (!drag || e.pointerId !== drag.id || !active || paused) return;
                const pt = getCanvasPoint(canvas, e);
                drag.dx = Math.max(-1, Math.min(1, (pt.x - drag.sx) / 36));
                drag.dy = Math.max(-1, Math.min(1, (pt.y - drag.sy) / 36));
            });
            canvas.addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) { if (Math.hypot(drag.dx, drag.dy) < 0.2) jump(); drag = null; } });
            window.addEventListener('keydown', (e) => {
                if (!isPanelActive('floorislava') || isTypingTarget(e)) return;
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
                if (e.code === 'KeyP') { togglePause(); return; }
                if (!active && (e.code === 'Space' || e.code === 'Enter')) { start(); return; }
                if (e.code === 'Space' && !e.repeat) jump();
                keys[e.code] = true;
            });
            window.addEventListener('keyup', (e) => { keys[e.code] = false; });

            if (global.Cube3D) global.Cube3D.mountToggle('floorislava', () => { if (!active) renderIdle(); else draw(); });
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
