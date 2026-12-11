// =============================================================================
// 🪵 LOG BALANCE (GAME #188) — STRICTLY 2-PLAYER MINECRAFT WEIGHT BALANCE!
// Two players stand on opposite sides of a long Minecraft Oak Log balanced over
// a bubbling Lava Ravine. Place Minecraft blocks of the SAME weight on both
// sides to stay level and clear goals — if one side gets too heavy, the log
// tips over into the lava and BOTH players die!
// - Strictly 2 Players Only (NO 1P / NO Bot)
// - P1 (Left, Blue Steve): A/D move slot • W/S pick block • Space/F place • X mine
// - P2 (Right, Red Alex):  ⬅️/➡️ move slot • ⬆️/⬇️ pick block • Enter// place • Backspace mine
// - Full split-screen multi-touch hotbars & slot taps for tablets/phones!
// =============================================================================
(function (global) {
    'use strict';

    function initLogBalanceGame() {
        const Extra = global.ExtraArcadeGames;
        const H_API = Extra && Extra.helpers;
        const canvas = document.getElementById('canvas-logbalance');
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx || !H_API) return;
        canvas.style.touchAction = 'none';

        const {
            safeAudio, safeSfx, safeCoins, safeConfetti,
            readBestScore, saveBestScore, setElText, isPanelActive,
            isTypingTarget, getCanvasPoint, drawOverlay, registerGame
        } = H_API;

        const W = canvas.width;
        const H = canvas.height;
        const BEST_KEY = 'cube_logbalance_best';

        const PIVOT_X = W * 0.5;
        const PIVOT_Y = 278;
        const LOG_HALF = 282;        // Total log length = 564px (12 voxel segments!)
        const LOG_THICK = 28;
        const SLOT_STEP = 50;        // 5 slots on each side: -5..-1 and +1..+5
        const MAX_STACK = 4;         // Max vertical blocks per slot
        const FALL_ANGLE = 0.47;     // ~27 degrees -> log slips off pivot into lava!
        const LAVA_Y = H - 64;

        // 6 authentic Minecraft blocks with distinct pixel art & weights
        const BLOCKS = [
            { id: 'wool',    name: 'Wool',       kg: 1,  base: '#f1f5f9', hi: '#ffffff', lo: '#cbd5e1', accent: '#94a3b8' },
            { id: 'planks',  name: 'Oak Planks', kg: 2,  base: '#b47b3d', hi: '#d49a56', lo: '#8a5926', accent: '#6d441b' },
            { id: 'cobble',  name: 'Cobble',     kg: 4,  base: '#78716c', hi: '#a8a29e', lo: '#57534e', accent: '#44403c' },
            { id: 'iron',    name: 'Iron',       kg: 6,  base: '#cbd5e1', hi: '#f8fafc', lo: '#94a3b8', accent: '#64748b' },
            { id: 'gold',    name: 'Gold',       kg: 8,  base: '#facc15', hi: '#fef08a', lo: '#ca8a04', accent: '#a16207' },
            { id: 'obsidian',name: 'Obsidian',   kg: 10, base: '#2e1065', hi: '#581c87', lo: '#170733', accent: '#7c3aed' }
        ];

        // 10 slot indices: 0..4 = Left side (-5..-1), 5..9 = Right side (+1..+5)
        const SLOT_OFFSETS = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];

        let active = false, paused = false, raf = null, lastTs = 0;
        let gameOver = false, falling = false, fallT = 0;
        let onlineRole = 'none', onlinePeerName = 'Player 2', onlineCode = '';
        let guestActSeq = 0, guestActions = [], hostLastGuestActSeq = 0;
        let guestLastLevel = 1, guestLastGameOver = false;
        let score = 0, best = readBestScore(BEST_KEY);
        let level = 1, targetKg = 6, balancedCount = 0;
        let tilt = 0, tiltVel = 0, logDropY = 0, logDropVy = 0;
        let holdBalancedT = 0, roundTimer = 18, skyDropWarning = 0;
        let leftKg = 0, rightKg = 0, lastMatchedTotal = 0;
        let animT = 0, shakeT = 0, creakCd = 0;

        // Placed blocks per slot (10 arrays, each holds block indices 0..5)
        let stacks = [];
        // Two strictly-human players: P1 (Left half slots 0..4), P2 (Right half slots 5..9)
        let p1 = { slot: 2, sel: 1, placeAnim: 0, xVis: -150 };
        let p2 = { slot: 7, sel: 1, placeAnim: 0, xVis: 150 };
        let fallingPieces = [];
        let sparks = [];
        let popups = [];
        let clouds = [
            { x: 90, y: 82, w: 84, spd: 9 },
            { x: 340, y: 66, w: 112, spd: 7 },
            { x: 610, y: 92, w: 92, spd: 10 }
        ];
        let embers = [];

        // On-canvas bottom dual hotbar hitboxes (P1 Left, P2 Right)
        const HOTBAR_Y = H - 54;
        const SLOT_BTN_W = 42, SLOT_BTN_H = 44, SLOT_BTN_GAP = 4;
        const P1_HOTBAR_X = 12;
        const P2_HOTBAR_X = W - 12 - (6 * SLOT_BTN_W + 5 * SLOT_BTN_GAP);
        const P1_PLACE_BTN = { x: P1_HOTBAR_X + 6 * (SLOT_BTN_W + SLOT_BTN_GAP) + 4, y: HOTBAR_Y, w: 72, h: 44 };
        const P2_PLACE_BTN = { x: P2_HOTBAR_X - 76, y: HOTBAR_Y, w: 72, h: 44 };

        function getTargetForLevel(lv) {
            return 6 + (lv - 1) * 8; // Lv1: 6kg/side, Lv2: 14kg, Lv3: 22kg, Lv4: 30kg...
        }

        function computeWeights() {
            let lKg = 0, rKg = 0, lTorque = 0, rTorque = 0;
            for (let i = 0; i < 10; i++) {
                const dist = Math.abs(SLOT_OFFSETS[i]);
                // Normalize distance factor around 1.0 (0.82 inner .. 1.18 outer) so equal weight ALWAYS balances cleanly!
                const lever = 0.82 + (dist - 1) * 0.09;
                for (const bIdx of stacks[i]) {
                    const kg = BLOCKS[bIdx].kg;
                    if (i < 5) { lKg += kg; lTorque += kg * lever; }
                    else { rKg += kg; rTorque += kg * lever; }
                }
            }
            leftKg = lKg;
            rightKg = rKg;
            // Subtle player body leverage so standing near the edge nudges the log slightly
            const p1Lever = Math.abs(SLOT_OFFSETS[p1.slot]) * 0.12;
            const p2Lever = Math.abs(SLOT_OFFSETS[p2.slot]) * 0.12;
            return { lKg, rKg, lTorque: lTorque + p1Lever, rTorque: rTorque + p2Lever };
        }

        function updateHud() {
            setElText('logbalance-score', score);
            setElText('logbalance-stat2', `Lv.${level} (${targetKg}kg)`);
            setElText('logbalance-stat3', `🔵${leftKg}kg ⚖️ 🔴${rightKg}kg`);
            setElText('logbalance-best', best);
        }

        function spawnSparks(x, y, col, n = 10) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 50 + Math.random() * 170;
                sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, col, life: 0.45 + Math.random() * 0.3, s: 4 + Math.random() * 4 });
            }
            if (sparks.length > 90) sparks.splice(0, sparks.length - 90);
        }

        function resetGame() {
            stacks = Array.from({ length: 10 }, () => []);
            gameOver = false;
            falling = false;
            fallT = 0;
            score = 0;
            level = 1;
            targetKg = getTargetForLevel(1);
            balancedCount = 0;
            tilt = 0;
            tiltVel = 0;
            logDropY = 0;
            logDropVy = 0;
            holdBalancedT = 0;
            roundTimer = 18;
            skyDropWarning = 0;
            leftKg = 0;
            rightKg = 0;
            lastMatchedTotal = 0;
            shakeT = 0;
            creakCd = 0;
            p1 = { slot: 2, sel: 1, placeAnim: 0, xVis: SLOT_OFFSETS[2] * SLOT_STEP };
            p2 = { slot: 7, sel: 1, placeAnim: 0, xVis: SLOT_OFFSETS[7] * SLOT_STEP };
            fallingPieces = [];
            sparks = [];
            popups = [];
            embers = [];
            for (let i = 0; i < 16; i++) {
                embers.push({ x: Math.random() * W, y: LAVA_Y + Math.random() * 50, vy: 20 + Math.random() * 35, s: 3 + Math.random() * 3 });
            }
            updateHud();
        }

        function startLogBalance() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('logbalance');
            if (Extra && typeof Extra.pauseAll === 'function') Extra.pauseAll('logbalance');
            active = true;
            paused = false;
            resetGame();
            const pBtn = document.getElementById('btn-logbalance-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            setElText('logbalance-status', '🪵 2P ONLY! P1 (A/D + W/S + Space) & P2 (⬅️/➡️ + ⬆️/⬇️ + Enter) — Place EQUAL weight on both sides before the log falls!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePauseLogBalance() {
            if (!active || gameOver) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-logbalance-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ LOG BALANCE PAUSED', 'Press P or Resume — keep both sides equal weight!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function toWorldOnLog(localX, localY) {
            const c = Math.cos(tilt), s = Math.sin(tilt);
            return {
                x: PIVOT_X + localX * c - localY * s,
                y: PIVOT_Y + logDropY + localX * s + localY * c
            };
        }

        function placeBlock(playerNum, explicitSlot, explicitBlockIdx) {
            if (!active || paused || falling || gameOver) return false;
            const pl = playerNum === 1 ? p1 : p2;
            const slotIdx = explicitSlot !== undefined ? explicitSlot : pl.slot;
            if (playerNum === 1 && (slotIdx < 0 || slotIdx > 4)) return false;
            if (playerNum === 2 && (slotIdx < 5 || slotIdx > 9)) return false;
            if (stacks[slotIdx].length >= MAX_STACK) {
                safeSfx('bonk');
                const pt = toWorldOnLog(SLOT_OFFSETS[slotIdx] * SLOT_STEP, -LOG_THICK - MAX_STACK * 28);
                popups.push({ x: pt.x, y: pt.y, text: 'STACK FULL!', col: '#f87171', life: 0.7 });
                return false;
            }
            const bIdx = explicitBlockIdx !== undefined ? explicitBlockIdx : pl.sel;
            if (bIdx < 0 || bIdx >= BLOCKS.length) return false;
            pl.slot = slotIdx;
            pl.sel = bIdx;
            pl.placeAnim = 0.22;
            stacks[slotIdx].push(bIdx);

            const blk = BLOCKS[bIdx];
            const stackH = stacks[slotIdx].length;
            const pt = toWorldOnLog(SLOT_OFFSETS[slotIdx] * SLOT_STEP, -LOG_THICK * 0.5 - stackH * 28);
            spawnSparks(pt.x, pt.y, blk.hi, 8);
            safeSfx('brick');

            const wInfo = computeWeights();
            // Award balanced match bonus whenever both sides match at a new higher total!
            if (wInfo.lKg > 0 && wInfo.lKg === wInfo.rKg) {
                roundTimer = Math.max(roundTimer, 14);
                if (wInfo.lKg > lastMatchedTotal) {
                    const gain = (wInfo.lKg - lastMatchedTotal) * 15 + 40;
                    lastMatchedTotal = wInfo.lKg;
                    balancedCount++;
                    score += gain;
                    const c = safeCoins(3, 'Log Balanced!', 'logbalance', true);
                    safeSfx('score');
                    popups.push({ x: PIVOT_X, y: 122, text: `⚖️ PERFECT MATCH (${wInfo.lKg}kg = ${wInfo.rKg}kg)! +${gain} (+${c || 3}💰)`, col: '#4ade80', life: 1.35 });
                    spawnSparks(PIVOT_X, PIVOT_Y - 24, '#4ade80', 14);
                }
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, 'logbalance-best');
            updateHud();
            if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('logbalance');
            return true;
        }

        function mineTopBlock(playerNum) {
            if (!active || paused || falling || gameOver) return false;
            const pl = playerNum === 1 ? p1 : p2;
            const st = stacks[pl.slot];
            if (!st || !st.length) { safeSfx('bonk'); return false; }
            const removedIdx = st.pop();
            const pt = toWorldOnLog(SLOT_OFFSETS[pl.slot] * SLOT_STEP, -LOG_THICK - (st.length + 1) * 26);
            spawnSparks(pt.x, pt.y, BLOCKS[removedIdx].base, 8);
            safeSfx('slice');
            computeWeights();
            updateHud();
            if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow('logbalance');
            return true;
        }

        function sendGuestAction(kind, slotIdx, bIdx) {
            if (onlineRole !== 'guest' || !active || paused || falling || gameOver) return;
            const slot = Math.max(5, Math.min(9, slotIdx !== undefined ? slotIdx : p2.slot));
            const sel = bIdx !== undefined ? bIdx : p2.sel;
            p2.slot = slot;
            p2.sel = sel;
            p2.placeAnim = 0.22;
            guestActSeq++;
            guestActions.push({ seq: guestActSeq, kind, slot, sel });
            if (guestActions.length > 10) guestActions.shift();
            safeSfx(kind === 'mine' ? 'slice' : 'brick');
            if (global.CubeJoin) global.CubeJoin.pushNow('logbalance');
        }

        function triggerLogFall() {
            if (falling) return;
            falling = true;
            fallT = 0;
            const dir = tilt >= 0 ? 1 : -1;
            logDropVy = -70;
            shakeT = 0.55;
            safeSfx('explosion');
            // Detach both Minecraft players & all blocks so they tumble into the lava!
            fallingPieces = [];
            for (const [isP1, pl] of [[true, p1], [false, p2]]) {
                const pos = toWorldOnLog(SLOT_OFFSETS[pl.slot] * SLOT_STEP, -LOG_THICK * 0.5 - stacks[pl.slot].length * 28 - 22);
                fallingPieces.push({
                    kind: isP1 ? 'p1' : 'p2',
                    x: pos.x, y: pos.y,
                    vx: dir * (130 + Math.random() * 60),
                    vy: -160 - Math.random() * 70,
                    rot: tilt, vrot: dir * 5.2
                });
            }
            for (let i = 0; i < 10; i++) {
                for (let h = 0; h < stacks[i].length; h++) {
                    const pos = toWorldOnLog(SLOT_OFFSETS[i] * SLOT_STEP, -LOG_THICK * 0.5 - h * 28 - 14);
                    fallingPieces.push({
                        kind: 'block', bIdx: stacks[i][h],
                        x: pos.x, y: pos.y,
                        vx: dir * (90 + Math.random() * 140),
                        vy: -90 - Math.random() * 120,
                        rot: tilt, vrot: (Math.random() - 0.5) * 9
                    });
                }
            }
            stacks = Array.from({ length: 10 }, () => []);
            popups.push({ x: PIVOT_X, y: PIVOT_Y - 50, text: '🔥 THE LOG FELL!!', col: '#ef4444', life: 1.5 });
        }

        function update(dt) {
            animT += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            if (creakCd > 0) creakCd = Math.max(0, creakCd - dt);
            if (p1.placeAnim > 0) p1.placeAnim = Math.max(0, p1.placeAnim - dt);
            if (p2.placeAnim > 0) p2.placeAnim = Math.max(0, p2.placeAnim - dt);

            for (const c of clouds) {
                c.x += c.spd * dt;
                if (c.x - c.w > W) c.x = -c.w;
            }
            for (const em of embers) {
                em.y -= em.vy * dt;
                em.x += Math.sin(animT * 3 + em.y * 0.04) * 14 * dt;
                if (em.y < LAVA_Y - 90) { em.y = LAVA_Y + 40; em.x = Math.random() * W; }
            }
            for (let i = sparks.length - 1; i >= 0; i--) {
                const s = sparks[i];
                s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 420 * dt; s.life -= dt;
                if (s.life <= 0) sparks.splice(i, 1);
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                popups[i].y -= 28 * dt; popups[i].life -= dt;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }

            if (gameOver) return;

            // Smooth player walk interpolation along their half of the log
            const p1TargetX = SLOT_OFFSETS[p1.slot] * SLOT_STEP;
            const p2TargetX = SLOT_OFFSETS[p2.slot] * SLOT_STEP;
            p1.xVis += (p1TargetX - p1.xVis) * Math.min(1, dt * 16);
            p2.xVis += (p2TargetX - p2.xVis) * Math.min(1, dt * 16);

            // Online Guest receives authoritative physics/weights/falls from Host!
            if (onlineRole === 'guest') {
                if (falling) {
                    fallT += dt;
                    const dir = tilt >= 0 ? 1 : -1;
                    tilt += dir * 2.2 * dt;
                    logDropVy += 880 * dt;
                    logDropY += logDropVy * dt;
                    for (const fp of fallingPieces) {
                        fp.vy += 860 * dt; fp.x += fp.vx * dt; fp.y += fp.vy * dt; fp.rot += fp.vrot * dt;
                    }
                }
                return;
            }

            if (falling) {
                fallT += dt;
                const dir = tilt >= 0 ? 1 : -1;
                tilt += dir * 2.2 * dt;
                logDropVy += 880 * dt;
                logDropY += logDropVy * dt;
                for (const fp of fallingPieces) {
                    fp.vy += 860 * dt;
                    fp.x += fp.vx * dt;
                    fp.y += fp.vy * dt;
                    fp.rot += fp.vrot * dt;
                    if (fp.y >= LAVA_Y && !fp.splashed) {
                        fp.splashed = true;
                        spawnSparks(fp.x, LAVA_Y, '#fb923c', 12);
                        spawnSparks(fp.x, LAVA_Y, '#fde047', 6);
                    }
                }
                if (fallT >= 1.05) {
                    gameOver = true;
                    active = false;
                    if (raf) cancelAnimationFrame(raf);
                    best = saveBestScore(BEST_KEY, score, 'logbalance-best');
                    const bon = Math.floor(score / 60);
                    if (bon > 0) safeCoins(bon, 'Log Balance Survival!', 'logbalance', false);
                    safeSfx('gameover');
                    updateHud();
                    setElText('logbalance-status', `💀 YOU DIED! Log tipped (Left ${leftKg}kg vs Right ${rightKg}kg) • Level ${level} • Score: ${score}`);
                    draw('💀 YOU DIED! THE LOG FELL!', `Left ${leftKg}kg vs Right ${rightKg}kg • Reached Lv.${level} • Score: ${score} • Tap or Space to Respawn (2P)!`, '#ef4444');
                }
                return;
            }

            // Compute weight & seesaw torque physics!
            const wInfo = computeWeights();
            const kgDiff = wInfo.rKg - wInfo.lKg;          // + tilts right, - tilts left
            const torqueDiff = wInfo.rTorque - wInfo.lTorque;
            const isEqualWeight = (wInfo.lKg === wInfo.rKg);

            if (isEqualWeight) {
                // Equal weight on both sides -> strong self-leveling spring back to 0!
                const restoreAcc = -tilt * 8.5 - tiltVel * 4.4 + (torqueDiff * 0.035);
                tiltVel += restoreAcc * dt;
            } else {
                // Unequal weight -> gravity pulls heavier side down faster the bigger the difference!
                const diffSign = Math.sign(kgDiff);
                const weightPull = diffSign * (0.14 + Math.min(1.5, Math.abs(kgDiff) * 0.095)) + torqueDiff * 0.025;
                tiltVel += weightPull * dt;
                tiltVel *= Math.pow(0.955, dt * 60);
                // Danger creak SFX when tipping sharply
                if (Math.abs(tilt) > 0.22 && creakCd <= 0) {
                    creakCd = 0.45;
                    safeSfx('warning');
                }
            }
            tilt += tiltVel * dt;

            // Check if the log tipped past the fatal drop angle!
            if (Math.abs(tilt) >= FALL_ANGLE) {
                triggerLogFall();
                return;
            }

            // Check Level Goal Clear: BOTH sides equal weight & >= targetKg & log level!
            if (isEqualWeight && wInfo.lKg >= targetKg && Math.abs(tilt) < 0.14) {
                holdBalancedT += dt;
                if (holdBalancedT >= 0.85) {
                    holdBalancedT = 0;
                    const lvBonus = 180 + level * 60;
                    score += lvBonus;
                    const g = safeCoins(8 + level * 2, `Log Balance Lv.${level} Clear!`, 'logbalance', false);
                    safeSfx('fanfare');
                    safeConfetti(28);
                    popups.push({ x: PIVOT_X, y: 118, text: `🏆 LEVEL ${level} BALANCED! +${lvBonus} (+${g || 8}💰)`, col: '#fde047', life: 1.8 });
                    level++;
                    targetKg = getTargetForLevel(level);
                    roundTimer = Math.max(12, 18 - (level - 1) * 0.8);
                    // Clear oldest bottom layer if stacks are getting high so endless levels keep building cleanly!
                    let totalBlocks = 0;
                    for (const st of stacks) totalBlocks += st.length;
                    if (totalBlocks >= 22) {
                        stacks = Array.from({ length: 10 }, () => []);
                        lastMatchedTotal = 0;
                        targetKg = 8 + (level - 1) * 4;
                        popups.push({ x: PIVOT_X, y: 150, text: '🪵 FRESH OAK LOG — KEEP BUILDING!', col: '#38bdf8', life: 1.5 });
                    }
                    if (score > best) best = saveBestScore(BEST_KEY, score, 'logbalance-best');
                    updateHud();
                }
            } else {
                holdBalancedT = Math.max(0, holdBalancedT - dt * 1.5);
            }

            // Countdown pressure: if players stall too long, a random Sky Block drops onto one side!
            roundTimer -= dt;
            skyDropWarning = roundTimer < 3.5 ? (3.5 - roundTimer) / 3.5 : 0;
            if (roundTimer <= 0) {
                roundTimer = Math.max(10, 16 - level * 0.7);
                const dropLeft = wInfo.lKg <= wInfo.rKg;
                const candidates = dropLeft ? [0, 1, 2, 3, 4] : [5, 6, 7, 8, 9];
                const openSlots = candidates.filter(idx => stacks[idx].length < MAX_STACK);
                if (openSlots.length) {
                    const chosenSlot = openSlots[Math.floor(Math.random() * openSlots.length)];
                    const maxDropIdx = Math.min(BLOCKS.length - 1, 1 + level);
                    const bIdx = 1 + Math.floor(Math.random() * maxDropIdx);
                    stacks[chosenSlot].push(bIdx);
                    const blk = BLOCKS[bIdx];
                    const pt = toWorldOnLog(SLOT_OFFSETS[chosenSlot] * SLOT_STEP, -LOG_THICK - stacks[chosenSlot].length * 28);
                    spawnSparks(pt.x, pt.y, '#fde047', 12);
                    safeSfx('warning');
                    popups.push({ x: pt.x, y: pt.y - 14, text: `☄️ SKY DROP: ${blk.kg}kg ${blk.name}!`, col: '#fde047', life: 1.4 });
                    computeWeights();
                    updateHud();
                }
            }
        }

        // Crisp procedural Minecraft voxel block drawer (centered at x, y with size s)
        function drawMcBlock(x, y, s, blk, showWeight = true) {
            const half = s * 0.5;
            ctx.fillStyle = blk.base;
            ctx.fillRect(x - half, y - half, s, s);
            // Pixel top highlight & bottom shadow bevel
            ctx.fillStyle = blk.hi;
            ctx.fillRect(x - half, y - half, s, 4);
            ctx.fillRect(x - half, y - half, 4, s);
            ctx.fillStyle = blk.lo;
            ctx.fillRect(x - half, y + half - 4, s, 4);
            ctx.fillRect(x + half - 4, y - half, 4, s);
            // Distinct block micro-pattern
            ctx.fillStyle = blk.accent;
            if (blk.id === 'planks') {
                ctx.fillRect(x - half + 2, y - 4, s - 4, 2);
                ctx.fillRect(x - half + 2, y + 5, s - 4, 2);
            } else if (blk.id === 'cobble') {
                ctx.fillRect(x - half + 4, y - half + 6, 6, 5);
                ctx.fillRect(x + 2, y - 2, 7, 5);
                ctx.fillRect(x - 6, y + 4, 6, 4);
            } else if (blk.id === 'obsidian') {
                ctx.fillStyle = '#a855f7';
                ctx.fillRect(x - 7, y - 6, 4, 4);
                ctx.fillRect(x + 4, y + 2, 4, 4);
                ctx.fillRect(x - 2, y + 5, 3, 3);
            } else if (blk.id === 'gold' || blk.id === 'iron') {
                ctx.strokeStyle = blk.hi;
                ctx.lineWidth = 1.5;
                ctx.strokeRect(x - half + 5, y - half + 5, s - 10, s - 10);
            }
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.8;
            ctx.strokeRect(x - half, y - half, s, s);
            if (showWeight) {
                ctx.fillStyle = (blk.id === 'wool' || blk.id === 'iron' || blk.id === 'gold') ? '#0f172a' : '#ffffff';
                ctx.font = `900 ${s >= 28 ? 11 : 10}px Outfit, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`${blk.kg}kg`, x, y + 0.5);
            }
        }

        // Blocky Minecraft Player (Blue Steve for P1, Red Alex for P2)
        function drawMcPlayer(x, y, isP1, placeAnim) {
            ctx.save();
            ctx.translate(x, y);
            const hop = placeAnim > 0 ? -Math.sin((placeAnim / 0.22) * Math.PI) * 8 : 0;
            ctx.translate(0, hop);
            // Legs
            ctx.fillStyle = isP1 ? '#1e3a8a' : '#7f1d1d';
            ctx.fillRect(-7, -10, 6, 10);
            ctx.fillRect(1, -10, 6, 10);
            // Torso shirt
            ctx.fillStyle = isP1 ? '#0ea5e9' : '#f43f5e';
            ctx.fillRect(-8, -24, 16, 14);
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
            ctx.strokeRect(-8, -24, 16, 14);
            // Head
            ctx.fillStyle = isP1 ? '#f5cba7' : '#fde2c4';
            ctx.fillRect(-8, -39, 16, 15);
            // Hair cap
            ctx.fillStyle = isP1 ? '#451a03' : '#b45309';
            ctx.fillRect(-8, -39, 16, 5);
            // Eyes
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(isP1 ? 0 : -6, -32, 3, 3);
            ctx.fillRect(isP1 ? 4 : -2, -32, 3, 3);
            ctx.strokeRect(-8, -39, 16, 15);
            // P1 / P2 badge above head
            ctx.fillStyle = isP1 ? '#38bdf8' : '#fb7185';
            ctx.font = '900 11px DynaPuff, Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(isP1 ? 'P1' : 'P2', 0, -47);
            ctx.restore();
        }

        function draw(overlayTitle = '', overlaySub = '', accent = '#facc15') {
            // 1. Minecraft Sky & Blocky Clouds
            const sky = ctx.createLinearGradient(0, 0, 0, LAVA_Y);
            sky.addColorStop(0, '#0c4a6e');
            sky.addColorStop(0.55, '#0284c7');
            sky.addColorStop(0.88, '#7c2d12');
            sky.addColorStop(1, '#ea580c');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, H);

            ctx.save();
            if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7);

            // Pixel Minecraft clouds
            ctx.fillStyle = 'rgba(248, 250, 252, 0.84)';
            for (const c of clouds) {
                ctx.fillRect(c.x, c.y, c.w, 18);
                ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
                ctx.fillRect(c.x, c.y + 14, c.w, 5);
                ctx.fillStyle = 'rgba(248, 250, 252, 0.84)';
            }

            // Left & Right Stone Ravine Cliffs
            ctx.fillStyle = '#334155';
            ctx.fillRect(0, 180, 44, LAVA_Y - 180);
            ctx.fillRect(W - 44, 180, 44, LAVA_Y - 180);
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(0, 172, 46, 12);
            ctx.fillRect(W - 46, 172, 46, 12);

            // Central Narrow Minecraft Cobblestone Pivot Pillar rising out of Lava
            for (let py = PIVOT_Y + 12; py < LAVA_Y + 10; py += 26) {
                drawMcBlock(PIVOT_X, py + 13, 26, BLOCKS[2], false);
            }
            // Pivot triangle fulcrum cap
            ctx.fillStyle = '#f59e0b';
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(PIVOT_X, PIVOT_Y + 4);
            ctx.lineTo(PIVOT_X - 18, PIVOT_Y + 24);
            ctx.lineTo(PIVOT_X + 18, PIVOT_Y + 24);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // 2. The LONG MINECRAFT OAK LOG + Stacked Blocks + Both Players!
            ctx.save();
            ctx.translate(PIVOT_X, PIVOT_Y + logDropY);
            ctx.rotate(tilt);

            // Long Minecraft Oak Log body (segmented blocky bark texture)
            const logTop = -LOG_THICK * 0.5;
            ctx.fillStyle = '#6b4423';
            ctx.fillRect(-LOG_HALF, logTop, LOG_HALF * 2, LOG_THICK);
            // Bark vertical grain stripes & knots
            for (let lx = -LOG_HALF + 6; lx < LOG_HALF - 8; lx += 24) {
                ctx.fillStyle = (Math.floor((lx + LOG_HALF) / 24) % 2 === 0) ? '#7c502b' : '#56361b';
                ctx.fillRect(lx, logTop + 2, 18, LOG_THICK - 4);
                ctx.fillStyle = '#422813';
                ctx.fillRect(lx + 4, logTop + 6, 4, LOG_THICK - 12);
            }
            // Top highlight & bottom shadow on log
            ctx.fillStyle = '#9a683a';
            ctx.fillRect(-LOG_HALF, logTop, LOG_HALF * 2, 5);
            ctx.fillStyle = '#3b220f';
            ctx.fillRect(-LOG_HALF, logTop + LOG_THICK - 5, LOG_HALF * 2, 5);
            // Oak ring cross-section end caps on both ends
            ctx.fillStyle = '#d4a36a';
            ctx.fillRect(-LOG_HALF, logTop + 3, 8, LOG_THICK - 6);
            ctx.fillRect(LOG_HALF - 8, logTop + 3, 8, LOG_THICK - 6);
            // Center balance mark
            ctx.fillStyle = '#fde047';
            ctx.fillRect(-3, logTop, 6, LOG_THICK);
            ctx.strokeStyle = '#1c1008';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(-LOG_HALF, logTop, LOG_HALF * 2, LOG_THICK);

            // Slot markers & active cursor highlights for P1 (Left) and P2 (Right)
            if (!falling) {
                for (let i = 0; i < 10; i++) {
                    const sx = SLOT_OFFSETS[i] * SLOT_STEP;
                    const isP1Slot = (i === p1.slot);
                    const isP2Slot = (i === p2.slot);
                    ctx.fillStyle = isP1Slot ? 'rgba(56, 189, 248, 0.35)' : (isP2Slot ? 'rgba(251, 113, 133, 0.35)' : 'rgba(255, 255, 255, 0.10)');
                    ctx.fillRect(sx - 18, logTop - 3, 36, 5);
                    // Draw stacked Minecraft blocks on this slot
                    const st = stacks[i];
                    for (let h = 0; h < st.length; h++) {
                        drawMcBlock(sx, logTop - 15 - h * 28, 28, BLOCKS[st[h]], true);
                    }
                    // Translucent ghost preview of selected block on P1 / P2's current slot
                    if ((isP1Slot || isP2Slot) && st.length < MAX_STACK && active && !paused) {
                        const selBlk = BLOCKS[isP1Slot ? p1.sel : p2.sel];
                        ctx.save();
                        ctx.globalAlpha = 0.42 + Math.sin(animT * 7) * 0.12;
                        drawMcBlock(sx, logTop - 15 - st.length * 28, 28, selBlk, true);
                        ctx.restore();
                    }
                }
                // Draw P1 (Blue Steve) & P2 (Red Alex) standing on top of their current slot stack!
                const p1BaseY = logTop - stacks[p1.slot].length * 28;
                const p2BaseY = logTop - stacks[p2.slot].length * 28;
                drawMcPlayer(p1.xVis, p1BaseY, true, p1.placeAnim);
                drawMcPlayer(p2.xVis, p2BaseY, false, p2.placeAnim);
            }
            ctx.restore();

            // Falling players & blocks tumbling into lava!
            if (falling) {
                for (const fp of fallingPieces) {
                    ctx.save();
                    ctx.translate(fp.x, fp.y);
                    ctx.rotate(fp.rot);
                    if (fp.kind === 'block') drawMcBlock(0, 0, 28, BLOCKS[fp.bIdx], true);
                    else drawMcPlayer(0, 16, fp.kind === 'p1', 0);
                    ctx.restore();
                }
            }

            // 3. Bubbling Glowing Minecraft Lava Pool at Bottom!
            const lavaGrad = ctx.createLinearGradient(0, LAVA_Y, 0, H);
            lavaGrad.addColorStop(0, '#f97316');
            lavaGrad.addColorStop(0.35, '#ea580c');
            lavaGrad.addColorStop(1, '#991b1b');
            ctx.fillStyle = lavaGrad;
            ctx.fillRect(0, LAVA_Y, W, H - LAVA_Y);
            // Animated pixelated lava crest cells
            for (let lx = 0; lx < W; lx += 24) {
                const wave = Math.sin(animT * 4.5 + lx * 0.08) * 3.5;
                ctx.fillStyle = (Math.floor(lx / 24 + animT * 2) % 2 === 0) ? '#fde047' : '#fb923c';
                ctx.fillRect(lx, LAVA_Y + wave - 2, 22, 7);
            }
            // Rising embers
            for (const em of embers) {
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(em.x, em.y, em.s, em.s);
            }
            // Sparks
            for (const sp of sparks) {
                ctx.fillStyle = sp.col;
                ctx.fillRect(sp.x - sp.s * 0.5, sp.y - sp.s * 0.5, sp.s, sp.s);
            }

            // 4. Top Balance & Weight HUD Banner!
            ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
            ctx.fillRect(0, 0, W, 62);

            // Left Weight Pill (P1)
            ctx.fillStyle = 'rgba(14, 165, 233, 0.24)';
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(12, 8, 178, 46, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#7dd3fc'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🔵 P1 LEFT WEIGHT', 101, 22);
            ctx.fillStyle = '#ffffff'; ctx.font = '900 20px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`${leftKg} kg`, 101, 44);

            // Right Weight Pill (P2)
            ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
            ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(W - 190, 8, 178, 46, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fda4af'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🔴 P2 RIGHT WEIGHT', W - 101, 22);
            ctx.fillStyle = '#ffffff'; ctx.font = '900 20px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`${rightKg} kg`, W - 101, 44);

            // Center Balance Gauge + Goal Indicator
            const diffKg = rightKg - leftKg;
            const eq = (leftKg === rightKg);
            const gaugeCol = falling ? '#ef4444' : (eq ? '#22c55e' : (Math.abs(tilt) > 0.24 ? '#ef4444' : '#facc15'));
            ctx.fillStyle = 'rgba(30, 41, 59, 0.92)';
            ctx.strokeStyle = gaugeCol; ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.roundRect(200, 8, W - 400, 46, 12); ctx.fill(); ctx.stroke();

            ctx.fillStyle = gaugeCol;
            ctx.font = '900 14px DynaPuff, Outfit, sans-serif';
            ctx.textAlign = 'center';
            let statusLine = `⚖️ BALANCED! GOAL: ${targetKg}kg EACH`;
            if (falling) statusLine = '🔥 LOG FALLING!!';
            else if (eq && leftKg >= targetKg) statusLine = `✅ HOLD STEADY! ${Math.round((holdBalancedT / 0.85) * 100)}%`;
            else if (diffKg > 0) statusLine = `⚠️ P1 ADD +${diffKg}kg ON LEFT!`;
            else if (diffKg < 0) statusLine = `⚠️ P2 ADD +${Math.abs(diffKg)}kg ON RIGHT!`;
            ctx.fillText(statusLine, PIVOT_X, 26);

            // Tilt Danger Bar inside center pill
            const barW = W - 444, barX = PIVOT_X - barW * 0.5, barY = 38;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.roundRect(barX, barY, barW, 10, 5); ctx.fill();
            // Center safe tick
            ctx.fillStyle = '#22c55e';
            ctx.fillRect(PIVOT_X - 2, barY - 2, 4, 14);
            // Live tilt bubble
            const tiltFrac = Math.max(-1, Math.min(1, tilt / FALL_ANGLE));
            const bubbleX = PIVOT_X + tiltFrac * (barW * 0.46);
            ctx.fillStyle = gaugeCol;
            ctx.beginPath(); ctx.arc(bubbleX, barY + 5, 6.5, 0, Math.PI * 2); ctx.fill();

            // Sky-Drop Countdown pill right under center HUD
            if (active && !falling && !gameOver) {
                ctx.fillStyle = skyDropWarning > 0 ? 'rgba(220, 38, 38, 0.86)' : 'rgba(15, 23, 42, 0.72)';
                ctx.beginPath(); ctx.roundRect(PIVOT_X - 96, 66, 192, 22, 10); ctx.fill();
                ctx.fillStyle = skyDropWarning > 0 ? '#fef08a' : '#cbd5e1';
                ctx.font = '800 11px Outfit, sans-serif';
                ctx.fillText(`🎯 Goal: ${targetKg}kg/side • ☄️ ${Math.max(0, roundTimer).toFixed(0)}s`, PIVOT_X, 81);
            }

            // 5. Dual Bottom Minecraft Hotbars (P1 Left & P2 Right — Touch & Keyboard!)
            const drawHotbar = (startX, selectedIdx, accentCol, placeBtn, label) => {
                for (let i = 0; i < BLOCKS.length; i++) {
                    const bx = startX + i * (SLOT_BTN_W + SLOT_BTN_GAP);
                    const isSel = (i === selectedIdx);
                    ctx.fillStyle = isSel ? 'rgba(250, 204, 21, 0.30)' : 'rgba(15, 23, 42, 0.86)';
                    ctx.strokeStyle = isSel ? '#fde047' : accentCol;
                    ctx.lineWidth = isSel ? 3 : 1.5;
                    ctx.beginPath(); ctx.roundRect(bx, HOTBAR_Y, SLOT_BTN_W, SLOT_BTN_H, 8); ctx.fill(); ctx.stroke();
                    drawMcBlock(bx + SLOT_BTN_W * 0.5, HOTBAR_Y + SLOT_BTN_H * 0.5, 30, BLOCKS[i], true);
                }
                ctx.fillStyle = accentCol;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(placeBtn.x, placeBtn.y, placeBtn.w, placeBtn.h, 10); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = '900 12px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(label, placeBtn.x + placeBtn.w * 0.5, placeBtn.y + 26);
            };
            drawHotbar(P1_HOTBAR_X, p1.sel, '#0284c7', P1_PLACE_BTN, 'P1 PLACE');
            drawHotbar(P2_HOTBAR_X, p2.sel, '#dc2626', P2_PLACE_BTN, 'P2 PLACE');

            // Floating popups
            ctx.font = '900 16px DynaPuff, Outfit, sans-serif';
            ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.col;
                ctx.fillText(pp.text, pp.x, pp.y);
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
            resetGame();
            draw(
                '🪵 MINECRAFT LOG BALANCE (2P ONLY!)',
                'P1 (Left): A/D Move • W/S Block • Space Place | P2 (Right): ⬅️/➡️ • ⬆️/⬇️ • Enter | Match weight or FALL!',
                '#facc15'
            );
        }

        // Split-screen multi-touch & click controls (hotbar picks, PLACE buttons, and direct log slot taps!)
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active || gameOver) {
                if (onlineRole !== 'none' && global.CubeJoin) { global.CubeJoin.rematch(); return; }
                startLogBalance(); return;
            }
            if (paused) { togglePauseLogBalance(); return; }
            const pt = getCanvasPoint(canvas, e);

            // Online Guest (🔴 P2 Right Half)
            if (onlineRole === 'guest') {
                if (pt.x >= P2_PLACE_BTN.x && pt.x <= P2_PLACE_BTN.x + P2_PLACE_BTN.w && pt.y >= P2_PLACE_BTN.y && pt.y <= P2_PLACE_BTN.y + P2_PLACE_BTN.h) {
                    sendGuestAction('place'); return;
                }
                if (pt.y >= HOTBAR_Y - 4) {
                    for (let i = 0; i < BLOCKS.length; i++) {
                        const bx = P2_HOTBAR_X + i * (SLOT_BTN_W + SLOT_BTN_GAP);
                        if (pt.x >= bx && pt.x <= bx + SLOT_BTN_W) { p2.sel = i; safeSfx('slice'); if (global.CubeJoin) global.CubeJoin.pushNow('logbalance'); return; }
                    }
                    return;
                }
                const relX = pt.x - PIVOT_X;
                if (relX > 10) {
                    let bestIdx = 5, bestD = 9999;
                    for (let i = 5; i < 10; i++) {
                        const d = Math.abs(relX - SLOT_OFFSETS[i] * SLOT_STEP);
                        if (d < bestD) { bestD = d; bestIdx = i; }
                    }
                    sendGuestAction('place', bestIdx);
                }
                return;
            }

            // Check P1 Place button
            if (pt.x >= P1_PLACE_BTN.x && pt.x <= P1_PLACE_BTN.x + P1_PLACE_BTN.w && pt.y >= P1_PLACE_BTN.y && pt.y <= P1_PLACE_BTN.y + P1_PLACE_BTN.h) {
                placeBlock(1); return;
            }
            // Check P2 Place button (Same-Device 2P only)
            if (onlineRole === 'none' && pt.x >= P2_PLACE_BTN.x && pt.x <= P2_PLACE_BTN.x + P2_PLACE_BTN.w && pt.y >= P2_PLACE_BTN.y && pt.y <= P2_PLACE_BTN.y + P2_PLACE_BTN.h) {
                placeBlock(2); return;
            }
            // Check Hotbar slots
            if (pt.y >= HOTBAR_Y - 4) {
                for (let i = 0; i < BLOCKS.length; i++) {
                    const bx = P1_HOTBAR_X + i * (SLOT_BTN_W + SLOT_BTN_GAP);
                    if (pt.x >= bx && pt.x <= bx + SLOT_BTN_W) { p1.sel = i; safeSfx('slice'); return; }
                }
                if (onlineRole === 'none') {
                    for (let i = 0; i < BLOCKS.length; i++) {
                        const bx = P2_HOTBAR_X + i * (SLOT_BTN_W + SLOT_BTN_GAP);
                        if (pt.x >= bx && pt.x <= bx + SLOT_BTN_W) { p2.sel = i; safeSfx('slice'); return; }
                    }
                }
                return;
            }
            // Tap anywhere on Left half (or Right half in local 2P) to walk to that slot & place a block!
            const relX = pt.x - PIVOT_X;
            if (relX < -10) {
                let bestIdx = 0, bestD = 9999;
                for (let i = 0; i < 5; i++) {
                    const d = Math.abs(relX - SLOT_OFFSETS[i] * SLOT_STEP);
                    if (d < bestD) { bestD = d; bestIdx = i; }
                }
                placeBlock(1, bestIdx);
            } else if (onlineRole === 'none' && relX > 10) {
                let bestIdx = 5, bestD = 9999;
                for (let i = 5; i < 10; i++) {
                    const d = Math.abs(relX - SLOT_OFFSETS[i] * SLOT_STEP);
                    if (d < bestD) { bestD = d; bestIdx = i; }
                }
                placeBlock(2, bestIdx);
            }
        });

        // Keyboard Controls (Online 2P: BOTH WASD & Arrows control your side! Local 2P: P1 WASD vs P2 Arrows!)
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('logbalance') || isTypingTarget(e)) return;
            const k = e.key.toLowerCase();
            if (k === 'p') { e.preventDefault(); togglePauseLogBalance(); return; }
            if ((!active || gameOver) && (e.key === ' ' || e.key === 'Enter')) {
                e.preventDefault();
                if (onlineRole !== 'none' && global.CubeJoin) global.CubeJoin.rematch();
                else startLogBalance();
                return;
            }
            if (!active || paused || falling) return;

            if (onlineRole === 'host') {
                if (k === 'a' || e.key === 'ArrowLeft') { e.preventDefault(); p1.slot = Math.max(0, p1.slot - 1); }
                else if (k === 'd' || e.key === 'ArrowRight') { e.preventDefault(); p1.slot = Math.min(4, p1.slot + 1); }
                else if (k === 'w' || k === 'q' || e.key === 'ArrowUp') { e.preventDefault(); p1.sel = (p1.sel + BLOCKS.length - 1) % BLOCKS.length; }
                else if (k === 's' || k === 'e' || e.key === 'ArrowDown') { e.preventDefault(); p1.sel = (p1.sel + 1) % BLOCKS.length; }
                else if (e.key >= '1' && e.key <= '6') { e.preventDefault(); p1.sel = parseInt(e.key, 10) - 1; }
                else if (e.key === ' ' || k === 'f' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) placeBlock(1); }
                else if (k === 'x' || e.key === 'Backspace') { e.preventDefault(); if (!e.repeat) mineTopBlock(1); }
                return;
            }
            if (onlineRole === 'guest') {
                if (k === 'a' || e.key === 'ArrowLeft') { e.preventDefault(); p2.slot = Math.max(5, p2.slot - 1); if (global.CubeJoin) global.CubeJoin.pushNow('logbalance'); }
                else if (k === 'd' || e.key === 'ArrowRight') { e.preventDefault(); p2.slot = Math.min(9, p2.slot + 1); if (global.CubeJoin) global.CubeJoin.pushNow('logbalance'); }
                else if (k === 'w' || k === 'q' || e.key === 'ArrowUp') { e.preventDefault(); p2.sel = (p2.sel + BLOCKS.length - 1) % BLOCKS.length; if (global.CubeJoin) global.CubeJoin.pushNow('logbalance'); }
                else if (k === 's' || k === 'e' || e.key === 'ArrowDown') { e.preventDefault(); p2.sel = (p2.sel + 1) % BLOCKS.length; if (global.CubeJoin) global.CubeJoin.pushNow('logbalance'); }
                else if (e.key >= '1' && e.key <= '6') { e.preventDefault(); p2.sel = parseInt(e.key, 10) - 1; if (global.CubeJoin) global.CubeJoin.pushNow('logbalance'); }
                else if (e.key === ' ' || k === 'f' || e.key === 'Enter' || e.key === '/') { e.preventDefault(); if (!e.repeat) sendGuestAction('place'); }
                else if (k === 'x' || e.key === 'Backspace') { e.preventDefault(); if (!e.repeat) sendGuestAction('mine'); }
                return;
            }

            // Local Same-Device 2-Player Controls
            if (k === 'a') { e.preventDefault(); p1.slot = Math.max(0, p1.slot - 1); }
            else if (k === 'd') { e.preventDefault(); p1.slot = Math.min(4, p1.slot + 1); }
            else if (k === 'w' || k === 'q') { e.preventDefault(); p1.sel = (p1.sel + BLOCKS.length - 1) % BLOCKS.length; }
            else if (k === 's' || k === 'e') { e.preventDefault(); p1.sel = (p1.sel + 1) % BLOCKS.length; }
            else if (e.key >= '1' && e.key <= '6') { e.preventDefault(); p1.sel = parseInt(e.key, 10) - 1; }
            else if (e.key === ' ' || k === 'f') { e.preventDefault(); if (!e.repeat) placeBlock(1); }
            else if (k === 'x') { e.preventDefault(); if (!e.repeat) mineTopBlock(1); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); p2.slot = Math.max(5, p2.slot - 1); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); p2.slot = Math.min(9, p2.slot + 1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); p2.sel = (p2.sel + BLOCKS.length - 1) % BLOCKS.length; }
            else if (e.key === 'ArrowDown') { e.preventDefault(); p2.sel = (p2.sel + 1) % BLOCKS.length; }
            else if (e.key === 'Enter' || e.key === '/') { e.preventDefault(); if (!e.repeat) placeBlock(2); }
            else if (e.key === 'Backspace') { e.preventDefault(); if (!e.repeat) mineTopBlock(2); }
        });

        // Register with unified Battle...-style Host / Join Lobby (Online 2P + Same-Device 2P!)
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('logbalance', {
                title: '🪵 Log Balance',
                desc: 'Strictly 2-Player Minecraft Weight Balance! Host (🔵 Left) & Joiner (🔴 Right) place equal weight blocks — or the log tips into lava!',
                allowSolo: false,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role;
                    onlinePeerName = ctxInfo.peerName || 'Player 2';
                    onlineCode = ctxInfo.code || '';
                    guestActSeq = 0;
                    guestActions = [];
                    hostLastGuestActSeq = 0;
                    guestLastLevel = 1;
                    guestLastGameOver = false;
                    startLogBalance();
                    setElText('logbalance-status', onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${onlineCode}) • You are 🔵 P1 (Left) vs ${onlinePeerName} (🔴 Right) — WASD/Arrows + Space to place equal weight!`
                        : `🌐 ONLINE 2P (${onlineCode}) • You are 🔴 P2 (Right) vs ${onlinePeerName} (🔵 Left) — WASD/Arrows + Space to place equal weight!`);
                },
                onStopMatch() {
                    onlineRole = 'none';
                    onlineCode = '';
                    active = false;
                    if (raf) { cancelAnimationFrame(raf); raf = null; }
                    renderIdle();
                },
                onLocal2P() {
                    onlineRole = 'none';
                    onlineCode = '';
                    startLogBalance();
                },
                packHostState() {
                    return {
                        stacks: stacks.map(st => st.slice()),
                        tilt: Number(tilt.toFixed(4)),
                        tiltVel: Number(tiltVel.toFixed(4)),
                        level, targetKg, score, leftKg, rightKg,
                        holdBalancedT: Number(holdBalancedT.toFixed(3)),
                        roundTimer: Number(roundTimer.toFixed(2)),
                        falling: Boolean(falling),
                        gameOver: Boolean(gameOver),
                        p1Slot: p1.slot, p1Sel: p1.sel,
                        p2Slot: p2.slot, p2Sel: p2.sel
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.stacks) && st.stacks.length === 10) {
                        stacks = st.stacks.map(arr => Array.isArray(arr) ? arr.slice() : []);
                    }
                    if (typeof st.tilt === 'number') tilt = st.tilt;
                    if (typeof st.tiltVel === 'number') tiltVel = st.tiltVel;
                    if (typeof st.level === 'number') {
                        if (st.level > guestLastLevel) {
                            guestLastLevel = st.level;
                            safeSfx('fanfare'); safeConfetti(28);
                            popups.push({ x: PIVOT_X, y: 118, text: `🏆 LEVEL ${st.level - 1} BALANCED!`, col: '#fde047', life: 1.6 });
                        }
                        level = st.level;
                    }
                    if (typeof st.targetKg === 'number') targetKg = st.targetKg;
                    if (typeof st.score === 'number') {
                        score = st.score;
                        if (score > best) best = saveBestScore(BEST_KEY, score, 'logbalance-best');
                    }
                    if (typeof st.leftKg === 'number') leftKg = st.leftKg;
                    if (typeof st.rightKg === 'number') rightKg = st.rightKg;
                    if (typeof st.holdBalancedT === 'number') holdBalancedT = st.holdBalancedT;
                    if (typeof st.roundTimer === 'number') roundTimer = st.roundTimer;
                    if (typeof st.p1Slot === 'number') p1.slot = st.p1Slot;
                    if (typeof st.p1Sel === 'number') p1.sel = st.p1Sel;
                    if (st.falling && !falling) triggerLogFall();
                    if (st.gameOver && !guestLastGameOver) {
                        guestLastGameOver = true;
                        gameOver = true;
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        safeSfx('gameover');
                        draw('💀 YOU DIED! THE LOG FELL!', `Left ${leftKg}kg vs Right ${rightKg}kg • Reached Lv.${level} • Score: ${score} • Press Rematch!`, '#ef4444');
                    }
                    updateHud();
                },
                packGuestInput() {
                    return { slot: p2.slot, sel: p2.sel, actions: guestActions.slice(-8) };
                },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    if (typeof inp.slot === 'number') p2.slot = Math.max(5, Math.min(9, inp.slot));
                    if (typeof inp.sel === 'number') p2.sel = Math.max(0, Math.min(BLOCKS.length - 1, inp.sel));
                    if (Array.isArray(inp.actions)) {
                        for (const act of inp.actions) {
                            if (!act || !act.seq || act.seq <= hostLastGuestActSeq) continue;
                            hostLastGuestActSeq = act.seq;
                            if (act.kind === 'place') placeBlock(2, act.slot, act.sel);
                            else if (act.kind === 'mine') { p2.slot = Math.max(5, Math.min(9, act.slot)); mineTopBlock(2); }
                        }
                    }
                }
            });
        }

        global.startLogBalanceGame = startLogBalance;
        global.togglePauseLogBalance = togglePauseLogBalance;
        global.__getLogBalanceState = () => ({
            active, paused, gameOver, falling, tilt, tiltVel,
            leftKg, rightKg, balanced: leftKg === rightKg,
            level, targetKg, balancedCount, score,
            p1Slot: p1.slot, p2Slot: p2.slot, p1Sel: p1.sel, p2Sel: p2.sel,
            blocksCount: stacks.reduce((acc, st) => acc + st.length, 0),
            twoPlayerOnly: true,
            _testStep(dt) { update(dt); draw(); },
            _testPlace(plNum, slot, blkIdx) { return placeBlock(plNum, slot, blkIdx); },
            _testMine(plNum) { return mineTopBlock(plNum); }
        });

        registerGame('logbalance', {
            start: startLogBalance,
            togglePause: togglePauseLogBalance,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active,
            isPaused: () => paused,
            renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLogBalanceGame);
        else initLogBalanceGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
