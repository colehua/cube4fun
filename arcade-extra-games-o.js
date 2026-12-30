// =============================================================================
// 🪵 LOG BALANCE (GAME #188) — 2P ONLINE, BOT MODE & SAME-DEVICE 2P!
// Two players stand on opposite sides of a long Minecraft Oak Log over bubbling
// lava. Both players have the EXACT SAME 5 Minecraft block types (1 block of
// every type). Every round has a 6-second countdown to pick 1 remaining block:
// - When the 6-second countdown hits 0, BOTH players AUTOMATICALLY place their
//   selected block onto their side of the log!
// - SAME WEIGHT -> Log stays balanced! Score + coins, and the used block is
//   crossed off. Balance all 5 blocks to clear the set and get a fresh 5-block bag!
// - DIFFERENT WEIGHT -> Log tips violently into the lava and YOU DIE & FAIL!
// Modes:
// - 👑 Host / 🤝 Join (Online 2P — exact Battle... room-code lobby!)
// - 🤖 Bot Mode (Easy / Medium / Hard teammate Bot!)
// - 🖥️ Same-Device 2P (Local keyboard + split-screen touch!)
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
            isTypingTarget, getCanvasPoint, drawOverlay, registerGame, playAgain = () => false, againText = () => 'Tap or press START to play again!'
        } = H_API;

        const W = canvas.width;
        const H = canvas.height;
        const BEST_KEY = 'cube_logbalance_best';

        const PIVOT_X = W * 0.5;
        const PIVOT_Y = 286;
        const LOG_HALF = 282;
        const LOG_THICK = 28;
        const SLOT_STEP = 50;
        const FALL_ANGLE = 0.47;
        const LAVA_Y = H - 64;
        const COUNTDOWN_SECS = 6.0;
        const RIDDLE_COUNTDOWN_SECS = 8.0;

        // Interactive canvas buttons (Bot Mode early lock-in + End-screen Rematch & Lobby)
        const PLACE_NOW_BTN = { x: PIVOT_X - 96, y: 98, w: 192, h: 26 };
        const RETRY_BTN = { x: PIVOT_X - 154, y: H * 0.5 + 58, w: 146, h: 42 };
        const LOBBY_BTN = { x: PIVOT_X + 10, y: H * 0.5 + 58, w: 144, h: 42 };

        // Exact 5 Minecraft block types — EACH player gets 1 block of every type!
        const BLOCKS = [
            { id: 'wool',     name: 'Wool',       kg: 1,  base: '#f1f5f9', hi: '#ffffff', lo: '#cbd5e1', accent: '#94a3b8' },
            { id: 'planks',   name: 'Oak Planks', kg: 2,  base: '#b47b3d', hi: '#d49a56', lo: '#8a5926', accent: '#6d441b' },
            { id: 'cobble',   name: 'Cobble',     kg: 4,  base: '#78716c', hi: '#a8a29e', lo: '#57534e', accent: '#44403c' },
            { id: 'iron',     name: 'Iron',       kg: 6,  base: '#cbd5e1', hi: '#f8fafc', lo: '#94a3b8', accent: '#64748b' },
            { id: 'obsidian', name: 'Obsidian',   kg: 10, base: '#2e1065', hi: '#581c87', lo: '#170733', accent: '#7c3aed' }
        ];

        // 🧩 30 DEVIOUS Minecraft riddles (6 per block) — NO direct names, NO weight giveaways: solve by lore + elimination, or the log tips!
        const BLOCK_RIDDLES = {
            wool: [
                'A sheep parts with it without losing a heart — three of these and some lumber stand between you and a sleepless night.',
                'Eight sticks in a square with one of these in the middle hangs a picture on the wall of a king.',
                'Dunk it in dye and it takes sixteen colors; roll it thin and footsteps go quiet on the library floor.',
                'Spiders spin its stringy cousin — this soft white version is sheared off a grazing mob.',
                'Shear it, dye it, weave it — beds, banners and carpets all begin as this quiet cube.',
                'A wandering trader sometimes swaps emeralds for it — soft as fresh snow, silent as a whisper.'
            ],
            planks: [
                'One log becomes four of these, and four of these become the table that unlocks every recipe in the game.',
                'It remembers the shape of a tree — dropped in water it bobs back up, smelling of cabins.',
                'Doors, boats, chests, ladders and fences all begin their lives as squares of this.',
                'The first roof, the first floor, the first bridge over lava — warm brown boards, chopped from the forest.',
                'Sticks are born from it in pairs, and a crafting table is its crowning glory.',
                'A village lectern, a sailor\'s boat, a farmer\'s fence — the carpenter\'s humble starting point.'
            ],
            cobble: [
                'Water kisses flowing lava and this bumpy gray skin forms — punch it out of a cave wall with your bare fist.',
                'Every beginner\'s furnace and first tool upgrade stands on this cracked gray rubble.',
                'It is what the mountain is made of — not the shiny veins, just the honest stone between them.',
                'A silverfish sometimes sleeps inside its smooth cousin; this rough version just dreams of being a furnace.',
                'Break stone underground and this is what crumbles into your hands — humbler than metal, tougher than wood.',
                'Mossy patches creep over the dungeon version of this — ancient stronghold walls are sewn from it.'
            ],
            iron: [
                'Pale veins hide in deep stone; smelt them and a golem rises to guard the village square.',
                'It begins as raw nuggets in a cave ravine, ends as rails, buckets and the shears that free a sheep.',
                'An anvil\'s heartbeat, a shield\'s bright face, a piston\'s strong arm — all forged from this silver metal.',
                'Compasses point true thanks to its dust, and minecart rails sing because of its ingots.',
                'Raw, it clinks deep underground; smelted, it rings on an anvil and locks a rich player\'s vault.',
                'Villagers trade their finest gear for its blocky heft — a bright metal with a hammer-song.'
            ],
            obsidian: [
                'Purple-black glass born when water meets a lava source — it shatters anything weaker than diamond\'s touch.',
                'Ten of these frame a doorway to another dimension; four ring a book to awaken a librarian\'s finest magic.',
                'A creeper\'s explosion only scars it, and an End Crystal sometimes wears its crown on a tall pillar.',
                'Mine it with anything less than diamond and it sulks, dropping nothing, daring you to upgrade.',
                'It drank the lava lake and never gave the heat back — the heaviest shadow hiding in your bag.',
                'Its crying cousin weeps purple tears in ruined portals; the dry original guards the End\'s black towers.'
            ]
        };
        const HARD_RIDDLES = {
            wool:     ['A painting\'s secret center.', 'The bed\'s softest ingredient — sheared, never slain.', 'Spider\'s stringy cousin, sheep\'s warm coat.'],
            planks:   ['One log, multiplied by four.', 'The table that makes all tables begins here.', 'Cabin walls that bob on water.'],
            cobble:   ['Lava and water\'s rough handshake.', 'First furnace food, straight from the cave floor.', 'The mountain\'s honest gray bones.'],
            iron:     ['The golem\'s heart, smelted from cave veins.', 'Shears, rails and buckets sing its name.', 'Silver dust that points you home.'],
            obsidian: ['Ten frame a hell-gate; four ring a spell-book.', 'Diamond-only rock that laughs at explosions.', 'Lava\'s black-glass scar.']
        };
        const SECRET_LINES = [
            'No hint this time — trust your instincts!',
            'My lips are sealed! Guess which block I picked!',
            'Secret turn! Can you read my mind in 6 seconds?'
        ];

        // 10 symmetrical log positions: Left 0..4 (-1..-5 inward->outward), Right 5..9 (+1..+5 inward->outward)
        const LEFT_SLOTS  = [-1, -2, -3, -4, -5];
        const RIGHT_SLOTS = [1, 2, 3, 4, 5];

        let active = false, paused = false, raf = null, lastTs = 0;
        let playMode = 'local2p'; // 'online2p' | 'bot' | 'local2p'
        let botDiff = 'easy';     // 'easy' | 'medium' | 'hard'
        let onlineRole = 'none', onlinePeerName = 'Player 2', onlineCode = '';
        let guestSelSeq = 0, hostLastGuestSelSeq = 0, guestLastRevealSeq = 0, guestLastGameOver = false;

        let gameOver = false, falling = false, fallT = 0;
        let phase = 'pick'; // 'pick' | 'matched' | 'mismatch'
        let countdown = COUNTDOWN_SECS;
        let roundCountdownMax = COUNTDOWN_SECS;
        let lastBeepSec = 6;
        let phaseTimer = 0;
        let revealSeq = 0;
        let lastReveal = null; // { b1, b2, matched }

        let score = 0, best = readBestScore(BEST_KEY);
        let setNum = 1, roundInSet = 0, totalMatched = 0, streak = 0;
        let tilt = 0, tiltVel = 0, logDropY = 0, logDropVy = 0, logBounce = 0;
        let leftKg = 0, rightKg = 0;
        let animT = 0, shakeT = 0;
        let lavaBubbles = [];

        // Placed blocks on left (0..4) & right (0..4) of the log (each entry is a block index 0..4)
        let leftPlaced = [];
        let rightPlaced = [];

        // Each player has the exact same 5 block types, with 1 block in every type!
        let p1Bag = [1, 1, 1, 1, 1];
        let p2Bag = [1, 1, 1, 1, 1];
        let p1 = { sel: 0, placeAnim: 0, xVis: LEFT_SLOTS[0] * SLOT_STEP };
        let p2 = { sel: 0, placeAnim: 0, xVis: RIGHT_SLOTS[0] * SLOT_STEP };
        let botHintText = '';
        let botClueKind = 'riddle'; // 'riddle' | 'tell' | 'secret'
        let botPlannedIdx = 0;
        const lastRiddleIdx = Object.create(null);

        let fallingPieces = [];
        let sparks = [];
        let popups = [];
        let clouds = [
            { x: 90, y: 82, w: 84, spd: 9 },
            { x: 340, y: 66, w: 112, spd: 7 },
            { x: 610, y: 92, w: 92, spd: 10 }
        ];
        let embers = [];

        // On-canvas 5-block hotbars (P1 Left & P2 Right)
        const HOTBAR_Y = H - 56;
        const SLOT_BTN_W = 58, SLOT_BTN_H = 48, SLOT_BTN_GAP = 6;
        const BAR_W = 5 * SLOT_BTN_W + 4 * SLOT_BTN_GAP;
        const P1_HOTBAR_X = 16;
        const P2_HOTBAR_X = W - 16 - BAR_W;

        function firstAvailableIdx(bag) {
            for (let i = 0; i < BLOCKS.length; i++) {
                if (bag[i] > 0) return i;
            }
            return 0;
        }

        function remainingIndices(bag) {
            const out = [];
            for (let i = 0; i < BLOCKS.length; i++) {
                if (bag[i] > 0) out.push(i);
            }
            return out;
        }

        function cycleSelection(playerNum, dir) {
            const bag = playerNum === 1 ? p1Bag : p2Bag;
            const pl = playerNum === 1 ? p1 : p2;
            const avail = remainingIndices(bag);
            if (!avail.length) return false;
            const curPos = avail.indexOf(pl.sel);
            const nextPos = curPos < 0 ? 0 : (curPos + dir + avail.length) % avail.length;
            pl.sel = avail[nextPos];
            safeSfx('slice');
            if (playMode === 'online2p' && onlineRole === 'guest' && playerNum === 2) {
                guestSelSeq++;
                if (global.CubeJoin) global.CubeJoin.pushNow('logbalance');
            }
            return true;
        }

        function selectBlock(playerNum, idx) {
            if (!active || paused || falling || gameOver || phase !== 'pick') return false;
            if (idx < 0 || idx >= BLOCKS.length) return false;
            const bag = playerNum === 1 ? p1Bag : p2Bag;
            if (bag[idx] <= 0) {
                safeSfx('bonk');
                return false;
            }
            const pl = playerNum === 1 ? p1 : p2;
            pl.sel = idx;
            safeSfx('slice');
            if (playMode === 'online2p' && onlineRole === 'guest' && playerNum === 2) {
                guestSelSeq++;
                if (global.CubeJoin) global.CubeJoin.pushNow('logbalance');
            }
            return true;
        }

        function pickFreshRiddle(pool, key) {
            if (!pool || !pool.length) return 'Match my block!';
            if (pool.length === 1) return pool[0];
            let idx = Math.floor(Math.random() * pool.length);
            if (idx === lastRiddleIdx[key]) idx = (idx + 1) % pool.length;
            lastRiddleIdx[key] = idx;
            return pool[idx];
        }

        function chooseBotMoveForRound() {
            const avail = remainingIndices(p2Bag);
            if (!avail.length) { botPlannedIdx = 0; botHintText = ''; botClueKind = 'secret'; return; }
            botPlannedIdx = avail[Math.floor(Math.random() * avail.length)];
            p2.sel = botPlannedIdx;
            const blk = BLOCKS[botPlannedIdx];

            if (botDiff === 'easy') {
                // Easy Bot ALWAYS tells you directly what block to place (6s timer)!
                botClueKind = 'tell';
                botHintText = avail.length === 1
                    ? `Only 1 block left — place ${blk.name} (${blk.kg}kg)!`
                    : `Place ${blk.name} (${blk.kg}kg) to match me!`;
            } else if (botDiff === 'medium') {
                // Medium Bot gives Minecraft riddles (8s countdown)!
                botClueKind = 'riddle';
                botHintText = pickFreshRiddle(BLOCK_RIDDLES[blk.id], 'm_' + blk.id);
            } else {
                // Hard Bot: 50% tricky short riddle (8s), 50% silent secret turn (6s)!
                if (avail.length === 1) {
                    botClueKind = 'tell';
                    botHintText = `Only 1 block left — finish the set with ${blk.name} (${blk.kg}kg)!`;
                } else if (Math.random() < 0.50) {
                    botClueKind = 'riddle';
                    botHintText = pickFreshRiddle(HARD_RIDDLES[blk.id], 'h_' + blk.id);
                } else {
                    botClueKind = 'secret';
                    botHintText = pickFreshRiddle(SECRET_LINES, 'sec');
                }
            }
        }

        function startNextPickRound() {
            phase = 'pick';
            phaseTimer = 0;
            lastReveal = null;
            if (p1Bag[p1.sel] <= 0) p1.sel = firstAvailableIdx(p1Bag);
            if (p2Bag[p2.sel] <= 0) p2.sel = firstAvailableIdx(p2Bag);
            if (playMode === 'bot') {
                chooseBotMoveForRound();
            } else {
                botHintText = '';
                botClueKind = 'secret';
            }
            // Riddle turns get an 8-second countdown so players have time to solve it!
            // Easy / Tell / Secret / 2P turns use the crisp 6-second countdown!
            const isRiddleTurn = (playMode === 'bot' && botClueKind === 'riddle');
            roundCountdownMax = isRiddleTurn ? RIDDLE_COUNTDOWN_SECS : COUNTDOWN_SECS;
            countdown = roundCountdownMax;
            lastBeepSec = Math.ceil(roundCountdownMax);
            updateHud();
        }

        function updateHud() {
            setElText('logbalance-score', score);
            const leftLeft = p1Bag.reduce((a, b) => a + b, 0);
            const modeTag = playMode === 'online2p'
                ? `🌐 2P (${onlineCode || 'LIVE'})`
                : (playMode === 'bot' ? `🤖 ${botDiff.toUpperCase()} BOT` : '🖥️ 2P');
            setElText('logbalance-stat2', `${modeTag} • Set ${setNum} (${5 - leftLeft}/5)${streak >= 2 ? ` 🔥x${streak}` : ''}`);
            setElText('logbalance-stat3', phase === 'pick'
                ? `${roundCountdownMax >= RIDDLE_COUNTDOWN_SECS ? '🧩' : '⏱️'} ${Math.max(0, Math.ceil(countdown))}s • 🔵${leftKg}kg ⚖️ 🔴${rightKg}kg`
                : `🔵${leftKg}kg ⚖️ 🔴${rightKg}kg`);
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
            leftPlaced = [];
            rightPlaced = [];
            p1Bag = [1, 1, 1, 1, 1];
            p2Bag = [1, 1, 1, 1, 1];
            gameOver = false;
            falling = false;
            fallT = 0;
            score = 0;
            setNum = 1;
            roundInSet = 0;
            totalMatched = 0;
            streak = 0;
            tilt = 0;
            tiltVel = 0;
            logDropY = 0;
            logDropVy = 0;
            logBounce = 0;
            leftKg = 0;
            rightKg = 0;
            shakeT = 0;
            revealSeq = 0;
            lastReveal = null;
            p1 = { sel: 0, placeAnim: 0, xVis: LEFT_SLOTS[0] * SLOT_STEP };
            p2 = { sel: 0, placeAnim: 0, xVis: RIGHT_SLOTS[0] * SLOT_STEP };
            fallingPieces = [];
            sparks = [];
            popups = [];
            embers = [];
            lavaBubbles = [];
            for (let i = 0; i < 16; i++) {
                embers.push({ x: Math.random() * W, y: LAVA_Y + Math.random() * 50, vy: 20 + Math.random() * 35, s: 3 + Math.random() * 3 });
            }
            for (let i = 0; i < 7; i++) {
                lavaBubbles.push({ x: 40 + Math.random() * (W - 80), r: 3 + Math.random() * 6, phase: Math.random() * Math.PI * 2, spd: 1.4 + Math.random() * 1.4 });
            }
            startNextPickRound();
        }

        function startLogBalance(modeOverride, diffOverride) {
            if (playAgain('logbalance')) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            if (typeof global.pauseAllActiveGames === 'function') global.pauseAllActiveGames('logbalance');
            if (Extra && typeof Extra.pauseAll === 'function') Extra.pauseAll('logbalance');
            if (modeOverride) playMode = modeOverride;
            if (diffOverride) botDiff = diffOverride;
            if (playMode !== 'online2p') { onlineRole = 'none'; onlineCode = ''; }
            active = true;
            paused = false;
            resetGame();
            const pBtn = document.getElementById('btn-logbalance-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            if (playMode === 'bot') {
                const botMsg = botDiff === 'easy'
                    ? '🟢 EASY BOT! Bot tells you what to place • ⏱️ 6s countdown — match weight or DIE!'
                    : (botDiff === 'medium'
                        ? '🟠 MEDIUM BOT! Solve the Minecraft riddle • 🧩 8s countdown — match weight or DIE!'
                        : '🔴 HARD BOT! 🧩 Tricky Riddles (8s) & 🤫 Secret Turns (6s) — match weight or DIE!');
                setElText('logbalance-status', botMsg);
            } else if (playMode === 'online2p') {
                setElText('logbalance-status', onlineRole === 'host'
                    ? `🌐 ONLINE 2P (${onlineCode}) • You are 🔵 P1 vs ${onlinePeerName} (🔴 P2) — Pick 1 of 5 blocks in 6s! Auto-places at 0!`
                    : `🌐 ONLINE 2P (${onlineCode}) • You are 🔴 P2 vs ${onlinePeerName} (🔵 P1) — Pick 1 of 5 blocks in 6s! Auto-places at 0!`);
            } else {
                setElText('logbalance-status', '🪵 2P COUNTDOWN! Each player has 5 blocks (1 of each) — pick in 6s! Auto-places at 0: same weight or DIE!');
            }
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function startLogBalanceBot(diff) {
            playMode = 'bot';
            botDiff = (diff === 'medium' || diff === 'hard') ? diff : 'easy';
            startLogBalance('bot', botDiff);
        }

        function togglePauseLogBalance() {
            if (!active || gameOver) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-logbalance-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ LOG BALANCE PAUSED', 'Press P or Resume — pick your block before the 6s timer ends!');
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

        function triggerLogFall(forcedDir) {
            if (falling) return;
            falling = true;
            fallT = 0;
            const dir = forcedDir || (tilt >= 0 ? 1 : -1);
            if (Math.abs(tilt) < 0.08) tilt = dir * 0.14;
            logDropVy = -70;
            shakeT = 0.6;
            safeSfx('explosion');
            fallingPieces = [];
            const p1SlotX = LEFT_SLOTS[Math.min(4, Math.max(0, leftPlaced.length - 1))] * SLOT_STEP;
            const p2SlotX = RIGHT_SLOTS[Math.min(4, Math.max(0, rightPlaced.length - 1))] * SLOT_STEP;
            for (const [isP1, sx] of [[true, p1SlotX], [false, p2SlotX]]) {
                const pos = toWorldOnLog(sx, -LOG_THICK * 0.5 - 38);
                fallingPieces.push({
                    kind: isP1 ? 'p1' : 'p2',
                    x: pos.x, y: pos.y,
                    vx: dir * (130 + Math.random() * 60),
                    vy: -160 - Math.random() * 70,
                    rot: tilt, vrot: dir * 5.2
                });
            }
            for (let i = 0; i < leftPlaced.length; i++) {
                const pos = toWorldOnLog(LEFT_SLOTS[i] * SLOT_STEP, -LOG_THICK * 0.5 - 16);
                fallingPieces.push({
                    kind: 'block', bIdx: leftPlaced[i],
                    x: pos.x, y: pos.y,
                    vx: dir * (90 + Math.random() * 140),
                    vy: -90 - Math.random() * 120,
                    rot: tilt, vrot: (Math.random() - 0.5) * 9
                });
            }
            for (let i = 0; i < rightPlaced.length; i++) {
                const pos = toWorldOnLog(RIGHT_SLOTS[i] * SLOT_STEP, -LOG_THICK * 0.5 - 16);
                fallingPieces.push({
                    kind: 'block', bIdx: rightPlaced[i],
                    x: pos.x, y: pos.y,
                    vx: dir * (90 + Math.random() * 140),
                    vy: -90 - Math.random() * 120,
                    rot: tilt, vrot: (Math.random() - 0.5) * 9
                });
            }
            popups.push({ x: PIVOT_X, y: PIVOT_Y - 56, text: '🔥 WRONG WEIGHT — THE LOG FELL!!', col: '#ef4444', life: 1.6 });
        }

        function resolveAutoPlace() {
            // Ensure valid remaining block for both players (auto-picks first remaining if needed)
            const b1 = p1Bag[p1.sel] > 0 ? p1.sel : firstAvailableIdx(p1Bag);
            const b2 = (playMode === 'bot' && p2Bag[botPlannedIdx] > 0)
                ? botPlannedIdx
                : (p2Bag[p2.sel] > 0 ? p2.sel : firstAvailableIdx(p2Bag));
            p1.sel = b1;
            p2.sel = b2;

            // Consume 1 block from each player's 5-block inventory
            p1Bag[b1] = Math.max(0, p1Bag[b1] - 1);
            p2Bag[b2] = Math.max(0, p2Bag[b2] - 1);
            leftPlaced.push(b1);
            rightPlaced.push(b2);
            p1.placeAnim = 0.28;
            p2.placeAnim = 0.28;

            const blk1 = BLOCKS[b1];
            const blk2 = BLOCKS[b2];
            leftKg += blk1.kg;
            rightKg += blk2.kg;

            const idxPos = Math.min(4, leftPlaced.length - 1);
            const pt1 = toWorldOnLog(LEFT_SLOTS[idxPos] * SLOT_STEP, -LOG_THICK * 0.5 - 18);
            const pt2 = toWorldOnLog(RIGHT_SLOTS[idxPos] * SLOT_STEP, -LOG_THICK * 0.5 - 18);
            spawnSparks(pt1.x, pt1.y, blk1.hi, 12);
            spawnSparks(pt2.x, pt2.y, blk2.hi, 12);
            safeSfx('brick');

            const matched = (blk1.kg === blk2.kg);
            revealSeq++;
            lastReveal = { b1, b2, matched };

            if (matched) {
                phase = 'matched';
                phaseTimer = 1.55;
                roundInSet++;
                totalMatched++;
                streak++;
                logBounce = 1.0;
                const streakMult = 1 + Math.min(2.0, (streak - 1) * 0.25);
                const gain = Math.round((150 + setNum * 50) * streakMult);
                score += gain;
                const coinGain = 5 + (streak >= 3 ? 2 : 0);
                const c = safeCoins(coinGain, 'Log Balance Weight Match!', 'logbalance', true);
                safeSfx('score');
                spawnSparks(PIVOT_X, PIVOT_Y - 26, '#4ade80', 18);
                const streakTag = streak >= 2 ? ` 🔥x${streak}` : '';
                popups.push({
                    x: PIVOT_X, y: 126,
                    text: `⚖️ SAME WEIGHT! ${blk1.kg}kg = ${blk2.kg}kg!${streakTag} +${gain} (+${c || coinGain}💰)`,
                    col: '#4ade80', life: 1.55
                });
                if (roundInSet >= BLOCKS.length) {
                    const setBonus = 300 + setNum * 100 + streak * 25;
                    score += setBonus;
                    const g = safeCoins(20 + (streak >= 5 ? 5 : 0), `Log Balance Set ${setNum} Clear!`, 'logbalance', false);
                    safeSfx('fanfare');
                    safeConfetti(40);
                    popups.push({
                        x: PIVOT_X, y: 158,
                        text: `🏆 ALL 5 BLOCKS BALANCED! SET ${setNum} CLEAR! (+${g || 20}💰)`,
                        col: '#fde047', life: 1.85
                    });
                }
                if (score > best) best = saveBestScore(BEST_KEY, score, 'logbalance-best');
            } else {
                // NOT the same weight -> log tips sharply to heavier side, players fall & FAIL!
                streak = 0;
                phase = 'mismatch';
                phaseTimer = 0.45;
                const heavyDir = blk2.kg > blk1.kg ? 1 : -1;
                tiltVel = heavyDir * 2.1;
                shakeT = 0.4;
                safeSfx('warning');
                popups.push({
                    x: PIVOT_X, y: 126,
                    text: `❌ NOT EQUAL! 🔵 ${blk1.kg}kg ${blk1.name} ≠ 🔴 ${blk2.kg}kg ${blk2.name}!`,
                    col: '#f87171', life: 1.8
                });
            }
            updateHud();
            if (playMode === 'online2p' && onlineRole === 'host' && global.CubeJoin) {
                global.CubeJoin.pushNow('logbalance');
            }
        }

        function finishGameOver() {
            gameOver = true;
            active = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, 'logbalance-best');
            const bon = Math.floor(score / 60);
            if (bon > 0) safeCoins(bon, 'Log Balance Survival!', 'logbalance', false);
            safeSfx('gameover');
            updateHud();
            const b1 = lastReveal ? BLOCKS[lastReveal.b1] : BLOCKS[0];
            const b2 = lastReveal ? BLOCKS[lastReveal.b2] : BLOCKS[0];
            const detail = `P1 placed ${b1.kg}kg ${b1.name} ≠ P2 placed ${b2.kg}kg ${b2.name} • Matched: ${totalMatched} • Score: ${score}`;
            setElText('logbalance-status', `💀 YOU DIED! YOU FAILED! ${detail}`);
            draw('💀 YOU DIED! YOU FAILED!', `${detail} • Tap or Press Space to Retry!`, '#ef4444');
            if (playMode === 'online2p' && onlineRole === 'host' && global.CubeJoin) {
                global.CubeJoin.pushNow('logbalance');
            }
        }

        function update(dt) {
            animT += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            if (logBounce > 0) logBounce = Math.max(0, logBounce - dt * 3.8);
            if (p1.placeAnim > 0) p1.placeAnim = Math.max(0, p1.placeAnim - dt);
            if (p2.placeAnim > 0) p2.placeAnim = Math.max(0, p2.placeAnim - dt);
            for (const lb of lavaBubbles) {
                lb.phase += lb.spd * dt;
                if (lb.phase > Math.PI * 2) {
                    lb.phase -= Math.PI * 2;
                    lb.x = 40 + Math.random() * (W - 80);
                }
            }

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
                popups[i].y -= 24 * dt; popups[i].life -= dt;
                if (popups[i].life <= 0) popups.splice(i, 1);
            }

            if (gameOver) return;

            const activeSlot = Math.min(4, leftPlaced.length);
            const p1TargetX = LEFT_SLOTS[activeSlot] * SLOT_STEP;
            const p2TargetX = RIGHT_SLOTS[activeSlot] * SLOT_STEP;
            p1.xVis += (p1TargetX - p1.xVis) * Math.min(1, dt * 14);
            p2.xVis += (p2TargetX - p2.xVis) * Math.min(1, dt * 14);

            // Online Guest interpolates locally & applies Host's authoritative countdown/reveal/fall
            if (playMode === 'online2p' && onlineRole === 'guest') {
                if (phase === 'pick') {
                    countdown = Math.max(0, countdown - dt);
                }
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
                updateHud();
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
                    finishGameOver();
                }
                return;
            }

            if (phase === 'pick') {
                // Keep log gently balanced while picking
                tiltVel += (-tilt * 8.5 - tiltVel * 4.5) * dt;
                tilt += tiltVel * dt;

                countdown -= dt;
                const ceilSec = Math.ceil(countdown);
                if (ceilSec < lastBeepSec && ceilSec >= 1 && ceilSec <= 3) {
                    lastBeepSec = ceilSec;
                    safeSfx('warning');
                }
                if (countdown <= 0) {
                    countdown = 0;
                    resolveAutoPlace();
                }
                updateHud();
            } else if (phase === 'matched') {
                tiltVel += (-tilt * 10 - tiltVel * 5) * dt;
                tilt += tiltVel * dt;
                phaseTimer -= dt;
                if (phaseTimer <= 0) {
                    if (roundInSet >= BLOCKS.length) {
                        // Refill fresh 5-block set (1 of each type!) for next set!
                        setNum++;
                        roundInSet = 0;
                        leftPlaced = [];
                        rightPlaced = [];
                        leftKg = 0;
                        rightKg = 0;
                        p1Bag = [1, 1, 1, 1, 1];
                        p2Bag = [1, 1, 1, 1, 1];
                        popups.push({ x: PIVOT_X, y: 146, text: `🪵 SET ${setNum} — FRESH 5 BLOCKS DEALT!`, col: '#38bdf8', life: 1.5 });
                    }
                    startNextPickRound();
                    if (playMode === 'online2p' && onlineRole === 'host' && global.CubeJoin) {
                        global.CubeJoin.pushNow('logbalance');
                    }
                }
            } else if (phase === 'mismatch') {
                const heavyDir = (lastReveal && BLOCKS[lastReveal.b2].kg > BLOCKS[lastReveal.b1].kg) ? 1 : -1;
                tiltVel += heavyDir * 3.8 * dt;
                tilt += tiltVel * dt;
                phaseTimer -= dt;
                if (Math.abs(tilt) >= FALL_ANGLE || phaseTimer <= 0) {
                    triggerLogFall(heavyDir);
                }
            }
        }

        // Crisp procedural Minecraft voxel block drawer
        function drawMcBlock(x, y, s, blk, showWeight = true) {
            const half = s * 0.5;
            ctx.fillStyle = blk.base;
            ctx.fillRect(x - half, y - half, s, s);
            ctx.fillStyle = blk.hi;
            ctx.fillRect(x - half, y - half, s, 4);
            ctx.fillRect(x - half, y - half, 4, s);
            ctx.fillStyle = blk.lo;
            ctx.fillRect(x - half, y + half - 4, s, 4);
            ctx.fillRect(x + half - 4, y - half, 4, s);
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
            } else if (blk.id === 'iron') {
                ctx.strokeStyle = blk.hi;
                ctx.lineWidth = 1.5;
                ctx.strokeRect(x - half + 5, y - half + 5, s - 10, s - 10);
            }
            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1.8;
            ctx.strokeRect(x - half, y - half, s, s);
            if (showWeight) {
                ctx.fillStyle = (blk.id === 'wool' || blk.id === 'iron') ? '#0f172a' : '#ffffff';
                ctx.font = `900 ${s >= 28 ? 11 : 10}px Outfit, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`${blk.kg}kg`, x, y + 0.5);
            }
        }

        function drawMysteryBlock(x, y, s, accentCol) {
            const half = s * 0.5;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.fillRect(x - half, y - half, s, s);
            ctx.strokeStyle = accentCol;
            ctx.lineWidth = 2.2;
            ctx.strokeRect(x - half, y - half, s, s);
            ctx.fillStyle = '#fde047';
            ctx.font = '900 16px DynaPuff, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('?', x, y + 1);
        }

        function drawMcPlayer(x, y, isP1, placeAnim, label) {
            ctx.save();
            ctx.translate(x, y);
            const hop = placeAnim > 0 ? -Math.sin((placeAnim / 0.28) * Math.PI) * 10 : 0;
            ctx.translate(0, hop);
            ctx.fillStyle = isP1 ? '#1e3a8a' : '#7f1d1d';
            ctx.fillRect(-7, -10, 6, 10);
            ctx.fillRect(1, -10, 6, 10);
            const mcSk = (isP1 && global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
            ctx.fillStyle = mcSk ? mcSk.body : (isP1 ? '#0ea5e9' : '#f43f5e');
            ctx.fillRect(-8, -24, 16, 14);
            ctx.strokeStyle = mcSk ? mcSk.border : '#0f172a'; ctx.lineWidth = 1.5;
            ctx.strokeRect(-8, -24, 16, 14);
            if (mcSk && global.CubeSkin) {
                global.CubeSkin.drawCube2D(ctx, 0, -31.5, 16, { grid: 2, radius: 2, lineWidth: 1.5 });
            } else {
                ctx.fillStyle = isP1 ? '#f5cba7' : '#fde2c4';
                ctx.fillRect(-8, -39, 16, 15);
                ctx.fillStyle = isP1 ? '#451a03' : '#b45309';
                ctx.fillRect(-8, -39, 16, 5);
                ctx.strokeRect(-8, -39, 16, 15);
            }
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(isP1 ? 0 : -6, -32, 3, 3);
            ctx.fillRect(isP1 ? 4 : -2, -32, 3, 3);
            ctx.fillStyle = isP1 ? '#38bdf8' : '#fb7185';
            ctx.font = '900 11px DynaPuff, Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(label || (isP1 ? 'P1' : 'P2'), 0, -47);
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

            ctx.fillStyle = 'rgba(248, 250, 252, 0.84)';
            for (const c of clouds) {
                if (global.CubeProps?.ready()) { // a soft cloud
                    for (let k = 0; k < 7; k++) { const t = k / 6, r = c.w * (0.13 + 0.12 * Math.sin(t * 3.14)), qx = c.x + c.w * t, qy = c.y + 12 - r * 0.5 + (k % 2) * 3, q = ctx.createRadialGradient(qx, qy - r * 0.3, 0, qx, qy, r); q.addColorStop(0, 'rgba(255,255,255,0.80)'); q.addColorStop(0.6, 'rgba(238,244,252,0.42)'); q.addColorStop(1, 'rgba(225,235,248,0)'); ctx.fillStyle = q; ctx.fillRect(qx - r, qy - r, r * 2, r * 2); }
                    ctx.fillStyle = 'rgba(248, 250, 252, 0.84)'; continue;
                }
                ctx.fillRect(c.x, c.y, c.w, 18);
                ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
                ctx.fillRect(c.x, c.y + 14, c.w, 5);
                ctx.fillStyle = 'rgba(248, 250, 252, 0.84)';
            }

            // Cliffs, Flickering Minecraft Torches & Cobblestone Pivot Pillar
            ctx.fillStyle = '#334155';
            ctx.fillRect(0, 188, 44, LAVA_Y - 188);
            ctx.fillRect(W - 44, 188, 44, LAVA_Y - 188);
            ctx.fillStyle = '#16a34a';
            ctx.fillRect(0, 180, 46, 12);
            ctx.fillRect(W - 46, 180, 46, 12);
            // Glowing Minecraft Torches on left & right ravine ledges
            const flicker = 0.85 + Math.sin(animT * 14) * 0.15;
            for (const tx of [22, W - 22]) {
                const tg = ctx.createRadialGradient(tx, 160, 2, tx, 160, 34 * flicker);
                tg.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
                tg.addColorStop(0.5, 'rgba(249, 115, 22, 0.22)');
                tg.addColorStop(1, 'rgba(249, 115, 22, 0)');
                ctx.fillStyle = tg;
                ctx.beginPath(); ctx.arc(tx, 160, 34 * flicker, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#78350f'; ctx.fillRect(tx - 3, 162, 6, 18);
                ctx.fillStyle = '#f97316'; ctx.fillRect(tx - 3.5, 156, 7, 7);
                ctx.fillStyle = '#fef08a'; ctx.fillRect(tx - 2, 157, 4, 4);
            }
            for (let py = PIVOT_Y + 12; py < LAVA_Y + 10; py += 26) {
                drawMcBlock(PIVOT_X, py + 13, 26, BLOCKS[2], false);
            }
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

            // 2. Oak Log + Placed Blocks + Both Players + Selected Preview Crates!
            ctx.save();
            const slamY = logBounce > 0 ? Math.sin(logBounce * Math.PI) * 5 : 0;
            ctx.translate(PIVOT_X, PIVOT_Y + logDropY + slamY);
            ctx.rotate(tilt);

            const logTop = -LOG_THICK * 0.5;
            ctx.fillStyle = '#6b4423';
            ctx.fillRect(-LOG_HALF, logTop, LOG_HALF * 2, LOG_THICK);
            for (let lx = -LOG_HALF + 6; lx < LOG_HALF - 8; lx += 24) {
                ctx.fillStyle = (Math.floor((lx + LOG_HALF) / 24) % 2 === 0) ? '#7c502b' : '#56361b';
                ctx.fillRect(lx, logTop + 2, 18, LOG_THICK - 4);
                ctx.fillStyle = '#422813';
                ctx.fillRect(lx + 4, logTop + 6, 4, LOG_THICK - 12);
            }
            ctx.fillStyle = '#9a683a'; ctx.fillRect(-LOG_HALF, logTop, LOG_HALF * 2, 5);
            ctx.fillStyle = '#3b220f'; ctx.fillRect(-LOG_HALF, logTop + LOG_THICK - 5, LOG_HALF * 2, 5);
            ctx.fillStyle = '#d4a36a';
            ctx.fillRect(-LOG_HALF, logTop + 3, 8, LOG_THICK - 6);
            ctx.fillRect(LOG_HALF - 8, logTop + 3, 8, LOG_THICK - 6);
            ctx.fillStyle = '#fde047'; ctx.fillRect(-3, logTop, 6, LOG_THICK);
            ctx.strokeStyle = '#1c1008'; ctx.lineWidth = 2.5;
            ctx.strokeRect(-LOG_HALF, logTop, LOG_HALF * 2, LOG_THICK);

            if (!falling) {
                for (let i = 0; i < 5; i++) {
                    const lx = LEFT_SLOTS[i] * SLOT_STEP;
                    const rx = RIGHT_SLOTS[i] * SLOT_STEP;
                    ctx.fillStyle = i === leftPlaced.length ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255,255,255,0.10)';
                    ctx.fillRect(lx - 18, logTop - 3, 36, 5);
                    ctx.fillStyle = i === rightPlaced.length ? 'rgba(251, 113, 133, 0.35)' : 'rgba(255,255,255,0.10)';
                    ctx.fillRect(rx - 18, logTop - 3, 36, 5);
                    if (i < leftPlaced.length) drawMcBlock(lx, logTop - 16, 30, BLOCKS[leftPlaced[i]], true);
                    if (i < rightPlaced.length) drawMcBlock(rx, logTop - 16, 30, BLOCKS[rightPlaced[i]], true);
                }

                // Draw Blue Steve (P1) & Red Alex (P2)
                const p1Label = playMode === 'online2p' ? (onlineRole === 'host' ? 'YOU (P1)' : 'P1') : 'P1';
                const p2Label = playMode === 'bot' ? '🤖 BOT' : (playMode === 'online2p' ? (onlineRole === 'guest' ? 'YOU (P2)' : 'P2') : 'P2');
                drawMcPlayer(p1.xVis, logTop, true, p1.placeAnim, p1Label);
                drawMcPlayer(p2.xVis, logTop, false, p2.placeAnim, p2Label);

                // Hovering selected block preview above each player during 6s countdown!
                if (active && !paused && phase === 'pick') {
                    const bob = Math.sin(animT * 6) * 3;
                    const showP1Real = !(playMode === 'online2p' && onlineRole === 'guest');
                    const showP2Real = (playMode === 'local2p') || (playMode === 'online2p' && onlineRole === 'guest');
                    if (showP1Real && p1Bag[p1.sel] > 0) drawMcBlock(p1.xVis, logTop - 74 + bob, 28, BLOCKS[p1.sel], true);
                    else drawMysteryBlock(p1.xVis, logTop - 74 + bob, 28, '#38bdf8');

                    if (showP2Real && p2Bag[p2.sel] > 0) drawMcBlock(p2.xVis, logTop - 74 + bob, 28, BLOCKS[p2.sel], true);
                    else drawMysteryBlock(p2.xVis, logTop - 74 + bob, 28, '#fb7185');
                }
            }
            ctx.restore();

            // Bot speech bubble (Riddle / Occasional Tell / Secret Turn) with clean 2-line wrap!
            if (active && !falling && !gameOver && playMode === 'bot' && phase === 'pick' && botHintText) {
                ctx.save();
                const bw = 344, bh = 56, bx = W - bw - 14, by = 100;
                const borderCol = botClueKind === 'tell' ? '#4ade80' : (botClueKind === 'secret' ? '#fb7185' : '#fde047');
                const badgeText = botClueKind === 'tell'
                    ? '💬 BOT TELL • 6s'
                    : (botClueKind === 'secret' ? '🤫 SECRET TURN • 6s' : '🧩 BOT RIDDLE • 8s TIMER');
                ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
                ctx.strokeStyle = borderCol; ctx.lineWidth = 2.2;
                ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 13); ctx.fill(); ctx.stroke();

                // Small speech pointer pointing down toward Bot Alex
                ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
                ctx.beginPath();
                ctx.moveTo(bx + bw * 0.56, by + bh - 1);
                ctx.lineTo(bx + bw * 0.62, by + bh + 9);
                ctx.lineTo(bx + bw * 0.67, by + bh - 1);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = borderCol; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(bx + bw * 0.56, by + bh);
                ctx.lineTo(bx + bw * 0.62, by + bh + 9);
                ctx.lineTo(bx + bw * 0.67, by + bh);
                ctx.stroke();

                // Header badge
                ctx.fillStyle = borderCol;
                ctx.font = '900 10.5px DynaPuff, Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`🤖 ${badgeText}`, bx + bw * 0.5, by + 15);

                // Word-wrap clue into up to 2 crisp lines
                ctx.font = '800 12px Outfit, sans-serif';
                const words = botHintText.split(' ');
                const lines = [];
                let cur = '';
                for (const w of words) {
                    const test = cur ? (cur + ' ' + w) : w;
                    if (ctx.measureText(test).width > bw - 24 && cur) {
                        lines.push(cur);
                        cur = w;
                    } else {
                        cur = test;
                    }
                }
                if (cur) lines.push(cur);
                ctx.fillStyle = '#f8fafc';
                if (lines.length === 1) {
                    ctx.fillText(lines[0], bx + bw * 0.5, by + 38);
                } else {
                    ctx.fillText(lines[0], bx + bw * 0.5, by + 32);
                    ctx.fillText(lines.slice(1).join(' '), bx + bw * 0.5, by + 47);
                }
                ctx.restore();
            }

            // Falling pieces tumbling into lava
            if (falling) {
                for (const fp of fallingPieces) {
                    ctx.save();
                    ctx.translate(fp.x, fp.y);
                    ctx.rotate(fp.rot);
                    if (fp.kind === 'block') drawMcBlock(0, 0, 30, BLOCKS[fp.bIdx], true);
                    else drawMcPlayer(0, 16, fp.kind === 'p1', 0);
                    ctx.restore();
                }
            }

            // 3. Bubbling Lava Pool
            const lavaGrad = ctx.createLinearGradient(0, LAVA_Y, 0, H);
            lavaGrad.addColorStop(0, '#f97316');
            lavaGrad.addColorStop(0.35, '#ea580c');
            lavaGrad.addColorStop(1, '#991b1b');
            ctx.fillStyle = lavaGrad;
            ctx.fillRect(0, LAVA_Y, W, H - LAVA_Y);
            for (let lx = 0; lx < W; lx += 24) {
                const wave = Math.sin(animT * 4.5 + lx * 0.08) * 3.5;
                ctx.fillStyle = (Math.floor(lx / 24 + animT * 2) % 2 === 0) ? '#fde047' : '#fb923c';
                ctx.fillRect(lx, LAVA_Y + wave - 2, 22, 7);
            }
            for (const em of embers) { ctx.fillStyle = '#fef08a'; ctx.fillRect(em.x, em.y, em.s, em.s); }
            for (const lb of lavaBubbles) {
                const s = Math.sin(lb.phase);
                if (s > 0) {
                    ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
                    ctx.strokeStyle = '#ea580c'; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.arc(lb.x, LAVA_Y + 14 - s * 10, lb.r * (0.5 + s * 0.7), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                }
            }
            for (const sp of sparks) { ctx.fillStyle = sp.col; ctx.fillRect(sp.x - sp.s * 0.5, sp.y - sp.s * 0.5, sp.s, sp.s); }

            // 4. Top HUD: Left Weight | Giant 6-Second Countdown | Right Weight
            ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
            ctx.fillRect(0, 0, W, 68);

            // P1 Weight Card
            ctx.fillStyle = 'rgba(14, 165, 233, 0.24)';
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(12, 8, 174, 52, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#7dd3fc'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('🔵 P1 LEFT WEIGHT', 99, 24);
            ctx.fillStyle = '#ffffff'; ctx.font = '900 20px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`${leftKg} kg`, 99, 48);

            // P2 Weight Card
            ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
            ctx.strokeStyle = '#fb7185'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(W - 186, 8, 174, 52, 12); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fda4af'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(playMode === 'bot' ? '🤖 BOT RIGHT WEIGHT' : '🔴 P2 RIGHT WEIGHT', W - 99, 24);
            ctx.fillStyle = '#ffffff'; ctx.font = '900 20px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`${rightKg} kg`, W - 99, 48);

            // Center Dynamic Countdown Panel (8s for Riddles, 6s for Easy/Tell/Secret/2P!)
            const isRiddleTimer = (roundCountdownMax >= RIDDLE_COUNTDOWN_SECS);
            const urgent = phase === 'pick' && countdown <= 3.0;
            const pulseGlow = urgent ? (0.5 + 0.5 * Math.sin(animT * 14)) : 0;
            const boxCol = falling || phase === 'mismatch' ? '#ef4444' : (phase === 'matched' ? '#22c55e' : (urgent ? '#ef4444' : (isRiddleTimer ? '#fde047' : '#38bdf8')));
            ctx.fillStyle = urgent ? `rgba(${45 + Math.round(pulseGlow * 55)}, 15, 25, 0.96)` : 'rgba(30, 41, 59, 0.94)';
            ctx.strokeStyle = boxCol; ctx.lineWidth = urgent ? 3.2 : 2.6;
            ctx.beginPath(); ctx.roundRect(196, 8, W - 392, 52, 12); ctx.fill(); ctx.stroke();

            ctx.fillStyle = boxCol;
            ctx.font = '900 16px DynaPuff, Outfit, sans-serif';
            ctx.textAlign = 'center';
            if (falling || phase === 'mismatch') {
                ctx.fillText('❌ WRONG WEIGHT — FALLING!!', PIVOT_X, 30);
            } else if (phase === 'matched') {
                ctx.fillText(streak >= 2 ? `⚖️ BALANCED! 🔥 STREAK x${streak}!` : '⚖️ SAME WEIGHT! BALANCED!', PIVOT_X, 30);
            } else {
                const secDisp = Math.max(0, Math.ceil(countdown));
                ctx.fillText(isRiddleTimer ? `🧩 SOLVE RIDDLE: ${secDisp}s` : `⏱️ PICK A BLOCK: ${secDisp}s`, PIVOT_X, 30);
            }

            // Shrinking countdown progress bar (8s for riddle, 6s for normal!)
            const barW = W - 432, barX = PIVOT_X - barW * 0.5, barY = 41;
            ctx.fillStyle = '#0f172a';
            ctx.beginPath(); ctx.roundRect(barX, barY, barW, 11, 6); ctx.fill();
            const frac = phase === 'pick' ? Math.max(0, Math.min(1, countdown / Math.max(1, roundCountdownMax))) : (phase === 'matched' ? 1 : 0);
            ctx.fillStyle = boxCol;
            ctx.beginPath(); ctx.roundRect(barX, barY, barW * frac, 11, 6); ctx.fill();

            // Sub-pill showing Round, Streak & Timer Rule + optional Bot Mode "PLACE NOW (Space)" button!
            if (active && !falling && !gameOver) {
                ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
                ctx.beginPath(); ctx.roundRect(PIVOT_X - 166, 72, 332, 22, 10); ctx.fill();
                ctx.fillStyle = isRiddleTimer ? '#fef08a' : '#e2e8f0';
                ctx.font = '800 11px Outfit, sans-serif';
                const timerLbl = isRiddleTimer ? '🧩 8s Riddle Timer!' : '⏱️ 6s Pick Timer!';
                ctx.fillText(`Set ${setNum} • Block ${Math.min(5, roundInSet + 1)}/5 • ${timerLbl}${streak >= 2 ? ` • 🔥x${streak}` : ''}`, PIVOT_X, 87);

                if (playMode === 'bot' && phase === 'pick') {
                    ctx.fillStyle = 'rgba(22, 163, 74, 0.9)';
                    ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.roundRect(PLACE_NOW_BTN.x, PLACE_NOW_BTN.y, PLACE_NOW_BTN.w, PLACE_NOW_BTN.h, 9); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '900 11.5px DynaPuff, Outfit, sans-serif';
                    ctx.fillText('⚡ PLACE NOW (SPACE)', PIVOT_X, PLACE_NOW_BTN.y + 17);
                }
            }

            // 5. Dual Bottom 5-Block Hotbars (Exact 5 types, 1 block in every type!)
            const drawHotbar = (startX, bag, selectedIdx, accentCol, tag, hideSelected) => {
                ctx.fillStyle = accentCol;
                ctx.font = '900 10.5px Outfit, sans-serif';
                ctx.textAlign = 'left';
                ctx.fillText(tag, startX + 2, HOTBAR_Y - 6);

                for (let i = 0; i < BLOCKS.length; i++) {
                    const bx = startX + i * (SLOT_BTN_W + SLOT_BTN_GAP);
                    const avail = bag[i] > 0;
                    const isSel = avail && !hideSelected && (i === selectedIdx);

                    ctx.fillStyle = !avail ? 'rgba(15, 23, 42, 0.55)' : (isSel ? 'rgba(250, 204, 21, 0.34)' : 'rgba(15, 23, 42, 0.88)');
                    ctx.strokeStyle = !avail ? 'rgba(100, 116, 139, 0.45)' : (isSel ? '#fde047' : accentCol);
                    ctx.lineWidth = isSel ? 3.2 : 1.6;
                    ctx.beginPath(); ctx.roundRect(bx, HOTBAR_Y, SLOT_BTN_W, SLOT_BTN_H, 9); ctx.fill(); ctx.stroke();

                    ctx.save();
                    if (!avail) ctx.globalAlpha = 0.30;
                    drawMcBlock(bx + SLOT_BTN_W * 0.5, HOTBAR_Y + SLOT_BTN_H * 0.5 + 1, 30, BLOCKS[i], true);
                    ctx.restore();

                    // Quantity badge ("×1" when available, "✓" when used!)
                    ctx.font = '900 10px Outfit, sans-serif';
                    ctx.textAlign = 'right';
                    if (avail) {
                        ctx.fillStyle = isSel ? '#fde047' : '#e2e8f0';
                        ctx.fillText('×1', bx + SLOT_BTN_W - 4, HOTBAR_Y + 12);
                    } else {
                        ctx.fillStyle = '#4ade80';
                        ctx.fillText('✓', bx + SLOT_BTN_W - 5, HOTBAR_Y + 13);
                    }
                    // Key number badge (1..5)
                    ctx.textAlign = 'left';
                    ctx.fillStyle = '#94a3b8';
                    ctx.fillText(String(i + 1), bx + 5, HOTBAR_Y + 12);
                }
            };

            const hideP1BarSel = (playMode === 'online2p' && onlineRole === 'guest');
            const hideP2BarSel = (playMode === 'bot') || (playMode === 'online2p' && onlineRole === 'host');
            drawHotbar(P1_HOTBAR_X, p1Bag, p1.sel, '#38bdf8', '🔵 P1 (5 BLOCKS • 1 EACH)', hideP1BarSel);
            drawHotbar(P2_HOTBAR_X, p2Bag, p2.sel, '#fb7185', playMode === 'bot' ? '🤖 BOT (5 BLOCKS • 1 EACH)' : '🔴 P2 (5 BLOCKS • 1 EACH)', hideP2BarSel);

            // Floating popups
            ctx.font = '900 15.5px DynaPuff, Outfit, sans-serif';
            ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.col;
                ctx.fillText(pp.text, pp.x, pp.y);
            }

            ctx.restore();
            if (overlayTitle) {
                drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
                if (gameOver) {
                    ctx.save();
                    ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#86efac'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.roundRect(RETRY_BTN.x, RETRY_BTN.y, RETRY_BTN.w, RETRY_BTN.h, 11); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 14px DynaPuff, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('🔄 PLAY AGAIN', RETRY_BTN.x + RETRY_BTN.w * 0.5, RETRY_BTN.y + RETRY_BTN.h * 0.5);

                    ctx.fillStyle = '#334155'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.roundRect(LOBBY_BTN.x, LOBBY_BTN.y, LOBBY_BTN.w, LOBBY_BTN.h, 11); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#ffffff';
                    ctx.fillText('🏠 LOBBY', LOBBY_BTN.x + LOBBY_BTN.w * 0.5, LOBBY_BTN.y + LOBBY_BTN.h * 0.5);
                    ctx.restore();
                }
            }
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
                '🪵 MINECRAFT LOG BALANCE!',
                '5 Block Types (1 each) • 6s Countdown • Auto-Places at 0s — Same Weight or DIE!',
                '#facc15'
            );
            // Auto-show Battle...-style Host / Join / Bot lobby when Log Balance panel is opened!
            if (global.CubeJoin && typeof global.CubeJoin.openLobby === 'function' && isPanelActive('logbalance') && !active) {
                const st = global.CubeJoin.getState();
                if (!st.open && st.uiView !== 'playing') {
                    global.CubeJoin.openLobby('logbalance');
                }
            }
        }

        // Click / Touch directly on your 5-block hotbar to pick before the timer ends!
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const pt = getCanvasPoint(canvas, e);
            if (!active || gameOver) {
                if (gameOver && pt.x >= LOBBY_BTN.x && pt.x <= LOBBY_BTN.x + LOBBY_BTN.w && pt.y >= LOBBY_BTN.y && pt.y <= LOBBY_BTN.y + LOBBY_BTN.h) {
                    if (global.CubeJoin) global.CubeJoin.openLobby('logbalance', true);
                    return;
                }
                if (playMode === 'online2p' && onlineRole !== 'none' && global.CubeJoin) { global.CubeJoin.rematch(); return; }
                startLogBalance(); return;
            }
            if (paused) { togglePauseLogBalance(); return; }
            if (phase !== 'pick') return;

            // Optional early Place Now button in Bot Mode once player solved the riddle!
            if (playMode === 'bot' && pt.x >= PLACE_NOW_BTN.x && pt.x <= PLACE_NOW_BTN.x + PLACE_NOW_BTN.w && pt.y >= PLACE_NOW_BTN.y && pt.y <= PLACE_NOW_BTN.y + PLACE_NOW_BTN.h) {
                countdown = 0;
                resolveAutoPlace();
                return;
            }

            if (pt.y >= HOTBAR_Y - 12) {
                // P1 hotbar (Host, Bot mode, or Local 2P)
                if (!(playMode === 'online2p' && onlineRole === 'guest')) {
                    for (let i = 0; i < BLOCKS.length; i++) {
                        const bx = P1_HOTBAR_X + i * (SLOT_BTN_W + SLOT_BTN_GAP);
                        if (pt.x >= bx && pt.x <= bx + SLOT_BTN_W) { selectBlock(1, i); return; }
                    }
                }
                // P2 hotbar (Guest or Local 2P)
                if ((playMode === 'online2p' && onlineRole === 'guest') || playMode === 'local2p') {
                    for (let i = 0; i < BLOCKS.length; i++) {
                        const bx = P2_HOTBAR_X + i * (SLOT_BTN_W + SLOT_BTN_GAP);
                        if (pt.x >= bx && pt.x <= bx + SLOT_BTN_W) { selectBlock(2, i); return; }
                    }
                }
            }
        });

        // Keyboard controls (1-5, A/D, W/S, Arrows)
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive('logbalance') || isTypingTarget(e)) return;
            const k = e.key.toLowerCase();
            if (k === 'p') { e.preventDefault(); togglePauseLogBalance(); return; }
            if ((!active || gameOver) && (e.key === ' ' || e.key === 'Enter')) {
                e.preventDefault();
                if (playMode === 'online2p' && onlineRole !== 'none' && global.CubeJoin) global.CubeJoin.rematch();
                else startLogBalance();
                return;
            }
            if (!active || paused || falling || phase !== 'pick') return;

            if (playMode === 'bot' || (playMode === 'online2p' && onlineRole === 'host')) {
                if (e.key >= '1' && e.key <= '5') { e.preventDefault(); selectBlock(1, parseInt(e.key, 10) - 1); }
                else if (k === 'a' || k === 'w' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); cycleSelection(1, -1); }
                else if (k === 'd' || k === 's' || e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); cycleSelection(1, 1); }
                else if (playMode === 'bot' && (e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    e.preventDefault(); countdown = 0; resolveAutoPlace();
                }
                return;
            }
            if (playMode === 'online2p' && onlineRole === 'guest') {
                if (e.key >= '1' && e.key <= '5') { e.preventDefault(); selectBlock(2, parseInt(e.key, 10) - 1); }
                else if (k === 'a' || k === 'w' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); cycleSelection(2, -1); }
                else if (k === 'd' || k === 's' || e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); cycleSelection(2, 1); }
                return;
            }

            // Local Same-Device 2P
            if (e.key >= '1' && e.key <= '5') { e.preventDefault(); selectBlock(1, parseInt(e.key, 10) - 1); }
            else if (k === 'a' || k === 'w') { e.preventDefault(); cycleSelection(1, -1); }
            else if (k === 'd' || k === 's') { e.preventDefault(); cycleSelection(1, 1); }
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); cycleSelection(2, -1); }
            else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); cycleSelection(2, 1); }
        });

        // Register with unified Battle...-style Host / Join Lobby (Online 2P + Bot Mode + Same-Device 2P!)
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P('logbalance', {
                title: '🪵 Log Balance',
                desc: 'Each player gets the same 5 blocks (1 of each). Easy Bot tells you (6s) • Medium Bot gives riddles (8s) • 2P (6s) — match weight or DIE!',
                allowSolo: false,
                allowLocal2P: true,
                embedInStage: true,
                botLabel: '🤖 Bot Mode (Play vs Bot Alex):',
                botModes: [
                    { id: 'easy',   label: '🟢 Easy Bot (Tells)',        cls: 'bot-easy' },
                    { id: 'medium', label: '🟠 Medium Bot (Riddles 8s)', cls: 'bot-medium' },
                    { id: 'hard',   label: '🔴 Hard Bot (Tricky/Secret)', cls: 'bot-hard' }
                ],
                onBotMode(diff) {
                    startLogBalanceBot(diff);
                },
                onStartMatch(ctxInfo) {
                    playMode = 'online2p';
                    onlineRole = ctxInfo.role;
                    onlinePeerName = ctxInfo.peerName || 'Player 2';
                    onlineCode = ctxInfo.code || '';
                    guestSelSeq = 0;
                    hostLastGuestSelSeq = 0;
                    guestLastRevealSeq = 0;
                    guestLastGameOver = false;
                    startLogBalance('online2p');
                },
                onStopMatch(info) {
                    onlineRole = 'none';
                    onlineCode = '';
                    active = false;
                    if (raf) { cancelAnimationFrame(raf); raf = null; }
                    if (info && (info.why === 'quit' || info.why === 'left')) setTimeout(() => { if (!active) renderIdle(); }, 0); // back to the start with its lobby
                },
                onLocal2P() {
                    playMode = 'local2p';
                    onlineRole = 'none';
                    onlineCode = '';
                    startLogBalance('local2p');
                },
                packHostState() {
                    return {
                        phase,
                        cd: Number(countdown.toFixed(2)),
                        cdMax: roundCountdownMax,
                        setNum, roundInSet, totalMatched, streak, score, leftKg, rightKg,
                        tilt: Number(tilt.toFixed(4)),
                        leftPlaced: leftPlaced.slice(),
                        rightPlaced: rightPlaced.slice(),
                        p1Bag: p1Bag.slice(),
                        p2Bag: p2Bag.slice(),
                        rSeq: revealSeq,
                        lastReveal,
                        falling: Boolean(falling),
                        gameOver: Boolean(gameOver)
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.phase === 'string') phase = st.phase;
                    if (typeof st.cd === 'number') countdown = st.cd;
                    if (typeof st.cdMax === 'number') roundCountdownMax = st.cdMax;
                    if (typeof st.setNum === 'number') setNum = st.setNum;
                    if (typeof st.roundInSet === 'number') roundInSet = st.roundInSet;
                    if (typeof st.totalMatched === 'number') totalMatched = st.totalMatched;
                    if (typeof st.streak === 'number') streak = st.streak;
                    if (typeof st.score === 'number') {
                        score = st.score;
                        if (score > best) best = saveBestScore(BEST_KEY, score, 'logbalance-best');
                    }
                    if (typeof st.leftKg === 'number') leftKg = st.leftKg;
                    if (typeof st.rightKg === 'number') rightKg = st.rightKg;
                    if (typeof st.tilt === 'number') tilt = st.tilt;
                    if (Array.isArray(st.leftPlaced)) leftPlaced = st.leftPlaced.slice();
                    if (Array.isArray(st.rightPlaced)) rightPlaced = st.rightPlaced.slice();
                    if (Array.isArray(st.p1Bag)) p1Bag = st.p1Bag.slice();
                    if (Array.isArray(st.p2Bag)) {
                        p2Bag = st.p2Bag.slice();
                        if (p2Bag[p2.sel] <= 0) p2.sel = firstAvailableIdx(p2Bag);
                    }
                    if (typeof st.rSeq === 'number' && st.rSeq > guestLastRevealSeq && st.lastReveal) {
                        guestLastRevealSeq = st.rSeq;
                        lastReveal = st.lastReveal;
                        p1.placeAnim = 0.28; p2.placeAnim = 0.28;
                        const b1 = BLOCKS[lastReveal.b1], b2 = BLOCKS[lastReveal.b2];
                        if (lastReveal.matched) {
                            safeSfx('score');
                            popups.push({ x: PIVOT_X, y: 126, text: `⚖️ SAME WEIGHT! ${b1.kg}kg ${b1.name} = ${b2.kg}kg ${b2.name}!`, col: '#4ade80', life: 1.5 });
                            if (st.roundInSet >= BLOCKS.length) { safeSfx('fanfare'); safeConfetti(36); }
                        } else {
                            safeSfx('warning');
                            popups.push({ x: PIVOT_X, y: 126, text: `❌ NOT EQUAL! 🔵 ${b1.kg}kg ${b1.name} ≠ 🔴 ${b2.kg}kg ${b2.name}!`, col: '#f87171', life: 1.8 });
                        }
                    }
                    if (st.falling && !falling) {
                        const dir = (lastReveal && BLOCKS[lastReveal.b2].kg > BLOCKS[lastReveal.b1].kg) ? 1 : -1;
                        triggerLogFall(dir);
                    }
                    if (st.gameOver && !guestLastGameOver) {
                        guestLastGameOver = true;
                        finishGameOver();
                    }
                    updateHud();
                },
                packGuestInput() {
                    return { sel: p2.sel, sSeq: guestSelSeq };
                },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    if (typeof inp.sel === 'number' && inp.sel >= 0 && inp.sel < BLOCKS.length && p2Bag[inp.sel] > 0) {
                        p2.sel = inp.sel;
                        if (inp.sSeq && inp.sSeq > hostLastGuestSelSeq) hostLastGuestSelSeq = inp.sSeq;
                    }
                }
            });
        }

        global.startLogBalanceGame = startLogBalance;
        global.startLogBalanceBot = startLogBalanceBot;
        global.togglePauseLogBalance = togglePauseLogBalance;
        global.__getLogBalanceState = () => ({
            active, paused, gameOver, falling, tilt, tiltVel,
            phase, countdown, roundCountdownMax,
            countdownSecs: COUNTDOWN_SECS,
            riddleCountdownSecs: RIDDLE_COUNTDOWN_SECS,
            riddlePoolSize: Object.values(BLOCK_RIDDLES).reduce((n, a) => n + a.length, 0),
            hardRiddlePoolSize: Object.values(HARD_RIDDLES).reduce((n, a) => n + a.length, 0),
            playMode, botDiff, onlineRole,
            blockTypes: BLOCKS.length,
            p1Bag: p1Bag.slice(), p2Bag: p2Bag.slice(),
            leftKg, rightKg, balanced: leftKg === rightKg,
            setNum, roundInSet, totalMatched, streak, score,
            p1Sel: p1.sel, p2Sel: p2.sel,
            botPlannedIdx, botHintText, botClueKind,
            leftPlaced: leftPlaced.slice(), rightPlaced: rightPlaced.slice(),
            lastReveal,
            _testStep(dt) { update(dt); draw(); },
            _testSelect(plNum, blkIdx) { return selectBlock(plNum, blkIdx); },
            _testForceCountdownEnd() { countdown = 0; resolveAutoPlace(); draw(); }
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
        if (isPanelActive('logbalance')) renderIdle();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initLogBalanceGame);
        else initLogBalanceGame();
    }
})(typeof window !== 'undefined' ? window : globalThis);
