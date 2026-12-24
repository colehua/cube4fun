// =============================================================================
// 🎮 6 COMPLETELY DISTINCT HANDCRAFTED ARCADE GAMES (GAMES #192–#197)
// Every game has a 100% unique engine, ruleset, visuals, controls & audio:
//   #192 🧲 Magnet Flip (polarity)      — N/S magnetic repel/attract puzzle (8 chambers)
//   #193 🔦 Shadow Heist (shadowmaze)   — 2D raycasted flashlight & guard cone stealth (5 floors)
//   #194 🎵 Beat Maker DJ (beatmaker)   — 6-track 16-step WebAudio sequencer + DJ Challenge
//   #195 ☄️ Gravity Slingshot (orbitsling) — Newtonian planetary gravity trajectory puzzle (8 systems)
//   #196 🚂 Rail Switcher (railswitch)  — Real-time railroad junction routing strategy
//   #197 ⚗️ Alchemy Lab (alchemylab)    — Element-mixing cauldron discovery + Potion Shop Rush
// =============================================================================
(function (global) {
    'use strict';

    function makeShared(id, canvasId) {
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;
        const canvas = document.getElementById(canvasId);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx || !H_API) return null;
        canvas.style.touchAction = 'none';
        const setPauseBtn = (paused) => {
            const pBtn = document.getElementById('btn-' + id + '-pause');
            if (!pBtn) return;
            pBtn.classList.toggle('paused', !!paused);
            pBtn.textContent = paused ? '▶ Resume' : '⏸️ Pause';
        };
        const pauseOthers = () => {
            try { if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(id); } catch (_) {}
            Extra.pauseAll(id);
        };
        const tone = (freq, dur = 0.12, type = 'triangle', gain = 0.12, slideTo) => {
            try {
                const ac = typeof global.getAudioContext === 'function' ? global.getAudioContext() : null;
                if (!ac) return;
                const osc = ac.createOscillator();
                const g = ac.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(Math.max(40, freq), ac.currentTime);
                if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), ac.currentTime + dur);
                g.gain.setValueAtTime(Math.max(0.001, gain), ac.currentTime);
                g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
                osc.connect(g); g.connect(ac.destination);
                osc.start(); osc.stop(ac.currentTime + dur);
            } catch (_) {}
        };
        const rRect = (x, y, w, h, r) => {
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
            else ctx.rect(x, y, w, h);
        };
        return { Extra, H_API, canvas, ctx, W: canvas.width, H: canvas.height, setPauseBtn, pauseOthers, tone, rRect };
    }

    // =========================================================================
    // GAME #192: 🧲 MAGNET FLIP (polarity) — NORTH/SOUTH MAGNETIC PHYSICS PUZZLE
    // =========================================================================
    function initPolarityGame() {
        const S = makeShared('polarity', 'canvas-polarity');
        if (!S) return;
        const { H_API, canvas, ctx, W, H, setPauseBtn, pauseOthers, tone, rRect } = S;
        const BEST_KEY = 'cube_polarity_best';

        // 8 handcrafted chambers: magnets {x,y,pole:1|-1,str,r}, spikes, walls, keys, exit, crates
        const LEVELS = [
            {
                name: 'Chamber 1: Repel Launch',
                start: { x: 95, y: 360 }, exit: { x: 685, y: 120 },
                magnets: [{ x: 95, y: 425, pole: 1, str: 360, r: 220 }, { x: 685, y: 120, pole: -1, str: 280, r: 220 }],
                walls: [{ x: 260, y: 240, w: 220, h: 24 }],
                spikes: [{ x: 300, y: 446, w: 220, h: 18 }],
                keys: [{ x: 380, y: 155 }]
            },
            {
                name: 'Chamber 2: Polarity Zig-Zag',
                start: { x: 85, y: 240 }, exit: { x: 700, y: 240 },
                magnets: [{ x: 260, y: 110, pole: 1, str: 340, r: 210 }, { x: 500, y: 380, pole: -1, str: 340, r: 210 }],
                walls: [{ x: 370, y: 56, w: 26, h: 210 }, { x: 575, y: 220, w: 26, h: 240 }],
                spikes: [{ x: 220, y: 446, w: 150, h: 18 }, { x: 430, y: 52, w: 140, h: 18 }],
                keys: [{ x: 260, y: 350 }, { x: 495, y: 145 }]
            },
            {
                name: 'Chamber 3: Magnetic Bridge',
                start: { x: 90, y: 390 }, exit: { x: 690, y: 390 },
                magnets: [{ x: 390, y: 120, pole: -1, str: 420, r: 290 }, { x: 390, y: 410, pole: 1, str: 360, r: 200 }],
                walls: [{ x: 230, y: 270, w: 320, h: 24 }],
                spikes: [{ x: 210, y: 446, w: 360, h: 18 }],
                keys: [{ x: 390, y: 215 }]
            },
            {
                name: 'Chamber 4: Twin Coils',
                start: { x: 90, y: 120 }, exit: { x: 695, y: 390 },
                magnets: [{ x: 220, y: 360, pole: 1, str: 360, r: 230 }, { x: 430, y: 130, pole: -1, str: 380, r: 240 }, { x: 620, y: 360, pole: 1, str: 320, r: 200 }],
                walls: [{ x: 290, y: 56, w: 24, h: 230 }, { x: 510, y: 210, w: 24, h: 250 }],
                spikes: [{ x: 315, y: 446, w: 195, h: 18 }],
                keys: [{ x: 185, y: 390 }, { x: 420, y: 350 }, { x: 640, y: 120 }]
            },
            {
                name: 'Chamber 5: Core Reactor',
                start: { x: 85, y: 250 }, exit: { x: 700, y: 250 },
                magnets: [{ x: 390, y: 255, pole: 1, str: 460, r: 270 }, { x: 390, y: 80, pole: -1, str: 280, r: 170 }],
                walls: [{ x: 330, y: 205, w: 120, h: 20 }, { x: 330, y: 300, w: 120, h: 20 }],
                spikes: [{ x: 170, y: 52, w: 440, h: 16 }, { x: 170, y: 446, w: 440, h: 16 }],
                keys: [{ x: 390, y: 145 }, { x: 390, y: 365 }]
            },
            {
                name: 'Chamber 6: Magnet Slalom',
                start: { x: 80, y: 400 }, exit: { x: 705, y: 110 },
                magnets: [{ x: 210, y: 250, pole: -1, str: 360, r: 200 }, { x: 400, y: 250, pole: 1, str: 380, r: 200 }, { x: 585, y: 250, pole: -1, str: 360, r: 200 }],
                walls: [{ x: 300, y: 56, w: 20, h: 160 }, { x: 485, y: 295, w: 20, h: 165 }],
                spikes: [{ x: 140, y: 446, w: 500, h: 18 }],
                keys: [{ x: 210, y: 130 }, { x: 400, y: 380 }, { x: 585, y: 130 }]
            },
            {
                name: 'Chamber 7: Polar Vault',
                start: { x: 90, y: 250 }, exit: { x: 390, y: 250 },
                magnets: [{ x: 150, y: 110, pole: 1, str: 330, r: 210 }, { x: 630, y: 110, pole: -1, str: 330, r: 210 }, { x: 630, y: 395, pole: 1, str: 330, r: 210 }, { x: 150, y: 395, pole: -1, str: 330, r: 210 }],
                walls: [{ x: 305, y: 175, w: 170, h: 20 }, { x: 305, y: 315, w: 170, h: 20 }, { x: 305, y: 175, w: 20, h: 160 }],
                spikes: [{ x: 215, y: 225, w: 20, h: 65 }],
                keys: [{ x: 685, y: 110 }, { x: 685, y: 395 }, { x: 150, y: 110 }]
            },
            {
                name: 'Chamber 8: Grand Finale',
                start: { x: 75, y: 390 }, exit: { x: 710, y: 110 },
                magnets: [{ x: 200, y: 120, pole: -1, str: 390, r: 220 }, { x: 390, y: 380, pole: 1, str: 430, r: 230 }, { x: 560, y: 120, pole: -1, str: 410, r: 220 }, { x: 690, y: 370, pole: 1, str: 360, r: 210 }],
                walls: [{ x: 280, y: 170, w: 22, h: 240 }, { x: 475, y: 56, w: 22, h: 240 }],
                spikes: [{ x: 160, y: 446, w: 480, h: 18 }, { x: 160, y: 52, w: 290, h: 16 }],
                keys: [{ x: 200, y: 385 }, { x: 390, y: 135 }, { x: 560, y: 385 }]
            }
        ];

        let active = false, paused = false, raf = null, lastTs = 0, animT = 0;
        let levelIdx = 0, score = 0, flips = 0, best = H_API.readBestScore(BEST_KEY);
        let player = { x: 95, y: 360, vx: 0, vy: 0, r: 16, pole: 1 }; // 1 = North (Red), -1 = South (Blue)
        let levelKeys = [], sparks = [], wonAll = false;
        const keys = Object.create(null);

        function loadLevel(idx) {
            levelIdx = idx % LEVELS.length;
            const lv = LEVELS[levelIdx];
            player = { x: lv.start.x, y: lv.start.y, vx: 0, vy: 0, r: 16, pole: 1 };
            levelKeys = lv.keys.map(k => ({ x: k.x, y: k.y, got: false }));
            sparks = [];
            syncHud(`🧲 ${lv.name} — WASD/Arrows move • SPACE or Tap to FLIP N/S polarity!`);
        }
        function syncHud(msg) {
            H_API.setElText('polarity-score', score);
            H_API.setElText('polarity-stat2', `Level ${levelIdx + 1}/${LEVELS.length} • ${player.pole > 0 ? '🔴 NORTH' : '🔵 SOUTH'}`);
            H_API.setElText('polarity-stat3', `🔑 ${levelKeys.filter(k => k.got).length}/${levelKeys.length}`);
            H_API.setElText('polarity-best', best);
            if (msg !== undefined) H_API.setElText('polarity-status', msg);
        }
        function flipPolarity() {
            if (!active || paused || wonAll) return;
            player.pole *= -1;
            flips++;
            tone(player.pole > 0 ? 520 : 340, 0.1, 'triangle', 0.12, player.pole > 0 ? 740 : 240);
            for (let i = 0; i < 10; i++) {
                const a = (i / 10) * Math.PI * 2;
                sparks.push({ x: player.x, y: player.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, col: player.pole > 0 ? '#ef4444' : '#38bdf8', life: 0.32 });
            }
            syncHud();
        }
        function circleRectHit(cx, cy, r, rc) {
            const nx = Math.max(rc.x, Math.min(cx, rc.x + rc.w));
            const ny = Math.max(rc.y, Math.min(cy, rc.y + rc.h));
            return Math.hypot(cx - nx, cy - ny) < r;
        }
        function update(dt) {
            animT += dt;
            if (!active || paused || wonAll) return;
            const lv = LEVELS[levelIdx];
            // Thruster nudge (WASD / Arrows)
            const acc = 360;
            if (keys.KeyA || keys.ArrowLeft) player.vx -= acc * dt;
            if (keys.KeyD || keys.ArrowRight) player.vx += acc * dt;
            if (keys.KeyW || keys.ArrowUp) player.vy -= acc * dt;
            if (keys.KeyS || keys.ArrowDown) player.vy += acc * dt;
            // Magnetic forces: SAME pole REPELS, OPPOSITE pole ATTRACTS!
            for (const m of lv.magnets) {
                const dx = player.x - m.x, dy = player.y - m.y;
                const d = Math.hypot(dx, dy);
                if (d > 10 && d < m.r) {
                    const falloff = 1 - d / m.r;
                    const dir = (player.pole === m.pole) ? 1 : -1; // +1 repel, -1 attract
                    const f = m.str * falloff * falloff * 2.2 * dir;
                    player.vx += (dx / d) * f * dt;
                    player.vy += (dy / d) * f * dt;
                }
            }
            // Damping & integrate
            const damp = Math.pow(0.18, dt);
            player.vx *= damp; player.vy *= damp;
            const maxV = 420;
            const sp = Math.hypot(player.vx, player.vy);
            if (sp > maxV) { player.vx = (player.vx / sp) * maxV; player.vy = (player.vy / sp) * maxV; }

            const oldX = player.x, oldY = player.y;
            player.x = Math.max(24, Math.min(W - 24, player.x + player.vx * dt));
            for (const w of lv.walls) { if (circleRectHit(player.x, player.y, player.r, w)) { player.x = oldX; player.vx *= -0.4; } }
            player.y = Math.max(66, Math.min(H - 24, player.y + player.vy * dt));
            for (const w of lv.walls) { if (circleRectHit(player.x, player.y, player.r, w)) { player.y = oldY; player.vy *= -0.4; } }

            // Spikes reset chamber
            for (const spk of lv.spikes) {
                if (circleRectHit(player.x, player.y, player.r - 2, spk)) {
                    H_API.safeSfx('crash');
                    tone(150, 0.22, 'sawtooth', 0.14);
                    loadLevel(levelIdx);
                    return;
                }
            }
            // Keys
            for (const k of levelKeys) {
                if (!k.got && Math.hypot(player.x - k.x, player.y - k.y) < player.r + 16) {
                    k.got = true;
                    score += 50;
                    H_API.safeSfx('coin');
                    tone(880, 0.12, 'triangle', 0.13);
                    syncHud();
                }
            }
            // Exit portal (unlocked when all keys collected)
            const allGot = levelKeys.every(k => k.got);
            if (allGot && Math.hypot(player.x - lv.exit.x, player.y - lv.exit.y) < player.r + 22) {
                score += 150;
                if (score > best) best = H_API.saveBestScore(BEST_KEY, score, 'polarity-best');
                H_API.safeCoins(15, `Magnet Flip Chamber ${levelIdx + 1} Cleared!`, 'polarity', false);
                H_API.safeSfx('fanfare');
                if (levelIdx + 1 >= LEVELS.length) {
                    wonAll = true;
                    H_API.safeConfetti(40);
                    syncHud(`🏆 ALL ${LEVELS.length} CHAMBERS MASTERED! Final Score: ${score}!`);
                } else {
                    loadLevel(levelIdx + 1);
                }
                return;
            }
            for (let i = sparks.length - 1; i >= 0; i--) {
                sparks[i].life -= dt; sparks[i].x += sparks[i].vx * dt; sparks[i].y += sparks[i].vy * dt;
                if (sparks[i].life <= 0) sparks.splice(i, 1);
            }
        }
        function draw(overlayTitle, overlaySub) {
            const lv = LEVELS[levelIdx];
            ctx.fillStyle = '#090d1f';
            ctx.fillRect(0, 0, W, H);
            // Subtle magnetic grid
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)'; ctx.lineWidth = 1;
            for (let x = 0; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 48; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
            // Top bar
            ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.fillRect(0, 0, W, 48);
            ctx.fillStyle = '#e2e8f0'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(`🧲 ${lv.name}`, 16, 24);
            ctx.fillStyle = player.pole > 0 ? '#f87171' : '#38bdf8'; ctx.textAlign = 'right';
            ctx.fillText(`POLARITY: ${player.pole > 0 ? '🔴 NORTH (N)' : '🔵 SOUTH (S)'} • SPACE/TAP TO FLIP`, W - 16, 24);

            // Magnets + animated field rings
            for (const m of lv.magnets) {
                const isN = m.pole > 0;
                const col = isN ? '#ef4444' : '#3b82f6';
                const repelling = player.pole === m.pole;
                for (let ri = 0; ri < 3; ri++) {
                    const phase = ((animT * (repelling ? 0.8 : -0.8) + ri / 3) % 1 + 1) % 1;
                    const rr = 22 + phase * (m.r - 22);
                    ctx.strokeStyle = isN ? `rgba(239,68,68,${0.32 * (1 - phase)})` : `rgba(59,130,246,${0.32 * (1 - phase)})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(m.x, m.y, rr, 0, Math.PI * 2); ctx.stroke();
                }
                ctx.fillStyle = col; ctx.beginPath(); ctx.arc(m.x, m.y, 20, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(isN ? 'N' : 'S', m.x, m.y + 1);
            }
            // Walls
            for (const w of lv.walls) {
                ctx.fillStyle = '#334155'; rRect(w.x, w.y, w.w, w.h, 6); ctx.fill();
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.stroke();
            }
            // Spikes
            for (const s of lv.spikes) {
                ctx.fillStyle = '#dc2626';
                ctx.fillRect(s.x, s.y, s.w, s.h);
                ctx.fillStyle = '#fca5a5';
                for (let sx = s.x + 6; sx < s.x + s.w - 4; sx += 14) {
                    ctx.beginPath(); ctx.moveTo(sx - 5, s.y + s.h); ctx.lineTo(sx, s.y); ctx.lineTo(sx + 5, s.y + s.h); ctx.fill();
                }
            }
            // Keys
            ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const k of levelKeys) {
                if (!k.got) ctx.fillText('🔑', k.x, k.y + Math.sin(animT * 5) * 4);
            }
            // Exit vault
            const unlocked = levelKeys.every(k => k.got);
            ctx.fillStyle = unlocked ? 'rgba(34,197,94,0.28)' : 'rgba(100,116,139,0.25)';
            ctx.beginPath(); ctx.arc(lv.exit.x, lv.exit.y, 24, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = unlocked ? '#4ade80' : '#94a3b8'; ctx.lineWidth = 3; ctx.stroke();
            ctx.font = '22px sans-serif'; ctx.fillText(unlocked ? '🌀' : '🔒', lv.exit.x, lv.exit.y);
            // Sparks
            for (const sp of sparks) { ctx.fillStyle = sp.col; ctx.fillRect(sp.x - 2, sp.y - 2, 5, 5); }
            // Player cube (shows equipped Cube Skin inside while keeping N/S polarity border clear!)
            const pc = player.pole > 0 ? '#ef4444' : '#38bdf8';
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, player.x, player.y, player.r * 2, { grid: 2, radius: 7, stroke: pc, lineWidth: 3.2 });
            } else {
                ctx.fillStyle = pc;
                rRect(player.x - player.r, player.y - player.r, player.r * 2, player.r * 2, 7); ctx.fill();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
            }
            ctx.fillStyle = '#ffffff'; ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
            ctx.strokeText(player.pole > 0 ? 'N' : 'S', player.x, player.y + 1);
            ctx.fillText(player.pole > 0 ? 'N' : 'S', player.x, player.y + 1);

            if (wonAll) H_API.drawOverlay(ctx, W, H, '🏆 MAGNET MASTER!', `All ${LEVELS.length} chambers cleared! Score ${score} — Tap to play again!`, '#4ade80');
            else if (overlayTitle) H_API.drawOverlay(ctx, W, H, overlayTitle, overlaySub, '#38bdf8');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            update(dt);
            draw();
            raf = requestAnimationFrame(loop);
        }
        function start() {
            H_API.safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers();
            active = true; paused = false; wonAll = false; score = 0; flips = 0;
            setPauseBtn(false);
            loadLevel(0);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused; setPauseBtn(paused);
            if (paused) { if (raf) cancelAnimationFrame(raf); draw('⏸️ MAGNET FLIP PAUSED', 'Press Resume to continue!'); }
            else { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active || wonAll) { start(); return; }
            if (paused) { togglePause(); return; }
            flipPolarity();
            draw();
        });
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('polarity') || H_API.isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePause(); return; }
            keys[e.code] = true;
            if (e.code === 'Space' && !e.repeat) { if (!active || wonAll) start(); else flipPolarity(); }
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        global.__getPolarityState = () => ({
            active, levelIdx, totalLevels: LEVELS.length, score, flips, wonAll,
            player: { x: Math.round(player.x), y: Math.round(player.y), vx: Math.round(player.vx), vy: Math.round(player.vy), pole: player.pole },
            keysCollected: levelKeys.filter(k => k.got).length,
            _testFlip: () => flipPolarity(),
            _testStep: (dt) => { update(dt); draw(); },
            _testTeleport: (x, y) => { player.x = x; player.y = y; }
        });
        H_API.registerGame('polarity', {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(false); },
            isActive: () => active, isPaused: () => paused,
            renderIdle() { loadLevel(0); draw('🧲 MAGNET FLIP', 'Same poles REPEL, opposite poles ATTRACT! Press START or tap to play!'); },
            reloadBest() { best = H_API.readBestScore(BEST_KEY); syncHud(); }
        });
        loadLevel(0);
        draw('🧲 MAGNET FLIP', 'Same poles REPEL, opposite poles ATTRACT! Press START or tap to play!');
    }

    // =========================================================================
    // GAME #193: 🔦 SHADOW HEIST (shadowmaze) — 2D RAYCAST STEALTH MANSION
    // =========================================================================
    function initShadowMazeGame() {
        const S = makeShared('shadowmaze', 'canvas-shadowmaze');
        if (!S) return;
        const { H_API, canvas, ctx, W, H, setPauseBtn, pauseOthers, tone, rRect } = S;
        const BEST_KEY = 'cube_shadowmaze_best';

        const FLOORS = [
            {
                name: 'Floor 1: Art Gallery',
                start: { x: 70, y: 410 }, exit: { x: 710, y: 95 },
                walls: [{ x: 180, y: 120, w: 22, h: 250 }, { x: 380, y: 160, w: 22, h: 260 }, { x: 560, y: 60, w: 22, h: 250 }],
                guards: [{ ax: 280, ay: 140, bx: 280, by: 390, spd: 75 }, { ax: 480, ay: 390, bx: 480, by: 140, spd: 85 }],
                gems: [{ x: 280, y: 260 }, { x: 480, y: 260 }, { x: 660, y: 380 }]
            },
            {
                name: 'Floor 2: Laser Vault',
                start: { x: 70, y: 250 }, exit: { x: 710, y: 250 },
                walls: [{ x: 210, y: 60, w: 22, h: 165 }, { x: 210, y: 300, w: 22, h: 170 }, { x: 420, y: 160, w: 120, h: 22 }, { x: 420, y: 320, w: 120, h: 22 }],
                guards: [{ ax: 320, ay: 110, bx: 320, by: 410, spd: 90 }, { ax: 620, ay: 100, bx: 620, by: 410, spd: 95 }],
                gems: [{ x: 480, y: 245 }, { x: 320, y: 110 }, { x: 620, y: 410 }]
            },
            {
                name: 'Floor 3: Twin Corridors',
                start: { x: 70, y: 95 }, exit: { x: 710, y: 410 },
                walls: [{ x: 160, y: 210, w: 220, h: 22 }, { x: 400, y: 285, w: 220, h: 22 }, { x: 380, y: 60, w: 22, h: 155 }],
                guards: [{ ax: 220, ay: 130, bx: 340, by: 130, spd: 88 }, { ax: 220, ay: 370, bx: 520, by: 370, spd: 98 }, { ax: 640, ay: 110, bx: 640, by: 310, spd: 90 }],
                gems: [{ x: 260, y: 130 }, { x: 490, y: 150 }, { x: 260, y: 390 }, { x: 660, y: 110 }]
            },
            {
                name: 'Floor 4: Security Core',
                start: { x: 75, y: 410 }, exit: { x: 705, y: 95 },
                walls: [{ x: 220, y: 165, w: 110, h: 22 }, { x: 450, y: 165, w: 110, h: 22 }, { x: 220, y: 325, w: 110, h: 22 }, { x: 450, y: 325, w: 110, h: 22 }],
                guards: [{ ax: 390, ay: 95, bx: 390, by: 420, spd: 105 }, { ax: 140, ay: 250, bx: 640, by: 250, spd: 108 }],
                gems: [{ x: 275, y: 115 }, { x: 505, y: 115 }, { x: 275, y: 395 }, { x: 505, y: 395 }]
            },
            {
                name: 'Floor 5: Diamond Penthouse',
                start: { x: 70, y: 250 }, exit: { x: 710, y: 250 },
                walls: [{ x: 190, y: 120, w: 22, h: 260 }, { x: 350, y: 60, w: 22, h: 160 }, { x: 350, y: 295, w: 22, h: 175 }, { x: 550, y: 130, w: 22, h: 240 }],
                guards: [{ ax: 275, ay: 100, bx: 275, by: 410, spd: 102 }, { ax: 455, ay: 410, bx: 455, by: 100, spd: 110 }, { ax: 635, ay: 110, bx: 635, by: 400, spd: 105 }],
                gems: [{ x: 275, y: 250 }, { x: 455, y: 120 }, { x: 455, y: 390 }, { x: 640, y: 250 }]
            }
        ];

        let active = false, paused = false, raf = null, lastTs = 0, animT = 0;
        let floorIdx = 0, score = 0, smokes = 2, smokeCloud = null, caught = false, escapedAll = false;
        let best = H_API.readBestScore(BEST_KEY);
        let thief = { x: 70, y: 410, ang: 0, r: 12 };
        let guards = [], gems = [], aimPt = null;
        const keys = Object.create(null);

        function segHitsRect(x1, y1, x2, y2, r) {
            // Liang-Barsky ray-rect intersection, returns t in [0,1] or null
            let t0 = 0, t1 = 1;
            const dx = x2 - x1, dy = y2 - y1;
            const clip = (p, q) => {
                if (Math.abs(p) < 1e-8) return q >= 0;
                const t = q / p;
                if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
                else { if (t < t0) return false; if (t < t1) t1 = t; }
                return true;
            };
            if (clip(-dx, x1 - r.x) && clip(dx, r.x + r.w - x1) && clip(-dy, y1 - r.y) && clip(dy, r.y + r.h - y1)) return t0;
            return null;
        }
        function castRay(ox, oy, ang, maxDist, walls) {
            let bestT = 1;
            const tx = ox + Math.cos(ang) * maxDist, ty = oy + Math.sin(ang) * maxDist;
            for (const w of walls) {
                const t = segHitsRect(ox, oy, tx, ty, w);
                if (t !== null && t < bestT) bestT = t;
            }
            return { x: ox + Math.cos(ang) * maxDist * bestT, y: oy + Math.sin(ang) * maxDist * bestT, dist: maxDist * bestT };
        }
        function lineOfSight(x1, y1, x2, y2, walls) {
            for (const w of walls) { if (segHitsRect(x1, y1, x2, y2, w) !== null) return false; }
            return true;
        }
        function loadFloor(idx) {
            floorIdx = idx % FLOORS.length;
            const fl = FLOORS[floorIdx];
            thief = { x: fl.start.x, y: fl.start.y, ang: 0, r: 12 };
            guards = fl.guards.map(g => ({ ax: g.ax, ay: g.ay, bx: g.bx, by: g.by, x: g.ax, y: g.ay, spd: g.spd, dir: 1, ang: Math.atan2(g.by - g.ay, g.bx - g.ax) }));
            gems = fl.gems.map(g => ({ x: g.x, y: g.y, got: false }));
            smokes = 2; smokeCloud = null; caught = false;
            syncHud(`🔦 ${fl.name} — Steal all 💎 gems & reach 🚁 Exit! Avoid red cones • SPACE drops Smoke!`);
        }
        function syncHud(msg) {
            H_API.setElText('shadowmaze-score', score);
            H_API.setElText('shadowmaze-stat2', `Floor ${floorIdx + 1}/${FLOORS.length} • 💨×${smokes}`);
            H_API.setElText('shadowmaze-stat3', `💎 ${gems.filter(g => g.got).length}/${gems.length}`);
            H_API.setElText('shadowmaze-best', best);
            if (msg !== undefined) H_API.setElText('shadowmaze-status', msg);
        }
        function dropSmoke() {
            if (!active || paused || caught || escapedAll || smokes <= 0) return false;
            smokes--;
            smokeCloud = { x: thief.x, y: thief.y, r: 78, life: 3.4 };
            tone(220, 0.2, 'sine', 0.12, 90);
            syncHud('💨 Smoke bomb deployed! Guards cannot spot you inside the cloud!');
            return true;
        }
        function circleRectHit(cx, cy, r, rc) {
            const nx = Math.max(rc.x, Math.min(cx, rc.x + rc.w));
            const ny = Math.max(rc.y, Math.min(cy, rc.y + rc.h));
            return Math.hypot(cx - nx, cy - ny) < r;
        }
        function update(dt) {
            animT += dt;
            if (!active || paused || caught || escapedAll) return;
            const fl = FLOORS[floorIdx];
            if (smokeCloud) { smokeCloud.life -= dt; if (smokeCloud.life <= 0) smokeCloud = null; }
            let mx = 0, my = 0;
            if (keys.KeyA || keys.ArrowLeft) mx -= 1;
            if (keys.KeyD || keys.ArrowRight) mx += 1;
            if (keys.KeyW || keys.ArrowUp) my -= 1;
            if (keys.KeyS || keys.ArrowDown) my += 1;
            if (aimPt) {
                const dx = aimPt.x - thief.x, dy = aimPt.y - thief.y, d = Math.hypot(dx, dy);
                if (d > 10) { mx += dx / d; my += dy / d; }
            }
            const len = Math.hypot(mx, my);
            if (len > 0.05) {
                const spd = 175;
                thief.ang = Math.atan2(my, mx);
                const ox = thief.x, oy = thief.y;
                thief.x = Math.max(22, Math.min(W - 22, thief.x + (mx / len) * spd * dt));
                for (const w of fl.walls) if (circleRectHit(thief.x, thief.y, thief.r, w)) thief.x = ox;
                thief.y = Math.max(66, Math.min(H - 22, thief.y + (my / len) * spd * dt));
                for (const w of fl.walls) if (circleRectHit(thief.x, thief.y, thief.r, w)) thief.y = oy;
            }
            const hiddenInSmoke = smokeCloud && Math.hypot(thief.x - smokeCloud.x, thief.y - smokeCloud.y) < smokeCloud.r;
            // Guard patrols + raycasted vision cone detection
            for (const g of guards) {
                const tx = g.dir > 0 ? g.bx : g.ax, ty = g.dir > 0 ? g.by : g.ay;
                const dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy);
                if (d < 6) { g.dir *= -1; }
                else {
                    g.x += (dx / d) * g.spd * dt;
                    g.y += (dy / d) * g.spd * dt;
                    g.ang = Math.atan2(dy, dx);
                }
                if (!hiddenInSmoke) {
                    const pDx = thief.x - g.x, pDy = thief.y - g.y, pD = Math.hypot(pDx, pDy);
                    if (pD < 155) {
                        let aDiff = Math.atan2(pDy, pDx) - g.ang;
                        while (aDiff > Math.PI) aDiff -= Math.PI * 2;
                        while (aDiff < -Math.PI) aDiff += Math.PI * 2;
                        if ((Math.abs(aDiff) < 0.44 || pD < 22) && lineOfSight(g.x, g.y, thief.x, thief.y, fl.walls)) {
                            caught = true;
                            H_API.safeSfx('crash');
                            tone(140, 0.3, 'sawtooth', 0.16);
                            if (score > best) best = H_API.saveBestScore(BEST_KEY, score, 'shadowmaze-best');
                            syncHud('🚨 SPOTTED BY SECURITY! Tap or press START to retry this heist!');
                            return;
                        }
                    }
                }
            }
            for (const gm of gems) {
                if (!gm.got && Math.hypot(thief.x - gm.x, thief.y - gm.y) < 22) {
                    gm.got = true; score += 100;
                    H_API.safeSfx('coin'); tone(920, 0.12, 'triangle', 0.14);
                    syncHud();
                }
            }
            if (gems.every(g => g.got) && Math.hypot(thief.x - fl.exit.x, thief.y - fl.exit.y) < 28) {
                score += 200;
                if (score > best) best = H_API.saveBestScore(BEST_KEY, score, 'shadowmaze-best');
                H_API.safeCoins(20, `Shadow Heist Floor ${floorIdx + 1} Escaped!`, 'shadowmaze', false);
                H_API.safeSfx('fanfare');
                if (floorIdx + 1 >= FLOORS.length) {
                    escapedAll = true;
                    H_API.safeConfetti(45);
                    syncHud(`🏆 MASTER THIEF! All ${FLOORS.length} floors cleared! Score ${score}!`);
                } else {
                    loadFloor(floorIdx + 1);
                }
            }
        }
        function draw(overlayTitle, overlaySub) {
            const fl = FLOORS[floorIdx];
            ctx.fillStyle = '#050811'; ctx.fillRect(0, 0, W, H);
            // Subtle mansion floor tiles
            ctx.strokeStyle = 'rgba(148,163,184,0.06)'; ctx.lineWidth = 1;
            for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 48); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 48; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

            // Thief's raycasted flashlight visibility cone
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(thief.x, thief.y);
            for (let i = 0; i <= 28; i++) {
                const a = thief.ang - 0.65 + (i / 28) * 1.3;
                const hit = castRay(thief.x, thief.y, a, 240, fl.walls);
                ctx.lineTo(hit.x, hit.y);
            }
            ctx.closePath();
            ctx.fillStyle = 'rgba(254, 240, 138, 0.17)';
            ctx.fill();
            ctx.restore();

            // Guard raycasted red vision cones
            for (const g of guards) {
                ctx.save();
                ctx.beginPath();
                ctx.moveTo(g.x, g.y);
                for (let i = 0; i <= 18; i++) {
                    const a = g.ang - 0.44 + (i / 18) * 0.88;
                    const hit = castRay(g.x, g.y, a, 155, fl.walls);
                    ctx.lineTo(hit.x, hit.y);
                }
                ctx.closePath();
                ctx.fillStyle = 'rgba(239, 68, 68, 0.28)'; ctx.fill();
                ctx.strokeStyle = 'rgba(248, 113, 113, 0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
                ctx.restore();
            }

            // Walls
            for (const w of fl.walls) {
                if (global.CubeProps?.ready()) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(w.x + 5, w.y + 7, w.w, w.h); global.CubeProps.plate(ctx, w.x, w.y, w.w, w.h, '#8a5a34', 4); continue; }
                ctx.fillStyle = '#1e293b'; rRect(w.x, w.y, w.w, w.h, 5); ctx.fill();
                ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.stroke();
            }
            // Gems & Exit
            ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const gm of gems) if (!gm.got && !global.CubeProps?.draw(ctx, 'gem', gm.x, gm.y + Math.sin(animT * 5) * 3, 30, { colors: ['#35c8ff'] })) ctx.fillText('💎', gm.x, gm.y + Math.sin(animT * 5) * 3);
            const ready = gems.every(g => g.got);
            ctx.fillStyle = ready ? 'rgba(34,197,94,0.28)' : 'rgba(100,116,139,0.22)';
            ctx.beginPath(); ctx.arc(fl.exit.x, fl.exit.y, 24, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = ready ? '#4ade80' : '#64748b'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.fillText(ready ? '🚁' : '🔒', fl.exit.x, fl.exit.y);

            // Smoke cloud
            if (smokeCloud) {
                ctx.fillStyle = 'rgba(203,213,225,0.42)';
                ctx.beginPath(); ctx.arc(smokeCloud.x, smokeCloud.y, smokeCloud.r, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2; ctx.stroke();
            }
            // Guards & Thief
            for (const g of guards) {
                if (global.CubeProps?.draw(ctx, 'robot', g.x, g.y - 4, 50, { colors: ['#28408f', '#ef4444'] })) continue;
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(g.x, g.y, 13, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fef2f2'; ctx.lineWidth = 2; ctx.stroke();
                ctx.font = '15px sans-serif'; ctx.fillText('👮', g.x, g.y + 1);
            }
            if (global.CubeProps?.ready()) global.CubeProps.me(ctx, thief.x, thief.y, thief.r * 2.4, {});
            else if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, thief.x, thief.y, thief.r * 2.1, { grid: 2, radius: 6, lineWidth: 2.5, face: true });
            } else {
                ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(thief.x, thief.y, thief.r, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5; ctx.stroke();
            }
            ctx.font = '15px sans-serif'; ctx.fillText('🥷', thief.x, thief.y + 1);

            // Top strip
            ctx.fillStyle = 'rgba(12,18,38,0.92)'; ctx.fillRect(0, 0, W, 48);
            ctx.fillStyle = '#fde047'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`🔦 ${fl.name}`, 16, 24);
            ctx.fillStyle = '#cbd5e1'; ctx.textAlign = 'right';
            ctx.fillText(`💨 Smoke: ${smokes} (SPACE)  •  💎 ${gems.filter(g => g.got).length}/${gems.length}`, W - 16, 24);

            if (caught) H_API.drawOverlay(ctx, W, H, '🚨 SPOTTED!', `Guards caught you on Floor ${floorIdx + 1}! Tap or press START to retry!`, '#ef4444');
            else if (escapedAll) H_API.drawOverlay(ctx, W, H, '🏆 HEIST COMPLETE!', `All ${FLOORS.length} floors looted! Score ${score} — Tap to play again!`, '#4ade80');
            else if (overlayTitle) H_API.drawOverlay(ctx, W, H, overlayTitle, overlaySub, '#facc15');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts; update(dt); draw();
            raf = requestAnimationFrame(loop);
        }
        function start() {
            H_API.safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers();
            active = true; paused = false; escapedAll = false; score = 0;
            setPauseBtn(false);
            loadFloor(0);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused; setPauseBtn(paused);
            if (paused) { if (raf) cancelAnimationFrame(raf); draw('⏸️ SHADOW HEIST PAUSED', 'Press Resume to continue!'); }
            else { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active || caught || escapedAll) { start(); return; }
            if (paused) { togglePause(); return; }
            aimPt = H_API.getCanvasPoint(canvas, e);
            try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        });
        canvas.addEventListener('pointermove', (e) => { if (aimPt) aimPt = H_API.getCanvasPoint(canvas, e); });
        const stopAim = () => { aimPt = null; };
        canvas.addEventListener('pointerup', stopAim); canvas.addEventListener('pointercancel', stopAim);
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('shadowmaze') || H_API.isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP') { togglePause(); return; }
            keys[e.code] = true;
            if (e.code === 'Space' && !e.repeat) { if (!active || caught || escapedAll) start(); else dropSmoke(); }
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });

        global.__getShadowMazeState = () => ({
            active, floorIdx, score, smokes, caught, escapedAll, hasSmoke: !!smokeCloud,
            thief: { x: Math.round(thief.x), y: Math.round(thief.y) },
            gemsGot: gems.filter(g => g.got).length, totalGems: gems.length,
            _testSmoke: () => dropSmoke(),
            _testTeleport: (x, y) => { thief.x = x; thief.y = y; },
            _testStep: (dt) => { update(dt); draw(); }
        });
        H_API.registerGame('shadowmaze', {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(false); },
            isActive: () => active, isPaused: () => paused,
            renderIdle() { loadFloor(0); draw('🔦 SHADOW HEIST', 'Raycasted flashlight stealth! Avoid red guard cones, steal 💎 gems & escape!'); },
            reloadBest() { best = H_API.readBestScore(BEST_KEY); syncHud(); }
        });
        loadFloor(0);
        draw('🔦 SHADOW HEIST', 'Raycasted flashlight stealth! Avoid red guard cones, steal 💎 gems & escape!');
    }

    // =========================================================================
    // GAME #194: 🎵 BEAT MAKER DJ (beatmaker) — 16-STEP STUDIO & GROOVE CHALLENGE
    // =========================================================================
    function initBeatMakerGame() {
        const S = makeShared('beatmaker', 'canvas-beatmaker');
        if (!S) return;
        const { H_API, canvas, ctx, W, H, setPauseBtn, pauseOthers, tone, rRect } = S;
        const BEST_KEY = 'cube_beatmaker_best';

        const TRACKS = [
            { name: '🥁 Kick',  col: '#ef4444', play: () => tone(125, 0.14, 'sine', 0.22, 42) },
            { name: '🪘 Snare', col: '#f97316', play: () => tone(240, 0.1, 'square', 0.13, 120) },
            { name: '🔔 Hat',   col: '#facc15', play: () => tone(1180, 0.05, 'triangle', 0.09, 800) },
            { name: '🎸 Bass',  col: '#22c55e', play: (step) => tone([110, 110, 130.8, 146.8][Math.floor(step / 4) % 4], 0.16, 'sawtooth', 0.12) },
            { name: '🎹 Synth', col: '#38bdf8', play: (step) => tone([330, 392, 440, 523.25, 587.3, 659.25][step % 6], 0.14, 'triangle', 0.11) },
            { name: '⚡ Laser', col: '#c084fc', play: () => tone(920, 0.13, 'sawtooth', 0.10, 260) }
        ];
        const PRESETS = [
            { name: 'Arcade', bpm: 120, rows: [[0,4,8,12], [4,12], [0,2,4,6,8,10,12,14], [0,3,8,10], [0,6,10,14], [12]] },
            { name: 'Hip-Hop', bpm: 98, rows: [[0,6,8,14], [4,12], [0,2,4,6,8,10,12,14], [0,6,8], [2,10], [15]] },
            { name: 'Techno', bpm: 138, rows: [[0,4,8,12], [4,12], [2,6,10,14], [0,2,4,6,8,10,12,14], [1,5,9,13], [0,8]] }
        ];

        const GRID = { x: 112, y: 108, cellW: 40, cellH: 44, gap: 1 };
        let active = false, paused = false, raf = null, lastTs = 0;
        let bpm = 120, playing = true, step = 0, stepAcc = 0;
        let grid = TRACKS.map(() => new Array(16).fill(0));
        let challengeMode = false, targetGrid = null, score = 0, best = H_API.readBestScore(BEST_KEY);
        let bars = new Array(16).fill(0);

        function loadPreset(pIdx) {
            const pr = PRESETS[pIdx % PRESETS.length];
            bpm = pr.bpm;
            grid = TRACKS.map((_, r) => {
                const row = new Array(16).fill(0);
                (pr.rows[r] || []).forEach(c => { row[c] = 1; });
                return row;
            });
            challengeMode = false; targetGrid = null;
            syncHud(`🎵 Loaded ${pr.name} Groove (${bpm} BPM)! Tap pads to customize or start 🎯 DJ Challenge!`);
        }
        const CHALLENGE_GROOVES = [
            { name: 'Four-on-the-Floor', rows: { 0: [0, 4, 8, 12], 1: [4, 12], 2: [2, 10] } },
            { name: 'Boom-Bap Break', rows: { 0: [0, 7, 10], 1: [4, 12], 2: [0, 4, 8, 12] } },
            { name: 'Electro Syncopate', rows: { 0: [0, 6, 10], 3: [4, 12], 4: [0, 8] } },
            { name: 'Synthwave Pulse', rows: { 0: [0, 4, 8, 12], 2: [2, 6, 10, 14], 5: [0, 8] } },
            { name: 'Clap Bounce', rows: { 0: [0, 3, 8, 11], 3: [4, 12], 1: [14] } },
            { name: 'Bassline Drop', rows: { 0: [0, 8], 1: [4, 12], 4: [0, 6, 10, 14] } }
        ];
        let challengeIdx = 0;
        function startChallenge() {
            challengeMode = true;
            const g = CHALLENGE_GROOVES[challengeIdx % CHALLENGE_GROOVES.length];
            challengeIdx++;
            bpm = 115;
            grid = TRACKS.map(() => new Array(16).fill(0));
            targetGrid = TRACKS.map(() => new Array(16).fill(0));
            for (const rKey of Object.keys(g.rows)) {
                const r = parseInt(rKey, 10);
                for (const s of g.rows[rKey]) targetGrid[r][s] = 1;
            }
            playing = true;
            syncHud(`🎯 DJ CHALLENGE (${g.name})! Tap the glowing gold-outlined pads to match the target groove!`);
        }
        function checkChallengeMatch() {
            if (!challengeMode || !targetGrid) return false;
            let matched = 0, total = 0, extra = 0;
            for (let r = 0; r < TRACKS.length; r++) for (let c = 0; c < 16; c++) {
                if (targetGrid[r][c]) { total++; if (grid[r][c]) matched++; }
                else if (grid[r][c]) extra++;
            }
            if (matched === total && extra === 0) {
                score += 200;
                if (score > best) best = H_API.saveBestScore(BEST_KEY, score, 'beatmaker-best');
                H_API.safeCoins(25, 'DJ Challenge Groove Mastered!', 'beatmaker', false);
                H_API.safeConfetti(35);
                H_API.safeSfx('fanfare');
                challengeMode = false; targetGrid = null;
                syncHud(`🏆 GROOVE PERFECT! +200 Score & +25 💰! Keep jamming or start another Challenge!`);
                return true;
            }
            return false;
        }
        function syncHud(msg) {
            H_API.setElText('beatmaker-score', score);
            H_API.setElText('beatmaker-stat2', `${bpm} BPM • ${playing ? '▶ PLAYING' : '⏸ STOPPED'}`);
            H_API.setElText('beatmaker-stat3', challengeMode ? '🎯 CHALLENGE' : '🎹 STUDIO');
            H_API.setElText('beatmaker-best', best);
            if (msg !== undefined) H_API.setElText('beatmaker-status', msg);
        }
        function uiButtons() {
            return [
                { id: 'play', x: 18, y: 400, w: 112, h: 46, label: playing ? '⏸ STOP' : '▶ PLAY', col: playing ? '#dc2626' : '#16a34a' },
                { id: 'bpm-', x: 140, y: 400, w: 68, h: 46, label: '🐢 -10', col: '#334155' },
                { id: 'bpm+', x: 214, y: 400, w: 68, h: 46, label: '⚡ +10', col: '#334155' },
                { id: 'p0',   x: 294, y: 400, w: 84, h: 46, label: '🕹 Arcade', col: '#4f46e5' },
                { id: 'p1',   x: 384, y: 400, w: 86, h: 46, label: '🎤 HipHop', col: '#7c3aed' },
                { id: 'p2',   x: 476, y: 400, w: 84, h: 46, label: '🔊 Techno', col: '#0284c7' },
                { id: 'chal', x: 568, y: 400, w: 118, h: 46, label: '🎯 Challenge', col: '#d97706' },
                { id: 'clr',  x: 694, y: 400, w: 72, h: 46, label: '🗑 Clear', col: '#475569' }
            ];
        }
        function update(dt) {
            for (let i = 0; i < 16; i++) bars[i] = Math.max(0, bars[i] - dt * 2.8);
            if (!active || paused || !playing) return;
            const stepDur = 60 / bpm / 4; // 16th note
            stepAcc += dt;
            if (stepAcc >= stepDur) {
                stepAcc -= stepDur;
                step = (step + 1) % 16;
                let hits = 0;
                for (let r = 0; r < TRACKS.length; r++) {
                    if (grid[r][step]) { TRACKS[r].play(step); hits++; }
                }
                if (hits > 0) bars[step] = Math.min(1, 0.35 + hits * 0.18);
            }
        }
        function draw(overlayTitle, overlaySub) {
            ctx.fillStyle = '#0b1022'; ctx.fillRect(0, 0, W, H);
            // Visualizer strip
            for (let i = 0; i < 16; i++) {
                const bh = Math.round(bars[i] * 42);
                const x = GRID.x + i * GRID.cellW + 4;
                ctx.fillStyle = i === step ? '#fde047' : '#38bdf8';
                ctx.fillRect(x, 96 - bh, GRID.cellW - 8, bh);
            }
            // Top bar
            ctx.fillStyle = 'rgba(15,23,42,0.92)'; ctx.fillRect(0, 0, W, 46);
            ctx.fillStyle = '#fde047'; ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(`🎵 BEAT MAKER DJ — ${bpm} BPM`, 16, 23);
            ctx.fillStyle = '#a5f3fc'; ctx.textAlign = 'right';
            ctx.fillText(challengeMode ? '🎯 Match gold-outlined pads for +25💰!' : 'Tap any pad to toggle beats!', W - 16, 23);

            // Step column header numbers
            ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (let c = 0; c < 16; c++) {
                ctx.fillStyle = c === step ? '#fde047' : (c % 4 === 0 ? '#cbd5e1' : '#64748b');
                ctx.fillText(String(c + 1), GRID.x + c * GRID.cellW + GRID.cellW / 2, 100);
            }
            // 6x16 Sequencer Grid
            for (let r = 0; r < TRACKS.length; r++) {
                const y = GRID.y + r * GRID.cellH;
                ctx.fillStyle = TRACKS[r].col; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'right';
                ctx.fillText(TRACKS[r].name, GRID.x - 10, y + GRID.cellH / 2);
                for (let c = 0; c < 16; c++) {
                    const x = GRID.x + c * GRID.cellW;
                    const on = !!grid[r][c];
                    const isTarget = !!(challengeMode && targetGrid && targetGrid[r][c]);
                    ctx.fillStyle = on ? TRACKS[r].col : (c % 4 === 0 ? '#1e293b' : '#131c31');
                    rRect(x + 2, y + 3, GRID.cellW - 4, GRID.cellH - 6, 7); ctx.fill();
                    ctx.strokeStyle = c === step ? '#ffffff' : (isTarget ? '#facc15' : '#334155');
                    ctx.lineWidth = (c === step || isTarget) ? 2.4 : 1.2;
                    ctx.stroke();
                }
            }
            // Control buttons
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const b of uiButtons()) {
                ctx.fillStyle = b.col; rRect(b.x, b.y, b.w, b.h, 10); ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 12px Outfit, sans-serif';
                ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2);
            }
            if (overlayTitle) H_API.drawOverlay(ctx, W, H, overlayTitle, overlaySub, '#c084fc');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts; update(dt); draw();
            raf = requestAnimationFrame(loop);
        }
        function start() {
            H_API.safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers();
            active = true; paused = false; playing = true; step = 0; stepAcc = 0;
            setPauseBtn(false);
            loadPreset(0);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused; setPauseBtn(paused);
            if (paused) { if (raf) cancelAnimationFrame(raf); draw('⏸️ BEAT MAKER PAUSED', 'Press Resume to keep making beats!'); }
            else { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        function togglePad(r, c) {
            if (r < 0 || r >= TRACKS.length || c < 0 || c >= 16) return false;
            grid[r][c] = grid[r][c] ? 0 : 1;
            if (grid[r][c]) { TRACKS[r].play(c); score += 5; if (score > best) best = H_API.saveBestScore(BEST_KEY, score, 'beatmaker-best'); }
            checkChallengeMatch();
            syncHud();
            draw();
            return true;
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = H_API.getCanvasPoint(canvas, e);
            // Check buttons
            for (const b of uiButtons()) {
                if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
                    if (b.id === 'play') playing = !playing;
                    else if (b.id === 'bpm-') bpm = Math.max(70, bpm - 10);
                    else if (b.id === 'bpm+') bpm = Math.min(180, bpm + 10);
                    else if (b.id === 'p0') loadPreset(0);
                    else if (b.id === 'p1') loadPreset(1);
                    else if (b.id === 'p2') loadPreset(2);
                    else if (b.id === 'chal') startChallenge();
                    else if (b.id === 'clr') { grid = TRACKS.map(() => new Array(16).fill(0)); challengeMode = false; targetGrid = null; }
                    syncHud(); draw(); return;
                }
            }
            // Check grid pad
            const c = Math.floor((pt.x - GRID.x) / GRID.cellW);
            const r = Math.floor((pt.y - GRID.y) / GRID.cellH);
            togglePad(r, c);
        });
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('beatmaker') || H_API.isTypingTarget(e)) return;
            if (e.code === 'Space') { e.preventDefault(); if (!active) start(); else { playing = !playing; syncHud(); draw(); } }
            if (e.code === 'KeyP') togglePause();
        });

        global.__getBeatMakerState = () => ({
            active, bpm, playing, step, score, challengeMode,
            activePads: grid.reduce((acc, row) => acc + row.reduce((a, v) => a + v, 0), 0),
            _testTogglePad: togglePad,
            _testStartChallenge: () => { startChallenge(); draw(); },
            _testStep: (dt) => { update(dt); draw(); }
        });
        H_API.registerGame('beatmaker', {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(false); },
            isActive: () => active, isPaused: () => paused,
            renderIdle() { loadPreset(0); draw('🎵 BEAT MAKER DJ', 'Real 16-step WebAudio drum & synth studio + DJ Challenge! Press START!'); },
            reloadBest() { best = H_API.readBestScore(BEST_KEY); syncHud(); }
        });
        loadPreset(0);
        draw('🎵 BEAT MAKER DJ', 'Real 16-step WebAudio drum & synth studio + DJ Challenge! Press START!');
    }

    // =========================================================================
    // GAME #195: ☄️ GRAVITY SLINGSHOT (orbitsling) — ORBITAL MECHANICS PUZZLE
    // =========================================================================
    function initOrbitSlingGame() {
        const S = makeShared('orbitsling', 'canvas-orbitsling');
        if (!S) return;
        const { H_API, canvas, ctx, W, H, setPauseBtn, pauseOthers, tone } = S;
        const BEST_KEY = 'cube_orbitsling_best';

        const SYSTEMS = [
            { name: 'System 1: Curve Shot', start: { x: 95, y: 340 }, goal: { x: 675, y: 145 }, planets: [{ x: 390, y: 260, r: 44, mass: 120000, col: '#38bdf8', ring: true }], stars: [{ x: 390, y: 120 }, { x: 550, y: 150 }] },
            { name: 'System 2: Twin Worlds', start: { x: 85, y: 250 }, goal: { x: 690, y: 250 }, planets: [{ x: 300, y: 165, r: 34, mass: 95000, col: '#f97316' }, { x: 485, y: 335, r: 36, mass: 105000, col: '#a855f7', ring: true }], stars: [{ x: 395, y: 250 }, { x: 560, y: 190 }] },
            { name: 'System 3: Slingshot Loop', start: { x: 100, y: 380 }, goal: { x: 130, y: 115 }, planets: [{ x: 460, y: 250, r: 50, mass: 175000, col: '#22c55e', ring: true }], stars: [{ x: 560, y: 250 }, { x: 340, y: 130 }] },
            { name: 'System 4: Black Hole Pass', start: { x: 85, y: 390 }, goal: { x: 695, y: 120 }, planets: [{ x: 390, y: 255, r: 30, mass: 210000, col: '#111827', hole: true }], stars: [{ x: 280, y: 170 }, { x: 520, y: 145 }, { x: 500, y: 350 }] },
            { name: 'System 5: Binary Orbit', start: { x: 85, y: 250 }, goal: { x: 695, y: 250 }, planets: [{ x: 390, y: 145, r: 32, mass: 110000, col: '#ec4899' }, { x: 390, y: 365, r: 32, mass: 110000, col: '#38bdf8' }], stars: [{ x: 390, y: 255 }, { x: 560, y: 255 }] },
            { name: 'System 6: Gauntlet', start: { x: 85, y: 400 }, goal: { x: 695, y: 390 }, planets: [{ x: 250, y: 290, r: 32, mass: 90000, col: '#eab308' }, { x: 410, y: 165, r: 38, mass: 130000, col: '#ef4444', ring: true }, { x: 565, y: 290, r: 32, mass: 90000, col: '#06b6d4' }], stars: [{ x: 250, y: 170 }, { x: 565, y: 170 }] }
        ];

        let active = false, paused = false, raf = null, lastTs = 0, animT = 0;
        let sysIdx = 0, score = 0, shots = 0, best = H_API.readBestScore(BEST_KEY);
        let rocket = null, trail = [], stars = [], drag = null, wonAll = false;

        function loadSystem(idx) {
            sysIdx = idx % SYSTEMS.length;
            const sy = SYSTEMS[sysIdx];
            rocket = null; trail = []; drag = null;
            stars = sy.stars.map(s => ({ x: s.x, y: s.y, got: false }));
            syncHud(`☄️ ${sy.name} — Drag back from 🚀 to aim through gravity wells into the 🌀 Wormhole!`);
        }
        function syncHud(msg) {
            H_API.setElText('orbitsling-score', score);
            H_API.setElText('orbitsling-stat2', `System ${sysIdx + 1}/${SYSTEMS.length} • Shots ${shots}`);
            H_API.setElText('orbitsling-stat3', `⭐ ${stars.filter(s => s.got).length}/${stars.length}`);
            H_API.setElText('orbitsling-best', best);
            if (msg !== undefined) H_API.setElText('orbitsling-status', msg);
        }
        function stepPhysics(obj, dt, planets) {
            for (const p of planets) {
                const dx = p.x - obj.x, dy = p.y - obj.y;
                const d2 = Math.max(900, dx * dx + dy * dy);
                const d = Math.sqrt(d2);
                const acc = (p.mass * 45) / d2;
                obj.vx += (dx / d) * acc * dt;
                obj.vy += (dy / d) * acc * dt;
            }
            obj.x += obj.vx * dt;
            obj.y += obj.vy * dt;
        }
        function launch(vx, vy) {
            const sy = SYSTEMS[sysIdx];
            rocket = { x: sy.start.x, y: sy.start.y, vx, vy };
            trail = [{ x: rocket.x, y: rocket.y }];
            stars.forEach(s => { s.got = false; });
            shots++;
            tone(320, 0.16, 'sawtooth', 0.12, 680);
            syncHud();
        }
        function update(dt) {
            animT += dt;
            if (!active || paused || wonAll || !rocket) return;
            const sy = SYSTEMS[sysIdx];
            // Sub-step for crisp orbital accuracy
            for (let k = 0; k < 3; k++) {
                stepPhysics(rocket, dt / 3, sy.planets);
                for (const s of stars) {
                    if (!s.got && Math.hypot(rocket.x - s.x, rocket.y - s.y) < 22) {
                        s.got = true; score += 60; H_API.safeSfx('coin'); tone(900, 0.1, 'triangle', 0.12); syncHud();
                    }
                }
                for (const p of sy.planets) {
                    if (Math.hypot(rocket.x - p.x, rocket.y - p.y) < p.r + 7) {
                        H_API.safeSfx('crash'); tone(120, 0.2, 'sawtooth', 0.13);
                        rocket = null; syncHud('💥 Crashed into a planet! Drag from 🚀 to launch again!'); return;
                    }
                }
                if (Math.hypot(rocket.x - sy.goal.x, rocket.y - sy.goal.y) < 26) {
                    score += 180;
                    if (score > best) best = H_API.saveBestScore(BEST_KEY, score, 'orbitsling-best');
                    H_API.safeCoins(18, `Gravity Slingshot System ${sysIdx + 1} Cleared!`, 'orbitsling', false);
                    H_API.safeSfx('fanfare');
                    if (sysIdx + 1 >= SYSTEMS.length) {
                        wonAll = true; H_API.safeConfetti(40);
                        syncHud(`🏆 GALACTIC NAVIGATOR! All ${SYSTEMS.length} star systems cleared! Score ${score}!`);
                    } else {
                        loadSystem(sysIdx + 1);
                    }
                    return;
                }
                if (rocket.x < -60 || rocket.x > W + 60 || rocket.y < -60 || rocket.y > H + 60) {
                    rocket = null; syncHud('🌌 Drifted into deep space! Drag from 🚀 to try a new orbit!'); return;
                }
            }
            trail.push({ x: rocket.x, y: rocket.y });
            if (trail.length > 120) trail.shift();
        }
        function draw(overlayTitle, overlaySub) {
            const sy = SYSTEMS[sysIdx];
            ctx.fillStyle = '#050816'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            for (let i = 0; i < 55; i++) ctx.fillRect((i * 137 + 19) % W, (i * 89 + 53) % H, i % 3 === 0 ? 2 : 1.3, i % 3 === 0 ? 2 : 1.3);

            // Planets + gravity wells
            for (const p of sy.planets) {
                const g = ctx.createRadialGradient(p.x, p.y, p.r * 0.5, p.x, p.y, p.r * 2.8);
                g.addColorStop(0, p.hole ? 'rgba(168,85,247,0.35)' : 'rgba(56,189,248,0.22)');
                g.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = p.hole ? '#c084fc' : '#ffffff'; ctx.lineWidth = p.hole ? 3 : 2; ctx.stroke();
                if (p.ring) {
                    ctx.strokeStyle = 'rgba(253,224,71,0.55)'; ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 1.65, p.r * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
                }
            }
            // Stars & Wormhole Goal
            ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const s of stars) if (!s.got) ctx.fillText('⭐', s.x, s.y + Math.sin(animT * 5) * 3);
            ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(sy.goal.x, sy.goal.y, 22 + Math.sin(animT * 6) * 2, 0, Math.PI * 2); ctx.stroke();
            ctx.fillText('🌀', sy.goal.x, sy.goal.y);

            // Live 80-step curved orbital trajectory preview while aiming!
            if (drag) {
                const vx = Math.max(-360, Math.min(360, (sy.start.x - drag.x) * 2.6));
                const vy = Math.max(-360, Math.min(360, (sy.start.y - drag.y) * 2.6));
                const sim = { x: sy.start.x, y: sy.start.y, vx, vy };
                ctx.fillStyle = '#fde047';
                for (let i = 0; i < 75; i++) {
                    stepPhysics(sim, 0.025, sy.planets);
                    if (sy.planets.some(p => Math.hypot(sim.x - p.x, sim.y - p.y) < p.r)) break;
                    if (i % 2 === 0) { ctx.beginPath(); ctx.arc(sim.x, sim.y, 2.5, 0, Math.PI * 2); ctx.fill(); }
                }
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(sy.start.x, sy.start.y); ctx.lineTo(drag.x, drag.y); ctx.stroke();
            }
            // Rocket trail & rocket
            if (trail.length > 1) {
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.beginPath();
                trail.forEach((t, i) => { if (i === 0) ctx.moveTo(t.x, t.y); else ctx.lineTo(t.x, t.y); });
                ctx.stroke();
            }
            const rx = rocket ? rocket.x : sy.start.x, ry = rocket ? rocket.y : sy.start.y;
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, rx, ry, 24, { grid: 2, radius: 5, lineWidth: 2.2 });
            } else {
                ctx.font = '24px sans-serif'; ctx.fillText('🚀', rx, ry);
            }

            // Top bar
            ctx.fillStyle = 'rgba(12,18,38,0.9)'; ctx.fillRect(0, 0, W, 46);
            ctx.fillStyle = '#fde047'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`☄️ ${sy.name}`, 16, 23);
            ctx.fillStyle = '#cbd5e1'; ctx.textAlign = 'right';
            ctx.fillText('Drag back from 🚀 to slingshot around planets!', W - 16, 23);

            if (wonAll) H_API.drawOverlay(ctx, W, H, '🏆 ORBIT MASTER!', `All ${SYSTEMS.length} systems cleared! Score ${score} — Tap to play again!`, '#4ade80');
            else if (overlayTitle) H_API.drawOverlay(ctx, W, H, overlayTitle, overlaySub, '#38bdf8');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts; update(dt); draw();
            raf = requestAnimationFrame(loop);
        }
        function start() {
            H_API.safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers();
            active = true; paused = false; wonAll = false; score = 0; shots = 0;
            setPauseBtn(false);
            loadSystem(0);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused; setPauseBtn(paused);
            if (paused) { if (raf) cancelAnimationFrame(raf); draw('⏸️ GRAVITY SLINGSHOT PAUSED', 'Press Resume to keep orbiting!'); }
            else { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active || wonAll) { start(); return; }
            if (paused) { togglePause(); return; }
            rocket = null;
            drag = H_API.getCanvasPoint(canvas, e);
            try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
        });
        canvas.addEventListener('pointermove', (e) => { if (drag) { drag = H_API.getCanvasPoint(canvas, e); draw(); } });
        const releaseLaunch = () => {
            if (!drag) return;
            const sy = SYSTEMS[sysIdx];
            const vx = Math.max(-360, Math.min(360, (sy.start.x - drag.x) * 2.6));
            const vy = Math.max(-360, Math.min(360, (sy.start.y - drag.y) * 2.6));
            drag = null;
            if (Math.hypot(vx, vy) > 25) launch(vx, vy);
        };
        canvas.addEventListener('pointerup', releaseLaunch); canvas.addEventListener('pointercancel', releaseLaunch);
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('orbitsling') || H_API.isTypingTarget(e)) return;
            if (e.code === 'KeyP') togglePause();
            if (e.code === 'KeyR' && active) { rocket = null; draw(); }
        });

        global.__getOrbitSlingState = () => ({
            active, sysIdx, score, shots, wonAll,
            hasRocket: !!rocket,
            rocket: rocket ? { x: Math.round(rocket.x), y: Math.round(rocket.y), vx: Math.round(rocket.vx), vy: Math.round(rocket.vy) } : null,
            _testLaunch: (vx, vy) => { launch(vx, vy); draw(); },
            _testStep: (dt) => { update(dt); draw(); }
        });
        H_API.registerGame('orbitsling', {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(false); },
            isActive: () => active, isPaused: () => paused,
            renderIdle() { loadSystem(0); draw('☄️ GRAVITY SLINGSHOT', 'Curve your rocket around real planetary gravity wells! Drag back to launch!'); },
            reloadBest() { best = H_API.readBestScore(BEST_KEY); syncHud(); }
        });
        loadSystem(0);
        draw('☄️ GRAVITY SLINGSHOT', 'Curve your rocket around real planetary gravity wells! Drag back to launch!');
    }

    // =========================================================================
    // GAME #196: 🚂 RAIL SWITCHER (railswitch) — REAL-TIME JUNCTION ROUTING
    // =========================================================================
    function initRailSwitchGame() {
        const S = makeShared('railswitch', 'canvas-railswitch');
        if (!S) return;
        const { H_API, canvas, ctx, W, H, setPauseBtn, pauseOthers, tone, rRect } = S;
        const BEST_KEY = 'cube_railswitch_best';

        // Binary tree railroad network: Spawn -> J0 -> (J1 -> St0 Red / St1 Blue) | (J2 -> St2 Green / St3 Gold)
        const NODES = {
            spawn: { x: 42, y: 255 },
            j0:    { x: 220, y: 255, sw: 0, opts: ['j1', 'j2'] },
            j1:    { x: 460, y: 155, sw: 0, opts: ['s0', 's1'] },
            j2:    { x: 460, y: 355, sw: 0, opts: ['s2', 's3'] },
            s0:    { x: 700, y: 95,  station: 0, col: '#ef4444', label: 'RED' },
            s1:    { x: 700, y: 205, station: 1, col: '#3b82f6', label: 'BLUE' },
            s2:    { x: 700, y: 305, station: 2, col: '#22c55e', label: 'GREEN' },
            s3:    { x: 700, y: 415, station: 3, col: '#eab308', label: 'GOLD' }
        };
        const STATION_COLS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
        const JUNCTIONS = ['j0', 'j1', 'j2'];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, delivered = 0, lives = 3, spawnCd = 0.6, gameOver = false;
        let best = H_API.readBestScore(BEST_KEY);
        let trains = [], popups = [];

        function resetNetwork() {
            NODES.j0.sw = 0; NODES.j1.sw = 0; NODES.j2.sw = 0;
            trains = []; popups = [];
            score = 0; delivered = 0; lives = 3; spawnCd = 0.5; gameOver = false;
        }
        function syncHud(msg) {
            H_API.setElText('railswitch-score', score);
            H_API.setElText('railswitch-stat2', `🚂 Delivered ${delivered}`);
            H_API.setElText('railswitch-stat3', `❤️×${lives}`);
            H_API.setElText('railswitch-best', best);
            if (msg !== undefined) H_API.setElText('railswitch-status', msg);
        }
        function flipJunction(jKey) {
            const j = NODES[jKey];
            if (!j || !j.opts) return false;
            j.sw = j.sw === 0 ? 1 : 0;
            tone(j.sw ? 620 : 440, 0.08, 'square', 0.1);
            draw();
            return true;
        }
        function spawnTrain() {
            const st = Math.floor(Math.random() * 4);
            const spd = Math.min(185, 84 + delivered * 3.5);
            trains.push({ from: 'spawn', to: 'j0', t: 0, st, col: STATION_COLS[st], spd });
        }
        function update(dt) {
            if (!active || paused || gameOver) return;
            spawnCd -= dt;
            if (spawnCd <= 0) {
                spawnTrain();
                spawnCd = Math.max(1.45, 3.2 - delivered * 0.06);
            }
            for (let i = trains.length - 1; i >= 0; i--) {
                const tr = trains[i];
                const a = NODES[tr.from], b = NODES[tr.to];
                const segLen = Math.hypot(b.x - a.x, b.y - a.y) || 1;
                tr.t += (tr.spd * dt) / segLen;
                if (tr.t >= 1) {
                    if (b.opts) {
                        tr.from = tr.to;
                        tr.to = b.opts[b.sw];
                        tr.t = 0;
                    } else {
                        trains.splice(i, 1);
                        if (b.station === tr.st) {
                            delivered++; score += 50;
                            if (score > best) best = H_API.saveBestScore(BEST_KEY, score, 'railswitch-best');
                            if (delivered % 5 === 0) H_API.safeCoins(12, `${delivered} Trains Routed!`, 'railswitch', false);
                            popups.push({ x: b.x - 40, y: b.y, text: '✅ +50', col: '#4ade80', life: 0.9 });
                            H_API.safeSfx('coin'); tone(780, 0.1, 'triangle', 0.13);
                        } else {
                            lives--;
                            popups.push({ x: b.x - 40, y: b.y, text: '💥 WRONG!', col: '#f87171', life: 1.0 });
                            H_API.safeSfx('crash'); tone(150, 0.25, 'sawtooth', 0.15);
                            if (lives <= 0) {
                                gameOver = true;
                                syncHud(`💥 DERAILED! Routed ${delivered} trains • Score ${score}!`);
                            }
                        }
                        syncHud();
                    }
                }
            }
            for (let i = popups.length - 1; i >= 0; i--) { popups[i].life -= dt; popups[i].y -= 24 * dt; if (popups[i].life <= 0) popups.splice(i, 1); }
        }
        const B = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.92, fit: [24, 56, W - 4, H - 6, 2, 64] }) : null;
        const smoke = [];
        // The land around the railway: meadows, a lake, a village, trees and hills
        function land() {
            B.sky('#6fb7ec', '#d7efff', 90); B.face(B.flat(-700, -900, W + 700, H + 300, -1), '#63ad54'); B.specks(-300, -300, W + 300, H + 160, 900, ['rgba(30,90,30,0.16)', 'rgba(200,240,140,0.20)', 'rgba(255,255,255,0.10)'], 6, 4);
            for (let i = 0; i < 9; i++) B.ball(-260 + i * 170, -420 - (i * 53) % 110, -60, 130 + (i * 37) % 60, i % 2 ? '#4f9a48' : '#5aa750', 0.8);
            B.face(B.disc(330, 420, 0.2, 92, 40, 46), '#e6d09a'); B.face(B.disc(330, 420, 0.4, 80, 40, 37), '#3b9bd6'); B.many([B.flat(290, 410, 330, 413, 0.6), B.flat(330, 428, 380, 431, 0.6), B.flat(300, 436, 326, 438, 0.6)], 'rgba(255,255,255,0.55)');
            for (const [x, y, c, r] of [[90, 90, '#f4e3c2', '#c2410c'], [150, 120, '#e8eef5', '#1d4ed8'], [70, 150, '#ffd9b0', '#7c2d12'], [300, 78, '#f4e3c2', '#15803d'], [366, 96, '#e8eef5', '#b91c1c']]) { B.shadow(x, y, 0.3, 30, 0.28); B.box(x, y, 0, 20, 16, 13, c, (f, br, p) => { if (f === 2) { B.face(B.patch(p, 0.42, 0, 0.6, 0.6), '#6b4526'); B.many([B.patch(p, 0.1, 0.35, 0.3, 0.7), B.patch(p, 0.72, 0.35, 0.92, 0.7)], '#8fd0f5'); } }); const a = [[x - 23, y + 19, 25], [x + 23, y + 19, 25], [x + 23, y, 44], [x - 23, y, 44]], q = [[x + 23, y + 19, 25], [x + 23, y - 19, 25], [x + 23, y, 44]]; B.face(q.map(([u, v, w]) => [2 * x - u, v, w]), B.lit(c, 0.9)); B.face(q, B.lit(c, 0.9)); B.face(a, B.lit(r, 1.02)); B.box(x + 10, y - 6, 34, 3, 3, 8, '#8a5a3c'); }
            const T = [[40, 340], [110, 390], [170, 350], [60, 430], [210, 420], [190, 70], [250, 130], [230, 60], [440, 60], [520, 60], [600, 60], [430, 250], [560, 255], [610, 250], [480, 440], [560, 450], [430, 440], [130, 200], [60, 200], [330, 330], [620, 440]]; T.sort((a, b) => a[1] - b[1]).forEach(([x, y], i) => B.sprite(i % 3 === 1 ? 'pine' : 'tree', x, y, 0, 54 + (i * 17) % 22, { shadow: 0.3 }));
        }
        function rails(k1, k2, on) {
            const a = NODES[k1], b = NODES[k2], l = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / l, uy = (b.y - a.y) / l, q = (d, s, z) => [a.x + ux * d - uy * s, a.y + uy * d + ux * s, z], strip = (s0, s1, z) => [q(0, s0, z), q(l, s0, z), q(l, s1, z), q(0, s1, z)];
            B.face(strip(-14, 14, 0.8), on ? '#a99f92' : '#8d867d'); const tie = []; for (let d = 6; d < l - 2; d += 13) tie.push([q(d, -11, 1.2), q(d + 5, -11, 1.2), q(d + 5, 11, 1.2), q(d, 11, 1.2)]); B.many(tie, '#5b3a20'); B.many([strip(-7.4, -5, 3), strip(5, 7.4, 3)], on ? '#eef2f8' : '#6b7484');
            if (on) { const ar = [], sh = (B.clock * 46) % 46; for (let d = sh; d < l - 14; d += 46) ar.push([q(d, -3.6, 3.4), q(d + 11, 0, 3.4), q(d, 3.6, 3.4), q(d + 3.4, 0, 3.4)]); B.many(ar, '#fde047'); }
        }
        function engine(x, y, ang, col, loco) {
            const f = B.frame(x, y, 3, ang), d = '#252a36'; for (const u of loco ? [-12, 0, 12] : [-9, 9]) for (const s of [-1, 1]) f.wheel(u, s * 7.4, 4, 4, 1, '#8c97ab', B.clock * 9); if (loco) f.put(0, 0, 7, 19, 8, 2, d).put(6, 0, 15, 13, 6.4, 6.4, col).put(6, 0, 21.8, 12, 4, 0.8, B.lit(col, 1.2)).put(-11, 0, 18, 8, 8.4, 10, col, (n, br, p) => { if (n < 4) B.face(B.patch(p, 0.2, 0.5, 0.8, 0.85), '#bfe6ff'); }).put(-11, 0, 29, 9.6, 9.6, 1.4, d).put(13, 0, 26, 3, 3, 5, d).put(13, 0, 32, 4, 4, 1.4, '#facc15').put(3, 0, 23.5, 2.6, 2.6, 2.6, '#facc15').put(19.6, 0, 15, 1, 5, 5, '#facc15').put(21, 0, 6, 3, 9, 3, '#dc2626'); else f.put(0, 0, 7, 15, 8, 2, d).put(0, 0, 13, 14, 8, 5, col).put(0, 0, 19, 12, 6.4, 2, '#1c1f28').put(5, 2, 22, 4, 3, 2.6, '#f8fafc').put(-4, -2, 22, 4, 3, 2.6, '#fde047'); f.draw();
        }
        function draw(overlayTitle, overlaySub) {
            if (B) {
                B.begin(); B.still('land' + (global.CubeProps?.ready() ? 1 : 0), land); const E = [['spawn', 'j0', true]]; for (const jk of JUNCTIONS) NODES[jk].opts.forEach((o, i) => E.push([jk, o, NODES[jk].sw === i])); E.sort((a, b) => a[2] - b[2]).forEach((e) => rails(...e));
                { const { x, y } = NODES.spawn; B.add(x - 6, y - 10, 10, () => { B.box(x - 20, y - 14, 0, 22, 8, 32, '#8a7f74'); B.box(x - 20, y + 16, 0, 22, 4, 32, '#7a7067'); B.box(x - 20, y, 46, 24, 20, 14, '#9b9085'); B.words('DEPOT', x - 2, y + 20, 56, 11, '#fde047'); }); }
                JUNCTIONS.forEach((jk, i) => { const j = NODES[jk]; B.add(j.x, j.y, -30, () => { B.face(B.disc(j.x, j.y, 3.2, 26, 26), '#1e293b'); B.band(j.x, j.y, 3.6, 21, 26, '#facc15', 1, 28); const n = NODES[j.opts[j.sw]], a = Math.atan2(n.y - j.y, n.x - j.x), q = (d, s) => [j.x + Math.cos(a) * d - Math.sin(a) * s, j.y + Math.sin(a) * d + Math.cos(a) * s, 4]; B.face([q(-13, -3.5), q(4, -3.5), q(4, -9), q(18, 0), q(4, 9), q(4, 3.5), q(-13, 3.5)], '#fde047'); }, true); B.add(j.x, j.y - 34, 20, () => { const x = j.x, y = j.y - 34; B.pipe(x, y, 0, 2.6, 2.2, 34, '#e2e8f0', 8); B.box(x, y, 30, 12, 3, 11, '#facc15'); B.words(String(i + 1), x, y + 4, 34, 17, '#ffffff'); }); });
                for (const sk of ['s0', 's1', 's2', 's3']) { const st = NODES[sk], x = st.x + 22, y = st.y; B.add(x, y - 22, 14, () => { B.shadow(x, y - 24, 0.4, 44, 0.25); B.box(x, y - 26, 0, 40, 13, 3, '#c9ced8'); B.box(x, y - 32, 6, 30, 9, 14, '#fbf3df', (f, br, p) => { if (f === 2) { B.many([0.06, 0.30, 0.76].map((u) => B.patch(p, u, 0.3, u + 0.17, 0.75)), '#7cc4ee'); B.face(B.patch(p, 0.52, 0, 0.7, 0.7), B.lit(st.col, 0.8)); } }); B.box(x, y - 30, 34, 36, 14, 3, st.col); B.box(x, y - 30, 40, 26, 9, 2, B.lit(st.col, 0.85)); for (const d of [-34, 34]) B.pipe(x + d, y - 16, 6, 1.6, 1.6, 28, '#475569', 6); B.words(st.label, x, y - 14, 33, 13, '#ffffff'); }); B.add(x + 8, y, 8, () => B.box(x + 30, y, 0, 3, 11, 7, '#dc2626')); }
                for (const tr of trains) { const a = NODES[tr.from], b = NODES[tr.to], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, at = (d) => { const t = tr.t + d / l; return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t]; }, ang = Math.atan2(b.y - a.y, b.x - a.x), [x, y] = at(0), [u, v] = at(-36); B.add(x, y, 14, () => { B.shadow(x, y, 1.4, 18, 0.3); engine(x, y, ang, tr.col, true); }); B.add(u, v, 14, () => engine(u, v, ang, tr.col, false)); if (active && !paused && Math.random() < 0.3 && smoke.length < 60) smoke.push({ x: x + Math.cos(ang) * 13, y: y + Math.sin(ang) * 13, z: 38, r: 4, t: 1 }); }
                for (let i = smoke.length - 1; i >= 0; i--) { const s = smoke[i]; s.t -= 0.016; s.z += 0.8; s.r += 0.13; s.x -= 0.2; if (s.t <= 0) { smoke.splice(i, 1); continue; } B.add(s.x, s.y, s.z, () => { ctx.globalAlpha = s.t * 0.55; B.ball(s.x, s.y, s.z, s.r, '#f1f5f9'); ctx.globalAlpha = 1; }); }
                B.end(); for (const p of popups) B.words(p.text, p.x, p.y, 40, 17, p.col);
            }
            // Top bar
            ctx.fillStyle = 'rgba(12,18,38,0.92)'; ctx.fillRect(0, 0, W, 46);
            ctx.fillStyle = '#fde047'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('🚂 RAIL SWITCHER — Click yellow switches (or press 1, 2, 3)!', 16, 23);
            ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
            ctx.fillText(`Score ${score} • ❤️×${lives}`, W - 16, 23);

            if (gameOver) H_API.drawOverlay(ctx, W, H, '🚂 SHIFT OVER!', `Routed ${delivered} trains • Score ${score}! Tap or press START to play again!`, '#f97316');
            else if (overlayTitle) H_API.drawOverlay(ctx, W, H, overlayTitle, overlaySub, '#fde047');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts; update(dt); draw();
            raf = requestAnimationFrame(loop);
        }
        function start() {
            H_API.safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers();
            active = true; paused = false;
            setPauseBtn(false);
            resetNetwork();
            syncHud('🚂 Tap yellow rail switches (or press keys 1, 2, 3) to route colored trains to matching stations!');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused; setPauseBtn(paused);
            if (paused) { if (raf) cancelAnimationFrame(raf); draw('⏸️ RAIL SWITCHER PAUSED', 'Press Resume to keep routing!'); }
            else { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active || gameOver) { start(); return; }
            if (paused) { togglePause(); return; }
            const at = H_API.getCanvasPoint(canvas, e), pt = B ? B.ground(at) : at;
            for (const jk of JUNCTIONS) {
                const j = NODES[jk];
                if (Math.hypot(pt.x - j.x, pt.y - j.y) <= 42) { flipJunction(jk); return; }
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('railswitch') || H_API.isTypingTarget(e)) return;
            if (e.code === 'KeyP') { togglePause(); return; }
            if (e.code === 'Digit1') flipJunction('j0');
            else if (e.code === 'Digit2') flipJunction('j1');
            else if (e.code === 'Digit3') flipJunction('j2');
        });

        global.__getRailSwitchState = () => ({
            active, score, delivered, lives, gameOver,
            switches: { j0: NODES.j0.sw, j1: NODES.j1.sw, j2: NODES.j2.sw },
            trainCount: trains.length,
            _testFlip: flipJunction,
            _testSpawn: (st) => {
                const idx = typeof st === 'string' && /^s[0-3]$/.test(st) ? parseInt(st[1], 10) : (Number(st) || 0);
                trains.push({ from: 'spawn', to: 'j0', t: 0, st: idx, col: STATION_COLS[idx], spd: 180 });
            },
            _testStep: (dt) => { update(dt); draw(); }
        });
        H_API.registerGame('railswitch', {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(false); },
            isActive: () => active, isPaused: () => paused,
            renderIdle() { resetNetwork(); draw('🚂 RAIL SWITCHER', 'Flip track junctions in real time to route trains to matching stations!'); },
            reloadBest() { best = H_API.readBestScore(BEST_KEY); syncHud(); }
        });
        resetNetwork();
        draw('🚂 RAIL SWITCHER', 'Flip track junctions in real time to route trains to matching stations!');
    }

    // =========================================================================
    // GAME #197: ⚗️ ALCHEMY LAB (alchemylab) — ELEMENT-MIXING POTION DISCOVERY
    // =========================================================================
    function initAlchemyLabGame() {
        const S = makeShared('alchemylab', 'canvas-alchemylab');
        if (!S) return;
        const { H_API, canvas, ctx, W, H, setPauseBtn, pauseOthers, tone, rRect } = S;
        const BEST_KEY = 'cube_alchemylab_best';

        const BASE_ELS = [
            { id: 'fire',  icon: '🔥', name: 'Fire',  col: '#ef4444' },
            { id: 'water', icon: '💧', name: 'Water', col: '#38bdf8' },
            { id: 'earth', icon: '🌍', name: 'Earth', col: '#a16207' },
            { id: 'air',   icon: '💨', name: 'Air',   col: '#94a3b8' },
            { id: 'spark', icon: '⚡', name: 'Spark', col: '#facc15' },
            { id: 'frost', icon: '❄️', name: 'Frost', col: '#67e8f9' }
        ];
        // Every unordered pair of the 6 elements (21 combinations, incl. self-pairs!) brews a unique potion!
        const RECIPES = {
            'fire+water':  { id: 'steam',    icon: '☁️', name: 'Steam Cloud',    col: '#e2e8f0' },
            'earth+fire':  { id: 'lava',     icon: '🌋', name: 'Magma Brew',     col: '#f97316' },
            'air+fire':    { id: 'flame',    icon: '☄️', name: 'Solar Flare',    col: '#fb923c' },
            'fire+spark':  { id: 'plasma',   icon: '💥', name: 'Plasma Surge',   col: '#f43f5e' },
            'fire+frost':  { id: 'mist',     icon: '🌫️', name: 'Thermal Mist',   col: '#cbd5e1' },
            'earth+water': { id: 'plant',    icon: '🌿', name: 'Nature Elixir',  col: '#22c55e' },
            'air+water':   { id: 'rain',     icon: '🌧️', name: 'Storm Bottle',   col: '#60a5fa' },
            'spark+water': { id: 'volt',     icon: '🔋', name: 'Volt Tonic',     col: '#38bdf8' },
            'frost+water': { id: 'glacier',  icon: '🧊', name: 'Glacier Shard',  col: '#bae6fd' },
            'air+earth':   { id: 'sand',     icon: '🏜️', name: 'Desert Dust',    col: '#eab308' },
            'earth+spark': { id: 'crystal',  icon: '💎', name: 'Crystal Gem',    col: '#22d3ee' },
            'earth+frost': { id: 'tundra',   icon: '🏔️', name: 'Frost Stone',    col: '#93c5fd' },
            'air+spark':   { id: 'thunder',  icon: '🌩️', name: 'Thunderbolt',    col: '#fde047' },
            'air+frost':   { id: 'blizzard', icon: '🌨️', name: 'Blizzard Wind',  col: '#e0f2fe' },
            'frost+spark': { id: 'aurora',   icon: '🌌', name: 'Aurora Potion',  col: '#c084fc' },
            'fire+fire':   { id: 'inferno',  icon: '🐉', name: 'Dragon Breath',  col: '#dc2626' },
            'water+water': { id: 'ocean',    icon: '🌊', name: 'Tidal Essence',  col: '#0284c7' },
            'earth+earth': { id: 'titan',    icon: '🪨', name: 'Titan Core',     col: '#78716c' },
            'air+air':     { id: 'cyclone',  icon: '🌪️', name: 'Cyclone Flask',  col: '#a5b4fc' },
            'spark+spark': { id: 'star',     icon: '⭐', name: 'Starlight Brew', col: '#facc15' },
            'frost+frost': { id: 'diamond',  icon: '❄️', name: 'Zero Freeze',    col: '#38bdf8' }
        };
        const ALL_KEYS = Object.keys(RECIPES);

        let active = false, paused = false, raf = null, lastTs = 0, animT = 0;
        let score = 0, streak = 0, timeLeft = 90, best = H_API.readBestScore(BEST_KEY);
        let cauldron = []; // up to 2 base element IDs
        let discovered = new Set();
        let currentOrder = null, lastResult = null, lastResultUntil = 0, gameOver = false;
        let bubbles = [];

        function pickOrder() {
            const key = ALL_KEYS[Math.floor(Math.random() * ALL_KEYS.length)];
            const parts = key.split('+');
            currentOrder = { key, parts, recipe: RECIPES[key] };
        }
        function syncHud(msg) {
            H_API.setElText('alchemylab-score', score);
            H_API.setElText('alchemylab-stat2', `📖 ${discovered.size}/${ALL_KEYS.length} • ⏱${Math.ceil(timeLeft)}s`);
            H_API.setElText('alchemylab-stat3', `🔥 Streak ${streak}`);
            H_API.setElText('alchemylab-best', best);
            if (msg !== undefined) H_API.setElText('alchemylab-status', msg);
        }
        function addElement(elId) {
            if (!active || paused || gameOver) return false;
            if (!BASE_ELS.some(e => e.id === elId)) return false;
            cauldron.push(elId);
            tone(420 + cauldron.length * 140, 0.09, 'sine', 0.12);
            for (let i = 0; i < 8; i++) bubbles.push({ x: W / 2 + (Math.random() - 0.5) * 90, y: 295, vy: -45 - Math.random() * 55, r: 4 + Math.random() * 5, col: BASE_ELS.find(e => e.id === elId).col, life: 0.9 });
            if (cauldron.length >= 2) {
                const mixKey = cauldron.slice(0, 2).sort().join('+');
                const rec = RECIPES[mixKey];
                cauldron = [];
                if (rec) {
                    const isNew = !discovered.has(rec.id);
                    discovered.add(rec.id);
                    if (isNew) score += 25;
                    if (currentOrder && mixKey === currentOrder.key) {
                        streak++;
                        const pts = 80 + streak * 15;
                        score += pts;
                        timeLeft = Math.min(120, timeLeft + 6);
                        if (score > best) best = H_API.saveBestScore(BEST_KEY, score, 'alchemylab-best');
                        H_API.safeCoins(10, `Brewed ${rec.name}!`, 'alchemylab', true);
                        H_API.safeSfx('fanfare');
                        tone(880, 0.15, 'triangle', 0.14);
                        lastResult = { text: `✅ ${rec.icon} ${rec.name}! +${pts} (+6s)`, col: '#4ade80' };
                        pickOrder();
                    } else {
                        streak = 0;
                        H_API.safeSfx('coin');
                        lastResult = { text: `${isNew ? '✨ DISCOVERED ' : '⚗️ Brewed '}${rec.icon} ${rec.name}!`, col: '#fde047' };
                    }
                    lastResultUntil = Date.now() + 2100;
                    syncHud(lastResult.text);
                }
            } else {
                syncHud(`⚗️ Added ${BASE_ELS.find(e => e.id === elId).name} — pick a 2nd element to mix!`);
            }
            draw();
            return true;
        }
        function elButtons() {
            return BASE_ELS.map((el, i) => ({ ...el, x: 42 + i * 118, y: 382, w: 106, h: 76 }));
        }
        function update(dt) {
            animT += dt;
            for (let i = bubbles.length - 1; i >= 0; i--) {
                bubbles[i].life -= dt; bubbles[i].y += bubbles[i].vy * dt;
                if (bubbles[i].life <= 0) bubbles.splice(i, 1);
            }
            if (!active || paused || gameOver) return;
            timeLeft -= dt;
            if (timeLeft <= 0) {
                timeLeft = 0; gameOver = true;
                if (score > best) best = H_API.saveBestScore(BEST_KEY, score, 'alchemylab-best');
                H_API.safeCoins(15, `Alchemy Lab Shift Complete!`, 'alchemylab', false);
                syncHud(`⏱️ TIME'S UP! Score ${score} • Discovered ${discovered.size}/${ALL_KEYS.length} potions!`);
            }
            syncHud();
        }
        function draw(overlayTitle, overlaySub) {
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#1e1035'); bg.addColorStop(1, '#090d1e');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
            // Top bar
            ctx.fillStyle = 'rgba(12,18,38,0.92)'; ctx.fillRect(0, 0, W, 46);
            ctx.fillStyle = '#fde047'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(`⚗️ ALCHEMY LAB • 📖 ${discovered.size}/${ALL_KEYS.length} Discovered`, 16, 23);
            ctx.fillStyle = timeLeft <= 10 ? '#f87171' : '#a5f3fc'; ctx.textAlign = 'right';
            ctx.fillText(`⏱ ${Math.ceil(timeLeft)}s  •  Score ${score}`, W - 16, 23);

            // Customer Order Card
            if (currentOrder) {
                ctx.fillStyle = 'rgba(15,23,42,0.92)';
                rRect(160, 60, W - 320, 92, 14); ctx.fill();
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.textAlign = 'center';
                ctx.fillStyle = '#94a3b8'; ctx.font = '800 12px Outfit, sans-serif';
                ctx.fillText('🧙 CUSTOMER POTION ORDER:', W / 2, 78);
                ctx.fillStyle = '#ffffff'; ctx.font = '900 22px DynaPuff, Outfit, sans-serif';
                ctx.fillText(`${currentOrder.recipe.icon} ${currentOrder.recipe.name}`, W / 2, 108);
                const e1 = BASE_ELS.find(e => e.id === currentOrder.parts[0]);
                const e2 = BASE_ELS.find(e => e.id === currentOrder.parts[1]);
                ctx.fillStyle = '#fde047'; ctx.font = '800 13px Outfit, sans-serif';
                ctx.fillText(`Recipe hint: ${e1.icon} ${e1.name} + ${e2.icon} ${e2.name}`, W / 2, 134);
            }
            // Bubbling Cauldron
            for (const b of bubbles) {
                ctx.fillStyle = b.col; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#334155';
            ctx.beginPath(); ctx.arc(W / 2, 285, 76, 0, Math.PI); ctx.fill();
            ctx.fillRect(W / 2 - 76, 252, 152, 34);
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 76, 252, 152, 34);
            ctx.fillStyle = cauldron.length ? BASE_ELS.find(e => e.id === cauldron[0]).col : '#7c3aed';
            ctx.beginPath(); ctx.ellipse(W / 2, 252, 72, 18, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
            const inPot = cauldron.map(id => BASE_ELS.find(e => e.id === id).icon).join(' + ');
            ctx.fillText(inPot ? `${inPot} + ?` : 'Mix 2 elements!', W / 2, 305);

            if (lastResult && Date.now() < lastResultUntil) {
                ctx.fillStyle = lastResult.col; ctx.font = '900 17px Outfit, sans-serif';
                ctx.fillText(lastResult.text, W / 2, 206);
            }
            // 6 Element Ingredient Buttons (keys 1-6 too!)
            for (const b of elButtons()) {
                ctx.fillStyle = 'rgba(15,23,42,0.95)'; rRect(b.x, b.y, b.w, b.h, 12); ctx.fill();
                ctx.strokeStyle = b.col; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.font = '28px sans-serif'; ctx.fillText(b.icon, b.x + b.w / 2, b.y + 30);
                ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif';
                ctx.fillText(b.name, b.x + b.w / 2, b.y + 59);
            }
            if (gameOver) H_API.drawOverlay(ctx, W, H, '⚗️ LAB SHIFT COMPLETE!', `Score ${score} • Discovered ${discovered.size}/${ALL_KEYS.length} potions! Tap to brew again!`, '#c084fc');
            else if (overlayTitle) H_API.drawOverlay(ctx, W, H, overlayTitle, overlaySub, '#a855f7');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts; update(dt); draw();
            raf = requestAnimationFrame(loop);
        }
        function start() {
            H_API.safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers();
            active = true; paused = false; gameOver = false;
            score = 0; streak = 0; timeLeft = 90; cauldron = []; bubbles = [];
            setPauseBtn(false);
            pickOrder();
            syncHud('⚗️ Tap 2 elements (or keys 1–6) to mix magical potions and fill customer orders!');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused; setPauseBtn(paused);
            if (paused) { if (raf) cancelAnimationFrame(raf); draw('⏸️ ALCHEMY LAB PAUSED', 'Press Resume to keep brewing!'); }
            else { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active || gameOver) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = H_API.getCanvasPoint(canvas, e);
            for (const b of elButtons()) {
                if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) { addElement(b.id); return; }
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('alchemylab') || H_API.isTypingTarget(e)) return;
            if (e.code === 'KeyP') { togglePause(); return; }
            if (/^Digit[1-6]$/.test(e.code)) {
                const idx = parseInt(e.code.slice(5), 10) - 1;
                if (BASE_ELS[idx]) addElement(BASE_ELS[idx].id);
            }
        });

        global.__getAlchemyLabState = () => ({
            active, score, streak, discoveredCount: discovered.size, totalRecipes: ALL_KEYS.length,
            orderKey: currentOrder ? currentOrder.key : '',
            cauldron: cauldron.slice(),
            _testMix: (a, b) => { addElement(a); addElement(b); },
            _testStep: (dt) => { update(dt); draw(); }
        });
        H_API.registerGame('alchemylab', {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(false); },
            isActive: () => active, isPaused: () => paused,
            renderIdle() { pickOrder(); draw('⚗️ ALCHEMY LAB', 'Mix 6 elements into 21 magical potions for wizard customers! Press START!'); },
            reloadBest() { best = H_API.readBestScore(BEST_KEY); syncHud(); }
        });
        pickOrder();
        draw('⚗️ ALCHEMY LAB', 'Mix 6 elements into 21 magical potions for wizard customers! Press START!');
    }

    function initAllNewUniqueGames() {
        initPolarityGame();
        initShadowMazeGame();
        initBeatMakerGame();
        initOrbitSlingGame();
        initRailSwitchGame();
        initAlchemyLabGame();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAllNewUniqueGames);
        else initAllNewUniqueGames();
    }
})(typeof window !== 'undefined' ? window : globalThis);
