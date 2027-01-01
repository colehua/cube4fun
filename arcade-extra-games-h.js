// =========================================================================
// 🧠 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK H (12 BRAIN, STRATEGY & ARCADE CLASSICS!)
// 1. mine (Cube Minesweeper)        2. connect4 (Cube Connect 4)
// 3. battleship (Naval Battleship)  4. checkers (Turbo Checkers)
// 5. memory (Treasure Grid Raid)    6. pipes (Neon Pipe Plumber)
// 7. blocks (Block Blast 8x8)       8. wordle (Cube Word Dash)
// 9. mahjong (Tile Match Zen)      10. sudoku (Mini Speed Sudoku)
// 11. nonogram (Pixel Picross)     12. tower (Physics Bridge Stack)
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
    const look3D = (id, ctx, state) => Boolean(global.Look3D && global.Look3D.draw(id, ctx, ctx.canvas.width, ctx.canvas.height, state));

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
            g.gain.setValueAtTime(Math.max(0.001, gain), ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start();
            osc.stop(ac.currentTime + dur);
        } catch (_) {}
    }

    function playChord(freqs, dur = 0.16, type = 'triangle', gain = 0.08) {
        for (let i = 0; i < freqs.length; i++) {
            playTone(freqs[i], dur + i * 0.03, type, gain);
        }
    }

    function clamp(v, lo, hi) {
        return v < lo ? lo : v > hi ? hi : v;
    }

    function inRect(pt, r) {
        return pt && r && pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
    }

    function rRect(ctx, x, y, w, h, r) {
        const rad = Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2);
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, rad);
        } else {
            ctx.moveTo(x + rad, y);
            ctx.lineTo(x + w - rad, y);
            ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
            ctx.lineTo(x + w, y + h - rad);
            ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
            ctx.lineTo(x + rad, y + h);
            ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
            ctx.lineTo(x, y + rad);
            ctx.quadraticCurveTo(x, y, x + rad, y);
            ctx.closePath();
        }
    }

    function setPauseBtn(id, isPaused) {
        const pBtn = document.getElementById('btn-' + id + '-pause');
        if (!pBtn) return;
        if (isPaused) {
            pBtn.classList.add('paused');
            pBtn.textContent = '▶ Resume';
        } else {
            pBtn.classList.remove('paused');
            pBtn.textContent = '⏸️ Pause';
        }
    }

    function drawDarkBg(ctx, W, H, topCol = '#0b1120', botCol = '#111c33', gridCol = 'rgba(56, 189, 248, 0.055)') {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, topCol);
        grad.addColorStop(1, botCol);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = gridCol;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 24; x < W; x += 36) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = 24; y < H; y += 36) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
    }

    function drawPillBtn(ctx, rect, label, opts = {}) {
        const bg = opts.bg || '#1e293b';
        const stroke = opts.stroke || '#38bdf8';
        const textCol = opts.textCol || '#f8fafc';
        const font = opts.font || '800 14px Outfit, sans-serif';
        ctx.save();
        if (opts.glow) {
            ctx.shadowColor = stroke;
            ctx.shadowBlur = opts.glow;
        }
        ctx.fillStyle = bg;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = opts.lineWidth || 2;
        rRect(ctx, rect.x, rect.y, rect.w, rect.h, opts.radius || 11);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = textCol;
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
        ctx.restore();
    }

    function createFX() {
        const sparks = [];
        const popups = [];
        const rings = [];
        let shake = 0;
        return {
            burst(x, y, col, n = 12, spd = 190) {
                for (let i = 0; i < n; i++) {
                    const a = Math.random() * Math.PI * 2;
                    const s = spd * (0.35 + Math.random() * 0.75);
                    sparks.push({
                        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
                        col, sz: 2.5 + Math.random() * 3.5,
                        life: 0.35 + Math.random() * 0.38, maxLife: 0.72
                    });
                }
                if (sparks.length > 180) sparks.splice(0, sparks.length - 180);
            },
            ring(x, y, col, maxR = 46, dur = 0.42) {
                rings.push({ x, y, col, r: 6, maxR, life: dur, maxLife: dur });
            },
            popup(x, y, text, col = '#fde047', size = 16) {
                popups.push({ x, y, text, col, size, vy: -46, life: 1.05, maxLife: 1.05 });
                if (popups.length > 24) popups.shift();
            },
            shake(amt = 7) {
                shake = Math.max(shake, amt);
            },
            update(dt) {
                if (shake > 0) shake = Math.max(0, shake - dt * 28);
                for (let i = sparks.length - 1; i >= 0; i--) {
                    const p = sparks[i];
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.vy += 320 * dt;
                    p.life -= dt;
                    if (p.life <= 0) sparks.splice(i, 1);
                }
                for (let i = rings.length - 1; i >= 0; i--) {
                    const r = rings[i];
                    r.life -= dt;
                    const t = 1 - Math.max(0, r.life / r.maxLife);
                    r.r = 6 + (r.maxR - 6) * t;
                    if (r.life <= 0) rings.splice(i, 1);
                }
                for (let i = popups.length - 1; i >= 0; i--) {
                    const pp = popups[i];
                    pp.y += pp.vy * dt;
                    pp.vy *= 0.94;
                    pp.life -= dt;
                    if (pp.life <= 0) popups.splice(i, 1);
                }
            },
            applyShake(ctx) {
                if (shake > 0.2) {
                    ctx.translate((Math.random() - 0.5) * shake * 2, (Math.random() - 0.5) * shake * 2);
                }
            },
            draw(ctx) {
                ctx.save();
                for (const r of rings) {
                    const a = clamp(r.life / r.maxLife, 0, 1);
                    ctx.globalAlpha = a * 0.85;
                    ctx.strokeStyle = r.col;
                    ctx.lineWidth = 3 * a + 1;
                    ctx.beginPath();
                    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
                    ctx.stroke();
                }
                for (const p of sparks) {
                    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
                    ctx.fillStyle = p.col;
                    ctx.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
                }
                ctx.globalAlpha = 1;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                for (const pp of popups) {
                    ctx.globalAlpha = clamp(pp.life / (pp.maxLife * 0.5), 0, 1);
                    ctx.font = `900 ${pp.size}px Outfit, sans-serif`;
                    ctx.strokeStyle = '#020617';
                    ctx.lineWidth = 4;
                    ctx.strokeText(pp.text, pp.x, pp.y);
                    ctx.fillStyle = pp.col;
                    ctx.fillText(pp.text, pp.x, pp.y);
                }
                ctx.restore();
            },
            clear() {
                sparks.length = 0;
                popups.length = 0;
                rings.length = 0;
                shake = 0;
            }
        };
    }

    // =========================================================================
    // GAME 1: 🚩 CUBE MINESWEEPER (`mine`)
    // Safe first click + BFS domino zero-cascade + Flag Mode toggle + 3+ Stages!
    // =========================================================================
    (function initMineGame() {
        const ID = 'mine';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_mine_best';
        const NUM_COLS = ['', '#38bdf8', '#4ade80', '#f87171', '#a78bfa', '#fb923c', '#2dd4bf', '#f472b6', '#e2e8f0'];
        const FLAG_BTN = { x: 540, y: 248, w: 158, h: 52 };
        const CHORD_BTN = { x: 540, y: 314, w: 158, h: 42 };

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let stage = 1, cols = 8, rows = 8, mineCount = 10;
        let grid = [], firstClick = true, flagMode = false;
        let flagsPlaced = 0, revealedCount = 0, stageTime = 0;
        let cellSz = 44, ox = 40, oy = 40;
        let curR = 0, curC = 0, hoverR = -1, hoverC = -1;
        let phase = 'play', phaseTimer = 0, exploded = null;
        const fx = createFX();

        function stageConfig(st) {
            if (st === 1) return { c: 8, r: 8, m: 10 };
            if (st === 2) return { c: 10, r: 8, m: 16 };
            if (st === 3) return { c: 12, r: 9, m: 24 };
            return { c: 12, r: 9, m: Math.min(32, 24 + (st - 3) * 2) };
        }

        function updateHud(msg) {
            const left = Math.max(0, mineCount - flagsPlaced);
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `S${stage} • 🚩${left}`);
            setElText(ID + '-stat3', `${stageTime.toFixed(1)}s`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function setupStage(st) {
            stage = st;
            const cfg = stageConfig(st);
            cols = cfg.c; rows = cfg.r; mineCount = cfg.m;
            cellSz = Math.floor(Math.min(480 / cols, 412 / rows));
            ox = Math.floor((524 - cols * cellSz) / 2);
            oy = Math.floor((H - rows * cellSz) / 2) + 8;
            grid = [];
            for (let r = 0; r < rows; r++) {
                const row = [];
                for (let c = 0; c < cols; c++) {
                    row.push({ mine: false, rev: false, flag: false, adj: 0, delay: 0, pop: 0 });
                }
                grid.push(row);
            }
            firstClick = true;
            flagsPlaced = 0;
            revealedCount = 0;
            stageTime = 0;
            phase = 'play';
            phaseTimer = 0;
            exploded = null;
            curR = Math.floor(rows / 2);
            curC = Math.floor(cols / 2);
            updateHud(`Stage ${stage}: Clear ${cols}×${rows} (${mineCount} mines) — first click is 100% safe!`);
        }

        function placeMines(safeR, safeC) {
            const safeSet = new Set();
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = safeR + dr, nc = safeC + dc;
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) safeSet.add(nr * cols + nc);
                }
            }
            const pool = [];
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (!safeSet.has(r * cols + c)) pool.push([r, c]);
                }
            }
            // Fallback if board is tight
            if (pool.length < mineCount) {
                for (let r = 0; r < rows; r++) {
                    for (let c = 0; c < cols; c++) {
                        if ((r !== safeR || c !== safeC) && safeSet.has(r * cols + c)) pool.push([r, c]);
                    }
                }
            }
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
            }
            for (let i = 0; i < Math.min(mineCount, pool.length); i++) {
                grid[pool[i][0]][pool[i][1]].mine = true;
            }
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    if (grid[r][c].mine) continue;
                    let cnt = 0;
                    for (let dr = -1; dr <= 1; dr++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            const nr = r + dr, nc = c + dc;
                            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc].mine) cnt++;
                        }
                    }
                    grid[r][c].adj = cnt;
                }
            }
        }

        function cellCenter(r, c) {
            return { x: ox + c * cellSz + cellSz / 2, y: oy + r * cellSz + cellSz / 2 };
        }

        function toggleFlag(r, c) {
            if (phase !== 'play' || r < 0 || r >= rows || c < 0 || c >= cols) return;
            const tile = grid[r][c];
            if (tile.rev) return;
            tile.flag = !tile.flag;
            flagsPlaced += tile.flag ? 1 : -1;
            const pt = cellCenter(r, c);
            fx.burst(pt.x, pt.y, tile.flag ? '#f97316' : '#94a3b8', 6, 110);
            playTone(tile.flag ? 620 : 380, 0.08, 'square', 0.08);
            updateHud(tile.flag ? `🚩 Flag placed (${Math.max(0, mineCount - flagsPlaced)} mines left)` : 'Flag removed.');
        }

        function revealCell(r, c) {
            if (phase !== 'play' || r < 0 || r >= rows || c < 0 || c >= cols) return;
            const tile = grid[r][c];
            if (tile.flag) return;
            if (tile.rev) {
                // Chord reveal if surrounding flags match number
                if (tile.adj > 0) {
                    let fCnt = 0;
                    for (let dr = -1; dr <= 1; dr++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            const nr = r + dr, nc = c + dc;
                            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc].flag) fCnt++;
                        }
                    }
                    if (fCnt === tile.adj) {
                        for (let dr = -1; dr <= 1; dr++) {
                            for (let dc = -1; dc <= 1; dc++) {
                                const nr = r + dr, nc = c + dc;
                                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !grid[nr][nc].rev && !grid[nr][nc].flag) {
                                    revealCell(nr, nc);
                                    if (phase !== 'play') return;
                                }
                            }
                        }
                    }
                }
                return;
            }

            if (firstClick) {
                firstClick = false;
                placeMines(r, c);
            }

            if (tile.mine) {
                tile.rev = true;
                exploded = { r, c };
                phase = 'lost';
                phaseTimer = 0;
                const pt = cellCenter(r, c);
                fx.burst(pt.x, pt.y, '#ef4444', 28, 280);
                fx.burst(pt.x, pt.y, '#facc15', 16, 220);
                fx.ring(pt.x, pt.y, '#ef4444', 76, 0.55);
                fx.shake(11);
                safeSfx('gameover');
                playTone(110, 0.35, 'sawtooth', 0.18);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                updateHud(`💥 BOOM! Hit a mine on Stage ${stage}! Final Score: ${score}`);
                return;
            }

            // BFS domino zero-cascade
            const q = [[r, c, 0]];
            const seen = new Set([r * cols + c]);
            let gained = 0;
            while (q.length) {
                const [cr, cc, dist] = q.shift();
                const cell = grid[cr][cc];
                if (cell.rev || cell.flag || cell.mine) continue;
                cell.rev = true;
                cell.delay = Math.min(0.32, dist * 0.026);
                cell.pop = 1;
                revealedCount++;
                gained++;
                if (cell.adj === 0) {
                    for (let dr = -1; dr <= 1; dr++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            const nr = cr + dr, nc = cc + dc;
                            const key = nr * cols + nc;
                            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !seen.has(key)) {
                                seen.add(key);
                                q.push([nr, nc, dist + 1]);
                            }
                        }
                    }
                }
            }
            const pts = gained * (8 + stage * 2) + (gained >= 6 ? gained * 4 : 0);
            score += pts;
            const pt = cellCenter(r, c);
            fx.burst(pt.x, pt.y, gained >= 5 ? '#38bdf8' : '#4ade80', Math.min(18, 5 + gained), 160);
            if (gained >= 5) fx.popup(pt.x, pt.y - 10, `CASCADE +${pts}!`, '#38bdf8', 15);
            playTone(340 + Math.min(480, gained * 28), 0.1, 'triangle', 0.11);
            best = saveBestScore(BEST_KEY, score, ID + '-best');

            if (revealedCount >= rows * cols - mineCount) {
                // Stage Cleared!
                for (let rr = 0; rr < rows; rr++) {
                    for (let cc = 0; cc < cols; cc++) {
                        if (grid[rr][cc].mine && !grid[rr][cc].flag) {
                            grid[rr][cc].flag = true;
                            flagsPlaced++;
                        }
                    }
                }
                const speedBonus = Math.max(80, Math.round((280 + stage * 120) - stageTime * 5));
                const stageBonus = 250 * stage + speedBonus;
                score += stageBonus;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                const coins = 8 + stage * 5;
                safeCoins(coins, `Minesweeper Stage ${stage} Clear!`, ID, true);
                safeConfetti(28);
                safeSfx('fanfare');
                playChord([523, 659, 784, 1046], 0.24);
                fx.popup(ox + (cols * cellSz) / 2, oy + (rows * cellSz) / 2, `STAGE ${stage} CLEAR! +${stageBonus}`, '#fde047', 22);
                phase = 'clear';
                phaseTimer = 1.9;
                updateHud(`🎉 Stage ${stage} Clear! Speed Bonus +${speedBonus} (+${coins} coins)`);
            } else {
                updateHud(`Revealed ${revealedCount}/${rows * cols - mineCount} safe cubes.`);
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; flagMode = false;
            fx.clear();
            setupStage(1);
            setPauseBtn(ID, false);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ MINESWEEPER PAUSED', 'Press P or tap Resume to sweep safely!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            fx.update(dt);
            if (phase === 'play' && !firstClick) stageTime += dt;
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const t = grid[r][c];
                    if (t.delay > 0) t.delay = Math.max(0, t.delay - dt);
                    else if (t.pop > 0) t.pop = Math.max(0, t.pop - dt * 4.5);
                }
            }
            if (phase === 'clear') {
                phaseTimer -= dt;
                if (phaseTimer <= 0) setupStage(stage + 1);
            } else if (phase === 'lost') {
                phaseTimer += dt;
                if (phaseTimer >= 1.35) {
                    active = false;
                    draw('💥 MINE DETONATED!', `Stage ${stage} • Score: ${score} • Best: ${best} • Tap to Retry!`, '#ef4444');
                }
            }
            if (phase === 'play') updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            drawDarkBg(ctx, W, H, '#081224', '#0f172a', 'rgba(56,189,248,0.05)');
            fx.applyShake(ctx);
            const at3 = (r, c) => (active && r >= 0 && c >= 0 ? { r, c } : null), real3D = look3D(ID, ctx, { cols, rows, cell: cellSz, ox, oy, stage, grid, hover: at3(hoverR, hoverC), cur: at3(curR, curC), lost: phase === 'lost', boom: exploded });

            if (!real3D) {
            // Board frame
            const bw = cols * cellSz, bh = rows * cellSz;
            ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
            ctx.lineWidth = 3;
            rRect(ctx, ox - 8, oy - 8, bw + 16, bh + 16, 14);
            ctx.fill();
            ctx.stroke();

            // Draw cells
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    const t = grid[r][c];
                    const x = ox + c * cellSz + 2;
                    const y = oy + r * cellSz + 2;
                    const sz = cellSz - 4;
                    const showing = t.rev && t.delay <= 0;
                    const isHover = (r === hoverR && c === hoverC) || (active && r === curR && c === curC);

                    if (showing) {
                        const scale = 1 - t.pop * 0.16;
                        ctx.save();
                        ctx.translate(x + sz / 2, y + sz / 2);
                        ctx.scale(scale, scale);
                        if (t.mine) {
                            ctx.fillStyle = exploded && exploded.r === r && exploded.c === c ? '#dc2626' : '#7f1d1d';
                            rRect(ctx, -sz / 2, -sz / 2, sz, sz, 7);
                            ctx.fill();
                            ctx.font = `900 ${Math.floor(sz * 0.56)}px Outfit, sans-serif`;
                            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                            ctx.fillText('💣', 0, 1);
                        } else {
                            ctx.fillStyle = '#0f172a';
                            ctx.strokeStyle = 'rgba(51, 65, 85, 0.75)';
                            ctx.lineWidth = 1.5;
                            rRect(ctx, -sz / 2, -sz / 2, sz, sz, 6);
                            ctx.fill();
                            ctx.stroke();
                            if (t.adj > 0) {
                                ctx.fillStyle = NUM_COLS[t.adj];
                                ctx.font = `900 ${Math.floor(sz * 0.58)}px Outfit, sans-serif`;
                                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                                ctx.fillText(String(t.adj), 0, 1);
                            }
                        }
                        ctx.restore();
                    } else {
                        // Covered beveled cube tile
                        const showHiddenMine = phase === 'lost' && t.mine;
                        const g = ctx.createLinearGradient(x, y, x, y + sz);
                        if (showHiddenMine) {
                            g.addColorStop(0, '#991b1b');
                            g.addColorStop(1, '#450a0a');
                        } else if (isHover) {
                            g.addColorStop(0, '#38bdf8');
                            g.addColorStop(1, '#0284c7');
                        } else {
                            g.addColorStop(0, '#334155');
                            g.addColorStop(1, '#1e293b');
                        }
                        ctx.fillStyle = g;
                        ctx.strokeStyle = isHover ? '#fde047' : 'rgba(148, 163, 184, 0.35)';
                        ctx.lineWidth = isHover ? 2.2 : 1.5;
                        rRect(ctx, x, y, sz, sz, 7);
                        ctx.fill();
                        ctx.stroke();

                        // Top specular gloss
                        ctx.fillStyle = 'rgba(255,255,255,0.12)';
                        rRect(ctx, x + 3, y + 2, sz - 6, sz * 0.32, 4);
                        ctx.fill();

                        if (t.flag) {
                            ctx.font = `900 ${Math.floor(sz * 0.54)}px Outfit, sans-serif`;
                            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                            ctx.fillText(phase === 'lost' && !t.mine ? '❌' : '🚩', x + sz / 2, y + sz / 2 + 1);
                        } else if (showHiddenMine) {
                            ctx.font = `900 ${Math.floor(sz * 0.52)}px Outfit, sans-serif`;
                            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                            ctx.fillText('💣', x + sz / 2, y + sz / 2 + 1);
                        }
                    }
                }
            }

            }
            // Right HUD Panel
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 2;
            rRect(ctx, 530, 26, 178, 428, 16);
            ctx.fill();
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 17px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`STAGE ${stage}`, 619, 58);

            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 12px Outfit, sans-serif';
            ctx.fillText(`${cols}×${rows} GRID`, 619, 80);

            // Mines left card
            ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
            rRect(ctx, 544, 98, 150, 62, 12);
            ctx.fill();
            ctx.fillStyle = '#fb923c';
            ctx.font = '900 24px Outfit, sans-serif';
            ctx.fillText(`🚩 ${Math.max(0, mineCount - flagsPlaced)}`, 619, 125);
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('MINES REMAINING', 619, 149);

            // Timer card
            ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
            rRect(ctx, 544, 172, 150, 60, 12);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 22px Outfit, sans-serif';
            ctx.fillText(`⏱️ ${stageTime.toFixed(1)}s`, 619, 198);
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('SPEED BONUS LIVE', 619, 221);

            // Flag Mode Toggle Button
            drawPillBtn(ctx, FLAG_BTN, flagMode ? '🚩 FLAG MODE: ON' : '⛏️ DIG MODE', {
                bg: flagMode ? 'rgba(234, 88, 12, 0.35)' : 'rgba(14, 116, 144, 0.32)',
                stroke: flagMode ? '#fb923c' : '#38bdf8',
                textCol: flagMode ? '#fed7aa' : '#e0f2fe',
                glow: flagMode ? 12 : 4,
                font: '900 13px Outfit, sans-serif'
            });

            // Quick Safe Tip Button (chord reminder / switch)
            drawPillBtn(ctx, CHORD_BTN, 'Right-Click = Flag', {
                bg: 'rgba(30, 41, 59, 0.8)',
                stroke: 'rgba(148,163,184,0.35)',
                textCol: '#cbd5e1',
                font: '700 12px Outfit, sans-serif'
            });

            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('Click revealed numbers', 619, 386);
            ctx.fillText('to chord-clear neighbors!', 619, 404);
            ctx.fillStyle = '#4ade80';
            ctx.fillText('Arrows + Space / F', 619, 432);

            fx.draw(ctx);
            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#38bdf8');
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
            setupStage(1);
            draw('🚩 CUBE MINESWEEPER!', 'First click is 100% safe • Tap Flag Mode or Right-Click to mark mines!', '#38bdf8');
        }

        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (!active || paused || phase !== 'play') return;
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - ox) / cellSz);
            const r = Math.floor((pt.y - oy) / cellSz);
            toggleFlag(r, c);
        });

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            if (e.button === 2) return;
            const pt = getCanvasPoint(canvas, e);
            if (inRect(pt, FLAG_BTN)) {
                flagMode = !flagMode;
                playTone(flagMode ? 580 : 420, 0.08, 'triangle', 0.1);
                updateHud(flagMode ? '🚩 Flag Mode ON — tap tiles to flag mines!' : '⛏️ Dig Mode ON — tap tiles to sweep!');
                return;
            }
            if (phase === 'clear') { setupStage(stage + 1); return; }
            if (phase !== 'play') return;
            const c = Math.floor((pt.x - ox) / cellSz);
            const r = Math.floor((pt.y - oy) / cellSz);
            if (r >= 0 && r < rows && c >= 0 && c < cols) {
                curR = r; curC = c;
                if (flagMode) toggleFlag(r, c);
                else revealCell(r, c);
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - ox) / cellSz);
            const r = Math.floor((pt.y - oy) / cellSz);
            hoverR = (r >= 0 && r < rows) ? r : -1;
            hoverC = (c >= 0 && c < cols) ? c : -1;
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (!active && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); curR = (curR + rows - 1) % rows; }
            else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); curR = (curR + 1) % rows; }
            else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); curC = (curC + cols - 1) % cols; }
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); curC = (curC + 1) % cols; }
            else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFlag(curR, curC); }
            else if (e.key === 'm' || e.key === 'M') { e.preventDefault(); flagMode = !flagMode; playTone(500, 0.07); }
            else if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                if (flagMode) toggleFlag(curR, curC);
                else revealCell(curR, curC);
            }
        });

        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(ID, false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 2: 🔴 CUBE CONNECT 4 (`connect4`)
    // Bouncy gravity disc drops + Smart Alpha-Beta Minimax AI + Streaks!
    // =========================================================================
    (function initConnect4Game() {
        const ID = 'connect4';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_connect4_best';
        const COLS = 7, ROWS = 6, CELL = 58;
        const BX = 78, BY = 98;
        const ORDER = [3, 2, 4, 1, 5, 0, 6];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), level = 1, streak = 0, p1Wins = 0, p2Wins = 0;
        let board = [], turn = 1, hoverCol = 3, moves = 0;
        let falling = null, aiDelay = 0, winLine = null, roundPhase = 'play', roundTimer = 0;
        let onlineRole = 'none', hostMoveSeq = 0, guestLastHostSeq = 0, guestDropSeq = 0, guestDropCol = -1, hostLastGuestDropSeq = 0;
        const fx = createFX();
        const is2P = () => onlineRole !== 'none' || Boolean(global.Cube2P && global.Cube2P.isEnabled(ID));

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', is2P() ? `P1 ${p1Wins}-${p2Wins} P2` : `AI Lv.${level}`);
            setElText(ID + '-stat3', is2P() ? (turn === 1 ? '🔵 P1 Turn' : '🔴 P2 Turn') : `🔥${streak}`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function resetBoard() {
            board = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
            turn = 1;
            hoverCol = 3;
            moves = 0;
            falling = null;
            aiDelay = 0;
            winLine = null;
            roundPhase = 'play';
            roundTimer = 0;
            updateHud(is2P()
                ? '👥 2P Connect 4 — 🔵 Player 1 (Cyan) goes first! Click a column or press 1–7!'
                : `AI Level ${level} — Drop your Cyan disc (Click or press 1–7)!`);
        }

        function getDropRow(b, c) {
            for (let r = ROWS - 1; r >= 0; r--) {
                if (b[r][c] === 0) return r;
            }
            return -1;
        }

        function findWin(b, player) {
            const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    if (b[r][c] !== player) continue;
                    for (const [dr, dc] of dirs) {
                        const cells = [[r, c]];
                        for (let k = 1; k < 4; k++) {
                            const nr = r + dr * k, nc = c + dc * k;
                            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && b[nr][nc] === player) {
                                cells.push([nr, nc]);
                            } else break;
                        }
                        if (cells.length === 4) return cells;
                    }
                }
            }
            return null;
        }

        function scoreWindow(w, p) {
            const opp = p === 2 ? 1 : 2;
            let pc = 0, oc = 0, ec = 0;
            for (let i = 0; i < 4; i++) {
                if (w[i] === p) pc++;
                else if (w[i] === opp) oc++;
                else ec++;
            }
            if (pc === 4) return 10000;
            if (pc === 3 && ec === 1) return 14;
            if (pc === 2 && ec === 2) return 4;
            if (oc === 3 && ec === 1) return -18;
            if (oc === 2 && ec === 2) return -3;
            return 0;
        }

        function evalBoard(b) {
            let val = 0;
            // Center preference
            for (let r = 0; r < ROWS; r++) {
                if (b[r][3] === 2) val += 5;
                else if (b[r][3] === 1) val -= 4;
            }
            // Horizontal
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS - 3; c++) {
                    val += scoreWindow([b[r][c], b[r][c + 1], b[r][c + 2], b[r][c + 3]], 2);
                }
            }
            // Vertical
            for (let c = 0; c < COLS; c++) {
                for (let r = 0; r < ROWS - 3; r++) {
                    val += scoreWindow([b[r][c], b[r + 1][c], b[r + 2][c], b[r + 3][c]], 2);
                }
            }
            // Diagonals
            for (let r = 0; r < ROWS - 3; r++) {
                for (let c = 0; c < COLS - 3; c++) {
                    val += scoreWindow([b[r][c], b[r + 1][c + 1], b[r + 2][c + 2], b[r + 3][c + 3]], 2);
                    val += scoreWindow([b[r + 3][c], b[r + 2][c + 1], b[r + 1][c + 2], b[r][c + 3]], 2);
                }
            }
            return val;
        }

        function minimax(b, depth, alpha, beta, maximizing) {
            if (findWin(b, 2)) return { score: 100000 + depth * 100 };
            if (findWin(b, 1)) return { score: -100000 - depth * 100 };
            const valid = ORDER.filter((c) => b[0][c] === 0);
            if (!valid.length) return { score: 0 };
            if (depth === 0) return { score: evalBoard(b) };

            if (maximizing) {
                let bestVal = -Infinity, bestCol = valid[0];
                for (const c of valid) {
                    const r = getDropRow(b, c);
                    b[r][c] = 2;
                    const res = minimax(b, depth - 1, alpha, beta, false).score;
                    b[r][c] = 0;
                    if (res > bestVal) { bestVal = res; bestCol = c; }
                    alpha = Math.max(alpha, bestVal);
                    if (alpha >= beta) break;
                }
                return { col: bestCol, score: bestVal };
            } else {
                let bestVal = Infinity, bestCol = valid[0];
                for (const c of valid) {
                    const r = getDropRow(b, c);
                    b[r][c] = 1;
                    const res = minimax(b, depth - 1, alpha, beta, true).score;
                    b[r][c] = 0;
                    if (res < bestVal) { bestVal = res; bestCol = c; }
                    beta = Math.min(beta, bestVal);
                    if (alpha >= beta) break;
                }
                return { col: bestCol, score: bestVal };
            }
        }

        function chooseAiCol() {
            const valid = ORDER.filter((c) => board[0][c] === 0);
            if (!valid.length) return -1;
            // Always take immediate win
            for (const c of valid) {
                const r = getDropRow(board, c);
                board[r][c] = 2;
                const w = findWin(board, 2);
                board[r][c] = 0;
                if (w) return c;
            }
            // Always block immediate player win (except slight slip chance at Lv1? No, prompt says blocks 3-in-a-rows!)
            for (const c of valid) {
                const r = getDropRow(board, c);
                board[r][c] = 1;
                const w = findWin(board, 1);
                board[r][c] = 0;
                if (w) return c;
            }
            const depth = Math.min(5, 2 + Math.floor(level * 0.8));
            if (level === 1 && Math.random() < 0.22) {
                return valid[Math.floor(Math.random() * valid.length)];
            }
            return minimax(board, depth, -Infinity, Infinity, true).col;
        }

        function startDrop(col, player) {
            const row = getDropRow(board, col);
            if (row < 0) return false;
            falling = {
                col, row, player,
                y: BY - CELL * 0.65,
                targetY: BY + row * CELL + CELL / 2,
                vy: 140,
                bounces: 0
            };
            playTone(player === 1 ? 520 : 340, 0.08, 'sine', 0.1);
            return true;
        }

        function finishDrop() {
            const { col, row, player } = falling;
            board[row][col] = player;
            moves++;
            const cx = BX + col * CELL + CELL / 2;
            const cy = BY + row * CELL + CELL / 2;
            fx.burst(cx, cy, player === 1 ? '#22d3ee' : '#f43f5e', 10, 140);
            falling = null;

            const win = findWin(board, player);
            if (win) {
                winLine = win;
                if (is2P()) {
                    if (player === 1) p1Wins++; else p2Wins++;
                    score += 200;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    safeCoins(10, `2P Connect 4 P${player} Win!`, ID, true);
                    safeConfetti(28);
                    safeSfx('fanfare');
                    playChord([523, 659, 784, 1046], 0.24);
                    fx.popup(BX + (COLS * CELL) / 2, BY + 40, player === 1 ? '🔵 P1 CONNECT 4!' : '🔴 P2 CONNECT 4!', player === 1 ? '#22d3ee' : '#fb7185', 24);
                    roundPhase = 'win';
                    roundTimer = 2.1;
                    updateHud(`🏆 PLAYER ${player} (${player === 1 ? 'CYAN' : 'RED'}) WINS! Score: P1 ${p1Wins} - ${p2Wins} P2!`);
                    if (onlineRole === 'host') { hostMoveSeq++; if (global.CubeJoin) global.CubeJoin.pushNow(ID); }
                    return;
                }
                if (player === 1) {
                    streak++;
                    const quickBonus = Math.max(40, (24 - moves) * 14);
                    const pts = 220 + level * 110 + streak * 70 + quickBonus;
                    score += pts;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    const coins = 8 + level * 4;
                    safeCoins(coins, `Connect 4 Lv.${level} Win!`, ID, true);
                    safeConfetti(26);
                    safeSfx('fanfare');
                    playChord([523, 659, 784, 1046], 0.24);
                    fx.popup(BX + (COLS * CELL) / 2, BY + 40, `CONNECT 4! +${pts}`, '#fde047', 24);
                    roundPhase = 'win';
                    roundTimer = 1.9;
                    updateHud(`🎉 You beat AI Lv.${level}! Streak 🔥${streak} (+${coins} coins)`);
                } else {
                    safeSfx('gameover');
                    playTone(150, 0.35, 'sawtooth', 0.16);
                    fx.shake(10);
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    roundPhase = 'lose';
                    roundTimer = 1.45;
                    updateHud(`🔴 AI Lv.${level} connected 4! Final Score: ${score}`);
                }
                return;
            }

            if (moves >= ROWS * COLS) {
                score += 80;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                playChord([440, 554], 0.2);
                fx.popup(BX + (COLS * CELL) / 2, BY + 40, 'DRAW! +80', '#38bdf8', 22);
                roundPhase = 'draw';
                roundTimer = 1.6;
                updateHud(is2P() ? '🤝 Board full — Draw! The next round starts soon!' : '🤝 Board full — Draw! Rematching same AI level!');
                return;
            }

            turn = player === 1 ? 2 : 1;
            if (is2P()) {
                if (onlineRole === 'host') {
                    hostMoveSeq++;
                    if (global.CubeJoin) global.CubeJoin.pushNow(ID);
                    updateHud(turn === 1 ? '🔵 YOUR TURN (Host Cyan) — drop a disc!' : '🔴 Waiting for Player 2 (Red)...');
                } else if (onlineRole === 'guest') {
                    updateHud(turn === 2 ? '🔴 YOUR TURN (Guest Red) — drop a disc!' : '🔵 Waiting for Host (Cyan)...');
                } else {
                    updateHud(turn === 1 ? '🔵 Player 1 (Cyan) turn — drop a disc!' : '🔴 Player 2 (Red) turn — drop a disc!');
                }
            } else if (turn === 2) {
                aiDelay = 0.34;
                updateHud('🤖 AI is analyzing columns...');
            } else {
                updateHud('🔵 Your turn — drop a Cyan disc!');
            }
        }

        function start() {
            if (playAgain(ID)) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; level = 1; streak = 0; p1Wins = 0; p2Wins = 0;
            fx.clear();
            resetBoard();
            setPauseBtn(ID, false);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ CONNECT 4 PAUSED', 'Press P or Resume to drop your next disc!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            fx.update(dt);
            if (falling) {
                falling.vy += 2450 * dt;
                falling.y += falling.vy * dt;
                if (falling.y >= falling.targetY) {
                    falling.y = falling.targetY;
                    if (falling.bounces < 2 && Math.abs(falling.vy) > 220) {
                        falling.vy = -falling.vy * 0.36;
                        falling.bounces++;
                        playTone(falling.player === 1 ? 300 + falling.bounces * 70 : 220 + falling.bounces * 50, 0.06, 'triangle', 0.1);
                    } else {
                        finishDrop();
                    }
                }
            } else if (!is2P() && roundPhase === 'play' && turn === 2) {
                aiDelay -= dt;
                if (aiDelay <= 0) {
                    const col = chooseAiCol();
                    if (col >= 0) startDrop(col, 2);
                }
            } else if (roundPhase === 'win') {
                roundTimer -= dt;
                if (roundTimer <= 0) {
                    if (!is2P()) level++;
                    resetBoard();
                }
            } else if (roundPhase === 'draw') {
                roundTimer -= dt;
                if (roundTimer <= 0) resetBoard();
            } else if (roundPhase === 'lose') {
                roundTimer -= dt;
                if (roundTimer <= 0) {
                    active = false;
                    draw('🔴 AI CONNECTED 4!', `Reached AI Lv.${level} • Score: ${score} • Best: ${best}`, '#f43f5e');
                }
            }
        }

        function drawDisc(x, y, r, player, pulse = 0) {
            ctx.save();
            const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.12, x, y, r);
            if (player === 1) {
                g.addColorStop(0, '#a5f3fc');
                g.addColorStop(0.5, '#06b6d4');
                g.addColorStop(1, '#0e7490');
            } else {
                g.addColorStop(0, '#fda4af');
                g.addColorStop(0.5, '#f43f5e');
                g.addColorStop(1, '#9f1239');
            }
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = pulse > 0 ? '#fde047' : 'rgba(255,255,255,0.35)';
            ctx.lineWidth = pulse > 0 ? 4 : 2;
            ctx.stroke();
            // Inner embossed cube ring
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 2;
            rRect(ctx, x - r * 0.42, y - r * 0.42, r * 0.84, r * 0.84, 5);
            ctx.stroke();
            ctx.restore();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            drawDarkBg(ctx, W, H, '#081226', '#111827', 'rgba(34,211,238,0.05)');
            fx.applyShake(ctx);

            const bw = COLS * CELL, bh = ROWS * CELL;
            const tNow = performance.now() / 1000;

            // Column hover glow beam + preview disc (supports P1 Cyan & P2 Red in 2P!)
            const twoP = is2P(), mine3 = active && !paused && roundPhase === 'play' && (turn === 1 || twoP) && !falling;
            const real3D = look3D(ID, ctx, { cols: COLS, rows: ROWS, cell: CELL, bx: BX, by: BY, board, fall: falling ? { col: falling.col, y: falling.y, player: falling.player } : null, aim: mine3 ? { col: hoverCol, player: turn } : null, hover: hoverCol, win: winLine });
            if (!real3D) {
            if (mine3) {
                const colX = BX + hoverCol * CELL;
                ctx.fillStyle = turn === 1 ? 'rgba(34, 211, 238, 0.11)' : 'rgba(244, 63, 94, 0.13)';
                rRect(ctx, colX + 3, BY - 52, CELL - 6, bh + 54, 10);
                ctx.fill();
                drawDisc(colX + CELL / 2, BY - 32 + Math.sin(tNow * 6) * 4, 22, turn);
            }

            // Column numbers
            ctx.font = '800 12px Outfit, sans-serif';
            ctx.textAlign = 'center';
            for (let c = 0; c < COLS; c++) {
                ctx.fillStyle = c === hoverCol ? '#22d3ee' : '#64748b';
                ctx.fillText(String(c + 1), BX + c * CELL + CELL / 2, BY - 62);
            }

            // Falling disc (rendered behind board mask)
            if (falling) {
                drawDisc(BX + falling.col * CELL + CELL / 2, falling.y, 22, falling.player);
            }

            // Placed discs
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    if (board[r][c]) {
                        const isWin = winLine && winLine.some(([wr, wc]) => wr === r && wc === c);
                        drawDisc(BX + c * CELL + CELL / 2, BY + r * CELL + CELL / 2, 22, board[r][c], isWin ? 1 : 0);
                    }
                }
            }

            // Blue glowing Connect-4 cabinet front face with circular holes (using evenodd path!)
            ctx.save();
            ctx.beginPath();
            rRect(ctx, BX - 10, BY - 8, bw + 20, bh + 18, 18);
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    const cx = BX + c * CELL + CELL / 2;
                    const cy = BY + r * CELL + CELL / 2;
                    ctx.moveTo(cx + 22, cy);
                    ctx.arc(cx, cy, 22, Math.PI * 2, 0, true);
                }
            }
            const frameGrad = ctx.createLinearGradient(BX, BY, BX, BY + bh);
            frameGrad.addColorStop(0, '#1d4ed8');
            frameGrad.addColorStop(1, '#1e3a8a');
            ctx.fillStyle = frameGrad;
            ctx.fill('evenodd');
            // every hole has a dark upper rim and a light lower rim, like thick plastic
            for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
                const cx = BX + c * CELL + CELL / 2, cy = BY + r * CELL + CELL / 2;
                ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(2,8,40,0.75)'; ctx.beginPath(); ctx.arc(cx, cy, 23, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
                ctx.strokeStyle = 'rgba(150,195,255,0.70)'; ctx.beginPath(); ctx.arc(cx, cy, 23, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
            }
            ctx.strokeStyle = '#60a5fa';
            ctx.lineWidth = 3;
            rRect(ctx, BX - 10, BY - 8, bw + 20, bh + 18, 18);
            ctx.stroke();
            ctx.restore();

            // Win line glow beam
            if (winLine) {
                const a = winLine[0], b = winLine[3];
                ctx.save();
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 7;
                ctx.lineCap = 'round';
                ctx.shadowColor = '#fde047';
                ctx.shadowBlur = 16;
                ctx.beginPath();
                ctx.moveTo(BX + a[1] * CELL + CELL / 2, BY + a[0] * CELL + CELL / 2);
                ctx.lineTo(BX + b[1] * CELL + CELL / 2, BY + b[0] * CELL + CELL / 2);
                ctx.stroke();
                ctx.restore();
            }

            }

            // Right HUD Sidebar
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
            ctx.lineWidth = 2;
            rRect(ctx, 514, 34, 190, 412, 16);
            ctx.fill();
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 18px DynaPuff, Outfit, sans-serif';
            ctx.fillText('CONNECT 4', 609, 68);

            // Turn badge
            const myTurn = turn === 1 && roundPhase === 'play';
            drawPillBtn(ctx, { x: 530, y: 90, w: 158, h: 46 }, twoP ? (turn === 1 ? '🔵 P1 TURN' : '🔴 P2 TURN') : (myTurn ? '🔵 YOUR TURN' : '🔴 AI TURN'), {
                bg: turn === 1 ? 'rgba(6,182,212,0.22)' : 'rgba(244,63,94,0.22)',
                stroke: turn === 1 ? '#22d3ee' : '#f43f5e',
                glow: 8,
                font: '900 14px Outfit, sans-serif'
            });

            // Stats cards
            ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
            rRect(ctx, 530, 156, 158, 72, 12);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.font = '900 24px Outfit, sans-serif';
            ctx.fillText(twoP ? `P1 ${p1Wins} - ${p2Wins} P2` : `AI LV. ${level}`, 609, 186);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText(twoP ? 'LOCAL 2-PLAYER MODE' : (level >= 3 ? 'MINIMAX PRO AI' : 'TACTICAL AI'), 609, 212);

            ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
            rRect(ctx, 530, 242, 158, 72, 12);
            ctx.fill();
            ctx.fillStyle = '#fb923c';
            ctx.font = '900 24px Outfit, sans-serif';
            ctx.fillText(twoP ? 'PASS & PLAY' : `🔥 ${streak} STREAK`, 609, 272);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText(twoP ? 'A/D+Space • Arrows+Enter' : `+${streak * 70} STREAK BONUS`, 609, 298);

            // Legend
            drawDisc(554, 352, 12, 1);
            ctx.textAlign = 'left';
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '700 13px Outfit, sans-serif';
            ctx.fillText(twoP ? 'P1 (Cyan)' : 'YOU (Cyan)', 576, 356);
            drawDisc(554, 386, 12, 2);
            ctx.fillText(twoP ? 'P2 (Red)' : 'CPU (Red)', 576, 390);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#64748b';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('Click column or press 1–7', 609, 428);

            fx.draw(ctx);
            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#22d3ee');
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
            resetBoard();
            draw(
                is2P() ? '🔴 CUBE CONNECT 4 — 2P!' : '🔴 CUBE CONNECT 4!',
                is2P() ? '2-Player Pass & Play! Cyan (P1) vs Red (P2) • Click a column or press 1–7!' : 'Drop Cyan discs against Minimax AI • Click a column or press 1–7!',
                '#22d3ee'
            );
        }

        function tryPlayerDrop(col) {
            if (!active || paused || roundPhase !== 'play' || falling) return;
            if (onlineRole === 'host' && turn !== 1) return;
            if (onlineRole === 'guest' && turn !== 2) return;
            if (!is2P() && turn !== 1) return;
            if (col < 0 || col >= COLS) return;
            const activePlayer = is2P() ? turn : 1;
            if (onlineRole === 'guest') {
                if (getDropRow(board, col) < 0) { playTone(160, 0.1, 'sawtooth', 0.08); fx.shake(4); return; }
                guestDropSeq++;
                guestDropCol = col;
                startDrop(col, 2);
                if (global.CubeJoin) global.CubeJoin.pushNow(ID);
                return;
            }
            if (!startDrop(col, activePlayer)) {
                playTone(160, 0.1, 'sawtooth', 0.08);
                fx.shake(4);
            }
        }

        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - BX) / CELL);
            if (c >= 0 && c < COLS) hoverCol = c;
        });

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            if (roundPhase === 'win') { if (!is2P()) level++; resetBoard(); return; }
            if (roundPhase === 'draw') { resetBoard(); return; }
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - BX) / CELL);
            if (c >= 0 && c < COLS) {
                hoverCol = c;
                tryPlayerDrop(c);
            }
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (!active && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            if (e.key >= '1' && e.key <= '7') {
                e.preventDefault();
                hoverCol = parseInt(e.key, 10) - 1;
                tryPlayerDrop(hoverCol);
            } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
                e.preventDefault();
                hoverCol = (hoverCol + COLS - 1) % COLS;
            } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
                e.preventDefault();
                hoverCol = (hoverCol + 1) % COLS;
            } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
                e.preventDefault();
                tryPlayerDrop(hoverCol);
            }
        });

        if (global.Cube2P) global.Cube2P.mountToggle(ID, () => {
            if (!active) renderIdle(); else { resetBoard(); draw(); }
        });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                title: '🔴 Connect 4',
                desc: 'Online 2-Player Connect 4! Host (🔵 Cyan) vs Joiner (🔴 Red) • Drop discs to connect 4 in a row!',
                allowSolo: true,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    hostMoveSeq = 0; guestLastHostSeq = 0;
                    guestDropSeq = 0; guestDropCol = -1; hostLastGuestDropSeq = 0;
                    start();
                    updateHud(onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${ctxInfo.code}) • 🔵 YOUR TURN (Cyan) vs ${ctxInfo.peerName} (🔴 Red)!`
                        : `🌐 ONLINE 2P (${ctxInfo.code}) • Waiting for ${ctxInfo.peerName} (🔵 Cyan) to drop first...`);
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onLocal2P() { onlineRole = 'none'; start(); },
                onSolo() { onlineRole = 'none'; start(); },
                packHostState() {
                    return {
                        seq: hostMoveSeq,
                        b: board.map(r => r.slice()),
                        turn, moves, p1Wins, p2Wins, roundPhase, winLine
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.seq === 'number' && st.seq > guestLastHostSeq) {
                        guestLastHostSeq = st.seq;
                        falling = null;
                        if (Array.isArray(st.b)) board = st.b.map(r => r.slice());
                        if (typeof st.turn === 'number') turn = st.turn;
                        if (typeof st.moves === 'number') moves = st.moves;
                        if (typeof st.p1Wins === 'number') p1Wins = st.p1Wins;
                        if (typeof st.p2Wins === 'number') p2Wins = st.p2Wins;
                        if (st.roundPhase) roundPhase = st.roundPhase;
                        winLine = st.winLine || null;
                        if (roundPhase === 'win') {
                            roundTimer = 2.1;
                            safeSfx('fanfare'); safeConfetti(28);
                            updateHud(`🏆 CONNECT 4! Score: P1 ${p1Wins} - ${p2Wins} P2!`);
                        } else if (roundPhase === 'draw') {
                            roundTimer = 1.6;
                            updateHud('🤝 Board full — Draw!');
                        } else {
                            updateHud(turn === 2 ? '🔴 YOUR TURN (Red) — drop a disc!' : '🔵 Waiting for Host (Cyan)...');
                        }
                    }
                },
                packGuestInput() { return { dSeq: guestDropSeq, col: guestDropCol }; },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    if (inp.dSeq && inp.dSeq > hostLastGuestDropSeq && turn === 2 && roundPhase === 'play' && !falling) {
                        hostLastGuestDropSeq = inp.dSeq;
                        if (typeof inp.col === 'number' && inp.col >= 0 && inp.col < COLS) startDrop(inp.col, 2);
                    }
                }
            });
        }
        global.__getConnect4State = () => ({ active, is2P: is2P(), turn, moves, p1Wins, p2Wins, roundPhase, board: board.map(r => r.slice()), _testDrop(c) { tryPlayerDrop(c); }, _testStep(dt) { update(dt); draw(); } });
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(ID, false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 3: ⚓ NAVAL BATTLESHIP (`battleship`)
    // Twin-Radar Fleet Combat + Rechargeable 3x3 Sonar Ping + Hunt/Target AI!
    // =========================================================================
    (function initBattleshipGame() {
        const ID = 'battleship';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_battleship_best';
        const N = 8, CELL = 34;
        const L_OX = 28, L_OY = 122;   // Your Fleet Radar (272x272)
        const R_OX = 420, R_OY = 122;  // Enemy Radar (272x272)
        const SONAR_BTN = { x: 310, y: 212, w: 100, h: 66 };
        const SHIP_SPECS = [
            { name: 'Carrier', len: 5, col: '#38bdf8' },
            { name: 'Battleship', len: 4, col: '#818cf8' },
            { name: 'Cruiser', len: 3, col: '#2dd4bf' },
            { name: 'Submarine', len: 3, col: '#facc15' },
            { name: 'Destroyer', len: 2, col: '#fb923c' }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), sector = 1;
        let myGrid = [], enemyGrid = [], myShips = [], enemyShips = [];
        let sonarCharge = 100, sonarArmed = false, sonarBlips = [], sonarSweep = null;
        let turn = 'player', aiTimer = 0, missile = null, hitStreak = 0, shotsFired = 0, hitsLanded = 0;
        let aiQueue = [], aiLastHits = [];
        let curR = 3, curC = 3, hoverR = -1, hoverC = -1;
        let battlePhase = 'play', battleTimer = 0, radarAngle = 0;
        let onlineRole = 'none', onlineRoster = [], onlineWinner = 0;
        let guestSonarCharge = 100, guestShotSeq = 0, hostLastShotSeq = 0, guestPendingAct = null;
        let guestSonarBlips = [];
        const fx = createFX();

        function makeEmptyGrid() {
            return Array.from({ length: N }, () => Array.from({ length: N }, () => ({ ship: -1, shot: false, pingSafe: false })));
        }

        function placeFleet() {
            const g = makeEmptyGrid();
            const ships = [];
            for (let si = 0; si < SHIP_SPECS.length; si++) {
                const spec = SHIP_SPECS[si];
                let placed = false;
                for (let tries = 0; tries < 250 && !placed; tries++) {
                    const horiz = Math.random() < 0.5;
                    const r = Math.floor(Math.random() * (horiz ? N : N - spec.len + 1));
                    const c = Math.floor(Math.random() * (horiz ? N - spec.len + 1 : N));
                    let ok = true;
                    const cells = [];
                    for (let k = 0; k < spec.len; k++) {
                        const rr = r + (horiz ? 0 : k), cc = c + (horiz ? k : 0);
                        if (g[rr][cc].ship !== -1) { ok = false; break; }
                        // Prefer spacing on early tries
                        if (tries < 90) {
                            for (let dr = -1; dr <= 1; dr++) {
                                for (let dc = -1; dc <= 1; dc++) {
                                    const nr = rr + dr, nc = cc + dc;
                                    if (nr >= 0 && nr < N && nc >= 0 && nc < N && g[nr][nc].ship !== -1) ok = false;
                                }
                            }
                        }
                        cells.push([rr, cc]);
                    }
                    if (ok) {
                        for (const [rr, cc] of cells) g[rr][cc].ship = si;
                        ships.push({ name: spec.name, len: spec.len, col: spec.col, cells, hits: 0, sunk: false });
                        placed = true;
                    }
                }
            }
            return { g, ships };
        }

        function updateHud(msg) {
            const eLeft = enemyShips.filter((s) => !s.sunk).length;
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `S${sector} • 🚢${eLeft}/5`);
            setElText(ID + '-stat3', `📡${sonarCharge}%`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function setupBattle(sec) {
            sector = sec;
            const p = placeFleet();
            const e = placeFleet();
            myGrid = p.g; myShips = p.ships;
            enemyGrid = e.g; enemyShips = e.ships;
            sonarCharge = 100;
            sonarArmed = false;
            sonarBlips = [];
            sonarSweep = null;
            turn = 'player';
            aiTimer = 0;
            missile = null;
            hitStreak = 0;
            shotsFired = 0;
            hitsLanded = 0;
            aiQueue = [];
            aiLastHits = [];
            battlePhase = 'play';
            battleTimer = 0;
            onlineWinner = 0;
            guestSonarCharge = 100;
            guestSonarBlips = [];
            updateHud(onlineRole !== 'none'
                ? (onlineRole === 'host' ? '🌐 2P NAVAL BATTLE! Your Salvo — tap Enemy Radar to fire!' : '🌐 2P NAVAL BATTLE! Opponent fires first — get ready!')
                : `Sector ${sector}: Tap Enemy Radar to fire or use 📡 3×3 Sonar Ping!`);
        }

        function triggerSonar(r, c) {
            sonarCharge = 0;
            sonarArmed = false;
            let detected = 0;
            const foundCells = [];
            const emptyCells = [];
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = r + dr, nc = c + dc;
                    if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
                    const cell = enemyGrid[nr][nc];
                    if (cell.ship >= 0 && !cell.shot) {
                        detected++;
                        foundCells.push([nr, nc]);
                    } else if (cell.ship < 0 && !cell.shot) {
                        emptyCells.push([nr, nc]);
                    }
                }
            }
            const cx = R_OX + c * CELL + CELL / 2;
            const cy = R_OY + r * CELL + CELL / 2;
            sonarSweep = { x: cx, y: cy, r: 10, maxR: CELL * 2.15, life: 0.9, maxLife: 0.9 };
            playChord([660, 990], 0.25, 'sine', 0.12);
            if (detected === 0) {
                for (const [nr, nc] of emptyCells) enemyGrid[nr][nc].pingSafe = true;
                fx.popup(cx, cy - 10, '📡 CLEAR WATER!', '#2dd4bf', 15);
                updateHud('📡 Sonar scanned 3×3: 0 ships — clear cells marked safe!');
            } else {
                for (const [nr, nc] of foundCells) {
                    sonarBlips.push({ r: nr, c: nc, life: 3.4, maxLife: 3.4 });
                }
                fx.popup(cx, cy - 10, `📡 ${detected} CONTACT${detected > 1 ? 'S' : ''}!`, '#4ade80', 16);
                updateHud(`📡 Sonar locked ${detected} enemy hull contact${detected > 1 ? 's' : ''} in 3×3 zone!`);
            }
        }

        function firePlayerShot(r, c) {
            if (battlePhase !== 'play' || missile) return;
            if (r < 0 || r >= N || c < 0 || c >= N) return;
            if (onlineRole === 'guest') {
                if (turn !== 'player') return;
                if (sonarArmed) {
                    if (sonarCharge < 100) return;
                    sonarArmed = false; sonarCharge = 0;
                    guestPendingAct = { kind: 'sonar', r, c }; guestShotSeq++;
                    playChord([660, 990], 0.2, 'sine', 0.12);
                    return;
                }
                if (enemyGrid[r][c].shot) return;
                guestPendingAct = { kind: 'shot', r, c }; guestShotSeq++;
                turn = 'anim';
                playTone(460, 0.12, 'sawtooth', 0.08);
                return;
            }
            if (turn !== 'player') return;
            if (sonarArmed) {
                triggerSonar(r, c);
                return;
            }
            if (enemyGrid[r][c].shot) return;
            turn = 'anim';
            shotsFired++;
            const tx = R_OX + c * CELL + CELL / 2;
            const ty = R_OY + r * CELL + CELL / 2;
            missile = {
                fromPlayer: true, r, c,
                sx: L_OX + (N * CELL) / 2, sy: L_OY + (N * CELL) / 2,
                tx, ty, t: 0, dur: 0.26
            };
            playTone(460, 0.12, 'sawtooth', 0.08);
        }

        function pickAiTarget() {
            // Filter queued targets
            while (aiQueue.length) {
                const [qr, qc] = aiQueue.shift();
                if (qr >= 0 && qr < N && qc >= 0 && qc < N && !myGrid[qr][qc].shot) return [qr, qc];
            }
            // Checkerboard hunt first
            const even = [], odd = [];
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    if (!myGrid[r][c].shot) {
                        if ((r + c) % 2 === 0) even.push([r, c]);
                        else odd.push([r, c]);
                    }
                }
            }
            const pool = even.length ? even : odd;
            return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
        }

        function resolveMissile() {
            const m = missile;
            missile = null;
            if (m.fromPlayer) {
                const cell = enemyGrid[m.r][m.c];
                cell.shot = true;
                sonarCharge = Math.min(100, sonarCharge + 20);
                if (cell.ship >= 0) {
                    hitsLanded++;
                    hitStreak++;
                    const ship = enemyShips[cell.ship];
                    ship.hits++;
                    const pts = 50 + hitStreak * 20;
                    score += pts;
                    fx.burst(m.tx, m.ty, '#f97316', 16, 210);
                    fx.ring(m.tx, m.ty, '#ef4444', 36, 0.35);
                    fx.shake(6);
                    playTone(220, 0.16, 'sawtooth', 0.14);
                    if (ship.hits >= ship.len) {
                        ship.sunk = true;
                        const sinkPts = ship.len * 60 + 80;
                        score += sinkPts;
                        safeCoins(5 + ship.len, `Sunk ${ship.name}!`, ID, true);
                        playChord([440, 554, 659], 0.22);
                        fx.popup(m.tx, m.ty - 12, `⚓ SUNK ${ship.name.toUpperCase()}! +${sinkPts}`, '#fde047', 15);
                        updateHud(`🔥 Direct Hit! Enemy ${ship.name} SUNK! (+${sinkPts} pts)`);
                    } else {
                        fx.popup(m.tx, m.ty - 10, `HIT! +${pts}`, '#fb923c', 14);
                        updateHud(`💥 Direct Hit! Streak x${hitStreak}!`);
                    }
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    if (enemyShips.every((s) => s.sunk)) {
                        if (onlineRole === 'host') {
                            onlineWinner = 1;
                            active = false; if (raf) cancelAnimationFrame(raf);
                            safeCoins(20, '⚓ Online Battleship Victory!', ID, false);
                            safeConfetti(34); safeSfx('fanfare');
                            battlePhase = 'win';
                            updateHud('🏆 VICTORY! You sunk your friend\'s entire fleet!');
                            draw('👑 FLEET VICTORY!', `+20 Coins! ${againText(ID)}`, '#fde047');
                            return;
                        }
                        const acc = Math.round((hitsLanded / Math.max(1, shotsFired)) * 100);
                        const intact = myShips.filter((s) => !s.sunk).length;
                        const winBonus = 450 + acc * 4 + intact * 75;
                        score += winBonus;
                        best = saveBestScore(BEST_KEY, score, ID + '-best');
                        const coins = 22 + sector * 8;
                        safeCoins(coins, `Naval Sector ${sector} Victory!`, ID, true);
                        safeConfetti(34);
                        safeSfx('fanfare');
                        playChord([523, 659, 784, 1046], 0.28);
                        fx.popup(W / 2, H / 2 - 40, `FLEET DESTROYED! +${winBonus}`, '#fde047', 24);
                        battlePhase = 'win';
                        battleTimer = 2.2;
                        updateHud(`🏆 Victory! Accuracy ${acc}% • +${coins} Coins! Preparing Sector ${sector + 1}...`);
                        return;
                    }
                } else {
                    hitStreak = 0;
                    fx.burst(m.tx, m.ty, '#38bdf8', 9, 120);
                    fx.ring(m.tx, m.ty, '#38bdf8', 24, 0.3);
                    playTone(180, 0.1, 'sine', 0.08);
                    updateHud('🌊 Splash! Enemy fleet returning fire...');
                }
                turn = 'ai';
                aiTimer = 0.38;
            } else {
                const cell = myGrid[m.r][m.c];
                cell.shot = true;
                if (cell.ship >= 0) {
                    const ship = myShips[cell.ship];
                    ship.hits++;
                    aiLastHits.push([m.r, m.c]);
                    fx.burst(m.tx, m.ty, '#ef4444', 16, 200);
                    fx.ring(m.tx, m.ty, '#ef4444', 34, 0.35);
                    fx.shake(7);
                    playTone(150, 0.2, 'sawtooth', 0.14);
                    if (ship.hits >= ship.len) {
                        ship.sunk = true;
                        aiLastHits = aiLastHits.filter(([hr, hc]) => myGrid[hr][hc].ship !== cell.ship);
                        fx.popup(m.tx, m.ty - 10, `OUR ${ship.name.toUpperCase()} SUNK!`, '#f87171', 14);
                        updateHud(`⚠️ Enemy sunk our ${ship.name}! Fire back!`);
                    } else {
                        // Queue smart target neighbors (prioritize aligned axis if 2+ hits)
                        const sameHits = aiLastHits.filter(([hr, hc]) => myGrid[hr][hc].ship === cell.ship);
                        const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]];
                        if (sameHits.length >= 2) {
                            const horiz = sameHits[0][0] === sameHits[1][0];
                            const pri = horiz ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
                            for (const [dr, dc] of pri) aiQueue.unshift([m.r + dr, m.c + dc]);
                        } else {
                            for (const [dr, dc] of dirs) aiQueue.push([m.r + dr, m.c + dc]);
                        }
                        updateHud(`⚠️ Our ${ship.name} took a hit! Strike back!`);
                    }
                    if (myShips.every((s) => s.sunk)) {
                        if (onlineRole === 'host') {
                            onlineWinner = 2;
                            active = false; if (raf) cancelAnimationFrame(raf);
                            safeSfx('gameover');
                            battlePhase = 'lose';
                            const gName = (onlineRoster[1] && onlineRoster[1].name) || 'Friend';
                            updateHud(`💀 ${gName} sunk your fleet!`);
                            draw(`⚓ ${gName} WINS!`, againText(ID), '#ef4444');
                            return;
                        }
                        safeSfx('gameover');
                        best = saveBestScore(BEST_KEY, score, ID + '-best');
                        battlePhase = 'lose';
                        battleTimer = 1.5;
                        updateHud(`💀 Your fleet was sunk in Sector ${sector}! Final Score: ${score}`);
                        return;
                    }
                } else {
                    fx.burst(m.tx, m.ty, '#60a5fa', 7, 100);
                    playTone(210, 0.08, 'sine', 0.06);
                    updateHud('🛡️ Enemy salvo missed! Your turn to fire!');
                }
                turn = 'player';
            }
        }

        function start() {
            if (playAgain(ID)) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0;
            fx.clear();
            setupBattle(1);
            setPauseBtn(ID, false);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ BATTLESHIP PAUSED', 'Press P or Resume to command the fleet!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            radarAngle += dt * 1.6;
            fx.update(dt);
            for (let i = sonarBlips.length - 1; i >= 0; i--) {
                sonarBlips[i].life -= dt;
                if (sonarBlips[i].life <= 0) sonarBlips.splice(i, 1);
            }
            if (sonarSweep) {
                sonarSweep.life -= dt;
                const p = 1 - clamp(sonarSweep.life / sonarSweep.maxLife, 0, 1);
                sonarSweep.r = 10 + (sonarSweep.maxR - 10) * p;
                if (sonarSweep.life <= 0) sonarSweep = null;
            }
            if (onlineRole === 'guest') return;
            if (missile) {
                missile.t += dt / missile.dur;
                if (missile.t >= 1) resolveMissile();
            } else if (battlePhase === 'play' && turn === 'ai' && onlineRole === 'none') {
                aiTimer -= dt;
                if (aiTimer <= 0) {
                    const tgt = pickAiTarget();
                    if (tgt) {
                        const [r, c] = tgt;
                        missile = {
                            fromPlayer: false, r, c,
                            sx: R_OX + (N * CELL) / 2, sy: R_OY + (N * CELL) / 2,
                            tx: L_OX + c * CELL + CELL / 2, ty: L_OY + r * CELL + CELL / 2,
                            t: 0, dur: 0.28
                        };
                        playTone(280, 0.12, 'sawtooth', 0.08);
                    } else {
                        turn = 'player';
                    }
                }
            } else if (battlePhase === 'win') {
                battleTimer -= dt;
                if (battleTimer <= 0) setupBattle(sector + 1);
            } else if (battlePhase === 'lose') {
                battleTimer -= dt;
                if (battleTimer <= 0) {
                    active = false;
                    draw('⚓ FLEET SUNK!', `Sector ${sector} • Score: ${score} • Best: ${best} • Tap to Redeploy!`, '#ef4444');
                }
            }
        }

        // Straight from above: a point of the sea is at the same place in the picture, tall things lean a little to the outside
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: Math.PI / 2, x: W / 2, y: H / 2, z: 0, dist: 620, F: 620, cy: H / 2 }) : null;
        function sea() {
            const g = S.ctx.createLinearGradient(0, 0, 0, H); if (g && g.addColorStop) { g.addColorStop(0, '#07335a'); g.addColorStop(1, '#0a5377'); } S.ctx.fillStyle = g; S.ctx.fillRect(0, 0, W, H); const r = S.dice(6), a = [], b = []; for (let i = 0; i < 520; i++) { const x = r() * W, y = r() * H, w = 5 + r() * 16; (i % 2 ? a : b).push([[x - w, y, 0], [x, y - 1.8, 0], [x + w, y, 0], [x, y + 1, 0]]); } S.many(a, 'rgba(160,225,255,0.13)'); S.many(b, 'rgba(0,16,40,0.20)');
            for (const [ox, oy, c] of [[L_OX, L_OY, '#1376a6'], [R_OX, R_OY, '#0d5a70']]) { const z = N * CELL; S.ctx.fillStyle = 'rgba(0,10,26,0.45)'; rRect(S.ctx, ox - 8, oy - 6, z + 18, z + 18, 12); S.ctx.fill(); S.ctx.fillStyle = '#c3ccd8'; rRect(S.ctx, ox - 9, oy - 9, z + 18, z + 18, 11); S.ctx.fill(); S.ctx.fillStyle = '#64748b'; rRect(S.ctx, ox - 5, oy - 5, z + 10, z + 10, 7); S.ctx.fill(); S.ctx.fillStyle = c; S.ctx.fillRect(ox, oy, z, z); const u = [], v = []; for (let i = 0; i < 170; i++) { const w = 5 + r() * 13, x = ox + w + r() * (z - w * 2), y = oy + 3 + r() * (z - 6); (i % 2 ? u : v).push([[x - w, y, 0], [x - w * 0.3, y - 2.4, 0], [x + w, y, 0], [x + w * 0.2, y + 1.4, 0]]); } S.many(u, 'rgba(200,240,255,0.22)'); S.many(v, 'rgba(0,24,56,0.24)'); }
        }
        // A real ship: a pointed hull with a deck, and towers, guns, planes or a submarine's fin on top
        function ship(cx, cy, len, yaw, sp, k) {
            const l = len * CELL / 2 - 3, w = len >= 5 ? 13 : len === 4 ? 11.5 : 9.5, c = Math.cos(yaw), s = Math.sin(yaw), sub = sp.name === 'Submarine', low = sp.sunk ? 0.55 : 1, grey = S.lit(sub ? '#4a5568' : '#8e9bad', low), q = (f, r, z) => [cx + f * c - r * s, cy + f * s + r * c, z], line = (m, z) => (sub ? [[-1, 0], [-0.8, -0.7], [-0.3, -1], [0.6, -1], [0.92, -0.6], [1, 0], [0.92, 0.6], [0.6, 1], [-0.3, 1], [-0.8, 0.7]] : [[-1, -0.7], [-0.9, -1], [0.45, -1], [0.78, -0.62], [1, 0], [0.78, 0.62], [0.45, 1], [-0.9, 1], [-1, 0.7]]).map(([a, b]) => q(a * l * m, b * w * m, z));
            S.face(line(1.10, 0.2).map((p) => [p[0] + 3, p[1] + 5, 0.2]), 'rgba(0,14,34,0.42)'); S.face(line(1.10, 0.3), 'rgba(235,250,255,0.45)'); S.face(line(0.96, 0.4), S.lit(sp.col, 0.62 * low)); S.face(line(1, 7), S.lit(sp.col, 0.95 * low)); S.face(line(0.91, 7.4), grey, S.lit(sub ? '#2b3444' : '#5d6878', low), 1);
            const f = S.frame(cx, cy, 7, yaw), g = (n) => S.lit(n, low), gun = (x, d) => f.put(x, 0, 3, 5, 5.5, 3, g('#5c677a')).put(x + d * 10, -2.2, 4, 7, 1, 1, g('#2e3645')).put(x + d * 10, 2.2, 4, 7, 1, 1, g('#2e3645'));
            if (sub) f.put(4, 0, 4, 9, 3.6, 5, g('#36404f')).put(6, 0, 12, 1, 1, 5, g('#cbd5e1')).put(-l + 8, 0, 1, 4, 9, 1, g('#36404f')).put(-l + 6, 0, 2, 4, 1.4, 3, g('#36404f'));
            else if (len === 5) { const m = []; for (let a = -l + 12; a < l * 0.7; a += 15) m.push([q(a, -1, 7.8), q(a + 8, -1, 7.8), q(a + 8, 1, 7.8), q(a, 1, 7.8)]); S.many(m, '#ffffff'); S.many([[q(-l + 6, -7.4, 7.8), q(l * 0.5, -7.4, 7.8), q(l * 0.5, -6.6, 7.8), q(-l + 6, -6.6, 7.8)]], '#facc15'); f.put(4, 9, 7, 10, 3.4, 7, g('#d5dce6')).put(6, 9, 17, 4, 2.4, 4, g('#5c677a')).put(6, 9, 24, 1, 1, 5, g('#facc15')); for (const a of [-46, -22, 34]) f.put(a, -4, 2, 6, 1.2, 1.2, g('#e8eef6')).put(a - 1, -4, 2, 1.8, 5, 0.6, g('#94a3b8')).put(a - 5, -4, 2.6, 1, 2.2, 1, g('#dc2626')); }
            else { gun(l * 0.42, 1); if (len === 4) { gun(l * 0.62, 1); gun(-l * 0.62, -1); } else if (len === 3) gun(-l * 0.6, -1); f.put(2, 0, 6, 9, 6.4, 6, g('#dfe5ee')).put(5, 0, 15, 5, 5, 3.4, g('#f4f7fb'), (n, br, p) => { if (n < 4) S.face(S.patch(p, 0.1, 0.35, 0.9, 0.8), '#24405f'); }).put(-9, 0, 9, 4, 3.6, 8, g('#5c677a')).put(-9, 0, 18, 4.2, 3.8, 1.4, g(sp.col)).put(3, 0, 23, 0.8, 0.8, 6, g('#2e3645')); }
            f.draw(); void k;
        }
        function drawRadar(ox, oy, grid, ships, isEnemy) {
            const sz = N * CELL, t = radarAngle, mid = (r, c) => [ox + c * CELL + CELL / 2, oy + r * CELL + CELL / 2], hr = hoverR >= 0 ? hoverR : curR, hc = hoverC >= 0 ? hoverC : curC;
            ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, sz, sz); ctx.clip(); const w = []; for (let i = 0; i < 22; i++) { const x = ox + ((i * 67 + t * 9) % (sz + 40)) - 20, y = oy + (i * 41) % sz + Math.sin(t + i) * 3, l = 9 + (i * 7) % 12; w.push([[x - l, y, 0], [x, y - 2.4, 0], [x + l, y, 0], [x, y + 1.2, 0]]); } S.many(w, 'rgba(220,246,255,0.30)');
            if (isEnemy) { ctx.fillStyle = 'rgba(74,222,128,0.10)'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(ox + sz / 2, oy + sz / 2); ctx.arc(ox + sz / 2, oy + sz / 2, sz * 0.75, t + k * 0.12, t + 0.55); ctx.closePath(); ctx.fill(); } ctx.strokeStyle = 'rgba(134,239,172,0.18)'; ctx.lineWidth = 1; for (const r of [45, 90, 135]) { ctx.beginPath(); ctx.arc(ox + sz / 2, oy + sz / 2, r, 0, Math.PI * 2); ctx.stroke(); } } ctx.restore();
            ctx.strokeStyle = isEnemy ? 'rgba(134,239,172,0.34)' : 'rgba(214,240,255,0.34)'; ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i <= N; i++) { ctx.moveTo(ox + i * CELL, oy); ctx.lineTo(ox + i * CELL, oy + sz); ctx.moveTo(ox, oy + i * CELL); ctx.lineTo(ox + sz, oy + i * CELL); } ctx.stroke();
            ships.forEach((sp, i) => { if (isEnemy && !sp.sunk && battlePhase !== 'lose') return; const cells = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (grid[r][c].ship === i) cells.push([r, c]); if (!cells.length) return; const a = cells[0], b = cells[cells.length - 1], p = mid(...a), q = mid(...b), across = a[0] === b[0]; ship((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, cells.length, (across ? 0 : Math.PI / 2) + (sp.sunk ? 0.05 : Math.sin(t * 0.7 + i) * 0.012), sp, i); });
            for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
                const cell = grid[r][c], [x, y] = mid(r, c), n = r * 8 + c; if (isEnemy && cell.pingSafe && !cell.shot) S.ball(x, y, 1, 4, '#7dd3fc'); if (!cell.shot) continue;
                if (cell.ship >= 0) { S.face(S.disc(x, y, 9, 11, 9), 'rgba(24,12,10,0.7)'); for (let k = 0; k < 3; k++) { const q = (t * 0.7 + k / 3 + n * 0.13) % 1; ctx.globalAlpha = 0.5 * (1 - q); S.ball(x + q * 9, y - q * 6, 14 + q * 44, 5 + q * 9, '#4b4f58'); } ctx.globalAlpha = 1; for (const [d, e, q, col] of [[-3, 2, 7, '#ef4444'], [3, 1, 6, '#f97316'], [0, -1, 5, '#fde047']]) S.ball(x + d, y + e, 12, q + Math.sin(t * 9 + n + d) * 1.1, col); }
                else { S.band(x, y, 0.4, 9.5, 12, 'rgba(235,250,255,0.55)', 1, 20); S.band(x, y, 0.4, 4.5, 6.5, 'rgba(235,250,255,0.85)', 1, 16); S.ball(x, y, 1, 3, '#f8fafc'); }
            }
            if (isEnemy) {
                for (const b of sonarBlips) { const [x, y] = mid(b.r, b.c), a = clamp(b.life / b.maxLife, 0, 1); ctx.globalAlpha = a; S.band(x, y, 0.5, 8 + (1 - a) * 6, 10 + (1 - a) * 6, '#4ade80', 1, 20); S.ball(x, y, 2, 7, '#4ade80'); ctx.globalAlpha = 1; }
                if (active && battlePhase === 'play' && turn === 'player') { if (sonarArmed) { const r0 = Math.max(0, hr - 1), c0 = Math.max(0, hc - 1), a = (Math.min(N - 1, hc + 1) - c0 + 1) * CELL, b = (Math.min(N - 1, hr + 1) - r0 + 1) * CELL; ctx.fillStyle = 'rgba(74,222,128,0.22)'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5; ctx.fillRect(ox + c0 * CELL, oy + r0 * CELL, a, b); ctx.strokeRect(ox + c0 * CELL, oy + r0 * CELL, a, b); } else if (!grid[hr][hc].shot) { const [x, y] = mid(hr, hc), z = 12 + Math.sin(t * 5); ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, z, 0, Math.PI * 2); for (const [d, e] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + d * 6, y + e * 6); ctx.lineTo(x + d * 16, y + e * 16); } ctx.stroke(); } }
            }
            let bx = ox; for (const sp of ships) { const bw = sp.len * 11 + 8, y = oy + sz + 18; ctx.fillStyle = sp.sunk ? 'rgba(127,29,29,0.85)' : 'rgba(10,25,47,0.9)'; ctx.strokeStyle = sp.sunk ? '#ef4444' : sp.col; ctx.lineWidth = 1.5; rRect(ctx, bx, y, bw, 22, 6); ctx.fill(); ctx.stroke(); ctx.fillStyle = sp.sunk ? '#fca5a5' : '#f1f5f9'; ctx.font = '800 10px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sp.sunk ? '✖' : String(sp.len), bx + bw / 2, y + 11); bx += bw + 6; }
        }

        function draw(overlayTitle, overlaySub, accent) {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#38bdf8'); return; }
            ctx.save();
            S.begin();
            fx.applyShake(ctx);
            S.still('sea', sea);

            // Top Banner
            ctx.textAlign = 'center';
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 20px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`⚓ NAVAL BATTLESHIP — SECTOR ${sector}`, W / 2, 34);

            ctx.font = '800 13px Outfit, sans-serif';
            ctx.fillStyle = '#93c5fd';
            ctx.fillText('🛡️ YOUR FLEET (8×8)', L_OX + (N * CELL) / 2, 98);
            ctx.fillStyle = sonarArmed ? '#4ade80' : '#fca5a5';
            ctx.fillText(sonarArmed ? '📡 SELECT 3×3 SONAR TARGET!' : '🎯 ENEMY RADAR — CLICK TO FIRE', R_OX + (N * CELL) / 2, 98);

            drawRadar(L_OX, L_OY, myGrid, myShips, false);
            drawRadar(R_OX, R_OY, enemyGrid, enemyShips, true);

            // Center Tactical Strip
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 2;
            rRect(ctx, 304, 122, 112, 272, 14);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = turn === 'player' ? '#4ade80' : '#f87171';
            ctx.font = '900 12px Outfit, sans-serif';
            ctx.fillText(turn === 'player' ? 'YOUR SALVO' : 'INCOMING!', 360, 150);

            ctx.fillStyle = '#fde047';
            ctx.font = '900 16px Outfit, sans-serif';
            ctx.fillText(`🔥 x${hitStreak}`, 360, 182);

            // Rechargeable Sonar Button
            const sonarReady = sonarCharge >= 100;
            drawPillBtn(ctx, SONAR_BTN, sonarArmed ? '📡 ARMED!' : sonarReady ? '📡 SONAR 3×3' : `📡 ${sonarCharge}%`, {
                bg: sonarArmed ? 'rgba(34,197,94,0.38)' : sonarReady ? 'rgba(16,185,129,0.28)' : 'rgba(30,41,59,0.85)',
                stroke: sonarReady ? '#4ade80' : '#475569',
                textCol: sonarReady ? '#dcfce7' : '#94a3b8',
                glow: sonarReady ? 12 : 0,
                font: '900 12px Outfit, sans-serif'
            });

            // Sonar progress bar
            ctx.fillStyle = '#1e293b';
            rRect(ctx, 314, 288, 92, 10, 5);
            ctx.fill();
            ctx.fillStyle = sonarReady ? '#4ade80' : '#38bdf8';
            rRect(ctx, 314, 288, (92 * sonarCharge) / 100, 10, 5);
            ctx.fill();

            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 10px Outfit, sans-serif';
            ctx.fillText('Recharges +20%', 360, 318);
            ctx.fillText('per salvo shot', 360, 334);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText('Key [E] Sonar', 360, 368);

            // Sonar sweep wave
            if (sonarSweep) {
                ctx.save();
                ctx.strokeStyle = '#4ade80';
                ctx.lineWidth = 3;
                ctx.globalAlpha = clamp(sonarSweep.life / sonarSweep.maxLife, 0, 1);
                ctx.beginPath();
                ctx.arc(sonarSweep.x, sonarSweep.y, sonarSweep.r, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            // Flying missile arc
            if (missile) {
                const t = clamp(missile.t, 0, 1);
                const mx = missile.sx + (missile.tx - missile.sx) * t;
                const my = missile.sy + (missile.ty - missile.sy) * t, mz = Math.sin(t * Math.PI) * 150;
                S.shadow(mx, my, 0.4, 6, 0.4);
                const f = S.frame(mx, my, mz + 6, Math.atan2(missile.ty - missile.sy, missile.tx - missile.sx), -Math.cos(t * Math.PI) * 0.8);
                f.put(0, 0, 0, 10, 3, 3, '#f8fafc').put(12, 0, 0, 3, 2.2, 2.2, missile.fromPlayer ? '#facc15' : '#ef4444').put(-8, 0, 0, 2.4, 7, 1, '#ef4444').put(-8, 0, 0, 2.4, 1, 7, '#ef4444');
                f.draw();
                for (let i = 1; i < 6; i++) S.ball(...f.at(-10 - i * 7, 0, 0), 6.5 - i, i < 3 ? '#fde047' : '#fb923c');
            }

            S.end();
            fx.draw(ctx);
            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#38bdf8');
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
            setupBattle(1);
            draw('⚓ NAVAL BATTLESHIP!', 'Sink all 5 enemy ships • Use your rechargeable 📡 3×3 Sonar Ping!', '#38bdf8');
        }

        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - R_OX) / CELL);
            const r = Math.floor((pt.y - R_OY) / CELL);
            if (r >= 0 && r < N && c >= 0 && c < N) { hoverR = r; hoverC = c; }
            else { hoverR = -1; hoverC = -1; }
        });

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            if (battlePhase === 'win' && onlineRole === 'none') { setupBattle(sector + 1); return; }
            const pt = getCanvasPoint(canvas, e);
            if (inRect(pt, SONAR_BTN)) {
                if (sonarCharge >= 100 && turn === 'player' && !missile) {
                    sonarArmed = !sonarArmed;
                    playTone(sonarArmed ? 720 : 420, 0.08, 'sine', 0.12);
                    updateHud(sonarArmed ? '📡 Sonar Armed! Tap any cell on Enemy Radar to scan 3×3!' : 'Sonar disarmed — fire salvos!');
                } else {
                    playTone(180, 0.08, 'sawtooth', 0.08);
                }
                return;
            }
            const c = Math.floor((pt.x - R_OX) / CELL);
            const r = Math.floor((pt.y - R_OY) / CELL);
            if (r >= 0 && r < N && c >= 0 && c < N) {
                curR = r; curC = c;
                firePlayerShot(r, c);
            }
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (!active && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); curR = (curR + N - 1) % N; hoverR = curR; hoverC = curC; }
            else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); curR = (curR + 1) % N; hoverR = curR; hoverC = curC; }
            else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); curC = (curC + N - 1) % N; hoverR = curR; hoverC = curC; }
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); curC = (curC + 1) % N; hoverR = curR; hoverC = curC; }
            else if (e.key === 'e' || e.key === 'E') {
                e.preventDefault();
                if (sonarCharge >= 100 && turn === 'player') { sonarArmed = !sonarArmed; playTone(680, 0.08); }
            } else if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                firePlayerShot(curR, curC);
            }
        });

        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                allowMultiCount: false,
                allowLocal2P: false,
                soloLabel: '🤖 Solo vs AI Fleet',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role === 'host' ? 'host' : 'guest';
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    guestShotSeq = 0; hostLastShotSeq = 0; guestPendingAct = null;
                    start();
                    if (onlineRole === 'guest') turn = 'ai';
                },
                onStopMatch() { onlineRole = 'none'; onlineRoster = []; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onSolo() { onlineRole = 'none'; onlineRoster = []; start(); },
                packHostState() {
                    // Guest's own fleet = Host's enemyGrid/enemyShips; Guest's target radar = MASKED Host myGrid!
                    const gGrid = enemyGrid.map(row => row.map(cell => [cell.ship, cell.shot ? 1 : 0, cell.pingSafe ? 1 : 0]));
                    const hGrid = myGrid.map(row => row.map(cell => {
                        const revealed = cell.shot || (cell.ship >= 0 && myShips[cell.ship] && myShips[cell.ship].sunk) || onlineWinner > 0;
                        return [revealed ? cell.ship : -1, cell.shot ? 1 : 0, cell.pingSafe ? 1 : 0];
                    }));
                    const gShips = enemyShips.map(s => ({ name: s.name, len: s.len, col: s.col, hits: s.hits, sunk: s.sunk }));
                    const hShips = myShips.map(s => ({ name: s.name, len: s.len, col: s.col, hits: s.sunk ? s.len : 0, sunk: s.sunk }));
                    return {
                        gGrid, hGrid, gShips, hShips,
                        gTurn: turn === 'ai' ? 'player' : (turn === 'player' ? 'ai' : 'anim'),
                        gSonar: guestSonarCharge,
                        gBlips: guestSonarBlips.slice(),
                        over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.gGrid)) {
                        myGrid = st.gGrid.map(row => row.map(c => ({ ship: c[0], shot: c[1] === 1, pingSafe: c[2] === 1 })));
                    }
                    if (Array.isArray(st.hGrid)) {
                        enemyGrid = st.hGrid.map(row => row.map(c => ({ ship: c[0], shot: c[1] === 1, pingSafe: c[2] === 1 })));
                    }
                    if (Array.isArray(st.gShips)) myShips = st.gShips.map(s => ({ ...s, cells: [] }));
                    if (Array.isArray(st.hShips)) enemyShips = st.hShips.map(s => ({ ...s, cells: [] }));
                    if (st.gTurn) turn = st.gTurn;
                    if (typeof st.gSonar === 'number') sonarCharge = st.gSonar;
                    if (Array.isArray(st.gBlips) && st.gBlips.length) {
                        sonarBlips = st.gBlips.map(b => ({ r: b[0], c: b[1], life: 2.5, maxLife: 2.5 }));
                    }
                    updateHud(turn === 'player' ? '🌐 YOUR SALVO! Tap Enemy Radar to fire!' : '🌐 Waiting for opponent salvo...');
                    if (st.over && active) {
                        active = false; if (raf) cancelAnimationFrame(raf);
                        const iWon = st.win === 2;
                        if (iWon) { safeCoins(20, '⚓ Online Battleship Victory!', ID, false); safeConfetti(34); safeSfx('fanfare'); }
                        else safeSfx('gameover');
                        const hName = (onlineRoster[0] && onlineRoster[0].name) || 'HOST';
                        draw(iWon ? '👑 FLEET VICTORY!' : `⚓ ${hName} WINS!`, againText(ID), iWon ? '#fde047' : '#ef4444');
                    }
                },
                packGuestInput() { return { seq: guestShotSeq, act: guestPendingAct }; },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host' || !active || !inp.act) return;
                    if (inp.seq && inp.seq > hostLastShotSeq && battlePhase === 'play' && turn === 'ai' && !missile) {
                        hostLastShotSeq = inp.seq;
                        const r = clamp(Number(inp.act.r) | 0, 0, N - 1);
                        const c = clamp(Number(inp.act.c) | 0, 0, N - 1);
                        if (inp.act.kind === 'sonar' && guestSonarCharge >= 100) {
                            guestSonarCharge = 0;
                            guestSonarBlips = [];
                            for (let dr = -1; dr <= 1; dr++) {
                                for (let dc = -1; dc <= 1; dc++) {
                                    const nr = r + dr, nc = c + dc;
                                    if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
                                    if (myGrid[nr][nc].ship >= 0 && !myGrid[nr][nc].shot) guestSonarBlips.push([nr, nc]);
                                }
                            }
                            if (guestSonarBlips.length === 0) {
                                for (let dr = -1; dr <= 1; dr++) {
                                    for (let dc = -1; dc <= 1; dc++) {
                                        const nr = r + dr, nc = c + dc;
                                        if (nr >= 0 && nr < N && nc >= 0 && nc < N && !myGrid[nr][nc].shot) myGrid[nr][nc].pingSafe = true;
                                    }
                                }
                            }
                            return;
                        }
                        if (!myGrid[r][c].shot) {
                            guestSonarCharge = Math.min(100, guestSonarCharge + 20);
                            guestSonarBlips = [];
                            turn = 'anim';
                            missile = {
                                fromPlayer: false, r, c,
                                sx: R_OX + (N * CELL) / 2, sy: R_OY + (N * CELL) / 2,
                                tx: L_OX + c * CELL + CELL / 2, ty: L_OY + r * CELL + CELL / 2,
                                t: 0, dur: 0.26
                            };
                            playTone(280, 0.12, 'sawtooth', 0.08);
                        }
                    }
                }
            });
        }
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(ID, false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 4: ♟️ TURBO CHECKERS (`checkers`)
    // 8x8 Neon Checkers + Forced Multi-Jump Chains + Golden Crown Kings + AI!
    // =========================================================================
    (function initCheckersGame() {
        const ID = 'checkers';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_checkers_best';
        const N = 8, CELL = 52, OX = 42, OY = 32;

        // Board values: 0=empty, 1=Player Man, 2=Player King, -1=AI/P2 Man, -2=AI/P2 King
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), tier = 1, p1Wins = 0, p2Wins = 0;
        let board = [], turn = 1; // 1=Player 1 (Cyan), -1=AI or Player 2 (Red)
        let selected = null, validMoves = [], chainPiece = null, chainCount = 0;
        let anim = null, aiDelay = 0, phase = 'play', phaseTimer = 0;
        let curR = 5, curC = 0;
        let onlineRole = 'none', hostMoveSeq = 0, guestLastHostSeq = 0, guestMoveSeq = 0, guestLastMove = null, hostLastGuestMoveSeq = 0;
        const fx = createFX();
        const is2P = () => onlineRole !== 'none' || Boolean(global.Cube2P && global.Cube2P.isEnabled(ID));

        function isOwner(val, player) {
            return player === 1 ? val > 0 : val < 0;
        }
        function isKing(val) {
            return Math.abs(val) === 2;
        }

        function countPieces(b) {
            let p = 0, a = 0;
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    if (b[r][c] > 0) p++;
                    else if (b[r][c] < 0) a++;
                }
            }
            return { p, a };
        }

        function updateHud(msg) {
            const cnt = countPieces(board);
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', is2P() ? `P1 ${p1Wins}-${p2Wins} P2` : `Tier ${tier}`);
            setElText(ID + '-stat3', `🔵${cnt.p} vs 🔴${cnt.a}`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function pieceDirs(val) {
            if (isKing(val)) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
            return val > 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
        }

        function getPieceJumps(b, r, c) {
            const val = b[r][c];
            if (!val) return [];
            const player = val > 0 ? 1 : -1;
            const res = [];
            for (const [dr, dc] of pieceDirs(val)) {
                const mr = r + dr, mc = c + dc;
                const lr = r + dr * 2, lc = c + dc * 2;
                if (lr >= 0 && lr < N && lc >= 0 && lc < N && b[lr][lc] === 0 && isOwner(b[mr][mc], -player)) {
                    res.push({ fr: r, fc: c, tr: lr, tc: lc, capR: mr, capC: mc });
                }
            }
            return res;
        }

        function getPieceSlides(b, r, c) {
            const val = b[r][c];
            if (!val) return [];
            const res = [];
            for (const [dr, dc] of pieceDirs(val)) {
                const nr = r + dr, nc = c + dc;
                if (nr >= 0 && nr < N && nc >= 0 && nc < N && b[nr][nc] === 0) {
                    res.push({ fr: r, fc: c, tr: nr, tc: nc, capR: -1, capC: -1 });
                }
            }
            return res;
        }

        function getAllMoves(b, player, restrictPos = null) {
            const jumps = [], slides = [];
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    if (!isOwner(b[r][c], player)) continue;
                    if (restrictPos && (restrictPos.r !== r || restrictPos.c !== c)) continue;
                    const j = getPieceJumps(b, r, c);
                    if (j.length) jumps.push(...j);
                    else if (!restrictPos) slides.push(...getPieceSlides(b, r, c));
                }
            }
            return jumps.length ? jumps : slides;
        }

        function cloneBoard(b) {
            return b.map((row) => row.slice());
        }

        // Expand complete AI turn sequences (including full multi-jumps!)
        function getTurnSequences(b, player) {
            const firstMoves = getAllMoves(b, player);
            if (!firstMoves.length) return [];
            if (firstMoves[0].capR < 0) return firstMoves.map((m) => [m]);
            const seqs = [];
            function expand(curB, m, path) {
                const nb = cloneBoard(curB);
                let val = nb[m.fr][m.fc];
                nb[m.fr][m.fc] = 0;
                nb[m.capR][m.capC] = 0;
                let crowned = false;
                if (val === 1 && m.tr === 0) { val = 2; crowned = true; }
                if (val === -1 && m.tr === N - 1) { val = -2; crowned = true; }
                nb[m.tr][m.tc] = val;
                const nextJumps = crowned ? [] : getPieceJumps(nb, m.tr, m.tc);
                if (!nextJumps.length) {
                    seqs.push({ steps: path.concat([m]), board: nb });
                } else {
                    for (const nj of nextJumps) expand(nb, nj, path.concat([m]));
                }
            }
            for (const m of firstMoves) expand(b, m, []);
            return seqs.map((s) => s.steps);
        }

        function applySequence(b, steps) {
            const nb = cloneBoard(b);
            for (const m of steps) {
                let val = nb[m.fr][m.fc];
                nb[m.fr][m.fc] = 0;
                if (m.capR >= 0) nb[m.capR][m.capC] = 0;
                if (val === 1 && m.tr === 0) val = 2;
                if (val === -1 && m.tr === N - 1) val = -2;
                nb[m.tr][m.tc] = val;
            }
            return nb;
        }

        function evalCheckers(b) {
            let s = 0;
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    const v = b[r][c];
                    if (!v) continue;
                    const center = (c >= 2 && c <= 5 && r >= 2 && r <= 5) ? 1.5 : 0;
                    if (v === -1) s += 10 + r * 0.7 + center + (r === 0 ? 1.5 : 0);
                    else if (v === -2) s += 19 + center;
                    else if (v === 1) s -= 10 + (N - 1 - r) * 0.7 + center + (r === N - 1 ? 1.5 : 0);
                    else if (v === 2) s -= 19 + center;
                }
            }
            return s;
        }

        function minimaxC(b, depth, alpha, beta, maximizing) {
            const player = maximizing ? -1 : 1;
            const seqs = getTurnSequences(b, player);
            if (!seqs.length) return { score: maximizing ? -9999 - depth : 9999 + depth };
            if (depth === 0) return { score: evalCheckers(b) };

            let bestSeq = seqs[0];
            if (maximizing) {
                let bestVal = -Infinity;
                for (const seq of seqs) {
                    const nb = applySequence(b, seq);
                    const sc = minimaxC(nb, depth - 1, alpha, beta, false).score;
                    if (sc > bestVal) { bestVal = sc; bestSeq = seq; }
                    alpha = Math.max(alpha, bestVal);
                    if (alpha >= beta) break;
                }
                return { seq: bestSeq, score: bestVal };
            } else {
                let bestVal = Infinity;
                for (const seq of seqs) {
                    const nb = applySequence(b, seq);
                    const sc = minimaxC(nb, depth - 1, alpha, beta, true).score;
                    if (sc < bestVal) { bestVal = sc; bestSeq = seq; }
                    beta = Math.min(beta, bestVal);
                    if (alpha >= beta) break;
                }
                return { seq: bestSeq, score: bestVal };
            }
        }

        function setupBoard(t) {
            tier = t;
            board = Array.from({ length: N }, () => Array(N).fill(0));
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    if ((r + c) % 2 === 1) {
                        if (r < 3) board[r][c] = -1;
                        else if (r > 4) board[r][c] = 1;
                    }
                }
            }
            turn = 1;
            selected = null;
            validMoves = [];
            chainPiece = null;
            chainCount = 0;
            anim = null;
            aiDelay = 0;
            phase = 'play';
            phaseTimer = 0;
            updateHud(is2P()
                ? '👥 2P Checkers! 🔵 Player 1 (Cyan) moves first — Forced jumps & Kings active!'
                : `Tier ${tier}: Click a Cyan checker to move (Forced captures active!)`);
        }

        function executeMove(m, remainingAiSteps = null) {
            const val = board[m.fr][m.fc];
            board[m.fr][m.fc] = 0;
            anim = {
                m, val, t: 0, dur: 0.2,
                remainingAiSteps: remainingAiSteps || null
            };
            playTone(val > 0 ? 480 : 320, 0.08, 'triangle', 0.1);
        }

        function finishAnim() {
            const { m, remainingAiSteps } = anim;
            let val = anim.val;
            anim = null;
            const player = val > 0 ? 1 : -1;
            const cx = OX + m.tc * CELL + CELL / 2;
            const cy = OY + m.tr * CELL + CELL / 2;

            if (m.capR >= 0) {
                const capX = OX + m.capC * CELL + CELL / 2;
                const capY = OY + m.capR * CELL + CELL / 2;
                const wasKing = isKing(board[m.capR][m.capC]);
                board[m.capR][m.capC] = 0;
                fx.burst(capX, capY, player === 1 ? '#f43f5e' : '#22d3ee', 16, 190);
                fx.ring(capX, capY, '#fde047', 34, 0.35);
                fx.shake(5);
                playTone(player === 1 ? 640 : 210, 0.12, 'square', 0.11);
                if (player === 1) {
                    chainCount++;
                    const pts = (wasKing ? 110 : 65) * chainCount;
                    score += pts;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    const label = chainCount >= 3 ? `TRIPLE JUMP! +${pts}` : chainCount === 2 ? `DOUBLE JUMP! +${pts}` : `CAPTURE +${pts}`;
                    fx.popup(cx, cy - 16, label, chainCount >= 2 ? '#fde047' : '#4ade80', chainCount >= 2 ? 17 : 14);
                    if (chainCount >= 2) safeCoins(4 * chainCount, 'Multi-Jump Chain!', ID, true);
                }
            }

            let crowned = false;
            if (val === 1 && m.tr === 0) { val = 2; crowned = true; }
            if (val === -1 && m.tr === N - 1) { val = -2; crowned = true; }
            board[m.tr][m.tc] = val;

            if (crowned) {
                fx.burst(cx, cy, '#fde047', 22, 210);
                fx.ring(cx, cy, '#fde047', 42, 0.45);
                playChord([523, 659, 784], 0.2);
                if (player === 1) {
                    score += 120;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    fx.popup(cx, cy - 18, '👑 KING CROWNED! +120', '#fde047', 16);
                }
            }

            // Continue AI multi-jump sequence if scheduled (1P only)
            if (!is2P() && player === -1 && remainingAiSteps && remainingAiSteps.length > 0) {
                const nextM = remainingAiSteps.shift();
                executeMove(nextM, remainingAiSteps);
                return;
            }

            // Check human multi-jump continuation (P1 in 1P, BOTH P1 & P2 in 2P!)
            if ((player === 1 || is2P()) && m.capR >= 0 && !crowned) {
                const more = getPieceJumps(board, m.tr, m.tc);
                if (more.length) {
                    chainPiece = { r: m.tr, c: m.tc };
                    selected = { r: m.tr, c: m.tc };
                    validMoves = more;
                    if (onlineRole === 'host') { hostMoveSeq++; if (global.CubeJoin) global.CubeJoin.pushNow(ID); }
                    updateHud(`⚡ ${player === 1 ? '🔵 P1' : '🔴 P2'} MULTI-JUMP! Keep jumping with your glowing piece!`);
                    return;
                }
            }

            // End turn
            chainPiece = null;
            chainCount = 0;
            selected = null;
            validMoves = [];
            turn = -player;

            // Check victory / defeat (no pieces or no legal moves for next player)
            const nextMoves = getAllMoves(board, turn);
            if (!nextMoves.length) {
                if (is2P()) {
                    const winnerP = turn === -1 ? 1 : 2;
                    if (winnerP === 1) p1Wins++; else p2Wins++;
                    score += 350;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    safeCoins(15, `2P Checkers P${winnerP} Victory!`, ID, true);
                    safeConfetti(30);
                    safeSfx('fanfare');
                    playChord([523, 659, 784, 1046], 0.28);
                    fx.popup(OX + (N * CELL) / 2, OY + (N * CELL) / 2, `🏆 PLAYER ${winnerP} WINS!`, winnerP === 1 ? '#22d3ee' : '#fb7185', 22);
                    phase = 'win';
                    phaseTimer = 2.2;
                    if (onlineRole === 'host') { hostMoveSeq++; if (global.CubeJoin) global.CubeJoin.pushNow(ID); }
                    updateHud(`👑 PLAYER ${winnerP} (${winnerP === 1 ? 'CYAN' : 'RED'}) WINS! (${p1Wins}-${p2Wins}) The next round starts soon!`);
                    return;
                }
                if (turn === -1) {
                    const cnt = countPieces(board);
                    const winBonus = 380 + tier * 150 + cnt.p * 35;
                    score += winBonus;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    const coins = 12 + tier * 6;
                    safeCoins(coins, `Turbo Checkers Tier ${tier} Clear!`, ID, true);
                    safeConfetti(30);
                    safeSfx('fanfare');
                    playChord([523, 659, 784, 1046], 0.28);
                    fx.popup(OX + (N * CELL) / 2, OY + (N * CELL) / 2, `TIER ${tier} VICTORY! +${winBonus}`, '#fde047', 22);
                    phase = 'win';
                    phaseTimer = 2.0;
                    updateHud(`👑 Tier ${tier} Cleared! +${coins} Coins! Advancing to Tier ${tier + 1}...`);
                } else {
                    safeSfx('gameover');
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    phase = 'lose';
                    phaseTimer = 1.4;
                    updateHud(`🔴 Out of moves on Tier ${tier}! Final Score: ${score}`);
                }
                return;
            }

            if (is2P()) {
                const forced = nextMoves[0].capR >= 0;
                if (onlineRole === 'host') {
                    hostMoveSeq++;
                    if (global.CubeJoin) global.CubeJoin.pushNow(ID);
                    updateHud(turn === 1
                        ? (forced ? '⚡ YOUR TURN (Cyan) — FORCED JUMP!' : '🔵 YOUR TURN (Host Cyan) — select a checker!')
                        : '🔴 Waiting for Player 2 (Red)...');
                } else if (onlineRole === 'guest') {
                    updateHud(turn === -1
                        ? (forced ? '⚡ YOUR TURN (Red) — FORCED JUMP!' : '🔴 YOUR TURN (Guest Red) — select a checker!')
                        : '🔵 Waiting for Host (Cyan)...');
                } else {
                    const who = turn === 1 ? '🔵 Player 1 (Cyan)' : '🔴 Player 2 (Red)';
                    updateHud(forced ? `⚡ ${who} FORCED JUMP! Capture an enemy piece!` : `${who} turn — select a checker!`);
                }
            } else if (turn === -1) {
                aiDelay = 0.36;
                updateHud('🤖 Red AI is planning its move...');
            } else {
                const forced = nextMoves[0].capR >= 0;
                updateHud(forced ? '⚡ FORCED JUMP! Capture an enemy piece!' : '🔵 Your turn — select a Cyan checker!');
            }
        }

        function start() {
            if (playAgain(ID)) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; p1Wins = 0; p2Wins = 0;
            fx.clear();
            setupBoard(1);
            setPauseBtn(ID, false);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ CHECKERS PAUSED', 'Press P or Resume to capture the board!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            fx.update(dt);
            if (anim) {
                anim.t += dt / anim.dur;
                if (anim.t >= 1) finishAnim();
            } else if (!is2P() && phase === 'play' && turn === -1) {
                aiDelay -= dt;
                if (aiDelay <= 0) {
                    const depth = tier === 1 ? 2 : 3;
                    const res = minimaxC(board, depth, -Infinity, Infinity, true);
                    if (res.seq && res.seq.length) {
                        const steps = res.seq.slice();
                        const first = steps.shift();
                        executeMove(first, steps);
                    }
                }
            } else if (phase === 'win') {
                phaseTimer -= dt;
                if (phaseTimer <= 0) setupBoard(is2P() ? 1 : tier + 1);
            } else if (phase === 'lose') {
                phaseTimer -= dt;
                if (phaseTimer <= 0) {
                    active = false;
                    draw('♟️ CHECKERS DEFEAT!', `Reached Tier ${tier} • Score: ${score} • Best: ${best}`, '#f43f5e');
                }
            }
        }

        function drawChecker(x, y, val, highlight = false) {
            const r = CELL * 0.39;
            ctx.save();
            // Drop shadow
            ctx.fillStyle = 'rgba(0,0,0,0.42)';
            ctx.beginPath();
            ctx.arc(x, y + 4, r, 0, Math.PI * 2);
            ctx.fill();

            const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 3, x, y, r);
            if (val > 0) {
                g.addColorStop(0, '#a5f3fc');
                g.addColorStop(0.55, '#06b6d4');
                g.addColorStop(1, '#0e7490');
            } else {
                g.addColorStop(0, '#fda4af');
                g.addColorStop(0.55, '#f43f5e');
                g.addColorStop(1, '#9f1239');
            }
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = highlight ? '#fde047' : 'rgba(255,255,255,0.4)';
            ctx.lineWidth = highlight ? 3.5 : 2;
            ctx.stroke();

            // Inner ridge
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(x, y, r * 0.68, 0, Math.PI * 2);
            ctx.stroke();

            if (isKing(val)) {
                ctx.font = '900 18px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('👑', x, y + 1);
            }
            ctx.restore();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            drawDarkBg(ctx, W, H, '#0b1022', '#171530', 'rgba(168,85,247,0.05)');
            fx.applyShake(ctx);

            const tNow = performance.now() / 1000;
            const bw = N * CELL;

            // Board frame
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
            ctx.lineWidth = 3;
            rRect(ctx, OX - 8, OY - 8, bw + 16, bw + 16, 14);
            ctx.fill();
            ctx.stroke();

            const twoP = is2P();
            const allPlayerMoves = (active && (turn === 1 || twoP) && !anim && phase === 'play') ? getAllMoves(board, turn, chainPiece) : [];
            const forcedJump = allPlayerMoves.length > 0 && allPlayerMoves[0].capR >= 0;
            const real3D = look3D(ID, ctx, { n: N, cell: CELL, ox: OX, oy: OY, board, sel: selected, cur: active ? { r: curR, c: curC } : null, must: forcedJump ? allPlayerMoves.map((m) => ({ r: m.fr, c: m.fc })) : [], anim, moves: validMoves, king: isKing });

            if (!real3D) {
            // Squares
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    const x = OX + c * CELL, y = OY + r * CELL;
                    const dark = (r + c) % 2 === 1;
                    ctx.fillStyle = dark ? '#1e293b' : '#334155';
                    ctx.fillRect(x, y, CELL, CELL);
                    if (selected && selected.r === r && selected.c === c) {
                        ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
                        ctx.fillRect(x, y, CELL, CELL);
                    }
                    if (active && r === curR && c === curC) {
                        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
                        ctx.lineWidth = 2;
                        ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
                    }
                }
            }

            // Pieces
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    const v = board[r][c];
                    if (!v) continue;
                    const mustJumpHere = forcedJump && allPlayerMoves.some((m) => m.fr === r && m.fc === c);
                    const isSel = selected && selected.r === r && selected.c === c;
                    drawChecker(OX + c * CELL + CELL / 2, OY + r * CELL + CELL / 2, v, isSel || mustJumpHere);
                }
            }

            // Moving animated piece
            if (anim) {
                const t = clamp(anim.t, 0, 1);
                const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                const fx0 = OX + anim.m.fc * CELL + CELL / 2;
                const fy0 = OY + anim.m.fr * CELL + CELL / 2;
                const tx0 = OX + anim.m.tc * CELL + CELL / 2;
                const ty0 = OY + anim.m.tr * CELL + CELL / 2;
                const lift = anim.m.capR >= 0 ? Math.sin(t * Math.PI) * 18 : 0;
                drawChecker(fx0 + (tx0 - fx0) * ease, fy0 + (ty0 - fy0) * ease - lift, anim.val, true);
            }

            // Glowing valid destination dots
            for (const m of validMoves) {
                const cx = OX + m.tc * CELL + CELL / 2;
                const cy = OY + m.tr * CELL + CELL / 2;
                const isCap = m.capR >= 0;
                ctx.save();
                ctx.fillStyle = isCap ? '#facc15' : '#4ade80';
                ctx.shadowColor = ctx.fillStyle;
                ctx.shadowBlur = 12;
                ctx.beginPath();
                ctx.arc(cx, cy, (isCap ? 11 : 8) + Math.sin(tNow * 7) * 1.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            }
            // Right HUD Panel
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 2;
            rRect(ctx, 484, 32, 214, 416, 16);
            ctx.fill();
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 18px DynaPuff, Outfit, sans-serif';
            ctx.fillText('TURBO CHECKERS', 591, 66);

            const cnt = countPieces(board);
            drawPillBtn(ctx, { x: 502, y: 88, w: 178, h: 46 }, twoP ? (turn === 1 ? '🔵 P1 CYAN MOVE' : '🔴 P2 RED MOVE') : (turn === 1 ? '🔵 YOUR MOVE' : '🔴 AI THINKING'), {
                bg: turn === 1 ? 'rgba(6,182,212,0.22)' : 'rgba(244,63,94,0.22)',
                stroke: turn === 1 ? '#22d3ee' : '#f43f5e',
                glow: 8,
                font: '900 14px Outfit, sans-serif'
            });

            if (forcedJump) {
                drawPillBtn(ctx, { x: 502, y: 148, w: 178, h: 36 }, '⚡ FORCED JUMP!', {
                    bg: 'rgba(250,204,21,0.22)',
                    stroke: '#facc15',
                    textCol: '#fef08a',
                    glow: 10,
                    font: '900 13px Outfit, sans-serif'
                });
            }

            ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
            rRect(ctx, 502, 198, 178, 86, 12);
            ctx.fill();
            ctx.fillStyle = '#22d3ee';
            ctx.font = '900 22px Outfit, sans-serif';
            ctx.fillText(`🔵 ${cnt.p}   vs   🔴 ${cnt.a}`, 591, 232);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText(twoP ? `2P SCORE: P1 ${p1Wins} - ${p2Wins} P2` : `TIER ${tier} TOURNAMENT`, 591, 264);

            ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
            rRect(ctx, 502, 300, 178, 126, 12);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.font = '800 13px Outfit, sans-serif';
            ctx.fillText('👑 PRO RULES', 591, 326);
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('• Forced multi-jump chains!', 591, 352);
            ctx.fillText('• Reach top row for King 👑', 591, 374);
            ctx.fillText('• Clear all Red to climb Tier', 591, 396);

            fx.draw(ctx);
            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#22d3ee');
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
            setupBoard(1);
            draw(
                is2P() ? '♟️ TURBO CHECKERS — 2P!' : '♟️ TURBO CHECKERS!',
                is2P() ? '2-Player Pass & Play! Cyan (P1) vs Red (P2) • Multi-jump chains & 👑 Kings!' : 'Tap Cyan pieces -> glowing dots • Multi-jump chains & 👑 King promotions!',
                '#22d3ee'
            );
        }

        function handleBoardClick(r, c) {
            if (!active || paused || phase !== 'play' || anim) return;
            if (onlineRole === 'host' && turn !== 1) return;
            if (onlineRole === 'guest' && turn !== -1) return;
            if (!is2P() && turn !== 1) return;
            if (r < 0 || r >= N || c < 0 || c >= N) return;
            curR = r; curC = c;
            const chosenMove = validMoves.find((m) => m.tr === r && m.tc === c);
            if (chosenMove) {
                if (onlineRole === 'guest') {
                    guestMoveSeq++;
                    guestLastMove = Object.assign({}, chosenMove);
                    if (global.CubeJoin) global.CubeJoin.pushNow(ID);
                }
                executeMove(chosenMove);
                return;
            }
            if (chainPiece) return; // Must finish active multi-jump chain!
            const activePlayer = is2P() ? turn : 1;
            const allMoves = getAllMoves(board, activePlayer);
            const pieceMoves = allMoves.filter((m) => m.fr === r && m.fc === c);
            if (pieceMoves.length) {
                selected = { r, c };
                validMoves = pieceMoves;
                playTone(activePlayer === 1 ? 540 : 420, 0.06, 'sine', 0.08);
            } else if (isOwner(board[r][c], activePlayer) && allMoves.length && allMoves[0].capR >= 0) {
                playTone(170, 0.1, 'sawtooth', 0.08);
                updateHud(`⚡ ${activePlayer === 1 ? '🔵 P1' : '🔴 P2'} has a FORCED JUMP! Click a gold-ringed piece!`);
            }
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            if (phase === 'win') { setupBoard(is2P() ? 1 : tier + 1); return; }
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - OX) / CELL);
            const r = Math.floor((pt.y - OY) / CELL);
            handleBoardClick(r, c);
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (!active && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); curR = (curR + N - 1) % N; }
            else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); curR = (curR + 1) % N; }
            else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); curC = (curC + N - 1) % N; }
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); curC = (curC + 1) % N; }
            else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); handleBoardClick(curR, curC); }
        });

        if (global.Cube2P) global.Cube2P.mountToggle(ID, () => {
            if (!active) renderIdle(); else { setupBoard(1); draw(); }
        });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                title: '♟️ Checkers',
                desc: 'Online 2-Player Turbo Checkers! Host (🔵 Cyan) vs Joiner (🔴 Red) • Forced jumps & Kings!',
                allowSolo: true,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    hostMoveSeq = 0; guestLastHostSeq = 0;
                    guestMoveSeq = 0; guestLastMove = null; hostLastGuestMoveSeq = 0;
                    start();
                    updateHud(onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${ctxInfo.code}) • 🔵 YOUR TURN (Cyan) vs ${ctxInfo.peerName} (🔴 Red)!`
                        : `🌐 ONLINE 2P (${ctxInfo.code}) • Waiting for ${ctxInfo.peerName} (🔵 Cyan) to move first...`);
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onLocal2P() { onlineRole = 'none'; start(); },
                onSolo() { onlineRole = 'none'; start(); },
                packHostState() {
                    return {
                        seq: hostMoveSeq,
                        b: board.map(r => r.slice()),
                        turn, p1Wins, p2Wins, phase, chainPiece
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.seq === 'number' && st.seq > guestLastHostSeq) {
                        guestLastHostSeq = st.seq;
                        anim = null; selected = null; validMoves = [];
                        if (Array.isArray(st.b)) board = st.b.map(r => r.slice());
                        if (typeof st.turn === 'number') turn = st.turn;
                        if (typeof st.p1Wins === 'number') p1Wins = st.p1Wins;
                        if (typeof st.p2Wins === 'number') p2Wins = st.p2Wins;
                        if (st.phase) phase = st.phase;
                        chainPiece = st.chainPiece || null;
                        if (chainPiece && turn === -1) {
                            selected = chainPiece;
                            validMoves = getPieceJumps(board, chainPiece.r, chainPiece.c);
                        }
                        if (phase === 'win') {
                            phaseTimer = 2.2;
                            safeSfx('fanfare'); safeConfetti(30);
                            updateHud(`👑 MATCH OVER! Score: P1 ${p1Wins} - ${p2Wins} P2!`);
                        } else {
                            updateHud(turn === -1 ? '🔴 YOUR TURN (Red) — select a checker!' : '🔵 Waiting for Host (Cyan)...');
                        }
                    }
                },
                packGuestInput() { return { mSeq: guestMoveSeq, move: guestLastMove }; },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    if (inp.mSeq && inp.mSeq > hostLastGuestMoveSeq && inp.move && turn === -1 && phase === 'play' && !anim) {
                        hostLastGuestMoveSeq = inp.mSeq;
                        const legal = getAllMoves(board, -1, chainPiece);
                        const match = legal.find(m => m.fr === inp.move.fr && m.fc === inp.move.fc && m.tr === inp.move.tr && m.tc === inp.move.tc);
                        if (match) executeMove(match);
                    }
                }
            });
        }
        global.__getCheckersState = () => ({ active, is2P: is2P(), turn, p1Wins, p2Wins, phase, selected, validMovesCount: validMoves.length, _testClick(r, c) { handleBoardClick(r, c); }, _testStep(dt) { update(dt); draw(); } });

        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(ID, false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 5: 🗺️ TREASURE GRID RAID (`memory`)
    // Risk-vs-Reward 5x5 Gem Minefield! Stack Multiplier & Cash Out before Skulls!
    // =========================================================================
    (function initMemoryRaidGame() {
        const ID = 'memory';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_memory_best';
        const N = 5, CELL = 74, GAP = 8, OX = 42, OY = 38;
        const CASHOUT_BTN = { x: 484, y: 318, w: 204, h: 64 };
        const MULT_CURVE = [1.0, 1.3, 1.8, 2.6, 4.0, 6.2, 9.5, 14.5, 22.0, 34.0];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let round = 1, lives = 3, traps = 4, stake = 100;
        let grid = [], gemsFound = 0, safeTotal = 21, mult = 1.0, liveHaul = 0;
        let curR = 2, curC = 2, hoverR = -1, hoverC = -1;
        let phase = 'play', phaseTimer = 0, explodedCell = null;
        const fx = createFX();

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${mult.toFixed(1)}x • R${round}`);
            setElText(ID + '-stat3', lives > 0 ? '❤️'.repeat(lives) : '💀');
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function calcMult(found, goldBonus) {
            const base = found < MULT_CURVE.length
                ? MULT_CURVE[found]
                : MULT_CURVE[MULT_CURVE.length - 1] * Math.pow(1.42, found - MULT_CURVE.length + 1);
            const trapFactor = 1 + (traps - 4) * 0.14;
            return Math.round((base * trapFactor + goldBonus) * 10) / 10;
        }

        function setupRound(rNum) {
            round = rNum;
            traps = Math.min(7, 4 + Math.floor((round - 1) / 2));
            stake = 100 + (round - 1) * 30;
            safeTotal = N * N - traps;
            gemsFound = 0;
            mult = 1.0;
            liveHaul = 0;
            phase = 'play';
            phaseTimer = 0;
            explodedCell = null;

            const types = [];
            for (let i = 0; i < traps; i++) types.push('skull');
            const goldCount = Math.min(4, 2 + Math.floor(round / 3));
            for (let i = 0; i < goldCount; i++) types.push('gold');
            while (types.length < N * N) types.push('gem');
            for (let i = types.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                const tmp = types[i]; types[i] = types[j]; types[j] = tmp;
            }
            grid = [];
            let idx = 0;
            for (let r = 0; r < N; r++) {
                const row = [];
                for (let c = 0; c < N; c++) {
                    row.push({ type: types[idx++], open: false, flip: 0, goldExtra: 0 });
                }
                grid.push(row);
            }
            updateHud(`Raid #${round}: ${traps} Skull Traps hidden! Uncover Gems & 💰 CASH OUT anytime!`);
        }

        let goldBonusTotal = 0;

        function tileCenter(r, c) {
            return { x: OX + c * (CELL + GAP) + CELL / 2, y: OY + r * (CELL + GAP) + CELL / 2 };
        }

        function cashOut() {
            if (!active || paused || phase !== 'play' || gemsFound === 0) return;
            const payout = Math.round(liveHaul);
            score += payout;
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.max(3, Math.min(35, Math.floor(payout / 45)));
            safeCoins(coins, `Treasure Raid Cash Out (${mult.toFixed(1)}x)!`, ID, true);
            safeConfetti(24);
            safeSfx('fanfare');
            playChord([523, 659, 784, 1046], 0.25);
            fx.burst(CASHOUT_BTN.x + CASHOUT_BTN.w / 2, CASHOUT_BTN.y + 30, '#facc15', 26, 260);
            fx.popup(OX + 200, OY + 190, `💰 BANKED +${payout}!`, '#fde047', 26);
            phase = 'cashed';
            phaseTimer = 1.55;
            updateHud(`💰 Cashed out +${payout} pts (${mult.toFixed(1)}x) & +${coins} Coins! Revealing skulls...`);
        }

        function openTile(r, c) {
            if (!active || paused || phase !== 'play') return;
            if (r < 0 || r >= N || c < 0 || c >= N) return;
            const tile = grid[r][c];
            if (tile.open) return;
            tile.open = true;
            tile.flip = 1;
            const pt = tileCenter(r, c);

            if (tile.type === 'skull') {
                explodedCell = { r, c };
                lives--;
                liveHaul = 0;
                fx.burst(pt.x, pt.y, '#ef4444', 28, 280);
                fx.ring(pt.x, pt.y, '#ef4444', 66, 0.5);
                fx.shake(12);
                fx.popup(pt.x, pt.y - 12, '💀 TRAP! HAUL LOST!', '#f87171', 18);
                playTone(115, 0.34, 'sawtooth', 0.18);
                if (lives <= 0) {
                    safeSfx('gameover');
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    phase = 'dead';
                    phaseTimer = 1.45;
                    updateHud(`💀 Out of Shield Hearts! Final Vault Score: ${score}`);
                } else {
                    safeSfx('hit');
                    phase = 'busted';
                    phaseTimer = 1.55;
                    updateHud(`💥 Hit a Skull Trap! ${lives} ❤️ left — next grid loading...`);
                }
                return;
            }

            gemsFound++;
            if (tile.type === 'gold') {
                goldBonusTotal += 0.9;
                fx.burst(pt.x, pt.y, '#facc15', 22, 230);
                fx.ring(pt.x, pt.y, '#fde047', 54, 0.42);
                playChord([587, 880], 0.18);
                fx.popup(pt.x, pt.y - 12, '🧊 GOLDEN CUBE! +0.9x!', '#fde047', 16);
            } else {
                fx.burst(pt.x, pt.y, '#22d3ee', 14, 180);
                playTone(440 + Math.min(540, gemsFound * 42), 0.12, 'triangle', 0.12);
            }

            mult = calcMult(gemsFound, goldBonusTotal);
            liveHaul = Math.round(stake * mult);
            fx.popup(pt.x, pt.y + 14, `${mult.toFixed(1)}x`, '#38bdf8', 14);

            if (gemsFound >= safeTotal) {
                // Full-Clear 2x Mega Jackpot!
                const jackpot = Math.round(liveHaul * 2);
                score += jackpot;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeCoins(30, 'FULL VAULT CLEAR 2x JACKPOT!', ID, true);
                safeConfetti(42);
                safeSfx('fanfare');
                playChord([523, 659, 784, 1046, 1318], 0.3);
                fx.popup(OX + 200, OY + 190, `💎 FULL CLEAR 2x! +${jackpot}!`, '#fde047', 24);
                phase = 'cashed';
                phaseTimer = 1.9;
                updateHud(`🏆 UNBELIEVABLE! Full Grid Clear 2× JACKPOT (+${jackpot} pts)!`);
            } else {
                updateHud(`Live Haul: ${liveHaul} pts (${mult.toFixed(1)}x) — Push your luck or 💰 CASH OUT!`);
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; lives = 3; goldBonusTotal = 0;
            fx.clear();
            setupRound(1);
            setPauseBtn(ID, false);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ TREASURE RAID PAUSED', 'Press P or Resume to keep hunting gems!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            fx.update(dt);
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    if (grid[r][c].flip > 0) grid[r][c].flip = Math.max(0, grid[r][c].flip - dt * 5);
                }
            }
            if (phase === 'cashed' || phase === 'busted') {
                phaseTimer -= dt;
                if (phaseTimer <= 0) {
                    goldBonusTotal = 0;
                    setupRound(phase === 'cashed' ? round + 1 : round);
                }
            } else if (phase === 'dead') {
                phaseTimer -= dt;
                if (phaseTimer <= 0) {
                    active = false;
                    draw('💀 RAID OVER!', `Banked Vault: ${score} • Best: ${best} • Tap to Raid Again!`, '#ef4444');
                }
            }
        }

        // The treasure cave from above: the floor is 1:1 with the picture, stone lids stand up from it
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: Math.PI / 2, x: W / 2, y: H / 2, z: 0, dist: 620, F: 620, cy: H / 2 }) : null;
        function cave() {
            const r = S.dice(8), c = S.ctx; S.sky('#2a2026', '#2a2026', H); const p = [[], [], []]; for (let j = 0; j < 12; j++) for (let i = 0; i < 13; i++) { const x = i * 64 - 20 + (j % 2) * 32, y = j * 44 - 10; p[Math.floor(r() * 3)].push(S.flat(x + 1.5, y + 1.5, x + 62, y + 42, 0)); } S.many(p[0], '#5a4a42'); S.many(p[1], '#64534a'); S.many(p[2], '#51423b');
            const g = c.createRadialGradient(240, 230, 120, 330, 240, 470); if (g && g.addColorStop) { g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(5,2,8,0.78)'); } c.fillStyle = g; c.fillRect(0, 0, W, H); const bw = N * CELL + (N - 1) * GAP, x0 = OX - 13, y0 = OY - 13, x1 = OX + bw + 13, y1 = OY + bw + 13; S.face(S.flat(x0, y0, x1, y1, 0.5), '#1c1417');
            for (const [x, y, hx, hy] of [[(x0 + x1) / 2, y0, (x1 - x0) / 2 + 6, 6], [(x0 + x1) / 2, y1, (x1 - x0) / 2 + 6, 6], [x0, (y0 + y1) / 2, 6, (y1 - y0) / 2], [x1, (y0 + y1) / 2, 6, (y1 - y0) / 2]]) S.box(x, y, 0, hx, hy, 6, '#c9962e', (f, br, q) => { if (f === 4) S.many([S.patch(q, hx > hy ? 0.01 : 0.3, hx > hy ? 0.3 : 0.01, hx > hy ? 0.99 : 0.7, hx > hy ? 0.7 : 0.99)], '#f3cf6b'); }); for (const [x, y] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) S.box(x, y, 0, 10, 10, 8, '#e0b144', (f, br, q) => { if (f === 4) S.face(S.patch(q, 0.28, 0.28, 0.72, 0.72), '#e5323e', '#7a1520', 1); });
        }
        function gem(x, y, z, r, col, t) { const n = 8, ring = (q, h, o) => Array.from({ length: n }, (_, i) => { const a = (i + o) / n * Math.PI * 2 + 0.2; return [x + Math.cos(a) * q, y + Math.sin(a) * q, h]; }), a = ring(r, z + 3, 0), b = ring(r * 0.62, z + 13, 0), k = Math.floor(t * 5) % n; for (let i = 0; i < n; i++) { const j = (i + 1) % n, l = 0.7 + 0.55 * (0.5 - 0.5 * Math.sin((i + 0.5) / n * Math.PI * 2 + 0.9)); S.face([a[i], a[j], b[j], b[i]], S.lit(col, i === k ? 1.7 : l), 'rgba(255,255,255,0.7)', 0.8); } S.face(b, S.lit(col, 1.3), '#ffffff', 1); const c = b.map(q => [x + (q[0] - x) * 0.55 - 2, y + (q[1] - y) * 0.55 - 2, z + 13.1]); S.face(c, S.lit(col, 1.65)); }
        function draw(overlayTitle, overlaySub, accent) {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#facc15'); return; }
            ctx.save(); fx.applyShake(ctx); S.begin(); S.still('cave', cave); const t = S.clock, all = phase !== 'play', RUNE = [[[-1, 1], [0, -1], [1, 1], [-1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[0, -1], [0, 1], [-1, 0], [1, 0]], [[-1, -1], [-1, 1], [1, 1], [1, -1]], [[0, -1], [1, 0], [0, 1], [-1, 0], [0, -1]]];
            for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
                const tile = grid[r][c], x = OX + c * (CELL + GAP) + CELL / 2, y = OY + r * (CELL + GAP) + CELL / 2, h = CELL / 2, hover = active && phase === 'play' && ((r === hoverR && c === hoverC) || (r === curR && c === curC)), shown = tile.open || all;
                if (!shown) { S.box(x, y, 0, h, h, 9, hover ? '#b9a48c' : '#938170', (f, br, p) => { if (f !== 4) return; const n = (r * 7 + c * 3) % 5, col = hover ? '#ffe27a' : '#5d4c40'; S.face(S.patch(p, 0.1, 0.1, 0.9, 0.9), hover ? '#cdb79c' : '#a39080', hover ? '#fff0b8' : '#6e5d50', 2); S.many([S.patch(p, 0.16, 0.2, 0.2, 0.23), S.patch(p, 0.72, 0.74, 0.82, 0.76), S.patch(p, 0.7, 0.18, 0.78, 0.2)], 'rgba(60,45,35,0.5)'); S.band(x, y, 18.3, 21, 24, col, 1, 24); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); RUNE[n].forEach(([a, b], i) => { const q = S.spot(x + a * 10, y + b * 10, 18.5); if (q) ctx[i && !(n === 2 && i === 2) ? 'lineTo' : 'moveTo'](q.x, q.y); }); ctx.stroke(); }); continue; }
                const hit = explodedCell && explodedCell.r === r && explodedCell.c === c, bad = tile.type === 'skull', gold = tile.type === 'gold'; ctx.globalAlpha = !tile.open && all ? 0.6 : 1; const k = Math.max(0.1, Math.abs(Math.cos(tile.flip * Math.PI * 0.5)));
                S.face(S.flat(x - h, y - h, x + h, y + h, 0.8), bad ? (hit ? '#b3202a' : '#4a1a1c') : gold ? '#7a4d10' : '#17414a', bad ? '#ff8a8a' : gold ? '#ffe58a' : '#5ee0ea', 2.5); S.many([S.flat(x - h + 3, y - h + 3, x + h - 3, y - h + 11, 1)], 'rgba(0,0,0,0.35)'); S.shadow(x + 3, y + 5, 1, 24 * k, 0.45);
                if (bad) { S.box(x, y - 3, 1, 17 * k, 14, 8, '#f3efe4', (f, br, p) => { if (f === 4) { S.many([S.patch(p, 0.14, 0.22, 0.42, 0.62), S.patch(p, 0.58, 0.22, 0.86, 0.62)], '#1b1420'); S.many([S.patch(p, 0.24, 0.32, 0.33, 0.45), S.patch(p, 0.68, 0.32, 0.77, 0.45)], hit ? '#ff5a3c' : '#ffd166'); S.face(S.patch(p, 0.45, 0.7, 0.55, 0.86), '#1b1420'); } }); S.box(x, y + 16, 1, 11 * k, 6, 6, '#e6dfcf', (f, br, p) => { if (f === 4) S.many([0.2, 0.42, 0.64].map(u => S.patch(p, u, 0.1, u + 0.1, 0.9)), '#1b1420'); }); }
                else if (gold) { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 14 + (i * 7) % 14; S.coin(x + Math.cos(a) * q, y + Math.sin(a) * q, 3, 5, 1.2 + i, '#f7c62f'); } S.box(x, y, 1, 13 * k, 13, 12, '#8a5a08', S.stickers(['#fde047', '#fff3b0', '#facc15', '#f59e0b'], 2), 0.4); }
                else gem(x, y, 1, 21 * k, ['#22d3ee', '#4ade80', '#f472b6', '#a78bfa', '#fb7185'][(r * 2 + c * 3) % 5], t + r + c);
                ctx.globalAlpha = 1;
            }
            S.end();
            // the panel: a wood board with a gold edge
            const g = ctx.createLinearGradient(470, 0, 702, 0); if (g && g.addColorStop) { g.addColorStop(0, '#5b3a22'); g.addColorStop(0.5, '#6d4629'); g.addColorStop(1, '#4b2f1b'); } ctx.fillStyle = 'rgba(0,0,0,0.45)'; rRect(ctx, 475, 33, 232, 426, 16); ctx.fill(); ctx.fillStyle = g; ctx.strokeStyle = '#d9a83c'; ctx.lineWidth = 4; rRect(ctx, 470, 26, 232, 426, 16); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(30,15,5,0.35)'; for (let i = 1; i < 6; i++) ctx.fillRect(474, 26 + i * 71, 224, 2); for (const [x, y] of [[484, 40], [688, 40], [484, 438], [688, 438]]) { ctx.fillStyle = '#f3cf6b'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); }
            ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#ffe27a'; ctx.font = '900 18px DynaPuff, Outfit, sans-serif'; ctx.fillText(`🗺️ RAID #${round}`, 586, 58); ctx.fillStyle = '#ffc9c0'; ctx.font = '800 13px Outfit, sans-serif'; ctx.fillText(`💀 ${traps} SKULLS  •  💎 ${safeTotal - gemsFound} LEFT`, 586, 84);
            for (const [y, h] of [[102, 92], [206, 74]]) { ctx.fillStyle = '#23150c'; rRect(ctx, 486, y, 200, h, 10); ctx.fill(); ctx.strokeStyle = 'rgba(217,168,60,0.55)'; ctx.lineWidth = 1.5; ctx.stroke(); }
            ctx.fillStyle = '#d6bd98'; ctx.font = '800 11px Outfit, sans-serif'; ctx.fillText('LIVE MULTIPLIER', 586, 122); ctx.fillText('UNBANKED HAUL', 586, 226); ctx.fillStyle = gemsFound > 0 ? '#6ee787' : '#e8dcc6'; ctx.font = '900 38px DynaPuff, Outfit, sans-serif'; ctx.fillText(`${mult.toFixed(1)}x`, 586, 164); ctx.fillStyle = '#ffe27a'; ctx.font = '900 26px Outfit, sans-serif'; ctx.fillText(`+${liveHaul} PTS`, 586, 256);
            const nextM = calcMult(gemsFound + 1, goldBonusTotal); ctx.fillStyle = '#9be7ff'; ctx.font = '800 12px Outfit, sans-serif'; ctx.fillText(`Next Gem -> ${nextM.toFixed(1)}x (+${Math.round(stake * nextM)})`, 586, 302);
            const can = active && phase === 'play' && gemsFound > 0; drawPillBtn(ctx, CASHOUT_BTN, can ? `💰 CASH OUT +${liveHaul}` : '💰 UNCOVER A GEM', { bg: can ? '#15803d' : 'rgba(30,20,14,0.85)', stroke: can ? '#6ee787' : '#8a6a48', textCol: can ? '#fff6c2' : '#b89f7e', glow: can ? 10 + Math.sin(t * 6) * 5 : 0, radius: 14, font: '900 15px Outfit, sans-serif' });
            ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#fbeed6'; ctx.font = '800 15px Outfit, sans-serif'; ctx.fillText(`SHIELDS: ${lives > 0 ? '❤️ '.repeat(lives).trim() : 'NONE'}`, 586, 412); ctx.fillStyle = '#d6bd98'; ctx.font = '700 11px Outfit, sans-serif'; ctx.fillText('Arrows + Space • [C] Cash Out', 586, 434);
            fx.draw(ctx); ctx.restore(); if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#facc15');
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
            goldBonusTotal = 0; lives = 3;
            setupRound(1);
            draw('🗺️ TREASURE GRID RAID!', 'Uncover 💎 Diamonds & 🧊 Gold Cubes to boost Multiplier • 💰 CASH OUT before a 💀 Skull!', '#facc15');
        }

        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - OX) / (CELL + GAP));
            const r = Math.floor((pt.y - OY) / (CELL + GAP));
            hoverR = (r >= 0 && r < N && pt.y - OY - r * (CELL + GAP) <= CELL) ? r : -1;
            hoverC = (c >= 0 && c < N && pt.x - OX - c * (CELL + GAP) <= CELL) ? c : -1;
        });

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (inRect(pt, CASHOUT_BTN)) { cashOut(); return; }
            if (phase === 'cashed' || phase === 'busted') {
                goldBonusTotal = 0;
                setupRound(phase === 'cashed' ? round + 1 : round);
                return;
            }
            const c = Math.floor((pt.x - OX) / (CELL + GAP));
            const r = Math.floor((pt.y - OY) / (CELL + GAP));
            if (r >= 0 && r < N && c >= 0 && c < N) {
                curR = r; curC = c;
                openTile(r, c);
            }
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (!active && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); curR = (curR + N - 1) % N; }
            else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); curR = (curR + 1) % N; }
            else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); curC = (curC + N - 1) % N; }
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); curC = (curC + 1) % N; }
            else if (e.key === 'c' || e.key === 'C') { e.preventDefault(); cashOut(); }
            else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); openTile(curR, curC); }
        });

        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(ID, false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 6: 🔧 NEON PIPE PLUMBER (`pipes`)
    // Guaranteed-Solvable 7x5 Plasma Pipe Grid! Rotate pipes before Surge hits!
    // =========================================================================
    (function initPipesGame() {
        const ID = 'pipes';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_pipes_best';
        const COLS = 7, ROWS = 5, CELL = 70, OX = 58, OY = 82;
        // Direction bitmasks: N=1, E=2, S=4, W=8
        const N_BIT = 1, E_BIT = 2, S_BIT = 4, W_BIT = 8;
        const DR = [-1, 0, 1, 0], DC = [0, 1, 0, -1];
        const DBIT = [N_BIT, E_BIT, S_BIT, W_BIT];
        const OPP = [S_BIT, W_BIT, N_BIT, E_BIT];
        // Base masks at rot=0: straight(NS)=5, elbow(NE)=3, tee(NES)=7, cross(NESW)=15
        const BASE_MASK = { straight: 5, elbow: 3, tee: 7, cross: 15 };

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), stage = 1;
        let grid = [], startRow = 2, endRow = 2;
        let timeLeft = 40, maxTime = 40, moves = 0, flowPulse = 0;
        let curR = 2, curC = 3, hoverR = -1, hoverC = -1;
        let phase = 'play', phaseTimer = 0;
        const fx = createFX();

        function rotateMask(mask, rot) {
            let m = mask;
            const steps = ((rot % 4) + 4) % 4;
            for (let i = 0; i < steps; i++) {
                let nm = 0;
                if (m & N_BIT) nm |= E_BIT;
                if (m & E_BIT) nm |= S_BIT;
                if (m & S_BIT) nm |= W_BIT;
                if (m & W_BIT) nm |= N_BIT;
                m = nm;
            }
            return m;
        }

        function tileMask(tile) {
            return rotateMask(BASE_MASK[tile.type], tile.rot);
        }

        function maskToTypeAndRot(mask) {
            const types = ['straight', 'elbow', 'tee', 'cross'];
            for (const type of types) {
                for (let rot = 0; rot < 4; rot++) {
                    if (rotateMask(BASE_MASK[type], rot) === mask) return { type, rot };
                }
            }
            return { type: 'cross', rot: 0 };
        }

        function generatePath(sRow, eRow, minLen) {
            const visited = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
            const path = [];
            let steps = 0;
            function dfs(r, c) {
                if (++steps > 4000) return false;
                visited[r][c] = true;
                path.push([r, c]);
                if (r === eRow && c === COLS - 1) {
                    if (path.length >= minLen) return true;
                    visited[r][c] = false;
                    path.pop();
                    return false;
                }
                const dirs = [0, 1, 2, 3];
                for (let i = dirs.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    const tmp = dirs[i]; dirs[i] = dirs[j]; dirs[j] = tmp;
                }
                for (const d of dirs) {
                    const nr = r + DR[d], nc = c + DC[d];
                    if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !visited[nr][nc]) {
                        if (dfs(nr, nc)) return true;
                    }
                }
                visited[r][c] = false;
                path.pop();
                return false;
            }
            if (dfs(sRow, 0)) return path;
            // Deterministic fallback zig-zag path (guaranteed valid)
            const fb = [];
            let rr = sRow;
            for (let c = 0; c < COLS; c++) {
                fb.push([rr, c]);
                if (c === 2) {
                    while (rr !== eRow) { rr += rr < eRow ? 1 : -1; fb.push([rr, c]); }
                }
            }
            return fb;
        }

        function traceFlow() {
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) grid[r][c].powered = false;
            }
            const startTile = grid[startRow][0];
            if (!(tileMask(startTile) & W_BIT)) return false;
            const q = [[startRow, 0]];
            startTile.powered = true;
            let reachedEnd = false;
            while (q.length) {
                const [r, c] = q.shift();
                const m = tileMask(grid[r][c]);
                if (r === endRow && c === COLS - 1 && (m & E_BIT)) reachedEnd = true;
                for (let d = 0; d < 4; d++) {
                    if (!(m & DBIT[d])) continue;
                    const nr = r + DR[d], nc = c + DC[d];
                    if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !grid[nr][nc].powered) {
                        if (tileMask(grid[nr][nc]) & OPP[d]) {
                            grid[nr][nc].powered = true;
                            q.push([nr, nc]);
                        }
                    }
                }
            }
            return reachedEnd;
        }

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Stage ${stage}`);
            setElText(ID + '-stat3', `⏱️ ${timeLeft.toFixed(1)}s`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function setupStage(st) {
            stage = st;
            maxTime = Math.max(26, 44 - (st - 1) * 2.2);
            timeLeft = maxTime;
            moves = 0;
            phase = 'play';
            phaseTimer = 0;
            startRow = Math.floor(Math.random() * ROWS);
            endRow = Math.floor(Math.random() * ROWS);
            const minLen = Math.min(18, 9 + st * 2);
            const path = generatePath(startRow, endRow, minLen);
            const reqMask = Array.from({ length: ROWS }, () => Array(COLS).fill(0));

            for (let i = 0; i < path.length; i++) {
                const [r, c] = path[i];
                if (i === 0) reqMask[r][c] |= W_BIT;
                if (i === path.length - 1) reqMask[r][c] |= E_BIT;
                if (i > 0) {
                    const [pr, pc] = path[i - 1];
                    for (let d = 0; d < 4; d++) {
                        if (pr === r + DR[d] && pc === c + DC[d]) reqMask[r][c] |= DBIT[d];
                    }
                }
                if (i < path.length - 1) {
                    const [nr, nc] = path[i + 1];
                    for (let d = 0; d < 4; d++) {
                        if (nr === r + DR[d] && nc === c + DC[d]) reqMask[r][c] |= DBIT[d];
                    }
                }
            }

            grid = [];
            for (let r = 0; r < ROWS; r++) {
                const row = [];
                for (let c = 0; c < COLS; c++) {
                    let mask = reqMask[r][c];
                    let onPath = mask !== 0;
                    if (onPath && stage >= 2 && Math.random() < 0.22) {
                        // Occasionally upgrade path pipe to T-junction or Cross for richer branching
                        const extra = DBIT[Math.floor(Math.random() * 4)];
                        mask |= extra;
                    }
                    let info;
                    if (onPath) {
                        info = maskToTypeAndRot(mask);
                    } else {
                        const decoys = ['straight', 'elbow', 'elbow', 'tee'];
                        info = { type: decoys[Math.floor(Math.random() * decoys.length)], rot: Math.floor(Math.random() * 4) };
                    }
                    // Scramble rotations
                    let rot = info.rot;
                    if (info.type !== 'cross') {
                        const spin = onPath ? (1 + Math.floor(Math.random() * 3)) : Math.floor(Math.random() * 4);
                        rot = (rot + spin) % 4;
                    }
                    row.push({
                        type: info.type,
                        rot,
                        visAngle: rot * Math.PI * 0.5,
                        powered: false
                    });
                }
                grid.push(row);
            }
            // Guarantee not pre-solved
            if (traceFlow()) {
                const [mr, mc] = path[Math.floor(path.length / 2)];
                grid[mr][mc].rot = (grid[mr][mc].rot + 1) % 4;
                grid[mr][mc].visAngle = grid[mr][mc].rot * Math.PI * 0.5;
                traceFlow();
            }
            updateHud(`Stage ${stage}: Tap pipes to rotate & connect Neon Plasma to the Reactor!`);
        }

        function rotateTile(r, c, dir = 1) {
            if (!active || paused || phase !== 'play') return;
            if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
            const tile = grid[r][c];
            tile.rot = (tile.rot + dir + 4) % 4;
            moves++;
            const cx = OX + c * CELL + CELL / 2;
            const cy = OY + r * CELL + CELL / 2;
            fx.burst(cx, cy, '#38bdf8', 6, 100);
            playTone(360 + (tile.rot * 65), 0.07, 'triangle', 0.1);

            if (traceFlow()) {
                const speedBonus = Math.round(timeLeft * 14);
                const stagePts = 220 + stage * 70 + speedBonus;
                score += stagePts;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                const coins = 7 + stage * 4;
                safeCoins(coins, `Neon Pipes Stage ${stage} Clear!`, ID, true);
                safeConfetti(28);
                safeSfx('fanfare');
                playChord([523, 659, 784, 1046], 0.25);
                fx.ring(OX + COLS * CELL + 18, OY + endRow * CELL + CELL / 2, '#4ade80', 64, 0.55);
                fx.popup(OX + (COLS * CELL) / 2, OY + (ROWS * CELL) / 2, `⚡ REACTOR LINKED! +${stagePts}`, '#fde047', 22);
                phase = 'clear';
                phaseTimer = 1.6;
                updateHud(`⚡ Reactor Powered! Speed Bonus +${speedBonus} (+${coins} Coins)!`);
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0;
            fx.clear();
            setupStage(1);
            setPauseBtn(ID, false);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ PIPE PLUMBER PAUSED', 'Press P or Resume before the plasma surge hits!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            flowPulse += dt * 4.2;
            fx.update(dt);
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    const tile = grid[r][c];
                    const target = tile.rot * Math.PI * 0.5;
                    let diff = target - tile.visAngle;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    tile.visAngle += diff * Math.min(1, dt * 18);
                }
            }
            if (phase === 'play') {
                timeLeft = Math.max(0, timeLeft - dt);
                updateHud();
                if (timeLeft <= 0) {
                    fx.shake(11);
                    safeSfx('gameover');
                    playTone(110, 0.35, 'sawtooth', 0.16);
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    active = false;
                    draw('💥 SURGE OVERLOAD!', `Stage ${stage} • Score: ${score} • Best: ${best} • Tap to Retry!`, '#ef4444');
                }
            } else if (phase === 'clear') {
                phaseTimer -= dt;
                if (phaseTimer <= 0) setupStage(stage + 1);
            }
        }

        function drawPipeTile(x, y, tile, isFocus) {
            const cx = x + CELL / 2, cy = y + CELL / 2;
            const half = CELL / 2;

            // Tile backing
            ctx.fillStyle = tile.powered ? 'rgba(6, 78, 99, 0.45)' : 'rgba(15, 23, 42, 0.85)';
            ctx.strokeStyle = isFocus ? '#fde047' : (tile.powered ? 'rgba(34,211,238,0.5)' : 'rgba(51,65,85,0.65)');
            ctx.lineWidth = isFocus ? 2.5 : 1.5;
            rRect(ctx, x + 2, y + 2, CELL - 4, CELL - 4, 9);
            ctx.fill();
            ctx.stroke();

            // Draw pipe arms rotated smoothly
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(tile.visAngle);

            const mask = BASE_MASK[tile.type];
            const outerCol = tile.powered ? '#0284c7' : '#334155';
            const innerCol = tile.powered ? '#67e8f9' : '#64748b';
            const armDirs = [
                { bit: N_BIT, x: 0, y: -half + 2 },
                { bit: E_BIT, x: half - 2, y: 0 },
                { bit: S_BIT, x: 0, y: half - 2 },
                { bit: W_BIT, x: -half + 2, y: 0 }
            ];

            // Outer metal casing
            ctx.strokeStyle = outerCol;
            ctx.lineWidth = 18;
            ctx.lineCap = 'butt';
            for (const a of armDirs) {
                if (mask & a.bit) {
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(a.x, a.y);
                    ctx.stroke();
                }
            }
            ctx.fillStyle = outerCol;
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, Math.PI * 2);
            ctx.fill();

            // Glowing plasma core
            if (tile.powered) {
                ctx.shadowColor = '#22d3ee';
                ctx.shadowBlur = 12;
            }
            ctx.strokeStyle = innerCol;
            ctx.lineWidth = 8;
            for (const a of armDirs) {
                if (mask & a.bit) {
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(a.x, a.y);
                    ctx.stroke();
                }
            }
            ctx.fillStyle = tile.powered ? '#e0f2fe' : '#94a3b8';
            ctx.beginPath();
            ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
            ctx.fill();

            // Animated flowing energy bead on powered pipes
            if (tile.powered) {
                const pulsePos = (flowPulse % 1);
                ctx.fillStyle = '#ffffff';
                for (const a of armDirs) {
                    if (mask & a.bit) {
                        ctx.beginPath();
                        ctx.arc(a.x * pulsePos, a.y * pulsePos, 2.8, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
            ctx.restore();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            drawDarkBg(ctx, W, H, '#04101e', '#0c1c30', 'rgba(34,211,238,0.05)');
            fx.applyShake(ctx);

            const bw = COLS * CELL, bh = ROWS * CELL, at3 = (r, c) => (active && r >= 0 && c >= 0 ? { r, c } : null);
            const real3D = look3D(ID, ctx, { cols: COLS, rows: ROWS, cell: CELL, ox: OX, oy: OY, grid, mask: BASE_MASK, start: startRow, end: endRow, linked: phase === 'clear', hover: at3(hoverR, hoverC), cur: at3(curR, curC), pulse: flowPulse });
            // Top bar with surge timer
            ctx.textAlign = 'left';
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 18px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`🔧 STAGE ${stage}`, 58, 38);

            const ratio = clamp(timeLeft / maxTime, 0, 1);
            const barX = 190, barY = 24, barW = 360, barH = 22;
            ctx.fillStyle = '#1e293b';
            rRect(ctx, barX, barY, barW, barH, 11);
            ctx.fill();
            ctx.fillStyle = ratio < 0.25 ? '#ef4444' : ratio < 0.5 ? '#f59e0b' : '#22d3ee';
            rRect(ctx, barX, barY, barW * ratio, barH, 11);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.25)';
            ctx.lineWidth = 1.5;
            rRect(ctx, barX, barY, barW, barH, 11);
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#ffffff';
            ctx.font = '900 12px Outfit, sans-serif';
            ctx.fillText(`⚡ SURGE COUNTDOWN: ${timeLeft.toFixed(1)}s`, barX + barW / 2, barY + 11.5);

            if (!real3D) {
            // Board Frame
            ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
            ctx.lineWidth = 3;
            rRect(ctx, OX - 8, OY - 8, bw + 16, bh + 16, 16);
            ctx.fill();
            ctx.stroke();

            // Start Valve (left edge)
            const sy = OY + startRow * CELL + CELL / 2;
            ctx.fillStyle = '#06b6d4';
            ctx.strokeStyle = '#a5f3fc';
            ctx.lineWidth = 3;
            rRect(ctx, 10, sy - 22, 42, 44, 10);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#020617';
            ctx.font = '900 11px Outfit, sans-serif';
            ctx.fillText('IN', 31, sy - 4);
            ctx.fillText('⚡', 31, sy + 11);

            // End Reactor (right edge)
            const ey = OY + endRow * CELL + CELL / 2;
            const linked = phase === 'clear';
            ctx.fillStyle = linked ? '#22c55e' : '#1e293b';
            ctx.strokeStyle = linked ? '#86efac' : '#f59e0b';
            ctx.lineWidth = 3;
            rRect(ctx, OX + bw + 6, ey - 24, 48, 48, 12);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = linked ? '#020617' : '#fde047';
            ctx.font = '900 10px Outfit, sans-serif';
            ctx.fillText('OUT', OX + bw + 30, ey - 5);
            ctx.font = '900 16px Outfit, sans-serif';
            ctx.fillText(linked ? '🔋' : '⚡', OX + bw + 30, ey + 11);

            // Pipes
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    const focus = active && ((r === hoverR && c === hoverC) || (r === curR && c === curC));
                    drawPipeTile(OX + c * CELL, OY + r * CELL, grid[r][c], focus);
                }
            }

            }
            // Right side legend
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
            ctx.lineWidth = 1.5;
            rRect(ctx, 616, 82, 92, 350, 14);
            ctx.fill();
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fde047';
            ctx.font = '900 13px Outfit, sans-serif';
            ctx.fillText('PLASMA', 662, 114);
            ctx.fillText('FLOW', 662, 132);
            ctx.fillStyle = '#22d3ee';
            ctx.font = '900 26px Outfit, sans-serif';
            ctx.fillText(`${moves}`, 662, 194);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('TURNS', 662, 218);

            ctx.fillStyle = '#cbd5e1';
            ctx.font = '700 10px Outfit, sans-serif';
            ctx.fillText('Left-Click:', 662, 286);
            ctx.fillText('Rotate CW', 662, 302);
            ctx.fillText('Right-Click:', 662, 332);
            ctx.fillText('Rotate CCW', 662, 348);
            ctx.fillStyle = '#4ade80';
            ctx.fillText('Arrows+Space', 662, 392);

            fx.draw(ctx);
            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#22d3ee');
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
            setupStage(1);
            draw('🔧 NEON PIPE PLUMBER!', 'Tap tiles to rotate plasma pipes from Start Valve to End Reactor before surge hits!', '#22d3ee');
        }

        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (!active || paused || phase !== 'play') return;
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - OX) / CELL);
            const r = Math.floor((pt.y - OY) / CELL);
            rotateTile(r, c, -1);
        });

        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - OX) / CELL);
            const r = Math.floor((pt.y - OY) / CELL);
            hoverR = (r >= 0 && r < ROWS) ? r : -1;
            hoverC = (c >= 0 && c < COLS) ? c : -1;
        });

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            if (e.button === 2) return;
            if (phase === 'clear') { setupStage(stage + 1); return; }
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - OX) / CELL);
            const r = Math.floor((pt.y - OY) / CELL);
            if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
                curR = r; curC = c;
                rotateTile(r, c, 1);
            }
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (!active && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); curR = (curR + ROWS - 1) % ROWS; }
            else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); curR = (curR + 1) % ROWS; }
            else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); curC = (curC + COLS - 1) % COLS; }
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); curC = (curC + 1) % COLS; }
            else if (e.key === 'q' || e.key === 'Q') { e.preventDefault(); rotateTile(curR, curC, -1); }
            else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); rotateTile(curR, curC, 1); }
        });

        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(ID, false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 7: 🧩 BLOCK BLAST 8×8 (`blocks`)
    // Silky Drag & Drop Polyominoes from Bottom Tray + Multi-Line Combos!
    // =========================================================================
    (function initBlocksGame() {
        const ID = 'blocks';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_blocks_best';
        const N = 8, CELL = 38, OX = (W - N * CELL) / 2, OY = 34; // 304x304 board centered at x=208..512, y=34..338
        const TRAY_Y = 352, TRAY_H = 116;
        const SLOTS = [
            { x: 64, y: TRAY_Y, w: 186, h: TRAY_H },
            { x: 267, y: TRAY_Y, w: 186, h: TRAY_H },
            { x: 470, y: TRAY_Y, w: 186, h: TRAY_H }
        ];
        const PALETTE = ['#38bdf8', '#f43f5e', '#facc15', '#4ade80', '#a855f7', '#fb923c', '#2dd4bf', '#ec4899'];
        const SHAPES = [
            [[0, 0]],
            [[0, 0], [0, 1]],
            [[0, 0], [1, 0]],
            [[0, 0], [0, 1], [0, 2]],
            [[0, 0], [1, 0], [2, 0]],
            [[0, 0], [0, 1], [1, 0]],
            [[0, 0], [0, 1], [1, 1]],
            [[0, 0], [1, 0], [1, 1]],
            [[0, 0], [0, 1], [1, 0], [1, 1]],
            [[0, 0], [0, 1], [0, 2], [0, 3]],
            [[0, 0], [1, 0], [2, 0], [3, 0]],
            [[0, 0], [0, 1], [0, 2], [1, 1]],
            [[0, 0], [1, 0], [2, 0], [2, 1]],
            [[0, 1], [1, 1], [2, 1], [2, 0]],
            [[0, 0], [0, 1], [1, 1], [1, 2]],
            [[0, 1], [0, 2], [1, 0], [1, 1]],
            [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
            [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
            [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]]
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), combo = 0, totalLines = 0;
        let board = [], tray = [null, null, null];
        let dragging = null; // { idx, x, y, isTouch, snapR, snapC }
        let kbdSlot = -1, kbdR = 3, kbdC = 3;
        let flashCells = []; // { r, c, col, life }
        const fx = createFX();

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Combo x${Math.max(1, combo)}`);
            setElText(ID + '-stat3', `Lines ${totalLines}`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function shapeBounds(cells) {
            let maxR = 0, maxC = 0;
            for (const [r, c] of cells) {
                if (r > maxR) maxR = r;
                if (c > maxC) maxC = c;
            }
            return { rows: maxR + 1, cols: maxC + 1 };
        }

        function canPlace(piece, r0, c0) {
            for (const [dr, dc] of piece.cells) {
                const r = r0 + dr, c = c0 + dc;
                if (r < 0 || r >= N || c < 0 || c >= N || board[r][c]) return false;
            }
            return true;
        }

        function pieceFitsAnywhere(piece) {
            if (!piece) return false;
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    if (canPlace(piece, r, c)) return true;
                }
            }
            return false;
        }

        function makeRandomPiece(smallOnly = false) {
            const limit = smallOnly ? 9 : SHAPES.length;
            const cells = SHAPES[Math.floor(Math.random() * limit)];
            const col = PALETTE[Math.floor(Math.random() * PALETTE.length)];
            const b = shapeBounds(cells);
            return { cells, col, rows: b.rows, cols: b.cols };
        }

        function dealTray() {
            tray = [makeRandomPiece(), makeRandomPiece(), makeRandomPiece()];
            // Fair deal: guarantee at least one piece fits if ANY small piece fits
            if (!tray.some((p) => pieceFitsAnywhere(p))) {
                for (let tries = 0; tries < 25; tries++) {
                    const candidate = makeRandomPiece(true);
                    if (pieceFitsAnywhere(candidate)) { tray[1] = candidate; break; }
                }
            }
        }

        function previewClears(piece, r0, c0) {
            const tempRows = Array(N).fill(0), tempCols = Array(N).fill(0);
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    if (board[r][c]) { tempRows[r]++; tempCols[c]++; }
                }
            }
            for (const [dr, dc] of piece.cells) {
                tempRows[r0 + dr]++;
                tempCols[c0 + dc]++;
            }
            const fullR = [], fullC = [];
            for (let i = 0; i < N; i++) {
                if (tempRows[i] === N) fullR.push(i);
                if (tempCols[i] === N) fullC.push(i);
            }
            return { fullR, fullC };
        }

        function placePiece(slotIdx, r0, c0) {
            const piece = tray[slotIdx];
            if (!piece || !canPlace(piece, r0, c0)) return false;

            for (const [dr, dc] of piece.cells) {
                board[r0 + dr][c0 + dc] = piece.col;
            }
            tray[slotIdx] = null;
            const dropPts = piece.cells.length * 6;
            score += dropPts;
            playTone(380 + piece.cells.length * 25, 0.08, 'triangle', 0.11);

            // Detect full rows & columns simultaneously
            const fullR = [], fullC = [];
            for (let r = 0; r < N; r++) {
                if (board[r].every((v) => v !== null)) fullR.push(r);
            }
            for (let c = 0; c < N; c++) {
                let all = true;
                for (let r = 0; r < N; r++) { if (!board[r][c]) { all = false; break; } }
                if (all) fullC.push(c);
            }

            const lines = fullR.length + fullC.length;
            if (lines > 0) {
                combo++;
                totalLines += lines;
                const clearedSet = new Set();
                for (const r of fullR) {
                    for (let c = 0; c < N; c++) clearedSet.add(r * N + c);
                }
                for (const c of fullC) {
                    for (let r = 0; r < N; r++) clearedSet.add(r * N + c);
                }
                for (const key of clearedSet) {
                    const r = Math.floor(key / N), c = key % N;
                    const col = board[r][c] || '#fde047';
                    flashCells.push({ r, c, col, life: 0.34 });
                    fx.burst(OX + c * CELL + CELL / 2, OY + r * CELL + CELL / 2, col, 6, 210);
                    board[r][c] = null;
                }
                const blastPts = lines * lines * 55 * combo;
                score += blastPts;
                fx.shake(Math.min(12, 4 + lines * 2.5));
                playChord([440 + combo * 40, 554 + combo * 40, 659 + combo * 40], 0.22);
                const label = lines >= 2 ? `🔥 ${lines}x LINE BLAST! +${blastPts}` : combo >= 2 ? `⚡ COMBO x${combo}! +${blastPts}` : `LINE CLEAR +${blastPts}`;
                fx.popup(OX + (N * CELL) / 2, OY + (N * CELL) / 2 - 12, label, lines >= 2 || combo >= 2 ? '#fde047' : '#4ade80', lines >= 2 ? 21 : 17);
                if (lines >= 2 || combo >= 2) {
                    safeCoins(lines * 3 + combo * 2, `Block Blast ${lines}x Combo!`, ID, true);
                }
                // Check full board clear!
                if (board.every((row) => row.every((v) => v === null))) {
                    score += 500;
                    safeCoins(20, 'FULL BOARD CLEAR!', ID, true);
                    safeConfetti(32);
                    fx.popup(OX + (N * CELL) / 2, OY + 80, '🌟 PERFECT CLEAR! +500!', '#38bdf8', 22);
                }
                updateHud(`💥 Blasted ${lines} line${lines > 1 ? 's' : ''}! Streak Combo x${combo}!`);
            } else {
                combo = 0;
                updateHud('Keep fitting shapes to trigger Multi-Line Blast Combos!');
            }

            best = saveBestScore(BEST_KEY, score, ID + '-best');

            if (tray.every((p) => p === null)) dealTray();

            // Check Game Over
            const anyMove = tray.some((p) => pieceFitsAnywhere(p));
            if (!anyMove) {
                safeSfx('gameover');
                playTone(130, 0.36, 'sawtooth', 0.16);
                fx.shake(10);
                active = false;
                draw('🧩 NO MOVES LEFT!', `Lines: ${totalLines} • Score: ${score} • Best: ${best} • Tap to Blast Again!`, '#f43f5e');
            }
            return true;
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; combo = 0; totalLines = 0;
            board = Array.from({ length: N }, () => Array(N).fill(null));
            dragging = null; kbdSlot = -1; flashCells = [];
            fx.clear();
            dealTray();
            setPauseBtn(ID, false);
            updateHud('Drag & drop polyominoes from the bottom tray onto the 8×8 grid!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ BLOCK BLAST PAUSED', 'Press P or Resume to keep blasting lines!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            fx.update(dt);
            for (let i = flashCells.length - 1; i >= 0; i--) {
                flashCells[i].life -= dt;
                if (flashCells[i].life <= 0) flashCells.splice(i, 1);
            }
        }

        function drawCubeCell(x, y, sz, col, alpha = 1) {
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = col;
            rRect(ctx, x + 1.5, y + 1.5, sz - 3, sz - 3, Math.max(4, sz * 0.18));
            ctx.fill();
            // Top gloss + bottom shade
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            rRect(ctx, x + 4, y + 3, sz - 8, sz * 0.28, 3);
            ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.35)';
            ctx.lineWidth = 1.5;
            rRect(ctx, x + 1.5, y + 1.5, sz - 3, sz - 3, Math.max(4, sz * 0.18));
            ctx.stroke();
            ctx.restore();
        }

        function computeSnap(piece, px, py) {
            const liftY = dragging && dragging.isTouch ? py - 58 : py;
            const startX = px - (piece.cols * CELL) / 2;
            const startY = liftY - (piece.rows * CELL) / 2;
            const c = Math.round((startX - OX) / CELL);
            const r = Math.round((startY - OY) / CELL);
            if (canPlace(piece, r, c)) return { r, c };
            // Try gentle 1-cell nearest tolerance for silky snap feel
            let bestPos = null, bestD = 999;
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const rr = r + dr, cc = c + dc;
                    if (canPlace(piece, rr, cc)) {
                        const cx = OX + (cc + piece.cols / 2) * CELL;
                        const cy = OY + (rr + piece.rows / 2) * CELL;
                        const d = Math.hypot(cx - px, cy - liftY);
                        if (d < CELL * 0.85 && d < bestD) { bestD = d; bestPos = { r: rr, c: cc }; }
                    }
                }
            }
            return bestPos;
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            drawDarkBg(ctx, W, H, '#0a0f24', '#161233', 'rgba(168,85,247,0.055)');
            fx.applyShake(ctx);
            const piece3 = dragging && tray[dragging.idx] ? tray[dragging.idx] : kbdSlot >= 0 ? tray[kbdSlot] : null, snap3 = !piece3 ? null : dragging && tray[dragging.idx] ? dragging.snap : canPlace(piece3, kbdR, kbdC) ? { r: kbdR, c: kbdC } : null, full3 = snap3 ? previewClears(piece3, snap3.r, snap3.c) : { fullR: [], fullC: [] };
            const real3D = look3D(ID, ctx, {
                n: N, cell: CELL, ox: OX, oy: OY, board, slots: SLOTS, flash: flashCells, rowsHot: [...full3.fullR], colsHot: [...full3.fullC], ghost: snap3 ? { ...snap3, cells: piece3.cells, col: piece3.col } : null, pick: dragging ? dragging.idx : kbdSlot,
                tray: tray.map((p) => (p ? { cells: p.cells, cols: p.cols, rows: p.rows, col: p.col, fits: pieceFitsAnywhere(p) } : null)), drag: dragging && tray[dragging.idx] ? { i: dragging.idx, x: dragging.x, y: dragging.isTouch ? dragging.y - 58 : dragging.y, piece: tray[dragging.idx] } : null
            });

            // Flanking Info Panels (left & right of 8x8 grid)
            ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
            ctx.lineWidth = 2;
            rRect(ctx, 22, 54, 162, 260, 14);
            ctx.fill(); ctx.stroke();
            rRect(ctx, 536, 54, 162, 260, 14);
            ctx.fill(); ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 15px DynaPuff, Outfit, sans-serif';
            ctx.fillText('🧩 BLOCK BLAST', 103, 88);
            ctx.fillStyle = combo >= 2 ? '#fde047' : '#94a3b8';
            ctx.font = '900 32px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`x${Math.max(1, combo)}`, 103, 146);
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText('COMBO STREAK', 103, 174);
            ctx.fillStyle = '#4ade80';
            ctx.font = '900 22px Outfit, sans-serif';
            ctx.fillText(`${totalLines}`, 103, 230);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText('LINES BLASTED', 103, 254);

            ctx.fillStyle = '#fde047';
            ctx.font = '900 14px DynaPuff, Outfit, sans-serif';
            ctx.fillText('🔥 PRO TIPS', 617, 88);
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('Clear rows & cols', 617, 126);
            ctx.fillText('together for 2x–4x', 617, 144);
            ctx.fillText('MEGA BLASTS!', 617, 162);
            ctx.fillStyle = '#38bdf8';
            ctx.fillText('Drag pieces up from', 617, 206);
            ctx.fillText('bottom tray!', 617, 224);
            ctx.fillStyle = '#94a3b8';
            ctx.fillText('Keys: 1-3 + Arrows', 617, 274);
            ctx.fillText('+ Space to drop', 617, 290);

            if (!real3D) {
            // 8x8 Grid Housing
            const bw = N * CELL;
            ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
            ctx.strokeStyle = 'rgba(99, 102, 241, 0.55)';
            ctx.lineWidth = 3;
            rRect(ctx, OX - 8, OY - 8, bw + 16, bw + 16, 14);
            ctx.fill();
            ctx.stroke();

            // Grid cells
            for (let r = 0; r < N; r++) {
                for (let c = 0; c < N; c++) {
                    const x = OX + c * CELL, y = OY + r * CELL;
                    ctx.fillStyle = (r + c) % 2 === 0 ? '#0f172a' : '#131d33';
                    rRect(ctx, x + 1, y + 1, CELL - 2, CELL - 2, 5);
                    ctx.fill();
                    if (board[r][c]) drawCubeCell(x, y, CELL, board[r][c]);
                }
            }

            // Flash cleared cells
            for (const f of flashCells) {
                ctx.save();
                ctx.globalAlpha = clamp(f.life / 0.34, 0, 1);
                ctx.fillStyle = '#ffffff';
                rRect(ctx, OX + f.c * CELL, OY + f.r * CELL, CELL, CELL, 6);
                ctx.fill();
                ctx.restore();
            }

            // Active Snap Ghost + Golden Pre-Clear Line Highlights!
            let activePiece = null, snap = null;
            if (dragging && tray[dragging.idx]) {
                activePiece = tray[dragging.idx];
                snap = dragging.snap;
            } else if (kbdSlot >= 0 && tray[kbdSlot]) {
                activePiece = tray[kbdSlot];
                if (canPlace(activePiece, kbdR, kbdC)) snap = { r: kbdR, c: kbdC };
            }

            if (activePiece && snap) {
                const { fullR, fullC } = previewClears(activePiece, snap.r, snap.c);
                ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
                for (const r of fullR) ctx.fillRect(OX, OY + r * CELL, bw, CELL);
                for (const c of fullC) ctx.fillRect(OX + c * CELL, OY, CELL, bw);
                for (const [dr, dc] of activePiece.cells) {
                    drawCubeCell(OX + (snap.c + dc) * CELL, OY + (snap.r + dr) * CELL, CELL, activePiece.col, 0.48);
                }
            }

            // Bottom 3-Slot Polyomino Tray
            for (let i = 0; i < 3; i++) {
                const slot = SLOTS[i];
                const isSelected = (dragging && dragging.idx === i) || kbdSlot === i;
                ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
                ctx.strokeStyle = isSelected ? '#fde047' : 'rgba(148, 163, 184, 0.32)';
                ctx.lineWidth = isSelected ? 2.5 : 1.5;
                rRect(ctx, slot.x, slot.y, slot.w, slot.h, 14);
                ctx.fill();
                ctx.stroke();

                const piece = tray[i];
                if (!piece || (dragging && dragging.idx === i)) continue;
                const fits = pieceFitsAnywhere(piece);
                const pCell = Math.min(24, Math.floor((slot.w - 28) / piece.cols), Math.floor((slot.h - 24) / piece.rows));
                const pw = piece.cols * pCell, ph = piece.rows * pCell;
                const px = slot.x + (slot.w - pw) / 2;
                const py = slot.y + (slot.h - ph) / 2;
                for (const [dr, dc] of piece.cells) {
                    drawCubeCell(px + dc * pCell, py + dr * pCell, pCell, piece.col, fits ? 1 : 0.32);
                }
            }

            // Dragged floating piece following pointer
            if (dragging && tray[dragging.idx]) {
                const piece = tray[dragging.idx];
                const liftY = dragging.isTouch ? dragging.y - 58 : dragging.y;
                const px = dragging.x - (piece.cols * CELL) / 2;
                const py = liftY - (piece.rows * CELL) / 2;
                ctx.save();
                ctx.shadowColor = piece.col;
                ctx.shadowBlur = 14;
                for (const [dr, dc] of piece.cells) {
                    drawCubeCell(px + dc * CELL, py + dr * CELL, CELL, piece.col, 0.94);
                }
                ctx.restore();
            }

            }
            fx.draw(ctx);
            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#a855f7');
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
            board = Array.from({ length: N }, () => Array(N).fill(null));
            dealTray();
            draw('🧩 BLOCK BLAST 8×8!', 'Drag polyominoes from the bottom tray onto the 8×8 grid • Fill rows & cols for Combos!', '#a855f7');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            for (let i = 0; i < 3; i++) {
                if (tray[i] && inRect(pt, SLOTS[i])) {
                    kbdSlot = -1;
                    dragging = { idx: i, x: pt.x, y: pt.y, isTouch: e.pointerType === 'touch', snap: null };
                    dragging.snap = computeSnap(tray[i], pt.x, pt.y);
                    playTone(460, 0.05, 'sine', 0.08);
                    return;
                }
            }
            // Click-to-place if a keyboard slot was picked
            if (kbdSlot >= 0 && tray[kbdSlot]) {
                const snap = computeSnap(tray[kbdSlot], pt.x, pt.y);
                if (snap && placePiece(kbdSlot, snap.r, snap.c)) kbdSlot = -1;
            }
        });

        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !dragging) return;
            const pt = getCanvasPoint(canvas, e);
            dragging.x = pt.x;
            dragging.y = pt.y;
            if (tray[dragging.idx]) dragging.snap = computeSnap(tray[dragging.idx], pt.x, pt.y);
        });

        function releaseDrag() {
            if (!dragging) return;
            const d = dragging;
            dragging = null;
            if (d.snap && tray[d.idx]) {
                placePiece(d.idx, d.snap.r, d.snap.c);
            } else {
                playTone(220, 0.06, 'sine', 0.06);
            }
        }
        canvas.addEventListener('pointerup', releaseDrag);
        canvas.addEventListener('pointercancel', releaseDrag);

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (!active && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            if (e.key === '1' || e.key === '2' || e.key === '3') {
                e.preventDefault();
                const idx = parseInt(e.key, 10) - 1;
                if (tray[idx]) { kbdSlot = idx; playTone(500, 0.06); }
            } else if (kbdSlot >= 0 && tray[kbdSlot]) {
                const p = tray[kbdSlot];
                if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); kbdR = clamp(kbdR - 1, 0, N - p.rows); }
                else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); kbdR = clamp(kbdR + 1, 0, N - p.rows); }
                else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); kbdC = clamp(kbdC - 1, 0, N - p.cols); }
                else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); kbdC = clamp(kbdC + 1, 0, N - p.cols); }
                else if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    if (placePiece(kbdSlot, kbdR, kbdC)) kbdSlot = tray.findIndex((x) => x !== null);
                }
            }
        });

        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; dragging = null; if (raf) cancelAnimationFrame(raf); setPauseBtn(ID, false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 8: 🔤 CUBE WORD DASH (`wordle`)
    // 200+ Fun 5-Letter Words + 3D Tile Flip Animations + Full On-Canvas QWERTY!
    // =========================================================================
    (function initWordleGame() {
        const ID = 'wordle';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_wordle_best';

        const WORDS = [
            'CUBES', 'LASER', 'ROBOT', 'FLAME', 'TIGER', 'STORM', 'MAGIC', 'PIZZA', 'NINJA', 'BOOST',
            'SPARK', 'BRAIN', 'PRIZE', 'CROWN', 'QUEST', 'PIXEL', 'GLIDE', 'SHARK', 'COMET', 'DRIFT',
            'FLASH', 'HYPER', 'JUMBO', 'SWORD', 'ORBIT', 'TITAN', 'VENOM', 'BLAZE', 'FROST', 'PRISM',
            'SONIC', 'TURBO', 'VAPOR', 'ZEBRA', 'EAGLE', 'PANDA', 'KOALA', 'WHALE', 'SNAKE', 'HORSE',
            'MOUSE', 'BUNNY', 'PUPPY', 'KITTY', 'GOOSE', 'OTTER', 'BISON', 'CAMEL', 'GECKO', 'HIPPO',
            'HYENA', 'LEMUR', 'LLAMA', 'MOOSE', 'ROBIN', 'SLOTH', 'SQUID', 'VIPER', 'APPLE', 'MANGO',
            'PEACH', 'GRAPE', 'LEMON', 'BERRY', 'MELON', 'OLIVE', 'ONION', 'BREAD', 'PASTA', 'SALAD',
            'DONUT', 'CANDY', 'HONEY', 'SUGAR', 'SPICE', 'TOAST', 'BAGEL', 'NACHO', 'TACOS', 'SUSHI',
            'CHILI', 'CURRY', 'PECAN', 'COCOA', 'CREAM', 'FUDGE', 'WAFFL', 'SYRUP', 'CIDER', 'JUICE',
            'WATER', 'OCEAN', 'RIVER', 'BEACH', 'CLIFF', 'CLOUD', 'EARTH', 'FIELD', 'FLOOD', 'GROVE',
            'HILLY', 'LAKES', 'MARSH', 'MOUND', 'NORTH', 'SOUTH', 'OASIS', 'PEAKS', 'PLAIN', 'PLANT',
            'PONDY', 'RAINY', 'RIDGE', 'ROCKY', 'SANDY', 'SHORE', 'SOLAR', 'SPACE', 'STARS', 'STEAM',
            'STONE', 'SUNNY', 'SWAMP', 'TIDAL', 'TRAIL', 'TREES', 'VALLE', 'VOLTS', 'WAVES', 'WINDS',
            'WOODS', 'WORLD', 'ARENA', 'BADGE', 'BLITZ', 'BONUS', 'BRAVE', 'BRICK', 'CARDS', 'CATCH',
            'CHAMP', 'CHASE', 'CHESS', 'CLASH', 'CLIMB', 'COINS', 'COMBO', 'CRAFT', 'CRANE', 'CRASH',
            'DANCE', 'DARTS', 'DODGE', 'DREAM', 'DRIVE', 'DRONE', 'ELITE', 'EMBER', 'EPOCH', 'EXTRA',
            'FABLE', 'FEAST', 'FIBER', 'FIFTH', 'FIGHT', 'FINAL', 'FIRST', 'FLARE', 'FLEET', 'FLINT',
            'FLOAT', 'FLOOR', 'FOCUS', 'FORCE', 'FORGE', 'FRAME', 'FRESH', 'FRONT', 'GAMER', 'GHOST',
            'GIANT', 'GLAZE', 'GLEAM', 'GLOBE', 'GLORY', 'GLOVE', 'GOALS', 'GOLDY', 'GRACE', 'GRADE',
            'GRAND', 'GRANT', 'GREEN', 'GRILL', 'GUARD', 'GUESS', 'GUIDE', 'GUILD', 'HAPPY', 'HASTE',
            'HEART', 'HEAVY', 'HEDGE', 'HEROIC'.slice(0, 5), 'HOIST', 'HOVER', 'IDEAL', 'IMAGE', 'INDEX', 'IONIC',
            'IVORY', 'JELLY', 'JEWEL', 'JOLLY', 'JOUST', 'JUDGE', 'KARMA', 'KAYAK', 'KNACK', 'KNEEL',
            'KNIFE', 'KNOBS', 'KNOTS', 'LABEL', 'LANCE', 'LARGE', 'LATCH', 'LAUGH', 'LAYER', 'LEARN',
            'LEVEL', 'LEVER', 'LIGHT', 'LIMIT', 'LINKS', 'LIONS', 'LOCAL', 'LODGE', 'LOGIC', 'LOOPS',
            'LOTUS', 'LUCKY', 'LUNAR', 'LYRIC', 'MACRO', 'MAJOR', 'MAKER', 'MANOR', 'MAPLE', 'MARCH',
            'MATCH', 'MAYOR', 'MEDAL', 'MERCY', 'MERGE', 'METAL', 'METER', 'METRO', 'MICRO', 'MIGHT',
            'MINER', 'MINTY', 'MIRTH', 'MIXER', 'MODEL', 'MODEM', 'MONEY', 'MONTH', 'MORAL', 'MOTOR',
            'MOUNT', 'MOVIE', 'MUSIC', 'MYTHS', 'NEONS', 'NERVE', 'NEVER', 'NEXUS', 'NIGHT', 'NOBLE',
            'NODES', 'NOISE', 'NOVEL', 'NURSE', 'OMEGA', 'OPERA', 'OPTIC', 'ORDER', 'ORGAN', 'OTHER',
            'OUTER', 'OWNER', 'OXIDE', 'OZONE', 'PACER', 'PAINT', 'PANEL', 'PANIC', 'PAPER', 'PARTY',
            'PATCH', 'PAUSE', 'PEACE', 'PEARL', 'PEDAL', 'PENNY', 'PERCH', 'PETAL', 'PHASE', 'PHONE',
            'PHOTO', 'PIANO', 'PIECE', 'PILOT', 'PINCH', 'PIPER', 'PITCH', 'PIVOT', 'PLACE', 'PLAID',
            'PLANE', 'PLANK', 'PLATE', 'PLAZA', 'PLEAD', 'PLUCK', 'PLUMB', 'PLUME', 'PLUMP', 'PLUSH',
            'POINT', 'POISE', 'POKER', 'POLAR', 'POLKA', 'POPPY', 'PORCH', 'PORTA', 'POUCH', 'POUND',
            'POWER', 'PRANK', 'PRESS', 'PRICE', 'PRIDE', 'PRIME', 'PRINT', 'PRIOR', 'PROBE', 'PROOF',
            'PROSE', 'PROUD', 'PROWL', 'PROXY', 'PULSE', 'PUNCH', 'PUPIL', 'PURSE', 'QUAIL', 'QUAKE',
            'QUART', 'QUEEN', 'QUERY', 'QUEUE', 'QUICK', 'QUIET', 'QUILL', 'QUILT', 'QUIRK', 'QUOTA',
            'QUOTE', 'RACER', 'RADAR', 'RADIO', 'RADIX', 'RAISE', 'RALLY', 'RANCH', 'RANGE', 'RAPID',
            'RATIO', 'RAVEN', 'RAYON', 'RAZOR', 'REACH', 'REACT', 'READY', 'REALM', 'REBEL', 'RECON',
            'REIGN', 'RELAX', 'RELAY', 'RELIC', 'REMIX', 'REPAY', 'REPLY', 'RESET', 'RESIN', 'RETRO',
            'RIDER', 'RIFLE', 'RIGHT', 'RIGID', 'RINSE', 'RISEN', 'RISKY', 'RIVAL', 'ROAST', 'ROCKS',
            'RODEO', 'ROGUE', 'ROOST', 'ROTOR', 'ROUGE', 'ROUGH', 'ROUND', 'ROUTE', 'ROVER', 'ROYAL',
            'RUGBY', 'RULER', 'RUMBA', 'RUMOR', 'RUNES', 'RURAL', 'SABER', 'SAINT', 'SALON', 'SALSA',
            'SALTY', 'SAUCE', 'SAUNA', 'SAVOR', 'SAVVY', 'SCALE', 'SCALP', 'SCARF', 'SCENE', 'SCENT',
            'SCOPE', 'SCORE', 'SCOUT', 'SCRAP', 'SCREW', 'SCRUB', 'SEIZE', 'SENSE', 'SERUM', 'SERVE',
            'SEVEN', 'SHADE', 'SHAFT', 'SHAKE', 'SHALL', 'SHAME', 'SHAPE', 'SHARD', 'SHARE', 'SHARP',
            'SHAVE', 'SHAWL', 'SHEAF', 'SHEAR', 'SHEEN', 'SHEEP', 'SHEER', 'SHEET', 'SHELF', 'SHELL',
            'SHIFT', 'SHINE', 'SHINY', 'SHIRE', 'SHIRT', 'SHOCK', 'SHONE', 'SHOOK', 'SHOOT', 'SHORT',
            'SHOUT', 'SHOVE', 'SHOWN', 'SHOWY', 'SHRED', 'SHREW', 'SHRUB', 'SHRUG', 'SHUCK', 'SHUNT',
            'SIGHT', 'SIGMA', 'SILKY', 'SILLY', 'SINCE', 'SINEW', 'SIREN', 'SIXTH', 'SIXTY', 'SKATE',
            'SKIER', 'SKIFF', 'SKILL', 'SKIMP', 'SKIRT', 'SKULL', 'SKUNK', 'SLACK', 'SLAIN', 'SLANG',
            'SLANT', 'SLASH', 'SLATE', 'SLEEK', 'SLEEP', 'SLEET', 'SLICE', 'SLICK', 'SLIDE', 'SLIME',
            'SLIMY', 'SLING', 'SLINK', 'SLOPE', 'SLOSH', 'SLUMP', 'SLUNG', 'SLURP', 'SMACK', 'SMALL',
            'SMART', 'SMASH', 'SMEAR', 'SMELL', 'SMELT', 'SMILE', 'SMIRK', 'SMITE', 'SMITH', 'SMOCK',
            'SMOKE', 'SMOKY', 'SNACK', 'SNAFU', 'SNAIL', 'SNARE', 'SNARL', 'SNEAK', 'SNEER', 'SNIDE',
            'SNIFF', 'SNIPE', 'SNOOP', 'SNORE', 'SNORT', 'SNOUT', 'SNOWY', 'SNUCK', 'SNUFF', 'SOAPY',
            'SOBER', 'SOGGY', 'SOLID', 'SOLVE', 'SONAR', 'SOOTH', 'SOOTY', 'SORRY', 'SOUND', 'SOUPY',
            'SOWER', 'SPADE', 'SPANK', 'SPARE', 'SPASM', 'SPAWN', 'SPEAK', 'SPEAR', 'SPECK', 'SPEED',
            'SPELL', 'SPELT', 'SPEND', 'SPENT', 'SPERM'.slice(0, 0), 'SPICY', 'SPIED', 'SPIEL', 'SPIKE', 'SPIKY',
            'SPILL', 'SPILT', 'SPINE', 'SPINY', 'SPIRE', 'SPITE', 'SPLAT', 'SPLIT', 'SPOIL', 'SPOKE',
            'SPOOF', 'SPOOK', 'SPOOL', 'SPOON', 'SPORE', 'SPORT', 'SPOUT', 'SPRAY', 'SPREE', 'SPRIG',
            'SPUNK', 'SPURN', 'SPURT', 'SQUAD', 'SQUAT', 'SQUIB', 'STACK', 'STAFF', 'STAGE', 'STAID',
            'STAIN', 'STAIR', 'STAKE', 'STALE', 'STALK', 'STALL', 'STAMP', 'STAND', 'STANK', 'STARE',
            'STARK', 'START', 'STASH', 'STATE', 'STAVE', 'STEAD', 'STEAK', 'STEAL', 'STEEP', 'STEER',
            'STEIN', 'STERN', 'STICK', 'STIFF', 'STILL', 'STILT', 'STING', 'STINK', 'STINT', 'STOCK',
            'STOIC', 'STOKE', 'STOLE', 'STOMP', 'STONY', 'STOOD', 'STOOL', 'STOOP', 'STORE', 'STORK',
            'STORY', 'STOUT', 'STOVE', 'STRAP', 'STRAW', 'STRAY', 'STRIP', 'STRUT', 'STUCK', 'STUDY',
            'STUFF', 'STUMP', 'STUNG', 'STUNK', 'STUNT', 'STYLE', 'SUAVE', 'SUITE', 'SULKY', 'SULLY',
            'SUMAC', 'SUPER', 'SURER', 'SURGE', 'SURLY', 'SWAMI', 'SWARM', 'SWASH', 'SWATH', 'SWEAR',
            'SWEAT', 'SWEEP', 'SWEET', 'SWELL', 'SWEPT', 'SWIFT', 'SWILL', 'SWINE', 'SWING', 'SWIRL',
            'SWISH', 'SWOON', 'SWOOP', 'SWORE', 'SWORN', 'SWUNG', 'SYNOD', 'TABBY', 'TABLE', 'TABOO',
            'TACIT', 'TACKY', 'TAFFY', 'TAINT', 'TAKEN', 'TAKER', 'TALLY', 'TALON', 'TAMER', 'TANGO',
            'TANGY', 'TAPER', 'TAPIR', 'TARDY', 'TAROT', 'TASTE', 'TASTY', 'TATTY', 'TAUNT', 'TAWNY',
            'TEACH', 'TEARY', 'TEASE', 'TEDDY', 'TEETH', 'TEMPO', 'TENET', 'TENOR', 'TENSE', 'TENTH',
            'TEPEE', 'TEPID', 'TERRA', 'TERSE', 'TESTY', 'THANK', 'THEFT', 'THEIR', 'THEME', 'THERE',
            'THESE', 'THETA', 'THICK', 'THIEF', 'THIGH', 'THING', 'THINK', 'THIRD', 'THONG'.slice(0, 0), 'THORN',
            'THOSE', 'THREE', 'THREW', 'THROB', 'THROW', 'THRUM', 'THUMB', 'THUMP', 'THYME', 'TIARA',
            'TIBIA', 'TIGHT', 'TILDE', 'TIMER', 'TIMID', 'TIPSY', 'TITHE', 'TITLE', 'TODAY', 'TODDY',
            'TOKEN', 'TONAL', 'TONGA', 'TONIC', 'TOOTH', 'TOPAZ', 'TOPIC', 'TORCH', 'TORSO', 'TORUS',
            'TOTAL', 'TOTEM', 'TOUCH', 'TOUGH', 'TOWEL', 'TOWER', 'TOXIC', 'TOXIN', 'TRACE', 'TRACK',
            'TRACT', 'TRADE', 'TRAIN', 'TRAIT', 'TRAMP', 'TRASH', 'TRAWL', 'TREAD', 'TREAT', 'TREND',
            'TRIAD', 'TRIAL', 'TRIBE', 'TRICE', 'TRICK', 'TRIED', 'TRIPE', 'TRITE', 'TROLL', 'TROOP',
            'TROPE', 'TROUT', 'TROVE', 'TRUCE', 'TRUCK', 'TRUER', 'TRULY', 'TRUMP', 'TRUNK', 'TRUSS',
            'TRUST', 'TRUTH', 'TRYST', 'TUBAL', 'TUBER', 'TULIP', 'TULLE', 'TUMOR', 'TUNIC', 'TUTOR',
            'TWANG', 'TWEAK', 'TWEED', 'TWEET', 'TWICE', 'TWINE', 'TWIRL', 'TWIST', 'TWIXT', 'TYING',
            'UDDER', 'ULCER', 'ULTRA', 'UMBRA', 'UNCLE', 'UNCUT', 'UNDER', 'UNDID', 'UNDUE', 'UNFED',
            'UNFIT', 'UNIFY', 'UNION', 'UNITE', 'UNITY', 'UNLIT', 'UNMET', 'UNSET', 'UNTIE', 'UNTIL',
            'UNWED', 'UNZIP', 'UPPER', 'UPSET', 'URBAN', 'URINE'.slice(0, 0), 'USAGE', 'USHER', 'USING', 'USUAL',
            'USURP', 'UTILE', 'UTTER', 'VAGUE', 'VALET', 'VALID', 'VALOR', 'VALUE', 'VALVE', 'VAPID',
            'VAULT', 'VAUNT', 'VEGAN', 'VENUE', 'VERGE', 'VERSE', 'VERSO', 'VERVE', 'VICAR', 'VIDEO',
            'VIGIL', 'VIGOR', 'VILLA', 'VINYL', 'VIOLA', 'VIRAL', 'VISOR', 'VISTA', 'VITAL', 'VIVID',
            'VIXEN', 'VOCAL', 'VODKA'.slice(0, 0), 'VOGUE', 'VOICE', 'VOILA', 'VOMIT'.slice(0, 0), 'VOTER', 'VOUCH', 'VOWEL',
            'VYING', 'WACKY', 'WAFER', 'WAGER', 'WAGON', 'WAIST', 'WAIVE', 'WALTZ', 'WARTY', 'WASTE',
            'WATCH', 'WAVER', 'WAXEN', 'WEARY', 'WEAVE', 'WEDGE', 'WEEDY', 'WEIGH', 'WEIRD', 'WELCH',
            'WELSH', 'WENCH'.slice(0, 0), 'WHACK', 'WHARF', 'WHEAT', 'WHEEL', 'WHELP', 'WHERE', 'WHICH', 'WHIFF',
            'WHILE', 'WHINE', 'WHINY', 'WHIRL', 'WHISK', 'WHITE', 'WHOLE', 'WHOOP', 'WHOSE', 'WIDEN',
            'WIDER', 'WIDOW', 'WIDTH', 'WIELD', 'WIGHT', 'WILLY', 'WIMPY', 'WINCE', 'WINCH', 'WINDY',
            'WISER', 'WISPY', 'WITCH', 'WITTY', 'WOKEN', 'WOMAN', 'WOMEN', 'WOODY', 'WOOER', 'WOOLY',
            'WOOZY', 'WORDY', 'WORLD', 'WORRY', 'WORSE', 'WORST', 'WORTH', 'WOULD', 'WOUND', 'WOVEN',
            'WRACK', 'WRATH', 'WREAK', 'WRECK', 'WREST', 'WRING', 'WRIST', 'WRITE', 'WRONG', 'WROTE',
            'WRUNG', 'WRYLY', 'YACHT', 'YEARN', 'YEAST', 'YIELD', 'YOUNG', 'YOUTH', 'ZESTY', 'ZONAL'
        ].filter((w, i, arr) => /^[A-Z]{5}$/.test(w) && arr.indexOf(w) === i);

        // Difficulty word pools: Easy = everyday kid-friendly words,
        // Medium = familiar but trickier spellings/unusual letters,
        // Hard = uncommon words. Pools are disjoint 5-letter A-Z words.
        const WORD_POOLS = {
            easy: [
                'CUBES', 'LASER', 'ROBOT', 'FLAME', 'TIGER', 'STORM', 'MAGIC', 'PIZZA', 'NINJA', 'BOOST',
                'SPARK', 'BRAIN', 'CROWN', 'PIXEL', 'GLIDE', 'SHARK', 'COMET', 'DRIFT', 'FLASH', 'EAGLE',
                'PANDA', 'KOALA', 'WHALE', 'SNAKE', 'HORSE', 'MOUSE', 'BUNNY', 'PUPPY', 'KITTY', 'GOOSE',
                'OTTER', 'CAMEL', 'ROBIN', 'MOOSE', 'APPLE', 'MANGO', 'PEACH', 'GRAPE', 'LEMON', 'BERRY',
                'MELON', 'HONEY', 'SUGAR', 'CANDY', 'DONUT', 'BREAD', 'PASTA', 'SALAD', 'TOAST', 'WATER',
                'OCEAN', 'RIVER', 'BEACH', 'CLOUD', 'EARTH', 'FIELD', 'PLANT', 'SPACE', 'STONE', 'TREES',
                'WORLD', 'HEART', 'HAPPY', 'LIGHT', 'MUSIC', 'DANCE'
            ],
            medium: [
                'JAZZY', 'JELLY', 'JEWEL', 'JOLLY', 'JOUST', 'JUDGE', 'KARMA', 'KAYAK', 'KNACK', 'KNEEL',
                'KNIFE', 'KNOBS', 'KNOTS', 'ZIPPY', 'ZESTY', 'ZONAL', 'ZEBRA', 'VIVID', 'VIXEN', 'WACKY',
                'WAFER', 'WAGON', 'WAIST', 'WALTZ', 'WEARY', 'WEIGH', 'WEIRD', 'WHACK', 'WHARF', 'WHEAT',
                'WHEEL', 'WHIFF', 'WHINE', 'WHIRL', 'WHISK', 'WIELD', 'WINDY', 'WITCH', 'WITTY', 'WOOLY',
                'WOOZY', 'YACHT', 'YEARN', 'YEAST', 'YIELD', 'YOUNG', 'YOUTH', 'AXIOM', 'LYRIC', 'AZURE', 'FJORD'
            ],
            hard: [
                'XYLEM', 'OUIJA', 'GLYPH', 'GYPSY', 'LYMPH', 'NYMPH', 'PSALM', 'CRYPT', 'AZOLE', 'BAYOU',
                'SYNOD', 'TABOO', 'TACIT', 'TAFFY', 'TAWNY', 'TEPID', 'TERSE', 'TESTY', 'THETA', 'TIBIA',
                'TILDE', 'TITHE', 'TODDY', 'TONGA', 'TOPAZ', 'TORUS', 'TRIAD', 'TRIPE', 'TRITE', 'TROPE',
                'TROVE', 'TRYST', 'TUBER', 'TULIP', 'TULLE', 'TUMOR', 'TUNIC', 'TUTOR', 'UDDER', 'ULCER',
                'UMBRA', 'UNCUT', 'UNDID', 'UNDUE', 'UNFED', 'UNFIT', 'UNIFY', 'UNLIT', 'UNMET', 'UNWED',
                'USURP', 'UTILE', 'VAUNT', 'VERVE', 'VIGIL', 'VINYL', 'VIOLA', 'VISOR', 'VISTA', 'VODKA',
                'VOGUE', 'VOILA', 'QUARK', 'QUART', 'QUASH', 'QUASI'
            ]
        };
        const WORD_DIFF_META = {
            easy: { label: 'Easy', icon: '🟢', mult: 1 },
            medium: { label: 'Medium', icon: '🟠', mult: 1.5 },
            hard: { label: 'Hard', icon: '🔴', mult: 2.5 }
        };
        const WORDLE_DIFF_KEY = 'cube_wordle_diff';
        let wordleDifficulty = 'easy';
        try {
            const savedDiff = localStorage.getItem(WORDLE_DIFF_KEY);
            if (savedDiff && WORD_POOLS[savedDiff]) wordleDifficulty = savedDiff;
        } catch (_) {}
        function activeWordPool() { return WORD_POOLS[wordleDifficulty] || WORD_POOLS.easy; }
        function wordDiffMeta() { return WORD_DIFF_META[wordleDifficulty] || WORD_DIFF_META.easy; }

        const KB_ROWS = [
            ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
            ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
            ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫']
        ];
        const KEY_RECTS = [];
        (function buildKeyboardRects() {
            const rowYs = [312, 362, 412];
            const kh = 42, gap = 6;
            for (let r = 0; r < 3; r++) {
                const keys = KB_ROWS[r];
                const widths = keys.map((k) => (k === 'ENTER' || k === '⌫') ? 76 : 52);
                const totalW = widths.reduce((a, b) => a + b, 0) + (keys.length - 1) * gap;
                let x = (W - totalW) / 2;
                for (let i = 0; i < keys.length; i++) {
                    KEY_RECTS.push({ key: keys[i], x, y: rowYs[r], w: widths[i], h: kh });
                    x += widths[i] + gap;
                }
            }
        })();

        const HINT_BTN = { x: 520, y: 204, w: 170, h: 46 };
        const TILE_SZ = 42, TILE_GAP = 6;
        const GRID_OX = (W - (5 * TILE_SZ + 4 * TILE_GAP)) / 2; // 243
        const GRID_OY = 14;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), streak = 0, wordsSolved = 0;
        let secret = 'CUBES', usedWords = new Set();
        let rows = [], curRow = 0, curGuess = '', keyStates = {}; // 'green' | 'yellow' | 'gray'
        let flipAnim = null; // { row, timer, states }
        let shakeRow = -1, shakeTimer = 0, popCol = -1, popTimer = 0;
        let hintUsed = false, phase = 'play', phaseTimer = 0, toastMsg = '', toastTimer = 0;
        const fx = createFX();

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `🔥${streak}`);
            setElText(ID + '-stat3', `Row ${Math.min(6, curRow + 1)}/6`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function showToast(msg) {
            toastMsg = msg;
            toastTimer = 1.6;
            updateHud(msg);
        }

        function pickNewWord() {
            let pool = activeWordPool().filter((w) => !usedWords.has(w));
            if (!pool.length) { usedWords.clear(); pool = activeWordPool(); }
            secret = pool[Math.floor(Math.random() * pool.length)];
            usedWords.add(secret);
            rows = Array.from({ length: 6 }, () => ({ letters: '', states: null }));
            curRow = 0;
            curGuess = '';
            keyStates = {};
            flipAnim = null;
            hintUsed = false;
            phase = 'play';
            phaseTimer = 0;
            updateHud(`Word #${wordsSolved + 1} (${wordDiffMeta().icon} ${wordDiffMeta().label}): Type a 5-letter word or tap the keyboard below!`);
        }

        function evaluateGuess(guess, target) {
            const res = ['gray', 'gray', 'gray', 'gray', 'gray'];
            const rem = {};
            for (let i = 0; i < 5; i++) {
                if (guess[i] === target[i]) res[i] = 'green';
                else rem[target[i]] = (rem[target[i]] || 0) + 1;
            }
            for (let i = 0; i < 5; i++) {
                if (res[i] === 'green') continue;
                const ch = guess[i];
                if (rem[ch] > 0) {
                    res[i] = 'yellow';
                    rem[ch]--;
                }
            }
            return res;
        }

        function upgradeKeyState(ch, st) {
            const rank = { undefined: 0, gray: 1, yellow: 2, green: 3 };
            if ((rank[st] || 0) > (rank[keyStates[ch]] || 0)) keyStates[ch] = st;
        }

        function submitGuess() {
            if (phase !== 'play' || flipAnim) return;
            if (curGuess.length < 5) {
                shakeRow = curRow; shakeTimer = 0.4;
                playTone(170, 0.12, 'sawtooth', 0.1);
                showToast('Need 5 letters!');
                return;
            }
            if (!/[AEIOUY]/.test(curGuess)) {
                shakeRow = curRow; shakeTimer = 0.4;
                playTone(170, 0.12, 'sawtooth', 0.1);
                showToast('Word needs a vowel (A E I O U Y)!');
                return;
            }
            const states = evaluateGuess(curGuess, secret);
            rows[curRow] = { letters: curGuess, states };
            flipAnim = { row: curRow, timer: 0, states, guess: curGuess, sounded: [false, false, false, false, false] };
            curGuess = '';
        }

        function finishFlip() {
            const { row, states, guess } = flipAnim;
            flipAnim = null;
            for (let i = 0; i < 5; i++) upgradeKeyState(guess[i], states[i]);

            if (guess === secret) {
                streak++;
                wordsSolved++;
                const basePts = (7 - (row + 1)) * 100 + streak * 50 - (hintUsed ? 40 : 0);
                const pts = Math.max(80, Math.round(basePts * wordDiffMeta().mult));
                score += pts;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                const coins = Math.round((8 + streak * 3) * wordDiffMeta().mult);
                safeCoins(coins, `Word Dash "${secret}" Solved!`, ID, true);
                safeConfetti(28);
                safeSfx('fanfare');
                playChord([523, 659, 784, 1046], 0.26);
                fx.popup(W / 2, 130, `🎉 ${secret}! +${pts}`, '#fde047', 24);
                phase = 'won';
                phaseTimer = 1.75;
                showToast(`🎉 Solved "${secret}" in ${row + 1}/6! Streak 🔥${streak} (+${coins} Coins)`);
                return;
            }

            curRow++;
            if (curRow >= 6) {
                safeSfx('gameover');
                playTone(140, 0.35, 'sawtooth', 0.15);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                phase = 'lost';
                phaseTimer = 1.85;
                showToast(`Word was "${secret}"! Final Streak Score: ${score}`);
            } else {
                updateHud(`Guess ${curRow + 1}/6 — Green = Exact, Gold = Wrong Spot!`);
            }
        }

        function useHint() {
            if (!active || paused || phase !== 'play' || flipAnim || hintUsed) return;
            // Find a position not yet green in prior guesses
            const greenPos = new Set();
            for (let r = 0; r < curRow; r++) {
                if (rows[r].states) {
                    for (let c = 0; c < 5; c++) if (rows[r].states[c] === 'green') greenPos.add(c);
                }
            }
            const opts = [0, 1, 2, 3, 4].filter((i) => !greenPos.has(i));
            const pick = opts.length ? opts[Math.floor(Math.random() * opts.length)] : 0;
            hintUsed = true;
            upgradeKeyState(secret[pick], 'green');
            playChord([659, 880], 0.18);
            fx.popup(W / 2, 160, `💡 LETTER #${pick + 1} IS "${secret[pick]}"`, '#fde047', 17);
            showToast(`💡 Hint: Position #${pick + 1} is "${secret[pick]}"!`);
        }

        function pressKey(k) {
            if (!active || paused || phase !== 'play' || flipAnim) return;
            if (k === 'ENTER') { submitGuess(); return; }
            if (k === '⌫' || k === 'BACKSPACE') {
                if (curGuess.length > 0) {
                    curGuess = curGuess.slice(0, -1);
                    playTone(280, 0.05, 'sine', 0.07);
                }
                return;
            }
            if (/^[A-Z]$/.test(k) && curGuess.length < 5) {
                curGuess += k;
                popCol = curGuess.length - 1;
                popTimer = 0.14;
                playTone(480 + curGuess.length * 35, 0.05, 'triangle', 0.08);
            }
        }

        function syncWordleDiffUI() {
            ['easy', 'medium', 'hard'].forEach((k) => {
                const inp = document.getElementById('wordle-diff-' + k);
                if (inp) inp.checked = (k === wordleDifficulty);
            });
        }

        function setWordleDifficulty(d) {
            if (!WORD_POOLS[d]) return;
            wordleDifficulty = d;
            try { localStorage.setItem(WORDLE_DIFF_KEY, d); } catch (_) {}
            syncWordleDiffUI();
            usedWords.clear();
            const meta = wordDiffMeta();
            if (active) {
                pickNewWord();
            } else {
                renderIdle();
            }
            setElText(ID + '-status', `${meta.icon} ${meta.label} words! ${d === 'easy' ? 'Everyday words — great for warming up!' : d === 'medium' ? 'Familiar words with tricky letters!' : 'Rare words — 2.5x points & coins!'} Guess the 5-letter word in 6 tries!`);
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; streak = 0; wordsSolved = 0; usedWords.clear();
            fx.clear();
            pickNewWord();
            setPauseBtn(ID, false);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            setPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ WORD DASH PAUSED', 'Press Resume or Tap to keep guessing!');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            fx.update(dt);
            if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
            if (popTimer > 0) popTimer = Math.max(0, popTimer - dt);
            if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);

            if (flipAnim) {
                flipAnim.timer += dt;
                for (let i = 0; i < 5; i++) {
                    const local = flipAnim.timer - i * 0.12;
                    if (local >= 0.15 && !flipAnim.sounded[i]) {
                        flipAnim.sounded[i] = true;
                        const st = flipAnim.states[i];
                        playTone(st === 'green' ? 660 + i * 45 : st === 'yellow' ? 490 : 250, 0.09, 'triangle', 0.1);
                    }
                }
                if (flipAnim.timer >= 0.92) finishFlip();
            } else if (phase === 'won') {
                phaseTimer -= dt;
                if (phaseTimer <= 0) pickNewWord();
            } else if (phase === 'lost') {
                phaseTimer -= dt;
                if (phaseTimer <= 0) {
                    active = false;
                    draw(`WORD WAS: ${secret}`, `Solved ${wordsSolved} • Score: ${score} • Best: ${best} • Tap to Play Again!`, '#f43f5e');
                }
            }
        }

        function stateFill(st) {
            if (st === 'green') return '#16a34a';
            if (st === 'yellow') return '#ca8a04';
            if (st === 'gray') return '#334155';
            return '#0f172a';
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            drawDarkBg(ctx, W, H, '#081020', '#111827', 'rgba(56,189,248,0.045)');

            const tiles3 = [];
            for (let r = 0; r < 6; r++) {
                const text = r === curRow && !flipAnim ? curGuess : rows[r].letters, states = rows[r].states, turning = Boolean(flipAnim && flipAnim.row === r), shift = (r === shakeRow && shakeTimer > 0) ? Math.sin(shakeTimer * 48) * 7 : 0;
                for (let c = 0; c < 5; c++) tiles3.push({ x: GRID_OX + c * (TILE_SZ + TILE_GAP) + shift, y: GRID_OY + r * (TILE_SZ + TILE_GAP), ch: text[c] || '', state: states ? states[c] : '', flipping: turning, flip: turning ? clamp((flipAnim.timer - c * 0.12) / 0.3, 0, 1) : 0, pop: r === curRow && c === popCol && popTimer > 0 ? 1 + Math.sin((popTimer / 0.14) * Math.PI) * 0.16 : 1 });
            }
            const real3D = look3D(ID, ctx, { x: GRID_OX, y: GRID_OY, size: TILE_SZ, gap: TILE_GAP, tiles: tiles3, keys: KEY_RECTS, state: keyStates, solved: wordsSolved });

            // Left Streak Card
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 2;
            rRect(ctx, 26, 26, 186, 250, 14);
            ctx.fill(); ctx.stroke();

            ctx.textAlign = 'center';
            ctx.fillStyle = '#38bdf8';
            ctx.font = '900 16px DynaPuff, Outfit, sans-serif';
            ctx.fillText('🔤 WORD DASH', 119, 58);

            ctx.fillStyle = '#fb923c';
            ctx.font = '900 36px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`🔥 ${streak}`, 119, 118);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText('WIN STREAK', 119, 146);

            ctx.fillStyle = '#4ade80';
            ctx.font = '900 24px Outfit, sans-serif';
            ctx.fillText(`${wordsSolved}`, 119, 198);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText('WORDS SOLVED', 119, 222);

            ctx.fillStyle = '#64748b';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('Type A–Z or Tap Keys', 119, 256);

            // Right Legend + Hint Card
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
            ctx.lineWidth = 2;
            rRect(ctx, 508, 26, 192, 250, 14);
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = '#fde047';
            ctx.font = '900 14px DynaPuff, Outfit, sans-serif';
            ctx.fillText('COLOR GUIDE', 604, 56);

            const legend = [
                { col: '#16a34a', lbl: 'Exact Spot', y: 92 },
                { col: '#ca8a04', lbl: 'In Word', y: 128 },
                { col: '#334155', lbl: 'Not In Word', y: 164 }
            ];
            for (const lg of legend) {
                ctx.fillStyle = lg.col;
                rRect(ctx, 524, lg.y - 12, 24, 24, 6);
                ctx.fill();
                ctx.textAlign = 'left';
                ctx.fillStyle = '#e2e8f0';
                ctx.font = '800 13px Outfit, sans-serif';
                ctx.fillText(lg.lbl, 558, lg.y + 4);
            }

            drawPillBtn(ctx, HINT_BTN, hintUsed ? '💡 HINT USED' : '💡 REVEAL LETTER', {
                bg: hintUsed ? 'rgba(30,41,59,0.5)' : 'rgba(250,204,21,0.22)',
                stroke: hintUsed ? '#475569' : '#facc15',
                textCol: hintUsed ? '#64748b' : '#fef08a',
                glow: hintUsed ? 0 : 8,
                font: '900 12px Outfit, sans-serif'
            });

            if (!real3D) {
            // 6x5 Word Grid
            for (let r = 0; r < 6; r++) {
                const rowShake = (r === shakeRow && shakeTimer > 0) ? Math.sin(shakeTimer * 48) * 7 : 0;
                const text = r === curRow && !flipAnim ? curGuess : rows[r].letters;
                const states = rows[r].states;
                for (let c = 0; c < 5; c++) {
                    const ch = text[c] || '';
                    const x = GRID_OX + c * (TILE_SZ + TILE_GAP) + rowShake;
                    const y = GRID_OY + r * (TILE_SZ + TILE_GAP);

                    let scaleY = 1, scaleX = 1;
                    let fill = '#0f172a', stroke = ch ? '#64748b' : 'rgba(71, 85, 105, 0.55)';

                    if (flipAnim && flipAnim.row === r) {
                        const local = clamp((flipAnim.timer - c * 0.12) / 0.3, 0, 1);
                        scaleY = Math.max(0.06, Math.abs(Math.cos(local * Math.PI)));
                        if (local >= 0.5) {
                            fill = stateFill(states[c]);
                            stroke = fill;
                        }
                    } else if (states) {
                        fill = stateFill(states[c]);
                        stroke = fill;
                    } else if (r === curRow && c === popCol && popTimer > 0) {
                        const boost = 1 + Math.sin((popTimer / 0.14) * Math.PI) * 0.16;
                        scaleX = boost; scaleY = boost;
                    }

                    ctx.save();
                    ctx.translate(x + TILE_SZ / 2, y + TILE_SZ / 2);
                    ctx.scale(scaleX, scaleY);
                    ctx.fillStyle = fill;
                    ctx.strokeStyle = stroke;
                    ctx.lineWidth = 2;
                    rRect(ctx, -TILE_SZ / 2, -TILE_SZ / 2, TILE_SZ, TILE_SZ, 8);
                    ctx.fill();
                    ctx.stroke();

                    if (ch) {
                        ctx.fillStyle = '#ffffff';
                        ctx.font = '900 22px Outfit, sans-serif';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(ch, 0, 1);
                    }
                    ctx.restore();
                }
            }

            }
            // Toast Pill
            if (toastTimer > 0 && toastMsg) {
                ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2;
                rRect(ctx, W / 2 - 170, 272, 340, 28, 14);
                ctx.fill(); ctx.stroke();
                ctx.textAlign = 'center';
                ctx.fillStyle = '#fef08a';
                ctx.font = '800 12px Outfit, sans-serif';
                ctx.fillText(toastMsg, W / 2, 287);
            }

            // On-Canvas Full QWERTY Keyboard
            if (!real3D) for (const kr of KEY_RECTS) {
                const st = keyStates[kr.key];
                const bg = st === 'green' ? '#16a34a' : st === 'yellow' ? '#ca8a04' : st === 'gray' ? '#1e293b' : '#334155';
                const stroke = kr.key === 'ENTER' ? '#38bdf8' : kr.key === '⌫' ? '#f87171' : st ? 'rgba(255,255,255,0.22)' : 'rgba(148,163,184,0.35)';
                drawPillBtn(ctx, kr, kr.key, {
                    bg, stroke,
                    textCol: st === 'gray' ? '#64748b' : '#ffffff',
                    radius: 8,
                    font: kr.key.length > 1 ? '900 13px Outfit, sans-serif' : '900 16px Outfit, sans-serif'
                });
            }

            fx.draw(ctx);
            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#4ade80');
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

        global.setWordleDifficulty = setWordleDifficulty;
        global.__getWordleState = () => ({
            active, difficulty: wordleDifficulty, secret, score, streak, wordsSolved,
            poolSizes: { easy: WORD_POOLS.easy.length, medium: WORD_POOLS.medium.length, hard: WORD_POOLS.hard.length },
            pools: WORD_POOLS
        });

        function renderIdle() {
            syncWordleDiffUI();
            pickNewWord();
            draw('🔤 CUBE WORD DASH!', `Guess the 5-letter word in 6 tries • ${wordDiffMeta().icon} ${wordDiffMeta().label} words • Type or tap keys!`, '#4ade80');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            if (phase === 'won') { pickNewWord(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (inRect(pt, HINT_BTN)) { useHint(); return; }
            for (const kr of KEY_RECTS) {
                if (inRect(pt, kr)) { pressKey(kr.key); return; }
            }
        });

        // Capture-phase keydown so typing P or U inside Wordle NEVER triggers global Pause or Shop!
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (!active && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); start(); return; }
            if (!active || paused) return;
            if (e.key === 'Escape') return; // Allow Esc to pause via global handler
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === 'Enter') {
                e.preventDefault(); e.stopImmediatePropagation();
                if (phase === 'won') pickNewWord(); else pressKey('ENTER');
            } else if (e.key === 'Backspace') {
                e.preventDefault(); e.stopImmediatePropagation();
                pressKey('BACKSPACE');
            } else if (/^[a-zA-Z]$/.test(e.key)) {
                e.preventDefault(); e.stopImmediatePropagation();
                pressKey(e.key.toUpperCase());
            }
        }, true);

        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(ID, false); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 9: 🀄 TILE MATCH ZEN (LAYERED MAHJONG PAIR PUZZLE!)
    // =========================================================================
    (function initMahjongGame() {
        const ID = 'mahjong';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const SYMS = ['🧊', '⚡', '🔥', '👑', '🚀', '💎', '🌟', '🍀', '🎯', '🐉', '🍉', '🎵'];
        const COLS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7', '#ec4899'];
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), combo = 1, comboT = 0, board = 1;
        let tiles = [], sel = null, hintPair = null, pops = [];

        function updateHud() {
            const rem = tiles.filter(t => !t.gone).length;
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${rem / 2} Pairs`);
            setElText(ID + '-stat3', `x${combo}`);
            setElText(ID + '-best', best);
        }
        function isFree(t) {
            if (t.gone) return false;
            const blockedAbove = tiles.some(o => !o.gone && o.z > t.z && Math.abs(o.c - t.c) < 1 && Math.abs(o.r - t.r) < 1);
            if (blockedAbove) return false;
            const left = tiles.some(o => !o.gone && o.z === t.z && o.r === t.r && o.c === t.c - 1);
            const right = tiles.some(o => !o.gone && o.z === t.z && o.r === t.r && o.c === t.c + 1);
            return !(left && right);
        }
        function buildBoard() {
            tiles = []; sel = null; hintPair = null;
            const coords = [];
            for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) coords.push({ r, c, z: 0 });
            for (let r = 1; r < 4; r++) for (let c = 2; c < 6; c++) coords.push({ r, c, z: 1 });
            // 52 tiles = 26 pairs (guaranteed even!)
            const deck = [];
            for (let i = 0; i < coords.length / 2; i++) {
                const sym = SYMS[i % SYMS.length], col = COLS[i % COLS.length];
                deck.push({ sym, col }, { sym, col });
            }
            for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
            coords.forEach((pos, idx) => {
                tiles.push({ id: idx, r: pos.r, c: pos.c, z: pos.z, sym: deck[idx].sym, col: deck[idx].col, gone: false });
            });
            updateHud();
        }
        function findFreePair() {
            const free = tiles.filter(isFree);
            for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
                if (free[i].sym === free[j].sym) return [free[i], free[j]];
            }
            return null;
        }
        function shuffleRemaining() {
            const rem = tiles.filter(t => !t.gone);
            const syms = rem.map(t => ({ sym: t.sym, col: t.col }));
            for (let i = syms.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [syms[i], syms[j]] = [syms[j], syms[i]]; }
            rem.forEach((t, i) => { t.sym = syms[i].sym; t.col = syms[i].col; });
            pops.push({ x: W / 2, y: 70, txt: '🔀 AUTO-SHUFFLED!', col: '#38bdf8', life: 1.0 });
        }
        function tilePos(t) { return { x: 118 + t.c * 64 - t.z * 6, y: 66 + t.r * 74 - t.z * 8, w: 58, h: 68 }; }

        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; combo = 1; comboT = 0; board = 1; pops = [];
            buildBoard();
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause'); draw('⏸️ TILE MATCH PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (comboT > 0) { comboT -= dt; if (comboT <= 0) { combo = 1; updateHud(); } }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 28 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        // Straight from above: every tile keeps its place for the finger; the thick side goes down and to the right
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: Math.PI / 2, x: W / 2, y: H / 2, z: 0, dist: 620, F: 620, cy: H / 2 }) : null;
        function table() {
            const c = S.ctx, r = S.dice(6); S.sky('#5a3319', '#5a3319', H); const l = []; for (let i = 0; i < 9; i++) l.push(S.flat(-10, i * 56, W + 10, i * 56 + 54, 0)); S.many(l.filter((_, i) => i % 2), '#7c4a26'); S.many(l.filter((_, i) => i % 2 === 0), '#74431f'); c.strokeStyle = 'rgba(50,24,8,0.28)'; c.lineWidth = 1.3; for (let i = 0; i < 60; i++) { const x = r() * W, y = r() * H; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + 40, y - 3, x + 80, y + 4, x + 130, y); c.stroke(); }
            S.box(W / 2 + 10, H / 2 + 8, 0, 296, 208, 5, '#4a2811', (f, br, p) => { if (f === 4) S.face(p, '#a8672f', '#e0a35c', 2); }); c.fillStyle = '#0f6b4c'; c.beginPath(); c.roundRect(W / 2 - 272, H / 2 - 186, 564, 388, 14); c.fill(); c.strokeStyle = '#0a4a35'; c.lineWidth = 5; c.stroke(); c.fillStyle = 'rgba(255,255,255,0.045)'; for (let i = 0; i < 1100; i++) c.fillRect(W / 2 - 268 + r() * 554, H / 2 - 182 + r() * 378, 2, 1.2); c.strokeStyle = 'rgba(240,210,130,0.5)'; c.lineWidth = 2; c.beginPath(); c.roundRect(W / 2 - 262, H / 2 - 176, 544, 368, 9); c.stroke();
        }
        function draw(ot, os, oc) {
            if (!S) { if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f472b6'); return; }
            S.begin(); S.still('table', table); S.end(); const box = (x, y, w, h, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }, list = tiles.filter(t => !t.gone).sort((a, b) => a.z - b.z || a.r - b.r || a.c - b.c), t = S.clock;
            for (const q of list) {
                const p = tilePos(q), free = isFree(q), isSel = sel && sel.id === q.id, isHint = hintPair && (hintPair[0].id === q.id || hintPair[1].id === q.id), up = isSel ? 5 : 0, x = p.x - up * 0.5, y = p.y - up;
                box(p.x + 7 + up, p.y + 10 + up, p.w, p.h, 9, 'rgba(0,20,10,0.42)'); box(x + 5, y + 7, p.w, p.h, 8, '#0c5b3a'); box(x + 4, y + 5.4, p.w, p.h, 8, '#17905c'); box(x + 2.6, y + 3.4, p.w, p.h, 8, '#b9a77f'); box(x + 1.4, y + 1.8, p.w, p.h, 8, '#e2d3ae');
                const g = ctx.createLinearGradient(x, y, x + p.w, y + p.h); if (g && g.addColorStop) { g.addColorStop(0, isSel ? '#fffbd8' : '#fffdf5'); g.addColorStop(1, isSel ? '#ffe27a' : '#f1e6cb'); } box(x, y, p.w, p.h, 8, g); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x + 8, y + 1.4); ctx.lineTo(x + p.w - 8, y + 1.4); ctx.stroke();
                ctx.strokeStyle = q.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x + 5, y + 5, p.w - 10, p.h - 10, 5); ctx.stroke(); ctx.fillStyle = q.col; for (const [a, b] of [[10, 10], [p.w - 10, p.h - 10]]) { ctx.beginPath(); ctx.arc(x + a, y + b, 2.6, 0, Math.PI * 2); ctx.fill(); }
                ctx.font = '33px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#2b2118'; ctx.fillText(q.sym, x + p.w / 2, y + p.h / 2 + 2); if (!free) box(x, y, p.w, p.h, 8, 'rgba(28,30,46,0.40)');
                if (isSel || isHint) { ctx.strokeStyle = isSel ? '#ff9a1f' : `rgba(34,220,100,${0.65 + 0.35 * Math.sin(t * 7)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(x - 1, y - 1, p.w + 2, p.h + 2, 9); ctx.stroke(); }
            }
            ctx.textBaseline = 'alphabetic'; box(W - 114, 18, 98, 34, 10, '#075985'); box(W - 114, 14, 98, 34, 10, '#0ea5e9'); box(W - 108, 17, 86, 10, 5, 'rgba(255,255,255,0.28)'); ctx.fillStyle = '#fff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('💡 HINT', W - 65, 36);
            for (const pp of pops) { ctx.font = '900 16px Outfit, sans-serif'; ctx.strokeStyle = 'rgba(10,20,15,0.85)'; ctx.lineWidth = 4; ctx.strokeText(pp.txt, pp.x, pp.y); ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); } if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f472b6');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.y < 52 && pt.x > W - 120) {
                hintPair = findFreePair();
                if (!hintPair) shuffleRemaining();
                playTone(620, 0.08, 'sine', 0.12);
                return;
            }
            const topDown = tiles.filter(t => !t.gone).sort((a, b) => b.z - a.z);
            const hit = topDown.find(t => { const p = tilePos(t); return pt.x >= p.x && pt.x <= p.x + p.w && pt.y >= p.y && pt.y <= p.y + p.h; });
            if (!hit || !isFree(hit)) { safeSfx('bonk'); return; }
            if (sel && sel.id === hit.id) { sel = null; return; }
            if (sel && sel.sym === hit.sym) {
                sel.gone = true; hit.gone = true; sel = null; hintPair = null;
                const pts = 40 * combo; score += pts; combo = Math.min(10, combo + 1); comboT = 4.0;
                playTone(460 + combo * 50, 0.1, 'triangle', 0.14);
                pops.push({ x: pt.x, y: pt.y - 14, txt: `+${pts} (x${combo - 1})`, col: '#fde047', life: 0.8 });
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (tiles.every(t => t.gone)) {
                    board++; score += 300; safeCoins(18, 'Tile Match Board Clear!', ID, false); safeConfetti(32);
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                    buildBoard();
                } else if (!findFreePair()) {
                    shuffleRemaining();
                }
                updateHud();
            } else {
                sel = hit; playTone(320, 0.06, 'sine', 0.1);
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); }
            if (e.code === 'Space' && !active) { e.preventDefault(); startGame(); }
        });
        function renderIdle() { draw('🀄 TILE MATCH ZEN', 'Pair matching unblocked tiles to clear the layered board!', '#f472b6'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 10: 🔢 MINI SPEED SUDOKU (FAST 6×6 LOGIC PUZZLE!)
    // =========================================================================
    (function initSudokuGame() {
        const ID = 'sudoku';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const BASE = [
            [1,2,3,4,5,6],[4,5,6,1,2,3],[2,3,1,5,6,4],
            [5,6,4,2,3,1],[3,1,2,6,4,5],[6,4,5,3,1,2]
        ];
        const GX = 76, GY = 54, CS = 62;
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), solved = 0, mistakes = 0, elapsed = 0;
        let sol = [], grid = [], fixed = [], sel = { r: 0, c: 0 };

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Solved ' + solved);
            setElText(ID + '-stat3', `❌ ${mistakes}/3`);
            setElText(ID + '-best', best);
        }
        function makePuzzle() {
            const perm = [1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5);
            sol = BASE.map(row => row.map(v => perm[v - 1]));
            grid = sol.map(r => r.slice());
            fixed = Array.from({ length: 6 }, () => Array(6).fill(true));
            let holes = Math.min(22, 14 + solved * 2);
            while (holes > 0) {
                const r = Math.floor(Math.random() * 6), c = Math.floor(Math.random() * 6);
                if (grid[r][c] !== 0) { grid[r][c] = 0; fixed[r][c] = false; holes--; }
            }
            for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (!fixed[r][c]) { sel = { r, c }; break; }
            elapsed = 0; updateHud();
        }
        function placeDigit(d) {
            if (!active || paused || fixed[sel.r][sel.c]) return;
            if (d === sol[sel.r][sel.c]) {
                grid[sel.r][sel.c] = d; score += 35; playTone(560, 0.08, 'triangle', 0.14);
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (grid.every((row, r) => row.every((v, c) => v === sol[r][c]))) {
                    solved++; const bonus = Math.max(100, 320 - Math.floor(elapsed * 2));
                    score += bonus; safeCoins(15, 'Speed Sudoku Solved!', ID, false); safeConfetti(30);
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                    makePuzzle();
                }
                updateHud();
            } else {
                mistakes++; safeSfx('bonk'); updateHud();
                if (mistakes >= 3) {
                    active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                    safeSfx('gameover'); draw('🔢 3 MISTAKES!', `Solved: ${solved} • Score: ${score} • Tap to Retry!`, '#f87171');
                }
            }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; solved = 0; mistakes = 0; makePuzzle();
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause'); draw('⏸️ SUDOKU PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function draw(ot, os, oc) {
            const real3D = look3D(ID, ctx, { x: GX, y: GY, cell: CS, grid, fixed, sel, keys: [1, 2, 3, 4, 5, 6].map((d) => ({ d, x: 505 + ((d - 1) % 2) * 86, y: 105 + Math.floor((d - 1) / 2) * 84, w: 72, h: 68 })) });
            if (!real3D) {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
            for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) {
                const x = GX + c * CS, y = GY + r * CS;
                const isSel = sel.r === r && sel.c === c;
                ctx.fillStyle = isSel ? 'rgba(56,189,248,0.35)' : (fixed[r] && fixed[r][c] ? '#1e293b' : '#0b1224');
                ctx.fillRect(x, y, CS, CS);
                ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, CS, CS);
                const val = grid[r] && grid[r][c];
                if (val) {
                    ctx.fillStyle = fixed[r][c] ? '#f8fafc' : '#4ade80';
                    ctx.font = '900 28px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(String(val), x + CS / 2, y + CS / 2 + 1);
                }
            }
            // Bold 2x3 box dividers
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3.5;
            ctx.strokeRect(GX, GY, CS * 6, CS * 6);
            ctx.beginPath(); ctx.moveTo(GX + CS * 3, GY); ctx.lineTo(GX + CS * 3, GY + CS * 6);
            ctx.moveTo(GX, GY + CS * 2); ctx.lineTo(GX + CS * 6, GY + CS * 2);
            ctx.moveTo(GX, GY + CS * 4); ctx.lineTo(GX + CS * 6, GY + CS * 4); ctx.stroke();
            // Right-side 1-6 keypad
            for (let d = 1; d <= 6; d++) {
                const bx = 505 + ((d - 1) % 2) * 86, by = 105 + Math.floor((d - 1) / 2) * 84;
                ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(bx, by, 72, 68, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 28px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(String(d), bx + 36, by + 35);
            }
            }
            ctx.textBaseline = 'alphabetic';
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#38bdf8');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            elapsed += dt; draw(); raf = requestAnimationFrame(loop);
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - GX) / CS), r = Math.floor((pt.y - GY) / CS);
            if (r >= 0 && r < 6 && c >= 0 && c < 6) { sel = { r, c }; playTone(320, 0.05, 'sine', 0.08); return; }
            for (let d = 1; d <= 6; d++) {
                const bx = 505 + ((d - 1) % 2) * 86, by = 105 + Math.floor((d - 1) / 2) * 84;
                if (pt.x >= bx && pt.x <= bx + 72 && pt.y >= by && pt.y <= by + 68) { placeDigit(d); return; }
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space' && !active) { e.preventDefault(); startGame(); return; }
            if (e.key >= '1' && e.key <= '6') { e.preventDefault(); placeDigit(parseInt(e.key, 10)); }
        });
        function renderIdle() { draw('🔢 MINI SPEED SUDOKU', 'Fill every row, column & 2×3 box with digits 1–6!', '#38bdf8'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 11: 🖼️ PIXEL PICROSS (8×8 NONOGRAM ART PUZZLE!)
    // =========================================================================
    (function initNonogramGame() {
        const ID = 'nonogram';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const ART = [
            { name: '❤️ HEART', col: '#f43f5e', g: ['01100110','11111111','11111111','11111111','01111110','00111100','00011000','00000000'] },
            { name: '👑 CROWN', col: '#facc15', g: ['00000000','10011001','11011011','11111111','11111111','11111111','01111110','00000000'] },
            { name: '👽 ALIEN', col: '#4ade80', g: ['00100100','00011000','00111100','01011010','11111111','10111101','10100101','00011000'] },
            { name: '🚀 ROCKET', col: '#38bdf8', g: ['00011000','00111100','00100100','01111110','01111110','11011011','10011001','00100100'] },
            { name: '💎 GEM', col: '#c084fc', g: ['00111100','01111110','11111111','11111111','01111110','00111100','00011000','00000000'] }
        ];
        const GX = 215, GY = 115, CS = 40;
        let active = false, paused = false, raf = null;
        let score = 0, best = readBestScore(BEST_KEY), idx = 0, markMode = false;
        let state = [], rowClues = [], colClues = [];

        function clues(arr) {
            const out = []; let run = 0;
            for (const v of arr) { if (v) run++; else if (run) { out.push(run); run = 0; } }
            if (run) out.push(run);
            return out.length ? out : [0];
        }
        function loadArt() {
            const a = ART[idx % ART.length];
            state = Array.from({ length: 8 }, () => Array(8).fill(0)); // 0=empty, 1=fill, 2=X
            rowClues = a.g.map(row => clues(row.split('').map(Number)));
            colClues = Array.from({ length: 8 }, (_, c) => clues(a.g.map(row => Number(row[c]))));
            updateHud();
        }
        function updateHud() {
            const a = ART[idx % ART.length];
            let filled = 0, need = 0;
            for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
                if (a.g[r][c] === '1') need++;
                if (state[r] && state[r][c] === 1) filled++;
            }
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `#${idx + 1}`);
            setElText(ID + '-stat3', `${filled}/${need}`);
            setElText(ID + '-best', best);
        }
        function checkWin() {
            const a = ART[idx % ART.length];
            for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
                const want = a.g[r][c] === '1' ? 1 : 0;
                const got = state[r][c] === 1 ? 1 : 0;
                if (want !== got) return;
            }
            score += 250; idx++;
            safeSfx('fanfare'); safeCoins(15, `Picross ${a.name}!`, ID, false); safeConfetti(32);
            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            loadArt();
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; idx = 0; markMode = false; loadArt();
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            safeSfx('fanfare'); draw();
        }
        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause'); draw('⏸️ PICROSS PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); draw();
            }
        }
        function draw(ot, os, oc) {
            const a = ART[idx % ART.length];
            const real3D = look3D(ID, ctx, { no: idx, x: GX, y: GY, cell: CS, state, col: a.col, rowsText: rowClues.map((q) => q || [0]), colsText: colClues.map((q) => q || [0]) });
            if (!real3D) {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#fde047'; ctx.font = '800 13px Outfit, sans-serif'; ctx.textAlign = 'right';
            for (let r = 0; r < 8; r++) ctx.fillText((rowClues[r] || [0]).join(' '), GX - 10, GY + r * CS + 25);
            ctx.textAlign = 'center';
            for (let c = 0; c < 8; c++) {
                const cl = colClues[c] || [0];
                cl.forEach((n, i) => ctx.fillText(String(n), GX + c * CS + CS / 2, GY - 10 - (cl.length - 1 - i) * 16));
            }
            for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
                const x = GX + c * CS, y = GY + r * CS, v = state[r] ? state[r][c] : 0;
                ctx.fillStyle = v === 1 ? a.col : '#1e293b';
                ctx.fillRect(x + 2, y + 2, CS - 4, CS - 4);
                ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, CS, CS);
                if (v === 2) { ctx.fillStyle = '#94a3b8'; ctx.font = '900 20px Outfit, sans-serif'; ctx.fillText('✕', x + CS / 2, y + 27); }
            }
            }
            // Mode toggle button
            ctx.fillStyle = markMode ? '#ef4444' : '#0284c7';
            ctx.beginPath(); ctx.roundRect(W - 146, 20, 128, 38, 10); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(markMode ? '✖ MARK X' : '🖌️ PAINT ON', W - 82, 44);
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#c084fc');
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (pt.y < 64 && pt.x > W - 150) { markMode = !markMode; draw(); return; }
            const c = Math.floor((pt.x - GX) / CS), r = Math.floor((pt.y - GY) / CS);
            if (r < 0 || r >= 8 || c < 0 || c >= 8) return;
            const useX = e.button === 2 || markMode;
            state[r][c] = useX ? (state[r][c] === 2 ? 0 : 2) : (state[r][c] === 1 ? 0 : 1);
            playTone(useX ? 280 : 480, 0.06, 'triangle', 0.1);
            updateHud(); checkWin(); draw();
        });
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); }
            if (e.code === 'Space' && !active) { e.preventDefault(); startGame(); }
        });
        function renderIdle() { loadArt(); draw('🖼️ PIXEL PICROSS', 'Paint hidden pixel icons using the row & column clues!', '#c084fc'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 12: 🏗️ PHYSICS BRIDGE STACK (SWINGING CRANE SKYSCRAPER!)
    // =========================================================================
    (function initTowerGame() {
        const ID = 'tower';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const COLS = ['#38bdf8', '#facc15', '#4ade80', '#f472b6', '#a855f7', '#fb923c'];
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), perfects = 0, camY = 0, swayT = 0;
        let blocks = [], hook = null, falling = null, pops = [];

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Fl ' + Math.max(0, blocks.length - 1));
            setElText(ID + '-stat3', '⭐ ' + perfects);
            setElText(ID + '-best', best);
        }
        function spawnHook() {
            const top = blocks[blocks.length - 1];
            hook = { w: top.w, h: 32, y: top.y - 165, ang: 0, spd: 2.1 + Math.min(2.4, blocks.length * 0.08), col: COLS[blocks.length % COLS.length] };
        }
        function dropBlock() {
            if (!active || paused || !hook || falling) return;
            const hx = W / 2 + Math.sin(hook.ang) * 195;
            falling = { x: hx - hook.w / 2, y: hook.y, w: hook.w, h: hook.h, vy: 60, col: hook.col };
            hook = null; playTone(320, 0.08, 'sine', 0.12);
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; perfects = 0; camY = 0; swayT = 0;
            blocks = [{ x: W / 2 - 90, y: H - 56, w: 180, h: 36, col: '#475569' }];
            falling = null; pops = []; spawnHook();
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud(); safeSfx('fanfare'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause'); draw('⏸️ SKY STACKER PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            swayT += dt;
            if (hook) hook.ang += hook.spd * dt;
            const top = blocks[blocks.length - 1];
            const targetCam = Math.max(0, (H - 180) - top.y);
            camY += (targetCam - camY) * Math.min(1, dt * 6);

            if (falling) {
                falling.vy += 1150 * dt;
                falling.y += falling.vy * dt;
                if (falling.y + falling.h >= top.y) {
                    const ovL = Math.max(falling.x, top.x), ovR = Math.min(falling.x + falling.w, top.x + top.w);
                    const ovW = ovR - ovL;
                    if (ovW <= 10) {
                        active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                        safeSfx('gameover'); draw('🏗️ TOWER TOPPLED!', `Floors: ${blocks.length - 1} • Score: ${score} • Tap to Retry!`, '#f87171');
                        return;
                    }
                    const diff = Math.abs(falling.x - top.x);
                    if (diff <= 8) {
                        perfects++;
                        const newW = Math.min(190, top.w + 8);
                        blocks.push({ x: top.x - (newW - top.w) / 2, y: top.y - falling.h, w: newW, h: falling.h, col: falling.col });
                        score += 100 + perfects * 25;
                        playTone(680 + perfects * 40, 0.14, 'triangle', 0.16);
                        pops.push({ x: W / 2, y: top.y - 30, txt: `⭐ PERFECT x${perfects}!`, col: '#fde047', life: 0.9 });
                    } else {
                        perfects = 0;
                        blocks.push({ x: ovL, y: top.y - falling.h, w: ovW, h: falling.h, col: falling.col });
                        score += 50; playTone(380, 0.09, 'triangle', 0.13);
                    }
                    if (blocks.length % 5 === 0) safeCoins(5, `Tower Floor ${blocks.length - 1}!`, ID);
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                    falling = null; spawnHook(); updateHud();
                }
            }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 30 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            const real3D = look3D(ID, ctx, { cam: camY, blocks, hook: hook ? { ...hook, x: W / 2 + Math.sin(hook.ang) * 195 } : null, fall: falling });
            if (!real3D) {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#020617'); g.addColorStop(1, '#1e3a8a');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            }
            ctx.save(); ctx.translate(0, camY);
            if (!real3D) {
            const floor3 = (x, y, w, h, col) => { // one floor of a house: painted wall, lit windows, a concrete edge
                if (!global.CubeProps?.ready()) return false;
                global.CubeProps.plate(ctx, x, y, w, h, col, 3);
                ctx.fillStyle = '#d9dde4'; ctx.fillRect(x - 3, y, w + 6, 5); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y + 5, w, 2);
                const n = Math.max(1, Math.floor(w / 26)), step = w / n, wh = Math.max(5, h - 15);
                for (let k = 0; k < n; k++) { const wx = x + step * (k + 0.5) - 6; ctx.fillStyle = '#222b3d'; ctx.fillRect(wx - 1, y + 9, 14, wh + 2); ctx.fillStyle = (k * 7 + Math.round(y)) % 3 ? '#ffe08a' : '#7fb6dd'; ctx.fillRect(wx, y + 10, 12, wh); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(wx, y + 10, 4, wh); }
                return true;
            };
            for (let i = 0; i < blocks.length; i++) {
                const b = blocks[i];
                if (floor3(b.x, b.y, b.w, b.h, b.col)) continue;
                ctx.fillStyle = b.col; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 5); ctx.fill(); ctx.stroke();
            }
            if (hook) {
                const hx = W / 2 + Math.sin(hook.ang) * 195;
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(W / 2, hook.y - 120); ctx.lineTo(hx, hook.y); ctx.stroke();
if (!(floor3(hx - hook.w / 2, hook.y, hook.w, hook.h, hook.col))) {
                ctx.fillStyle = hook.col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(hx - hook.w / 2, hook.y, hook.w, hook.h, 5); ctx.fill(); ctx.stroke();
}
            }
            if (falling) {
if (!(floor3(falling.x, falling.y, falling.w, falling.h, falling.col))) {
                ctx.fillStyle = falling.col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(falling.x, falling.y, falling.w, falling.h, 5); ctx.fill(); ctx.stroke();
}
            }
            }
            ctx.font = '900 18px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of pops) { if (real3D) { ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(12,24,64,0.85)'; ctx.strokeText(pp.txt, pp.x, pp.y); } ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#facc15');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) startGame(); else dropBlock(); });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space' || e.code === 'ArrowDown') { e.preventDefault(); if (!active) startGame(); else dropBlock(); }
        });
        function renderIdle() { draw('🏗️ PHYSICS BRIDGE STACK', 'Tap / Space to drop swinging floors — Perfect hits grow wider!', '#facc15'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();
})(typeof window !== 'undefined' ? window : globalThis);
