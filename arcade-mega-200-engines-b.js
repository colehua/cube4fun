// =========================================================================
// 🎮 AGENT COLE'S CUBE ARCADE — MEGA 200 ENGINES PART B (ENGINES 14–25)
//    + UNIFIED MEGA-ARCADE 200 RUNTIME, PICKER INJECTOR & CLOUD BEST SYNC
// 14. lander_flight  15. dig_treasure  16. wave_surfer  17. card_board
// 18. target_frenzy  19. orbit_hook    20. balance_tower 21. ocean_action
// 22. winter_sky     23. cyber_hack    24. rhythm_dodge 25. party_chaos
// =========================================================================
(function (global) {
    'use strict';

    const E = global.MEGA_200_ENGINES || (global.MEGA_200_ENGINES = Object.create(null));
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
    const rand = (a, b) => a + Math.random() * (b - a);
    const rint = (a, b) => Math.floor(rand(a, b + 1));

    // =========================================================================
    // 14. LANDER_FLIGHT (Mars lander, cave chopper, balloon, wingsuit, sub, UFO)
    // =========================================================================
    E.lander_flight = {
        init(S) {
            const st = S.game.cfg.style;
            S.p = { x: st === 'lander' ? S.W / 2 : 120, y: st === 'lander' ? 80 : S.H / 2, vx: 0, vy: 0, fuel: 100 };
            S.pad = { x: rand(140, S.W - 140), y: S.H - 42, w: 110 };
            S.rings = Array.from({ length: 5 }, (_, i) => ({ x: 260 + i * 160, y: rand(90, S.H - 90), got: false }));
            S.rocks = Array.from({ length: 4 }, (_, i) => ({ x: 320 + i * 190, y: rand(70, S.H - 70), r: 22 }));
            S.statA = 0; S.setStats('100%', '0');
        },
        update(dt, S) {
            const c = S.game.cfg, p = S.p, W = S.W, H = S.H;
            const thrust = S.keys.Space || S.keys.ArrowUp || S.keys.KeyW || S.ptr.down;
            const lr = (S.keys.ArrowRight || S.keys.KeyD ? 1 : 0) - (S.keys.ArrowLeft || S.keys.KeyA ? 1 : 0);
            if (c.style === 'lander') {
                if (thrust && p.fuel > 0) { p.vy -= (c.gravity * 2.3) * dt; p.fuel = Math.max(0, p.fuel - 16 * dt); S.burst(p.x, p.y + 18, '#fb923c', 1); }
                let ax = lr; if (S.ptr.down && !ax) ax = clamp((S.ptr.x - p.x) / 90, -1, 1);
                p.vx += ax * 165 * dt; p.vy += (c.gravity || 100) * dt;
                p.x = clamp(p.x + p.vx * dt, 24, W - 24); p.y = clamp(p.y + p.vy * dt, 24, H - 24);
                if (p.y + 16 >= S.pad.y && Math.abs(p.x - S.pad.x) < S.pad.w / 2) {
                    if (Math.abs(p.vy) < 135) {
                        S.statA++; S.addScore(100 + Math.round(p.fuel), '🚀 SOFT LANDING!'); S.sfx('power');
                        p.x = rand(140, W - 140); p.y = 70; p.vx = 0; p.vy = 0; p.fuel = 100; S.pad.x = rand(140, W - 140);
                    } else S.gameOver('Hard Crash! Touch down slower!');
                } else if (p.y >= H - 25) S.gameOver('Missed the Landing Pad!');
                S.setStats(Math.round(p.fuel) + '%', String(S.statA));
                return;
            }
            if (c.style === 'ufo') {
                let ax = lr, ay = ((S.keys.ArrowDown || S.keys.KeyS) ? 1 : 0) - ((S.keys.ArrowUp || S.keys.KeyW) ? 1 : 0);
                if (S.ptr.down && !ax && !ay) { ax = clamp((S.ptr.x - p.x) / 50, -1, 1); ay = clamp((S.ptr.y - p.y) / 50, -1, 1); }
                p.x = clamp(p.x + ax * 260 * dt, 40, W - 40); p.y = clamp(p.y + ay * 200 * dt, 40, H - 120);
                for (const r of S.rings) {
                    r.y = H - 36;
                    if (Math.abs(p.x - r.x) < 38) { S.statA++; S.addScore(25, '🛸 BEAMED!', r.x, r.y - 30); S.sfx('coin'); r.x = rand(70, W - 70); }
                }
                for (const rk of S.rocks) { rk.x -= 160 * dt; if (rk.x < -30) { rk.x = W + 30; rk.y = rand(50, H - 120); } if (dist(p.x, p.y, rk.x, rk.y) < rk.r + 16) S.gameOver('Hit interceptor jet!'); }
                S.setStats(String(S.statA), '100%');
                return;
            }
            // Tunnel / Balloon / Wingsuit / Sub
            if (thrust) { p.vy -= 560 * dt; S.burst(p.x - 12, p.y + 8, S.game.accent, 1); }
            p.vy = clamp(p.vy + (c.gravity || 210) * dt, -280, 290);
            p.y = clamp(p.y + p.vy * dt, 24, H - 24);
            const spd = 200 + Math.min(140, S.score * 0.25);
            S.addScore(dt * 10);
            for (const r of S.rings) {
                r.x -= spd * dt;
                if (dist(p.x, p.y, r.x, r.y) < 34) { S.statA++; S.addScore(30, '⭐ RING!', r.x, r.y); S.sfx('coin'); r.x = W + rand(60, 180); r.y = rand(75, H - 75); }
                if (r.x < -30) { r.x = W + rand(50, 150); r.y = rand(75, H - 75); }
            }
            for (const rk of S.rocks) {
                rk.x -= spd * dt;
                if (rk.x < -30) { rk.x = W + rand(80, 220); rk.y = rand(60, H - 60); }
                if (dist(p.x, p.y, rk.x, rk.y) < rk.r + 14) { S.gameOver('Crashed into obstacle!'); return; }
            }
            S.setStats(String(S.statA), Math.round(H - p.y) + 'm');
        },
        render(ctx, S) {
            const st = S.game.cfg.style, p = S.p, W = S.W, H = S.H;
            if (st === 'lander') {
                ctx.fillStyle = '#475569'; ctx.fillRect(0, H - 26, W, 26);
                ctx.fillStyle = '#4ade80'; ctx.fillRect(S.pad.x - S.pad.w / 2, S.pad.y, S.pad.w, 16);
            } else {
                for (const r of S.rings) { ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.x, r.y, 18, 0, Math.PI * 2); ctx.stroke(); }
                for (const rk of S.rocks) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(rk.x, rk.y, rk.r, 0, Math.PI * 2); ctx.fill(); }
            }
            if (st === 'ufo') {
                ctx.fillStyle = 'rgba(163,230,53,0.22)'; ctx.beginPath(); ctx.moveTo(p.x - 14, p.y + 12); ctx.lineTo(p.x - 42, H - 20); ctx.lineTo(p.x + 42, H - 20); ctx.lineTo(p.x + 14, p.y + 12); ctx.closePath(); ctx.fill();
            }
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, p.x, p.y, 30, { grid: 2, radius: 7, lineWidth: 2.5 });
            } else {
                ctx.fillStyle = S.game.accent; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(p.x - 18, p.y - 12, 36, 24, 10); ctx.fill(); ctx.stroke();
            }
        }
    };

    // =========================================================================
    // 15. DIG_TREASURE (Dig, boulder dash, pearl diver, sonar dig, fossil, rails)
    // =========================================================================
    E.dig_treasure = {
        init(S) {
            const st = S.game.cfg.style;
            S.cols = 15; S.rows = 10;
            // 0=dug, 1=dirt, 2=gem, 3=rock
            S.grid = Array.from({ length: S.rows }, (_, r) => Array.from({ length: S.cols }, (_, c) => {
                if (r === 0) return 0;
                if (r === 1) return Math.random() < 0.15 ? 2 : 1; // Rock-free top tunnel layer!
                const x = Math.random();
                if (x < 0.14) return 2;
                if (x < 0.24 && st !== 'brush' && st !== 'sonar') return 3;
                return 1;
            }));
            // BFS reachability guarantee: ensure 100% of gems can be reached without getting walled off by rocks!
            const vis = Array.from({ length: S.rows }, () => new Array(S.cols).fill(false));
            const q = [[0, 7]]; vis[0][7] = true;
            while (q.length) {
                const [r, c] = q.shift();
                for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    const nr = r + dr, nc = c + dc;
                    if (nr >= 0 && nr < S.rows && nc >= 0 && nc < S.cols && !vis[nr][nc] && S.grid[nr][nc] !== 3) {
                        vis[nr][nc] = true; q.push([nr, nc]);
                    }
                }
            }
            for (let r = 1; r < S.rows; r++) for (let c = 0; c < S.cols; c++) {
                if (S.grid[r][c] === 2 && !vis[r][c]) S.grid[r][c] = 1; // Never leave an unreachable gem!
            }
            if (S.grid.flat().filter(x => x === 2).length < 4) {
                for (let c = 4; c <= 10; c += 2) S.grid[1][c] = 2;
            }
            S.pr = 0; S.pc = 7; S.o2 = 100; S.found = 0; S.shovels = 22; S.lane = 1; S.rails = []; S.spawnT = 0.5;
            S.chest = { r: rint(2, S.rows - 1), c: rint(1, S.cols - 2) };
            S.setStats('0', st === 'sonar' ? String(S.shovels) : '100%');
        },
        stepDig(S, dr, dc) {
            const nr = clamp(S.pr + dr, 0, S.rows - 1), nc = clamp(S.pc + dc, 0, S.cols - 1);
            if (S.grid[nr][nc] === 3) { S.sfx('hurt'); return; }
            S.pr = nr; S.pc = nc;
            if (S.grid[nr][nc] === 2) { S.found++; S.addScore(35, '💎 +35'); S.sfx('coin'); }
            else if (S.grid[nr][nc] === 1) { S.addScore(5); S.sfx('hit'); }
            S.grid[nr][nc] = 0;
            // Safe boulder gravity (falls into open pits below without instant-crushing player on step!)
            for (let r = S.rows - 2; r >= 1; r--) for (let c = 0; c < S.cols; c++) {
                if (S.grid[r][c] === 3 && S.grid[r + 1][c] === 0 && !(S.pr === r + 1 && S.pc === c)) {
                    S.grid[r][c] = 0; S.grid[r + 1][c] = 3;
                }
            }
            if (S.grid.flat().filter(x => x === 2).length === 0) { S.addScore(150, '🏆 CAVERN CLEARED!'); S.sfx('power'); this.init(S); }
        },
        onKeyDown(code, key, S) {
            const st = S.game.cfg.style;
            if (st === 'rails') {
                if (code === 'ArrowUp' || code === 'KeyW') S.lane = Math.max(0, S.lane - 1);
                if (code === 'ArrowDown' || code === 'KeyS') S.lane = Math.min(2, S.lane + 1);
                return;
            }
            if (code === 'ArrowUp' || code === 'KeyW') this.stepDig(S, -1, 0);
            if (code === 'ArrowDown' || code === 'KeyS') this.stepDig(S, 1, 0);
            if (code === 'ArrowLeft' || code === 'KeyA') this.stepDig(S, 0, -1);
            if (code === 'ArrowRight' || code === 'KeyD') this.stepDig(S, 0, 1);
            if (code === 'Space' && st === 'bombdig') {
                for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
                    const rr = S.pr + dr, cc = S.pc + dc;
                    if (rr >= 0 && rr < S.rows && cc >= 0 && cc < S.cols) {
                        if (S.grid[rr][cc] === 2) { S.found++; S.addScore(35); }
                        S.grid[rr][cc] = 0;
                    }
                }
                S.sfx('boom');
            }
        },
        onPointerDown(x, y, btn, S) {
            const st = S.game.cfg.style;
            if (st === 'rails') { S.lane = clamp(Math.floor((y - 90) / 110), 0, 2); return; }
            const cw = S.W / S.cols, ch = S.H / S.rows;
            const c = clamp(Math.floor(x / cw), 0, S.cols - 1), r = clamp(Math.floor(y / ch), 0, S.rows - 1);
            if (st === 'sonar' || st === 'brush') {
                if (S.grid[r][c] === 0) return;
                S.grid[r][c] = 0; S.shovels--; S.sfx('hit');
                if (st === 'sonar') {
                    const d = Math.abs(r - S.chest.r) + Math.abs(c - S.chest.c);
                    if (d === 0) { S.found++; S.shovels += 8; S.addScore(120, '💰 TREASURE!'); S.sfx('power'); S.chest = { r: rint(1, S.rows - 1), c: rint(1, S.cols - 2) }; S.grid[S.chest.r][S.chest.c] = 1; }
                    else S.addPopup(d <= 2 ? '🔥 BURNING HOT!' : (d <= 5 ? '🟡 WARM' : '❄️ COLD'), d <= 2 ? '#ef4444' : '#38bdf8');
                    if (S.shovels <= 0) S.gameOver('Out of Shovels! Chests: ' + S.found);
                } else {
                    if (Math.random() < 0.25) { S.found++; S.addScore(40, '🦴 FOSSIL!'); S.sfx('coin'); } else S.addScore(5);
                }
            } else {
                const dr = r > S.pr ? 1 : r < S.pr ? -1 : 0, dc = c > S.pc ? 1 : c < S.pc ? -1 : 0;
                if (Math.abs(r - S.pr) > Math.abs(c - S.pc)) this.stepDig(S, dr, 0); else this.stepDig(S, 0, dc);
            }
        },
        update(dt, S) {
            const st = S.game.cfg.style;
            if (st === 'diver') {
                if (S.pr === 0) S.o2 = Math.min(100, S.o2 + 45 * dt); else S.o2 -= 8 * dt;
                if (S.o2 <= 0) S.gameOver('Ran out of Oxygen!');
            } else if (st === 'rails') {
                S.addScore(dt * 15); S.spawnT -= dt;
                if (S.spawnT <= 0) { S.rails.push({ x: S.W + 30, lane: rint(0, 2), gem: Math.random() < 0.55 }); S.spawnT = 0.72; }
                for (let i = S.rails.length - 1; i >= 0; i--) {
                    const o = S.rails[i]; o.x -= 280 * dt;
                    if (Math.abs(o.x - 130) < 30 && o.lane === S.lane) {
                        if (o.gem) { S.found++; S.addScore(30, '💎 +30'); S.sfx('coin'); S.rails.splice(i, 1); }
                        else { S.gameOver('Minecart slammed a barrier!'); return; }
                    } else if (o.x < -30) S.rails.splice(i, 1);
                }
            }
            S.setStats(String(S.found), st === 'sonar' ? String(S.shovels) : Math.round(S.o2) + '%');
        },
        render(ctx, S) {
            const st = S.game.cfg.style;
            if (st === 'rails') {
                for (let l = 0; l < 3; l++) {
                    const y = 140 + l * 110;
                    ctx.strokeStyle = '#64748b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S.W, y); ctx.stroke();
                }
                for (const o of S.rails) { ctx.fillStyle = o.gem ? '#fde047' : '#ef4444'; ctx.beginPath(); ctx.arc(o.x, 140 + o.lane * 110, 18, 0, Math.PI * 2); ctx.fill(); }
                if (global.CubeSkin && global.CubeSkin.isCustom()) {
                    global.CubeSkin.drawCube2D(ctx, 130, 140 + S.lane * 110, 44, { grid: 2, radius: 8, lineWidth: 2.5 });
                } else {
                    ctx.fillStyle = S.game.accent; ctx.beginPath(); ctx.roundRect(104, 118 + S.lane * 110, 52, 44, 10); ctx.fill();
                }
                return;
            }
            const cw = S.W / S.cols, ch = S.H / S.rows;
            for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) {
                const v = S.grid[r][c];
                if (v === 0) continue;
                ctx.fillStyle = v === 3 ? '#64748b' : (v === 2 && st !== 'sonar' && st !== 'brush' ? S.game.accent : (st === 'diver' ? '#0369a1' : '#78350f'));
                ctx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
                if (v === 2 && st !== 'sonar' && st !== 'brush') { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(c * cw + cw / 2, r * ch + ch / 2, 10, 0, Math.PI * 2); ctx.fill(); }
            }
            if (st !== 'sonar' && st !== 'brush') {
                if (global.CubeSkin && global.CubeSkin.isCustom()) {
                    global.CubeSkin.drawCube2D(ctx, S.pc * cw + cw / 2, S.pr * ch + ch / 2, 28, { grid: 2, radius: 6, lineWidth: 2.5, face: true });
                } else {
                    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = S.game.accent; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.arc(S.pc * cw + cw / 2, S.pr * ch + ch / 2, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
            }
        }
    };

    // =========================================================================
    // 16. WAVE_SURFER (Geometry Wave, 3D Warp Tube, Orbit Flip, Laser Limbo)
    // =========================================================================
    E.wave_surfer = {
        init(S) {
            S.y = S.H / 2; S.vy = 0; S.ang = 0; S.orbitIn = false; S.trail = []; S.gates = []; S.spawnT = 0.6; S.statA = 0;
            S.setStats('0', '1x');
        },
        onPointerDown(x, y, btn, S) {
            if (S.game.cfg.style === 'orbit') { S.orbitIn = !S.orbitIn; S.sfx('jump'); }
        },
        onKeyDown(code, key, S) {
            if (code === 'Space' && S.game.cfg.style === 'orbit') { S.orbitIn = !S.orbitIn; S.sfx('jump'); }
        },
        update(dt, S) {
            const st = S.game.cfg.style, W = S.W, H = S.H;
            S.addScore(dt * 16);
            if (st === 'orbit' || st === 'tube') {
                const dir = ((S.keys.ArrowRight || S.keys.KeyD) ? 1 : 0) - ((S.keys.ArrowLeft || S.keys.KeyA) ? 1 : 0);
                S.ang += (st === 'orbit' ? 2.4 : (dir * 3.2 || (S.ptr.down ? clamp((S.ptr.x - W / 2) / 140, -1, 1) * 3.4 : 0))) * dt;
                S.spawnT -= dt;
                if (S.spawnT <= 0) { S.gates.push({ a: rand(0, 6.28), r: st === 'tube' ? 15 : (Math.random() < 0.5 ? 105 : 165), orb: Math.random() < 0.5 }); S.spawnT = 0.75; }
                const pr = st === 'tube' ? 175 : (S.orbitIn ? 105 : 165);
                const px = W / 2 + Math.cos(S.ang) * pr, py = H / 2 + Math.sin(S.ang) * pr;
                for (let i = S.gates.length - 1; i >= 0; i--) {
                    const g = S.gates[i];
                    if (st === 'tube') g.r += 140 * dt;
                    const gx = W / 2 + Math.cos(g.a) * g.r, gy = H / 2 + Math.sin(g.a) * g.r;
                    if (dist(px, py, gx, gy) < 24) {
                        if (g.orb) { S.statA++; S.addScore(25, '⭐ +25', gx, gy); S.sfx('coin'); S.gates.splice(i, 1); }
                        else { S.gameOver('Hit orbiting hazard!'); return; }
                    } else if (st === 'tube' && g.r > 240) S.gates.splice(i, 1);
                }
                S.setStats(String(S.statA), 'MAX');
                return;
            }
            const up = S.keys.Space || S.keys.ArrowUp || S.keys.KeyW || (S.ptr.down && S.ptr.y < H * 0.72);
            if (st === 'limbo') {
                const duck = S.keys.ArrowDown || S.keys.KeyS || (S.ptr.down && S.ptr.y >= H * 0.72);
                S.y = duck ? H - 48 : (up ? H - 155 : H - 85);
            } else {
                const spdY = 270;
                S.y = clamp(S.y + (up ? -spdY : spdY) * dt, 26, H - 26);
            }
            S.trail.push([150, S.y]); S.trail.forEach(pt => (pt[0] -= 260 * dt));
            while (S.trail.length && S.trail[0][0] < -10) S.trail.shift();
            S.spawnT -= dt;
            if (S.spawnT <= 0) {
                const prevY = S.gates.length ? S.gates[S.gates.length - 1].gapY : H / 2;
                const gapY = clamp(prevY + rand(-120, 120), 105, H - 105);
                S.gates.push({ x: W + 30, gapY, gapH: 152, passed: false });
                S.spawnT = 1.05;
            }
            for (let i = S.gates.length - 1; i >= 0; i--) {
                const g = S.gates[i]; g.x -= (S.game.cfg.speed || 250) * dt;
                if (Math.abs(g.x - 150) < 22 && Math.abs(S.y - g.gapY) > g.gapH / 2) { S.gameOver('Clipped the neon barrier!'); return; }
                if (!g.passed && g.x < 130) { g.passed = true; S.statA++; S.addScore(20); S.sfx('coin'); }
                if (g.x < -40) S.gates.splice(i, 1);
            }
            S.setStats(String(S.statA), Math.round(S.score) + 'm');
        },
        render(ctx, S) {
            const st = S.game.cfg.style, W = S.W, H = S.H;
            if (st === 'orbit' || st === 'tube') {
                ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(W / 2, H / 2, 135, 0, Math.PI * 2); ctx.stroke();
                const pr = st === 'tube' ? 175 : (S.orbitIn ? 105 : 165);
                for (const g of S.gates) { ctx.fillStyle = g.orb ? '#fde047' : '#ef4444'; ctx.beginPath(); ctx.arc(W / 2 + Math.cos(g.a) * g.r, H / 2 + Math.sin(g.a) * g.r, 12, 0, Math.PI * 2); ctx.fill(); }
                if (global.CubeSkin && global.CubeSkin.isCustom()) {
                    global.CubeSkin.drawCube2D(ctx, W / 2 + Math.cos(S.ang) * pr, H / 2 + Math.sin(S.ang) * pr, 28, { grid: 2, radius: 6, lineWidth: 2.2 });
                } else {
                    ctx.fillStyle = S.game.accent; ctx.beginPath(); ctx.arc(W / 2 + Math.cos(S.ang) * pr, H / 2 + Math.sin(S.ang) * pr, 14, 0, Math.PI * 2); ctx.fill();
                }
                return;
            }
            for (const g of S.gates) {
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(g.x - 14, 0, 28, g.gapY - g.gapH / 2);
                ctx.fillRect(g.x - 14, g.gapY + g.gapH / 2, 28, H - (g.gapY + g.gapH / 2));
            }
            const mSkWv = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
            ctx.strokeStyle = mSkWv ? mSkWv.primary : S.game.accent; ctx.lineWidth = 6; ctx.beginPath();
            S.trail.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
            if (mSkWv && global.CubeSkin) {
                global.CubeSkin.drawCube2D(ctx, 150, S.y, 26, { grid: 2, radius: 5, lineWidth: 2.2 });
            } else {
                ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(168, S.y); ctx.lineTo(138, S.y - 12); ctx.lineTo(138, S.y + 12); ctx.closePath(); ctx.fill();
            }
        }
    };

    // =========================================================================
    // 17. CARD_BOARD (8 distinct classic card, dice & strategy board games!)
    // =========================================================================
    E.card_board = {
        init(S) {
            const m = S.game.cfg.mode; S.round = 1; S.streak = 0; S.chips = 100; S.pot = 0;
            S.wins = 0; S.lost = 0; this.resetRound(S, m);
        },
        cardVal(c) { return Math.min(10, c); },
        handSum(arr) { let s = arr.reduce((a, b) => a + Math.min(10, b), 0); if (arr.includes(1) && s + 10 <= 21) s += 10; return s; },
        resetRound(S, m) {
            S.turn = 1; S.over = 0; S.think = 0; S.line = null; S.last = null; S.moves = 0; S.sees = Math.random() < 0.7;
            if (m === 'blackjack') {
                S.pHand = [rint(1, 13), rint(1, 13)]; S.dHand = [rint(1, 13), rint(1, 13)]; S.msg = 'HIT or STAND!';
            } else if (m === 'yahtzee' || m === 'farkle') {
                S.dice = Array.from({ length: 5 }, () => rint(1, 6)); S.held = [false, false, false, false, false]; S.rolls = 2; S.pot = 0; S.msg = 'Click Dice to Hold, or Roll/Bank!';
            } else if (m === 'mines') {
                S.n = 7; S.mines = new Set(); while (S.mines.size < 9) S.mines.add(rint(0, 48));
                S.rev = new Set(); S.safeLeft = 40;
            } else if (m === 'reversi') {
                S.n = 6; S.board = Array.from({ length: 6 }, () => new Array(6).fill(0));
                S.board[2][2] = 2; S.board[3][3] = 2; S.board[2][3] = 1; S.board[3][2] = 1;
            } else if (m === 'ttt4') {
                S.n = 4; S.board = Array.from({ length: 4 }, () => new Array(4).fill(0));
            } else if (m === 'pair13') {
                // Guaranteed 100% solvable Pair-13 deck: 6 exact pairs summing to 13 (or King=13 pairs)!
                const deck = [];
                for (let i = 0; i < 6; i++) {
                    if (Math.random() < 0.18) { deck.push(13, 13); }
                    else { const a = rint(1, 12); deck.push(a, 13 - a); }
                }
                for (let i = deck.length - 1; i > 0; i--) { const j = rint(0, i); [deck[i], deck[j]] = [deck[j], deck[i]]; }
                S.cards = deck; S.sel = -1;
            } else if (m === 'war') {
                S.pChoices = [rint(2, 14), rint(2, 14), rint(2, 14)]; S.cpuCard = rint(2, 14); S.msg = 'Pick 1 of your 3 cards to beat CPU!';
            }
        },
        // ---- Reversi and 4 in a row: the real rules, with a computer player that thinks before it moves
        flips(B, r, c, me) { // the discs of the other player that turn over when me goes to r, c
            const out = [], n = B.length; if (B[r][c]) return out;
            for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
                const line = []; let y = r + dr, x = c + dc;
                while (y >= 0 && y < n && x >= 0 && x < n && B[y][x] === 3 - me) { line.push([y, x]); y += dr; x += dc; }
                if (line.length && y >= 0 && y < n && x >= 0 && x < n && B[y][x] === me) out.push(...line);
            }
            return out;
        },
        moves(S, m, me) { const out = []; S.board.forEach((row, r) => row.forEach((v, c) => { if (!v && (m === 'ttt4' || this.flips(S.board, r, c, me).length)) out.push([r, c]); })); return out; },
        LINES4: (() => { const L = []; for (let i = 0; i < 4; i++) { L.push([0, 1, 2, 3].map((k) => [i, k])); L.push([0, 1, 2, 3].map((k) => [k, i])); } L.push([0, 1, 2, 3].map((k) => [k, k])); L.push([0, 1, 2, 3].map((k) => [k, 3 - k])); return L; })(),
        winLine(B, who) { return this.LINES4.find((l) => l.every(([r, c]) => B[r][c] === who)) || null; },
        place(S, m, r, c, me) { const f = m === 'reversi' ? this.flips(S.board, r, c, me) : []; S.board[r][c] = me; for (const [a, b] of f) S.board[a][b] = me; S.last = [r, c]; S.moves++; },
        nextTurn(S, m, who) { // who is next? Without a move the turn goes back; when nobody can move the round ends
            if (m === 'ttt4') { const l = this.winLine(S.board, 1) || this.winLine(S.board, 2); if (l) { S.line = l; return this.endRound(S, m, S.board[l[0][0]][l[0][1]]); } if (!this.moves(S, m, 1).length) return this.endRound(S, m, 0); }
            else if (!this.moves(S, m, who).length) { if (!this.moves(S, m, 3 - who).length) { const all = S.board.flat(), a = all.filter((v) => v === 1).length, b = all.filter((v) => v === 2).length; return this.endRound(S, m, a > b ? 1 : b > a ? 2 : 0); } S.addPopup(who === 1 ? 'You have no move: the CPU goes again' : 'The CPU has no move: go again!', '#fde047'); who = 3 - who; }
            S.turn = who; S.think = 0.55;
        },
        endRound(S, m, winner) {
            S.over = 1.9; S.turn = 0; S.won = winner;
            if (winner === 1) { S.wins++; S.addScore(120 + S.round * 20, '🏆 YOU WIN!'); S.sfx('power'); }
            else if (winner === 2) { S.lost++; S.addPopup('The CPU wins this round', '#fca5a5'); S.sfx('hurt'); }
            else { S.addScore(40, '🤝 DRAW! +40'); S.sfx('coin'); }
        },
        cpuMove(S, m) {
            const list = this.moves(S, m, 2), smart = Math.min(0.95, 0.6 + S.round * 0.07); if (!list.length) return this.nextTurn(S, m, 1); let best = null, top = -1e9;
            for (const [r, c] of list) {
                let v = Math.random() * 2;
                if (m === 'reversi') { const n = S.n, rim = (r === 0 || r === n - 1) + (c === 0 || c === n - 1), near = (r === 1 || r === n - 2 || r === 0 || r === n - 1) && (c === 1 || c === n - 2 || c === 0 || c === n - 1); v += this.flips(S.board, r, c, 2).length * 1.5 + (rim === 2 ? 30 : near ? -8 : rim ? 5 : 0); }
                else for (const l of this.LINES4) if (l.some(([a, b]) => a === r && b === c)) { const a = l.filter(([p, q]) => S.board[p][q] === 2).length, b = l.filter(([p, q]) => S.board[p][q] === 1).length; if (!b) v += [1, 4, 12, 500][a]; if (!a) v += b === 3 ? (S.sees ? 200 : 0) : [1, 2, 8][b]; }
                if (v > top) { top = v; best = [r, c]; }
            }
            if (Math.random() > smart) best = list[rint(0, list.length - 1)];
            this.place(S, m, best[0], best[1], 2); S.sfx('hit'); S.sees = Math.random() < smart; this.nextTurn(S, m, 1);
        },
        onPointerDown(x, y, btn, S) {
            const m = S.game.cfg.mode, W = S.W, H = S.H;
            if (m === 'blackjack') {
                if (y > 330 && y < 405) {
                    if (x < W / 2) { // HIT
                        S.pHand.push(rint(1, 13)); S.sfx('place');
                        if (this.handSum(S.pHand) > 21) { S.chips -= 25; S.streak = 0; S.sfx('hurt'); S.addPopup('💥 BUST!', '#ef4444'); if (S.chips <= 0) S.gameOver('Out of Chips!'); else this.resetRound(S, m); }
                    } else { // STAND
                        while (this.handSum(S.dHand) < 17) S.dHand.push(rint(1, 13));
                        const ps = this.handSum(S.pHand), ds = this.handSum(S.dHand);
                        if (ds > 21 || ps >= ds) { S.chips += 35; S.streak++; S.addScore(50 + S.streak * 10, '🃏 WIN! +35'); S.sfx('power'); }
                        else { S.chips -= 25; S.streak = 0; S.sfx('hurt'); S.addPopup('DEALER WINS (' + ds + ')', '#ef4444'); }
                        if (S.chips <= 0) S.gameOver('Out of Chips!'); else this.resetRound(S, m);
                    }
                }
            } else if (m === 'yahtzee' || m === 'farkle') {
                for (let i = 0; i < 5; i++) {
                    const dx = W / 2 - 225 + i * 95;
                    if (x >= dx && x <= dx + 76 && y >= 155 && y <= 235) { S.held[i] = !S.held[i]; S.sfx('hit'); return; }
                }
                if (y > 315 && y < 390) {
                    if (x < W / 2) { // ROLL
                        if (m === 'yahtzee' && S.rolls <= 0) return;
                        for (let i = 0; i < 5; i++) if (!S.held[i]) S.dice[i] = rint(1, 6);
                        S.rolls--; S.sfx('place');
                        if (m === 'farkle') {
                            const pts = S.dice.filter(d => d === 1).length * 25 + S.dice.filter(d => d === 5).length * 10;
                            if (pts === 0) { S.pot = 0; S.sfx('hurt'); S.addPopup('💥 BUST!', '#ef4444'); this.resetRound(S, m); }
                            else S.pot += pts;
                        }
                    } else { // SCORE / BANK
                        const counts = {}; S.dice.forEach(d => counts[d] = (counts[d] || 0) + 1);
                        const mx = Math.max(...Object.values(counts));
                        const gain = m === 'farkle' ? Math.max(20, S.pot) : (mx >= 5 ? 200 : mx === 4 ? 120 : mx === 3 ? 70 : S.dice.reduce((a, b) => a + b, 0) * 2);
                        S.addScore(gain, '🎲 +' + gain); S.round++; S.sfx('power');
                        if (S.round > 8) S.gameOver('8 Rounds Done! Total: ' + Math.floor(S.score));
                        else this.resetRound(S, m);
                    }
                }
            } else if (m === 'mines') {
                const sz = 350, bx = (W - sz) / 2, by = 60, c = sz / 7;
                const col = Math.floor((x - bx) / c), row = Math.floor((y - by) / c);
                if (row < 0 || row >= 7 || col < 0 || col >= 7) return;
                const id = row * 7 + col; if (S.rev.has(id)) return;
                // First click is ALWAYS 100% safe (relocate mine if needed, like classic Minesweeper!)
                if (S.rev.size === 0 && S.mines.has(id)) {
                    S.mines.delete(id);
                    for (let alt = 0; alt < 49; alt++) if (alt !== id && !S.mines.has(alt)) { S.mines.add(alt); break; }
                }
                if (S.mines.has(id)) { S.sfx('boom'); S.gameOver('Detonated a Neon Mine!'); return; }
                S.rev.add(id); S.safeLeft--; S.addScore(15); S.sfx('coin');
                if (S.safeLeft <= 0) { S.addScore(150, '🏆 MINEFIELD CLEAR!'); this.resetRound(S, m); }
            } else if (m === 'reversi' || m === 'ttt4') {
                const n = S.n, sz = 336, bx = (W - sz) / 2, by = 66, c = sz / n;
                const col = Math.floor((x - bx) / c), row = Math.floor((y - by) / c);
                if (S.turn !== 1 || S.over > 0 || row < 0 || row >= n || col < 0 || col >= n || S.board[row][col] !== 0) return;
                if (m === 'reversi') {
                    const f = this.flips(S.board, row, col, 1);
                    if (!f.length) { S.sfx('hurt'); S.addPopup('Put it where a line of black discs flips!', '#fca5a5'); return; }
                    this.place(S, m, row, col, 1); S.addScore(5 + f.length * 5, '+' + (5 + f.length * 5), bx + (col + 0.5) * c, by + (row + 0.5) * c);
                } else this.place(S, m, row, col, 1);
                S.sfx('place'); this.nextTurn(S, m, 2);
            } else if (m === 'pair13') {
                for (let i = 0; i < S.cards.length; i++) {
                    if (!S.cards[i]) continue;
                    const cx = W / 2 - 270 + (i % 6) * 94, cy = 110 + Math.floor(i / 6) * 145;
                    if (x >= cx && x <= cx + 80 && y >= cy && y <= cy + 120) {
                        if (S.cards[i] === 13) { S.cards[i] = 0; S.addScore(35, '👑 KING 13!'); S.sfx('coin'); S.sel = -1; }
                        else if (S.sel < 0) { S.sel = i; S.sfx('hit'); }
                        else if (S.sel !== i && S.cards[S.sel] + S.cards[i] === 13) { S.cards[S.sel] = 0; S.cards[i] = 0; S.sel = -1; S.addScore(45, '🔺 PAIR = 13!'); S.sfx('power'); }
                        else { S.sel = -1; S.sfx('hurt'); }
                        if (S.cards.every(v => v === 0)) { S.addScore(100, '🏆 CLEARED!'); this.resetRound(S, m); }
                        return;
                    }
                }
            } else if (m === 'war') {
                for (let i = 0; i < 3; i++) {
                    const cx = W / 2 - 190 + i * 140;
                    if (x >= cx && x <= cx + 100 && y >= 270 && y <= 400) {
                        const mine = S.pChoices[i], cpu = S.cpuCard;
                        if (mine >= cpu) { S.streak++; S.addScore(35 + S.streak * 10, `⚔️ ${mine} > ${cpu}!`); S.sfx('power'); }
                        else { S.chips -= 25; S.streak = 0; S.sfx('hurt'); S.addPopup(`CPU ${cpu} > ${mine}`, '#ef4444'); }
                        if (S.chips <= 0) S.gameOver('War Over!'); else this.resetRound(S, m);
                        return;
                    }
                }
            }
        },
        update(dt, S) {
            const m = S.game.cfg.mode;
            if (m === 'reversi' || m === 'ttt4') {
                if (S.over > 0) { S.over -= dt; if (S.over <= 0) { if (S.lost >= 3) { S.gameOver('The CPU won 3 rounds. Your wins: ' + S.wins); return; } S.round++; this.resetRound(S, m); } }
                else if (S.turn === 2) { S.think -= dt; if (S.think <= 0) this.cpuMove(S, m); }
                if (m === 'reversi') { const all = S.board.flat(); S.setStats(all.filter((v) => v === 1).length + '-' + all.filter((v) => v === 2).length, String(S.moves)); } else S.setStats(S.wins + ' (❌ ' + S.lost + '/3)', String(S.round));
                return;
            }
            if (m === 'mines') S.setStats(String(S.safeLeft), '9');
            else if (m === 'blackjack' || m === 'war') S.setStats('$' + S.chips, String(S.streak));
            else S.setStats(String(S.round), String(S.pot || S.rolls || 0));
        },
        render(ctx, S) {
            const m = S.game.cfg.mode, W = S.W, H = S.H;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const card = (cx, cy, val, hi) => {
                ctx.fillStyle = hi ? '#fde047' : '#ffffff'; ctx.strokeStyle = S.game.accent; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(cx, cy, 80, 114, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#0f172a'; ctx.font = '900 32px Outfit';
                const lbl = val === 1 ? 'A' : val === 11 ? 'J' : val === 12 ? 'Q' : val === 13 ? 'K' : val === 14 ? 'A' : String(val);
                ctx.fillText(lbl, cx + 40, cy + 58);
            };
            if (m === 'blackjack') {
                ctx.fillStyle = '#94a3b8'; ctx.font = '800 18px Outfit'; ctx.fillText('DEALER: ' + S.dHand[0] + ' + ?', W / 2, 46);
                card(W / 2 - 40, 70, S.dHand[0]);
                ctx.fillStyle = '#4ade80'; ctx.fillText('YOUR HAND: ' + this.handSum(S.pHand), W / 2, 206);
                S.pHand.forEach((v, i) => card(W / 2 - S.pHand.length * 46 + i * 92, 222, v));
                ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.roundRect(W / 2 - 170, 345, 150, 56, 12); ctx.fill();
                ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.roundRect(W / 2 + 20, 345, 150, 56, 12); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.font = '900 20px Outfit'; ctx.fillText('HIT', W / 2 - 95, 373); ctx.fillText('STAND', W / 2 + 95, 373);
            } else if (m === 'yahtzee' || m === 'farkle') {
                ctx.fillStyle = '#fff'; ctx.font = '800 20px Outfit'; ctx.fillText(m === 'farkle' ? 'POT: ' + S.pot + ' (Click Roll or Bank!)' : 'ROLLS LEFT: ' + S.rolls + ' (Click Dice to Lock)', W / 2, 95);
                S.dice.forEach((d, i) => {
                    const dx = W / 2 - 225 + i * 95;
                    ctx.fillStyle = S.held[i] ? '#fde047' : '#ffffff'; ctx.beginPath(); ctx.roundRect(dx, 155, 76, 76, 14); ctx.fill();
                    ctx.fillStyle = '#0f172a'; ctx.font = '900 36px Outfit'; ctx.fillText(String(d), dx + 38, 195);
                });
                ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.roundRect(W / 2 - 180, 320, 160, 60, 12); ctx.fill();
                ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.roundRect(W / 2 + 20, 320, 160, 60, 12); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.font = '900 20px Outfit'; ctx.fillText('🎲 ROLL', W / 2 - 100, 350); ctx.fillText('💰 SCORE/BANK', W / 2 + 100, 350);
            } else if (m === 'mines') {
                const sz = 350, bx = (W - sz) / 2, by = 60, c = sz / 7;
                for (let r = 0; r < 7; r++) for (let col = 0; col < 7; col++) {
                    const id = r * 7 + col, open = S.rev.has(id);
                    ctx.fillStyle = open ? '#0f172a' : '#334155'; ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.roundRect(bx + col * c + 2, by + r * c + 2, c - 4, c - 4, 6); ctx.fill(); ctx.stroke();
                    if (open) {
                        let cnt = 0;
                        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const nr = r + dr, nc = col + dc; if (nr >= 0 && nr < 7 && nc >= 0 && nc < 7 && S.mines.has(nr * 7 + nc)) cnt++; }
                        if (cnt) { ctx.fillStyle = '#38bdf8'; ctx.font = '900 22px Outfit'; ctx.fillText(String(cnt), bx + col * c + c / 2, by + r * c + c / 2); }
                    }
                }
            } else if (m === 'reversi' || m === 'ttt4') {
                const n = S.n, sz = 336, bx = (W - sz) / 2, by = 66, c = sz / n;
                for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
                    ctx.fillStyle = '#1e293b'; ctx.strokeStyle = S.game.accent; ctx.lineWidth = 2;
                    ctx.fillRect(bx + col * c + 2, by + r * c + 2, c - 4, c - 4); ctx.strokeRect(bx + col * c + 2, by + r * c + 2, c - 4, c - 4);
                    const v = S.board[r][col];
                    if (v) {
                        ctx.fillStyle = v === 1 ? '#4ade80' : '#ef4444';
                        if (m === 'reversi') { ctx.beginPath(); ctx.arc(bx + col * c + c / 2, by + r * c + c / 2, c * 0.34, 0, Math.PI * 2); ctx.fill(); }
                        else { ctx.font = '900 36px Outfit'; ctx.fillText(v === 1 ? 'X' : 'O', bx + col * c + c / 2, by + r * c + c / 2); }
                    }
                }
            } else if (m === 'pair13') {
                ctx.fillStyle = '#fde047'; ctx.font = '800 18px Outfit'; ctx.fillText('TAP PAIRS THAT ADD UP TO 13 (OR SOLO KING = 13)!', W / 2, 55);
                S.cards.forEach((v, i) => { if (v) card(W / 2 - 270 + (i % 6) * 94, 110 + Math.floor(i / 6) * 145, v, S.sel === i); });
            } else if (m === 'war') {
                ctx.fillStyle = '#ef4444'; ctx.font = '800 20px Outfit'; ctx.fillText('CPU PLAYED:', W / 2, 50);
                card(W / 2 - 40, 80, S.cpuCard);
                ctx.fillStyle = '#4ade80'; ctx.fillText('PICK YOUR CARD TO BEAT IT:', W / 2, 235);
                S.pChoices.forEach((v, i) => card(W / 2 - 180 + i * 140, 270, v));
            }
        }
    };

    // =========================================================================
    // 18. TARGET_FRENZY (Ducks, Chain Bubble, Balloons, Moles, Frog Tongue!)
    // =========================================================================
    E.target_frenzy = {
        init(S) {
            S.targets = []; S.rings = []; S.timeLeft = S.game.cfg.timeSec || 45; S.combo = 0; S.spawnT = 0.2; S.tongue = null;
            S.setStats('0', S.timeLeft + 's');
        },
        onPointerDown(x, y, btn, S) {
            const st = S.game.cfg.style;
            if (st === 'chain') { S.rings.push({ x, y, r: 10, maxR: 85, life: 1.0 }); S.sfx('shoot'); return; }
            if (st === 'frog') { S.tongue = { x, y, t: 0.18 }; S.sfx('jump'); }
            let hit = false;
            for (let i = S.targets.length - 1; i >= 0; i--) {
                const t = S.targets[i];
                if (dist(x, y, t.x, t.y) < t.r + 14) {
                    hit = true; S.targets.splice(i, 1);
                    if (t.bad) { S.combo = 0; S.timeLeft = Math.max(1, S.timeLeft - 4); S.sfx('hurt'); S.addPopup('💣 -4s!', '#ef4444'); }
                    else { S.combo++; const pts = (t.gold ? 45 : 20) + S.combo * 3; S.addScore(pts, `+${pts}!`, t.x, t.y); S.burst(t.x, t.y, S.game.accent, 10); S.sfx('coin'); }
                    break;
                }
            }
            if (!hit) S.combo = 0;
        },
        update(dt, S) {
            const st = S.game.cfg.style, W = S.W, H = S.H;
            S.timeLeft -= dt; if (S.timeLeft <= 0) S.gameOver('Time Up! Score: ' + Math.floor(S.score));
            if (S.tongue) { S.tongue.t -= dt; if (S.tongue.t <= 0) S.tongue = null; }
            S.spawnT -= dt;
            if (S.spawnT <= 0 && S.targets.length < 14) {
                const bad = Math.random() < 0.16 && st !== 'chain' && st !== 'comets';
                S.targets.push({ x: st === 'ducks' ? -25 : rand(50, W - 50), y: st === 'comets' ? -20 : rand(60, H - 70), vx: st === 'ducks' ? rand(130, 220) : rand(-90, 90), vy: st === 'comets' ? rand(95, 160) : rand(-70, 70), r: rand(18, 28), bad, gold: !bad && Math.random() < 0.2, life: 4.5 });
                S.spawnT = 0.42;
            }
            for (let i = S.rings.length - 1; i >= 0; i--) {
                const rg = S.rings[i]; rg.r = Math.min(rg.maxR, rg.r + 130 * dt); rg.life -= dt;
                for (let j = S.targets.length - 1; j >= 0; j--) {
                    const t = S.targets[j];
                    if (dist(rg.x, rg.y, t.x, t.y) < rg.r + t.r) {
                        S.targets.splice(j, 1); S.combo++; S.addScore(15 * S.combo, '🫧 CHAIN x' + S.combo, t.x, t.y); S.sfx('coin');
                        S.rings.push({ x: t.x, y: t.y, r: 10, maxR: 78, life: 0.85 });
                    }
                }
                if (rg.life <= 0) S.rings.splice(i, 1);
            }
            for (let i = S.targets.length - 1; i >= 0; i--) {
                const t = S.targets[i]; t.x += t.vx * dt; t.y += t.vy * dt; t.life -= dt;
                if (st !== 'ducks' && st !== 'comets') { if (t.x < 30 || t.x > W - 30) t.vx *= -1; if (t.y < 30 || t.y > H - 30) t.vy *= -1; }
                if (t.life <= 0 || t.x > W + 40 || t.y > H + 40) S.targets.splice(i, 1);
            }
            S.setStats('x' + S.combo, Math.ceil(S.timeLeft) + 's');
        },
        render(ctx, S) {
            if (S.tongue) { ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(S.W / 2, S.H - 20); ctx.lineTo(S.tongue.x, S.tongue.y); ctx.stroke(); }
            for (const rg of S.rings) { ctx.strokeStyle = S.game.accent; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke(); }
            for (const t of S.targets) {
                ctx.fillStyle = t.bad ? '#ef4444' : (t.gold ? '#fde047' : S.game.accent);
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#0f172a'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(t.bad ? '💣' : (t.gold ? '⭐' : S.game.icon), t.x, t.y + 1);
            }
        }
    };

    // =========================================================================
    // 19. ORBIT_HOOK (Planet slingshot, grapple swing, polarity, zero-G, tether)
    // =========================================================================
    E.orbit_hook = {
        init(S) {
            const st = S.game.cfg.style;
            S.planets = [{ x: 180, y: S.H / 2, r: 34 }, { x: 420, y: S.H / 2 - 60, r: 30 }, { x: 640, y: S.H / 2 + 50, r: 32 }];
            S.curP = 0; S.ang = 0; S.flying = false; S.p = { x: 180, y: S.H / 2 - 58, vx: 0, vy: 0, pol: 1 };
            S.ball = { x: S.W / 2, y: S.H / 2, vx: 60, vy: 40 }; S.targets = Array.from({ length: 6 }, () => ({ x: rand(90, S.W - 90), y: rand(70, S.H - 70) }));
            S.statA = 0; S.setStats('0', '1x');
        },
        launch(S) {
            if (S.game.cfg.style === 'planets' && !S.flying) {
                S.flying = true; S.p.vx = -Math.sin(S.ang) * 410; S.p.vy = Math.cos(S.ang) * 410; S.sfx('jump');
            } else if (S.game.cfg.style === 'polarity') { S.p.pol *= -1; S.statA++; S.sfx('hit'); }
        },
        onPointerDown(x, y, btn, S) { this.launch(S); },
        onKeyDown(code, key, S) { if (code === 'Space') this.launch(S); },
        update(dt, S) {
            const st = S.game.cfg.style, p = S.p, W = S.W, H = S.H;
            if (st === 'planets') {
                if (!S.flying) {
                    S.ang += 2.8 * dt;
                    const pl = S.planets[S.curP]; p.x = pl.x + Math.cos(S.ang) * (pl.r + 22); p.y = pl.y + Math.sin(S.ang) * (pl.r + 22);
                } else {
                    p.x += p.vx * dt; p.y += p.vy * dt;
                    for (let i = 0; i < S.planets.length; i++) {
                        if (i === S.curP) continue;
                        const pl = S.planets[i];
                        if (dist(p.x, p.y, pl.x, pl.y) < pl.r + 30) {
                            S.curP = i; S.flying = false; S.ang = Math.atan2(p.y - pl.y, p.x - pl.x);
                            S.statA++; S.addScore(40, '🪐 LANDED!', pl.x, pl.y); S.sfx('power');
                            const other = (i + 1) % S.planets.length;
                            S.planets[other] = { x: rand(120, W - 120), y: rand(90, H - 90), r: rand(26, 36) };
                            break;
                        }
                    }
                    if (p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30) S.gameOver('Drifted into deep space! Planets: ' + S.statA);
                }
            } else if (st === 'tether' || st === 'zerog') {
                const mx = S.ptr.moved ? S.ptr.x : W / 2 + Math.cos(S.elapsed) * 140;
                const my = S.ptr.moved ? S.ptr.y : H / 2 + Math.sin(S.elapsed) * 90;
                p.vx = (p.vx + (mx - p.x) * 8 * dt) * 0.94; p.vy = (p.vy + (my - p.y) * 8 * dt) * 0.94;
                p.x = clamp(p.x + p.vx * dt, 20, W - 20); p.y = clamp(p.y + p.vy * dt, 20, H - 20);
                for (const t of S.targets) {
                    if (dist(p.x, p.y, t.x, t.y) < 34) {
                        S.statA++; S.addScore(25, '⛓️ SMASH!', t.x, t.y); S.burst(t.x, t.y, S.game.accent, 10); S.sfx('hit');
                        t.x = rand(60, W - 60); t.y = rand(60, H - 60);
                    }
                }
            } else { // swing / polarity
                const hook = S.keys.Space || S.ptr.down;
                p.vy += (st === 'polarity' ? 380 * p.pol : (hook ? -420 : 480)) * dt;
                p.y = clamp(p.y + p.vy * dt, 30, H - 30); p.x = 180;
                S.addScore(dt * 15);
                for (const t of S.targets) {
                    t.x -= 210 * dt;
                    if (dist(p.x, p.y, t.x, t.y) < 30) { S.statA++; S.addScore(25, '⭐ +25', t.x, t.y); S.sfx('coin'); t.x = W + rand(40, 140); t.y = rand(60, H - 60); }
                    if (t.x < -20) { t.x = W + rand(40, 140); t.y = rand(60, H - 60); }
                }
            }
            S.setStats(String(S.statA), S.game.cfg.style === 'polarity' ? (p.pol > 0 ? 'SOUTH' : 'NORTH') : '1x');
        },
        render(ctx, S) {
            const st = S.game.cfg.style;
            if (st === 'planets') {
                S.planets.forEach((pl, i) => {
                    ctx.fillStyle = i === S.curP ? S.game.accent : '#6366f1'; ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); ctx.fill();
                });
            } else {
                if (st === 'tether' && S.ptr.moved) { ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(S.ptr.x, S.ptr.y); ctx.lineTo(S.p.x, S.p.y); ctx.stroke(); }
                for (const t of S.targets) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(t.x, t.y, 13, 0, Math.PI * 2); ctx.fill(); }
            }
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, S.p.x, S.p.y, 28, { grid: 2, radius: 6, lineWidth: 2.5 });
            } else {
                ctx.fillStyle = '#fff'; ctx.strokeStyle = S.game.accent; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(S.p.x, S.p.y, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        }
    };

    // =========================================================================
    // 20. BALANCE_TOWER (Seesaw, Crate Crane, Bridge, Domino, Cups, Sand, Unicycle)
    // =========================================================================
    E.balance_tower = {
        init(S) {
            S.tilt = 0; S.tiltV = 0; S.leftW = rint(3, 8); S.rightW = 0; S.crates = []; S.cx = S.W / 2; S.statA = 0; S.hp = 100; S.targetCup = rint(0, 5);
            S.setStats('0', '100%');
        },
        onPointerDown(x, y, btn, S) {
            const st = S.game.cfg.style;
            if (st === 'seesaw') {
                const add = Math.max(1, Math.min(5, Math.ceil((x - S.W / 2) / 55)));
                if (x > S.W / 2) {
                    S.rightW += add; S.sfx('place');
                    if (S.rightW === S.leftW) { S.statA++; S.addScore(60, '⚖️ BALANCED!'); S.sfx('power'); S.leftW = rint(3, 12); S.rightW = 0; }
                    else if (S.rightW > S.leftW) { S.sfx('hurt'); S.addPopup('TOO HEAVY!', '#ef4444'); S.rightW = 0; }
                }
            } else if (st === 'crane') {
                const prevX = S.crates.length ? S.crates[S.crates.length - 1].x : S.W / 2;
                if (Math.abs(S.cx - prevX) > 65) S.gameOver('Crate Tower Toppled! Height: ' + S.crates.length);
                else { S.crates.push({ x: S.cx, y: S.H - 40 - S.crates.length * 36 }); S.statA++; S.addScore(30, '🏗️ STACK ' + S.crates.length); S.sfx('place'); }
            } else if (st === 'cups') {
                const idx = clamp(Math.floor((x - 140) / 85), 0, 5);
                if (idx === S.targetCup) { S.statA++; S.addScore(25, '🥤 FAST!'); S.sfx('coin'); S.targetCup = rint(0, 5); } else S.sfx('hurt');
            } else if (st === 'sand' || st === 'bridge' || st === 'domino') {
                S.hp = Math.min(100, S.hp + 18); S.statA++; S.addScore(15, '🛡️ REINFORCED!'); S.sfx('place');
            } else { S.tiltV += x < S.W / 2 ? -1.4 : 1.4; }
        },
        onKeyDown(code, key, S) { if (code === 'Space') this.onPointerDown(S.W / 2 + 110, S.H / 2, 0, S); },
        update(dt, S) {
            const st = S.game.cfg.style;
            S.cx = S.W / 2 + Math.sin(S.elapsed * (1.8 + S.statA * 0.1)) * 180;
            if (st === 'unicycle') {
                if (S.keys.ArrowLeft || S.keys.KeyA) S.tiltV -= 4.5 * dt;
                if (S.keys.ArrowRight || S.keys.KeyD) S.tiltV += 4.5 * dt;
                S.tiltV += (Math.sin(S.elapsed * 2.2) * 1.1 + S.tilt * 1.5) * dt; S.tilt += S.tiltV * dt; S.tiltV *= 0.96;
                S.addScore(dt * 18);
                if (Math.abs(S.tilt) > 1.05) S.gameOver('Lost Balance!');
            } else if (st === 'sand' || st === 'bridge' || st === 'domino') {
                S.hp -= (12 + S.statA * 0.4) * dt; S.addScore(dt * 12);
                if (S.hp <= 0) S.gameOver('Structure Collapsed!');
            }
            S.setStats(String(S.statA), st === 'seesaw' ? `${S.rightW}/${S.leftW}` : Math.round(S.hp) + '%');
        },
        render(ctx, S) {
            const st = S.game.cfg.style, W = S.W, H = S.H;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (st === 'seesaw') {
                const ang = clamp((S.rightW - S.leftW) * 0.06, -0.4, 0.4);
                ctx.save(); ctx.translate(W / 2, H - 140); ctx.rotate(ang);
                ctx.fillStyle = S.game.accent; ctx.fillRect(-240, -10, 480, 20);
                ctx.fillStyle = '#ef4444'; ctx.fillRect(-200, -68, 64, 58);
                ctx.fillStyle = '#fff'; ctx.font = '900 26px Outfit'; ctx.fillText(String(S.leftW), -168, -38);
                ctx.fillStyle = '#22c55e'; ctx.fillRect(136, -68, 64, 58);
                ctx.fillStyle = '#fff'; ctx.fillText(String(S.rightW), 168, -38);
                for (let w = 1; w <= 5; w++) {
                    ctx.fillStyle = '#0f172a'; ctx.font = '800 12px Outfit';
                    ctx.fillText('+' + w, (w - 0.5) * 48, 4);
                }
                ctx.restore();
                ctx.fillStyle = '#e2e8f0'; ctx.font = '800 18px Outfit'; ctx.fillText('Click RIGHT side to match Left Weight (' + S.leftW + ')!', W / 2, 70);
            } else if (st === 'crane') {
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(S.cx, 0); ctx.lineTo(S.cx, 90); ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.fillRect(S.cx - 34, 90, 68, 34);
                S.crates.slice(-9).forEach((c, i) => { ctx.fillStyle = S.game.accent; ctx.fillRect(c.x - 34, H - 40 - i * 36, 68, 34); });
            } else if (st === 'cups') {
                for (let i = 0; i < 6; i++) {
                    ctx.fillStyle = i === S.targetCup ? '#4ade80' : '#1e293b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.roundRect(140 + i * 85, H / 2 - 40, 70, 90, 12); ctx.fill(); ctx.stroke();
                }
            } else if (st === 'unicycle') {
                ctx.save(); ctx.translate(W / 2, H - 90); ctx.rotate(S.tilt);
                ctx.strokeStyle = S.game.accent; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -150); ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(0, -150, 22, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            } else {
                ctx.fillStyle = S.game.accent; ctx.fillRect(W / 2 - 140, H - 60 - S.hp * 2.4, 280, S.hp * 2.4);
                ctx.fillStyle = '#fff'; ctx.font = '900 22px Outfit'; ctx.fillText('TAP TO REINFORCE! (' + Math.round(S.hp) + '%)', W / 2, 70);
            }
        }
    };

    // =========================================================================
    // 21. OCEAN_ACTION (Surf, Kayak, Whale, Harbor, Octopus Ink, Reef, Pirate)
    // =========================================================================
    E.ocean_action = {
        init(S) {
            S.p = { x: 150, y: S.H / 2, vy: 0, hp: 4 }; S.objs = []; S.spawnT = 0.5; S.statA = 0; S.inkT = 0;
            S.setStats('0', '❤️❤️❤️❤️');
        },
        onPointerDown(x, y, btn, S) {
            if (S.game.cfg.style === 'squid' || S.game.cfg.style === 'broadside') { S.inkT = 1.0; S.sfx('boom'); S.burst(S.p.x, S.p.y, S.game.accent, 14); }
            else { S.p.vy = -260; S.sfx('jump'); }
        },
        onKeyDown(code, key, S) { if (code === 'Space') this.onPointerDown(S.p.x, S.p.y, 0, S); },
        update(dt, S) {
            const st = S.game.cfg.style, p = S.p, W = S.W, H = S.H;
            if (S.inkT > 0) S.inkT -= dt;
            const ud = ((S.keys.ArrowDown || S.keys.KeyS) ? 1 : 0) - ((S.keys.ArrowUp || S.keys.KeyW) ? 1 : 0);
            const lr = ((S.keys.ArrowRight || S.keys.KeyD) ? 1 : 0) - ((S.keys.ArrowLeft || S.keys.KeyA) ? 1 : 0);
            if (st === 'whale') {
                p.vy += (S.ptr.down || S.keys.ArrowDown ? 380 : -220) * dt; p.vy = clamp(p.vy, -320, 320); p.y = clamp(p.y + p.vy * dt, 40, H - 40);
            } else {
                if (S.ptr.down) { p.x = clamp(p.x + (S.ptr.x - p.x) * 6 * dt, 35, W - 35); p.y = clamp(p.y + (S.ptr.y - p.y) * 6 * dt, 35, H - 35); }
                else { p.x = clamp(p.x + lr * 250 * dt, 35, W - 35); p.y = clamp(p.y + ud * 250 * dt, 35, H - 35); }
            }
            S.addScore(dt * 12); S.spawnT -= dt;
            if (S.spawnT <= 0) {
                S.objs.push({ x: W + 25, y: rand(55, H - 55), good: Math.random() < 0.55, r: 18 });
                S.spawnT = 0.58;
            }
            for (let i = S.objs.length - 1; i >= 0; i--) {
                const o = S.objs[i]; o.x -= (210 + S.score * 0.2) * dt;
                if (dist(p.x, p.y, o.x, o.y) < o.r + 18) {
                    if (o.good || S.inkT > 0) { S.statA++; S.addScore(30, '+30 🌊', o.x, o.y); S.sfx('coin'); S.objs.splice(i, 1); }
                    else { S.objs.splice(i, 1); p.hp--; S.sfx('hurt'); if (p.hp <= 0) S.gameOver('Sunk at Sea!'); }
                } else if (o.x < -30) S.objs.splice(i, 1);
            }
            S.setStats(String(S.statA), '❤️'.repeat(Math.max(0, p.hp)));
        },
        render(ctx, S) {
            ctx.fillStyle = 'rgba(14,165,233,0.18)'; ctx.fillRect(0, S.H / 2, S.W, S.H / 2);
            for (const o of S.objs) {
                ctx.fillStyle = o.good ? '#fde047' : '#ef4444'; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
            }
            if (S.inkT > 0) { ctx.strokeStyle = S.game.accent; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(S.p.x, S.p.y, 65, 0, Math.PI * 2); ctx.stroke(); }
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, S.p.x, S.p.y, 32, { grid: 2, radius: 7, lineWidth: 2.5, face: true });
            } else {
                ctx.fillStyle = S.game.accent; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(S.p.x - 20, S.p.y - 14, 40, 28, 10); ctx.fill(); ctx.stroke();
            }
        }
    };

    // =========================================================================
    // 22. WINTER_SKY (Slalom Ski, Halfpipe Flip, Snowball Fight, Ice Skate, Cloud)
    // =========================================================================
    E.winter_sky = {
        init(S) {
            S.p = { x: S.W / 2, y: S.H - 90, vx: 0, vy: 0, spin: 0, hp: 4 };
            S.items = []; S.balls = []; S.spawnT = 0.5; S.statA = 0;
            S.setStats('0', '❤️❤️❤️❤️');
        },
        onPointerDown(x, y, btn, S) {
            if (S.game.cfg.style === 'snowball') {
                const a = Math.atan2(y - S.p.y, x - S.p.x);
                S.balls.push({ x: S.p.x, y: S.p.y, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460 }); S.sfx('shoot');
            } else { S.p.vy = -340; S.sfx('jump'); }
        },
        onKeyDown(code, key, S) { if (code === 'Space') this.onPointerDown(S.W / 2, 100, 0, S); },
        update(dt, S) {
            const st = S.game.cfg.style, p = S.p, W = S.W, H = S.H;
            const lr = ((S.keys.ArrowRight || S.keys.KeyD) ? 1 : 0) - ((S.keys.ArrowLeft || S.keys.KeyA) ? 1 : 0);
            if (S.ptr.down && st !== 'snowball') p.x = clamp(p.x + (S.ptr.x - p.x) * 7 * dt, 30, W - 30);
            else p.x = clamp(p.x + lr * 310 * dt, 30, W - 30);
            if (st === 'ramp' || st === 'cloud') {
                p.vy += 680 * dt; p.y += p.vy * dt;
                if (p.y > H - 65) { p.y = H - 65; p.vy = 0; if (Math.abs(p.spin) > 2) { S.statA++; S.addScore(50, '🏂 TRICK LAND!'); S.sfx('power'); } p.spin = 0; }
                else if (S.keys.Space || S.ptr.down) p.spin += 7 * dt;
            }
            S.addScore(dt * 12); S.spawnT -= dt;
            if (S.spawnT <= 0) {
                S.items.push({ x: rand(50, W - 50), y: -25, good: Math.random() < 0.55, r: 18 });
                S.spawnT = 0.55;
            }
            for (let i = S.balls.length - 1; i >= 0; i--) {
                const b = S.balls[i]; b.x += b.vx * dt; b.y += b.vy * dt;
                for (let j = S.items.length - 1; j >= 0; j--) if (dist(b.x, b.y, S.items[j].x, S.items[j].y) < 26) {
                    S.statA++; S.addScore(30, '⛄ HIT!', b.x, b.y); S.sfx('hit'); S.items.splice(j, 1); S.balls.splice(i, 1); break;
                }
            }
            for (let i = S.items.length - 1; i >= 0; i--) {
                const it = S.items[i]; it.y += (195 + S.score * 0.18) * dt;
                if (dist(p.x, p.y, it.x, it.y) < 30) {
                    if (it.good) { S.statA++; S.addScore(25, '❄️ +25', it.x, it.y); S.sfx('coin'); S.items.splice(i, 1); }
                    else { S.items.splice(i, 1); p.hp--; S.sfx('hurt'); if (p.hp <= 0) S.gameOver('Wiped out on the Slopes!'); }
                } else if (it.y > H + 30) S.items.splice(i, 1);
            }
            S.setStats(String(S.statA), '❤️'.repeat(Math.max(0, p.hp)));
        },
        render(ctx, S) {
            for (const b of S.balls) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, Math.PI * 2); ctx.fill(); }
            for (const it of S.items) { ctx.fillStyle = it.good ? '#38bdf8' : '#ef4444'; ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill(); }
            ctx.save(); ctx.translate(S.p.x, S.p.y); ctx.rotate(S.p.spin);
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, 0, 0, 34, { grid: 2, radius: 7, lineWidth: 2.5, face: true });
            } else {
                ctx.fillStyle = '#ffffff'; ctx.strokeStyle = S.game.accent; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(-16, -20, 32, 40, 8); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
        }
    };

    // =========================================================================
    // 23. CYBER_HACK (Firewall Sort, Wave Tuner, Reactor Heat, Blink, Matrix, EMP)
    // =========================================================================
    E.cyber_hack = {
        init(S) {
            S.hp = 5; S.statA = 0;
            S.packets = [
                { x: 140, y: 160, virus: true },
                { x: 260, y: 310, virus: false }
            ];
            S.spawnT = 0.45;
            S.tFreq = rand(2, 5); S.tAmp = rand(40, 110); S.freq = 1.5; S.amp = 30;
            S.cores = [35, 40, 30, 45]; S.px = 80; S.py = S.H / 2; S.empR = 0; S.targetHex = 'A7'; S.hexGrid = [];
            this.newHex(S);
            S.setStats('0', '❤️ 5');
        },
        newHex(S) {
            const pool = ['A7','F3','9C','E1','4B','7D','2F','8A','C5','0E','5B','D4'];
            S.hexGrid = pool.sort(() => Math.random() - 0.5); S.targetHex = S.hexGrid[rint(0, 11)];
        },
        onPointerDown(x, y, btn, S) {
            const st = S.game.cfg.style;
            if (st === 'reactor') {
                const idx = clamp(Math.floor((x - 110) / 145), 0, 3);
                S.cores[idx] = Math.max(10, S.cores[idx] - 28); S.statA++; S.addScore(15); S.sfx('hit');
            } else if (st === 'matrix') {
                for (let i = 0; i < 12; i++) {
                    const bx = S.W / 2 - 220 + (i % 4) * 114, by = 130 + Math.floor(i / 4) * 95;
                    if (x >= bx && x <= bx + 100 && y >= by && y <= by + 80) {
                        if (S.hexGrid[i] === S.targetHex) { S.statA++; S.addScore(40, '💻 HACKED!'); S.sfx('power'); this.newHex(S); }
                        else { S.hp--; S.sfx('hurt'); if (S.hp <= 0) S.gameOver('Firewall Lockout!'); }
                    }
                }
            } else if (st === 'blink') {
                S.px = x; S.py = y; S.statA++; S.sfx('jump');
            } else if (st === 'emp') {
                S.empR = 14; S.sfx('power');
            } else { // firewall / prism / dish
                for (let i = S.packets.length - 1; i >= 0; i--) {
                    const pk = S.packets[i];
                    if (dist(x, y, pk.x, pk.y) < 34) {
                        S.packets.splice(i, 1);
                        if (pk.virus) { S.statA++; S.addScore(25, '🛡️ BLOCKED!', pk.x, pk.y); S.sfx('coin'); }
                        else { S.hp--; S.sfx('hurt'); S.addPopup('DELETED GOOD DATA!', '#ef4444'); if (S.hp <= 0) S.gameOver('System Corrupted!'); }
                        return;
                    }
                }
            }
        },
        onKeyDown(code, key, S) { if (code === 'Space') this.onPointerDown(S.W / 2, S.H / 2, 0, S); },
        update(dt, S) {
            const st = S.game.cfg.style, W = S.W, H = S.H;
            if (st === 'signal') {
                if (S.ptr.down) { S.freq = clamp(1 + (S.ptr.x / W) * 5, 1, 6); S.amp = clamp((1 - S.ptr.y / H) * 130, 15, 130); }
                else {
                    S.freq = clamp(S.freq + (((S.keys.ArrowRight || S.keys.KeyD) ? 1 : 0) - ((S.keys.ArrowLeft || S.keys.KeyA) ? 1 : 0)) * 2 * dt, 1, 6);
                    S.amp = clamp(S.amp + (((S.keys.ArrowUp || S.keys.KeyW) ? 1 : 0) - ((S.keys.ArrowDown || S.keys.KeyS) ? 1 : 0)) * 60 * dt, 15, 130);
                }
                const err = Math.abs(S.freq - S.tFreq) * 22 + Math.abs(S.amp - S.tAmp) * 0.7;
                if (err < 14) { S.statA++; S.addScore(100, '📻 SIGNAL LOCKED!'); S.sfx('power'); S.tFreq = rand(1.5, 5.5); S.tAmp = rand(35, 115); }
                S.setStats(String(S.statA), Math.max(0, Math.round(100 - err)) + '%');
                return;
            }
            if (st === 'reactor') {
                S.addScore(dt * 15);
                for (let i = 0; i < 4; i++) { S.cores[i] += rand(7, 15) * dt; if (S.cores[i] >= 100) S.gameOver('Reactor Meltdown on Core ' + (i + 1) + '!'); }
                S.setStats(String(S.statA), Math.round(Math.max(...S.cores)) + '°');
                return;
            }
            if (S.empR > 0) {
                S.empR += 320 * dt;
                for (let i = S.packets.length - 1; i >= 0; i--) if (Math.abs(dist(W / 2, H / 2, S.packets[i].x, S.packets[i].y) - S.empR) < 28) { S.statA++; S.addScore(25); S.packets.splice(i, 1); }
                if (S.empR > 260) S.empR = 0;
            }
            S.spawnT -= dt;
            if (S.spawnT <= 0) {
                S.packets.push({ x: st === 'emp' ? (Math.random() < 0.5 ? 0 : W) : -20, y: rand(60, H - 60), virus: Math.random() < 0.65 });
                S.spawnT = 0.65;
            }
            for (let i = S.packets.length - 1; i >= 0; i--) {
                const pk = S.packets[i];
                if (st === 'emp') { const a = Math.atan2(H / 2 - pk.y, W / 2 - pk.x); pk.x += Math.cos(a) * 140 * dt; pk.y += Math.sin(a) * 140 * dt; if (dist(pk.x, pk.y, W / 2, H / 2) < 26) { S.packets.splice(i, 1); S.hp--; S.sfx('hurt'); if (S.hp <= 0) S.gameOver('Core Breached!'); } }
                else if (st === 'blink') { if (dist(S.px, S.py, pk.x, pk.y) < 30) { S.statA++; S.addScore(30, '✨ DATA!'); S.sfx('coin'); S.packets.splice(i, 1); } else pk.x += 120 * dt; if (pk.x > W + 20) S.packets.splice(i, 1); }
                else {
                    pk.x += 165 * dt;
                    if (pk.x > W - 25) {
                        S.packets.splice(i, 1);
                        if (pk.virus) { S.hp--; S.sfx('hurt'); if (S.hp <= 0) S.gameOver('Firewall Breached!'); }
                        else { S.addScore(15); }
                    }
                }
            }
            S.setStats(String(S.statA), '❤️'.repeat(Math.max(0, S.hp)));
        },
        render(ctx, S) {
            const st = S.game.cfg.style, W = S.W, H = S.H;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (st === 'signal') {
                const drawW = (freq, amp, col) => { ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); for (let x = 20; x < W - 20; x += 6) { const y = H / 2 + Math.sin(x * 0.015 * freq + S.elapsed * 3) * amp; x === 20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); };
                drawW(S.tFreq, S.tAmp, '#fde047'); drawW(S.freq, S.amp, '#22d3ee');
                ctx.fillStyle = '#fff'; ctx.font = '800 16px Outfit'; ctx.fillText('DRAG OR USE WASD TO MATCH THE GOLD WAVE!', W / 2, 46);
            } else if (st === 'reactor') {
                S.cores.forEach((v, i) => {
                    const x = 120 + i * 145;
                    ctx.fillStyle = '#1e293b'; ctx.fillRect(x, 80, 90, 300);
                    ctx.fillStyle = v > 75 ? '#ef4444' : '#22c55e'; ctx.fillRect(x + 8, 380 - v * 2.9, 74, v * 2.9);
                    ctx.fillStyle = '#fff'; ctx.font = '800 18px Outfit'; ctx.fillText('CORE ' + (i + 1), x + 45, 410);
                });
            } else if (st === 'matrix') {
                ctx.fillStyle = '#4ade80'; ctx.font = '900 32px monospace'; ctx.fillText('DECRYPT TARGET: [ ' + S.targetHex + ' ]', W / 2, 68);
                S.hexGrid.forEach((code, i) => {
                    const bx = W / 2 - 220 + (i % 4) * 114, by = 130 + Math.floor(i / 4) * 95;
                    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.roundRect(bx, by, 100, 80, 10); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#4ade80'; ctx.font = '900 24px monospace'; ctx.fillText(code, bx + 50, by + 40);
                });
            } else {
                if (st === 'emp') {
                    ctx.fillStyle = S.game.accent; ctx.beginPath(); ctx.arc(W / 2, H / 2, 24, 0, Math.PI * 2); ctx.fill();
                    if (S.empR > 0) { ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W / 2, H / 2, S.empR, 0, Math.PI * 2); ctx.stroke(); }
                } else if (st === 'blink') {
                    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(S.px, S.py, 16, 0, Math.PI * 2); ctx.fill();
                } else {
                    ctx.fillStyle = 'rgba(74, 222, 128, 0.22)'; ctx.fillRect(W - 36, 20, 22, H - 40);
                    ctx.strokeStyle = S.game.accent; ctx.lineWidth = 4; ctx.strokeRect(W - 36, 20, 22, H - 40);
                }
                for (const pk of S.packets) {
                    ctx.fillStyle = pk.virus ? '#ef4444' : '#4ade80';
                    ctx.beginPath(); ctx.roundRect(pk.x - 16, pk.y - 16, 32, 32, 8); ctx.fill();
                    ctx.fillStyle = '#0f172a'; ctx.font = 'bold 14px monospace'; ctx.fillText(pk.virus ? '!' : 'OK', pk.x, pk.y + 1);
                }
            }
        }
    };

    // =========================================================================
    // 24. RHYTHM_DODGE (Laser Floor, Anvils, Saws, Trains, Spotlight, Fences)
    // =========================================================================
    E.rhythm_dodge = {
        init(S) {
            S.p = { x: S.W / 2, y: S.H - 70, vy: 0, hp: 4 };
            S.haz = []; S.gems = []; S.spawnT = 0.5; S.statA = 0; S.spot = { x: S.W / 2, y: S.H / 2, r: 78, t: 3.5 };
            S.setStats('0', '❤️❤️❤️❤️');
        },
        onPointerDown(x, y, btn, S) {
            if (S.game.cfg.style === 'fences') { S.p.vy = -420; S.sfx('jump'); }
        },
        onKeyDown(code, key, S) { if (code === 'Space' && S.game.cfg.style === 'fences') { S.p.vy = -420; S.sfx('jump'); } },
        update(dt, S) {
            const st = S.game.cfg.style, p = S.p, W = S.W, H = S.H;
            let dx = ((S.keys.ArrowRight || S.keys.KeyD) ? 1 : 0) - ((S.keys.ArrowLeft || S.keys.KeyA) ? 1 : 0);
            let dy = ((S.keys.ArrowDown || S.keys.KeyS) ? 1 : 0) - ((S.keys.ArrowUp || S.keys.KeyW) ? 1 : 0);
            if (S.ptr.down && st !== 'fences') { p.x = clamp(p.x + (S.ptr.x - p.x) * 8 * dt, 24, W - 24); if (st !== 'falling') p.y = clamp(p.y + (S.ptr.y - p.y) * 8 * dt, 24, H - 24); }
            else if (st !== 'fences') { p.x = clamp(p.x + dx * 290 * dt, 24, W - 24); if (st !== 'falling') p.y = clamp(p.y + dy * 290 * dt, 24, H - 24); }
            else { p.vy += 900 * dt; p.y = Math.min(H - 60, p.y + p.vy * dt); p.x = 140; }

            S.addScore(dt * 15);
            if (st === 'spotlight') {
                S.spot.t -= dt;
                if (S.spot.t <= 0) {
                    if (dist(p.x, p.y, S.spot.x, S.spot.y) <= S.spot.r) { S.statA++; S.addScore(50, '🌟 SAFE!'); S.sfx('power'); }
                    else { p.hp--; S.sfx('hurt'); if (p.hp <= 0) S.gameOver('Missed the Spotlight!'); }
                    S.spot = { x: rand(110, W - 110), y: rand(95, H - 95), r: Math.max(46, 78 - S.statA * 2), t: Math.max(1.4, 3.0 - S.statA * 0.1) };
                }
                S.setStats(String(S.statA), '❤️'.repeat(Math.max(0, p.hp)));
                return;
            }
            S.spawnT -= dt;
            if (S.spawnT <= 0) {
                if (st === 'falling') S.haz.push({ x: rand(40, W - 40), y: -25, vx: 0, vy: rand(220, 340), r: 22 });
                else if (st === 'fences' || st === 'lanes' || st === 'crusher') S.haz.push({ x: W + 25, y: st === 'lanes' ? 75 + rint(0, 4) * 82 : H - 62, vx: -280, vy: 0, r: 22 });
                else { const a = rand(0, 6.28); S.haz.push({ x: Math.random() < 0.5 ? -20 : W + 20, y: rand(40, H - 40), vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 18 }); }
                if (Math.random() < 0.45) S.gems.push({ x: rand(60, W - 60), y: st === 'falling' ? H - 70 : rand(60, H - 60) });
                S.spawnT = Math.max(0.28, 0.72 - S.score * 0.001);
            }
            for (let i = S.gems.length - 1; i >= 0; i--) {
                if (dist(p.x, p.y, S.gems[i].x, S.gems[i].y) < 28) { S.statA++; S.addScore(25, '⭐ +25'); S.sfx('coin'); S.gems.splice(i, 1); }
            }
            for (let i = S.haz.length - 1; i >= 0; i--) {
                const h = S.haz[i]; h.x += h.vx * dt; h.y += h.vy * dt;
                if (dist(p.x, p.y, h.x, h.y) < h.r + 14) { S.haz.splice(i, 1); p.hp--; S.sfx('hurt'); S.burst(p.x, p.y, '#ef4444', 12); if (p.hp <= 0) S.gameOver('Knocked out by Hazard!'); }
                else if (h.x < -50 || h.x > W + 50 || h.y < -50 || h.y > H + 50) S.haz.splice(i, 1);
            }
            S.setStats(String(S.statA), '❤️'.repeat(Math.max(0, p.hp)));
        },
        render(ctx, S) {
            if (S.game.cfg.style === 'spotlight') {
                ctx.fillStyle = 'rgba(250,204,21,0.28)'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(S.spot.x, S.spot.y, S.spot.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            for (const g of S.gems) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(g.x, g.y, 10, 0, Math.PI * 2); ctx.fill(); }
            for (const h of S.haz) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill(); }
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, S.p.x, S.p.y, 32, { grid: 2, radius: 7, lineWidth: 2.5, face: true });
            } else {
                ctx.fillStyle = S.game.accent; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(S.p.x, S.p.y, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
        }
    };

    // =========================================================================
    // 25. PARTY_CHAOS (Trampoline Flip, Pogo, Cart, Cat Laser, Paper Toss, Eggs, Keepy-Uppy!)
    // =========================================================================
    E.party_chaos = {
        init(S) {
            const st = S.game.cfg.style;
            S.p = { x: S.W / 2, y: S.H - 80, vx: 0, vy: -380, ang: 0 };
            S.dot = { x: rand(80, S.W - 80), y: rand(80, S.H - 80), t: 2.2 };
            S.balloons = [{ x: S.W / 2, y: 120, vx: 55, vy: 0 }];
            S.eggs = []; S.wind = rand(-95, 95); S.paper = null; S.statA = 0; S.lives = 5; S.spawnT = 0.5;
            S.setStats('0', '❤️❤️❤️❤️❤️');
        },
        onPointerDown(x, y, btn, S) {
            const st = S.game.cfg.style;
            if (st === 'cat') {
                if (dist(x, y, S.dot.x, S.dot.y) < 42) { S.statA++; S.addScore(35, '🐱 POUNCE!', S.dot.x, S.dot.y); S.sfx('coin'); S.dot = { x: rand(70, S.W - 70), y: rand(70, S.H - 70), t: Math.max(0.95, 2.2 - S.statA * 0.03) }; }
            } else if (st === 'keepyuppy') {
                for (const b of S.balloons) if (dist(x, y, b.x, b.y) < 48) { b.vy = -340; b.vx = (b.x - x) * 4; S.statA++; S.addScore(15, '🎈 BOOP!', b.x, b.y); S.sfx('jump'); if (S.statA % 10 === 0 && S.balloons.length < 3) S.balloons.push({ x: rand(120, S.W - 120), y: 90, vx: rand(-60, 60), vy: 0 }); }
            } else if (st === 'papertoss' || st === 'cannon') {
                S.paper = { x: S.W / 2, y: S.H - 45, vx: (x - S.W / 2) * 2.2, vy: -460 }; S.sfx('shoot');
            }
        },
        update(dt, S) {
            const st = S.game.cfg.style, p = S.p, W = S.W, H = S.H;
            if (st === 'trampoline' || st === 'pogo') {
                const hold = S.keys.Space || S.ptr.down;
                const lr = ((S.keys.ArrowRight || S.keys.KeyD) ? 1 : 0) - ((S.keys.ArrowLeft || S.keys.KeyA) ? 1 : 0);
                p.x = clamp(p.x + lr * 260 * dt, 60, W - 60);
                p.vy += 680 * dt; p.y += p.vy * dt;
                if (hold && p.y < H - 90) p.ang += 8.2 * dt;
                if (p.y >= H - 70) {
                    const norm = Math.abs(Math.atan2(Math.sin(p.ang), Math.cos(p.ang)));
                    if (norm > 1.25 && S.statA > 0) { S.lives--; S.sfx('hurt'); S.addPopup('💥 FACEPLANT!', '#ef4444'); if (S.lives <= 0) S.gameOver('Trampoline Wipeout!'); }
                    else { const flips = Math.round(Math.abs(p.ang) / (Math.PI * 2)); if (flips > 0) { S.statA += flips; S.addScore(flips * 40, `🤸 ${flips}x FLIP!`); S.sfx('power'); } }
                    p.y = H - 70; p.vy = -440 - Math.min(180, S.statA * 8); p.ang = 0; S.sfx('jump');
                }
            } else if (st === 'cat') {
                S.dot.t -= dt;
                if (S.dot.t <= 0) { S.dot = { x: rand(70, W - 70), y: rand(70, H - 70), t: Math.max(0.95, 2.2 - S.statA * 0.03) }; S.lives--; if (S.lives <= 0) S.gameOver('The Laser Dot Got Away! Pounces: ' + S.statA); }
            } else if (st === 'keepyuppy') {
                for (const b of S.balloons) {
                    b.vy += 205 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
                    if (b.x < 30 || b.x > W - 30) b.vx *= -1;
                    if (b.y > H - 25) { S.gameOver('A Balloon Touched the Floor! Boops: ' + S.statA); return; }
                }
            } else if (st === 'papertoss' || st === 'cannon') {
                if (S.paper) {
                    S.paper.vx += S.wind * dt; S.paper.vy += 420 * dt; S.paper.x += S.paper.vx * dt; S.paper.y += S.paper.vy * dt;
                    if (dist(S.paper.x, S.paper.y, W / 2, 130) < 50) { S.statA++; S.addScore(50, '🗑️ SWISH!'); S.sfx('power'); S.paper = null; S.wind = rand(-95, 95); }
                    else if (S.paper.y > H || S.paper.x < 0 || S.paper.x > W) { S.paper = null; S.lives--; S.sfx('hurt'); if (S.lives <= 0) S.gameOver('Out of Tries! Swishes: ' + S.statA); }
                }
            } else { // eggs / cart
                const lr = ((S.keys.ArrowRight || S.keys.KeyD) ? 1 : 0) - ((S.keys.ArrowLeft || S.keys.KeyA) ? 1 : 0);
                p.x = S.ptr.down ? clamp(S.ptr.x, 40, W - 40) : clamp(p.x + lr * 340 * dt, 40, W - 40);
                S.spawnT -= dt; if (S.spawnT <= 0) { S.eggs.push({ x: rand(60, W - 60), y: -20, vy: rand(180, 270) }); S.spawnT = 0.65; }
                for (let i = S.eggs.length - 1; i >= 0; i--) {
                    const eg = S.eggs[i]; eg.y += eg.vy * dt;
                    if (Math.abs(eg.x - p.x) < 44 && Math.abs(eg.y - (H - 55)) < 26) { S.statA++; S.addScore(25, '🥚 CAUGHT!'); S.sfx('coin'); S.eggs.splice(i, 1); }
                    else if (eg.y > H + 20) { S.eggs.splice(i, 1); S.lives--; S.sfx('hurt'); if (S.lives <= 0) S.gameOver('Too Many Splat Eggs!'); }
                }
            }
            S.setStats(String(S.statA), st === 'papertoss' ? '💨 ' + Math.round(S.wind) : '❤️'.repeat(Math.max(0, S.lives)));
        },
        render(ctx, S) {
            const st = S.game.cfg.style, W = S.W, H = S.H;
            if (st === 'trampoline' || st === 'pogo') {
                ctx.fillStyle = '#38bdf8'; ctx.fillRect(W / 2 - 140, H - 46, 280, 16);
                ctx.save(); ctx.translate(S.p.x, S.p.y); ctx.rotate(S.p.ang);
                if (global.CubeSkin && global.CubeSkin.isCustom()) {
                    global.CubeSkin.drawCube2D(ctx, 0, 0, 38, { grid: 2, radius: 8, lineWidth: 2.5, face: true });
                } else {
                    ctx.fillStyle = S.game.accent; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.roundRect(-18, -24, 36, 48, 10); ctx.fill(); ctx.stroke();
                }
                ctx.restore();
            } else if (st === 'cat') {
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(S.dot.x, S.dot.y, 14, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(239,68,68,0.45)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(S.dot.x, S.dot.y, 26, 0, Math.PI * 2); ctx.stroke();
            } else if (st === 'keepyuppy') {
                for (const b of S.balloons) { ctx.fillStyle = S.game.accent; ctx.beginPath(); ctx.arc(b.x, b.y, 28, 0, Math.PI * 2); ctx.fill(); }
            } else if (st === 'papertoss' || st === 'cannon') {
                ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(W / 2, 130, 36, 0, Math.PI * 2); ctx.stroke();
                if (S.paper) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(S.paper.x, S.paper.y, 12, 0, Math.PI * 2); ctx.fill(); }
                ctx.fillStyle = '#94a3b8'; ctx.font = '800 18px Outfit'; ctx.textAlign = 'center'; ctx.fillText('CLICK ABOVE TO TOSS! WIND: ' + Math.round(S.wind), W / 2, H - 18);
            } else {
                for (const eg of S.eggs) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(eg.x, eg.y, 14, 0, Math.PI * 2); ctx.fill(); }
                ctx.fillStyle = S.game.accent; ctx.beginPath(); ctx.roundRect(S.p.x - 42, H - 65, 84, 24, 10); ctx.fill();
            }
        }
    };

    // =========================================================================
    // 26–35. 10 BRAND-NEW UNIQUE MINI-ENGINES (ZERO CLONES / ZERO OVERLAP!)
    // mirror_optics, star_constellation, sonar_ping, clockwork_gears,
    // sand_physics, sheep_herder, logic_gates, bot_programmer, sym_mirror, pipe_valves
    // =========================================================================

    // 26. MIRROR_OPTICS (Prism Light Lab — 45° laser reflection bench)
    E.mirror_optics = {
        LEVELS: [
            { emit: [0, 2, 1, 0], targets: [[5, 0]], walls: [[3, 2]], hint: 'Place / at (2,2) and \\ at (2,0) — or route around the block!' },
            { emit: [0, 1, 1, 0], targets: [[6, 3]], walls: [[3, 1], [3, 2]], hint: 'Bounce down past the obsidian wall and over to the crystal!' },
            { emit: [0, 4, 1, 0], targets: [[2, 0], [6, 0]], walls: [[4, 4], [4, 2]], hint: 'Bounce up through the top crystal so the beam passes right into the second!' },
            { emit: [0, 0, 1, 0], targets: [[6, 4], [1, 4]], walls: [[3, 0], [3, 1], [3, 3]], hint: 'Zig-zag around the central barrier to light BOTH prisms!' },
            { emit: [0, 2, 1, 0], targets: [[6, 0], [6, 4]], walls: [[2, 2], [4, 1], [4, 3]], hint: 'Thread the laser cleanly through the maze to hit both targets!' }
        ],
        init(S) {
            S.lvl = 0; S.cols = 7; S.rows = 5; S.cell = 74;
            S.ox = Math.floor((S.W - S.cols * S.cell) / 2); S.oy = 66;
            this.loadLevel(S, 0);
        },
        loadLevel(S, idx) {
            S.lvl = idx;
            const lv = this.LEVELS[idx % this.LEVELS.length];
            S.lv = lv;
            S.grid = Array.from({ length: S.rows }, () => new Array(S.cols).fill(0));
            for (const [wc, wr] of lv.walls) S.grid[wr][wc] = 9;
            S.beam = []; S.lit = new Set();
            this.trace(S);
        },
        trace(S) {
            const lv = S.lv;
            let [c, r, dc, dr] = lv.emit;
            const pts = [[S.ox + (c - 0.35) * S.cell, S.oy + (r + 0.5) * S.cell]];
            const lit = new Set();
            const seen = new Set();
            for (let step = 0; step < 48; step++) {
                if (c < 0 || c >= S.cols || r < 0 || r >= S.rows) break;
                const key = `${c},${r},${dc},${dr}`;
                if (seen.has(key)) break;
                seen.add(key);
                const cellVal = S.grid[r][c];
                if (cellVal === 9) break;
                pts.push([S.ox + (c + 0.5) * S.cell, S.oy + (r + 0.5) * S.cell]);
                lv.targets.forEach(([tc, tr], ti) => { if (tc === c && tr === r) lit.add(ti); });
                if (cellVal === 1) { const ndc = -dr, ndr = -dc; dc = ndc; dr = ndr; } // '/'
                else if (cellVal === 2) { const ndc = dr, ndr = dc; dc = ndc; dr = ndr; } // '\'
                c += dc; r += dr;
            }
            if (c < 0 || c >= S.cols || r < 0 || r >= S.rows) {
                pts.push([S.ox + (c + 0.5 - dc * 0.45) * S.cell, S.oy + (r + 0.5 - dr * 0.45) * S.cell]);
            }
            S.beam = pts; S.lit = lit;
            S.setStats(String(S.lvl + 1), `${lit.size}/${lv.targets.length}`);
            if (lit.size === lv.targets.length) {
                S.addScore(150, '🔬 PRISM LIT! +150'); S.sfx('power');
                this.loadLevel(S, S.lvl + 1);
            }
        },
        onPointerDown(x, y, btn, S) {
            const c = Math.floor((x - S.ox) / S.cell), r = Math.floor((y - S.oy) / S.cell);
            if (c < 0 || c >= S.cols || r < 0 || r >= S.rows) return;
            if (S.grid[r][c] === 9) return;
            if (S.lv.targets.some(([tc, tr]) => tc === c && tr === r)) return;
            S.grid[r][c] = (S.grid[r][c] + 1) % 3;
            S.sfx('place');
            this.trace(S);
        },
        update() {},
        render(ctx, S) {
            const { ox, oy, cell, cols, rows, lv } = S;
            ctx.fillStyle = '#c4b5fd'; ctx.font = '800 14px Outfit'; ctx.textAlign = 'center';
            ctx.fillText(`STAGE ${S.lvl + 1} • Click squares to cycle Empty → / → \\ mirrors • Light every crystal!`, S.W / 2, 34);
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
                const x = ox + c * cell, y = oy + r * cell, v = S.grid[r][c];
                ctx.fillStyle = v === 9 ? '#334155' : '#111827';
                ctx.strokeStyle = '#312e81'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(x + 3, y + 3, cell - 6, cell - 6, 8); ctx.fill(); ctx.stroke();
                if (v === 1 || v === 2) {
                    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
                    ctx.beginPath();
                    if (v === 1) { ctx.moveTo(x + 14, y + cell - 14); ctx.lineTo(x + cell - 14, y + 14); }
                    else { ctx.moveTo(x + 14, y + 14); ctx.lineTo(x + cell - 14, y + cell - 14); }
                    ctx.stroke();
                }
            }
            // Emitter
            const [ec, er] = lv.emit;
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath(); ctx.roundRect(ox - 24, oy + er * cell + 18, 28, cell - 36, 6); ctx.fill();
            // Beam
            if (S.beam.length > 1) {
                ctx.strokeStyle = 'rgba(244,63,94,0.35)'; ctx.lineWidth = 12;
                ctx.beginPath(); S.beam.forEach(([bx, by], i) => i ? ctx.lineTo(bx, by) : ctx.moveTo(bx, by)); ctx.stroke();
                ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 3.5;
                ctx.beginPath(); S.beam.forEach(([bx, by], i) => i ? ctx.lineTo(bx, by) : ctx.moveTo(bx, by)); ctx.stroke();
            }
            // Targets
            lv.targets.forEach(([tc, tr], ti) => {
                const cx = ox + (tc + 0.5) * cell, cy = oy + (tr + 0.5) * cell, on = S.lit.has(ti);
                ctx.fillStyle = on ? '#4ade80' : '#a855f7';
                ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('💎', cx, cy + 1);
            });
        }
    };

    // 27. STAR_CONSTELLATION (Star Weaver — Euler-path single-stroke constellation tracer)
    E.star_constellation = {
        PATTERNS: [
            { name: 'Lyra Triangle', pts: [[260, 140], [520, 140], [390, 355], [390, 225]], edges: [[0,1],[1,2],[2,0],[0,3],[3,1]] },
            { name: 'Orion House', pts: [[240, 360], [540, 360], [540, 190], [240, 190], [390, 88]], edges: [[0,1],[1,2],[2,3],[3,0],[3,4],[4,2],[0,2],[1,3]] },
            { name: 'Gemini Bowtie', pts: [[200, 130], [200, 360], [390, 245], [580, 130], [580, 360]], edges: [[0,1],[1,2],[2,0],[2,3],[3,4],[4,2]] },
            { name: 'Draco Crown', pts: [[180, 330], [270, 145], [390, 265], [510, 145], [600, 330], [390, 385]], edges: [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[2,5]] }
        ],
        init(S) { S.idx = 0; this.loadPattern(S, 0); },
        loadPattern(S, idx) {
            S.idx = idx;
            const pat = this.PATTERNS[idx % this.PATTERNS.length];
            S.pat = pat; S.cur = -1; S.used = new Set(); S.trail = [];
            S.setStats(pat.name.split(' ')[0], `0/${pat.edges.length}`);
        },
        edgeKey(a, b) { return a < b ? `${a}-${b}` : `${b}-${a}`; },
        onPointerDown(x, y, btn, S) {
            // Reset button top-right
            if (x >= S.W - 135 && x <= S.W - 18 && y >= 14 && y <= 48) { this.loadPattern(S, S.idx); S.sfx('hit'); return; }
            let hit = -1;
            S.pat.pts.forEach(([px, py], i) => { if (dist(x, y, px, py) < 30) hit = i; });
            if (hit < 0) return;
            if (S.cur < 0) { S.cur = hit; S.trail = [hit]; S.sfx('place'); return; }
            if (hit === S.cur) return;
            const ek = this.edgeKey(S.cur, hit);
            const exists = S.pat.edges.some(([a, b]) => this.edgeKey(a, b) === ek);
            if (!exists || S.used.has(ek)) { S.sfx('hurt'); S.addPopup('Try an unlit star line!', '#f87171', x, y - 20); return; }
            S.used.add(ek); S.cur = hit; S.trail.push(hit); S.sfx('coin');
            S.setStats(S.pat.name.split(' ')[0], `${S.used.size}/${S.pat.edges.length}`);
            if (S.used.size === S.pat.edges.length) {
                S.addScore(150, `✨ ${S.pat.name.toUpperCase()} COMPLETE!`); S.sfx('power');
                this.loadPattern(S, S.idx + 1);
            }
        },
        update() {},
        render(ctx, S) {
            const { pat, used, cur } = S;
            ctx.fillStyle = '#fde047'; ctx.font = '800 15px Outfit'; ctx.textAlign = 'left';
            ctx.fillText(`✨ ${pat.name} — Trace every dashed line once without lifting!`, 20, 32);
            ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.roundRect(S.W - 135, 14, 117, 34, 9); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '800 13px Outfit'; ctx.textAlign = 'center'; ctx.fillText('🔄 Reset Trace', S.W - 76, 36);
            for (const [a, b] of pat.edges) {
                const [ax, ay] = pat.pts[a], [bx, by] = pat.pts[b];
                const done = used.has(this.edgeKey(a, b));
                ctx.strokeStyle = done ? '#fde047' : 'rgba(148,163,184,0.45)';
                ctx.lineWidth = done ? 6 : 3;
                ctx.setLineDash(done ? [] : [8, 8]);
                ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
            }
            ctx.setLineDash([]);
            pat.pts.forEach(([px, py], i) => {
                ctx.fillStyle = i === cur ? '#38bdf8' : '#fef08a';
                ctx.beginPath(); ctx.arc(px, py, i === cur ? 17 : 13, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
            });
        }
    };

    // 28. SONAR_PING (Deep Sea Sonar — pitch-black abyss echolocation)
    E.sonar_ping = {
        init(S) {
            S.sub = { x: S.W / 2, y: S.H / 2, hp: 3, inv: 0 };
            S.rings = []; S.chests = []; S.fish = []; S.got = 0;
            for (let i = 0; i < 4; i++) S.chests.push({ x: rand(70, S.W - 70), y: rand(70, S.H - 70), vis: 0 });
            for (let i = 0; i < 4; i++) S.fish.push({ x: rand(60, S.W - 60), y: rand(60, S.H - 60), vx: rand(-65, 65), vy: rand(-65, 65), vis: 0 });
            this.ping(S);
            S.setStats('0', '❤️❤️❤️');
        },
        ping(S) {
            if (S.rings.length > 3) return;
            S.rings.push({ x: S.sub.x, y: S.sub.y, r: 10 });
            S.sfx('tone', 880);
        },
        onPointerDown(x, y, btn, S) { this.ping(S); },
        onKeyDown(code, key, S) { if (code === 'Space') this.ping(S); },
        update(dt, S) {
            const p = S.sub, W = S.W, H = S.H;
            let dx = ((S.keys.ArrowRight || S.keys.KeyD) ? 1 : 0) - ((S.keys.ArrowLeft || S.keys.KeyA) ? 1 : 0);
            let dy = ((S.keys.ArrowDown || S.keys.KeyS) ? 1 : 0) - ((S.keys.ArrowUp || S.keys.KeyW) ? 1 : 0);
            if (S.ptr.down && !dx && !dy) { const d = dist(p.x, p.y, S.ptr.x, S.ptr.y); if (d > 14) { dx = (S.ptr.x - p.x) / d; dy = (S.ptr.y - p.y) / d; } }
            const l = Math.hypot(dx, dy);
            if (l > 0.01) { p.x = clamp(p.x + (dx / l) * 185 * dt, 24, W - 24); p.y = clamp(p.y + (dy / l) * 185 * dt, 52, H - 24); }
            if (p.inv > 0) p.inv -= dt;
            for (let i = S.rings.length - 1; i >= 0; i--) {
                const rg = S.rings[i]; rg.r += 340 * dt;
                for (const c of S.chests) if (Math.abs(dist(rg.x, rg.y, c.x, c.y) - rg.r) < 22) c.vis = 1;
                for (const f of S.fish) if (Math.abs(dist(rg.x, rg.y, f.x, f.y) - rg.r) < 22) f.vis = 1;
                if (rg.r > 420) S.rings.splice(i, 1);
            }
            for (const c of S.chests) {
                c.vis = Math.max(0, c.vis - dt * 0.38);
                if (dist(p.x, p.y, c.x, c.y) < 28) {
                    S.got++; S.addScore(65, '💰 CHEST!', c.x, c.y); S.sfx('coin');
                    c.x = rand(70, W - 70); c.y = rand(70, H - 70); c.vis = 0;
                }
            }
            for (const f of S.fish) {
                f.vis = Math.max(0, f.vis - dt * 0.42);
                f.x += f.vx * dt; f.y += f.vy * dt;
                if (f.x < 30 || f.x > W - 30) f.vx *= -1;
                if (f.y < 55 || f.y > H - 30) f.vy *= -1;
                if (p.inv <= 0 && dist(p.x, p.y, f.x, f.y) < 26) {
                    p.hp--; p.inv = 1.4; f.vis = 1; S.sfx('hurt');
                    if (p.hp <= 0) S.gameOver(`Bitten by Abyss Anglerfish! Chests: ${S.got}`);
                }
            }
            S.setStats(String(S.got), '❤️'.repeat(Math.max(0, p.hp)));
        },
        render(ctx, S) {
            ctx.fillStyle = '#01040c'; ctx.fillRect(0, 0, S.W, S.H);
            ctx.fillStyle = '#38bdf8'; ctx.font = '800 13px Outfit'; ctx.textAlign = 'center';
            ctx.fillText('📡 Press SPACE or CLICK to emit Sonar Ping — reveal hidden chests & anglerfish!', S.W / 2, 26);
            for (const rg of S.rings) {
                const a = Math.max(0, 1 - rg.r / 420);
                ctx.strokeStyle = `rgba(34,211,238,${a.toFixed(2)})`; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const c of S.chests) if (c.vis > 0.04) { ctx.globalAlpha = c.vis; ctx.fillText('🧰', c.x, c.y); }
            for (const f of S.fish) if (f.vis > 0.04) { ctx.globalAlpha = f.vis; ctx.fillText('🐟', f.x, f.y); }
            ctx.globalAlpha = 1;
            ctx.fillStyle = '#22d3ee'; ctx.beginPath(); ctx.arc(S.sub.x, S.sub.y, 16, 0, Math.PI * 2); ctx.fill();
            ctx.fillText('🤿', S.sub.x, S.sub.y);
        }
    };

    // 29. CLOCKWORK_GEARS (Clockwork Gears — real gear-meshing transmission puzzle)
    E.clockwork_gears = {
        STAGES: [
            { wantDir: 1, pegs: [[260, 240], [385, 240], [510, 240], [385, 130]] },
            { wantDir: -1, pegs: [[250, 240], [360, 170], [470, 240], [360, 315], [560, 240]] },
            { wantDir: 1, pegs: [[250, 185], [250, 305], [380, 245], [505, 185], [505, 305]] }
        ],
        SIZES: [0, 38, 52, 68],
        init(S) { S.stg = 0; S.spinT = 0; this.loadStage(S, 0); },
        loadStage(S, idx) {
            S.stg = idx;
            const st = this.STAGES[idx % this.STAGES.length];
            S.wantDir = st.wantDir;
            S.gears = [
                { x: 135, y: 245, r: 54, fixed: 'motor', dir: 1 },
                ...st.pegs.map(([x, y]) => ({ x, y, sz: 0, r: 0, dir: 0 })),
                { x: 645, y: 245, r: 54, fixed: 'goal', dir: 0 }
            ];
            this.solveMesh(S);
        },
        solveMesh(S) {
            S.gears.forEach(g => { g.dir = g.fixed === 'motor' ? 1 : 0; });
            S.jammed = false;
            const q = [0];
            while (q.length) {
                const i = q.shift(), a = S.gears[i];
                for (let j = 0; j < S.gears.length; j++) {
                    if (i === j) continue;
                    const b = S.gears[j];
                    if (b.r <= 0) continue;
                    const d = dist(a.x, a.y, b.x, b.y);
                    if (d <= a.r + b.r + 12 && d >= Math.abs(a.r - b.r) + 12) {
                        const expect = -a.dir;
                        if (b.dir === 0) { b.dir = expect; q.push(j); }
                        else if (b.dir !== expect) S.jammed = true;
                    }
                }
            }
            const goal = S.gears[S.gears.length - 1];
            S.setStats(String(S.stg + 1), S.jammed ? 'JAM!' : (goal.dir === S.wantDir ? 'SYNC!' : (S.wantDir > 0 ? 'Need CW' : 'Need CCW')));
            if (!S.jammed && goal.dir === S.wantDir) {
                S.addScore(160, '⚙️ CHIME DRIVEN! +160'); S.sfx('power');
                this.loadStage(S, S.stg + 1);
            }
        },
        onPointerDown(x, y, btn, S) {
            for (const g of S.gears) {
                if (g.fixed) continue;
                if (dist(x, y, g.x, g.y) <= Math.max(30, g.r)) {
                    g.sz = (g.sz + 1) % this.SIZES.length;
                    g.r = this.SIZES[g.sz];
                    S.sfx('place');
                    this.solveMesh(S);
                    return;
                }
            }
        },
        update(dt, S) { if (!S.jammed) S.spinT += dt * 1.8; },
        drawGear(ctx, g, ang, col) {
            ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(ang);
            ctx.fillStyle = col; ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 2.5;
            const teeth = Math.max(8, Math.round(g.r / 5));
            ctx.beginPath();
            for (let i = 0; i < teeth * 2; i++) {
                const a = (i / (teeth * 2)) * Math.PI * 2;
                const rad = i % 2 === 0 ? g.r : g.r - 8;
                i ? ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#1c1917'; ctx.beginPath(); ctx.arc(0, 0, g.r * 0.28, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        },
        render(ctx, S) {
            ctx.fillStyle = '#fde68a'; ctx.font = '800 14px Outfit'; ctx.textAlign = 'center';
            ctx.fillText(`⚙️ STAGE ${S.stg + 1} • Click empty pegs to cycle Small / Med / Large gears • Drive Chime ${S.wantDir > 0 ? '↻ CW' : '↺ CCW'}!`, S.W / 2, 34);
            for (const g of S.gears) {
                if (g.r > 0) {
                    const col = g.fixed === 'motor' ? '#22c55e' : (g.fixed === 'goal' ? '#f59e0b' : (g.dir ? '#38bdf8' : '#64748b'));
                    this.drawGear(ctx, g, S.spinT * g.dir * (50 / g.r), col);
                } else {
                    ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(g.x, g.y, 16, 0, Math.PI * 2); ctx.fill();
                    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.stroke();
                }
            }
            ctx.fillStyle = '#fff'; ctx.font = '900 13px Outfit';
            ctx.fillText('MOTOR ↻', 135, 326);
            ctx.fillText(S.wantDir > 0 ? 'GOAL ↻ CW' : 'GOAL ↺ CCW', 645, 326);
        }
    };

    // 30. SAND_PHYSICS (Falling Sand Lab — live cellular automata water/sand/stone/seed)
    E.sand_physics = {
        init(S) {
            S.gw = 78; S.gh = 44; S.cell = 10;
            S.brush = 3; // 1=Sand, 2=Water, 3=Stone, 0=Erase
            S.blooms = 0; S.dripT = 0;
            this.resetStage(S);
        },
        resetStage(S) {
            // 0=air, 1=sand, 2=water, 3=stone, 4=seed, 5=bloom
            S.cells = new Uint8Array(S.gw * S.gh);
            S.spoutX = rint(14, S.gw - 15);
            S.seedX = clamp(S.spoutX + (Math.random() < 0.5 ? 24 : -24), 8, S.gw - 9);
            for (let dx = -2; dx <= 2; dx++) S.cells[(S.gh - 3) * S.gw + (S.seedX + dx)] = 4;
            for (let x = 0; x < S.gw; x++) S.cells[(S.gh - 1) * S.gw + x] = 3;
            S.setStats(String(S.blooms), '🪨 STONE');
        },
        brushLabel(b) { return b === 1 ? '🟨 SAND' : b === 2 ? '💧 WATER' : b === 3 ? '🪨 STONE' : '🧹 ERASE'; },
        onPointerDown(x, y, btn, S) {
            if (y >= S.H - 42) {
                const idx = Math.floor(x / (S.W / 4));
                S.brush = [3, 1, 2, 0][clamp(idx, 0, 3)];
                S.setStats(String(S.blooms), this.brushLabel(S.brush));
                S.sfx('hit');
            }
        },
        onKeyDown(code, key, S) {
            if (code === 'Digit1') S.brush = 3;
            else if (code === 'Digit2') S.brush = 1;
            else if (code === 'Digit3') S.brush = 2;
            else if (code === 'Digit4') S.brush = 0;
            S.setStats(String(S.blooms), this.brushLabel(S.brush));
        },
        update(dt, S) {
            const { gw, gh, cells } = S;
            if (S.ptr.down && S.ptr.y < S.H - 44) {
                const gx = Math.floor(S.ptr.x / S.cell), gy = Math.floor(S.ptr.y / S.cell);
                for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                    const nx = gx + dx, ny = gy + dy;
                    if (nx > 0 && nx < gw - 1 && ny > 2 && ny < gh - 2 && cells[ny * gw + nx] !== 4) cells[ny * gw + nx] = S.brush;
                }
            }
            S.dripT += dt;
            if (S.dripT > 0.06) { S.dripT = 0; cells[2 * gw + S.spoutX] = 2; }
            let bloomedNow = false;
            for (let y = gh - 2; y >= 1; y--) {
                const leftToRight = (y & 1) === 0;
                for (let xi = 1; xi < gw - 1; xi++) {
                    const x = leftToRight ? xi : (gw - 2 - xi + 1);
                    const i = y * gw + x, v = cells[i];
                    if (v === 1) { // Sand
                        const d = (y + 1) * gw + x;
                        if (cells[d] === 0 || cells[d] === 2) { cells[i] = cells[d]; cells[d] = 1; }
                        else if (cells[d - 1] === 0) { cells[i] = 0; cells[d - 1] = 1; }
                        else if (cells[d + 1] === 0) { cells[i] = 0; cells[d + 1] = 1; }
                    } else if (v === 2) { // Water
                        const d = (y + 1) * gw + x;
                        if (cells[d] === 4 || cells[i - 1] === 4 || cells[i + 1] === 4) { bloomedNow = true; }
                        if (cells[d] === 0) { cells[i] = 0; cells[d] = 2; }
                        else if (cells[d - 1] === 0) { cells[i] = 0; cells[d - 1] = 2; }
                        else if (cells[d + 1] === 0) { cells[i] = 0; cells[d + 1] = 2; }
                        else {
                            const dir = Math.random() < 0.5 ? -1 : 1;
                            if (cells[i + dir] === 0) { cells[i] = 0; cells[i + dir] = 2; }
                            else if (cells[i - dir] === 0) { cells[i] = 0; cells[i - dir] = 2; }
                        }
                    }
                }
            }
            if (bloomedNow) {
                S.blooms++; S.addScore(120, '🌱 CRYSTAL BLOOM! +120'); S.sfx('power');
                this.resetStage(S);
            }
        },
        render(ctx, S) {
            const { gw, gh, cell, cells } = S;
            const cols = [null, '#facc15', '#38bdf8', '#94a3b8', '#22c55e', '#4ade80'];
            for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
                const v = cells[y * gw + x];
                if (!v) continue;
                ctx.fillStyle = cols[v];
                ctx.fillRect(x * cell, y * cell, cell, cell);
            }
            ctx.fillStyle = '#38bdf8'; ctx.fillRect(S.spoutX * cell - 10, 0, 20, 18);
            ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌱', S.seedX * cell, (gh - 4) * cell);
            const labels = ['🪨 1: Stone Ramp', '🟨 2: Sand', '💧 3: Extra Water', '🧹 4: Erase'];
            const vals = [3, 1, 2, 0];
            labels.forEach((lb, i) => {
                const bw = S.W / 4;
                ctx.fillStyle = S.brush === vals[i] ? '#0284c7' : '#1e293b';
                ctx.fillRect(i * bw + 2, S.H - 40, bw - 4, 38);
                ctx.fillStyle = '#fff'; ctx.font = '800 13px Outfit'; ctx.textBaseline = 'middle';
                ctx.fillText(lb, i * bw + bw / 2, S.H - 21);
            });
        }
    };

    // 31. SHEEP_HERDER (Cyber Sheep Herder — Reynolds Boids flocking simulation)
    E.sheep_herder = {
        init(S) {
            S.dog = { x: 90, y: S.H / 2 }; S.penned = 0; S.timeLeft = 60; S.flockWave = 1;
            this.spawnFlock(S, 10);
        },
        spawnFlock(S, count) {
            S.sheep = Array.from({ length: count }, () => ({
                x: rand(120, 500), y: rand(90, S.H - 90), vx: rand(-30, 30), vy: rand(-30, 30)
            }));
            S.setStats(String(S.penned), Math.ceil(S.timeLeft) + 's');
        },
        update(dt, S) {
            const W = S.W, H = S.H;
            S.timeLeft -= dt;
            if (S.timeLeft <= 0) { S.gameOver(`Sunset! Herded ${S.penned} Cyber Sheep!`); return; }
            let dx = ((S.keys.ArrowRight || S.keys.KeyD) ? 1 : 0) - ((S.keys.ArrowLeft || S.keys.KeyA) ? 1 : 0);
            let dy = ((S.keys.ArrowDown || S.keys.KeyS) ? 1 : 0) - ((S.keys.ArrowUp || S.keys.KeyW) ? 1 : 0);
            if (S.ptr.moved || S.ptr.down) { S.dog.x += (S.ptr.x - S.dog.x) * Math.min(1, dt * 12); S.dog.y += (S.ptr.y - S.dog.y) * Math.min(1, dt * 12); }
            else { S.dog.x = clamp(S.dog.x + dx * 280 * dt, 20, W - 20); S.dog.y = clamp(S.dog.y + dy * 280 * dt, 45, H - 20); }

            for (let i = S.sheep.length - 1; i >= 0; i--) {
                const s = S.sheep[i];
                let fx = 0, fy = 0, cx = 0, cy = 0, cnt = 0;
                for (let j = 0; j < S.sheep.length; j++) {
                    if (i === j) continue;
                    const o = S.sheep[j], d = dist(s.x, s.y, o.x, o.y);
                    if (d < 85 && d > 1) {
                        cx += o.x; cy += o.y; cnt++;
                        if (d < 28) { fx += ((s.x - o.x) / d) * 140; fy += ((s.y - o.y) / d) * 140; }
                    }
                }
                if (cnt > 0) { fx += (cx / cnt - s.x) * 0.7; fy += (cy / cnt - s.y) * 0.7; }
                const dd = dist(s.x, s.y, S.dog.x, S.dog.y);
                if (dd < 125 && dd > 1) {
                    const push = (1 - dd / 125) * 480;
                    fx += ((s.x - S.dog.x) / dd) * push; fy += ((s.y - S.dog.y) / dd) * push;
                }
                s.vx = (s.vx + fx * dt) * 0.96; s.vy = (s.vy + fy * dt) * 0.96;
                const sp = Math.hypot(s.vx, s.vy);
                if (sp > 180) { s.vx = (s.vx / sp) * 180; s.vy = (s.vy / sp) * 180; }
                s.x += s.vx * dt; s.y += s.vy * dt;
                if (s.x > W - 115 && s.y > 145 && s.y < H - 145) {
                    S.penned++; S.addScore(40, '🐑 PENNED!', s.x, s.y); S.sfx('coin');
                    S.sheep.splice(i, 1); continue;
                }
                if (s.x < 24) { s.x = 24; s.vx = Math.abs(s.vx); }
                if (s.x > W - 122) { s.x = W - 122; s.vx = -Math.abs(s.vx); }
                if (s.y < 52) { s.y = 52; s.vy = Math.abs(s.vy); }
                if (s.y > H - 24) { s.y = H - 24; s.vy = -Math.abs(s.vy); }
            }
            if (S.sheep.length === 0) {
                S.flockWave++; S.timeLeft = Math.min(60, S.timeLeft + 25);
                S.addScore(150, `🏆 FLOCK ${S.flockWave - 1} CLEARED!`); S.sfx('power');
                this.spawnFlock(S, Math.min(16, 9 + S.flockWave * 2));
            }
            S.setStats(String(S.penned), Math.ceil(S.timeLeft) + 's');
        },
        render(ctx, S) {
            // Corral on right
            ctx.fillStyle = 'rgba(74,222,128,0.18)'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.roundRect(S.W - 115, 145, 102, S.H - 290, 14); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#4ade80'; ctx.font = '900 14px Outfit'; ctx.textAlign = 'center';
            ctx.fillText('CORRAL', S.W - 64, S.H / 2);
            ctx.font = '20px sans-serif'; ctx.textBaseline = 'middle';
            for (const s of S.sheep) ctx.fillText('🐑', s.x, s.y);
            ctx.strokeStyle = 'rgba(56,189,248,0.35)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(S.dog.x, S.dog.y, 44, 0, Math.PI * 2); ctx.stroke();
            ctx.font = '24px sans-serif'; ctx.fillText('🐕', S.dog.x, S.dog.y);
            ctx.fillStyle = '#bbf7d0'; ctx.font = '800 13px Outfit';
            ctx.fillText('🐕 Move your sheepdog behind the flock to herd every sheep into the green Corral!', S.W / 2, 24);
        }
    };

    // 32. LOGIC_GATES (Logic Gate Hacker — live AND/OR/XOR/NAND digital circuit puzzle)
    E.logic_gates = {
        evalGate(type, a, b) {
            if (type === 'AND') return a & b;
            if (type === 'OR') return a | b;
            if (type === 'XOR') return a ^ b;
            if (type === 'NAND') return (a & b) ? 0 : 1;
            return a ^ b;
        },
        init(S) { S.circuit = 0; this.nextPuzzle(S); },
        nextPuzzle(S) {
            const types = ['AND', 'OR', 'XOR', 'NAND'];
            // Pick secret solution so puzzle is 100% solvable, start player at non-winning state
            for (let tries = 0; tries < 30; tries++) {
                const g1 = [types[rint(0, 3)], types[rint(0, 3)], types[rint(0, 3)]];
                const g2 = [types[rint(0, 3)], types[rint(0, 3)]];
                const sol = [rint(0, 1), rint(0, 1), rint(0, 1), rint(0, 1)];
                const m0 = this.evalGate(g1[0], sol[0], sol[1]);
                const m1 = this.evalGate(g1[1], sol[1], sol[2]);
                const m2 = this.evalGate(g1[2], sol[2], sol[3]);
                const o0 = this.evalGate(g2[0], m0, m1), o1 = this.evalGate(g2[1], m1, m2);
                if (o0 === 1 && o1 === 1) {
                    S.g1 = g1; S.g2 = g2;
                    S.inp = [sol[0] ^ 1, sol[1], sol[2] ^ 1, sol[3]];
                    if (this.compute(S).every(v => v === 1)) S.inp[0] ^= 1;
                    S.setStats(String(S.circuit + 1), '0/2');
                    return;
                }
            }
            S.g1 = ['XOR', 'AND', 'OR']; S.g2 = ['AND', 'XOR']; S.inp = [0, 0, 0, 0];
        },
        compute(S) {
            S.mid = [
                this.evalGate(S.g1[0], S.inp[0], S.inp[1]),
                this.evalGate(S.g1[1], S.inp[1], S.inp[2]),
                this.evalGate(S.g1[2], S.inp[2], S.inp[3])
            ];
            S.out = [
                this.evalGate(S.g2[0], S.mid[0], S.mid[1]),
                this.evalGate(S.g2[1], S.mid[1], S.mid[2])
            ];
            return S.out;
        },
        toggle(S, idx) {
            S.inp[idx] ^= 1; S.sfx('place');
            const out = this.compute(S);
            const lit = out[0] + out[1];
            S.setStats(String(S.circuit + 1), `${lit}/2`);
            if (lit === 2) {
                S.circuit++; S.addScore(140, '🔌 CIRCUIT CRACKED! +140'); S.sfx('power');
                this.nextPuzzle(S);
            }
        },
        onPointerDown(x, y, btn, S) {
            for (let i = 0; i < 4; i++) {
                const cy = 110 + i * 90;
                if (dist(x, y, 105, cy) < 38) { this.toggle(S, i); return; }
            }
        },
        onKeyDown(code, key, S) {
            if (/^Digit[1-4]$/.test(code)) this.toggle(S, parseInt(code[5], 10) - 1);
        },
        update() {},
        render(ctx, S) {
            this.compute(S);
            const inY = [110, 200, 290, 380], mY = [155, 245, 335], oY = [200, 290];
            const wire = (x1, y1, x2, y2, on) => {
                ctx.strokeStyle = on ? '#4ade80' : '#334155'; ctx.lineWidth = on ? 5 : 3;
                ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo((x1 + x2) / 2, y1); ctx.lineTo((x1 + x2) / 2, y2); ctx.lineTo(x2, y2); ctx.stroke();
            };
            wire(135, inY[0], 300, mY[0] - 10, S.inp[0]); wire(135, inY[1], 300, mY[0] + 10, S.inp[1]);
            wire(135, inY[1], 300, mY[1] - 10, S.inp[1]); wire(135, inY[2], 300, mY[1] + 10, S.inp[2]);
            wire(135, inY[2], 300, mY[2] - 10, S.inp[2]); wire(135, inY[3], 300, mY[2] + 10, S.inp[3]);
            wire(380, mY[0], 500, oY[0] - 10, S.mid[0]); wire(380, mY[1], 500, oY[0] + 10, S.mid[1]);
            wire(380, mY[1], 500, oY[1] - 10, S.mid[1]); wire(380, mY[2], 500, oY[1] + 10, S.mid[2]);
            wire(580, oY[0], 680, oY[0], S.out[0]); wire(580, oY[1], 680, oY[1], S.out[1]);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            const names = ['A (1)', 'B (2)', 'C (3)', 'D (4)'];
            inY.forEach((y, i) => {
                ctx.fillStyle = S.inp[i] ? '#16a34a' : '#1e293b'; ctx.strokeStyle = S.inp[i] ? '#86efac' : '#64748b'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.roundRect(62, y - 24, 86, 48, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fff'; ctx.font = '900 15px Outfit'; ctx.fillText(`${names[i]}: ${S.inp[i]}`, 105, y);
            });
            mY.forEach((y, i) => {
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = S.mid[i] ? '#4ade80' : '#38bdf8'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(300, y - 24, 82, 48, 10); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 14px monospace'; ctx.fillText(S.g1[i], 341, y);
            });
            oY.forEach((y, i) => {
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = S.out[i] ? '#4ade80' : '#38bdf8'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(500, y - 24, 82, 48, 10); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047'; ctx.font = '900 14px monospace'; ctx.fillText(S.g2[i], 541, y);
                ctx.fillStyle = S.out[i] ? '#4ade80' : '#334155'; ctx.beginPath(); ctx.arc(696, y, 22, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.fillStyle = S.out[i] ? '#052e16' : '#94a3b8'; ctx.font = '900 16px Outfit'; ctx.fillText(String(S.out[i]), 696, y);
            });
            ctx.fillStyle = '#bbf7d0'; ctx.font = '800 14px Outfit';
            ctx.fillText(`🔌 CIRCUIT ${S.circuit + 1} • Flip switches A–D (or keys 1–4) so BOTH right vault LEDs turn 1!`, S.W / 2, 32);
        }
    };

    // 33. BOT_PROGRAMMER (Bot Queue Coder — visual command-queue robot programmer)
    E.bot_programmer = {
        STAGES: [
            { start: [0, 2, 0], goal: [5, 2], walls: [[2, 2], [3, 2]] },
            { start: [0, 4, 0], goal: [6, 0], walls: [[2, 4], [2, 3], [4, 1], [4, 2]] },
            { start: [0, 0, 0], goal: [5, 4], walls: [[1, 0], [3, 1], [3, 2], [3, 3], [5, 2]] },
            { start: [6, 4, 2], goal: [0, 0], walls: [[4, 4], [4, 3], [2, 1], [2, 2], [0, 2]] }
        ],
        DIRS: [[1, 0], [0, 1], [-1, 0], [0, -1]],
        init(S) { S.stg = 0; S.cols = 7; S.rows = 5; S.cell = 64; S.ox = Math.floor((S.W - S.cols * S.cell) / 2); S.oy = 56; this.loadStage(S, 0); },
        loadStage(S, idx) {
            S.stg = idx;
            const lv = this.STAGES[idx % this.STAGES.length];
            S.lv = lv; S.queue = []; S.running = false; S.pc = 0; S.stepT = 0;
            S.bot = { c: lv.start[0], r: lv.start[1], dir: lv.start[2] };
            S.setStats(String(idx + 1), '0 cmds');
        },
        pushCmd(S, cmd) {
            if (S.running || S.queue.length >= 16) return;
            S.queue.push(cmd); S.sfx('place'); S.setStats(String(S.stg + 1), `${S.queue.length} cmds`);
        },
        runQueue(S) {
            if (S.running || !S.queue.length) return;
            S.bot = { c: S.lv.start[0], r: S.lv.start[1], dir: S.lv.start[2] };
            S.running = true; S.pc = 0; S.stepT = 0.05; S.sfx('jump');
        },
        onPointerDown(x, y, btn, S) {
            if (y < S.H - 64) return;
            const idx = Math.floor(x / (S.W / 6));
            if (idx === 0) this.pushCmd(S, 'F');
            else if (idx === 1) this.pushCmd(S, 'L');
            else if (idx === 2) this.pushCmd(S, 'R');
            else if (idx === 3) this.runQueue(S);
            else if (idx === 4 && !S.running) { S.queue.pop(); S.sfx('hit'); S.setStats(String(S.stg + 1), `${S.queue.length} cmds`); }
            else if (idx === 5) { S.queue = []; S.running = false; S.bot = { c: S.lv.start[0], r: S.lv.start[1], dir: S.lv.start[2] }; S.sfx('hit'); }
        },
        onKeyDown(code, key, S) {
            if (code === 'KeyW' || code === 'ArrowUp') this.pushCmd(S, 'F');
            else if (code === 'KeyA' || code === 'ArrowLeft') this.pushCmd(S, 'L');
            else if (code === 'KeyD' || code === 'ArrowRight') this.pushCmd(S, 'R');
            else if (code === 'Enter' || code === 'Space') this.runQueue(S);
            else if (code === 'Backspace' && !S.running) S.queue.pop();
        },
        update(dt, S) {
            if (!S.running) return;
            S.stepT -= dt;
            if (S.stepT > 0) return;
            if (S.pc >= S.queue.length) {
                S.running = false; S.sfx('hurt'); S.addPopup('Short of Core! Add more cmds!', '#fb923c');
                S.bot = { c: S.lv.start[0], r: S.lv.start[1], dir: S.lv.start[2] }; return;
            }
            const cmd = S.queue[S.pc++];
            if (cmd === 'L') S.bot.dir = (S.bot.dir + 3) % 4;
            else if (cmd === 'R') S.bot.dir = (S.bot.dir + 1) % 4;
            else if (cmd === 'F') {
                const [dc, dr] = this.DIRS[S.bot.dir];
                const nc = S.bot.c + dc, nr = S.bot.r + dr;
                const blocked = nc < 0 || nc >= S.cols || nr < 0 || nr >= S.rows || S.lv.walls.some(([wc, wr]) => wc === nc && wr === nr);
                if (blocked) { S.running = false; S.sfx('hurt'); S.addPopup('💥 Bumped Wall!', '#ef4444'); S.bot = { c: S.lv.start[0], r: S.lv.start[1], dir: S.lv.start[2] }; return; }
                S.bot.c = nc; S.bot.r = nr;
            }
            S.sfx('hit');
            if (S.bot.c === S.lv.goal[0] && S.bot.r === S.lv.goal[1]) {
                S.addScore(160, '🤖 CORE REACHED! +160'); S.sfx('power');
                this.loadStage(S, S.stg + 1); return;
            }
            S.stepT = 0.22;
        },
        render(ctx, S) {
            const { ox, oy, cell, cols, rows, lv, bot } = S;
            ctx.fillStyle = '#7dd3fc'; ctx.font = '800 14px Outfit'; ctx.textAlign = 'center';
            ctx.fillText(`🤖 STAGE ${S.stg + 1} • Program Queue: ${S.queue.map(c => c === 'F' ? '⬆' : c === 'L' ? '↺' : '↻').join(' ') || '(empty)'}`, S.W / 2, 28);
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
                const x = ox + c * cell, y = oy + r * cell;
                const wall = lv.walls.some(([wc, wr]) => wc === c && wr === r);
                ctx.fillStyle = wall ? '#ef4444' : '#0f172a'; ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.roundRect(x + 3, y + 3, cell - 6, cell - 6, 8); ctx.fill(); ctx.stroke();
                if (wall) { ctx.font = '20px sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('🧱', x + cell / 2, y + cell / 2); }
            }
            const gx = ox + (lv.goal[0] + 0.5) * cell, gy = oy + (lv.goal[1] + 0.5) * cell;
            ctx.font = '26px sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText('💎', gx, gy);
            const bx = ox + (bot.c + 0.5) * cell, by = oy + (bot.r + 0.5) * cell;
            if (global.CubeSkin && global.CubeSkin.isCustom()) {
                global.CubeSkin.drawCube2D(ctx, bx, by, 38, { grid: 2, radius: 8, lineWidth: 2.5 });
            } else {
                ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(bx, by, 20, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = '#0f172a'; ctx.font = '900 18px Outfit';
            ctx.fillText(['▶', '▼', '◀', '▲'][bot.dir], bx, by + 1);
            const btns = [['⬆ Fwd', '#0284c7'], ['↺ Left', '#4f46e5'], ['↻ Right', '#4f46e5'], ['▶ RUN!', '#16a34a'], ['⌫ Undo', '#475569'], ['🗑 Clear', '#dc2626']];
            const bw = S.W / 6;
            btns.forEach(([lb, col], i) => {
                ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(i * bw + 4, S.H - 54, bw - 8, 44, 10); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.font = '900 13px Outfit'; ctx.fillText(lb, i * bw + bw / 2, S.H - 32);
            });
        }
    };

    // 34. SYM_MIRROR (Pixel Symmetry Studio — mirror-draw missing half of pixel art)
    E.sym_mirror = {
        ART: [
            ['..1.','1111','.111','..11','..11','.111','1111','..1.'], // Butterfly
            ['...1','..11','.111','1111','1111','.111','..11','...1'], // Diamond
            ['.11.','1111','1111','1111','.111','..11','...1','....'], // Heart
            ['...1','..11','..11','.111','1111','1.11','..1.','...1'], // Rocket
            ['1..1','1.11','1111','1111','1111','1111','....','....']  // Crown
        ],
        init(S) { S.idx = 0; S.timeLeft = 60; S.cell = 44; S.ox = Math.floor((S.W - 8 * S.cell) / 2); S.oy = 76; this.loadArt(S, 0); },
        loadArt(S, idx) {
            S.idx = idx;
            const raw = this.ART[idx % this.ART.length];
            S.left = raw.map(row => row.split('').map(ch => ch === '1' ? 1 : 0));
            S.right = Array.from({ length: 8 }, () => [0, 0, 0, 0]);
            S.setStats(String(idx + 1), Math.ceil(S.timeLeft) + 's');
        },
        onPointerDown(x, y, btn, S) {
            const c = Math.floor((x - S.ox) / S.cell), r = Math.floor((y - S.oy) / S.cell);
            if (r < 0 || r >= 8 || c < 4 || c >= 8) return;
            const rc = c - 4;
            S.right[r][rc] = S.right[r][rc] ? 0 : 1;
            const want = S.left[r][3 - rc];
            S.sfx(S.right[r][rc] === want ? 'coin' : 'hit');
            let perfect = true;
            for (let rr = 0; rr < 8; rr++) for (let cc = 0; cc < 4; cc++) if (S.right[rr][cc] !== S.left[rr][3 - cc]) perfect = false;
            if (perfect) {
                S.timeLeft = Math.min(60, S.timeLeft + 12);
                S.addScore(150, '🦋 PERFECT SYMMETRY! +150'); S.sfx('power');
                this.loadArt(S, S.idx + 1);
            }
        },
        update(dt, S) {
            S.timeLeft -= dt;
            S.setStats(String(S.idx + 1), Math.max(0, Math.ceil(S.timeLeft)) + 's');
            if (S.timeLeft <= 0) S.gameOver(`Time Up! Mirrored ${S.idx} pixel artworks!`);
        },
        render(ctx, S) {
            const { ox, oy, cell } = S;
            ctx.fillStyle = '#f0abfc'; ctx.font = '800 14px Outfit'; ctx.textAlign = 'center';
            ctx.fillText(`🦋 ART #${S.idx + 1} • Click tiles on the RIGHT half to mirror the LEFT pixel art!`, S.W / 2, 34);
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 4; c++) {
                    const lx = ox + c * cell, rx = ox + (4 + c) * cell, y = oy + r * cell;
                    ctx.fillStyle = S.left[r][c] ? '#e879f9' : '#111827';
                    ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.5;
                    ctx.fillRect(lx + 2, y + 2, cell - 4, cell - 4); ctx.strokeRect(lx + 2, y + 2, cell - 4, cell - 4);
                    const on = S.right[r][c], want = S.left[r][3 - c];
                    ctx.fillStyle = on ? (want ? '#4ade80' : '#ef4444') : '#1e293b';
                    ctx.fillRect(rx + 2, y + 2, cell - 4, cell - 4); ctx.strokeRect(rx + 2, y + 2, cell - 4, cell - 4);
                }
            }
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(ox + 4 * cell, oy - 8); ctx.lineTo(ox + 4 * cell, oy + 8 * cell + 8); ctx.stroke();
        }
    };

    // 35. PIPE_VALVES (Hydro Dam Engineer — real-time fluid level & turbine power control)
    E.pipe_valves = {
        init(S) {
            S.water = 55; S.inflow = 14; S.stormT = 4;
            S.valves = [true, false, false, false]; // 3 turbines + 1 emergency spillway
            S.power = 70; S.stress = 0;
            S.setStats('70%', '55%');
        },
        toggle(S, idx) { S.valves[idx] = !S.valves[idx]; S.sfx('place'); },
        onPointerDown(x, y, btn, S) {
            for (let i = 0; i < 4; i++) {
                const vx = 145 + i * 165;
                if (Math.abs(x - vx) < 64 && y >= 335 && y <= 430) { this.toggle(S, i); return; }
            }
        },
        onKeyDown(code, key, S) { if (/^Digit[1-4]$/.test(code)) this.toggle(S, parseInt(code[5], 10) - 1); },
        update(dt, S) {
            S.stormT -= dt;
            if (S.stormT <= 0) { S.inflow = rand(8, 30); S.stormT = rand(3.5, 6.5); }
            const turbOpen = (S.valves[0] ? 1 : 0) + (S.valves[1] ? 1 : 0) + (S.valves[2] ? 1 : 0);
            const spillOpen = S.valves[3] ? 1 : 0;
            const drain = turbOpen * 7.5 + spillOpen * 16;
            S.water = clamp(S.water + (S.inflow - drain) * dt, 0, 100);
            const targetPow = clamp(turbOpen * 36 * (S.water > 10 ? 1 : 0.2), 0, 110);
            S.power += (targetPow - S.power) * Math.min(1, dt * 3);
            if (S.water >= 99) { S.gameOver('🌊 Dam Overflowed! Open the Spillway (#4) during storms!'); return; }
            if (S.water <= 2) { S.gameOver('🏜️ Reservoir Ran Dry! Close gates to save water!'); return; }
            if (S.power >= 60 && S.power <= 105) { S.addScore(dt * 24); S.stress = Math.max(0, S.stress - dt); }
            else { S.stress += dt; if (S.stress > 6) { S.gameOver('⚡ City Blackout! Keep Power ≥ 60%!'); return; } }
            S.setStats(Math.round(S.power) + '%', Math.round(S.water) + '%');
        },
        render(ctx, S) {
            ctx.fillStyle = '#bae6fd'; ctx.font = '800 14px Outfit'; ctx.textAlign = 'center';
            ctx.fillText(`🌊 Storm Inflow: ${Math.round(S.inflow)}/s • Keep Power ≥ 60% & Water 5%–95%!`, S.W / 2, 28);
            // Reservoir tank
            ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(70, 62, 300, 235, 14); ctx.fill(); ctx.stroke();
            const wh = (S.water / 100) * 225;
            ctx.fillStyle = S.water > 82 ? '#ef4444' : '#0284c7';
            ctx.fillRect(75, 292 - wh, 290, wh);
            ctx.fillStyle = '#fff'; ctx.font = '900 22px Outfit'; ctx.fillText(`WATER ${Math.round(S.water)}%`, 220, 180);
            // City Power gauge
            ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(410, 62, 300, 235, 14); ctx.fill(); ctx.stroke();
            const ph = Math.min(1, S.power / 100) * 225;
            ctx.fillStyle = S.power >= 60 ? '#22c55e' : '#f97316';
            ctx.fillRect(415, 292 - ph, 290, ph);
            ctx.fillStyle = '#fff'; ctx.fillText(`POWER ${Math.round(S.power)}%`, 560, 180);
            const labels = ['⚡ Turbine 1', '⚡ Turbine 2', '⚡ Turbine 3', '🌊 Spillway 4'];
            S.valves.forEach((on, i) => {
                const vx = 85 + i * 165;
                ctx.fillStyle = on ? (i === 3 ? '#0284c7' : '#16a34a') : '#1e293b';
                ctx.strokeStyle = on ? '#fde047' : '#64748b'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.roundRect(vx, 345, 128, 74, 12); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fff'; ctx.font = '900 13px Outfit'; ctx.fillText(labels[i], vx + 64, 372);
                ctx.fillStyle = on ? '#fde047' : '#94a3b8'; ctx.fillText(on ? 'OPEN' : 'CLOSED', vx + 64, 398);
            });
        }
    };

    // =========================================================================
    // 36. UNIFIED MEGA ARCADE 200 RUNTIME + PICKER/TAB INJECTOR + CLOUD BESTS
    // =========================================================================
    const BESTS_STORAGE_KEY = 'cube_mega200_bests';

    function readAllBests() {
        try {
            const o = JSON.parse(localStorage.getItem(BESTS_STORAGE_KEY) || '{}');
            return (o && typeof o === 'object') ? o : {};
        } catch (_) { return {}; }
    }

    function saveMegaBest(gameId, scoreVal) {
        const clean = Math.max(0, Math.floor(scoreVal || 0));
        const map = readAllBests();
        const prev = parseInt(map[gameId] || '0', 10) || 0;
        const best = Math.max(prev, clean);
        if (clean > prev) {
            map[gameId] = best;
            try { localStorage.setItem(BESTS_STORAGE_KEY, JSON.stringify(map)); } catch (_) {}
            try {
                if (typeof global.CubeAccounts !== 'undefined' && typeof global.CubeAccounts.saveActiveProgress === 'function') {
                    global.CubeAccounts.saveActiveProgress();
                }
            } catch (_) {}
        }
        return best;
    }

    function initMegaArcade200() {
        const GAMES = global.MEGA_200_GAMES || [];
        const CATS = global.MEGA_200_CATEGORIES || [];
        const byId = Object.create(null);
        GAMES.forEach((g, idx) => { g._idx = idx; byId[g.id] = g; if (E[g.engine] && E[g.engine].signs && global.MEGA_200_ART) global.MEGA_200_ART.add(g.id, E[g.engine].place); }); // the games of arcade-mega-200-engines-d.js bring their own places
        const bestKey = (g) => (g.v ? g.id + ':' + g.v : g.id); // a game with new rules starts a new list of records

        const canvas = typeof document !== 'undefined' ? document.getElementById('canvas-mega200') : null;
        const ctx = canvas ? canvas.getContext('2d') : null;
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;

        let currentGame = GAMES[0] || null;
        let active = false, paused = false, overMsg = '', score = 0, elapsed = 0, lastCoinStep = 0, fresh = false, overAt = -1e9, record = 0; // fresh = a new best score, overAt = when the last game ended, record = the longest jump in metres
        let parts = [], pops = [];
        let state = null;
        const keys = Object.create(null);
        const ptr = { x: 390, y: 240, down: false, moved: false };
        let localAc = null;

        function playSfx(kind, freqArg) {
            try {
                if (typeof global.soundEnabled !== 'undefined' && !global.soundEnabled) return;
                const ac = (typeof global.getAudioContext === 'function' ? global.getAudioContext() : null) || localAc || (localAc = new (global.AudioContext || global.webkitAudioContext)());
                if (!ac) return;
                if (ac.state === 'suspended') ac.resume().catch(() => {});
                const t = ac.currentTime, osc = ac.createOscillator(), g = ac.createGain();
                if (kind === 'tone') { osc.type = 'sine'; osc.frequency.setValueAtTime(freqArg || 440, t); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); }
                else if (kind === 'coin') { osc.type = 'sine'; osc.frequency.setValueAtTime(660, t); osc.frequency.exponentialRampToValueAtTime(990, t + 0.11); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13); }
                else if (kind === 'power') { osc.type = 'triangle'; osc.frequency.setValueAtTime(523, t); osc.frequency.exponentialRampToValueAtTime(1046, t + 0.18); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); }
                else if (kind === 'jump') { osc.type = 'sine'; osc.frequency.setValueAtTime(240, t); osc.frequency.exponentialRampToValueAtTime(460, t + 0.1); g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.11); }
                else if (kind === 'shoot') { osc.type = 'square'; osc.frequency.setValueAtTime(360, t); osc.frequency.exponentialRampToValueAtTime(140, t + 0.08); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); }
                else if (kind === 'boom') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(130, t); osc.frequency.exponentialRampToValueAtTime(36, t + 0.24); g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.26); }
                else if (kind === 'hurt') { osc.type = 'sawtooth'; osc.frequency.setValueAtTime(180, t); osc.frequency.exponentialRampToValueAtTime(65, t + 0.18); g.gain.setValueAtTime(0.11, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); }
                else { osc.type = 'triangle'; osc.frequency.setValueAtTime(280, t); osc.frequency.exponentialRampToValueAtTime(180, t + 0.07); g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08); }
                osc.connect(g); g.connect(ac.destination); osc.start(t); osc.stop(t + 0.27);
            } catch (_) {}
        }

        function buildStateObj() {
            const W = canvas ? canvas.width : 780, H = canvas ? canvas.height : 480;
            return {
                W, H, game: currentGame, keys, ptr, rules: E[currentGame.engine],
                get live() { return active && !paused; },
                get score() { return score; },
                get elapsed() { return elapsed; },
                sfx: playSfx,
                addScore(pts, label, px, py) {
                    if (!pts) return;
                    score += pts;
                    if (label) pops.push({ x: px || W / 2, y: py || H / 2 - 40, text: label, col: currentGame.accent, life: 0.95 });
                    const curStep = Math.floor(score / 100);
                    if (curStep > lastCoinStep) {
                        const bonus = (curStep - lastCoinStep) * 4;
                        lastCoinStep = curStep;
                        if (H_API) H_API.safeCoins(bonus, currentGame.name + ' Bonus!', currentGame.id, true);
                    }
                    syncHeader();
                },
                mark(name, value) { record = saveMegaBest(bestKey(currentGame) + ':' + name, Math.round(value * 10)) / 10; }, // a second record, kept as tenths
                addPopup(text, col, px, py) { pops.push({ x: px || W / 2, y: py || H / 2 - 30, text, col: col || '#fde047', life: 1.0 }); },
                burst(x, y, col, n = 10) {
                    for (let i = 0; i < n; i++) {
                        const a = rand(0, 6.28), sp = rand(50, 190);
                        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: rand(3, 7), col: col || '#fde047', life: 0.45 });
                    }
                },
                setStats(s2, s3) {
                    const e2 = document.getElementById('mega200-stat2'); if (e2) e2.textContent = String(s2);
                    const e3 = document.getElementById('mega200-stat3'); if (e3) e3.textContent = String(s3);
                },
                gameOver(reason) {
                    active = false; overMsg = reason || 'Game Over!';
                    const old = parseInt(readAllBests()[bestKey(currentGame)] || '0', 10) || 0, best = saveMegaBest(bestKey(currentGame), score); fresh = score > old && score > 0; overAt = performance.now();
                    const be = document.getElementById('mega200-best'); if (be) be.textContent = String(best);
                    if (score >= 40 && H_API) H_API.safeCoins(Math.min(25, Math.max(2, Math.floor(score / 40))), currentGame.name + ' Finish!', currentGame.id, false);
                    if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('warning');
                    playSfx('hurt');
                }
            };
        }

        function syncHeader() {
            if (!currentGame || typeof document === 'undefined') return;
            const g = currentGame;
            const setT = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
            const titleEl = document.getElementById('mega200-title');
            if (titleEl) titleEl.innerHTML = `${g.icon} ${g.name} <span class="badge-best" style="background:linear-gradient(135deg,${g.accent},#0ea5e9);">#${124 + g._idx}</span>`;
            setT('mega200-score', Math.floor(score));
            setT('mega200-stat2-label', g.stat2 || 'STAT');
            setT('mega200-stat3-label', g.stat3 || 'INFO');
            setT('mega200-status', `${g.icon} ${g.desc}`);
            setT('mega200-controls', `🎮 Controls: ${g.controls} • Press START or Click Canvas to Play!`);
            setT('mega200-bezel-label', `MEGA ARCADE #${124 + g._idx} • ${g.name.toUpperCase()}`);
            const best = parseInt(readAllBests()[bestKey(g)] || '0', 10) || 0;
            setT('mega200-best', Math.max(best, Math.floor(score)));
        }

        function load(gameId, quiet = false) {
            const g = byId[gameId];
            if (!g) return false;
            currentGame = g;
            active = false; paused = false; overMsg = ''; score = 0; elapsed = 0; lastCoinStep = 0; record = 0; overAt = -1e9;
            parts = []; pops = [];
            state = buildStateObj();
            const eng = E[g.engine];
            if (eng && eng.init) eng.init(state);
            syncHeader();
            const pBtn = document.getElementById('btn-mega200-pause');
            if (pBtn) pBtn.textContent = '⏸️ Pause';
            if (global.CubeLikesHistory && typeof global.CubeLikesHistory.syncMegaLikeButton === 'function') {
                global.CubeLikesHistory.syncMegaLikeButton(g.id);
            }
            if (global.Cube3D && typeof global.Cube3D.syncMega === 'function') {
                global.Cube3D.syncMega(g.id);
            }
            if (!quiet && global.GamePacks && global.GamePacks.soon) global.GamePacks.soon(g.id); // its 3D picture, also after Prev, Next and Random
            if (!quiet) render();
            return true;
        }

        function start() {
            if (!currentGame) return;
            if (global.CubeLikesHistory && typeof global.CubeLikesHistory.recordPlay === 'function') {
                global.CubeLikesHistory.recordPlay(currentGame.id, { explicitStart: true });
            }
            if (H_API) H_API.safeAudio();
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('mega200');
            if (Extra) Extra.pauseAll('mega200');
            active = true; paused = false; overMsg = ''; score = 0; elapsed = 0; lastCoinStep = 0; record = 0;
            parts = []; pops = [];
            state = buildStateObj();
            const eng = E[currentGame.engine];
            if (eng && eng.init) eng.init(state);
            syncHeader();
            const pBtn = document.getElementById('btn-mega200-pause');
            if (pBtn) pBtn.textContent = '⏸️ Pause';
            if (global.CubePlatform && global.CubePlatform.haptic) global.CubePlatform.haptic('light');
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-mega200-pause');
            if (pBtn) pBtn.textContent = paused ? '▶ Resume' : '⏸️ Pause';
        }

        function stop() { active = false; paused = false; }

        function render() {
            if (!ctx || !canvas || !currentGame) return;
            const W = canvas.width, H = canvas.height;
            const ART = global.MEGA_200_ART, L3 = global.Look3D; // painted places and figures (arcade-mega-200-art.js)
            const deep = Boolean(state && L3 && L3.draw && L3.draw(currentGame.id, ctx, W, H, state)); // 🧊 real 3D (arcade-look3d-m.js, -n.js, -o.js, -p.js)
            if (!deep && !(ART && ART.back(ctx, currentGame.id, W, H))) {
            const grd = ctx.createLinearGradient(0, 0, 0, H);
            grd.addColorStop(0, currentGame.bg1 || '#0f172a');
            grd.addColorStop(1, currentGame.bg2 || '#1e293b');
            ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
            // Subtle crisp cyber-grid background
            ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1;
            for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
            }

            const eng = E[currentGame.engine];
            if (!deep && eng && eng.render && state && !(ART && ART.draw(ctx, state, eng))) eng.render(ctx, state);

            for (const p of parts) {
                ctx.save(); ctx.globalAlpha = Math.max(0, p.life / 0.45);
                ctx.fillStyle = p.col; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); ctx.restore();
            }
            for (const pop of pops) {
                ctx.save(); ctx.globalAlpha = Math.max(0, pop.life);
                ctx.font = '900 18px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(2,6,23,0.85)';
                ctx.strokeText(pop.text, pop.x, pop.y); ctx.fillStyle = pop.col; ctx.fillText(pop.text, pop.x, pop.y); ctx.restore();
            }

            if (!active && H_API) {
                if (overMsg) H_API.drawOverlay(ctx, W, H, `${currentGame.icon} ${overMsg}`, `${fresh ? '🏆 NEW BEST: ' : 'Final Score: '}${Math.floor(score)}${record ? ` • 🏅 Your longest ever: ${record} m` : ''} • Click or Press START to Play Again!`, currentGame.accent);
                else H_API.drawOverlay(ctx, W, H, `${currentGame.icon} ${currentGame.name.toUpperCase()}`, `${currentGame.desc}`, currentGame.accent);
            } else if (paused && H_API) {
                H_API.drawOverlay(ctx, W, H, '⏸️ PAUSED', 'Press P or Resume to continue playing!', '#38bdf8');
            }
        }

        // Inject all 200 tabs into #arcade-game-tabs & 25 category sections into #games-picker-dialog!
        function hydrateUI() {
            if (typeof document === 'undefined') return;
            const tabBar = document.getElementById('arcade-game-tabs');
            const cinemaTab = tabBar ? tabBar.querySelector('.cinema-tab-btn') : null;
            if (tabBar && !tabBar.dataset.mega200Hydrated) {
                tabBar.dataset.mega200Hydrated = '1';
                const frag = document.createDocumentFragment();
                for (const g of GAMES) {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.setAttribute('role', 'tab');
                    btn.setAttribute('aria-selected', 'false');
                    btn.className = 'game-tab-btn';
                    btn.setAttribute('onclick', `switchGame('${g.id}')`);
                    btn.innerHTML = `${g.icon} ${g.name} <span class="badge-best badge-new-auto" data-added-date="2026-12-06" data-added-time="12:00:00" data-added-tz="America/Edmonton" data-new-days="4">NEW</span>`;
                    frag.appendChild(btn);
                }
                if (cinemaTab) tabBar.insertBefore(frag, cinemaTab); else tabBar.appendChild(frag);
            }

            const pickerBody = document.querySelector('#games-picker-dialog .games-picker-body');
            if (pickerBody && !pickerBody.dataset.mega200Hydrated) {
                pickerBody.dataset.mega200Hydrated = '1';
                const frag = document.createDocumentFragment();
                for (const cat of CATS) {
                    const list = GAMES.filter(g => g.cat === cat.id);
                    if (!list.length) continue;
                    const sec = document.createElement('div');
                    sec.className = 'games-picker-section';
                    sec.innerHTML = `<h3 class="games-picker-cat-title" style="color:${cat.color};">${cat.title} (${list.length})</h3><div class="games-picker-grid">${list.map(g => `<button type="button" class="games-picker-item" data-game-search="${(g.id + ' ' + g.name + ' ' + g.desc + ' ' + cat.title).toLowerCase().replace(/"/g, '')}" onclick="pickGameFromDialog('${g.id}')"><span>${g.icon} ${g.name}</span><span class="badge-best badge-new-auto" style="background:linear-gradient(135deg,${g.accent},#0ea5e9);" data-added-date="2026-12-06" data-added-time="12:00:00" data-added-tz="America/Edmonton" data-new-days="4">NEW!</span></button>`).join('')}</div>`;
                    frag.appendChild(sec);
                }
                const firstSec = pickerBody.querySelector('.games-picker-section');
                if (firstSec && firstSec.nextSibling) pickerBody.insertBefore(frag, firstSec.nextSibling);
                else pickerBody.appendChild(frag);
            }
            if (typeof window !== 'undefined' && typeof window.refreshNewGameBadges === 'function') {
                window.refreshNewGameBadges();
            }
        }

        if (canvas && ctx) {
            canvas.style.touchAction = 'none';
            const getPt = (e) => H_API ? H_API.getCanvasPoint(canvas, e) : { x: e.offsetX, y: e.offsetY };
            canvas.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                const pt = getPt(e); ptr.x = pt.x; ptr.y = pt.y; ptr.down = true; ptr.moved = true;
                if (!active) { if (performance.now() - overAt > 700) start(); return; } // a last quick tap does not start a new game by accident
                if (paused) { togglePause(); return; }
                const eng = E[currentGame.engine];
                if (eng && eng.onPointerDown) eng.onPointerDown(pt.x, pt.y, e.button, state);
            });
            window.addEventListener('pointermove', (e) => {
                if (!H_API || !H_API.isPanelActive('mega200')) return;
                const pt = getPt(e); ptr.x = pt.x; ptr.y = pt.y; ptr.moved = true;
                if (active && !paused && currentGame) {
                    const eng = E[currentGame.engine];
                    if (eng && eng.onPointerMove) eng.onPointerMove(pt.x, pt.y, state);
                }
            });
            const up = (e) => {
                if (!ptr.down) return;
                ptr.down = false;
                if (active && !paused && currentGame) {
                    const pt = getPt(e);
                    const eng = E[currentGame.engine];
                    if (eng && eng.onPointerUp) eng.onPointerUp(pt.x, pt.y, state);
                }
            };
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);

            window.addEventListener('keydown', (e) => {
                if (!H_API || !H_API.isPanelActive('mega200') || H_API.isTypingTarget(e)) return;
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
                if (e.code === 'KeyP') { togglePause(); return; }
                if (!active && (e.code === 'Space' || e.code === 'Enter')) { if (performance.now() - overAt > 700) start(); return; }
                keys[e.code] = true;
                if (active && !paused && currentGame && !e.repeat) {
                    const eng = E[currentGame.engine];
                    if (eng && eng.onKeyDown) eng.onKeyDown(e.code, e.key, state);
                }
            });
            window.addEventListener('keyup', (e) => { keys[e.code] = false; });

            let lastTs = performance.now();
            function loop(ts) {
                const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
                lastTs = ts;
                if (H_API && H_API.isPanelActive('mega200')) {
                    if (active && !paused && currentGame && state) {
                        elapsed += dt;
                        const eng = E[currentGame.engine];
                        if (eng && eng.update) eng.update(dt, state);
                    }
                    for (let i = parts.length - 1; i >= 0; i--) { parts[i].life -= dt; parts[i].x += parts[i].vx * dt; parts[i].y += parts[i].vy * dt; if (parts[i].life <= 0) parts.splice(i, 1); }
                    for (let i = pops.length - 1; i >= 0; i--) { pops[i].life -= dt; pops[i].y -= 32 * dt; if (pops[i].life <= 0) pops.splice(i, 1); }
                    render();
                }
                requestAnimationFrame(loop);
            }
            hydrateUI();
            if (currentGame) load(currentGame.id, !(H_API && H_API.isPanelActive('mega200'))); // painted when it opens
            requestAnimationFrame(loop);

            if (H_API) {
                H_API.registerGame('mega200', {
                    start, stop, togglePause,
                    isActive: () => active,
                    isPaused: () => paused,
                    renderIdle: render,
                    reloadBest: syncHeader
                });
            }
        }

        global.MegaArcade200 = {
            count: () => GAMES.length,
            list: () => GAMES,
            categories: () => CATS,
            has: (id) => Boolean(byId[id]),
            get: (id) => byId[id] || null,
            current: () => currentGame,
            load, start, togglePause, stop,
            randomGame() {
                const pick = GAMES[rint(0, GAMES.length - 1)];
                if (pick && typeof global.switchGame === 'function') global.switchGame(pick.id);
            },
            prevGame() {
                if (!currentGame) return;
                const prev = GAMES[(currentGame._idx - 1 + GAMES.length) % GAMES.length];
                if (prev && typeof global.switchGame === 'function') global.switchGame(prev.id);
            },
            nextGame() {
                if (!currentGame) return;
                const next = GAMES[(currentGame._idx + 1) % GAMES.length];
                if (next && typeof global.switchGame === 'function') global.switchGame(next.id);
            },
            getDebugState: () => ({
                id: currentGame ? currentGame.id : null,
                engine: currentGame ? currentGame.engine : null,
                variant: currentGame ? currentGame.variant : null,
                active, paused, score: Math.floor(score), totalGames: GAMES.length
            })
        };
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMegaArcade200);
        else initMegaArcade200();
    } else {
        global.MegaArcade200Init = initMegaArcade200;
    }
})(typeof window !== 'undefined' ? window : globalThis);
