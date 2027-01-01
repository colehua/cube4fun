// =============================================================================
// 🎮 3 MORE COMPLETELY DISTINCT HANDCRAFTED ARCADE GAMES (GAMES #198–#200)
// Every game has its own engine, ruleset, visuals, controls & audio:
//   #198 ⚖️ Mint Detective (mintdetective) — Balance-scale counterfeit coin deduction cases
//   #199 🕸️ Untangle (untangle)            — Drag graph nodes until zero edges cross (12 graphs)
//   #200 🪃 Boomerang Blitz (boomerang)     — Curved-return boomerang aiming & combo balloon arcade
// =============================================================================
(function (global) {
    'use strict';

    // 🧊 A real 3D picture (arcade-look3d.js); without 3D a game draws its old one
    const look3D = (id, ctx, state) => Boolean(global.Look3D && global.Look3D.draw(id, ctx, ctx.canvas.width, ctx.canvas.height, state)), skin3D = () => (global.CubeSkin && global.CubeSkin.isCustom() ? global.CubeSkin.getPalette() : null);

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
    // GAME #198: ⚖️ MINT DETECTIVE (mintdetective) — BALANCE-SCALE COUNTERFEIT DEDUCTION
    // =========================================================================
    function initMintDetectiveGame() {
        const S = makeShared('mintdetective', 'canvas-mintdetective');
        if (!S) return;
        const { H_API, canvas, ctx, W, H, setPauseBtn, pauseOthers, tone, rRect } = S;
        const BEST_KEY = 'cube_mintdetective_best';
        const CASES = [
            { coins: 6, weighings: 3, title: 'Silver Sixpence' },
            { coins: 8, weighings: 3, title: "Banker's Bait" },
            { coins: 9, weighings: 3, title: 'Nine Doubloons' },
            { coins: 10, weighings: 3, title: 'Dime Dilemma' },
            { coins: 12, weighings: 3, title: 'Dozen Doubt' },
            { coins: 13, weighings: 4, title: 'Lucky Thirteen' },
            { coins: 14, weighings: 4, title: 'Fourteen Fakes' },
            { coins: 16, weighings: 4, title: 'Vault Verdict' }
        ];
        const TOTAL_TIME = 150;
        let active = false, paused = false, gameOver = false, won = false;
        let caseIdx = 0, score = 0, timeLeft = TOTAL_TIME, best = H_API.readBestScore(BEST_KEY);
        let coins = [], fakeId = 0, fakeHeavy = true, weighUsed = 0, weighMax = 3, history = [];
        let selectedId = null, wrongTries = 0, displayTilt = 0, targetTilt = 0;
        let animT = 0, lastTs = 0, raf = 0;
        let statusMsg = 'Tap coins to load the pans, ⚖️ WEIGH (W), then accuse the fake HEAVY (H) or LIGHT (L)!';
        let flashMsg = '', flashCol = '#4ade80', flashUntil = 0;

        function coinPos(i) { return { x: 62 + (i % 4) * 86, y: 144 + Math.floor(i / 4) * 58 }; }
        function buttons() {
            return [
                { id: 'weigh', x: 412, y: 394, w: 168, h: 38, label: '⚖️ WEIGH (W)', col: '#38bdf8' },
                { id: 'clear', x: 590, y: 394, w: 168, h: 38, label: '🧹 CLEAR PANS (C)', col: '#94a3b8' },
                { id: 'heavy', x: 412, y: 438, w: 168, h: 36, label: '⬆️ HEAVY (H)', col: '#fb923c' },
                { id: 'light', x: 590, y: 438, w: 168, h: 36, label: '⬇️ LIGHT (L)', col: '#a78bfa' }
            ];
        }
        function showFlash(text, col) {
            flashMsg = text; flashCol = col || '#4ade80'; flashUntil = Date.now() + 1900;
        }
        function syncHud(msg) {
            if (msg !== undefined) statusMsg = msg;
            H_API.setElText('mintdetective-score', score);
            H_API.setElText('mintdetective-stat2', `Case ${caseIdx + 1}/${CASES.length} • ⚖️ ${Math.max(0, weighMax - weighUsed)} left`);
            H_API.setElText('mintdetective-stat3', `⏱ ${Math.ceil(timeLeft)}s • 🔍 ${selectedId != null ? 'Coin #' + (selectedId + 1) : 'No suspect'}`);
            H_API.setElText('mintdetective-best', best);
            H_API.setElText('mintdetective-status', statusMsg);
        }
        function setupCase(idx) {
            const c = CASES[idx];
            caseIdx = idx;
            const n = c.coins;
            fakeId = (idx * idx * 2 + idx * 3 + 1) % n;
            fakeHeavy = idx % 2 === 0;
            coins = [];
            for (let i = 0; i < n; i++) coins.push({ id: i, side: 'table' });
            weighUsed = 0; weighMax = c.weighings; history = [];
            selectedId = null; wrongTries = 0; displayTilt = 0; targetTilt = 0;
        }
        function cycleCoin(id) {
            const c = coins.find(x => x.id === id);
            if (!c) return;
            selectedId = id;
            c.side = c.side === 'table' ? 'left' : (c.side === 'left' ? 'right' : 'table');
            tone(c.side === 'table' ? 320 : (c.side === 'left' ? 520 : 620), 0.06, 'triangle', 0.07);
            syncHud(`🪙 Coin #${id + 1} → ${c.side === 'table' ? 'table' : (c.side === 'left' ? 'LEFT pan' : 'RIGHT pan')}.`);
        }
        function clearPans() {
            for (const c of coins) c.side = 'table';
            targetTilt = 0;
            tone(260, 0.08, 'sine', 0.06);
            syncHud('🧹 Pans cleared — load both pans again!');
        }
        function doWeigh() {
            if (!active || paused || gameOver) return null;
            if (weighUsed >= weighMax) {
                tone(160, 0.12, 'square', 0.09);
                syncHud('⚖️ No weighings left — accuse a coin with ⬆️ HEAVY or ⬇️ LIGHT!');
                return null;
            }
            const left = coins.filter(c => c.side === 'left'), right = coins.filter(c => c.side === 'right');
            if (!left.length || !right.length) {
                tone(200, 0.1, 'square', 0.08);
                syncHud('⚖️ Put at least one coin on BOTH pans first!');
                return null;
            }
            let lw = 0, rw = 0;
            for (const c of coins) {
                const w = 10 + (c.id === fakeId ? (fakeHeavy ? 3 : -3) : 0);
                if (c.side === 'left') lw += w;
                if (c.side === 'right') rw += w;
            }
            const result = lw > rw ? 'left' : (lw < rw ? 'right' : 'even');
            weighUsed++;
            history.push({ left: left.map(c => c.id + 1), right: right.map(c => c.id + 1), result });
            targetTilt = result === 'left' ? 1 : (result === 'right' ? -1 : 0);
            if (result === 'even') tone(660, 0.12, 'sine', 0.11);
            else if (result === 'left') tone(440, 0.16, 'triangle', 0.11, 360);
            else tone(520, 0.16, 'triangle', 0.11, 430);
            const msg = result === 'left' ? 'LEFT pan is HEAVIER!' : (result === 'right' ? 'RIGHT pan is HEAVIER!' : 'The pans BALANCE EVEN!');
            syncHud(`⚖️ ${msg} (${weighMax - weighUsed} weighings left)`);
            return result;
        }
        function finishGame(solvedAll) {
            if (gameOver) return;
            gameOver = true; won = !!solvedAll;
            if (won) score += Math.floor(Math.max(0, timeLeft) * 4);
            best = H_API.saveBestScore(BEST_KEY, score, 'mintdetective-best');
            const payout = 10 + Math.min(30, Math.floor(score / 180));
            H_API.safeCoins(payout, won ? 'All mint cases solved!' : 'Mint Detective shift complete', 'mintdetective', false);
            if (won) { H_API.safeSfx('fanfare'); tone(880, 0.16, 'triangle', 0.13, 1320); }
            else { H_API.safeSfx('crash'); tone(210, 0.2, 'sawtooth', 0.11, 120); }
            syncHud(won ? `🏆 All ${CASES.length} cases solved! Score ${score}` : `⏱️ Shift over! Score ${score}`);
        }
        function accuse(id, heavy) {
            if (!active || paused || gameOver) return false;
            if (id == null || !coins.some(c => c.id === id)) {
                tone(190, 0.1, 'square', 0.08);
                syncHud('🔍 Tap a coin first to pick your suspect, then HEAVY or LIGHT!');
                return false;
            }
            selectedId = id;
            if (id === fakeId && heavy === fakeHeavy) {
                const solvedCase = caseIdx;
                const pts = Math.max(80, 80 + (weighMax - weighUsed) * 30);
                score += pts;
                H_API.safeCoins(6, `Case ${solvedCase + 1} solved!`, 'mintdetective', true);
                H_API.safeSfx('fanfare'); tone(880, 0.14, 'triangle', 0.13, 1320);
                showFlash(`✅ Case ${solvedCase + 1} solved! +${pts}`, '#4ade80');
                if (caseIdx + 1 >= CASES.length) {
                    finishGame(true);
                    return true;
                }
                caseIdx++;
                setupCase(caseIdx);
                syncHud(`✅ Correct! Coin #${id + 1} was ${heavy ? 'HEAVY' : 'LIGHT'}. Next: Case ${caseIdx + 1} — ${CASES[caseIdx].title}!`);
                return true;
            }
            wrongTries++;
            score = Math.max(0, score - 25);
            H_API.safeSfx('crash'); tone(180, 0.18, 'sawtooth', 0.12);
            if (wrongTries >= 3) {
                showFlash('❌ Case failed! The fake slipped away...', '#f87171');
                if (caseIdx + 1 >= CASES.length) {
                    finishGame(false);
                    return false;
                }
                caseIdx++;
                setupCase(caseIdx);
                syncHud(`💼 Case failed — moving to Case ${caseIdx + 1}: ${CASES[caseIdx].title}.`);
                return false;
            }
            syncHud(`❌ Coin #${id + 1} is NOT the fake! Wrong tries ${wrongTries}/3 (-25).`);
            return false;
        }
        function update(dt) {
            animT += dt;
            displayTilt += (targetTilt - displayTilt) * Math.min(1, dt * 7);
            if (!active || paused || gameOver) return;
            timeLeft -= dt;
            if (timeLeft <= 0) { timeLeft = 0; finishGame(false); }
            syncHud();
        }
        function draw(overlayTitle, overlaySub) {
            const real3D = look3D('mintdetective', ctx, { live: active, coins, pos: coinPos, sel: selectedId, tilt: displayTilt, buttons: buttons(), solved: caseIdx });
            if (!real3D) {
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#10172b'); bg.addColorStop(1, '#1e293b');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
            // Top bar
            ctx.fillStyle = 'rgba(2,6,23,0.72)'; ctx.fillRect(0, 0, W, 46);
            }
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'left'; ctx.fillStyle = '#fde047'; ctx.font = '900 14px Outfit, sans-serif';
            ctx.fillText(`⚖️ MINT DETECTIVE • Case ${caseIdx + 1}/${CASES.length}`, 16, 23);
            ctx.textAlign = 'right'; ctx.fillStyle = '#a5f3fc';
            ctx.fillText(`⏱ ${Math.ceil(timeLeft)}s  •  🏅 ${score}`, W - 16, 23);
            // Case strip
            ctx.textAlign = 'center'; ctx.fillStyle = '#fef9c3'; ctx.font = '900 16px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`Case ${caseIdx + 1}: ${CASES[caseIdx].title}`, W / 2, 68);
            ctx.font = '700 12px Outfit, sans-serif';
            ctx.textAlign = 'left'; ctx.fillStyle = wrongTries ? '#f87171' : '#94a3b8';
            ctx.fillText(`Wrong tries: ${wrongTries}/3`, 22, 68);
            ctx.textAlign = 'right'; ctx.fillStyle = '#38bdf8';
            ctx.fillText(`Weighings left: ${Math.max(0, weighMax - weighUsed)}`, W - 22, 68);

            // Coin tray (left panel)
            if (!real3D) {
                ctx.fillStyle = 'rgba(15,23,42,0.68)'; rRect(18, 88, 372, 256, 16); ctx.fill();
                ctx.strokeStyle = 'rgba(250,204,21,0.4)'; ctx.lineWidth = 2; ctx.stroke();
            }
            ctx.textAlign = 'left'; ctx.fillStyle = '#fde68a'; ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText('🪙 SUSPECT COINS — tap: table → LEFT → RIGHT → table', 30, 106);
            if (!real3D) for (const c of coins) {
                const p = coinPos(c.id);
                if (c.side !== 'table') {
                    ctx.beginPath(); ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
                    ctx.fillStyle = 'rgba(30,41,59,0.75)'; ctx.fill();
                    ctx.strokeStyle = 'rgba(148,163,184,0.4)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
                    ctx.textAlign = 'center'; ctx.fillStyle = '#64748b'; ctx.font = '700 10px Outfit, sans-serif';
                    ctx.fillText(c.side === 'left' ? 'L' : 'R', p.x, p.y);
                    continue;
                }
                const g = ctx.createRadialGradient(p.x - 7, p.y - 8, 3, p.x, p.y, 23);
                g.addColorStop(0, '#fef08a'); g.addColorStop(0.55, '#fbbf24'); g.addColorStop(1, '#b45309');
                ctx.beginPath(); ctx.arc(p.x, p.y, 23, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
                ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2; ctx.stroke();
                ctx.textAlign = 'center'; ctx.fillStyle = '#422006'; ctx.font = '900 12px Outfit, sans-serif';
                ctx.fillText('#' + (c.id + 1), p.x, p.y + 1);
                if (selectedId === c.id) {
                    ctx.beginPath(); ctx.arc(p.x, p.y, 27, 0, Math.PI * 2);
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.stroke();
                }
            }
            // Suspect / hint lines under tray
            ctx.textAlign = 'left';
            ctx.fillStyle = selectedId != null ? '#fde047' : '#94a3b8';
            ctx.font = '800 13px Outfit, sans-serif';
            ctx.fillText(selectedId != null ? `🔍 Suspect: Coin #${selectedId + 1}` : '🔍 Suspect: tap a coin to select it', 24, 364);
            ctx.fillStyle = '#94a3b8'; ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('⚖️ Weigh equal-ish groups, then accuse with HEAVY or LIGHT.', 24, 384);
            ctx.fillText('Wrong accusations cost 25 points — 3 wrong fails the case!', 24, 402);

            // Balance scale (right panel)
            if (!real3D) {
                ctx.fillStyle = 'rgba(15,23,42,0.68)'; rRect(400, 88, 366, 226, 16); ctx.fill();
                ctx.strokeStyle = 'rgba(56,189,248,0.4)'; ctx.lineWidth = 2; ctx.stroke();
            }
            ctx.textAlign = 'center'; ctx.fillStyle = '#fde047'; ctx.font = '800 11px Outfit, sans-serif';
            const lastRes = history.length ? history[history.length - 1].result : null;
            ctx.fillText(lastRes === 'left' ? '⬅️ LEFT PAN HEAVIER' : lastRes === 'right' ? 'RIGHT PAN HEAVIER ➡️' : lastRes === 'even' ? '⚖️ BALANCED EVEN' : '⚖️ LOAD BOTH PANS & WEIGH', 583, 106);
            if (!real3D) {
            // Post + base
            ctx.fillStyle = '#64748b'; rRect(577, 158, 12, 138, 4); ctx.fill();
            ctx.fillStyle = '#94a3b8'; rRect(523, 294, 120, 14, 7); ctx.fill();
            ctx.beginPath(); ctx.arc(583, 156, 9, 0, Math.PI * 2); ctx.fillStyle = '#e2e8f0'; ctx.fill();
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 2; ctx.stroke();
            // Tilted beam + hanging pans
            ctx.save();
            ctx.translate(583, 156);
            ctx.rotate(-displayTilt * 0.16);
            ctx.fillStyle = '#cbd5e1'; rRect(-122, -5, 244, 10, 5); ctx.fill();
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2; ctx.stroke();
            for (const side of [-1, 1]) {
                const cx = side * 118;
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(cx, 4); ctx.lineTo(cx - 24, 48); ctx.moveTo(cx, 4); ctx.lineTo(cx + 24, 48); ctx.stroke();
                ctx.beginPath(); ctx.ellipse(cx, 52, 46, 10, 0, 0, Math.PI * 2);
                ctx.fillStyle = '#334155'; ctx.fill(); ctx.strokeStyle = '#cbd5e1'; ctx.stroke();
                const panCoins = coins.filter(c => c.side === (side < 0 ? 'left' : 'right'));
                for (let j = 0; j < panCoins.length; j++) {
                    const cxp = cx + (j - (panCoins.length - 1) / 2) * 11;
                    ctx.beginPath(); ctx.arc(cxp, 44, 6, 0, Math.PI * 2);
                    ctx.fillStyle = '#fbbf24'; ctx.fill();
                    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1; ctx.stroke();
                }
            }
            ctx.restore();

            }
            // Weighing history
            if (!real3D) {
                ctx.fillStyle = 'rgba(15,23,42,0.68)'; rRect(400, 322, 366, 64, 12); ctx.fill();
                ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
            }
            ctx.textAlign = 'left'; ctx.fillStyle = '#cbd5e1'; ctx.font = '800 10.5px Outfit, sans-serif';
            ctx.fillText('📜 Weighings:', 410, 334);
            if (!history.length) {
                ctx.fillStyle = '#64748b'; ctx.fillText('No weighings yet — put coins on both pans!', 410, 356);
            } else {
                const recent = history.slice(-3);
                ctx.font = '700 10px Outfit, sans-serif';
                for (let i = 0; i < recent.length; i++) {
                    const h = recent[i];
                    const resTxt = h.result === 'left' ? 'LEFT heavier' : h.result === 'right' ? 'RIGHT heavier' : 'EVEN';
                    const lTxt = h.left.join(',') + (h.left.length > 4 ? '…' : '');
                    const rTxt = h.right.join(',') + (h.right.length > 4 ? '…' : '');
                    ctx.fillStyle = h.result === 'even' ? '#86efac' : '#fbbf24';
                    ctx.fillText(`#${history.length - recent.length + i + 1}: L[${lTxt}] vs R[${rTxt}] → ${resTxt}`, 410, 347 + i * 13);
                }
            }
            // Buttons
            for (const b of buttons()) {
                if (!real3D) {
                    ctx.fillStyle = 'rgba(15,23,42,0.95)'; rRect(b.x, b.y, b.w, b.h, 10); ctx.fill();
                    ctx.strokeStyle = b.col; ctx.lineWidth = 2; ctx.stroke();
                }
                ctx.textAlign = 'center'; ctx.fillStyle = real3D ? '#ffffff' : b.col; ctx.font = '900 12px Outfit, sans-serif';
                ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
            }
            // Flash banner
            if (flashMsg && Date.now() < flashUntil) {
                ctx.fillStyle = 'rgba(2,6,23,0.9)'; rRect(W / 2 - 220, 52, 440, 34, 12); ctx.fill();
                ctx.strokeStyle = flashCol; ctx.lineWidth = 2; ctx.stroke();
                ctx.textAlign = 'center'; ctx.fillStyle = flashCol; ctx.font = '900 15px Outfit, sans-serif';
                ctx.fillText(flashMsg, W / 2, 70);
            }
            if (gameOver) {
                H_API.drawOverlay(ctx, W, H,
                    won ? '🏆 MASTER DETECTIVE!' : '⏱️ SHIFT OVER!',
                    won ? `All ${CASES.length} cases solved! Score ${score} — Tap to play again!` : `Score ${score} — solved ${caseIdx}/${CASES.length} cases. Tap to play again!`,
                    won ? '#4ade80' : '#f87171');
            } else if (overlayTitle) {
                H_API.drawOverlay(ctx, W, H, overlayTitle, overlaySub, '#38bdf8');
            }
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
            active = true; paused = false; gameOver = false; won = false;
            score = 0; timeLeft = TOTAL_TIME; flashMsg = '';
            setupCase(0);
            setPauseBtn(false);
            syncHud(`🕵️ Case 1: ${CASES[0].title} — find the fake coin with the balance scale!`);
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused; setPauseBtn(paused);
            if (paused) { if (raf) cancelAnimationFrame(raf); draw('⏸️ MINT DETECTIVE PAUSED', 'Press Resume to keep investigating!'); }
            else { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active || gameOver) { start(); return; }
            if (paused) { togglePause(); return; }
            const pt = H_API.getCanvasPoint(canvas, e);
            for (const b of buttons()) {
                if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
                    if (b.id === 'weigh') doWeigh();
                    else if (b.id === 'clear') clearPans();
                    else if (b.id === 'heavy') accuse(selectedId, true);
                    else if (b.id === 'light') accuse(selectedId, false);
                    return;
                }
            }
            for (const c of coins) {
                const p = coinPos(c.id);
                if (Math.hypot(pt.x - p.x, pt.y - p.y) <= 26) { cycleCoin(c.id); return; }
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('mintdetective') || H_API.isTypingTarget(e)) return;
            if (e.code === 'KeyP') { togglePause(); return; }
            if (e.code === 'KeyW') { e.preventDefault(); doWeigh(); }
            else if (e.code === 'KeyC') { e.preventDefault(); clearPans(); }
            else if (e.code === 'KeyH') { e.preventDefault(); accuse(selectedId, true); }
            else if (e.code === 'KeyL') { e.preventDefault(); accuse(selectedId, false); }
        });

        global.__getMintDetectiveState = () => ({
            active, paused, gameOver, won, caseIdx, score, timeLeft, weighUsed, weighMax,
            fakeId, fakeHeavy, selectedId, wrongTries,
            history: history.map(h => ({ left: h.left.slice(), right: h.right.slice(), result: h.result })),
            coins: coins.map(c => ({ id: c.id, side: c.side })),
            _testPlace: (id, side) => { const c = coins.find(x => x.id === id); if (c) { c.side = side; selectedId = id; syncHud(); } },
            _testWeigh: () => doWeigh(),
            _testAccuse: (id, heavy) => accuse(id, heavy),
            _testStep: (dt) => { update(dt); draw(); }
        });
        H_API.registerGame('mintdetective', {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(false); },
            isActive: () => active, isPaused: () => paused,
            renderIdle() { syncHud(); draw('⚖️ MINT DETECTIVE', 'Catch the counterfeit coin with the balance scale! Press START!'); },
            reloadBest() { best = H_API.readBestScore(BEST_KEY); syncHud(); }
        });
        syncHud();
        if (H_API.isPanelActive('mintdetective')) draw('⚖️ MINT DETECTIVE', 'Catch the counterfeit coin with the balance scale! Press START!');
    }

    // =========================================================================
    // GAME #199: 🕸️ UNTANGLE (untangle) — DRAG GRAPH NODES UNTIL ZERO EDGES CROSS
    // =========================================================================
    function initUntangleGame() {
        const S = makeShared('untangle', 'canvas-untangle');
        if (!S) return;
        const { H_API, canvas, ctx, W, H, setPauseBtn, pauseOthers, tone, rRect } = S;
        const BEST_KEY = 'cube_untangle_best';
        const LEVELS = 12;
        const TOTAL_TIME = 150;
        const PLAY = { x0: 30, y0: 58, x1: W - 30, y1: H - 20 };
        let active = false, paused = false, gameOver = false, won = false;
        let levelIdx = 0, score = 0, timeLeft = TOTAL_TIME, best = H_API.readBestScore(BEST_KEY);
        let nodes = [], edges = [], sol = [], crossedIdx = new Set();
        let levelTime = 0, moves = 0, levelSolved = false, solvedTimer = 0, lastPts = 0;
        let dragId = null, grabDx = 0, grabDy = 0;
        let animT = 0, lastTs = 0, raf = 0;
        let statusMsg = 'Drag the glowing nodes until ZERO lines cross!';

        function mulberry32(a) {
            return function () {
                a |= 0; a = a + 0x6D2B79F5 | 0;
                let t = Math.imul(a ^ a >>> 15, 1 | a);
                t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
                return ((t ^ t >>> 14) >>> 0) / 4294967296;
            };
        }
        function cross2(ax, ay, bx, by) { return ax * by - ay * bx; }
        function segCross(a, b, c, d) {
            const abx = b.x - a.x, aby = b.y - a.y;
            const d1 = cross2(abx, aby, c.x - a.x, c.y - a.y);
            const d2 = cross2(abx, aby, d.x - a.x, d.y - a.y);
            const cdx = d.x - c.x, cdy = d.y - c.y;
            const d3 = cross2(cdx, cdy, a.x - c.x, a.y - c.y);
            const d4 = cross2(cdx, cdy, b.x - c.x, b.y - c.y);
            return ((d1 > 1e-6 && d2 < -1e-6) || (d1 < -1e-6 && d2 > 1e-6)) &&
                   ((d3 > 1e-6 && d4 < -1e-6) || (d3 < -1e-6 && d4 > 1e-6));
        }
        function computeCrossings() {
            const crossed = new Set();
            let count = 0;
            for (let i = 0; i < edges.length; i++) {
                const e1 = edges[i], a = nodes[e1.a], b = nodes[e1.b];
                if (!a || !b) continue;
                for (let j = i + 1; j < edges.length; j++) {
                    const e2 = edges[j];
                    if (e1.a === e2.a || e1.a === e2.b || e1.b === e2.a || e1.b === e2.b) continue;
                    const c = nodes[e2.a], d = nodes[e2.b];
                    if (!c || !d) continue;
                    if (segCross(a, b, c, d)) { count++; crossed.add(i); crossed.add(j); }
                }
            }
            crossedIdx = crossed;
            return count;
        }
        function setupLevel(l) {
            levelIdx = l;
            levelTime = 0; moves = 0; levelSolved = false; solvedTimer = 0; dragId = null; lastPts = 0;
            const rng = mulberry32((((l + 1) * 2654435761) ^ 0x9E3779B9) >>> 0);
            const n = 5 + Math.min(9, Math.floor(l * 0.9));
            sol = [];
            for (let i = 0; i < n; i++) {
                const ang = -Math.PI / 2 + i * (Math.PI * 2 / n);
                sol.push({ x: W / 2 + Math.cos(ang) * 282, y: 258 + Math.sin(ang) * 168 });
            }
            const diags = [];
            (function triang(i, j) {
                if (j - i < 2) return;
                const k = i + 1 + Math.floor(rng() * (j - i - 1));
                if (k - i > 1) diags.push([i, k]);
                if (j - k > 1) diags.push([k, j]);
                triang(i, k); triang(k, j);
            })(0, n - 1);
            for (let i = diags.length - 1; i > 0; i--) {
                const j = Math.floor(rng() * (i + 1));
                const tmp = diags[i]; diags[i] = diags[j]; diags[j] = tmp;
            }
            const edgeMap = new Map();
            for (let i = 0; i < n; i++) {
                const a = i, b = (i + 1) % n;
                edgeMap.set(Math.min(a, b) + '-' + Math.max(a, b), { a, b });
            }
            const extra = Math.min(diags.length, 1 + Math.floor(l * 0.55));
            for (let i = 0; i < extra; i++) {
                const a = diags[i][0], b = diags[i][1];
                const key = Math.min(a, b) + '-' + Math.max(a, b);
                if (!edgeMap.has(key)) edgeMap.set(key, { a, b });
            }
            edges = Array.from(edgeMap.values());
            const slots = [];
            for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) slots.push({ x: 96 + c * 147, y: 108 + r * 94 });
            for (let i = slots.length - 1; i > 0; i--) {
                const j = Math.floor(rng() * (i + 1));
                const tmp = slots[i]; slots[i] = slots[j]; slots[j] = tmp;
            }
            nodes = [];
            for (let i = 0; i < n; i++) {
                const s = slots[i];
                nodes.push({
                    id: i,
                    x: s.x + (rng() * 30 - 15),
                    y: s.y + (rng() * 26 - 13),
                    col: 'hsl(' + Math.round((i * 360) / n) + ', 78%, 62%)'
                });
            }
            let guard = 0;
            while (computeCrossings() === 0 && guard < 80) {
                const a = guard % n, b = (guard * 3 + 2) % n;
                if (a !== b) {
                    const tx = nodes[a].x, ty = nodes[a].y;
                    nodes[a].x = nodes[b].x; nodes[a].y = nodes[b].y;
                    nodes[b].x = tx; nodes[b].y = ty;
                }
                guard++;
            }
            computeCrossings();
        }
        function syncHud(msg) {
            if (msg !== undefined) statusMsg = msg;
            const c = computeCrossings();
            H_API.setElText('untangle-score', score);
            H_API.setElText('untangle-stat2', `Level ${levelIdx + 1}/${LEVELS} • ✂️ ${c} crossings`);
            H_API.setElText('untangle-stat3', `⏱ ${Math.ceil(timeLeft)}s • 🎯 ${moves} moves`);
            H_API.setElText('untangle-best', best);
            H_API.setElText('untangle-status', statusMsg);
        }
        function checkSolved() {
            if (!active || paused || gameOver || levelSolved) return false;
            const c = computeCrossings();
            if (c !== 0) return false;
            levelSolved = true;
            const timeBonus = Math.max(0, 45 - Math.floor(levelTime * 4));
            lastPts = 100 + timeBonus * 2;
            score += lastPts;
            solvedTimer = 0.85;
            H_API.safeSfx('fanfare');
            tone(720, 0.12, 'triangle', 0.13, 1180);
            syncHud(`✨ UNTANGLED! +${lastPts} — next graph incoming...`);
            return true;
        }
        function finishGame(solvedAll) {
            if (gameOver) return;
            gameOver = true; won = !!solvedAll;
            if (won) score += Math.floor(Math.max(0, timeLeft) * 4);
            best = H_API.saveBestScore(BEST_KEY, score, 'untangle-best');
            const payout = 10 + Math.min(30, Math.floor(score / 200));
            H_API.safeCoins(payout, won ? 'All graphs untangled!' : 'Untangle run complete', 'untangle', false);
            if (won) { H_API.safeSfx('fanfare'); tone(880, 0.15, 'triangle', 0.13, 1320); }
            else { H_API.safeSfx('crash'); tone(210, 0.2, 'sawtooth', 0.11, 120); }
            syncHud(won ? `🏆 All ${LEVELS} graphs untangled! Score ${score}` : `⏱️ Time's up! Score ${score}`);
        }
        function update(dt) {
            animT += dt;
            if (!active || paused || gameOver) return;
            timeLeft -= dt;
            if (timeLeft <= 0) { timeLeft = 0; finishGame(false); return; }
            if (levelSolved) {
                solvedTimer -= dt;
                if (solvedTimer <= 0) {
                    if (levelIdx + 1 >= LEVELS) { finishGame(true); return; }
                    setupLevel(levelIdx + 1);
                    syncHud(`🕸️ Level ${levelIdx + 1}/${LEVELS} — drag nodes until zero lines cross!`);
                }
            } else {
                levelTime += dt;
            }
            syncHud();
        }
        function draw(overlayTitle, overlaySub) {
            const real3D = look3D('untangle', ctx, { live: active, nodes, edges, crossed: crossedIdx, drag: dragId, done: nodes.length > 0 && crossedIdx.size === 0, play: PLAY });
            if (!real3D) {
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#0b1026'); bg.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(148,163,184,0.16)';
            for (let x = 40; x < W; x += 40) for (let y = 66; y < H; y += 40) ctx.fillRect(x, y, 2, 2);
            ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.lineWidth = 2;
            rRect(PLAY.x0, PLAY.y0, PLAY.x1 - PLAY.x0, PLAY.y1 - PLAY.y0, 18); ctx.stroke();
            ctx.fillStyle = 'rgba(2,6,23,0.78)'; ctx.fillRect(0, 0, W, 46);
            }
            ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
            ctx.fillStyle = '#fde047'; ctx.font = '900 14px Outfit, sans-serif';
            ctx.fillText(`🕸️ UNTANGLE • Level ${levelIdx + 1}/${LEVELS}`, 16, 23);
            ctx.textAlign = 'right'; ctx.fillStyle = '#a5f3fc';
            ctx.fillText(`⏱ ${Math.ceil(timeLeft)}s  •  🏅 ${score}`, W - 16, 23);
            ctx.lineCap = 'round';
            if (!real3D) for (let i = 0; i < edges.length; i++) {
                const e = edges[i], a = nodes[e.a], b = nodes[e.b];
                if (!a || !b) continue;
                const crossed = crossedIdx.has(i);
                ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
                ctx.strokeStyle = crossed ? 'rgba(251,113,133,0.9)' : 'rgba(56,189,248,0.72)';
                ctx.lineWidth = crossed ? 4 : 3;
                ctx.stroke();
            }
            if (!real3D) for (const n of nodes) {
                const isDrag = dragId === n.id;
                const r = isDrag ? 21 : 17;
                ctx.beginPath(); ctx.arc(n.x + 2, n.y + 4, r, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(2,6,23,0.45)'; ctx.fill();
                ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
                ctx.fillStyle = n.col; ctx.fill();
                ctx.strokeStyle = isDrag ? '#ffffff' : '#e2e8f0'; ctx.lineWidth = isDrag ? 4 : 2.5; ctx.stroke();
                if (crossedIdx.size === 0) {
                    ctx.beginPath(); ctx.arc(n.x, n.y, r + 5, 0, Math.PI * 2);
                    ctx.strokeStyle = 'rgba(74,222,128,0.55)'; ctx.lineWidth = 2; ctx.stroke();
                }
                ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.font = '900 13px Outfit, sans-serif';
                ctx.fillText(String(n.id + 1), n.x, n.y + 1);
            }
            ctx.textAlign = 'center'; ctx.fillStyle = real3D ? '#fff1cf' : '#94a3b8'; ctx.font = '700 11px Outfit, sans-serif';
            ctx.fillText('✋ Drag glowing nodes until NO lines cross (red = crossing)', W / 2, H - 8);
            if (levelSolved && !gameOver) {
                const pulse = 1 + Math.sin(animT * 8) * 0.04;
                ctx.save(); ctx.translate(W / 2, 76); ctx.scale(pulse, pulse);
                ctx.fillStyle = 'rgba(2,6,23,0.88)'; rRect(-140, -18, 280, 36, 12); ctx.fill();
                ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.textAlign = 'center'; ctx.fillStyle = '#4ade80'; ctx.font = '900 16px Outfit, sans-serif';
                ctx.fillText(`✨ UNTANGLED! +${lastPts}`, 0, 1);
                ctx.restore();
            }
            if (gameOver) {
                H_API.drawOverlay(ctx, W, H,
                    won ? '🕸️ ALL UNTANGLED!' : "⏱️ TIME'S UP!",
                    won ? `All ${LEVELS} graphs untangled! Score ${score} — Tap to play again!` : `Score ${score} — ${levelIdx}/${LEVELS} graphs cleared. Tap to play again!`,
                    won ? '#4ade80' : '#f87171');
            } else if (overlayTitle) {
                H_API.drawOverlay(ctx, W, H, overlayTitle, overlaySub, '#38bdf8');
            }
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
            active = true; paused = false; gameOver = false; won = false;
            score = 0; timeLeft = TOTAL_TIME;
            setupLevel(0);
            setPauseBtn(false);
            syncHud('🕸️ Level 1/12 — drag the nodes until ZERO lines cross!');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }
        function togglePause() {
            if (!active) return;
            paused = !paused; setPauseBtn(paused);
            if (paused) { if (raf) cancelAnimationFrame(raf); draw('⏸️ UNTANGLE PAUSED', 'Press Resume to keep untangling!'); }
            else { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active || gameOver) { start(); return; }
            if (paused) { togglePause(); return; }
            if (levelSolved) return;
            const pt = H_API.getCanvasPoint(canvas, e);
            let pick = null, bestD = 30;
            for (const n of nodes) {
                const d = Math.hypot(pt.x - n.x, pt.y - n.y);
                if (d < bestD) { bestD = d; pick = n; }
            }
            if (pick) {
                dragId = pick.id;
                grabDx = pick.x - pt.x; grabDy = pick.y - pt.y;
                try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
                tone(540 + pick.id * 30, 0.05, 'triangle', 0.06);
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || gameOver || dragId == null) return;
            const pt = H_API.getCanvasPoint(canvas, e);
            const n = nodes[dragId];
            if (!n) return;
            const nx = Math.max(PLAY.x0 + 22, Math.min(PLAY.x1 - 22, pt.x + grabDx));
            const ny = Math.max(PLAY.y0 + 22, Math.min(PLAY.y1 - 22, pt.y + grabDy));
            if (Math.abs(nx - n.x) + Math.abs(ny - n.y) > 0.5) {
                n.x = nx; n.y = ny; moves++;
                computeCrossings(); syncHud();
            }
        });
        function endDrag() {
            if (dragId == null) return;
            dragId = null;
            const c = computeCrossings();
            if (c === 0 && !levelSolved) checkSolved();
            else syncHud();
        }
        canvas.addEventListener('pointerup', endDrag);
        canvas.addEventListener('pointercancel', endDrag);

        global.__getUntangleState = () => ({
            active, paused, gameOver, won, levelIdx, score, timeLeft, moves,
            crossings: computeCrossings(), nodeCount: nodes.length, edgeCount: edges.length,
            nodes: nodes.map(n => ({ id: n.id, x: Math.round(n.x), y: Math.round(n.y) })),
            _testSolveCurrent: () => {
                nodes.forEach((n, i) => { n.x = sol[i].x; n.y = sol[i].y; });
                const c = computeCrossings();
                if (c === 0 && !levelSolved) checkSolved();
                syncHud();
                return c;
            },
            _testStep: (dt) => { update(dt); draw(); }
        });
        H_API.registerGame('untangle', {
            start, togglePause,
            stop() { active = false; paused = false; dragId = null; if (raf) cancelAnimationFrame(raf); setPauseBtn(false); },
            isActive: () => active, isPaused: () => paused,
            renderIdle() { setupLevel(0); syncHud(); draw('🕸️ UNTANGLE', 'Drag the glowing nodes until ZERO lines cross! Press START!'); },
            reloadBest() { best = H_API.readBestScore(BEST_KEY); syncHud(); }
        });
        setupLevel(0);
        syncHud();
        if (H_API.isPanelActive('untangle')) draw('🕸️ UNTANGLE', 'Drag the glowing nodes until ZERO lines cross! Press START!');
    }

    // =========================================================================
    // GAME #200: 🪃 BOOMERANG BLITZ (boomerang) — CURVED THROW & RETURN COMBO ARCADE
    // =========================================================================
    function initBoomerangGame() {
        const S = makeShared('boomerang', 'canvas-boomerang');
        if (!S) return;
        const { H_API, canvas, ctx, W, H, setPauseBtn, pauseOthers, tone, rRect } = S;
        const BEST_KEY = 'cube_boomerang_best';
        const TOTAL_TIME = 90;
        const GOAL = 1200;
        const FIELD = { x0: 26, y0: 44, x1: W - 26, y1: H - 96 };
        const HAND = { x: W / 2, y: H - 64 };
        let active = false, paused = false, gameOver = false, won = false;
        let score = 0, best = H_API.readBestScore(BEST_KEY), timeLeft = TOTAL_TIME;
        let combo = 0, maxCombo = 0, throws = 0, hits = 0, caught = 0;
        let balloons = [], particles = [], floaters = [];
        let boom = null, spawnTimer = 0, flashMsg = '', flashCol = '#4ade80', flashT = 0;
        let aiming = false, aimX = W / 2, aimY = 120;
        let vanillaAimTimer = 0;
        let raf = 0, lastTs = 0, elapsed = 0, bgOffset = 0;

        const BALLOON_KINDS = {
            normal: { r: 19, pts: 10, col: '#38bdf8', dark: '#0369a1', label: '' },
            red:    { r: 19, pts: 15, col: '#fb7185', dark: '#9f1239', label: '' },
            gold:   { r: 20, pts: 30, col: '#fde047', dark: '#a16207', label: '★' },
            bomb:   { r: 21, pts: 0, col: '#ef4444', dark: '#450a0a', label: '✸' }
        };

        function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

        function syncHud() {
            H_API.setElText('boomerang-score', Math.floor(score));
            H_API.setElText('boomerang-stat2', `⏱ ${Math.ceil(Math.max(0, timeLeft))}s • 🎯 Goal ${GOAL}`);
            H_API.setElText('boomerang-stat3', `🔥 Combo x${Math.max(1, combo)} • 🪃 ${throws} throws`);
            H_API.setElText('boomerang-best', Math.floor(best));
        }

        function setStatus(msg) {
            H_API.setElText('boomerang-status', msg);
        }

        function burst(x, y, col, n = 14, speed = 150) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2;
                const sp = 40 + Math.random() * speed;
                particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.55 + Math.random() * 0.35, max: 0.9, col, r: 2 + Math.random() * 3 });
            }
        }

        function addFloater(x, y, text, col) {
            floaters.push({ x, y, text, col, life: 1.0, max: 1.0 });
        }

        function spawnBalloon(kindOverride) {
            const r = Math.random();
            let kind = kindOverride || (r < 0.6 ? (Math.random() < 0.55 ? 'normal' : 'red') : r < 0.78 ? 'gold' : 'bomb');
            if (elapsed < 2.5 && kind === 'bomb') kind = 'normal';
            const def = BALLOON_KINDS[kind];
            const x = FIELD.x0 + 34 + Math.random() * (FIELD.x1 - FIELD.x0 - 68);
            const y = FIELD.y0 + 22 + Math.random() * 240;
            const vx = (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 42);
            balloons.push({
                kind, x, y, vx, baseY: y, phase: Math.random() * Math.PI * 2,
                bob: 8 + Math.random() * 14, bobSp: 1.2 + Math.random() * 1.4,
                r: def.r, age: 0
            });
            if (balloons.length > 13) balloons.shift();
        }

        function throwToward(tx, ty) {
            if (!active || gameOver || paused || boom) return false;
            const dx = tx - HAND.x;
            const dy = ty - HAND.y;
            // Boomerangs must be thrown upward into the festival sky.
            let ang = Math.atan2(Math.min(-0.35, dy), dx || 0.001);
            if (ang > 0) ang = -Math.abs(ang);
            const dist = Math.hypot(dx, dy);
            const power = clamp(dist / 300, 0.62, 1.22);
            const maxDist = 330 * power + 45;
            const curveSign = dx >= 0 ? 1 : -1;
            boom = {
                ux: Math.cos(ang), uy: Math.sin(ang),
                maxDist, curve: 0.55 * curveSign, t: 0, dur: 1.75 + power * 0.35,
                x: HAND.x, y: HAND.y, spin: 0, hitIds: new Set(), throwHits: 0, throwScore: 0,
                prevX: HAND.x, prevY: HAND.y, id: throws
            };
            throws++;
            combo = 0;
            vanillaAimTimer = 0;
            tone(520, 0.12, 'triangle', 0.1, 760);
            H_API.safeSfx('jump');
            syncHud();
            return true;
        }

        function boomPos(b) {
            const s = Math.sin(Math.PI * b.t);
            const w = Math.sin(2 * Math.PI * b.t);
            const x = HAND.x + b.ux * s * b.maxDist - b.uy * w * b.maxDist * b.curve;
            const y = HAND.y + b.uy * s * b.maxDist + b.ux * w * b.maxDist * b.curve;
            return { x: clamp(x, 18, W - 18), y: clamp(y, 18, H - 18) };
        }

        function popBalloon(b, idx) {
            const def = BALLOON_KINDS[b.kind];
            const cx = b.x, cy = b.y;
            if (b.kind === 'bomb') {
                combo = 0;
                timeLeft = Math.max(0, timeLeft - 4);
                burst(cx, cy, '#f97316', 20, 210);
                burst(cx, cy, '#fef08a', 10, 150);
                addFloater(cx, cy - 18, '💥 -4s', '#f87171');
                flashMsg = 'BOMB! -4s'; flashCol = '#f87171'; flashT = 1.0;
                tone(130, 0.28, 'sawtooth', 0.16, 55);
                H_API.safeSfx('crash');
            } else {
                combo = Math.min(8, combo + 1);
                maxCombo = Math.max(maxCombo, combo);
                const gain = def.pts * combo;
                score += gain;
                hits++;
                if (boom) { boom.throwHits++; boom.throwScore += gain; }
                burst(cx, cy, def.col, 14, 170);
                addFloater(cx, cy - 16, `+${gain}${combo > 1 ? ' x' + combo : ''}`, b.kind === 'gold' ? '#fde047' : '#e0f2fe');
                if (b.kind === 'gold') {
                    tone(980, 0.16, 'triangle', 0.14, 1380);
                    H_API.safeSfx('fanfare');
                } else {
                    tone(660 + combo * 70, 0.1, 'triangle', 0.1, 880 + combo * 60);
                    H_API.safeSfx('pop');
                }
                flashMsg = combo >= 2 ? `COMBO x${combo}!` : '';
                flashCol = '#fde047'; flashT = 0.55;
            }
            balloons.splice(idx, 1);
            syncHud();
        }

        function endGame() {
            gameOver = true;
            boom = null; aiming = false;
            won = score >= GOAL;
            best = H_API.saveBestScore(BEST_KEY, Math.floor(score), 'boomerang-best');
            const payout = Math.max(1, Math.floor(score / 90)) + (won ? 8 : 0);
            H_API.safeCoins(payout, won ? 'Boomerang Blitz Champion!' : 'Boomerang Blitz complete', 'boomerang', false);
            if (won) {
                H_API.safeSfx('fanfare');
                H_API.safeConfetti(36);
                tone(880, 0.18, 'triangle', 0.14, 1320);
            } else {
                H_API.safeSfx('crash');
                tone(210, 0.22, 'sawtooth', 0.12, 120);
            }
            setStatus(won ? `🏆 Goal smashed! ${score} points with x${maxCombo} max combo!` : `Finished with ${score} points. Hit ${GOAL} for the Champion bonus!`);
            syncHud();
        }

        function update(dt) {
            if (!active || paused) return;
            elapsed += dt;
            if (flashT > 0) flashT -= dt;
            if (gameOver) return;
            timeLeft -= dt;
            bgOffset += dt;

            // Spawn balloons at an accelerating pace.
            spawnTimer -= dt;
            const pace = Math.max(0.45, 0.95 - elapsed * 0.005);
            if (spawnTimer <= 0 && balloons.length < 12) {
                spawnBalloon();
                spawnTimer = pace;
            }

            for (let i = balloons.length - 1; i >= 0; i--) {
                const b = balloons[i];
                b.age += dt;
                b.x += b.vx * dt;
                if (b.x < FIELD.x0 + 20 || b.x > FIELD.x1 - 20) {
                    b.vx *= -1;
                    b.x = clamp(b.x, FIELD.x0 + 20, FIELD.x1 - 20);
                }
                b.y = b.baseY + Math.sin(b.age * b.bobSp + b.phase) * b.bob;
            }

            if (boom) {
                boom.prevX = boom.x; boom.prevY = boom.y;
                boom.t += dt / boom.dur;
                boom.spin += dt * 22;
                const p = boomPos(boom);
                boom.x = p.x; boom.y = p.y;
                if (boom.t >= 1) {
                    const throwHits = boom.throwHits;
                    const throwScore = boom.throwScore;
                    if (throwHits >= 2) {
                        const bonus = throwHits * 25;
                        score += bonus;
                        caught++;
                        addFloater(HAND.x, HAND.y - 70, `CATCH x${throwHits}! +${bonus}`, '#86efac');
                        flashMsg = `AMAZING CATCH! +${bonus}`; flashCol = '#86efac'; flashT = 0.9;
                        tone(720, 0.16, 'triangle', 0.13, 1080);
                        H_API.safeSfx('fanfare');
                    } else if (throwHits === 1) {
                        caught++;
                        addFloater(HAND.x, HAND.y - 66, 'CAUGHT +5', '#bae6fd');
                        tone(560, 0.1, 'triangle', 0.09, 720);
                    } else if (throwScore === 0) {
                        addFloater(HAND.x, HAND.y - 66, 'MISS', '#94a3b8');
                    }
                    burst(HAND.x, HAND.y - 20, '#fde047', 6, 70);
                    boom = null;
                    combo = 0;
                    syncHud();
                } else {
                    // Collision sweep against balloons.
                    for (let i = balloons.length - 1; i >= 0; i--) {
                        const b = balloons[i];
                        if (boom.hitIds.has(b)) continue;
                        if (Math.hypot(boom.x - b.x, boom.y - b.y) <= b.r + 17) {
                            boom.hitIds.add(b);
                            popBalloon(b, i);
                            if (gameOver) break;
                        }
                    }
                }
            }
            if (timeLeft <= 0) { timeLeft = 0; endGame(); }

            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life -= dt;
                p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 210 * dt;
                if (p.life <= 0) particles.splice(i, 1);
            }
            for (let i = floaters.length - 1; i >= 0; i--) {
                const f = floaters[i];
                f.life -= dt; f.y -= 46 * dt;
                if (f.life <= 0) floaters.splice(i, 1);
            }
            if (vanillaAimTimer > 0) vanillaAimTimer -= dt;
        }

        function aimPath() { // the way of the next throw: for the 3D picture
            const dx = aimX - HAND.x, dy = Math.min(-20, aimY - HAND.y), ang = Math.atan2(dy, dx || 0.001), power = clamp(Math.hypot(dx, dy) / 300, 0.62, 1.22);
            const b = { ux: Math.cos(ang), uy: Math.sin(ang), maxDist: 330 * power + 45, curve: 0.55 * (dx >= 0 ? 1 : -1), t: 0 }, path = [];
            for (let i = 0; i <= 24; i++) { b.t = i / 26; path.push(boomPos(b)); }
            return { path, power: power / 1.22 };
        }

        function drawAimGuide() {
            const dx = aimX - HAND.x;
            const dy = Math.min(-20, aimY - HAND.y);
            const ang = Math.atan2(dy, dx || 0.001);
            const dist = Math.hypot(dx, dy);
            const power = clamp(dist / 300, 0.62, 1.22);
            const maxDist = 330 * power + 45;
            const b = { ux: Math.cos(ang), uy: Math.sin(ang), maxDist, curve: 0.55 * (dx >= 0 ? 1 : -1), t: 0 };
            ctx.save();
            ctx.setLineDash([6, 8]);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.75)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            for (let i = 0; i <= 24; i++) {
                b.t = i / 26;
                const p = boomPos(b);
                if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
            }
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(aimX, aimY, 13 + Math.sin(elapsed * 9) * 2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(aimX - 20, aimY); ctx.lineTo(aimX + 20, aimY);
            ctx.moveTo(aimX, aimY - 20); ctx.lineTo(aimX, aimY + 20);
            ctx.stroke();
            rRect(aimX - 27, aimY - 48, 54, 12, 6);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
            ctx.fill();
            rRect(aimX - 25, aimY - 46, 50 * clamp(power / 1.22, 0, 1), 8, 4);
            ctx.fillStyle = '#fb923c';
            ctx.fill();
            ctx.restore();
        }

        function drawBalloon(b) {
            const def = BALLOON_KINDS[b.kind];
            ctx.save();
            ctx.translate(b.x, b.y);
            // string
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, def.r + 3);
            ctx.quadraticCurveTo(10 * Math.sin(b.age * 3 + b.phase), def.r + 20, 4 * Math.sin(b.age * 2.4 + b.phase), def.r + 36);
            ctx.stroke();
            if (b.kind === 'bomb') {
                // spiky bomb balloon
                ctx.fillStyle = '#7f1d1d';
                for (let i = 0; i < 8; i++) {
                    const a = i * Math.PI / 4 + b.age * 0.6;
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(a) * def.r * 0.9, Math.sin(a) * def.r * 0.9);
                    ctx.lineTo(Math.cos(a) * (def.r + 9), Math.sin(a) * (def.r + 9));
                    ctx.lineTo(Math.cos(a + 0.35) * def.r * 0.9, Math.sin(a + 0.35) * def.r * 0.9);
                    ctx.closePath(); ctx.fill();
                }
            }
            // balloon body
            ctx.beginPath();
            ctx.ellipse(0, 0, def.r, def.r * 1.14, 0, 0, Math.PI * 2);
            ctx.fillStyle = def.col;
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = def.dark;
            ctx.stroke();
            // shine
            ctx.beginPath();
            ctx.ellipse(-def.r * 0.34, -def.r * 0.45, def.r * 0.25, def.r * 0.42, -0.5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fill();
            // knot
            ctx.beginPath();
            ctx.moveTo(-5, def.r * 1.12); ctx.lineTo(0, def.r * 1.3); ctx.lineTo(5, def.r * 1.12);
            ctx.closePath();
            ctx.fillStyle = def.dark; ctx.fill();
            if (def.label) {
                ctx.fillStyle = b.kind === 'bomb' ? '#fee2e2' : '#713f12';
                ctx.font = '900 17px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(def.label, 0, 1);
            }
            ctx.restore();
        }

        function drawPlayer() {
            const bobbing = boom ? 0 : Math.sin(elapsed * 3.4) * 3;
            const px = HAND.x, py = HAND.y + bobbing;
            // shadow
            ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
            ctx.beginPath(); ctx.ellipse(px, HAND.y + 26, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
            // body cube (uses equipped Cube Skin!)
            const bmSk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(aiming ? clamp((aimX - px) / 420, -0.32, 0.32) : 0);
            rRect(-26, -34, 52, 52, 12);
            ctx.fillStyle = bmSk ? bmSk.body : '#1d4ed8'; ctx.fill();
            ctx.lineWidth = 4; ctx.strokeStyle = bmSk ? bmSk.border : '#0f172a'; ctx.stroke();
            // stickers
            const cols = bmSk ? bmSk.stickers4 : ['#ef4444', '#facc15', '#22c55e', '#f97316'];
            for (let i = 0; i < 4; i++) {
                rRect(-20 + (i % 2) * 23, -29 + Math.floor(i / 2) * 23, 19, 19, 4);
                ctx.fillStyle = cols[i]; ctx.fill();
            }
            if (bmSk && global.CubeSkin) {
                ctx.save(); ctx.translate(0, -8); global.CubeSkin.drawSpecialFx(ctx, 24, 48, bmSk); ctx.restore();
            }
            // eyes
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(-10, -15, 6, 0, Math.PI * 2); ctx.arc(10, -15, 6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#0f172a';
            const lx = aiming ? clamp((aimX - px) / 120, -2, 2) : 0;
            ctx.beginPath(); ctx.arc(-10 + lx, -16, 2.6, 0, Math.PI * 2); ctx.arc(10 + lx, -16, 2.6, 0, Math.PI * 2); ctx.fill();
            // headband
            rRect(-27, -37, 54, 10, 5); ctx.fillStyle = '#fde047'; ctx.fill();
            ctx.fillStyle = '#f97316';
            ctx.beginPath(); ctx.moveTo(24, -33); ctx.lineTo(42, -28); ctx.lineTo(36, -22); ctx.lineTo(24, -27); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#1d4ed8';
            ctx.beginPath(); ctx.arc(-26, 6, 9, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(26 + (aiming ? 4 : 0), -4, 9, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        function drawBoomerang(b) {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.spin);
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.35)';
            ctx.lineWidth = 12;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-17, -9); ctx.quadraticCurveTo(0, -2, 17, -9); ctx.stroke();
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.moveTo(-17, -9); ctx.quadraticCurveTo(0, -2, 17, -9); ctx.stroke();
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-15, -10); ctx.quadraticCurveTo(0, -4, 15, -10); ctx.stroke();
            ctx.restore();
        }

        function draw() {
            const aimed = aiming && !boom && active && !gameOver && !paused, way = aimed ? aimPath() : { path: [], power: 0 };
            const real3D = look3D('boomerang', ctx, { live: active && !gameOver, hand: HAND, boom, aiming: aimed, ax: aimX, ay: aimY, path: way.path, power: way.power, balloons, kinds: BALLOON_KINDS, bits: particles, joy: flashT > 0 && combo >= 2 ? 1 : 0, skin: skin3D() });
            // Evening festival sky
            if (!real3D) {
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#1e1b4b');
            sky.addColorStop(0.45, '#6d28d9');
            sky.addColorStop(0.78, '#f97316');
            sky.addColorStop(1, '#fde68a');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, H);
            // stars
            for (let i = 0; i < 34; i++) {
                const sx = (i * 137 + 53) % W;
                const sy = (i * 61 + 17) % 190;
                const tw = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 2 + i));
                ctx.fillStyle = `rgba(255,255,240,${tw.toFixed(2)})`;
                ctx.fillRect(sx, sy, 2, 2);
            }
            // sun
            const sunG = ctx.createRadialGradient(W * 0.72, 260, 10, W * 0.72, 260, 100);
            sunG.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
            sunG.addColorStop(0.55, 'rgba(251, 146, 60, 0.5)');
            sunG.addColorStop(1, 'rgba(251, 146, 60, 0)');
            ctx.fillStyle = sunG;
            ctx.beginPath(); ctx.arc(W * 0.72, 260, 100, 0, Math.PI * 2); ctx.fill();
            // drifting clouds
            ctx.fillStyle = 'rgba(255, 241, 242, 0.22)';
            for (let i = 0; i < 5; i++) {
                const cx = ((i * 210 + bgOffset * (10 + i * 4)) % (W + 180)) - 90;
                const cy = 88 + i * 34;
                ctx.beginPath();
                ctx.ellipse(cx, cy, 72 - i * 5, 20, 0, 0, Math.PI * 2);
                ctx.ellipse(cx + 46, cy + 8, 52, 17, 0, 0, Math.PI * 2);
                ctx.ellipse(cx - 44, cy + 7, 44, 15, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            // hills
            ctx.fillStyle = '#3b0764';
            ctx.beginPath();
            ctx.moveTo(0, H);
            ctx.lineTo(0, 356);
            ctx.quadraticCurveTo(160, 286, 330, 348);
            ctx.quadraticCurveTo(520, 292, 780, 360);
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#4c1d95';
            ctx.beginPath();
            ctx.moveTo(0, H);
            ctx.lineTo(0, 402);
            ctx.quadraticCurveTo(190, 350, 390, 408);
            ctx.quadraticCurveTo(610, 352, 780, 404);
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
            // festival lantern strings
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 54);
            ctx.quadraticCurveTo(W / 2, 118, W, 54);
            ctx.stroke();
            for (let i = 0; i < 11; i++) {
                const t = (i + 0.5) / 11;
                const lx = t * W;
                const ly = 54 + Math.sin(Math.PI * t) * 62;
                const sway = Math.sin(elapsed * 2 + i) * 4;
                ctx.fillStyle = ['#fde047', '#fb7185', '#67e8f9', '#86efac'][i % 4];
                ctx.beginPath(); ctx.ellipse(lx + sway, ly + 10, 8, 11, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
                ctx.beginPath(); ctx.ellipse(lx + sway, ly + 12, 16, 18, 0, 0, Math.PI * 2); ctx.fill();
            }
            // ground
            ctx.fillStyle = '#14532d';
            ctx.fillRect(0, H - 54, W, 54);
            ctx.fillStyle = '#166534';
            ctx.fillRect(0, H - 54, W, 10);

            // particles behind targets
            for (const p of particles) {
                ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
                ctx.fillStyle = p.col;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;

            for (const b of balloons) drawBalloon(b);
            drawPlayer();
            if (boom) drawBoomerang(boom);
            if (aiming && !boom && active && !gameOver && !paused) drawAimGuide();

            }
            // floating score texts
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const f of floaters) {
                ctx.globalAlpha = clamp(f.life / f.max, 0, 1);
                ctx.font = '900 20px Outfit, sans-serif';
                ctx.lineWidth = 5; ctx.strokeStyle = '#0f172a';
                ctx.strokeText(f.text, f.x, f.y);
                ctx.fillStyle = f.col;
                ctx.fillText(f.text, f.x, f.y);
            }
            ctx.globalAlpha = 1;

            // top HUD inside canvas
            rRect(16, 12, 236, 42, 16);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'; ctx.fill();
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.textAlign = 'left';
            ctx.font = '900 20px Outfit, sans-serif';
            ctx.fillStyle = '#fde047';
            ctx.fillText(`🪃 ${Math.floor(score)}`, 30, 34);
            ctx.font = '800 15px Outfit, sans-serif';
            ctx.fillStyle = '#e2e8f0';
            ctx.fillText(`${boom ? 'IN FLIGHT!' : aiming ? 'RELEASE TO THROW' : 'DRAG TO AIM'}`, 128, 34);
            rRect(W - 178, 12, 162, 42, 16);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)'; ctx.fill();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#7dd3fc';
            ctx.font = '900 20px Outfit, sans-serif';
            ctx.fillText(`⏱ ${Math.ceil(Math.max(0, timeLeft))}s`, W - 97, 34);

            if (flashT > 0 && flashMsg) {
                ctx.globalAlpha = clamp(flashT / 0.55, 0, 1);
                ctx.font = '900 30px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.lineWidth = 6; ctx.strokeStyle = '#0f172a';
                ctx.strokeText(flashMsg, W / 2, 86);
                ctx.fillStyle = flashCol;
                ctx.fillText(flashMsg, W / 2, 86);
                ctx.globalAlpha = 1;
            }
            if (gameOver) {
                H_API.drawOverlay(ctx, W, H,
                    won ? '🏆 BOOMERANG CHAMPION!' : '⏱️ TIME UP!',
                    won ? `${Math.floor(score)} points, x${maxCombo} max combo — Tap to throw again!` : `${Math.floor(score)} / ${GOAL} points — Tap to play again!`,
                    won ? '#4ade80' : '#f87171');
            } else if (!active) {
                H_API.drawOverlay(ctx, W, H, '🪃 BOOMERANG BLITZ', 'Drag to aim, release to throw — catch it for bonus! Tap to start!', '#fde047');
            } else if (paused) {
                H_API.drawOverlay(ctx, W, H, '⏸️ BOOMERANG BLITZ PAUSED', 'Press Resume to keep throwing!', '#38bdf8');
            }
        }

        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
            lastTs = ts;
            update(dt); draw();
            raf = requestAnimationFrame(loop);
        }

        function start() {
            H_API.safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers();
            active = true; paused = false; gameOver = false; won = false;
            score = 0; timeLeft = TOTAL_TIME; combo = 0; maxCombo = 0; throws = 0; hits = 0; caught = 0;
            balloons = []; particles = []; floaters = [];
            boom = null; spawnTimer = 0.25; flashMsg = ''; flashT = 0; elapsed = 0; bgOffset = 0;
            aiming = false; aimX = W / 2; aimY = 130;
            for (let i = 0; i < 4; i++) spawnBalloon(i === 0 ? 'normal' : undefined);
            setPauseBtn(false);
            setStatus('🪃 Drag on the sky to aim, then release! Chain hits in ONE throw for combo multipliers & catch bonuses!');
            syncHud();
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused; setPauseBtn(paused);
            if (paused) { if (raf) cancelAnimationFrame(raf); draw(); }
            else { lastTs = performance.now(); raf = requestAnimationFrame(loop); }
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active || gameOver) { start(); return; }
            if (paused) { togglePause(); return; }
            if (boom) return;
            const pt = H_API.getCanvasPoint(canvas, e);
            aiming = true; aimX = pt.x; aimY = pt.y;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!aiming) return;
            const pt = H_API.getCanvasPoint(canvas, e);
            aimX = pt.x; aimY = pt.y;
        });
        canvas.addEventListener('pointerup', (e) => {
            if (!aiming) return;
            const pt = H_API.getCanvasPoint(canvas, e);
            aimX = pt.x; aimY = pt.y;
            aiming = false;
            throwToward(aimX, aimY);
        });
        canvas.addEventListener('pointercancel', () => { aiming = false; });

        window.addEventListener('keydown', (e) => {
            if (!H_API.isPanelActive('boomerang') || H_API.isTypingTarget(e)) return;
            if (e.code === 'KeyP') { togglePause(); return; }
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                if (!active || gameOver) { start(); return; }
                if (paused) { togglePause(); return; }
                if (!boom) {
                    // Auto-aim at nearest non-bomb balloon.
                    let bestB = null, bestD = Infinity;
                    for (const b of balloons) {
                        if (b.kind === 'bomb') continue;
                        const d = Math.hypot(b.x - HAND.x, b.y - HAND.y);
                        if (d < bestD) { bestD = d; bestB = b; }
                    }
                    if (bestB) throwToward(bestB.x, bestB.y);
                    else throwToward(W / 2, 140);
                }
            }
        });

        global.__getBoomerangState = () => ({
            active, paused, gameOver, won, score: Math.floor(score), timeLeft, combo, maxCombo, throws, hits, caught,
            balloons: balloons.map(b => ({ kind: b.kind, x: Math.round(b.x), y: Math.round(b.y), r: b.r })),
            boomerang: boom ? { x: Math.round(boom.x), y: Math.round(boom.y), t: boom.t, throwHits: boom.throwHits } : null,
            _testSpawn: (kind, x, y) => {
                const k = BALLOON_KINDS[kind] ? kind : 'normal';
                balloons.push({ kind: k, x, y, vx: 0, baseY: y, phase: 0, bob: 0, bobSp: 0, r: BALLOON_KINDS[k].r, age: 0 });
            },
            _testThrowAt: (x, y) => throwToward(x, y),
            _testStep: (dt) => { update(dt); draw(); },
            _testFinish: () => { timeLeft = 0.001; update(0.01); }
        });
        H_API.registerGame('boomerang', {
            start, togglePause,
            stop() { active = false; paused = false; aiming = false; if (raf) cancelAnimationFrame(raf); setPauseBtn(false); },
            isActive: () => active, isPaused: () => paused,
            renderIdle() { syncHud(); draw(); },
            reloadBest() { best = H_API.readBestScore(BEST_KEY); syncHud(); }
        });
        syncHud();
        if (H_API.isPanelActive('boomerang')) draw();
    }

    function initCubeExtraGamesT() {
        initMintDetectiveGame();
        initUntangleGame();
        initBoomerangGame();
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCubeExtraGamesT);
        else initCubeExtraGamesT();
    }
})(typeof window !== 'undefined' ? window : globalThis);
