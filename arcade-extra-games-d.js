// =========================================================================
// 🎮 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK D (GAMES 50–61!)
// 50. Suika Cube Merge     51. Cube Parking Jam      52. Cube Rhythm Beats
// 53. Cube Asteroids       54. Cube Hole.io          55. Cube Dig Dug
// 56. Cube Pac-Maze        57. Cube Beach Volleyball 58. Cube Plinko Drop
// 59. Cube Jet Ski         60. Cube Color Sort       61. Cube Dragon Flight
// =========================================================================
(function (global) {
    'use strict';

    const Extra = global.ExtraArcadeGames;
    if (!Extra || !Extra.helpers) return;
    const {
        safeSfx, safeAudio, safeCoins, safeConfetti,
        saveBestScore, readBestScore, setElText,
        isPanelActive, isTypingTarget, getCanvasPoint,
        drawOverlay, drawMiniCubie, registerGame, moveStick, playAgain = () => false, againText = () => 'Tap or press START to play again!'
    } = Extra.helpers;

    function pauseOthers(myId) {
        try {
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames(myId);
        } catch (_) {}
        Extra.pauseAll(myId);
    }

    function playTone(freq, dur = 0.12, type = 'triangle', gain = 0.14) {
        try {
            const ac = typeof global.getAudioContext === 'function' ? global.getAudioContext() : null;
            if (!ac) return;
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, ac.currentTime);
            g.gain.setValueAtTime(gain, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            osc.connect(g); g.connect(ac.destination);
            osc.start(); osc.stop(ac.currentTime + dur);
        } catch (_) {}
    }

    // =========================================================================
    // GAME 50: 🍉 SUIKA CUBE MERGE (PHYSICS JAR DROP & MERGE!)
    // Drop cube tiers into the glass jar — identical pairs merge into bigger cubes!
    // =========================================================================
    // 🧊 A real 3D picture (arcade-look3d.js); without 3D a game draws its old one
    const look3D = (id, ctx, state) => Boolean(global.Look3D && global.Look3D.draw(id, ctx, ctx.canvas.width, ctx.canvas.height, state)), skin3D = () => (global.CubeSkin && global.CubeSkin.isCustom() ? global.CubeSkin.getPalette() : null);
    const edge3D = (on, ctx, text, x, y) => { if (!on) return; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(16, 20, 60, 0.85)'; ctx.strokeText(text, x, y); };

    (function initSuikaGame() {
        const canvas = document.getElementById('canvas-suika');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_suika_best';
        const SHAKE_USES_KEY = 'cube_suika_shake_uses';
        const DELETE_USES_KEY = 'cube_suika_delete_uses';
        const JAR_L = 56, JAR_R = W - 56, JAR_B = H - 24, LINE_Y = 114;
        const TIERS = [
            { r: 16, col: '#ef4444', label: '1x1', pts: 10 },
            { r: 20, col: '#f97316', label: '2x2', pts: 25 },
            { r: 24, col: '#facc15', label: '3x3', pts: 55 },
            { r: 28, col: '#22c55e', label: '4x4', pts: 110 },
            { r: 32, col: '#06b6d4', label: '5x5', pts: 200 },
            { r: 37, col: '#3b82f6', label: '6x6', pts: 350 },
            { r: 42, col: '#a855f7', label: '7x7', pts: 560 },
            { r: 47, col: '#ec4899', label: '8x8', pts: 900 },
            { r: 52, col: '#14b8a6', label: '9x9', pts: 1450 },
            { r: 58, col: '#84cc16', label: '10x10', pts: 2300 },
            { r: 64, col: '#f59e0b', label: '11x11', pts: 3600 },
            { r: 70, col: '#fde047', label: '12x12x12', pts: 5600 }
        ];
        const FREE_SIDE_USES = 3;
        const SIDE_USE_COST = 300;

        function readSideUses(key) {
            try {
                const v = parseInt(localStorage.getItem(key) || '0', 10);
                return Number.isFinite(v) && v > 0 ? v : 0;
            } catch (_) { return 0; }
        }
        function saveSideUses(key, val) {
            const clean = Math.max(0, Math.floor(val || 0));
            try { localStorage.setItem(key, String(clean)); } catch (_) {}
            try {
                if (typeof global.CubeAccounts !== 'undefined' && typeof global.CubeAccounts.saveActiveProgress === 'function') {
                    global.CubeAccounts.saveActiveProgress();
                }
            } catch (_) {}
            return clean;
        }

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), merges = 0;
        let aimX = W / 2, aimY = 120, curTier = 0, nextTier = 1, dropCd = 0, dangerT = 0;
        let balls = [], popups = [];
        let shakeUses = readSideUses(SHAKE_USES_KEY), deleteUses = readSideUses(DELETE_USES_KEY), deleteArmed = false, shakeT = 0;

        function updateHud() {
            setElText('suika-score', score);
            setElText('suika-merges', merges);
            setElText('suika-best', best);
            updateSideButtons();
        }

        function setSuikaStatus(msg) {
            try { setElText('suika-status', msg); } catch (_) {}
        }

        function getSuikaCoins() {
            try {
                if (typeof global.getArcadeCoins === 'function') return Math.max(0, Math.floor(global.getArcadeCoins()) || 0);
                const raw = localStorage.getItem('cube_arcade_coins');
                if (raw === null) return 100;
                const parsed = parseInt(raw, 10);
                return Number.isFinite(parsed) ? Math.max(0, parsed) : 100;
            } catch (_) { return 100; }
        }

        function spendSuikaCoins(amount) {
            try {
                if (typeof global.spendArcadeCoins === 'function') return !!global.spendArcadeCoins(amount);
                const cur = getSuikaCoins();
                if (cur < amount) return false;
                localStorage.setItem('cube_arcade_coins', String(cur - amount));
                return true;
            } catch (_) { return false; }
        }

        function sideCostText(uses) {
            return uses < FREE_SIDE_USES ? `FREE • ${FREE_SIDE_USES - uses} left` : `${SIDE_USE_COST} 💰`;
        }

        function updateSideButtons() {
            try {
                const dim = !active || paused;
                const shakeBtn = document.getElementById('btn-suika-shake');
                const deleteBtn = document.getElementById('btn-suika-delete');
                if (shakeBtn) shakeBtn.classList.toggle('is-dim', dim);
                if (deleteBtn) {
                    deleteBtn.classList.toggle('is-dim', dim);
                    deleteBtn.classList.toggle('armed', deleteArmed);
                }
                const shakeCost = document.getElementById('suika-shake-cost');
                if (shakeCost) shakeCost.textContent = sideCostText(shakeUses);
                const deleteCost = document.getElementById('suika-delete-cost');
                if (deleteCost) deleteCost.textContent = deleteArmed ? 'Tap a cube ✖' : sideCostText(deleteUses);
                const deleteLabel = document.getElementById('suika-delete-label');
                if (deleteLabel) deleteLabel.textContent = deleteArmed ? 'Cancel' : 'Delete';
            } catch (_) {}
        }

        // First 3 uses are free (persisted across game switches/restarts), then each use costs SIDE_USE_COST coins.
        // kind: 'shake' | 'delete'. Returns true only when the use is paid for.
        function tryChargeSideUse(kind) {
            const uses = kind === 'shake' ? shakeUses : deleteUses;
            if (uses < FREE_SIDE_USES) {
                if (kind === 'shake') { shakeUses++; saveSideUses(SHAKE_USES_KEY, shakeUses); }
                else { deleteUses++; saveSideUses(DELETE_USES_KEY, deleteUses); }
                return true;
            }
            if (getSuikaCoins() < SIDE_USE_COST) {
                setSuikaStatus(`💰 Need ${SIDE_USE_COST} coins for ${kind === 'shake' ? '🫨 Shake' : '🗑️ Delete'}! You have ${getSuikaCoins().toLocaleString()} 💰 — merge cubes to earn more!`);
                safeSfx('warning');
                return false;
            }
            if (!spendSuikaCoins(SIDE_USE_COST)) {
                setSuikaStatus(`💰 Need ${SIDE_USE_COST} coins for ${kind === 'shake' ? '🫨 Shake' : '🗑️ Delete'}!`);
                safeSfx('warning');
                return false;
            }
            if (kind === 'shake') { shakeUses++; saveSideUses(SHAKE_USES_KEY, shakeUses); }
            else { deleteUses++; saveSideUses(DELETE_USES_KEY, deleteUses); }
            safeSfx('coin');
            return true;
        }

        function ballAtPoint(x, y) {
            let bestBall = null, bestScore = Infinity;
            for (const b of balls) {
                const d = Math.hypot(b.x - x, b.y - y);
                if (d <= b.r + 8) {
                    const s = d / Math.max(1, b.r);
                    if (s < bestScore) { bestScore = s; bestBall = b; }
                }
            }
            return bestBall;
        }

        function disarmDelete() {
            deleteArmed = false;
            try { if (canvas) canvas.style.cursor = ''; } catch (_) {}
            updateSideButtons();
        }

        function shakeSuika() {
            if (!active) { setSuikaStatus('▶ Press START first — then you can shake the jar!'); safeSfx('warning'); return false; }
            if (paused) { setSuikaStatus('▶ Press Resume first — the jar is paused!'); return false; }
            if (!balls.length) { setSuikaStatus('🍉 No cubes in the jar to shake yet — drop a cube first!'); safeSfx('warning'); return false; }
            if (deleteArmed) disarmDelete();
            if (!tryChargeSideUse('shake')) { updateSideButtons(); return false; }
            shakeT = 0.45;
            for (const b of balls) {
                b.vx = Math.max(-430, Math.min(430, b.vx + (Math.random() - 0.5) * 580));
                b.vy = Math.max(-380, b.vy - (80 + Math.random() * 180));
            }
            safeSfx('turbo');
            const paid = shakeUses > FREE_SIDE_USES;
            setSuikaStatus(paid ? `🫨 Shake! (-${SIDE_USE_COST} 💰)` : `🫨 Shake! (FREE • ${FREE_SIDE_USES - shakeUses} free shake${FREE_SIDE_USES - shakeUses === 1 ? '' : 's'} left)`);
            updateSideButtons();
            return true;
        }

        function toggleDeleteSuika() {
            if (!active) { setSuikaStatus('▶ Press START first — then you can delete a cube!'); safeSfx('warning'); return false; }
            if (paused) { setSuikaStatus('▶ Press Resume first — the jar is paused!'); return false; }
            if (deleteArmed) {
                disarmDelete();
                setSuikaStatus('🗑️ Delete cancelled — no charge.');
                return false;
            }
            if (!balls.length) { setSuikaStatus('🍉 No cubes in the jar to delete yet — drop a cube first!'); safeSfx('warning'); return false; }
            if (deleteUses >= FREE_SIDE_USES && getSuikaCoins() < SIDE_USE_COST) {
                setSuikaStatus(`💰 Need ${SIDE_USE_COST} coins to delete a cube! You have ${getSuikaCoins().toLocaleString()} 💰 — merge cubes to earn more!`);
                safeSfx('warning');
                return false;
            }
            deleteArmed = true;
            try { canvas.style.cursor = 'crosshair'; } catch (_) {}
            setSuikaStatus(deleteUses < FREE_SIDE_USES
                ? `🗑️ Tap ANY cube in the jar to delete it — FREE (${FREE_SIDE_USES - deleteUses} free delete${FREE_SIDE_USES - deleteUses === 1 ? '' : 's'} left)! Tap Delete again to cancel.`
                : `🗑️ Tap ANY cube in the jar to delete it for ${SIDE_USE_COST} 💰! Tap Delete again to cancel.`);
            safeSfx('bonk');
            updateSideButtons();
            return true;
        }

        function tryDeleteAt(x, y) {
            const b = ballAtPoint(x, y);
            if (!b) {
                setSuikaStatus('🗑️ Tap ON a cube to delete it — tap Delete again to cancel (no charge).');
                safeSfx('warning');
                return false;
            }
            if (!tryChargeSideUse('delete')) { disarmDelete(); return false; }
            balls = balls.filter((o) => o !== b);
            popups.push({ x: b.x, y: b.y - 10, text: `🗑️ ${TIERS[b.tier].label} deleted`, color: '#f87171', life: 42 });
            safeSfx('explosion');
            const paid = deleteUses > FREE_SIDE_USES;
            const label = TIERS[b.tier].label;
            disarmDelete();
            setSuikaStatus(paid ? `🗑️ Deleted the ${label} cube! (-${SIDE_USE_COST} 💰)` : `🗑️ Deleted the ${label} cube! (FREE • ${FREE_SIDE_USES - deleteUses} free delete${FREE_SIDE_USES - deleteUses === 1 ? '' : 's'} left)`);
            updateHud();
            return true;
        }

        function pickSmallTier() { return Math.floor(Math.random() * 4); }

        function dropCube() {
            if (!active || paused || dropCd > 0) return;
            const t = TIERS[curTier];
            const x = Math.max(JAR_L + t.r + 2, Math.min(JAR_R - t.r - 2, aimX));
            balls.push({ x, y: 74, vx: (Math.random() - 0.5) * 14, vy: 20, tier: curTier, r: t.r, age: 0 });
            curTier = nextTier;
            nextTier = pickSmallTier();
            dropCd = 0.42;
            safeSfx('jump');
        }

        function startSuikaGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('suika');
            active = true; paused = false;
            score = 0; merges = 0; aimX = W / 2; aimY = 120; curTier = 0; nextTier = 1; dropCd = 0; dangerT = 0;
            balls = []; popups = [];
            shakeUses = Math.max(shakeUses, readSideUses(SHAKE_USES_KEY));
            deleteUses = Math.max(deleteUses, readSideUses(DELETE_USES_KEY));
            deleteArmed = false; shakeT = 0;
            try { canvas.style.cursor = ''; } catch (_) {}
            setSuikaStatus('🍉 Drop mini cubes into the glass jar — merge all the way up to the 🌈 12x12x12 Mega-Cube!');
            const pBtn = document.getElementById('btn-suika-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseSuika() {
            if (!active) return;
            paused = !paused;
            updateSideButtons();
            const pBtn = document.getElementById('btn-suika-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ SUIKA MERGE PAUSED', 'Press P or Resume to keep merging!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (dropCd > 0) dropCd = Math.max(0, dropCd - dt);
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            const sub = 3, sdt = dt / sub;
            for (let s = 0; s < sub; s++) {
                for (const b of balls) {
                    b.age += sdt;
                    b.vy += 860 * sdt;
                    b.x += b.vx * sdt; b.y += b.vy * sdt;
                    b.vx *= 0.996;
                    if (b.x - b.r < JAR_L) { b.x = JAR_L + b.r; b.vx = Math.abs(b.vx) * 0.45; }
                    if (b.x + b.r > JAR_R) { b.x = JAR_R - b.r; b.vx = -Math.abs(b.vx) * 0.45; }
                    if (b.y + b.r > JAR_B) { b.y = JAR_B - b.r; b.vy = -Math.abs(b.vy) * 0.25; b.vx *= 0.94; }
                }
                // Pairwise circle resolution + equal-tier merge
                for (let i = 0; i < balls.length; i++) {
                    for (let j = i + 1; j < balls.length; j++) {
                        const a = balls[i], b = balls[j];
                        if (!a || !b || a.dead || b.dead) continue;
                        const dx = b.x - a.x, dy = b.y - a.y;
                        const d = Math.hypot(dx, dy);
                        const minD = a.r + b.r;
                        if (d < minD && d > 0.001) {
                            if (a.tier === b.tier && a.tier < TIERS.length - 1) {
                                a.dead = true; b.dead = true;
                                const nt = a.tier + 1;
                                const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
                                balls.push({ x: mx, y: my, vx: (a.vx + b.vx) * 0.25, vy: -90, tier: nt, r: TIERS[nt].r, age: 0.4 });
                                merges++;
                                score += TIERS[nt].pts;
                                if (nt >= 4) safeCoins(nt - 2, `Merged ${TIERS[nt].label} Cube!`, 'suika', true);
                                if (nt === TIERS.length - 1) safeConfetti(28);
                                safeSfx(nt >= 5 ? 'fanfare' : 'score');
                                popups.push({ x: mx, y: my - 10, text: `${TIERS[nt].label} +${TIERS[nt].pts}!`, color: '#fde047', life: 42 });
                            } else {
                                const nx = dx / d, ny = dy / d;
                                const overlap = (minD - d) * 0.5;
                                a.x -= nx * overlap; a.y -= ny * overlap;
                                b.x += nx * overlap; b.y += ny * overlap;
                                const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
                                const vn = rvx * nx + rvy * ny;
                                if (vn < 0) {
                                    const imp = -0.62 * vn;
                                    a.vx -= imp * nx; a.vy -= imp * ny;
                                    b.vx += imp * nx; b.vy += imp * ny;
                                }
                            }
                        }
                    }
                }
                balls = balls.filter(b => !b.dead);
            }

            // Check overflow danger line on settled cubes
            const overflowing = balls.some(b => b.age > 1.2 && (b.y - b.r) < LINE_Y);
            if (overflowing) dangerT += dt; else dangerT = Math.max(0, dangerT - dt * 2);
            if (dangerT >= 2.2) {
                active = false;
                deleteArmed = false; shakeT = 0;
                try { canvas.style.cursor = ''; } catch (_) {}
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, 'suika-best');
                const bon = Math.floor(score / 60);
                if (bon > 0) safeCoins(bon, 'Suika Cube Merge!', 'suika', false);
                safeSfx('crash');
                updateHud();
                draw('🍉 JAR OVERFLOWED!', `Merges: ${merges} • Score: ${score}`, '#f87171');
                return;
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 28 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'suika-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#f97316') {
            const amp3 = shakeT > 0 ? (shakeT / 0.45) * 9 : 0, now3 = performance.now(), r3 = TIERS[curTier].r + 2;
            const real3D = look3D('suika', ctx, { left: JAR_L, right: JAR_R, bottom: JAR_B, line: LINE_Y, danger: dangerT, tiers: TIERS, balls, cur: curTier, next: nextTier, x: Math.max(JAR_L + r3, Math.min(JAR_R - r3, aimX)), shake: [Math.sin(now3 / 16) * amp3, Math.cos(now3 / 21) * amp3 * 0.6] });
            if (!real3D) { ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H); }
            ctx.save();
            if (shakeT > 0) {
                const amp = (shakeT / 0.45) * 9;
                const nowMs = performance.now();
                ctx.translate(Math.sin(nowMs / 16) * amp, Math.cos(nowMs / 21) * amp * 0.6);
            }
            if (!real3D) {
            // Glass Jar walls
            ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
            ctx.fillRect(JAR_L, LINE_Y - 12, JAR_R - JAR_L, JAR_B - LINE_Y + 12);
            ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(JAR_L, LINE_Y - 16); ctx.lineTo(JAR_L, JAR_B); ctx.lineTo(JAR_R, JAR_B); ctx.lineTo(JAR_R, LINE_Y - 16); ctx.stroke();

            // Red Danger Line
            ctx.strokeStyle = dangerT > 0 ? '#ef4444' : 'rgba(248, 113, 113, 0.45)';
            ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
            ctx.beginPath(); ctx.moveTo(JAR_L + 4, LINE_Y); ctx.lineTo(JAR_R - 4, LINE_Y); ctx.stroke();
            ctx.setLineDash([]);

            // Drop aim line & preview cube
            const ct = TIERS[curTier];
            const px = Math.max(JAR_L + ct.r + 2, Math.min(JAR_R - ct.r - 2, aimX));
            ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(px, 74); ctx.lineTo(px, JAR_B); ctx.stroke();
            ctx.fillStyle = ct.col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(px, 66, ct.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#0f172a'; ctx.font = '900 11px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(ct.label, px, 70);

            // Next indicator
            ctx.fillStyle = '#cbd5e1'; ctx.font = '800 12px Outfit, sans-serif'; ctx.textAlign = 'right';
            ctx.fillText('NEXT:', W - 52, 30);
            ctx.fillStyle = TIERS[nextTier].col;
            ctx.beginPath(); ctx.arc(W - 28, 26, 13, 0, Math.PI * 2); ctx.fill();

            // Physics Merged Cube Spheres
            for (const b of balls) {
                const t = TIERS[b.tier];
                const isMax = b.tier === TIERS.length - 1;
                if (isMax) { ctx.shadowColor = '#facc15'; ctx.shadowBlur = 22; }
                ctx.fillStyle = t.col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
                drawMiniCubie(ctx, b.x, b.y, b.r * 1.15, { stickers: [t.col, '#ffffff', t.col, '#fde047'], face: b.tier >= 2 });
                const labelFs = Math.max(9, Math.min(Math.floor(b.r * 0.42), Math.floor((b.r * 2.6) / Math.max(1, t.label.length))));
                ctx.fillStyle = '#0f172a'; ctx.font = `900 ${labelFs}px Outfit, sans-serif`; ctx.textAlign = 'center';
                ctx.fillText(t.label, b.x, b.y + b.r * 0.68);
            }

            }
            // Delete-mode reticle: ring the cube under the finger/mouse
            if (active && deleteArmed && !overlayTitle) {
                const target = ballAtPoint(aimX, aimY);
                ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
                ctx.beginPath(); ctx.roundRect(W / 2 - 138, 8, 276, 26, 13); ctx.fill();
                ctx.fillStyle = '#fecaca'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('🗑️ TAP A CUBE TO DELETE IT', W / 2, 26);
                if (target) {
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4; ctx.setLineDash([10, 7]);
                    ctx.beginPath(); ctx.arc(target.x, target.y, target.r + 7, 0, Math.PI * 2); ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5;
                    const xr = Math.max(10, target.r * 0.4);
                    ctx.beginPath();
                    ctx.moveTo(target.x - xr, target.y - xr); ctx.lineTo(target.x + xr, target.y + xr);
                    ctx.moveTo(target.x + xr, target.y - xr); ctx.lineTo(target.x - xr, target.y + xr);
                    ctx.stroke();
                } else {
                    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(aimX - 12, aimY); ctx.lineTo(aimX + 12, aimY);
                    ctx.moveTo(aimX, aimY - 12); ctx.lineTo(aimX, aimY + 12);
                    ctx.stroke();
                }
            }

            ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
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
            if (active) {
                updateHud();
                if (paused) draw('⏸️ SUIKA MERGE PAUSED', 'Press P or Resume to keep merging!');
                else draw();
                return;
            }
            balls = []; updateHud();
            draw('🍉 SUIKA CUBE MERGE!', 'Move finger/mouse to aim • Tap or Space to drop & merge up to 🌈 12x12x12!', '#f97316');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startSuikaGame(); return; }
            if (paused) { togglePauseSuika(); return; }
            const pt = getCanvasPoint(canvas, e);
            aimX = pt.x; aimY = pt.y;
            if (deleteArmed) { tryDeleteAt(pt.x, pt.y); return; }
            dropCube();
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            aimX = pt.x; aimY = pt.y;
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('suika') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); aimX = Math.max(JAR_L + 16, aimX - 24); }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); aimX = Math.min(JAR_R - 16, aimX + 24); }
            if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); if (!active) startSuikaGame(); else if (!deleteArmed) dropCube(); }
            if (!e.repeat && (e.key === 's' || e.key === 'S')) { e.preventDefault(); shakeSuika(); }
            if (!e.repeat && (e.key === 'x' || e.key === 'X' || e.key === 'Delete')) { e.preventDefault(); toggleDeleteSuika(); }
            if (e.key === 'Escape' && deleteArmed) { disarmDelete(); setSuikaStatus('🗑️ Delete cancelled — no charge.'); }
        });

        global.startSuikaGame = startSuikaGame;
        global.togglePauseSuika = togglePauseSuika;
        global.shakeSuika = shakeSuika;
        global.toggleDeleteSuika = toggleDeleteSuika;
        registerGame('suika', {
            start: startSuikaGame, togglePause: togglePauseSuika,
            shake: shakeSuika, toggleDelete: toggleDeleteSuika,
            stop() {
                active = false; paused = false; deleteArmed = false; shakeT = 0;
                try { canvas.style.cursor = ''; } catch (_) {}
                if (raf) cancelAnimationFrame(raf);
                updateSideButtons();
            },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() {
                best = readBestScore(BEST_KEY);
                shakeUses = readSideUses(SHAKE_USES_KEY);
                deleteUses = readSideUses(DELETE_USES_KEY);
                updateHud();
            },
            _testState() {
                return {
                    active, paused, score, merges, shakeUses, deleteUses, deleteArmed,
                    tierLabels: TIERS.map((t) => t.label),
                    balls: balls.map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, tier: b.tier, r: b.r }))
                };
            },
            _testDropAt(x) { aimX = x; dropCd = 0; dropCube(); },
            _testPlaceBall(tier, x, y) {
                const idx = Math.max(0, Math.min(TIERS.length - 1, tier | 0));
                balls.push({ x, y, vx: 0, vy: 0, tier: idx, r: TIERS[idx].r, age: 1 });
            }
        });
    })();

    // =========================================================================
    // GAME 51: 🚗 CUBE PARKING JAM (6x6 SLIDING CAR PUZZLE!)
    // Slide blocking cars vertically/horizontally to drive the 🔴 Red Car out!
    // =========================================================================
    (function initParkingGame() {
        const canvas = document.getElementById('canvas-parking');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_parking_best';
        const N = 6, BOARD = 420, OX = (W - BOARD) / 2, OY = 88, CELL = BOARD / N;

        // Verified 100% solvable Rush-Hour style parking puzzles!
        const LEVELS = [
            [
                { r: 2, c: 0, len: 2, dir: 'h', hero: true, col: '#ef4444' },
                { r: 0, c: 2, len: 3, dir: 'v', col: '#38bdf8' },
                { r: 3, c: 1, len: 2, dir: 'h', col: '#facc15' },
                { r: 1, c: 4, len: 3, dir: 'v', col: '#22c55e' },
                { r: 4, c: 3, len: 2, dir: 'h', col: '#a855f7' }
            ],
            [
                { r: 2, c: 1, len: 2, dir: 'h', hero: true, col: '#ef4444' },
                { r: 0, c: 0, len: 2, dir: 'h', col: '#22c55e' },
                { r: 0, c: 3, len: 3, dir: 'v', col: '#38bdf8' },
                { r: 1, c: 0, len: 3, dir: 'v', col: '#f97316' },
                { r: 3, c: 2, len: 2, dir: 'h', col: '#facc15' },
                { r: 2, c: 5, len: 3, dir: 'v', col: '#a855f7' },
                { r: 5, c: 2, len: 3, dir: 'h', col: '#ec4899' }
            ],
            [
                { r: 2, c: 0, len: 2, dir: 'h', hero: true, col: '#ef4444' },
                { r: 0, c: 2, len: 2, dir: 'v', col: '#38bdf8' },
                { r: 2, c: 2, len: 2, dir: 'v', col: '#facc15' },
                { r: 4, c: 0, len: 2, dir: 'h', col: '#22c55e' },
                { r: 0, c: 4, len: 3, dir: 'v', col: '#a855f7' },
                { r: 3, c: 3, len: 2, dir: 'h', col: '#f97316' },
                { r: 1, c: 5, len: 3, dir: 'v', col: '#ec4899' },
                { r: 5, c: 3, len: 2, dir: 'h', col: '#06b6d4' }
            ],
            [
                { r: 2, c: 0, len: 2, dir: 'h', hero: true, col: '#ef4444' },
                { r: 0, c: 0, len: 2, dir: 'v', col: '#22c55e' },
                { r: 0, c: 1, len: 2, dir: 'h', col: '#38bdf8' },
                { r: 1, c: 2, len: 2, dir: 'v', col: '#facc15' },
                { r: 0, c: 3, len: 3, dir: 'v', col: '#a855f7' },
                { r: 3, c: 1, len: 2, dir: 'h', col: '#f97316' },
                { r: 3, c: 4, len: 2, dir: 'v', col: '#ec4899' },
                { r: 1, c: 5, len: 3, dir: 'v', col: '#06b6d4' },
                { r: 5, c: 2, len: 3, dir: 'h', col: '#84cc16' }
            ],
            [
                { r: 2, c: 1, len: 2, dir: 'h', hero: true, col: '#ef4444' },
                { r: 0, c: 0, len: 3, dir: 'v', col: '#38bdf8' },
                { r: 0, c: 1, len: 2, dir: 'h', col: '#22c55e' },
                { r: 0, c: 3, len: 3, dir: 'v', col: '#facc15' },
                { r: 1, c: 4, len: 2, dir: 'h', col: '#a855f7' },
                { r: 2, c: 4, len: 2, dir: 'v', col: '#f97316' },
                { r: 3, c: 0, len: 3, dir: 'h', col: '#ec4899' },
                { r: 4, c: 2, len: 2, dir: 'v', col: '#06b6d4' },
                { r: 4, c: 3, len: 2, dir: 'h', col: '#84cc16' },
                { r: 5, c: 4, len: 2, dir: 'h', col: '#14b8a6' }
            ]
        ];

        // ---- Levels 6-300: every layout different, rising difficulty, always solvable ----
        // Built by reverse-scramble: park the cars where the hero can drive straight out, then slide
        // the other cars out of the way with random legal slides. Reversing those slides (then driving
        // the hero out) is a guaranteed solution, stored as _solution. Difficulty (car count + scramble
        // length) rises with the level number, and no layout signature repeats.
        function mulberry32Park(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) | t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
        function parkingSig(cars) { return JSON.stringify(cars.map(c => [c.r, c.c, c.len, c.dir, c.hero ? 1 : 0]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2])); }
        const PARK_COLORS = ['#38bdf8', '#facc15', '#22c55e', '#a855f7', '#f97316', '#ec4899', '#06b6d4', '#84cc16', '#14b8a6', '#eab308', '#f43f5e'];

        // Depth-capped BFS optimal-slide check (expansion-counted, same neighbor order as verify):
        // returns the shallowest solution depth within maxDepth, Infinity if none exists within
        // maxDepth (proven deeper) or the expansion cap is hit first (exploded = deep, passes).
        function parkingMinSolSlides(carsIn, maxDepth, nodeCap) {
            const heroIdx = carsIn.findIndex(c => c.hero);
            if (heroIdx < 0) return null;
            const lens = carsIn.map(c => c.len);
            const dirs = carsIn.map(c => c.dir);
            const fixed = carsIn.map(c => (c.dir === 'h' ? c.r : c.c));
            const initPos = carsIn.map(c => (c.dir === 'h' ? c.c : c.r));
            const vis = new Set([initPos.join(',')]);
            const queue = [{ pos: initPos, d: 0 }];
            let nodes = 0;
            for (let qi = 0; qi < queue.length; qi++) {
                const cur = queue[qi];
                if (cur.pos[heroIdx] + lens[heroIdx] >= N) return cur.d;
                if (cur.d >= maxDepth) continue;
                if (++nodes > nodeCap) return null;
                const grid = new Int8Array(N * N).fill(-1);
                for (let i = 0; i < carsIn.length; i++) {
                    for (let k = 0; k < lens[i]; k++) {
                        const rr = dirs[i] === 'v' ? cur.pos[i] + k : fixed[i];
                        const cc = dirs[i] === 'h' ? cur.pos[i] + k : fixed[i];
                        grid[rr * N + cc] = i;
                    }
                }
                for (let i = 0; i < carsIn.length; i++) {
                    for (const dir of [-1, 1]) {
                        for (let dist = 1; dist < N; dist++) {
                            const edge = dir > 0 ? cur.pos[i] + lens[i] - 1 + dist : cur.pos[i] - dist;
                            if (edge < 0 || edge >= N) break;
                            const rr = dirs[i] === 'v' ? edge : fixed[i];
                            const cc = dirs[i] === 'h' ? edge : fixed[i];
                            if (grid[rr * N + cc] !== -1) break;
                            const np = cur.pos.slice();
                            np[i] = cur.pos[i] + dir * dist;
                            const key = np.join(',');
                            if (!vis.has(key)) { vis.add(key); queue.push({ pos: np, d: cur.d + 1 }); }
                        }
                    }
                }
            }
            return Infinity;
        }

        function placeParkCars(rng, targetCars, heroC) {
            const cars = [{ r: 2, c: heroC, len: 2, dir: 'h', hero: true, col: '#ef4444' }];
            let tries = 0;
            while (cars.length < targetCars && tries++ < 400) {
                const len = rng() < 0.4 ? 3 : 2;
                const dir = rng() < 0.5 ? 'h' : 'v';
                const r = Math.floor(rng() * (dir === 'v' ? 7 - len : 6));
                const c = Math.floor(rng() * (dir === 'h' ? 7 - len : 6));
                let ok = true;
                for (let k = 0; k < len && ok; k++) {
                    const cr = dir === 'v' ? r + k : r;
                    const cc = dir === 'h' ? c + k : c;
                    if (cr === 2 && cc >= heroC) { ok = false; break; }
                    for (const o of cars) {
                        for (let kk = 0; kk < o.len; kk++) {
                            if ((o.dir === 'v' ? o.r + kk : o.r) === cr && (o.dir === 'h' ? o.c + kk : o.c) === cc) { ok = false; break; }
                        }
                        if (!ok) break;
                    }
                }
                if (ok) cars.push({ r, c, len, dir, col: PARK_COLORS[Math.floor(rng() * PARK_COLORS.length)] });
            }
            return cars;
        }

        function scrambleParkCars(cars, rng, targetSteps) {
            const moves = [];
            let lastIdx = -1, lastDir = 0, guard = 0;
            while (moves.length < targetSteps && guard++ < targetSteps * 5) {
                const opts = [];
                for (let i = 1; i < cars.length; i++) {
                    const car = cars[i];
                    for (const dir of [-1, 1]) {
                        const checkR = car.dir === 'v' ? (dir > 0 ? car.r + car.len : car.r - 1) : car.r;
                        const checkC = car.dir === 'h' ? (dir > 0 ? car.c + car.len : car.c - 1) : car.c;
                        if (checkR < 0 || checkR >= N || checkC < 0 || checkC >= N) continue;
                        let free = true;
                        for (let j = 0; j < cars.length && free; j++) {
                            if (j === i) continue;
                            const o = cars[j];
                            for (let k = 0; k < o.len; k++) {
                                if ((o.dir === 'v' ? o.r + k : o.r) === checkR && (o.dir === 'h' ? o.c + k : o.c) === checkC) { free = false; break; }
                            }
                        }
                        if (free) opts.push({ i, dir });
                    }
                }
                let cand = opts;
                if (opts.length > 1) {
                    const f2 = opts.filter(o => !(o.i === lastIdx && o.dir === -lastDir));
                    if (f2.length) cand = f2;
                }
                if (!cand.length) break;
                const pick = cand[Math.floor(rng() * cand.length)];
                const car = cars[pick.i];
                if (car.dir === 'h') car.c += pick.dir; else car.r += pick.dir;
                moves.push({ i: pick.i, dir: pick.dir });
                lastIdx = pick.i; lastDir = pick.dir;
            }
            return moves;
        }

        function parkLaneBlockerCount(cars, heroC) {
            let count = 0;
            for (let i = 1; i < cars.length; i++) {
                const car = cars[i];
                for (let k = 0; k < car.len; k++) {
                    const cr = car.dir === 'v' ? car.r + k : car.r;
                    const cc = car.dir === 'h' ? car.c + k : car.c;
                    if (cr === 2 && cc >= heroC + 2) { count++; break; }
                }
            }
            return count;
        }

        function parkReverseSol(moves, heroC) {
            const sol = [];
            for (let k = moves.length - 1; k >= 0; k--) {
                const m = { i: moves[k].i, dir: -moves[k].dir, d: 1 };
                const tail = sol[sol.length - 1];
                if (tail && tail.i === m.i && tail.dir === m.dir) tail.d++; else sol.push(m);
            }
            sol.push({ i: 0, dir: 1, d: N - (heroC + 2) });
            return sol;
        }

        function genParkingLevel(lv, seen) {
            const rng = mulberry32Park(((lv * 2654435761) >>> 0) ^ 0x9A7E3000);
            const band = lv <= 80 ? 0 : lv <= 180 ? 1 : 2;
            const bandMin = 4; // proven BFS-optimal slide floor for every generated lot (no 1-3 move shortcuts); difficulty rises via car count, lane blockers and scramble length
            const tryBuild = (targetCars, scrambleTarget) => {
                const heroC = Math.floor(rng() * 4);
                const cars = placeParkCars(rng, targetCars, heroC);
                if (cars.length < targetCars - 1) return null;
                const moves = scrambleParkCars(cars, rng, scrambleTarget);
                if (moves.length < scrambleTarget * 0.7) return null;
                if (parkLaneBlockerCount(cars, heroC) < (band === 0 ? 1 : 2)) return null; // higher lots need at least two cars moved out of the hero lane
                const sol = parkReverseSol(moves, heroC);
                if (sol.length < 4) return null;
                if (new Set(sol.map(m => m.i)).size < 3) return null;
                const depth = parkingMinSolSlides(cars, bandMin - 1, 300000);
                if (depth !== null && depth !== Infinity) return null; // shortcut exists below the floor
                const sig = parkingSig(cars);
                if (seen.has(sig)) return null;
                seen.add(sig);
                const lvl = cars.map(c => ({ ...c }));
                lvl._solution = sol;
                return lvl;
            };
            for (let attempt = 0; attempt < 240; attempt++) {
                const targetCars = band === 0 ? 6 + Math.floor(rng() * 3) : band === 1 ? 8 + Math.floor(rng() * 4) : 10 + Math.floor(rng() * 4);
                const scrambleTarget = Math.min(80, Math.round(18 + lv * 0.12 + rng() * 14));
                const lvl = tryBuild(targetCars, scrambleTarget);
                if (lvl) return lvl;
            }
            // Fallback: longer scrambles from lane-clear placements until the depth floor is proven.
            for (let fb = 0; fb < 400; fb++) {
                const fbCars = Math.min(12, Math.max(5, 5 + Math.floor(lv / 60) + Math.floor(rng() * 3)));
                const lvl = tryBuild(fbCars, 30 + Math.floor(rng() * 30));
                if (lvl) return lvl;
            }
            return null;
        }

        const SECRET_HOLD_MS = 20000;
        function progLoadPark(id, def) {
            try {
                if (global.CubeProgress && typeof global.CubeProgress.load === 'function') return global.CubeProgress.load(id, def);
                const v = parseInt(localStorage.getItem('cube_prog_' + id), 10);
                return Number.isFinite(v) && v >= 1 ? v : def;
            } catch (_) { return def; }
        }
        function progSavePark(id, v) {
            try {
                if (global.CubeProgress && typeof global.CubeProgress.save === 'function') global.CubeProgress.save(id, v);
                else localStorage.setItem('cube_prog_' + id, String(v));
            } catch (_) {}
        }

        let active = false, paused = false;
        let score = 0, best = readBestScore(BEST_KEY), level = 1, moves = 0;
        let cars = [], drag = null, hold = null, holdTimer = null;

        function updateHud() {
            setElText('parking-score', score);
            setElText('parking-level', level);
            setElText('parking-moves', moves);
            setElText('parking-best', best);
        }

        function loadLevel(lv) {
            level = lv; moves = 0; drag = null; hold = null;
            progSavePark('parking', level);
            if (level > LEVELS.length) {
                // Endless tail: mint a fresh, never-repeated lot for every level past 300.
                const fresh = genParkingLevel(level, new Set(LEVELS.map(l => parkingSig(l))));
                if (fresh) LEVELS.push(fresh);
            }
            const tpl = LEVELS[(lv - 1) % LEVELS.length];
            cars = tpl.map(c => ({ ...c }));
            updateHud();
            draw();
        }

        // Quiet little secret: keep a finger on the same car, unmoved, for 20 seconds and it
        // quietly drives away. The red hero car never vanishes.
        function serviceSecretHold(nowTs) {
            if (!active || paused || !hold) return false;
            const car = cars[hold.idx];
            if (!car || car.hero) return false;
            if (car.r !== hold.r || car.c !== hold.c) { hold.since = nowTs; hold.r = car.r; hold.c = car.c; return false; }
            if (nowTs - hold.since < SECRET_HOLD_MS) return false;
            cars.splice(hold.idx, 1);
            hold = null; drag = null;
            safeSfx('brick');
            draw();
            return true;
        }

        function isOccupied(r, c, ignoreIdx) {
            if (r < 0 || r >= N || c < 0 || c >= N) return true;
            for (let i = 0; i < cars.length; i++) {
                if (i === ignoreIdx) continue;
                const car = cars[i];
                for (let k = 0; k < car.len; k++) {
                    const cr = car.dir === 'v' ? car.r + k : car.r;
                    const cc = car.dir === 'h' ? car.c + k : car.c;
                    if (cr === r && cc === c) return true;
                }
            }
            return false;
        }

        function trySlideCar(idx, delta) {
            const car = cars[idx];
            if (!car || delta === 0) return false;
            const step = Math.sign(delta);
            let moved = false;
            for (let s = 0; s < Math.abs(delta); s++) {
                const nr = car.dir === 'v' ? car.r + step : car.r;
                const nc = car.dir === 'h' ? car.c + step : car.c;
                // Check leading edge cell
                const checkR = car.dir === 'v' ? (step > 0 ? car.r + car.len : car.r - 1) : nr;
                const checkC = car.dir === 'h' ? (step > 0 ? car.c + car.len : car.c - 1) : nc;
                if (!isOccupied(checkR, checkC, idx)) {
                    car.r = nr; car.c = nc; moved = true;
                } else break;
            }
            if (moved) {
                moves++;
                if (hold && hold.idx === idx) { hold.since = Date.now(); hold.r = car.r; hold.c = car.c; }
                safeSfx('brick');
                // Check win: Hero Red Car reached right edge (c + len === N)!
                if (car.hero && car.c + car.len >= N) {
                    const pts = Math.max(80, 260 - moves * 6);
                    score += pts;
                    best = saveBestScore(BEST_KEY, score, 'parking-best');
                    safeCoins(7, `Parking Jam Level ${level} Clear!`, 'parking', false);
                    safeSfx('fanfare'); safeConfetti(22);
                    loadLevel(level + 1);
                    return true;
                }
                updateHud();
                draw();
            }
            return moved;
        }

        function startParkingGame() {
            safeAudio();
            pauseOthers('parking');
            active = true; paused = false;
            score = 0;
            const pBtn = document.getElementById('btn-parking-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            if (!holdTimer) holdTimer = setInterval(() => serviceSecretHold(Date.now()), 200);
            loadLevel(progLoadPark('parking', 1));
            safeSfx('fanfare');
        }

        function togglePauseParking() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-parking-pause');
            if (paused) {
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ PARKING PAUSED', 'Press P or Resume to clear the lot!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                draw();
            }
        }

        // Seen from a helicopter: the ground is 1:1 with the picture, so a finger finds the right car
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: Math.PI / 2, x: W / 2, y: H / 2 + 30, z: 0, dist: 760, F: 760, cy: H / 2 + 30 }) : null;
        function lot() {
            const c = S.ctx, r = S.dice(5), x0 = OX - 6, y0 = OY - 6, x1 = OX + BOARD + 6, y1 = OY + BOARD + 6; S.sky('#4c9a3f', '#4c9a3f', H); const g = [[], []]; for (let i = 0; i < 900; i++) { const x = r() * W, y = 60 + r() * (H - 60), q = 2 + r() * 4; g[i % 2].push([[x, y, 0], [x + 1.6, y, 0], [x + 1, y - q, 0]]); } S.many(g[0], '#3d8433'); S.many(g[1], '#63b352');
            S.face(S.flat(x1 - 4, OY + 2 * CELL - 6, W + 20, OY + 3 * CELL + 6, 0.2), '#4a4f5a'); S.face(S.flat(x0, y0, x1, y1, 0.3), '#4a4f5a'); for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.14)'; c.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 2, 1.6); } for (let i = 0; i < 9; i++) S.face(S.disc(OX + r() * BOARD, OY + r() * BOARD, 0.4, 8 + r() * 12, 14), 'rgba(15,17,24,0.20)');
            const l = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) l.push(S.flat(OX + i * CELL - 9, OY + j * CELL - 1.6, OX + i * CELL + 9, OY + j * CELL + 1.6, 0.5), S.flat(OX + i * CELL - 1.6, OY + j * CELL - 9, OX + i * CELL + 1.6, OY + j * CELL + 9, 0.5)); S.many(l, 'rgba(255,255,255,0.62)');
            const yy = OY + 2.5 * CELL, a = OX + BOARD - 52; S.many([S.flat(a, yy - 5, a + 24, yy + 5, 0.6), [[a + 24, yy - 13, 0.6], [a + 44, yy, 0.6], [a + 24, yy + 13, 0.6]]], '#ffd84a');
            const kerb = (ax, ay, bx, by) => { const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 30)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, h = Math.abs(bx - ax) > 1; S.box(ax + (bx - ax) * u, ay + (by - ay) * u, 0, h ? (bx - ax) / n / 2 : 5, h ? 5 : (by - ay) / n / 2, 5, i % 2 ? '#e9edf2' : '#d8434a'); } }; kerb(x0 - 5, y0, x1 + 5, y0); kerb(x0 - 5, y1, x1 + 5, y1); kerb(x0, y0, x0, y1); kerb(x1, y0, x1, OY + 2 * CELL - 4); kerb(x1, OY + 3 * CELL + 4, x1, y1);
            for (const [x, y, q] of [[24, 120, 17], [30, 210, 13], [22, 300, 18], [30, 400, 14], [24, 486, 17], [W - 24, 130, 17], [W - 28, 196, 12], [W - 24, 360, 17], [W - 28, 450, 13], [W - 22, 512, 16]]) { S.shadow(x + 7, y + 9, 0.3, q * 1.25, 0.35); for (const [u, v, k, h] of [[0, 0, 1, 12], [-0.6, 0.4, 0.66, 9], [0.6, 0.3, 0.7, 10], [0.1, -0.6, 0.66, 11]]) S.ball(x + u * q, y + v * q, h, q * k, '#3f9b46'); }
        }
        function car3D(car, x, y) {
            const long = car.len > 2, L = car.len * CELL / 2 - 7, w = 22, c = car.col, a = car.dir === 'h' ? 0 : Math.PI / 2 * (car.r > 2 ? -1 : 1), f = S.frame(x, y, 0, a), glass = '#1f3a52', dark = S.lit(c, 0.78); const hx = car.dir === 'h' ? L : w, hy = car.dir === 'h' ? w : L; for (const k of [1, 4]) S.face(S.flat(x - hx + 8 - k, y - hy + 10 - k, x + hx + 8 + k, y + hy + 10 + k, 0.6), 'rgba(8,10,18,0.26)');
            for (const u of long ? [-L * 0.66, -L * 0.36, L * 0.68] : [-L * 0.6, L * 0.6]) for (const v of [-1, 1]) f.put(u, v * (w + 1), 6, 9, 3.4, 6, '#14161c');
            if (long) { // a truck with a big box, or a bus
                if (car.c % 2 === car.r % 2) { f.put(L - 17, 0, 14, 16, w, 10, c).put(L - 13, 0, 28, 10, w - 2, 5, glass).put(L - 20, 0, 34, 9, w - 2, 1.4, c).put(-16, 0, 11, L - 18, w - 3, 3, '#2b3140').put(-18, 0, 30, L - 20, w + 1, 16, '#eef1f5', (n, br, p) => { if (n === 4) { S.many([S.patch(p, 0.04, 0.42, 0.96, 0.58)], S.lit(c, br)); S.many([0.2, 0.4, 0.6, 0.8].map(u => S.patch(p, u, 0, u + 0.008, 1)), 'rgba(40,50,70,0.35)'); } }); }
                else f.put(0, 0, 24, L, w, 18, c, (n, br, p) => { if (n === 4) { S.many([S.patch(p, 0.05, 0.10, 0.95, 0.20), S.patch(p, 0.05, 0.80, 0.95, 0.90)], S.lit('#ffffff', br)); S.many([0.16, 0.46, 0.76].map(u => S.patch(p, u, 0.34, u + 0.12, 0.66)), S.lit(c, 0.62)); } }).put(L - 3, 0, 27, 4, w - 3, 9, glass);
            } else { f.put(0, 0, 13, L, w, 8, c, (n, br, p) => { if (n === 4 && car.hero) S.many([S.patch(p, 0, 0.36, 1, 0.45), S.patch(p, 0, 0.55, 1, 0.64)], '#ffffff'); }).put(-6, 0, 26, 27, w - 3, 5.5, glass).put(-9, 0, 32.5, 17, w - 4, 1.4, car.hero ? c : S.lit(c, 1.06)); for (const v of [-1, 1]) f.put(14, v * (w + 2), 21, 2.4, 3.4, 2, dark); if (car.hero) f.put(-9, 0, 43, 10, 10, 10, '#14161d', S.stickers(S.skin(), 3)); }
            for (const v of [-1, 1]) f.put(L - 1.5, v * 15, 15, 2.4, 4.6, 3, '#fff6b8').put(-L + 1.5, v * 15, 15, 2.2, 4.6, 3, '#ff3b3b'); f.draw();
        }
        function draw(overlayTitle = '', overlaySub = '', accent = '#ef4444') {
            if (S) {
                S.begin(); S.still('lot', lot); const held = (hold && !paused && cars[hold.idx] && !cars[hold.idx].hero) ? hold.idx : -1;
                cars.map((car, i) => ({ car, i, x: OX + (car.c + (car.dir === 'h' ? car.len / 2 : 0.5)) * CELL, y: OY + (car.r + (car.dir === 'v' ? car.len / 2 : 0.5)) * CELL })).sort((a, b) => Math.hypot(b.x - W / 2, b.y - H / 2 - 30) - Math.hypot(a.x - W / 2, a.y - H / 2 - 30)).forEach(({ car, i, x, y }) => car3D(car, x + (i === held ? Math.sin(Date.now() / 45) * 1.6 : 0), y)); S.end();
                ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(OX + BOARD + 8, OY + 2 * CELL - 31, 46, 22, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('EXIT', OX + BOARD + 31, OY + 2 * CELL - 15);
            }
            ctx.fillStyle = 'rgba(12,18,34,0.92)'; ctx.fillRect(0, 0, W, 66); ctx.fillStyle = '#fde047'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`🚗 LOT #${level} • Moves: ${moves}`, 20, 42);
            ctx.fillStyle = '#0369a1'; ctx.beginPath(); ctx.roundRect(W - 140, 21, 120, 36, 10); ctx.fill(); ctx.fillStyle = '#0ea5e9'; ctx.beginPath(); ctx.roundRect(W - 140, 16, 120, 36, 10); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔄 Reset Lot', W - 80, 39);
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
        }

        function renderIdle() {
            loadLevel(progLoadPark('parking', 1));
            draw('🚗 CUBE PARKING JAM!', 'Drag blocking cars along their lanes to free the 🔴 Red Car out the EXIT!', '#ef4444');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startParkingGame(); return; }
            if (paused) { togglePauseParking(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.x > W - 146 && pt.y < 60) { loadLevel(level); safeSfx('brick'); return; }
            const c = Math.floor((pt.x - OX) / CELL);
            const r = Math.floor((pt.y - OY) / CELL);
            for (let i = 0; i < cars.length; i++) {
                const car = cars[i];
                const inH = car.dir === 'h' && r === car.r && c >= car.c && c < car.c + car.len;
                const inV = car.dir === 'v' && c === car.c && r >= car.r && r < car.r + car.len;
                if (inH || inV) { drag = { idx: i, startX: pt.x, startY: pt.y }; hold = { idx: i, since: Date.now(), r: car.r, c: car.c }; break; }
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !drag) return;
            const pt = getCanvasPoint(canvas, e);
            const car = cars[drag.idx];
            if (!car) return;
            if (car.dir === 'h') {
                const dx = pt.x - drag.startX;
                if (Math.abs(dx) >= CELL * 0.55) {
                    if (trySlideCar(drag.idx, Math.sign(dx)) && drag) drag.startX = pt.x;
                }
            } else {
                const dy = pt.y - drag.startY;
                if (Math.abs(dy) >= CELL * 0.55) {
                    if (trySlideCar(drag.idx, Math.sign(dy)) && drag) drag.startY = pt.y;
                }
            }
        });
        global.addEventListener('pointerup', () => { drag = null; hold = null; });
        canvas.addEventListener('pointercancel', () => { drag = null; hold = null; });

        global.startParkingGame = startParkingGame;
        global.togglePauseParking = togglePauseParking;
        if (global.CubeProgress && typeof global.CubeProgress.register === 'function') {
            global.CubeProgress.register('parking', {
                restart() { score = 0; active = true; paused = false; hold = null; loadLevel(1); }
            });
        }
        registerGame('parking', {
            start: startParkingGame, togglePause: togglePauseParking,
            stop() { active = false; paused = false; hold = null; if (holdTimer) { clearInterval(holdTimer); holdTimer = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            getLevels: () => LEVELS,
            serviceSecretHold,
            _testParkingState: () => ({ level, moves, score, cars: cars.map(c => ({ ...c })), hold: hold ? { ...hold } : null }),
            _testLoadLevel: loadLevel,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 52: 🎵 CUBE RHYTHM BEATS (4-LANE SYNTH MUSIC HERO!)
    // Tap the 4 neon lanes (or D / F / J / K) in time with falling musical cubes!
    // =========================================================================
    (function initRhythmGame() {
        const canvas = document.getElementById('canvas-rhythm');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_rhythm_best';
        const HIT_Y = H - 86;
        const LANE_W = 112, OX = (W - LANE_W * 4) / 2;
        const LANE_COLS = ['#ef4444', '#38bdf8', '#22c55e', '#facc15'];
        const LANE_KEYS = ['D', 'F', 'J', 'K'];
        const FREQS = [261.63, 329.63, 392.00, 523.25]; // C4 E4 G4 C5 pentatonic!

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), combo = 0, lives = 8;
        let notes = [], spawnT = 0, beatStep = 0, laneFlash = [0, 0, 0, 0], popups = [];

        function updateHud() {
            setElText('rhythm-score', score);
            setElText('rhythm-combo', `${combo}x`);
            setElText('rhythm-lives', lives > 0 ? '🎵'.repeat(Math.min(5, lives)) : '💀');
            setElText('rhythm-best', best);
        }

        function hitLane(lane) {
            if (!active || paused) return;
            laneFlash[lane] = 0.18;
            let bestIdx = -1, bestDist = 72;
            for (let i = 0; i < notes.length; i++) {
                const n = notes[i];
                if (n.lane !== lane) continue;
                const d = Math.abs(n.y - HIT_Y);
                if (d < bestDist) { bestDist = d; bestIdx = i; }
            }
            if (bestIdx >= 0) {
                notes.splice(bestIdx, 1);
                combo++;
                const mult = Math.min(4, 1 + Math.floor(combo / 10));
                const perfect = bestDist < 26;
                const pts = (perfect ? 50 : 25) * mult;
                score += pts;
                playTone(FREQS[lane] * (combo > 20 ? 1.5 : 1), 0.14, 'triangle', 0.16);
                if (combo > 0 && combo % 15 === 0) safeCoins(3, `${combo}x Rhythm Combo!`, 'rhythm', true);
                popups.push({ x: OX + lane * LANE_W + LANE_W / 2, y: HIT_Y - 24, text: perfect ? `⚡ PERFECT +${pts}` : `✨ GOOD +${pts}`, color: perfect ? '#fde047' : '#4ade80', life: 28 });
            } else {
                combo = 0;
                playTone(130, 0.08, 'sawtooth', 0.08);
            }
            updateHud();
        }

        function startRhythmGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('rhythm');
            active = true; paused = false;
            score = 0; combo = 0; lives = 8; notes = []; spawnT = 0.3; beatStep = 0; popups = [];
            const pBtn = document.getElementById('btn-rhythm-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseRhythm() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-rhythm-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ RHYTHM PAUSED', 'Press P or Resume to drop the beat!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            for (let i = 0; i < 4; i++) laneFlash[i] = Math.max(0, laneFlash[i] - dt);
            spawnT -= dt;
            if (spawnT <= 0) {
                const pattern = [0, 1, 2, 3, 2, 1, 0, 2, 3, 1, 3, 2, 0, 1, 3, 2];
                const lane = (beatStep % 5 === 4) ? Math.floor(Math.random() * 4) : pattern[beatStep % pattern.length];
                notes.push({ lane, y: -24 });
                beatStep++;
                spawnT = Math.max(0.26, 0.56 - Math.min(0.28, score / 8500));
            }
            const noteSpd = 270 + Math.min(180, score / 40);
            for (let i = notes.length - 1; i >= 0; i--) {
                notes[i].y += noteSpd * dt;
                if (notes[i].y > H + 12) {
                    notes.splice(i, 1);
                    combo = 0; lives--;
                    safeSfx('bonk');
                    if (lives <= 0) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        best = saveBestScore(BEST_KEY, score, 'rhythm-best');
                        const bon = Math.floor(score / 70);
                        if (bon > 0) safeCoins(bon, 'Cube Rhythm Beats!', 'rhythm', false);
                        safeSfx('crash');
                        updateHud();
                        draw('🎵 TRACK COMPLETE!', `Final Score: ${score} • Best: ${best}`, '#38bdf8');
                        return;
                    }
                }
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 34 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'rhythm-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#38bdf8') {
            const real3D = look3D('rhythm', ctx, { ox: OX, lane: LANE_W, hit: HIT_Y, cols: LANE_COLS, keys: LANE_KEYS, flash: laneFlash, notes });
            if (!real3D) {
            ctx.fillStyle = '#090d1f'; ctx.fillRect(0, 0, W, H);
            for (let i = 0; i < 4; i++) {
                const lx = OX + i * LANE_W;
                ctx.fillStyle = laneFlash[i] > 0 ? 'rgba(255,255,255,0.16)' : (i % 2 === 0 ? 'rgba(30,41,59,0.7)' : 'rgba(15,23,42,0.7)');
                ctx.fillRect(lx, 0, LANE_W - 4, H);
                // Hit receptor pad
                ctx.fillStyle = laneFlash[i] > 0 ? LANE_COLS[i] : 'rgba(15,23,42,0.92)';
                ctx.strokeStyle = LANE_COLS[i]; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.roundRect(lx + 10, HIT_Y - 22, LANE_W - 24, 44, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '900 18px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(LANE_KEYS[i], lx + (LANE_W - 4) / 2, HIT_Y + 6);
            }

            // Falling musical cube tiles
            for (const n of notes) {
                const cx = OX + n.lane * LANE_W + (LANE_W - 4) / 2;
                ctx.fillStyle = LANE_COLS[n.lane]; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(cx - 38, n.y - 16, 76, 32, 10); ctx.fill(); ctx.stroke();
            }

            }
            if (combo >= 5) {
                ctx.fillStyle = '#fde047'; ctx.font = '900 24px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                edge3D(real3D, ctx, `🔥 ${combo} COMBO (x${Math.min(4, 1 + Math.floor(combo / 10))})`, W / 2, 46);
                ctx.fillText(`🔥 ${combo} COMBO (x${Math.min(4, 1 + Math.floor(combo / 10))})`, W / 2, 46);
            }
            ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) { edge3D(real3D, ctx, pp.text, pp.x, pp.y); ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y); }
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
            notes = []; updateHud();
            draw('🎵 CUBE RHYTHM BEATS!', 'Tap the 4 neon pads or press D / F / J / K when cube notes hit the line!', '#38bdf8');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startRhythmGame(); return; }
            if (paused) { togglePauseRhythm(); return; }
            const pt = getCanvasPoint(canvas, e);
            const lane = Math.max(0, Math.min(3, Math.floor((pt.x - OX) / LANE_W)));
            hitLane(lane);
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('rhythm') || isTypingTarget(e)) return;
            const k = e.key.toLowerCase();
            if (k === 'd' || e.key === 'ArrowLeft') { e.preventDefault(); if (!active) startRhythmGame(); else if (!e.repeat) hitLane(0); }
            else if (k === 'f' || e.key === 'ArrowDown') { e.preventDefault(); if (!e.repeat) hitLane(1); }
            else if (k === 'j' || e.key === 'ArrowUp') { e.preventDefault(); if (!e.repeat) hitLane(2); }
            else if (k === 'k' || e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat) hitLane(3); }
            else if (e.key === ' ' && !active) { e.preventDefault(); startRhythmGame(); }
        });

        global.startRhythmGame = startRhythmGame;
        global.togglePauseRhythm = togglePauseRhythm;
        registerGame('rhythm', {
            start: startRhythmGame, togglePause: togglePauseRhythm,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 53: 🚀 CUBE ASTEROIDS (360° ZERO-G SPACE SHOOTER!)
    // Pilot a 360° wrap-around thruster ship & split giant Cube Asteroids!
    // =========================================================================
    (function initAsteroidsGame() {
        const canvas = document.getElementById('canvas-asteroids');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_asteroids_best';

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1, lives = 3;
        let ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, invuln: 2 };
        let rocks = [], bullets = [], sparks = [], fireCd = 0;
        let ptrAim = null, keys = { l: false, r: false, u: false, fire: false };

        function updateHud() {
            setElText('asteroids-score', score);
            setElText('asteroids-wave', wave);
            setElText('asteroids-lives', lives > 0 ? '🚀'.repeat(lives) : '💀');
            setElText('asteroids-best', best);
        }

        function spawnRock(x, y, sz) {
            const a = Math.random() * Math.PI * 2;
            const spd = (4 - sz) * 42 + 45 + wave * 8;
            rocks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, sz, r: sz === 3 ? 34 : (sz === 2 ? 22 : 13), rot: Math.random() * 6, vr: (Math.random() - 0.5) * 2.5 });
        }

        function spawnWave() {
            rocks = [];
            const cnt = Math.min(9, 3 + wave);
            for (let i = 0; i < cnt; i++) {
                let x = Math.random() * W, y = Math.random() * H;
                if (Math.hypot(x - ship.x, y - ship.y) < 130) x = (x + W / 2) % W;
                spawnRock(x, y, 3);
            }
        }

        function shoot() {
            if (!active || paused || fireCd > 0) return;
            fireCd = 0.16;
            bullets.push({ x: ship.x + Math.cos(ship.a) * 18, y: ship.y + Math.sin(ship.a) * 18, vx: Math.cos(ship.a) * 480 + ship.vx * 0.3, vy: Math.sin(ship.a) * 480 + ship.vy * 0.3, life: 1.05 });
            safeSfx('laser');
        }

        function startAsteroidsGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('asteroids');
            active = true; paused = false;
            score = 0; wave = 1; lives = 3;
            ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, invuln: 2.0 };
            bullets = []; sparks = []; ptrAim = null;
            spawnWave();
            const pBtn = document.getElementById('btn-asteroids-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseAsteroids() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-asteroids-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ ASTEROIDS PAUSED', 'Press P or Resume to blast rocks!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function wrap(o) {
            if (o.x < 0) o.x += W; else if (o.x > W) o.x -= W;
            if (o.y < 0) o.y += H; else if (o.y > H) o.y -= H;
        }

        function update(dt) {
            if (fireCd > 0) fireCd = Math.max(0, fireCd - dt);
            if (ship.invuln > 0) ship.invuln = Math.max(0, ship.invuln - dt);

            if (ptrAim) {
                const dx = ptrAim.x - ship.x, dy = ptrAim.y - ship.y;
                ship.a = Math.atan2(dy, dx);
                if (Math.hypot(dx, dy) > 48) { ship.vx += Math.cos(ship.a) * 280 * dt; ship.vy += Math.sin(ship.a) * 280 * dt; }
                shoot();
            } else {
                if (keys.l) ship.a -= 3.9 * dt;
                if (keys.r) ship.a += 3.9 * dt;
                if (keys.u) { ship.vx += Math.cos(ship.a) * 320 * dt; ship.vy += Math.sin(ship.a) * 320 * dt; }
                if (keys.fire) shoot();
            }
            ship.vx *= Math.pow(0.985, dt * 60); ship.vy *= Math.pow(0.985, dt * 60);
            ship.x += ship.vx * dt; ship.y += ship.vy * dt; wrap(ship);

            for (let i = bullets.length - 1; i >= 0; i--) {
                const b = bullets[i];
                b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; wrap(b);
                if (b.life <= 0) { bullets.splice(i, 1); continue; }
                for (let j = rocks.length - 1; j >= 0; j--) {
                    const r = rocks[j];
                    if (Math.hypot(b.x - r.x, b.y - r.y) < r.r + 5) {
                        bullets.splice(i, 1);
                        rocks.splice(j, 1);
                        score += (4 - r.sz) * 35;
                        safeSfx('explosion');
                        for (let k = 0; k < 8; k++) sparks.push({ x: r.x, y: r.y, vx: (Math.random() - 0.5) * 180, vy: (Math.random() - 0.5) * 180, life: 0.35 });
                        if (r.sz > 1) { spawnRock(r.x, r.y, r.sz - 1); spawnRock(r.x, r.y, r.sz - 1); }
                        break;
                    }
                }
            }

            for (const r of rocks) {
                r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; wrap(r);
                if (ship.invuln <= 0 && Math.hypot(ship.x - r.x, ship.y - r.y) < r.r + 12) {
                    lives--; ship.invuln = 2.2; ship.x = W / 2; ship.y = H / 2; ship.vx = 0; ship.vy = 0;
                    safeSfx('explosion');
                    if (lives <= 0) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        best = saveBestScore(BEST_KEY, score, 'asteroids-best');
                        const bon = Math.floor(score / 65);
                        if (bon > 0) safeCoins(bon, 'Cube Asteroids!', 'asteroids', false);
                        safeSfx('crash');
                        updateHud();
                        draw('🚀 SHIP DESTROYED!', `Reached Wave ${wave} • Score: ${score}`, '#f87171');
                        return;
                    }
                }
            }

            if (rocks.length === 0) {
                wave++; score += 150;
                safeCoins(5, `Asteroids Wave ${wave - 1} Clear!`, 'asteroids', true);
                safeSfx('fanfare');
                spawnWave();
            }
            for (let i = sparks.length - 1; i >= 0; i--) {
                sparks[i].x += sparks[i].vx * dt; sparks[i].y += sparks[i].vy * dt; sparks[i].life -= dt;
                if (sparks[i].life <= 0) sparks.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'asteroids-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#38bdf8') {
            const real3D = look3D('asteroids', ctx, { ship, rocks, bullets, sparks, live: active, push: active && (keys.u || Boolean(ptrAim)), skin: skin3D() });
            if (!real3D) {
            ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            for (let i = 0; i < 40; i++) ctx.fillRect((i * 197) % W, (i * 131) % H, 2, 2);

            for (const r of rocks) {
                drawMiniCubie(ctx, r.x, r.y, r.r * 1.75, {
                    body: '#334155', stickers: ['#64748b', '#94a3b8', '#475569', '#cbd5e1'],
                    stroke: '#38bdf8', rot: r.rot, face: false, model: 'rock'
                });
            }
            ctx.fillStyle = '#fde047';
            for (const b of bullets) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); }
            for (const sp of sparks) { ctx.fillStyle = '#fb923c'; ctx.fillRect(sp.x - 2, sp.y - 2, 4, 4); }

            // Zero-G Ship (uses equipped Cube Skin!)
            if (ship.invuln <= 0 || Math.floor(ship.invuln * 12) % 2 === 0) {
                const astSk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.a);
                if (global.CubeProps?.draw(ctx, 'fighter', 0, 0, 52, { colors: astSk ? [astSk.primary, astSk.secondary] : ['#e8edf6', '#2f8cff'], angle: Math.PI / 2 })) { ctx.restore(); if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
                ctx.fillStyle = astSk ? astSk.primary : '#38bdf8'; ctx.strokeStyle = astSk ? astSk.border : '#ffffff'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-14, -12); ctx.lineTo(-8, 0); ctx.lineTo(-14, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
                if (astSk && global.CubeSkin) {
                    global.CubeSkin.drawCube2D(ctx, -2, 0, 12, { grid: 2, radius: 2, lineWidth: 1.2 });
                }
                ctx.restore();
            }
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
            ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, a: -Math.PI / 2, invuln: 0 }; spawnWave(); updateHud();
            draw('🚀 CUBE ASTEROIDS!', 'A/D Rotate • W Thrust • Space Shoot (or drag/hold screen to fly & autofire!)', '#38bdf8');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startAsteroidsGame(); return; }
            if (paused) { togglePauseAsteroids(); return; }
            ptrAim = getCanvasPoint(canvas, e);
        });
        canvas.addEventListener('pointermove', (e) => { if (active && !paused && (e.buttons > 0 || e.pointerType === 'touch')) ptrAim = getCanvasPoint(canvas, e); });
        canvas.addEventListener('pointerup', () => { ptrAim = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('asteroids') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.l = true; ptrAim = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.r = true; ptrAim = null; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.u = true; ptrAim = null; }
            if (e.key === ' ') { e.preventDefault(); if (!active) startAsteroidsGame(); else keys.fire = true; }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === ' ') keys.fire = false;
        });

        global.startAsteroidsGame = startAsteroidsGame;
        global.togglePauseAsteroids = togglePauseAsteroids;
        registerGame('asteroids', {
            start: startAsteroidsGame, togglePause: togglePauseAsteroids,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 54: 🕳️ CUBE HOLE.IO (SWALLOW THE BLOCKY CITY IN 60s!)
    // Grow your black hole by swallowing cones -> cars -> trees -> skyscrapers!
    // The SUPER TOWER (its top is in the clouds) needs the highest size that is possible: SIZE 200 with 7 seconds left. After that the hole gets as big as the whole town.
    // =========================================================================
    (function initHoleioGame() {
        const canvas = document.getElementById('canvas-holeio');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const WORLD = 1400;
        const BEST_KEY = 'cube_holeio_best';
        // The things of the city: [models], half width of the model, where it stands (1 = middle to edge), height for the simple shape
        const CITY = {
            cone: { models: ['trafficcone', 'hydrant'], half: 0.80, base: -1, h: 16 }, bush: { models: ['bushes', 'bushes', 'parkbench'], half: 0.86, base: -0.96, h: 22 },
            car: { models: ['citycarside', 'taxi'], half: 1.04, base: -0.55, h: 26 }, tree: { models: ['toptree', 'toppine'], half: 0.66, base: -1.05, h: 56 },
            house: { models: ['townhouse', 'cornershop'], half: 0.70, base: -0.80, h: 64 }, tower: { models: ['glasstower', 'bricktower'], half: 0.52, base: -1, h: 150 },
            mega: { models: ['supertower'], half: 0.5, base: 0, h: 2926 }
        };
        const PAINT = {
            car: [['#d92b35'], ['#2f6fe0'], ['#f3f5fa'], ['#1f8f5a'], ['#23262e'], ['#f08a24']], taxi: [['#ffc21e']], townhouse: [['#f0d9a8', '#a8412f'], ['#b9d4e6', '#4a5a70'], ['#e8c6b4', '#6d3b2c'], ['#cfe3c4', '#3f6b52']],
            cornershop: [['#c9674b', '#d0312d'], ['#d9c7a2', '#1f7a4d'], ['#7f93ab', '#e08a1e']], glasstower: [['#2f6f9f'], ['#2b7a78'], ['#4a5b8c'], ['#7a5a3a']], bricktower: [['#9c4a35'], ['#b98a5a'], ['#7c5a50']]
        };
        const ROAD = 220, GROUND = 0.8, EDGE = 200; // a street every 220 steps; the ground picture has 0.8 points for each step and 200 steps of country around
        // 🏙️ the SUPER TOWER: only the biggest hole can swallow it. Then the hole grows until it is as wide as the town (its picture comes from tools/make-super-tower.mjs)
        const MEGA = { need: 200, at: 53, r: 70, pts: 2000, time: 10, wait: 5.7, floors: 500, spots: [[990, 990], [330, 990], [990, 330], [330, 330]] };
        let towerPic = null;
        const towerReady = () => { if (!towerPic && typeof Image === 'function') { towerPic = new Image(); towerPic.src = 'super-tower.png?v=2'; } return Boolean(towerPic && towerPic.complete && towerPic.naturalWidth); };
        // ⭐ the highest size that is possible at this moment. Who eats all the time has SIZE 200 at second 53: 7 seconds are left for the super tower
        const most = () => 22 + (MEGA.need - 22) * Math.min(1, (60 - timeLeft) / MEGA.at), BELLY = 3, MEAL = 0.75, HELP = 0.7; // more than BELLY does not fit in; a small hole gets more from its food
        const canEat = (p) => (p.need ? hole.r >= p.need : p.r < hole.r * 0.92);
        const zoomFor = (r) => (r <= 125 ? 1 - Math.max(0, r - 22) * 0.0022 : 0.773 * Math.pow(125 / r, 0.443)); // a bigger hole sees more of the town
        // 🎥 The camera. It is over the hole. But at the start (RIDE seconds), on the start page and when the super tower falls, it goes far up: then you see how the tower goes up into the clouds (far = 1). Nobody can see its top
        const FAR = 0.33, RIDE = 2.4, soft = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
        const far = () => (!active ? (giant ? 0 : 1) : giant ? soft(giant.t / 0.8) * (1 - soft((giant.t - 3.5) / 2)) : 1 - soft((ride - 1.3) / 1.1));
        const eye = () => { const k = far(), z = zoomFor(hole.r), t = k > 0 && !giant ? props.find((p) => p.need) : null; return { k, z: z * Math.pow(FAR / z, k), x: t ? hole.x + (t.x - hole.x) * k : hole.x, y: t ? hole.y + (t.y - hole.y) * k : hole.y, side: active || giant ? 0.5 : 0.945 }; };
        const near = () => (canvas.clientWidth > 0 ? Math.max(1, Math.min(1.75, 640 / canvas.clientWidth)) : 1); // bigger words on a small screen

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), timeLeft = 60, eaten = 0;
        let hole = { x: WORLD / 2, y: WORLD / 2, r: 22 };
        let meal = 22, build = 0, second = 0, giant = null, ride = RIDE, shake = 0, told = false, lastSound = -1, props = [], popups = [], falling = [], dust = [], ground = null, missed = false, idleTries = 0, clock = 0, keys = { l: false, r: false, u: false, d: false };
        // 🕹️ the round stick of Gobblox Escape: it comes to your finger, wherever you put it
        const noStick = () => ({ x: 0, y: 0, held: false, show() {}, drop() {}, takes: () => false, down() {} }), stage = canvas.parentElement || canvas;
        const stick = (moveStick || noStick)({ box: stage, canvas, live: () => active && !paused, mouse: true });

        function getHoleCam(e) {
            const C3 = global.Cube3D;
            if (!C3) return null;
            const z = e.z;
            return C3.makeTiltedCam(W, H, {
                cx: e.x, cy: e.y, halfH: H * 0.5 / z,
                screenCx: W * e.side, screenCy: H * (0.55 + 0.35 * e.k), depthBase: 2.8, tiltStrength: 0.6,
                scaleX: 0.9 * z, tiltY: 0.72 * z, heightScale: 0.95 * z
            });
        }

        function is3D() {
            return Boolean(global.Cube3D && global.Cube3D.isEnabled('holeio'));
        }

        function updateHud() {
            setElText('holeio-score', score);
            setElText('holeio-size', Math.round(hole.r));
            setElText('holeio-time', `${Math.ceil(Math.max(0, timeLeft))}s`);
            setElText('holeio-best', best);
        }

        const KINDS = [
            { kind: 'cone', r: 8, pts: 10, grow: 0.45, col: '#f97316', n: 55 },
            { kind: 'bush', r: 14, pts: 22, grow: 0.7, col: '#22c55e', n: 40 },
            { kind: 'car', r: 20, pts: 45, grow: 1.05, col: '#38bdf8', n: 32 },
            { kind: 'tree', r: 26, pts: 70, grow: 1.35, col: '#15803d', n: 26 },
            { kind: 'house', r: 36, pts: 130, grow: 1.9, col: '#facc15', n: 18 },
            { kind: 'tower', r: 50, pts: 260, grow: 2.6, col: '#a855f7', n: 10 }
        ];
        const pick = (list) => list[Math.floor(Math.random() * list.length)], rnd = (a, b) => a + Math.random() * (b - a);
        // One more thing for the town: cars and cones on the streets, the rest on the blocks. free = so far away from the hole. fresh = it is new: cars drive in at the end of a street
        function putThing(d, tries, free, fresh) {
            const lanes = Math.floor(WORLD / ROAD), it = { ...d, model: pick(CITY[d.kind].models), flip: Math.random() < 0.5, wob: Math.random() * 6 }; let ok = false;
            for (let t = 0; t < tries && !ok; t++) {
                const road = Math.floor(rnd(1, lanes + 1)) * ROAD; let along = rnd(30, WORLD - 30);
                if (d.kind === 'car') { it.lane = Math.random() < 0.5 ? 'x' : 'y'; it.way = Math.random() < 0.5 ? 1 : -1; if (fresh) along = it.way > 0 ? 20 : WORLD - 20; if (it.lane === 'x') { it.x = along; it.y = road + it.way * 12; } else { it.y = along; it.x = road - it.way * 12; } }
                else if (d.kind === 'cone') { const side = (Math.random() < 0.5 ? -1 : 1) * rnd(19, 33); if (Math.random() < 0.5) { it.x = along; it.y = road + side; } else { it.y = along; it.x = road + side; } }
                else { const cell = () => Math.floor(rnd(0, lanes)) * ROAD + ROAD / 2, room = Math.max(4, ROAD / 2 - 30 - d.r); it.x = cell() + rnd(-room, room); it.y = cell() + rnd(-room, room); }
                const gap = d.kind === 'cone' ? 0.9 : 1.08;
                ok = Math.hypot(it.x - hole.x, it.y - hole.y) >= d.r + free && props.every((o) => Math.hypot(o.x - it.x, o.y - it.y) > (o.r + d.r) * gap);
            }
            if (!ok) return null; // no free place
            if (it.lane === 'y') it.model = it.way > 0 ? 'citycar' : 'citycarback';
            it.colors = pick(PAINT[it.model] || (it.model.startsWith('citycar') ? PAINT.car : [undefined]));
            if (fresh && !it.lane) it.up = 0; // it grows out of the ground
            props.push(it); return it;
        }

        function seedCity() {
            const [mx, my] = active ? pick(MEGA.spots) : MEGA.spots[0]; props = [{ kind: 'mega', model: CITY.mega.models[0], r: MEGA.r, need: MEGA.need, pts: MEGA.pts, grow: 0, col: '#2f6f9f', x: mx, y: my, wob: 0 }];
            for (const d of [...KINDS].reverse()) for (let i = 0; i < d.n; i++) putThing(d, 60, 40); // big things first, so that everything finds a free place
            falling = []; dust = [];
        }

        // 🏗️ The town never stops to build as long as the super tower stands: so there is always something to eat. What is missing most comes first
        function rebuild(dt) {
            if ((build += dt) < 0.25 / (1 + hole.r / 130)) return; // a bigger hole eats faster, so they build faster
            build = 0; let next = null, low = 0.6;
            for (const d of KINDS) { const part = props.filter((p) => p.kind === d.kind).length / d.n; if (part < low && (d.r >= hole.r * 0.12 || part < low * 0.5)) { low = part; next = d; } }
            const it = next && putThing(next, 12, hole.r + 130, true);
            if (it && !it.lane) for (let k = 0; k < 4; k++) { const a = Math.random() * 6.283; dust.push({ x: it.x, y: it.y, vx: Math.cos(a) * it.r * 1.4, vy: Math.sin(a) * it.r, r: it.r * 0.3 + 3, t: 0 }); }
        }

        function startHoleioGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('holeio');
            active = true; paused = false;
            score = 0; eaten = 0; timeLeft = 60;
            hole = { x: WORLD / 2, y: WORLD / 2, r: 22 };
            popups = []; giant = null; meal = 22; build = second = 0; ride = 0; shake = 0; told = false; lastSound = -1; stick.show(true); stick.drop();
            setElText('holeio-status', `🏙️ Never stop eating! With 7 seconds left you can be SIZE ${MEGA.need}: only then the SUPER TOWER fits into your hole!`);
            seedCity();
            const pBtn = document.getElementById('btn-holeio-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseHoleio() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-holeio-pause');
            stick.show(!paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ HOLE.IO PAUSED', 'Press P or Resume to swallow more city!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        // the time is over, or (won) nothing is left of the town
        function finish(won) {
            active = false; stick.show(false);
            if (raf) cancelAnimationFrame(raf);
            const rest = won ? Math.round(timeLeft * 50) : 0; score += rest;
            best = saveBestScore(BEST_KEY, score, 'holeio-best');
            const bon = Math.floor(score / 110);
            if (bon > 0) safeCoins(bon, won ? 'You ate the whole town!' : 'Cube Hole.io!', 'holeio', false);
            safeSfx('fanfare'); safeConfetti(won ? 90 : 22);
            updateHud(); setElText('holeio-status', won ? '👑 The whole town is in your hole!' : giant ? '🕳️ So close! Only a few things were left.' : `🏙️ Next time: eat all the time, be SIZE ${MEGA.need}, then the super tower!`);
            if (won) draw('👑 YOU ATE THE WHOLE TOWN!', `${eaten} things and the super tower • ${timeLeft.toFixed(1)} seconds left: +${rest} points • Score: ${score}`, '#fde047');
            else draw('🕳️ CITY SWALLOWED!', `Ate ${eaten} blocks • Final Size: ${Math.round(hole.r)} • Score: ${score}`, '#a855f7');
        }

        // how much of the super tower is under the ground (0..1): first it shakes, then it goes down faster and faster
        const sunk = () => (giant ? Math.pow(Math.max(0, Math.min(1, (giant.t - 0.7) / 2.8)), 1.8) : 0);
        function swallowTower() {
            giant = { t: 0, from: hole.r }; timeLeft += MEGA.time; shake = 1; safeSfx('explosion'); safeConfetti(36);
            popups = []; popups.push({ x: hole.x, y: hole.y - hole.r, text: `🏙️ +${MEGA.pts} • ⏱️ +${MEGA.time}s`, color: '#fde047', life: 120, big: 1.5 });
            for (let k = 0; k < 34; k++) { const a = Math.random() * 6.283, q = 50 + Math.random() * 40; dust.push({ x: hole.x + Math.cos(a) * q, y: hole.y + Math.sin(a) * q, vx: Math.cos(a) * 90, vy: Math.sin(a) * 70, r: 16 + Math.random() * 14, t: 0 }); }
            setElText('holeio-status', `🏙️ All ${MEGA.floors} floors go down into your hole! Then you are as big as the town: swallow everything that is left!`);
        }

        function update(dt) {
            if (ride >= RIDE && (!giant || giant.t > MEGA.wait)) timeLeft -= dt; // the clock waits while you see the super tower, and while it falls and the hole grows
            if (timeLeft <= 0) { finish(false); return; }
            if (!giant && timeLeft <= 7 && Math.ceil(timeLeft) !== second) { second = Math.ceil(timeLeft); safeSfx('tick'); } // the last seconds
            let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            let iy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
            if (ix !== 0 || iy !== 0) {
                const m = Math.hypot(ix, iy); ix /= m; iy /= m;
            } else if (Math.hypot(stick.x, stick.y) > 0.12) { ix = stick.x; iy = stick.y; } // a small pull is slow, a big pull is fast
            const spd = 230 + hole.r * 0.8;
            if (ride < RIDE) ride += dt * (ix || iy ? 6 : 1); // who moves does not want to look any longer
            if (giant) {
                const last = sunk(); giant.t += dt; const k = soft((giant.t - 3.5) / 2), now = sunk(); hole.r = giant.from + (WORLD / 2 - giant.from) * k; if (k > 0 && k < 1 || now > last) shake = Math.max(shake, k ? 0.45 : 0.3);
                if (now > last) { // floor after floor goes down
                    if (Math.floor(now * 24) > Math.floor(last * 24)) safeSfx(now > 0.97 ? 'explosion' : 'brick');
                    const a = Math.random() * 6.283; dust.push({ x: hole.x + Math.cos(a) * hole.r * 0.9, y: hole.y + Math.sin(a) * hole.r * 0.9, vx: Math.cos(a) * 130, vy: Math.sin(a) * 110, r: 22 + Math.random() * 26, t: 0 });
                }
            }
            if (!giant) { const want = Math.min(meal, most()); hole.r = want - hole.r > 9 * dt ? hole.r + 9 * dt : Math.max(hole.r, want); rebuild(dt); }
            shake = Math.max(0, shake - dt * 1.3);
            const edge = Math.min(hole.r, WORLD / 4);
            hole.x = Math.max(edge, Math.min(WORLD - edge, hole.x + ix * spd * dt));
            hole.y = Math.max(edge, Math.min(WORLD - edge, hole.y + iy * spd * dt));

            clock += dt;
            for (const p of props) { // the traffic drives; at the end of the street it comes back on the other side
                if (p.up < 1) p.up = Math.min(1, p.up + dt * 1.6);
                if (!p.lane) continue;
                p[p.lane] += p.way * 36 * dt; if (p[p.lane] > WORLD - 20) p[p.lane] = 20; else if (p[p.lane] < 20) p[p.lane] = WORLD - 20;
            }
            for (let i = falling.length - 1; i >= 0; i--) if ((falling[i].t += dt * falling[i].rate) >= 1) falling.splice(i, 1);
            for (let i = dust.length - 1; i >= 0; i--) { const u = dust[i]; u.x += u.vx * dt; u.y += u.vy * dt; if ((u.t += dt * 1.8) >= 1) dust.splice(i, 1); }
            for (let i = props.length - 1; i >= 0; i--) {
                const p = props[i];
                if (canEat(p) && Math.hypot(p.x - hole.x, p.y - hole.y) < hole.r * (p.need ? 0.75 : 1)) {
                    props.splice(i, 1);
                    falling.push({ p, dx: p.x - hole.x, dy: p.y - hole.y, t: 0, spin: Math.random() < 0.5 ? -1 : 1, rate: p.need ? 1 / 3.6 : 1.9 });
                    for (let k = 0; k < (giant ? 2 : Math.min(9, 2 + p.r / 6)); k++) { const a = Math.random() * 6.283; dust.push({ x: p.x, y: p.y, vx: Math.cos(a) * p.r * 1.6, vy: Math.sin(a) * p.r * 1.2, r: p.r * 0.35 + 3, t: 0 }); }
                    eaten++;
                    score += p.pts;
                    if (p.need) { swallowTower(); continue; }
                    if (!giant) { const top = most(); meal = Math.min(top + BELLY, meal + p.grow * MEAL * (1 + HELP * Math.max(0, Math.min(1, (top - meal) / 40)))); }
                    if (!giant || clock - lastSound > 0.08) { lastSound = clock; safeSfx(p.pts >= 130 ? 'score' : 'brick'); }
                    if (p.pts >= 130 && !giant) popups.push({ x: hole.x, y: hole.y - hole.r, text: `+${p.pts} 🏙️`, color: '#fde047', life: 34 });
                }
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 30 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (!told && !giant && hole.r >= MEGA.need) { told = true; safeSfx('upgrade'); setElText('holeio-status', `😋 SIZE ${MEGA.need}! Quick, swallow the SUPER TOWER!`); }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'holeio-best');
            updateHud();
            if (!props.length && !falling.length) finish(true);
        }

        // The ground, painted one time: asphalt with lines and cracks, pavements, lawns, parks and squares
        function paintGround() {
            const n = Math.round((WORLD + EDGE * 2) * GROUND), c = document.createElement('canvas'); c.width = c.height = n;
            const g = c.getContext && c.getContext('2d'); if (!g || typeof g.createRadialGradient !== 'function') return null;
            let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
            const speck = (x, y, w, h, count, cols, big = 2) => { for (let k = 0; k < count; k++) { g.fillStyle = cols[k % cols.length]; const q = rnd(0.7, big); g.fillRect(x + rnd(0, w), y + rnd(0, h), q, q); } };
            g.scale(GROUND, GROUND); g.translate(EDGE, EDGE);
            g.fillStyle = '#5d8a45'; g.fillRect(-EDGE, -EDGE, WORLD + EDGE * 2, WORLD + EDGE * 2); speck(-EDGE, -EDGE, WORLD + EDGE * 2, WORLD + EDGE * 2, 9000, ['#6d9c50', '#4f7a3b', '#7aa85a'], 3.4);
            g.fillStyle = '#4a4d55'; g.fillRect(-24, -24, WORLD + 24, WORLD + 24); speck(-24, -24, WORLD + 24, WORLD + 24, 26000, ['#565a63', '#40434a', '#5f636c', '#383b42'], 2.2);
            for (const [x, y, w, h] of [[636, -EDGE, 48, EDGE], [636, WORLD, 48, EDGE], [-EDGE, 636, EDGE, 48], [WORLD, 636, EDGE, 48]]) { g.fillStyle = '#cfc9b8'; g.fillRect(x - (w < h ? 4 : 0), y - (h < w ? 4 : 0), w + (w < h ? 8 : 0), h + (h < w ? 8 : 0)); g.fillStyle = '#4a4d55'; g.fillRect(x, y, w, h); speck(x, y, w, h, 700, ['#565a63', '#40434a', '#5f636c'], 2.2); g.fillStyle = '#e9b930'; for (let d = 6; d < EDGE; d += 22) if (w < h) g.fillRect(x + 22.8, y + d, 2.4, 13); else g.fillRect(x + d, y + 22.8, 13, 2.4); } // the roads out of the town
            for (let k = 0; k < 90; k++) { g.strokeStyle = 'rgba(28,30,35,0.55)'; g.lineWidth = rnd(0.6, 1.3); g.beginPath(); let x = rnd(0, WORLD), y = rnd(0, WORLD); g.moveTo(x, y); for (let q = 0; q < 6; q++) g.lineTo(x += rnd(-13, 13), y += rnd(-13, 13)); g.stroke(); }
            for (let by = 0; by * ROAD < WORLD; by++) for (let bx = 0; bx * ROAD < WORLD; bx++) {
                const x = bx * ROAD + 24, y = by * ROAD + 24, w = Math.min(ROAD - 48, WORLD - x), h = Math.min(ROAD - 48, WORLD - y), kind = (bx * 7 + by * 5 + bx * by) % 5; if (w < 20 || h < 20) continue;
                g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 1, y + 2, w + 2, h + 2); g.fillStyle = '#dcd8cd'; g.fillRect(x, y, w, h); g.fillStyle = '#b9b5aa'; g.fillRect(x + 2.5, y + 2.5, w - 5, h - 5); speck(x + 3, y + 3, w - 6, h - 6, 260, ['#c6c2b7', '#aaa69b'], 2);
                g.strokeStyle = 'rgba(110,106,96,0.55)'; g.lineWidth = 0.8; g.beginPath(); for (let q = 12; q < w; q += 12) { g.moveTo(x + q, y + 2); g.lineTo(x + q, y + h - 2); } for (let q = 12; q < h; q += 12) { g.moveTo(x + 2, y + q); g.lineTo(x + w - 2, y + q); } g.stroke();
                const ix = x + 15, iy = y + 15, iw = w - 30, ih = h - 30; if (iw < 20 || ih < 20) continue;
                if (kind === 3) { // a square with a pattern of stones
                    for (let q = 0; q * 11 < ih; q++) for (let p = 0; p * 11 < iw; p++) { g.fillStyle = (p + q) & 1 ? '#c98f6b' : '#d8a885'; g.fillRect(ix + p * 11, iy + q * 11, 10.2, 10.2); }
                } else { // lawn, mown in stripes
                    g.fillStyle = '#5f9a44'; g.fillRect(ix, iy, iw, ih); for (let q = 0; q * 18 < iw; q += 2) { g.fillStyle = 'rgba(150,205,100,0.20)'; g.fillRect(ix + q * 18, iy, Math.min(18, iw - q * 18), ih); }
                    speck(ix, iy, iw, ih, 900, ['#76b356', '#4c8136', '#88c263', '#558d3d'], 2.4); speck(ix, iy, iw, ih, 26, ['#ffffff', '#ffe873', '#ff9ec4'], 2.6);
                    if (kind === 1) { g.strokeStyle = '#d9c39a'; g.lineWidth = 11; g.beginPath(); g.moveTo(ix, iy + ih); g.bezierCurveTo(ix + iw * 0.3, iy + ih * 0.4, ix + iw * 0.7, iy + ih * 0.8, ix + iw, iy); g.stroke(); }
                    if (kind === 4) { const px = ix + iw * 0.5, py = iy + ih * 0.5; g.fillStyle = '#cdbf9c'; g.beginPath(); g.ellipse(px, py, 37, 28, 0, 0, 6.2832); g.fill(); const wt = g.createRadialGradient(px, py, 2, px, py, 34); wt.addColorStop(0, '#2f7fae'); wt.addColorStop(1, '#6fc0dd'); g.fillStyle = wt; g.beginPath(); g.ellipse(px, py, 32, 23, 0, 0, 6.2832); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 1.2; for (const q of [9, 17]) { g.beginPath(); g.ellipse(px - 4, py - 2, q, q * 0.65, 0, 0.4, 3.4); g.stroke(); } }
                }
            }
            for (let r = 0; r * ROAD < WORLD; r++) for (let q = 0; q * ROAD < WORLD; q++) {
                const a = r * ROAD, b = q * ROAD + 38, len = Math.min(ROAD - 76, WORLD - b); if (len < 10) continue;
                g.fillStyle = '#e9b930'; for (let d = 0; d < len; d += 22) { g.fillRect(a - 1.2, b + d, 2.4, 13); g.fillRect(b + d, a - 1.2, 13, 2.4); }
                g.fillStyle = 'rgba(240,240,236,0.88)'; for (let k = -20; k < 20; k += 8) { g.fillRect(a + k, b - 11, 4.6, 9); g.fillRect(a + k, b + len + 1, 4.6, 9); g.fillRect(b - 11, a + k, 9, 4.6); g.fillRect(b + len + 1, a + k, 9, 4.6); } // zebra crossings
                if ((r + q) % 2) { g.fillStyle = '#2f3238'; g.beginPath(); g.arc(a + 11, b + len * 0.4, 5.4, 0, 6.2832); g.fill(); g.strokeStyle = '#6a6e77'; g.lineWidth = 0.9; g.stroke(); g.beginPath(); g.moveTo(a + 7, b + len * 0.4); g.lineTo(a + 15, b + len * 0.4); g.stroke(); }
            }
            return c;
        }

        // the land around the town, as you see it from a plane: fields with bent edges, woods, lakes, farms, a river, and two roads that go on to the horizon
        const LAND = ['#8aa35c', '#aaa866', '#6f9352', '#bfae70', '#7d9c5a', '#9a8b60', '#94ad62', '#c9bb80'], WOOD = ['#2f5a2c', '#3a6b33', '#47793b'], STEP = (WORLD + EDGE * 2 + 20) / 6, FIRST = -EDGE - 10;
        const chance = (i, j, k) => { let h = Math.imul(i + 512, 374761393) ^ Math.imul(j + 512, 668265263) ^ Math.imul(k + 7, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
        const riverAt = (x) => -760 + 210 * Math.sin(x / 830) + 90 * Math.sin(x / 310 + 1), riverWide = (x) => 58 + 16 * Math.sin(x / 270);
        let land = null, landKey = ''; // while the camera stands still the land stays the same picture
        function drawCountry(at, cam3, view) {
            const key = [cam3.x, cam3.y, cam3.z, cam3.side, cam3.k, view].join(); if (key !== landKey) { landKey = key; land = null; paintCountry(ctx, at, cam3); return; }
            if (!land) { const c = document.createElement('canvas'), g = c.getContext && c.getContext('2d'); if (!g || typeof ctx.createRadialGradient !== 'function') { paintCountry(ctx, at, cam3); return; } c.width = W + 24; c.height = H + 24; g.translate(12, 12); paintCountry(g, at, cam3); land = c; }
            ctx.drawImage(land, -12, -12);
        }
        function paintCountry(g, at, cam3) {
            g.fillStyle = 'rgba(112,146,84,0.955)'; g.fillRect(-12, -12, W + 24, H + 24); g.fillRect(-12, -12, W + 24, H + 24);
            const j0 = Math.floor((cam3.y - FIRST) / STEP), deep = Math.ceil(2.1 / cam3.z);
            const span = (y) => { const s = Math.max(0.01, at(cam3.x, y).s); return [Math.floor((cam3.x - W * cam3.side / s - FIRST) / STEP) - 1, Math.ceil((cam3.x + W * (1 - cam3.side) / s - FIRST) / STEP) + 1]; };
            const corner = (i, j) => { const town = i >= 0 && i <= 6 && j >= 0 && j <= 6, m = town ? 0 : STEP * 0.42; return at(FIRST + i * STEP + (chance(i, j, 1) - 0.5) * m, FIRST + j * STEP + (chance(i, j, 2) - 0.5) * m); }; // the fields share their corners
            const quad = (a, b, c, d) => { g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.lineTo(d.x, d.y); g.closePath(); }, mid = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }), inside = (a, b, c, d, u, v) => mid(mid(a, b, u), mid(d, c, u), v);
            g.lineJoin = 'round';
            for (let j = j0 - Math.ceil(deep * 1.25); j <= j0 + Math.min(deep, 8); j++) {
                const [i0, i1] = span(FIRST + (j + 1) * STEP); let l = null;
                for (let i = i0; i <= i1; i++) {
                    if (i >= 0 && i < 6 && j >= 0 && j < 6) { l = null; continue; } // here is the town
                    const a = l ? l[0] : corner(i, j), d = l ? l[1] : corner(i, j + 1), b = corner(i + 1, j), c = corner(i + 1, j + 1); l = [b, c]; if (Math.max(c.y, d.y) < -10 || Math.min(a.y, b.y) > H + 10 || Math.max(b.x, c.x) < -10 || Math.min(a.x, d.x) > W + 10) continue;
                    const kind = chance(i, j, 3), tone = LAND[Math.floor(chance(i, j, 4) * LAND.length)], size = STEP * a.s; g.globalAlpha = 0.95;
                    if (kind < 0.27) { // a wood
                        g.fillStyle = WOOD[0]; quad(a, b, c, d); g.fill(); if (size < 9) continue; const n = size > 60 ? 26 : size > 24 ? 12 : 6; for (let k = 0; k < n; k++) { const p = inside(a, b, c, d, 0.08 + 0.84 * chance(i, j, 10 + k), 0.08 + 0.84 * chance(i, j, 50 + k)), r = size * (n > 20 ? 0.075 : 0.12); g.fillStyle = WOOD[1 + k % 2]; g.beginPath(); g.ellipse(p.x, p.y - r * 0.4, r, r * 0.8, 0, 0, 6.2832); g.fill(); } continue;
                    }
                    g.fillStyle = tone; quad(a, b, c, d); g.fill(); g.strokeStyle = 'rgba(58,88,44,0.75)'; g.lineWidth = Math.max(0.5, 7 * a.s); g.stroke(); if (size < 14) continue;
                    if (kind < 0.62) { // two or three crops side by side
                        const cut = 0.3 + 0.4 * chance(i, j, 5), up = chance(i, j, 6) < 0.5, e1 = up ? mid(a, b, cut) : mid(a, d, cut), e2 = up ? mid(d, c, cut) : mid(b, c, cut); g.fillStyle = LAND[Math.floor(chance(i, j, 7) * LAND.length)]; if (up) quad(e1, b, c, e2); else quad(e1, e2, c, d); g.fill(); g.stroke();
                        if (size > 40) { g.strokeStyle = kind < 0.45 ? 'rgba(96,78,40,0.22)' : 'rgba(228,240,180,0.18)'; g.lineWidth = Math.max(0.8, 5 * a.s); g.beginPath(); for (let k = 1; k < 9; k++) { const p = up ? mid(a, b, k / 9) : mid(a, d, k / 9), q = up ? mid(d, c, k / 9) : mid(b, c, k / 9); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); } g.stroke(); }
                    } else if (kind < 0.69) { const p = inside(a, b, c, d, 0.5, 0.5); g.fillStyle = '#d6cfa4'; g.beginPath(); g.ellipse(p.x, p.y, size * 0.33, size * 0.21, 0.2, 0, 6.2832); g.fill(); g.fillStyle = '#4c93b8'; g.beginPath(); g.ellipse(p.x, p.y, size * 0.3, size * 0.185, 0.2, 0, 6.2832); g.fill(); } // a lake
                    else if (kind < 0.80) for (let k = 0; k < 3; k++) { const p = inside(a, b, c, d, 0.25 + 0.22 * k, 0.4 + 0.2 * chance(i, j, 20 + k)), w = size * 0.085; g.fillStyle = '#efe8d8'; g.fillRect(p.x - w, p.y - w * 0.9, w * 2, w * 1.1); g.fillStyle = k === 1 ? '#7a4a34' : '#b0503c'; g.beginPath(); g.moveTo(p.x - w * 1.25, p.y - w * 0.8); g.lineTo(p.x, p.y - w * 1.9); g.lineTo(p.x + w * 1.25, p.y - w * 0.8); g.closePath(); g.fill(); } // a farm
                }
            }
            g.globalAlpha = 0.95;
            // a long strip on the ground: the river and the roads. f(t) = middle, w(t) = half width
            const strip = (from, to, n, f, w, col) => { const l = [], r = []; for (let k = 0; k <= n; k++) { const t = from + (to - from) * k / n, [x, y, nx, ny] = f(t), h = w(t), p = at(x + nx * h, y + ny * h), q = at(x - nx * h, y - ny * h); l.push(p); r.push(q); } g.fillStyle = col; g.beginPath(); l.forEach((p, k) => (k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); r.reverse().forEach((p) => g.lineTo(p.x, p.y)); g.closePath(); g.fill(); };
            const [r0, r1] = span(-760), x0 = FIRST + (r0 - 1) * STEP, x1 = FIRST + (r1 + 1) * STEP, n = Math.min(90, Math.ceil((x1 - x0) / 90)); if (at(cam3.x, -560).y > -10) { strip(x0, x1, n, (t) => [t, riverAt(t), 0, 1], (t) => riverWide(t) + 13, '#c9c295'); strip(x0, x1, n, (t) => [t, riverAt(t), 0, 1], riverWide, '#4a90b6'); strip(x0, x1, n, (t) => [t, riverAt(t) - 12, 0, 1], (t) => riverWide(t) * 0.35, '#6aa9c9'); }
            const last = FIRST + (j0 - Math.ceil(deep * 1.25)) * STEP, near2 = Math.min(cam3.y + deep * STEP, cam3.y + 2400), [e0, e1] = span(660), wide = [[28, '#cfc9b8'], [24, '#565a62']];
            for (const [w, col] of wide) { if (last < -EDGE) strip(last, -EDGE + 4, 5, (t) => [660, t, 1, 0], () => w, col); if (near2 > WORLD + EDGE) strip(WORLD + EDGE - 4, near2, 4, (t) => [660, t, 1, 0], () => w, col); strip(FIRST + e0 * STEP, -EDGE + 4, 4, (t) => [t, 660, 0, 1], () => w, col); strip(WORLD + EDGE - 4, FIRST + e1 * STEP, 4, (t) => [t, 660, 0, 1], () => w, col); }
            g.globalAlpha = 1;
        }

        let towerAt = null, towerTop = -999; // where the super tower and its top are on the picture
        const glowRing = (q, R) => { ctx.strokeStyle = 'rgba(255,226,92,0.75)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(q.x, q.y, Math.max(6, R * 1.06), Math.max(4, R * 0.95 * q.k), 0, 0, 6.2832); ctx.stroke(); }; // you can eat it
        // One painter for both views. at(x, y) = place on the screen and size of one step
        function drawWorld(cam3, cam) {
            const flat = cam3.z, at = cam ? (x, y) => { const q = cam.project(x, y, 0); return { x: q.x, y: q.y, s: q.sx, k: q.sy / q.sx }; } : (x, y) => ({ x: (x - cam3.x) * flat + W * cam3.side, y: (y - cam3.y) * flat + H * (0.5 + 0.41 * cam3.k), s: flat, k: 1 });
            // the foot of the super tower. When it is below the picture, the tower goes on straight down: so it never gets wider than at the edge
            const foot = (p) => { const q = at(p.x, p.y); if (!cam || q.y < H) return q; const edge = cam.unproject(W / 2, H).y, b = at(p.x, edge); return { x: b.x, y: H + (p.y - edge) * b.s * b.k, s: b.s, k: b.k }; };
            drawCountry(at, cam3, cam ? 3 : 2);
            if (!ground) ground = paintGround() || 'none';
            const gx = (x) => (x + EDGE) * GROUND;
            if (ground === 'none') { ctx.fillStyle = '#4a4d55'; ctx.fillRect(0, 0, W, H); }
            else if (!cam) { const a = at(-EDGE, -EDGE); ctx.drawImage(ground, a.x, a.y, (WORLD + EDGE * 2) * flat, (WORLD + EDGE * 2) * flat); }
            else for (let y = 0; y < H; y += 3) { // the ground lies flat: one thin strip after the other
                const l = cam.unproject(0, y + 1.5), r = cam.unproject(W, y + 1.5), n = ground.width, sy = gx(l.y); if (sy < 0 || sy > n - 2) continue;
                const a = gx(l.x), b = gx(r.x), k = W / (b - a), from = Math.max(0, a), to = Math.min(n, b); if (to > from) ctx.drawImage(ground, from, sy, to - from, Math.min(n - sy, 3 / k + 0.6), (from - a) * k, y, (to - from) * k, 3.6);
            }
            missed = false; towerAt = null; towerTop = -999;
            const seen = [], C = (p) => CITY[p.kind];
            for (const p of props) { const q = p.need ? foot(p) : at(p.x, p.y); if (q.x > -170 && q.x < W + 170 && q.y > -60 && q.y < H + (p.need ? CITY.mega.h * q.s : 230)) seen.push({ p, q }); }
            const mega = props.find((p) => p.need); if (mega) towerShade(mega, at);
            // shadows first: the sun stands in the upper left
            for (const { p, q } of seen) {
                if (p.need) continue;
                const R = p.r * q.s, long = C(p).h * q.s * 0.55; ctx.fillStyle = 'rgba(12,18,30,0.30)'; ctx.beginPath();
                if (p.kind === 'tower' || p.kind === 'house') { const a = R * 0.86, b = a * q.k; ctx.moveTo(q.x - a, q.y + b); ctx.lineTo(q.x + a, q.y + b); ctx.lineTo(q.x + a + long, q.y + b * 0.4 + long * 0.22); ctx.lineTo(q.x + a + long, q.y - b + long * 0.22); ctx.lineTo(q.x + a, q.y - b); ctx.closePath(); } else ctx.ellipse(q.x + long * 0.42, q.y + long * 0.10, R * 0.72 + long * 0.35, R * 0.52 * q.k + 1, 0.12, 0, 6.2832);
                ctx.fill();
                if (canEat(p) && cam3.k < 0.5) glowRing(q, R);
            }
            if (mega && canEat(mega) && cam3.k < 0.5) { const q = foot(mega); glowRing(q, mega.r * q.s); }
            // a round hole seen from the side: the near half is a little bigger than the far half
            const H0 = at(hole.x, hole.y), lean = cam ? hole.r * cam.tiltStrength / (cam.halfH * cam.depthBase) : 0, less = 1 - lean * lean, rx = hole.r * H0.s / Math.sqrt(less), ry = hole.r * H0.s * H0.k / less; H0.y += ry * lean; seen.push({ hole: true, q: { x: H0.x, y: H0.y - ry } });
            seen.sort((a, b) => a.q.y - b.q.y);
            const show = (p, x, y, s, angle, small) => {
                if (p.need) { towerAt = x; drawTower(x, y, s, angle); return; }
                if (p.up < 1) small *= 0.15 + 0.85 * soft(p.up);
                const c = C(p), size = 2 * p.r * s * small / c.half, up = c.base * 0.697 * size / 2;
                ctx.save(); ctx.translate(x, y); if (angle) ctx.rotate(angle);
                const ok = Boolean(global.CubeProps && global.CubeProps.draw(ctx, p.model, 0, up, size, { colors: p.colors, flip: p.lane === 'x' ? p.way < 0 : p.lane ? false : p.flip && p.kind !== 'house' && p.kind !== 'tower' }));
                if (!ok) { missed = true; const a = p.r * s * small, h = c.h * s * small * 0.8; ctx.fillStyle = p.col; ctx.beginPath(); ctx.roundRect(-a, -h, a * 2, h + a * 0.4, 5); ctx.fill(); }
                ctx.restore();
            };
            for (const e of seen) {
                if (e.hole) { drawHole(H0, rx, ry, show, at); continue; }
                const d = Math.hypot(e.p.x - hole.x, e.p.y - hole.y), rocks = d < hole.r + e.p.r * 0.7 ? Math.sin(clock * 17 + e.p.wob) * (e.p.need ? 0.006 : 0.045) : 0; // too big, but it shakes at the edge
                if (e.p.need) { // so high that it stands before everything behind it: near the hole you look through it
                    const front = e.q.y > H0.y + ry * 0.3, dx = Math.abs(e.q.x - H0.x) - rx - 46 * e.q.s, a = front ? 0.32 + 0.66 * soft(dx / 120) : 1; ctx.globalAlpha = a + (1 - a) * cam3.k;
                    towerLife(e.q, false, cam3.k, H0); show(e.p, e.q.x, e.q.y + (rocks ? 2 : 0), e.q.s, rocks, 1); towerLife(e.q, true, cam3.k, H0); ctx.globalAlpha = 1; continue;
                }
                const hides = e.p.r > 24 && e.q.y > H0.y && Math.abs(e.q.x - H0.x) < e.p.r * e.q.s + rx * 0.5 && e.q.y - C(e.p).h * 1.15 * e.q.s < H0.y + ry * 0.6; // it stands before the hole
                if (hides) ctx.globalAlpha = 0.45;
                show(e.p, e.q.x, e.q.y + (rocks ? 2 : 0), e.q.s, rocks, 1); ctx.globalAlpha = 1;
            }
            for (const u of dust) { const q = at(u.x, u.y); ctx.fillStyle = `rgba(196,182,158,${(0.42 * (1 - u.t)).toFixed(3)})`; ctx.beginPath(); ctx.arc(q.x, q.y - u.t * 14, u.r * q.s * (0.6 + u.t), 0, 6.2832); ctx.fill(); }
            if (cam && flat < 0.75) { const air = ctx.createLinearGradient(0, 0, 0, H * 0.42), a = Math.min(0.5, (0.75 - flat) * 1.3); air.addColorStop(0, `rgba(196,220,240,${a.toFixed(3)})`); air.addColorStop(1, 'rgba(196,220,240,0)'); ctx.fillStyle = air; ctx.fillRect(-12, -12, W + 24, H * 0.42 + 12); } // the air far away is pale
            if (mega && cam3.k < 0.02) drawSign(foot(mega));
            if (cam3.k > 0) { drawSky(cam3); drawFloors(cam3.k); }
            ctx.textAlign = 'center'; ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(10,14,24,0.8)';
            for (const pp of popups) { const q = at(pp.x, giant ? hole.y : pp.y); q.x = Math.max(120, Math.min(W - 120, q.x)); q.y = Math.max(130, q.y); ctx.font = `900 ${Math.round(16 * near() * (pp.big || 1))}px Outfit, sans-serif`; ctx.strokeText(pp.text, q.x, q.y - 34); ctx.fillStyle = pp.color; ctx.fillText(pp.text, q.x, q.y - 34); }
        }

        // the picture has 160 points for one step of the model (= two times the radius); the middle of its ground floor is at (120, 3360). Only the part that you see is painted
        const PIC = { w: 240, h: 3456, x: 120, y: 3360 }, RISE = 0.6967; // one step up in the model is 0.6967 steps up on the screen
        function drawTower(x, y, s, angle) {
            const k = MEGA.r * s / 80; towerTop = y - PIC.y * k;
            ctx.save(); ctx.translate(x, y); if (angle) ctx.rotate(angle);
            if (towerReady()) {
                const from = Math.max(0, Math.floor((-20 - y) / k + PIC.y)), to = Math.min(PIC.h, Math.ceil((H + 20 - y) / k + PIC.y));
                if (k < 0.5) ctx.imageSmoothingQuality = 'high';
                if (to > from) ctx.drawImage(towerPic, 0, from, PIC.w, to - from, -PIC.x * k, (from - PIC.y) * k, PIC.w * k, (to - from) * k);
            } else { // until the picture is here
                missed = true; ctx.fillStyle = '#8b8f98'; ctx.beginPath(); ctx.ellipse(0, 0, 80 * k, 53 * k, 0, 0, 6.2832); ctx.fill();
                ctx.fillStyle = '#2f6f9f'; ctx.beginPath(); ctx.moveTo(-64 * k, 0); ctx.lineTo(-20 * k, -2900 * k); ctx.lineTo(20 * k, -2900 * k); ctx.lineTo(64 * k, 0); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#ffe39a'; for (let j = 0; j < 40; j++) for (let i = 0; i < 4; i++) if ((i * 7 + j * 5) % 3) { const m = 1 - j / 62; ctx.fillRect((-34 + i * 19) * m * k, (-90 - j * 68) * k, 11 * m * k, 18 * k); }
                ctx.fillStyle = '#ffc83a'; ctx.fillRect(-26 * k, -2960 * k, 52 * k, 60 * k); ctx.fillStyle = '#b8c2d1'; ctx.fillRect(-3 * k, -PIC.y * k, 6 * k, 400 * k);
            }
            if (Math.sin(clock * 4) > 0) for (const h of [30, 28.65, 27.35]) { const v = -h * RISE * 160 * k, m = Math.max(k, 0.2); ctx.fillStyle = 'rgba(255,60,50,0.28)'; ctx.beginPath(); ctx.arc(0, v, 20 * m, 0, 6.2832); ctx.fill(); ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(0, v, 8 * m, 0, 6.2832); ctx.fill(); } // the red lights for the planes
            ctx.restore();
        }

        // The shadow of the super tower lies over the whole town and goes on over the land: its end is far away
        function towerShade(p, at) {
            const LONG = 5200, dir = [1, 0.3], side = [-0.287, 0.958], spot = (f, w) => at(p.x + dir[0] * LONG * f + side[0] * w, p.y + dir[1] * LONG * f + side[1] * w), SHAPE = [[0, 64], [0.012, 64], [0.013, 54], [0.12, 50], [0.24, 41], [0.37, 38], [0.49, 33], [0.6, 28], [0.71, 25], [0.87, 17], [0.89, 20], [0.9, 5], [1, 2]];
            for (const [m, a] of [[1.12, 0.13], [0.86, 0.19]]) {
                ctx.fillStyle = `rgba(12,18,30,${a})`; ctx.beginPath(); SHAPE.forEach(([f, w], i) => { const q = spot(f, w * m); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }); for (const [f, w] of [...SHAPE].reverse()) { const q = spot(f, -w * m); ctx.lineTo(q.x, q.y); }
                for (const [f, w] of [[0.234, 87], [0.708, 50]]) for (let i = 0; i <= 14; i++) { const t = i / 14 * 6.2832, q = at(p.x + dir[0] * LONG * f + Math.cos(t) * w * m, p.y + dir[1] * LONG * f + Math.sin(t) * w * m); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }
                ctx.fill();
            }
        }

        // What lives at the super tower: glass lifts, clouds and a helicopter. front: is it before the tower or behind it? The top is always in thick clouds (HEAD)
        const HEAD = [[22.6, -1.3, 1.9], [23.3, 1.1, 2.1], [24, -0.5, 2.5], [24.8, 0.7, 2.6], [25.6, -0.7, 2.7], [26.4, 0.5, 2.7], [27.2, -0.4, 2.6], [28, 0.5, 2.5], [28.8, -0.4, 2.3], [29.6, 0.3, 2.1], [30.4, -0.1, 1.9], [31, 0.2, 1.5]];
        let cloudPic = null; const CLOUDS = [[8.7, -1.3, 1], [11.9, 1.5, 0], [15.6, -0.9, 0], [18.4, 1.1, 1], [21.9, -1.4, 1], [25.3, 0.9, 0]];
        function cloud() {
            if (cloudPic) return cloudPic === 'none' ? null : cloudPic; cloudPic = 'none'; const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext && c.getContext('2d'); if (!g || typeof g.createRadialGradient !== 'function') return null;
            for (const [x, y, r, a] of [[60, 72, 38, 0.9], [102, 56, 48, 1], [152, 52, 46, 1], [198, 70, 36, 0.9], [128, 78, 40, 1]]) { const q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a * 0.85})`); q.addColorStop(0.55, `rgba(250,252,255,${a * 0.5})`); q.addColorStop(1, 'rgba(240,246,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
            cloudPic = c; return c;
        }
        function towerLife(q, front, k, H0) {
            const u = MEGA.r * 2 * q.s, up = (h) => q.y - h * RISE * u, seen = (y) => y > -90 && y < H + 90, own = ctx.globalAlpha, c = cloud();
            if (front) for (let i = 0; i < 4; i++) { const t = (clock * (0.028 + i * 0.006) + i * 0.27) % 2, h = 0.6 + 25.2 * (t < 1 ? t : 2 - t), y = up(h), w = Math.max(1.6, u * 0.045); if (!seen(y) || h > 10.5 && h < 11.3) continue; ctx.fillStyle = '#fff3b8'; ctx.fillRect(q.x + (i % 2 ? 0.30 : -0.30) * u * (0.42 - 0.011 * h) - w / 2, y, w, w * 1.5); } // the lifts
            CLOUDS.forEach(([h, x, way], i) => {
                if (Boolean(way) !== front || !c) return; const y = up(h), w = u * (2.1 + (i % 3) * 0.35), cx = q.x + (x + Math.sin(clock * 0.16 + i * 2.1) * 0.9) * u; if (!seen(y)) return;
                const close = Math.max(Math.abs(cx - H0.x) - w * 0.5, Math.abs(y - H0.y) - w * 0.2); ctx.globalAlpha = own * (k > 0.5 ? 0.9 : 0.62 * soft((close - 20) / 110)); ctx.drawImage(c, cx - w / 2, y - w * 0.22, w, w * 0.44); ctx.globalAlpha = own;
            });
            if (c && front) HEAD.forEach(([h, x, wide], i) => { const y = up(h), w = u * wide * (0.3 + 0.7 * soft((H0.y - y) / (u * 3))), cx = q.x + (x + Math.sin(clock * 0.5 + i * 1.7) * 0.12) * u; if (y < -w || y > H + w) return; ctx.globalAlpha = own; for (let k = 0; k < 3; k++) ctx.drawImage(c, cx - w / 2 + (k - 1) * w * 0.18, y - w * 0.24 + (k & 1) * w * 0.05, w, w * 0.48); });
            const a = clock * 0.55, y = up(17.2) + Math.sin(a) * 1.5 * RISE * u; if (Math.sin(a) > 0 === front && seen(y) && global.CubeProps) global.CubeProps.draw(ctx, 'heli', q.x + Math.cos(a) * 1.5 * u, y, Math.max(13, u * 0.6), { flip: Math.sin(a) > 0 });
        }

        // Big words while the camera is far away: how high the tower is, and how many floors are already in the hole
        function drawFloors(k) {
            if (!active) return; const down = Math.round(sunk() * MEGA.floors), big = near(); ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(10,14,24,0.85)'; ctx.translate(W * 0.74, H * 0.42); ctx.scale(big, big);
            const say = (t, y, size, col) => { ctx.font = `900 ${size}px Outfit, sans-serif`; ctx.lineWidth = size / 5; ctx.strokeText(t, 0, y); ctx.fillStyle = col; ctx.fillText(t, 0, y); };
            if (giant) { say(String(down), 0, 62, '#fde047'); say(`OF ${MEGA.floors} FLOORS`, 44, 20, '#ffffff'); say('ARE IN YOUR HOLE!', 68, 16, '#e9d5ff'); } else { say('SUPER TOWER', -40, 26, '#ffffff'); say(String(MEGA.floors), 8, 62, '#fde047'); say('FLOORS HIGH!', 52, 22, '#ffffff'); say('THE TOP IS IN THE CLOUDS', 78, 15, '#dbeafe'); }
            ctx.restore();
        }

        // The clouds at the upper edge while the camera is far away: the super tower goes up into them and out of sight
        function drawSky(cam3) {
            const c = cloud(), k = cam3.k; if (!c) return; ctx.save();
            const air = ctx.createLinearGradient(0, -12, 0, 96); air.addColorStop(0, `rgba(226,238,249,${(0.96 * k).toFixed(3)})`); air.addColorStop(1, 'rgba(226,238,249,0)'); ctx.fillStyle = air; ctx.fillRect(-12, -12, W + 24, 108);
            for (let i = 0; i < 9; i++) { const w = 210 + (i * 37) % 90, x = ((i * 0.137 + clock * (0.004 + (i % 3) * 0.0016)) % 1.25 - 0.125) * W, y = 2 + (i * 29) % 34; ctx.globalAlpha = k * 0.95; ctx.drawImage(c, x - w / 2, y - w * 0.22, w, w * 0.44); }
            const q = towerAt; if (q) for (let i = 0; i < 4; i++) { const w = 150 + i * 26; ctx.globalAlpha = k; ctx.drawImage(c, q - w / 2 + Math.sin(clock * 0.4 + i * 2) * 9 + (i - 1.5) * 16, 4 + (i * 17) % 30 - w * 0.2, w, w * 0.44); } // the thickest clouds are where the tower is
            ctx.restore();
        }

        // The sign on the super tower: the size that you need
        function drawSign(q) {
            if (!(q.x > -20 && q.x < W + 20 && q.y > 60 && q.y < H + 30)) return;
            const ready = hole.r >= MEGA.need, big = near() * (ready ? 1 + 0.06 * Math.sin(clock * 7) : 1);
            ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeStyle = ready ? '#86efac' : '#fde047'; ctx.lineWidth = 2.5;
            const x = Math.max(70 * big, Math.min(W - 70 * big, q.x)), high = x < 20 + 245 * near() + 64 * big ? 16 + 62 * near() + 22 * big : 34 * big; // not under the box at the upper left
            ctx.translate(x, Math.max(high, Math.min(H - 34, q.y - 220 * q.s))); ctx.scale(big, big);
            ctx.fillStyle = ready ? 'rgba(21,128,61,0.95)' : 'rgba(15,23,42,0.88)'; ctx.beginPath(); ctx.roundRect(-62, -17, 124, 34, 11); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 17px Outfit, sans-serif'; ctx.fillText(ready ? '😋 EAT ME!' : `🔒 SIZE ${MEGA.need}`, 0, 1);
            ctx.restore();
        }

        // A deep pit: broken asphalt, gravel and layers of earth on the far wall, black in the depth
        function drawHole(q, rx, ry, show, at) {
            const oval = (x, y, a, b, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, a, b, 0, 0, 6.2832); ctx.fill(); };
            ctx.fillStyle = 'rgba(20,20,26,0.55)'; ctx.beginPath(); const parts = rx > 90 ? 160 : 40, crack = Math.min(1, 60 / rx); for (let k = 0; k <= parts; k++) { const a = k / parts * 6.2832, j = 1 + crack * (0.07 + 0.045 * Math.sin(k * 2.3) + 0.03 * Math.sin(k * 5.1)), x = q.x + Math.cos(a) * rx * j, y = q.y + Math.sin(a) * ry * j; if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.fill();
            ctx.save(); ctx.beginPath(); ctx.ellipse(q.x, q.y, rx, ry, 0, 0, 6.2832); ctx.clip();
            oval(q.x, q.y, rx, ry, '#7b7e86'); ['#4a4c53', '#94836a', '#8a6038', '#6d4727', '#4c301c', '#2e1c12', '#160d0a', '#040306'].forEach((col, k) => oval(q.x + Math.sin(k * 2) * rx * 0.012, q.y + ry * (0.05 + k * 0.095), rx * (1 - k * 0.012), ry * (1 - k * 0.012), col));
            ctx.strokeStyle = 'rgba(168,110,255,0.42)'; ctx.lineWidth = Math.max(1.4, rx * 0.035); for (let k = 0; k < 3; k++) { const a = clock * 2.2 + k * 2.09; ctx.beginPath(); ctx.ellipse(q.x, q.y + ry * 0.62, rx * (0.72 - k * 0.17), ry * (0.42 - k * 0.09), 0, a, a + 1.5); ctx.stroke(); }
            ctx.restore();
            // what you ate tumbles down: visible above the near edge only
            if (falling.length) {
                ctx.save(); ctx.beginPath(); ctx.ellipse(q.x, q.y, rx, ry, 0, 0, Math.PI); ctx.lineTo(q.x - rx - 900, q.y); ctx.lineTo(q.x - rx - 900, q.y - 900); ctx.lineTo(q.x + rx + 900, q.y - 900); ctx.lineTo(q.x + rx + 900, q.y); ctx.closePath(); ctx.clip();
                for (const f of falling) {
                    if (f.p.need) { const m = 1 - Math.min(1, f.t * 4), v = q.y + f.dy * q.s * q.k * m + sunk() * (CITY.mega.h * q.s * 1.03 + 40), h = q.x + f.dx * q.s * m; ctx.globalAlpha = 1; towerLife({ x: h, y: v, s: q.s }, false, 1, q); show(f.p, h, v, q.s, Math.sin(clock * 31) * 0.006, 1); towerLife({ x: h, y: v, s: q.s }, true, 1, q); continue; } // the super tower goes straight down
                    if (giant) { const w = at(f.p.x, f.p.y); ctx.globalAlpha = 1 - f.t * f.t * 0.6; show(f.p, w.x, w.y + f.t * f.t * 170, w.s, f.spin * f.t * 0.75, 1 - f.t * 0.35); continue; }
                    const m = 1 - Math.min(1, f.t * 1.5), deep = f.t * f.t * (ry * 2.2 + CITY[f.p.kind].h * q.s * 1.6); ctx.globalAlpha = 1 - f.t * f.t * 0.6; show(f.p, q.x + f.dx * q.s * m, q.y + f.dy * q.s * q.k * m + deep, q.s, f.spin * f.t * 0.75, 1 - f.t * 0.35); }
                ctx.restore();
            }
            ctx.strokeStyle = '#c9a4ff'; ctx.lineWidth = Math.max(2, rx * 0.045); ctx.beginPath(); ctx.ellipse(q.x, q.y, rx, ry, 0, 0, Math.PI); ctx.stroke(); ctx.strokeStyle = 'rgba(201,164,255,0.45)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, rx, ry, 0, Math.PI, Math.PI * 2); ctx.stroke();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#a855f7') {
            ctx.save(); if (shake > 0) ctx.translate(Math.sin(clock * 61) * 7 * shake, Math.cos(clock * 47) * 6 * shake);
            const cam3 = eye(); drawWorld(cam3, is3D() ? getHoleCam(cam3) : null); ctx.restore();

            const ready = hole.r >= MEGA.need, bar = (r) => Math.max(0.04, Math.min(1, (r - 22) / (MEGA.need - 22))), part = bar(hole.r), top = active && !giant ? most() : 0, best2 = top > 0 && hole.r > top - 2.5;
            ctx.save(); ctx.translate(14, 12); ctx.scale(near(), near()); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
            ctx.fillStyle = 'rgba(15,23,42,0.84)'; ctx.beginPath(); ctx.roundRect(0, 0, 245, 62, 10); ctx.fill();
            ctx.fillStyle = '#fde047'; ctx.font = '900 15px Outfit, sans-serif';
            if (!giant && timeLeft < 7.2 && Math.sin(clock * 12) > 0) ctx.fillStyle = '#ff8a7a';
            ctx.fillText(`🕳️ SIZE ${Math.round(hole.r)} • ⏱️ ${Math.max(0, timeLeft).toFixed(1)}s`, 12, 23);
            ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.roundRect(10, 33, 225, 21, 10); ctx.fill();
            ctx.fillStyle = giant ? '#a855f7' : ready ? (Math.sin(clock * 7) > 0 ? '#22c55e' : '#15803d') : best2 ? '#a16207' : '#9a3412'; ctx.beginPath(); ctx.roundRect(10, 33, 225 * part, 21, 10); ctx.fill();
            if (top && !ready) { ctx.fillStyle = '#fde047'; ctx.fillRect(Math.min(231, 8.5 + 225 * bar(top)), 31, 3, 25); } // ⭐ so big you could be now
            ctx.fillStyle = '#ffffff'; ctx.font = '800 12.5px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(giant ? `👑 TOWN SIZE! ${props.length} THINGS LEFT` : ready ? '😋 EAT THE SUPER TOWER!' : best2 && clock % 6 < 3 ? '⭐ AS BIG AS POSSIBLE!' : top > hole.r + 14 && clock % 6 < 3 ? '🏃 EAT FASTER!' : `🏙️ SUPER TOWER: SIZE ${MEGA.need}`, 122, 48);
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
            hole = { x: WORLD / 2 + 110, y: WORLD / 2 + 20, r: 22 }; giant = null; shake = 0; popups = []; // the super tower stands beside the start box and goes up into the clouds
            seedCity(); updateHud(); idleTries = 0; idlePicture();
        }
        // The models come one after the other: paint again until the picture is complete
        function idlePicture() {
            if (active) return;
            draw('🕳️ CUBE HOLE.IO!', `Pull the stick or press WASD • Eat small things first • Never stop eating: be SIZE ${MEGA.need} with 7 seconds left, then swallow the SUPER TOWER and get as big as the town!`, '#a855f7');
            if (missed && idleTries++ < 60) setTimeout(idlePicture, 120);
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) startHoleioGame(); else if (paused) togglePauseHoleio();
        });
        // the first press starts the game, and the same finger can pull at once. On a wide screen the dark places beside the picture work, too
        stage.addEventListener('pointerdown', (e) => { if (!(e.target && e.target.closest && e.target.closest('button, a, input')) && stick.takes(e)) stick.down(e); });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('holeio') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.l = true; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.r = true; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.u = true; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.d = true; }
            if (e.key === ' ' && !active) { e.preventDefault(); startHoleioGame(); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
        });

        global.startHoleioGame = startHoleioGame;
        global.togglePauseHoleio = togglePauseHoleio;
        global.__getHoleioState = () => ({
            active, mode3d: is3D(), props: props.length, score, holeR: hole.r, timeLeft, town: Boolean(giant), zoom: zoomFor(hole.r), far: far(), most: most(), meal, towerTop
        });
        if (global.Cube3D) global.Cube3D.mountToggle('holeio', () => { if (!active) renderIdle(); else draw(); });
        registerGame('holeio', {
            start: startHoleioGame, togglePause: togglePauseHoleio,
            stop() { active = false; paused = false; stick.show(false); if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            _testSet3D(on) {
                if (global.Cube3D && global.Cube3D.setEnabled) global.Cube3D.setEnabled('holeio', !!on);
                if (!active) renderIdle(); else draw();
                return is3D();
            },
            _testStep(dt) { if (active) { update(dt); draw(); } },
            _testHole(x, y, r) { hole.x = x; hole.y = y; hole.r = r; meal = giant ? r : Math.max(r, meal); return { props, falling, dust, hole, popups, MEGA, get giant() { return giant; }, get ride() { return ride; }, set ride(v) { ride = v; } }; },
            _testStick: () => stick,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 55: ⛏️ CUBE DIG DUG (TUNNEL CARVER + FALLING ROCKS + AIR PUMP!)
    // Dig tunnels underground, drop boulders onto monsters & pop them with Air Pump!
    // =========================================================================
    (function initDigdugGame() {
        const canvas = document.getElementById('canvas-digdug');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_digdug_best';
        const COLS = 17, ROWS = 12, CW = W / COLS, CH = H / ROWS;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, lives = 3;
        let grid = [], me = { x: 8 * CW + CW / 2, y: 5 * CH + CH / 2, fx: 1, fy: 0, invuln: 1.5 };
        let enemies = [], rocks = [], pump = null, popups = [];
        let ptrTarget = null, keys = { l: false, r: false, u: false, d: false };

        function updateHud() {
            setElText('digdug-score', score);
            setElText('digdug-round', round);
            setElText('digdug-lives', lives > 0 ? '❤️'.repeat(lives) : '💀');
            setElText('digdug-best', best);
        }

        function setupStage() {
            grid = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, () => (r < 2 ? 0 : 1)));
            // Carve starting cross tunnel
            for (let r = 2; r <= 6; r++) grid[r][8] = 0;
            for (let c = 6; c <= 10; c++) grid[5][c] = 0;
            me = { x: 8 * CW + CW / 2, y: 5 * CH + CH / 2, fx: 1, fy: 0, invuln: 1.5 };
            pump = null;
            // Enemy caves & monster cubes
            enemies = [];
            const spots = [[3, 3], [13, 3], [3, 9], [13, 9], [8, 10]];
            const cnt = Math.min(spots.length, 2 + round);
            for (let i = 0; i < cnt; i++) {
                const [c, r] = spots[i];
                for (let k = -1; k <= 1; k++) grid[r][Math.max(1, Math.min(COLS - 2, c + k))] = 0;
                enemies.push({ x: c * CW + CW / 2, y: r * CH + CH / 2, puff: 0, spd: 68 + round * 9, col: i % 2 === 0 ? '#ef4444' : '#22c55e' });
            }
            // Heavy drop-rocks
            rocks = [
                { c: 4, r: 2, y: 2 * CH + CH / 2, state: 'idle', timer: 0 },
                { c: 12, r: 2, y: 2 * CH + CH / 2, state: 'idle', timer: 0 },
                { c: 8, r: 7, y: 7 * CH + CH / 2, state: 'idle', timer: 0 }
            ];
        }

        function firePump() {
            if (!active || paused) return;
            pump = { x: me.x, y: me.y, fx: me.fx, fy: me.fy, life: 0.25 };
            safeSfx('slice');
            for (let i = enemies.length - 1; i >= 0; i--) {
                const en = enemies[i];
                const dx = en.x - me.x, dy = en.y - me.y;
                const proj = dx * me.fx + dy * me.fy;
                const perp = Math.abs(dx * me.fy - dy * me.fx);
                if (proj > 0 && proj < 110 && perp < 32) {
                    en.puff++;
                    safeSfx('jump');
                    if (en.puff >= 3) {
                        enemies.splice(i, 1);
                        score += 200;
                        safeCoins(3, 'Popped Dig Dug Monster!', 'digdug', true);
                        safeSfx('explosion');
                        popups.push({ x: en.x, y: en.y - 12, text: '💥 POP! +200', color: '#fde047', life: 40 });
                    }
                    break;
                }
            }
        }

        function startDigdugGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('digdug');
            active = true; paused = false;
            score = 0; round = 1; lives = 3; ptrTarget = null; popups = [];
            setupStage();
            const pBtn = document.getElementById('btn-digdug-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseDigdug() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-digdug-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ DIG DUG PAUSED', 'Press P or Resume to keep digging!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (me.invuln > 0) me.invuln = Math.max(0, me.invuln - dt);
            if (pump) { pump.life -= dt; if (pump.life <= 0) pump = null; }

            let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            let iy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
            if (ix === 0 && iy === 0 && ptrTarget) {
                const dx = ptrTarget.x - me.x, dy = ptrTarget.y - me.y;
                if (Math.hypot(dx, dy) > 10) {
                    if (Math.abs(dx) > Math.abs(dy)) ix = Math.sign(dx); else iy = Math.sign(dy);
                }
            }
            if (ix !== 0) { iy = 0; me.fx = ix; me.fy = 0; }
            else if (iy !== 0) { me.fx = 0; me.fy = iy; }
            me.x = Math.max(CW / 2, Math.min(W - CW / 2, me.x + ix * 165 * dt));
            me.y = Math.max(CH * 1.5, Math.min(H - CH / 2, me.y + iy * 165 * dt));

            // Carve dirt cell under player!
            const mc = Math.floor(me.x / CW), mr = Math.floor(me.y / CH);
            if (grid[mr] && grid[mr][mc] === 1) { grid[mr][mc] = 0; score += 5; }

            // Rocks fall when dirt directly beneath them is dug away!
            for (let i = rocks.length - 1; i >= 0; i--) {
                const rk = rocks[i];
                const belowR = Math.min(ROWS - 1, rk.r + 1);
                if (rk.state === 'idle' && grid[belowR][rk.c] === 0) { rk.state = 'wobble'; rk.timer = 0.55; }
                else if (rk.state === 'wobble') { rk.timer -= dt; if (rk.timer <= 0) rk.state = 'fall'; }
                else if (rk.state === 'fall') {
                    rk.y += 280 * dt;
                    const rx = rk.c * CW + CW / 2;
                    for (let j = enemies.length - 1; j >= 0; j--) {
                        if (Math.hypot(enemies[j].x - rx, enemies[j].y - rk.y) < 30) {
                            score += 350;
                            safeCoins(5, 'Rock Crush Bonus!', 'digdug', true);
                            safeSfx('explosion');
                            popups.push({ x: rx, y: rk.y, text: '🪨 CRUSH! +350!', color: '#4ade80', life: 48 });
                            enemies.splice(j, 1);
                        }
                    }
                    const curR = Math.floor((rk.y + CH / 2) / CH);
                    if (curR >= ROWS || (curR > rk.r + 1 && grid[curR] && grid[curR][rk.c] === 1)) {
                        safeSfx('bonk');
                        rocks.splice(i, 1);
                    }
                }
            }

            // Enemies chase player (slower when ghosting through dirt!)
            for (const en of enemies) {
                if (en.puff > 0) { en.puff = Math.max(0, en.puff - 0.35 * dt); continue; }
                const dx = me.x - en.x, dy = me.y - en.y, d = Math.hypot(dx, dy) || 1;
                const ec = Math.floor(en.x / CW), er = Math.floor(en.y / CH);
                const inDirt = grid[er] && grid[er][ec] === 1;
                const spd = inDirt ? en.spd * 0.48 : en.spd;
                en.x += (dx / d) * spd * dt; en.y += (dy / d) * spd * dt;
                if (me.invuln <= 0 && d < 24) {
                    lives--; me.invuln = 1.8;
                    me.x = 8 * CW + CW / 2; me.y = 5 * CH + CH / 2;
                    safeSfx('explosion');
                    if (lives <= 0) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        best = saveBestScore(BEST_KEY, score, 'digdug-best');
                        const bon = Math.floor(score / 65);
                        if (bon > 0) safeCoins(bon, 'Cube Dig Dug!', 'digdug', false);
                        safeSfx('crash');
                        updateHud();
                        draw('⛏️ CAVE-IN!', `Cleared ${round - 1} Caves • Score: ${score}`, '#f87171');
                        return;
                    }
                }
            }

            if (enemies.length === 0) {
                round++; score += 250;
                safeCoins(8, `Dig Dug Cave ${round - 1} Clear!`, 'digdug', false);
                safeSfx('fanfare'); safeConfetti(20);
                setupStage();
            }

            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 28 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'digdug-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#f97316') {
            ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 0, W, CH * 2);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, CH * 2, W, H - CH * 2);
            const strataCols = ['#b45309', '#9a3412', '#7c2d12', '#581c87'];
            for (let r = 2; r < ROWS; r++) {
                ctx.fillStyle = strataCols[Math.min(3, Math.floor((r - 2) / 3))];
                for (let c = 0; c < COLS; c++) {
                    if (grid[r][c] === 1) ctx.fillRect(c * CW, r * CH, CW + 1, CH + 1);
                }
            }
            // Falling Rocks
            for (const rk of rocks) {
                const wob = rk.state === 'wobble' ? Math.sin(performance.now() * 0.04) * 3 : 0;
                if (global.CubeProps?.draw(ctx, 'rock', rk.c * CW + CW / 2 + wob, rk.y, 38)) continue;
                ctx.fillStyle = '#94a3b8'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(rk.c * CW + CW / 2 + wob, rk.y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            // Air Pump harpoon line
            if (pump) {
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.moveTo(pump.x, pump.y); ctx.lineTo(pump.x + pump.fx * 96, pump.y + pump.fy * 96); ctx.stroke();
            }
            // Monsters
            for (const en of enemies) {
                drawMiniCubie(ctx, en.x, en.y, 24 + en.puff * 7, { body: '#450a0a', stickers: [en.col, '#fde047', en.col, '#f97316'], stroke: '#ffffff', model: 'alien', colors: [en.col], grow: 1.5 });
            }
            // Player Dig Dug Cubie
            if (me.invuln <= 0 || Math.floor(me.invuln * 12) % 2 === 0) {
                drawMiniCubie(ctx, me.x, me.y, 26, { useSkin: true, stickers: ['#38bdf8', '#ffffff', '#38bdf8', '#facc15'], stroke: '#fde047' });
            }
            // Pump button (bottom-right)
            ctx.fillStyle = '#0ea5e9'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(W - 134, H - 48, 120, 38, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('💨 PUMP (Space)', W - 74, H - 24);

            ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) { ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y); }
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
            setupStage(); updateHud();
            draw('⛏️ CUBE DIG DUG!', 'Drag / WASD to dig tunnels • Undermine Rocks to crush monsters • Space / 💨 PUMP to pop!', '#f97316');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startDigdugGame(); return; }
            if (paused) { togglePauseDigdug(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.x > W - 140 && pt.y > H - 54) { firePump(); return; }
            ptrTarget = pt;
        });
        canvas.addEventListener('pointermove', (e) => { if (active && !paused && (e.buttons > 0 || e.pointerType === 'touch')) ptrTarget = getCanvasPoint(canvas, e); });
        canvas.addEventListener('pointerup', () => { ptrTarget = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('digdug') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.l = true; ptrTarget = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.r = true; ptrTarget = null; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.u = true; ptrTarget = null; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.d = true; ptrTarget = null; }
            if (e.key === ' ') { e.preventDefault(); if (!active) startDigdugGame(); else if (!e.repeat) firePump(); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
        });

        global.startDigdugGame = startDigdugGame;
        global.togglePauseDigdug = togglePauseDigdug;
        registerGame('digdug', {
            start: startDigdugGame, togglePause: togglePauseDigdug,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 56: 👻 CUBE PAC-MAZE (NEON PELLET MAZE + POWER CUBES!)
    // Chomp all pellets in the maze, grab Power Cubes & eat scared Blue Ghosts!
    // =========================================================================
    (function initPacmazeGame() {
        const canvas = document.getElementById('canvas-pacmaze');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_pacmaze_best';
        const MAP = [
            '###############',
            '#O.....#.....O#',
            '#.###.#.#.###.#',
            '#.............#',
            '#.###.###.###.#',
            '#.....#.#.....#',
            '###.#.....#.###',
            '#...#.###.#...#',
            '###.#.....#.###',
            '#.....#.#.....#',
            '#.###.###.###.#',
            '#.............#',
            '#.###.#.#.###.#',
            '#O.....#.....O#',
            '###############'
        ];
        const N = 15, CELL = W / N;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), level = 1, lives = 3, frightT = 0;
        let pellets = [], pac = { r: 11, c: 7, x: 7.5 * CELL, y: 11.5 * CELL, dr: 0, dc: 1, ndr: 0, ndc: 1 };
        let ghosts = [], swipeStart = null;

        function updateHud() {
            setElText('pacmaze-score', score);
            setElText('pacmaze-level', level);
            setElText('pacmaze-lives', lives > 0 ? '🟡'.repeat(lives) : '💀');
            setElText('pacmaze-best', best);
        }

        function isWall(r, c) { return r < 0 || r >= N || c < 0 || c >= N || MAP[r][c] === '#'; }

        function setupMaze() {
            pellets = [];
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    if (MAP[r][c] === '.' || MAP[r][c] === 'O') pellets.push({ r, c, power: MAP[r][c] === 'O', eaten: false });
                }
            }
            pac = { r: 11, c: 7, x: 7.5 * CELL, y: 11.5 * CELL, dr: 0, dc: 1, ndr: 0, ndc: 1 };
            frightT = 0;
            const cols = ['#ef4444', '#f472b6', '#38bdf8', '#fb923c'];
            ghosts = [
                { r: 3, c: 3, x: 3.5 * CELL, y: 3.5 * CELL, dr: 0, dc: 1, col: cols[0] },
                { r: 3, c: 11, x: 11.5 * CELL, y: 3.5 * CELL, dr: 0, dc: -1, col: cols[1] },
                { r: 6, c: 7, x: 7.5 * CELL, y: 6.5 * CELL, dr: 0, dc: 1, col: cols[2] },
                { r: 8, c: 7, x: 7.5 * CELL, y: 8.5 * CELL, dr: 0, dc: -1, col: cols[3] }
            ];
        }

        function startPacmazeGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('pacmaze');
            active = true; paused = false;
            score = 0; level = 1; lives = 3;
            setupMaze();
            const pBtn = document.getElementById('btn-pacmaze-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePausePacmaze() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-pacmaze-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ PAC-MAZE PAUSED', 'Press P or Resume to keep chomping!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function stepGridMover(m, spd, dt, chooseDir) {
            const cx = (m.c + 0.5) * CELL, cy = (m.r + 0.5) * CELL;
            const dist = Math.hypot(m.x - cx, m.y - cy);
            if (dist < spd * dt + 2) {
                m.x = cx; m.y = cy;
                chooseDir(m);
                if (!isWall(m.r + m.dr, m.c + m.dc)) {
                    m.r += m.dr; m.c += m.dc;
                } else {
                    m.dr = 0; m.dc = 0;
                }
            }
            const tx = (m.c + 0.5) * CELL, ty = (m.r + 0.5) * CELL;
            const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy);
            if (d > 0.5) {
                const move = Math.min(d, spd * dt);
                m.x += (dx / d) * move; m.y += (dy / d) * move;
            }
        }

        function update(dt) {
            if (frightT > 0) frightT = Math.max(0, frightT - dt);
            stepGridMover(pac, 165, dt, (m) => {
                if (!isWall(m.r + m.ndr, m.c + m.ndc)) { m.dr = m.ndr; m.dc = m.ndc; }
            });

            // Eat pellets
            let left = 0;
            for (const p of pellets) {
                if (p.eaten) continue;
                if (p.r === pac.r && p.c === pac.c) {
                    p.eaten = true;
                    score += p.power ? 50 : 10;
                    if (p.power) { frightT = 7.0; safeSfx('turbo'); } else playTone(520, 0.04, 'square', 0.05);
                } else left++;
            }
            if (left === 0) {
                level++; score += 300;
                safeCoins(10, `Pac-Maze Level ${level - 1} Clear!`, 'pacmaze', false);
                safeSfx('fanfare'); safeConfetti(24);
                setupMaze();
                return;
            }

            // Ghosts AI
            const gSpd = frightT > 0 ? 95 : Math.min(148, 108 + level * 9);
            for (const g of ghosts) {
                stepGridMover(g, gSpd, dt, (m) => {
                    const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([dr, dc]) => !isWall(m.r + dr, m.c + dc) && !(dr === -m.dr && dc === -m.dc));
                    const pool = dirs.length ? dirs : [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([dr, dc]) => !isWall(m.r + dr, m.c + dc));
                    if (!pool.length) return;
                    if (Math.random() < 0.65) {
                        pool.sort((a, b) => {
                            const da = Math.hypot((m.r + a[0]) - pac.r, (m.c + a[1]) - pac.c);
                            const db = Math.hypot((m.r + b[0]) - pac.r, (m.c + b[1]) - pac.c);
                            return frightT > 0 ? db - da : da - db;
                        });
                        [m.dr, m.dc] = pool[0];
                    } else {
                        [m.dr, m.dc] = pool[Math.floor(Math.random() * pool.length)];
                    }
                });

                if (Math.hypot(g.x - pac.x, g.y - pac.y) < CELL * 0.65) {
                    if (frightT > 0) {
                        score += 200;
                        safeCoins(3, 'Chomped Scared Ghost!', 'pacmaze', true);
                        safeSfx('score');
                        g.r = 6; g.c = 7; g.x = 7.5 * CELL; g.y = 6.5 * CELL;
                    } else {
                        lives--;
                        safeSfx('explosion');
                        pac = { r: 11, c: 7, x: 7.5 * CELL, y: 11.5 * CELL, dr: 0, dc: 1, ndr: 0, ndc: 1 };
                        if (lives <= 0) {
                            active = false;
                            if (raf) cancelAnimationFrame(raf);
                            best = saveBestScore(BEST_KEY, score, 'pacmaze-best');
                            const bon = Math.floor(score / 60);
                            if (bon > 0) safeCoins(bon, 'Cube Pac-Maze!', 'pacmaze', false);
                            safeSfx('crash');
                            updateHud();
                            draw('👻 CAUGHT BY GHOSTS!', `Reached Maze ${level} • Score: ${score}`, '#f87171');
                            return;
                        }
                    }
                }
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'pacmaze-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#facc15') {
            const real3D = look3D('pacmaze', ctx, { n: N, cell: CELL, map: MAP, pellets, ghosts, me: pac, fright: frightT, live: active, skin: skin3D() });
            if (!real3D) {
            ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, W, H);
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    if (MAP[r][c] === '#') {
                        ctx.fillStyle = '#1d4ed8'; ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.roundRect(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4, 6); ctx.fill(); ctx.stroke();
                    }
                }
            }
            for (const p of pellets) {
                if (p.eaten) continue;
                ctx.fillStyle = p.power ? '#fde047' : '#fed7aa';
                ctx.beginPath(); ctx.arc((p.c + 0.5) * CELL, (p.r + 0.5) * CELL, p.power ? 8 : 3.5, 0, Math.PI * 2); ctx.fill();
            }
            // Ghosts
            for (const g of ghosts) {
                const col = frightT > 0 ? '#2563eb' : g.col;
                drawMiniCubie(ctx, g.x, g.y, CELL * 0.72, { body: col, stickers: [col, '#ffffff', col, '#ffffff'], stroke: frightT > 0 ? '#93c5fd' : '#ffffff' });
            }
            // Pac-Cubie (uses equipped Cube Skin!)
            const pacSk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
            ctx.fillStyle = pacSk ? pacSk.primary : '#facc15'; ctx.strokeStyle = pacSk ? pacSk.border : '#fef08a'; ctx.lineWidth = 2.5;
            const mouth = 0.25 + Math.abs(Math.sin(performance.now() * 0.015)) * 0.45;
            const ang = Math.atan2(pac.dr, pac.dc);
            ctx.beginPath(); ctx.moveTo(pac.x, pac.y);
            ctx.arc(pac.x, pac.y, CELL * 0.38, ang + mouth, ang + Math.PI * 2 - mouth);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            if (pacSk) {
                ctx.fillStyle = pacSk.secondary;
                ctx.beginPath(); ctx.arc(pac.x + Math.cos(ang - 1.1) * CELL * 0.16, pac.y + Math.sin(ang - 1.1) * CELL * 0.16, 3, 0, Math.PI * 2); ctx.fill();
            }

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
            setupMaze(); updateHud();
            draw('👻 CUBE PAC-MAZE!', 'Swipe or WASD/Arrows to chomp pellets • Grab corner Power Cubes to eat Ghosts!', '#facc15');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startPacmazeGame(); return; }
            if (paused) { togglePausePacmaze(); return; }
            swipeStart = getCanvasPoint(canvas, e);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !swipeStart) return;
            const pt = getCanvasPoint(canvas, e);
            const dx = pt.x - swipeStart.x, dy = pt.y - swipeStart.y;
            if (Math.hypot(dx, dy) > 16) {
                if (Math.abs(dx) > Math.abs(dy)) { pac.ndr = 0; pac.ndc = Math.sign(dx); }
                else { pac.ndr = Math.sign(dy); pac.ndc = 0; }
                swipeStart = pt;
            }
        });
        canvas.addEventListener('pointerup', () => { swipeStart = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('pacmaze') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); pac.ndr = 0; pac.ndc = -1; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); pac.ndr = 0; pac.ndc = 1; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); pac.ndr = -1; pac.ndc = 0; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); pac.ndr = 1; pac.ndc = 0; }
            if (e.key === ' ' && !active) { e.preventDefault(); startPacmazeGame(); }
        });

        global.startPacmazeGame = startPacmazeGame;
        global.togglePausePacmaze = togglePausePacmaze;
        registerGame('pacmaze', {
            start: startPacmazeGame, togglePause: togglePausePacmaze,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 57: 🏐 CUBE BEACH VOLLEYBALL (1v1 HIGH-NET SPIKE DUEL!)
    // Jump & spike the beach ball over the center net — don't let it touch your sand!
    // =========================================================================
    (function initVolleyballGame() {
        const canvas = document.getElementById('canvas-volleyball');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_volleyball_best';
        const SAND_Y = H - 56, NET_X = W / 2, NET_TOP = SAND_Y - 134;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), myPts = 0, aiPts = 0, setNum = 1;
        let me = { x: 160, y: SAND_Y - 22, vx: 0, vy: 0, r: 24, onGround: true };
        let ai = { x: W - 160, y: SAND_Y - 22, vx: 0, vy: 0, r: 24, onGround: true };
        let ball = { x: 160, y: 150, vx: 0, vy: 0, r: 17 };
        let ptrTarget = null, ptr2Target = null, p1PtrId = null, p2PtrId = null;
        let keys = { l: false, r: false, u: false }, keys2 = { l: false, r: false, u: false };
        let banner = { text: '', life: 0 };
        let onlineRole = 'none', onlineWinner = 0;
        const is2P = () => onlineRole !== 'none' || Boolean(global.Cube2P && global.Cube2P.isEnabled('volleyball'));

        function updateHud() {
            setElText('volleyball-score', score);
            setElText('volleyball-match', `${myPts} - ${aiPts}`);
            setElText('volleyball-set', is2P() ? '2P' : setNum);
            setElText('volleyball-best', best);
        }

        function resetServe(myServe) {
            me = { x: 160, y: SAND_Y - 24, vx: 0, vy: 0, r: 24, onGround: true };
            ai = { x: W - 160, y: SAND_Y - 24, vx: 0, vy: 0, r: 24, onGround: true };
            ball = { x: myServe ? 170 : W - 170, y: 140, vx: 0, vy: -40, r: 17 };
        }

        function startVolleyballGame() {
            if (playAgain('volleyball')) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('volleyball');
            active = true; paused = false;
            score = 0; myPts = 0; aiPts = 0; setNum = 1;
            ptrTarget = null; ptr2Target = null; p1PtrId = null; p2PtrId = null;
            banner = { text: is2P() ? '👥 2P VOLLEYBALL! FIRST TO 7!' : '🏐 FIRST TO 7 POINTS WINS THE SET!', life: 1.7 };
            resetServe(true);
            const pBtn = document.getElementById('btn-volleyball-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseVolleyball() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-volleyball-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ VOLLEYBALL PAUSED', 'Press P or Resume to serve!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function bounceActor(p, isMe, dt) {
            p.vy += 1350 * dt;
            p.x += p.vx * dt; p.y += p.vy * dt;
            if (p.y >= SAND_Y - p.r) { p.y = SAND_Y - p.r; p.vy = 0; p.onGround = true; }
            if (isMe) p.x = Math.max(p.r + 8, Math.min(NET_X - p.r - 8, p.x));
            else p.x = Math.max(NET_X + p.r + 8, Math.min(W - p.r - 8, p.x));

            const dx = ball.x - p.x, dy = ball.y - p.y, d = Math.hypot(dx, dy), minD = ball.r + p.r;
            if (d < minD && d > 0.01) {
                const nx = dx / d, ny = dy / d;
                ball.x = p.x + nx * (minD + 2); ball.y = p.y + ny * (minD + 2);
                const spike = !p.onGround ? 1.25 : 1.0;
                ball.vx = nx * 340 * spike + p.vx * 0.45;
                ball.vy = Math.min(-340, ny * 460 * spike - 140);
                safeSfx('jump');
            }
        }

        function update(dt) {
            if (onlineRole === 'guest') {
                if (banner.life > 0) banner.life = Math.max(0, banner.life - dt);
                return;
            }
            const twoP = is2P();
            if (banner.life > 0) banner.life = Math.max(0, banner.life - dt);
            let dx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            if (dx === 0 && ptrTarget) { const df = ptrTarget.x - me.x; if (Math.abs(df) > 12) dx = Math.sign(df); }
            me.vx = dx * 310;
            if (keys.u && me.onGround) { me.vy = -560; me.onGround = false; safeSfx('jump'); }

            // Player 2 (2P) or AI Beach Blocker (1P)
            if (twoP) {
                let dx2 = (keys2.r ? 1 : 0) - (keys2.l ? 1 : 0);
                if (dx2 === 0 && ptr2Target) { const df2 = ptr2Target.x - ai.x; if (Math.abs(df2) > 12) dx2 = Math.sign(df2); }
                ai.vx = dx2 * 310;
                if (keys2.u && ai.onGround) { ai.vy = -560; ai.onGround = false; safeSfx('jump'); }
            } else {
                const aiTarget = ball.x > NET_X - 20 ? ball.x + 12 : W - 155;
                const ad = aiTarget - ai.x;
                ai.vx = Math.max(-280, Math.min(280, ad * 4.5));
                if (ai.onGround && ball.x > NET_X && Math.abs(ball.x - ai.x) < 55 && ball.y < SAND_Y - 75 && ball.y > SAND_Y - 190) {
                    ai.vy = -530; ai.onGround = false;
                }
            }

            bounceActor(me, true, dt);
            bounceActor(ai, false, dt);

            ball.vy += 680 * dt;
            ball.x += ball.vx * dt; ball.y += ball.vy * dt;
            if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx) * 0.85; }
            if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx) * 0.85; }
            if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy) * 0.8; }

            // Center Net Post Collision
            if (Math.abs(ball.x - NET_X) < ball.r + 6 && ball.y > NET_TOP - ball.r) {
                if (ball.y < NET_TOP + 10) { ball.y = NET_TOP - ball.r; ball.vy = -Math.abs(ball.vy) * 0.75 - 80; }
                else { ball.vx = (ball.x < NET_X ? -1 : 1) * Math.max(120, Math.abs(ball.vx) * 0.8); }
                safeSfx('bonk');
            }

            // Sand Landing = Point Scored!
            if (ball.y >= SAND_Y - ball.r) {
                if (ball.x > NET_X) {
                    myPts++; score += 80;
                    safeCoins(3, 'Volleyball Spike Point!', 'volleyball', true);
                    safeSfx('score');
                    banner = { text: twoP ? '🔵 PLAYER 1 POINT!!' : '🏐 SPIKE POINT!! +80', life: 1.3 };
                    resetServe(true);
                    if (myPts >= 7) {
                        if (twoP) {
                            active = false;
                            onlineWinner = 1;
                            if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('volleyball');
                            if (raf) cancelAnimationFrame(raf);
                            score += 220;
                            if (score > best) best = saveBestScore(BEST_KEY, score, 'volleyball-best');
                            safeCoins(12, '2P Beach Volleyball Champion!', 'volleyball', false);
                            safeSfx('fanfare'); safeConfetti(28);
                            updateHud();
                            draw('🏆 PLAYER 1 WINS!', `Final Set ${myPts} - ${aiPts} • ${againText('volleyball')}`, '#38bdf8');
                            return;
                        }
                        setNum++; myPts = 0; aiPts = 0; score += 220;
                        safeCoins(12, `Beach Volleyball Set ${setNum - 1} Trophy!`, 'volleyball', false);
                        safeSfx('fanfare'); safeConfetti(26);
                        banner = { text: `🏆 SET WON! ENTERING SET ${setNum}!`, life: 2.0 };
                    }
                } else {
                    aiPts++;
                    safeSfx(twoP ? 'score' : 'bonk');
                    banner = { text: twoP ? '🔴 PLAYER 2 POINT!!' : '😬 AI POINT!', life: 1.2 };
                    resetServe(false);
                    if (aiPts >= 7) {
                        active = false;
                        onlineWinner = 2;
                        if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('volleyball');
                        if (raf) cancelAnimationFrame(raf);
                        best = saveBestScore(BEST_KEY, score, 'volleyball-best');
                        if (twoP) {
                            safeCoins(12, '2P Beach Volleyball Champion!', 'volleyball', false);
                            safeSfx('fanfare'); safeConfetti(28);
                            updateHud();
                            draw('🏆 PLAYER 2 WINS!', `Final Set ${myPts} - ${aiPts} • ${againText('volleyball')}`, '#fb7185');
                        } else {
                            const bon = Math.floor(score / 45);
                            if (bon > 0) safeCoins(bon, 'Cube Volleyball!', 'volleyball', false);
                            safeSfx('crash');
                            updateHud();
                            draw('🏐 MATCH OVER!', `Reached Set ${setNum} • Score: ${score}`, '#f87171');
                        }
                        return;
                    }
                }
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'volleyball-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#facc15') {
            const real3D = look3D('volleyball', ctx, { live: active, sand: SAND_Y, net: NET_X, top: NET_TOP, me, ai, ball, mine: myPts, theirs: aiPts, two: is2P(), skin: skin3D() });
            if (!real3D) {
            const sky = ctx.createLinearGradient(0, 0, 0, SAND_Y);
            sky.addColorStop(0, '#0284c7'); sky.addColorStop(0.7, '#38bdf8'); sky.addColorStop(1, '#bae6fd');
            ctx.fillStyle = sky; ctx.fillRect(0, 0, W, SAND_Y);
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(W - 95, 72, 34, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0369a1'; ctx.fillRect(0, SAND_Y - 38, W, 38);
            const drawBeach = () => { // palms, a striped pole and a real net
                if (!global.CubeProps?.ready()) return false;
                for (const [px, s] of [[46, 210], [W - 34, 230], [148, 130]]) global.CubeProps.draw(ctx, 'palm', px, SAND_Y + 8 - s * 0.44, s, { flip: px < W / 2 });
                ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.2; ctx.beginPath();
                const nh = Math.min(66, (SAND_Y - NET_TOP) * 0.55); for (let k = 0; k <= 6; k++) { ctx.moveTo(NET_X - 5 + k * 5, NET_TOP + 6 - k * 1.6); ctx.lineTo(NET_X - 5 + k * 5, NET_TOP + 6 + nh - k * 1.6); } for (let k = 0; k <= 8; k++) { ctx.moveTo(NET_X - 5, NET_TOP + 6 + k * nh / 8); ctx.lineTo(NET_X + 25, NET_TOP - 4 + k * nh / 8); } ctx.stroke();
                global.CubeProps.bar(ctx, NET_X + 22, NET_TOP - 10, 6, SAND_Y - NET_TOP + 6, '#c9d2de', { up: true });
                global.CubeProps.bar(ctx, NET_X - 5, NET_TOP, 10, SAND_Y - NET_TOP + 6, '#e4333f', { up: true });
                ctx.fillStyle = '#ffffff'; for (let y = NET_TOP + 14; y < SAND_Y; y += 26) ctx.fillRect(NET_X - 5, y, 10, 12);
                return true;
            };
            ctx.fillStyle = '#fcd34d'; ctx.fillRect(0, SAND_Y, W, H - SAND_Y);
if (!(drawBeach())) {
            ctx.fillStyle = '#ffffff'; ctx.fillRect(NET_X - 5, NET_TOP, 10, SAND_Y - NET_TOP);
            ctx.fillStyle = '#ef4444'; ctx.fillRect(NET_X - 7, NET_TOP, 14, 14);
}

            drawMiniCubie(ctx, me.x, me.y, me.r * 1.9, { useSkin: true, stickers: ['#38bdf8', '#fde047', '#22c55e', '#ffffff'], lookX: 2.5 });
            drawMiniCubie(ctx, ai.x, ai.y, ai.r * 1.9, { stickers: ['#f43f5e', '#f97316', '#fde047', '#ec4899'], lookX: -2.5 });

            if (is2P()) {
                ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillStyle = '#0f172a'; ctx.fillText('P1 (A/D+W)', me.x, me.y - 30);
                ctx.fillText('P2 (⬅️/➡️+⬆️)', ai.x, ai.y - 30);
            }

if (!(global.CubeProps?.draw(ctx, 'volleyball', ball.x, ball.y, ball.r * 2.1, { angle: ball.x * 0.03 }))) {
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r * 0.55, 0, Math.PI); ctx.fill();
}

            }
            if (banner.life > 0) {
                ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.beginPath(); ctx.roundRect(W / 2 - 190, 18, 380, 38, 12); ctx.fill();
                ctx.fillStyle = '#fde047'; ctx.font = '900 17px DynaPuff, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(banner.text, W / 2, 43);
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
            resetServe(true); updateHud();
            draw(
                is2P() ? '🏐 VOLLEYBALL — 2 PLAYERS!' : '🏐 CUBE BEACH VOLLEYBALL!',
                is2P() ? 'P1: A/D + W/Space (Left Touch) • P2: ⬅️/➡️ + ⬆️/Enter (Right Touch) • First to 7!' : 'Drag or A/D to move • W/↑/Space/Tap upper sky to JUMP & SPIKE over the net!',
                '#facc15'
            );
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) {
                if (onlineRole !== 'none' && global.CubeJoin) { global.CubeJoin.rematch(); return; }
                startVolleyballGame(); return;
            }
            if (paused) { togglePauseVolleyball(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (onlineRole === 'guest') {
                p2PtrId = e.pointerId; ptr2Target = pt;
                if (pt.y < SAND_Y - 95) { keys2.u = true; setTimeout(() => { keys2.u = false; }, 140); }
                if (global.CubeJoin) global.CubeJoin.pushNow('volleyball');
                return;
            }
            if (onlineRole === 'none' && is2P() && pt.x >= NET_X) {
                p2PtrId = e.pointerId; ptr2Target = pt;
                if (pt.y < SAND_Y - 95 && ai.onGround) { ai.vy = -560; ai.onGround = false; safeSfx('jump'); }
            } else {
                p1PtrId = e.pointerId; ptrTarget = pt;
                if (pt.y < SAND_Y - 95 && me.onGround) { me.vy = -560; me.onGround = false; safeSfx('jump'); }
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !(e.buttons > 0 || e.pointerType === 'touch')) return;
            const pt = getCanvasPoint(canvas, e);
            if (onlineRole === 'guest') { ptr2Target = pt; return; }
            if (onlineRole === 'host') { ptrTarget = pt; return; }
            if (is2P()) {
                if (e.pointerId === p2PtrId) ptr2Target = pt;
                else if (e.pointerId === p1PtrId) ptrTarget = pt;
            } else {
                ptrTarget = pt;
            }
        });
        const endVolleyPtr = (e) => {
            if (e.pointerId === p1PtrId) { p1PtrId = null; ptrTarget = null; }
            if (e.pointerId === p2PtrId) { p2PtrId = null; ptr2Target = null; }
        };
        canvas.addEventListener('pointerup', endVolleyPtr);
        canvas.addEventListener('pointercancel', endVolleyPtr);
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('volleyball') || isTypingTarget(e)) return;
            const k = e.key.toLowerCase();
            if (onlineRole === 'guest') {
                if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys2.l = true; ptr2Target = null; }
                if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys2.r = true; ptr2Target = null; }
                if (e.key === 'ArrowUp' || k === 'w' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!active && global.CubeJoin) global.CubeJoin.rematch(); else keys2.u = true; }
                return;
            }
            if (onlineRole === 'host') {
                if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys.l = true; ptrTarget = null; }
                if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys.r = true; ptrTarget = null; }
                if (e.key === 'ArrowUp' || k === 'w' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!active && global.CubeJoin) global.CubeJoin.rematch(); else keys.u = true; }
                return;
            }
            if (is2P()) {
                if (k === 'a') { e.preventDefault(); keys.l = true; ptrTarget = null; }
                if (k === 'd') { e.preventDefault(); keys.r = true; ptrTarget = null; }
                if (k === 'w' || e.key === ' ') { e.preventDefault(); if (!active) startVolleyballGame(); else keys.u = true; }
                if (e.key === 'ArrowLeft') { e.preventDefault(); keys2.l = true; ptr2Target = null; }
                if (e.key === 'ArrowRight') { e.preventDefault(); keys2.r = true; ptr2Target = null; }
                if (e.key === 'ArrowUp' || e.key === 'Enter') { e.preventDefault(); if (!active) startVolleyballGame(); else keys2.u = true; }
                return;
            }
            if (e.key === 'ArrowLeft' || k === 'a') { e.preventDefault(); keys.l = true; ptrTarget = null; }
            if (e.key === 'ArrowRight' || k === 'd') { e.preventDefault(); keys.r = true; ptrTarget = null; }
            if (e.key === 'ArrowUp' || k === 'w' || e.key === ' ') { e.preventDefault(); if (!active) startVolleyballGame(); else keys.u = true; }
        });
        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === 'a') { keys.l = false; keys2.l = false; }
            if (k === 'd') { keys.r = false; keys2.r = false; }
            if (k === 'w' || e.key === ' ') { keys.u = false; keys2.u = false; }
            if (e.key === 'ArrowLeft') { keys.l = false; keys2.l = false; }
            if (e.key === 'ArrowRight') { keys.r = false; keys2.r = false; }
            if (e.key === 'ArrowUp' || e.key === 'Enter') { keys.u = false; keys2.u = false; }
        });

        global.startVolleyballGame = startVolleyballGame;
        global.togglePauseVolleyball = togglePauseVolleyball;
        if (global.Cube2P) global.Cube2P.mountToggle('volleyball', () => {
            setElText('volleyball-status', is2P()
                ? '👥 2P VOLLEYBALL! P1: A/D + W/Space vs P2: ⬅️/➡️ + ⬆️/Enter — First to 7!'
                : '🏐 Beach Volleyball! Jump & spike over the net — first to 7 wins the set!');
            if (!active) renderIdle(); else { updateHud(); draw(); }
        });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('volleyball', {
                title: '🏐 Beach Volleyball',
                desc: 'Online 2-Player Beach Volleyball! Host (🔵 Left) vs Joiner (🔴 Right) • First to 7 points wins!',
                allowSolo: true,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlineWinner = 0;
                    keys2 = { l: false, r: false, u: false };
                    startVolleyballGame();
                    setElText('volleyball-status', onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔵 Left vs ${ctxInfo.peerName} (🔴 Right) • WASD/Arrows + Space!`
                        : `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔴 Right vs ${ctxInfo.peerName} (🔵 Left) • WASD/Arrows + Space!`);
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onLocal2P() { onlineRole = 'none'; startVolleyballGame(); },
                onSolo() { onlineRole = 'none'; startVolleyballGame(); },
                packHostState() {
                    return {
                        p1: [Math.round(me.x), Math.round(me.y)],
                        p2: [Math.round(ai.x), Math.round(ai.y)],
                        b: [Math.round(ball.x), Math.round(ball.y)],
                        s1: myPts, s2: aiPts, over: !active && onlineWinner > 0, win: onlineWinner,
                        bn: banner.life > 0 ? banner.text : ''
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.p1)) { me.x = st.p1[0]; me.y = st.p1[1]; }
                    if (Array.isArray(st.p2)) { ai.x = st.p2[0]; ai.y = st.p2[1]; }
                    if (Array.isArray(st.b)) { ball.x = st.b[0]; ball.y = st.b[1]; }
                    if (typeof st.s1 === 'number') myPts = st.s1;
                    if (typeof st.s2 === 'number') aiPts = st.s2;
                    if (st.bn) banner = { text: st.bn, life: 0.7 };
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (st.win === 2) { safeCoins(12, 'Online 2P Volleyball Win!', 'volleyball', false); safeConfetti(28); }
                        draw(st.win === 2 ? '🏆 YOU WIN! (P2)' : '🏆 PLAYER 1 WINS!', `Final Set ${myPts} - ${aiPts} • ${againText('volleyball')}`, st.win === 2 ? '#fb7185' : '#38bdf8');
                    }
                },
                packGuestInput() { return { l: keys2.l ? 1 : 0, r: keys2.r ? 1 : 0, u: keys2.u ? 1 : 0, px: ptr2Target ? Math.round(ptr2Target.x) : null }; },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    keys2.l = Boolean(inp.l);
                    keys2.r = Boolean(inp.r);
                    keys2.u = Boolean(inp.u);
                    ptr2Target = typeof inp.px === 'number' ? { x: inp.px, y: SAND_Y - 24 } : null;
                }
            });
        }
        global.__getVolleyballState = () => ({ active, is2P: is2P(), p1X: me.x, p2X: ai.x, myPts, aiPts, _testStep(dt) { update(dt); draw(); } });
        registerGame('volleyball', {
            start: startVolleyballGame, togglePause: togglePauseVolleyball,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 58: 🎯 CUBE PLINKO DROP (NEON PEG CARNIVAL JACKPOT!)
    // Aim & drop 20 bouncy Cube Balls down 10 rows of glowing pegs into x10 slots!
    // =========================================================================
    (function initPlinkoGame() {
        const canvas = document.getElementById('canvas-plinko');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_plinko_best';
        const SLOTS = [
            { label: 'x10', pts: 500, col: '#ec4899' },
            { label: 'x3', pts: 150, col: '#a855f7' },
            { label: 'x2', pts: 100, col: '#38bdf8' },
            { label: '+1⚽', pts: 50, extra: 1, col: '#22c55e' },
            { label: 'x5', pts: 250, col: '#facc15' },
            { label: '+1⚽', pts: 50, extra: 1, col: '#22c55e' },
            { label: 'x2', pts: 100, col: '#38bdf8' },
            { label: 'x3', pts: 150, col: '#a855f7' },
            { label: 'x10', pts: 500, col: '#ec4899' }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), ballsLeft = 20, aimX = W / 2, dropCd = 0;
        let pegs = [], balls = [], popups = [];

        function buildPegs() {
            pegs = [];
            for (let row = 0; row < 10; row++) {
                const cnt = 6 + (row % 2);
                const spacing = (W - 96) / 6;
                const ox = row % 2 === 0 ? 48 + spacing * 0.5 : 48;
                for (let i = 0; i < cnt; i++) {
                    pegs.push({ x: ox + i * spacing, y: 108 + row * 38, flash: 0 });
                }
            }
        }

        function updateHud() {
            setElText('plinko-score', score);
            setElText('plinko-balls', ballsLeft);
            setElText('plinko-best', best);
        }

        function dropBall() {
            if (!active || paused || ballsLeft <= 0 || dropCd > 0) return;
            ballsLeft--; dropCd = 0.22;
            balls.push({ x: Math.max(46, Math.min(W - 46, aimX)) + (Math.random() - 0.5) * 4, y: 54, vx: (Math.random() - 0.5) * 28, vy: 20, r: 10, col: ['#fde047', '#38bdf8', '#f472b6', '#4ade80'][ballsLeft % 4] });
            safeSfx('jump');
            updateHud();
        }

        function startPlinkoGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('plinko');
            active = true; paused = false;
            score = 0; ballsLeft = 20; aimX = W / 2; dropCd = 0;
            balls = []; popups = [];
            buildPegs();
            const pBtn = document.getElementById('btn-plinko-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePausePlinko() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-plinko-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ PLINKO PAUSED', 'Press P or Resume to drop balls!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (dropCd > 0) dropCd = Math.max(0, dropCd - dt);
            for (const p of pegs) if (p.flash > 0) p.flash = Math.max(0, p.flash - dt);

            for (let i = balls.length - 1; i >= 0; i--) {
                const b = balls[i];
                b.vy += 760 * dt;
                b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.x < 24 + b.r) { b.x = 24 + b.r; b.vx = Math.abs(b.vx) * 0.7; }
                if (b.x > W - 24 - b.r) { b.x = W - 24 - b.r; b.vx = -Math.abs(b.vx) * 0.7; }
                for (const p of pegs) {
                    const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy);
                    if (d < b.r + 7 && d > 0.01) {
                        const nx = dx / d, ny = dy / d;
                        b.x = p.x + nx * (b.r + 7.5); b.y = p.y + ny * (b.r + 7.5);
                        const vn = b.vx * nx + b.vy * ny;
                        b.vx -= 1.65 * vn * nx + (Math.random() - 0.5) * 35;
                        b.vy -= 1.65 * vn * ny;
                        p.flash = 0.2;
                        playTone(360 + p.y * 0.7, 0.05, 'sine', 0.07);
                    }
                }
                if (b.y > H - 56) {
                    const slotW = (W - 48) / SLOTS.length;
                    const idx = Math.max(0, Math.min(SLOTS.length - 1, Math.floor((b.x - 24) / slotW)));
                    const sl = SLOTS[idx];
                    score += sl.pts;
                    if (sl.extra) ballsLeft += sl.extra;
                    if (sl.pts >= 250) { safeCoins(sl.pts >= 500 ? 6 : 3, `Plinko ${sl.label} Jackpot!`, 'plinko', true); safeSfx('fanfare'); }
                    else safeSfx('score');
                    popups.push({ x: b.x, y: H - 72, text: `${sl.label} +${sl.pts}!`, color: sl.col, life: 40 });
                    balls.splice(i, 1);
                }
            }

            if (ballsLeft <= 0 && balls.length === 0) {
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, 'plinko-best');
                const bon = Math.floor(score / 120);
                if (bon > 0) safeCoins(bon, 'Cube Plinko Carnival!', 'plinko', false);
                safeSfx('fanfare'); safeConfetti(26);
                updateHud();
                draw('🎯 PLINKO JACKPOT!', `Total Carnival Score: ${score} • Best: ${best}`, '#ec4899');
                return;
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 30 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'plinko-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#ec4899') {
            const real3D = look3D('plinko', ctx, { slots: SLOTS, pegs, balls, aim: aimX, left: ballsLeft, skin: skin3D() });
            if (!real3D) {
            ctx.fillStyle = '#090d1f'; ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 4; ctx.strokeRect(20, 20, W - 40, H - 36);

            // Top Aim Rail & Drop Indicator
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(Math.max(46, Math.min(W - 46, aimX)), 52, 11, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#cbd5e1'; ctx.font = '800 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`⚽ BALLS LEFT: ${ballsLeft} • TAP OR SPACE TO DROP!`, W / 2, 34);

            // Glowing Peg Pyramid
            for (const p of pegs) {
                ctx.fillStyle = p.flash > 0 ? '#fde047' : '#e2e8f0';
                ctx.beginPath(); ctx.arc(p.x, p.y, p.flash > 0 ? 8.5 : 6, 0, Math.PI * 2); ctx.fill();
            }

            // Bottom Multiplier Slots
            const slotW = (W - 48) / SLOTS.length;
            for (let i = 0; i < SLOTS.length; i++) {
                const sx = 24 + i * slotW;
                ctx.fillStyle = SLOTS[i].col; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(sx + 2, H - 62, slotW - 4, 42, 8); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#0f172a'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(SLOTS[i].label, sx + slotW / 2, H - 36);
            }

            for (const b of balls) {
                if (global.CubeSkin && global.CubeSkin.isCustom()) {
                    global.CubeSkin.drawCube2D(ctx, b.x, b.y, b.r * 2.1, { grid: 2, shape: 'circle', lineWidth: 2 });
                } else {
                    ctx.fillStyle = b.col; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
            }
            } else {
                ctx.fillStyle = '#ffffff'; ctx.font = '800 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`⚽ BALLS LEFT: ${ballsLeft} • TAP OR SPACE TO DROP!`, W / 2, 36);
            }
            ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) { edge3D(real3D, ctx, pp.text, pp.x, pp.y); ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y); }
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
            buildPegs(); balls = []; ballsLeft = 20; updateHud();
            draw('🎯 CUBE PLINKO DROP!', 'Aim across the top rail & Tap/Space to drop bouncy Cube Balls into x10 Jackpots!', '#ec4899');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startPlinkoGame(); return; }
            if (paused) { togglePausePlinko(); return; }
            aimX = getCanvasPoint(canvas, e).x;
            dropBall();
        });
        canvas.addEventListener('pointermove', (e) => { if (active && !paused) aimX = getCanvasPoint(canvas, e).x; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('plinko') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); aimX = Math.max(46, aimX - 24); }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); aimX = Math.min(W - 46, aimX + 24); }
            if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); if (!active) startPlinkoGame(); else dropBall(); }
        });

        global.startPlinkoGame = startPlinkoGame;
        global.togglePausePlinko = togglePausePlinko;
        registerGame('plinko', {
            start: startPlinkoGame, togglePause: togglePausePlinko,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 59: 🌊 CUBE JET SKI (TURBO RIVER SLALOM + JUMP RAMPS!)
    // Weave through glowing Buoy Gates, launch off Jump Ramps & dodge Whirlpools!
    // =========================================================================
    (function initJetskiGame() {
        const canvas = document.getElementById('canvas-jetski');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_jetski_best';

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), gates = 0, lives = 3;
        let ski = { x: W / 2, y: H - 94, vx: 0, airT: 0, invuln: 0 };
        let objs = [], wake = [], popups = [], spawnT = 0, scroll = 0;
        let ptrX = null, keys = { l: false, r: false };

        function updateHud() {
            setElText('jetski-score', score);
            setElText('jetski-gates', gates);
            setElText('jetski-lives', lives > 0 ? '🌊'.repeat(lives) : '💀');
            setElText('jetski-best', best);
        }

        function startJetskiGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('jetski');
            active = true; paused = false;
            score = 0; gates = 0; lives = 3;
            ski = { x: W / 2, y: H - 94, vx: 0, airT: 0, invuln: 1.0 };
            objs = []; wake = []; popups = []; spawnT = 0.4; ptrX = null;
            const pBtn = document.getElementById('btn-jetski-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseJetski() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-jetski-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ JET SKI PAUSED', 'Press P or Resume to ride the waves!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            const spd = 240 + Math.min(180, gates * 5);
            scroll = (scroll + spd * dt) % 60;
            if (ski.airT > 0) ski.airT = Math.max(0, ski.airT - dt);
            if (ski.invuln > 0) ski.invuln = Math.max(0, ski.invuln - dt);

            let dir = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            if (dir === 0 && ptrX !== null) {
                const df = ptrX - ski.x;
                if (Math.abs(df) > 8) dir = Math.max(-1, Math.min(1, df / 45));
            }
            ski.vx += (dir * 340 - ski.vx) * Math.min(1, dt * 11);
            ski.x = Math.max(54, Math.min(W - 54, ski.x + ski.vx * dt));
            score += Math.round(dt * 12);

            if (ski.airT <= 0) wake.push({ x: ski.x, y: ski.y + 20, life: 0.45 });
            for (let i = wake.length - 1; i >= 0; i--) {
                wake[i].y += spd * 0.7 * dt; wake[i].life -= dt;
                if (wake[i].life <= 0) wake.splice(i, 1);
            }

            spawnT -= dt;
            if (spawnT <= 0) {
                const r = Math.random();
                if (r < 0.44) objs.push({ kind: 'gate', x: 115 + Math.random() * (W - 230), y: -30, w: 120, hit: false });
                else if (r < 0.66) objs.push({ kind: 'ramp', x: 85 + Math.random() * (W - 170), y: -30, r: 24, hit: false });
                else objs.push({ kind: 'whirl', x: 75 + Math.random() * (W - 150), y: -30, r: 26, hit: false });
                spawnT = Math.max(0.45, 0.92 - gates * 0.012);
            }

            for (let i = objs.length - 1; i >= 0; i--) {
                const o = objs[i];
                o.y += spd * dt;
                if (o.y > H + 40) { objs.splice(i, 1); continue; }
                if (o.hit) continue;
                if (o.kind === 'gate' && Math.abs(o.y - ski.y) < 20 && Math.abs(o.x - ski.x) < o.w / 2) {
                    o.hit = true; gates++; score += 80;
                    safeCoins(2, 'Slalom Buoy Gate!', 'jetski', true);
                    safeSfx('score');
                    popups.push({ x: ski.x, y: ski.y - 28, text: `🚩 GATE #${gates}! +80`, color: '#4ade80', life: 34 });
                } else if (o.kind === 'ramp' && ski.airT <= 0 && Math.hypot(o.x - ski.x, o.y - ski.y) < 34) {
                    o.hit = true; ski.airT = 0.85; score += 120;
                    safeCoins(3, 'Jet Ski Mega Jump!', 'jetski', true);
                    safeSfx('turbo');
                    popups.push({ x: ski.x, y: ski.y - 34, text: '🚀 BIG AIR! +120!', color: '#fde047', life: 42 });
                } else if (o.kind === 'whirl' && ski.airT <= 0 && ski.invuln <= 0 && Math.hypot(o.x - ski.x, o.y - ski.y) < 32) {
                    o.hit = true; lives--; ski.invuln = 1.4;
                    safeSfx('explosion');
                    popups.push({ x: ski.x, y: ski.y - 26, text: '🌀 WHIRLPOOL! -1 🌊', color: '#f87171', life: 42 });
                    if (lives <= 0) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        best = saveBestScore(BEST_KEY, score, 'jetski-best');
                        const bon = Math.floor(score / 75);
                        if (bon > 0) safeCoins(bon, 'Cube Jet Ski!', 'jetski', false);
                        safeSfx('crash');
                        updateHud();
                        draw('🌊 WIPEOUT!', `Cleared ${gates} Slalom Gates • Score: ${score}`, '#38bdf8');
                        return;
                    }
                }
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 30 * dt; popups[i].life -= dt * 60;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'jetski-best');
            updateHud();
        }

        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.56, F: 560, fit: [20, 40, W - 20, H - 24, 2, 116] }) : null;
        let way = 0, wasAt = 0;
        const place = (e) => { const q = getCanvasPoint(canvas, e); return S ? S.ground(q) : q; };
        function sky() { S.sky('#2f8fe6', '#d9f1ff', 170); const r = S.dice(6); for (let i = 0; i < 7; i++) { const x = r() * W, y = 16 + r() * 60, w = 30 + r() * 40; for (let k = 0; k < 8; k++) { ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.arc(x + (r() - 0.5) * w * 2, y + (r() - 0.5) * 10, 8 + r() * 14, 0, Math.PI * 2); ctx.fill(); } } for (let i = 0; i < 8; i++) { const x = -420 + i * 200, h = 150 + (i * 67) % 120; S.face([[x - 190, -1500, 0], [x, -1500, h], [x + 200, -1500, 0]], '#7fa6bf'); } S.face(S.flat(-1600, -1500, W + 1600, H + 200, -1), '#4fa552'); S.face(S.flat(20, -1500, W - 20, H + 200, 0), '#1583c4'); }
        function draw(overlayTitle = '', overlaySub = '', accent = '#06b6d4') {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            way += ((scroll - wasAt) % 60 + 60) % 60; wasAt = scroll;
            S.begin(); S.still('sky', sky); const t = S.clock, FAR = -900, SPAN = H + 140 - FAR, run = (y0) => ((y0 + way) % SPAN + SPAN) % SPAN + FAR;
            // waves that come to you: light tops, dark valleys, white glitter
            const light = [], dark = [], white = []; for (let i = 0; i < 130; i++) { const y = run(i * 97.3), x = 40 + (i * 83.7) % (W - 80), w = 16 + (i * 13) % 30, b = Math.sin(t * 2 + i) * 4; (i % 5 === 0 ? white : i % 2 ? light : dark).push([[x - w, y, 0.4], [x, y - 4 - b * 0.4, 0.4], [x + w, y, 0.4], [x, y + 5 + b * 0.4, 0.4]]); } S.many(dark, 'rgba(8,70,130,0.35)'); S.many(light, 'rgba(120,214,250,0.35)'); S.many(white, 'rgba(255,255,255,0.38)');
            for (const s of [0, 1]) { const x = s ? W - 34 : 34, d = s ? 1 : -1, foam = []; S.face(S.flat(Math.min(x, x + d * 34), FAR, Math.max(x, x + d * 34), H + 140, 1), '#f0d79a'); for (let i = 0; i < 40; i++) { const y = run(i * 31); foam.push(S.flat(x - 3 + Math.sin(i + t * 2) * 4, y, x + 5 + Math.sin(i * 2 + t * 2) * 4, y + 24, 1.4)); } S.many(foam, 'rgba(255,255,255,0.75)'); }
            for (let k = 0; k < 22; k++) { const s = k % 2, y = run(k * 74), x = s ? W + 14 + (k * 31) % 70 : -14 - (k * 31) % 70; if (y > H + 60) continue; S.add(x, y, 10, () => S.sprite(k % 4 < 2 ? 'palm' : 'tree', x, y, 0, 96 + (k * 17) % 34, { shadow: 0.2 })); }
            for (const wk of wake) { const r = 8 + (0.45 - wk.life) * 46; S.add(wk.x, wk.y, -30, () => { S.band(wk.x, wk.y, 0.8, r * 0.55, r, `rgba(255,255,255,${wk.life * 1.5})`, 1, 14); }, true); }
            for (const o of objs) {
                if (o.kind === 'gate') { const y = o.y, bob = (q) => Math.sin(t * 3 + q) * 2; for (const d of [-1, 1]) { const x = o.x + d * o.w / 2, z = bob(x); S.add(x, y, 16, () => { S.band(x, y, 0.8, 12, 16, 'rgba(255,255,255,0.7)', 1, 16); S.pipe(x, y, z, 11, 11, 9, '#ef4444', 14); S.pipe(x, y, z + 9, 11, 8, 8, '#ffffff', 14); S.cone(x, y, z + 17, 8, 20, o.hit ? '#22c55e' : '#ef4444', 14); S.ball(x, y, z + 39, 4, '#fde047'); }); } S.add(o.x, y - 1, 30, () => { const n = 8, q = (k) => { const u = k / n; return [o.x - o.w / 2 + o.w * u, y, 40 - Math.sin(u * Math.PI) * 9]; }; for (let k = 0; k < n; k++) { const a = q(k), b = q(k + 1); S.face([a, b, [(a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2 - 13]], o.hit ? '#4ade80' : S.CUBE[k % 6]); } }); }
                else if (o.kind === 'ramp') S.add(o.x, o.y, 10, () => { const { x, y } = o, w = 25, a = y + 26, b = y - 24, h = 21; S.band(x, y, 0.8, 32, 38, 'rgba(255,255,255,0.55)', 1, 20); for (const s of [-1, 1]) S.face([[x + s * w, a, 0], [x + s * w, b, 0], [x + s * w, b, h]], '#b45309'); S.face([[x - w, a, 1], [x + w, a, 1], [x + w, b, h], [x - w, b, h]], '#f97316', '#fde047', 2); for (const k of [0.15, 0.5]) { const m = (u, v) => [x + u * w, a + (b - a) * v, 1 + (h - 1) * v + 0.4]; S.face([m(-0.6, k), m(0, k + 0.3), m(0.6, k), m(0.6, k + 0.12), m(0, k + 0.42), m(-0.6, k + 0.12)], '#ffffff'); } });
                else S.add(o.x, o.y, -34, () => { const { x, y, r } = o; S.face(S.disc(x, y, 0.7, r + 10, 26), 'rgba(12,84,150,0.75)'); for (let k = 0; k < 5; k++) S.face(S.disc(x, y, 0.8 + k * 0.05, (r + 4) * (1 - k * 0.19), 24), ['#1a6fb0', '#125a96', '#0d467a', '#08325c', '#041c38'][k]); const l = []; for (let a = 0; a < 4; a++) for (let k = 0; k < 9; k++) { const u = k / 9, v = (k + 1) / 9, g = a * Math.PI / 2 - t * 5, q = (m, d) => [x + Math.cos(g + m * 4) * (r + 6) * (1 - m * 0.85) * d, y + Math.sin(g + m * 4) * (r + 6) * (1 - m * 0.85) * d, 1.2]; l.push([q(u, 1), q(v, 1), q(v, 0.86), q(u, 0.86)]); } S.many(l, 'rgba(225,246,255,0.85)'); }, true);
            }
            const jump = ski.airT > 0 ? Math.sin(ski.airT / 0.85 * Math.PI) : 0, z = jump * 62 + 3 + Math.sin(t * 6) * 1.2, turn = S.clamp(ski.vx / 340, -1, 1), yaw = -Math.PI / 2 + turn * 0.34, tilt = ski.airT > 0 ? -0.35 + (0.85 - ski.airT) * 0.8 : -0.06;
            S.add(ski.x, ski.y, -20, () => S.shadow(ski.x, ski.y, 0.9, 22 - jump * 7, 0.34), true);
            if (!(ski.invuln > 0 && Math.floor(ski.invuln * 12) % 2 === 0)) {
                S.add(ski.x, ski.y - 1, z + 6, () => { const f = S.frame(ski.x, ski.y, z, yaw, tilt, turn * 0.34), y = '#facc15', q = '#e2e8f0'; f.put(-4, 0, 4, 22, 15, 4, q).put(22, 0, 5.5, 8, 10, 3.4, q, null, -0.18).put(-4, 0, 9.6, 21, 13, 2.4, y).put(15, 0, 12, 9, 9, 3.6, y, null, 0.25).put(-10, 0, 14, 12, 4, 3, '#1f2937').put(9, 0, 19, 1.6, 1.6, 4, '#334155').put(8, 0, 23, 1.6, 12, 1.4, '#111827').put(17, 0, 16.4, 4, 5, 0.8, '#7dd3fc', null, 0.4).put(-24, 0, 5, 3, 5, 3, '#334155'); for (const s of [-1, 1]) f.put(-2, s * 15, 6.6, 18, 0.5, 1.4, '#ef4444'); f.draw(); if (ski.airT <= 0) for (let k = 0; k < 7; k++) { const p = f.at(-30 - k * 4, Math.sin(k * 9 + t * 30) * 6, 4 + Math.abs(Math.sin(k * 5 + t * 24)) * 12); S.ball(p[0], p[1], p[2], 4.5 - k * 0.4, '#f2fbff'); } });
                S.person({ x: ski.x - Math.cos(yaw) * 8, y: ski.y - Math.sin(yaw) * 8, z: z + 6, me: true, size: 0.86, shirt: '#ef4444', armor: '#fb923c', pants: '#0f172a', pose: 'ride', stance: 0.3, lean: 0.24 + jump * 0.1, noShadow: true, face: yaw }, canvas);
            }
            S.end(); ctx.save(); for (const pp of popups) S.words(pp.text, pp.x, pp.y, 66, 17, pp.color); ctx.restore();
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
            objs = []; ski = { x: W / 2, y: H - 94, vx: 0, airT: 0, invuln: 0 }; updateHud();
            draw('🌊 CUBE JET SKI!', 'Slide finger or A/D to weave through Buoy Gates, hit Jump Ramps & dodge Whirlpools!', '#06b6d4');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startJetskiGame(); return; }
            if (paused) { togglePauseJetski(); return; }
            ptrX = place(e).x;
        });
        canvas.addEventListener('pointermove', (e) => { if (active && !paused && (e.buttons > 0 || e.pointerType === 'touch')) ptrX = place(e).x; });
        canvas.addEventListener('pointerup', () => { ptrX = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('jetski') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.l = true; ptrX = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.r = true; ptrX = null; }
            if (e.key === ' ' && !active) { e.preventDefault(); startJetskiGame(); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
        });

        global.startJetskiGame = startJetskiGame;
        global.togglePauseJetski = togglePauseJetski;
        registerGame('jetski', {
            start: startJetskiGame, togglePause: togglePauseJetski,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 60: 🧪 CUBE COLOR SORT (RUBIK'S TUBE POURING PUZZLE!)
    // Tap a tube then tap another to pour matching Rubik's colors until sorted!
    // =========================================================================
    (function initColorsortGame() {
        const canvas = document.getElementById('canvas-colorsort');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_colorsort_best';
        const PALETTE = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#f97316', '#a855f7', '#ec4899'];

        let active = false, paused = false;
        let score = 0, best = readBestScore(BEST_KEY), level = 1, moves = 0;
        let tubes = [], selected = -1, history = [];

        function mulberry32Color(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) | t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
        function progLoadColor(id, def) {
            try {
                if (global.CubeProgress && typeof global.CubeProgress.load === 'function') return global.CubeProgress.load(id, def);
                const v = parseInt(localStorage.getItem('cube_prog_' + id), 10);
                return Number.isFinite(v) && v >= 1 ? v : def;
            } catch (_) { return def; }
        }
        function progSaveColor(id, v) {
            try {
                if (global.CubeProgress && typeof global.CubeProgress.save === 'function') global.CubeProgress.save(id, v);
                else localStorage.setItem('cube_prog_' + id, String(v));
            } catch (_) {}
        }
        function isSolvedTubes(ts) {
            return ts.every(t => t.length === 0 || (t.length === 4 && t.every(c => c === t[0])));
        }
        // Every generated board is proven solvable before play: random boards must pass an internal
        // DFS solver, and the fallback boards are built from split-swap pairs that are solvable by
        // construction (pour the borrowed run to an empty tube, pour the partner run home, pour back).
        function solveWaterSort(startTs, maxNodes) {
            const ts = startTs.map(t => t.slice());
            const vis = new Set();
            let nodes = 0, aborted = false;
            const keyOf = () => ts.map(t => t.join(',')).sort().join('|');
            function dfs() {
                if (aborted) return false;
                if (isSolvedTubes(ts)) return true;
                if (++nodes > maxNodes) { aborted = true; return false; }
                const k = keyOf();
                if (vis.has(k)) return false;
                vis.add(k);
                const moves = [];
                for (let i = 0; i < ts.length; i++) {
                    const src = ts[i];
                    if (!src.length) continue;
                    const top = src[src.length - 1];
                    let run = 0;
                    for (let x = src.length - 1; x >= 0 && src[x] === top; x--) run++;
                    if (run === 4) continue; // completed tube stays locked
                    for (let j = 0; j < ts.length; j++) {
                        if (j === i) continue;
                        const dst = ts[j];
                        if (dst.length >= 4) continue;
                        if (dst.length === 0) {
                            if (run === src.length) continue; // whole-tube relocation is pointless
                            moves.push({ i, j, run, score: 1 });
                        } else if (dst[dst.length - 1] === top) {
                            moves.push({ i, j, run, score: dst.length + run === 4 ? 3 : 2 });
                        }
                    }
                }
                moves.sort((a, b) => b.score - a.score);
                for (const m of moves) {
                    for (let n = 0; n < m.run; n++) ts[m.j].push(ts[m.i].pop());
                    if (dfs()) return true;
                    for (let n = 0; n < m.run; n++) ts[m.i].push(ts[m.j].pop());
                    if (aborted) return false;
                }
                return false;
            }
            const ok = dfs();
            return { solvable: ok && !aborted, nodes, aborted };
        }

        function pairSwapBoard(lv, rng) {
            const colorsCount = Math.min(6, 3 + Math.floor((lv + 1) / 2));
            const ts = [];
            for (let c = 0; c < colorsCount; c++) ts.push([c, c, c, c]);
            for (let i = 0; i + 1 < colorsCount; i += 2) {
                const k = 1 + Math.floor(rng() * 3); // borrowed run length 1..3
                const a = ts[i][0], b = ts[i + 1][0];
                ts[i] = [...Array(4 - k).fill(a), ...Array(k).fill(b)];
                ts[i + 1] = [...Array(4 - k).fill(b), ...Array(k).fill(a)];
            }
            ts.push([], []);
            for (let i = ts.length - 1; i > 0; i--) {
                const j = Math.floor(rng() * (i + 1));
                [ts[i], ts[j]] = [ts[j], ts[i]];
            }
            return ts;
        }

        function scrambleTubes(lv, rng) {
            const colorsCount = Math.min(6, 3 + Math.floor((lv + 1) / 2));
            for (let attempt = 0; attempt < 8; attempt++) {
                const pool = [];
                for (let c = 0; c < colorsCount; c++) for (let k = 0; k < 4; k++) pool.push(c);
                for (let i = pool.length - 1; i > 0; i--) {
                    const j = Math.floor(rng() * (i + 1));
                    [pool[i], pool[j]] = [pool[j], pool[i]];
                }
                const ts = [];
                for (let i = 0; i < colorsCount; i++) ts.push(pool.slice(i * 4, i * 4 + 4));
                ts.push([], []);
                if (isSolvedTubes(ts)) continue;
                if (solveWaterSort(ts, 60000).solvable) return ts;
            }
            for (let attempt = 0; attempt < 40; attempt++) {
                const ts = pairSwapBoard(lv, rng);
                if (!isSolvedTubes(ts)) return ts;
            }
            return pairSwapBoard(lv, rng);
        }

        // ---- 🌐 Online Host/Join Race to Level 12 (winner takes 300 coins) ----
        // Hidden progress: boards and levels are NEVER synced between players — only the shared
        // seed (so both get identical boards) and the final winner claim ever travel.
        const RACE_WIN_LEVEL = 12, RACE_WIN_COINS = 300;
        const MODE_BTN = { x: 14, y: 52, w: 196, h: 34 };
        let onlineRace = false, onlineRole = 'none', onlineSeed = 0, onlineOver = false, onlineWinner = 0, onlinePaid = false, onlineClaimSeq = 0;

        function updateHud() {
            setElText('colorsort-score', score);
            setElText('colorsort-level', level);
            setElText('colorsort-moves', moves);
            setElText('colorsort-best', best);
        }

        function generateLevel(lv) {
            level = lv; moves = 0; selected = -1; history = [];
            tubes = scrambleTubes(lv, Math.random);
            if (!onlineRace) progSaveColor('colorsort', lv);
            updateHud();
            draw();
        }

        function isSolved() {
            return isSolvedTubes(tubes);
        }

        function undoMove() {
            if (!active || paused || history.length === 0) return;
            tubes = history.pop();
            selected = -1;
            safeSfx('brick');
            draw();
        }

        function clickTube(idx) {
            if (!active || paused) return;
            if (onlineRace && onlineOver) return; // 🏁 race finished: board is frozen for both players
            if (selected === -1) {
                if (tubes[idx].length > 0) { selected = idx; safeSfx('brick'); draw(); }
                return;
            }
            if (selected === idx) { selected = -1; draw(); return; }
            const src = tubes[selected], dst = tubes[idx];
            const top = src[src.length - 1];
            if (dst.length < 4 && (dst.length === 0 || dst[dst.length - 1] === top)) {
                history.push(tubes.map(t => t.slice()));
                while (src.length > 0 && src[src.length - 1] === top && dst.length < 4) {
                    dst.push(src.pop());
                }
                moves++;
                selected = -1;
                safeSfx('score');
                if (isSolved()) {
                    if (onlineRace) { onlineSolvedLevel(); return; }
                    const pts = Math.max(100, 260 - moves * 4);
                    score += pts;
                    best = saveBestScore(BEST_KEY, score, 'colorsort-best');
                    safeCoins(7, `Color Sort Level ${level} Clear!`, 'colorsort', false);
                    safeSfx('fanfare'); safeConfetti(22);
                    generateLevel(level + 1);
                    return;
                }
                updateHud(); draw();
            } else {
                selected = tubes[idx].length > 0 ? idx : -1;
                safeSfx('bonk');
                draw();
            }
        }

        function startColorsortGame() {
            if (playAgain('colorsort')) return;
            safeAudio();
            pauseOthers('colorsort');
            active = true; paused = false;
            score = 0;
            const pBtn = document.getElementById('btn-colorsort-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            onlineRace = false; onlineRole = 'none'; onlineSeed = 0; onlineOver = false; onlineWinner = 0; onlinePaid = false; onlineClaimSeq = 0;
            generateLevel(progLoadColor('colorsort', 1));
            safeSfx('fanfare');
        }

        function togglePauseColorsort() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-colorsort-pause');
            if (paused) {
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ COLOR SORT PAUSED', 'Press P or Resume to keep sorting!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                draw();
            }
        }

        function onlineBoardTubes(lv) {
            return scrambleTubes(lv, mulberry32Color(onlineSeed * 1000 + lv));
        }

        function initOnlineBoard() {
            level = 1; moves = 0; selected = -1; history = [];
            tubes = onlineBoardTubes(1);
            updateHud();
            draw();
        }

        function onlineSolvedLevel() {
            if (level >= RACE_WIN_LEVEL) { claimOnlineWin(); return; }
            level++;
            tubes = onlineBoardTubes(level);
            moves = 0; selected = -1; history = [];
            updateHud();
            draw();
        }

        function claimOnlineWin() {
            if (onlineOver) return;
            onlineOver = true;
            onlineWinner = onlineRole === 'host' ? 1 : 2;
            onlineClaimSeq++;
            if (!onlinePaid) {
                onlinePaid = true;
                safeCoins(RACE_WIN_COINS, '🏆 Color Sort Online Race Winner!', 'colorsort', false);
                safeConfetti(30);
            }
            safeSfx('fanfare');
            try { if (global.CubeJoin && typeof global.CubeJoin.pushNow === 'function') global.CubeJoin.pushNow('colorsort'); } catch (_) {}
            draw();
        }

        function openRaceLobby() {
            try {
                if (global.CubeJoin && typeof global.CubeJoin.openLobby === 'function') { global.CubeJoin.openLobby('colorsort'); return; }
            } catch (_) {}
            setElText('colorsort-status', '🌐 Online race: tap the 🏠 Host / Join button on this game to host or join with a room code!');
            safeSfx('bonk');
        }

        function getTubeRect(i) {
            const cnt = tubes.length;
            const tw = 56, th = 196, gap = Math.min(24, (W - 60 - cnt * tw) / Math.max(1, cnt - 1));
            const totalW = cnt * tw + (cnt - 1) * gap;
            const ox = (W - totalW) / 2;
            return { x: ox + i * (tw + gap), y: 165, w: tw, h: th };
        }

        let again3 = 0, last3 = []; // 🧊 while the colour flows, the 3D picture goes on
        function draw(overlayTitle = '', overlaySub = '', accent = '#22c55e') {
            const s3 = { rects: tubes.map((_, i) => getTubeRect(i)), tubes, pick: selected, palette: PALETTE, level, calm: !active }, real3D = tubes.length > 0 && look3D('colorsort', ctx, s3);
            last3 = [overlayTitle, overlaySub, accent];
            if (real3D && s3.more && !again3) again3 = requestAnimationFrame(() => { again3 = 0; if (isPanelActive('colorsort')) draw(...last3); });
            if (!real3D) { ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H); }
            ctx.fillStyle = '#fde047'; ctx.font = '900 19px DynaPuff, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText(`🧪 COLOR SORT LEVEL ${level} • Moves: ${moves}`, 20, 42);

            // 🌐 Online race button (top-left): opens the Host/Join lobby (no stretched split-screen!)
            ctx.fillStyle = '#7c3aed'; ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(MODE_BTN.x, MODE_BTN.y, MODE_BTN.w, MODE_BTN.h, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('👥 Online Race • 300🪙', MODE_BTN.x + MODE_BTN.w / 2, MODE_BTN.y + 22);

            // Undo & Restart buttons
            ctx.fillStyle = '#334155'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(W - 220, 16, 94, 36, 10); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.roundRect(W - 116, 16, 96, 36, 10); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffffff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('↩️ Undo', W - 173, 39);
            ctx.fillText('🔄 New', W - 68, 39);

            if (!real3D) for (let i = 0; i < tubes.length; i++) {
                const rc = getTubeRect(i);
                const lift = selected === i ? -22 : 0;
                ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
                ctx.strokeStyle = selected === i ? '#fde047' : '#94a3b8';
                ctx.lineWidth = selected === i ? 4 : 3;
                ctx.beginPath(); ctx.roundRect(rc.x, rc.y + lift, rc.w, rc.h, [6, 6, 26, 26]); ctx.fill(); ctx.stroke();

                const t = tubes[i];
                for (let k = 0; k < t.length; k++) {
                    const bx = rc.x + 6, by = rc.y + lift + rc.h - 14 - (k + 1) * 42;
                    ctx.fillStyle = PALETTE[t[k]]; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.roundRect(bx, by, rc.w - 12, 38, 8); ctx.fill(); ctx.stroke();
                }
            }
            ctx.fillStyle = real3D ? '#ffffff' : '#94a3b8'; ctx.font = '700 14px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('Tap one tube to lift its top Rubik color, then tap another tube to pour!', W / 2, H - 28);
            if (onlineRace) {
                ctx.fillStyle = 'rgba(46, 16, 101, 0.88)'; ctx.fillRect(0, 92, W, 36);
                ctx.fillStyle = '#ffffff'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center';
                const iWon = onlineWinner === (onlineRole === 'host' ? 1 : 2);
                ctx.fillText(onlineOver
                    ? (iWon ? '🏆 YOU WIN! +300 coins!' : '🏁 Race over — your rival reached Level 12 first!')
                    : `🏁 Online Race — first to clear Level ${RACE_WIN_LEVEL} wins 300 coins! Rival progress is hidden 🤫`,
                    W / 2, 115);
            }
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
        }

        function renderIdle() {
            generateLevel(progLoadColor('colorsort', 1));
            draw('🧪 CUBE COLOR SORT!', 'Tap tubes to pour matching Rubik colors until each filled tube holds 1 pure color!', '#22c55e');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startColorsortGame(); return; }
            if (paused) { togglePauseColorsort(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.x >= MODE_BTN.x && pt.x <= MODE_BTN.x + MODE_BTN.w && pt.y >= MODE_BTN.y && pt.y <= MODE_BTN.y + MODE_BTN.h) {
                openRaceLobby();
                return;
            }
            if (pt.y < 58 && pt.x > W - 224 && pt.x < W - 122) { undoMove(); return; }
            if (pt.y < 58 && pt.x >= W - 122) { generateLevel(level); safeSfx('brick'); return; }
            for (let i = 0; i < tubes.length; i++) {
                const rc = getTubeRect(i);
                if (pt.x >= rc.x - 6 && pt.x <= rc.x + rc.w + 6 && pt.y >= rc.y - 30 && pt.y <= rc.y + rc.h + 10) {
                    clickTube(i); break;
                }
            }
        });

        global.startColorsortGame = startColorsortGame;
        global.togglePauseColorsort = togglePauseColorsort;
        if (global.CubeProgress && typeof global.CubeProgress.register === 'function') {
            global.CubeProgress.register('colorsort', {
                restart() { onlineRace = false; onlineRole = 'none'; onlineSeed = 0; onlineOver = false; onlineWinner = 0; onlinePaid = false; score = 0; active = true; paused = false; generateLevel(1); }
            });
        }
        // 🌐 Online Host/Join race adapter: identical seeded boards, progress stays hidden,
        // first player to clear Level 12 wins 300 coins and the race stops immediately for both.
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('colorsort', {
                title: '🧪 Cube Color Sort Race',
                desc: '🏁 Online race: both players get the SAME boards, but you can NOT see your rival\'s progress! First to clear Level 12 wins 300 coins — the race stops the moment someone wins!',
                allowSolo: false,
                allowLocal2P: false,
                onStartMatch(ctxInfo) {
                    onlineRace = true;
                    onlineRole = (ctxInfo && ctxInfo.role === 'guest') ? 'guest' : 'host';
                    onlineOver = false; onlineWinner = 0; onlinePaid = false; onlineClaimSeq = 0;
                    active = true; paused = false;
                    if (onlineRole === 'host') {
                        onlineSeed = (Date.now() % 90000) + 1000;
                        initOnlineBoard();
                        try { if (typeof global.CubeJoin.pushNow === 'function') global.CubeJoin.pushNow('colorsort'); } catch (_) {}
                    } else {
                        onlineSeed = 0;
                        level = 1; moves = 0; selected = -1; history = []; tubes = [];
                        updateHud(); draw();
                    }
                    safeSfx('fanfare');
                },
                onStopMatch(info) {
                    onlineRace = false; onlineRole = 'none'; onlineSeed = 0;
                    onlineOver = false; onlineWinner = 0; onlinePaid = false; onlineClaimSeq = 0;
                    active = false; if (info && info.why) renderIdle();
                },
                packHostState() {
                    return { seed: onlineSeed, over: onlineOver, winner: onlineWinner };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.seed === 'number' && st.seed > 0 && onlineSeed !== st.seed) {
                        onlineSeed = st.seed;
                        initOnlineBoard();
                    }
                    if (st.over && !onlineOver) {
                        onlineOver = true;
                        onlineWinner = (typeof st.winner === 'number' && st.winner) ? st.winner : 1;
                        selected = -1;
                        draw();
                    }
                },
                packGuestInput() {
                    return { claimSeq: (onlineOver && onlineWinner === 2) ? onlineClaimSeq : 0 };
                },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    if (inp.claimSeq > 0 && !onlineOver) {
                        onlineOver = true;
                        onlineWinner = 2;
                        selected = -1;
                        try { if (typeof global.CubeJoin.pushNow === 'function') global.CubeJoin.pushNow('colorsort'); } catch (_) {}
                        draw();
                    }
                }
            });
        }
        registerGame('colorsort', {
            start: startColorsortGame, togglePause: togglePauseColorsort,
            stop() { active = false; paused = false; },
            isActive: () => active, isPaused: () => paused, renderIdle,
            _testOnlineState: () => ({ race: onlineRace, role: onlineRole, seed: onlineSeed, level, moves, over: onlineOver, winner: onlineWinner, paid: onlinePaid, tubes: tubes.map(t => t.slice()) }),
            _testTapTube: (idx) => clickTube(idx),
            _testSetOnlineNearWin() {
                tubes = [[0, 0, 0, 0], [1, 1, 1, 1], [2, 2, 2, 2], [3, 3, 3, 4], [4, 4, 4, 3], [5, 5, 5, 5], [], []];
                level = RACE_WIN_LEVEL; moves = 0; selected = -1; history = [];
                draw();
            },
            _testGenerateLevel: generateLevel,
            _testSolve: (ts) => solveWaterSort(ts, 200000),
            _testState: () => ({ level, moves, score, tubes: tubes.map(t => t.slice()) }),
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    // =========================================================================
    // GAME 61: 🐉 CUBE DRAGON FLIGHT (FIRE-BREATHING SKY SHOOTER!)
    // Fly a golden Cube Dragon, collect 🔥 Fire Orbs for Triple Breath & slay Wyverns!
    // =========================================================================
    (function initDragonGame() {
        const canvas = document.getElementById('canvas-dragon');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_dragon_best';

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1, lives = 4, power = 1;
        let me = { x: 110, y: H / 2, invuln: 1.2 };
        let flames = [], foes = [], orbs = [], eShots = [], fireCd = 0, spawnT = 0, scroll = 0;
        let ptrTarget = null, keys = { l: false, r: false, u: false, d: false };

        function updateHud() {
            setElText('dragon-score', score);
            setElText('dragon-wave', wave);
            setElText('dragon-lives', lives > 0 ? '🔥'.repeat(lives) : '💀');
            setElText('dragon-best', best);
        }

        function startDragonGame() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers('dragon');
            active = true; paused = false;
            score = 0; wave = 1; lives = 4; power = 1;
            me = { x: 110, y: H / 2, invuln: 1.4 };
            flames = []; foes = []; orbs = []; eShots = []; spawnT = 0.5; ptrTarget = null;
            const pBtn = document.getElementById('btn-dragon-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseDragon() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-dragon-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ DRAGON FLIGHT PAUSED', 'Press P or Resume to unleash fire!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            scroll = (scroll + 110 * dt) % W;
            if (me.invuln > 0) me.invuln = Math.max(0, me.invuln - dt);

            let ix = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            let iy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
            if (ix === 0 && iy === 0 && ptrTarget) {
                const dx = ptrTarget.x - me.x, dy = ptrTarget.y - me.y, d = Math.hypot(dx, dy);
                if (d > 8) { ix = dx / d; iy = dy / d; }
            }
            me.x = Math.max(42, Math.min(W * 0.65, me.x + ix * 290 * dt));
            me.y = Math.max(42, Math.min(H - 42, me.y + iy * 290 * dt));

            // Continuous Dragon Flame Breath!
            fireCd -= dt;
            if (fireCd <= 0) {
                fireCd = 0.17;
                flames.push({ x: me.x + 26, y: me.y, vx: 520, vy: 0 });
                if (power >= 2) { flames.push({ x: me.x + 22, y: me.y - 10, vx: 500, vy: -75 }); flames.push({ x: me.x + 22, y: me.y + 10, vx: 500, vy: 75 }); }
                if (power >= 3) { flames.push({ x: me.x + 18, y: me.y - 16, vx: 470, vy: -155 }); flames.push({ x: me.x + 18, y: me.y + 16, vx: 470, vy: 155 }); }
            }

            // Spawn Sky Foes & Wyvern Bosses!
            spawnT -= dt;
            if (spawnT <= 0) {
                const isBoss = foes.length === 0 && score >= wave * 450;
                if (isBoss) {
                    foes.push({ x: W + 45, y: H / 2, vx: -55, hp: 18 + wave * 8, maxHp: 18 + wave * 8, r: 42, boss: true, shootT: 1.1 });
                    spawnT = 2.8;
                } else {
                    foes.push({ x: W + 24, y: 55 + Math.random() * (H - 110), vx: -(125 + wave * 15 + Math.random() * 60), hp: 2 + Math.floor(wave / 2), maxHp: 2 + Math.floor(wave / 2), r: 22, boss: false, shootT: 1.4 + Math.random() });
                    spawnT = Math.max(0.45, 1.05 - wave * 0.06);
                }
            }

            for (let i = flames.length - 1; i >= 0; i--) {
                const fl = flames[i];
                fl.x += fl.vx * dt; fl.y += fl.vy * dt;
                if (fl.x > W + 20 || fl.y < -20 || fl.y > H + 20) { flames.splice(i, 1); continue; }
                for (let j = foes.length - 1; j >= 0; j--) {
                    const f = foes[j];
                    if (Math.hypot(fl.x - f.x, fl.y - f.y) < f.r + 10) {
                        flames.splice(i, 1); f.hp--;
                        if (f.hp <= 0) {
                            foes.splice(j, 1);
                            score += f.boss ? 420 : 55;
                            safeSfx('explosion');
                            if (f.boss) {
                                wave++;
                                safeCoins(10, `Slayed Sky Wyvern Wave ${wave - 1}!`, 'dragon', false);
                                safeConfetti(26);
                                orbs.push({ x: f.x, y: f.y });
                            } else if (Math.random() < 0.18) {
                                orbs.push({ x: f.x, y: f.y });
                            }
                        }
                        break;
                    }
                }
            }

            for (let i = foes.length - 1; i >= 0; i--) {
                const f = foes[i];
                if (f.boss) {
                    if (f.x > W - 110) f.x += f.vx * dt;
                    f.y = H / 2 + Math.sin(performance.now() * 0.0022) * 145;
                } else {
                    f.x += f.vx * dt;
                }
                f.shootT -= dt;
                if (f.shootT <= 0 && f.x < W - 20) {
                    f.shootT = f.boss ? 0.85 : 2.1;
                    const a = Math.atan2(me.y - f.y, me.x - f.x);
                    eShots.push({ x: f.x - f.r, y: f.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260 });
                }
                if (me.invuln <= 0 && Math.hypot(me.x - f.x, me.y - f.y) < f.r + 18) {
                    lives--; me.invuln = 1.4; safeSfx('explosion');
                }
                if (f.x < -50) foes.splice(i, 1);
            }

            for (let i = eShots.length - 1; i >= 0; i--) {
                const s = eShots[i];
                s.x += s.vx * dt; s.y += s.vy * dt;
                if (me.invuln <= 0 && Math.hypot(s.x - me.x, s.y - me.y) < 22) {
                    eShots.splice(i, 1); lives--; me.invuln = 1.4; safeSfx('explosion');
                    continue;
                }
                if (s.x < -20 || s.y < -20 || s.y > H + 20) eShots.splice(i, 1);
            }

            for (let i = orbs.length - 1; i >= 0; i--) {
                orbs[i].x -= 110 * dt;
                if (Math.hypot(orbs[i].x - me.x, orbs[i].y - me.y) < 34) {
                    orbs.splice(i, 1); power = Math.min(3, power + 1); score += 90;
                    safeSfx('fanfare');
                } else if (orbs[i].x < -20) orbs.splice(i, 1);
            }

            if (lives <= 0) {
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, 'dragon-best');
                const bon = Math.floor(score / 70);
                if (bon > 0) safeCoins(bon, 'Cube Dragon Flight!', 'dragon', false);
                safeSfx('crash');
                updateHud();
                draw('🐉 DRAGON DOWN!', `Reached Sky Wave ${wave} • Score: ${score}`, '#f97316');
                return;
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'dragon-best');
            updateHud();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#f97316') {
            const real3D = look3D('dragon', ctx, { me, foes, flames, orbs, shots: eShots, scroll, live: active, skin: skin3D() });
            if (!real3D) {
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#1e1b4b'); sky.addColorStop(0.55, '#7c2d12'); sky.addColorStop(1, '#ea580c');
            ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
            // Scrolling sky clouds
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            for (let i = 0; i < 6; i++) {
                const cx = (i * 155 - scroll + W * 2) % (W + 140) - 70;
                ctx.beginPath(); ctx.ellipse(cx, 75 + (i % 3) * 140, 56, 20, 0, 0, Math.PI * 2); ctx.fill();
            }
            // Orbs
            for (const o of orbs) {
                ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(o.x, o.y, 13, 0, Math.PI * 2); ctx.fill();
                ctx.font = '900 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔥', o.x, o.y + 5);
            }
            // Dragon Flames
            for (const fl of flames) {
                ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.arc(fl.x, fl.y, 7, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(fl.x + 2, fl.y, 3.5, 0, Math.PI * 2); ctx.fill();
            }
            for (const s of eShots) {
                ctx.fillStyle = '#c084fc'; ctx.beginPath(); ctx.arc(s.x, s.y, 6, 0, Math.PI * 2); ctx.fill();
            }
            // Sky Foes & Boss Wyverns
            for (const f of foes) {
                drawMiniCubie(ctx, f.x, f.y, f.r * 1.7, {
                    body: f.boss ? '#581c87' : '#312e81',
                    stickers: f.boss ? ['#a855f7', '#ef4444', '#facc15', '#ec4899'] : ['#6366f1', '#f43f5e', '#38bdf8', '#a855f7'],
                    stroke: f.boss ? '#fde047' : '#ffffff', lookX: -2.5, model: 'dragon', flip: true, grow: f.boss ? 1.7 : 1.55, colors: f.boss ? ['#7b2cbf', '#ff5d8f'] : ['#3f4bd8', '#49c6ff']
                });
                if (f.boss) {
                    ctx.fillStyle = '#1e293b'; ctx.fillRect(f.x - 42, f.y - f.r - 16, 84, 8);
                    ctx.fillStyle = '#ef4444'; ctx.fillRect(f.x - 42, f.y - f.r - 16, 84 * (f.hp / f.maxHp), 8);
                }
            }
            // Golden Cube Dragon
            if (me.invuln <= 0 || Math.floor(me.invuln * 12) % 2 === 0) {
                // Flapping Dragon Wing!
                const flap = Math.sin(performance.now() * 0.018) * 16;
                if (global.CubeProps?.draw(ctx, 'dragon', me.x, me.y + flap * 0.12, 78, { colors: ['#f2a413', '#ff5a1f'], angle: flap * 0.004, sy: 1 + flap * 0.006 })) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
                ctx.fillStyle = '#f59e0b';
                ctx.beginPath(); ctx.moveTo(me.x - 10, me.y); ctx.lineTo(me.x - 32, me.y - 24 + flap); ctx.lineTo(me.x + 8, me.y - 12); ctx.closePath(); ctx.fill();
                drawMiniCubie(ctx, me.x, me.y, 34, { useSkin: true, body: '#b45309', stickers: ['#facc15', '#f97316', '#ef4444', '#fde047'], stroke: '#fef08a', lookX: 2.5 });
            }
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
            me = { x: 110, y: H / 2, invuln: 0 }; foes = []; flames = []; updateHud();
            draw('🐉 CUBE DRAGON FLIGHT!', 'Drag finger or WASD to soar & breathe fire • Grab 🔥 Orbs for 5-way Spread Flame!', '#f97316');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startDragonGame(); return; }
            if (paused) { togglePauseDragon(); return; }
            ptrTarget = getCanvasPoint(canvas, e);
        });
        canvas.addEventListener('pointermove', (e) => { if (active && !paused && (e.buttons > 0 || e.pointerType === 'touch')) ptrTarget = getCanvasPoint(canvas, e); });
        canvas.addEventListener('pointerup', () => { ptrTarget = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('dragon') || isTypingTarget(e)) return;
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); keys.l = true; ptrTarget = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); keys.r = true; ptrTarget = null; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); keys.u = true; ptrTarget = null; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); keys.d = true; ptrTarget = null; }
            if (e.key === ' ' && !active) { e.preventDefault(); startDragonGame(); }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
        });

        global.startDragonGame = startDragonGame;
        global.togglePauseDragon = togglePauseDragon;
        registerGame('dragon', {
            start: startDragonGame, togglePause: togglePauseDragon,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
    })();

    Extra.initAll();
})(window);
