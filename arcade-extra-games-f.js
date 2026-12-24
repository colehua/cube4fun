// =========================================================================
// 🏆 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK F (SPORTS, RACING & REFLEX)
// 1. baseball  (⚾ Home Run Derby)      2. boxing    (🥊 Cube Punch-Out)
// 3. skate     (🛹 Neon Skate Park)     4. ski       (⛷️ Avalanche Ski Rush)
// 5. surf      (🏄 Mega Wave Surfer)    6. tennis    (🎾 Grand Slam Tennis)
// 7. bmx       (🚲 Stunt Bike Flip)     8. f1        (🏁 Turbo F1 Circuit)
// 9. darts     (🎯 Pro 501 Darts)      10. karate    (🥋 Timber Chop Blitz)
// 11. curling  (🥌 Ice Curling Clash)  12. dodgeball (🔴 Hyper Dodgeball)
// =========================================================================
(function (global) {
    'use strict';

    const Extra = global.ExtraArcadeGames;
    if (!Extra || !Extra.helpers) return;
    const {
        safeSfx, safeAudio, safeCoins, safeConfetti,
        saveBestScore, readBestScore, setElText,
        isPanelActive, isTypingTarget, getCanvasPoint,
        drawOverlay, drawMiniCubie, registerGame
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
            osc.connect(g);
            g.connect(ac.destination);
            osc.start();
            osc.stop(ac.currentTime + dur);
        } catch (_) {}
    }

    function playSweep(f1, f2, dur = 0.16, type = 'sawtooth', gain = 0.11) {
        try {
            const ac = typeof global.getAudioContext === 'function' ? global.getAudioContext() : null;
            if (!ac) return;
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(Math.max(40, f1), ac.currentTime);
            osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), ac.currentTime + dur);
            g.gain.setValueAtTime(gain, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            osc.connect(g);
            g.connect(ac.destination);
            osc.start();
            osc.stop(ac.currentTime + dur);
        } catch (_) {}
    }

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function rand(a, b) { return a + Math.random() * (b - a); }

    function rrect(ctx, x, y, w, h, r) {
        const rr = Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2);
        ctx.beginPath();
        if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(x, y, w, h, rr);
        } else {
            ctx.moveTo(x + rr, y);
            ctx.arcTo(x + w, y, x + w, y + h, rr);
            ctx.arcTo(x + w, y + h, x, y + h, rr);
            ctx.arcTo(x, y + h, x, y, rr);
            ctx.arcTo(x, y, x + w, y, rr);
            ctx.closePath();
        }
    }

    function bindPackButtons(id, startFn, pauseFn) {
        const sBtn = document.getElementById('btn-' + id + '-start');
        if (sBtn && !sBtn.getAttribute('onclick')) {
            sBtn.addEventListener('click', () => startFn());
        }
        const pBtn = document.getElementById('btn-' + id + '-pause');
        if (pBtn && !pBtn.getAttribute('onclick')) {
            pBtn.addEventListener('click', () => pauseFn());
        }
    }

    function syncPauseBtn(id, isPaused) {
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

    function burstParticles(arr, x, y, color, count = 14, speed = 220, life = 0.6) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = speed * (0.35 + Math.random() * 0.85);
            arr.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                color,
                size: 2.5 + Math.random() * 4,
                life: life * (0.65 + Math.random() * 0.5),
                maxLife: life
            });
        }
        if (arr.length > 220) arr.splice(0, arr.length - 220);
    }

    function updateAndDrawParticles(ctx, arr, dt, grav = 280) {
        for (let i = arr.length - 1; i >= 0; i--) {
            const p = arr[i];
            p.life -= dt;
            if (p.life <= 0) { arr.splice(i, 1); continue; }
            p.vy += grav * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            const alpha = clamp(p.life / (p.maxLife || 0.5), 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function updateAndDrawPopups(ctx, arr, dt) {
        for (let i = arr.length - 1; i >= 0; i--) {
            const p = arr[i];
            p.life -= dt;
            if (p.life <= 0) { arr.splice(i, 1); continue; }
            p.y -= (p.vy || 42) * dt;
            const alpha = clamp(p.life / (p.maxLife || 0.9), 0, 1);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = `900 ${p.size || 20}px DynaPuff, Outfit, sans-serif`;
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(2, 6, 23, 0.88)';
            ctx.strokeText(p.text, p.x, p.y);
            ctx.fillStyle = p.color || '#fde047';
            ctx.fillText(p.text, p.x, p.y);
            ctx.restore();
        }
    }

    // =========================================================================
    // GAME 1: ⚾ HOME RUN DERBY (baseball)
    // Night stadium batting! Fastballs, Curveballs, Changeups & Flaming Knuckleballs!
    // =========================================================================
    (function initBaseballGame() {
        const ID = 'baseball';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_baseball_best';
        const MAX_OUTS = 10;

        const PITCH_TYPES = [
            { name: 'FASTBALL', mph: 99, dur: 0.72, curveX: 0, drop: 6, wobble: 0, col: '#f8fafc', badge: '#38bdf8' },
            { name: 'CURVEBALL', mph: 81, dur: 0.96, curveX: 74, drop: 38, wobble: 0, col: '#e0f2fe', badge: '#a855f7' },
            { name: 'CHANGEUP', mph: 72, dur: 1.12, curveX: -22, drop: 30, wobble: 0, col: '#fef9c3', badge: '#22c55e', slowLate: true },
            { name: '🔥 KNUCKLEBALL', mph: 85, dur: 0.92, curveX: 16, drop: 18, wobble: 34, col: '#fb923c', badge: '#f97316', bonus: 1.35 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let outsLeft = MAX_OUTS, hrs = 0, streak = 0, pitchCount = 0, bestDist = 0;
        let shake = 0, hitStop = 0, crowdPulse = 0;
        let phase = 'windup'; // 'windup' | 'pitch' | 'flight' | 'result'
        let phaseT = 0;
        let pitch = null;
        let flight = null;
        let swingT = 0, swungThisPitch = false;
        let particles = [], popups = [], fireworks = [];
        let crowdSeeds = [];
        for (let i = 0; i < 140; i++) {
            crowdSeeds.push({
                x: rand(12, W - 12),
                y: rand(112, 182),
                col: ['#f43f5e', '#38bdf8', '#facc15', '#4ade80', '#e879f9', '#fb923c', '#ffffff'][i % 7],
                ph: Math.random() * Math.PI * 2
            });
        }

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${hrs} HR${streak >= 2 ? ' 🔥x' + streak : ''}`);
            setElText(ID + '-stat3', `${outsLeft} Outs`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function spawnFirework(x, y) {
            const cols = ['#fde047', '#f43f5e', '#38bdf8', '#4ade80', '#e879f9', '#fb923c'];
            const c = cols[Math.floor(Math.random() * cols.length)];
            burstParticles(fireworks, x, y, c, 24, 190, 0.95);
            playTone(320 + Math.random() * 240, 0.14, 'triangle', 0.08);
        }

        function queuePitch() {
            pitchCount++;
            const tier = Math.min(PITCH_TYPES.length, 2 + Math.floor(pitchCount / 3));
            const tpl = PITCH_TYPES[Math.floor(Math.random() * tier)];
            const moneyball = (pitchCount % 5 === 0);
            const speedScale = Math.max(0.76, 1 - Math.min(hrs, 18) * 0.012);
            const dir = Math.random() < 0.5 ? 1 : -1;
            pitch = {
                ...tpl,
                curveX: tpl.curveX * dir,
                dur: tpl.dur * speedScale,
                t: 0,
                z: 1,
                x: W / 2,
                y: 256,
                r: 6,
                moneyball,
                trail: []
            };
            phase = 'windup';
            phaseT = 0.78;
            swungThisPitch = false;
            updateHud(moneyball
                ? `🌟 MONEYBALL (2× PTS)! Incoming ${tpl.name} (${tpl.mph} mph)!`
                : `⚾ Pitch #${pitchCount}: ${tpl.name} (${tpl.mph} mph) — Tap / Space at the ring!`);
        }

        function endGame() {
            active = false;
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.min(45, Math.floor(score / 220) + hrs * 2);
            if (coins > 0) safeCoins(coins, `⚾ Home Run Derby (${hrs} HR)`, ID, true);
            if (hrs >= 5) safeConfetti(32);
            safeSfx('gameover');
            updateHud(`🏆 Derby Complete! ${hrs} HRs • Longest: ${bestDist}ft • +${coins} Coins!`);
            draw('⚾ DERBY COMPLETE!', `Score: ${score} • ${hrs} HRs • Longest: ${bestDist}ft • Tap to Bat Again!`, '#fde047');
        }

        function recordOut(reason) {
            outsLeft--;
            streak = 0;
            shake = 7;
            playSweep(240, 95, 0.22, 'sawtooth', 0.12);
            popups.push({ x: W / 2, y: 315, text: reason, color: '#f87171', size: 22, life: 1.0, maxLife: 1.0 });
            updateHud(`❌ ${reason} — ${outsLeft} outs left!`);
            if (outsLeft <= 0) {
                endGame();
            } else {
                phase = 'result';
                phaseT = 0.75;
            }
        }

        function swingBat() {
            if (!active || paused) return;
            if (phase !== 'pitch' || swungThisPitch) return;
            swungThisPitch = true;
            swingT = 0.28;
            playSweep(420, 170, 0.1, 'triangle', 0.1);

            // Sweet spot is when pitch.z is near 0.06
            const err = pitch.z - 0.06;
            const absErr = Math.abs(err);

            if (absErr < 0.13) {
                // HOME RUN!
                const quality = clamp(1 - absErr / 0.13, 0, 1);
                const isPerfect = absErr < 0.048;
                const dist = Math.round(382 + quality * 158 + (pitch.moneyball ? 12 : 0));
                if (dist > bestDist) bestDist = dist;
                hrs++;
                streak++;
                hitStop = isPerfect ? 0.065 : 0.035;
                shake = isPerfect ? 13 : 8;
                crowdPulse = 1.6;

                const basePts = Math.round((dist - 240) * (pitch.bonus || 1) * (isPerfect ? 1.35 : 1));
                const mult = (pitch.moneyball ? 2 : 1) * Math.min(4, 1 + (streak - 1) * 0.25);
                const pts = Math.round(basePts * mult);
                score += pts;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (pitch.moneyball) safeCoins(5, '🌟 Moneyball Home Run!', ID, true);

                // Sound & fireworks
                playTone(isPerfect ? 680 : 520, 0.12, 'square', 0.14);
                setTimeout(() => playTone(880, 0.18, 'triangle', 0.12), 70);
                safeSfx(isPerfect ? 'fanfare' : 'score');
                burstParticles(particles, pitch.x, pitch.y, pitch.moneyball ? '#fde047' : '#38bdf8', isPerfect ? 32 : 20, 320, 0.7);

                const spray = clamp(-err * 4.5 + rand(-0.35, 0.35), -0.85, 0.85);
                flight = {
                    t: 0,
                    dur: 1.45,
                    x0: pitch.x,
                    y0: pitch.y,
                    tx: W / 2 + spray * 270,
                    ty: 132 - quality * 36,
                    peak: 155 + quality * 85,
                    dist,
                    shownDist: 0,
                    isHR: true,
                    isPerfect,
                    moneyball: pitch.moneyball,
                    fwFired: 0,
                    trail: []
                };
                phase = 'flight';
                phaseT = 1.55;
                const label = isPerfect
                    ? `💥 CRUSHED! ${dist}ft +${pts}!`
                    : `⚾ HOME RUN! ${dist}ft +${pts}!`;
                popups.push({ x: W / 2, y: 245, text: label, color: pitch.moneyball ? '#fde047' : '#4ade80', size: isPerfect ? 26 : 22, life: 1.35, maxLife: 1.35 });
                updateHud(`${label}${pitch.moneyball ? ' 🌟 2× MONEYBALL!' : ''}`);
            } else if (absErr < 0.21) {
                // Warning track flyout!
                const dist = Math.round(330 + rand(0, 42));
                playTone(290, 0.09, 'triangle', 0.12);
                burstParticles(particles, pitch.x, pitch.y, '#94a3b8', 10, 160, 0.45);
                flight = {
                    t: 0,
                    dur: 1.05,
                    x0: pitch.x,
                    y0: pitch.y,
                    tx: W / 2 + (err > 0 ? -150 : 150) + rand(-40, 40),
                    ty: 205,
                    peak: 105,
                    dist,
                    shownDist: 0,
                    isHR: false,
                    moneyball: pitch.moneyball,
                    fwFired: 99,
                    trail: []
                };
                phase = 'flight';
                phaseT = 1.15;
                updateHud(`⚠️ Deep Fly Ball (${dist}ft)... Caught at the warning track!`);
            } else {
                const timingMsg = err > 0 ? 'WAY EARLY — SWING & MISS!' : 'TOO LATE — STRIKE OUT!';
                recordOut(timingMsg);
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; outsLeft = MAX_OUTS; hrs = 0; streak = 0; pitchCount = 0; bestDist = 0;
            shake = 0; hitStop = 0; crowdPulse = 0; swingT = 0;
            particles = []; popups = []; fireworks = []; flight = null;
            syncPauseBtn(ID, false);
            queuePitch();
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            syncPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ DERBY PAUSED', 'Press P or Resume to step back into the box!', '#fde047');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (hitStop > 0) { hitStop = Math.max(0, hitStop - dt); return; }
            if (shake > 0) shake = Math.max(0, shake - dt * 28);
            if (crowdPulse > 0) crowdPulse = Math.max(0, crowdPulse - dt * 1.1);
            if (swingT > 0) swingT = Math.max(0, swingT - dt);

            if (phase === 'windup') {
                phaseT -= dt;
                if (phaseT <= 0) {
                    phase = 'pitch';
                    playSweep(240, 520, 0.14, 'sine', 0.08);
                }
            } else if (phase === 'pitch' && pitch) {
                pitch.t += dt;
                let prog = pitch.t / pitch.dur;
                if (pitch.slowLate && prog > 0.42) {
                    prog = 0.42 + (prog - 0.42) * 0.78;
                }
                pitch.z = 1 - prog;
                const p = clamp(prog, 0, 1.35);
                const wob = pitch.wobble ? Math.sin(p * 19) * pitch.wobble * p : 0;
                pitch.x = W / 2 + Math.sin(p * Math.PI) * pitch.curveX + wob;
                pitch.y = lerp(252, 378, p * p) + p * pitch.drop - Math.sin(p * Math.PI) * 30;
                pitch.r = lerp(6, 22, clamp(p, 0, 1.15));
                pitch.trail.push({ x: pitch.x, y: pitch.y, r: pitch.r * 0.75 });
                if (pitch.trail.length > 12) pitch.trail.shift();

                if (pitch.wobble && Math.random() < 0.6) {
                    particles.push({
                        x: pitch.x + rand(-5, 5), y: pitch.y + rand(-5, 5),
                        vx: rand(-30, 30), vy: rand(-40, 10),
                        color: '#fb923c', size: 3.5, life: 0.25, maxLife: 0.25
                    });
                }

                if (pitch.z < -0.18) {
                    if (!swungThisPitch) recordOut('CALLED STRIKE — OUT!');
                    else if (phase === 'pitch') recordOut('SWING & MISS — OUT!');
                }
            } else if (phase === 'flight' && flight) {
                flight.t += dt;
                const p = clamp(flight.t / flight.dur, 0, 1);
                flight.bx = lerp(flight.x0, flight.tx, p);
                flight.by = lerp(flight.y0, flight.ty, p) - Math.sin(p * Math.PI) * flight.peak;
                flight.br = lerp(18, 4.5, p);
                flight.shownDist = Math.round(flight.dist * Math.min(1, p * 1.15));
                flight.trail.push({ x: flight.bx, y: flight.by });
                if (flight.trail.length > 22) flight.trail.shift();

                if (flight.isHR && p > 0.45 && flight.fwFired < 4 && Math.floor((p - 0.45) * 9) >= flight.fwFired) {
                    flight.fwFired++;
                    spawnFirework(rand(110, W - 110), rand(55, 130));
                }
                if (flight.t >= flight.dur) {
                    if (!flight.isHR) {
                        flight = null;
                        recordOut('WARNING TRACK FLYOUT!');
                    } else {
                        flight = null;
                        queuePitch();
                    }
                }
            } else if (phase === 'result') {
                phaseT -= dt;
                if (phaseT <= 0 && active) queuePitch();
            }
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));

            // Night sky
            const sky = ctx.createLinearGradient(0, 0, 0, 215);
            sky.addColorStop(0, '#020617');
            sky.addColorStop(0.55, '#0f172a');
            sky.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, 215);

            // Stadium light towers
            const towers = [95, W - 95];
            for (const tx of towers) {
                ctx.fillStyle = '#334155';
                ctx.fillRect(tx - 4, 34, 8, 92);
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(tx - 24, 24, 48, 14);
                const glow = ctx.createRadialGradient(tx, 32, 4, tx, 32, 110);
                glow.addColorStop(0, 'rgba(254, 249, 195, 0.55)');
                glow.addColorStop(1, 'rgba(254, 249, 195, 0)');
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(tx, 32, 110, 0, Math.PI * 2);
                ctx.fill();
            }

            // Centerfield Jumbotron Scoreboard
            rrect(ctx, W / 2 - 110, 24, 220, 62, 10);
            ctx.fillStyle = '#0f172a';
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fde047';
            ctx.font = '900 15px DynaPuff, Outfit, sans-serif';
            ctx.fillText(flight && flight.isHR ? `🚀 ${flight.shownDist} FT!` : 'CUBE STADIUM DERBY', W / 2, 47);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '700 12px Outfit, sans-serif';
            ctx.fillText(`HR: ${hrs}   •   OUTS: ${outsLeft}   •   MAX: ${bestDist}ft`, W / 2, 70);

            // Bleachers & cheering crowd
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(0, 105, W, 82);
            const tNow = performance.now() * 0.008;
            for (const c of crowdSeeds) {
                const hop = crowdPulse > 0 ? Math.abs(Math.sin(tNow * 2.2 + c.ph)) * 6 * Math.min(1, crowdPulse) : Math.sin(tNow + c.ph) * 0.8;
                ctx.fillStyle = c.col;
                ctx.beginPath();
                ctx.arc(c.x, c.y - hop, 3.2, 0, Math.PI * 2);
                ctx.fill();
            }

            // Green outfield wall with distance markers
            const wallGrad = ctx.createLinearGradient(0, 182, 0, 218);
            wallGrad.addColorStop(0, '#065f46');
            wallGrad.addColorStop(1, '#064e3b');
            ctx.fillStyle = wallGrad;
            ctx.fillRect(0, 182, W, 36);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(0, 182, W, 4);
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.font = '800 11px Outfit, sans-serif';
            ctx.fillText('380ft', 74, 204);
            ctx.fillText('415ft', 210, 204);
            ctx.fillText('450ft', W / 2, 204);
            ctx.fillText('415ft', W - 210, 204);
            ctx.fillText('380ft', W - 74, 204);

            // Manicured outfield & infield grass
            const fieldGrad = ctx.createLinearGradient(0, 218, 0, H);
            fieldGrad.addColorStop(0, '#15803d');
            fieldGrad.addColorStop(0.55, '#16a34a');
            fieldGrad.addColorStop(1, '#14532d');
            ctx.fillStyle = fieldGrad;
            ctx.fillRect(0, 218, W, H - 218);

            // Mowing stripes
            ctx.fillStyle = 'rgba(255,255,255,0.05)';
            for (let x = 0; x < W; x += 64) ctx.fillRect(x, 218, 32, H - 218);

            // Foul lines
            ctx.strokeStyle = 'rgba(255,255,255,0.55)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(W / 2, 415); ctx.lineTo(15, 218);
            ctx.moveTo(W / 2, 415); ctx.lineTo(W - 15, 218);
            ctx.stroke();

            // Pitcher's mound
            ctx.fillStyle = '#b45309';
            ctx.beginPath();
            ctx.ellipse(W / 2, 268, 42, 13, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(W / 2 - 12, 266, 24, 4);

            // Home plate dirt circle
            ctx.fillStyle = '#92400e';
            ctx.beginPath();
            ctx.ellipse(W / 2, 408, 128, 42, 0, 0, Math.PI * 2);
            ctx.fill();

            // Home plate pentagon
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.moveTo(W / 2 - 22, 396);
            ctx.lineTo(W / 2 + 22, 396);
            ctx.lineTo(W / 2 + 22, 410);
            ctx.lineTo(W / 2, 424);
            ctx.lineTo(W / 2 - 22, 410);
            ctx.closePath();
            ctx.fill();

            // Cubie Pitcher
            const pKick = phase === 'windup' ? Math.sin(phaseT * 8) * 6 : 0;
            drawMiniCubie(ctx, W / 2, 248 - Math.abs(pKick), 30, {
                body: '#1e3a8a',
                stickers: ['#ef4444', '#ffffff', '#3b82f6', '#facc15'],
                rot: pKick * 0.03
            });

            // Sweet-Spot Strike Zone Ring over home plate
            const inSweet = phase === 'pitch' && pitch && Math.abs(pitch.z - 0.06) < 0.11;
            ctx.save();
            ctx.strokeStyle = inSweet ? '#fde047' : 'rgba(56, 189, 248, 0.55)';
            ctx.lineWidth = inSweet ? 4 : 2.5;
            ctx.setLineDash(inSweet ? [] : [8, 6]);
            ctx.beginPath();
            ctx.arc(W / 2, 376, 36, 0, Math.PI * 2);
            ctx.stroke();
            if (inSweet) {
                ctx.fillStyle = 'rgba(253, 224, 71, 0.18)';
                ctx.fill();
            }
            ctx.restore();

            // Pitch Type Badge
            if (pitch && (phase === 'windup' || phase === 'pitch')) {
                rrect(ctx, 18, 16, 178, 44, 10);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
                ctx.fill();
                ctx.strokeStyle = pitch.moneyball ? '#fde047' : pitch.badge;
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.textAlign = 'left';
                ctx.fillStyle = pitch.moneyball ? '#fde047' : pitch.badge;
                ctx.font = '900 13px Outfit, sans-serif';
                ctx.fillText(pitch.moneyball ? '🌟 MONEYBALL 2×' : pitch.name, 30, 35);
                ctx.fillStyle = '#cbd5e1';
                ctx.font = '700 12px Outfit, sans-serif';
                ctx.fillText(`${pitch.mph} MPH`, 30, 52);
            }

            // Incoming Pitch Ball + depth shadow
            if (phase === 'pitch' && pitch) {
                // Ground shadow
                const groundY = lerp(268, 405, clamp(1 - pitch.z, 0, 1.1));
                ctx.fillStyle = 'rgba(0,0,0,0.35)';
                ctx.beginPath();
                ctx.ellipse(pitch.x, groundY, pitch.r * 0.9, pitch.r * 0.36, 0, 0, Math.PI * 2);
                ctx.fill();

                // Trail
                for (let i = 0; i < pitch.trail.length; i++) {
                    const tr = pitch.trail[i];
                    ctx.fillStyle = pitch.moneyball
                        ? `rgba(250, 204, 21, ${(i / pitch.trail.length) * 0.45})`
                        : `rgba(255, 255, 255, ${(i / pitch.trail.length) * 0.35})`;
                    ctx.beginPath();
                    ctx.arc(tr.x, tr.y, tr.r * (0.4 + 0.6 * i / pitch.trail.length), 0, Math.PI * 2);
                    ctx.fill();
                }

                // Baseball sphere
if (!(global.CubeProps?.draw(ctx, 'baseball', pitch.x, pitch.y, pitch.r * 2.1, { angle: pitch.z * 9, colors: pitch.moneyball ? ['#ffd23a'] : undefined }))) {
                ctx.fillStyle = pitch.moneyball ? '#facc15' : pitch.col;
                ctx.beginPath();
                ctx.arc(pitch.x, pitch.y, pitch.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = pitch.moneyball ? '#b45309' : '#dc2626';
                ctx.lineWidth = Math.max(1.5, pitch.r * 0.14);
                ctx.beginPath();
                ctx.arc(pitch.x - pitch.r * 0.35, pitch.y, pitch.r * 0.6, -0.7, 0.7);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(pitch.x + pitch.r * 0.35, pitch.y, pitch.r * 0.6, Math.PI - 0.7, Math.PI + 0.7);
                ctx.stroke();
}
            }

            // Soaring Hit Baseball
            if (phase === 'flight' && flight) {
                for (let i = 0; i < flight.trail.length; i++) {
                    const tr = flight.trail[i];
                    ctx.fillStyle = flight.isHR
                        ? `rgba(253, 224, 71, ${(i / flight.trail.length) * 0.65})`
                        : `rgba(226, 232, 240, ${(i / flight.trail.length) * 0.4})`;
                    ctx.beginPath();
                    ctx.arc(tr.x, tr.y, 4 + (i / flight.trail.length) * 5, 0, Math.PI * 2);
                    ctx.fill();
                }
if (!(global.CubeProps?.draw(ctx, 'baseball', flight.bx, flight.by, flight.br * 2.2, { angle: flight.bx * 0.06 }))) {
                ctx.fillStyle = flight.moneyball ? '#fde047' : '#ffffff';
                ctx.beginPath();
                ctx.arc(flight.bx, flight.by, flight.br, 0, Math.PI * 2);
                ctx.fill();
}
            }

            // Cubie Batter + Animated Bat
            const bx = W / 2 - 88, by = 394;
            const swingProg = swingT > 0 ? clamp(1 - swingT / 0.28, 0, 1) : 0;
            const batAngle = swingT > 0
                ? lerp(-2.3, 1.35, Math.min(1, swingProg * 1.45))
                : -2.15 + Math.sin(performance.now() * 0.006) * 0.08;

            // Bat swing whoosh arc
            if (swingT > 0.12) {
                ctx.save();
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
                ctx.lineWidth = 14;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.arc(bx + 24, by - 14, 88, -1.2, 0.65);
                ctx.stroke();
                ctx.restore();
            }

            drawMiniCubie(ctx, bx, by, 44, {
                useSkin: true,
                body: '#0f172a',
                stickers: ['#22c55e', '#facc15', '#38bdf8', '#ef4444'],
                rot: swingT > 0 ? 0.15 : -0.05,
                lookX: 2.2
            });

            ctx.save();
            ctx.translate(bx + 20, by - 10);
            ctx.rotate(batAngle);
            const batGrad = ctx.createLinearGradient(0, 0, 96, 0);
            batGrad.addColorStop(0, '#92400e');
            batGrad.addColorStop(0.65, '#f59e0b');
            batGrad.addColorStop(1, '#fef08a');
            ctx.strokeStyle = batGrad;
            ctx.lineWidth = 10;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(94, 0);
            ctx.stroke();
            ctx.restore();

            // Fireworks, sparks & popups
            updateAndDrawParticles(ctx, fireworks, 1 / 60, 120);
            updateAndDrawParticles(ctx, particles, 1 / 60, 320);
            updateAndDrawPopups(ctx, popups, 1 / 60);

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
            pitch = null; flight = null; particles = []; fireworks = []; popups = [];
            updateHud('⚾ Tap / Space right as the pitch hits the glowing ring for towering 500ft Home Runs!');
            draw('⚾ HOME RUN DERBY', 'Tap screen or Space at the sweet spot • 10 Outs • Moneyballs = 2×!', '#facc15');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            swingBat();
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') {
                e.preventDefault();
                if (!active) start();
                else if (!paused) swingBat();
            }
        });

        bindPackButtons(ID, start, togglePause);
        global.startBaseballGame = start;
        global.togglePauseBaseball = togglePause;
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 2: 🥊 CUBE PUNCH-OUT (boxing)
    // First-person arcade ring boxing against 5 Champion Cube Boxers!
    // =========================================================================
    (function initBoxingGame() {
        const ID = 'boxing';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_boxing_best';

        const CHAMPIONS = [
            { name: 'Glass Cubie', col: '#38bdf8', stickers: ['#38bdf8', '#e0f2fe', '#0284c7', '#bae6fd'], hp: 100, windup: 0.68, atkGap: 1.45, dmg: 12 },
            { name: 'Turbo Red', col: '#ef4444', stickers: ['#ef4444', '#fca5a5', '#f97316', '#fde047'], hp: 135, windup: 0.56, atkGap: 1.22, dmg: 15 },
            { name: 'Iron Gold', col: '#eab308', stickers: ['#facc15', '#fef08a', '#b45309', '#f59e0b'], hp: 170, windup: 0.50, atkGap: 1.15, dmg: 18 },
            { name: 'Phantom Violet', col: '#a855f7', stickers: ['#a855f7', '#e879f9', '#6366f1', '#f472b6'], hp: 205, windup: 0.44, atkGap: 1.0, dmg: 20 },
            { name: '👑 King Rubik', col: '#ec4899', stickers: ['#ef4444', '#facc15', '#22c55e', '#3b82f6'], hp: 250, windup: 0.39, atkGap: 0.9, dmg: 24 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let champIdx = 0, tier = 1, kos = 0;
        let myHp = 100, myMaxHp = 100, stars = 1;
        let opp = null;
        let player = { dodge: 0, dodgeT: 0, block: false, punchSide: 1, punchT: 0, superT: 0, hurtT: 0, combo: 0 };
        let shake = 0, hitStop = 0, flash = 0;
        let particles = [], popups = [];
        let ptrStart = null;
        let onlineRole = 'none', onlineRoster = [], onlineWinner = 0;
        let oppGuard = false, oppSuperCd = 0;
        let guestCmdSeq = 0, hostLastCmdSeq = 0, guestCmdType = '', guestGuardHeld = false;

        function loadChampion(idx) {
            const base = CHAMPIONS[idx % CHAMPIONS.length];
            const scale = 1 + (tier - 1) * 0.25;
            opp = {
                ...base,
                hp: Math.round(base.hp * scale),
                maxHp: Math.round(base.hp * scale),
                windup: Math.max(0.28, base.windup * (1 - (tier - 1) * 0.08)),
                atkGap: Math.max(0.65, base.atkGap * (1 - (tier - 1) * 0.07)),
                dmg: Math.round(base.dmg * scale),
                state: 'idle', // 'idle' | 'telegraph' | 'strike' | 'stagger' | 'ko'
                stateT: 1.0,
                atkType: 'left', // 'left' | 'right' | 'super'
                hurtT: 0,
                bob: 0,
                koY: 0,
                koRot: 0
            };
            myHp = Math.min(myMaxHp, myHp + 35);
            updateHud(`🥊 Bout ${kos + 1}: vs ${opp.name}! A/D Dodge • S Block • Space/Tap Jab • W/SwipeUp Star Uppercut!`);
        }

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', opp ? `${opp.name} (${kos} KO)` : 'Ready');
            setElText(ID + '-stat3', `${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)} • HP ${Math.max(0, Math.round(myHp))}`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function doDodge(dir) {
            if (!active || paused || !opp || opp.state === 'ko') return;
            if (player.dodgeT > 0.14) return;
            player.block = false;
            player.dodge = dir;
            player.dodgeT = 0.38;
            playSweep(340, 220, 0.09, 'sine', 0.08);
        }

        function doPunch(isSuper = false) {
            if (!active || paused || !opp || opp.state === 'ko') return;
            if (isSuper && stars <= 0) isSuper = false;
            if (player.punchT > 0.08 || player.superT > 0.1) return;
            player.block = false;

            if (isSuper) {
                stars--;
                player.superT = 0.42;
                playSweep(180, 760, 0.22, 'sawtooth', 0.16);
                const dmg = opp.state === 'stagger' ? 58 : 44;
                applyHitToOpp(dmg, true);
                return;
            }

            player.punchSide *= -1;
            player.punchT = 0.22;
            if (opp.state === 'stagger') {
                player.combo++;
                applyHitToOpp(16 + Math.min(12, player.combo * 2), false);
            } else if (opp.state === 'telegraph' && opp.stateT < 0.2) {
                // Risky interrupt counter!
                stars = Math.min(3, stars + 1);
                opp.state = 'stagger';
                opp.stateT = 1.45;
                popups.push({ x: W / 2, y: 155, text: '⚡ COUNTER INTERRUPT! +⭐', color: '#fde047', size: 22, life: 0.9, maxLife: 0.9 });
                applyHitToOpp(22, false);
            } else if (opp.state === 'idle') {
                // Guarded glancing blow unless champ is slow (or online friend holds guard!)
                const open = onlineRole !== 'none' ? !oppGuard : (Math.random() < 0.55);
                if (open) {
                    applyHitToOpp(10, false);
                } else {
                    playTone(170, 0.06, 'triangle', 0.09);
                    burstParticles(particles, W / 2 + player.punchSide * 24, 210, '#94a3b8', 6, 120, 0.3);
                    popups.push({ x: W / 2, y: 185, text: 'GUARDED — DODGE FIRST!', color: '#cbd5e1', size: 14, life: 0.55, maxLife: 0.55 });
                }
            }
        }

        function applyHitToOpp(dmg, isSuper) {
            opp.hp = Math.max(0, opp.hp - dmg);
            opp.hurtT = 0.22;
            hitStop = isSuper ? 0.075 : 0.025;
            shake = isSuper ? 14 : 6;
            const pts = dmg * (isSuper ? 12 : 8);
            score += pts;
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            playTone(isSuper ? 140 : 210, isSuper ? 0.18 : 0.09, 'square', 0.14);
            burstParticles(particles, W / 2 + rand(-25, 25), 200, isSuper ? '#fde047' : '#38bdf8', isSuper ? 30 : 12, isSuper ? 330 : 190, 0.55);
            popups.push({
                x: W / 2 + rand(-30, 30), y: 175,
                text: isSuper ? `⭐ SUPER KO UPPERCUT! -${dmg}` : `POW! -${dmg}`,
                color: isSuper ? '#fde047' : '#4ade80',
                size: isSuper ? 24 : 18, life: 0.75, maxLife: 0.75
            });

            if (opp.hp <= 0) {
                opp.state = 'ko';
                opp.stateT = 2.0;
                kos++;
                if (onlineRole === 'host') {
                    active = false;
                    if (raf) cancelAnimationFrame(raf);
                    onlineWinner = 1;
                    safeCoins(20, '🥊 Online 2P Punch-Out Win!', ID, false);
                    safeConfetti(28); safeSfx('fanfare');
                    const hName = (onlineRoster[0] && onlineRoster[0].name) || 'Host';
                    updateHud(`💥 K.O.! ${hName} won the 2P Boxing Bout!`);
                    draw(`👑 ${hName} WINS BY K.O.!`, '+20 Coins! Press 🔄 Rematch in the live bar!', '#fde047');
                    return;
                }
                const koBonus = 400 + champIdx * 150 + tier * 100;
                score += koBonus;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeCoins(8 + champIdx * 3, `🥊 K.O. vs ${opp.name}!`, ID, true);
                safeConfetti(28);
                safeSfx('fanfare');
                popups.push({ x: W / 2, y: 130, text: `💥 KNOCKOUT! +${koBonus}`, color: '#fde047', size: 30, life: 1.5, maxLife: 1.5 });
                updateHud(`💥 K.O.! ${opp.name} is DOWN! +${koBonus} pts!`);
            } else {
                updateHud();
            }
        }

        function resolveOppStrike() {
            const type = opp.atkType;
            let dodged = false;
            if (type === 'left' && player.dodge === 1 && player.dodgeT > 0) dodged = true;
            else if (type === 'right' && player.dodge === -1 && player.dodgeT > 0) dodged = true;
            else if (type === 'super' && player.dodge !== 0 && player.dodgeT > 0) dodged = true;

            if (dodged) {
                stars = Math.min(3, stars + 1);
                opp.state = 'stagger';
                opp.stateT = 1.65;
                player.combo = 0;
                score += 120;
                playTone(720, 0.12, 'triangle', 0.14);
                popups.push({ x: W / 2, y: 160, text: '⚡ PERFECT DODGE! +⭐ COUNTER!', color: '#fde047', size: 22, life: 1.0, maxLife: 1.0 });
                updateHud('⚡ STAGGERED! Unleash Jabs or ⭐ Star Uppercut (W / Swipe Up)!');
                return;
            }

            if (player.block && type !== 'super') {
                const dmg = Math.max(2, Math.round(opp.dmg * 0.22));
                myHp -= dmg;
                shake = 5;
                playTone(160, 0.08, 'triangle', 0.12);
                popups.push({ x: W / 2, y: 315, text: `🛡️ BLOCKED (-${dmg})`, color: '#38bdf8', size: 18, life: 0.7, maxLife: 0.7 });
            } else {
                myHp -= opp.dmg;
                player.hurtT = 0.35;
                shake = 13;
                flash = 0.35;
                player.combo = 0;
                playSweep(180, 65, 0.24, 'sawtooth', 0.16);
                burstParticles(particles, W / 2, 340, '#ef4444', 18, 220, 0.5);
                popups.push({ x: W / 2, y: 300, text: type === 'super' ? `💥 UNBLOCKABLE! -${opp.dmg}` : `HIT! -${opp.dmg}`, color: '#f87171', size: 22, life: 0.85, maxLife: 0.85 });
            }
            updateHud();

            if (myHp <= 0) {
                active = false;
                if (onlineRole === 'host') {
                    onlineWinner = 2;
                    safeSfx('gameover');
                    updateHud(`💥 K.O.! ${opp.name} won the 2P Boxing Bout!`);
                    draw(`🏆 ${opp.name} WINS BY K.O.!`, 'Press 🔄 Rematch in the live bar!', '#ef4444');
                    return;
                }
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                const coins = Math.min(40, Math.floor(score / 300));
                if (coins > 0) safeCoins(coins, `🥊 Cube Punch-Out (${kos} KOs)`, ID, true);
                safeSfx('gameover');
                updateHud(`🥊 Down for the count! ${kos} KOs • Score ${score}`);
                draw('🥊 T.K.O.!', `Score: ${score} • ${kos} Knockouts • Tap to Rematch!`, '#ef4444');
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; champIdx = 0; tier = 1; kos = 0; onlineWinner = 0; oppGuard = false; oppSuperCd = 0;
            myHp = myMaxHp; stars = 1;
            player = { dodge: 0, dodgeT: 0, block: false, punchSide: 1, punchT: 0, superT: 0, hurtT: 0, combo: 0 };
            shake = 0; hitStop = 0; flash = 0;
            particles = []; popups = [];
            syncPauseBtn(ID, false);
            loadChampion(0);
            if (onlineRole !== 'none') {
                const gName = (onlineRoster[1] && onlineRoster[1].name) ? String(onlineRoster[1].name).slice(0, 12) : 'FRIEND';
                opp.name = gName; opp.hp = 140; opp.maxHp = 140; opp.windup = 0.56; opp.dmg = 16; opp.state = 'idle'; opp.stateT = 0.2;
                myHp = 100; myMaxHp = 100;
                updateHud(onlineRole === 'host'
                    ? `🌐 2P BOXING vs ${gName}! A/D Dodge • S Block • Space Jab • W ⭐ Super!`
                    : `🌐 2P BOXING (YOU ARE ${gName}!) A Left Hook • D Right Cross • W ⚡ Super • S 🛡️ Guard!`);
            }
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            syncPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ BOUT PAUSED', 'Press P or Resume to keep fighting!', '#38bdf8');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (onlineRole === 'guest') {
                if (opp) opp.bob += dt * 4.5;
                if (shake > 0) shake = Math.max(0, shake - dt * 32);
                if (flash > 0) flash = Math.max(0, flash - dt * 1.4);
                return;
            }
            if (hitStop > 0) { hitStop = Math.max(0, hitStop - dt); return; }
            if (shake > 0) shake = Math.max(0, shake - dt * 32);
            if (flash > 0) flash = Math.max(0, flash - dt * 1.4);
            if (oppSuperCd > 0) oppSuperCd = Math.max(0, oppSuperCd - dt);
            if (player.dodgeT > 0) {
                player.dodgeT = Math.max(0, player.dodgeT - dt);
                if (player.dodgeT === 0) player.dodge = 0;
            }
            if (player.punchT > 0) player.punchT = Math.max(0, player.punchT - dt);
            if (player.superT > 0) player.superT = Math.max(0, player.superT - dt);
            if (player.hurtT > 0) player.hurtT = Math.max(0, player.hurtT - dt);

            if (!opp) return;
            opp.bob += dt * 4.5;
            if (opp.hurtT > 0) opp.hurtT = Math.max(0, opp.hurtT - dt);
            opp.stateT -= dt;

            if (opp.state === 'idle' && opp.stateT <= 0 && onlineRole === 'none') {
                const r = Math.random();
                opp.atkType = r < 0.38 ? 'left' : (r < 0.76 ? 'right' : 'super');
                opp.state = 'telegraph';
                opp.stateT = opp.atkType === 'super' ? opp.windup * 1.25 : opp.windup;
                playTone(opp.atkType === 'super' ? 620 : 420, 0.1, 'sine', 0.11);
            } else if (opp.state === 'telegraph' && opp.stateT <= 0) {
                opp.state = 'strike';
                opp.stateT = 0.24;
                resolveOppStrike();
            } else if (opp.state === 'strike' && opp.stateT <= 0) {
                if (opp.state === 'strike') {
                    opp.state = 'idle';
                    opp.stateT = onlineRole === 'host' ? 0.35 : (opp.atkGap * rand(0.75, 1.15));
                }
            } else if (opp.state === 'stagger' && opp.stateT <= 0) {
                opp.state = 'idle';
                opp.stateT = onlineRole === 'host' ? 0.25 : (opp.atkGap * 0.75);
            } else if (opp.state === 'ko' && onlineRole === 'none') {
                opp.koY += dt * 180;
                opp.koRot += dt * 4.8;
                if (opp.stateT <= 0) {
                    champIdx++;
                    if (champIdx >= CHAMPIONS.length) { champIdx = 0; tier++; }
                    loadChampion(champIdx);
                }
            }
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));

            // Arena background + overhead spotlight
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#090d1f');
            bg.addColorStop(0.55, '#1e1b4b');
            bg.addColorStop(1, '#0f172a');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, W, H);

            // Spotlight cone
            const spot = ctx.createRadialGradient(W / 2, 160, 20, W / 2, 220, 320);
            spot.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
            spot.addColorStop(1, 'rgba(56, 189, 248, 0)');
            ctx.fillStyle = spot;
            ctx.fillRect(0, 0, W, H);

            // Ring ropes & posts
            const ropeYs = [132, 178, 224];
            const ropeCols = ['#ef4444', '#f8fafc', '#3b82f6'];
            for (let i = 0; i < 3; i++) {
                ctx.strokeStyle = ropeCols[i];
                ctx.lineWidth = 6;
                ctx.beginPath();
                ctx.moveTo(42, ropeYs[i]);
                ctx.lineTo(W - 42, ropeYs[i]);
                ctx.stroke();
            }
            ctx.fillStyle = '#334155';
            ctx.fillRect(30, 112, 18, 160);
            ctx.fillRect(W - 48, 112, 18, 160);

            // Ring canvas mat
            const mat = ctx.createLinearGradient(0, 255, 0, H);
            mat.addColorStop(0, '#1d4ed8');
            mat.addColorStop(0.35, '#1e40af');
            mat.addColorStop(1, '#1e293b');
            ctx.fillStyle = mat;
            ctx.beginPath();
            ctx.moveTo(42, 258);
            ctx.lineTo(W - 42, 258);
            ctx.lineTo(W, H);
            ctx.lineTo(0, H);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(W / 2, 345, 220, 48, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Draw Champion Opponent
            if (opp) {
                let ox = W / 2 + Math.sin(opp.bob) * 16;
                let oy = 218 + Math.abs(Math.cos(opp.bob)) * 8;
                let orot = Math.sin(opp.bob) * 0.04;
                if (opp.hurtT > 0) { ox += rand(-8, 8); oy -= 8; orot += 0.14; }
                if (opp.state === 'stagger') { orot = Math.sin(performance.now() * 0.025) * 0.2; }
                if (opp.state === 'telegraph') {
                    if (opp.atkType === 'left') ox -= 38;
                    else if (opp.atkType === 'right') ox += 38;
                    else oy += 26;
                }
                if (opp.state === 'ko') { oy += opp.koY; orot = opp.koRot; }

                // Shadow
                ctx.fillStyle = 'rgba(0,0,0,0.38)';
                ctx.beginPath();
                ctx.ellipse(ox, 294, 62, 16, 0, 0, Math.PI * 2);
                ctx.fill();

                // Opponent body
                drawMiniCubie(ctx, ox, oy, 108, {
                    body: opp.hurtT > 0 ? '#ffffff' : '#0f172a',
                    stickers: opp.stickers,
                    rot: orot,
                    stroke: opp.state === 'telegraph' && opp.atkType === 'super' ? '#fde047' : opp.col
                });

                // Opponent Gloves
                let lgx = ox - 68, lgy = oy + 16;
                let rgx = ox + 68, rgy = oy + 16;
                let lgr = 26, rgr = 26;
                if (opp.state === 'telegraph') {
                    if (opp.atkType === 'left') { lgx -= 48; lgy -= 14; lgr = 32; }
                    if (opp.atkType === 'right') { rgx += 48; rgy -= 14; rgr = 32; }
                    if (opp.atkType === 'super') { rgx += 12; rgy += 42; rgr = 34; }
                } else if (opp.state === 'strike') {
                    if (opp.atkType === 'left') { lgx = W / 2 - 42; lgy = 315; lgr = 44; }
                    if (opp.atkType === 'right') { rgx = W / 2 + 42; rgy = 315; rgr = 44; }
                    if (opp.atkType === 'super') { rgx = W / 2; rgy = 290; rgr = 50; }
                } else if (opp.state === 'stagger') {
                    lgx -= 22; lgy += 38; rgx += 22; rgy += 38;
                }

                for (const [gx, gy, gr, glow] of [
                    [lgx, lgy, lgr, opp.state === 'telegraph' && opp.atkType === 'left'],
                    [rgx, rgy, rgr, opp.state === 'telegraph' && (opp.atkType === 'right' || opp.atkType === 'super')]
                ]) {
                    ctx.fillStyle = glow ? '#fde047' : '#dc2626';
                    ctx.strokeStyle = '#7f1d1d';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }

                // Stagger stars
                if (opp.state === 'stagger') {
                    const st = performance.now() * 0.008;
                    ctx.fillStyle = '#fde047';
                    ctx.font = '900 20px sans-serif';
                    ctx.textAlign = 'center';
                    for (let i = 0; i < 3; i++) {
                        const a = st + (i * Math.PI * 2) / 3;
                        ctx.fillText('★', ox + Math.cos(a) * 52, oy - 68 + Math.sin(a) * 12);
                    }
                }

                // Clear Telegraph Indicator Banner
                if (opp.state === 'telegraph') {
                    const txt = opp.atkType === 'left'
                        ? '⬅ LEFT HOOK! DODGE RIGHT (D) ➡'
                        : opp.atkType === 'right'
                            ? '⬅ DODGE LEFT (A) — RIGHT CROSS! ➡'
                            : '⚡ SUPER UPPERCUT! DODGE A or D!';
                    rrect(ctx, W / 2 - 210, 86, 420, 34, 10);
                    ctx.fillStyle = opp.atkType === 'super' ? 'rgba(234, 179, 8, 0.92)' : 'rgba(239, 68, 68, 0.9)';
                    ctx.fill();
                    ctx.fillStyle = opp.atkType === 'super' ? '#0f172a' : '#ffffff';
                    ctx.font = '900 15px DynaPuff, Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(txt, W / 2, 108);
                }
            }

            // Foreground Translucent Player Boxer
            const px = W / 2 + player.dodge * 112;
            const py = 382 + (player.block ? 10 : 0) - (player.superT > 0 ? 34 : 0);
            ctx.save();
            ctx.globalAlpha = player.hurtT > 0 ? 0.55 : 0.9;
            drawMiniCubie(ctx, px, py, 76, {
                useSkin: true,
                body: '#0e7490',
                stickers: ['#22d3ee', '#38bdf8', '#fde047', '#4ade80'],
                rot: player.dodge * 0.22,
                face: false,
                stroke: '#a5f3fc'
            });
            // Player gloves
            let plx = px - 58, ply = py - 24;
            let prx = px + 58, pry = py - 24;
            if (player.block) { plx = px - 22; ply = py - 46; prx = px + 22; pry = py - 46; }
            if (player.punchT > 0) {
                if (player.punchSide < 0) { plx = W / 2 - 14; ply = 228; }
                else { prx = W / 2 + 14; pry = 228; }
            }
            if (player.superT > 0) {
                prx = W / 2; pry = 185;
            }
            for (const [gx, gy, isSup] of [[plx, ply, false], [prx, pry, player.superT > 0]]) {
                ctx.fillStyle = isSup ? '#fde047' : '#22c55e';
                ctx.strokeStyle = isSup ? '#f97316' : '#14532d';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(gx, gy, isSup ? 34 : 24, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();

            // Top HP Bars HUD
            const drawBar = (x, y, w, pct, col, label) => {
                rrect(ctx, x, y, w, 22, 8);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
                ctx.fill();
                rrect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * clamp(pct, 0, 1)), 18, 6);
                ctx.fillStyle = col;
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,255,255,0.35)';
                ctx.lineWidth = 2;
                rrect(ctx, x, y, w, 22, 8);
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.font = '800 12px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(label, x + w / 2, y + 15);
            };
            const hLbl = onlineRole === 'guest' ? ((onlineRoster[0] && onlineRoster[0].name) || 'HOST') : 'YOU';
            drawBar(22, 18, 250, myHp / myMaxHp, '#22c55e', `${hLbl} • ${Math.max(0, Math.round(myHp))} HP`);
            if (opp) {
                const oLbl = onlineRole === 'guest' ? `YOU (${opp.name})` : opp.name;
                drawBar(W - 272, 18, 250, opp.hp / opp.maxHp, opp.col, `${oLbl} • ${opp.hp} HP`);
            }

            // Star Punch indicator pill in center top
            rrect(ctx, W / 2 - 64, 14, 128, 30, 15);
            ctx.fillStyle = stars > 0 ? 'rgba(250, 204, 21, 0.25)' : 'rgba(15, 23, 42, 0.78)';
            ctx.fill();
            ctx.strokeStyle = stars > 0 ? '#fde047' : '#475569';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#fde047';
            ctx.font = '900 14px Outfit, sans-serif';
            ctx.fillText(`${'★'.repeat(stars)}${'☆'.repeat(3 - stars)} SUPER`, W / 2, 34);

            // Subtle touch hint strips along bottom
            ctx.fillStyle = 'rgba(255,255,255,0.65)';
            ctx.font = '700 11px Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(onlineRole === 'guest'
                ? '🥊 YOU ARE THE CHAMPION!  A/Tap-Left: LEFT HOOK  •  D/Tap-Right: RIGHT CROSS  •  W/Top: ⚡ SUPER  •  S: 🛡️ GUARD'
                : '⬅ SWIPE/A: DODGE   •   TAP/SPACE: JAB   •   SWIPE UP/W: ⭐ SUPER   •   S: BLOCK   •   SWIPE/D: DODGE ➡', W / 2, H - 12);

            if (flash > 0) {
                ctx.fillStyle = `rgba(239, 68, 68, ${flash * 0.6})`;
                ctx.fillRect(0, 0, W, H);
            }

            updateAndDrawParticles(ctx, particles, 1 / 60, 260);
            updateAndDrawPopups(ctx, popups, 1 / 60);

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
            opp = { ...CHAMPIONS[0], maxHp: 100, state: 'idle', bob: 0, hurtT: 0, koY: 0, koRot: 0 };
            updateHud('🥊 Face 5 Champion Cube Boxers! Dodge telegraphed hooks & unleash ⭐ Star Uppercuts!');
            draw('🥊 CUBE PUNCH-OUT', 'A/D or Swipe to Dodge • S Block • Tap/Space Jab • W/Swipe Up ⭐ Super!', '#ef4444');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { if (onlineRole === 'none') start(); return; }
            if (paused) { togglePause(); return; }
            ptrStart = getCanvasPoint(canvas, e);
        });
        canvas.addEventListener('pointerup', (e) => {
            if (!active || paused || !ptrStart) return;
            const end = getCanvasPoint(canvas, e);
            const dx = end.x - ptrStart.x, dy = end.y - ptrStart.y;
            const dist = Math.hypot(dx, dy);
            ptrStart = null;
            if (onlineRole === 'guest') {
                if (end.y < 140) { guestCmdType = 'super'; guestCmdSeq++; }
                else if (end.x < W * 0.4) { guestCmdType = 'left'; guestCmdSeq++; }
                else if (end.x > W * 0.6) { guestCmdType = 'right'; guestCmdSeq++; }
                else { guestGuardHeld = true; setTimeout(() => { guestGuardHeld = false; }, 550); }
                return;
            }
            if (dist > 28) {
                if (Math.abs(dx) > Math.abs(dy)) doDodge(dx > 0 ? 1 : -1);
                else if (dy < 0) doPunch(true);
                else { player.block = true; setTimeout(() => { player.block = false; }, 450); }
            } else {
                // Tap zones: star banner = super, far edges = dodge, center = jab
                if (end.y < 60 && Math.abs(end.x - W / 2) < 90 && stars > 0) doPunch(true);
                else if (end.x < 145) doDodge(-1);
                else if (end.x > W - 145) doDodge(1);
                else doPunch(false);
            }
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (!active && e.key === ' ' && onlineRole === 'none') { start(); return; }
            if (!active || paused) return;
            const k = e.key.toLowerCase();
            if (onlineRole === 'guest') {
                if (k === 'a' || e.key === 'ArrowLeft') { guestCmdType = 'left'; guestCmdSeq++; }
                else if (k === 'd' || e.key === 'ArrowRight') { guestCmdType = 'right'; guestCmdSeq++; }
                else if (k === 'w' || e.key === 'ArrowUp' || e.key === ' ') { guestCmdType = 'super'; guestCmdSeq++; }
                else if (k === 's' || e.key === 'ArrowDown') { guestGuardHeld = true; }
                return;
            }
            if (k === 'a' || e.key === 'ArrowLeft') doDodge(-1);
            else if (k === 'd' || e.key === 'ArrowRight') doDodge(1);
            else if (k === 's' || e.key === 'ArrowDown') player.block = true;
            else if (k === 'w' || e.key === 'ArrowUp' || k === 'e') doPunch(stars > 0);
            else if (e.key === ' ') doPunch(false);
        });
        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === 's' || e.key === 'ArrowDown') { player.block = false; guestGuardHeld = false; }
        });

        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                allowMultiCount: false,
                allowLocal2P: false,
                soloLabel: '🤖 Solo vs Champions',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role === 'host' ? 'host' : 'guest';
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    guestCmdSeq = 0; hostLastCmdSeq = 0; guestCmdType = ''; guestGuardHeld = false;
                    start();
                },
                onStopMatch() { onlineRole = 'none'; onlineRoster = []; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onSolo() { onlineRole = 'none'; onlineRoster = []; start(); },
                packHostState() {
                    return {
                        mh: Math.round(myHp), st: stars,
                        p: [player.dodge, Number(player.dodgeT.toFixed(2)), player.block ? 1 : 0, player.punchSide, Number(player.punchT.toFixed(2)), Number(player.superT.toFixed(2)), Number(player.hurtT.toFixed(2))],
                        o: opp ? [opp.hp, opp.maxHp, opp.state, opp.atkType, Number(opp.hurtT.toFixed(2)), opp.name, oppGuard ? 1 : 0] : null,
                        over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(s) {
                    if (!s || onlineRole !== 'guest') return;
                    if (typeof s.mh === 'number') myHp = s.mh;
                    if (typeof s.st === 'number') stars = s.st;
                    if (Array.isArray(s.p)) {
                        player.dodge = s.p[0]; player.dodgeT = s.p[1]; player.block = s.p[2] !== 0;
                        player.punchSide = s.p[3]; player.punchT = s.p[4]; player.superT = s.p[5]; player.hurtT = s.p[6];
                    }
                    if (Array.isArray(s.o) && opp) {
                        opp.hp = s.o[0]; opp.maxHp = s.o[1]; opp.state = s.o[2]; opp.atkType = s.o[3]; opp.hurtT = s.o[4];
                        if (s.o[5]) opp.name = s.o[5];
                        oppGuard = s.o[6] !== 0;
                    }
                    updateHud();
                    if (s.over && active) {
                        active = false; if (raf) cancelAnimationFrame(raf);
                        const iWon = s.win === 2;
                        if (iWon) { safeCoins(20, '🥊 Online 2P Punch-Out Win!', ID, false); safeConfetti(28); safeSfx('fanfare'); }
                        else safeSfx('gameover');
                        const hName = (onlineRoster[0] && onlineRoster[0].name) || 'HOST';
                        draw(iWon ? '👑 YOU WON BY K.O.!' : `🏆 ${hName} WINS BY K.O.!`, 'Press 🔄 Rematch in the live bar!', iWon ? '#fde047' : '#ef4444');
                    }
                },
                packGuestInput() { return { seq: guestCmdSeq, type: guestCmdType, g: guestGuardHeld ? 1 : 0 }; },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host' || !opp || !active) return;
                    oppGuard = inp.g !== 0;
                    if (inp.seq && inp.seq > hostLastCmdSeq) {
                        hostLastCmdSeq = inp.seq;
                        if (opp.state === 'idle' && opp.stateT <= 0.15) {
                            const tp = (inp.type === 'super' && oppSuperCd <= 0) ? 'super' : (inp.type === 'right' ? 'right' : 'left');
                            if (tp === 'super') oppSuperCd = 2.6;
                            opp.atkType = tp;
                            opp.state = 'telegraph';
                            opp.stateT = tp === 'super' ? 0.72 : 0.56;
                            playTone(tp === 'super' ? 620 : 420, 0.1, 'sine', 0.11);
                        }
                    }
                }
            });
        }

        bindPackButtons(ID, start, togglePause);
        global.startBoxingGame = start;
        global.togglePauseBoxing = togglePause;
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 3: 🛹 NEON SKATE PARK (skate)
    // Side-scrolling sunset skate park! Ollies, Kickflips, 360° Heelflips & Rail Grinds!
    // =========================================================================
    (function initSkateGame() {
        const ID = 'skate';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_skate_best';
        const GROUND_Y = 390;
        const TRICKS = [
            { name: 'KICKFLIP', pts: 120, col: '#38bdf8' },
            { name: '360° HEELFLIP', pts: 200, col: '#f472b6' },
            { name: 'IMPOSSIBLE', pts: 280, col: '#a855f7' },
            { name: 'CUBIE CHRIST AIR', pts: 380, col: '#fde047' }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let lives = 3, speed = 320, dist = 0, scrollX = 0;
        let skater = null;
        let obstacles = [], rails = [], ramps = [], stars = [];
        let particles = [], popups = [];
        let shake = 0, nextSpawn = 0;

        function resetSkater() {
            skater = {
                x: 155, y: GROUND_Y, vy: 0,
                grounded: true, grinding: false, grindRail: null,
                spinRem: 0, rot: 0,
                trickPts: 0, trickMult: 0, trickName: '',
                invuln: 0, crouch: 0
            };
        }

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', skater && skater.trickMult > 0 ? `x${skater.trickMult} (${Math.round(skater.trickPts)})` : `${Math.floor(dist)}m`);
            setElText(ID + '-stat3', `${'❤️'.repeat(Math.max(0, lives))}`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function spawnFeature() {
            const x = W + 110;
            const r = Math.random();
            if (r < 0.36) {
                // Neon Grind Rail
                const w = rand(180, 290);
                const y = GROUND_Y - rand(64, 96);
                rails.push({ x, y, w });
                for (let i = 0; i < 3; i++) stars.push({ x: x + 40 + i * 65, y: y - 42, collected: false });
                nextSpawn = w + rand(150, 230);
            } else if (r < 0.66) {
                // Launch Quarter-Pipe / Kicker + high stars + optional rail follow-up
                const w = 96, h = 58;
                ramps.push({ x, y: GROUND_Y, w, h });
                for (let i = 0; i < 3; i++) stars.push({ x: x + 135 + i * 52, y: GROUND_Y - 175 - Math.sin(i * 1.1) * 45, collected: false });
                if (Math.random() < 0.55) {
                    obstacles.push({ x: x + 150, y: GROUND_Y, w: 36, h: 36, kind: 'cone' });
                }
                nextSpawn = rand(290, 380);
            } else {
                // Street Obstacle (Traffic Cone / Fire Hydrant / Barrier)
                const kind = Math.random() < 0.5 ? 'cone' : 'barrier';
                obstacles.push({ x, y: GROUND_Y, w: kind === 'barrier' ? 48 : 34, h: kind === 'barrier' ? 40 : 38, kind });
                stars.push({ x: x + 18, y: GROUND_Y - 110, collected: false });
                nextSpawn = rand(210, 310);
            }
        }

        function doJumpOrTrick() {
            if (!active || paused || !skater) return;
            if (skater.grounded || skater.grinding) {
                skater.vy = skater.grinding ? -580 : -560;
                skater.grounded = false;
                skater.grinding = false;
                skater.grindRail = null;
                playSweep(240, 520, 0.12, 'triangle', 0.12);
                burstParticles(particles, skater.x, skater.y + 8, '#38bdf8', 8, 130, 0.32);
            } else if (skater.spinRem < 0.4) {
                // Mid-air flip trick!
                const idx = Math.min(TRICKS.length - 1, skater.trickMult);
                const tr = TRICKS[idx];
                skater.spinRem += Math.PI * 2;
                skater.trickMult++;
                skater.trickPts += tr.pts;
                skater.trickName = tr.name;
                playTone(480 + skater.trickMult * 95, 0.1, 'triangle', 0.12);
                burstParticles(particles, skater.x, skater.y, tr.col, 10, 170, 0.35);
                popups.push({ x: skater.x + 15, y: skater.y - 36, text: `${tr.name}! x${skater.trickMult}`, color: tr.col, size: 17, life: 0.75, maxLife: 0.75 });
                updateHud();
            }
        }

        function triggerBail(msg) {
            if (skater.invuln > 0) return;
            lives--;
            skater.invuln = 1.6;
            skater.trickPts = 0;
            skater.trickMult = 0;
            skater.spinRem = 0;
            skater.rot = 0;
            skater.grinding = false;
            shake = 12;
            playSweep(260, 75, 0.28, 'sawtooth', 0.15);
            burstParticles(particles, skater.x, skater.y, '#ef4444', 20, 240, 0.6);
            popups.push({ x: skater.x + 10, y: skater.y - 40, text: msg, color: '#f87171', size: 22, life: 1.0, maxLife: 1.0 });
            updateHud(`💥 ${msg}! Land flat before touching down!`);
            if (lives <= 0) {
                active = false;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                const coins = Math.min(45, Math.floor(score / 320));
                if (coins > 0) safeCoins(coins, '🛹 Neon Skate Park Run', ID, true);
                safeSfx('gameover');
                draw('🛹 WIPEOUT!', `Score: ${score} • Distance: ${Math.floor(dist)}m • Tap to Shred Again!`, '#f472b6');
            }
        }

        function bankCombo() {
            if (skater.trickPts <= 0) return;
            const banked = Math.round(skater.trickPts * Math.max(1, skater.trickMult));
            score += banked;
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            if (skater.trickMult >= 3) safeCoins(3, '🛹 Mega Skate Combo!', ID, true);
            playTone(660, 0.1, 'triangle', 0.13);
            setTimeout(() => playTone(880, 0.14, 'triangle', 0.12), 65);
            burstParticles(particles, skater.x, GROUND_Y, '#fde047', 16, 200, 0.5);
            popups.push({ x: skater.x + 25, y: GROUND_Y - 52, text: `🔥 LANDED +${banked}!`, color: '#4ade80', size: 22, life: 1.0, maxLife: 1.0 });
            skater.trickPts = 0;
            skater.trickMult = 0;
            updateHud(`🔥 Clean Landing! Banked +${banked} pts!`);
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; lives = 3; speed = 330; dist = 0; scrollX = 0; shake = 0;
            obstacles = []; rails = []; ramps = []; stars = []; particles = []; popups = [];
            resetSkater();
            nextSpawn = 160;
            syncPauseBtn(ID, false);
            updateHud('🛹 Tap / Space to Ollie! Tap mid-air for Kickflips & 360° Heelflips — land flat!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            syncPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ SKATE PARK PAUSED', 'Press P or Resume to keep shredding!', '#f472b6');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (shake > 0) shake = Math.max(0, shake - dt * 28);
            if (skater.invuln > 0) skater.invuln = Math.max(0, skater.invuln - dt);

            speed = Math.min(540, 330 + dist * 0.18);
            const dx = speed * dt;
            scrollX += dx;
            dist += dx * 0.05;
            score += Math.floor(dx * 0.03);

            nextSpawn -= dx;
            if (nextSpawn <= 0) spawnFeature();

            // Move world items
            for (const r of rails) r.x -= dx;
            for (const rm of ramps) rm.x -= dx;
            for (const o of obstacles) o.x -= dx;
            for (const s of stars) s.x -= dx;

            rails = rails.filter(r => r.x + r.w > -60);
            ramps = ramps.filter(rm => rm.x + rm.w > -60);
            obstacles = obstacles.filter(o => o.x + o.w > -60);
            stars = stars.filter(s => !s.collected && s.x > -40);

            // Spin animation
            if (skater.spinRem > 0) {
                const spinStep = Math.min(skater.spinRem, dt * 15.5);
                skater.rot += spinStep;
                skater.spinRem -= spinStep;
                if (skater.spinRem <= 0.01) { skater.spinRem = 0; skater.rot = 0; }
            }

            // Ramp launch check
            for (const rm of ramps) {
                if (skater.x >= rm.x && skater.x <= rm.x + rm.w) {
                    const p = (skater.x - rm.x) / rm.w;
                    const ry = GROUND_Y - p * p * rm.h;
                    if (skater.y >= ry - 10 && skater.vy >= -80) {
                        skater.y = ry;
                        if (p > 0.78) {
                            skater.vy = -720;
                            skater.grounded = false;
                            skater.grinding = false;
                            skater.trickMult = Math.max(1, skater.trickMult);
                            skater.trickPts += 100;
                            playSweep(280, 680, 0.16, 'triangle', 0.13);
                            popups.push({ x: skater.x, y: skater.y - 35, text: '🚀 BIG AIR!', color: '#fde047', size: 18, life: 0.7, maxLife: 0.7 });
                        }
                    }
                }
            }

            // Physics vertical
            const prevY = skater.y;
            if (skater.grinding && skater.grindRail) {
                const gr = skater.grindRail;
                skater.y = gr.y - 18;
                skater.vy = 0;
                skater.trickPts += 190 * dt;
                if (Math.random() < 0.75) {
                    particles.push({
                        x: skater.x - 10, y: gr.y,
                        vx: -speed * 0.45 + rand(-40, 20), vy: rand(-90, -20),
                        color: '#fde047', size: 3, life: 0.25, maxLife: 0.25
                    });
                }
                if (skater.x > gr.x + gr.w) {
                    skater.grinding = false;
                    skater.grindRail = null;
                    skater.vy = -140;
                }
            } else if (!skater.grounded) {
                skater.vy += 1380 * dt;
                skater.y += skater.vy * dt;

                // Snap onto grind rail when descending
                if (skater.vy > 0) {
                    for (const r of rails) {
                        if (skater.x >= r.x - 12 && skater.x <= r.x + r.w + 8 &&
                            prevY <= r.y - 10 && skater.y >= r.y - 22) {
                            if (skater.spinRem > 1.1 && skater.spinRem < Math.PI * 2 - 1.1) {
                                triggerBail('RAIL BAIL!');
                            } else {
                                skater.y = r.y - 18;
                                skater.vy = 0;
                                skater.grinding = true;
                                skater.grindRail = r;
                                skater.spinRem = 0;
                                skater.rot = 0;
                                skater.trickMult++;
                                skater.trickPts += 140;
                                playTone(560, 0.08, 'sawtooth', 0.08);
                                popups.push({ x: skater.x, y: r.y - 46, text: `⚡ 50-50 GRIND! x${skater.trickMult}`, color: '#22d3ee', size: 17, life: 0.7, maxLife: 0.7 });
                            }
                            break;
                        }
                    }
                }

                // Touchdown on ground
                if (!skater.grinding && skater.y >= GROUND_Y) {
                    skater.y = GROUND_Y;
                    skater.vy = 0;
                    skater.grounded = true;
                    if (skater.spinRem > 1.05 && skater.spinRem < Math.PI * 2 - 1.05) {
                        triggerBail('BAD LANDING — BAIL!');
                    } else {
                        skater.spinRem = 0;
                        skater.rot = 0;
                        bankCombo();
                    }
                }
            }

            // Collect floating stars
            for (const s of stars) {
                if (!s.collected && Math.hypot(s.x - skater.x, s.y - (skater.y - 20)) < 36) {
                    s.collected = true;
                    score += 80;
                    skater.trickPts += 60;
                    playTone(840, 0.08, 'sine', 0.1);
                    burstParticles(particles, s.x, s.y, '#fde047', 8, 140, 0.35);
                }
            }

            // Obstacle collisions
            for (const o of obstacles) {
                if (skater.x + 18 > o.x && skater.x - 18 < o.x + o.w && skater.y > o.y - o.h + 6) {
                    triggerBail('SMASHED OBSTACLE!');
                    o.x = -200;
                }
            }

            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));

            // Synthwave sunset sky
            const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
            sky.addColorStop(0, '#1e1b4b');
            sky.addColorStop(0.45, '#7e22ce');
            sky.addColorStop(0.78, '#ec4899');
            sky.addColorStop(1, '#fb923c');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, GROUND_Y);

            // Retro sliced sunset sun
            const sunGrad = ctx.createLinearGradient(0, 85, 0, 255);
            sunGrad.addColorStop(0, '#fef08a');
            sunGrad.addColorStop(1, '#f43f5e');
            ctx.fillStyle = sunGrad;
            ctx.beginPath();
            ctx.arc(W * 0.66, 175, 84, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#c026d3';
            for (let sy = 185; sy < 260; sy += 13) {
                ctx.fillRect(W * 0.66 - 90, sy, 180, (sy - 175) * 0.07);
            }

            // Parallax skyline silhouettes
            ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
            const off1 = (scrollX * 0.16) % 140;
            for (let i = -1; i < 8; i++) {
                const bx = i * 140 - off1;
                const bh = 60 + ((i * 53) & 63);
                ctx.fillRect(bx, GROUND_Y - 38 - bh, 82, bh + 38);
                // Palm tree next to building
                const px = bx + 106;
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 6;
                ctx.beginPath();
                ctx.moveTo(px, GROUND_Y - 12);
                ctx.quadraticCurveTo(px - 8, GROUND_Y - 68, px + 4, GROUND_Y - 110);
                ctx.stroke();
                // the leaves grow out of the top of the trunk
                ctx.fillStyle = '#0f172a'; const tx = px + 4, ty = GROUND_Y - 110;
                for (const [dx, dy] of [[-44, 22], [-40, -4], [-22, -25], [6, -31], [30, -20], [44, 2], [40, 26]]) { const l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, up = dx < 0 ? 1 : -1; ctx.beginPath(); ctx.moveTo(tx - nx * 3, ty - ny * 3 + 2); ctx.quadraticCurveTo(tx + dx * 0.5 + nx * 11 * up, ty + dy * 0.5 + ny * 11 * up - 9, tx + dx, ty + dy + 8); ctx.quadraticCurveTo(tx + dx * 0.5 - nx * 3 * up, ty + dy * 0.5 - ny * 3 * up, tx + nx * 3, ty + ny * 3 + 2); ctx.closePath(); ctx.fill(); }
                ctx.beginPath(); ctx.arc(tx - 4, ty + 5, 4.5, 0, Math.PI * 2); ctx.arc(tx + 5, ty + 6, 4.5, 0, Math.PI * 2); ctx.fill();
            }

            // Concrete skate deck
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
            ctx.fillStyle = '#22d3ee';
            ctx.fillRect(0, GROUND_Y, W, 4);
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
            ctx.lineWidth = 2;
            const gOff = scrollX % 64;
            for (let gx = -gOff; gx < W + 64; gx += 64) {
                ctx.beginPath();
                ctx.moveTo(gx, GROUND_Y + 4);
                ctx.lineTo(gx - 42, H);
                ctx.stroke();
            }

            // Quarter-pipes / ramps
            for (const rm of ramps) {
                ctx.fillStyle = '#334155';
                ctx.beginPath();
                ctx.moveTo(rm.x, GROUND_Y);
                ctx.quadraticCurveTo(rm.x + rm.w * 0.65, GROUND_Y, rm.x + rm.w, GROUND_Y - rm.h);
                ctx.lineTo(rm.x + rm.w, GROUND_Y);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#f472b6';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.moveTo(rm.x, GROUND_Y);
                ctx.quadraticCurveTo(rm.x + rm.w * 0.65, GROUND_Y, rm.x + rm.w, GROUND_Y - rm.h);
                ctx.stroke();
            }

            // Grind rails
            for (const r of rails) {
                ctx.strokeStyle = '#64748b';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.moveTo(r.x + 14, r.y); ctx.lineTo(r.x + 14, GROUND_Y);
                ctx.moveTo(r.x + r.w - 14, r.y); ctx.lineTo(r.x + r.w - 14, GROUND_Y);
                ctx.stroke();
                ctx.strokeStyle = '#22d3ee';
                ctx.lineWidth = 7;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(r.x, r.y); ctx.lineTo(r.x + r.w, r.y);
                ctx.stroke();
            }

            // Obstacles
            for (const o of obstacles) {
                if (o.kind === 'cone') {
                    ctx.fillStyle = '#f97316';
                    ctx.beginPath();
                    ctx.moveTo(o.x + o.w / 2, o.y - o.h);
                    ctx.lineTo(o.x + o.w, o.y);
                    ctx.lineTo(o.x, o.y);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(o.x + 9, o.y - 18, o.w - 18, 6);
                } else {
                    rrect(ctx, o.x, o.y - o.h, o.w, o.h, 6);
                    ctx.fillStyle = '#ef4444';
                    ctx.fill();
                    ctx.fillStyle = '#fde047';
                    ctx.fillRect(o.x + 4, o.y - o.h + 8, o.w - 8, 8);
                    ctx.fillRect(o.x + 4, o.y - o.h + 24, o.w - 8, 8);
                }
            }

            // Floating Stars
            for (const s of stars) {
                const bob = Math.sin(performance.now() * 0.008 + s.x * 0.05) * 5;
                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                ctx.arc(s.x, s.y + bob, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(s.x - 2, s.y + bob - 2, 3, 0, Math.PI * 2);
                ctx.fill();
            }

            // Skater & Skateboard
            if (skater) {
                // Ground shadow
                const hAbove = Math.max(0, GROUND_Y - skater.y);
                ctx.fillStyle = 'rgba(0,0,0,0.35)';
                ctx.beginPath();
                ctx.ellipse(skater.x, GROUND_Y + 4, Math.max(12, 28 - hAbove * 0.07), 6, 0, 0, Math.PI * 2);
                ctx.fill();

                ctx.save();
                ctx.translate(skater.x, skater.y - 18);
                if (skater.invuln > 0 && Math.floor(skater.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.45;
                ctx.rotate(skater.rot);

                // Neon Skateboard
if (!(global.CubeProps?.ready() && (global.CubeProps.bar(ctx, -27, 10, 54, 7, '#c8323f'), global.CubeProps.draw(ctx, 'marble', -15, 20, 11, { colors: ['#f4ead2'] }), global.CubeProps.draw(ctx, 'marble', 15, 20, 11, { colors: ['#f4ead2'] })))) {
                rrect(ctx, -26, 10, 52, 8, 4);
                ctx.fillStyle = '#f43f5e';
                ctx.fill();
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = '#22d3ee';
                ctx.beginPath();
                ctx.arc(-15, 20, 4.5, 0, Math.PI * 2);
                ctx.arc(15, 20, 4.5, 0, Math.PI * 2);
                ctx.fill();
}

                // Cubie Skater
                drawMiniCubie(ctx, 0, -8, 36, {
                    useSkin: true,
                    body: '#0f172a',
                    stickers: ['#22d3ee', '#f472b6', '#fde047', '#4ade80'],
                    lookX: 2.5
                });
                ctx.restore();

                // Pending Combo Pill
                if (skater.trickMult > 0) {
                    rrect(ctx, W / 2 - 125, 18, 250, 40, 20);
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
                    ctx.fill();
                    ctx.strokeStyle = '#fde047';
                    ctx.lineWidth = 2.5;
                    ctx.stroke();
                    ctx.textAlign = 'center';
                    ctx.fillStyle = '#fde047';
                    ctx.font = '900 16px DynaPuff, Outfit, sans-serif';
                    ctx.fillText(`🔥 ${Math.round(skater.trickPts)} × ${skater.trickMult} COMBO!`, W / 2, 43);
                }
            }

            updateAndDrawParticles(ctx, particles, 1 / 60, 420);
            updateAndDrawPopups(ctx, popups, 1 / 60);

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
            resetSkater();
            rails = [{ x: 410, y: GROUND_Y - 76, w: 220 }];
            ramps = [{ x: 240, y: GROUND_Y, w: 96, h: 56 }];
            obstacles = []; stars = []; particles = []; popups = [];
            updateHud('🛹 Tap / Space to Ollie onto rails & quarter-pipes • Tap mid-air for Kickflips!');
            draw('🛹 NEON SKATE PARK', 'Space/Tap to Ollie • Tap mid-air for Kickflips & Grinds • Land flat!', '#22d3ee');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            doJumpOrTrick();
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                e.preventDefault();
                if (!active) start();
                else if (!paused) doJumpOrTrick();
            }
        });

        bindPackButtons(ID, start, togglePause);
        global.startSkateGame = start;
        global.togglePauseSkate = togglePause;
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 4: ⛷️ AVALANCHE SKI RUSH (ski)
    // High-speed downhill slalom! Flag gates, jump ramps & a roaring Avalanche!
    // =========================================================================
    (function initSkiGame() {
        const ID = 'ski';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_ski_best';
        const SKIER_Y = 278;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let speed = 290, dist = 0, gatesCleared = 0, streak = 0;
        let skier = { x: W / 2, vx: 0, airT: 0, boostT: 0, stunT: 0 };
        let avalancheY = 58; // approaches SKIER_Y = 278!
        let tracks = [], gates = [], hazards = [], ramps = [];
        let particles = [], popups = [];
        let ptrX = null, keys = { left: false, right: false };
        let spawnGateY = 0, spawnHazY = 0, shake = 0;

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${Math.round(speed * 0.28)} km/h`);
            setElText(ID + '-stat3', `${gatesCleared} 🚩${streak >= 2 ? ' x' + streak : ''}`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function spawnGate() {
            const w = Math.max(92, 132 - gatesCleared * 1.4);
            const cx = rand(w / 2 + 46, W - w / 2 - 46);
            gates.push({ cx, y: H + 40, w, col: gatesCleared % 2 === 0 ? '#ef4444' : '#3b82f6', checked: false });
        }

        function spawnHazards() {
            const r = Math.random();
            if (r < 0.22) {
                ramps.push({ x: rand(90, W - 90), y: H + 40, w: 62, h: 36, used: false });
            } else {
                const count = Math.random() < 0.45 ? 2 : 1;
                for (let i = 0; i < count; i++) {
                    hazards.push({
                        x: rand(42, W - 42),
                        y: H + 35 + i * 38,
                        kind: Math.random() < 0.68 ? 'tree' : 'rock',
                        r: 20,
                        hit: false
                    });
                }
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; speed = 300; dist = 0; gatesCleared = 0; streak = 0;
            skier = { x: W / 2, vx: 0, airT: 0, boostT: 0, stunT: 0 };
            avalancheY = 56;
            tracks = []; gates = []; hazards = []; ramps = []; particles = []; popups = [];
            ptrX = null; shake = 0; spawnGateY = 120; spawnHazY = 60;
            syncPauseBtn(ID, false);
            updateHud('⛷️ Carve through glowing Flag Gates for Turbo Boosts! Outrun the Avalanche!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            syncPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ SKI RUSH PAUSED', 'Press P or Resume before the avalanche catches up!', '#38bdf8');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (shake > 0) shake = Math.max(0, shake - dt * 26);
            if (skier.airT > 0) skier.airT = Math.max(0, skier.airT - dt);
            if (skier.boostT > 0) skier.boostT = Math.max(0, skier.boostT - dt);
            if (skier.stunT > 0) skier.stunT = Math.max(0, skier.stunT - dt);

            // Steering
            const prevX = skier.x;
            if (ptrX !== null) {
                skier.x += (clamp(ptrX, 34, W - 34) - skier.x) * Math.min(1, dt * 11);
            } else {
                const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
                skier.vx = lerp(skier.vx, dir * 390, Math.min(1, dt * 11));
                skier.x = clamp(skier.x + skier.vx * dt, 34, W - 34);
            }
            const carveV = (skier.x - prevX) / Math.max(0.008, dt);
            skier.vx = carveV;

            // Snow spray when carving
            if (skier.airT <= 0 && Math.abs(carveV) > 130 && Math.random() < 0.7) {
                particles.push({
                    x: skier.x - Math.sign(carveV) * 14, y: SKIER_Y + 8,
                    vx: -carveV * 0.35 + rand(-30, 30), vy: -speed * 0.3,
                    color: '#e0f2fe', size: 3.5, life: 0.35, maxLife: 0.35
                });
            }

            // Target speed
            const targetSpd = skier.stunT > 0 ? 155 : (skier.boostT > 0 ? 520 : 325 + Math.min(130, dist * 0.04));
            speed = lerp(speed, targetSpd, Math.min(1, dt * 4));
            const dy = speed * dt;
            dist += dy * 0.1;
            score += Math.floor(dy * 0.08);

            // Avalanche chase pressure
            const avPace = 308 + Math.min(135, dist * 0.046);
            avalancheY += (avPace - speed) * dt * 0.34;
            avalancheY = Math.max(36, avalancheY);
            if (SKIER_Y - avalancheY < 110) shake = Math.max(shake, (110 - (SKIER_Y - avalancheY)) * 0.06);

            // Ski tracks
            if (skier.airT <= 0) {
                tracks.push({ x: skier.x, y: SKIER_Y + 6 });
            }
            for (const t of tracks) t.y -= dy;
            tracks = tracks.filter(t => t.y > avalancheY - 20);

            // Spawn gates & hazards
            spawnGateY -= dy;
            if (spawnGateY <= 0) { spawnGate(); spawnGateY = rand(210, 290); }
            spawnHazY -= dy;
            if (spawnHazY <= 0) { spawnHazards(); spawnHazY = rand(105, 165); }

            // Move & check gates
            for (const g of gates) {
                g.y -= dy;
                if (!g.checked && g.y < SKIER_Y) {
                    g.checked = true;
                    if (Math.abs(skier.x - g.cx) <= g.w / 2 + 12) {
                        gatesCleared++;
                        streak++;
                        skier.boostT = 1.15;
                        avalancheY = Math.max(36, avalancheY - 18);
                        const pts = 140 + streak * 35;
                        score += pts;
                        best = saveBestScore(BEST_KEY, score, ID + '-best');
                        if (gatesCleared % 5 === 0) safeCoins(4, `⛷️ ${gatesCleared} Slalom Gates!`, ID, true);
                        playTone(540 + Math.min(400, streak * 45), 0.11, 'triangle', 0.13);
                        burstParticles(particles, skier.x, SKIER_Y, '#38bdf8', 12, 180, 0.4);
                        popups.push({ x: skier.x, y: SKIER_Y - 30, text: `⚡ GATE +${pts}!`, color: '#38bdf8', size: 18, life: 0.8, maxLife: 0.8 });
                    } else {
                        streak = 0;
                    }
                }
            }
            gates = gates.filter(g => g.y > -40);

            // Ramps
            for (const rm of ramps) {
                rm.y -= dy;
                if (!rm.used && skier.airT <= 0 && Math.abs(skier.x - rm.x) < rm.w / 2 + 10 && Math.abs(rm.y - SKIER_Y) < 22) {
                    rm.used = true;
                    skier.airT = 0.92;
                    skier.boostT = 1.1;
                    score += 220;
                    playSweep(280, 740, 0.18, 'triangle', 0.14);
                    popups.push({ x: skier.x, y: SKIER_Y - 36, text: '🚀 MEGA JUMP +220!', color: '#fde047', size: 20, life: 0.85, maxLife: 0.85 });
                }
            }
            ramps = ramps.filter(rm => rm.y > -50);

            // Hazards
            for (const h of hazards) {
                h.y -= dy;
                if (!h.hit && skier.airT <= 0 && Math.hypot(h.x - skier.x, h.y - SKIER_Y) < h.r + 14) {
                    h.hit = true;
                    skier.stunT = 0.75;
                    skier.boostT = 0;
                    streak = 0;
                    shake = 12;
                    avalancheY += 32;
                    playSweep(210, 70, 0.22, 'sawtooth', 0.15);
                    burstParticles(particles, h.x, h.y, h.kind === 'tree' ? '#16a34a' : '#94a3b8', 16, 200, 0.5);
                    popups.push({ x: skier.x, y: SKIER_Y - 26, text: '💥 CRASH! AVALANCHE CLOSING!', color: '#f87171', size: 17, life: 0.85, maxLife: 0.85 });
                }
            }
            hazards = hazards.filter(h => h.y > -50);

            // Buried by Avalanche check!
            if (avalancheY >= SKIER_Y - 12) {
                active = false;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                const coins = Math.min(45, Math.floor(score / 320));
                if (coins > 0) safeCoins(coins, `⛷️ Avalanche Ski Rush (${gatesCleared} Gates)`, ID, true);
                safeSfx('gameover');
                updateHud(`❄️ Buried by the Avalanche! ${gatesCleared} Gates • ${Math.floor(dist)}m!`);
                draw('❄️ AVALANCHE WIPEOUT!', `Score: ${score} • ${gatesCleared} Gates • ${Math.floor(dist)}m • Tap to Ski Again!`, '#38bdf8');
                return;
            }

            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));

            // Alpine snow slope
            const snow = ctx.createLinearGradient(0, 0, 0, H);
            snow.addColorStop(0, '#e0f2fe');
            snow.addColorStop(0.5, '#f0f9ff');
            snow.addColorStop(1, '#bae6fd');
            ctx.fillStyle = snow;
            ctx.fillRect(0, 0, W, H);

            // Twin ski tracks
            if (tracks.length > 1) {
                ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
                ctx.lineWidth = 3;
                for (const off of [-8, 8]) {
                    ctx.beginPath();
                    for (let i = 0; i < tracks.length; i++) {
                        if (i === 0) ctx.moveTo(tracks[i].x + off, tracks[i].y);
                        else ctx.lineTo(tracks[i].x + off, tracks[i].y);
                    }
                    ctx.stroke();
                }
            }

            // Jump Ramps
            for (const rm of ramps) {
                rrect(ctx, rm.x - rm.w / 2, rm.y - rm.h / 2, rm.w, rm.h, 6);
                ctx.fillStyle = '#0284c7';
                ctx.fill();
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 2.5;
                ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.font = '900 16px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('▲▲▲', rm.x, rm.y + 6);
            }

            // Slalom Flag Gates
            for (const g of gates) {
                const lx = g.cx - g.w / 2, rx = g.cx + g.w / 2;
                ctx.strokeStyle = g.checked ? 'rgba(34, 197, 94, 0.4)' : 'rgba(56, 189, 248, 0.45)';
                ctx.lineWidth = 4;
                ctx.setLineDash([7, 6]);
                ctx.beginPath();
                ctx.moveTo(lx, g.y); ctx.lineTo(rx, g.y);
                ctx.stroke();
                ctx.setLineDash([]);
                for (const px of [lx, rx]) {
                    ctx.fillStyle = '#1e293b';
                    ctx.fillRect(px - 2, g.y - 28, 4, 30);
                    ctx.fillStyle = g.col;
                    ctx.beginPath();
                    ctx.moveTo(px + 2, g.y - 28);
                    ctx.lineTo(px + 20, g.y - 21);
                    ctx.lineTo(px + 2, g.y - 14);
                    ctx.closePath();
                    ctx.fill();
                }
            }

            // Trees & Boulders
            for (const h of hazards) {
                if (global.CubeProps?.draw(ctx, h.kind === 'tree' ? 'snowpine' : 'rock', h.x, h.y - (h.kind === 'tree' ? 24 : 2), h.kind === 'tree' ? 78 : 48, { shadow: 0.46 })) continue;
                if (h.kind === 'tree') {
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
                    ctx.beginPath();
                    ctx.ellipse(h.x + 6, h.y + 8, 22, 10, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#14532d';
                    ctx.beginPath();
                    ctx.moveTo(h.x, h.y - 34); ctx.lineTo(h.x + 24, h.y + 6); ctx.lineTo(h.x - 24, h.y + 6);
                    ctx.closePath(); ctx.fill();
                    ctx.fillStyle = '#15803d';
                    ctx.beginPath();
                    ctx.moveTo(h.x, h.y - 42); ctx.lineTo(h.x + 18, h.y - 8); ctx.lineTo(h.x - 18, h.y - 8);
                    ctx.closePath(); ctx.fill();
                    ctx.fillStyle = '#f8fafc';
                    ctx.beginPath();
                    ctx.moveTo(h.x, h.y - 42); ctx.lineTo(h.x + 8, h.y - 26); ctx.lineTo(h.x - 8, h.y - 26);
                    ctx.closePath(); ctx.fill();
                } else {
                    ctx.fillStyle = '#475569';
                    ctx.beginPath();
                    ctx.ellipse(h.x, h.y, 22, 16, 0.2, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#94a3b8';
                    ctx.beginPath();
                    ctx.ellipse(h.x - 5, h.y - 4, 12, 8, 0.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Skier Cubie
            const airScale = skier.airT > 0 ? 1 + Math.sin((skaterSin(skier.airT)) * Math.PI) * 0.55 : 1;
            const lean = clamp(skier.vx * 0.0012, -0.42, 0.42);
            // Shadow
            ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
            ctx.beginPath();
            ctx.ellipse(skier.x, SKIER_Y + 14 + (airScale - 1) * 26, 20, 8, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.save();
            ctx.translate(skier.x, SKIER_Y - (airScale - 1) * 38);
            ctx.scale(airScale, airScale);
            ctx.rotate(lean + (skier.airT > 0 ? (0.92 - skier.airT) * 6.8 : 0));

            // Skis
            ctx.fillStyle = skier.boostT > 0 ? '#fde047' : '#ef4444';
            rrect(ctx, -13, -18, 6, 40, 3); ctx.fill();
            rrect(ctx, 7, -18, 6, 40, 3); ctx.fill();

            drawMiniCubie(ctx, 0, 0, 30, {
                useSkin: true,
                body: '#0f172a',
                stickers: ['#ef4444', '#38bdf8', '#facc15', '#ffffff']
            });
            ctx.restore();

            // ROARING SNOW AVALANCHE WALL FROM TOP!
            const avGrad = ctx.createLinearGradient(0, 0, 0, avalancheY + 26);
            avGrad.addColorStop(0, '#ffffff');
            avGrad.addColorStop(0.7, '#e2e8f0');
            avGrad.addColorStop(1, 'rgba(186, 230, 253, 0.92)');
            ctx.fillStyle = avGrad;
            ctx.fillRect(0, 0, W, avalancheY);
            const tNow = performance.now() * 0.006;
            for (let ax = 0; ax <= W + 36; ax += 36) {
                const puff = Math.sin(tNow * 1.9 + ax * 0.07) * 10;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(ax, avalancheY + puff, 28, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
                ctx.beginPath();
                ctx.arc(ax + 12, avalancheY + puff - 12, 16, 0, Math.PI * 2);
                ctx.fill();
            }

            // Danger label on avalanche
            ctx.fillStyle = '#0f172a';
            ctx.font = '900 13px DynaPuff, Outfit, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(`❄️ AVALANCHE — ${Math.max(0, Math.round((SKIER_Y - avalancheY) * 0.4))}m BEHIND!`, W / 2, Math.max(20, avalancheY - 12));

            updateAndDrawParticles(ctx, particles, 1 / 60, 40);
            updateAndDrawPopups(ctx, popups, 1 / 60);

            ctx.restore();
            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent);
        }

        function skaterSin(airT) { return clamp(airT / 0.92, 0, 1); }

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
            avalancheY = 58;
            gates = [{ cx: W / 2 + 45, y: 380, w: 130, col: '#ef4444', checked: false }];
            hazards = [{ x: 170, y: 340, kind: 'tree', r: 20 }, { x: 560, y: 390, kind: 'tree', r: 20 }];
            ramps = []; tracks = []; particles = []; popups = [];
            updateHud('⛷️ Move Mouse/Finger or A/D to carve through Flag Gates & outrun the Avalanche!');
            draw('⛷️ AVALANCHE SKI RUSH', 'Steer through Flag Gates for Boosts • Hit Jump Ramps • Outrun the Snow!', '#38bdf8');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            ptrX = getCanvasPoint(canvas, e).x;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (e.buttons > 0 || e.pointerType === 'mouse' || e.pointerType === 'touch') {
                ptrX = getCanvasPoint(canvas, e).x;
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
            if (!active && e.key === ' ') { start(); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.left = true; ptrX = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.right = true; ptrX = null; }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
        });

        bindPackButtons(ID, start, togglePause);
        global.startSkiGame = start;
        global.togglePauseSki = togglePause;
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 5: 🏄 MEGA WAVE SURFER (surf)
    // Dynamic rolling ocean tube wave! Pump in the trough, boost above the lip for 360°s!
    // =========================================================================
    (function initSurfGame() {
        const ID = 'surf';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_surf_best';
        const TROUGH_Y = 426;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let lives = 3, pearls = 0, combo = 1, waveT = 0, scrollX = 0, speed = 260;
        let surfer = null;
        let items = [], sharks = [], corals = [];
        let particles = [], popups = [];
        let ptrPos = null, keys = { up: false, down: false, left: false, right: false };
        let spawnT = 0, shake = 0;

        function lipY(x, t) {
            return 172 + Math.sin(x * 0.011 + t * 2.6) * 26 + Math.sin(x * 0.022 - t * 1.45) * 12;
        }

        function resetSurfer() {
            surfer = {
                x: 175, y: 295, vy: 0,
                airborne: false, pump: 0.45,
                rot: 0, spinRem: 0, airFlips: 0,
                invuln: 0, trail: []
            };
        }

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${Math.round(speed * 0.14)} kt • x${combo}`);
            setElText(ID + '-stat3', `🦪${pearls} • ${'❤️'.repeat(Math.max(0, lives))}`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function triggerAirSpin() {
            if (!active || paused || !surfer) return;
            if (surfer.airborne && surfer.spinRem < 0.8) {
                surfer.spinRem += Math.PI * 2;
                surfer.airFlips++;
                const deg = surfer.airFlips * 360;
                playTone(520 + surfer.airFlips * 120, 0.11, 'triangle', 0.13);
                burstParticles(particles, surfer.x, surfer.y, '#fde047', 10, 170, 0.35);
                popups.push({ x: surfer.x, y: surfer.y - 34, text: `🌀 ${deg}° AIR!`, color: '#fde047', size: 19, life: 0.75, maxLife: 0.75 });
            } else if (!surfer.airborne && surfer.y < lipY(surfer.x, waveT) + 75) {
                // Quick lip boost hop
                surfer.vy = -440 - surfer.pump * 170;
                surfer.airborne = true;
                surfer.airFlips = 1;
                surfer.spinRem = Math.PI * 2;
                playSweep(260, 620, 0.16, 'sine', 0.12);
            }
        }

        function spawnWaveObjects() {
            const r = Math.random();
            if (r < 0.48) {
                // Pearl arc (some in barrel, some high in the air!)
                const high = Math.random() < 0.42;
                const baseY = high ? rand(62, 125) : rand(235, 365);
                for (let i = 0; i < 3; i++) {
                    items.push({
                        x: W + 45 + i * 44,
                        y: baseY + Math.sin(i * 1.1) * (high ? -26 : 18),
                        gold: high && i === 1,
                        collected: false
                    });
                }
            } else if (r < 0.76) {
                // Leaping Shark!
                sharks.push({
                    x: W + 60,
                    baseY: rand(265, 365),
                    y: 330,
                    vy: -rand(240, 320),
                    phase: Math.random() * Math.PI * 2,
                    hit: false
                });
            } else {
                // Coral rock in the lower trough
                corals.push({
                    x: W + 55,
                    y: TROUGH_Y - rand(8, 34),
                    r: rand(20, 28),
                    hit: false
                });
            }
        }

        function hurtSurfer(reason) {
            if (surfer.invuln > 0) return;
            lives--;
            combo = 1;
            surfer.invuln = 1.65;
            surfer.pump = 0.2;
            shake = 12;
            playSweep(230, 70, 0.25, 'sawtooth', 0.14);
            burstParticles(particles, surfer.x, surfer.y, '#ef4444', 18, 220, 0.55);
            popups.push({ x: surfer.x, y: surfer.y - 32, text: reason, color: '#f87171', size: 20, life: 0.9, maxLife: 0.9 });
            updateHud(`💥 ${reason} — ${lives} lives left!`);
            if (lives <= 0) {
                active = false;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                const coins = Math.min(45, Math.floor(score / 320) + pearls);
                if (coins > 0) safeCoins(coins, `🏄 Mega Wave Surfer (${pearls} Pearls)`, ID, true);
                safeSfx('gameover');
                draw('🌊 WIPED OUT!', `Score: ${score} • ${pearls} Pearls • Tap to Catch Another Wave!`, '#22d3ee');
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; lives = 3; pearls = 0; combo = 1; waveT = 0; scrollX = 0; speed = 265;
            items = []; sharks = []; corals = []; particles = []; popups = [];
            ptrPos = null; spawnT = 0.4; shake = 0;
            resetSurfer();
            syncPauseBtn(ID, false);
            updateHud('🏄 Carve down into the trough for speed, then launch ABOVE the lip for 360° tricks!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            syncPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ WAVE PAUSED', 'Press P or Resume to keep riding the barrel!', '#22d3ee');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            waveT += dt;
            if (shake > 0) shake = Math.max(0, shake - dt * 26);
            if (surfer.invuln > 0) surfer.invuln = Math.max(0, surfer.invuln - dt);

            const lipAtX = lipY(surfer.x, waveT);
            const targetSpd = 260 + surfer.pump * 195 + Math.min(90, score * 0.012);
            speed = lerp(speed, targetSpd, Math.min(1, dt * 3.5));
            const dx = speed * dt;
            scrollX += dx;
            score += Math.floor(dx * 0.045);

            // Spin animation
            if (surfer.spinRem > 0) {
                const st = Math.min(surfer.spinRem, dt * 13.5);
                surfer.rot += st;
                surfer.spinRem -= st;
                if (surfer.spinRem < 0.02) { surfer.spinRem = 0; surfer.rot = 0; }
            }

            if (surfer.airborne) {
                surfer.vy += 980 * dt;
                surfer.y += surfer.vy * dt;
                if (keys.left) surfer.x = Math.max(85, surfer.x - 160 * dt);
                if (keys.right) surfer.x = Math.min(340, surfer.x + 160 * dt);

                // Splashdown back onto wave face
                if (surfer.vy > 0 && surfer.y >= lipAtX + 4) {
                    surfer.airborne = false;
                    surfer.y = lipAtX + 10;
                    surfer.vy = 0;
                    surfer.rot = 0;
                    surfer.spinRem = 0;
                    const pts = surfer.airFlips > 0 ? surfer.airFlips * 180 * combo : 75;
                    combo = Math.min(8, combo + 1);
                    score += pts;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    playSweep(380, 180, 0.14, 'sine', 0.11);
                    burstParticles(particles, surfer.x, surfer.y, '#e0f2fe', 16, 210, 0.45);
                    popups.push({ x: surfer.x + 15, y: surfer.y - 26, text: `🌊 SPLASH +${pts}!`, color: '#38bdf8', size: 20, life: 0.85, maxLife: 0.85 });
                    surfer.airFlips = 0;
                }
            } else {
                // Ride on wave face
                let targetVy = 0;
                if (ptrPos) {
                    const dy = ptrPos.y - surfer.y;
                    targetVy = clamp(dy * 6.5, -360, 360);
                    surfer.x += (clamp(ptrPos.x, 90, 310) - surfer.x) * Math.min(1, dt * 4);
                } else {
                    const ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
                    targetVy = ky * 310;
                    const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
                    surfer.x = clamp(surfer.x + kx * 210 * dt, 90, 310);
                }
                surfer.vy = lerp(surfer.vy, targetVy, Math.min(1, dt * 10));
                surfer.y += surfer.vy * dt;

                // Pumping in lower trough builds turbo speed!
                const depthRatio = clamp((surfer.y - lipAtX) / (TROUGH_Y - lipAtX), 0, 1);
                if (depthRatio > 0.55) {
                    surfer.pump = Math.min(1, surfer.pump + dt * 0.65);
                } else {
                    surfer.pump = Math.max(0.25, surfer.pump - dt * 0.18);
                }

                // Launch above the wave lip!
                if (surfer.y < lipAtX - 4 && surfer.vy < -110) {
                    surfer.airborne = true;
                    surfer.vy = Math.min(-340, surfer.vy * 1.15 - surfer.pump * 260);
                    surfer.airFlips = surfer.pump > 0.55 ? 1 : 0;
                    surfer.spinRem = surfer.airFlips ? Math.PI * 2 : 0;
                    playSweep(260, 660, 0.18, 'triangle', 0.12);
                    burstParticles(particles, surfer.x, lipAtX, '#f0f9ff', 14, 180, 0.4);
                    popups.push({ x: surfer.x, y: lipAtX - 28, text: '🚀 LIP LAUNCH! Tap for 360°!', color: '#fde047', size: 17, life: 0.75, maxLife: 0.75 });
                }
                if (surfer.y > TROUGH_Y) { surfer.y = TROUGH_Y; surfer.vy = 0; }
                surfer.rot = clamp(surfer.vy * 0.0014, -0.45, 0.45);

                // Water wake spray
                if (Math.random() < 0.65) {
                    particles.push({
                        x: surfer.x - 18, y: surfer.y + 8,
                        vx: -speed * 0.55 + rand(-30, 10), vy: rand(-45, 25),
                        color: '#e0f2fe', size: 3.2, life: 0.3, maxLife: 0.3
                    });
                }
            }

            surfer.trail.push({ x: surfer.x, y: surfer.y });
            if (surfer.trail.length > 16) surfer.trail.shift();
            for (const tr of surfer.trail) tr.x -= dx * 0.65;

            // Spawn waves of pearls/sharks/corals
            spawnT -= dt;
            if (spawnT <= 0) {
                spawnWaveObjects();
                spawnT = Math.max(0.75, 1.35 - Math.min(0.5, score * 0.00008));
            }

            // Pearls
            for (const it of items) {
                it.x -= dx;
                if (!it.collected && Math.hypot(it.x - surfer.x, it.y - surfer.y) < 32) {
                    it.collected = true;
                    pearls++;
                    const pts = (it.gold ? 220 : 100) * combo;
                    score += pts;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    if (pearls % 5 === 0) safeCoins(3, `🏄 ${pearls} Ocean Pearls!`, ID, true);
                    playTone(it.gold ? 920 : 740, 0.1, 'sine', 0.12);
                    burstParticles(particles, it.x, it.y, it.gold ? '#fde047' : '#f0f9ff', 10, 150, 0.35);
                    popups.push({ x: it.x, y: it.y - 16, text: it.gold ? `🌟 +${pts}!` : `🦪 +${pts}`, color: it.gold ? '#fde047' : '#a5f3fc', size: 17, life: 0.65, maxLife: 0.65 });
                }
            }
            items = items.filter(it => !it.collected && it.x > -40);

            // Leaping Sharks
            for (const sh of sharks) {
                sh.x -= dx * 1.08;
                sh.vy += 420 * dt;
                sh.y += sh.vy * dt;
                if (sh.y > sh.baseY + 40) {
                    sh.y = sh.baseY + 40;
                    sh.vy = -rand(240, 310);
                }
                if (!sh.hit && Math.hypot(sh.x - surfer.x, sh.y - surfer.y) < 32) {
                    sh.hit = true;
                    hurtSurfer('🦈 SHARK CHOMP!');
                }
            }
            sharks = sharks.filter(sh => sh.x > -70);

            // Coral Rocks
            for (const co of corals) {
                co.x -= dx;
                if (!co.hit && Math.hypot(co.x - surfer.x, co.y - surfer.y) < co.r + 16) {
                    co.hit = true;
                    hurtSurfer('🪸 CORAL REEF CRASH!');
                }
            }
            corals = corals.filter(co => co.x > -60);

            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));

            // Tropical sunset sky
            const sky = ctx.createLinearGradient(0, 0, 0, 210);
            sky.addColorStop(0, '#0c4a6e');
            sky.addColorStop(0.55, '#f97316');
            sky.addColorStop(1, '#fde047');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, H);

            // Setting sun reflection
            ctx.fillStyle = 'rgba(254, 240, 138, 0.88)';
            ctx.beginPath();
            ctx.arc(W * 0.78, 92, 42, 0, Math.PI * 2);
            ctx.fill();

            // Distant ocean horizon
            ctx.fillStyle = '#0369a1';
            ctx.fillRect(0, 150, W, H - 150);

            // Dynamic Rolling Tube Wave Face
            ctx.beginPath();
            ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += 12) ctx.lineTo(x, lipY(x, waveT));
            ctx.lineTo(W, H);
            ctx.closePath();
            const waveGrad = ctx.createLinearGradient(0, 145, 0, H);
            waveGrad.addColorStop(0, '#22d3ee');
            waveGrad.addColorStop(0.28, '#0284c7');
            waveGrad.addColorStop(0.72, '#0369a1');
            waveGrad.addColorStop(1, '#082f49');
            ctx.fillStyle = waveGrad;
            ctx.fill();

            // Curved moving tube barrel ribs
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.18)';
            ctx.lineWidth = 3;
            const ribOff = scrollX % 76;
            for (let rx = -ribOff; rx < W + 76; rx += 76) {
                const ly = lipY(rx, waveT);
                ctx.beginPath();
                ctx.moveTo(rx, ly + 8);
                ctx.quadraticCurveTo(rx - 34, (ly + TROUGH_Y) * 0.52, rx + 22, TROUGH_Y + 25);
                ctx.stroke();
            }

            // Curling white foam lip along wave crest
            ctx.strokeStyle = '#f0f9ff';
            ctx.lineWidth = 12;
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (let x = 0; x <= W; x += 12) {
                const y = lipY(x, waveT);
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
            // Whitewater trough foam at bottom
            ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
            ctx.fillRect(0, TROUGH_Y + 14, W, H - TROUGH_Y);

            // Corals
            for (const co of corals) {
                ctx.fillStyle = '#be123c';
                ctx.beginPath();
                ctx.arc(co.x, co.y, co.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fb7185';
                ctx.beginPath();
                ctx.arc(co.x - 6, co.y - 7, co.r * 0.52, 0, Math.PI * 2);
                ctx.fill();
            }

            // Pearls
            for (const it of items) {
                const pulse = Math.sin(waveT * 6 + it.x * 0.04) * 2;
                ctx.fillStyle = it.gold ? 'rgba(250, 204, 21, 0.3)' : 'rgba(165, 243, 252, 0.32)';
                ctx.beginPath();
                ctx.arc(it.x, it.y, 16 + pulse, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = it.gold ? '#fde047' : '#f8fafc';
                ctx.beginPath();
                ctx.arc(it.x, it.y, 9, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(it.x - 3, it.y - 3, 3, 0, Math.PI * 2);
                ctx.fill();
            }

            // Leaping Sharks
            for (const sh of sharks) {
                ctx.save();
                ctx.translate(sh.x, sh.y);
                ctx.rotate(clamp(sh.vy * 0.0022, -0.7, 0.7));
                ctx.fillStyle = '#475569';
                ctx.beginPath();
                ctx.ellipse(0, 0, 28, 13, 0, 0, Math.PI * 2);
                ctx.fill();
                // Dorsal fin
                ctx.beginPath();
                ctx.moveTo(-4, -10); ctx.lineTo(6, -26); ctx.lineTo(12, -8);
                ctx.closePath(); ctx.fill();
                // Tail fin
                ctx.beginPath();
                ctx.moveTo(24, 0); ctx.lineTo(38, -12); ctx.lineTo(36, 12);
                ctx.closePath(); ctx.fill();
                // White belly & eye
                ctx.fillStyle = '#e2e8f0';
                ctx.beginPath();
                ctx.ellipse(-4, 5, 18, 5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ef4444';
                ctx.beginPath();
                ctx.arc(-16, -3, 2.8, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }

            // Surfer Wake Trail + Cubie Surfer
            if (surfer) {
                if (surfer.trail.length > 2) {
                    ctx.strokeStyle = surfer.airborne ? 'rgba(253, 224, 71, 0.65)' : 'rgba(224, 242, 254, 0.65)';
                    ctx.lineWidth = 6;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    for (let i = 0; i < surfer.trail.length; i++) {
                        if (i === 0) ctx.moveTo(surfer.trail[i].x, surfer.trail[i].y + 10);
                        else ctx.lineTo(surfer.trail[i].x, surfer.trail[i].y + 10);
                    }
                    ctx.stroke();
                }

                ctx.save();
                ctx.translate(surfer.x, surfer.y);
                if (surfer.invuln > 0 && Math.floor(surfer.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.45;
                ctx.rotate(surfer.rot);

                // Surfboard
                ctx.fillStyle = '#fde047';
                ctx.strokeStyle = '#f97316';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.ellipse(0, 13, 30, 7, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();

                drawMiniCubie(ctx, 0, -6, 34, {
                    useSkin: true,
                    body: '#0f172a',
                    stickers: ['#22d3ee', '#fde047', '#4ade80', '#f43f5e'],
                    lookX: 2.4
                });
                ctx.restore();

                // Pump Speed Bar
                rrect(ctx, 18, 16, 152, 24, 12);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
                ctx.fill();
                rrect(ctx, 21, 19, Math.max(0, 146 * surfer.pump), 18, 9);
                ctx.fillStyle = surfer.pump > 0.7 ? '#fde047' : '#22d3ee';
                ctx.fill();
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 11px Outfit, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(`⚡ WAVE SPEED ${Math.round(surfer.pump * 100)}%`, 94, 32);
            }

            updateAndDrawParticles(ctx, particles, 1 / 60, 260);
            updateAndDrawPopups(ctx, popups, 1 / 60);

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
            resetSurfer();
            items = [{ x: 430, y: 270, gold: false }, { x: 485, y: 110, gold: true }];
            sharks = []; corals = []; particles = []; popups = [];
            updateHud('🏄 Move up/down the wave face (Mouse/Touch/W-S) to pump speed & boost above the lip!');
            draw('🏄 MEGA WAVE SURFER', 'Dive low for speed • Launch above the lip & Tap/Space for 360° Air!', '#22d3ee');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            ptrPos = getCanvasPoint(canvas, e);
            if (surfer && surfer.airborne) triggerAirSpin();
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            if (e.buttons > 0 || e.pointerType === 'mouse' || e.pointerType === 'touch') {
                ptrPos = getCanvasPoint(canvas, e);
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
            if (!active && e.key === ' ') { start(); return; }
            const k = e.key.toLowerCase();
            if (k === 'w' || e.key === 'ArrowUp') { keys.up = true; ptrPos = null; }
            if (k === 's' || e.key === 'ArrowDown') { keys.down = true; ptrPos = null; }
            if (k === 'a' || e.key === 'ArrowLeft') { keys.left = true; ptrPos = null; }
            if (k === 'd' || e.key === 'ArrowRight') { keys.right = true; ptrPos = null; }
            if (e.key === ' ' && active && !paused) triggerAirSpin();
        });
        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === 'w' || e.key === 'ArrowUp') keys.up = false;
            if (k === 's' || e.key === 'ArrowDown') keys.down = false;
            if (k === 'a' || e.key === 'ArrowLeft') keys.left = false;
            if (k === 'd' || e.key === 'ArrowRight') keys.right = false;
        });

        bindPackButtons(ID, start, togglePause);
        global.startSurfGame = start;
        global.togglePauseSurf = togglePause;
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 6: 🎾 GRAND SLAM TENNIS (tennis)
    // Top-down neon tennis court! Charged Topspin Smashes & escalating Pro AI tiers!
    // =========================================================================
    (function initTennisGame() {
        const ID = 'tennis';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_tennis_best';
        const CL = 116, CR = W - 116, CT = 42, CB = H - 42, NET_Y = H / 2;
        const TIER_NAMES = ['Club Rookie', 'Open Pro', 'Masters Seed', 'Grand Slam Final', '🏆 Legend'];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let tier = 1, myPts = 0, aiPts = 0, rally = 0;
        let me = { x: W / 2, y: CB - 46, swingT: 0, charge: 0, charging: false };
        let ai = { x: W / 2, y: CT + 46, swingT: 0, charge: 0, charging: false };
        let ball = null;
        let servePause = 0, server = 'me', shake = 0, netRipple = 0;
        let particles = [], popups = [];
        let ptrPos = null, ptr2Pos = null, p1PtrId = null, p2PtrId = null;
        let keys = { up: false, down: false, left: false, right: false };
        let keys2 = { up: false, down: false, left: false, right: false };
        let onlineRole = 'none', onlineWinner = 0, guestSwingSeq = 0, guestSwingPow = 0.25, hostLastSwingSeq = 0;
        const is2P = () => onlineRole !== 'none' || Boolean(global.Cube2P && global.Cube2P.isEnabled(ID));

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${myPts} - ${aiPts}`);
            setElText(ID + '-stat3', is2P() ? '2P Versus' : `Tier ${tier}: ${TIER_NAMES[(tier - 1) % TIER_NAMES.length]}`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function resetRally(whoServes) {
            server = whoServes;
            rally = 0;
            me.x = W / 2; me.y = CB - 46; me.charge = 0; me.charging = false; me.swingT = 0;
            ai.x = W / 2; ai.y = CT + 46; ai.charge = 0; ai.charging = false; ai.swingT = 0;
            ball = {
                x: W / 2,
                y: whoServes === 'me' ? CB - 84 : CT + 84,
                z: 28,
                vx: rand(-55, 55),
                vy: whoServes === 'me' ? -275 : 275,
                vz: 115,
                spin: 0,
                smash: false,
                bounces: 0,
                lastHitter: whoServes,
                trail: []
            };
            servePause = 0.65;
        }

        function scorePoint(winner, reason) {
            const twoP = is2P();
            if (winner === 'me') {
                myPts++;
                const pts = 120 + rally * 25 + tier * 40;
                score += pts;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                playTone(680, 0.12, 'triangle', 0.14);
                burstParticles(particles, ball.x, ball.y, '#4ade80', 18, 220, 0.55);
                popups.push({ x: W / 2, y: H / 2 - 20, text: twoP ? `🔵 P1 POINT (${reason})` : `🎾 ${reason} +${pts}!`, color: '#4ade80', size: 22, life: 1.0, maxLife: 1.0 });
            } else {
                aiPts++;
                playSweep(twoP ? 560 : 260, twoP ? 720 : 110, 0.2, twoP ? 'triangle' : 'sawtooth', 0.11);
                popups.push({ x: W / 2, y: H / 2 + 20, text: twoP ? `🔴 P2 POINT (${reason})` : `AI POINT (${reason})`, color: '#f87171', size: 20, life: 0.95, maxLife: 0.95 });
            }
            updateHud();

            if (myPts >= 7) {
                if (twoP) {
                    active = false;
                    onlineWinner = 1;
                    if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow(ID);
                    safeCoins(15, '🎾 2P Grand Slam Champion!', ID, true);
                    safeConfetti(30); safeSfx('fanfare');
                    updateHud(`🏆 PLAYER 1 WINS ${myPts}-${aiPts}! Tap for Rematch!`);
                    draw('🏆 PLAYER 1 WINS!', `Final Score ${myPts} - ${aiPts} • Tap or Space for Rematch!`, '#38bdf8');
                    return;
                }
                const matchBonus = 450 + tier * 200;
                score += matchBonus;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeCoins(10 + tier * 3, `🎾 Won Tier ${tier} Match!`, ID, true);
                safeConfetti(30);
                safeSfx('fanfare');
                tier++;
                myPts = 0; aiPts = 0;
                popups.push({ x: W / 2, y: H / 2 - 55, text: `🏆 MATCH WON! +${matchBonus} -> TIER ${tier}!`, color: '#fde047', size: 24, life: 1.5, maxLife: 1.5 });
                updateHud(`🏆 Champion! Advancing to Tier ${tier}: ${TIER_NAMES[(tier - 1) % TIER_NAMES.length]}!`);
                resetRally('me');
                servePause = 1.35;
                return;
            }
            if (aiPts >= 7) {
                active = false;
                onlineWinner = 2;
                if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow(ID);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (twoP) {
                    safeCoins(15, '🎾 2P Grand Slam Champion!', ID, true);
                    safeConfetti(30); safeSfx('fanfare');
                    updateHud(`🏆 PLAYER 2 WINS ${aiPts}-${myPts}! Tap for Rematch!`);
                    draw('🏆 PLAYER 2 WINS!', `Final Score ${myPts} - ${aiPts} • Tap or Space for Rematch!`, '#fb7185');
                } else {
                    const coins = Math.min(40, Math.floor(score / 320));
                    if (coins > 0) safeCoins(coins, `🎾 Grand Slam Tennis (Tier ${tier})`, ID, true);
                    safeSfx('gameover');
                    updateHud(`🎾 Match Over at Tier ${tier}! Final Score: ${score}`);
                    draw('🎾 MATCH OVER!', `Score: ${score} • Reached Tier ${tier} • Tap for Rematch!`, '#facc15');
                }
                return;
            }

            resetRally(winner === 'me' ? 'me' : 'ai');
        }

        function swingRacket(powerBonus) {
            if (!active || paused || !ball || servePause > 0) return;
            me.swingT = 0.22;
            const d = Math.hypot(ball.x - me.x, ball.y - me.y);
            if (d < 68 && ball.y > NET_Y + 6 && ball.lastHitter !== 'me') {
                const isSmash = powerBonus > 0.35;
                const aimOff = clamp((ball.x - me.x) / 36, -1.25, 1.25);
                const kAim = ((keys.right ? 1 : 0) - (keys.left ? 1 : 0)) * 0.55;
                const spd = 390 + powerBonus * 210 + Math.min(110, rally * 12);
                ball.vx = (aimOff + kAim) * 245;
                ball.vy = -spd;
                ball.vz = isSmash ? 115 : 155;
                ball.spin = clamp((aimOff + kAim) * 190, -240, 240);
                ball.smash = isSmash;
                ball.bounces = 0;
                ball.lastHitter = 'me';
                rally++;
                score += isSmash ? 35 : 15;
                shake = isSmash ? 8 : 3;
                playTone(isSmash ? 560 : 390, 0.09, isSmash ? 'square' : 'triangle', 0.13);
                burstParticles(particles, ball.x, ball.y, isSmash ? '#fde047' : '#38bdf8', isSmash ? 18 : 8, 220, 0.4);
                if (isSmash) {
                    popups.push({ x: me.x, y: me.y - 34, text: '⚡ TOPSPIN SMASH!', color: '#fde047', size: 18, life: 0.7, maxLife: 0.7 });
                }
                updateHud();
            } else {
                playSweep(320, 180, 0.08, 'sine', 0.06);
            }
        }

        function swingRacketP2(powerBonus) {
            if (!active || paused || !ball || servePause > 0) return;
            ai.swingT = 0.22;
            const d = Math.hypot(ball.x - ai.x, ball.y - ai.y);
            if (d < 68 && ball.y < NET_Y - 6 && ball.lastHitter !== 'ai') {
                const isSmash = powerBonus > 0.35;
                const aimOff = clamp((ball.x - ai.x) / 36, -1.25, 1.25);
                const kAim = ((keys2.right ? 1 : 0) - (keys2.left ? 1 : 0)) * 0.55;
                const spd = 390 + powerBonus * 210 + Math.min(110, rally * 12);
                ball.vx = (aimOff + kAim) * 245;
                ball.vy = spd;
                ball.vz = isSmash ? 115 : 155;
                ball.spin = clamp((aimOff + kAim) * 190, -240, 240);
                ball.smash = isSmash;
                ball.bounces = 0;
                ball.lastHitter = 'ai';
                rally++;
                shake = isSmash ? 8 : 3;
                playTone(isSmash ? 520 : 340, 0.09, isSmash ? 'square' : 'triangle', 0.13);
                burstParticles(particles, ball.x, ball.y, isSmash ? '#fde047' : '#f43f5e', isSmash ? 18 : 8, 220, 0.4);
                if (isSmash) {
                    popups.push({ x: ai.x, y: ai.y + 34, text: '⚡ P2 SMASH!', color: '#fde047', size: 18, life: 0.7, maxLife: 0.7 });
                }
                updateHud();
            } else {
                playSweep(300, 170, 0.08, 'sine', 0.06);
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; tier = 1; myPts = 0; aiPts = 0; rally = 0;
            shake = 0; netRipple = 0; ptrPos = null; ptr2Pos = null; p1PtrId = null; p2PtrId = null;
            particles = []; popups = [];
            syncPauseBtn(ID, false);
            resetRally('me');
            updateHud(is2P()
                ? '👥 2P TENNIS! P1 (Bottom): WASD + Space • P2 (Top): Arrows + Enter • First to 7!'
                : '🎾 Move with Mouse/WASD • Hold & Release Space/Click for charged ⚡ Topspin Smashes!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            syncPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ MATCH PAUSED', 'Press P or Resume to return to the court!', '#4ade80');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            const twoP = is2P();
            if (shake > 0) shake = Math.max(0, shake - dt * 28);
            if (netRipple > 0) netRipple = Math.max(0, netRipple - dt * 3);
            if (me.swingT > 0) me.swingT = Math.max(0, me.swingT - dt);
            if (ai.swingT > 0) ai.swingT = Math.max(0, ai.swingT - dt);

            if (onlineRole === 'guest') {
                if (ai.charging) ai.charge = Math.min(1, ai.charge + dt * 1.65);
                if (ptr2Pos) {
                    const tx2 = clamp(ptr2Pos.x, CL + 18, CR - 18);
                    const ty2 = clamp(ptr2Pos.y, CT + 12, NET_Y - 34);
                    ai.x += (tx2 - ai.x) * Math.min(1, dt * 12);
                    ai.y += (ty2 - ai.y) * Math.min(1, dt * 12);
                } else {
                    const k2x = (keys2.right ? 1 : 0) - (keys2.left ? 1 : 0);
                    const k2y = (keys2.down ? 1 : 0) - (keys2.up ? 1 : 0);
                    ai.x = clamp(ai.x + k2x * 340 * dt, CL + 18, CR - 18);
                    ai.y = clamp(ai.y + k2y * 290 * dt, CT + 12, NET_Y - 34);
                }
                return;
            }

            if (me.charging) me.charge = Math.min(1, me.charge + dt * 1.65);
            if (twoP && ai.charging) ai.charge = Math.min(1, ai.charge + dt * 1.65);

            // Player 1 movement (Bottom half)
            if (ptrPos) {
                const tx = clamp(ptrPos.x, CL + 18, CR - 18);
                const ty = clamp(ptrPos.y, NET_Y + 34, CB - 12);
                me.x += (tx - me.x) * Math.min(1, dt * 12);
                me.y += (ty - me.y) * Math.min(1, dt * 12);
            } else {
                const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
                const ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
                me.x = clamp(me.x + kx * 340 * dt, CL + 18, CR - 18);
                me.y = clamp(me.y + ky * 290 * dt, NET_Y + 34, CB - 12);
            }

            // Player 2 movement (Top half) in 2P mode!
            if (twoP) {
                if (ptr2Pos) {
                    const tx2 = clamp(ptr2Pos.x, CL + 18, CR - 18);
                    const ty2 = clamp(ptr2Pos.y, CT + 12, NET_Y - 34);
                    ai.x += (tx2 - ai.x) * Math.min(1, dt * 12);
                    ai.y += (ty2 - ai.y) * Math.min(1, dt * 12);
                } else {
                    const k2x = (keys2.right ? 1 : 0) - (keys2.left ? 1 : 0);
                    const k2y = (keys2.down ? 1 : 0) - (keys2.up ? 1 : 0);
                    ai.x = clamp(ai.x + k2x * 340 * dt, CL + 18, CR - 18);
                    ai.y = clamp(ai.y + k2y * 290 * dt, CT + 12, NET_Y - 34);
                }
            }

            if (servePause > 0) {
                servePause -= dt;
                return;
            }
            if (!ball) return;

            // Smart Pro AI positioning (1P only)
            if (!twoP) {
                const aiSpeed = Math.min(350, 175 + tier * 34);
                const aiTargetX = ball.vy < 0 ? clamp(ball.x + ball.vx * 0.14, CL + 22, CR - 22) : W / 2;
                const aiTargetY = ball.vy < 0 ? clamp(ball.y - 26, CT + 14, NET_Y - 40) : CT + 52;
                const adx = aiTargetX - ai.x, ady = aiTargetY - ai.y;
                const ad = Math.hypot(adx, ady) || 1;
                ai.x += (adx / ad) * Math.min(ad, aiSpeed * dt);
                ai.y += (ady / ad) * Math.min(ad, aiSpeed * 0.72 * dt);
            }

            // Ball physics
            const prevY = ball.y;
            ball.vx += ball.spin * dt * 0.45;
            ball.x += ball.vx * dt;
            ball.y += ball.vy * dt;
            ball.vz -= (ball.smash ? 520 : 390) * dt;
            ball.z += ball.vz * dt;

            if ((prevY < NET_Y && ball.y >= NET_Y) || (prevY > NET_Y && ball.y <= NET_Y)) {
                netRipple = 1;
            }

            // Court bounce
            if (ball.z <= 0) {
                ball.z = 0;
                ball.vz = Math.abs(ball.vz) * 0.72;
                ball.bounces++;
                playTone(230, 0.05, 'sine', 0.08);
                burstParticles(particles, ball.x, ball.y, '#e2e8f0', 4, 70, 0.2);

                const inBounds = ball.x >= CL - 8 && ball.x <= CR + 8 && ball.y >= CT - 8 && ball.y <= CB + 8;
                if (ball.bounces === 1 && !inBounds) {
                    scorePoint(ball.lastHitter === 'me' ? 'ai' : 'me', 'OUT!');
                    return;
                }
                if (ball.bounces >= 2) {
                    scorePoint(ball.y < NET_Y ? 'me' : 'ai', ball.y < NET_Y ? 'WINNER!' : 'DOUBLE BOUNCE');
                    return;
                }
            }

            // Auto gentle return on direct racket contact for P1
            if (ball.lastHitter !== 'me' && ball.y > NET_Y + 8 && Math.hypot(ball.x - me.x, ball.y - me.y) < 34) {
                swingRacket(me.charging ? me.charge : 0.15);
                me.charge = 0; me.charging = false;
            }

            // P2 auto gentle return (2P) or AI return check (1P)
            if (twoP) {
                if (ball.lastHitter !== 'ai' && ball.y < NET_Y - 8 && Math.hypot(ball.x - ai.x, ball.y - ai.y) < 34) {
                    swingRacketP2(ai.charging ? ai.charge : 0.15);
                    ai.charge = 0; ai.charging = false;
                }
            } else if (ball.lastHitter !== 'ai' && ball.y < NET_Y - 8 && Math.hypot(ball.x - ai.x, ball.y - ai.y) < 42) {
                ai.swingT = 0.22;
                const aimX = rand(CL + 44, CR - 44);
                const spd = 300 + tier * 36 + Math.min(90, rally * 10);
                const tFlight = Math.max(0.45, (CB - 65 - ball.y) / spd);
                ball.vx = clamp((aimX - ball.x) / tFlight, -240, 240);
                ball.vy = spd;
                ball.vz = 155;
                ball.spin = rand(-90, 90);
                ball.smash = false;
                ball.bounces = 0;
                ball.lastHitter = 'ai';
                rally++;
                playTone(330, 0.08, 'triangle', 0.11);
                burstParticles(particles, ball.x, ball.y, '#f43f5e', 7, 150, 0.3);
            }

            if (ball.y < -25) { scorePoint(ball.bounces >= 1 ? 'me' : 'ai', ball.bounces >= 1 ? 'ACE WINNER!' : 'LONG OUT!'); return; }
            if (ball.y > H + 25) { scorePoint(ball.bounces >= 1 ? 'ai' : 'me', ball.bounces >= 1 ? (twoP ? 'P2 WINNER!' : 'AI WINNER') : (twoP ? 'P2 OUT!' : 'AI OUT!')); return; }

            ball.trail.push({ x: ball.x, y: ball.y - ball.z * 0.55, smash: ball.smash });
            if (ball.trail.length > 14) ball.trail.shift();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));

            // Outer stadium green hard court apron
            ctx.fillStyle = '#064e3b';
            ctx.fillRect(0, 0, W, H);

            // Inner neon US Open Blue court
            const cw = CR - CL, ch = CB - CT;
            const cGrad = ctx.createLinearGradient(0, CT, 0, CB);
            cGrad.addColorStop(0, '#1d4ed8');
            cGrad.addColorStop(0.5, '#1e40af');
            cGrad.addColorStop(1, '#1d4ed8');
            ctx.fillStyle = cGrad;
            ctx.fillRect(CL, CT, cw, ch);

            // Crisp Court Lines
            ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
            ctx.lineWidth = 3;
            ctx.strokeRect(CL, CT, cw, ch);
            // Singles sidelines
            ctx.beginPath();
            ctx.moveTo(CL + 44, CT); ctx.lineTo(CL + 44, CB);
            ctx.moveTo(CR - 44, CT); ctx.lineTo(CR - 44, CB);
            // Service lines
            ctx.moveTo(CL + 44, CT + ch * 0.25); ctx.lineTo(CR - 44, CT + ch * 0.25);
            ctx.moveTo(CL + 44, CB - ch * 0.25); ctx.lineTo(CR - 44, CB - ch * 0.25);
            // Center service line
            ctx.moveTo(W / 2, CT + ch * 0.25); ctx.lineTo(W / 2, CB - ch * 0.25);
            ctx.stroke();

            // Net with ripple
            const rip = Math.sin(performance.now() * 0.05) * netRipple * 4;
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(CL - 14, NET_Y);
            ctx.quadraticCurveTo(W / 2, NET_Y + rip, CR + 14, NET_Y);
            ctx.stroke();
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath();
            ctx.arc(CL - 14, NET_Y, 6, 0, Math.PI * 2);
            ctx.arc(CR + 14, NET_Y, 6, 0, Math.PI * 2);
            ctx.fill();

            // AI Pro Cubie
            ctx.save();
            ctx.translate(ai.x, ai.y);
            // Racket
            ctx.strokeStyle = '#f43f5e';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(16, 4); ctx.lineTo(30, 12 + (ai.swingT > 0 ? 12 : 0));
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(34, 15 + (ai.swingT > 0 ? 14 : 0), 10, 7, 0.3, 0, Math.PI * 2);
            ctx.stroke();
            drawMiniCubie(ctx, 0, 0, 34, {
                body: '#7f1d1d',
                stickers: ['#ef4444', '#facc15', '#fb923c', '#ffffff']
            });
            ctx.restore();

            // Player Cubie + Charge Aura + Racket
            ctx.save();
            ctx.translate(me.x, me.y);
            if (me.charge > 0.08) {
                ctx.strokeStyle = me.charge > 0.6 ? '#fde047' : '#38bdf8';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(0, 0, 26 + me.charge * 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * me.charge);
                ctx.stroke();
            }
            if (me.swingT > 0) {
                ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
                ctx.lineWidth = 10;
                ctx.beginPath();
                ctx.arc(0, -10, 42, -2.2, -0.8);
                ctx.stroke();
            }
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(16, -6); ctx.lineTo(30, -16 - (me.swingT > 0 ? 12 : 0));
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(34, -20 - (me.swingT > 0 ? 14 : 0), 10, 7, -0.3, 0, Math.PI * 2);
            ctx.stroke();
            drawMiniCubie(ctx, 0, 0, 36, {
                useSkin: true,
                body: '#0f172a',
                stickers: ['#22d3ee', '#4ade80', '#fde047', '#3b82f6']
            });
            ctx.restore();

            // Tennis Ball + 3D Height Shadow + Trail
            if (ball) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
                ctx.beginPath();
                ctx.ellipse(ball.x, ball.y + 4, 8, 4.5, 0, 0, Math.PI * 2);
                ctx.fill();

                for (let i = 0; i < ball.trail.length; i++) {
                    const tr = ball.trail[i];
                    ctx.fillStyle = tr.smash
                        ? `rgba(250, 204, 21, ${(i / ball.trail.length) * 0.65})`
                        : `rgba(190, 242, 100, ${(i / ball.trail.length) * 0.45})`;
                    ctx.beginPath();
                    ctx.arc(tr.x, tr.y, 4 + (i / ball.trail.length) * 5, 0, Math.PI * 2);
                    ctx.fill();
                }

                const br = 8.5 + ball.z * 0.055;
if (!(global.CubeProps?.draw(ctx, 'tennis', ball.x, ball.y - ball.z * 0.55, br * 2.3, { angle: ball.y * 0.05 }))) {
                ctx.fillStyle = ball.smash ? '#fde047' : '#bef264';
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 1.6;
                ctx.beginPath();
                ctx.arc(ball.x, ball.y - ball.z * 0.55, br, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
}
            }

            // Scoreboard Pill on Left Sideline
            rrect(ctx, 12, 14, 92, 62, 10);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            ctx.fill();
            ctx.strokeStyle = '#4ade80';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.textAlign = 'center';
            ctx.fillStyle = '#94a3b8';
            ctx.font = '800 10px Outfit, sans-serif';
            ctx.fillText('FIRST TO 7', 58, 30);
            ctx.fillStyle = '#fde047';
            ctx.font = '900 24px DynaPuff, Outfit, sans-serif';
            ctx.fillText(`${myPts} - ${aiPts}`, 58, 58);

            updateAndDrawParticles(ctx, particles, 1 / 60, 220);
            updateAndDrawPopups(ctx, popups, 1 / 60);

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
            resetRally('me');
            updateHud(is2P()
                ? '👥 2P TENNIS! P1 (Bottom): WASD + Space • P2 (Top): Arrows + Enter • First to 7!'
                : '🎾 Move Cubie Pro (Mouse/WASD) • Hold & release Space/Click for charged ⚡ Topspin Smashes!');
            draw(
                is2P() ? '🎾 GRAND SLAM TENNIS — 2P!' : '🎾 GRAND SLAM TENNIS',
                is2P() ? 'P1 (Bottom): WASD+Space • P2 (Top): Arrows+Enter (or split touch) • First to 7!' : 'Move with Mouse/WASD • Tap/Hold Click or Space for Topspin Smashes! First to 7!',
                '#bef264'
            );
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) {
                if (onlineRole !== 'none' && global.CubeJoin) { global.CubeJoin.rematch(); return; }
                start(); return;
            }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (onlineRole === 'guest' || (onlineRole === 'none' && is2P() && pt.y < NET_Y)) {
                p2PtrId = e.pointerId; ptr2Pos = pt;
                ai.charging = true; ai.charge = 0.25;
            } else {
                p1PtrId = e.pointerId; ptrPos = pt;
                me.charging = true; me.charge = 0.25;
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            if (onlineRole === 'guest') { ptr2Pos = pt; return; }
            if (onlineRole === 'host') { ptrPos = pt; return; }
            if (is2P()) {
                if (e.pointerId === p2PtrId) ptr2Pos = pt;
                else if (e.pointerId === p1PtrId) ptrPos = pt;
            } else {
                ptrPos = pt;
            }
        });
        const endTennisPtr = (e) => {
            if (!active || paused) return;
            if (onlineRole === 'guest' || e.pointerId === p2PtrId) {
                if (ai.charging) {
                    if (onlineRole === 'guest') { guestSwingSeq++; guestSwingPow = ai.charge; ai.swingT = 0.22; if (global.CubeJoin) global.CubeJoin.pushNow(ID); }
                    else swingRacketP2(ai.charge);
                    ai.charging = false; ai.charge = 0;
                }
                p2PtrId = null; ptr2Pos = null;
            } else if (e.pointerId === p1PtrId || !is2P()) {
                if (me.charging) { swingRacket(me.charge); me.charging = false; me.charge = 0; }
                p1PtrId = null;
            }
        };
        canvas.addEventListener('pointerup', endTennisPtr);
        canvas.addEventListener('pointercancel', endTennisPtr);
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
            if (!active && (e.key === ' ' || (is2P() && e.key === 'Enter'))) {
                if (onlineRole !== 'none' && global.CubeJoin) global.CubeJoin.rematch();
                else start();
                return;
            }
            const k = e.key.toLowerCase();
            if (onlineRole === 'guest') {
                if (k === 'w' || e.key === 'ArrowUp') { keys2.up = true; ptr2Pos = null; }
                if (k === 's' || e.key === 'ArrowDown') { keys2.down = true; ptr2Pos = null; }
                if (k === 'a' || e.key === 'ArrowLeft') { keys2.left = true; ptr2Pos = null; }
                if (k === 'd' || e.key === 'ArrowRight') { keys2.right = true; ptr2Pos = null; }
                if ((e.key === ' ' || e.key === 'Enter' || k === 'f') && active && !paused && !ai.charging) { ai.charging = true; ai.charge = 0.22; }
                return;
            }
            if (onlineRole === 'host') {
                if (k === 'w' || e.key === 'ArrowUp') { keys.up = true; ptrPos = null; }
                if (k === 's' || e.key === 'ArrowDown') { keys.down = true; ptrPos = null; }
                if (k === 'a' || e.key === 'ArrowLeft') { keys.left = true; ptrPos = null; }
                if (k === 'd' || e.key === 'ArrowRight') { keys.right = true; ptrPos = null; }
                if ((e.key === ' ' || e.key === 'Enter' || k === 'f') && active && !paused && !me.charging) { me.charging = true; me.charge = 0.22; }
                return;
            }
            if (is2P()) {
                if (k === 'w') { keys.up = true; ptrPos = null; }
                if (k === 's') { keys.down = true; ptrPos = null; }
                if (k === 'a') { keys.left = true; ptrPos = null; }
                if (k === 'd') { keys.right = true; ptrPos = null; }
                if ((e.key === ' ' || k === 'f') && active && !paused && !me.charging) { me.charging = true; me.charge = 0.22; }
                if (e.key === 'ArrowUp') { keys2.up = true; ptr2Pos = null; }
                if (e.key === 'ArrowDown') { keys2.down = true; ptr2Pos = null; }
                if (e.key === 'ArrowLeft') { keys2.left = true; ptr2Pos = null; }
                if (e.key === 'ArrowRight') { keys2.right = true; ptr2Pos = null; }
                if ((e.key === 'Enter' || e.key === '/') && active && !paused && !ai.charging) { e.preventDefault(); ai.charging = true; ai.charge = 0.22; }
                return;
            }
            if (k === 'w' || e.key === 'ArrowUp') { keys.up = true; ptrPos = null; }
            if (k === 's' || e.key === 'ArrowDown') { keys.down = true; ptrPos = null; }
            if (k === 'a' || e.key === 'ArrowLeft') { keys.left = true; ptrPos = null; }
            if (k === 'd' || e.key === 'ArrowRight') { keys.right = true; ptrPos = null; }
            if (e.key === ' ' && active && !paused && !me.charging) { me.charging = true; me.charge = 0.22; }
        });
        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === 'w') { keys.up = false; keys2.up = false; }
            if (k === 's') { keys.down = false; keys2.down = false; }
            if (k === 'a') { keys.left = false; keys2.left = false; }
            if (k === 'd') { keys.right = false; keys2.right = false; }
            if (e.key === 'ArrowUp') { keys.up = false; keys2.up = false; }
            if (e.key === 'ArrowDown') { keys.down = false; keys2.down = false; }
            if (e.key === 'ArrowLeft') { keys.left = false; keys2.left = false; }
            if (e.key === 'ArrowRight') { keys.right = false; keys2.right = false; }
            if (onlineRole === 'guest' && (e.key === ' ' || e.key === 'Enter' || k === 'f') && ai.charging) {
                guestSwingSeq++; guestSwingPow = ai.charge; ai.swingT = 0.22;
                ai.charging = false; ai.charge = 0;
                if (global.CubeJoin) global.CubeJoin.pushNow(ID);
                return;
            }
            if ((e.key === ' ' || k === 'f' || (onlineRole === 'host' && e.key === 'Enter')) && me.charging) {
                swingRacket(me.charge);
                me.charging = false; me.charge = 0;
            }
            if ((e.key === 'Enter' || e.key === '/') && ai.charging) {
                swingRacketP2(ai.charge);
                ai.charging = false; ai.charge = 0;
            }
        });

        bindPackButtons(ID, start, togglePause);
        global.startTennisGame = start;
        global.togglePauseTennis = togglePause;
        if (global.Cube2P) global.Cube2P.mountToggle(ID, () => { if (!active) renderIdle(); else { updateHud(); draw(); } });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                title: '🎾 Pro Tennis',
                desc: 'Online 2-Player Grand Slam Tennis! Host (🔵 Bottom) vs Joiner (🔴 Top) • First to 7 points wins!',
                allowSolo: true,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role; onlineWinner = 0;
                    guestSwingSeq = 0; hostLastSwingSeq = 0;
                    start();
                    updateHud(onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔵 Bottom vs ${ctxInfo.peerName} (🔴 Top) • WASD/Arrows + Space!`
                        : `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔴 Top vs ${ctxInfo.peerName} (🔵 Bottom) • WASD/Arrows + Space!`);
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onLocal2P() { onlineRole = 'none'; start(); },
                onSolo() { onlineRole = 'none'; start(); },
                packHostState() {
                    return {
                        p1: [Math.round(me.x), Math.round(me.y), Number(me.swingT.toFixed(2))],
                        p2: [Math.round(ai.x), Math.round(ai.y), Number(ai.swingT.toFixed(2))],
                        b: ball ? [Math.round(ball.x), Math.round(ball.y), Math.round(ball.z), ball.smash ? 1 : 0] : null,
                        s1: myPts, s2: aiPts, rally, over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.p1)) { me.x = st.p1[0]; me.y = st.p1[1]; me.swingT = st.p1[2] || 0; }
                    if (Array.isArray(st.b)) {
                        if (!ball) ball = { x: st.b[0], y: st.b[1], z: st.b[2], vx: 0, vy: 0, vz: 0, spin: 0, smash: false, bounces: 0, lastHitter: 'me', trail: [] };
                        ball.x = st.b[0]; ball.y = st.b[1]; ball.z = st.b[2]; ball.smash = Boolean(st.b[3]);
                        ball.trail.push({ x: ball.x, y: ball.y - ball.z * 0.55, smash: ball.smash });
                        if (ball.trail.length > 10) ball.trail.shift();
                    }
                    if (typeof st.s1 === 'number') myPts = st.s1;
                    if (typeof st.s2 === 'number') aiPts = st.s2;
                    if (typeof st.rally === 'number') rally = st.rally;
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (st.win === 2) { safeCoins(15, 'Online 2P Tennis Win!', ID, true); safeConfetti(30); }
                        draw(st.win === 2 ? '🏆 YOU WIN! (P2)' : '🏆 PLAYER 1 WINS!', `Final Score ${myPts} - ${aiPts} • Press Rematch!`, st.win === 2 ? '#fb7185' : '#38bdf8');
                    }
                },
                packGuestInput() { return { x: Math.round(ai.x), y: Math.round(ai.y), swSeq: guestSwingSeq, swPow: Number(guestSwingPow.toFixed(2)) }; },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    if (typeof inp.x === 'number' && typeof inp.y === 'number') ptr2Pos = { x: inp.x, y: inp.y };
                    if (inp.swSeq && inp.swSeq > hostLastSwingSeq) { hostLastSwingSeq = inp.swSeq; swingRacketP2(Number(inp.swPow) || 0.25); }
                }
            });
        }
        global.__getTennisState = () => ({ active, is2P: is2P(), p1X: me.x, p1Y: me.y, p2X: ai.x, p2Y: ai.y, myPts, aiPts, _testStep(dt) { update(dt); draw(); } });
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 7: 🚲 STUNT BIKE FLIP (bmx)
    // Rolling neon stunt hills! Hold airborne for 1x/2x/3x Backflips & Turbo landings!
    // =========================================================================
    (function initBmxGame() {
        const ID = 'bmx';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_bmx_best';

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let lives = 3, combo = 1, totalFlips = 0, camX = 0;
        let bike = null, rings = [], particles = [], popups = [];
        let holdingFlip = false, holdingFront = false, shake = 0, nextRingX = 520;

        function hillY(wx) {
            return 338 + Math.sin(wx * 0.0068) * 68 + Math.sin(wx * 0.0155 + 1.1) * 28;
        }
        function hillSlope(wx) {
            return 0.0068 * 68 * Math.cos(wx * 0.0068) + 0.0155 * 28 * Math.cos(wx * 0.0155 + 1.1);
        }

        function resetBikeAt(wx) {
            const y = hillY(wx);
            const ang = Math.atan(hillSlope(wx));
            bike = {
                x: wx, y: y - 18, vx: 320, vy: 0,
                ang, angVel: 0,
                grounded: true,
                airRot: 0, flips: 0,
                turboT: 0, crashT: 0, wheelRot: 0
            };
        }

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', bike && bike.flips > 0 ? `🌀 ${bike.flips}x FLIP!` : `x${combo} • ${totalFlips} Flips`);
            setElText(ID + '-stat3', `${Math.floor((bike ? bike.x : 0) / 14)}m • ${'❤️'.repeat(Math.max(0, lives))}`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function triggerWipeout() {
            lives--;
            combo = 1;
            shake = 14;
            playSweep(240, 65, 0.3, 'sawtooth', 0.16);
            burstParticles(particles, bike.x - camX, bike.y, '#ef4444', 28, 280, 0.7);
            popups.push({ x: bike.x - camX, y: bike.y - 45, text: '💥 BAD LANDING — WIPEOUT!', color: '#f87171', size: 22, life: 1.1, maxLife: 1.1 });
            updateHud(`💥 Wipeout! Match the hill slope on landing! ${lives} lives left!`);
            if (lives <= 0) {
                active = false;
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                const coins = Math.min(45, Math.floor(score / 350) + totalFlips);
                if (coins > 0) safeCoins(coins, `🚲 Stunt Bike Flip (${totalFlips} Flips)`, ID, true);
                safeSfx('gameover');
                draw('🚲 WIPEOUT!', `Score: ${score} • ${totalFlips} Flips • Tap to Ride Again!`, '#f472b6');
                return;
            }
            bike.crashT = 0.75;
            bike.vx = 0; bike.vy = 0;
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; lives = 3; combo = 1; totalFlips = 0; camX = 0;
            rings = []; particles = []; popups = [];
            holdingFlip = false; holdingFront = false; shake = 0; nextRingX = 520;
            resetBikeAt(160);
            syncPauseBtn(ID, false);
            updateHud('🚲 Hold Space / Click to pedal & spin Backflips in mid-air! Release cleanly to land flat!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            syncPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ BMX STUNT PAUSED', 'Press P or Resume to keep flipping!', '#22d3ee');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (shake > 0) shake = Math.max(0, shake - dt * 28);
            if (!bike) return;

            if (bike.crashT > 0) {
                bike.crashT -= dt;
                if (bike.crashT <= 0) {
                    resetBikeAt(bike.x + 90);
                    bike.vx = 300;
                }
                return;
            }

            if (bike.turboT > 0) bike.turboT = Math.max(0, bike.turboT - dt);
            bike.wheelRot += bike.vx * dt * 0.08;

            // Spawn Neon Stunt Rings ahead
            while (nextRingX < bike.x + W + 240) {
                rings.push({ x: nextRingX, y: hillY(nextRingX) - rand(95, 165), collected: false });
                nextRingX += rand(320, 490);
            }
            rings = rings.filter(r => !r.collected && r.x > bike.x - 240);

            if (bike.grounded) {
                const slope = hillSlope(bike.x);
                const slopeAng = Math.atan(slope);
                const accel = (holdingFlip || holdingFront ? 340 : 140) + (bike.turboT > 0 ? 280 : 0);
                // Gravity along slope
                bike.vx += (accel + Math.sin(slopeAng) * 480) * dt;
                bike.vx = clamp(bike.vx, 220, bike.turboT > 0 ? 720 : 540);
                bike.x += bike.vx * Math.cos(slopeAng) * dt;
                const newGroundY = hillY(bike.x) - 18;
                const newSlope = hillSlope(bike.x);
                const newSlopeAng = Math.atan(newSlope);
                const slopeVy = bike.vx * Math.sin(slopeAng);

                // Launch off crest when terrain drops away faster than gravity
                const nextSlope = hillSlope(bike.x + 28);
                if (bike.vx > 315 && slope < -0.18 && nextSlope > slope + 0.08) {
                    bike.grounded = false;
                    bike.vy = Math.min(-210, slopeVy * 1.18 - 95);
                    bike.airRot = 0;
                    bike.flips = 0;
                    playSweep(210, 460, 0.14, 'triangle', 0.1);
                } else {
                    bike.y = newGroundY;
                    bike.vy = slopeVy;
                    bike.ang = lerp(bike.ang, newSlopeAng, Math.min(1, dt * 16));
                }
            } else {
                // Airborne stunt physics!
                bike.vy += 810 * dt;
                bike.x += bike.vx * dt;
                bike.y += bike.vy * dt;

                if (holdingFlip) {
                    const spin = -8.6 * dt; // Backflip!
                    bike.ang += spin;
                    bike.airRot += Math.abs(spin);
                } else if (holdingFront) {
                    const spin = 8.6 * dt; // Frontflip!
                    bike.ang += spin;
                    bike.airRot += Math.abs(spin);
                } else {
                    // Gently stabilize toward flat
                    const targetAng = Math.atan(hillSlope(bike.x));
                    const diff = Math.atan2(Math.sin(targetAng - bike.ang), Math.cos(targetAng - bike.ang));
                    bike.ang += diff * Math.min(1, dt * 3.2);
                }

                const completed = Math.floor((bike.airRot + 0.55) / (Math.PI * 2));
                if (completed > bike.flips) {
                    bike.flips = completed;
                    playTone(540 + bike.flips * 130, 0.11, 'triangle', 0.13);
                    burstParticles(particles, bike.x - camX, bike.y, '#fde047', 12, 180, 0.4);
                    popups.push({ x: bike.x - camX, y: bike.y - 42, text: `🌀 ${bike.flips}x FLIP!`, color: '#fde047', size: 21, life: 0.75, maxLife: 0.75 });
                }

                // Touchdown check
                const gY = hillY(bike.x) - 18;
                if (bike.y >= gY) {
                    bike.y = gY;
                    const slopeAng = Math.atan(hillSlope(bike.x));
                    const diff = Math.abs(Math.atan2(Math.sin(bike.ang - slopeAng), Math.cos(bike.ang - slopeAng)));

                    if (diff > 1.05) {
                        triggerWipeout();
                        return;
                    }
                    bike.grounded = true;
                    bike.ang = slopeAng;
                    if (bike.flips > 0) {
                        const perfect = diff < 0.42;
                        totalFlips += bike.flips;
                        combo = Math.min(8, combo + 1);
                        const pts = bike.flips * bike.flips * 220 * combo * (perfect ? 1.5 : 1);
                        score += Math.round(pts);
                        best = saveBestScore(BEST_KEY, score, ID + '-best');
                        if (perfect) {
                            bike.turboT = 1.65;
                            bike.vx = Math.min(700, bike.vx + 165);
                            safeCoins(bike.flips * 2, `🚲 ${bike.flips}x Turbo Flip!`, ID, true);
                        }
                        playTone(perfect ? 820 : 620, 0.14, 'triangle', 0.14);
                        burstParticles(particles, bike.x - camX, bike.y + 10, perfect ? '#fb923c' : '#4ade80', 20, 240, 0.5);
                        popups.push({
                            x: bike.x - camX, y: bike.y - 48,
                            text: perfect ? `🔥 TURBO ${bike.flips}x LANDING +${Math.round(pts)}!` : `✅ CLEAN ${bike.flips}x +${Math.round(pts)}!`,
                            color: perfect ? '#fde047' : '#4ade80',
                            size: 20, life: 1.0, maxLife: 1.0
                        });
                        updateHud(perfect ? `🔥 TURBO FLAME BOOST! ${bike.flips}x Flip Combo x${combo}!` : `✅ Clean ${bike.flips}x Landing!`);
                    }
                    bike.flips = 0;
                    bike.airRot = 0;
                }
            }

            // Turbo flame trail
            if (bike.turboT > 0) {
                particles.push({
                    x: bike.x - camX - 24, y: bike.y + 6,
                    vx: -180 + rand(-40, 20), vy: rand(-30, 30),
                    color: Math.random() < 0.5 ? '#fde047' : '#f97316',
                    size: 5, life: 0.28, maxLife: 0.28
                });
            }

            // Collect Neon Rings
            for (const r of rings) {
                if (!r.collected && Math.hypot(r.x - bike.x, r.y - bike.y) < 42) {
                    r.collected = true;
                    score += 150 * combo;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    playTone(880, 0.09, 'sine', 0.12);
                    burstParticles(particles, r.x - camX, r.y, '#22d3ee', 14, 190, 0.45);
                    popups.push({ x: r.x - camX, y: r.y - 20, text: `💍 RING +${150 * combo}`, color: '#22d3ee', size: 17, life: 0.7, maxLife: 0.7 });
                }
            }

            score += Math.floor(bike.vx * dt * 0.06);
            camX = bike.x - 190;
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake, shake));

            // Neon synthwave night sky
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#020617');
            sky.addColorStop(0.55, '#1e1b4b');
            sky.addColorStop(1, '#3b0764');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, W, H);

            // Distant mountains parallax
            ctx.fillStyle = 'rgba(49, 46, 129, 0.55)';
            ctx.beginPath();
            ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += 24) {
                const mx = x + camX * 0.15;
                ctx.lineTo(x, 225 - Math.abs(Math.sin(mx * 0.004)) * 95);
            }
            ctx.lineTo(W, H);
            ctx.closePath();
            ctx.fill();

            // Rolling Stunt Hills Fill + Glowing Cyan Crest
            ctx.beginPath();
            ctx.moveTo(0, H);
            for (let sx = 0; sx <= W; sx += 8) {
                ctx.lineTo(sx, hillY(camX + sx));
            }
            ctx.lineTo(W, H);
            ctx.closePath();
            const hGrad = ctx.createLinearGradient(0, 250, 0, H);
            hGrad.addColorStop(0, '#1e1b4b');
            hGrad.addColorStop(1, '#0f172a');
            ctx.fillStyle = hGrad;
            ctx.fill();

            // Grid stripes inside hill
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.2)';
            ctx.lineWidth = 2;
            const gOff = ((camX % 60) + 60) % 60;
            for (let sx = -gOff; sx < W + 60; sx += 60) {
                const gy = hillY(camX + sx);
                ctx.beginPath();
                ctx.moveTo(sx, gy); ctx.lineTo(sx, H);
                ctx.stroke();
            }

            // Neon Cyan Track Top Edge
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 6;
            ctx.beginPath();
            for (let sx = 0; sx <= W; sx += 8) {
                const y = hillY(camX + sx);
                if (sx === 0) ctx.moveTo(sx, y);
                else ctx.lineTo(sx, y);
            }
            ctx.stroke();

            // Floating Bonus Rings
            for (const r of rings) {
                const rx = r.x - camX;
                if (rx < -40 || rx > W + 40) continue;
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.arc(rx, r.y, 18, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = '#22d3ee';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(rx, r.y, 12, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Stunt BMX Bike + Cubie Rider
            if (bike && bike.crashT <= 0) {
                const bx = bike.x - camX, by = bike.y;
                ctx.save();
                ctx.translate(bx, by);
                ctx.rotate(bike.ang);

                // Turbo aura
                if (bike.turboT > 0) {
                    ctx.strokeStyle = '#fb923c';
                    ctx.lineWidth = 5;
                    ctx.beginPath();
                    ctx.arc(0, 0, 36, 0, Math.PI * 2);
                    ctx.stroke();
                }

                // Spoked Neon Wheels
                for (const wx of [-18, 18]) {
                    ctx.strokeStyle = '#22d3ee';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(wx, 10, 12, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.strokeStyle = '#94a3b8';
                    ctx.lineWidth = 1.5;
                    for (let k = 0; k < 4; k++) {
                        const a = bike.wheelRot + (k * Math.PI) / 4;
                        ctx.beginPath();
                        ctx.moveTo(wx - Math.cos(a) * 10, 10 - Math.sin(a) * 10);
                        ctx.lineTo(wx + Math.cos(a) * 10, 10 + Math.sin(a) * 10);
                        ctx.stroke();
                    }
                }

                // BMX Frame
                ctx.strokeStyle = '#f43f5e';
                ctx.lineWidth = 4;
                ctx.lineJoin = 'round';
                ctx.beginPath();
                ctx.moveTo(-18, 10);
                ctx.lineTo(-4, -6);
                ctx.lineTo(14, -10);
                ctx.lineTo(18, 10);
                ctx.moveTo(-4, -6);
                ctx.lineTo(2, 10);
                ctx.lineTo(14, -10);
                ctx.stroke();

                // Cubie Rider
                drawMiniCubie(ctx, -3, -22, 28, {
                    useSkin: true,
                    body: '#0f172a',
                    stickers: ['#fde047', '#22d3ee', '#f472b6', '#4ade80'],
                    lookX: 2
                });
                ctx.restore();
            }

            updateAndDrawParticles(ctx, particles, 1 / 60, 260);
            updateAndDrawPopups(ctx, popups, 1 / 60);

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
            camX = 0;
            resetBikeAt(185);
            rings = [{ x: 460, y: hillY(460) - 115, collected: false }];
            particles = []; popups = [];
            updateHud('🚲 Hold Click/Space while airborne to Backflip (1x/2x/3x!) • Release cleanly to match the slope!');
            draw('🚲 STUNT BIKE FLIP', 'Hold Click/Space to Pedal & Backflip in Air • Land flat for 🔥 Turbo Boost!', '#22d3ee');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            holdingFlip = true;
        });
        window.addEventListener('pointerup', () => { holdingFlip = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key)) e.preventDefault();
            if (!active && e.key === ' ') { start(); return; }
            if (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowUp') holdingFlip = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') holdingFront = true;
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === ' ' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'ArrowUp') holdingFlip = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') holdingFront = false;
        });

        bindPackButtons(ID, start, togglePause);
        global.startBmxGame = start;
        global.togglePauseBmx = togglePause;
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 8: 🏁 TURBO F1 CIRCUIT (f1)
    // Top-down neon Grand Prix! 5 AI racers, Nitro Boost pads, Slipstream & 3 Laps!
    // =========================================================================
    (function initF1Game() {
        const ID = 'f1';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_f1_best';
        const TOTAL_LAPS = 3;
        const ROAD_HALF = 43;

        // 3 Sweeping Neon Grand Prix Circuits!
        const CIRCUITS = [
            {
                name: 'Neon Monza',
                ctrl: [
                    [200, 92], [530, 92], [635, 165], [610, 265],
                    [465, 265], [440, 355], [565, 398], [210, 398],
                    [92, 330], [105, 165]
                ]
            },
            {
                name: 'Tokyo Chicane',
                ctrl: [
                    [165, 86], [565, 86], [638, 175], [545, 240],
                    [628, 345], [525, 405], [270, 385], [160, 402],
                    [82, 310], [175, 225], [88, 150]
                ]
            },
            {
                name: 'Cyber Monaco',
                ctrl: [
                    [220, 84], [555, 102], [632, 200], [560, 375],
                    [390, 402], [320, 290], [215, 398], [94, 340],
                    [110, 175]
                ]
            }
        ];

        const AI_STYLES = [
            { name: 'Red Bull', col: '#ef4444', pace: 0.96 },
            { name: 'Solar GT', col: '#facc15', pace: 0.92 },
            { name: 'Emerald', col: '#22c55e', pace: 0.89 },
            { name: 'Violet X', col: '#a855f7', pace: 0.85 },
            { name: 'Blaze', col: '#fb923c', pace: 0.82 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY);
        let gpIdx = 0, raceTime = 0, finishT = 0;
        let trackPts = [], boostPads = [];
        let cars = [], particles = [], popups = [];
        let keys = { up: false, down: false, left: false, right: false };
        let ptrDrag = null;
        let onlineRole = 'none', onlineSlot = 0, onlineRoster = [], onlineWinSlot = -1, onlineWinName = '';
        let guestInputs = Object.create(null);

        function buildCircuit(idx) {
            const c = CIRCUITS[idx % CIRCUITS.length];
            const cp = c.ctrl;
            const N = cp.length;
            trackPts = [];
            const segs = 16;
            for (let i = 0; i < N; i++) {
                const p0 = cp[(i - 1 + N) % N];
                const p1 = cp[i];
                const p2 = cp[(i + 1) % N];
                const p3 = cp[(i + 2) % N];
                for (let s = 0; s < segs; s++) {
                    const t = s / segs, t2 = t * t, t3 = t2 * t;
                    const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
                    const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
                    trackPts.push({ x, y });
                }
            }
            // Place 4 Nitro Boost Pads cleanly along circuit
            boostPads = [];
            for (let k = 0; k < 4; k++) {
                const pi = Math.floor(((k + 0.35) / 4) * trackPts.length) % trackPts.length;
                const pA = trackPts[pi], pB = trackPts[(pi + 1) % trackPts.length];
                boostPads.push({ x: pA.x, y: pA.y, ang: Math.atan2(pB.y - pA.y, pB.x - pA.x) });
            }
        }

        function nearestTrackIdx(x, y) {
            let bestI = 0, bestD = 1e9;
            for (let i = 0; i < trackPts.length; i++) {
                const dx = trackPts[i].x - x, dy = trackPts[i].y - y;
                const d = dx * dx + dy * dy;
                if (d < bestD) { bestD = d; bestI = i; }
            }
            return { idx: bestI, dist: Math.sqrt(bestD) };
        }

        function spawnGrid() {
            cars = [];
            const n = trackPts.length;
            const humCount = onlineRole !== 'none' ? Math.max(2, onlineRoster.length) : 1;
            for (let i = 0; i < 6; i++) {
                const isPlayer = (i === 5); // Host / Solo starts P6 (slot 0)
                // Guests replace AI cars 4, 3, 2 (slots 1, 2, 3)!
                const guestIdx = (onlineRole !== 'none' && !isPlayer && i >= 6 - humCount) ? (5 - i) : 0;
                const humanSlot = isPlayer ? 0 : (guestIdx > 0 ? guestIdx : -1);
                const rInfo = humanSlot >= 0 ? onlineRoster[humanSlot] : null;
                const startIdx = (n - 4 - i * 3 + n) % n;
                const pA = trackPts[startIdx], pB = trackPts[(startIdx + 1) % n];
                const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
                const nx = -Math.sin(ang), ny = Math.cos(ang);
                const lane = (i % 2 === 0 ? -13 : 13);
                cars.push({
                    isPlayer,
                    humanSlot,
                    name: humanSlot >= 0 ? String((rInfo && rInfo.name) || (isPlayer ? 'YOU' : ('P' + (humanSlot + 1)))).slice(0, 10) : AI_STYLES[i].name,
                    col: isPlayer ? '#22d3ee' : AI_STYLES[i].col,
                    pace: humanSlot >= 0 ? 1 : AI_STYLES[i].pace + gpIdx * 0.025,
                    x: pA.x + nx * lane,
                    y: pA.y + ny * lane,
                    ang,
                    spd: 0,
                    boostT: 0,
                    draftT: 0,
                    wp: startIdx,
                    lap: 1,
                    progress: 0,
                    maxWp: 0,
                    laneOff: lane * 0.85,
                    finished: false
                });
            }
        }

        function getMyCar() {
            if (onlineRole === 'guest') return cars.find(c => c.humanSlot === onlineSlot) || cars.find(c => c.isPlayer);
            return cars.find(c => c.isPlayer);
        }

        function getPlayerRank() {
            const me = getMyCar();
            if (!me) return 1;
            let rank = 1;
            for (const c of cars) {
                if (c !== me && c.progress > me.progress) rank++;
            }
            return rank;
        }

        function ordinal(r) { return r === 1 ? '1st' : r === 2 ? '2nd' : r === 3 ? '3rd' : r + 'th'; }

        function updateHud(msg) {
            const me = getMyCar();
            const rank = getPlayerRank();
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `${ordinal(rank)} / 6`);
            setElText(ID + '-stat3', `Lap ${Math.min(TOTAL_LAPS, me ? me.lap : 1)}/${TOTAL_LAPS} • ${raceTime.toFixed(1)}s`);
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; gpIdx = 0; raceTime = 0; finishT = 0; onlineWinSlot = -1; onlineWinName = '';
            particles = []; popups = []; ptrDrag = null;
            buildCircuit(gpIdx);
            spawnGrid();
            syncPauseBtn(ID, false);
            updateHud(onlineRole !== 'none'
                ? `🌐 ${onlineRoster.length}P F1 GRAND PRIX: ${CIRCUITS[0].name}! First human to finish ${TOTAL_LAPS} laps wins!`
                : `🏁 GP #1: ${CIRCUITS[0].name}! WASD/Arrows or Hold-Drag to steer • Hit blue ⚡ Nitro pads!`);
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            syncPauseBtn(ID, paused);
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                safeSfx('pause');
                draw('⏸️ RACE PAUSED', 'Press P or Resume to keep racing!', '#22d3ee');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (onlineRole === 'guest') {
                raceTime += dt;
                updateHud();
                return;
            }
            if (finishT > 0) {
                finishT -= dt;
                if (finishT <= 0) {
                    gpIdx++;
                    raceTime = 0;
                    buildCircuit(gpIdx);
                    spawnGrid();
                    updateHud(`🏁 GP #${gpIdx + 1}: ${CIRCUITS[gpIdx % CIRCUITS.length].name}! Go for P1!`);
                }
                return;
            }

            raceTime += dt;
            const N = trackPts.length;
            const me = cars.find(c => c.isPlayer);

            for (const c of cars) {
                if (c.boostT > 0) c.boostT = Math.max(0, c.boostT - dt);
                if (c.draftT > 0) c.draftT = Math.max(0, c.draftT - dt);

                const near = nearestTrackIdx(c.x, c.y);
                const onRoad = near.dist <= ROAD_HALF + 8;

                if (c.isPlayer || c.humanSlot > 0) {
                    let gas = 0, brake = 0, steer = 0;
                    if (c.isPlayer) {
                        gas = keys.up ? 1 : 0;
                        brake = keys.down ? 1 : 0;
                        steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
                        if (ptrDrag) {
                            gas = 1;
                            const wantAng = Math.atan2(ptrDrag.y - c.y, ptrDrag.x - c.x);
                            const diff = Math.atan2(Math.sin(wantAng - c.ang), Math.cos(wantAng - c.ang));
                            steer = clamp(diff * 2.2, -1, 1);
                        }
                    } else {
                        const gi = guestInputs[c.humanSlot] || { g: 0, b: 0, s: 0 };
                        gas = gi.g ? 1 : 0; brake = gi.b ? 1 : 0; steer = clamp(Number(gi.s) || 0, -1, 1);
                    }

                    // Slipstream drafting check
                    for (const other of cars) {
                        if (other === c) continue;
                        const dx = other.x - c.x, dy = other.y - c.y;
                        const d = Math.hypot(dx, dy);
                        if (d > 24 && d < 105) {
                            const dot = (dx * Math.cos(c.ang) + dy * Math.sin(c.ang)) / d;
                            if (dot > 0.84) {
                                c.draftT = 0.25;
                                break;
                            }
                        }
                    }

                    const maxSpd = (onRoad ? 245 : 135) * (c.boostT > 0 ? 1.44 : 1) * (c.draftT > 0 ? 1.18 : 1);
                    if (gas) c.spd = Math.min(maxSpd, c.spd + 290 * dt);
                    else if (brake) c.spd = Math.max(-70, c.spd - 360 * dt);
                    else c.spd = lerp(c.spd, 0, Math.min(1, dt * 2.2));
                    if (c.spd > maxSpd) c.spd = lerp(c.spd, maxSpd, Math.min(1, dt * 4));

                    const turnRate = (0.4 + Math.min(1, Math.abs(c.spd) / 140) * 0.6) * 3.45;
                    c.ang += steer * turnRate * dt;
                } else {
                    // Smart AI Racer waypoint following
                    const lookAhead = (near.idx + 7) % N;
                    const pT = trackPts[lookAhead], pNext = trackPts[(lookAhead + 1) % N];
                    const tAng = Math.atan2(pNext.y - pT.y, pNext.x - pT.x);
                    const tx = pT.x - Math.sin(tAng) * c.laneOff;
                    const ty = pT.y + Math.cos(tAng) * c.laneOff;
                    const wantAng = Math.atan2(ty - c.y, tx - c.x);
                    const diff = Math.atan2(Math.sin(wantAng - c.ang), Math.cos(wantAng - c.ang));
                    c.ang += clamp(diff, -4.4 * dt, 4.4 * dt);

                    // Light rubber-band so packs stay exciting!
                    const rb = me ? clamp((me.progress - c.progress) * 0.14, -18, 22) : 0;
                    const cornerSlow = Math.max(0.68, 1 - Math.abs(diff) * 0.35);
                    const aiMax = (228 * c.pace + rb) * cornerSlow * (c.boostT > 0 ? 1.32 : 1);
                    c.spd = lerp(c.spd, aiMax, Math.min(1, dt * 3.5));
                }

                c.x = clamp(c.x + Math.cos(c.ang) * c.spd * dt, 18, W - 18);
                c.y = clamp(c.y + Math.sin(c.ang) * c.spd * dt, 18, H - 18);

                // Nitro Boost Pad collision
                for (const pad of boostPads) {
                    if (Math.hypot(c.x - pad.x, c.y - pad.y) < 26 && c.boostT < 0.7) {
                        c.boostT = 1.15;
                        if (c.isPlayer) {
                            score += 75;
                            playSweep(320, 780, 0.16, 'sawtooth', 0.1);
                            burstParticles(particles, c.x, c.y, '#38bdf8', 12, 180, 0.4);
                            popups.push({ x: c.x, y: c.y - 22, text: '⚡ NITRO BOOST!', color: '#38bdf8', size: 16, life: 0.65, maxLife: 0.65 });
                        }
                    }
                }

                // Exhaust flames when boosting or drafting
                if ((c.boostT > 0 || (c.isPlayer && c.draftT > 0)) && Math.random() < 0.75) {
                    particles.push({
                        x: c.x - Math.cos(c.ang) * 14, y: c.y - Math.sin(c.ang) * 14,
                        vx: -Math.cos(c.ang) * 90 + rand(-25, 25), vy: -Math.sin(c.ang) * 90 + rand(-25, 25),
                        color: c.boostT > 0 ? '#38bdf8' : '#fde047', size: 3.5, life: 0.22, maxLife: 0.22
                    });
                }

                // Checkpoint & Lap counter (safe wrap detection around index 0)
                const oldIdx = c.wp;
                const newIdx = near.idx;
                let step = newIdx - oldIdx;
                if (step < -N * 0.5) step += N;
                if (step > N * 0.5) step -= N;
                if (step > 0 && step < 28) {
                    c.wp = newIdx;
                    if (oldIdx > N * 0.75 && newIdx < N * 0.25 && c.maxWp > N * 0.65) {
                        c.lap++;
                        c.maxWp = 0;
                        if (onlineRole === 'host' && c.humanSlot >= 0 && c.lap > TOTAL_LAPS) {
                            active = false; if (raf) cancelAnimationFrame(raf);
                            onlineWinSlot = c.humanSlot; onlineWinName = c.name;
                            const iWon = onlineWinSlot === 0;
                            if (iWon) { safeCoins(20, '🏁 Online F1 Grand Prix Win!', ID, false); safeConfetti(32); safeSfx('fanfare'); }
                            else safeSfx('gameover');
                            draw(iWon ? '🏆 YOU WON THE GRAND PRIX!' : `🏁 ${c.name} WON THE GP!`, `Time: ${raceTime.toFixed(1)}s • Press 🔄 Rematch!`, iWon ? '#fde047' : '#38bdf8');
                            return;
                        }
                        if (c.isPlayer && onlineRole === 'none') {
                            if (c.lap > TOTAL_LAPS) {
                                const rank = getPlayerRank();
                                const podiumPts = [1600, 1100, 750, 450, 280, 150][rank - 1] || 150;
                                const timeBonus = Math.max(0, Math.round((65 - raceTime) * 12));
                                score += podiumPts + timeBonus;
                                best = saveBestScore(BEST_KEY, score, ID + '-best');
                                const coins = rank === 1 ? 18 : (rank === 2 ? 12 : (rank === 3 ? 8 : 3));
                                safeCoins(coins, `🏁 F1 ${ordinal(rank)} Place (${CIRCUITS[gpIdx % CIRCUITS.length].name})`, ID, true);
                                if (rank <= 3) safeConfetti(rank === 1 ? 36 : 20);
                                safeSfx('fanfare');
                                popups.push({
                                    x: W / 2, y: H / 2 - 20,
                                    text: `🏆 FINISHED ${ordinal(rank)}! +${podiumPts + timeBonus} PTS!`,
                                    color: '#fde047', size: 26, life: 2.2, maxLife: 2.2
                                });
                                updateHud(`🏁 Checkered Flag! Finished ${ordinal(rank)} in ${raceTime.toFixed(1)}s (+${coins} Coins)! Next GP loading...`);
                                finishT = 2.4;
                                return;
                            } else {
                                score += 250;
                                playTone(740, 0.14, 'triangle', 0.14);
                                popups.push({ x: W / 2, y: 120, text: `🏁 LAP ${c.lap} / ${TOTAL_LAPS}!`, color: '#fde047', size: 24, life: 1.0, maxLife: 1.0 });
                            }
                        }
                    }
                    if (newIdx > c.maxWp) c.maxWp = newIdx;
                }
                c.progress = (c.lap - 1) * N + c.wp;
            }

            // Soft car-to-car bump resolution
            for (let i = 0; i < cars.length; i++) {
                for (let j = i + 1; j < cars.length; j++) {
                    const a = cars[i], b = cars[j];
                    const dx = b.x - a.x, dy = b.y - a.y;
                    const d = Math.hypot(dx, dy);
                    if (d > 0.1 && d < 22) {
                        const push = (22 - d) * 0.5;
                        const nx = dx / d, ny = dy / d;
                        a.x -= nx * push; a.y -= ny * push;
                        b.x += nx * push; b.y += ny * push;
                    }
                }
            }

            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            // Deep neon grass infield
            ctx.fillStyle = '#064e3b';
            ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'rgba(16, 185, 129, 0.08)';
            for (let gx = 0; gx < W; gx += 48) ctx.fillRect(gx, 0, 24, H);

            // Track spline path helper
            const traceTrack = () => {
                ctx.beginPath();
                for (let i = 0; i < trackPts.length; i++) {
                    if (i === 0) ctx.moveTo(trackPts[i].x, trackPts[i].y);
                    else ctx.lineTo(trackPts[i].x, trackPts[i].y);
                }
                ctx.closePath();
            };

            // Red/White Curbs border
            ctx.lineJoin = 'round'; ctx.lineCap = 'round';
            traceTrack();
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = ROAD_HALF * 2 + 12;
            ctx.stroke();
            traceTrack();
            ctx.strokeStyle = '#f8fafc';
            ctx.lineWidth = ROAD_HALF * 2 + 12;
            ctx.setLineDash([16, 16]);
            ctx.stroke();
            ctx.setLineDash([]);

            // Dark Asphalt
            traceTrack();
            ctx.strokeStyle = '#1e293b';
            ctx.lineWidth = ROAD_HALF * 2;
            ctx.stroke();

            // Center racing line dashes
            traceTrack();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
            ctx.lineWidth = 2;
            ctx.setLineDash([12, 16]);
            ctx.stroke();
            ctx.setLineDash([]);

            // Checkered Start/Finish Line at trackPts[0]
            if (trackPts.length > 2) {
                const p0 = trackPts[0], p1 = trackPts[1];
                const ang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
                ctx.save();
                ctx.translate(p0.x, p0.y);
                ctx.rotate(ang);
                for (let r = -ROAD_HALF; r < ROAD_HALF; r += 10) {
                    for (let c = 0; c < 2; c++) {
                        ctx.fillStyle = ((Math.floor((r + ROAD_HALF) / 10) + c) % 2 === 0) ? '#ffffff' : '#0f172a';
                        ctx.fillRect(-8 + c * 8, r, 8, 10);
                    }
                }
                ctx.restore();
            }

            // Blue Nitro Boost Pads
            for (const pad of boostPads) {
                ctx.save();
                ctx.translate(pad.x, pad.y);
                ctx.rotate(pad.ang);
                rrect(ctx, -18, -13, 36, 26, 6);
                ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
                ctx.fill();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2.5;
                ctx.stroke();
                ctx.fillStyle = '#e0f2fe';
                ctx.font = '900 14px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('⚡»', 0, 1);
                ctx.restore();
            }

            const carPic = (c) => { // a real racing car from above
                const mine = onlineRole !== 'none' ? (c.humanSlot === onlineSlot) : !!c.isPlayer;
                const sk = (mine && global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                if (mine && global.CubeProps?.ready()) { ctx.strokeStyle = 'rgba(253,224,71,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke(); }
                return global.CubeProps?.draw(ctx, 'racecar', 0, 0, 46, { colors: [sk ? sk.primary : c.col], angle: Math.PI / 2, shadow: 0.3 });
            };
            // F1 Cars
            for (const c of cars) {
                ctx.save();
                ctx.translate(c.x, c.y);
                ctx.rotate(c.ang);
                // Shadow
if (!(carPic(c))) {
                ctx.fillStyle = 'rgba(0,0,0,0.4)';
                rrect(ctx, -15, -7, 32, 18, 5);
                ctx.fill();
                // Front & Rear F1 Wings
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-16, -11, 5, 22);
                ctx.fillRect(11, -10, 4, 20);
                // Tires
                ctx.fillStyle = '#020617';
                ctx.fillRect(-12, -12, 8, 4); ctx.fillRect(-12, 8, 8, 4);
                ctx.fillRect(5, -11, 7, 4); ctx.fillRect(5, 7, 7, 4);
                // Sleek Chassis (uses equipped Cube Skin for player F1 car!)
                const isMyCar = onlineRole !== 'none' ? (c.humanSlot === onlineSlot) : !!c.isPlayer;
                const f1Sk = (isMyCar && global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                rrect(ctx, -14, -7, 28, 14, 5);
                ctx.fillStyle = f1Sk ? f1Sk.primary : c.col;
                ctx.fill();
                ctx.strokeStyle = f1Sk ? f1Sk.border : (c.isPlayer ? '#fde047' : '#0f172a');
                ctx.lineWidth = c.isPlayer ? 2 : 1.2;
                ctx.stroke();
                // Cockpit visor
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.ellipse(-1, 0, 6, 3.8, 0, 0, Math.PI * 2);
                ctx.fill();
}
                ctx.restore();
                if (onlineRole !== 'none' && c.humanSlot >= 0) {
                    const isMe = c.humanSlot === onlineSlot;
                    const lbl = isMe ? 'YOU' : ('👥 ' + c.name);
                    const tw = Math.max(36, lbl.length * 6.5 + 10);
                    ctx.save();
                    ctx.fillStyle = isMe ? '#0284c7' : '#d97706';
                    rrect(ctx, c.x - tw / 2, c.y - 26, tw, 13, 6); ctx.fill();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 10px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(lbl, c.x, c.y - 16);
                    ctx.restore();
                }
            }

            // Mini Circuit Badge
            const me = getMyCar();
            rrect(ctx, 14, 12, 236, 34, 10);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.textAlign = 'left';
            ctx.fillStyle = '#fde047';
            ctx.font = '900 13px Outfit, sans-serif';
            ctx.fillText(`🏁 ${CIRCUITS[gpIdx % CIRCUITS.length].name}  •  ${ordinal(getPlayerRank())}/6`, 26, 33);

            if (me && me.draftT > 0) {
                rrect(ctx, W / 2 - 86, 12, 172, 30, 15);
                ctx.fillStyle = 'rgba(250, 204, 21, 0.9)';
                ctx.fill();
                ctx.textAlign = 'center';
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 13px DynaPuff, Outfit, sans-serif';
                ctx.fillText('💨 SLIPSTREAM DRAFT!', W / 2, 31);
            }

            updateAndDrawParticles(ctx, particles, 1 / 60, 0);
            updateAndDrawPopups(ctx, popups, 1 / 60);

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
            gpIdx = 0; raceTime = 0;
            buildCircuit(0);
            spawnGrid();
            particles = []; popups = [];
            updateHud('🏁 Steer with WASD/Arrows or Hold & Drag • Hit blue ⚡ Nitro pads & draft behind rivals!');
            draw('🏁 TURBO F1 CIRCUIT', 'WASD/Arrows or Drag to Steer • 3 Laps • Nitro Pads & Slipstream Drafting!', '#38bdf8');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            ptrDrag = getCanvasPoint(canvas, e);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !ptrDrag) return;
            ptrDrag = getCanvasPoint(canvas, e);
        });
        window.addEventListener('pointerup', () => { ptrDrag = null; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
            if (!active && e.key === ' ') { start(); return; }
            const k = e.key.toLowerCase();
            if (k === 'w' || e.key === 'ArrowUp') keys.up = true;
            if (k === 's' || e.key === 'ArrowDown') keys.down = true;
            if (k === 'a' || e.key === 'ArrowLeft') keys.left = true;
            if (k === 'd' || e.key === 'ArrowRight') keys.right = true;
        });
        window.addEventListener('keyup', (e) => {
            const k = e.key.toLowerCase();
            if (k === 'w' || e.key === 'ArrowUp') keys.up = false;
            if (k === 's' || e.key === 'ArrowDown') keys.down = false;
            if (k === 'a' || e.key === 'ArrowLeft') keys.left = false;
            if (k === 'd' || e.key === 'ArrowRight') keys.right = false;
        });

        bindPackButtons(ID, start, togglePause);
        global.startF1Game = start;
        global.togglePauseF1 = togglePause;
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                allowMultiCount: true,
                allowLocal2P: false,
                soloLabel: '🤖 Solo vs AI Racers',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role === 'host' ? 'host' : 'guest';
                    onlineSlot = typeof ctxInfo.slot === 'number' ? ctxInfo.slot : (onlineRole === 'host' ? 0 : 1);
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    guestInputs = Object.create(null);
                    start();
                },
                onStopMatch() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onSolo() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; start(); },
                packHostState() {
                    return {
                        gp: gpIdx, rt: Number(raceTime.toFixed(1)),
                        cs: cars.map(c => [Math.round(c.x), Math.round(c.y), Number(c.ang.toFixed(2)), c.lap, c.progress, c.humanSlot, c.name, Number(c.boostT.toFixed(1)), Number(c.draftT.toFixed(1))]),
                        over: !active && onlineWinSlot >= 0, win: onlineWinSlot, wn: onlineWinName
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.gp === 'number' && st.gp !== gpIdx) { gpIdx = st.gp; buildCircuit(gpIdx); }
                    if (typeof st.rt === 'number') raceTime = st.rt;
                    if (Array.isArray(st.cs)) {
                        for (let i = 0; i < Math.min(cars.length, st.cs.length); i++) {
                            const r = st.cs[i];
                            cars[i].x = r[0]; cars[i].y = r[1]; cars[i].ang = r[2]; cars[i].lap = r[3]; cars[i].progress = r[4];
                            cars[i].humanSlot = r[5]; if (r[6]) cars[i].name = r[6]; cars[i].boostT = r[7] || 0; cars[i].draftT = r[8] || 0;
                        }
                    }
                    updateHud();
                    if (st.over && active) {
                        active = false; if (raf) cancelAnimationFrame(raf);
                        const iWon = st.win === onlineSlot;
                        if (iWon) { safeCoins(20, '🏁 Online F1 Grand Prix Win!', ID, false); safeConfetti(32); safeSfx('fanfare'); }
                        else safeSfx('gameover');
                        draw(iWon ? '🏆 YOU WON THE GRAND PRIX!' : `🏁 ${st.wn || 'HOST'} WON THE GP!`, `Time: ${raceTime.toFixed(1)}s • Press 🔄 Rematch!`, iWon ? '#fde047' : '#38bdf8');
                    }
                },
                packGuestInput() {
                    let g = keys.up ? 1 : 0, b = keys.down ? 1 : 0, s = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
                    const myC = getMyCar();
                    if (ptrDrag && myC) {
                        g = 1;
                        const wantAng = Math.atan2(ptrDrag.y - myC.y, ptrDrag.x - myC.x);
                        const diff = Math.atan2(Math.sin(wantAng - myC.ang), Math.cos(wantAng - myC.ang));
                        s = clamp(diff * 2.2, -1, 1);
                    }
                    return { g, b, s: Number(s.toFixed(2)) };
                },
                applyGuestInput(inp, slot) {
                    if (!inp || onlineRole !== 'host') return;
                    guestInputs[slot || 1] = { g: inp.g ? 1 : 0, b: inp.b ? 1 : 0, s: Number(inp.s) || 0 };
                }
            });
        }
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 9: 🎯 PRO 501 DARTS (DUAL-AXIS OSCILLATING PRECISION DARTS!)
    // =========================================================================
    (function initDartsGame() {
        const ID = 'darts';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const CX = W / 2, CY = H / 2 + 6, BR = 178;
        const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, target = 120, roundPts = 0, dartsLeft = 3;
        let phase = 'aimX', aimX = CX, aimY = CY, phaseT = 0, stuckDarts = [], pops = [];

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Rd ${round} (${roundPts}/${target})`);
            setElText(ID + '-stat3', '🎯'.repeat(Math.max(0, dartsLeft)));
            setElText(ID + '-best', best);
        }
        function scoreDart(x, y) {
            const dx = x - CX, dy = y - CY, d = Math.hypot(dx, dy);
            if (d <= 14) return { pts: 50, lbl: '🎯 BULLSEYE +50!' };
            if (d <= 30) return { pts: 25, lbl: '🟢 OUTER BULL +25!' };
            if (d > BR) return { pts: 0, lbl: 'MISS!' };
            let ang = Math.atan2(dy, dx) + Math.PI / 2 + Math.PI / 20;
            if (ang < 0) ang += Math.PI * 2;
            const sec = SECTORS[Math.floor((ang / (Math.PI * 2)) * 20) % 20];
            if (d >= BR * 0.56 && d <= BR * 0.66) return { pts: sec * 3, lbl: `🔥 TRIPLE ${sec} (+${sec * 3})!` };
            if (d >= BR * 0.88 && d <= BR) return { pts: sec * 2, lbl: `⚡ DOUBLE ${sec} (+${sec * 2})!` };
            return { pts: sec, lbl: `+${sec}` };
        }
        function lockAxis() {
            if (!active || paused) return;
            if (phase === 'aimX') {
                phase = 'aimY'; phaseT = 0; playTone(520, 0.08, 'triangle', 0.14);
            } else if (phase === 'aimY') {
                const res = scoreDart(aimX, aimY);
                stuckDarts.push({ x: aimX, y: aimY });
                roundPts += res.pts; score += res.pts; dartsLeft--;
                if (res.pts >= 50) { safeSfx('fanfare'); safeCoins(5, res.lbl, ID); }
                else if (res.pts > 0) safeSfx('score');
                else safeSfx('bonk');
                pops.push({ x: aimX, y: aimY - 18, txt: res.lbl, col: res.pts >= 40 ? '#fde047' : '#38bdf8', life: 1.0 });
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                phase = 'aimX'; phaseT = 0;
                if (roundPts >= target) {
                    const bonus = 60 + dartsLeft * 40; score += bonus; round++;
                    target = 100 + round * 30; roundPts = 0; dartsLeft = 3; stuckDarts = [];
                    safeCoins(12, `Darts Round ${round - 1} Clear!`, ID, false); safeConfetti(28);
                    pops.push({ x: CX, y: 70, txt: `🏆 ROUND CLEAR +${bonus}!`, col: '#4ade80', life: 1.3 });
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                } else if (dartsLeft <= 0) {
                    active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                    safeSfx('gameover'); draw('🎯 OUT OF DARTS!', `Needed ${target} (Got ${roundPts}) • Total: ${score} • Tap to Retry!`, '#facc15');
                }
                updateHud();
            }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; round = 1; target = 100; roundPts = 0; dartsLeft = 3;
            phase = 'aimX'; phaseT = 0; stuckDarts = []; pops = [];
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
                safeSfx('pause'); draw('⏸️ DARTS PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            const spd = 2.4 + Math.min(2.6, round * 0.28);
            phaseT += dt * spd;
            if (phase === 'aimX') aimX = CX + Math.sin(phaseT) * (BR + 12);
            else aimY = CY + Math.sin(phaseT * 1.15) * (BR + 12);
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 28 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#020617'; ctx.beginPath(); ctx.arc(CX, CY, BR + 22, 0, Math.PI * 2); ctx.fill();
            for (let i = 0; i < 20; i++) {
                const a0 = -Math.PI / 2 - Math.PI / 20 + (i / 20) * Math.PI * 2, a1 = a0 + Math.PI / 10;
                const drawArc = (r0, r1, col) => {
                    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(CX, CY, r1, a0, a1); ctx.arc(CX, CY, r0, a1, a0, true); ctx.closePath(); ctx.fill();
                };
                drawArc(30, BR, i % 2 === 0 ? '#1e293b' : '#f8fafc');
                drawArc(BR * 0.56, BR * 0.66, i % 2 === 0 ? '#ef4444' : '#22c55e');
                drawArc(BR * 0.88, BR, i % 2 === 0 ? '#ef4444' : '#22c55e');
                const ma = (a0 + a1) / 2;
                ctx.fillStyle = '#fde047'; ctx.font = '800 12px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText(String(SECTORS[i]), CX + Math.cos(ma) * (BR + 11), CY + Math.sin(ma) * (BR + 11));
            }
            ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.arc(CX, CY, 30, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(CX, CY, 14, 0, Math.PI * 2); ctx.fill();
            for (const d of stuckDarts) {
                ctx.fillStyle = '#38bdf8'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(d.x, d.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            if (active && !paused) {
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.moveTo(aimX, CY - BR - 20); ctx.lineTo(aimX, CY + BR + 20); ctx.stroke();
                if (phase === 'aimY') {
                    ctx.strokeStyle = '#38bdf8';
                    ctx.beginPath(); ctx.moveTo(CX - BR - 20, aimY); ctx.lineTo(CX + BR + 20, aimY); ctx.stroke();
                }
            }
            ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            ctx.textBaseline = 'alphabetic';
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#facc15');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) startGame(); else lockAxis(); });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!active) startGame(); else lockAxis(); }
        });
        function renderIdle() { draw('🎯 PRO 501 DARTS', 'Tap twice to lock X & Y crosshairs — hit Bullseyes & Triple-20s!', '#facc15'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 10: 🥋 TIMBER CHOP BLITZ (LIGHTNING LEFT/RIGHT KARATE CHOP!)
    // =========================================================================
    (function initKarateGame() {
        const ID = 'karate';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), side = -1, fury = 100, chopAnim = 0, shake = 0;
        let logs = [], flying = [], pops = [];

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'x' + Math.max(1, Math.floor(score / 15) + 1));
            setElText(ID + '-stat3', Math.round(fury) + '%');
            setElText(ID + '-best', best);
        }
        function makeLog(prevBranch) {
            if (prevBranch !== 0) return { branch: 0, col: '#92400e' };
            const r = Math.random();
            return { branch: r < 0.38 ? -1 : (r < 0.76 ? 1 : 0), col: Math.random() < 0.5 ? '#b45309' : '#92400e' };
        }
        function chop(dir) {
            if (!active || paused) return;
            side = dir; chopAnim = 0.12;
            if (logs[0].branch === side) {
                active = false; shake = 0.3; best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeSfx('gameover'); draw('💥 BONKED BY BRANCH!', `Chops: ${score} • Best: ${best} • Tap to Retry!`, '#f87171');
                return;
            }
            const chopped = logs.shift();
            flying.push({ x: W / 2, y: H - 105, vx: -side * 420, vy: -140, rot: 0, vr: -side * 10, col: chopped.col });
            logs.push(makeLog(logs[logs.length - 1].branch));
            score++; fury = Math.min(100, fury + 11);
            playTone(260 + Math.min(340, score * 3), 0.06, 'square', 0.12);
            if (logs[0].branch === side) {
                active = false; shake = 0.3; best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeSfx('gameover'); draw('💥 BRANCH HIT YOU!', `Chops: ${score} • Best: ${best} • Tap to Retry!`, '#f87171');
                return;
            }
            if (score % 20 === 0) {
                safeCoins(5, `Timber Chop ${score}!`, ID);
                pops.push({ x: W / 2, y: H - 180, txt: `🔥 ${score} CHOPS! +5 💰`, col: '#fde047', life: 0.9 });
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; side = -1; fury = 100; chopAnim = 0; shake = 0;
            logs = [{ branch: 0, col: '#b45309' }, { branch: 0, col: '#92400e' }];
            for (let i = 0; i < 8; i++) logs.push(makeLog(logs[logs.length - 1].branch));
            flying = []; pops = [];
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
                safeSfx('pause'); draw('⏸️ TIMBER CHOP PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (chopAnim > 0) chopAnim -= dt;
            if (shake > 0) shake -= dt;
            const drain = 15 + Math.min(34, score * 0.25);
            fury -= drain * dt;
            if (fury <= 0) {
                fury = 0; active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeSfx('gameover'); draw('⏱️ FURY RAN OUT!', `Chops: ${score} • Best: ${best} • Tap to Retry!`, '#fb923c');
                return;
            }
            for (let i = flying.length - 1; i >= 0; i--) {
                const f = flying[i]; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 650 * dt; f.rot += f.vr * dt;
                if (f.y > H + 60) flying.splice(i, 1);
            }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 34 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
            updateHud();
        }
        function draw(ot, os, oc) {
            ctx.save();
            if (shake > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#0f172a'); g.addColorStop(0.75, '#1e3a8a'); g.addColorStop(1, '#14532d');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#166534'; ctx.fillRect(0, H - 64, W, 64);
            // Fury Bar
            ctx.fillStyle = '#1e293b'; ctx.fillRect(W / 2 - 140, 18, 280, 18);
            ctx.fillStyle = fury > 35 ? '#fb923c' : '#ef4444'; ctx.fillRect(W / 2 - 140, 18, 280 * (fury / 100), 18);
            ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.strokeRect(W / 2 - 140, 18, 280, 18);
            const trunk = (x, y, w, h, col) => { // a round log: dark bark at the sides, light in the middle, knots
                if (!global.CubeProps?.ready()) return false;
                const lg = ctx.createLinearGradient(x, 0, x + w, 0);
                lg.addColorStop(0, '#2f1a0c'); lg.addColorStop(0.18, '#6b4021'); lg.addColorStop(0.40, '#a86c3a'); lg.addColorStop(0.62, '#8a552b'); lg.addColorStop(1, '#2a160a');
                ctx.fillStyle = lg; ctx.fillRect(x, y, w, h);
                ctx.globalAlpha = 0.18; ctx.fillStyle = col; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
                ctx.strokeStyle = 'rgba(30,14,4,0.42)'; ctx.lineWidth = 1.6; ctx.beginPath();
                for (let k = 1; k < 9; k++) { const gx = x + w * k / 9; ctx.moveTo(gx, y); ctx.bezierCurveTo(gx + 4, y + h * 0.35, gx - 4, y + h * 0.65, gx + (k % 3) - 1, y + h); } ctx.stroke();
                ctx.fillStyle = 'rgba(20,8,2,0.55)'; ctx.fillRect(x, y + h - 2.5, w, 2.5); ctx.fillStyle = 'rgba(255,220,170,0.22)'; ctx.fillRect(x, y, w, 2);
                return true;
            };
            // Totem Trunk
            for (let i = 0; i < logs.length; i++) {
                const l = logs[i], ly = H - 120 - i * 54;
if (!(trunk(W / 2 - 42, ly, 84, 54, l.col))) {
                ctx.fillStyle = l.col; ctx.strokeStyle = '#451a03'; ctx.lineWidth = 3;
                ctx.fillRect(W / 2 - 42, ly, 84, 54); ctx.strokeRect(W / 2 - 42, ly, 84, 54);
}
                if (l.branch !== 0) {
                    const bx = l.branch < 0 ? W / 2 - 142 : W / 2 + 42;
if (!(global.CubeProps?.ready() && (global.CubeProps.bar(ctx, l.branch < 0 ? bx + 24 : bx, ly + 19, 76, 14, '#7a4a22'), [0, 1, 2].every(k => global.CubeProps.draw(ctx, 'tree', bx + (l.branch < 0 ? 16 + k * 16 : 84 - k * 16), ly + 20 + (k % 2) * 8, 50, { angle: l.branch * 1.35 }))))) {
                    ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#14532d';
                    ctx.beginPath(); ctx.roundRect(bx, ly + 14, 100, 24, 8); ctx.fill(); ctx.stroke();
}
                }
            }
            for (const f of flying) {
                ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot);
                if (!trunk(-38, -22, 76, 44, f.col)) { ctx.fillStyle = f.col; ctx.fillRect(-38, -22, 76, 44); } ctx.restore();
            }
            // Karate Cubie
            const px = W / 2 + side * 98 + (chopAnim > 0 ? -side * 22 : 0);
            drawMiniCubie(ctx, px, H - 94, 48, { useSkin: true, body: '#ef4444', stickers: ['#ffffff', '#fde047', '#ef4444', '#1e293b'] });
            ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.font = '900 18px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('◀ TAP LEFT', 120, H - 24); ctx.fillText('TAP RIGHT ▶', W - 120, H - 24);
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.font = '900 18px Outfit, sans-serif'; ctx.fillText(pp.txt, pp.x, pp.y); }
            ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#fb923c');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            const pt = getCanvasPoint(canvas, e); chop(pt.x < W / 2 ? -1 : 1);
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space' && !active) { e.preventDefault(); startGame(); return; }
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); if (!active) startGame(); else chop(-1); }
            if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); if (!active) startGame(); else chop(1); }
        });
        function renderIdle() { draw('🥋 TIMBER CHOP BLITZ', 'Tap Left / Right rapidly to chop the totem & dodge branches!', '#fb923c'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 11: 🥌 ICE CURLING CLASH (SLIDE, SWEEP & KNOCKOUT CURLING!)
    // =========================================================================
    (function initCurlingGame() {
        const ID = 'curling';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const HX = 560, HY = H / 2;
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), endNum = 1, stonesLeft = 4, sweepBoost = 0;
        let stones = [], cur = null, drag = null, pops = [];
        let onlineRole = 'none', onlineRoster = [], onlineTurn = 0, bluePts = 0, redPts = 0, onlineWinner = 0;
        let guestThrowSeq = 0, hostLastThrowSeq = 0, guestSweepSeq = 0, hostLastSweepSeq = 0, guestThrowVec = { vx: 0, vy: 0 };

        function updateHud() {
            setElText(ID + '-score', onlineRole !== 'none' ? `🔵${bluePts}-${redPts}🔴` : score);
            setElText(ID + '-stat2', onlineRole !== 'none' ? `End ${endNum}/3` : ('End ' + endNum));
            setElText(ID + '-stat3', '🥌'.repeat(Math.max(0, stonesLeft)));
            setElText(ID + '-best', best);
        }
        function setupEnd() {
            stones = []; cur = null; drag = null;
            if (onlineRole !== 'none') {
                stonesLeft = 8;
                onlineTurn = (endNum % 2 === 1) ? 0 : 1;
                spawnPlayerStone();
                return;
            }
            stonesLeft = 4;
            // Place 3 AI red stones near the House
            for (let i = 0; i < 3; i++) {
                const a = Math.random() * Math.PI * 2, d = 22 + Math.random() * 82;
                stones.push({ x: HX + Math.cos(a) * d, y: HY + Math.sin(a) * d, vx: 0, vy: 0, team: 'ai', r: 18 });
            }
            spawnPlayerStone();
        }
        function spawnPlayerStone() {
            const tm = (onlineRole !== 'none' && onlineTurn === 1) ? 'ai' : 'player';
            cur = { x: 110, y: HY, vx: 0, vy: 0, team: tm, r: 18, thrown: false };
            stones.push(cur); updateHud();
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; endNum = 1; bluePts = 0; redPts = 0; onlineWinner = 0; pops = []; setupEnd();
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
                safeSfx('pause'); draw('⏸️ CURLING PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (onlineRole === 'guest') {
                if (sweepBoost > 0) sweepBoost = Math.max(0, sweepBoost - dt);
                for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 24 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
                return;
            }
            if (sweepBoost > 0) sweepBoost = Math.max(0, sweepBoost - dt);
            let anyMoving = false;
            for (const s of stones) {
                if (Math.hypot(s.vx, s.vy) > 4) {
                    anyMoving = true;
                    s.x += s.vx * dt; s.y += s.vy * dt;
                    const fric = (s === cur && sweepBoost > 0) ? 0.991 : 0.978;
                    const f = Math.pow(fric, dt * 60);
                    s.vx *= f; s.vy *= f;
                    if (s.y < 42) { s.y = 42; s.vy *= -0.6; }
                    if (s.y > H - 42) { s.y = H - 42; s.vy *= -0.6; }
                } else { s.vx = 0; s.vy = 0; }
            }
            // Elastic stone-stone collisions
            for (let i = 0; i < stones.length; i++) {
                for (let j = i + 1; j < stones.length; j++) {
                    const a = stones[i], b = stones[j];
                    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
                    if (d > 0 && d < a.r + b.r) {
                        const nx = dx / d, ny = dy / d, ov = (a.r + b.r - d) / 2;
                        a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
                        const dvx = a.vx - b.vx, dvy = a.vy - b.vy, dot = dvx * nx + dvy * ny;
                        if (dot > 0) {
                            a.vx -= dot * nx * 0.92; a.vy -= dot * ny * 0.92;
                            b.vx += dot * nx * 0.92; b.vy += dot * ny * 0.92;
                            playTone(300, 0.08, 'triangle', 0.14);
                        }
                    }
                }
            }
            stones = stones.filter(s => s.x > -30 && s.x < W + 40);
            if (cur && cur.thrown && !anyMoving) {
                cur = null; stonesLeft--;
                if (stonesLeft > 0) {
                    if (onlineRole === 'host') onlineTurn = 1 - onlineTurn;
                    spawnPlayerStone();
                } else {
                    // Score the End!
                    const aiMin = Math.min(999, ...stones.filter(s => s.team === 'ai').map(s => Math.hypot(s.x - HX, s.y - HY)));
                    const plMin = Math.min(999, ...stones.filter(s => s.team === 'player').map(s => Math.hypot(s.x - HX, s.y - HY)));
                    let endPts = 0, redEndPts = 0;
                    for (const s of stones) {
                        const d = Math.hypot(s.x - HX, s.y - HY);
                        if (s.team === 'player' && d < 115 && d < aiMin) endPts += d < 28 ? 150 : (d < 70 ? 100 : 60);
                        if (s.team === 'ai' && d < 115 && d < plMin) redEndPts += d < 28 ? 150 : (d < 70 ? 100 : 60);
                    }
                    if (onlineRole === 'host') {
                        bluePts += endPts; redPts += redEndPts;
                        pops.push({ x: HX, y: HY - 50, txt: endPts >= redEndPts ? `🔵 BLUE +${endPts}!` : `🔴 RED +${redEndPts}!`, col: endPts >= redEndPts ? '#0284c7' : '#dc2626', life: 1.5 });
                        if (endNum >= 3) {
                            active = false; if (raf) { cancelAnimationFrame(raf); raf = null; }
                            onlineWinner = bluePts >= redPts ? 1 : 2;
                            const hName = (onlineRoster[0] && onlineRoster[0].name) || 'BLUE';
                            const gName = (onlineRoster[1] && onlineRoster[1].name) || 'RED';
                            if (onlineWinner === 1) { safeCoins(20, '🥌 Online Curling Win!', ID, false); safeConfetti(28); safeSfx('fanfare'); }
                            else safeSfx('gameover');
                            updateHud();
                            draw(onlineWinner === 1 ? `👑 ${hName} WINS!` : `🏆 ${gName} WINS!`, `Final: 🔵 ${bluePts} — ${redPts} 🔴 • Press 🔄 Rematch!`, onlineWinner === 1 ? '#0284c7' : '#ef4444');
                            return;
                        }
                        endNum++; setupEnd();
                    } else {
                        score += endPts;
                        if (endPts > 0) {
                            safeSfx('fanfare'); safeCoins(Math.max(5, Math.round(endPts / 20)), `Curling End ${endNum}!`, ID, false);
                            pops.push({ x: HX, y: HY - 50, txt: `🏆 END ${endNum}: +${endPts} PTS!`, col: '#4ade80', life: 1.5 });
                        } else {
                            safeSfx('bonk');
                            pops.push({ x: HX, y: HY - 50, txt: '❄️ RED TOOK THE END!', col: '#f87171', life: 1.4 });
                        }
                        if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                        endNum++; setupEnd();
                    }
                }
            }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 24 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            ctx.fillStyle = '#e0f2fe'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#0c4a6e'; ctx.fillRect(0, 0, W, 24); ctx.fillRect(0, H - 24, W, 24);
            // Target House rings
            ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(HX, HY, 110, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(HX, HY, 72, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(HX, HY, 38, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(HX, HY, 14, 0, Math.PI * 2); ctx.fill();
            if (drag && cur && !cur.thrown) {
                ctx.strokeStyle = '#0284c7'; ctx.lineWidth = 4; ctx.setLineDash([7, 5]);
                ctx.beginPath(); ctx.moveTo(cur.x, cur.y); ctx.lineTo(cur.x + (cur.x - drag.x) * 1.4, cur.y + (cur.y - drag.y) * 1.4); ctx.stroke(); ctx.setLineDash([]);
            }
            for (const s of stones) {
                if (global.CubeProps?.draw(ctx, 'stone', s.x, s.y, s.r * 2.5, { colors: [s.team === 'player' ? '#0b78d0' : '#dc2626'], shadow: 0.3 })) continue;
                ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = s.team === 'player' ? '#0284c7' : '#dc2626';
                ctx.beginPath(); ctx.arc(s.x, s.y, s.r - 5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fde047'; ctx.fillRect(s.x - 5, s.y - 3, 10, 6);
            }
            if (onlineRole !== 'none') {
                const hName = (onlineRoster[0] && onlineRoster[0].name) || 'Blue';
                const gName = (onlineRoster[1] && onlineRoster[1].name) || 'Red';
                const myTurn = (onlineRole === 'host' && onlineTurn === 0) || (onlineRole === 'guest' && onlineTurn === 1);
                ctx.fillStyle = onlineTurn === 0 ? '#0284c7' : '#dc2626';
                ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`🔵 ${hName} ${bluePts}  vs  ${redPts} ${gName} 🔴   •   ${myTurn ? 'YOUR THROW!' : 'OPPONENT THROWING...'}`, W / 2, 17);
            }
            if (cur && cur.thrown) {
                ctx.fillStyle = sweepBoost > 0 ? '#22c55e' : '#0284c7';
                ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(sweepBoost > 0 ? '🧹 SWEEPING ICE!!' : '🧹 TAP FAST TO SWEEP ICE!', W / 2, H - 36);
            }
            ctx.font = '900 17px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#38bdf8');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        function isMyCurlingTurn() {
            if (onlineRole === 'none') return true;
            return (onlineRole === 'host' && onlineTurn === 0) || (onlineRole === 'guest' && onlineTurn === 1);
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { if (onlineRole === 'none') startGame(); return; }
            if (!isMyCurlingTurn()) return;
            const pt = getCanvasPoint(canvas, e);
            if (cur && cur.thrown) {
                if (onlineRole === 'guest') { guestSweepSeq++; sweepBoost = 0.25; }
                else sweepBoost = 0.25;
                playTone(640, 0.05, 'sine', 0.08);
                return;
            }
            if (cur && !cur.thrown) drag = pt;
        });
        canvas.addEventListener('pointermove', (e) => { if (drag) drag = getCanvasPoint(canvas, e); });
        window.addEventListener('pointerup', () => {
            if (!drag || !cur || cur.thrown || !isMyCurlingTurn()) { drag = null; return; }
            const dx = cur.x - drag.x, dy = cur.y - drag.y;
            const pwr = Math.min(180, Math.hypot(dx, dy));
            if (pwr > 12) {
                if (onlineRole === 'guest') {
                    guestThrowVec = { vx: Number((dx * 5.2).toFixed(1)), vy: Number((dy * 4.0).toFixed(1)) };
                    guestThrowSeq++;
                    playTone(260, 0.14, 'triangle', 0.14);
                } else {
                    cur.vx = dx * 5.2; cur.vy = dy * 4.0; cur.thrown = true; playTone(260, 0.14, 'triangle', 0.14);
                }
            }
            drag = null;
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space') {
                e.preventDefault();
                if (!active && onlineRole === 'none') startGame();
                else if (isMyCurlingTurn() && cur && cur.thrown) {
                    if (onlineRole === 'guest') guestSweepSeq++;
                    sweepBoost = 0.25; playTone(640, 0.05, 'sine', 0.08);
                } else if (isMyCurlingTurn() && cur && !cur.thrown) {
                    if (onlineRole === 'guest') {
                        guestThrowVec = { vx: 590, vy: Number(((Math.random() - 0.5) * 45).toFixed(1)) };
                        guestThrowSeq++;
                    } else {
                        cur.vx = 590; cur.vy = (Math.random() - 0.5) * 45; cur.thrown = true;
                    }
                }
            }
        });
        function renderIdle() { draw('🥌 ICE CURLING CLASH', 'Pull & release stone toward House — tap fast to Sweep!', '#38bdf8'); }
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                allowMultiCount: false,
                allowLocal2P: false,
                soloLabel: '🤖 Solo vs AI Stones',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role === 'host' ? 'host' : 'guest';
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    guestThrowSeq = 0; hostLastThrowSeq = 0; guestSweepSeq = 0; hostLastSweepSeq = 0;
                    startGame();
                },
                onStopMatch() { onlineRole = 'none'; onlineRoster = []; active = false; if (raf) { cancelAnimationFrame(raf); raf = null; } renderIdle(); },
                onSolo() { onlineRole = 'none'; onlineRoster = []; startGame(); },
                packHostState() {
                    const ci = cur ? stones.indexOf(cur) : -1;
                    return {
                        en: endNum, sl: stonesLeft, tr: onlineTurn, bp: bluePts, rp: redPts, sw: Number(sweepBoost.toFixed(2)),
                        ci, ct: cur ? (cur.thrown ? 1 : 0) : 0,
                        st: stones.map(s => [Math.round(s.x), Math.round(s.y), s.team === 'player' ? 0 : 1]),
                        over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(d) {
                    if (!d || onlineRole !== 'guest') return;
                    endNum = d.en || 1; stonesLeft = d.sl || 0; onlineTurn = d.tr || 0;
                    bluePts = d.bp || 0; redPts = d.rp || 0; sweepBoost = d.sw || 0;
                    if (Array.isArray(d.st)) {
                        stones = d.st.map(r => ({ x: r[0], y: r[1], vx: 0, vy: 0, team: r[2] === 0 ? 'player' : 'ai', r: 18, thrown: false }));
                        cur = (typeof d.ci === 'number' && d.ci >= 0 && stones[d.ci]) ? stones[d.ci] : null;
                        if (cur) cur.thrown = d.ct === 1;
                    }
                    updateHud();
                    if (d.over && active) {
                        active = false; if (raf) { cancelAnimationFrame(raf); raf = null; }
                        const iWon = d.win === 2;
                        if (iWon) { safeCoins(20, '🥌 Online Curling Win!', ID, false); safeConfetti(28); safeSfx('fanfare'); }
                        else safeSfx('gameover');
                        const hName = (onlineRoster[0] && onlineRoster[0].name) || 'BLUE';
                        draw(iWon ? '👑 YOU WON CURLING!' : `🏆 ${hName} WINS!`, `Final: 🔵 ${bluePts} — ${redPts} 🔴 • Press 🔄 Rematch!`, iWon ? '#fde047' : '#38bdf8');
                    }
                },
                packGuestInput() { return { tSeq: guestThrowSeq, vx: guestThrowVec.vx, vy: guestThrowVec.vy, sSeq: guestSweepSeq }; },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host' || !active) return;
                    if (onlineTurn === 1 && cur && !cur.thrown && inp.tSeq && inp.tSeq > hostLastThrowSeq) {
                        hostLastThrowSeq = inp.tSeq;
                        cur.vx = clamp(Number(inp.vx) || 560, -900, 950);
                        cur.vy = clamp(Number(inp.vy) || 0, -500, 500);
                        cur.thrown = true;
                        playTone(260, 0.14, 'triangle', 0.14);
                    }
                    if (onlineTurn === 1 && cur && cur.thrown && inp.sSeq && inp.sSeq > hostLastSweepSeq) {
                        hostLastSweepSeq = inp.sSeq;
                        sweepBoost = 0.25;
                    }
                }
            });
        }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 12: 🔴 HYPER DODGEBALL (3V3 ARENA CATCH & THROW!)
    // =========================================================================
    (function initDodgeballGame() {
        const ID = 'dodgeball';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, catchT = 0, catchT2 = 0;
        let allies = [], foes = [], balls = [], pops = [];
        const keys = {};
        let ptr = { down: false, id: null, x: 160, y: H / 2 };
        let ptr2 = { down: false, id: null, x: W - 160, y: H / 2 };
        let onlineRole = 'none', onlineWinner = 0, guestActSeq = 0, hostLastActSeq = 0;
        const is2P = () => onlineRole !== 'none' || Boolean(global.Cube2P && global.Cube2P.isEnabled(ID));

        function updateHud() {
            const al = allies.filter(a => a.alive).length, fo = foes.filter(f => f.alive).length;
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', is2P() ? '2P Arena' : ('Rd ' + round));
            setElText(ID + '-stat3', `🔵${al} vs 🔴${fo}`);
            setElText(ID + '-best', best);
        }
        function setupRound() {
            const twoP = is2P();
            allies = [
                { x: 150, y: H / 2, alive: true, player: true, hasBall: true },
                { x: 110, y: 130, alive: true, player: false, hasBall: false, cd: 1.8 },
                { x: 110, y: H - 130, alive: true, player: false, hasBall: false, cd: 2.2 }
            ];
            foes = [
                { x: W - 110, y: 130, alive: true, player2: false, hasBall: !twoP, cd: 1.5 + Math.random(), dir: 1 },
                { x: W - 150, y: H / 2, alive: true, player2: twoP, hasBall: twoP, cd: 1.6 + Math.random(), dir: -1 },
                { x: W - 110, y: H - 130, alive: true, player2: false, hasBall: !twoP, cd: 1.7 + Math.random(), dir: 1 }
            ];
            balls = [{ x: W / 2, y: H / 2, vx: 0, vy: 0, owner: 'free' }];
            updateHud();
        }
        function throwOrCatch() {
            if (!active || paused) return;
            const p = allies[0];
            if (!p || !p.alive) return;
            if (p.hasBall) {
                const target = (is2P() && foes[1] && foes[1].alive) ? foes[1] : foes.find(f => f.alive);
                const tx = target ? target.x : W - 60, ty = target ? target.y : H / 2;
                const a = Math.atan2(ty - p.y, tx - p.x);
                balls.push({ x: p.x + 22, y: p.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, owner: 'player', curve: (Math.random() - 0.5) * 90 });
                p.hasBall = false; playTone(460, 0.1, 'sawtooth', 0.14);
            } else {
                catchT = 0.28; playTone(620, 0.06, 'sine', 0.1);
            }
        }
        function throwOrCatchP2() {
            if (!active || paused) return;
            const p2 = foes[1];
            if (!p2 || !p2.alive || !p2.player2) return;
            if (p2.hasBall) {
                const target = (allies[0] && allies[0].alive) ? allies[0] : allies.find(a => a.alive);
                const tx = target ? target.x : 60, ty = target ? target.y : H / 2;
                const a = Math.atan2(ty - p2.y, tx - p2.x);
                balls.push({ x: p2.x - 22, y: p2.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, owner: 'ai', curve: (Math.random() - 0.5) * 90 });
                p2.hasBall = false; playTone(410, 0.1, 'sawtooth', 0.14);
            } else {
                catchT2 = 0.28; playTone(580, 0.06, 'sine', 0.1);
            }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; round = 1; catchT = 0; catchT2 = 0; pops = []; setupRound();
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
                safeSfx('pause'); draw('⏸️ DODGEBALL PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            const twoP = is2P();
            if (catchT > 0) catchT -= dt;
            if (catchT2 > 0) catchT2 -= dt;
            if (onlineRole === 'guest') {
                const p2 = foes[1];
                if (p2 && p2.alive) {
                    let m2x = 0, m2y = 0;
                    if (keys.ArrowLeft || keys.KeyA) m2x -= 1;
                    if (keys.ArrowRight || keys.KeyD) m2x += 1;
                    if (keys.ArrowUp || keys.KeyW) m2y -= 1;
                    if (keys.ArrowDown || keys.KeyS) m2y += 1;
                    if (ptr2.down && !m2x && !m2y) {
                        p2.x += (Math.min(W - 36, Math.max(W / 2 + 26, ptr2.x)) - p2.x) * Math.min(1, dt * 10);
                        p2.y += (Math.min(H - 36, Math.max(36, ptr2.y)) - p2.y) * Math.min(1, dt * 10);
                    } else {
                        p2.x = Math.max(W / 2 + 26, Math.min(W - 36, p2.x + m2x * 290 * dt));
                        p2.y = Math.max(36, Math.min(H - 36, p2.y + m2y * 290 * dt));
                    }
                }
                for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 28 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
                return;
            }
            const p = allies[0];
            let mx = 0, my = 0;
            if (twoP && onlineRole === 'none') {
                if (keys.KeyA) mx -= 1;
                if (keys.KeyD) mx += 1;
                if (keys.KeyW) my -= 1;
                if (keys.KeyS) my += 1;
            } else {
                if (keys.ArrowLeft || keys.KeyA) mx -= 1;
                if (keys.ArrowRight || keys.KeyD) mx += 1;
                if (keys.ArrowUp || keys.KeyW) my -= 1;
                if (keys.ArrowDown || keys.KeyS) my += 1;
            }
            if (ptr.down && !mx && !my) {
                p.x += (Math.min(W / 2 - 26, Math.max(36, ptr.x)) - p.x) * Math.min(1, dt * 10);
                p.y += (Math.min(H - 36, Math.max(36, ptr.y)) - p.y) * Math.min(1, dt * 10);
            } else {
                p.x = Math.max(36, Math.min(W / 2 - 26, p.x + mx * 290 * dt));
                p.y = Math.max(36, Math.min(H - 36, p.y + my * 290 * dt));
            }
            const p2 = foes[1];
            if (twoP && p2 && p2.player2 && p2.alive) {
                let m2x = 0, m2y = 0;
                if (keys.ArrowLeft) m2x -= 1;
                if (keys.ArrowRight) m2x += 1;
                if (keys.ArrowUp) m2y -= 1;
                if (keys.ArrowDown) m2y += 1;
                if (ptr2.down && !m2x && !m2y) {
                    p2.x += (Math.min(W - 36, Math.max(W / 2 + 26, ptr2.x)) - p2.x) * Math.min(1, dt * 10);
                    p2.y += (Math.min(H - 36, Math.max(36, ptr2.y)) - p2.y) * Math.min(1, dt * 10);
                } else {
                    p2.x = Math.max(W / 2 + 26, Math.min(W - 36, p2.x + m2x * 290 * dt));
                    p2.y = Math.max(36, Math.min(H - 36, p2.y + m2y * 290 * dt));
                }
            }
            for (const a of allies) {
                if (a.player || !a.alive) continue;
                a.y += Math.sin(performance.now() * 0.003 + a.x) * 90 * dt;
                a.y = Math.max(46, Math.min(H - 46, a.y));
                if (a.hasBall) {
                    a.cd -= dt;
                    if (a.cd <= 0) {
                        const tgt = foes.find(f => f.alive);
                        if (tgt) {
                            const ang = Math.atan2(tgt.y - a.y, tgt.x - a.x);
                            balls.push({ x: a.x + 20, y: a.y, vx: Math.cos(ang) * 440, vy: Math.sin(ang) * 440, owner: 'player', curve: 0 });
                            a.hasBall = false; a.cd = 1.6;
                        }
                    }
                }
            }
            for (const f of foes) {
                if (!f.alive || (twoP && f.player2)) continue;
                f.y += f.dir * (110 + round * 14) * dt;
                if (f.y < 52 || f.y > H - 52) f.dir *= -1;
                if (f.hasBall) {
                    f.cd -= dt;
                    if (f.cd <= 0) {
                        const tgt = allies.find(a => a.alive) || p;
                        const ang = Math.atan2(tgt.y - f.y, tgt.x - f.x);
                        balls.push({ x: f.x - 20, y: f.y, vx: Math.cos(ang) * (360 + round * 25), vy: Math.sin(ang) * (360 + round * 25), owner: 'ai', curve: 0 });
                        f.hasBall = false; f.cd = Math.max(0.8, 1.8 - round * 0.1);
                    }
                }
            }
            for (let i = balls.length - 1; i >= 0; i--) {
                const b = balls[i];
                b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.curve || 0) * dt;
                if (b.y < 22 || b.y > H - 22) b.vy *= -0.85;
                if (b.x < 18 || b.x > W - 18) { b.vx *= -0.5; b.owner = 'free'; b.x = Math.max(20, Math.min(W - 20, b.x)); }
                if (b.owner === 'free') {
                    b.vx *= 0.94; b.vy *= 0.94;
                    for (const a of allies) if (a.alive && !a.hasBall && Math.hypot(b.x - a.x, b.y - a.y) < 30) { a.hasBall = true; balls.splice(i, 1); break; }
                    if (!balls[i]) continue;
                    for (const f of foes) if (f.alive && !f.hasBall && Math.hypot(b.x - f.x, b.y - f.y) < 30) { f.hasBall = true; balls.splice(i, 1); break; }
                    continue;
                }
                if (b.owner === 'player') {
                    for (const f of foes) {
                        if (f.alive && Math.hypot(b.x - f.x, b.y - f.y) < 26) {
                            if (twoP && f.player2 && catchT2 > 0) {
                                f.hasBall = true; balls.splice(i, 1);
                                const fallen = foes.find(ff => !ff.alive); if (fallen) fallen.alive = true;
                                safeSfx('fanfare');
                                pops.push({ x: f.x, y: f.y - 24, txt: '🙌 P2 PRO CATCH!', col: '#4ade80', life: 1.0 });
                                updateHud(); break;
                            }
                            f.alive = false; score += 120; b.owner = 'free'; b.vx *= -0.25;
                            safeSfx('explosion'); safeCoins(5, 'Dodgeball KO!', ID);
                            pops.push({ x: f.x, y: f.y - 20, txt: '💥 KNOCKOUT +120!', col: '#fde047', life: 0.9 });
                            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                            updateHud();
                            if (twoP && f.player2) {
                                active = false; onlineWinner = 1;
                                if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow(ID);
                                safeCoins(12, '2P Dodgeball Champion!', ID, false); safeConfetti(28);
                                draw('🏆 PLAYER 1 WINS!', 'Blue Captain knocked out Red Captain! Tap for Rematch!', '#38bdf8');
                                return;
                            }
                            break;
                        }
                    }
                } else if (b.owner === 'ai') {
                    if (p.alive && Math.hypot(b.x - p.x, b.y - p.y) < 26) {
                        if (catchT > 0) {
                            p.hasBall = true; balls.splice(i, 1); score += 150;
                            const fallen = allies.find(a => !a.alive); if (fallen) fallen.alive = true;
                            safeSfx('fanfare'); safeCoins(6, 'Pro Catch!', ID);
                            pops.push({ x: p.x, y: p.y - 24, txt: '🙌 PRO CATCH +150!', col: '#4ade80', life: 1.0 });
                            updateHud(); continue;
                        } else {
                            p.alive = false; active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                            if (twoP) {
                                onlineWinner = 2;
                                if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow(ID);
                                safeSfx('fanfare'); safeCoins(12, '2P Dodgeball Champion!', ID, false); safeConfetti(28);
                                draw('🏆 PLAYER 2 WINS!', 'Red Captain knocked out Blue Captain! Tap for Rematch!', '#fb7185');
                            } else {
                                safeSfx('gameover'); draw('🔴 HIT BY DODGEBALL!', `Round ${round} • Score: ${score} • Tap to Retry!`, '#f87171');
                            }
                            return;
                        }
                    }
                    for (const a of allies) {
                        if (!a.player && a.alive && Math.hypot(b.x - a.x, b.y - a.y) < 24) {
                            a.alive = false; b.owner = 'free'; b.vx *= -0.3; safeSfx('bonk'); updateHud(); break;
                        }
                    }
                }
            }
            if (balls.length + allies.filter(a => a.hasBall).length + foes.filter(f => f.hasBall).length < 3) {
                balls.push({ x: W / 2, y: 80 + Math.random() * (H - 160), vx: 0, vy: 0, owner: 'free' });
            }
            if (!twoP && foes.every(f => !f.alive)) {
                round++; score += 200; safeCoins(12, `Dodgeball Round ${round - 1} Win!`, ID, false); safeConfetti(28);
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                setupRound();
            }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 28 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.84, fit: [8, 8, W - 8, H - 8, 4, 78] }) : null;
        const place = (e) => { const q = getCanvasPoint(canvas, e); return S ? S.ground(q) : q; };
        // A sports hall: shiny parquet, two team colours, stands on three sides, lamps and a score board
        function hall() {
            S.sky('#101a30', '#22345a');
            S.face([[-220, -150, 0], [W + 220, -150, 0], [W + 220, -150, 320], [-220, -150, 320]], '#2b3f6b'); for (let i = 0; i < 9; i++) { const x = -120 + i * 120; S.face([[x - 44, -149, 236], [x + 44, -149, 236], [x + 44, -149, 252], [x - 44, -149, 252]], '#fffbe0'); }
            S.box(W / 2, -140, 168, 120, 5, 24, '#0b1120'); S.words('DODGEBALL', W / 2, -133, 184, 21, '#fde047');
            for (let k = 3; k >= 0; k--) { const y = -26 - k * 28, z = 14 + k * 20; S.box(W / 2, y, 0, W / 2 + 140, 14, z / 2, k % 2 ? '#33507f' : '#2c4670'); S.crowd(S.row(-110, y, W + 110, y, z, 32, 0.95), 5 + k); }
            S.planks(-60, -10, W + 60, H + 60, 20, ['#d59a5a', '#cf9152', '#dba263', '#c98b4d']);
            S.face(S.flat(18, 18, W / 2, H - 18, 0.8), 'rgba(37,99,235,0.42)'); S.face(S.flat(W / 2, 18, W - 18, H - 18, 0.8), 'rgba(220,38,38,0.42)');
            for (const l of [[18, 18, W - 18, 18], [18, H - 18, W - 18, H - 18], [18, 18, 18, H - 18], [W - 18, 18, W - 18, H - 18], [W * 0.27, 18, W * 0.27, H - 18], [W * 0.73, 18, W * 0.73, H - 18]]) S.line(...l, 5, '#ffffff', 1);
            S.line(W / 2, 18, W / 2, H - 18, 8, '#fde047', 1); S.band(W / 2, H / 2, 1, 54, 59, '#ffffff'); S.many([S.flat(60, 30, 130, H - 60, 1.2), S.flat(W - 220, 60, W - 170, H - 30, 1.2)], 'rgba(255,255,255,0.10)');
            for (const x of [-34, W + 34]) for (let i = 0; i < 4; i++) S.box(x, 70 + i * 110, 0, 12, 34, 6, x < 0 ? '#2563eb' : '#dc2626');
        }
        function draw(ot, os, oc) {
            const twoP = is2P();
            if (!S) { if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f43f5e'); return; }
            S.begin(); S.still('hall', hall);
            const foeOf = (q, team) => { let b = null, d = 1e9; for (const t of team) if (t.alive) { const e = Math.hypot(t.x - q.x, t.y - q.y); if (e < d) { d = e; b = t; } } return b; };
            const show = (a, i, blue) => {
                if (!a.alive) { S.person({ x: a.x, y: a.y, look: i + 1, shirt: blue ? '#64748b' : '#7c5c5c', size: 1.3, pose: 'lie', hurt: true, badge: false }, a); return; }
                const t = foeOf(a, blue ? foes : allies), me = Boolean(a.player), two = Boolean(twoP && a.player2);
                S.person({ x: a.x, y: a.y, me, look: blue ? i : i + 2, size: me || two ? 1.55 : 1.35, shirt: blue ? '#2563eb' : '#dc2626', pants: blue ? '#1e3a8a' : '#7f1d1d', hat: 'band', hatCol: blue ? '#38bdf8' : '#f97316', pose: a.hasBall ? 'throw' : (me && catchT > 0) || (two && catchT2 > 0) ? 'push' : 'hold', hold: a.hasBall ? 'ball' : null, ballCol: blue ? '#2e9bff' : '#ef3b36', mad: !blue, name: twoP && me ? 'P1' : two ? 'P2' : me ? 'YOU' : '', nameCol: blue ? '#a5e3ff' : '#ffb4bd', face: t ? Math.atan2(t.y - a.y, t.x - a.x) : undefined }, a);
            };
            if (allies[0] && allies[0].alive) S.add(allies[0].x, allies[0].y, -60, () => S.band(allies[0].x, allies[0].y, 1.4, 20, 25, 'rgba(253,224,71,0.9)'), true);
            allies.forEach((a, i) => show(a, i, true)); foes.forEach((f, i) => show(f, i, false));
            for (const [t, a] of [[catchT, allies[0]], [catchT2, foes[1]]]) if (t > 0 && a) S.add(a.x, a.y, 40, () => { S.band(a.x, a.y, 30, 30, 35, 'rgba(74,222,128,0.9)'); });
            for (const b of balls) {
                const col = b.owner === 'free' ? '#ffd23a' : b.owner === 'player' ? '#2e9bff' : '#ef3b36', fast = Math.hypot(b.vx, b.vy), z = fast > 40 ? 34 : 11 + Math.abs(Math.sin(S.clock * 4)) * 8;
                S.add(b.x, b.y, -60, () => S.shadow(b.x, b.y, 1, 10, 0.34), true); if (fast > 40) for (let k = 1; k < 5; k++) S.add(b.x - b.vx * 0.014 * k, b.y - b.vy * 0.014 * k, z, () => { ctx.globalAlpha = 0.34 - k * 0.07; S.ball(b.x - b.vx * 0.014 * k, b.y - b.vy * 0.014 * k, z, 11 - k, col); ctx.globalAlpha = 1; });
                S.add(b.x, b.y, z, () => { S.ball(b.x, b.y, z, 12, col); const q = S.spot(b.x, b.y, z); if (q) { ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6 * q.s; ctx.beginPath(); ctx.ellipse(q.x, q.y, 11 * q.s, 4 * q.s, S.clock * 6, 0, Math.PI * 2); ctx.stroke(); } });
            }
            S.end();
            ctx.save(); for (const pp of pops) S.words(pp.txt, pp.x, pp.y, 72, 18, pp.col); ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f43f5e');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) {
                if (onlineRole !== 'none' && global.CubeJoin) { global.CubeJoin.rematch(); return; }
                startGame(); return;
            }
            const pt = place(e);
            if (onlineRole === 'guest') {
                ptr2.down = true; ptr2.id = e.pointerId; ptr2.x = pt.x; ptr2.y = pt.y;
                guestActSeq++; if (global.CubeJoin) global.CubeJoin.pushNow(ID); return;
            }
            if (onlineRole === 'none' && is2P() && pt.x >= W / 2) {
                ptr2.down = true; ptr2.id = e.pointerId; ptr2.x = pt.x; ptr2.y = pt.y; throwOrCatchP2();
            } else {
                ptr.down = true; ptr.id = e.pointerId; ptr.x = pt.x; ptr.y = pt.y; throwOrCatch();
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            const pt = place(e);
            if (ptr.down && e.pointerId === ptr.id) { ptr.x = pt.x; ptr.y = pt.y; }
            if (ptr2.down && e.pointerId === ptr2.id) { ptr2.x = pt.x; ptr2.y = pt.y; }
        });
        window.addEventListener('pointerup', (e) => {
            if (e.pointerId === ptr.id) { ptr.down = false; ptr.id = null; }
            if (e.pointerId === ptr2.id) { ptr2.down = false; ptr2.id = null; }
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            keys[e.code] = true;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (onlineRole === 'guest') {
                if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF' || e.code === 'Slash') {
                    e.preventDefault();
                    if (!active && global.CubeJoin) global.CubeJoin.rematch();
                    else if (!e.repeat) { guestActSeq++; if (global.CubeJoin) global.CubeJoin.pushNow(ID); }
                }
                if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
                return;
            }
            if (onlineRole === 'host') {
                if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') {
                    e.preventDefault(); if (!active && global.CubeJoin) global.CubeJoin.rematch(); else throwOrCatch();
                }
                if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
                return;
            }
            if (e.code === 'Space' || (is2P() && e.code === 'KeyF')) { e.preventDefault(); if (!active) startGame(); else throwOrCatch(); }
            if (is2P() && (e.code === 'Enter' || e.code === 'Slash')) { e.preventDefault(); if (!active) startGame(); else throwOrCatchP2(); }
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
        function renderIdle() {
            draw(
                is2P() ? '🔴 HYPER DODGEBALL — 2P!' : '🔴 HYPER DODGEBALL',
                is2P() ? 'P1 (Blue): WASD + Space vs P2 (Red): Arrows + Enter — Throw or Catch!' : '3v3 Dodgeball — Throw fastballs or time a Catch to revive!',
                '#f43f5e'
            );
        }
        if (global.Cube2P) global.Cube2P.mountToggle(ID, () => {
            setElText(ID + '-status', is2P()
                ? '👥 2P DODGEBALL! P1: WASD + Space Throw/Catch vs P2: Arrows + Enter Throw/Catch!'
                : '🔴 3v3 Dodgeball — Throw fastballs or time a Catch to revive!');
            if (!active) renderIdle(); else { setupRound(); draw(); }
        });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                title: '🔴 Dodgeball',
                desc: 'Online 2-Player Hyper Dodgeball! Host (🔵 Blue Captain) vs Joiner (🔴 Red Captain) • Knock out the rival captain!',
                allowSolo: true,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role; onlineWinner = 0;
                    guestActSeq = 0; hostLastActSeq = 0;
                    startGame();
                    setElText(ID + '-status', onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔵 Blue Captain vs ${ctxInfo.peerName} (🔴 Red) • WASD/Arrows + Space!`
                        : `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔴 Red Captain vs ${ctxInfo.peerName} (🔵 Blue) • WASD/Arrows + Space!`);
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onLocal2P() { onlineRole = 'none'; startGame(); },
                onSolo() { onlineRole = 'none'; startGame(); },
                packHostState() {
                    return {
                        al: allies.map(a => [Math.round(a.x), Math.round(a.y), a.alive ? 1 : 0, a.hasBall ? 1 : 0]),
                        fo: foes.map(f => [Math.round(f.x), Math.round(f.y), f.alive ? 1 : 0, f.hasBall ? 1 : 0]),
                        bl: balls.slice(0, 10).map(b => [Math.round(b.x), Math.round(b.y), b.owner === 'player' ? 1 : (b.owner === 'ai' ? 2 : 0)]),
                        c1: catchT > 0 ? 1 : 0, c2: catchT2 > 0 ? 1 : 0,
                        over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.al)) st.al.forEach((v, i) => { if (allies[i]) { allies[i].x = v[0]; allies[i].y = v[1]; allies[i].alive = Boolean(v[2]); allies[i].hasBall = Boolean(v[3]); } });
                    if (Array.isArray(st.fo)) st.fo.forEach((v, i) => {
                        if (foes[i]) {
                            if (i !== 1) { foes[i].x = v[0]; foes[i].y = v[1]; }
                            foes[i].alive = Boolean(v[2]); foes[i].hasBall = Boolean(v[3]);
                        }
                    });
                    if (Array.isArray(st.bl)) balls = st.bl.map(v => ({ x: v[0], y: v[1], vx: 0, vy: 0, owner: v[2] === 1 ? 'player' : (v[2] === 2 ? 'ai' : 'free') }));
                    catchT = st.c1 ? 0.12 : 0;
                    catchT2 = st.c2 ? 0.12 : 0;
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (st.win === 2) { safeCoins(12, 'Online 2P Dodgeball Win!', ID, false); safeConfetti(28); }
                        draw(st.win === 2 ? '🏆 YOU WIN! (RED CAPTAIN)' : '🏆 BLUE CAPTAIN WINS!', 'Press Rematch to play again!', st.win === 2 ? '#fb7185' : '#38bdf8');
                    }
                },
                packGuestInput() {
                    const p2 = foes[1];
                    return { x: p2 ? Math.round(p2.x) : W - 150, y: p2 ? Math.round(p2.y) : H / 2, aSeq: guestActSeq };
                },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    const p2 = foes[1];
                    if (p2 && p2.alive && typeof inp.x === 'number' && typeof inp.y === 'number') {
                        ptr2.down = true;
                        ptr2.x = Math.max(W / 2 + 26, Math.min(W - 36, inp.x));
                        ptr2.y = Math.max(36, Math.min(H - 36, inp.y));
                    }
                    if (inp.aSeq && inp.aSeq > hostLastActSeq) { hostLastActSeq = inp.aSeq; throwOrCatchP2(); }
                }
            });
        }
        global.__getDodgeballState = () => ({ active, is2P: is2P(), p1X: allies[0] ? allies[0].x : 0, p1Y: allies[0] ? allies[0].y : 0, p2X: foes[1] ? foes[1].x : 0, p2Y: foes[1] ? foes[1].y : 0, ballsCount: balls.length, _testStep(dt) { update(dt); draw(); } });
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();
})(typeof window !== 'undefined' ? window : globalThis);
