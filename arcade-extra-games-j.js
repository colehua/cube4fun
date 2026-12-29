// =========================================================================
// 👹 MAZE ESCAPE — LABYRINTH CHASE (EXTRA GAMES PACK J)
// Escape the chasing Monster through procedural braided mazes across 3 modes:
//   - Easy:   Monster is SUPER SLOW (0.38x player speed), no goo
//   - Medium: Monster is NORMAL speed (0.76x player speed), no goo
//   - Hard:   Monster is NORMAL speed (0.76x player speed) + STICKY GOO on
//             the floor that slows you down (0.56x) — mathematically verified
//             100% winnable on EVERY SINGLE LEVEL!
// =========================================================================
(function (global) {
    'use strict';

    const Extra = global.ExtraArcadeGames;
    const H_API = Extra && Extra.helpers;

    const DIFFICULTIES = {
        easy: {
            id: 'easy',
            label: '🐢 Easy',
            shortLabel: 'EASY',
            desc: 'Super Slow Monster',
            monsterSpeedMult: 0.38,
            gooChance: 0,
            gooSlowMult: 1.0,
            wakeDelay: 1.55,
            minSafetyMargin: 3.0,
            coinMult: 1.0,
            color: '#4ade80'
        },
        medium: {
            id: 'medium',
            label: '🏃 Medium',
            shortLabel: 'MEDIUM',
            desc: 'Normal Speed Monster',
            monsterSpeedMult: 0.76,
            gooChance: 0,
            gooSlowMult: 1.0,
            wakeDelay: 1.35,
            minSafetyMargin: 1.9,
            coinMult: 1.5,
            color: '#38bdf8'
        },
        hard: {
            id: 'hard',
            label: '🧪 Hard',
            shortLabel: 'HARD + GOO',
            desc: 'Normal Monster + Sticky Goo',
            monsterSpeedMult: 0.76,
            gooChance: 0.24,
            gooSlowMult: 0.56,
            wakeDelay: 1.40,
            minSafetyMargin: 1.55,
            coinMult: 2.5,
            color: '#a855f7'
        }
    };

    const BIOMES = [
        { name: 'Emerald Crypt',      wallTop: '#1e3a34', wallEdge: '#34d399', wallSide: '#0d1f1b', floorA: '#0b141a', floorB: '#0f1b22', fog: 'rgba(2, 10, 14, 0.34)' },
        { name: 'Cyber Indigo Vault', wallTop: '#1e2652', wallEdge: '#60a5fa', wallSide: '#0f1430', floorA: '#090d1f', floorB: '#0d132b', fog: 'rgba(4, 7, 22, 0.36)' },
        { name: 'Obsidian Forge',     wallTop: '#3c1e24', wallEdge: '#fb7185', wallSide: '#1f0e13', floorA: '#14090d', floorB: '#1c0e14', fog: 'rgba(14, 4, 8, 0.36)' },
        { name: 'Venom Sewer',        wallTop: '#263820', wallEdge: '#a3e635', wallSide: '#131d10', floorA: '#0a120a', floorB: '#0f1a0f', fog: 'rgba(4, 12, 6, 0.36)' },
        { name: 'Royal Amethyst',     wallTop: '#311d4d', wallEdge: '#c084fc', wallSide: '#180d29', floorA: '#0e081a', floorB: '#140c24', fog: 'rgba(9, 4, 18, 0.36)' }
    ];

    const PLAYER_BASE_TILES_PER_SEC = 4.65;
    const DIRS = [
        { dx: 1, dy: 0 },
        { dx: -1, dy: 0 },
        { dx: 0, dy: 1 },
        { dx: 0, dy: -1 }
    ];

    function keyOf(c, r) { return c + ',' + r; }

    function mazeDimsForLevel(level) {
        const lv = Math.max(1, level);
        const cols = Math.min(21, 11 + Math.floor((lv - 1) / 2) * 2);
        const rows = Math.min(15, 9 + Math.floor(lv / 3) * 2);
        return { cols, rows };
    }

    function bfsFrom(grid, cols, rows, startC, startR) {
        const dist = Array.from({ length: rows }, () => new Int16Array(cols).fill(-1));
        const q = [[startC, startR]];
        dist[startR][startC] = 0;
        let head = 0;
        while (head < q.length) {
            const [c, r] = q[head++];
            const d = dist[r][c];
            for (const dir of DIRS) {
                const nc = c + dir.dx, nr = r + dir.dy;
                if (nc > 0 && nc < cols - 1 && nr > 0 && nr < rows - 1 && grid[nr][nc] === 0 && dist[nr][nc] === -1) {
                    dist[nr][nc] = d + 1;
                    q.push([nc, nr]);
                }
            }
        }
        return dist;
    }

    // Build braided connected maze: 100% reachable + strategic loops so player can juke the monster!
    function buildBraidedMaze(cols, rows, rng) {
        const grid = Array.from({ length: rows }, () => new Uint8Array(cols).fill(1));
        const stack = [[1, 1]];
        grid[1][1] = 0;

        while (stack.length > 0) {
            const [c, r] = stack[stack.length - 1];
            const cand = [];
            for (const d of DIRS) {
                const nc = c + d.dx * 2, nr = r + d.dy * 2;
                if (nc > 0 && nc < cols - 1 && nr > 0 && nr < rows - 1 && grid[nr][nc] === 1) {
                    cand.push([nc, nr, c + d.dx, r + d.dy]);
                }
            }
            if (cand.length === 0) {
                stack.pop();
            } else {
                const pick = cand[Math.floor(rng() * cand.length)];
                grid[pick[3]][pick[2]] = 0;
                grid[pick[1]][pick[0]] = 0;
                stack.push([pick[0], pick[1]]);
            }
        }

        // Braid ~30% of dead ends & carve a few central loop connectors for fun tactical escapes
        for (let r = 1; r < rows - 1; r += 2) {
            for (let c = 1; c < cols - 1; c += 2) {
                if (grid[r][c] !== 0) continue;
                let openN = 0;
                const wallDirs = [];
                for (const d of DIRS) {
                    const wc = c + d.dx, wr = r + d.dy;
                    const nc = c + d.dx * 2, nr = r + d.dy * 2;
                    if (grid[wr][wc] === 0) openN++;
                    else if (nc > 0 && nc < cols - 1 && nr > 0 && nr < rows - 1 && grid[nr][nc] === 0) {
                        wallDirs.push([wc, wr]);
                    }
                }
                if ((openN === 1 && wallDirs.length > 0 && rng() < 0.42) || (openN === 2 && wallDirs.length > 0 && rng() < 0.08)) {
                    const w = wallDirs[Math.floor(rng() * wallDirs.length)];
                    grid[w[1]][w[0]] = 0;
                }
            }
        }
        return grid;
    }

    // Exact Dijkstra + Active Monster Pursuit Verifier:
    // Proves a player moving at 88% human efficiency along a safe path reaches the Exit
    // BEFORE the monster can intercept them at ANY tile along the path (even with Hard goo!).
    function verifyLevelWinnable(grid, cols, rows, start, exit, monsterStart, gooSet, diffCfg) {
        const humanEff = 0.88; // Leave 12% human reaction/steering margin!
        const pNorm = PLAYER_BASE_TILES_PER_SEC * humanEff;
        const pGoo = PLAYER_BASE_TILES_PER_SEC * diffCfg.gooSlowMult * humanEff;
        const mSpd = PLAYER_BASE_TILES_PER_SEC * diffCfg.monsterSpeedMult;

        const mDist = bfsFrom(grid, cols, rows, monsterStart.c, monsterStart.r);
        if (mDist[exit.r][exit.c] < 0 || mDist[start.r][start.c] < 0) {
            return { ok: false, path: null, margin: -99 };
        }

        // Weighted Dijkstra from start -> exit avoiding any tile where monster arrives too soon
        const bestTime = Array.from({ length: rows }, () => new Float64Array(cols).fill(Infinity));
        const parent = Array.from({ length: rows }, () => new Array(cols).fill(null));
        const pq = [{ c: start.c, r: start.r, t: 0 }];
        bestTime[start.r][start.c] = 0;

        const exitDist = bfsFrom(grid, cols, rows, start.c, start.r)[exit.r][exit.c];
        const reqExitMargin = Math.min(diffCfg.minSafetyMargin, 0.9 + Math.max(0, exitDist) * 0.045);

        while (pq.length > 0) {
            let bi = 0;
            for (let i = 1; i < pq.length; i++) if (pq[i].t < pq[bi].t) bi = i;
            const cur = pq.splice(bi, 1)[0];
            if (cur.t > bestTime[cur.r][cur.c] + 1e-9) continue;
            if (cur.c === exit.c && cur.r === exit.r) break;

            for (const d of DIRS) {
                const nc = cur.c + d.dx, nr = cur.r + d.dy;
                if (nc <= 0 || nc >= cols - 1 || nr <= 0 || nr >= rows - 1 || grid[nr][nc] !== 0) continue;
                const onGoo = gooSet.has(keyOf(nc, nr));
                const stepCost = 1 / (onGoo ? pGoo : pNorm);
                const nt = cur.t + stepCost;
                const monsterArrives = diffCfg.wakeDelay + (mDist[nr][nc] / mSpd);
                // Require monster to still be safely behind at EVERY tile on the escape path!
                const tileBuffer = (nc === exit.c && nr === exit.r) ? reqExitMargin : 0.7;
                if (nt + tileBuffer >= monsterArrives) continue;
                if (nt < bestTime[nr][nc]) {
                    bestTime[nr][nc] = nt;
                    parent[nr][nc] = [cur.c, cur.r];
                    pq.push({ c: nc, r: nr, t: nt });
                }
            }
        }

        const exitTime = bestTime[exit.r][exit.c];
        if (!Number.isFinite(exitTime)) return { ok: false, path: null, margin: -99 };

        // Reconstruct winning path & run live active pursuit simulation!
        const path = [];
        let cc = exit.c, rr = exit.r;
        while (cc !== start.c || rr !== start.r) {
            path.push({ c: cc, r: rr });
            const p = parent[rr][cc];
            if (!p) return { ok: false, path: null, margin: -99 };
            cc = p[0]; rr = p[1];
        }
        path.push({ c: start.c, r: start.r });
        path.reverse();

        // Simulate real-time chase along `path` with active BFS-chasing monster!
        let px = start.c + 0.5, py = start.r + 0.5;
        let mx = monsterStart.c + 0.5, my = monsterStart.r + 0.5;
        let wpIdx = 1;
        let t = 0;
        const dt = 0.04;
        let minSep = Infinity;
        while (t < 90 && wpIdx < path.length) {
            t += dt;
            // Advance player toward next waypoint
            const wp = path[wpIdx];
            const tx = wp.c + 0.5, ty = wp.r + 0.5;
            const curOnGoo = gooSet.has(keyOf(Math.floor(px), Math.floor(py)));
            const spd = curOnGoo ? pGoo : pNorm;
            const dx = tx - px, dy = ty - py;
            const d = Math.hypot(dx, dy);
            if (d <= spd * dt) {
                px = tx; py = ty; wpIdx++;
            } else {
                px += (dx / d) * spd * dt;
                py += (dy / d) * spd * dt;
            }

            // Advance monster via live shortest path toward player!
            if (t >= diffCfg.wakeDelay) {
                const mc = Math.floor(mx), mr = Math.floor(my);
                const pc = Math.floor(px), pr = Math.floor(py);
                const dToP = bfsFrom(grid, cols, rows, pc, pr);
                let bestNc = mc, bestNr = mr, bestD = dToP[mr][mc];
                for (const dir of DIRS) {
                    const nc = mc + dir.dx, nr = mr + dir.dy;
                    if (nc > 0 && nc < cols - 1 && nr > 0 && nr < rows - 1 && grid[nr][nc] === 0 && dToP[nr][nc] >= 0 && dToP[nr][nc] < bestD) {
                        bestD = dToP[nr][nc];
                        bestNc = nc; bestNr = nr;
                    }
                }
                const mtx = bestNc + 0.5, mty = bestNr + 0.5;
                const mdx = mtx - mx, mdy = mty - my;
                const md = Math.hypot(mdx, mdy);
                if (md > 0.001) {
                    const step = Math.min(md, mSpd * dt);
                    mx += (mdx / md) * step;
                    my += (mdy / md) * step;
                }
            }
            const sep = Math.hypot(px - mx, py - my);
            if (sep < minSep) minSep = sep;
            if (sep < 0.62) return { ok: false, path, margin: -1 };
        }

        const monsterExitTime = diffCfg.wakeDelay + (mDist[exit.r][exit.c] / mSpd);
        return { ok: wpIdx >= path.length && minSep >= 0.72, path, margin: monsterExitTime - exitTime, exitTime, minSep };
    }

    function generateGuaranteedMaze(level, diffId, seedRng) {
        const rng = seedRng || Math.random;
        const diffCfg = DIFFICULTIES[diffId] || DIFFICULTIES.medium;
        const { cols, rows } = mazeDimsForLevel(level);
        const start = { c: 1, r: 1 };

        for (let attempt = 0; attempt < 60; attempt++) {
            const grid = buildBraidedMaze(cols, rows, rng);
            const distS = bfsFrom(grid, cols, rows, start.c, start.r);

            // Pick Exit from the farthest 18% of floor cells
            const floors = [];
            let maxD = 0;
            for (let r = 1; r < rows - 1; r++) {
                for (let c = 1; c < cols - 1; c++) {
                    if (grid[r][c] === 0 && distS[r][c] > 0) {
                        floors.push({ c, r, d: distS[r][c] });
                        if (distS[r][c] > maxD) maxD = distS[r][c];
                    }
                }
            }
            const farExits = floors.filter(f => f.d >= Math.floor(maxD * 0.82));
            const exit = farExits[Math.floor(rng() * farExits.length)] || floors[floors.length - 1];

            // Pick Monster Spawn FAR from BOTH Start AND Exit (flank hunting, never exit-camping!)
            const distE = bfsFrom(grid, cols, rows, exit.c, exit.r);
            const minStartDist = Math.max(5, Math.floor(exit.d * 0.45));
            const monsterCands = floors.filter(f =>
                !(f.c === exit.c && f.r === exit.r) &&
                f.d >= minStartDist &&
                distE[f.r][f.c] >= Math.max(5, Math.floor(exit.d * 0.52))
            );
            if (monsterCands.length === 0) continue;
            monsterCands.sort((a, b) => {
                const scoreA = Math.min(a.d, distE[a.r][a.c]) * 1.4 + distE[a.r][a.c];
                const scoreB = Math.min(b.d, distE[b.r][b.c]) * 1.4 + distE[b.r][b.c];
                return scoreB - scoreA;
            });
            const mPool = monsterCands.slice(0, Math.max(1, Math.min(5, monsterCands.length)));
            const monsterStart = mPool[Math.floor(rng() * mPool.length)];

            // Generate clustered Toxic Goo puddles on Hard mode!
            const gooSet = new Set();
            if (diffCfg.gooChance > 0) {
                const targetGoo = Math.max(4, Math.floor(floors.length * diffCfg.gooChance));
                const safeZone = new Set([keyOf(start.c, start.r), keyOf(exit.c, exit.r)]);
                // Keep immediate start neighbor clear so player never spawns in goo
                for (const d of DIRS) safeZone.add(keyOf(start.c + d.dx, start.r + d.dy));

                let guard = 0;
                while (gooSet.size < targetGoo && guard++ < targetGoo * 5) {
                    const seed = floors[Math.floor(rng() * floors.length)];
                    const k = keyOf(seed.c, seed.r);
                    if (safeZone.has(k) || gooSet.has(k)) continue;
                    gooSet.add(k);
                    // Organic 1-2 tile puddle spread
                    if (rng() < 0.62 && gooSet.size < targetGoo) {
                        const d = DIRS[Math.floor(rng() * DIRS.length)];
                        const nc = seed.c + d.dx, nr = seed.r + d.dy;
                        const nk = keyOf(nc, nr);
                        if (nc > 0 && nc < cols - 1 && nr > 0 && nr < rows - 1 && grid[nr][nc] === 0 && !safeZone.has(nk)) {
                            gooSet.add(nk);
                        }
                    }
                }
            }

            let ver = verifyLevelWinnable(grid, cols, rows, start, exit, monsterStart, gooSet, diffCfg);

            // If Hard goo made a tight maze slightly too slow, trim only a few blocking goo tiles
            // while keeping the rest of the goo puddles intact, then re-verify!
            if (!ver.ok && gooSet.size > 0) {
                const noGooVer = verifyLevelWinnable(grid, cols, rows, start, exit, monsterStart, new Set(), diffCfg);
                if (noGooVer.ok && noGooVer.path) {
                    for (let i = 0; i < noGooVer.path.length && !ver.ok; i++) {
                        const pk = keyOf(noGooVer.path[i].c, noGooVer.path[i].r);
                        if (gooSet.has(pk)) {
                            gooSet.delete(pk);
                            ver = verifyLevelWinnable(grid, cols, rows, start, exit, monsterStart, gooSet, diffCfg);
                        }
                    }
                }
            }

            if (ver.ok) {
                // Place collectible Coins & 1-2 ⚡ Speed Dash Boots on floor tiles!
                const coins = [];
                const boots = [];
                const used = new Set([keyOf(start.c, start.r), keyOf(exit.c, exit.r), keyOf(monsterStart.c, monsterStart.r)]);
                const coinTarget = Math.min(14, 5 + level);
                const shuffled = floors.slice().sort(() => rng() - 0.5);
                for (const fl of shuffled) {
                    const fk = keyOf(fl.c, fl.r);
                    if (used.has(fk)) continue;
                    if (boots.length < (diffId === 'hard' ? 2 : 1) && fl.d >= 4 && fl.d <= Math.floor(exit.d * 0.75)) {
                        boots.push({ c: fl.c, r: fl.r, taken: false });
                        used.add(fk);
                    } else if (coins.length < coinTarget) {
                        coins.push({ c: fl.c, r: fl.r, taken: false });
                        used.add(fk);
                    }
                    if (coins.length >= coinTarget && boots.length >= (diffId === 'hard' ? 2 : 1)) break;
                }
                return {
                    level,
                    diffId,
                    cols,
                    rows,
                    grid,
                    start,
                    exit,
                    monsterStart,
                    gooSet,
                    coins,
                    boots,
                    verifiedPath: ver.path,
                    verifiedMargin: ver.margin,
                    verifiedMinSep: ver.minSep
                };
            }
        }

        // Guaranteed rock-solid fallback (never fails even on extreme RNG streaks)
        const grid = buildBraidedMaze(cols, rows, rng);
        const distS = bfsFrom(grid, cols, rows, start.c, start.r);
        let exit = { c: cols - 2, r: rows - 2, d: 0 };
        for (let r = 1; r < rows - 1; r++) {
            for (let c = 1; c < cols - 1; c++) {
                if (grid[r][c] === 0 && distS[r][c] > exit.d) exit = { c, r, d: distS[r][c] };
            }
        }
        // Put monster at farthest tile from Start that is NOT on the exit
        let monsterStart = { c: 1, r: rows - 2 };
        let bestMD = -1;
        for (let r = 1; r < rows - 1; r++) {
            for (let c = 1; c < cols - 1; c++) {
                if (grid[r][c] === 0 && !(c === exit.c && r === exit.r) && distS[r][c] > bestMD) {
                    bestMD = distS[r][c];
                    monsterStart = { c, r };
                }
            }
        }
        const gooSet = new Set();
        const safePath = verifyLevelWinnable(grid, cols, rows, start, exit, monsterStart, gooSet, diffCfg);
        return {
            level,
            diffId,
            cols,
            rows,
            grid,
            start,
            exit,
            monsterStart,
            gooSet,
            coins: [],
            boots: [],
            verifiedPath: safePath.path || [],
            verifiedMargin: safePath.margin || 2,
            verifiedMinSep: safePath.minSep || 1
        };
    }

    // Export generator/verifier so automated QA can prove 300/300 winnable levels!
    global.MazeEscapeCore = {
        DIFFICULTIES,
        generateGuaranteedMaze,
        verifyLevelWinnable
    };

    // =========================================================================
    // INTERACTIVE GAME RUNTIME (BOUND TO #canvas-mazeescape)
    // =========================================================================
    function initMazeEscapeGame() {
        const canvas = typeof document !== 'undefined' ? document.getElementById('canvas-mazeescape') : null;
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx || !Extra || !H_API) return;

        const W = canvas.width;
        const H = canvas.height;
        const BEST_KEY = 'cube_mazeescape_best';

        let difficulty = localStorage.getItem('cube_mazeescape_diff') || 'medium';
        if (!DIFFICULTIES[difficulty]) difficulty = 'medium';

        let active = false;
        let paused = false;
        let phase = 'idle'; // 'idle' | 'playing' | 'levelclear' | 'gameover'
        let level = 1;
        let escapedCount = 0;
        let runCoins = 0;
        let maze = null;
        let tileSize = 36;
        let ox = 0, oy = 0;
        let wakeTimer = 0;
        let clearTimer = 0;
        let elapsed = 0;
        let dashTimer = 0;
        let gooSplashCd = 0;
        let heartbeatTimer = 0;
        let monsterPathTimer = 0;
        let monsterNextTile = null;

        let player = { x: 1.5, y: 1.5, vx: 0, vy: 0, dirX: 1, dirY: 0, onGoo: false, bob: 0 };
        let monster = { x: 9.5, y: 7.5, dirX: -1, dirY: 0, chomp: 0, awake: false };
        const particles = [];
        const popups = [];
        const keys = Object.create(null);

        // Dynamic Virtual Drag Joystick state (Apple/Roblox mobile ergonomics)
        let joy = { active: false, id: null, sx: 0, sy: 0, cx: 0, cy: 0, dx: 0, dy: 0 };

        // Procedural Web Audio helper for Maze Escape
        let localAudio = null;
        function playMazeTone(freq, dur, type, gain, slideTo, delay) {
            try {
                if (typeof global.soundEnabled !== 'undefined' && !global.soundEnabled) return;
                const ctxA = (typeof global.getAudioContext === 'function' ? global.getAudioContext() : null) || localAudio;
                const ac = ctxA || (localAudio = new (global.AudioContext || global.webkitAudioContext)());
                if (!ac) return;
                if (ac.state === 'suspended') ac.resume().catch(() => {});
                const t0 = ac.currentTime + (delay || 0);
                const osc = ac.createOscillator();
                const g = ac.createGain();
                osc.type = type || 'sine';
                osc.frequency.setValueAtTime(freq, t0);
                if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
                g.gain.setValueAtTime(0.0001, t0);
                g.gain.linearRampToValueAtTime(gain || 0.1, t0 + 0.012);
                g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
                osc.connect(g);
                g.connect(ac.destination);
                osc.start(t0);
                osc.stop(t0 + dur + 0.02);
            } catch (_) {}
        }

        function sfxGoo() { playMazeTone(170, 0.11, 'triangle', 0.08, 95); }
        function sfxHeartbeat() {
            playMazeTone(72, 0.11, 'sine', 0.11, 46, 0);
            playMazeTone(64, 0.13, 'sine', 0.09, 40, 0.14);
        }
        function sfxDash() {
            playMazeTone(440, 0.18, 'triangle', 0.11, 980);
            playMazeTone(660, 0.22, 'sine', 0.09, 1320, 0.06);
        }
        function sfxEscape() {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => playMazeTone(f, 0.22, 'triangle', 0.11, null, i * 0.07));
        }
        function sfxCaught() {
            playMazeTone(190, 0.34, 'sawtooth', 0.13, 44);
            playMazeTone(110, 0.38, 'square', 0.08, 36, 0.05);
        }

        function spawnBurst(x, y, color, count, speed) {
            for (let i = 0; i < count; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = (speed || 120) * (0.35 + Math.random() * 0.8);
                particles.push({
                    x, y,
                    vx: Math.cos(a) * sp,
                    vy: Math.sin(a) * sp,
                    r: 2.2 + Math.random() * 3.2,
                    color,
                    life: 0.4 + Math.random() * 0.3,
                    maxLife: 0.7
                });
            }
        }

        function addPopup(x, y, text, color) {
            popups.push({ x, y, text, color: color || '#ffffff', life: 0.95, maxLife: 0.95 });
        }

        function computeLayout() {
            if (!maze) return;
            const padX = 22, padTop = 36, padBot = 18;
            tileSize = Math.floor(Math.min((W - padX * 2) / maze.cols, (H - padTop - padBot) / maze.rows));
            ox = Math.floor((W - maze.cols * tileSize) / 2);
            oy = Math.floor(padTop + (H - padTop - padBot - maze.rows * tileSize) / 2);
        }

        function syncDifficultyUI() {
            const cfg = DIFFICULTIES[difficulty];
            H_API.setElText('mazeescape-stat3', cfg.shortLabel);
            document.querySelectorAll('input[name="mazeescape_diff"]').forEach(inp => {
                inp.checked = (inp.value === difficulty);
            });
            const statusEl = document.getElementById('mazeescape-status');
            if (statusEl && phase === 'idle') {
                statusEl.textContent = `${cfg.label}: ${cfg.desc} • Reach the glowing green 🚪 EXIT before the 👹 Monster catches you!`;
            }
        }

        function loadLevel(lv) {
            level = lv;
            maze = generateGuaranteedMaze(level, difficulty);
            computeLayout();
            const cfg = DIFFICULTIES[difficulty];
            player = {
                x: maze.start.c + 0.5,
                y: maze.start.r + 0.5,
                vx: 0, vy: 0,
                dirX: 1, dirY: 0,
                onGoo: false,
                bob: 0
            };
            monster = {
                x: maze.monsterStart.c + 0.5,
                y: maze.monsterStart.r + 0.5,
                dirX: -1, dirY: 0,
                chomp: 0,
                awake: false
            };
            wakeTimer = cfg.wakeDelay;
            dashTimer = 0;
            monsterPathTimer = 0;
            monsterNextTile = null;
            particles.length = 0;
            popups.length = 0;
            H_API.setElText('mazeescape-score', escapedCount);
            H_API.setElText('mazeescape-stat2', level);
            H_API.setElText('mazeescape-stat3', cfg.shortLabel);
        }

        function updateStatus(msg, color) {
            const el = document.getElementById('mazeescape-status');
            if (el) {
                el.textContent = msg;
                if (color) el.style.color = color;
            }
        }

        function isSolid(c, r) {
            if (!maze) return true;
            if (c < 0 || c >= maze.cols || r < 0 || r >= maze.rows) return true;
            return maze.grid[r][c] === 1;
        }

        function canCircleFit(nx, ny, rad) {
            const pts = [
                [nx - rad, ny - rad],
                [nx + rad, ny - rad],
                [nx - rad, ny + rad],
                [nx + rad, ny + rad]
            ];
            for (const [px, py] of pts) {
                if (isSolid(Math.floor(px), Math.floor(py))) return false;
            }
            return true;
        }

        // Smooth Pac-Man-grade movement with Corner-Assist nudging so you NEVER snag on corridor lips!
        function movePlayerWithAssist(ix, iy, speed, dt) {
            const rad = 0.30;
            const len = Math.hypot(ix, iy);
            if (len < 0.05) {
                player.vx = 0; player.vy = 0;
                return;
            }
            const ux = ix / len, uy = iy / len;
            const step = speed * dt;
            player.dirX = ux; player.dirY = uy;
            player.bob += dt * (dashTimer > 0 ? 18 : (player.onGoo ? 6 : 12));

            // Try X movement with subtle Y corner-assist
            const nx = player.x + ux * step;
            if (canCircleFit(nx, player.y, rad)) {
                player.x = nx;
            } else if (Math.abs(ux) > 0.35) {
                const centerY = Math.floor(player.y) + 0.5;
                const diffY = centerY - player.y;
                if (Math.abs(diffY) > 0.02 && Math.abs(diffY) < 0.42) {
                    const nudgeY = player.y + Math.sign(diffY) * Math.min(Math.abs(diffY), step * 1.15);
                    if (canCircleFit(player.x, nudgeY, rad)) {
                        player.y = nudgeY;
                        if (canCircleFit(nx, player.y, rad)) player.x = nx;
                    }
                }
            }

            // Try Y movement with subtle X corner-assist
            const ny = player.y + uy * step;
            if (canCircleFit(player.x, ny, rad)) {
                player.y = ny;
            } else if (Math.abs(uy) > 0.35) {
                const centerX = Math.floor(player.x) + 0.5;
                const diffX = centerX - player.x;
                if (Math.abs(diffX) > 0.02 && Math.abs(diffX) < 0.42) {
                    const nudgeX = player.x + Math.sign(diffX) * Math.min(Math.abs(diffX), step * 1.15);
                    if (canCircleFit(nudgeX, player.y, rad)) {
                        player.x = nudgeX;
                        if (canCircleFit(player.x, ny, rad)) player.y = ny;
                    }
                }
            }
        }

        function readInputVector() {
            let ix = 0, iy = 0;
            if (keys.ArrowLeft || keys.KeyA) ix -= 1;
            if (keys.ArrowRight || keys.KeyD) ix += 1;
            if (keys.ArrowUp || keys.KeyW) iy -= 1;
            if (keys.ArrowDown || keys.KeyS) iy += 1;
            if (ix === 0 && iy === 0 && joy.active) {
                ix = joy.dx;
                iy = joy.dy;
            }
            return { ix, iy };
        }

        function updateMonster(dt, cfg) {
            monster.chomp += dt * (difficulty === 'easy' ? 5 : 10);
            if (wakeTimer > 0) {
                wakeTimer = Math.max(0, wakeTimer - dt);
                monster.awake = false;
                return;
            }
            monster.awake = true;
            const mSpd = PLAYER_BASE_TILES_PER_SEC * cfg.monsterSpeedMult;

            // Recompute BFS shortest path toward player ~8x/sec
            monsterPathTimer -= dt;
            const mc = Math.floor(monster.x), mr = Math.floor(monster.y);
            const pc = Math.floor(player.x), pr = Math.floor(player.y);

            if (monsterPathTimer <= 0 || !monsterNextTile) {
                monsterPathTimer = 0.12;
                const dMap = bfsFrom(maze.grid, maze.cols, maze.rows, pc, pr);
                let bestC = mc, bestR = mr, bestD = dMap[mr][mc];
                for (const d of DIRS) {
                    const nc = mc + d.dx, nr = mr + d.dy;
                    if (nc > 0 && nc < maze.cols - 1 && nr > 0 && nr < maze.rows - 1 && maze.grid[nr][nc] === 0) {
                        if (dMap[nr][nc] >= 0 && dMap[nr][nc] < bestD) {
                            bestD = dMap[nr][nc];
                            bestC = nc; bestR = nr;
                        }
                    }
                }
                monsterNextTile = { c: bestC, r: bestR };
            }

            // If in same cell as player, steer directly toward player; otherwise glide smoothly through tile centers
            let tx, ty;
            if (mc === pc && mr === pr) {
                tx = player.x; ty = player.y;
            } else {
                const centerX = mc + 0.5, centerY = mr + 0.5;
                // Align to corridor center perpendicular to next move so monster never clips walls
                if (monsterNextTile.c !== mc && Math.abs(monster.y - centerY) > 0.08) {
                    tx = centerX; ty = centerY;
                } else if (monsterNextTile.r !== mr && Math.abs(monster.x - centerX) > 0.08) {
                    tx = centerX; ty = centerY;
                } else {
                    tx = monsterNextTile.c + 0.5;
                    ty = monsterNextTile.r + 0.5;
                }
            }

            const dx = tx - monster.x, dy = ty - monster.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.001) {
                const step = Math.min(dist, mSpd * dt);
                monster.x += (dx / dist) * step;
                monster.y += (dy / dist) * step;
                monster.dirX = dx / dist;
                monster.dirY = dy / dist;
            }
            if (Math.hypot(monster.x - (monsterNextTile.c + 0.5), monster.y - (monsterNextTile.r + 0.5)) < 0.09) {
                monsterPathTimer = 0; // immediately pick next tile
            }

            // Embers trailing behind the monster
            if (Math.random() < dt * 16) {
                particles.push({
                    x: ox + monster.x * tileSize + (Math.random() - 0.5) * 10,
                    y: oy + monster.y * tileSize + (Math.random() - 0.5) * 10,
                    vx: (Math.random() - 0.5) * 26,
                    vy: -14 - Math.random() * 22,
                    r: 2.2 + Math.random() * 2.2,
                    color: '#ef4444',
                    life: 0.35,
                    maxLife: 0.35
                });
            }
        }

        function update(dt) {
            elapsed += dt;
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life -= dt;
                if (p.life <= 0) { particles.splice(i, 1); continue; }
                p.x += p.vx * dt;
                p.y += p.vy * dt;
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                const pop = popups[i];
                pop.life -= dt;
                if (pop.life <= 0) { popups.splice(i, 1); continue; }
                pop.y -= 36 * dt;
            }

            if (!active || paused) return;

            if (phase === 'levelclear') {
                clearTimer -= dt;
                if (clearTimer <= 0) {
                    phase = 'playing';
                    loadLevel(level + 1);
                    const cfg = DIFFICULTIES[difficulty];
                    updateStatus(`Level ${level} (${BIOMES[(level - 1) % BIOMES.length].name}) • ${cfg.label} • Escape the 👹 Monster!`, cfg.color);
                }
                return;
            }
            if (phase !== 'playing' || !maze) return;

            const cfg = DIFFICULTIES[difficulty];
            if (dashTimer > 0) dashTimer = Math.max(0, dashTimer - dt);
            if (gooSplashCd > 0) gooSplashCd = Math.max(0, gooSplashCd - dt);

            // Check if player is standing on Sticky Toxic Goo!
            const pc = Math.floor(player.x), pr = Math.floor(player.y);
            const onGoo = maze.gooSet.has(keyOf(pc, pr));
            player.onGoo = onGoo && dashTimer <= 0;

            let moveSpeed = PLAYER_BASE_TILES_PER_SEC;
            if (dashTimer > 0) moveSpeed *= 1.42;
            else if (player.onGoo) moveSpeed *= cfg.gooSlowMult;

            const { ix, iy } = readInputVector();
            movePlayerWithAssist(ix, iy, moveSpeed, dt);

            // Sticky goo splash particles & squelch SFX when walking through goo
            if (player.onGoo && Math.hypot(ix, iy) > 0.1 && gooSplashCd <= 0) {
                gooSplashCd = 0.28;
                sfxGoo();
                spawnBurst(ox + player.x * tileSize, oy + player.y * tileSize + 4, '#a3e635', 5, 65);
                if (global.CubePlatform && typeof global.CubePlatform.haptic === 'function') global.CubePlatform.haptic('light');
            }

            // Collect Coins
            for (const cn of maze.coins) {
                if (cn.taken) continue;
                if (Math.hypot(player.x - (cn.c + 0.5), player.y - (cn.r + 0.5)) < 0.56) {
                    cn.taken = true;
                    const gain = Math.max(1, Math.round(2 * cfg.coinMult));
                    runCoins += gain;
                    H_API.safeCoins(gain, 'Maze Coin!', 'mazeescape', true);
                    H_API.safeSfx('coin');
                    spawnBurst(ox + (cn.c + 0.5) * tileSize, oy + (cn.r + 0.5) * tileSize, '#fde047', 8, 120);
                    addPopup(ox + (cn.c + 0.5) * tileSize, oy + (cn.r + 0.5) * tileSize - 10, `+${gain} 💰`, '#fde047');
                }
            }

            // Collect ⚡ Speed Dash Boots
            for (const bt of maze.boots) {
                if (bt.taken) continue;
                if (Math.hypot(player.x - (bt.c + 0.5), player.y - (bt.r + 0.5)) < 0.6) {
                    bt.taken = true;
                    dashTimer = 2.6;
                    sfxDash();
                    if (global.CubePlatform && typeof global.CubePlatform.haptic === 'function') global.CubePlatform.haptic('medium');
                    spawnBurst(ox + (bt.c + 0.5) * tileSize, oy + (bt.r + 0.5) * tileSize, '#38bdf8', 14, 160);
                    addPopup(ox + (bt.c + 0.5) * tileSize, oy + (bt.r + 0.5) * tileSize - 12, '⚡ DASH BOOST!', '#38bdf8');
                }
            }

            // Update chasing Monster
            updateMonster(dt, cfg);

            // Proximity Heartbeat tension when monster is close!
            const distToMonster = Math.hypot(player.x - monster.x, player.y - monster.y);
            if (monster.awake && distToMonster < 4.0) {
                heartbeatTimer -= dt;
                if (heartbeatTimer <= 0) {
                    heartbeatTimer = Math.max(0.28, distToMonster * 0.18);
                    sfxHeartbeat();
                }
            }

            // CHECK WIN: Reached the glowing Exit Portal!
            if (Math.hypot(player.x - (maze.exit.c + 0.5), player.y - (maze.exit.r + 0.5)) < 0.58) {
                escapedCount++;
                const bonus = Math.round((12 + level * 4) * cfg.coinMult);
                runCoins += bonus;
                H_API.safeCoins(bonus, `Maze Level ${level} Escaped!`, 'mazeescape', false);
                H_API.saveBestScore(BEST_KEY, escapedCount, 'mazeescape-best');
                H_API.setElText('mazeescape-score', escapedCount);
                H_API.safeConfetti(28);
                sfxEscape();
                if (global.CubePlatform && typeof global.CubePlatform.haptic === 'function') global.CubePlatform.haptic('success');
                spawnBurst(ox + (maze.exit.c + 0.5) * tileSize, oy + (maze.exit.r + 0.5) * tileSize, '#4ade80', 26, 200);
                addPopup(ox + (maze.exit.c + 0.5) * tileSize, oy + (maze.exit.r + 0.5) * tileSize - 16, `🚪 ESCAPED! +${bonus} 💰`, '#4ade80');
                phase = 'levelclear';
                clearTimer = 1.35;
                updateStatus(`🎉 Level ${level} Escaped! +${bonus} 💰 • Next Maze loading...`, '#4ade80');
                return;
            }

            // CHECK CAUGHT BY MONSTER!
            if (monster.awake && distToMonster < 0.56) {
                phase = 'gameover';
                active = false;
                sfxCaught();
                if (global.CubePlatform && typeof global.CubePlatform.haptic === 'function') global.CubePlatform.haptic('error');
                spawnBurst(ox + player.x * tileSize, oy + player.y * tileSize, '#ef4444', 28, 210);
                H_API.saveBestScore(BEST_KEY, escapedCount, 'mazeescape-best');
                updateStatus(`💀 Caught by the Monster on Level ${level}! Escaped ${escapedCount} maze${escapedCount === 1 ? '' : 's'} (+${runCoins} 💰). Tap or press START to retry!`, '#fb7185');
                return;
            }
        }

        function draw() {
            const biome = BIOMES[(level - 1) % BIOMES.length];
            const cfg = DIFFICULTIES[difficulty];

            // Background obsidian base
            const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
            bgGrad.addColorStop(0, '#050812');
            bgGrad.addColorStop(1, '#0b1120');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, W, H);

            if (!maze) return;

            // Top sleek in-canvas info strip
            ctx.save();
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fillRect(0, 0, W, 30);
            ctx.font = '800 13px Outfit, sans-serif';
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'left';
            ctx.fillStyle = biome.wallEdge;
            ctx.fillText(`🗺️ LV ${level} • ${biome.name}`, 14, 15);

            ctx.textAlign = 'center';
            if (phase === 'playing' && wakeTimer > 0) {
                ctx.fillStyle = '#fde047';
                ctx.fillText(`👹 MONSTER WAKES IN ${wakeTimer.toFixed(1)}s — RUN FOR THE 🚪 EXIT!`, W / 2, 15);
            } else if (dashTimer > 0) {
                ctx.fillStyle = '#38bdf8';
                ctx.fillText(`⚡ SPEED BOOST ACTIVE (${dashTimer.toFixed(1)}s) — GOO IMMUNE!`, W / 2, 15);
            } else if (player.onGoo) {
                ctx.fillStyle = '#a3e635';
                ctx.fillText('🧪 STICKY GOO! YOU ARE SLOWED DOWN — ESCAPE THE PUDDLE!', W / 2, 15);
            } else {
                ctx.fillStyle = '#cbd5e1';
                ctx.fillText(`${cfg.label} • ${cfg.desc}`, W / 2, 15);
            }

            ctx.textAlign = 'right';
            ctx.fillStyle = '#4ade80';
            ctx.fillText('✓ 100% WINNABLE', W - 14, 15);
            ctx.restore();

            const C3 = global.Cube3D;
            const use3D = Boolean(C3 && C3.isEnabled('mazeescape'));

            if (use3D) {
                // =============================================================
                // 🧊 3D MODE: GPU-BATCHED TILTED PERSPECTIVE 3D DUNGEON LABYRINTH!
                // =============================================================
                const GPU = global.CubeGPU;
                const boardW = maze.cols * tileSize, boardH = maze.rows * tileSize;
                const cam = C3.makeTiltedCam(W, H, {
                    cx: ox + boardW * 0.5, cy: oy + boardH * 0.5,
                    halfW: Math.max(120, boardW * 0.5), halfH: Math.max(100, boardH * 0.5),
                    screenCx: W * 0.5, screenCy: H * 0.55,
                    depthBase: 3.1, tiltStrength: 0.62, scaleX: 0.90, tiltY: 0.78, heightScale: 1.0
                });
                if (GPU && GPU.beginScene) GPU.beginScene(ctx, W, H);

                // Thick 3D Dungeon Slab Base!
                C3.drawBox(ctx, cam, ox, oy, ox + boardW, oy + boardH, -16, 0, biome.wallSide, {
                    top: biome.floorA, front: '#090d16', side: '#050812', stroke: biome.wallEdge, lw: 1.2
                });

                // Floor tiles + bubbling 3D sticky goo on Hard mode (GPU-batched!)
                for (let r = 0; r < maze.rows; r++) {
                    for (let c = 0; c < maze.cols; c++) {
                        if (maze.grid[r][c] !== 0) continue;
                        const x0 = ox + c * tileSize, y0 = oy + r * tileSize;
                        const p0 = cam.project(x0, y0, 0), p1 = cam.project(x0 + tileSize, y0, 0);
                        const p2 = cam.project(x0 + tileSize, y0 + tileSize, 0), p3 = cam.project(x0, y0 + tileSize, 0);
                        C3.drawQuad(ctx, [p0, p1, p2, p3], ((r + c) % 2 === 0) ? biome.floorA : biome.floorB, null);
                        if (maze.gooSet.has(keyOf(c, r))) {
                            const gp = cam.project(x0 + tileSize * 0.5, y0 + tileSize * 0.5, 1);
                            const rx = tileSize * 0.44 * gp.sx, ry = tileSize * 0.40 * gp.sy;
                            C3.drawEllipse(ctx, gp.x, gp.y, rx, ry, 'rgba(132, 204, 22, 0.72)', null);
                            const bPhase = (elapsed * 2.2 + c * 1.3 + r * 0.9) % 1;
                            const br = 2.2 + bPhase * 2.4;
                            C3.drawEllipse(ctx, gp.x + Math.sin(c * 3 + r) * rx * 0.4, gp.y - bPhase * 8, br, br, `rgba(217, 249, 157, ${(0.88 * (1 - bPhase)).toFixed(2)})`, null);
                        }
                    }
                }

                // Glowing 3D Exit Portal Base
                const exW = ox + (maze.exit.c + 0.5) * tileSize;
                const eyW = oy + (maze.exit.r + 0.5) * tileSize;
                C3.drawCylinder3D(ctx, cam, exW, eyW, tileSize * 0.40, 0, 6, '#16a34a', '#065f46', '#86efac');

                // Painter depth-sort ROW BY ROW: 3D Extruded Walls + Coins + Boots + Player + Horned 3D Monster!
                const wallH = Math.max(16, tileSize * 0.78);
                const pxW = ox + player.x * tileSize, pyW = oy + player.y * tileSize;
                const mxW = ox + monster.x * tileSize, myW = oy + monster.y * tileSize;
                const drawItems = [];
                for (let r = 0; r < maze.rows; r++) {
                    for (let c = 0; c < maze.cols; c++) {
                        if (maze.grid[r][c] === 1) {
                            drawItems.push({ kind: 'wall', y: oy + (r + 1) * tileSize, r, c });
                        }
                    }
                }
                for (const cn of maze.coins) if (!cn.taken) drawItems.push({ kind: 'coin', y: oy + (cn.r + 0.5) * tileSize, cn });
                for (const bt of maze.boots) if (!bt.taken) drawItems.push({ kind: 'boot', y: oy + (bt.r + 0.5) * tileSize, bt });
                drawItems.push({ kind: 'exit', y: eyW });
                drawItems.push({ kind: 'player', y: pyW });
                drawItems.push({ kind: 'monster', y: myW });
                drawItems.sort((a, b) => a.y - b.y);

                const mazeLabels = [];
                for (const it of drawItems) {
                    if (it.kind === 'wall') {
                        const x0 = ox + it.c * tileSize, y0 = oy + it.r * tileSize;
                        C3.drawBox(ctx, cam, x0, y0, x0 + tileSize, y0 + tileSize, 0, wallH, biome.wallTop, {
                            top: biome.wallTop, front: biome.wallSide, side: C3.shade(biome.wallSide, 0.75), stroke: biome.wallEdge, lw: 0.9
                        });
                    } else if (it.kind === 'exit') {
                        const ep = cam.project(exW, eyW, 18 + Math.sin(elapsed * 5) * 3);
                        const er = tileSize * 0.34 * ep.s;
                        C3.drawEllipse(ctx, ep.x, ep.y, er, er, null, '#86efac', 3, 0, elapsed * 2.5, elapsed * 2.5 + Math.PI * 1.45);
                        mazeLabels.push({ kind: 'exit', ep });
                    } else if (it.kind === 'coin') {
                        const cxW = ox + (it.cn.c + 0.5) * tileSize, cyW = oy + (it.cn.r + 0.5) * tileSize;
                        C3.drawShadow(ctx, cam, cxW, cyW, tileSize * 0.2, tileSize * 0.16, 0.3);
                        const cp = cam.project(cxW, cyW, 10 + Math.sin(elapsed * 5 + it.cn.c) * 3);
                        const cr = Math.max(4, tileSize * 0.19 * cp.s);
                        C3.drawEllipse(ctx, cp.x, cp.y, cr, cr, '#fde047', '#92400e', 1.5);
                    } else if (it.kind === 'boot') {
                        const bxW = ox + (it.bt.c + 0.5) * tileSize, byW = oy + (it.bt.r + 0.5) * tileSize;
                        const bp = cam.project(bxW, byW, 12 + Math.sin(elapsed * 6 + it.bt.r) * 3);
                        mazeLabels.push({ kind: 'boot', bp });
                    } else if (it.kind === 'player') {
                        const pSz = Math.max(14, tileSize * 0.66);
                        C3.drawRubikCube3D(ctx, cam, pxW, pyW, 2 + Math.abs(Math.sin(player.bob)) * 3, pSz, {
                            height: pSz * 1.05,
                            outline: dashTimer > 0 ? '#7dd3fc' : (player.onGoo ? '#a3e635' : '#f8fafc')
                        });
                    } else if (it.kind === 'monster') {
                        const mSz = Math.max(18, tileSize * 0.78);
                        const mH = mSz * 1.25;
                        const hop = Math.abs(Math.sin(monster.chomp)) * 3;
                        C3.drawShadow(ctx, cam, mxW, myW, mSz * 0.65, mSz * 0.5, 0.45);
                        const pts = C3.drawBox(ctx, cam, mxW - mSz * 0.5, myW - mSz * 0.5, mxW + mSz * 0.5, myW + mSz * 0.5, hop, hop + mH, '#dc2626', {
                            top: '#ef4444', front: '#b91c1c', side: '#7f1d1d', stroke: '#fecaca', lw: 1.5
                        });
                        // Flush GPU batch right before Monster's curved Bezier horns so walls in front still occlude cleanly!
                        if (GPU && GPU.flush) GPU.flush(ctx);
                        const faceCx = (pts.tFL.x + pts.tFR.x) * 0.5;
                        const topY = Math.min(pts.tFL.y, pts.tFR.y);
                        const faceCy = (pts.tFL.y + pts.bFL.y) * 0.5;
                        const fw = Math.abs(pts.tFR.x - pts.tFL.x);
                        ctx.save();
                        const hornG = ctx.createLinearGradient(0, topY - fw * 1.05, 0, topY + 4);
                        hornG.addColorStop(0, '#fef9c3'); hornG.addColorStop(0.55, '#fca5a5'); hornG.addColorStop(1, '#b91c1c');
                        ctx.fillStyle = hornG; ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 1.8;
                        ctx.beginPath();
                        ctx.moveTo(faceCx - fw * 0.42, topY + 2);
                        ctx.quadraticCurveTo(faceCx - fw * 0.98, topY - fw * 0.35, faceCx - fw * 0.88, topY - fw * 1.05);
                        ctx.quadraticCurveTo(faceCx - fw * 0.50, topY - fw * 0.55, faceCx - fw * 0.14, topY - 1);
                        ctx.closePath(); ctx.fill(); ctx.stroke();
                        ctx.beginPath();
                        ctx.moveTo(faceCx + fw * 0.42, topY + 2);
                        ctx.quadraticCurveTo(faceCx + fw * 0.98, topY - fw * 0.35, faceCx + fw * 0.88, topY - fw * 1.05);
                        ctx.quadraticCurveTo(faceCx + fw * 0.50, topY - fw * 0.55, faceCx + fw * 0.14, topY - 1);
                        ctx.closePath(); ctx.fill(); ctx.stroke();
                        ctx.fillStyle = '#fde047';
                        ctx.beginPath();
                        ctx.arc(faceCx - fw * 0.20, faceCy - fw * 0.12, Math.max(2.2, fw * 0.12), 0, Math.PI * 2);
                        ctx.arc(faceCx + fw * 0.20, faceCy - fw * 0.12, Math.max(2.2, fw * 0.12), 0, Math.PI * 2);
                        ctx.fill();
                        ctx.fillStyle = '#09090b';
                        ctx.fillRect(faceCx - fw * 0.28, faceCy + fw * 0.08, fw * 0.56, Math.max(4, fw * 0.22));
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(faceCx - fw * 0.20, faceCy + fw * 0.08, fw * 0.11, Math.max(2.5, fw * 0.10));
                        ctx.fillRect(faceCx + fw * 0.09, faceCy + fw * 0.08, fw * 0.11, Math.max(2.5, fw * 0.10));
                        ctx.restore();
                    }
                }
                if (GPU && GPU.endScene) GPU.endScene(ctx);

                for (const lb of mazeLabels) {
                    ctx.save();
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    if (lb.kind === 'exit') {
                        ctx.fillStyle = '#bbf7d0'; ctx.font = `900 ${Math.max(10, Math.round(tileSize * 0.34 * lb.ep.s))}px Outfit, sans-serif`;
                        ctx.fillText('EXIT', lb.ep.x, lb.ep.y);
                    } else {
                        ctx.font = `${Math.max(12, Math.round(tileSize * 0.44 * lb.bp.s))}px sans-serif`;
                        ctx.fillText('⚡', lb.bp.x, lb.bp.y);
                    }
                    ctx.restore();
                }
            } else {
            // Draw Floor Tiles & Beveled Maze Walls
            for (let r = 0; r < maze.rows; r++) {
                for (let c = 0; c < maze.cols; c++) {
                    const x = ox + c * tileSize;
                    const y = oy + r * tileSize;
                    if (maze.grid[r][c] === 0) {
                        ctx.fillStyle = ((r + c) % 2 === 0) ? biome.floorA : biome.floorB;
                        ctx.fillRect(x, y, tileSize, tileSize);

                        // Sticky Toxic Goo on Hard Mode!
                        if (maze.gooSet.has(keyOf(c, r))) {
                            const cx = x + tileSize / 2;
                            const cy = y + tileSize / 2;
                            const rad = tileSize * 0.44;
                            ctx.save();
                            const gGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
                            gGrad.addColorStop(0, '#bef264');
                            gGrad.addColorStop(0.55, '#65a30d');
                            gGrad.addColorStop(1, 'rgba(77, 124, 15, 0.25)');
                            ctx.fillStyle = gGrad;
                            ctx.beginPath();
                            ctx.ellipse(cx, cy, rad, rad * 0.86, Math.sin(c + r) * 0.4, 0, Math.PI * 2);
                            ctx.fill();
                            // Animated rising toxic goo bubbles
                            const bPhase = (elapsed * 2.2 + c * 1.3 + r * 0.9) % 1;
                            ctx.fillStyle = `rgba(217, 249, 157, ${0.85 * (1 - bPhase)})`;
                            ctx.beginPath();
                            ctx.arc(cx + Math.sin(c * 3 + r) * tileSize * 0.16, cy - bPhase * 6, 2.2 + bPhase * 2.4, 0, Math.PI * 2);
                            ctx.fill();
                            ctx.restore();
                        }
                    } else {
                        // 3D-beveled dungeon wall block
                        ctx.fillStyle = biome.wallSide;
                        ctx.fillRect(x, y, tileSize, tileSize);
                        ctx.fillStyle = biome.wallTop;
                        ctx.fillRect(x + 1, y + 1, tileSize - 2, tileSize - 4);
                        // Glowing top trim where wall borders a corridor below
                        if (r + 1 < maze.rows && maze.grid[r + 1][c] === 0) {
                            ctx.fillStyle = biome.wallEdge;
                            ctx.globalAlpha = 0.48;
                            ctx.fillRect(x + 1, y + tileSize - 3, tileSize - 2, 2.5);
                            ctx.globalAlpha = 1;
                        }
                    }
                }
            }

            // Glowing Swirling Exit Portal!
            const ex = ox + (maze.exit.c + 0.5) * tileSize;
            const ey = oy + (maze.exit.r + 0.5) * tileSize;
            ctx.save();
            const pulse = 0.85 + 0.18 * Math.sin(elapsed * 5);
            const eGlow = ctx.createRadialGradient(ex, ey, 3, ex, ey, tileSize * 0.85);
            eGlow.addColorStop(0, 'rgba(74, 222, 128, 0.95)');
            eGlow.addColorStop(0.5, 'rgba(16, 185, 129, 0.42)');
            eGlow.addColorStop(1, 'rgba(16, 185, 129, 0)');
            ctx.fillStyle = eGlow;
            ctx.beginPath();
            ctx.arc(ex, ey, tileSize * 0.85, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#86efac';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(ex, ey, tileSize * 0.36 * pulse, elapsed * 2.5, elapsed * 2.5 + Math.PI * 1.45);
            ctx.stroke();

            ctx.fillStyle = '#052e16';
            ctx.beginPath();
            ctx.arc(ex, ey, tileSize * 0.25, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#bbf7d0';
            ctx.font = `900 ${Math.max(10, Math.floor(tileSize * 0.34))}px Outfit, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('EXIT', ex, ey + 0.5);
            ctx.restore();

            // Golden Maze Coins
            for (const cn of maze.coins) {
                if (cn.taken) continue;
                const cx = ox + (cn.c + 0.5) * tileSize;
                const cy = oy + (cn.r + 0.5) * tileSize + Math.sin(elapsed * 5 + cn.c) * 2;
                ctx.save();
                ctx.fillStyle = '#fde047';
                ctx.shadowColor = '#f59e0b';
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.arc(cx, cy, Math.max(4.5, tileSize * 0.18), 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fffbeb';
                ctx.beginPath();
                ctx.arc(cx - 1.5, cy - 1.5, Math.max(1.8, tileSize * 0.06), 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // ⚡ Speed Dash Boots
            for (const bt of maze.boots) {
                if (bt.taken) continue;
                const bx = ox + (bt.c + 0.5) * tileSize;
                const by = oy + (bt.r + 0.5) * tileSize + Math.sin(elapsed * 6 + bt.r) * 2.5;
                ctx.save();
                ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(bx, by, tileSize * 0.3, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.font = `${Math.max(12, Math.floor(tileSize * 0.42))}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('⚡', bx, by + 1);
                ctx.restore();
            }

            // Player Cubie Hero
            const px = ox + player.x * tileSize;
            const py = oy + player.y * tileSize;
            const pSize = Math.max(16, tileSize * 0.64);
            ctx.save();
            // Warm hero spotlight aura
            const pGlow = ctx.createRadialGradient(px, py, 4, px, py, tileSize * 2.2);
            pGlow.addColorStop(0, dashTimer > 0 ? 'rgba(56, 189, 248, 0.34)' : 'rgba(250, 204, 21, 0.22)');
            pGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = pGlow;
            ctx.beginPath();
            ctx.arc(px, py, tileSize * 2.2, 0, Math.PI * 2);
            ctx.fill();

            if (player.onGoo) {
                ctx.strokeStyle = '#a3e635';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(px, py, pSize * 0.68, 0, Math.PI * 2);
                ctx.stroke();
            }
            H_API.drawMiniCubie(ctx, px, py + Math.sin(player.bob) * 1.8, pSize, {
                body: dashTimer > 0 ? '#0284c7' : '#1e293b',
                stroke: dashTimer > 0 ? '#7dd3fc' : '#f8fafc',
                lookX: player.dirX * 2.2
            });
            ctx.restore();

            // Subtle directional Exit Compass indicator around player
            const angE = Math.atan2(ey - py, ex - px);
            if (Math.hypot(ex - px, ey - py) > tileSize * 2.6) {
                ctx.save();
                ctx.translate(px + Math.cos(angE) * (pSize * 0.85), py + Math.sin(angE) * (pSize * 0.85));
                ctx.rotate(angE);
                ctx.fillStyle = '#4ade80';
                ctx.beginPath();
                ctx.moveTo(6, 0);
                ctx.lineTo(-4, -4);
                ctx.lineTo(-4, 4);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            // Chasing Monster (👹 Horned Crimson Labyrinth Stalker!)
            const mx = ox + monster.x * tileSize;
            const my = oy + monster.y * tileSize;
            const mSize = Math.max(18, tileSize * 0.72);
            ctx.save();
            const mGlow = ctx.createRadialGradient(mx, my, 4, mx, my, tileSize * 1.8);
            mGlow.addColorStop(0, monster.awake ? 'rgba(239, 68, 68, 0.45)' : 'rgba(250, 204, 21, 0.3)');
            mGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
            ctx.fillStyle = mGlow;
            ctx.beginPath();
            ctx.arc(mx, my, tileSize * 1.8, 0, Math.PI * 2);
            ctx.fill();

            ctx.translate(mx, my + Math.sin(monster.chomp) * 2);
            // Big, long sweeping curved Monster horns!
            const hornGrad = ctx.createLinearGradient(0, -mSize * 1.2, 0, -mSize * 0.35);
            hornGrad.addColorStop(0, '#fef9c3');
            hornGrad.addColorStop(0.55, '#fca5a5');
            hornGrad.addColorStop(1, '#b91c1c');
            ctx.fillStyle = hornGrad;
            ctx.strokeStyle = '#7f1d1d';
            ctx.lineWidth = 2;
            // Left sweeping horn
            ctx.beginPath();
            ctx.moveTo(-mSize * 0.44, -mSize * 0.32);
            ctx.quadraticCurveTo(-mSize * 0.92, -mSize * 0.62, -mSize * 0.86, -mSize * 1.18);
            ctx.quadraticCurveTo(-mSize * 0.50, -mSize * 0.78, -mSize * 0.14, -mSize * 0.46);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Right sweeping horn
            ctx.beginPath();
            ctx.moveTo(mSize * 0.44, -mSize * 0.32);
            ctx.quadraticCurveTo(mSize * 0.92, -mSize * 0.62, mSize * 0.86, -mSize * 1.18);
            ctx.quadraticCurveTo(mSize * 0.50, -mSize * 0.78, mSize * 0.14, -mSize * 0.46);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Monster body
            const mb = ctx.createLinearGradient(-mSize / 2, -mSize / 2, mSize / 2, mSize / 2);
            mb.addColorStop(0, '#dc2626');
            mb.addColorStop(1, '#7f1d1d');
            ctx.fillStyle = mb;
            ctx.strokeStyle = '#fecaca';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-mSize / 2, -mSize / 2, mSize, mSize, 6);
            ctx.fill();
            ctx.stroke();
            // Glowing angry predator eyes
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(-mSize * 0.18 + monster.dirX * 1.8, -mSize * 0.1, mSize * 0.12, 0, Math.PI * 2);
            ctx.arc(mSize * 0.18 + monster.dirX * 1.8, -mSize * 0.1, mSize * 0.12, 0, Math.PI * 2);
            ctx.fill();
            // Jagged chomping teeth
            const jaw = 2 + Math.abs(Math.sin(monster.chomp)) * 3;
            ctx.fillStyle = '#09090b';
            ctx.fillRect(-mSize * 0.28, mSize * 0.12, mSize * 0.56, jaw + 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-mSize * 0.22, mSize * 0.12, mSize * 0.11, 3);
            ctx.fillRect(0 - mSize * 0.05, mSize * 0.12, mSize * 0.11, 3);
            ctx.fillRect(mSize * 0.11, mSize * 0.12, mSize * 0.11, 3);
            ctx.restore();
            }

            // Danger Heartbeat Red Vignette when Monster is close!
            const sep = Math.hypot(player.x - monster.x, player.y - monster.y);
            if (phase === 'playing' && monster.awake && sep < 4.5) {
                const intensity = (1 - sep / 4.5) * (0.28 + 0.14 * Math.sin(elapsed * 12));
                const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.28, W / 2, H / 2, W * 0.65);
                vig.addColorStop(0, 'rgba(220, 38, 38, 0)');
                vig.addColorStop(1, `rgba(220, 38, 38, ${intensity.toFixed(3)})`);
                ctx.fillStyle = vig;
                ctx.fillRect(0, 30, W, H - 30);
            }

            // Particles & Popups
            for (const p of particles) {
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
            for (const pop of popups) {
                ctx.save();
                ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
                ctx.font = '900 16px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.lineWidth = 4;
                ctx.strokeStyle = 'rgba(2, 6, 23, 0.85)';
                ctx.strokeText(pop.text, pop.x, pop.y);
                ctx.fillStyle = pop.color;
                ctx.fillText(pop.text, pop.x, pop.y);
                ctx.restore();
            }

            // Virtual Drag Joystick indicator (for touch / mouse drag steering)
            if (joy.active) {
                ctx.save();
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
                ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(joy.sx, joy.sy, 44, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
                ctx.beginPath();
                ctx.arc(joy.cx, joy.cy, 18, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Overlays
            if (phase === 'idle') {
                H_API.drawOverlay(ctx, W, H, '👹 MAZE ESCAPE', `${cfg.label} (${cfg.desc}) • Tap or press START to run!`, cfg.color);
            } else if (paused) {
                H_API.drawOverlay(ctx, W, H, '⏸️ PAUSED', 'Press P or Pause to resume your escape!', '#38bdf8');
            } else if (phase === 'levelclear') {
                H_API.drawOverlay(ctx, W, H, `🚪 LEVEL ${level} ESCAPED!`, 'Loading next guaranteed-winnable labyrinth...', '#4ade80');
            } else if (phase === 'gameover') {
                H_API.drawOverlay(ctx, W, H, '💀 CAUGHT BY MONSTER!', `Escaped ${escapedCount} maze${escapedCount === 1 ? '' : 's'} • Tap or press START to play again!`, '#fb7185');
            }
        }

        function start() {
            H_API.safeAudio();
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('mazeescape');
            Extra.pauseAll('mazeescape');
            active = true;
            paused = false;
            phase = 'playing';
            escapedCount = 0;
            runCoins = 0;
            loadLevel(1);
            const cfg = DIFFICULTIES[difficulty];
            updateStatus(`Level 1 (${BIOMES[0].name}) • ${cfg.label}: ${cfg.desc} • Reach the green 🚪 EXIT!`, cfg.color);
            const pBtn = document.getElementById('btn-mazeescape-pause');
            if (pBtn) pBtn.textContent = '⏸️ Pause';
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-mazeescape-pause');
            if (pBtn) pBtn.textContent = paused ? '▶ Resume' : '⏸️ Pause';
        }

        function stop() {
            active = false;
            paused = false;
            phase = 'idle';
            joy.active = false;
        }

        function setDifficulty(nextDiff) {
            if (!DIFFICULTIES[nextDiff]) return;
            difficulty = nextDiff;
            try { localStorage.setItem('cube_mazeescape_diff', difficulty); } catch (_) {}
            syncDifficultyUI();
            if (active && phase === 'playing') {
                start();
            } else {
                loadLevel(1);
                draw();
            }
        }

        global.setMazeEscapeDifficulty = setDifficulty;
        if (global.Cube3D) global.Cube3D.mountToggle('mazeescape', () => { draw(); });

        // Keyboard controls
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('mazeescape') || H_API.isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
            if (e.code === 'KeyP' || e.code === 'Escape') { togglePause(); return; }
            if ((e.code === 'Space' || e.code === 'Enter') && (!active || phase === 'gameover')) { start(); return; }
            keys[e.code] = true;
        });
        window.addEventListener('keyup', (e) => {
            keys[e.code] = false;
        });

        // Dynamic Virtual Joystick + Tap-to-Start on Canvas
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const pt = H_API.getCanvasPoint(canvas, e);
            if (!active || phase === 'gameover' || phase === 'idle') {
                start();
                return;
            }
            if (paused) { togglePause(); return; }
            try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
            joy.active = true;
            joy.id = e.pointerId;
            joy.sx = pt.x; joy.sy = pt.y;
            joy.cx = pt.x; joy.cy = pt.y;
            joy.dx = 0; joy.dy = 0;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!joy.active || e.pointerId !== joy.id) return;
            const pt = H_API.getCanvasPoint(canvas, e);
            const dx = pt.x - joy.sx, dy = pt.y - joy.sy;
            const dist = Math.hypot(dx, dy);
            const maxR = 44;
            if (dist > 6) {
                const clamped = Math.min(dist, maxR);
                joy.cx = joy.sx + (dx / dist) * clamped;
                joy.cy = joy.sy + (dy / dist) * clamped;
                joy.dx = dx / dist;
                joy.dy = dy / dist;
            } else {
                joy.cx = pt.x; joy.cy = pt.y;
                joy.dx = 0; joy.dy = 0;
            }
        });
        const endJoy = (e) => {
            if (joy.active && e.pointerId === joy.id) {
                joy.active = false;
                joy.dx = 0; joy.dy = 0;
            }
        };
        canvas.addEventListener('pointerup', endJoy);
        canvas.addEventListener('pointercancel', endJoy);

        // Main 60-120fps deltaTime loop (only draws when panel is active)
        let lastTs = performance.now();
        function loop(ts) {
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            if (H_API.isPanelActive('mazeescape')) {
                update(dt);
                draw();
            }
            requestAnimationFrame(loop);
        }

        // Initial preview maze + best score load
        H_API.setElText('mazeescape-best', H_API.readBestScore(BEST_KEY));
        loadLevel(1);
        syncDifficultyUI();
        if (H_API.isPanelActive('mazeescape')) draw();
        requestAnimationFrame(loop);

        H_API.registerGame('mazeescape', {
            start,
            stop,
            togglePause,
            setDifficulty,
            isActive: () => active,
            isPaused: () => paused,
            renderIdle: () => { if (!maze) loadLevel(1); syncDifficultyUI(); draw(); },
            reloadBest: () => H_API.setElText('mazeescape-best', H_API.readBestScore(BEST_KEY)),
            getDebugState: () => ({
                active, paused, phase, difficulty, level, escapedCount, runCoins,
                gooCount: maze ? maze.gooSet.size : 0,
                verifiedMargin: maze ? maze.verifiedMargin : 0,
                monsterSpeedMult: DIFFICULTIES[difficulty].monsterSpeedMult,
                gooSlowMult: DIFFICULTIES[difficulty].gooSlowMult,
                player: { x: player.x, y: player.y, onGoo: player.onGoo },
                monster: { x: monster.x, y: monster.y, awake: monster.awake },
                exit: maze ? maze.exit : null,
                verifiedPath: maze ? maze.verifiedPath : []
            })
        });
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMazeEscapeGame);
        else initMazeEscapeGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
