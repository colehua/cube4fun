// =========================================================================
// 🎮 AGENT COLE'S CUBE ARCADE — CATALOG ENGINES, PART A
// orbit_shooter  grid_puzzle  brain_reflex  sword_arena  timing_vault
// =========================================================================
(function (global) {
    'use strict';

    const E = global.MEGA_200_ENGINES || (global.MEGA_200_ENGINES = Object.create(null));
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
    const rand = (a, b) => a + Math.random() * (b - a);
    const rint = (a, b) => Math.floor(rand(a, b + 1));

    // =========================================================================
    // ORBIT_SHOOTER (8 distinct space/arena shooters)
    // =========================================================================
    E.orbit_shooter = {
        init(S) {
            const c = S.game.cfg;
            S.p = { x: S.W / 2, y: S.H / 2, a: -Math.PI / 2, hp: c.heavy ? 6 : 4, maxHp: c.heavy ? 6 : 4, cd: 0, charge: 0, dashCd: 0, drones: c.drones ? 2 : 0 };
            S.bullets = []; S.ebullets = []; S.enemies = []; S.pods = [];
            S.wave = 1; S.spawnT = 0.6; S.combo = 0; S.aimX = S.W / 2; S.aimY = 80;
            S.setStats('1', String(S.p.hp));
        },
        fire(S, mult = 1) {
            const c = S.game.cfg, p = S.p;
            const ang = Math.atan2(S.aimY - p.y, S.aimX - p.x);
            const spd = c.pierce ? 660 : 520;
            const mk = (a, dmg, r) => S.bullets.push({ x: p.x + Math.cos(a) * 18, y: p.y + Math.sin(a) * 18, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, dmg, r, pierce: !!c.pierce, bounce: c.ricochet ? 3 : 0, homing: !!c.homing, life: 2.2 });
            if (c.twinShot) { mk(ang - 0.1, 1, 5); mk(ang + 0.1, 1, 5); }
            else mk(ang, mult, c.pierce ? 7 : 5);
            S.sfx('shoot');
        },
        update(dt, S) {
            const c = S.game.cfg, p = S.p, W = S.W, H = S.H;
            if (!c.stationary) {
                let dx = (S.keys.KeyD || S.keys.ArrowRight ? 1 : 0) - (S.keys.KeyA || S.keys.ArrowLeft ? 1 : 0);
                let dy = (S.keys.KeyS || S.keys.ArrowDown ? 1 : 0) - (S.keys.KeyW || S.keys.ArrowUp ? 1 : 0);
                if (S.ptr.down && !dx && !dy) {
                    const dd = dist(p.x, p.y, S.ptr.x, S.ptr.y);
                    if (dd > 18) { dx = (S.ptr.x - p.x) / dd; dy = (S.ptr.y - p.y) / dd; }
                }
                const l = Math.hypot(dx, dy);
                const spd = c.speed || 240;
                if (l > 0.01) { p.x += (dx / l) * spd * dt; p.y += (dy / l) * spd * dt; }
                if (c.gravityWell) {
                    const gx = W / 2 - p.x, gy = H / 2 - p.y, gd = Math.max(40, Math.hypot(gx, gy));
                    p.x += (gx / gd) * 42 * dt; p.y += (gy / gd) * 42 * dt;
                }
                p.x = clamp(p.x, 22, W - 22); p.y = clamp(p.y, 22, H - 22);
            }
            if (S.ptr.moved) { S.aimX = S.ptr.x; S.aimY = S.ptr.y; }
            else if (S.enemies.length) {
                let best = S.enemies[0], bd = 1e9;
                for (const e of S.enemies) { const d = dist(p.x, p.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
                S.aimX = best.x; S.aimY = best.y;
            }
            p.a = Math.atan2(S.aimY - p.y, S.aimX - p.x);
            p.cd -= dt;
            if (c.pierce) {
                if (S.ptr.down || S.keys.Space) p.charge = Math.min(1.5, p.charge + dt * 1.4);
                else if (p.charge > 0.25) { this.fire(S, 1 + Math.floor(p.charge * 2)); p.charge = 0; p.cd = 0.2; }
                else if (p.cd <= 0 && S.enemies.length) { this.fire(S, 1); p.cd = c.fireRate || 0.35; }
            } else if (p.cd <= 0) {
                this.fire(S, 1);
                p.cd = c.fireRate || 0.18;
            }
            // Orbiting gun drones
            if (c.drones && p.drones > 0) {
                if (Math.random() < dt * p.drones * 1.6 && S.enemies.length) {
                    const idx = rint(0, p.drones - 1);
                    const da = S.elapsed * 2.8 + (idx / p.drones) * Math.PI * 2;
                    const dx = p.x + Math.cos(da) * 44, dy = p.y + Math.sin(da) * 44;
                    const t = S.enemies[0], a = Math.atan2(t.y - dy, t.x - dx);
                    S.bullets.push({ x: dx, y: dy, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, dmg: 1, r: 4, life: 1.5 });
                }
            }
            // Spawn enemies
            S.spawnT -= dt;
            if (S.spawnT <= 0) {
                const side = rint(0, 3);
                const ex = side === 0 ? -20 : side === 1 ? W + 20 : rand(20, W - 20);
                const ey = side === 2 ? -20 : side === 3 ? H + 20 : rand(20, H - 20);
                const big = c.splitRock || (S.wave >= 2 && Math.random() < 0.25);
                S.enemies.push({ x: ex, y: ey, r: big ? 24 : 15, hp: big ? 3 + Math.floor(S.wave / 2) : 1 + Math.floor(S.wave / 3), spd: rand(55, 95) + S.wave * 7, shootT: rand(1.1, 2.2), big, a: rand(0, 6.28) });
                S.spawnT = Math.max(0.32, 1.35 - S.wave * 0.08);
                if (c.drones && S.pods.length < 2 && Math.random() < 0.28) {
                    S.pods.push({ x: rand(60, W - 60), y: rand(60, H - 60), life: 9 });
                }
            }
            for (let i = S.pods.length - 1; i >= 0; i--) {
                S.pods[i].life -= dt;
                if (dist(p.x, p.y, S.pods[i].x, S.pods[i].y) < 30) {
                    p.drones = Math.min(8, p.drones + 1);
                    S.addScore(15, '+1 DRONE!'); S.sfx('power'); S.pods.splice(i, 1);
                } else if (S.pods[i].life <= 0) S.pods.splice(i, 1);
            }
            for (let i = S.bullets.length - 1; i >= 0; i--) {
                const b = S.bullets[i]; b.life -= dt;
                if (b.homing && S.enemies.length) {
                    const t = S.enemies[0], ta = Math.atan2(t.y - b.y, t.x - b.x);
                    b.vx += Math.cos(ta) * 900 * dt; b.vy += Math.sin(ta) * 900 * dt;
                    const sp = Math.hypot(b.vx, b.vy); b.vx = (b.vx / sp) * 480; b.vy = (b.vy / sp) * 480;
                }
                if (c.gravityWell) {
                    const gx = W / 2 - b.x, gy = H / 2 - b.y, gd = Math.max(30, Math.hypot(gx, gy));
                    b.vx += (gx / gd) * 260 * dt; b.vy += (gy / gd) * 260 * dt;
                }
                b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.bounce > 0) {
                    if (b.x < 6 || b.x > W - 6) { b.vx *= -1; b.bounce--; }
                    if (b.y < 6 || b.y > H - 6) { b.vy *= -1; b.bounce--; }
                }
                if (b.life <= 0 || b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) { S.bullets.splice(i, 1); continue; }
                for (let j = S.enemies.length - 1; j >= 0; j--) {
                    const e = S.enemies[j];
                    if (dist(b.x, b.y, e.x, e.y) < e.r + b.r) {
                        e.hp -= b.dmg;
                        S.burst(b.x, b.y, S.game.accent, 6);
                        if (!b.pierce) { S.bullets.splice(i, 1); }
                        if (e.hp <= 0) {
                            if (c.splitRock && e.big) {
                                for (let k = 0; k < 2; k++) S.enemies.push({ x: e.x + rand(-12, 12), y: e.y + rand(-12, 12), r: 12, hp: 1, spd: e.spd * 1.25, shootT: 9, big: false, a: rand(0, 6.28) });
                            }
                            S.burst(e.x, e.y, '#fde047', 12);
                            S.combo++; S.addScore(10 + Math.min(20, S.combo), null, e.x, e.y);
                            S.sfx('hit'); S.enemies.splice(j, 1);
                            S.wave = 1 + Math.floor(S.score / 150);
                        }
                        break;
                    }
                }
            }
            for (let i = S.ebullets.length - 1; i >= 0; i--) {
                const b = S.ebullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
                if (b.life <= 0) { S.ebullets.splice(i, 1); continue; }
                if (dist(b.x, b.y, p.x, p.y) < 16) {
                    S.ebullets.splice(i, 1); p.hp--; S.combo = 0; S.sfx('hurt'); S.burst(p.x, p.y, '#ef4444', 12);
                    if (p.hp <= 0) S.gameOver('Shields depleted! Wave ' + S.wave);
                }
            }
            for (let i = S.enemies.length - 1; i >= 0; i--) {
                const e = S.enemies[i];
                const a = Math.atan2(p.y - e.y, p.x - e.x);
                e.x += Math.cos(a) * e.spd * dt; e.y += Math.sin(a) * e.spd * dt; e.a += dt * 2;
                if (c.bulletPatterns) {
                    e.shootT -= dt;
                    if (e.shootT <= 0) {
                        e.shootT = 1.9;
                        for (let k = 0; k < 4; k++) {
                            const ba = a + (k - 1.5) * 0.45;
                            S.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(ba) * 165, vy: Math.sin(ba) * 165, life: 4 });
                        }
                    }
                }
                if (dist(e.x, e.y, p.x, p.y) < e.r + 14) {
                    S.enemies.splice(i, 1); p.hp--; S.combo = 0; S.sfx('hurt'); S.burst(p.x, p.y, '#ef4444', 15);
                    if (p.hp <= 0) S.gameOver('Hull breached on Wave ' + S.wave + '!');
                }
            }
            S.setStats(c.drones ? String(p.drones) : String(S.wave), '❤️'.repeat(Math.max(0, p.hp)));
        },
        render(ctx, S) {
            const c = S.game.cfg, p = S.p, W = S.W, H = S.H;
            if (c.gravityWell) {
                const g = ctx.createRadialGradient(W / 2, H / 2, 6, W / 2, H / 2, 80);
                g.addColorStop(0, '#000'); g.addColorStop(0.45, '#7e22ce88'); g.addColorStop(1, 'transparent');
                ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, 80, 0, Math.PI * 2); ctx.fill();
            }
            for (const pod of S.pods) {
                ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(pod.x, pod.y, 11, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Outfit'; ctx.textAlign = 'center'; ctx.fillText('+D', pod.x, pod.y + 4);
            }
            for (const b of S.bullets) {
                ctx.fillStyle = S.game.accent; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
            }
            for (const b of S.ebullets) {
                ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill();
            }
            for (const e of S.enemies) {
                ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.a);
                ctx.fillStyle = e.big ? '#f97316' : '#ef4444'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                ctx.beginPath();
                for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; const rr = e.r * (k % 2 ? 0.8 : 1); k ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
                ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
            }
            // Orbiting drones
            for (let i = 0; i < p.drones; i++) {
                const da = S.elapsed * 2.8 + (i / p.drones) * Math.PI * 2;
                ctx.fillStyle = '#2dd4bf'; ctx.beginPath(); ctx.arc(p.x + Math.cos(da) * 44, p.y + Math.sin(da) * 44, 6, 0, Math.PI * 2); ctx.fill();
            }
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a);
            const mSk1 = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
            ctx.fillStyle = mSk1 ? mSk1.primary : S.game.accent; ctx.strokeStyle = mSk1 ? mSk1.border : '#ffffff'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-14, -13); ctx.lineTo(-8, 0); ctx.lineTo(-14, 13); ctx.closePath(); ctx.fill(); ctx.stroke();
            if (mSk1 && global.CubeSkin) global.CubeSkin.drawCube2D(ctx, -2, 0, 14, { grid: 2, radius: 2, lineWidth: 1.4 });
            ctx.restore();
            if (c.pierce && p.charge > 0.1) {
                ctx.fillStyle = '#22d3ee'; ctx.fillRect(p.x - 24, p.y + 24, 48 * Math.min(1, p.charge / 1.5), 6);
            }
        }
    };

    // =========================================================================
    // GRID_PUZZLE (8 completely distinct logic & board puzzles!)
    // =========================================================================
    E.grid_puzzle = {
        init(S) {
            const v = S.game.variant;
            S.level = 1; S.moves = 0; S.sel = null;
            this.setupLevel(S, v);
        },
        setupLevel(S, v) {
            const palette = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
            S.palette = palette; S.moves = 0; S.sel = null;
            if (v === 0) { // Lights-Out 5x5 guaranteed solvable!
                S.n = 5; S.grid = Array.from({ length: 5 }, () => new Array(5).fill(0));
                const clicks = 4 + Math.min(10, S.level * 2);
                const flip = (r, c) => { for (const [dr, dc] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) S.grid[nr][nc] ^= 1; } };
                for (let i = 0; i < clicks; i++) flip(rint(0, 4), rint(0, 4));
                if (S.grid.flat().every(x => x === 0)) flip(2, 2);
            } else if (v === 1) { // Prism Flood Fill 8x8 (generous guaranteed-winnable move budget!)
                S.n = 8; S.budget = Math.max(18, 25 - Math.floor(S.level / 2));
                S.grid = Array.from({ length: 8 }, () => Array.from({ length: 8 }, () => rint(0, 5)));
            } else if (v === 2) { // 15-Slide 4x4 guaranteed solvable by legal shuffles
                S.n = 4; S.grid = [[1,2,3,4],[5,6,7,8],[9,10,11,12],[13,14,15,0]];
                let zr = 3, zc = 3;
                for (let i = 0; i < 18 + S.level * 10; i++) {
                    const nbs = [[1,0],[-1,0],[0,1],[0,-1]].map(([dr, dc]) => [zr + dr, zc + dc]).filter(([r, c]) => r >= 0 && r < 4 && c >= 0 && c < 4);
                    const [nr, nc] = nbs[rint(0, nbs.length - 1)];
                    S.grid[zr][zc] = S.grid[nr][nc]; S.grid[nr][nc] = 0; zr = nr; zc = nc;
                }
            } else if (v === 3) { // Gem Match-3 7x7
                S.n = 7; S.movesLeft = 22; S.combo = 0;
                S.grid = Array.from({ length: 7 }, () => Array.from({ length: 7 }, () => rint(0, 5)));
                this.clearMatches(S, false);
            } else if (v === 4) { // 2048 Merge 4x4
                S.n = 4; S.grid = Array.from({ length: 4 }, () => new Array(4).fill(0));
                this.spawn2048(S); this.spawn2048(S);
            } else if (v === 5) { // Laser Mirror Router 6x6 — guaranteed unobstructed 2-mirror solvable beam path!
                S.n = 6; S.grid = Array.from({ length: 6 }, () => new Array(6).fill(0));
                S.laserStart = { r: rint(0, 2), c: 0, dr: 0, dc: 1 };
                const midC = rint(2, 4), midR = rint(3, 5);
                S.grid[S.laserStart.r][midC] = 1; // rotate once to '\' (2) to deflect DOWN
                S.grid[midR][midC] = 1;           // rotate once to '\' (2) to deflect RIGHT
                S.target = { r: midR, c: 5 };
                // Add optional off-path mirrors only (never blocking the clean solution beam!)
                for (let i = 0; i < 3; i++) {
                    const rr = rint(0, 5), cc = rint(1, 4);
                    const onPath = (rr === S.laserStart.r && cc <= midC) || (cc === midC && rr >= S.laserStart.r && rr <= midR) || (rr === midR && cc >= midC);
                    if (!onPath && !S.grid[rr][cc]) S.grid[rr][cc] = rint(1, 2);
                }
            } else if (v === 6) { // Pipe Circuit 5x5 — guaranteed staircase solvable path (0,0)->(4,4)!
                S.n = 5;
                S.grid = Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => {
                    const isCorner = (r === c && r > 0 && r < 4);
                    return { t: isCorner ? 'L' : 'T', rot: rint(0, 3) };
                }));
                S.grid[0][0] = { t: 'T', rot: rint(0, 3) };
                S.grid[4][4] = { t: 'T', rot: rint(0, 3) };
                if (this.checkPipes(S).has('4,4')) S.grid[0][0].rot = (S.grid[0][0].rot + 2) % 4;
            } else { // v === 7 Knight's Tour 6x6
                S.n = 6; S.grid = Array.from({ length: 6 }, () => new Array(6).fill(0));
                S.kr = 0; S.kc = 0; S.grid[0][0] = 1; S.visited = 1;
            }
            S.setStats(String(S.level), '0');
        },
        spawn2048(S) {
            const emp = [];
            for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!S.grid[r][c]) emp.push([r, c]);
            if (emp.length) { const [r, c] = emp[rint(0, emp.length - 1)]; S.grid[r][c] = Math.random() < 0.85 ? 2 : 4; }
        },
        clearMatches(S, award) {
            let found = false;
            const mark = Array.from({ length: 7 }, () => new Array(7).fill(false));
            for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (S.grid[r][c] === S.grid[r][c+1] && S.grid[r][c] === S.grid[r][c+2]) { mark[r][c] = mark[r][c+1] = mark[r][c+2] = true; found = true; }
            for (let c = 0; c < 7; c++) for (let r = 0; r < 5; r++) if (S.grid[r][c] === S.grid[r+1][c] && S.grid[r][c] === S.grid[r+2][c]) { mark[r][c] = mark[r+1][c] = mark[r+2][c] = true; found = true; }
            if (!found) return false;
            let cnt = 0;
            for (let c = 0; c < 7; c++) {
                let wr = 6;
                for (let r = 6; r >= 0; r--) if (!mark[r][c]) S.grid[wr--][c] = S.grid[r][c]; else cnt++;
                while (wr >= 0) S.grid[wr--][c] = rint(0, 5);
            }
            if (award) { S.combo++; S.addScore(cnt * 12 * S.combo, '💎 x' + S.combo); S.sfx('coin'); }
            return true;
        },
        move2048(S, dr, dc) {
            let moved = false;
            const slide = (arr) => {
                const f = arr.filter(x => x); const res = [];
                for (let i = 0; i < f.length; i++) {
                    if (f[i] === f[i+1]) { res.push(f[i] * 2); S.addScore(f[i] * 2); i++; } else res.push(f[i]);
                }
                while (res.length < 4) res.push(0);
                return res;
            };
            for (let i = 0; i < 4; i++) {
                const line = [];
                for (let j = 0; j < 4; j++) line.push(dr === 0 ? S.grid[i][dc < 0 ? j : 3 - j] : S.grid[dr < 0 ? j : 3 - j][i]);
                const out = slide(line);
                for (let j = 0; j < 4; j++) {
                    const r = dr === 0 ? i : (dr < 0 ? j : 3 - j), c = dr === 0 ? (dc < 0 ? j : 3 - j) : i;
                    if (S.grid[r][c] !== out[j]) moved = true;
                    S.grid[r][c] = out[j];
                }
            }
            if (moved) { S.moves++; this.spawn2048(S); S.sfx('place'); }
        },
        pipeDirs(tile) {
            const base = tile.t === 'L' ? [0, 1] : [0, 1, 2]; // 0=N,1=E,2=S,3=W
            return base.map(d => (d + tile.rot) % 4);
        },
        checkPipes(S) {
            const q = [[0, 0]], vis = new Set(['0,0']);
            const D = [[-1, 0], [0, 1], [1, 0], [0, -1]];
            while (q.length) {
                const [r, c] = q.shift();
                const dirs = this.pipeDirs(S.grid[r][c]);
                for (const d of dirs) {
                    const nr = r + D[d][0], nc = c + D[d][1];
                    if (nr < 0 || nr >= 5 || nc < 0 || nc >= 5 || vis.has(nr + ',' + nc)) continue;
                    if (this.pipeDirs(S.grid[nr][nc]).includes((d + 2) % 4)) { vis.add(nr + ',' + nc); q.push([nr, nc]); }
                }
            }
            return vis;
        },
        traceLaser(S) {
            const pts = []; let { r, c, dr, dc } = S.laserStart;
            let hitTarget = false;
            for (let step = 0; step < 30; step++) {
                pts.push([r, c]);
                if (r === S.target.r && c === S.target.c) { hitTarget = true; break; }
                const m = S.grid[r][c];
                if (m === 1) { const t = dr; dr = -dc; dc = -t; } // '/'
                else if (m === 2) { const t = dr; dr = dc; dc = t; } // '\'
                r += dr; c += dc;
                if (r < 0 || r >= 6 || c < 0 || c >= 6) break;
            }
            return { pts, hitTarget };
        },
        onKeyDown(code, key, S) {
            if (S.game.variant === 4) {
                if (code === 'ArrowLeft' || code === 'KeyA') this.move2048(S, 0, -1);
                if (code === 'ArrowRight' || code === 'KeyD') this.move2048(S, 0, 1);
                if (code === 'ArrowUp' || code === 'KeyW') this.move2048(S, -1, 0);
                if (code === 'ArrowDown' || code === 'KeyS') this.move2048(S, 1, 0);
            }
        },
        onPointerDown(x, y, btn, S) {
            const v = S.game.variant, n = S.n;
            const boardSz = Math.min(S.W - 80, S.H - 110);
            const bx = (S.W - boardSz) / 2, by = 36, cell = boardSz / n;
            if (v === 1) { // Flood color swatches at bottom
                const sy = S.H - 52;
                for (let ci = 0; ci < 6; ci++) {
                    const sx = S.W / 2 - 165 + ci * 60;
                    if (Math.abs(x - sx) < 26 && Math.abs(y - sy) < 24) {
                        const oldC = S.grid[0][0]; if (oldC === ci) return;
                        const q = [[0, 0]], seen = new Set(['0,0']);
                        while (q.length) {
                            const [r, c] = q.shift(); S.grid[r][c] = ci;
                            for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                                const nr = r + dr, nc = c + dc;
                                if (nr >= 0 && nr < n && nc >= 0 && nc < n && !seen.has(nr+','+nc) && S.grid[nr][nc] === oldC) { seen.add(nr+','+nc); q.push([nr, nc]); }
                            }
                        }
                        S.budget--; S.moves++; S.sfx('place');
                        if (S.grid.flat().every(val => val === ci)) { S.addScore(100 + S.budget * 10, '🎨 FLOODED!'); S.level++; S.sfx('power'); this.setupLevel(S, v); }
                        else if (S.budget <= 0) S.gameOver('Out of flood moves! Level ' + S.level);
                        return;
                    }
                }
                return;
            }
            if (v === 4) { S.dragStart = { x, y }; return; }
            const c = Math.floor((x - bx) / cell), r = Math.floor((y - by) / cell);
            if (r < 0 || r >= n || c < 0 || c >= n) return;
            if (v === 0) { // Lights-Out
                for (const [dr, dc] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) { const nr = r + dr, nc = c + dc; if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) S.grid[nr][nc] ^= 1; }
                S.moves++; S.sfx('place');
                if (S.grid.flat().every(x => x === 0)) { S.addScore(120, '💡 SOLVED!'); S.level++; S.sfx('power'); this.setupLevel(S, v); }
            } else if (v === 2) { // 15-Slide
                for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    const nr = r + dr, nc = c + dc;
                    if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4 && S.grid[nr][nc] === 0) {
                        S.grid[nr][nc] = S.grid[r][c]; S.grid[r][c] = 0; S.moves++; S.sfx('place');
                        const flat = S.grid.flat();
                        if (flat.slice(0, 15).every((val, i) => val === i + 1)) { S.addScore(200, '🔢 SOLVED!'); S.level++; S.sfx('power'); this.setupLevel(S, v); }
                        break;
                    }
                }
            } else if (v === 3) { // Match-3
                if (!S.sel) { S.sel = { r, c }; S.sfx('hit'); }
                else {
                    if (Math.abs(S.sel.r - r) + Math.abs(S.sel.c - c) === 1) {
                        const tmp = S.grid[r][c]; S.grid[r][c] = S.grid[S.sel.r][S.sel.c]; S.grid[S.sel.r][S.sel.c] = tmp;
                        S.combo = 0;
                        if (this.clearMatches(S, true)) {
                            while (this.clearMatches(S, true)) {}
                            S.movesLeft--;
                            if (S.movesLeft <= 0) S.gameOver('All moves played! Mega Gems!');
                        } else { // swap back
                            S.grid[S.sel.r][S.sel.c] = S.grid[r][c]; S.grid[r][c] = tmp; S.sfx('hurt');
                        }
                    }
                    S.sel = null;
                }
            } else if (v === 5) { // Mirror rotate
                S.grid[r][c] = (S.grid[r][c] + 1) % 3; S.moves++; S.sfx('place');
                if (this.traceLaser(S).hitTarget) { S.addScore(140, '🔦 TARGET HIT!'); S.level++; S.sfx('power'); this.setupLevel(S, v); }
            } else if (v === 6) { // Pipe rotate
                S.grid[r][c].rot = (S.grid[r][c].rot + 1) % 4; S.moves++; S.sfx('place');
                if (this.checkPipes(S).has('4,4')) { S.addScore(150, '⚡ CIRCUIT COMPLETE!'); S.level++; S.sfx('power'); this.setupLevel(S, v); }
            } else if (v === 7) { // Knight hop
                const dr = Math.abs(r - S.kr), dc = Math.abs(c - S.kc);
                if (((dr === 2 && dc === 1) || (dr === 1 && dc === 2)) && S.grid[r][c] === 0) {
                    S.kr = r; S.kc = c; S.visited++; S.grid[r][c] = S.visited; S.addScore(15, '♞ +15'); S.sfx('jump');
                    const anyNext = [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]].some(([a, b]) => r+a>=0 && r+a<6 && c+b>=0 && c+b<6 && S.grid[r+a][c+b]===0);
                    if (!anyNext) S.gameOver('Visited ' + S.visited + '/36 squares!');
                }
            }
        },
        onPointerUp(x, y, S) {
            if (S.game.variant === 4 && S.dragStart) {
                const dx = x - S.dragStart.x, dy = y - S.dragStart.y;
                if (Math.hypot(dx, dy) > 22) {
                    if (Math.abs(dx) > Math.abs(dy)) this.move2048(S, 0, dx > 0 ? 1 : -1);
                    else this.move2048(S, dy > 0 ? 1 : -1, 0);
                }
                S.dragStart = null;
            }
        },
        update(dt, S) {
            const v = S.game.variant;
            if (v === 1) S.setStats(String(S.budget), S.grid.flat().filter(x => x === S.grid[0][0]).length + '/64');
            else if (v === 3) S.setStats('x' + S.combo, String(S.movesLeft));
            else if (v === 4) S.setStats(String(Math.max(...S.grid.flat())), String(S.moves));
            else if (v === 7) S.setStats(S.visited + '/36', String(S.visited));
            else S.setStats(String(S.level), String(S.moves));
        },
        render(ctx, S) {
            const v = S.game.variant, n = S.n;
            const boardSz = Math.min(S.W - 80, S.H - 110);
            const bx = (S.W - boardSz) / 2, by = 36, cell = boardSz / n;
            const litPipes = v === 6 ? this.checkPipes(S) : null;
            for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
                const x = bx + c * cell, y = by + r * cell;
                const val = S.grid[r][c];
                ctx.fillStyle = '#1e293b'; ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.lineWidth = 2;
                if (v === 0) ctx.fillStyle = val ? '#facc15' : '#1e293b';
                else if (v === 1 || v === 3) ctx.fillStyle = S.palette[val % 6];
                else if (v === 2) ctx.fillStyle = val ? '#0284c7' : '#0f172a';
                else if (v === 4) ctx.fillStyle = val ? S.palette[Math.floor(Math.log2(val)) % 6] : '#0f172a';
                else if (v === 7) {
                    const isLegal = val === 0 && ((Math.abs(r - S.kr) === 2 && Math.abs(c - S.kc) === 1) || (Math.abs(r - S.kr) === 1 && Math.abs(c - S.kc) === 2));
                    ctx.fillStyle = (r === S.kr && c === S.kc) ? '#4ade80' : (val ? '#334155' : (isLegal ? '#0284c7' : ((r + c) % 2 ? '#1e293b' : '#0f172a')));
                }
                ctx.beginPath(); ctx.roundRect(x + 3, y + 3, cell - 6, cell - 6, 8); ctx.fill(); ctx.stroke();
                if (S.sel && S.sel.r === r && S.sel.c === c) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke(); }
                if (v === 2 || v === 4 || (v === 7 && val)) {
                    if (val) { ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(cell * 0.36) + 'px Outfit'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(v === 7 && r === S.kr && c === S.kc ? '♞' : String(val), x + cell / 2, y + cell / 2); }
                } else if (v === 5) {
                    if (val === 1 || val === 2) {
                        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 5; ctx.beginPath();
                        if (val === 1) { ctx.moveTo(x + 10, y + cell - 10); ctx.lineTo(x + cell - 10, y + 10); }
                        else { ctx.moveTo(x + 10, y + 10); ctx.lineTo(x + cell - 10, y + cell - 10); }
                        ctx.stroke();
                    }
                    if (r === S.target.r && c === S.target.c) { ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, 13, 0, Math.PI * 2); ctx.fill(); }
                } else if (v === 6) {
                    const dirs = this.pipeDirs(val);
                    const lit = litPipes.has(r + ',' + c);
                    ctx.strokeStyle = lit ? '#fb923c' : '#64748b'; ctx.lineWidth = 10; ctx.lineCap = 'round';
                    const cx = x + cell / 2, cy = y + cell / 2;
                    for (const d of dirs) {
                        const dx = d === 1 ? cell / 2 : d === 3 ? -cell / 2 : 0, dy = d === 2 ? cell / 2 : d === 0 ? -cell / 2 : 0;
                        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + dx * 0.85, cy + dy * 0.85); ctx.stroke();
                    }
                    if (r === 0 && c === 0) { ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill(); }
                    if (r === 4 && c === 4) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill(); }
                }
            }
            if (v === 5) {
                const { pts } = this.traceLaser(S);
                ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 4; ctx.beginPath();
                pts.forEach(([r, c], i) => { const px = bx + (c + 0.5) * cell, py = by + (r + 0.5) * cell; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
                ctx.stroke();
            }
            if (v === 1) {
                for (let ci = 0; ci < 6; ci++) {
                    const sx = S.W / 2 - 165 + ci * 60, sy = S.H - 52;
                    ctx.fillStyle = S.palette[ci]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
            }
        }
    };

    // =========================================================================
    // BRAIN_REFLEX (8 completely distinct cognitive/memory/reaction games!)
    // =========================================================================
    E.brain_reflex = {
        init(S) {
            const v = S.game.variant;
            S.round = 1; S.streak = 0; S.timeLeft = S.game.cfg.timeSec || 45;
            S.colors = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899'];
            S.cNames = ['RED', 'ORANGE', 'GREEN', 'BLUE', 'PURPLE', 'PINK'];
            this.nextQ(S, v);
        },
        nextQ(S, v) {
            if (v === 0) { // Simon 6-pad
                if (!S.seq) S.seq = [];
                S.seq.push(rint(0, 5)); S.showIdx = 0; S.showT = 0.45; S.playIdx = 0; S.lit = -1;
            } else if (v === 1) { // Speed Math
                const a = rint(2, 12 + S.round), b = rint(2, 12), op = rint(0, 2);
                const ans = op === 0 ? a + b : (op === 1 ? a - b : a * b);
                const sym = ['+', '-', '×'][op];
                const opts = new Set([ans]); while (opts.size < 4) opts.add(ans + rint(-9, 9) || ans + 1);
                S.q = { text: `${a} ${sym} ${b} = ?`, ans, opts: Array.from(opts).sort(() => Math.random() - 0.5) };
            } else if (v === 2) { // Odd-Cube
                const n = Math.min(7, 3 + Math.floor(S.round / 2));
                const hue = rint(0, 359), diff = Math.max(12, 46 - S.round * 3);
                S.odd = { n, r: rint(0, n - 1), c: rint(0, n - 1), base: `hsl(${hue},72%,48%)`, alt: `hsl(${(hue + diff) % 360},78%,58%)` };
            } else if (v === 3) { // Stroop
                const wordI = rint(0, 5), inkI = rint(0, 5);
                S.stroop = { word: S.cNames[wordI], inkI, inkColor: S.colors[inkI] };
            } else if (v === 4) { // Pattern Flash 4x4
                const cnt = Math.min(9, 3 + S.round);
                const set = new Set(); while (set.size < cnt) set.add(rint(0, 15));
                S.pat = { targets: set, picked: new Set(), showT: 1.5 };
            } else if (v === 5) { // Binary 5-bit
                S.binTarget = rint(1, 31); S.bits = [0, 0, 0, 0, 0];
            } else if (v === 6) { // High-Low
                if (!S.curCard) S.curCard = rint(2, 12);
                S.nextCard = rint(1, 13);
            } else if (v === 7) { // F1 Reaction Lights
                S.f1 = { state: 'wait', lights: 0, timer: 0.55, goDelay: rand(1.1, 3.0), goAt: 0, bestMs: S.f1 ? S.f1.bestMs : 999 };
            }
        },
        answerBtn(S, idx) {
            const v = S.game.variant;
            if (v === 0) {
                if (S.showIdx < S.seq.length) return;
                S.lit = idx; S.litT = 0.25; S.sfx('tone', 260 + idx * 75);
                if (idx === S.seq[S.playIdx]) {
                    S.playIdx++;
                    if (S.playIdx >= S.seq.length) { S.round++; S.streak++; S.addScore(35 * S.round, '🎵 NICE!'); this.nextQ(S, 0); }
                } else S.gameOver('Wrong pad on Round ' + S.round + '!');
            } else if (v === 1) {
                if (S.q.opts[idx] === S.q.ans) { S.streak++; S.round++; S.addScore(20 + S.streak * 5, '✅ +' + (20 + S.streak * 5)); S.sfx('coin'); this.nextQ(S, 1); }
                else { S.streak = 0; S.timeLeft = Math.max(1, S.timeLeft - 3); S.sfx('hurt'); this.nextQ(S, 1); }
            } else if (v === 3) {
                if (idx === S.stroop.inkI) { S.streak++; S.addScore(20 + S.streak * 4, '🌈 MATCH!'); S.sfx('coin'); this.nextQ(S, 3); }
                else { S.streak = 0; S.timeLeft = Math.max(1, S.timeLeft - 3); S.sfx('hurt'); this.nextQ(S, 3); }
            } else if (v === 5) {
                S.bits[idx] ^= 1; S.sfx('place');
                const val = S.bits[0]*16 + S.bits[1]*8 + S.bits[2]*4 + S.bits[3]*2 + S.bits[4];
                if (val === S.binTarget) { S.round++; S.streak++; S.addScore(40, '💻 DECODED!'); S.sfx('power'); this.nextQ(S, 5); }
            } else if (v === 6) {
                const ok = idx === 0 ? S.nextCard >= S.curCard : S.nextCard <= S.curCard;
                S.curCard = S.nextCard;
                if (ok) { S.streak++; S.addScore(20 * S.streak, '📈 x' + S.streak); S.sfx('coin'); this.nextQ(S, 6); }
                else S.gameOver('Busted on Card ' + S.curCard + '! Streak: ' + S.streak);
            }
        },
        onKeyDown(code, key, S) {
            if (S.game.variant === 7 && code === 'Space') { this.onPointerDown(S.W / 2, S.H / 2, 0, S); return; }
            if (code.startsWith('Digit')) {
                const i = parseInt(code.slice(5), 10) - 1;
                if (i >= 0 && i < 6) this.answerBtn(S, i);
            }
            if (S.game.variant === 6) { if (code === 'ArrowUp') this.answerBtn(S, 0); if (code === 'ArrowDown') this.answerBtn(S, 1); }
        },
        onPointerDown(x, y, btn, S) {
            const v = S.game.variant, W = S.W, H = S.H;
            if (v === 0) {
                for (let i = 0; i < 6; i++) {
                    const px = W / 2 - 210 + (i % 3) * 145, py = 140 + Math.floor(i / 3) * 145;
                    if (x >= px && x <= px + 130 && y >= py && y <= py + 125) this.answerBtn(S, i);
                }
            } else if (v === 1) {
                for (let i = 0; i < 4; i++) {
                    const bx = W / 2 - 190 + (i % 2) * 200, by = 230 + Math.floor(i / 2) * 86;
                    if (x >= bx && x <= bx + 180 && y >= by && y <= by + 70) this.answerBtn(S, i);
                }
            } else if (v === 2) {
                const n = S.odd.n, sz = Math.min(340, H - 90), bx = (W - sz) / 2, by = 70, c = sz / n;
                const col = Math.floor((x - bx) / c), row = Math.floor((y - by) / c);
                if (row === S.odd.r && col === S.odd.c) { S.round++; S.addScore(25 + S.round * 5, '👁️ FOUND!'); S.sfx('coin'); this.nextQ(S, 2); }
                else if (row >= 0 && row < n && col >= 0 && col < n) { S.timeLeft = Math.max(1, S.timeLeft - 2); S.sfx('hurt'); }
            } else if (v === 3) {
                for (let i = 0; i < 6; i++) {
                    const bx = W / 2 - 245 + (i % 3) * 170, by = 240 + Math.floor(i / 3) * 82;
                    if (x >= bx && x <= bx + 150 && y >= by && y <= by + 64) this.answerBtn(S, i);
                }
            } else if (v === 4) {
                if (S.pat.showT > 0) return;
                const sz = 300, bx = (W - sz) / 2, by = 90, cell = sz / 4;
                const col = Math.floor((x - bx) / cell), row = Math.floor((y - by) / cell);
                if (row < 0 || row >= 4 || col < 0 || col >= 4) return;
                const id = row * 4 + col;
                if (S.pat.targets.has(id)) {
                    S.pat.picked.add(id); S.sfx('coin');
                    if (S.pat.picked.size === S.pat.targets.size) { S.round++; S.addScore(45 * S.round, '🧠 PERFECT!'); this.nextQ(S, 4); }
                } else S.gameOver('Wrong square on Round ' + S.round + '!');
            } else if (v === 5) {
                for (let i = 0; i < 5; i++) {
                    const bx = W / 2 - 225 + i * 95, by = 220;
                    if (x >= bx && x <= bx + 78 && y >= by && y <= by + 110) this.answerBtn(S, i);
                }
            } else if (v === 6) {
                if (y > 290 && y < 380) { if (x < W / 2) this.answerBtn(S, 0); else this.answerBtn(S, 1); }
            } else if (v === 7) {
                if (S.f1.state === 'go') {
                    const ms = Math.max(50, Math.round(performance.now() - S.f1.goAt));
                    S.f1.bestMs = Math.min(S.f1.bestMs, ms);
                    const pts = Math.max(20, 600 - ms);
                    S.addScore(pts, `⚡ ${ms} ms!`); S.sfx('power');
                    S.round++;
                    if (S.round > 5) S.gameOver('5 Rounds Done! Best: ' + S.f1.bestMs + ' ms');
                    else this.nextQ(S, 7);
                } else {
                    S.sfx('hurt'); S.addPopup('⚠️ JUMP START!', '#ef4444');
                    this.nextQ(S, 7);
                }
            }
        },
        update(dt, S) {
            const v = S.game.variant;
            if (v === 0) {
                if (S.litT > 0) { S.litT -= dt; if (S.litT <= 0) S.lit = -1; }
                if (S.showIdx < S.seq.length) {
                    S.showT -= dt;
                    if (S.showT <= 0) { S.lit = S.seq[S.showIdx]; S.litT = 0.34; S.sfx('tone', 260 + S.lit * 75); S.showIdx++; S.showT = 0.52; }
                }
            } else if (v === 1 || v === 2 || v === 3 || v === 5) {
                S.timeLeft -= dt;
                if (S.timeLeft <= 0) S.gameOver('Time Up! Score: ' + Math.floor(S.score));
            } else if (v === 4 && S.pat.showT > 0) S.pat.showT -= dt;
            else if (v === 7) {
                if (S.f1.state === 'wait') {
                    S.f1.timer -= dt;
                    if (S.f1.timer <= 0) {
                        if (S.f1.lights < 5) { S.f1.lights++; S.f1.timer = 0.55; S.sfx('hit'); }
                        else { S.f1.goDelay -= 0.55; if (S.f1.goDelay <= 0) { S.f1.state = 'go'; S.f1.lights = 0; S.f1.goAt = performance.now(); S.sfx('power'); } else S.f1.timer = 0.35; }
                    }
                }
            }
            if (v === 7) S.setStats(S.f1.bestMs < 999 ? S.f1.bestMs + 'ms' : '--', S.round + '/5');
            else S.setStats(String(S.round), (v === 0 || v === 4 || v === 6) ? String(S.streak) : Math.ceil(S.timeLeft) + 's');
        },
        render(ctx, S) {
            const v = S.game.variant, W = S.W, H = S.H;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (v === 0) {
                ctx.fillStyle = '#fff'; ctx.font = '800 22px DynaPuff, Outfit'; ctx.fillText(S.showIdx < S.seq.length ? 'WATCH SEQUENCE...' : 'YOUR TURN! TAP PADS!', W / 2, 70);
                for (let i = 0; i < 6; i++) {
                    const px = W / 2 - 210 + (i % 3) * 145, py = 140 + Math.floor(i / 3) * 145;
                    ctx.fillStyle = S.colors[i]; ctx.globalAlpha = S.lit === i ? 1 : 0.42;
                    ctx.beginPath(); ctx.roundRect(px, py, 130, 125, 16); ctx.fill(); ctx.globalAlpha = 1;
                    ctx.strokeStyle = '#fff'; ctx.lineWidth = S.lit === i ? 5 : 2; ctx.stroke();
                }
            } else if (v === 1) {
                ctx.fillStyle = '#fff'; ctx.font = '900 44px DynaPuff, Outfit'; ctx.fillText(S.q.text, W / 2, 130);
                for (let i = 0; i < 4; i++) {
                    const bx = W / 2 - 190 + (i % 2) * 200, by = 230 + Math.floor(i / 2) * 86;
                    ctx.fillStyle = '#1e293b'; ctx.strokeStyle = S.game.accent; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.roundRect(bx, by, 180, 70, 14); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#fff'; ctx.font = '900 28px Outfit'; ctx.fillText(String(S.q.opts[i]), bx + 90, by + 36);
                }
            } else if (v === 2) {
                const n = S.odd.n, sz = Math.min(340, H - 90), bx = (W - sz) / 2, by = 70, c = sz / n;
                ctx.fillStyle = '#fff'; ctx.font = '800 20px Outfit'; ctx.fillText('Tap the ONE different cube!', W / 2, 36);
                for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
                    ctx.fillStyle = (r === S.odd.r && col === S.odd.c) ? S.odd.alt : S.odd.base;
                    ctx.beginPath(); ctx.roundRect(bx + col * c + 3, by + r * c + 3, c - 6, c - 6, 8); ctx.fill();
                }
            } else if (v === 3) {
                ctx.fillStyle = '#94a3b8'; ctx.font = '800 18px Outfit'; ctx.fillText('CLICK THE INK COLOR (IGNORE THE WORD!):', W / 2, 65);
                ctx.fillStyle = S.stroop.inkColor; ctx.font = '900 62px DynaPuff, Outfit'; ctx.fillText(S.stroop.word, W / 2, 155);
                for (let i = 0; i < 6; i++) {
                    const bx = W / 2 - 245 + (i % 3) * 170, by = 240 + Math.floor(i / 3) * 82;
                    ctx.fillStyle = S.colors[i]; ctx.beginPath(); ctx.roundRect(bx, by, 150, 64, 14); ctx.fill();
                    ctx.fillStyle = '#0f172a'; ctx.font = '900 18px Outfit'; ctx.fillText(S.cNames[i], bx + 75, by + 32);
                }
            } else if (v === 4) {
                ctx.fillStyle = '#fff'; ctx.font = '800 22px Outfit'; ctx.fillText(S.pat.showT > 0 ? 'MEMORIZE THE GLOWING TILES!' : 'TAP ALL REMEMBERED TILES!', W / 2, 46);
                const sz = 300, bx = (W - sz) / 2, by = 90, cell = sz / 4;
                for (let i = 0; i < 16; i++) {
                    const r = Math.floor(i / 4), c = i % 4;
                    const show = (S.pat.showT > 0 && S.pat.targets.has(i)) || S.pat.picked.has(i);
                    ctx.fillStyle = show ? '#38bdf8' : '#1e293b';
                    ctx.beginPath(); ctx.roundRect(bx + c * cell + 4, by + r * cell + 4, cell - 8, cell - 8, 10); ctx.fill();
                }
            } else if (v === 5) {
                const cur = S.bits[0]*16 + S.bits[1]*8 + S.bits[2]*4 + S.bits[3]*2 + S.bits[4];
                ctx.fillStyle = '#4ade80'; ctx.font = '900 44px Outfit'; ctx.fillText('TARGET: ' + S.binTarget, W / 2, 110);
                ctx.fillStyle = '#94a3b8'; ctx.font = '800 20px Outfit'; ctx.fillText('Current Sum: ' + cur, W / 2, 165);
                const wts = [16, 8, 4, 2, 1];
                for (let i = 0; i < 5; i++) {
                    const bx = W / 2 - 225 + i * 95, by = 220;
                    ctx.fillStyle = S.bits[i] ? '#22c55e' : '#1e293b'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.roundRect(bx, by, 78, 110, 14); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#fff'; ctx.font = '900 36px Outfit'; ctx.fillText(String(S.bits[i]), bx + 39, by + 48);
                    ctx.fillStyle = '#cbd5e1'; ctx.font = '700 15px Outfit'; ctx.fillText('+' + wts[i], bx + 39, by + 90);
                }
            } else if (v === 6) {
                ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(W / 2 - 70, 75, 140, 175, 16); ctx.fill();
                ctx.fillStyle = '#0f172a'; ctx.font = '900 64px Outfit'; ctx.fillText(String(S.curCard), W / 2, 162);
                ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.roundRect(W / 2 - 190, 300, 170, 72, 14); ctx.fill();
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.roundRect(W / 2 + 20, 300, 170, 72, 14); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.font = '900 22px Outfit'; ctx.fillText('⬆️ HIGHER', W / 2 - 105, 336); ctx.fillText('⬇️ LOWER', W / 2 + 105, 336);
            } else if (v === 7) {
                for (let i = 0; i < 5; i++) {
                    const lx = W / 2 - 160 + i * 80;
                    ctx.fillStyle = i < S.f1.lights ? '#ef4444' : '#1e293b';
                    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.arc(lx, 190, 28, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
                ctx.fillStyle = S.f1.state === 'go' ? '#4ade80' : '#f8fafc';
                ctx.font = '900 34px DynaPuff, Outfit';
                ctx.fillText(S.f1.state === 'go' ? '⚡ GO! CLICK / SPACE NOW!' : 'WAIT FOR LIGHTS OUT...', W / 2, 320);
            }
        }
    };

    // =========================================================================
    // SWORD_ARENA (8 melee/parry/boomerang/chain-lightning action brawlers)
    // =========================================================================
    E.sword_arena = {
        init(S) {
            S.p = { x: S.W / 2, y: S.H / 2, vx: 0, vy: 0, hp: 5, a: 0, swing: 0, cd: 0 };
            S.enemies = []; S.projs = []; S.boom = null; S.spawnT = 0.6; S.statA = 0; S.bolts = [];
            S.setStats('0', '❤️❤️❤️❤️❤️');
        },
        strike(S, tx, ty) {
            const c = S.game.cfg, p = S.p;
            if (p.cd > 0) return;
            const a = Math.atan2(ty - p.y, tx - p.x); p.a = a; p.swing = 0.25; p.cd = 0.28;
            if (c.dashReset) {
                p.vx = Math.cos(a) * 560; p.vy = Math.sin(a) * 560; S.sfx('jump');
            } else if (c.boomerang && !S.boom) {
                S.boom = { x: p.x, y: p.y, vx: Math.cos(a) * 440, vy: Math.sin(a) * 440, t: 0 }; S.sfx('shoot'); return;
            } else if (c.fanShot) {
                for (let k = -2; k <= 2; k++) { const aa = a + k * 0.2; S.projs.push({ x: p.x, y: p.y, vx: Math.cos(aa) * 420, vy: Math.sin(aa) * 420, friendly: true, life: 1.5 }); }
                S.sfx('shoot'); return;
            } else if (c.slam) {
                S.burst(p.x, p.y, S.game.accent, 20); S.sfx('boom');
            } else S.sfx('shoot');
            const rng = c.range || 95;
            let hitAny = false;
            for (let i = S.enemies.length - 1; i >= 0; i--) {
                const e = S.enemies[i];
                if (dist(p.x, p.y, e.x, e.y) < rng) {
                    e.hp -= 2; hitAny = true; S.burst(e.x, e.y, S.game.accent, 10);
                    if (c.chain && S.enemies.length > 1) {
                        for (let k = 0; k < Math.min(4, S.enemies.length); k++) {
                            const o = S.enemies[k];
                            if (o !== e && dist(e.x, e.y, o.x, o.y) < 170) { o.hp -= 2; S.bolts.push({ x1: e.x, y1: e.y, x2: o.x, y2: o.y, t: 0.25 }); }
                        }
                    }
                }
            }
            if (c.parry) {
                for (const b of S.projs) if (!b.friendly && dist(p.x, p.y, b.x, b.y) < 75) { b.friendly = true; b.vx *= -1.6; b.vy *= -1.6; S.statA++; S.addScore(30, '🛡️ PARRY!'); S.sfx('power'); }
            }
            if (hitAny && c.dashReset) p.cd = 0.05;
        },
        onPointerDown(x, y, btn, S) { this.strike(S, x, y); },
        onKeyDown(code, key, S) { if (code === 'Space') this.strike(S, S.ptr.x || S.W / 2 + 100, S.ptr.y || S.H / 2); },
        update(dt, S) {
            const c = S.game.cfg, p = S.p, W = S.W, H = S.H;
            if (p.swing > 0) p.swing -= dt;
            if (p.cd > 0) p.cd -= dt;
            let dx = (S.keys.KeyD || S.keys.ArrowRight ? 1 : 0) - (S.keys.KeyA || S.keys.ArrowLeft ? 1 : 0);
            let dy = (S.keys.KeyS || S.keys.ArrowDown ? 1 : 0) - (S.keys.KeyW || S.keys.ArrowUp ? 1 : 0);
            const spd = c.joust ? 300 : 210;
            p.vx = p.vx * 0.88 + dx * spd * 0.28; p.vy = p.vy * 0.88 + dy * spd * 0.28;
            p.x = clamp(p.x + p.vx * dt, 24, W - 24); p.y = clamp(p.y + p.vy * dt, 24, H - 24);
            S.spawnT -= dt;
            if (S.spawnT <= 0 && S.enemies.length < 14) {
                const a = rand(0, 6.28);
                S.enemies.push({ x: W / 2 + Math.cos(a) * 390, y: H / 2 + Math.sin(a) * 260, hp: 2, spd: rand(65, 110) + S.score * 0.08, shootT: rand(1.4, 2.4) });
                S.spawnT = Math.max(0.45, 1.3 - S.score * 0.002);
            }
            // Orbiting fireballs
            if (c.orbitOrbs) {
                for (let k = 0; k < 3; k++) {
                    const oa = S.elapsed * 3.4 + k * 2.09, ox = p.x + Math.cos(oa) * 62, oy = p.y + Math.sin(oa) * 62;
                    for (const e of S.enemies) if (dist(ox, oy, e.x, e.y) < 26) { e.hp -= 5 * dt; }
                }
            }
            // Boomerang
            if (S.boom) {
                S.boom.t += dt;
                if (S.boom.t > 0.45) {
                    const ba = Math.atan2(p.y - S.boom.y, p.x - S.boom.x);
                    S.boom.vx += Math.cos(ba) * 1400 * dt; S.boom.vy += Math.sin(ba) * 1400 * dt;
                }
                S.boom.x += S.boom.vx * dt; S.boom.y += S.boom.vy * dt;
                for (const e of S.enemies) if (dist(S.boom.x, S.boom.y, e.x, e.y) < 28) e.hp -= 10 * dt;
                if (S.boom.t > 0.55 && dist(S.boom.x, S.boom.y, p.x, p.y) < 32) { S.statA++; S.addScore(15, '🪃 CATCH!'); S.sfx('coin'); S.boom = null; }
                else if (S.boom.t > 3) S.boom = null;
            }
            for (let i = S.projs.length - 1; i >= 0; i--) {
                const b = S.projs[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
                if (b.life <= 0) { S.projs.splice(i, 1); continue; }
                if (b.friendly) {
                    for (const e of S.enemies) if (dist(b.x, b.y, e.x, e.y) < 22) { e.hp -= 2; S.projs.splice(i, 1); break; }
                } else if (dist(b.x, b.y, p.x, p.y) < 18) {
                    S.projs.splice(i, 1); p.hp--; S.sfx('hurt'); if (p.hp <= 0) S.gameOver('Defeated in the Arena!');
                }
            }
            for (let i = S.enemies.length - 1; i >= 0; i--) {
                const e = S.enemies[i];
                if (e.hp <= 0) { S.statA++; S.addScore(20, '⚔️ +20', e.x, e.y); S.burst(e.x, e.y, '#fde047', 10); S.enemies.splice(i, 1); continue; }
                const a = Math.atan2(p.y - e.y, p.x - e.x);
                e.x += Math.cos(a) * e.spd * dt; e.y += Math.sin(a) * e.spd * dt;
                if (c.parry) { e.shootT -= dt; if (e.shootT <= 0) { e.shootT = 2.0; S.projs.push({ x: e.x, y: e.y, vx: Math.cos(a) * 195, vy: Math.sin(a) * 195, friendly: false, life: 4 }); } }
                if (dist(e.x, e.y, p.x, p.y) < 26) {
                    if (c.joust && Math.hypot(p.vx, p.vy) > 170) { e.hp = 0; S.sfx('hit'); }
                    else if (p.swing > 0 && c.dashReset) { e.hp = 0; p.cd = 0; S.sfx('hit'); }
                    else { S.enemies.splice(i, 1); p.hp--; S.sfx('hurt'); if (p.hp <= 0) S.gameOver('Overrun in the Arena!'); }
                }
            }
            for (let i = S.bolts.length - 1; i >= 0; i--) { S.bolts[i].t -= dt; if (S.bolts[i].t <= 0) S.bolts.splice(i, 1); }
            S.setStats(String(S.statA), '❤️'.repeat(Math.max(0, p.hp)));
        },
        render(ctx, S) {
            const c = S.game.cfg, p = S.p;
            for (const bt of S.bolts) { ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bt.x1, bt.y1); ctx.lineTo(bt.x2, bt.y2); ctx.stroke(); }
            if (p.swing > 0) {
                ctx.strokeStyle = S.game.accent; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p.x, p.y, c.range || 90, p.a - 0.9, p.a + 0.9); ctx.stroke();
            }
            if (c.orbitOrbs) for (let k = 0; k < 3; k++) { const oa = S.elapsed * 3.4 + k * 2.09; ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(p.x + Math.cos(oa) * 62, p.y + Math.sin(oa) * 62, 11, 0, Math.PI * 2); ctx.fill(); }
            if (S.boom) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(S.boom.x, S.boom.y, 12, 0, Math.PI * 2); ctx.fill(); }
            for (const b of S.projs) { ctx.fillStyle = b.friendly ? '#2dd4bf' : '#fb7185'; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill(); }
            for (const e of S.enemies) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(e.x, e.y, 15, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, p.x, p.y, 32, { grid: 2, radius: 7, lineWidth: 2.5, face: true });
            } else {
                ctx.fillStyle = S.game.accent; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        }
    };

    // =========================================================================
    // TIMING_VAULT (8 precision ring/stack/knife/meter/claw/guitar games!)
    // =========================================================================
    E.timing_vault = {
        init(S) {
            const st = S.game.cfg.style;
            S.ang = 0; S.targetA = rand(0.5, 5.5); S.streak = 0; S.lives = 3;
            S.stack = [{ x: S.W / 2 - 90, w: 180 }]; S.cur = { x: 100, w: 180, vx: 220 };
            S.knives = []; S.meter = 0; S.meterDir = 1; S.bal = 0; S.balV = 0; S.notes = []; S.noteT = 0.5;
            S.clawX = S.W / 2; S.clawY = 70; S.clawState = 'swing'; S.prizes = Array.from({ length: 6 }, (_, i) => ({ x: 120 + i * 105, y: S.H - 65, taken: false }));
            S.reelBar = 0.4; S.fishPos = 0.5; S.fishT = 0; S.catchPct = 35;
            S.setStats('0', '3');
        },
        tap(S, laneIdx) {
            const st = S.game.cfg.style;
            if (st === 'ring') {
                const da = Math.abs(Math.atan2(Math.sin(S.ang - S.targetA), Math.cos(S.ang - S.targetA)));
                if (da < 0.40) { S.streak++; S.addScore(25 + S.streak * 10, '🔓 UNLOCK x' + S.streak); S.targetA = rand(0, 6.28); S.sfx('coin'); }
                else { S.lives--; S.streak = 0; S.sfx('hurt'); if (S.lives <= 0) S.gameOver('Lockpick snapped!'); }
            } else if (st === 'stack') {
                const prev = S.stack[S.stack.length - 1];
                const left = Math.max(prev.x, S.cur.x), right = Math.min(prev.x + prev.w, S.cur.x + S.cur.w);
                const nw = right - left;
                if (nw < 12) { S.gameOver('Tower collapsed at Floor ' + S.stack.length + '!'); return; }
                S.stack.push({ x: left, w: nw }); S.streak++; S.addScore(20 + Math.round(nw * 0.2), '🏙️ FLOOR ' + S.stack.length); S.sfx('place');
                S.cur = { x: 60, w: nw, vx: (220 + S.stack.length * 14) * (S.stack.length % 2 ? 1 : -1) };
            } else if (st === 'wheel') {
                for (const ka of S.knives) if (Math.abs(Math.atan2(Math.sin(ka - S.ang), Math.cos(ka - S.ang))) < 0.24) { S.gameOver('Blade collision! ' + S.knives.length + ' stuck!'); return; }
                S.knives.push(S.ang); S.streak++; S.addScore(30, '🗡️ HIT!'); S.sfx('hit');
                if (S.knives.length >= 10) { S.knives = []; S.addScore(100, '🏆 WHEEL CLEARED!'); S.sfx('power'); }
            } else if (st === 'meter') {
                const distPeak = Math.abs(S.meter - 0.88);
                if (distPeak < 0.18) { S.streak++; S.addScore(50 + S.streak * 15, '🔔 DING! MAX!'); S.sfx('power'); }
                else { S.lives--; S.streak = 0; S.sfx('hurt'); if (S.lives <= 0) S.gameOver('Missed the Bell!'); }
            } else if (st === 'claw') {
                if (S.clawState === 'swing') { S.clawState = 'drop'; S.sfx('jump'); }
            } else if (st === 'guitar') {
                const hit = S.notes.findIndex(n => n.lane === laneIdx && Math.abs(n.y - (S.H - 75)) < 46);
                if (hit >= 0) { S.notes.splice(hit, 1); S.streak++; S.addScore(25 + S.streak * 5, '🎸 PERFECT!'); S.sfx('tone', 300 + laneIdx * 90); }
                else { S.streak = 0; S.sfx('hurt'); }
            }
        },
        onPointerDown(x, y, btn, S) {
            if (S.game.cfg.style === 'guitar') { const lane = clamp(Math.floor((x - (S.W / 2 - 160)) / 80), 0, 3); this.tap(S, lane); }
            else if (S.game.cfg.style === 'balance') S.balV += x < S.W / 2 ? -1.4 : 1.4;
            else this.tap(S, 0);
        },
        onKeyDown(code, key, S) {
            if (S.game.cfg.style === 'guitar') {
                const map = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 };
                if (code in map) this.tap(S, map[code]);
            } else if (code === 'Space') this.tap(S, 0);
        },
        update(dt, S) {
            const st = S.game.cfg.style, spd = S.game.cfg.speed || 2.2;
            S.ang = (S.ang + (spd + S.streak * 0.1) * dt) % (Math.PI * 2);
            if (st === 'stack') { S.cur.x += S.cur.vx * dt; if (S.cur.x < 40 || S.cur.x + S.cur.w > S.W - 40) S.cur.vx *= -1; }
            else if (st === 'meter') { S.meter += S.meterDir * (1.2 + S.streak * 0.15) * dt; if (S.meter > 1) { S.meter = 1; S.meterDir = -1; } if (S.meter < 0) { S.meter = 0; S.meterDir = 1; } }
            else if (st === 'balance') {
                const wind = Math.sin(S.elapsed * 1.9) * 1.4;
                if (S.keys.ArrowLeft || S.keys.KeyA) S.balV -= 4.5 * dt;
                if (S.keys.ArrowRight || S.keys.KeyD) S.balV += 4.5 * dt;
                S.balV += (wind + S.bal * 1.6) * dt; S.bal += S.balV * dt; S.balV *= 0.96;
                S.addScore(dt * 15);
                if (Math.abs(S.bal) > 1.05) S.gameOver('Fell off the high wire!');
            } else if (st === 'claw') {
                if (S.clawState === 'swing') S.clawX = S.W / 2 + Math.sin(S.elapsed * 2.1) * 260;
                else if (S.clawState === 'drop') {
                    S.clawY += 360 * dt;
                    for (const pr of S.prizes) if (!pr.taken && dist(S.clawX, S.clawY, pr.x, pr.y) < 30) { pr.taken = true; S.streak++; S.addScore(50, '🧸 PRIZE!'); S.sfx('power'); S.clawState = 'up'; }
                    if (S.clawY > S.H - 45) S.clawState = 'up';
                } else {
                    S.clawY -= 360 * dt; if (S.clawY <= 70) { S.clawY = 70; S.clawState = 'swing'; if (S.prizes.every(p => p.taken)) S.prizes.forEach(p => (p.taken = false)); }
                }
            } else if (st === 'reel') {
                S.fishT += dt; S.fishPos = clamp(0.5 + Math.sin(S.fishT * 1.8) * 0.34 + Math.cos(S.fishT * 3.1) * 0.12, 0.1, 0.9);
                S.reelBar = clamp(S.reelBar + ((S.keys.Space || S.ptr.down) ? 0.65 : -0.58) * dt, 0.08, 0.92);
                if (Math.abs(S.reelBar - S.fishPos) < 0.15) { S.catchPct += 28 * dt; S.addScore(dt * 18); } else S.catchPct -= 18 * dt;
                if (S.catchPct >= 100) { S.streak++; S.addScore(100, '🐟 CAUGHT!'); S.sfx('power'); S.catchPct = 35; }
                if (S.catchPct <= 0) S.gameOver('The monster bass snapped the line!');
            } else if (st === 'guitar') {
                S.noteT -= dt;
                if (S.noteT <= 0) { S.notes.push({ lane: rint(0, 3), y: 20 }); S.noteT = Math.max(0.28, 0.65 - S.streak * 0.01); }
                for (let i = S.notes.length - 1; i >= 0; i--) {
                    S.notes[i].y += 280 * dt;
                    if (S.notes[i].y > S.H) { S.notes.splice(i, 1); S.lives--; S.streak = 0; S.sfx('hurt'); if (S.lives <= 0) S.gameOver('Too many missed notes!'); }
                }
            }
            S.setStats(String(S.streak), st === 'reel' ? Math.round(S.catchPct) + '%' : '❤️'.repeat(Math.max(0, S.lives)));
        },
        render(ctx, S) {
            const st = S.game.cfg.style, W = S.W, H = S.H;
            if (st === 'ring' || st === 'wheel') {
                ctx.strokeStyle = '#334155'; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(W / 2, H / 2, 110, 0, Math.PI * 2); ctx.stroke();
                if (st === 'ring') {
                    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(W / 2, H / 2, 110, S.targetA - 0.25, S.targetA + 0.25); ctx.stroke();
                    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(W / 2, H / 2); ctx.lineTo(W / 2 + Math.cos(S.ang) * 126, H / 2 + Math.sin(S.ang) * 126); ctx.stroke();
                } else {
                    ctx.fillStyle = S.game.accent; ctx.beginPath(); ctx.arc(W / 2, H / 2, 65, 0, Math.PI * 2); ctx.fill();
                    for (const ka of S.knives) { const a = ka - S.ang + Math.PI / 2; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * 65, H / 2 + Math.sin(a) * 65); ctx.lineTo(W / 2 + Math.cos(a) * 118, H / 2 + Math.sin(a) * 118); ctx.stroke(); }
                }
            } else if (st === 'stack') {
                const startY = H - 36;
                S.stack.slice(-10).forEach((b, i) => { ctx.fillStyle = S.game.accent; ctx.fillRect(b.x, startY - i * 32, b.w, 28); });
                ctx.fillStyle = '#fde047'; ctx.fillRect(S.cur.x, startY - Math.min(10, S.stack.length) * 32, S.cur.w, 28);
            } else if (st === 'meter') {
                ctx.fillStyle = '#1e293b'; ctx.fillRect(W / 2 - 40, 70, 80, 320);
                ctx.fillStyle = '#22c55e'; ctx.fillRect(W / 2 - 40, 70 + 320 * 0.05, 80, 320 * 0.18);
                ctx.fillStyle = S.game.accent; ctx.fillRect(W / 2 - 34, 390 - S.meter * 320, 68, S.meter * 320);
            } else if (st === 'balance') {
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(60, H - 90); ctx.lineTo(W - 60, H - 90); ctx.stroke();
                ctx.save(); ctx.translate(W / 2, H - 90); ctx.rotate(S.bal);
                ctx.strokeStyle = S.game.accent; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -140); ctx.stroke();
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-80, -80); ctx.lineTo(80, -80); ctx.stroke();
                ctx.restore();
            } else if (st === 'claw') {
                ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(S.clawX, 0); ctx.lineTo(S.clawX, S.clawY); ctx.stroke();
                ctx.fillStyle = S.game.accent; ctx.beginPath(); ctx.arc(S.clawX, S.clawY, 16, 0, Math.PI * 2); ctx.fill();
                for (const pr of S.prizes) if (!pr.taken) { ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 18, 0, Math.PI * 2); ctx.fill(); }
            } else if (st === 'reel') {
                ctx.fillStyle = '#0f172a'; ctx.fillRect(W / 2 - 45, 70, 90, 320);
                ctx.fillStyle = 'rgba(34,197,94,0.45)'; ctx.fillRect(W / 2 - 45, 70 + (1 - S.reelBar) * 320 - 44, 90, 88);
                ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(W / 2, 70 + (1 - S.fishPos) * 320, 18, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#22c55e'; ctx.fillRect(W / 2 + 70, 390 - S.catchPct * 3.2, 24, S.catchPct * 3.2);
            } else if (st === 'guitar') {
                const cols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8'];
                for (let l = 0; l < 4; l++) {
                    const lx = W / 2 - 160 + l * 80;
                    ctx.fillStyle = 'rgba(30,41,59,0.7)'; ctx.fillRect(lx + 4, 20, 72, H - 40);
                    ctx.strokeStyle = cols[l]; ctx.lineWidth = 4; ctx.strokeRect(lx + 8, H - 94, 64, 38);
                }
                for (const n of S.notes) { ctx.fillStyle = cols[n.lane]; ctx.beginPath(); ctx.arc(W / 2 - 120 + n.lane * 80, n.y, 18, 0, Math.PI * 2); ctx.fill(); }
            }
        }
    };

})(typeof window !== 'undefined' ? window : globalThis);
