// =========================================================================
// 🧊 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK B (GAMES 36–41)
// 36. Cube Air Hockey     37. Cube Pinball         38. Cube Bowling
// 39. Cube Knife Hit      40. Cube Gold Miner      41. Cube Clicker Tycoon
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

    function pauseOthers(myId) {
        try {
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(myId);
        } catch (_) {}
        Extra.pauseAll(myId);
    }

    // =========================================================================
    // GAME 36: 🏒 CUBE AIR HOCKEY (NEON RINK TABLE!)
    // Silky hand-drag mallet with real velocity transfer & glowing neon sparks!
    // =========================================================================
    // 🧊 A real 3D picture (arcade-look3d.js); without 3D a game draws its old one
    const look3D = (id, ctx, state) => Boolean(global.Look3D && global.Look3D.draw(id, ctx, ctx.canvas.width, ctx.canvas.height, state)), skin3D = () => (global.CubeSkin && global.CubeSkin.isCustom() ? global.CubeSkin.getPalette() : null);
    const edge3D = (on, ctx, text, x, y) => { if (!on) return; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(16, 20, 60, 0.85)'; ctx.strokeText(text, x, y); };

    (function initHockeyGame() {
        const canvas = document.getElementById('canvas-hockey');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_hockey_best';
        const GOAL_TOP = H / 2 - 74, GOAL_BOT = H / 2 + 74;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, myG = 0, aiG = 0;
        let me = { x: 110, y: H / 2, vx: 0, vy: 0, r: 24 };
        let ai = { x: W - 110, y: H / 2, vx: 0, vy: 0, r: 24 };
        let puck = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 15 };
        let sparks = [], banner = { text: '', life: 0 };
        let ptrTarget = null, ptr2Target = null, p1PtrId = null, p2PtrId = null;
        let keys = { up: false, down: false, left: false, right: false };
        let keys2 = { up: false, down: false, left: false, right: false };
        let onlineRole = 'none', onlineWinner = 0;
        const is2P = () => onlineRole !== 'none' || Boolean(global.Cube2P && global.Cube2P.isEnabled('hockey'));

        function updateHud() {
            setElText('hockey-score', score);
            setElText('hockey-match', `${myG} - ${aiG}`);
            setElText('hockey-round', is2P() ? '2P' : round);
            setElText('hockey-best', best);
        }

        function spawnSparks(x, y, col, n = 10) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2;
                const s = 2 + Math.random() * 5;
                sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, col, life: 18 + Math.random() * 10 });
            }
            if (sparks.length > 70) sparks.splice(0, sparks.length - 70);
        }

        function resetFaceoff(serveRight = true) {
            me.x = 110; me.y = H / 2; me.vx = 0; me.vy = 0;
            ai.x = W - 110; ai.y = H / 2; ai.vx = 0; ai.vy = 0;
            puck.x = W / 2 + (serveRight ? 36 : -36);
            puck.y = H / 2;
            puck.vx = 0; puck.vy = (Math.random() - 0.5) * 1.5;
        }

        function startHockeyGame() {
            if (playAgain('hockey')) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('hockey');
            active = true; paused = false;
            score = 0; round = 1; myG = 0; aiG = 0;
            sparks = []; ptrTarget = null; ptr2Target = null; p1PtrId = null; p2PtrId = null;
            banner = { text: is2P() ? '👥 2P AIR HOCKEY! FIRST TO 7!' : '🏒 FIRST TO 7 GOALS WINS!', life: 1.6 };
            resetFaceoff(false);
            const pBtn = document.getElementById('btn-hockey-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseHockey() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-hockey-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ AIR HOCKEY PAUSED', 'Press P or Resume to smash the puck!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function collideMallet(m) {
            const dx = puck.x - m.x, dy = puck.y - m.y;
            const d = Math.hypot(dx, dy);
            const minD = puck.r + m.r;
            if (d < minD && d > 0.01) {
                const nx = dx / d, ny = dy / d;
                puck.x = m.x + nx * (minD + 1);
                puck.y = m.y + ny * (minD + 1);
                const relVx = puck.vx - m.vx, relVy = puck.vy - m.vy;
                const vn = relVx * nx + relVy * ny;
                if (vn < 0) {
                    puck.vx -= 1.85 * vn * nx;
                    puck.vy -= 1.85 * vn * ny;
                }
                puck.vx += m.vx * 0.45 + nx * 2.2;
                puck.vy += m.vy * 0.45 + ny * 2.2;
                const spd = Math.hypot(puck.vx, puck.vy);
                if (spd > 15.5) { puck.vx = (puck.vx / spd) * 15.5; puck.vy = (puck.vy / spd) * 15.5; }
                spawnSparks(puck.x - nx * puck.r, puck.y - ny * puck.r, '#00f0ff', 9);
                safeSfx('brick');
            }
        }

        function update(dt) {
            const twoP = is2P();
            const step = dt * 60;
            if (banner.life > 0) banner.life = Math.max(0, banner.life - dt);
            if (onlineRole === 'guest') {
                if (ptr2Target) {
                    const tx2 = Math.max(W / 2 + ai.r + 4, Math.min(W - 36, ptr2Target.x));
                    const ty2 = Math.max(36, Math.min(H - 36, ptr2Target.y));
                    ai.x += (tx2 - ai.x) * Math.min(1, 0.42 * step);
                    ai.y += (ty2 - ai.y) * Math.min(1, 0.42 * step);
                } else {
                    const k2x = (keys2.right ? 1 : 0) - (keys2.left ? 1 : 0);
                    const k2y = (keys2.down ? 1 : 0) - (keys2.up ? 1 : 0);
                    ai.x = Math.max(W / 2 + ai.r + 4, Math.min(W - 36, ai.x + k2x * 7.2 * step));
                    ai.y = Math.max(36, Math.min(H - 36, ai.y + k2y * 7.2 * step));
                }
                puck.x = Math.max(18 + puck.r, Math.min(W - 18 - puck.r, puck.x + puck.vx * step));
                puck.y = Math.max(18 + puck.r, Math.min(H - 18 - puck.r, puck.y + puck.vy * step));
                return;
            }

            const prevMx = me.x, prevMy = me.y;
            if (ptrTarget) {
                const tx = Math.max(36, Math.min(W / 2 - me.r - 4, ptrTarget.x));
                const ty = Math.max(36, Math.min(H - 36, ptrTarget.y));
                me.x += (tx - me.x) * Math.min(1, 0.42 * step);
                me.y += (ty - me.y) * Math.min(1, 0.42 * step);
            } else {
                const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
                const ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
                me.x = Math.max(36, Math.min(W / 2 - me.r - 4, me.x + kx * 7.2 * step));
                me.y = Math.max(36, Math.min(H - 36, me.y + ky * 7.2 * step));
            }
            me.vx = (me.x - prevMx) / Math.max(0.2, step);
            me.vy = (me.y - prevMy) / Math.max(0.2, step);

            // Player 2 (2P) or Smart fair AI mallet (1P)
            const prevAx = ai.x, prevAy = ai.y;
            if (twoP) {
                if (ptr2Target) {
                    const tx2 = Math.max(W / 2 + ai.r + 4, Math.min(W - 36, ptr2Target.x));
                    const ty2 = Math.max(36, Math.min(H - 36, ptr2Target.y));
                    ai.x += (tx2 - ai.x) * Math.min(1, 0.42 * step);
                    ai.y += (ty2 - ai.y) * Math.min(1, 0.42 * step);
                } else {
                    const k2x = (keys2.right ? 1 : 0) - (keys2.left ? 1 : 0);
                    const k2y = (keys2.down ? 1 : 0) - (keys2.up ? 1 : 0);
                    ai.x = Math.max(W / 2 + ai.r + 4, Math.min(W - 36, ai.x + k2x * 7.2 * step));
                    ai.y = Math.max(36, Math.min(H - 36, ai.y + k2y * 7.2 * step));
                }
            } else {
                const aiSpd = Math.min(7.5, 4.1 + round * 0.65);
                const tx = puck.x > W * 0.46 ? Math.min(W - 44, Math.max(W / 2 + ai.r + 6, puck.x + 14)) : W - 92;
                const ty = Math.max(44, Math.min(H - 44, puck.y));
                const adx = tx - ai.x, ady = ty - ai.y, ad = Math.hypot(adx, ady) || 1;
                ai.x += (adx / ad) * Math.min(aiSpd, ad * 0.22) * step;
                ai.y += (ady / ad) * Math.min(aiSpd, ad * 0.22) * step;
            }
            ai.vx = (ai.x - prevAx) / Math.max(0.2, step);
            ai.vy = (ai.y - prevAy) / Math.max(0.2, step);

            // Sub-stepped puck physics so fast smashes never tunnel!
            const sub = 3;
            for (let s = 0; s < sub; s++) {
                puck.x += (puck.vx * step) / sub;
                puck.y += (puck.vy * step) / sub;
                collideMallet(me);
                collideMallet(ai);
                if (puck.y < 18 + puck.r) { puck.y = 18 + puck.r; puck.vy = Math.abs(puck.vy) * 0.94; spawnSparks(puck.x, 18, '#38bdf8', 5); }
                if (puck.y > H - 18 - puck.r) { puck.y = H - 18 - puck.r; puck.vy = -Math.abs(puck.vy) * 0.94; spawnSparks(puck.x, H - 18, '#38bdf8', 5); }

                const inGoal = puck.y > GOAL_TOP + 6 && puck.y < GOAL_BOT - 6;
                if (puck.x < 18 + puck.r) {
                    if (inGoal) {
                        aiG++;
                        safeSfx(twoP ? 'fanfare' : 'bonk');
                        spawnSparks(22, puck.y, '#ef4444', 18);
                        banner = { text: twoP ? '🔴 PLAYER 2 GOAL!!' : '😬 AI GOAL!', life: 1.3 };
                        resetFaceoff(false);
                        if (aiG >= 7) {
                            active = false;
                            onlineWinner = 2;
                            if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('hockey');
                            if (raf) cancelAnimationFrame(raf);
                            best = saveBestScore(BEST_KEY, score, 'hockey-best');
                            if (twoP) {
                                safeCoins(12, '2P Air Hockey Champion!', 'hockey', false);
                                safeConfetti(28);
                                updateHud();
                                draw('🏆 PLAYER 2 WINS!', `Final Score ${myG} - ${aiG} • ${againText('hockey')}`, '#fb7185');
                            } else {
                                const b = Math.floor(score / 45);
                                if (b > 0) safeCoins(b, 'Cube Air Hockey!', 'hockey', false);
                                safeSfx('crash');
                                updateHud();
                                draw('🏒 MATCH OVER!', `Reached Rink Round ${round} • Score: ${score}`, '#f87171');
                            }
                            return;
                        }
                        break;
                    } else {
                        puck.x = 18 + puck.r; puck.vx = Math.abs(puck.vx) * 0.94;
                    }
                } else if (puck.x > W - 18 - puck.r) {
                    if (inGoal) {
                        myG++;
                        score += 75;
                        const g = safeCoins(3, 'Air Hockey Goal!', 'hockey', true);
                        safeSfx('fanfare');
                        spawnSparks(W - 22, puck.y, '#4ade80', 18);
                        banner = { text: twoP ? '🔵 PLAYER 1 GOAL!!' : `🚨 GOAL!! +75 (+${g || 3}💰)`, life: 1.4 };
                        resetFaceoff(true);
                        if (myG >= 7) {
                            if (twoP) {
                                active = false;
                                onlineWinner = 1;
                                if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('hockey');
                                if (raf) cancelAnimationFrame(raf);
                                score += 200;
                                if (score > best) best = saveBestScore(BEST_KEY, score, 'hockey-best');
                                safeCoins(12, '2P Air Hockey Champion!', 'hockey', false);
                                safeConfetti(28);
                                updateHud();
                                draw('🏆 PLAYER 1 WINS!', `Final Score ${myG} - ${aiG} • ${againText('hockey')}`, '#38bdf8');
                                return;
                            }
                            round++; myG = 0; aiG = 0; score += 200;
                            safeCoins(12, `Air Hockey Round ${round - 1} Champion!`, 'hockey', false);
                            safeConfetti(24);
                            banner = { text: `🏆 RINK CHAMPION! ROUND ${round}!`, life: 1.9 };
                        }
                        break;
                    } else {
                        puck.x = W - 18 - puck.r; puck.vx = -Math.abs(puck.vx) * 0.94;
                    }
                }
            }
            puck.vx *= Math.pow(0.994, step);
            puck.vy *= Math.pow(0.994, step);

            for (let i = sparks.length - 1; i >= 0; i--) {
                const sp = sparks[i];
                sp.x += sp.vx * step; sp.y += sp.vy * step; sp.life -= step;
                if (sp.life <= 0) sparks.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'hockey-best');
            updateHud();
        }

        function getHockeyCam() {
            const C3 = global.Cube3D;
            return C3 ? C3.makeTiltedCam(W, H, {
                screenCy: H * 0.54, depthBase: 3.1, tiltStrength: 0.55,
                scaleX: 0.88, tiltY: 0.74, heightScale: 0.9
            }) : null;
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#00f0ff') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('hockey'));
            ctx.fillStyle = '#070e21'; ctx.fillRect(0, 0, W, H);

            if (use3D) {
                const GPU = global.CubeGPU;
                const cam = getHockeyCam();
                if (GPU && GPU.beginScene) GPU.beginScene(ctx, W, H, { clear: '#070e21' });
                C3.drawBox(ctx, cam, 12, 12, W - 12, H - 12, -24, 0, '#0f172a', {
                    top: '#0b1833', front: '#060c1a', side: '#091224', stroke: '#38bdf8', lw: 2
                });
                C3.drawBox(ctx, cam, 10, 8, W - 10, 20, 0, 14, '#0284c7', { top: '#38bdf8', front: '#0369a1' });
                const mT = cam.project(W / 2, 20, 0.5), mB = cam.project(W / 2, H - 20, 0.5);
                C3.drawLine(ctx, mT.x, mT.y, mB.x, mB.y, 'rgba(244, 114, 182, 0.58)', 3);
                const mc = cam.project(W / 2, H / 2, 0.5);
                C3.drawEllipse(ctx, mc.x, mc.y, 66 * mc.sx, 66 * mc.sy, null, 'rgba(244, 114, 182, 0.58)', 3);
                C3.drawBox(ctx, cam, 4, GOAL_TOP, 18, GOAL_BOT, 0, 8, '#00f0ff', { top: 'rgba(0,240,255,0.55)', stroke: '#7dd3fc' });
                C3.drawBox(ctx, cam, W - 18, GOAL_TOP, W - 4, GOAL_BOT, 0, 8, '#f43f5e', { top: 'rgba(244,63,94,0.55)', stroke: '#fda4af' });

                const items = [
                    { kind: 'mallet', y: me.y, m: me, col: '#0284c7', top: '#38bdf8' },
                    { kind: 'mallet', y: ai.y, m: ai, col: '#dc2626', top: '#fb7185' },
                    { kind: 'puck', y: puck.y }
                ].sort((a, b) => a.y - b.y);
                for (const it of items) {
                    if (it.kind === 'mallet') {
                        C3.drawShadow(ctx, cam, it.m.x, it.m.y, it.m.r * 1.08, it.m.r * 0.9, 0.38);
                        C3.drawCylinder3D(ctx, cam, it.m.x, it.m.y, it.m.r, 0, 10, it.col, C3.shade(it.col, 0.62), '#ffffff');
                        C3.drawCylinder3D(ctx, cam, it.m.x, it.m.y, it.m.r * 0.45, 10, 22, it.top, it.col, '#ffffff');
                    } else {
                        C3.drawShadow(ctx, cam, puck.x, puck.y, puck.r * 1.1, puck.r * 0.95, 0.36);
                        C3.drawCylinder3D(ctx, cam, puck.x, puck.y, puck.r, 0, 9, '#fde047', '#ca8a04', '#ffffff');
                    }
                }
                C3.drawBox(ctx, cam, 10, H - 20, W - 10, H - 8, 0, 12, '#0284c7', { top: '#38bdf8', front: '#0369a1' });
                for (const sp of sparks) {
                    const p = cam.project(sp.x, sp.y, 10);
                    C3.drawRect(ctx, p.x - 2.5, p.y - 2.5, 5, 5, sp.col, null);
                }
                if (GPU && GPU.endScene) GPU.endScene(ctx);
            } else {
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, W - 24, H - 24);
                ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(W / 2, 12); ctx.lineTo(W / 2, H - 12); ctx.stroke();
                ctx.beginPath(); ctx.arc(W / 2, H / 2, 66, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = 'rgba(0, 240, 255, 0.35)'; ctx.fillRect(4, GOAL_TOP, 14, GOAL_BOT - GOAL_TOP);
                ctx.fillStyle = 'rgba(244, 63, 94, 0.35)'; ctx.fillRect(W - 18, GOAL_TOP, 14, GOAL_BOT - GOAL_TOP);
                const drawMallet = (m, col, inner) => {
                    if (global.CubeProps?.draw(ctx, 'chip', m.x, m.y, m.r * 2.1, { colors: [col, inner] })) return;
                    ctx.fillStyle = col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = inner;
                    ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 0.48, 0, Math.PI * 2); ctx.fill();
                };
                drawMallet(me, '#0284c7', '#38bdf8');
                drawMallet(ai, '#dc2626', '#fb7185');
                ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(puck.x, puck.y, puck.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                drawMiniCubie(ctx, puck.x, puck.y, 14, { face: false });
                for (const sp of sparks) {
                    ctx.fillStyle = sp.col; ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4);
                }
            }
            if (is2P()) {
                ctx.font = '900 13px Outfit, sans-serif';
                ctx.textAlign = 'left'; ctx.fillStyle = '#7dd3fc'; ctx.fillText('🔵 P1 (WASD / Left)', 24, 34);
                ctx.textAlign = 'right'; ctx.fillStyle = '#fda4af'; ctx.fillText('🔴 P2 (Arrows / Right)', W - 24, 34);
            }
            if (banner.life > 0) {
                ctx.fillStyle = 'rgba(15,23,42,0.88)';
                ctx.beginPath(); ctx.roundRect(W / 2 - 175, 22, 350, 38, 12); ctx.fill();
                ctx.fillStyle = '#fde047'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(banner.text, W / 2, 47);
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
            resetFaceoff(false); updateHud();
            draw(
                is2P() ? '🏒 AIR HOCKEY — 2 PLAYERS!' : '🏒 CUBE AIR HOCKEY!',
                is2P() ? 'P1: WASD or Left Touch • P2: Arrows or Right Touch • First to 7!' : 'Slide your finger/mouse on the left side to smash the puck • First to 7!',
                '#00f0ff'
            );
        }

        const mapHockeyPt = (e) => {
            const pt = getCanvasPoint(canvas, e);
            return (global.Cube3D && global.Cube3D.isEnabled('hockey')) ? getHockeyCam().unproject(pt.x, pt.y) : pt;
        };
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) {
                if (onlineRole !== 'none' && global.CubeJoin) { global.CubeJoin.rematch(); return; }
                startHockeyGame(); return;
            }
            if (paused) { togglePauseHockey(); return; }
            const pt = mapHockeyPt(e);
            if (onlineRole === 'guest' || (onlineRole === 'none' && is2P() && pt.x >= W / 2)) {
                p2PtrId = e.pointerId;
                ptr2Target = pt;
            } else {
                p1PtrId = e.pointerId;
                ptrTarget = pt;
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = mapHockeyPt(e);
            if (onlineRole === 'guest') {
                ptr2Target = pt;
            } else if (onlineRole === 'host') {
                ptrTarget = pt;
            } else if (is2P()) {
                if (e.pointerId === p2PtrId) ptr2Target = pt;
                else if (e.pointerId === p1PtrId) ptrTarget = pt;
            } else {
                ptrTarget = pt;
            }
        });
        const endHockeyPtr = (e) => {
            if (e.pointerId === p1PtrId) { p1PtrId = null; ptrTarget = null; }
            if (e.pointerId === p2PtrId) { p2PtrId = null; ptr2Target = null; }
        };
        canvas.addEventListener('pointerup', endHockeyPtr);
        canvas.addEventListener('pointercancel', endHockeyPtr);
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('hockey') || isTypingTarget(e)) return;
            const k = e.key.toLowerCase();
            if (onlineRole === 'guest') {
                if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys2.left = true; ptr2Target = null; }
                if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys2.right = true; ptr2Target = null; }
                if (e.key === 'ArrowUp' || k === 'w') { e.preventDefault(); keys2.up = true; ptr2Target = null; }
                if (e.key === 'ArrowDown' || k === 's') { e.preventDefault(); keys2.down = true; ptr2Target = null; }
                return;
            }
            if (onlineRole === 'host') {
                if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys.left = true; ptrTarget = null; }
                if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys.right = true; ptrTarget = null; }
                if (e.key === 'ArrowUp' || k === 'w') { e.preventDefault(); keys.up = true; ptrTarget = null; }
                if (e.key === 'ArrowDown' || k === 's') { e.preventDefault(); keys.down = true; ptrTarget = null; }
                return;
            }
            if (is2P()) {
                if (k === 'a') { e.preventDefault(); keys.left = true; ptrTarget = null; }
                if (k === 'd') { e.preventDefault(); keys.right = true; ptrTarget = null; }
                if (k === 'w') { e.preventDefault(); keys.up = true; ptrTarget = null; }
                if (k === 's') { e.preventDefault(); keys.down = true; ptrTarget = null; }
                if (e.key === 'ArrowLeft') { e.preventDefault(); keys2.left = true; ptr2Target = null; }
                if (e.key === 'ArrowRight') { e.preventDefault(); keys2.right = true; ptr2Target = null; }
                if (e.key === 'ArrowUp') { e.preventDefault(); keys2.up = true; ptr2Target = null; }
                if (e.key === 'ArrowDown') { e.preventDefault(); keys2.down = true; ptr2Target = null; }
                return;
            }
            if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys.left = true; ptrTarget = null; }
            if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys.right = true; ptrTarget = null; }
            if (e.key === 'ArrowUp' || k === 'w') { e.preventDefault(); keys.up = true; ptrTarget = null; }
            if (e.key === 'ArrowDown' || k === 's') { e.preventDefault(); keys.down = true; ptrTarget = null; }
        });
        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === 'a') { keys.left = false; keys2.left = false; }
            if (k === 'd') { keys.right = false; keys2.right = false; }
            if (k === 'w') { keys.up = false; keys2.up = false; }
            if (k === 's') { keys.down = false; keys2.down = false; }
            if (e.key === 'ArrowLeft') { keys.left = false; keys2.left = false; }
            if (e.key === 'ArrowRight') { keys.right = false; keys2.right = false; }
            if (e.key === 'ArrowUp') { keys.up = false; keys2.up = false; }
            if (e.key === 'ArrowDown') { keys.down = false; keys2.down = false; }
        });

        global.startHockeyGame = startHockeyGame;
        global.togglePauseHockey = togglePauseHockey;
        if (global.Cube3D) global.Cube3D.mountToggle('hockey', () => { if (!active) renderIdle(); else draw(); });
        if (global.Cube2P) global.Cube2P.mountToggle('hockey', () => {
            setElText('hockey-status', is2P()
                ? '👥 2P AIR HOCKEY! P1: WASD (or Left side) vs P2: Arrows (or Right side) • First to 7!'
                : '🏒 Slide your mallet on the left side to blast the Cube Puck — first to 7 goals!');
            if (!active) renderIdle(); else { updateHud(); draw(); }
        });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('hockey', {
                title: '🏒 Air Hockey',
                desc: 'Online 2-Player Neon Air Hockey! Host (🔵 Left) vs Joiner (🔴 Right) • First to 7 goals wins!',
                allowSolo: true,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlineWinner = 0;
                    startHockeyGame();
                    setElText('hockey-status', onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔵 Left Mallet vs ${ctxInfo.peerName} (🔴 Right) • Drag or WASD/Arrows!`
                        : `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔴 Right Mallet vs ${ctxInfo.peerName} (🔵 Left) • Drag or WASD/Arrows!`);
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onLocal2P() { onlineRole = 'none'; startHockeyGame(); },
                onSolo() { onlineRole = 'none'; startHockeyGame(); },
                packHostState() {
                    return {
                        p1: [Math.round(me.x), Math.round(me.y)],
                        p2: [Math.round(ai.x), Math.round(ai.y)],
                        pk: [Math.round(puck.x), Math.round(puck.y), Number(puck.vx.toFixed(2)), Number(puck.vy.toFixed(2))],
                        s1: myG, s2: aiG, over: !active && onlineWinner > 0, win: onlineWinner,
                        bn: banner.life > 0 ? banner.text : ''
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.p1)) { me.x = st.p1[0]; me.y = st.p1[1]; }
                    if (Array.isArray(st.pk)) { puck.x = st.pk[0]; puck.y = st.pk[1]; puck.vx = st.pk[2] || 0; puck.vy = st.pk[3] || 0; }
                    if (typeof st.s1 === 'number') myG = st.s1;
                    if (typeof st.s2 === 'number') aiG = st.s2;
                    if (st.bn) banner = { text: st.bn, life: 0.7 };
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (st.win === 2) { safeCoins(12, 'Online 2P Air Hockey Win!', 'hockey', false); safeConfetti(28); }
                        draw(st.win === 2 ? '🏆 YOU WIN! (P2)' : '🏆 PLAYER 1 WINS!', `Final Score ${myG} - ${aiG} • ${againText('hockey')}`, st.win === 2 ? '#fb7185' : '#38bdf8');
                    }
                },
                packGuestInput() { return { x: Math.round(ai.x), y: Math.round(ai.y) }; },
                applyGuestInput(inp) {
                    if (inp && typeof inp.x === 'number' && typeof inp.y === 'number') {
                        ptr2Target = { x: Math.max(W / 2 + ai.r + 4, Math.min(W - 36, inp.x)), y: Math.max(36, Math.min(H - 36, inp.y)) };
                    }
                }
            });
        }
        global.__getHockeyState = () => ({ active, is2P: is2P(), p1X: me.x, p1Y: me.y, p2X: ai.x, p2Y: ai.y, myG, aiG, _testStep(dt) { update(dt); draw(); } });
        registerGame('hockey', {
            start: startHockeyGame,
            togglePause: togglePauseHockey,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 37: 🎰 CUBE PINBALL (NEON ARCADE PINBALL MACHINE!)
    // Sub-stepped physics, responsive Left/Right flippers, 4 pop bumpers, 3 balls!
    // =========================================================================
    (function initPinballGame() {
        const canvas = document.getElementById('canvas-pinball');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_pinball_best';
        const BUMPERS = [
            { x: 165, y: 155, r: 28, col: '#ec4899', flash: 0, pts: 50 },
            { x: 295, y: 155, r: 28, col: '#38bdf8', flash: 0, pts: 50 },
            { x: 230, y: 245, r: 32, col: '#facc15', flash: 0, pts: 100 },
            { x: 130, y: 290, r: 22, col: '#4ade80', flash: 0, pts: 40 },
            { x: 330, y: 290, r: 22, col: '#a855f7', flash: 0, pts: 40 }
        ];
        const WALLS = [
            // Side guide rails funneling toward flippers
            { x1: 28, y1: 425, x2: 122, y2: 492 },
            { x1: 432, y1: 425, x2: 338, y2: 492 },
            // Upper slingshot triangles
            { x1: 72, y1: 350, x2: 118, y2: 422 },
            { x1: 388, y1: 350, x2: 342, y2: 422 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), balls = 3, mult = 1;
        let ball = { x: 230, y: 80, vx: 0, vy: 0, r: 11 };
        let flipL = { px: 122, py: 492, len: 88, angle: 0.42, prev: 0.42, pressed: false };
        let flipR = { px: 338, py: 492, len: 88, angle: Math.PI - 0.42, prev: Math.PI - 0.42, pressed: false };
        let popups = [], touches = new Map(), keysL = false, keysR = false;

        function updateHud() {
            setElText('pinball-score', score);
            setElText('pinball-balls', balls > 0 ? '⚪'.repeat(balls) : '💀');
            setElText('pinball-mult', `${mult}x`);
            setElText('pinball-best', best);
        }

        function launchBall() {
            ball = { x: 408, y: 310, vx: -2.2 - Math.random() * 2.5, vy: -14.5 - Math.random() * 2.0, r: 11 };
            safeSfx('turbo');
        }

        function startPinballGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('pinball');
            active = true; paused = false;
            score = 0; balls = 3; mult = 1; popups = [];
            launchBall();
            const pBtn = document.getElementById('btn-pinball-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePausePinball() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-pinball-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ PINBALL PAUSED', 'Press P or Resume to flip!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function collideSegment(x1, y1, x2, y2, bounce = 0.85, extraPush = 0) {
            const dx = x2 - x1, dy = y2 - y1;
            const l2 = dx * dx + dy * dy || 1;
            const t = Math.max(0, Math.min(1, ((ball.x - x1) * dx + (ball.y - y1) * dy) / l2));
            const cx = x1 + t * dx, cy = y1 + t * dy;
            const rx = ball.x - cx, ry = ball.y - cy;
            const d = Math.hypot(rx, ry);
            const minD = ball.r + 6;
            if (d < minD && d > 0.001) {
                const nx = rx / d, ny = ry / d;
                ball.x = cx + nx * (minD + 0.5);
                ball.y = cy + ny * (minD + 0.5);
                const vn = ball.vx * nx + ball.vy * ny;
                if (vn < 0) {
                    ball.vx -= (1 + bounce) * vn * nx;
                    ball.vy -= (1 + bounce) * vn * ny;
                }
                if (extraPush > 0) {
                    ball.vx += nx * extraPush * (0.4 + t * 0.9);
                    ball.vy += ny * extraPush * (0.4 + t * 0.9) - 2.5;
                    safeSfx('jump');
                }
                return true;
            }
            return false;
        }

        function update(dt) {
            const step = dt * 60;
            const tVals = Array.from(touches.values());
            flipL.pressed = keysL || tVals.includes('L');
            flipR.pressed = keysR || tVals.includes('R');

            const targetL = flipL.pressed ? -0.52 : 0.42;
            const targetR = flipR.pressed ? (Math.PI + 0.52) : (Math.PI - 0.42);
            flipL.prev = flipL.angle; flipR.prev = flipR.angle;
            flipL.angle += (targetL - flipL.angle) * Math.min(1, 0.55 * step);
            flipR.angle += (targetR - flipR.angle) * Math.min(1, 0.55 * step);
            const flSpeed = Math.abs(flipL.angle - flipL.prev);
            const frSpeed = Math.abs(flipR.angle - flipR.prev);

            for (const bm of BUMPERS) if (bm.flash > 0) bm.flash = Math.max(0, bm.flash - dt);

            const sub = 4;
            for (let s = 0; s < sub; s++) {
                ball.vy += (0.29 * step) / sub;
                ball.x += (ball.vx * step) / sub;
                ball.y += (ball.vy * step) / sub;

                // Outer table walls & curved top arch
                if (ball.x < 24 + ball.r) { ball.x = 24 + ball.r; ball.vx = Math.abs(ball.vx) * 0.86; }
                if (ball.x > W - 24 - ball.r) { ball.x = W - 24 - ball.r; ball.vx = -Math.abs(ball.vx) * 0.86; }
                if (ball.y < 30 + ball.r) { ball.y = 30 + ball.r; ball.vy = Math.abs(ball.vy) * 0.88; }
                // Top corner arches so ball rolls smoothly into bumper zone!
                const archDistL = Math.hypot(ball.x - 100, ball.y - 100);
                if (ball.x < 100 && ball.y < 100 && archDistL > 72) {
                    const nx = (100 - ball.x) / archDistL, ny = (100 - ball.y) / archDistL;
                    ball.x = 100 - nx * 72; ball.y = 100 - ny * 72;
                    const vn = ball.vx * nx + ball.vy * ny;
                    if (vn < 0) { ball.vx -= 1.8 * vn * nx; ball.vy -= 1.8 * vn * ny; }
                }
                const archDistR = Math.hypot(ball.x - (W - 100), ball.y - 100);
                if (ball.x > W - 100 && ball.y < 100 && archDistR > 72) {
                    const nx = (W - 100 - ball.x) / archDistR, ny = (100 - ball.y) / archDistR;
                    ball.x = W - 100 - nx * 72; ball.y = 100 - ny * 72;
                    const vn = ball.vx * nx + ball.vy * ny;
                    if (vn < 0) { ball.vx -= 1.8 * vn * nx; ball.vy -= 1.8 * vn * ny; }
                }

                // Static guide walls
                for (const wl of WALLS) collideSegment(wl.x1, wl.y1, wl.x2, wl.y2, 0.88, 0);

                // Flippers!
                const lTipX = flipL.px + Math.cos(flipL.angle) * flipL.len;
                const lTipY = flipL.py + Math.sin(flipL.angle) * flipL.len;
                collideSegment(flipL.px, flipL.py, lTipX, lTipY, 0.75, flipL.pressed && flSpeed > 0.04 ? 14.5 : (flipL.pressed ? 4.5 : 0));

                const rTipX = flipR.px + Math.cos(flipR.angle) * flipR.len;
                const rTipY = flipR.py + Math.sin(flipR.angle) * flipR.len;
                collideSegment(flipR.px, flipR.py, rTipX, rTipY, 0.75, flipR.pressed && frSpeed > 0.04 ? 14.5 : (flipR.pressed ? 4.5 : 0));

                // Pop Bumpers!
                for (const bm of BUMPERS) {
                    const dx = ball.x - bm.x, dy = ball.y - bm.y, d = Math.hypot(dx, dy);
                    if (d < bm.r + ball.r && d > 0.01) {
                        const nx = dx / d, ny = dy / d;
                        ball.x = bm.x + nx * (bm.r + ball.r + 1);
                        ball.y = bm.y + ny * (bm.r + ball.r + 1);
                        ball.vx = nx * 9.8; ball.vy = ny * 9.8;
                        bm.flash = 0.18;
                        const pts = bm.pts * mult;
                        score += pts;
                        if (score >= mult * 1200 && mult < 5) { mult++; safeSfx('levelup'); }
                        if (Math.random() < 0.35) safeCoins(1, 'Pinball Bumper!', 'pinball', true);
                        safeSfx('score');
                        popups.push({ x: bm.x, y: bm.y - bm.r, text: `+${pts}`, color: bm.col, life: 32 });
                    }
                }
            }

            // Speed clamp
            const spd = Math.hypot(ball.vx, ball.vy);
            if (spd > 18) { ball.vx = (ball.vx / spd) * 18; ball.vy = (ball.vy / spd) * 18; }

            // Drain below flippers
            if (ball.y > H + 20) {
                balls--;
                mult = 1;
                safeSfx('bonk');
                updateHud();
                if (balls <= 0) {
                    active = false;
                    if (raf) cancelAnimationFrame(raf);
                    best = saveBestScore(BEST_KEY, score, 'pinball-best');
                    const bon = Math.floor(score / 80);
                    if (bon > 0) safeCoins(bon, 'Cube Pinball!', 'pinball', false);
                    safeSfx('crash');
                    draw('🎰 TILT / BALLS OUT!', `Final Score: ${score} • Tap or START for 3 fresh balls!`, '#fde047');
                    return;
                }
                launchBall();
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.7 * step; popups[i].life -= step;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'pinball-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#f472b6') {
            const real3D = look3D('pinball', ctx, { bumpers: BUMPERS, walls: WALLS, flipL, flipR, ball, skin: skin3D() });
            if (!real3D) {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#1e1b4b'); g.addColorStop(1, '#090d1f');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.roundRect(18, 22, W - 36, H - 10, [82, 82, 8, 8]); ctx.stroke();

            // Guide rails
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
            for (const wl of WALLS) {
                ctx.beginPath(); ctx.moveTo(wl.x1, wl.y1); ctx.lineTo(wl.x2, wl.y2); ctx.stroke();
            }

            // Pop Bumpers
            for (const bm of BUMPERS) {
                if (bm.flash > 0) { ctx.save(); ctx.shadowColor = bm.col; ctx.shadowBlur = 34; }
                const cap = global.CubeProps?.draw(ctx, 'chip', bm.x, bm.y - 2, bm.r * 2.35 + (bm.flash > 0 ? 9 : 0), { colors: [bm.col, bm.flash > 0 ? '#ffffff' : '#fff3c4'], shadow: 0.36 });
                if (bm.flash > 0) ctx.restore();
                ctx.fillStyle = bm.flash > 0 ? '#ffffff' : bm.col;
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
                if (!cap) {
                ctx.beginPath(); ctx.arc(bm.x, bm.y, bm.r + (bm.flash > 0 ? 4 : 0), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
                ctx.fillStyle = '#0f172a'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(String(bm.pts), bm.x, bm.y + 5);
            }

            // Flippers
            const drawFlipper = (fl, col) => {
                const tx = fl.px + Math.cos(fl.angle) * fl.len;
                const ty = fl.py + Math.sin(fl.angle) * fl.len;
                ctx.strokeStyle = col; ctx.lineWidth = 14; ctx.lineCap = 'round';
                ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.moveTo(fl.px + 3, fl.py + 6); ctx.lineTo(tx + 3, ty + 6); ctx.stroke(); ctx.restore();
                ctx.beginPath(); ctx.moveTo(fl.px, fl.py); ctx.lineTo(tx, ty); ctx.stroke();
                ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fl.px, fl.py - 4); ctx.lineTo(tx, ty - 4); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(fl.px, fl.py, 7, 0, Math.PI * 2); ctx.fill();
            };
            drawFlipper(flipL, flipL.pressed ? '#fde047' : '#38bdf8');
            drawFlipper(flipR, flipR.pressed ? '#fde047' : '#f472b6');

            // Pinball (uses equipped Cube Skin!)
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, ball.x, ball.y, ball.r * 2.1, { grid: 2, shape: 'circle', lineWidth: 2.2 });
            } else {
                if (!(global.CubeProps?.draw(ctx, 'steelball', ball.x, ball.y, ball.r * 2.1))) {
                ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ball.x - 3, ball.y - 3, 3.5, 0, Math.PI * 2); ctx.fill();
                }
            }

            }
            // Bottom touch hint labels
            ctx.fillStyle = real3D ? '#ffffff' : 'rgba(255,255,255,0.45)'; ctx.font = '800 12px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('◀ TAP LEFT FLIPPER', W * 0.25, H - 18);
            ctx.fillText('TAP RIGHT FLIPPER ▶', W * 0.75, H - 18);

            ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.strokeText(pp.text, pp.x, pp.y);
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
            ball = { x: 230, y: 100, vx: 0, vy: 0, r: 11 };
            updateHud();
            draw('🎰 CUBE PINBALL!', 'Tap Left/Right sides (or A/D / Arrows) to flip • Smash neon bumpers!', '#f472b6');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startPinballGame(); return; }
            if (paused) { togglePausePinball(); return; }
            const pt = getCanvasPoint(canvas, e);
            touches.set(e.pointerId, pt.x < W / 2 ? 'L' : 'R');
        });
        canvas.addEventListener('pointerup', (e) => touches.delete(e.pointerId));
        canvas.addEventListener('pointercancel', (e) => touches.delete(e.pointerId));
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('pinball') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'z' || e.key === 'Z') { e.preventDefault(); keysL = true; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'm' || e.key === 'M') { e.preventDefault(); keysR = true; }
            if (e.key === ' ' && !active) { e.preventDefault(); startPinballGame(); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'z' || e.key === 'Z') keysL = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'm' || e.key === 'M') keysR = false;
        });

        global.startPinballGame = startPinballGame;
        global.togglePausePinball = togglePausePinball;
        registerGame('pinball', {
            start: startPinballGame,
            togglePause: togglePausePinball,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 38: 🎳 CUBE BOWLING (10-FRAME PHYSICS BOWLING ALLEY!)
    // Swipe UP to curve & roll! Pin-to-pin collisions, Strikes & Spares!
    // =========================================================================
    (function initBowlingGame() {
        const canvas = document.getElementById('canvas-bowling');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_bowling_best';
        const LANE_L = 104, LANE_R = W - 104;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), frameNum = 1, rollNum = 1, strikes = 0;
        let phase = 'aim'; // aim | roll | settle
        let ball = { x: W / 2, y: H - 72, vx: 0, vy: 0, spin: 0, r: 19 };
        let pins = [], drag = null, settleTimer = 0, aimOsc = 0;
        let banner = { text: '', life: 0 };

        function updateHud() {
            setElText('bowling-score', score);
            setElText('bowling-frame', `${Math.min(10, frameNum)}/10`);
            setElText('bowling-strikes', strikes);
            setElText('bowling-best', best);
        }

        function resetPins() {
            pins = [];
            const rows = 4;
            for (let row = 0; row < rows; row++) {
                const count = row + 1;
                const py = 175 - row * 28;
                const startX = W / 2 - (count - 1) * 20;
                for (let c = 0; c < count; c++) {
                    pins.push({ x: startX + c * 40, y: py, vx: 0, vy: 0, down: false, ang: 0 });
                }
            }
        }

        function resetBall() {
            ball = { x: W / 2, y: H - 72, vx: 0, vy: 0, spin: 0, r: 19 };
            phase = 'aim';
        }

        function startBowlingGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('bowling');
            active = true; paused = false;
            score = 0; frameNum = 1; rollNum = 1; strikes = 0;
            drag = null; banner = { text: '🎳 SWIPE UP TO BOWL!', life: 1.5 };
            resetPins();
            resetBall();
            const pBtn = document.getElementById('btn-bowling-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseBowling() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-bowling-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ BOWLING PAUSED', 'Press P or Resume for your next roll!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function launchRoll(vx, vy, spin) {
            if (phase !== 'aim') return;
            ball.vx = Math.max(-5.5, Math.min(5.5, vx));
            ball.vy = Math.min(-10.5, Math.max(-18.5, vy));
            ball.spin = Math.max(-0.14, Math.min(0.14, spin));
            phase = 'roll';
            settleTimer = 0;
            safeSfx('jump');
        }

        function endRoll() {
            const downNow = pins.filter(p => p.down).length;
            if (rollNum === 1) {
                if (downNow === 10) {
                    strikes++;
                    score += 30;
                    const g = safeCoins(5, 'BOWLING STRIKE!!', 'bowling', true);
                    safeSfx('fanfare');
                    banner = { text: `🎳 STRIKE!! +30 (+${g || 5}💰)`, life: 1.6 };
                    frameNum++;
                    rollNum = 1;
                    resetPins();
                } else {
                    score += downNow * 2;
                    banner = { text: `${downNow} PINS! Roll 2 for Spare!`, life: 1.3 };
                    rollNum = 2;
                    pins = pins.filter(p => !p.down);
                }
            } else {
                const remaining = pins.filter(p => !p.down).length;
                if (remaining === 0) {
                    score += 20;
                    const g = safeCoins(3, 'BOWLING SPARE!', 'bowling', true);
                    safeSfx('upgrade');
                    banner = { text: `✨ SPARE!! +20 (+${g || 3}💰)`, life: 1.5 };
                } else {
                    score += downNow * 2;
                    banner = { text: `Frame ${frameNum} Done!`, life: 1.1 };
                }
                frameNum++;
                rollNum = 1;
                resetPins();
            }

            if (score > best) best = saveBestScore(BEST_KEY, score, 'bowling-best');
            updateHud();

            if (frameNum > 10) {
                active = false;
                if (raf) cancelAnimationFrame(raf);
                const bon = Math.floor(score / 18);
                if (bon > 0) safeCoins(bon, '10-Frame Cube Bowling!', 'bowling', false);
                safeConfetti(24);
                safeSfx('fanfare');
                draw('🏆 10 FRAMES COMPLETE!', `Score: ${score} • Strikes: ${strikes} • Tap START to bowl again!`, '#fde047');
                return;
            }
            resetBall();
        }

        function update(dt) {
            const step = dt * 60;
            aimOsc += dt * 2.6;
            if (banner.life > 0) banner.life = Math.max(0, banner.life - dt);

            if (phase === 'roll') {
                ball.vx += ball.spin * step;
                ball.x += ball.vx * step;
                ball.y += ball.vy * step;
                // Gutters
                if (ball.x < LANE_L + 10) { ball.x = LANE_L + 6; ball.vx = 0; ball.spin = 0; }
                if (ball.x > LANE_R - 10) { ball.x = LANE_R - 6; ball.vx = 0; ball.spin = 0; }

                // Ball hits pins
                for (const p of pins) {
                    const dx = p.x - ball.x, dy = p.y - ball.y, d = Math.hypot(dx, dy);
                    if (d < ball.r + 11 && d > 0.01) {
                        const nx = dx / d, ny = dy / d;
                        if (!p.down) safeSfx('brick');
                        p.down = true;
                        p.vx += nx * 7.5 + ball.vx * 0.6;
                        p.vy += ny * 7.5 + ball.vy * 0.4;
                    }
                }
                // Pin-to-pin chain scatter!
                for (let i = 0; i < pins.length; i++) {
                    const a = pins[i];
                    if (Math.hypot(a.vx, a.vy) > 0.3) {
                        a.x += a.vx * step; a.y += a.vy * step;
                        a.vx *= Math.pow(0.93, step); a.vy *= Math.pow(0.93, step);
                        a.ang += 0.22 * step;
                        for (let j = 0; j < pins.length; j++) {
                            if (i === j) continue;
                            const b = pins[j];
                            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
                            if (d < 20 && d > 0.01) {
                                b.down = true;
                                b.vx += (dx / d) * 4.8;
                                b.vy += (dy / d) * 4.8;
                            }
                        }
                    }
                }
                if (ball.y < 30 || Math.abs(ball.vy) < 0.3) {
                    settleTimer += dt;
                    if (settleTimer >= 0.72) endRoll();
                }
            }
        }

        function getBowlingCam() {
            const C3 = global.Cube3D;
            return C3 ? C3.makeTiltedCam(W, H, {
                screenCy: H * 0.56, depthBase: 2.35, tiltStrength: 0.72,
                scaleX: 0.92, tiltY: 0.78, heightScale: 0.92
            }) : null;
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#fde047') {
            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('bowling'));
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);

            if (use3D) {
                const cam = getBowlingCam();
                const GPU = global.CubeGPU;
                if (GPU) GPU.beginScene(ctx, W, H, { clear: '#0f172a' });
                // Alley neon back wall & glowing pin deck hood!
                const hoodL = cam.project(LANE_L - 26, 36, 0), hoodR = cam.project(LANE_R + 26, 36, 0);
                const hoodLT = cam.project(LANE_L - 26, 36, 78), hoodRT = cam.project(LANE_R + 26, 36, 78);
                C3.drawQuad(ctx, [hoodLT, hoodRT, hoodR, hoodL], '#1e1b4b', '#a855f7', 2);

                // Recessed Dark 3D Gutters + Polished Honey-Oak 3D Bowling Lane!
                C3.drawBox(ctx, cam, LANE_L - 26, 40, LANE_R + 26, H - 8, -14, -4, '#1e293b', { top: '#1e293b', stroke: '#334155' });
                C3.drawBox(ctx, cam, LANE_L, 46, LANE_R, H - 8, -4, 0, '#d97706', { top: '#f59e0b', front: '#92400e', side: '#b45309', stroke: '#78350f' });
                // Receding lane plank lines & red foul line
                for (let x = LANE_L + 28; x < LANE_R; x += 28) {
                    const a = cam.project(x, 46, 0.5), b = cam.project(x, H - 8, 0.5);
                    C3.drawLine(ctx, a.x, a.y, b.x, b.y, 'rgba(120, 53, 15, 0.34)', 1.5);
                }
                const fL = cam.project(LANE_L, H - 115, 0.8), fR = cam.project(LANE_R, H - 115, 0.8);
                C3.drawLine(ctx, fL.x, fL.y, fR.x, fR.y, '#dc2626', 3.5);
                if (GPU) GPU.endScene(ctx);

                // Aim guide line on 3D lane
                if (phase === 'aim') {
                    const aimX = drag ? (ball.x + (drag.cx - drag.sx) * 0.9) : (ball.x + Math.sin(aimOsc) * 58);
                    const p0 = cam.project(ball.x, ball.y - 20, 2), p1 = cam.project(aimX, ball.y - 185, 2);
                    ctx.save(); ctx.setLineDash([7, 7]); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
                    ctx.restore();
                }

                // Painter-sort 3D Standing/Fallen Pins + 3D Bowling Ball far -> near!
                const items = pins.map(p => ({ kind: 'pin', y: p.y, p }));
                items.push({ kind: 'ball', y: ball.y });
                items.sort((a, b) => a.y - b.y);

                for (const it of items) {
                    if (it.kind === 'pin') {
                        const p = it.p;
                        const base = cam.project(p.x, p.y, 0);
                        const sc = base.s;
                        ctx.save();
                        if (p.down) ctx.globalAlpha = 0.72;
                        ctx.fillStyle = 'rgba(2, 6, 23, 0.34)';
                        ctx.beginPath(); ctx.ellipse(base.x, base.y, 9 * sc, 4 * sc, 0, 0, Math.PI * 2); ctx.fill();
                        if (global.CubeProps?.fit(ctx, 'pin', base.x, base.y - (p.down ? 5 : 21) * sc, 17 * sc, 44 * sc, { angle: p.down ? p.ang + Math.PI / 2 : 0 })) { /* a real pin */ }
                        else if (p.down) {
                            // Fallen 3D pin lying on the wood lane
                            ctx.translate(base.x, base.y);
                            ctx.rotate(p.ang);
                            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
                            ctx.beginPath(); ctx.roundRect(-14 * sc, -4.5 * sc, 28 * sc, 9 * sc, 4 * sc); ctx.fill(); ctx.stroke();
                            ctx.fillStyle = '#ef4444'; ctx.fillRect(2 * sc, -4 * sc, 4 * sc, 8 * sc);
                        } else {
                            // Tall standing 3D Bowling Pin with red neck bands!
                            const ph = 36 * sc, pw = 9.5 * sc;
                            ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.6;
                            ctx.beginPath();
                            ctx.ellipse(base.x, base.y - ph * 0.34, pw, ph * 0.38, 0, 0, Math.PI * 2);
                            ctx.fill(); ctx.stroke();
                            ctx.fillStyle = '#ef4444';
                            ctx.fillRect(base.x - pw * 0.56, base.y - ph * 0.72, pw * 1.12, ph * 0.14);
                            ctx.fillStyle = '#ffffff';
                            ctx.beginPath(); ctx.arc(base.x, base.y - ph * 0.85, pw * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                        }
                        ctx.restore();
                    } else {
                        const bFoot = cam.project(ball.x, ball.y, 0);
                        const bCen = cam.project(ball.x, ball.y, ball.r * 0.85);
                        const br = Math.max(8, ball.r * bCen.s);
                        ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
                        ctx.beginPath(); ctx.ellipse(bFoot.x, bFoot.y + 2, br * 1.08, br * 0.42, 0, 0, Math.PI * 2); ctx.fill();
if (!(global.CubeProps?.draw(ctx, 'bowlingball', bCen.x, bCen.y, br * 2.1, { colors: ['#1d4ed8'], angle: phase === 'aim' ? 0 : ball.y * 0.03 }))) {
                        const bg = ctx.createRadialGradient(bCen.x - br * 0.3, bCen.y - br * 0.35, br * 0.12, bCen.x, bCen.y, br);
                        bg.addColorStop(0, '#60a5fa'); bg.addColorStop(0.55, '#1d4ed8'); bg.addColorStop(1, '#0f172a');
                        ctx.fillStyle = bg; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.arc(bCen.x, bCen.y, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                        drawMiniCubie(ctx, bCen.x, bCen.y, br * 0.82, { face: false });
}
                    }
                }
            } else {
                // Gutters
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(LANE_L - 22, 40, LANE_R - LANE_L + 44, H - 50);
                // Polished bowling wood lane
                const wood = ctx.createLinearGradient(LANE_L, 0, LANE_R, 0);
                wood.addColorStop(0, '#d97706'); wood.addColorStop(0.5, '#f59e0b'); wood.addColorStop(1, '#d97706');
                ctx.fillStyle = wood;
                ctx.fillRect(LANE_L, 48, LANE_R - LANE_L, H - 58);
                ctx.strokeStyle = 'rgba(120, 53, 15, 0.35)'; ctx.lineWidth = 2;
                for (let x = LANE_L + 28; x < LANE_R; x += 28) {
                    ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x, H - 10); ctx.stroke();
                }
                ctx.fillStyle = '#dc2626'; ctx.fillRect(LANE_L, H - 115, LANE_R - LANE_L, 4);
                for (const p of pins) {
                    ctx.save(); ctx.translate(p.x, p.y);
                    if (p.down) { ctx.rotate(p.ang); ctx.globalAlpha = 0.65; }
if (!(global.CubeProps?.fit(ctx, 'pin', 0, -8, 16, 38))) {
                    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
}
                    ctx.restore();
                }
                if (phase === 'aim') {
                    const aimX = drag ? (ball.x + (drag.cx - drag.sx) * 0.9) : (ball.x + Math.sin(aimOsc) * 58);
                    ctx.save(); ctx.setLineDash([7, 7]); ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.moveTo(ball.x, ball.y - 20); ctx.lineTo(aimX, ball.y - 165); ctx.stroke();
                    ctx.restore();
                }
if (!(global.CubeProps?.draw(ctx, 'bowlingball', ball.x, ball.y, ball.r * 2.1, { colors: ['#1d4ed8'] }))) {
                ctx.fillStyle = '#1d4ed8'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                drawMiniCubie(ctx, ball.x, ball.y, 18, { face: false });
}
            }

            if (banner.life > 0) {
                ctx.fillStyle = 'rgba(15,23,42,0.88)';
                ctx.beginPath(); ctx.roundRect(W / 2 - 165, 14, 330, 36, 12); ctx.fill();
                ctx.fillStyle = '#fde047'; ctx.font = '900 17px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(banner.text, W / 2, 38);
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
            resetPins(); resetBall(); updateHud();
            draw('🎳 CUBE BOWLING!', 'Slide ball left/right & SWIPE UP (or Space) to bowl Strikes!', '#f59e0b');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startBowlingGame(); return; }
            if (paused) { togglePauseBowling(); return; }
            if (phase !== 'aim') return;
            const pt = getCanvasPoint(canvas, e);
            drag = { sx: pt.x, sy: pt.y, cx: pt.x, cy: pt.y };
            ball.x = Math.max(LANE_L + 22, Math.min(LANE_R - 22, pt.x));
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !drag || phase !== 'aim') return;
            const pt = getCanvasPoint(canvas, e);
            drag.cx = pt.x; drag.cy = pt.y;
            if (pt.y > H - 140) ball.x = Math.max(LANE_L + 22, Math.min(LANE_R - 22, pt.x));
        });
        const releaseBowl = () => {
            if (!drag || phase !== 'aim') { drag = null; return; }
            const dy = drag.cy - drag.sy;
            const dx = drag.cx - drag.sx;
            drag = null;
            if (dy < -25) {
                launchRoll(dx * 0.045, Math.max(-17.5, dy * 0.095), dx * 0.0005);
            } else {
                // Quick tap bowls along oscillating aim arrow!
                launchRoll(Math.sin(aimOsc) * 2.8, -14.8, 0);
            }
        };
        canvas.addEventListener('pointerup', releaseBowl);
        canvas.addEventListener('pointercancel', () => { drag = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('bowling') || isTypingTarget(e)) return;
            if (phase === 'aim') {
                if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); ball.x = Math.max(LANE_L + 22, ball.x - 16); }
                if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); ball.x = Math.min(LANE_R - 22, ball.x + 16); }
            }
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                e.preventDefault();
                if (!active) startBowlingGame();
                else if (phase === 'aim') launchRoll(Math.sin(aimOsc) * 2.8, -15.0, 0);
            }
        });

        global.startBowlingGame = startBowlingGame;
        global.togglePauseBowling = togglePauseBowling;
        if (global.Cube3D) global.Cube3D.mountToggle('bowling', () => { if (!active) renderIdle(); else draw(); });
        registerGame('bowling', {
            start: startBowlingGame,
            togglePause: togglePauseBowling,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 39: 🗡️ CUBE KNIFE HIT (SPINNING TARGET + BOSS STAGES!)
    // Throw cyber-knives into the spinning Rubik's Cube wheel — don't hit stuck knives!
    // =========================================================================
    (function initKnifeGame() {
        const canvas = document.getElementById('canvas-knife');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_knife_best';
        const WHEEL_X = W / 2, WHEEL_Y = 205, WHEEL_R = 76;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), stage = 1, knivesLeft = 7;
        let wheelAngle = 0, spinSpd = 1.6, spinClock = 0, wheelShake = 0;
        let stuckAngles = [], apples = [], flying = null, popups = [];

        function updateHud() {
            setElText('knife-score', score);
            setElText('knife-stage', stage);
            setElText('knife-left', knivesLeft);
            setElText('knife-best', best);
        }

        function setupStage(st) {
            stage = st;
            const isBoss = st % 4 === 0;
            knivesLeft = isBoss ? 9 : Math.min(11, 5 + Math.floor(st / 2));
            stuckAngles = [];
            const pre = isBoss ? 3 : Math.min(3, Math.floor((st - 1) / 2));
            for (let i = 0; i < pre; i++) stuckAngles.push((i / Math.max(1, pre)) * Math.PI * 2);
            apples = [];
            const appleCount = isBoss ? 3 : 2;
            for (let i = 0; i < appleCount; i++) {
                apples.push({ angle: 0.9 + i * 2.1, alive: true });
            }
            spinSpd = (1.55 + Math.min(1.6, st * 0.14)) * (st % 2 === 0 ? -1 : 1);
            spinClock = 0;
            flying = null;
        }

        function throwKnife() {
            if (!active || paused || flying || knivesLeft <= 0) return;
            flying = { y: H - 82, vy: -24 };
            safeSfx('slice');
        }

        function startKnifeGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('knife');
            active = true; paused = false;
            score = 0; popups = [];
            setupStage(1);
            const pBtn = document.getElementById('btn-knife-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseKnife() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-knife-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ KNIFE HIT PAUSED', 'Press P or Resume to keep throwing!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            const step = dt * 60;
            spinClock += dt;
            if (wheelShake > 0) wheelShake = Math.max(0, wheelShake - dt * 28);
            const mod = stage >= 3 ? (0.65 + 0.65 * Math.sin(spinClock * 1.9)) : 1;
            wheelAngle += spinSpd * mod * dt;

            if (flying) {
                flying.y += flying.vy * step;
                if (flying.y <= WHEEL_Y + WHEEL_R + 6) {
                    const hitAngle = Math.PI / 2 - wheelAngle;
                    const normDiff = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
                    // Check collision with stuck knives
                    for (const sa of stuckAngles) {
                        if (normDiff(hitAngle, sa) < 0.24) {
                            active = false;
                            if (raf) cancelAnimationFrame(raf);
                            best = saveBestScore(BEST_KEY, score, 'knife-best');
                            const b = Math.floor(score / 35);
                            if (b > 0) safeCoins(b, 'Cube Knife Hit!', 'knife', false);
                            safeSfx('crash');
                            updateHud();
                            draw('💥 KNIFE CLANG!', `Stage ${stage} • Score: ${score} • Tap or START to throw again!`, '#f87171');
                            return;
                        }
                    }
                    // Slice orbiting coins/apples!
                    for (const ap of apples) {
                        if (ap.alive && normDiff(hitAngle, ap.angle) < 0.34) {
                            ap.alive = false;
                            score += 25;
                            const g = safeCoins(3, 'Sliced Orbit Coin!', 'knife', true);
                            popups.push({ x: WHEEL_X, y: WHEEL_Y + WHEEL_R + 28, text: `🍎 +${g || 3} 💰!`, color: '#fde047', life: 38 });
                        }
                    }
                    stuckAngles.push(hitAngle);
                    knivesLeft--;
                    score += 10;
                    wheelShake = 6;
                    flying = null;
                    safeSfx('brick');

                    if (knivesLeft <= 0) {
                        const isBoss = stage % 4 === 0;
                        score += isBoss ? 150 : 40;
                        const g = safeCoins(isBoss ? 10 : 3, isBoss ? 'BOSS CUBE SHATTERED!' : `Stage ${stage} Clear!`, 'knife', !isBoss);
                        safeSfx('fanfare');
                        if (isBoss) safeConfetti(22);
                        popups.push({ x: WHEEL_X, y: WHEEL_Y, text: isBoss ? `👑 BOSS BEAT! +${g || 10}💰` : `✨ STAGE ${stage + 1}!`, color: '#4ade80', life: 50 });
                        setupStage(stage + 1);
                    }
                    if (score > best) best = saveBestScore(BEST_KEY, score, 'knife-best');
                    updateHud();
                }
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.7 * step; popups[i].life -= step;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#fde047') {
            const real3D = look3D('knife', ctx, { wheel: { x: WHEEL_X, y: WHEEL_Y, r: WHEEL_R }, bump: wheelShake, boss: stage % 4 === 0, angle: wheelAngle, stuck: stuckAngles, apples, flying: Boolean(flying), knifeY: flying ? flying.y : H - 82, left: knivesLeft, stage, skin: skin3D() });
            if (!real3D) {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#1e293b');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            const isBoss = stage % 4 === 0;
            const wy = WHEEL_Y - wheelShake;

            // Stuck knives
            for (const sa of stuckAngles) {
                const a = sa + wheelAngle;
                ctx.save(); ctx.translate(WHEEL_X + Math.cos(a) * WHEEL_R, wy + Math.sin(a) * WHEEL_R);
                ctx.rotate(a - Math.PI / 2);
if (!(global.CubeProps?.fit(ctx, 'knife', 0, 18, 17, 66))) {
                ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-4, -10, 8, 36);
                ctx.fillStyle = '#38bdf8'; ctx.fillRect(-6, 22, 12, 18);
}
                ctx.restore();
            }

            // Orbiting apples/coins
            for (const ap of apples) {
                if (!ap.alive) continue;
                const a = ap.angle + wheelAngle;
                const ax = WHEEL_X + Math.cos(a) * (WHEEL_R + 20);
                const ay = wy + Math.sin(a) * (WHEEL_R + 20);
if (!(global.CubeProps?.draw(ctx, 'apple', ax, ay, 30, { colors: ['#ffc91f'] }))) {
                ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(ax, ay, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fef9c3'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('$', ax, ay + 4);
}
            }

            // Spinning Cube Wheel
            ctx.save(); ctx.translate(WHEEL_X, wy); ctx.rotate(wheelAngle);
            ctx.fillStyle = isBoss ? '#eab308' : '#1d4ed8';
            ctx.strokeStyle = isBoss ? '#fef08a' : '#38bdf8'; ctx.lineWidth = 5;
            const log = global.CubeProps?.ready() && ctx.createRadialGradient(0, 0, 4, 0, 0, WHEEL_R);
            if (log) { // a slice of a tree with rings and bark
                for (let k = 0; k <= 14; k++) log.addColorStop(k / 14, isBoss ? (k % 2 ? '#e8b23a' : '#f7d674') : (k % 2 ? '#c98f52' : '#e5b679'));
                ctx.fillStyle = log; ctx.strokeStyle = '#5a3517'; ctx.lineWidth = 9;
            }
            ctx.beginPath(); ctx.arc(0, 0, WHEEL_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            drawMiniCubie(ctx, 0, 0, 82, {
                useSkin: !isBoss,
                stickers: isBoss ? ['#fde047', '#ef4444', '#f97316', '#fde047'] : ['#ef4444', '#facc15', '#3b82f6', '#22c55e'],
                face: isBoss
            });
            ctx.restore();

            if (isBoss) {
                ctx.fillStyle = '#fde047'; ctx.font = '900 16px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`👑 BOSS STAGE ${stage}!`, W / 2, 34);
            }

            // Flying or Ready knife
            const ky = flying ? flying.y : H - 82;
if (!(global.CubeProps?.fit(ctx, 'knife', W / 2, ky + 6, 19, 74))) {
            ctx.fillStyle = '#f8fafc'; ctx.beginPath();
            ctx.moveTo(W / 2, ky - 24); ctx.lineTo(W / 2 + 7, ky + 12); ctx.lineTo(W / 2 - 7, ky + 12); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#0ea5e9'; ctx.fillRect(W / 2 - 6, ky + 12, 12, 22);
}

            // Remaining knives indicator on left
            for (let i = 0; i < knivesLeft; i++) {
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(22, H - 30 - i * 16, 22, 6);
            }

            } else if (stage % 4 === 0) {
                ctx.fillStyle = '#fde047'; ctx.font = '900 20px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                edge3D(true, ctx, `👑 BOSS STAGE ${stage}!`, W / 2, 62); ctx.fillText(`👑 BOSS STAGE ${stage}!`, W / 2, 62);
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
            setupStage(1); updateHud();
            draw('🗡️ CUBE KNIFE HIT!', 'Tap or press Space to throw knives into the spinning Cube • Slice $ Coins!', '#38bdf8');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startKnifeGame(); return; }
            if (paused) { togglePauseKnife(); return; }
            throwKnife();
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('knife') || isTypingTarget(e)) return;
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                e.preventDefault();
                if (!active) startKnifeGame(); else throwKnife();
            }
        });

        global.startKnifeGame = startKnifeGame;
        global.togglePauseKnife = togglePauseKnife;
        registerGame('knife', {
            start: startKnifeGame,
            togglePause: togglePauseKnife,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 40: ⛏️ CUBE TURBO DRILL MINER (VERTICAL STRATA EXCAVATION RIG!)
    // Pilot a downward laser-drill rig through subterranean strata, mine Gold
    // & Diamond veins, grab Fuel Pods, blast Bedrock & reach the Magma Core!
    // =========================================================================
    (function initMinerGame() {
        const canvas = document.getElementById('canvas-miner');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_miner_best';
        const COLS = 10;
        const TILE_W = W / COLS;
        const TILE_H = 48;
        const DRILL_Y = 128;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), level = 1, depthM = 0, fuel = 100, blasts = 3;
        let drillX = W / 2, drillVx = 0, scrollY = 0, nextRowIdx = 0, blastFlash = 0;
        let rows = [], popups = [], sparks = [];
        let ptrX = null, keys = { left: false, right: false };

        function updateHud() {
            setElText('miner-score', score);
            setElText('miner-goal', `${Math.floor(depthM)}m`);
            setElText('miner-level', level);
            setElText('miner-time', `${Math.ceil(Math.max(0, fuel))}%⛽`);
            setElText('miner-best', best);
        }

        function makeRow(rowIdx) {
            const strata = Math.min(5, 1 + Math.floor(rowIdx / 18));
            const cells = [];
            for (let c = 0; c < COLS; c++) {
                const r = Math.random();
                let kind = 'dirt';
                if (rowIdx < 3) {
                    kind = r < 0.22 ? 'gold' : 'dirt';
                } else if (r < 0.075) kind = 'fuel';
                else if (r < 0.13 + strata * 0.015) kind = 'diamond';
                else if (r < 0.30) kind = 'gold';
                else if (r < 0.35) kind = 'tnt';
                else if (r < 0.48 + strata * 0.03) kind = 'bedrock';
                else if (strata >= 2 && r < 0.54 + strata * 0.025) kind = 'lava';
                cells.push({ kind, dug: false });
            }
            // Always guarantee at least 2 passable safe cells so no row is an impossible wall!
            const safe1 = Math.floor(Math.random() * COLS);
            const safe2 = (safe1 + 2 + Math.floor(Math.random() * (COLS - 3))) % COLS;
            if (cells[safe1].kind === 'bedrock' || cells[safe1].kind === 'lava') cells[safe1].kind = 'dirt';
            if (cells[safe2].kind === 'bedrock' || cells[safe2].kind === 'lava') cells[safe2].kind = 'gold';
            return { idx: rowIdx, cells };
        }

        function resetMine() {
            drillX = W / 2; drillVx = 0; scrollY = 0; depthM = 0; level = 1; fuel = 100; blasts = 3;
            blastFlash = 0; nextRowIdx = 0; rows = []; popups = []; sparks = [];
            for (let i = 0; i < 14; i++) rows.push(makeRow(nextRowIdx++));
        }

        function spawnSparks(x, y, col, n = 8) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 170;
                sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, col, life: 0.35 + Math.random() * 0.2 });
            }
            if (sparks.length > 80) sparks.splice(0, sparks.length - 80);
        }

        function triggerBlastWave() {
            if (!active || paused || blasts <= 0) return;
            blasts--;
            blastFlash = 0.45;
            safeSfx('explosion');
            let smashed = 0;
            for (const rw of rows) {
                const ry = DRILL_Y + 46 + rw.idx * TILE_H - scrollY;
                if (ry < DRILL_Y - 40 || ry > DRILL_Y + 195) continue;
                for (let c = 0; c < COLS; c++) {
                    const cell = rw.cells[c];
                    const cx = c * TILE_W + TILE_W / 2;
                    if (!cell.dug && Math.hypot(cx - drillX, ry - DRILL_Y) < 165) {
                        cell.dug = true;
                        smashed++;
                        if (cell.kind === 'bedrock' || cell.kind === 'lava') score += 35;
                        else if (cell.kind === 'gold') score += 90;
                        else if (cell.kind === 'diamond') score += 220;
                    }
                }
            }
            spawnSparks(drillX, DRILL_Y + 26, '#f97316', 24);
            popups.push({ x: drillX, y: DRILL_Y - 12, text: `💥 BLAST x${smashed}!`, color: '#fb923c', life: 45 });
        }

        function startMinerGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('miner');
            active = true; paused = false;
            score = 0; ptrX = null;
            resetMine();
            const pBtn = document.getElementById('btn-miner-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseMiner() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-miner-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ DRILL RIG PAUSED', 'Press P or Resume to keep boring deeper!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function digCell(rw, c, cx, cy) {
            const cell = rw.cells[c];
            if (cell.dug) return;
            cell.dug = true;
            if (cell.kind === 'gold') {
                score += 95;
                safeCoins(2, 'Gold Ore Vein!', 'miner', true);
                safeSfx('score');
                spawnSparks(cx, cy, '#facc15', 10);
                popups.push({ x: cx, y: cy, text: '+95 💰', color: '#fde047', life: 36 });
            } else if (cell.kind === 'diamond') {
                score += 220;
                safeCoins(4, 'Diamond Crystal!', 'miner', true);
                safeSfx('fanfare');
                spawnSparks(cx, cy, '#38bdf8', 14);
                popups.push({ x: cx, y: cy, text: '💎 +220!', color: '#38bdf8', life: 40 });
            } else if (cell.kind === 'fuel') {
                fuel = Math.min(100, fuel + 26);
                score += 40;
                safeSfx('resume');
                spawnSparks(cx, cy, '#4ade80', 12);
                popups.push({ x: cx, y: cy, text: '⛽ +26% FUEL', color: '#4ade80', life: 38 });
            } else if (cell.kind === 'tnt') {
                safeSfx('explosion');
                spawnSparks(cx, cy, '#f97316', 20);
                popups.push({ x: cx, y: cy, text: '💥 TNT CHAIN!', color: '#fb923c', life: 44 });
                for (const orw of rows) {
                    if (Math.abs(orw.idx - rw.idx) <= 1) {
                        for (let oc = Math.max(0, c - 1); oc <= Math.min(COLS - 1, c + 1); oc++) {
                            if (!orw.cells[oc].dug) {
                                orw.cells[oc].dug = true;
                                score += orw.cells[oc].kind === 'diamond' ? 200 : (orw.cells[oc].kind === 'gold' ? 90 : 25);
                            }
                        }
                    }
                }
            } else if (cell.kind === 'bedrock') {
                fuel -= 14;
                safeSfx('bonk');
                spawnSparks(cx, cy, '#94a3b8', 12);
                popups.push({ x: cx, y: cy, text: '🪨 HARD ROCK -14%⛽', color: '#f87171', life: 42 });
            } else if (cell.kind === 'lava') {
                fuel -= 22;
                safeSfx('explosion');
                spawnSparks(cx, cy, '#ef4444', 16);
                popups.push({ x: cx, y: cy, text: '🌋 LAVA BURN -22%⛽', color: '#ef4444', life: 44 });
            } else {
                score += 6;
                spawnSparks(cx, cy, '#b45309', 4);
            }
        }

        function update(dt) {
            if (blastFlash > 0) blastFlash = Math.max(0, blastFlash - dt);
            let dirX = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
            if (dirX === 0 && ptrX !== null) {
                const diff = ptrX - drillX;
                if (Math.abs(diff) > 8) dirX = Math.max(-1, Math.min(1, diff / 42));
            }
            drillVx += (dirX * 340 - drillVx) * Math.min(1, dt * 15);
            drillX = Math.max(26, Math.min(W - 26, drillX + drillVx * dt));

            const drillSpeed = 112 + Math.min(130, level * 14);
            scrollY += drillSpeed * dt;
            depthM = scrollY / 16;
            const newLv = 1 + Math.floor(depthM / 60);
            if (newLv > level) {
                level = newLv;
                blasts = Math.min(5, blasts + 1);
                fuel = Math.min(100, fuel + 18);
                safeSfx('fanfare');
                safeCoins(5, `Mine Strata ${level}!`, 'miner', true);
                popups.push({ x: W / 2, y: DRILL_Y - 26, text: `⬇️ STRATA ${level}! +1 💥 BLAST`, color: '#4ade80', life: 56 });
            }

            // Steady fuel burn
            fuel -= (4.8 + level * 0.45) * dt;

            // Ensure underground rows exist ahead of the drill
            while (rows.length > 0 && (DRILL_Y + 46 + rows[0].idx * TILE_H - scrollY) < -TILE_H * 2) {
                rows.shift();
            }
            while (rows.length < 15) rows.push(makeRow(nextRowIdx++));

            // Collide drill nose with blocks
            const noseY = DRILL_Y + 26;
            const col = Math.max(0, Math.min(COLS - 1, Math.floor(drillX / TILE_W)));
            for (const rw of rows) {
                const ry = DRILL_Y + 46 + rw.idx * TILE_H - scrollY;
                if (noseY >= ry && noseY <= ry + TILE_H) {
                    digCell(rw, col, col * TILE_W + TILE_W / 2, ry + TILE_H / 2);
                }
            }

            if (fuel <= 0) {
                fuel = 0;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, 'miner-best');
                const bon = Math.floor(score / 85);
                if (bon > 0) safeCoins(bon, 'Cube Turbo Drill!', 'miner', false);
                safeSfx('crash');
                updateHud();
                draw('⛏️ OUT OF FUEL!', `Reached ${Math.floor(depthM)}m (Strata ${level}) • Score: ${score}`, '#facc15');
                return;
            }

            for (let i = sparks.length - 1; i >= 0; i--) {
                const sp = sparks[i];
                sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.life -= dt;
                if (sp.life <= 0) sparks.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 36 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'miner-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#facc15') {
            const real3D = look3D('miner', ctx, { w: TILE_W, h: TILE_H, drillY: DRILL_Y, scroll: scrollY, x: drillX, vx: drillVx, rows, sparks, live: active, skin: skin3D() });
            if (!real3D) {
            // Deep earth shaft backdrop (dark excavated tunnel behind dug blocks)
            ctx.fillStyle = '#1c1008';
            ctx.fillRect(0, 0, W, H);

            // Underground block rows
            for (const rw of rows) {
                const ry = DRILL_Y + 46 + rw.idx * TILE_H - scrollY;
                if (ry > H + TILE_H || ry < -TILE_H) continue;
                const strata = Math.min(5, 1 + Math.floor(rw.idx / 18));
                const dirtCols = ['#78350f', '#713f12', '#312e81', '#3b0764', '#450a0a'];
                for (let c = 0; c < COLS; c++) {
                    const cell = rw.cells[c];
                    if (cell.dug) continue;
                    const x = c * TILE_W;
                    ctx.fillStyle = cell.kind === 'bedrock' ? '#475569' : (cell.kind === 'lava' ? '#dc2626' : dirtCols[strata - 1]);
                    ctx.fillRect(x + 1, ry + 1, TILE_W - 2, TILE_H - 2);
                    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5;
                    ctx.strokeRect(x + 1, ry + 1, TILE_W - 2, TILE_H - 2);
                    const cx = x + TILE_W / 2, cy = ry + TILE_H / 2;
                    if (cell.kind === 'gold') {
                        ctx.fillStyle = '#facc15';
                        ctx.beginPath(); ctx.roundRect(cx - 12, cy - 10, 24, 20, 5); ctx.fill();
                        ctx.fillStyle = '#fef08a'; ctx.fillRect(cx - 6, cy - 5, 8, 6);
                    } else if (cell.kind === 'diamond') {
                        ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.moveTo(cx, cy - 13); ctx.lineTo(cx + 12, cy); ctx.lineTo(cx, cy + 13); ctx.lineTo(cx - 12, cy); ctx.closePath(); ctx.fill(); ctx.stroke();
                    } else if (cell.kind === 'fuel') {
                        ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.roundRect(cx - 13, cy - 13, 26, 26, 6); ctx.fill(); ctx.stroke();
                        ctx.fillStyle = '#ffffff'; ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('⛽', cx, cy + 5);
                    } else if (cell.kind === 'tnt') {
                        ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.roundRect(cx - 14, cy - 12, 28, 24, 5); ctx.fill(); ctx.stroke();
                        ctx.fillStyle = '#ffffff'; ctx.font = '900 10px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('TNT', cx, cy + 4);
                    } else if (cell.kind === 'bedrock') {
                        ctx.fillStyle = '#94a3b8'; ctx.fillRect(x + 8, ry + 8, TILE_W - 16, 6);
                    } else if (cell.kind === 'lava') {
                        ctx.fillStyle = '#fb923c';
                        ctx.beginPath(); ctx.arc(cx - 8, cy, 7, 0, Math.PI * 2); ctx.arc(cx + 10, cy + 2, 6, 0, Math.PI * 2); ctx.fill();
                    }
                }
            }

            }
            // Blast shockwave ring
            if (blastFlash > 0) {
                ctx.strokeStyle = `rgba(251, 146, 60, ${blastFlash * 2})`; ctx.lineWidth = 6;
                ctx.beginPath(); ctx.arc(drillX, DRILL_Y + 20, (0.5 - blastFlash) * 320, 0, Math.PI * 2); ctx.stroke();
            }

            if (!real3D) {
            // Turbo Drill Rig Machine
            ctx.save();
            ctx.translate(drillX, DRILL_Y);
            // Spinning metal drill bit pointing DOWN!
            ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(-16, 12); ctx.lineTo(16, 12); ctx.lineTo(0, 38); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(-11, 18); ctx.lineTo(11, 18); ctx.moveTo(-6, 26); ctx.lineTo(6, 26); ctx.stroke();
            // Yellow Cube Drill Cabin (uses equipped Cube Skin!)
            drawMiniCubie(ctx, 0, -4, 34, { useSkin: true, stickers: ['#facc15', '#f59e0b', '#38bdf8', '#facc15'], stroke: '#fde047' });
            ctx.restore();

            for (const sp of sparks) {
                ctx.fillStyle = sp.col; ctx.fillRect(sp.x - 2.5, sp.y - 2.5, 5, 5);
            }

            }
            // Top Fuel Gauge & Blast Button Bar
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(0, 0, W, 48);
            ctx.fillStyle = '#94a3b8'; ctx.font = '800 12px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('⛽ FUEL', 14, 29);
            ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(72, 15, 180, 18, 9); ctx.fill();
            ctx.fillStyle = fuel > 35 ? '#22c55e' : (fuel > 18 ? '#facc15' : '#ef4444');
            ctx.beginPath(); ctx.roundRect(72, 15, Math.max(6, 1.8 * fuel), 18, 9); ctx.fill();

            ctx.fillStyle = '#fde047'; ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`⬇️ ${Math.floor(depthM)}m • STRATA ${level}`, W / 2 + 24, 30);

            // Clickable Blast Wave button
            ctx.fillStyle = blasts > 0 ? '#ea580c' : '#334155';
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(W - 142, 8, 128, 32, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif';
            ctx.fillText(`💥 BLAST (${blasts})`, W - 78, 29);

            ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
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
            resetMine(); updateHud();
            draw('⛏️ CUBE TURBO DRILL MINER!', 'Slide finger or A/D to steer downward • Mine Gold & 💎 • Grab ⛽ • Space for 💥 BLAST!', '#facc15');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startMinerGame(); return; }
            if (paused) { togglePauseMiner(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.y < 54 && pt.x > W - 150) { triggerBlastWave(); return; }
            ptrX = pt.x;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (e.buttons > 0 || e.pointerType === 'touch') ptrX = getCanvasPoint(canvas, e).x;
        });
        canvas.addEventListener('pointerup', () => { ptrX = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('miner') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.left = true; ptrX = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.right = true; ptrX = null; }
            if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
                e.preventDefault();
                if (!active) startMinerGame(); else triggerBlastWave();
            }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
        });

        global.startMinerGame = startMinerGame;
        global.togglePauseMiner = togglePauseMiner;
        registerGame('miner', {
            start: startMinerGame,
            togglePause: togglePauseMiner,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 41: 🍪 CUBE CLICKER TYCOON (90s HYPER FEVER BLITZ!)
    // Tap the giant Golden Rubik's Cube, fill FEVER x5, catch Golden Flyers &
    // buy 5 Auto-Cuber upgrades right on canvas!
    // =========================================================================
    (function initClickerGame() {
        const canvas = document.getElementById('canvas-clicker');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_clicker_best';
        const CUBE_X = 225, CUBE_Y = 235, CUBE_R = 88;
        const SHOP_X = 445, SHOP_W = 256;

        let active = false, paused = false, raf = null, lastTs = 0;
        let cubes = 0, totalCrafted = 0, best = readBestScore(BEST_KEY);
        let timeLeft = 90, perClick = 1, perSec = 0, fever = 0, cubeScale = 1, rot = 0;
        let upgrades = [];
        let flyer = null, flyerCd = 8;
        let popups = [], sparks = [], nextCoinMilestone = 200;

        function initUpgrades() {
            upgrades = [
                { icon: '👆', name: 'Finger Tricks', desc: '+2/click', base: 18, owned: 0, addClick: 2, addSec: 0 },
                { icon: '🤖', name: 'Mini-Bot', desc: '+4/sec', base: 40, owned: 0, addClick: 0, addSec: 4 },
                { icon: '⚡', name: 'Speed Mat', desc: '+14/sec', base: 120, owned: 0, addClick: 0, addSec: 14 },
                { icon: '🏭', name: 'Cube Factory', desc: '+45/sec', base: 360, owned: 0, addClick: 0, addSec: 45 },
                { icon: '🚀', name: 'Space Solver', desc: '+140/sec', base: 1000, owned: 0, addClick: 0, addSec: 140 }
            ];
        }

        function getCost(u) {
            return Math.floor(u.base * Math.pow(1.42, u.owned));
        }

        function getMult() {
            if (fever >= 90) return 5;
            if (fever >= 60) return 3;
            if (fever >= 30) return 2;
            return 1;
        }

        function updateHud() {
            setElText('clicker-score', Math.floor(totalCrafted));
            setElText('clicker-cps', `${perSec * getMult()}/s`);
            setElText('clicker-time', `${Math.ceil(Math.max(0, timeLeft))}s`);
            setElText('clicker-best', best);
        }

        function tapGiantCube(px, py) {
            if (!active || paused) return;
            fever = Math.min(100, fever + 7.5);
            const mult = getMult();
            const gain = perClick * mult;
            cubes += gain;
            totalCrafted += gain;
            cubeScale = 1.18;
            safeSfx(mult >= 5 ? 'bonus' : 'score');
            if (popups.length > 12) popups.shift();
            popups.push({ x: (px || CUBE_X) + (Math.random() - 0.5) * 70, y: (py || CUBE_Y - 20) - 12 - Math.random() * 34, text: `+${gain}${mult > 1 ? ` x${mult}` : ''}`, color: mult >= 5 ? '#fde047' : '#38bdf8', life: 34 });
            for (let i = 0; i < 6; i++) {
                const a = Math.random() * Math.PI * 2;
                sparks.push({ x: CUBE_X, y: CUBE_Y, vx: Math.cos(a) * (3 + Math.random() * 4), vy: Math.sin(a) * (3 + Math.random() * 4), col: ['#ef4444', '#facc15', '#38bdf8', '#4ade80'][i % 4], life: 22 });
            }
        }

        function startClickerGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('clicker');
            active = true; paused = false;
            cubes = 0; totalCrafted = 0; timeLeft = 90;
            perClick = 1; perSec = 0; fever = 0; cubeScale = 1;
            flyer = null; flyerCd = 7; nextCoinMilestone = 200;
            popups = []; sparks = [];
            initUpgrades();
            const pBtn = document.getElementById('btn-clicker-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseClicker() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-clicker-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ CLICKER PAUSED', 'Press P or Resume to keep crafting Cubes!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            const step = dt * 60;
            rot += dt * (0.45 + fever * 0.015);
            cubeScale += (1 - cubeScale) * Math.min(1, 0.22 * step);
            fever = Math.max(0, fever - dt * 13);

            const autoGain = perSec * getMult() * dt;
            cubes += autoGain;
            totalCrafted += autoGain;

            // Milestone unified coin rewards!
            if (totalCrafted >= nextCoinMilestone) {
                const g = safeCoins(3, 'Cube Tycoon Milestone!', 'clicker', true);
                popups.push({ x: CUBE_X, y: CUBE_Y + 118, text: `🏆 MILESTONE! +${g || 3} 💰`, color: '#fde047', life: 48 });
                nextCoinMilestone = Math.floor(nextCoinMilestone * 2.1);
            }

            // Flying Golden Mystery Cube!
            flyerCd -= dt;
            if (!flyer && flyerCd <= 0) {
                flyerCd = 11 + Math.random() * 6;
                flyer = { x: -30, y: 75 + Math.random() * 270, vx: 115 };
            }
            if (flyer) {
                flyer.x += flyer.vx * dt;
                if (flyer.x > SHOP_X + 20) flyer = null;
            }

            timeLeft -= dt;
            if (timeLeft <= 0) {
                timeLeft = 0; active = false;
                if (raf) cancelAnimationFrame(raf);
                const fin = Math.floor(totalCrafted);
                best = saveBestScore(BEST_KEY, fin, 'clicker-best');
                const bon = Math.min(40, Math.floor(fin / 250));
                if (bon > 0) safeCoins(bon, 'Cube Clicker Blitz!', 'clicker', false);
                safeConfetti(28);
                safeSfx('fanfare');
                updateHud();
                draw('🍪 TYCOON BLITZ COMPLETE!', `Crafted ${fin.toLocaleString()} Cubes! • Tap START to beat your record!`, '#fde047');
                return;
            }

            for (let i = sparks.length - 1; i >= 0; i--) {
                const sp = sparks[i]; sp.x += sp.vx * step; sp.y += sp.vy * step; sp.life -= step;
                if (sp.life <= 0) sparks.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 0.9 * step; popups[i].life -= step;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (Math.floor(totalCrafted) > best) best = saveBestScore(BEST_KEY, Math.floor(totalCrafted), 'clicker-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#fde047') {
            const real3D = look3D('clicker', ctx, { live: active, cubes, mult: getMult(), fever, scale: cubeScale, rot, x: CUBE_X, y: CUBE_Y, flyer, sparks, sec: perSec * getMult(), shop: { x: SHOP_X, w: SHOP_W, list: upgrades.map((u) => ({ name: u.name, desc: u.desc, owned: u.owned, cost: getCost(u), can: cubes >= getCost(u) })) }, skin: skin3D() });
            if (!real3D) {
            const g = ctx.createLinearGradient(0, 0, W, H);
            g.addColorStop(0, '#0f172a'); g.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

            // Bank balance & Fever meter (left side)
            ctx.fillStyle = '#fde047'; ctx.font = '900 22px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`🧊 ${Math.floor(cubes).toLocaleString()} CUBES`, CUBE_X, 42);
            const mult = getMult();
            ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.roundRect(75, 56, 300, 18, 9); ctx.fill();
            ctx.fillStyle = mult >= 5 ? '#ef4444' : (mult >= 3 ? '#f97316' : '#38bdf8');
            ctx.beginPath(); ctx.roundRect(75, 56, 300 * (fever / 100), 18, 9); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText(mult > 1 ? `🔥 FEVER x${mult}! KEEP TAPPING!` : '🔥 TAP FAST FOR FEVER MULTIPLIER!', CUBE_X, 69);

            // Giant Bouncy Spinning Rubik's Cube!
            ctx.save();
            ctx.translate(CUBE_X, CUBE_Y);
            ctx.scale(cubeScale, cubeScale);
            ctx.fillStyle = mult >= 5 ? 'rgba(250, 204, 21, 0.25)' : 'rgba(56, 189, 248, 0.16)';
            ctx.beginPath(); ctx.arc(0, 0, CUBE_R + 18, 0, Math.PI * 2); ctx.fill();
            drawMiniCubie(ctx, 0, 0, 134, { rot: Math.sin(rot) * 0.22, stroke: mult >= 5 ? '#fde047' : '#38bdf8' });
            ctx.restore();
            ctx.fillStyle = '#94a3b8'; ctx.font = '700 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('👆 TAP / CLICK CUBE (OR PRESS SPACE)!', CUBE_X, H - 30);

            // Flying Golden Mystery Cube
            if (flyer) {
                drawMiniCubie(ctx, flyer.x, flyer.y, 34, { stickers: ['#fde047', '#f59e0b', '#ffffff', '#fde047'], stroke: '#ffffff', rot: rot * 2 });
                ctx.fillStyle = '#fde047'; ctx.font = '900 11px Outfit, sans-serif';
                ctx.fillText('⭐ TAP!', flyer.x, flyer.y - 22);
            }

            // Right-Hand Upgrade Shop Panel
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'; ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(SHOP_X - 8, 16, SHOP_W + 16, H - 32, 16); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#38bdf8'; ctx.font = '900 15px DynaPuff, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🛒 AUTO-CUBER SHOP', SHOP_X + SHOP_W / 2, 42);

            for (let i = 0; i < upgrades.length; i++) {
                const u = upgrades[i];
                const cost = getCost(u);
                const canBuy = cubes >= cost;
                const by = 58 + i * 74;
                ctx.fillStyle = canBuy ? 'rgba(34, 197, 94, 0.22)' : 'rgba(30, 41, 59, 0.85)';
                ctx.strokeStyle = canBuy ? '#4ade80' : '#334155'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(SHOP_X, by, SHOP_W, 64, 12); ctx.fill(); ctx.stroke();
                ctx.textAlign = 'left';
                ctx.fillStyle = '#ffffff'; ctx.font = '900 14px DynaPuff, sans-serif';
                ctx.fillText(`${u.icon} ${u.name} (${u.owned})`, SHOP_X + 12, by + 26);
                ctx.fillStyle = '#94a3b8'; ctx.font = '700 12px Outfit, sans-serif';
                ctx.fillText(u.desc, SHOP_X + 12, by + 48);
                ctx.textAlign = 'right';
                ctx.fillStyle = canBuy ? '#fde047' : '#64748b'; ctx.font = '900 13px Outfit, sans-serif';
                ctx.fillText(`🧊 ${cost}`, SHOP_X + SHOP_W - 12, by + 38);
            }

            for (const sp of sparks) { ctx.fillStyle = sp.col; ctx.fillRect(sp.x - 3, sp.y - 3, 6, 6); }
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
            initUpgrades(); cubes = 0; totalCrafted = 0; fever = 0; timeLeft = 90;
            updateHud();
            draw('🍪 CUBE CLICKER TYCOON!', '90-Second Blitz! Tap fast for 🔥 FEVER x5 & buy Auto-Cuber Upgrades!', '#fde047');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startClickerGame(); return; }
            if (paused) { togglePauseClicker(); return; }
            const pt = getCanvasPoint(canvas, e);
            // Catch Flying Golden Cube!
            if (flyer && Math.hypot(pt.x - flyer.x, pt.y - flyer.y) < 34) {
                const bonus = Math.max(75, Math.floor((perClick * 20 + perSec * 8)));
                cubes += bonus; totalCrafted += bonus;
                const g = safeCoins(5, 'Golden Mystery Cube!', 'clicker', true);
                safeSfx('fanfare');
                popups.push({ x: flyer.x, y: flyer.y, text: `⭐ +${bonus} (+${g || 5}💰)!`, color: '#fde047', life: 48 });
                flyer = null;
                return;
            }
            // Buy Shop Upgrades
            if (pt.x >= SHOP_X && pt.x <= SHOP_X + SHOP_W) {
                for (let i = 0; i < upgrades.length; i++) {
                    const by = 58 + i * 74;
                    if (pt.y >= by && pt.y <= by + 64) {
                        const u = upgrades[i];
                        const cost = getCost(u);
                        if (cubes >= cost) {
                            cubes -= cost; u.owned++;
                            perClick += u.addClick; perSec += u.addSec;
                            safeSfx('upgrade');
                            popups.push({ x: CUBE_X, y: CUBE_Y - 96, text: `✅ ${u.name}!`, color: '#4ade80', life: 36 });
                            updateHud();
                        } else {
                            safeSfx('bonk');
                        }
                        return;
                    }
                }
            }
            tapGiantCube(pt.x, pt.y);
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('clicker') || isTypingTarget(e)) return;
            if (e.key === ' ') {
                e.preventDefault(); if (e.repeat) return; // a key that is held down is one tap
                if (!active) startClickerGame(); else if (paused) togglePauseClicker(); else tapGiantCube();
            }
        });

        global.startClickerGame = startClickerGame;
        global.togglePauseClicker = togglePauseClicker;
        registerGame('clicker', {
            start: startClickerGame,
            togglePause: togglePauseClicker,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // Initialize all 13 extra games' best displays & idle preview canvases immediately!
    Extra.initAll();
})(window);
