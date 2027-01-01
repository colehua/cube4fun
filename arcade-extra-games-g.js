// =========================================================================
// 🎮 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK G (ROGUELIKE COMBAT, SHOOTERS & BOSS BATTLES)
// 1. mech       — 🤖 Kaiju Mech Battle      2. sniper    — 🔭 Rooftop Target Sniper
// 3. zombie     — 🧟 Zombie Mall Horde      4. heli      — 🚁 Gunship Rescue
// 5. wizard     — 🧙 Spellcaster Duel       6. pirate    — 🏴‍☠️ Pirate Broadside
// 7. ninja      — 🥷 Shadow Dash Blade      8. bomber    — 💣 Cube Bomberman
// 9. turret     — 🛸 Sky Shield       10. brawler   — ⚔️ Dungeon Knight
// 11. gladiator — 🛡️ Colosseum Arena       12. alien     — 👽 UFO Abduction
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
            osc.frequency.setValueAtTime(Math.max(40, freq), ac.currentTime);
            g.gain.setValueAtTime(gain, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            osc.connect(g); g.connect(ac.destination);
            osc.start(); osc.stop(ac.currentTime + dur);
        } catch (_) {}
    }

    function playSweep(f1, f2, dur = 0.18, type = 'sawtooth', gain = 0.12) {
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
            osc.connect(g); g.connect(ac.destination);
            osc.start(); osc.stop(ac.currentTime + dur);
        } catch (_) {}
    }

    function playChord(freqs, dur = 0.24, type = 'triangle', gain = 0.09) {
        for (let i = 0; i < freqs.length; i++) {
            playTone(freqs[i], dur, type, gain / Math.sqrt(freqs.length));
        }
    }

    function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
    function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
    function rand(lo, hi) { return lo + Math.random() * (hi - lo); }

    function rr(ctx, x, y, w, h, r) {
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

    function wireButtons(id, startFn, toggleFn) {
        const cap = id.charAt(0).toUpperCase() + id.slice(1);
        global['start' + cap + 'Game'] = startFn;
        global['togglePause' + cap] = toggleFn;
        const sBtn = document.getElementById('btn-' + id + '-start');
        if (sBtn && !sBtn.getAttribute('onclick')) sBtn.addEventListener('click', startFn);
        const pBtn = document.getElementById('btn-' + id + '-pause');
        if (pBtn && !pBtn.getAttribute('onclick')) pBtn.addEventListener('click', toggleFn);
    }

    function makeJuice() {
        const particles = [];
        const popups = [];
        const rings = [];
        let shakeMag = 0;

        return {
            clear() { particles.length = 0; popups.length = 0; rings.length = 0; shakeMag = 0; },
            shake(m) { shakeMag = Math.max(shakeMag, m); },
            getShake() {
                if (shakeMag <= 0.1) return { x: 0, y: 0 };
                return { x: (Math.random() - 0.5) * shakeMag * 2, y: (Math.random() - 0.5) * shakeMag * 2 };
            },
            burst(x, y, col, n = 12, spd = 190, sz = 4, life = 0.45) {
                for (let i = 0; i < n; i++) {
                    const a = Math.random() * Math.PI * 2;
                    const s = spd * (0.35 + Math.random() * 0.85);
                    particles.push({
                        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
                        col, sz: sz * (0.6 + Math.random() * 0.7),
                        life: life * (0.6 + Math.random() * 0.5), maxLife: life
                    });
                }
                if (particles.length > 220) particles.splice(0, particles.length - 220);
            },
            pop(x, y, text, col = '#fde047', size = 15) {
                popups.push({ x, y, text, col, size, life: 0.85, maxLife: 0.85, vy: -52 });
                if (popups.length > 40) popups.shift();
            },
            ring(x, y, col = '#38bdf8', maxR = 64, dur = 0.35, lw = 4) {
                rings.push({ x, y, col, r: 6, maxR, life: dur, maxLife: dur, lw });
                if (rings.length > 28) rings.shift();
            },
            step(dt) {
                if (shakeMag > 0) shakeMag = Math.max(0, shakeMag - dt * 36);
                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.x += p.vx * dt; p.y += p.vy * dt;
                    p.vx *= Math.pow(0.2, dt); p.vy *= Math.pow(0.2, dt);
                    p.life -= dt;
                    if (p.life <= 0) particles.splice(i, 1);
                }
                for (let i = rings.length - 1; i >= 0; i--) {
                    const g = rings[i];
                    g.life -= dt;
                    const t = 1 - Math.max(0, g.life / g.maxLife);
                    g.r = 6 + (g.maxR - 6) * t;
                    if (g.life <= 0) rings.splice(i, 1);
                }
                for (let i = popups.length - 1; i >= 0; i--) {
                    const pp = popups[i];
                    pp.y += pp.vy * dt;
                    pp.life -= dt;
                    if (pp.life <= 0) popups.splice(i, 1);
                }
            },
            draw(ctx) {
                for (const g of rings) {
                    const a = clamp(g.life / g.maxLife, 0, 1);
                    ctx.save();
                    ctx.globalAlpha = a;
                    ctx.strokeStyle = g.col;
                    ctx.lineWidth = Math.max(1, g.lw * a);
                    ctx.beginPath();
                    ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
                    ctx.stroke();
                    ctx.restore();
                }
                for (const p of particles) {
                    const a = clamp(p.life / p.maxLife, 0, 1);
                    ctx.save();
                    ctx.globalAlpha = a;
                    ctx.fillStyle = p.col;
                    ctx.fillRect(p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
                    ctx.restore();
                }
                ctx.save();
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                for (const pp of popups) {
                    const a = clamp(pp.life / pp.maxLife, 0, 1);
                    ctx.globalAlpha = a;
                    ctx.font = `900 ${pp.size}px Outfit, sans-serif`;
                    ctx.strokeStyle = '#020617';
                    ctx.lineWidth = 4;
                    ctx.strokeText(pp.text, pp.x, pp.y);
                    ctx.fillStyle = pp.col;
                    ctx.fillText(pp.text, pp.x, pp.y);
                }
                ctx.restore();
            }
        };
    }

    // =========================================================================
    // GAME 1: 🤖 KAIJU MECH BATTLE (`mech`)
    // Giant Cube-Mech vs. towering neon Kaiju in a city skyline!
    // Dual Shoulder Rockets, Plasma Shield Beam Reflect, Giga-Sword Finisher!
    // =========================================================================
    (function initMechGame() {
        const ID = 'mech';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width || 720, H = canvas.height || 480;
        const BEST_KEY = 'cube_' + ID + '_best';
        const GROUND_Y = 414;
        const SHIELD_BTN = { x: 20, y: 424, w: 138, h: 42 };
        const SWORD_BTN = { x: 172, y: 424, w: 170, h: 42 };
        const KAIJUS = [
            { name: 'CYBER-REX', body: '#15803d', spine: '#4ade80', eye: '#facc15', beam: '#22c55e', hp: 160, spd: 58 },
            { name: 'MECHA-HYDRA', body: '#581c87', spine: '#c084fc', eye: '#38bdf8', beam: '#a855f7', hp: 230, spd: 72 },
            { name: 'MAGMA GOLEM', body: '#9a3412', spine: '#fb923c', eye: '#fde047', beam: '#f97316', hp: 310, spd: 64 },
            { name: 'OMEGA VOID-KAIJU', body: '#831843', spine: '#f43f5e', eye: '#fde047', beam: '#ec4899', hp: 410, spd: 86 }
        ];

        const buildings = [];
        for (let i = 0; i < 16; i++) {
            const bw = 42 + ((i * 29) % 38);
            const bh = 90 + ((i * 53) % 150);
            buildings.push({ x: i * 48 - 10, w: bw, h: bh, hue: 215 + (i % 4) * 14 });
        }

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1;
        let mech = null, kaiju = null, rockets = [], eShots = [], shockwaves = [];
        let slashFx = 0, beamState = null, time = 0, rocketSide = 1;
        let keys = { l: false, r: false, u: false, shield: false, fire: false };
        let ptr = { down: false, x: 160, y: 340, shieldHold: false };
        const fx = makeJuice();

        function spawnKaiju(wNum) {
            const tpl = KAIJUS[(wNum - 1) % KAIJUS.length];
            const tierMult = 1 + Math.floor((wNum - 1) / KAIJUS.length) * 0.45;
            const maxHp = Math.round(tpl.hp * tierMult);
            kaiju = {
                name: tpl.name + (wNum > 4 ? ' MK-' + (Math.floor((wNum - 1) / 4) + 1) : ''),
                body: tpl.body, spine: tpl.spine, eye: tpl.eye, beam: tpl.beam,
                x: W - 132, y: GROUND_Y - 122, baseY: GROUND_Y - 122,
                hp: maxHp, maxHp, spd: tpl.spd, dir: -1,
                atkCd: 1.5, hitFlash: 0, stunT: 0, phase: 0
            };
            beamState = null;
            setElText(ID + '-status', `🚨 ${kaiju.name} approaches! Reflect atomic beams with Shield!`);
        }

        function resetState() {
            score = 0; wave = 1; time = 0; slashFx = 0;
            rockets = []; eShots = []; shockwaves = []; beamState = null;
            fx.clear();
            mech = {
                x: 138, y: GROUND_Y - 34, vx: 0, vy: 0,
                hp: 100, maxHp: 100, fuel: 100, shieldEn: 100, shieldOn: false,
                charge: 25, fireCd: 0, invuln: 0, grounded: true
            };
            spawnKaiju(1);
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Kaiju ' + wave);
            setElText(ID + '-stat3', `❤️ ${Math.max(0, Math.ceil(mech ? mech.hp : 100))}% • ⚡${Math.floor(mech ? mech.charge : 0)}%`);
            setElText(ID + '-best', best);
        }

        function fireRocket(targetX, targetY) {
            if (!active || paused || !mech || mech.fireCd > 0) return;
            mech.fireCd = 0.21;
            rocketSide *= -1;
            const sx = mech.x + 16;
            const sy = mech.y - 26 + rocketSide * 8;
            const tx = targetX != null ? targetX : (kaiju ? kaiju.x : W - 120);
            const ty = targetY != null ? targetY : (kaiju ? kaiju.y : 250);
            const ang = Math.atan2(ty - sy, Math.max(40, tx - sx));
            rockets.push({
                x: sx, y: sy,
                vx: Math.cos(ang) * 440, vy: Math.sin(ang) * 440,
                life: 2.2, reflected: false, dmg: 12
            });
            playSweep(340, 140, 0.09, 'sawtooth', 0.09);
            fx.burst(sx - 6, sy, '#fb923c', 4, 70, 3, 0.22);
        }

        function triggerGigaSword() {
            if (!active || paused || !mech || mech.charge < 100 || !kaiju) return;
            mech.charge = 0;
            slashFx = 0.65;
            eShots = [];
            beamState = null;
            const dmg = Math.round(kaiju.maxHp * 0.42 + 55);
            kaiju.hp -= dmg;
            kaiju.hitFlash = 0.45;
            kaiju.stunT = 1.6;
            score += 350;
            fx.shake(15);
            fx.ring(kaiju.x, kaiju.y, '#fde047', 165, 0.5, 7);
            fx.burst(kaiju.x, kaiju.y, '#fde047', 34, 320, 6, 0.65);
            fx.pop(kaiju.x, kaiju.y - 50, `⚔️ GIGA-SWORD -${dmg}!`, '#fde047', 22);
            playChord([523, 659, 784, 1046], 0.35, 'sawtooth', 0.14);
            safeSfx('fanfare');
            safeCoins(3, 'Giga-Sword Finisher!', ID, true);
            checkKaijuDefeat();
        }

        function checkKaijuDefeat() {
            if (!kaiju || kaiju.hp > 0) return;
            const bonus = 400 + wave * 150;
            score += bonus;
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            fx.shake(18);
            fx.burst(kaiju.x, kaiju.y, kaiju.spine, 42, 340, 7, 0.8);
            fx.ring(kaiju.x, kaiju.y, '#fde047', 190, 0.6, 8);
            fx.pop(kaiju.x, kaiju.y - 30, `💥 ${kaiju.name} DEFEATED! +${bonus}`, '#4ade80', 18);
            safeCoins(4 + wave, `Defeated ${kaiju.name}!`, ID, true);
            safeConfetti(26);
            safeSfx('fanfare');
            mech.hp = Math.min(mech.maxHp, mech.hp + 30);
            mech.charge = Math.min(100, mech.charge + 35);
            wave++;
            spawnKaiju(wave);
            updateHud();
        }

        function damageMech(amount, label) {
            if (!mech || mech.invuln > 0) return;
            if (mech.shieldOn && mech.shieldEn > 8) {
                mech.shieldEn = Math.max(0, mech.shieldEn - 14);
                fx.burst(mech.x + 30, mech.y, '#38bdf8', 10, 140, 4, 0.3);
                playTone(620, 0.08, 'sine', 0.1);
                return;
            }
            mech.hp -= amount;
            mech.invuln = 0.65;
            fx.shake(10);
            fx.burst(mech.x, mech.y, '#ef4444', 16, 200, 5, 0.45);
            fx.pop(mech.x, mech.y - 36, label || `-${amount} HP`, '#f87171', 15);
            playSweep(180, 70, 0.2, 'sawtooth', 0.15);
            if (mech.hp <= 0) {
                mech.hp = 0;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (score >= 300) safeCoins(Math.min(18, Math.floor(score / 180)), 'Kaiju Mech Defense!', ID, true);
                safeSfx('gameover');
                setElText(ID + '-status', `💥 Mech downed on Kaiju ${wave}! Final Score: ${score}`);
                updateHud();
                draw('💥 MECH OVERLOADED!', `Score: ${score} • Kaiju Wave ${wave} • Tap or press START to redeploy!`, '#ef4444');
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            resetState();
            setPauseBtn(ID, false);
            updateHud();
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
                draw('⏸️ MECH BATTLE PAUSED', 'Press P or Resume to defend the skyline!', '#38bdf8');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            time += dt;
            fx.step(dt);
            if (slashFx > 0) slashFx = Math.max(0, slashFx - dt);
            if (mech.fireCd > 0) mech.fireCd -= dt;
            if (mech.invuln > 0) mech.invuln -= dt;

            // Movement & Jetpack
            const wantShield = keys.shield || ptr.shieldHold;
            mech.shieldOn = wantShield && mech.shieldEn > 5;
            if (mech.shieldOn) mech.shieldEn = Math.max(0, mech.shieldEn - 32 * dt);
            else mech.shieldEn = Math.min(100, mech.shieldEn + 24 * dt);

            let mx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            let thrust = keys.u;
            if (ptr.down && !ptr.shieldHold) {
                const dx = ptr.x - mech.x;
                if (Math.abs(dx) > 18) mx = clamp(dx / 65, -1, 1);
                if (ptr.y < GROUND_Y - 110) thrust = true;
            }
            const spd = mech.shieldOn ? 155 : 270;
            mech.vx = mx * spd;
            if (thrust && mech.fuel > 4) {
                mech.vy = Math.max(-290, mech.vy - 980 * dt);
                mech.fuel = Math.max(0, mech.fuel - 46 * dt);
                mech.grounded = false;
                if (Math.random() < 0.6) fx.burst(mech.x - 10, mech.y + 30, '#38bdf8', 1, 90, 4, 0.22);
            } else {
                mech.vy += 760 * dt;
                if (mech.grounded) mech.fuel = Math.min(100, mech.fuel + 55 * dt);
            }
            mech.x = clamp(mech.x + mech.vx * dt, 44, W * 0.56);
            mech.y += mech.vy * dt;
            if (mech.y >= GROUND_Y - 34) {
                mech.y = GROUND_Y - 34;
                mech.vy = 0;
                mech.grounded = true;
            }
            if (mech.y < 64) { mech.y = 64; mech.vy = 0; }

            if ((keys.fire || (ptr.down && !ptr.shieldHold)) && !mech.shieldOn) {
                fireRocket(kaiju.x, kaiju.y + Math.sin(time * 3) * 24);
            }

            // Kaiju AI
            if (kaiju.hitFlash > 0) kaiju.hitFlash -= dt;
            if (kaiju.stunT > 0) {
                kaiju.stunT -= dt;
            } else {
                kaiju.phase += dt * 2.2;
                kaiju.x += kaiju.dir * kaiju.spd * dt;
                if (kaiju.x < W * 0.64) kaiju.dir = 1;
                if (kaiju.x > W - 92) kaiju.dir = -1;
                kaiju.y = kaiju.baseY + Math.sin(kaiju.phase) * 14;

                kaiju.atkCd -= dt;
                if (kaiju.atkCd <= 0 && !beamState) {
                    const roll = Math.random();
                    if (roll < 0.38) {
                        // Atomic Beam!
                        beamState = {
                            stage: 'charge', t: 1.05, y: clamp(mech.y - 6, 130, GROUND_Y - 40),
                            reflected: false
                        };
                        kaiju.atkCd = Math.max(1.5, 2.7 - wave * 0.14);
                        playSweep(180, 620, 0.55, 'sine', 0.11);
                        fx.pop(kaiju.x - 45, kaiju.y - 72, '⚡ ATOMIC BEAM!', '#fde047', 15);
                    } else if (roll < 0.74) {
                        // Plasma Barrage
                        const count = Math.min(5, 2 + Math.floor(wave / 2));
                        for (let i = 0; i < count; i++) {
                            const ang = Math.atan2((mech.y + (i - (count - 1) / 2) * 34) - (kaiju.y - 24), mech.x - (kaiju.x - 44));
                            eShots.push({
                                x: kaiju.x - 48, y: kaiju.y - 24,
                                vx: Math.cos(ang) * (250 + wave * 18),
                                vy: Math.sin(ang) * (250 + wave * 18),
                                r: 11, col: kaiju.beam, reflected: false
                            });
                        }
                        kaiju.atkCd = Math.max(1.1, 2.0 - wave * 0.1);
                        playSweep(420, 180, 0.14, 'square', 0.09);
                    } else {
                        // Seismic Ground Stomp!
                        shockwaves.push({ x: kaiju.x - 40, y: GROUND_Y - 12, vx: -(270 + wave * 20), w: 28, h: 36, col: kaiju.spine });
                        fx.shake(7);
                        kaiju.atkCd = Math.max(1.2, 2.1 - wave * 0.1);
                        playSweep(140, 55, 0.22, 'sawtooth', 0.14);
                        fx.pop(kaiju.x - 40, GROUND_Y - 46, '🌋 STOMP! JUMP!', '#fb923c', 14);
                    }
                }
            }

            // Beam update
            if (beamState) {
                beamState.t -= dt;
                if (beamState.stage === 'charge') {
                    if (beamState.t <= 0) {
                        beamState.stage = 'fire';
                        beamState.t = 0.72;
                        playSweep(520, 120, 0.45, 'sawtooth', 0.14);
                        fx.shake(8);
                    }
                } else {
                    if (!beamState.reflected && Math.abs(mech.y - beamState.y) < 42) {
                        if (mech.shieldOn && mech.shieldEn > 6) {
                            beamState.reflected = true;
                            beamState.t = 0.42;
                            kaiju.hp -= 44 + wave * 8;
                            kaiju.hitFlash = 0.35;
                            mech.charge = Math.min(100, mech.charge + 30);
                            score += 180;
                            fx.shake(12);
                            fx.ring(mech.x + 32, beamState.y, '#38bdf8', 75, 0.32, 5);
                            fx.burst(kaiju.x - 30, beamState.y, '#38bdf8', 22, 260, 5, 0.45);
                            fx.pop(mech.x + 40, beamState.y - 34, '🛡️ REFLECTED! +180', '#38bdf8', 17);
                            playChord([587, 880, 1174], 0.22, 'triangle', 0.14);
                            checkKaijuDefeat();
                        } else {
                            damageMech(18, '☢️ ATOMIC HIT!');
                        }
                    }
                    if (beamState && beamState.t <= 0) beamState = null;
                }
            }

            // Player Rockets
            for (let i = rockets.length - 1; i >= 0; i--) {
                const r = rockets[i];
                // Subtle homing toward kaiju
                if (kaiju) {
                    const ang = Math.atan2(kaiju.y - r.y, kaiju.x - r.x);
                    r.vx += Math.cos(ang) * 420 * dt;
                    r.vy += Math.sin(ang) * 420 * dt;
                    const sp = Math.hypot(r.vx, r.vy);
                    if (sp > 470) { r.vx = (r.vx / sp) * 470; r.vy = (r.vy / sp) * 470; }
                }
                r.x += r.vx * dt; r.y += r.vy * dt; r.life -= dt;
                if (r.life <= 0 || r.x > W + 30 || r.x < -30) { rockets.splice(i, 1); continue; }
                if (kaiju && Math.abs(r.x - kaiju.x) < 58 && Math.abs(r.y - kaiju.y) < 105) {
                    kaiju.hp -= r.dmg;
                    kaiju.hitFlash = 0.12;
                    score += 15;
                    mech.charge = Math.min(100, mech.charge + 5);
                    fx.burst(r.x, r.y, '#facc15', 8, 160, 4, 0.28);
                    playTone(260 + Math.random() * 80, 0.06, 'square', 0.07);
                    rockets.splice(i, 1);
                    checkKaijuDefeat();
                }
            }

            // Enemy Plasma Shots
            for (let i = eShots.length - 1; i >= 0; i--) {
                const s = eShots[i];
                s.x += s.vx * dt; s.y += s.vy * dt;
                if (s.x < -30 || s.x > W + 30 || s.y < -30 || s.y > H + 30) { eShots.splice(i, 1); continue; }
                if (!s.reflected && dist(s.x, s.y, mech.x, mech.y) < 36) {
                    if (mech.shieldOn && mech.shieldEn > 4) {
                        s.reflected = true;
                        s.vx = Math.abs(s.vx) * 1.45;
                        s.vy = (kaiju.y - s.y) * 1.5;
                        s.col = '#38bdf8';
                        mech.charge = Math.min(100, mech.charge + 14);
                        score += 65;
                        fx.ring(mech.x + 26, s.y, '#38bdf8', 42, 0.22, 4);
                        fx.pop(mech.x + 24, s.y - 22, '🛡️ PARRY!', '#38bdf8', 14);
                        playTone(880, 0.09, 'triangle', 0.12);
                    } else {
                        eShots.splice(i, 1);
                        damageMech(14, '-14 PLASMA');
                    }
                } else if (s.reflected && kaiju && Math.abs(s.x - kaiju.x) < 58 && Math.abs(s.y - kaiju.y) < 105) {
                    kaiju.hp -= 28;
                    kaiju.hitFlash = 0.2;
                    score += 80;
                    fx.burst(s.x, s.y, '#38bdf8', 14, 210, 5, 0.35);
                    fx.pop(s.x, s.y - 16, 'BOOM -28!', '#38bdf8', 14);
                    eShots.splice(i, 1);
                    checkKaijuDefeat();
                }
            }

            // Ground Shockwaves
            for (let i = shockwaves.length - 1; i >= 0; i--) {
                const sw = shockwaves[i];
                sw.x += sw.vx * dt;
                if (sw.x < -50) { shockwaves.splice(i, 1); continue; }
                if (Math.abs(sw.x - mech.x) < 28 && mech.y + 34 > GROUND_Y - sw.h) {
                    shockwaves.splice(i, 1);
                    damageMech(16, '🌋 STOMPED!');
                }
            }

            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }

        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.17, x: W / 2, y: 0, z: 150, dist: 760, F: 760, cy: 268 }) : null;
        const up = (y) => GROUND_Y - y;
        // The city at night: lit houses in rows, a street with lamps, cars and crossings
        function city() {
            S.sky('#0a1030', '#6a3b8f', 330); const r = S.dice(5); for (let i = 0; i < 90; i++) { S.ctx.fillStyle = `rgba(255,255,255,${0.25 + r() * 0.6})`; S.ctx.fillRect(r() * W, r() * 190, 1.6, 1.6); } S.ctx.fillStyle = '#fff6d8'; S.ctx.beginPath(); S.ctx.arc(330, 96, 30, 0, Math.PI * 2); S.ctx.fill(); S.ctx.fillStyle = 'rgba(214,196,150,0.6)'; for (const [x, y, q] of [[320, 88, 6], [340, 102, 8], [334, 82, 4]]) { S.ctx.beginPath(); S.ctx.arc(x, y, q, 0, Math.PI * 2); S.ctx.fill(); }
            S.face(S.flat(-1400, -1200, W + 1400, 300, -1), '#2b3042');
            for (const [y, n, w, base, tone] of [[-820, 18, 62, 190, 0.55], [-480, 15, 56, 130, 0.75], [-190, 11, 46, 74, 1]]) for (let i = 0; i < n; i++) { const h = base + (i * 71 + base) % (base * 0.9), x = W / 2 + (i - (n - 1) / 2) * w * 2.25, c = S.lit(['#46557f', '#5b4a78', '#3f6680', '#74506a', '#55607c'][i % 5], tone); S.box(x, y, 0, w * (0.78 + (i % 3) * 0.1), 40, h / 2, ['#46557f', '#5b4a78', '#3f6680', '#74506a', '#55607c'][i % 5], (f, br, p) => { if (f > 3) return; const on = [], off = [], rows = Math.max(3, Math.round(h / 20)); for (let a = 0; a < 5; a++) for (let b = 0; b < rows; b++) (((a * 7 + b * 5 + i * 3) % 4) < 2 ? on : off).push(S.patch(p, 0.08 + a * 0.18, (b + 0.25) / rows, 0.20 + a * 0.18, (b + 0.78) / rows)); S.many(on, '#ffdf87'); S.many(off, 'rgba(12,16,36,0.55)'); }); void c; if (i % 3 === 0) { S.box(x, y, h, 2, 2, 16, '#94a3b8'); S.ball(x, y, h + 34, 4, '#ef4444'); } else if (i % 3 === 1) S.box(x, y, h, 14, 12, 8, '#39415a'); }
            S.face(S.flat(-1400, -120, W + 1400, 46, 0), '#3a4157'); S.face(S.flat(-1400, -128, W + 1400, -112, 3), '#9aa3b8'); const d = []; for (let i = -4; i < 20; i++) d.push(S.flat(i * 60, -2, i * 60 + 32, 3, 0.4)); S.many(d, '#f5d565'); const z = []; for (let i = 0; i < 6; i++) z.push(S.flat(330, -100 + i * 24, 390, -88 + i * 24, 0.4)); S.many(z, '#e8ecf5');
            for (const [x, c] of [[40, '#dc2626'], [250, '#facc15'], [470, '#38bdf8']]) { S.shadow(x, -92, 0.4, 26, 0.4); S.box(x, -92, 5, 26, 11, 6, c); S.box(x - 2, -92, 17, 15, 10, 5, '#bfe3ff', (f, br, p) => { if (f === 4) S.face(p, S.lit(c, br)); }); for (const w of [-15, 15]) S.barrel(x + w, -81, 6, 6, 2, 0, '#30343f'); } for (let i = 0; i < 5; i++) { const x = 60 + i * 170; S.pipe(x, -116, 0, 2.4, 1.8, 84, '#8c97ab', 8); S.box(x + 9, -116, 84, 11, 2, 1.6, '#8c97ab'); S.ball(x + 18, -116, 82, 5, '#fff2b0'); }
        }
        const kc = (c) => (kaiju.hitFlash > 0 ? '#ffffff' : c);
        // The monsters: a dinosaur, one with three heads, one of hot stone and one with wings
        function monster() {
            const kind = (wave - 1) % 4, x = kaiju.x, z0 = up(kaiju.y), st = kaiju.stunT > 0 ? Math.sin(time * 9) * 0.10 : 0, walk = Math.sin(kaiju.phase * 1.5), b = kc(kaiju.body), dark = kc(S.lit(kaiju.body, 0.75)), belly = kc(['#d9e7a8', '#d8c7ef', '#ffb347', '#f7b7cf'][kind]), sp = kaiju.spine, open = beamState ? 0.5 : 0.16 + Math.sin(time * 2) * 0.06;
            S.shadow(x + 6, 0, 0.5, 78, 0.45); const legs = S.frame(x, 0, 0, Math.PI, 0); for (const s of [-1, 1]) { const k = walk * s * 9; legs.put(k, s * 27, 28, 17, 14, 30, dark).put(k + 9, s * 27, 7, 24, 15, 7, b); for (const q of [-8, 0, 8]) legs.put(k + 35, s * 27 + q, 5, 5, 2.6, 4, '#f5efdc'); } 
            const f = S.frame(x, 0, z0, Math.PI, st), eye = (n, br, p) => { if (n === 2 || n === 3) { S.face(S.patch(p, 0.36, 0.52, 0.78, 0.82), kaiju.eye); S.face(S.patch(p, 0.56, 0.52, 0.68, 0.82), '#0b0f1a'); S.face(S.patch(p, 0.26, 0.84, 0.88, 0.95), S.lit(kaiju.body, 0.55)); } else if (n === 0) for (const u of [0.12, 0.66]) { S.face(S.patch(p, u, 0.5, u + 0.22, 0.8), kaiju.eye); S.face(S.patch(p, u + 0.07, 0.5, u + 0.15, 0.8), '#0b0f1a'); } };
            const core = (n, br, p) => { if (n === 0) for (let i = 0; i < 9; i++) S.face(S.patch(p, 0.14 + (i % 3) * 0.25, 0.14 + Math.floor(i / 3) * 0.25, 0.36 + (i % 3) * 0.25, 0.36 + Math.floor(i / 3) * 0.25), S.CUBE[(i * 5) % 6]); }, plates = (n, br, p) => { if (n === 2 || n === 3) S.many([0.2, 0.4, 0.6, 0.8].map((v) => S.patch(p, 0.62, v, 1, v + 0.03)), 'rgba(0,0,0,0.28)'); };
            f.put(0, 0, -8, 44, 38, 50, b, plates).put(8, 0, 34, 36, 40, 22, b).put(42, 0, -12, 6, 27, 40, belly, (n, br, p) => { if (n < 4) S.many([0.2, 0.4, 0.6, 0.8].map((v) => S.patch(p, 0, v, 1, v + 0.03)), 'rgba(0,0,0,0.22)'); }).put(47, 0, 14, 4, 17, 17, '#111827', core);
            const head = (hx, hy, hz, k) => { f.put(hx - 20 * k, hy, hz - 14 * k, 18 * k, 15 * k, 20 * k, b).put(hx, hy, hz + 8 * k, 32 * k, 25 * k, 17 * k, b, eye).put(hx + 34 * k, hy, hz + 2 * k, 17 * k, 21 * k, 10 * k, b).put(hx + 20 * k, hy, hz - 15 * k, 26 * k, 20 * k, 5 * k, dark, null, open); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) f.put(hx + (12 + i * 11) * k, hy + s * 18 * k, hz - 9 * k, 2.6 * k, 1.8 * k, 4 * k, '#fffdf2'); for (const s of [-1, 1]) f.put(hx + 48 * k, hy + s * 9 * k, hz + 9 * k, 2, 2.6 * k, 2 * k, '#0b0f1a').put(hx - 16 * k, hy + s * 20 * k, hz + 32 * k, 5 * k, 4 * k, 10 * k, '#f5efdc', null, -0.4); };
            if (kind === 1) { head(28, 0, 98, 0.86); head(12, -46, 74, 0.66); head(12, 46, 74, 0.66); } else head(22, 0, 82, 1);
            const punch = Math.sin(time * 3) * 0.3; for (const s of [-1, 1]) { const big = kind === 2 ? 1.6 : 1; f.put(26, s * 47, 24, 11 * big, 10 * big, 22 * big, dark, null, -0.6 + punch * s).put(48, s * 47, 6 + punch * 16 * s, 14 * big, 9 * big, 9 * big, b); for (const q of [-5, 0, 5]) f.put(64 * (kind === 2 ? 1.08 : 1), s * 47 + q, 4 + punch * 16 * s, 5, 2, 2, '#f5efdc'); }
            if (kind !== 2) for (let i = 0; i < 6; i++) f.put(-46 - i * 21, Math.sin(time * 3 - i * 0.6) * i * 3.4, -40 - i * 5 + (i > 3 ? (i - 3) * 9 : 0), 14, 19 - i * 2.6, 17 - i * 2.3, i % 2 ? dark : b).put(-46 - i * 21, Math.sin(time * 3 - i * 0.6) * i * 3.4, -18 - i * 7 + (i > 3 ? (i - 3) * 9 : 0), 5, 2, 8 - i * 0.6, sp, null, 0.5); else for (const [a, q, c] of [[45, -30, 20], [30, 39, -20], [-10, 40, 20], [45, 24, -40], [0, -40, 0]]) f.put(a, q, c, 4, 4, 14, '#ffd34d', null, 0.6);
            for (let i = 0; i < 5; i++) f.put(-44 - (i === 2 ? 4 : 0), 0, 58 - i * 24, 12, 3, 15 - Math.abs(i - 2) * 2.6, sp, null, 0.7); if (kind === 3) for (const s of [-1, 1]) { const w = Math.sin(time * 4) * 14; f.put(-30, s * 60, 60 + w * 0.5, 24, 26, 3, '#4c0b2b').put(-42, s * 104, 74 + w, 30, 24, 2.4, '#7c1240').put(-30, s * 84, 66 + w * 0.8, 3, 46, 4, sp); }
            legs.draw(); f.draw(); if (kaiju.stunT > 0) for (let i = 0; i < 5; i++) { const a = time * 5 + i * 1.257; S.star(x - 26 + Math.cos(a) * 44, Math.sin(a) * 44, z0 + 132, 9, a, '#fde047'); }
        }
        // Your robot: white armour, blue chest, a gold horn, rocket pods, wings with jets and a sword
        function robot() {
            const x = mech.x, z = up(mech.y), run = mech.grounded ? Math.sin(time * 11) * clamp(Math.abs(mech.vx) / 200, 0, 1) : 0.25, tilt = clamp(mech.vx / 900, -0.25, 0.3), f = S.frame(x, 0, z, 0, tilt), w = '#f1f5fb', b = '#2456d6', r = '#dc2626', y = '#facc15', g = '#4b5568';
            S.shadow(x, 0, 0.5, Math.max(14, 30 - z * 0.05), 0.42); for (const s of [-1, 1]) f.put(run * s * 7, s * 9, -14, 5.6, 5, 9, w).put(run * s * 11 + 1, s * 9, -24, 6.6, 6, 8, w).put(run * s * 11 + 6, s * 9, -31.4, 10, 6.4, 3, r).put(run * s * 9 + 6, s * 9, -18, 2, 5.4, 3, y).put(-10, s * 13, 14, 4, 2, 15, w, null, -0.45).put(-14, s * 19, 24, 3, 1.6, 15, b, null, -0.55).put(-9, s * 6, 4, 4, 4, 6, g).put(1, s * 18, 13, 8, 6, 6, w).put(1, s * 18, 21, 7, 5, 3, r).put(12, s * 18, 21, 5, 4, 2.6, g);
            f.put(0, 0, -5, 7, 10, 5, w).put(0, 0, 9, 9, 12, 10, b).put(8, 0, 6, 3, 6, 5, r).put(9, 0, 14, 2.6, 11, 3.6, y).put(0, 0, 19, 6, 8, 2, w);
            f.put(1, 0, 28, 8.4, 8.4, 8.4, '#14161d', S.stickers(S.CUBE, 2)).put(9.4, 0, 29, 1, 7, 2.4, '#4ade80').put(6, 0, 38, 3, 9.4, 2, w); for (const s of [-1, 1]) f.put(10, s * 6, 41, 1.4, 6, 1.4, y); const swing = slashFx > 0 ? 1.2 - slashFx * 3 : 0;
            f.put(12, -18, 5, 9, 4, 4, w).put(20, -18, 5, 4, 4.4, 4.4, r).put(24, -18, 8, 14, 3, 3, g).put(39, -18, 8, 3, 2, 2, '#111827').put(8, 18, 4, 7, 4, 4, w).put(16, 18, 4, 4, 4.4, 4.4, b); if (mech.charge >= 100 || slashFx > 0) f.put(20, 18, 26 - swing * 14, slashFx > 0 ? 70 : 2.4, 1.6, slashFx > 0 ? 4 : 30, '#fff3a0', null, swing); else f.put(20, 24, 6, 3, 2, 15, r, (n, br, p) => { if (n === 0 || n === 2) S.face(S.patch(p, 0.15, 0.12, 0.85, 0.88), S.lit(y, br)); }); f.draw();
            if (!mech.grounded) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) S.ball(x - 11 - i, s * 7, z - 10 - i * 9 - Math.random() * 4, 7 - i * 1.4, i < 2 ? '#e0f7ff' : '#38bdf8');
            if (mech.shieldOn) { const p = S.spot(x + 20, 0, z + 4), q = p && ctx.createRadialGradient(p.x - 14, p.y, 4, p.x, p.y, 46); if (p) { if (q && q.addColorStop) { q.addColorStop(0, 'rgba(125,211,252,0.05)'); q.addColorStop(0.75, 'rgba(56,189,248,0.32)'); q.addColorStop(1, 'rgba(186,240,255,0.85)'); } ctx.fillStyle = q; ctx.beginPath(); ctx.arc(p.x, p.y, 44, -1.35, 1.35); ctx.fill(); ctx.strokeStyle = '#e0f7ff'; ctx.lineWidth = 3; ctx.stroke(); } }
        }
        function draw(overlayTitle, overlaySub, accent) {
            if (!S) { if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent); return; }
            const sh = fx.getShake(); S.begin(); ctx.translate(sh.x, sh.y); S.still('city', city);
            for (let i = 0; i < 3; i++) { const x = 120 + i * 240, q = Math.sin(time * 0.9 + i * 2) * 110; ctx.fillStyle = 'rgba(150,210,255,0.07)'; ctx.beginPath(); ctx.moveTo(x, 330); ctx.lineTo(x + q - 45, 0); ctx.lineTo(x + q + 45, 0); ctx.closePath(); ctx.fill(); }
            if (kaiju) S.add(kaiju.x, 0, 100, monster);
            for (const q of shockwaves) S.add(q.x, 4, 10, () => { for (let k = 0; k < 7; k++) { const a = k - 3; S.box(q.x + a * 6, 4 + (k % 2) * 14 - 7, 0, 5, 6, (q.h * (1 - Math.abs(a) / 4.5)) / 2, k % 2 ? '#7a6a5c' : q.col, null, k); } });
            for (const r of rockets) { const z = up(r.y); S.add(r.x, -14, z, () => { const f = S.frame(r.x, -14, z, 0, Math.atan2(r.vy, r.vx)); f.put(0, 0, 0, 9, 3, 3, '#f1f5fb').put(11, 0, 0, 3.4, 2.4, 2.4, '#ef4444').put(-8, 0, 0, 2, 6, 1, '#ef4444').put(-8, 0, 0, 2, 1, 6, '#ef4444'); f.draw(); for (let i = 1; i < 5; i++) { const p = f.at(-10 - i * 6, 0, 0); S.ball(p[0], p[1], p[2], 5.4 - i, i < 2 ? '#fff3b0' : '#fb923c'); } }); }
            for (const s of eShots) { const z = up(s.y); S.add(s.x, 0, z, () => { ctx.globalAlpha = 0.4; S.ball(s.x, 0, z, s.r * 1.9, s.col); ctx.globalAlpha = 1; S.ball(s.x, 0, z, s.r, s.col); S.ball(s.x, 1, z, s.r * 0.5, '#ffffff'); }); }
            if (mech && (mech.invuln <= 0 || Math.floor(mech.invuln * 16) % 2 === 0)) S.add(mech.x, 2, up(mech.y), robot);
            if (beamState && kaiju) S.add(kaiju.x - 90, 30, up(beamState.y), () => {
                const x0 = kaiju.x - 74, y = beamState.y; if (beamState.stage === 'charge') { ctx.strokeStyle = kaiju.beam; ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(0, y); ctx.stroke(); ctx.setLineDash([]); const r = 12 + (1 - beamState.t) * 20; ctx.globalAlpha = 0.45; S.ball(x0, 0, up(y), r * 1.7, kaiju.beam); ctx.globalAlpha = 1; S.ball(x0, 0, up(y), r, '#ffffff'); }
                else { const c = beamState.reflected ? '#38bdf8' : kaiju.beam, l = beamState.reflected ? mech.x + 40 : 0; for (const [h, a, q] of [[30, 0.25, c], [21, 0.5, c], [13, 0.9, c], [6, 1, '#ffffff']]) { ctx.globalAlpha = a; ctx.fillStyle = q; const k = h + Math.sin(time * 50 + h) * 2; ctx.fillRect(l, y - k, x0 - l, k * 2); } ctx.globalAlpha = 1; for (let i = 0; i < 12; i++) S.ball(l + ((i * 71 + time * 900) % Math.max(1, x0 - l)), 0, up(y) + Math.sin(i * 7 + time * 30) * 24, 3, '#ffffff'); }
            });
            S.end(); ctx.save(); ctx.translate(sh.x, sh.y);
            if (kaiju && kaiju.stunT > 0) S.words('💫 STAGGERED!', kaiju.x - 20, 0, up(kaiju.y) + 158, 16, '#fde047');
            if (slashFx > 0 && kaiju) { const t = slashFx / 0.65; ctx.globalAlpha = clamp(t, 0, 1); for (const [w, c] of [[30, 'rgba(253,224,71,0.5)'], [16, '#fde047'], [6, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w * t; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(mech.x + 20, mech.y + 40); ctx.quadraticCurveTo(W * 0.55, 40, W - 30, GROUND_Y - 20); ctx.stroke(); } ctx.globalAlpha = 1; }
            if (kaiju) { const bw = 340, bx = W - bw - 18, by = 14; ctx.fillStyle = 'rgba(8,12,28,0.9)'; rr(ctx, bx, by, bw, 24, 8); ctx.fill(); ctx.fillStyle = kaiju.beam; rr(ctx, bx + 3, by + 3, (bw - 6) * clamp(kaiju.hp / kaiju.maxHp, 0, 1), 18, 6); ctx.fill(); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2; rr(ctx, bx, by, bw, 24, 8); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.font = '800 12px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`🦖 ${kaiju.name}  ${Math.max(0, Math.ceil(kaiju.hp))}/${kaiju.maxHp}`, bx + bw / 2, by + 16); }
            if (mech) { ctx.fillStyle = 'rgba(8,12,28,0.88)'; rr(ctx, 14, 12, 226, 58, 10); ctx.fill(); ctx.font = '800 10px Outfit, sans-serif'; ctx.textAlign = 'left'; for (const [y, v, c, n] of [[19, mech.hp / mech.maxHp, '#22c55e', '❤️'], [35, mech.shieldEn / 100, '#38bdf8', '🛡️'], [51, mech.charge / 100, mech.charge >= 100 ? '#fde047' : '#f59e0b', '⚔️']]) { ctx.fillStyle = '#ffffff'; ctx.fillText(n, 20, y + 10); ctx.fillStyle = '#1e293b'; ctx.fillRect(40, y, 190, 11); ctx.fillStyle = c; ctx.fillRect(40, y, 190 * clamp(v, 0, 1), 11); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(40, y, 190 * clamp(v, 0, 1), 4); } }
            ctx.fillStyle = 'rgba(8,12,28,0.72)'; ctx.fillRect(0, H - 62, W, 62); ctx.lineWidth = 2; ctx.fillStyle = mech && mech.shieldOn ? '#0284c7' : 'rgba(15,23,42,0.95)'; ctx.strokeStyle = '#38bdf8'; rr(ctx, SHIELD_BTN.x, SHIELD_BTN.y, SHIELD_BTN.w, SHIELD_BTN.h, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#e0f2fe'; ctx.font = '800 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🛡️ SHIELD (Shift)', SHIELD_BTN.x + SHIELD_BTN.w / 2, SHIELD_BTN.y + 25);
            const ready = mech && mech.charge >= 100; ctx.fillStyle = ready ? '#ca8a04' : 'rgba(15,23,42,0.95)'; ctx.strokeStyle = ready ? '#fde047' : '#64748b'; rr(ctx, SWORD_BTN.x, SWORD_BTN.y, SWORD_BTN.w, SWORD_BTN.h, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = ready ? '#fef08a' : '#cbd5e1'; ctx.fillText(ready ? '⚔️ GIGA-SWORD! (E)' : `⚔️ SWORD ${Math.floor(mech ? mech.charge : 0)}%`, SWORD_BTN.x + SWORD_BTN.w / 2, SWORD_BTN.y + 25);
            ctx.fillStyle = '#dbe4f3'; ctx.font = '700 11px Outfit, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('WASD / Drag: move + jump', 360, 441); ctx.fillText('Click / Space: rockets  •  Shift: reflect', 360, 458);
            fx.draw(ctx); ctx.restore();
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
            resetState();
            updateHud();
            draw('🤖 KAIJU MECH BATTLE!', 'WASD/Drag to boost • Click/Space: Rockets • Shift/Shield: Reflect Atomic Beams!', '#38bdf8');
        }

        function inBox(p, b) { return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }

        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const p = getCanvasPoint(canvas, e);
            if (e.button === 2 || inBox(p, SHIELD_BTN)) {
                ptr.shieldHold = true;
                return;
            }
            if (inBox(p, SWORD_BTN)) {
                triggerGigaSword();
                return;
            }
            ptr.down = true; ptr.x = p.x; ptr.y = p.y;
            fireRocket(p.x, p.y);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const p = getCanvasPoint(canvas, e);
            if (ptr.down) { ptr.x = p.x; ptr.y = p.y; }
        });
        window.addEventListener('pointerup', () => { ptr.down = false; ptr.shieldHold = false; });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (e.key === ' ' && !active) { start(); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = true;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = true;
            if (e.key === 'Shift') keys.shield = true;
            if (e.key === ' ') keys.fire = true;
            if (e.key === 'e' || e.key === 'E' || e.key === 'f' || e.key === 'F' || e.key === 'q' || e.key === 'Q') triggerGigaSword();
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'Shift') keys.shield = false;
            if (e.key === ' ') keys.fire = false;
        });

        wireButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 2: 🔭 ROOFTOP TARGET SNIPER (`sniper`)
    // Scoped sharpshooter range with breath sway, windage arrow & headshot streaks!
    // =========================================================================
    // 🧊 A real 3D picture (arcade-look3d.js); without 3D a game draws its old one
    const look3D = (id, ctx, state) => Boolean(global.Look3D && global.Look3D.draw(id, ctx, ctx.canvas.width, ctx.canvas.height, state)), skin3D = () => (global.CubeSkin && global.CubeSkin.isCustom() ? global.CubeSkin.getPalette() : null);
    const edge3D = (on, ctx, text, x, y) => { if (!on) return; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(16, 20, 60, 0.85)'; ctx.strokeText(text, x, y); };

    (function initSniperGame() {
        const ID = 'sniper';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width || 720, H = canvas.height || 480;
        const BEST_KEY = 'cube_' + ID + '_best';
        const MAX_AMMO = 6;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), streak = 0, maxStreak = 0, stage = 1;
        let timeLeft = 60, ammo = MAX_AMMO, reloadT = 0, fireCd = 0, recoilY = 0;
        let breath = 100, holdingBreath = false, wind = 1.4, windTarget = 1.4, windCd = 7;
        let aimX = W / 2, aimY = H / 2, swayX = 0, swayY = 0, elapsed = 0;
        let targets = [], hitMark = { t: 0, crit: false, x: 0, y: 0 }, muzzleFlash = 0;
        let keys = { l: false, r: false, u: false, d: false, shift: false };
        let spawnCd = 0.6;
        const fx = makeJuice();

        const roofs = [
            { x: 0, y: 392, w: 220, h: 100 },
            { x: 250, y: 360, w: 210, h: 130 },
            { x: 492, y: 382, w: 228, h: 110 }
        ];

        function spawnTarget() {
            const roll = Math.random();
            if (roll < 0.36) {
                // Hovering Cube Drone
                const fromLeft = Math.random() < 0.5;
                const spd = (80 + stage * 18) * (0.8 + Math.random() * 0.5);
                targets.push({
                    kind: 'drone',
                    x: fromLeft ? -30 : W + 30,
                    y: rand(88, 255),
                    vx: fromLeft ? spd : -spd,
                    vy: 0, phase: Math.random() * 6,
                    r: 22, hp: 1, pts: 120, life: 9
                });
            } else if (roll < 0.62) {
                // Floating Bonus Balloon
                const cols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899'];
                targets.push({
                    kind: 'balloon',
                    x: rand(70, W - 70),
                    y: H + 26,
                    vx: wind * 10,
                    vy: -(52 + Math.random() * 34),
                    phase: Math.random() * 6,
                    r: 20, hp: 1, pts: 100, col: cols[Math.floor(Math.random() * cols.length)], life: 10
                });
            } else if (roll < 0.86) {
                // Pop-up Rooftop Armor Target
                const rf = roofs[Math.floor(Math.random() * roofs.length)];
                targets.push({
                    kind: 'armor',
                    x: rand(rf.x + 34, rf.x + rf.w - 34),
                    y: rf.y + 30,
                    baseY: rf.y - 26,
                    vx: 0, vy: 0, popT: 0,
                    r: 24, hp: 2, maxHp: 2, pts: 160, life: 5.5 - Math.min(2, stage * 0.2)
                });
            } else {
                // Fast Golden Bullseye!
                const fromLeft = Math.random() < 0.5;
                const spd = 155 + stage * 22;
                targets.push({
                    kind: 'gold',
                    x: fromLeft ? -24 : W + 24,
                    y: rand(95, 290),
                    vx: fromLeft ? spd : -spd,
                    vy: Math.sin(Math.random() * 6) * 25,
                    phase: Math.random() * 6,
                    r: 18, hp: 1, pts: 350, life: 7
                });
            }
        }

        function resetState() {
            score = 0; streak = 0; maxStreak = 0; stage = 1;
            timeLeft = 60; ammo = MAX_AMMO; reloadT = 0; fireCd = 0; recoilY = 0;
            breath = 100; holdingBreath = false; wind = rand(-2.8, 2.8); windTarget = wind; windCd = 6;
            aimX = W / 2; aimY = H / 2 - 20; elapsed = 0; spawnCd = 0.2; muzzleFlash = 0;
            targets = []; hitMark = { t: 0, crit: false, x: 0, y: 0 };
            fx.clear();
            for (let i = 0; i < 4; i++) spawnTarget();
            setElText(ID + '-status', '🎯 Aim for glowing eyes & gold centers! Hold Shift to steady breath.');
        }

        function updateHud() {
            const wDir = wind >= 0 ? '→' : '←';
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `⏱ ${Math.ceil(timeLeft)}s • Wind ${wDir}${Math.abs(wind).toFixed(1)}`);
            setElText(ID + '-stat3', `🔥 x${Math.min(5, 1 + Math.floor(streak / 2))} • 🔫 ${ammo}/${MAX_AMMO}`);
            setElText(ID + '-best', best);
        }

        function triggerReload() {
            if (reloadT > 0 || ammo === MAX_AMMO) return;
            reloadT = 0.85;
            playSweep(240, 480, 0.14, 'triangle', 0.08);
            fx.pop(aimX, aimY + 42, '🔄 RELOADING...', '#38bdf8', 13);
        }

        function fireShot() {
            if (!active || paused || fireCd > 0 || reloadT > 0) return;
            if (ammo <= 0) { triggerReload(); return; }
            ammo--;
            fireCd = 0.24;
            recoilY = -16;
            muzzleFlash = 0.1;
            fx.shake(4);
            playSweep(620, 95, 0.15, 'sawtooth', 0.14);

            // Actual impact point = crosshair + sway + mild windage offset
            const ix = aimX + swayX + wind * 6.5;
            const iy = aimY + swayY;
            fx.ring(ix, iy, '#fef08a', 26, 0.18, 2.5);

            let hitAny = false;
            for (let i = targets.length - 1; i >= 0; i--) {
                const t = targets[i];
                const d = dist(ix, iy, t.x, t.y);
                const headY = t.kind === 'armor' ? t.y - 16 : t.y;
                const dCrit = dist(ix, iy, t.x, headY);
                const critHit = (t.kind === 'drone' && dCrit < 10) ||
                                (t.kind === 'armor' && dCrit < 11) ||
                                (t.kind === 'gold' && dCrit < 9);

                if (d <= t.r + 5 || critHit) {
                    hitAny = true;
                    const dmg = critHit ? 3 : 1;
                    t.hp -= dmg;
                    hitMark = { t: 0.24, crit: critHit, x: ix, y: iy };

                    if (t.hp <= 0) {
                        streak++;
                        if (streak > maxStreak) maxStreak = streak;
                        const mult = Math.min(5, 1 + Math.floor(streak / 2));
                        const gain = Math.round(t.pts * (critHit ? 2 : 1) * mult);
                        score += gain;
                        stage = 1 + Math.floor(score / 1800);

                        if (t.kind === 'balloon') {
                            timeLeft = Math.min(75, timeLeft + 2.5);
                            fx.pop(t.x, t.y - 14, `🎈 +2.5s +${gain}`, '#4ade80', 15);
                            playTone(740, 0.09, 'sine', 0.12);
                        } else if (t.kind === 'gold') {
                            timeLeft = Math.min(75, timeLeft + 4);
                            fx.pop(t.x, t.y - 18, `⭐ BULLSEYE! +${gain}`, '#fde047', 18);
                            safeCoins(2, 'Golden Bullseye Snipe!', ID, true);
                            playChord([659, 880, 1318], 0.24, 'triangle', 0.14);
                        } else if (critHit) {
                            timeLeft = Math.min(75, timeLeft + 1.5);
                            fx.pop(t.x, t.y - 18, `💀 HEADSHOT x${mult}! +${gain}`, '#fde047', 16);
                            playChord([587, 880], 0.14, 'triangle', 0.12);
                        } else {
                            fx.pop(t.x, t.y - 14, `+${gain}`, '#38bdf8', 14);
                            playTone(520, 0.08, 'triangle', 0.1);
                        }
                        fx.burst(t.x, t.y, critHit ? '#fde047' : '#38bdf8', critHit ? 18 : 11, 210, 4, 0.42);
                        targets.splice(i, 1);
                    } else {
                        fx.burst(ix, iy, '#94a3b8', 8, 120, 3, 0.25);
                        fx.pop(t.x, t.y - 18, '🛡️ ARMOR CRACK!', '#fb923c', 13);
                        playTone(220, 0.08, 'square', 0.1);
                    }
                    break;
                }
            }

            if (!hitAny) {
                streak = 0;
                fx.burst(ix, iy, '#cbd5e1', 5, 80, 2.5, 0.2);
            }
            if (ammo === 0) triggerReload();
            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            resetState();
            setPauseBtn(ID, false);
            updateHud();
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
                draw('⏸️ SNIPER RANGE PAUSED', 'Press P or Resume to keep your streak alive!', '#fde047');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            elapsed += dt;
            fx.step(dt);
            if (fireCd > 0) fireCd -= dt;
            if (muzzleFlash > 0) muzzleFlash -= dt;
            if (hitMark.t > 0) hitMark.t -= dt;
            if (recoilY < 0) recoilY = Math.min(0, recoilY + dt * 52);

            if (reloadT > 0) {
                reloadT -= dt;
                if (reloadT <= 0) { ammo = MAX_AMMO; playTone(660, 0.08, 'triangle', 0.1); }
            }

            holdingBreath = keys.shift && breath > 4;
            if (holdingBreath) breath = Math.max(0, breath - 38 * dt);
            else breath = Math.min(100, breath + 24 * dt);

            const tScale = holdingBreath ? 0.45 : 1;
            timeLeft -= dt;
            if (timeLeft <= 0) {
                timeLeft = 0;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (score >= 400) safeCoins(Math.min(18, Math.floor(score / 250)), 'Sharpshooter Bonus!', ID, true);
                safeSfx('fanfare');
                setElText(ID + '-status', `🏆 Range Complete! Score: ${score} • Best Streak: ${maxStreak}`);
                updateHud();
                draw('🔭 RANGE COMPLETE!', `Final Score: ${score} • Best Streak: ${maxStreak} • Tap or START to shoot again!`, '#fde047');
                return;
            }

            // Wind shifts gradually
            windCd -= dt;
            if (windCd <= 0) {
                windCd = rand(5, 9);
                windTarget = rand(-3.5, 3.5);
            }
            wind += (windTarget - wind) * dt * 1.4;

            // Keyboard aim
            const kSpd = holdingBreath ? 210 : 340;
            if (keys.l) aimX -= kSpd * dt;
            if (keys.r) aimX += kSpd * dt;
            if (keys.u) aimY -= kSpd * dt;
            if (keys.d) aimY += kSpd * dt;
            aimX = clamp(aimX, 40, W - 40);
            aimY = clamp(aimY, 45, H - 45);

            // Breath sway (Lissajous drift)
            const swayAmp = holdingBreath ? 2.5 : 12.5;
            swayX = Math.sin(elapsed * 1.9) * swayAmp;
            swayY = Math.cos(elapsed * 2.7) * (swayAmp * 0.72) + recoilY;

            // Spawn & move targets
            spawnCd -= dt;
            if (spawnCd <= 0 && targets.length < 7) {
                spawnTarget();
                spawnCd = Math.max(0.55, 1.35 - stage * 0.08);
            }
            const mdt = dt * tScale;
            for (let i = targets.length - 1; i >= 0; i--) {
                const t = targets[i];
                t.life -= mdt;
                if (t.kind === 'drone') {
                    t.x += t.vx * mdt;
                    t.y += Math.sin(elapsed * 3.4 + t.phase) * 32 * mdt;
                } else if (t.kind === 'balloon') {
                    t.x += (wind * 14 + Math.sin(elapsed * 2.5 + t.phase) * 18) * mdt;
                    t.y += t.vy * mdt;
                } else if (t.kind === 'armor') {
                    t.popT = Math.min(1, t.popT + mdt * 4);
                    t.y = t.baseY + (1 - t.popT) * 56;
                } else if (t.kind === 'gold') {
                    t.x += t.vx * mdt;
                    t.y += Math.sin(elapsed * 5 + t.phase) * 60 * mdt;
                }
                if (t.life <= 0 || t.x < -70 || t.x > W + 70 || t.y < -50) {
                    targets.splice(i, 1);
                }
            }
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            const sh = fx.getShake();
            ctx.save();
            ctx.translate(sh.x, sh.y);

            const real3D = look3D(ID, ctx, { targets, roofs });
            if (!real3D) {
            // Dawn Rooftop Horizon
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#0f172a');
            sky.addColorStop(0.55, '#1e3a5f');
            sky.addColorStop(1, '#7c2d12');
            ctx.fillStyle = sky;
            ctx.fillRect(-16, -16, W + 32, H + 32);

            // Distant city silhouette
            ctx.fillStyle = '#1e293b';
            for (let i = 0; i < 18; i++) {
                const bh = 55 + ((i * 37) % 105);
                ctx.fillRect(i * 42, 370 - bh, 36, bh + 40);
            }

            // Targets
            for (const t of targets) {
                if (t.kind === 'armor' && global.CubeProps?.draw(ctx, 'robot', t.x, t.y, 66, { colors: [t.hp < t.maxHp ? '#f2711c' : '#5b6f8c', '#fde047'] })) continue;
                if (t.kind === 'gold' && global.CubeProps?.draw(ctx, 'coin', t.x, t.y, 40)) continue;
                if (t.kind === 'drone' && global.CubeProps?.draw(ctx, 'saucer', t.x, t.y, 62, { colors: ['#ef4444'] })) continue;
                if (t.kind === 'drone') {
                    // Spinning rotors
                    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.moveTo(t.x - 28, t.y - 14); ctx.lineTo(t.x + 28, t.y - 14); ctx.stroke();
                    drawMiniCubie(ctx, t.x, t.y, 34, {
                        body: '#334155', stickers: ['#38bdf8', '#0284c7', '#0ea5e9', '#64748b'],
                        stroke: '#e2e8f0', face: false
                    });
                    // Glowing red headshot eye!
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath(); ctx.arc(t.x, t.y, 7.5, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#fef08a';
                    ctx.beginPath(); ctx.arc(t.x, t.y, 3, 0, Math.PI * 2); ctx.fill();
                } else if (t.kind === 'balloon') {
                    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.5;
                    ctx.beginPath(); ctx.moveTo(t.x, t.y + 18); ctx.lineTo(t.x + Math.sin(elapsed * 4) * 5, t.y + 42); ctx.stroke();
                    ctx.fillStyle = t.col;
                    ctx.beginPath(); ctx.ellipse(t.x, t.y, 17, 21, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = 'rgba(255,255,255,0.45)';
                    ctx.beginPath(); ctx.ellipse(t.x - 5, t.y - 7, 4, 7, -0.3, 0, Math.PI * 2); ctx.fill();
                } else if (t.kind === 'armor') {
                    // Armored Cubie Soldier
                    ctx.fillStyle = t.hp < t.maxHp ? '#f97316' : '#475569';
                    rr(ctx, t.x - 19, t.y - 2, 38, 30, 6); ctx.fill();
                    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2; ctx.stroke();
                    // Glowing Head Visor
                    ctx.fillStyle = '#1e293b';
                    rr(ctx, t.x - 12, t.y - 26, 24, 22, 5); ctx.fill();
                    ctx.fillStyle = '#fde047';
                    ctx.fillRect(t.x - 8, t.y - 19, 16, 7);
                } else if (t.kind === 'gold') {
                    ctx.fillStyle = '#f59e0b';
                    ctx.beginPath(); ctx.arc(t.x, t.y, 18, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath(); ctx.arc(t.x, t.y, 12, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath(); ctx.arc(t.x, t.y, 6.5, 0, Math.PI * 2); ctx.fill();
                }
            }

            // Rooftop Parapets (foreground cover)
            for (const rf of roofs) {
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(rf.x, rf.y, rf.w, rf.h);
                ctx.fillStyle = '#334155';
                ctx.fillRect(rf.x, rf.y, rf.w, 10);
            }

            }
            fx.draw(ctx);

            // Sniper Scope Vignette Overlay centered on (aimX+swayX, aimY+swayY)
            const cx = aimX + swayX, cy = aimY + swayY, R = 148;
            ctx.save();
            ctx.beginPath();
            ctx.rect(-20, -20, W + 40, H + 40);
            ctx.arc(cx, cy, R, 0, Math.PI * 2, true);
            ctx.fillStyle = real3D ? 'rgba(12, 24, 70, 0.46)' : 'rgba(2, 6, 23, 0.72)';
            ctx.fill();

            // Scope Ring & Mil-Dot Crosshair
            ctx.strokeStyle = holdingBreath ? '#38bdf8' : '#e2e8f0';
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

            ctx.strokeStyle = 'rgba(248, 250, 252, 0.78)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(cx - R, cy); ctx.lineTo(cx - 10, cy);
            ctx.moveTo(cx + 10, cy); ctx.lineTo(cx + R, cy);
            ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy - 10);
            ctx.moveTo(cx, cy + 10); ctx.lineTo(cx, cy + R);
            ctx.stroke();

            // Mil-dots
            ctx.fillStyle = '#f8fafc';
            for (let m = 28; m < R - 10; m += 26) {
                ctx.fillRect(cx + m - 1, cy - 4, 2, 8);
                ctx.fillRect(cx - m - 1, cy - 4, 2, 8);
                ctx.fillRect(cx - 4, cy + m - 1, 8, 2);
                ctx.fillRect(cx - 4, cy - m - 1, 8, 2);
            }
            // Center Red Dot
            ctx.fillStyle = '#ef4444';
            ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();

            // Windage Compensation Dot (cyan) showing exact wind push!
            const wx = cx + wind * 6.5;
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(wx, cy, 5, 0, Math.PI * 2); ctx.stroke();

            // Hit Marker X
            if (hitMark.t > 0) {
                ctx.strokeStyle = hitMark.crit ? '#fde047' : '#ffffff';
                ctx.lineWidth = hitMark.crit ? 3.5 : 2.5;
                const s = 12;
                ctx.beginPath();
                ctx.moveTo(cx - s, cy - s); ctx.lineTo(cx - 4, cy - 4);
                ctx.moveTo(cx + s, cy - s); ctx.lineTo(cx + 4, cy - 4);
                ctx.moveTo(cx - s, cy + s); ctx.lineTo(cx - 4, cy + 4);
                ctx.moveTo(cx + s, cy + s); ctx.lineTo(cx + 4, cy + 4);
                ctx.stroke();
            }
            ctx.restore();

            if (muzzleFlash > 0) {
                ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
                ctx.fillRect(0, 0, W, H);
            }

            // HUD: Wind Indicator (top-center), Ammo Magazine (bottom-right), Breath Gauge (bottom-left)
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            rr(ctx, W / 2 - 96, 12, 192, 34, 10); ctx.fill();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#e0f2fe'; ctx.font = '800 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            const arrow = wind >= 0.2 ? '━━▶' : (wind <= -0.2 ? '◀━━' : '• CALM •');
            ctx.fillText(`WIND ${arrow} ${Math.abs(wind).toFixed(1)}`, W / 2, 33);

            // Breath gauge
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            rr(ctx, 14, H - 46, 166, 32, 8); ctx.fill();
            ctx.fillStyle = '#1e293b'; ctx.fillRect(22, H - 24, 150, 6);
            ctx.fillStyle = holdingBreath ? '#38bdf8' : '#22c55e';
            ctx.fillRect(22, H - 24, 150 * (breath / 100), 6);
            ctx.fillStyle = '#cbd5e1'; ctx.font = '700 11px Outfit, sans-serif'; ctx.textAlign = 'left';
            ctx.fillText('🫁 STEADY BREATH (Shift)', 22, H - 30);

            // Ammo bullets
            ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
            rr(ctx, W - 156, H - 46, 142, 32, 8); ctx.fill();
            for (let i = 0; i < MAX_AMMO; i++) {
                ctx.fillStyle = i < ammo ? '#facc15' : '#334155';
                rr(ctx, W - 144 + i * 20, H - 40, 12, 20, 3); ctx.fill();
            }
            if (reloadT > 0) {
                ctx.fillStyle = '#38bdf8'; ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('RELOADING...', W - 85, H - 26);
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
            resetState();
            updateHud();
            draw('🔭 ROOFTOP TARGET SNIPER!', 'Aim Mouse/Touch/WASD • Click/Space to Snipe • Watch Wind Dot & Hit Headshots!', '#fde047');
        }

        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const p = getCanvasPoint(canvas, e);
            aimX = clamp(p.x, 40, W - 40);
            aimY = clamp(p.y, 45, H - 45);
        });
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const p = getCanvasPoint(canvas, e);
            aimX = clamp(p.x, 40, W - 40);
            aimY = clamp(p.y, 45, H - 45);
            fireShot();
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (e.key === ' ' && !active) { start(); return; }
            if (e.key === ' ') fireShot();
            if (e.key === 'r' || e.key === 'R') triggerReload();
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = true;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = true;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = true;
            if (e.key === 'Shift') keys.shift = true;
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
            if (e.key === 'Shift') keys.shift = false;
        });

        wireButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 3: 🧟 ZOMBIE MALL HORDE (`zombie`)
    // Top-down twin-stick arena shooter! Shotgun, Railgun, Minigun, Flamethrower
    // crates + Medkits + escalating waves & Giant Mall Brute Bosses!
    // =========================================================================
    (function initZombieGame() {
        const ID = 'zombie';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width || 720, H = canvas.height || 480;
        const BEST_KEY = 'cube_' + ID + '_best';
        const WEAPONS = {
            blaster: { name: 'Blaster', cd: 0.2, col: '#38bdf8', ammo: Infinity },
            shotgun: { name: 'Shotgun', cd: 0.44, col: '#f97316', ammo: 26 },
            railgun: { name: 'Railgun', cd: 0.52, col: '#22d3ee', ammo: 18 },
            minigun: { name: 'Minigun', cd: 0.075, col: '#facc15', ammo: 95 },
            flame:   { name: 'Flamer',  cd: 0.06, col: '#ef4444', ammo: 110 }
        };
        const PILLARS = [
            { x: 180, y: 150, r: 26 }, { x: W - 180, y: 150, r: 26 },
            { x: 180, y: H - 140, r: 26 }, { x: W - 180, y: H - 140, r: 26 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1, kills = 0, toSpawn = 0;
        let player = null, zombies = [], bullets = [], eSpits = [], crates = [], rails = [];
        let spawnCd = 0, crateCd = 5, mouse = { x: W / 2, y: H / 2, down: false, active: false };
        let touchMove = null;
        let keys = { l: false, r: false, u: false, d: false, fire: false };
        const fx = makeJuice();

        function startWave(wNum) {
            wave = wNum;
            toSpawn = 7 + wave * 4;
            spawnCd = 0.4;
            if (wave % 3 === 0) {
                spawnZombie(true);
                fx.pop(W / 2, 76, `⚠️ WAVE ${wave}: GIANT MALL BRUTE!`, '#ef4444', 19);
                playSweep(150, 60, 0.35, 'sawtooth', 0.14);
            } else {
                fx.pop(W / 2, 76, `🧟 WAVE ${wave} INCOMING!`, '#4ade80', 18);
            }
            setElText(ID + '-status', `Wave ${wave} • Grab glowing Weapon Crates & Medkits!`);
        }

        function spawnZombie(isBoss = false) {
            const edge = Math.floor(Math.random() * 4);
            let x = 0, y = 0;
            if (edge === 0) { x = rand(40, W - 40); y = -28; }
            else if (edge === 1) { x = W + 28; y = rand(40, H - 40); }
            else if (edge === 2) { x = rand(40, W - 40); y = H + 28; }
            else { x = -28; y = rand(40, H - 40); }

            if (isBoss) {
                const hp = 260 + wave * 55;
                zombies.push({
                    x, y, r: 34, hp, maxHp: hp, spd: 68 + wave * 3,
                    kind: 'brute', dmg: 22, pts: 450, cd: 2.2, hitFlash: 0
                });
                return;
            }
            const r = Math.random();
            if (r < 0.24 && wave >= 2) {
                zombies.push({ x, y, r: 15, hp: 22 + wave * 3, maxHp: 22 + wave * 3, spd: 132 + wave * 5, kind: 'runner', dmg: 10, pts: 55, cd: 0, hitFlash: 0 });
            } else if (r < 0.42 && wave >= 2) {
                zombies.push({ x, y, r: 17, hp: 28 + wave * 4, maxHp: 28 + wave * 4, spd: 72 + wave * 2, kind: 'spitter', dmg: 12, pts: 75, cd: 1.8, hitFlash: 0 });
            } else {
                zombies.push({ x, y, r: 18, hp: 36 + wave * 5, maxHp: 36 + wave * 5, spd: 82 + wave * 3, kind: 'shambler', dmg: 14, pts: 40, cd: 0, hitFlash: 0 });
            }
        }

        function spawnCrate(x, y, forceMed) {
            const kinds = ['shotgun', 'railgun', 'minigun', 'flame', 'medkit'];
            const kind = forceMed ? 'medkit' : kinds[Math.floor(Math.random() * kinds.length)];
            crates.push({
                x: x != null ? clamp(x, 60, W - 60) : rand(80, W - 80),
                y: y != null ? clamp(y, 70, H - 70) : rand(80, H - 80),
                kind, life: 15, bob: Math.random() * 6
            });
        }

        function resetState() {
            score = 0; kills = 0; zombies = []; bullets = []; eSpits = []; crates = []; rails = [];
            fx.clear();
            player = { x: W / 2, y: H / 2, r: 17, hp: 100, maxHp: 100, angle: 0, weapon: 'blaster', ammo: Infinity, fireCd: 0, invuln: 0 };
            crateCd = 4.5;
            startWave(1);
            spawnCrate(W / 2 + 120, H / 2, false);
        }

        function updateHud() {
            const wObj = WEAPONS[player ? player.weapon : 'blaster'];
            const aTxt = !player || player.ammo === Infinity ? '∞' : player.ammo;
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Wave ${wave} • 💀 ${kills}`);
            setElText(ID + '-stat3', `❤️ ${Math.max(0, Math.ceil(player ? player.hp : 100))} • ${wObj.name} (${aTxt})`);
            setElText(ID + '-best', best);
        }

        function findNearestZombie() {
            let bestZ = null, bestD = 9999;
            for (const z of zombies) {
                const d = dist(player.x, player.y, z.x, z.y);
                if (d < bestD) { bestD = d; bestZ = z; }
            }
            return bestZ;
        }

        function shootWeapon() {
            if (!player || player.fireCd > 0) return;
            const w = WEAPONS[player.weapon];
            player.fireCd = w.cd;
            const a = player.angle;
            const mx = player.x + Math.cos(a) * 20;
            const my = player.y + Math.sin(a) * 20;

            if (player.weapon === 'shotgun') {
                for (let k = -2; k <= 2; k++) {
                    const sa = a + k * 0.13 + rand(-0.03, 0.03);
                    bullets.push({ x: mx, y: my, vx: Math.cos(sa) * 520, vy: Math.sin(sa) * 520, r: 4, dmg: 18, col: '#fb923c', life: 0.48, kb: 120 });
                }
                fx.shake(3.5);
                playSweep(240, 80, 0.11, 'sawtooth', 0.12);
            } else if (player.weapon === 'railgun') {
                const ex = mx + Math.cos(a) * 780, ey = my + Math.sin(a) * 780;
                rails.push({ x1: mx, y1: my, x2: ex, y2: ey, life: 0.22, maxLife: 0.22 });
                fx.shake(5);
                playSweep(920, 260, 0.16, 'sawtooth', 0.13);
                // Line-circle pierce check
                const dx = Math.cos(a), dy = Math.sin(a);
                for (let i = zombies.length - 1; i >= 0; i--) {
                    const z = zombies[i];
                    const vx = z.x - mx, vy = z.y - my;
                    const proj = vx * dx + vy * dy;
                    if (proj > 0) {
                        const perp = Math.abs(vx * (-dy) + vy * dx);
                        if (perp <= z.r + 10) hitZombie(i, 78, dx * 90, dy * 90);
                    }
                }
            } else if (player.weapon === 'minigun') {
                const sa = a + rand(-0.09, 0.09);
                bullets.push({ x: mx, y: my, vx: Math.cos(sa) * 610, vy: Math.sin(sa) * 610, r: 3.5, dmg: 14, col: '#fde047', life: 0.9, kb: 35 });
                playTone(360 + Math.random() * 90, 0.04, 'square', 0.07);
            } else if (player.weapon === 'flame') {
                const sa = a + rand(-0.24, 0.24);
                bullets.push({ x: mx, y: my, vx: Math.cos(sa) * 280, vy: Math.sin(sa) * 280, r: 9, dmg: 12, col: '#f97316', life: 0.38, kb: 10, flame: true });
                playTone(140 + Math.random() * 50, 0.05, 'sawtooth', 0.05);
            } else {
                bullets.push({ x: mx, y: my, vx: Math.cos(a) * 560, vy: Math.sin(a) * 560, r: 4.5, dmg: 20, col: '#38bdf8', life: 0.95, kb: 50 });
                playTone(460, 0.055, 'triangle', 0.08);
            }

            if (player.ammo !== Infinity) {
                player.ammo--;
                if (player.ammo <= 0) {
                    player.weapon = 'blaster';
                    player.ammo = Infinity;
                    fx.pop(player.x, player.y - 26, 'BACK TO BLASTER', '#94a3b8', 12);
                }
            }
        }

        function hitZombie(idx, dmg, kbx, kby) {
            const z = zombies[idx];
            if (!z) return;
            z.hp -= dmg;
            z.hitFlash = 0.1;
            z.x += (kbx || 0) * (z.kind === 'brute' ? 0.12 : 0.35);
            z.y += (kby || 0) * (z.kind === 'brute' ? 0.12 : 0.35);
            fx.burst(z.x, z.y, '#4ade80', 5, 130, 3.5, 0.26);
            if (z.hp <= 0) {
                kills++;
                score += z.pts;
                fx.burst(z.x, z.y, z.kind === 'brute' ? '#fde047' : '#22c55e', z.kind === 'brute' ? 32 : 12, 220, 5, 0.5);
                if (z.kind === 'brute') {
                    fx.ring(z.x, z.y, '#fde047', 110, 0.45, 6);
                    fx.pop(z.x, z.y - 24, `💥 BRUTE DOWN! +${z.pts}`, '#fde047', 17);
                    spawnCrate(z.x - 24, z.y, false);
                    spawnCrate(z.x + 24, z.y, true);
                    safeCoins(5, 'Defeated Mall Brute!', ID, true);
                    safeConfetti(22);
                    safeSfx('fanfare');
                } else {
                    if (Math.random() < 0.12) spawnCrate(z.x, z.y, Math.random() < 0.3);
                    playTone(210, 0.07, 'square', 0.07);
                }
                zombies.splice(idx, 1);
            }
        }

        function pushOutPillars(obj) {
            for (const p of PILLARS) {
                const dx = obj.x - p.x, dy = obj.y - p.y;
                const d = Math.hypot(dx, dy);
                const minD = obj.r + p.r;
                if (d < minD && d > 0.01) {
                    obj.x = p.x + (dx / d) * minD;
                    obj.y = p.y + (dy / d) * minD;
                }
            }
        }

        function damagePlayer(amt) {
            if (player.invuln > 0) return;
            player.hp -= amt;
            player.invuln = 0.55;
            fx.shake(9);
            fx.burst(player.x, player.y, '#ef4444', 14, 180, 4, 0.4);
            playSweep(200, 75, 0.18, 'sawtooth', 0.14);
            if (player.hp <= 0) {
                player.hp = 0;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (score >= 300) safeCoins(Math.min(18, Math.floor(score / 200)), 'Zombie Mall Survival!', ID, true);
                safeSfx('gameover');
                setElText(ID + '-status', `🧟 Overrun on Wave ${wave}! Kills: ${kills} • Score: ${score}`);
                updateHud();
                draw('🧟 OVERRUN IN THE MALL!', `Score: ${score} • Wave ${wave} • ${kills} Zombies • Tap or START to retry!`, '#ef4444');
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            resetState();
            setPauseBtn(ID, false);
            updateHud();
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
                draw('⏸️ ZOMBIE HORDE PAUSED', 'Press P or Resume to keep blasting!', '#4ade80');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            fx.step(dt);
            if (player.fireCd > 0) player.fireCd -= dt;
            if (player.invuln > 0) player.invuln -= dt;

            // Player Move
            let vx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            let vy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
            if (touchMove) {
                const dx = touchMove.x - player.x, dy = touchMove.y - player.y;
                if (Math.hypot(dx, dy) > 16) { vx = dx; vy = dy; }
            }
            const mag = Math.hypot(vx, vy);
            if (mag > 0.01) {
                player.x += (vx / mag) * 235 * dt;
                player.y += (vy / mag) * 235 * dt;
            }
            player.x = clamp(player.x, 28, W - 28);
            player.y = clamp(player.y, 48, H - 28);
            pushOutPillars(player);

            // Aim toward cursor OR nearest zombie
            const nearZ = findNearestZombie();
            if (mouse.active && !touchMove) {
                player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
            } else if (nearZ) {
                player.angle = Math.atan2(nearZ.y - player.y, nearZ.x - player.x);
            }

            // Fire on click / Space / or auto-fire when zombie nearby
            if (mouse.down || keys.fire || (nearZ && dist(player.x, player.y, nearZ.x, nearZ.y) < 340)) {
                shootWeapon();
            }

            // Spawner
            if (toSpawn > 0) {
                spawnCd -= dt;
                if (spawnCd <= 0 && zombies.length < 28) {
                    spawnZombie(false);
                    toSpawn--;
                    spawnCd = Math.max(0.28, 0.92 - wave * 0.055);
                }
            } else if (zombies.length === 0) {
                score += 150 + wave * 50;
                safeCoins(2, `Cleared Mall Wave ${wave}!`, ID, true);
                startWave(wave + 1);
            }

            // Periodic crate spawn
            crateCd -= dt;
            if (crateCd <= 0 && crates.length < 3) {
                spawnCrate(null, null, player.hp < 55 && Math.random() < 0.55);
                crateCd = rand(7, 10);
            }

            // Pick up crates
            for (let i = crates.length - 1; i >= 0; i--) {
                const c = crates[i];
                c.life -= dt; c.bob += dt * 4;
                if (c.life <= 0) { crates.splice(i, 1); continue; }
                if (dist(player.x, player.y, c.x, c.y) < 30) {
                    if (c.kind === 'medkit') {
                        player.hp = Math.min(player.maxHp, player.hp + 35);
                        fx.pop(c.x, c.y - 16, '❤️ +35 HP!', '#4ade80', 15);
                        playChord([523, 659], 0.16, 'sine', 0.12);
                    } else {
                        player.weapon = c.kind;
                        player.ammo = WEAPONS[c.kind].ammo;
                        fx.pop(c.x, c.y - 16, `🔫 ${WEAPONS[c.kind].name.toUpperCase()}!`, WEAPONS[c.kind].col, 16);
                        playChord([440, 659, 880], 0.18, 'triangle', 0.12);
                    }
                    fx.ring(c.x, c.y, '#fde047', 42, 0.25, 3);
                    crates.splice(i, 1);
                }
            }

            // Bullets
            for (let i = bullets.length - 1; i >= 0; i--) {
                const b = bullets[i];
                b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
                if (b.flame) b.r += dt * 22;
                if (b.life <= 0 || b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { bullets.splice(i, 1); continue; }
                let hitWall = false;
                for (const p of PILLARS) {
                    if (dist(b.x, b.y, p.x, p.y) < p.r + b.r) { hitWall = true; break; }
                }
                if (hitWall) { fx.burst(b.x, b.y, b.col, 3, 70, 2.5, 0.18); bullets.splice(i, 1); continue; }
                for (let j = zombies.length - 1; j >= 0; j--) {
                    const z = zombies[j];
                    if (dist(b.x, b.y, z.x, z.y) < z.r + b.r) {
                        const sp = Math.hypot(b.vx, b.vy) || 1;
                        hitZombie(j, b.dmg, (b.vx / sp) * b.kb, (b.vy / sp) * b.kb);
                        if (!b.flame) { bullets.splice(i, 1); break; }
                    }
                }
            }
            for (let i = rails.length - 1; i >= 0; i--) {
                rails[i].life -= dt;
                if (rails[i].life <= 0) rails.splice(i, 1);
            }

            // Enemy Spits
            for (let i = eSpits.length - 1; i >= 0; i--) {
                const s = eSpits[i];
                s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
                if (s.life <= 0) { eSpits.splice(i, 1); continue; }
                if (dist(s.x, s.y, player.x, player.y) < player.r + 7) {
                    eSpits.splice(i, 1);
                    damagePlayer(12);
                    if (!active) return;
                }
            }

            // Zombies AI
            for (let i = 0; i < zombies.length; i++) {
                const z = zombies[i];
                if (z.hitFlash > 0) z.hitFlash -= dt;
                const d = dist(z.x, z.y, player.x, player.y) || 1;
                const nx = (player.x - z.x) / d, ny = (player.y - z.y) / d;
                const moveMult = (z.kind === 'spitter' && d < 170) ? 0.25 : 1;
                z.x += nx * z.spd * moveMult * dt;
                z.y += ny * z.spd * moveMult * dt;
                pushOutPillars(z);

                if (z.kind === 'spitter') {
                    z.cd -= dt;
                    if (z.cd <= 0 && d < 320) {
                        z.cd = 2.2;
                        eSpits.push({ x: z.x, y: z.y, vx: nx * 240, vy: ny * 240, life: 2.2 });
                    }
                } else if (z.kind === 'brute') {
                    z.cd -= dt;
                    if (z.cd <= 0 && d < 240) {
                        z.cd = 3.0;
                        fx.ring(z.x, z.y, '#ef4444', 95, 0.35, 5);
                        fx.shake(7);
                        if (d < 95) damagePlayer(18);
                        if (!active) return;
                    }
                }

                // Soft separation
                for (let j = i + 1; j < zombies.length; j++) {
                    const o = zombies[j];
                    const dx = o.x - z.x, dy = o.y - z.y, dd = Math.hypot(dx, dy);
                    const minD = z.r + o.r;
                    if (dd < minD && dd > 0.01) {
                        const push = (minD - dd) * 0.4;
                        z.x -= (dx / dd) * push; z.y -= (dy / dd) * push;
                        o.x += (dx / dd) * push; o.y += (dy / dd) * push;
                    }
                }

                if (dist(z.x, z.y, player.x, player.y) < z.r + player.r - 2) {
                    damagePlayer(z.dmg);
                    if (!active) return;
                }
            }

            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            const sh = fx.getShake();
            ctx.save();
            ctx.translate(sh.x, sh.y);

            const real3D = look3D(ID, ctx, { me: player, pillars: PILLARS, crates, guns: WEAPONS, rails, bullets, spits: eSpits, foes: zombies, live: active && !paused, skin: skin3D() });
            if (!real3D) {
            // Mall checkered tile atrium
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(0, 0, W, H);
            for (let y = 36; y < H; y += 40) {
                for (let x = 0; x < W; x += 40) {
                    ctx.fillStyle = ((x / 40 + y / 40) % 2 === 0) ? '#273449' : '#1f2b3e';
                    ctx.fillRect(x, y, 40, 40);
                }
            }
            // Top Neon Storefronts Banner
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, W, 36);
            const signs = [
                { x: 90, t: 'CUBE MART', c: '#38bdf8' },
                { x: 280, t: 'NEON PIZZA', c: '#f97316' },
                { x: 470, t: 'ARCADE ZONE', c: '#a855f7' },
                { x: 640, t: 'MED BAY', c: '#22c55e' }
            ];
            ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const s of signs) {
                ctx.fillStyle = s.c;
                ctx.fillText(s.t, s.x, 23);
            }

            // Mall Planter Pillars
            for (const p of PILLARS) {
                if (global.CubeProps?.ready()) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(p.x + 4, p.y + 6, p.r + 2, 0, Math.PI * 2); ctx.fill(); const pg = ctx.createRadialGradient(p.x - p.r * 0.4, p.y - p.r * 0.4, 2, p.x, p.y, p.r); pg.addColorStop(0, '#e8e2d6'); pg.addColorStop(1, '#8b8375'); ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#3d2817'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 6, 0, Math.PI * 2); ctx.fill(); global.CubeProps.draw(ctx, 'tree', p.x, p.y - p.r * 0.45, p.r * 2.7); continue; }
                ctx.fillStyle = '#475569';
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#15803d';
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r - 7, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
            }

            // Glowing Weapon Crates & Medkits
            for (const c of crates) {
                const by = Math.sin(c.bob) * 3;
                const col = c.kind === 'medkit' ? '#22c55e' : WEAPONS[c.kind].col;
                ctx.fillStyle = col;
                ctx.globalAlpha = 0.24;
                ctx.beginPath(); ctx.arc(c.x, c.y + by, 21, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha = 1;
                const box = global.CubeProps?.draw(ctx, 'crate', c.x, c.y + by, 36);
                ctx.fillStyle = '#0f172a';
                ctx.strokeStyle = col; ctx.lineWidth = 2.5;
                if (box) { ctx.beginPath(); ctx.arc(c.x, c.y + by, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
                else { rr(ctx, c.x - 14, c.y - 14 + by, 28, 28, 6); ctx.fill(); ctx.stroke(); }
                ctx.fillStyle = col; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'center';
                const ic = c.kind === 'medkit' ? '✚' : (c.kind === 'shotgun' ? 'S' : c.kind === 'railgun' ? 'R' : c.kind === 'minigun' ? 'M' : '🔥');
                ctx.fillText(ic, c.x, c.y + 5 + by);
            }

            // Railgun beams
            for (const rl of rails) {
                ctx.save();
                ctx.globalAlpha = clamp(rl.life / rl.maxLife, 0, 1);
                ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 10;
                ctx.beginPath(); ctx.moveTo(rl.x1, rl.y1); ctx.lineTo(rl.x2, rl.y2); ctx.stroke();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
                ctx.restore();
            }

            // Bullets & Spits
            for (const b of bullets) {
                ctx.fillStyle = b.col;
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
            }
            for (const s of eSpits) {
                ctx.fillStyle = '#a855f7';
                ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, Math.PI * 2); ctx.fill();
            }

            // Zombies
            for (const z of zombies) {
                const body = z.hitFlash > 0 ? '#ffffff' : (z.kind === 'brute' ? '#7f1d1d' : z.kind === 'spitter' ? '#581c87' : z.kind === 'runner' ? '#365314' : '#14532d');
                const st = z.kind === 'brute' ? ['#ef4444', '#facc15', '#991b1b', '#f97316']
                         : z.kind === 'spitter' ? ['#a855f7', '#c084fc', '#22c55e', '#9333ea']
                         : ['#22c55e', '#84cc16', '#16a34a', '#4ade80'];
                drawMiniCubie(ctx, z.x, z.y, z.r * 1.8, { body, stickers: st, stroke: z.kind === 'brute' ? '#fde047' : '#052e16', model: 'zombie', grow: 1.5, flip: player && player.x < z.x, colors: z.hitFlash > 0 ? ['#ffffff', '#ffffff'] : z.kind === 'brute' ? ['#c96a5a', '#7a2323'] : z.kind === 'spitter' ? ['#a884d8', '#4c2a7d'] : z.kind === 'runner' ? ['#a8cf5a', '#c2571f'] : undefined });
                if (z.kind === 'brute' || z.hp < z.maxHp) {
                    const bw = z.kind === 'brute' ? 68 : 28;
                    ctx.fillStyle = '#0f172a'; ctx.fillRect(z.x - bw / 2, z.y - z.r - 11, bw, 5);
                    ctx.fillStyle = '#ef4444'; ctx.fillRect(z.x - bw / 2, z.y - z.r - 11, bw * clamp(z.hp / z.maxHp, 0, 1), 5);
                }
            }

            // Player Survivor Cubie + Gun Barrel
            if (player && (player.invuln <= 0 || Math.floor(player.invuln * 16) % 2 === 0)) {
                ctx.save();
                ctx.translate(player.x, player.y);
                ctx.rotate(player.angle);
                ctx.fillStyle = WEAPONS[player.weapon].col;
                rr(ctx, 8, -4, 20, 8, 3); ctx.fill();
                ctx.restore();
                drawMiniCubie(ctx, player.x, player.y, 32, {
                    useSkin: true,
                    body: '#0f172a', stickers: ['#3b82f6', '#facc15', '#ef4444', '#ffffff'],
                    stroke: WEAPONS[player.weapon].col
                });
                // HP bar under player
                ctx.fillStyle = '#0f172a'; ctx.fillRect(player.x - 20, player.y + 21, 40, 5);
                ctx.fillStyle = '#22c55e'; ctx.fillRect(player.x - 20, player.y + 21, 40 * clamp(player.hp / player.maxHp, 0, 1), 5);
            }

            }
            fx.draw(ctx);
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
            resetState();
            updateHud();
            draw('🧟 ZOMBIE MALL HORDE!', 'WASD/Drag to move • Aim & Shoot 360° • Grab Shotgun, Railgun, Minigun & Flamer Crates!', '#4ade80');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const p = getCanvasPoint(canvas, e);
            mouse.x = p.x; mouse.y = p.y; mouse.down = true; mouse.active = true;
            if (e.pointerType === 'touch') touchMove = { x: p.x, y: p.y };
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const p = getCanvasPoint(canvas, e);
            mouse.x = p.x; mouse.y = p.y; mouse.active = true;
            if (e.pointerType === 'touch' && mouse.down) touchMove = { x: p.x, y: p.y };
        });
        window.addEventListener('pointerup', () => { mouse.down = false; touchMove = null; });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (e.key === ' ' && !active) { start(); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.l = true; touchMove = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.r = true; touchMove = null; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { keys.u = true; touchMove = null; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { keys.d = true; touchMove = null; }
            if (e.key === ' ') keys.fire = true;
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
            if (e.key === ' ') keys.fire = false;
        });

        wireButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 4: 🚁 GUNSHIP RESCUE (`heli`)
    // Side-scrolling canyon chopper! Auto nose Vulcan + drop Bombs, winch stranded
    // Cubies off rooftops and return them to the Helipad for multi-rescue combos!
    // =========================================================================
    (function initHeliGame() {
        const ID = 'heli';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width || 720, H = canvas.height || 480;
        const BEST_KEY = 'cube_' + ID + '_best';
        const WORLD_W = 2300;
        const PAD_X = 115, PAD_Y = 398;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), rescuedTotal = 0, sector = 1;
        let heli = null, camX = 0, time = 0;
        let ledges = [], cubies = [], turrets = [], drones = [], bullets = [], bombs = [], eShots = [];
        let keys = { l: false, r: false, u: false, d: false, bomb: false };
        let ptr = { down: false, x: 200, y: 200 };
        const fx = makeJuice();

        function terrainY(wx) {
            if (wx < 240) return PAD_Y;
            return 396 - Math.sin(wx * 0.0055) * 44 - Math.cos(wx * 0.013) * 20;
        }

        function buildSector(sec) {
            ledges = []; cubies = []; turrets = []; drones = []; bullets = []; bombs = []; eShots = [];
            const numLedges = 5 + Math.min(4, sec);
            for (let i = 0; i < numLedges; i++) {
                const lx = 340 + i * ((WORLD_W - 460) / numLedges);
                const ly = terrainY(lx) - 36;
                ledges.push({ x: lx, y: ly, w: 96, h: 48 });
                cubies.push({
                    x: lx + 48, y: ly - 14, state: 'stranded', // stranded | winching | aboard | saved
                    winchP: 0, wavePhase: Math.random() * 6
                });
                if (i % 2 === 0 || sec >= 2) {
                    turrets.push({
                        x: lx + (i % 2 === 0 ? 84 : 14), y: ly - 8,
                        hp: 2 + Math.floor(sec / 2), maxHp: 2 + Math.floor(sec / 2),
                        cd: rand(1.1, 2.2), dead: false
                    });
                }
            }
            const numDrones = 3 + sec * 2;
            for (let i = 0; i < numDrones; i++) {
                const isBoss = (i === numDrones - 1 && sec >= 2);
                drones.push({
                    x: 560 + i * ((WORLD_W - 680) / Math.max(1, numDrones - 1)),
                    y: rand(110, 250),
                    baseY: rand(110, 250),
                    vx: (i % 2 === 0 ? 1 : -1) * (65 + sec * 10),
                    hp: isBoss ? 12 + sec * 3 : 3 + Math.floor(sec / 2),
                    maxHp: isBoss ? 12 + sec * 3 : 3 + Math.floor(sec / 2),
                    r: isBoss ? 26 : 16, boss: isBoss, cd: rand(1.0, 2.2), phase: Math.random() * 6
                });
            }
            setElText(ID + '-status', `🚁 Sector ${sec}: Hover over waving Cubies to winch them aboard, return to H Helipad!`);
        }

        function resetState() {
            score = 0; rescuedTotal = 0; sector = 1; time = 0; camX = 0;
            fx.clear();
            heli = {
                x: PAD_X, y: 240, vx: 0, vy: 0, facing: 1, tilt: 0,
                hp: 100, maxHp: 100, cabin: 0, maxCabin: 3,
                gunCd: 0, bombCd: 0, invuln: 0, winchTarget: null
            };
            buildSector(1);
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Sec ${sector} • Saved ${rescuedTotal}`);
            setElText(ID + '-stat3', `❤️ ${Math.max(0, Math.ceil(heli ? heli.hp : 100))}% • 🧍 ${heli ? heli.cabin : 0}/${heli ? heli.maxCabin : 3}`);
            setElText(ID + '-best', best);
        }

        function dropBomb() {
            if (!active || paused || !heli || heli.bombCd > 0) return;
            heli.bombCd = 0.45;
            bombs.push({ x: heli.x, y: heli.y + 18, vx: heli.vx * 0.55 + heli.facing * 45, vy: 55, life: 3 });
            playSweep(320, 110, 0.14, 'triangle', 0.1);
        }

        function damageHeli(amt) {
            if (!heli || heli.invuln > 0) return;
            heli.hp -= amt;
            heli.invuln = 0.6;
            fx.shake(9);
            fx.burst(heli.x - camX, heli.y, '#f97316', 14, 190, 4, 0.4);
            playSweep(190, 65, 0.18, 'sawtooth', 0.14);
            if (heli.hp <= 0) {
                heli.hp = 0;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (score >= 300) safeCoins(Math.min(18, Math.floor(score / 200)), 'Gunship Rescue Bonus!', ID, true);
                safeSfx('gameover');
                setElText(ID + '-status', `💥 Chopper downed in Sector ${sector}! Saved ${rescuedTotal} Cubies!`);
                updateHud();
                draw('💥 CHOPPER DOWN!', `Score: ${score} • ${rescuedTotal} Cubies Saved • Tap or START to fly again!`, '#ef4444');
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            resetState();
            setPauseBtn(ID, false);
            updateHud();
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
                draw('⏸️ GUNSHIP PAUSED', 'Press P or Resume to continue the rescue!', '#facc15');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            time += dt;
            fx.step(dt);
            if (heli.gunCd > 0) heli.gunCd -= dt;
            if (heli.bombCd > 0) heli.bombCd -= dt;
            if (heli.invuln > 0) heli.invuln -= dt;

            // Smooth Helicopter Flight Physics
            let ax = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            let ay = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
            if (ptr.down) {
                const targetWX = ptr.x + camX;
                const dx = targetWX - heli.x, dy = ptr.y - heli.y;
                if (Math.hypot(dx, dy) > 14) {
                    ax = clamp(dx / 90, -1, 1);
                    ay = clamp(dy / 75, -1, 1);
                }
            }
            heli.vx += ax * 760 * dt;
            heli.vy += ay * 680 * dt;
            heli.vx *= Math.pow(0.08, dt);
            heli.vy *= Math.pow(0.08, dt);
            heli.x = clamp(heli.x + heli.vx * dt, 44, WORLD_W - 44);
            heli.y = clamp(heli.y + heli.vy * dt, 58, terrainY(heli.x) - 24);
            if (Math.abs(heli.vx) > 20) heli.facing = heli.vx > 0 ? 1 : -1;
            heli.tilt = clamp(heli.vx / 480, -0.32, 0.32);

            // Smooth camera tracking
            const targetCam = clamp(heli.x - W * 0.36, 0, WORLD_W - W);
            camX += (targetCam - camX) * Math.min(1, dt * 6);

            if (keys.bomb) dropBomb();

            // Auto nose Vulcan cannon toward nearest visible threat
            if (heli.gunCd <= 0) {
                let target = null, bestD = 380;
                for (const d of drones) {
                    const dd = dist(heli.x, heli.y, d.x, d.y);
                    if (dd < bestD) { bestD = dd; target = d; }
                }
                for (const t of turrets) {
                    if (t.dead) continue;
                    const dd = dist(heli.x, heli.y, t.x, t.y);
                    if (dd < bestD) { bestD = dd; target = t; }
                }
                if (target) {
                    const ang = Math.atan2(target.y - heli.y, target.x - heli.x);
                    bullets.push({
                        x: heli.x + heli.facing * 24, y: heli.y + 8,
                        vx: Math.cos(ang) * 580, vy: Math.sin(ang) * 580, life: 0.9
                    });
                    heli.gunCd = 0.16;
                    playTone(540, 0.04, 'square', 0.05);
                }
            }

            // Winch Rescue Logic
            heli.winchTarget = null;
            if (heli.cabin < heli.maxCabin) {
                for (const c of cubies) {
                    if (c.state === 'stranded' || c.state === 'winching') {
                        const dx = Math.abs(heli.x - c.x);
                        const dy = c.y - heli.y;
                        if (dx < 52 && dy > 16 && dy < 165) {
                            c.state = 'winching';
                            heli.winchTarget = c;
                            c.winchP += dt * 1.15;
                            if (c.winchP >= 1) {
                                c.state = 'aboard';
                                heli.cabin++;
                                score += 60;
                                fx.pop(heli.x - camX, heli.y - 26, `🧍 ABOARD (${heli.cabin}/${heli.maxCabin})!`, '#38bdf8', 14);
                                playChord([523, 659, 784], 0.16, 'sine', 0.11);
                            }
                            break;
                        } else if (c.state === 'winching') {
                            c.state = 'stranded';
                            c.winchP = Math.max(0, c.winchP - dt);
                        }
                    }
                }
            }

            // Helipad Drop-off Combo!
            if (heli.cabin > 0 && Math.abs(heli.x - PAD_X) < 76 && Math.abs(heli.y - (PAD_Y - 34)) < 58) {
                const n = heli.cabin;
                const pts = n === 1 ? 150 : n === 2 ? 400 : 850;
                score += pts;
                rescuedTotal += n;
                heli.cabin = 0;
                heli.hp = Math.min(heli.maxHp, heli.hp + n * 15);
                fx.ring(PAD_X - camX, PAD_Y - 24, '#4ade80', 95, 0.45, 5);
                fx.burst(PAD_X - camX, PAD_Y - 24, '#fde047', 22, 220, 5, 0.5);
                fx.pop(PAD_X - camX, PAD_Y - 58, `🚁 ${n}x RESCUE COMBO! +${pts}`, '#4ade80', 18);
                safeCoins(n * 2, `Rescued ${n} Cubies!`, ID, true);
                playChord([523, 659, 784, 1046], 0.3, 'triangle', 0.13);
                if (n >= 3) safeConfetti(20);

                // Check sector cleared!
                const remaining = cubies.filter(c => c.state !== 'aboard' && c.state !== 'saved');
                for (const c of cubies) if (c.state === 'aboard') c.state = 'saved';
                if (remaining.length === 0) {
                    score += 350 + sector * 120;
                    safeCoins(4, `Cleared Canyon Sector ${sector}!`, ID, true);
                    sector++;
                    buildSector(sector);
                    fx.pop(W / 2, 120, `🌟 SECTOR ${sector} DEPLOYED!`, '#fde047', 20);
                }
            }

            // Player Bullets
            for (let i = bullets.length - 1; i >= 0; i--) {
                const b = bullets[i];
                b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
                if (b.life <= 0 || b.y >= terrainY(b.x)) { bullets.splice(i, 1); continue; }
                let hit = false;
                for (let j = drones.length - 1; j >= 0; j--) {
                    const d = drones[j];
                    if (dist(b.x, b.y, d.x, d.y) < d.r + 6) {
                        d.hp--;
                        hit = true;
                        fx.burst(b.x - camX, b.y, '#fde047', 5, 110, 3, 0.2);
                        if (d.hp <= 0) {
                            const pts = d.boss ? 400 : 110;
                            score += pts;
                            fx.burst(d.x - camX, d.y, '#f97316', d.boss ? 28 : 14, 220, 5, 0.45);
                            fx.ring(d.x - camX, d.y, '#facc15', d.boss ? 90 : 48, 0.3, 4);
                            fx.pop(d.x - camX, d.y - 16, `+${pts}`, '#fde047', 14);
                            if (d.boss) safeCoins(4, 'Destroyed Gunship Boss!', ID, true);
                            playSweep(240, 60, 0.2, 'sawtooth', 0.12);
                            drones.splice(j, 1);
                        }
                        break;
                    }
                }
                if (!hit) {
                    for (const t of turrets) {
                        if (!t.dead && dist(b.x, b.y, t.x, t.y) < 18) {
                            t.hp--; hit = true;
                            if (t.hp <= 0) {
                                t.dead = true; score += 130;
                                fx.burst(t.x - camX, t.y, '#ef4444', 16, 190, 5, 0.4);
                                fx.pop(t.x - camX, t.y - 20, '💥 AA DESTROYED +130', '#fb923c', 13);
                                playSweep(200, 55, 0.22, 'sawtooth', 0.13);
                            }
                            break;
                        }
                    }
                }
                if (hit) bullets.splice(i, 1);
            }

            // Gravity Bombs (Splash Blast!)
            for (let i = bombs.length - 1; i >= 0; i--) {
                const bm = bombs[i];
                bm.vy += 520 * dt;
                bm.x += bm.vx * dt; bm.y += bm.vy * dt; bm.life -= dt;
                let explode = bm.life <= 0 || bm.y >= terrainY(bm.x);
                if (!explode) {
                    for (const t of turrets) if (!t.dead && dist(bm.x, bm.y, t.x, t.y) < 26) explode = true;
                    for (const d of drones) if (dist(bm.x, bm.y, d.x, d.y) < d.r + 14) explode = true;
                }
                if (explode) {
                    fx.shake(7);
                    fx.ring(bm.x - camX, bm.y, '#fb923c', 74, 0.35, 5);
                    fx.burst(bm.x - camX, bm.y, '#f97316', 20, 230, 5, 0.45);
                    playSweep(180, 48, 0.26, 'sawtooth', 0.15);
                    for (const t of turrets) {
                        if (!t.dead && dist(bm.x, bm.y, t.x, t.y) < 78) {
                            t.dead = true; score += 150;
                            fx.pop(t.x - camX, t.y - 22, '💣 BLAST +150', '#fde047', 14);
                        }
                    }
                    for (let j = drones.length - 1; j >= 0; j--) {
                        const d = drones[j];
                        if (dist(bm.x, bm.y, d.x, d.y) < 76) {
                            d.hp -= 4;
                            if (d.hp <= 0) { score += d.boss ? 400 : 120; drones.splice(j, 1); }
                        }
                    }
                    bombs.splice(i, 1);
                }
            }

            // Drones & Turrets AI
            for (const d of drones) {
                d.x += d.vx * dt;
                d.y = d.baseY + Math.sin(time * 2.4 + d.phase) * 34;
                if (d.x < 300) d.vx = Math.abs(d.vx);
                if (d.x > WORLD_W - 60) d.vx = -Math.abs(d.vx);
                d.cd -= dt;
                if (d.cd <= 0 && Math.abs(d.x - heli.x) < 420) {
                    d.cd = d.boss ? 1.15 : 2.1;
                    const ang = Math.atan2(heli.y - d.y, heli.x - d.x);
                    eShots.push({ x: d.x, y: d.y, vx: Math.cos(ang) * 230, vy: Math.sin(ang) * 230, life: 2.5 });
                }
                if (dist(d.x, d.y, heli.x, heli.y) < d.r + 22) {
                    damageHeli(16);
                    if (!active) return;
                }
            }
            for (const t of turrets) {
                if (t.dead) continue;
                t.cd -= dt;
                if (t.cd <= 0 && Math.abs(t.x - heli.x) < 440) {
                    t.cd = Math.max(1.2, 2.3 - sector * 0.14);
                    const ang = Math.atan2(heli.y - t.y, heli.x - t.x);
                    eShots.push({ x: t.x, y: t.y - 8, vx: Math.cos(ang) * 250, vy: Math.sin(ang) * 250, life: 2.6 });
                }
            }

            // Enemy flak shots
            for (let i = eShots.length - 1; i >= 0; i--) {
                const s = eShots[i];
                s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
                if (s.life <= 0) { eShots.splice(i, 1); continue; }
                if (dist(s.x, s.y, heli.x, heli.y) < 22) {
                    eShots.splice(i, 1);
                    damageHeli(14);
                    if (!active) return;
                }
            }

            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            const sh = fx.getShake();
            ctx.save();
            ctx.translate(sh.x, sh.y);

            const real3D = look3D(ID, ctx, { cam: camX, me: heli, land: terrainY, pad: [PAD_X, PAD_Y], ledges, cubies, turrets, drones, bullets, bombs, shots: eShots, skin: skin3D() });
            if (!real3D) {
            // Sunset Canyon Sky
            const sky = ctx.createLinearGradient(0, 0, 0, H);
            sky.addColorStop(0, '#1e1b4b');
            sky.addColorStop(0.45, '#9a3412');
            sky.addColorStop(0.82, '#ea580c');
            sky.addColorStop(1, '#facc15');
            ctx.fillStyle = sky;
            ctx.fillRect(-16, -16, W + 32, H + 32);

            // Sun glow
            ctx.fillStyle = 'rgba(254, 240, 138, 0.35)';
            ctx.beginPath(); ctx.arc(540 - camX * 0.08, 128, 64, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath(); ctx.arc(540 - camX * 0.08, 128, 36, 0, Math.PI * 2); ctx.fill();

            // Distant parallax mesas
            ctx.fillStyle = '#5c1d18';
            for (let i = 0; i < 8; i++) {
                const mx = i * 260 - (camX * 0.3) % 260 - 60;
                ctx.beginPath();
                ctx.moveTo(mx, H); ctx.lineTo(mx + 45, 255 + (i % 3) * 24);
                ctx.lineTo(mx + 165, 255 + (i % 3) * 24); ctx.lineTo(mx + 220, H);
                ctx.closePath(); ctx.fill();
            }

            // World Transform
            ctx.save();
            ctx.translate(-camX, 0);

            // Canyon Terrain Ground
            ctx.fillStyle = '#451a03';
            ctx.beginPath();
            ctx.moveTo(0, H);
            for (let wx = 0; wx <= WORLD_W; wx += 28) ctx.lineTo(wx, terrainY(wx));
            ctx.lineTo(WORLD_W, H); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3;
            ctx.beginPath();
            for (let wx = 0; wx <= WORLD_W; wx += 28) {
                if (wx === 0) ctx.moveTo(wx, terrainY(wx)); else ctx.lineTo(wx, terrainY(wx));
            }
            ctx.stroke();

            // Helipad Base (Left)
            ctx.fillStyle = '#1e293b';
            rr(ctx, PAD_X - 66, PAD_Y - 8, 132, 22, 6); ctx.fill();
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 3; ctx.stroke();
            ctx.fillStyle = '#4ade80'; ctx.font = '900 18px Outfit, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('H  HELIPAD', PAD_X, PAD_Y + 9);

            // Rooftop Bunkers & Ledges
            for (const l of ledges) {
                ctx.fillStyle = '#334155';
                ctx.fillRect(l.x, l.y, l.w, l.h + 50);
                ctx.fillStyle = '#64748b';
                ctx.fillRect(l.x - 4, l.y, l.w + 8, 10);
            }

            // Stranded Cubies + SOS flares
            for (const c of cubies) {
                if (c.state === 'aboard' || c.state === 'saved') continue;
                const cy = c.state === 'winching' ? c.y + (heli.y + 18 - c.y) * c.winchP : c.y;
                const cx = c.state === 'winching' ? c.x + (heli.x - c.x) * c.winchP : c.x;
                if (c.state === 'winching') {
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.moveTo(heli.x, heli.y + 14); ctx.lineTo(cx, cy - 10); ctx.stroke();
                } else {
                    // SOS flare ping
                    const pR = 10 + ((time * 24 + c.wavePhase * 10) % 24);
                    ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.arc(cx, cy - 12, pR, 0, Math.PI * 2); ctx.stroke();
                }
                drawMiniCubie(ctx, cx, cy, 22, {
                    body: '#0f172a', stickers: ['#38bdf8', '#facc15', '#22c55e', '#f8fafc'], stroke: '#38bdf8'
                });
            }

            // AA Turrets
            for (const t of turrets) {
                if (t.dead) continue;
                const ta = Math.atan2(heli.y - t.y, heli.x - t.x);
                if (global.CubeProps?.draw(ctx, 'crate', t.x, t.y + 4, 26) && global.CubeProps.draw(ctx, 'turret', t.x, t.y - 7, 40, { colors: ['#c8322c'], angle: ta + Math.PI / 2 })) continue;
                ctx.fillStyle = '#7f1d1d';
                rr(ctx, t.x - 14, t.y - 6, 28, 16, 4); ctx.fill();
                const a = Math.atan2(heli.y - t.y, heli.x - t.x);
                ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.moveTo(t.x, t.y - 4); ctx.lineTo(t.x + Math.cos(a) * 18, t.y - 4 + Math.sin(a) * 18); ctx.stroke();
            }

            // Enemy Drones & Bosses
            for (const d of drones) {
                drawMiniCubie(ctx, d.x, d.y, d.r * 1.8, {
                    body: d.boss ? '#581c87' : '#312e81',
                    stickers: d.boss ? ['#ef4444', '#facc15', '#a855f7', '#f97316'] : ['#ef4444', '#6366f1', '#f43f5e', '#38bdf8'],
                    stroke: d.boss ? '#fde047' : '#ef4444', model: 'saucer', grow: 1.7, colors: [d.boss ? '#b14cff' : '#ff5a4a']
                });
                if (d.boss) {
                    ctx.fillStyle = '#0f172a'; ctx.fillRect(d.x - 32, d.y - d.r - 12, 64, 6);
                    ctx.fillStyle = '#ef4444'; ctx.fillRect(d.x - 32, d.y - d.r - 12, 64 * (d.hp / d.maxHp), 6);
                }
            }

            // Projectiles & Bombs
            for (const b of bullets) {
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill();
            }
            for (const bm of bombs) {
if (!(global.CubeProps?.draw(ctx, 'bomb', bm.x, bm.y, 22, { angle: bm.y * 0.03 }))) {
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#f97316'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.ellipse(bm.x, bm.y, 8, 5, Math.atan2(bm.vy, bm.vx), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}
            }
            for (const s of eShots) {
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.arc(s.x, s.y, 5.5, 0, Math.PI * 2); ctx.fill();
            }

            const heliPic = () => { // a real rescue helicopter with a turning rotor
                const sk = (global.CubeSkin && global.CubeSkin.isCustom()) ? global.CubeSkin.getPalette() : null;
                if (!global.CubeProps?.draw(ctx, 'heli', 0, -2, 88, { colors: [sk ? sk.primary : '#e5322d'] })) return false;
                ctx.fillStyle = 'rgba(230,238,250,0.30)'; ctx.beginPath(); ctx.ellipse(4, -26, 44 + Math.sin(time * 55) * 4, 4, 0, 0, Math.PI * 2); ctx.fill();
                return true;
            };
            // Rubik Rescue Chopper
            if (heli && (heli.invuln <= 0 || Math.floor(heli.invuln * 16) % 2 === 0)) {
                ctx.save();
                ctx.translate(heli.x, heli.y);
                ctx.rotate(heli.tilt);
                ctx.scale(heli.facing, 1);
if (!(heliPic())) {
                // Tail boom
                ctx.fillStyle = '#334155';
                ctx.fillRect(-44, -5, 32, 8);
                // Tail rotor
                ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
                const tr = Math.sin(time * 42) * 11;
                ctx.beginPath(); ctx.moveTo(-44, -1 - tr); ctx.lineTo(-44, -1 + tr); ctx.stroke();
                // Skids
                ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(-18, 18); ctx.lineTo(22, 18); ctx.stroke();
                // Fuselage Cubie + Cockpit Glass
                drawMiniCubie(ctx, 0, 0, 30, {
                    useSkin: true,
                    body: '#0f172a', stickers: ['#22c55e', '#facc15', '#3b82f6', '#ef4444'], stroke: '#38bdf8', face: false
                });
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath(); ctx.arc(14, -1, 10, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
                // Top spinning rotor
                const rw = 26 + Math.sin(time * 55) * 20;
                ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3.5;
                ctx.beginPath(); ctx.moveTo(-rw, -21); ctx.lineTo(rw, -21); ctx.stroke();
}
                ctx.restore();
            }

            ctx.restore(); // end world camX

            }
            // Top Canyon Mini-Radar Strip!
            const rx = 160, ry = 10, rw = 400, rh = 24;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
            rr(ctx, rx, ry, rw, rh, 8); ctx.fill();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 1.5; ctx.stroke();
            // Pad marker
            ctx.fillStyle = '#4ade80'; ctx.fillRect(rx + (PAD_X / WORLD_W) * rw - 3, ry + 5, 6, 14);
            // Cubies
            ctx.fillStyle = '#38bdf8';
            for (const c of cubies) if (c.state === 'stranded' || c.state === 'winching') {
                ctx.beginPath(); ctx.arc(rx + (c.x / WORLD_W) * rw, ry + 12, 3.5, 0, Math.PI * 2); ctx.fill();
            }
            // Threats
            ctx.fillStyle = '#ef4444';
            for (const d of drones) ctx.fillRect(rx + (d.x / WORLD_W) * rw - 2, ry + 8, 4, 4);
            // Heli blip
            if (heli) {
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(rx + (heli.x / WORLD_W) * rw, ry + 12, 4.5, 0, Math.PI * 2); ctx.fill();
            }

            // Return arrow if cabin full!
            if (heli && heli.cabin > 0 && heli.x > 260) {
                ctx.fillStyle = '#4ade80'; ctx.font = '900 13px Outfit, sans-serif'; ctx.textAlign = 'left';
                edge3D(real3D, ctx, `◀ FLY LEFT TO HELIPAD (${heli.cabin} ABOARD!)`, 14, 54);
                ctx.fillText(`◀ FLY LEFT TO HELIPAD (${heli.cabin} ABOARD!)`, 14, 54);
            }

            fx.draw(ctx);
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
            resetState();
            updateHud();
            draw('🚁 GUNSHIP RESCUE!', 'WASD/Drag to fly • Hover above waving Cubies to winch • Space/Click: Drop Bombs!', '#facc15');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const p = getCanvasPoint(canvas, e);
            ptr.down = true; ptr.x = p.x; ptr.y = p.y;
            dropBomb();
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !ptr.down) return;
            const p = getCanvasPoint(canvas, e);
            ptr.x = p.x; ptr.y = p.y;
        });
        window.addEventListener('pointerup', () => { ptr.down = false; });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (e.key === ' ' && !active) { start(); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.l = true; ptr.down = false; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.r = true; ptr.down = false; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { keys.u = true; ptr.down = false; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { keys.d = true; ptr.down = false; }
            if (e.key === ' ') keys.bomb = true;
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
            if (e.key === ' ') keys.bomb = false;
        });

        wireButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 5: 🧙 SPELLCASTER DUEL (`wizard`)
    // Arcane rune-circle combat! Fireballs, Frost Nova (Q), Blink Teleport (E)
    // vs. Fire Imps, Dark Mages, Void Knights & the Arch-Lich Boss!
    // =========================================================================
    (function initWizardGame() {
        const ID = 'wizard';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width || 720, H = canvas.height || 480;
        const BEST_KEY = 'cube_' + ID + '_best';
        const CX = W / 2, CY = H / 2 - 14, ARENA_R = 196;
        const BTN_FIRE  = { x: 185, y: 428, w: 110, h: 40 };
        const BTN_FROST = { x: 305, y: 428, w: 118, h: 40 };
        const BTN_BLINK = { x: 433, y: 428, w: 110, h: 40 };

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1, time = 0;
        let wiz = null, foes = [], spells = [], eBolts = [], gems = [];
        let mouse = { x: CX + 80, y: CY, active: false };
        let keys = { l: false, r: false, u: false, d: false, fire: false };
        const fx = makeJuice();

        function spawnWave(wNum) {
            wave = wNum;
            const isLich = (wNum % 3 === 0);
            const count = isLich ? 3 + Math.floor(wNum / 2) : 4 + wNum * 2;
            for (let i = 0; i < count; i++) {
                const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
                const ex = CX + Math.cos(a) * (ARENA_R - 14);
                const ey = CY + Math.sin(a) * (ARENA_R - 14);
                const r = Math.random();
                if (r < 0.48) {
                    foes.push({ kind: 'imp', x: ex, y: ey, r: 15, hp: 28 + wNum * 6, maxHp: 28 + wNum * 6, spd: 115 + wNum * 5, freezeT: 0, cd: 0, pts: 65 });
                } else if (r < 0.82) {
                    foes.push({ kind: 'mage', x: ex, y: ey, r: 18, hp: 44 + wNum * 8, maxHp: 44 + wNum * 8, spd: 68 + wNum * 3, freezeT: 0, cd: rand(1.1, 2.2), pts: 110 });
                } else {
                    foes.push({ kind: 'knight', x: ex, y: ey, r: 21, hp: 72 + wNum * 12, maxHp: 72 + wNum * 12, spd: 78 + wNum * 3, freezeT: 0, cd: 0, pts: 140 });
                }
            }
            if (isLich) {
                const lhp = 260 + wNum * 65;
                foes.push({
                    kind: 'lich', x: CX, y: CY - ARENA_R + 36, r: 28,
                    hp: lhp, maxHp: lhp, spd: 64, freezeT: 0, cd: 1.5, tpCd: 4.5, pts: 550
                });
                fx.pop(CX, 74, `💀 WAVE ${wNum}: ARCH-LICH AWAKENS!`, '#c084fc', 19);
                playSweep(180, 70, 0.4, 'sawtooth', 0.14);
            } else {
                fx.pop(CX, 74, `✨ ARCANE WAVE ${wNum}!`, '#38bdf8', 18);
            }
            setElText(ID + '-status', `Wave ${wNum} • Click/Space: Fireball • Q: Frost Nova • E: Blink!`);
        }

        function resetState() {
            score = 0; wave = 1; time = 0;
            foes = []; spells = []; eBolts = []; gems = [];
            fx.clear();
            wiz = {
                x: CX, y: CY + 40, r: 17, hp: 100, maxHp: 100, mana: 100,
                fireCd: 0, frostCd: 0, blinkCd: 0, invuln: 0, angle: -Math.PI / 2
            };
            spawnWave(1);
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Wave ${wave} • Foes ${foes.length}`);
            setElText(ID + '-stat3', `❤️ ${Math.max(0, Math.ceil(wiz ? wiz.hp : 100))} • 💧 ${Math.floor(wiz ? wiz.mana : 100)}`);
            setElText(ID + '-best', best);
        }

        function castFireball(tx, ty) {
            if (!active || paused || !wiz || wiz.fireCd > 0 || wiz.mana < 8) return;
            wiz.fireCd = 0.24;
            wiz.mana = Math.max(0, wiz.mana - 8);
            let ang = wiz.angle;
            if (tx != null && ty != null) {
                ang = Math.atan2(ty - wiz.y, tx - wiz.x);
            } else if (foes.length > 0) {
                let near = foes[0], nd = 9999;
                for (const f of foes) { const d = dist(wiz.x, wiz.y, f.x, f.y); if (d < nd) { nd = d; near = f; } }
                ang = Math.atan2(near.y - wiz.y, near.x - wiz.x);
            }
            wiz.angle = ang;
            spells.push({ x: wiz.x + Math.cos(ang) * 20, y: wiz.y + Math.sin(ang) * 20, vx: Math.cos(ang) * 430, vy: Math.sin(ang) * 430, r: 9, life: 1.5 });
            playSweep(480, 180, 0.11, 'sawtooth', 0.09);
        }

        function castFrostNova() {
            if (!active || paused || !wiz || wiz.frostCd > 0 || wiz.mana < 24) return;
            wiz.frostCd = 4.2;
            wiz.mana -= 24;
            fx.ring(wiz.x, wiz.y, '#38bdf8', 155, 0.42, 7);
            fx.burst(wiz.x, wiz.y, '#bae6fd', 24, 240, 5, 0.5);
            fx.pop(wiz.x, wiz.y - 30, '❄️ FROST NOVA!', '#38bdf8', 16);
            playChord([659, 880, 1318], 0.25, 'sine', 0.13);
            for (let i = foes.length - 1; i >= 0; i--) {
                const f = foes[i];
                if (dist(wiz.x, wiz.y, f.x, f.y) < 160) {
                    f.freezeT = f.kind === 'lich' ? 1.6 : 3.4;
                    damageFoe(i, 22);
                }
            }
        }

        function castBlink() {
            if (!active || paused || !wiz || wiz.blinkCd > 0 || wiz.mana < 18) return;
            wiz.blinkCd = 2.6;
            wiz.mana -= 18;
            const ox = wiz.x, oy = wiz.y;
            let ang = wiz.angle;
            const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            const ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
            if (kx !== 0 || ky !== 0) ang = Math.atan2(ky, kx);
            else if (mouse.active) ang = Math.atan2(mouse.y - wiz.y, mouse.x - wiz.x);

            // Decoy star blast at departure spot!
            fx.ring(ox, oy, '#c084fc', 72, 0.3, 5);
            fx.burst(ox, oy, '#c084fc', 16, 180, 4, 0.38);
            for (let i = foes.length - 1; i >= 0; i--) {
                if (dist(ox, oy, foes[i].x, foes[i].y) < 76) damageFoe(i, 26);
            }

            let nx = ox + Math.cos(ang) * 130;
            let ny = oy + Math.sin(ang) * 130;
            const dC = dist(nx, ny, CX, CY);
            if (dC > ARENA_R - 20) {
                nx = CX + ((nx - CX) / dC) * (ARENA_R - 20);
                ny = CY + ((ny - CY) / dC) * (ARENA_R - 20);
            }
            wiz.x = nx; wiz.y = ny; wiz.invuln = 0.45;
            fx.ring(nx, ny, '#fde047', 44, 0.24, 4);
            fx.pop(nx, ny - 26, '⚡ BLINK!', '#c084fc', 14);
            playSweep(360, 980, 0.14, 'triangle', 0.12);
        }

        function damageFoe(idx, dmg) {
            const f = foes[idx];
            if (!f) return;
            const mult = f.freezeT > 0 ? 1.5 : 1;
            f.hp -= Math.round(dmg * mult);
            if (f.freezeT > 0) fx.burst(f.x, f.y, '#bae6fd', 6, 150, 3.5, 0.3);
            if (f.hp <= 0) {
                score += f.pts;
                fx.burst(f.x, f.y, f.kind === 'lich' ? '#fde047' : '#f97316', f.kind === 'lich' ? 34 : 14, 220, 5, 0.5);
                if (f.kind === 'lich') {
                    fx.ring(f.x, f.y, '#c084fc', 130, 0.5, 7);
                    fx.pop(f.x, f.y - 26, `👑 ARCH-LICH BANISHED! +${f.pts}`, '#fde047', 18);
                    safeCoins(5, 'Defeated Arch-Lich!', ID, true);
                    safeConfetti(24);
                    safeSfx('fanfare');
                    gems.push({ x: f.x, y: f.y, kind: 'heal', life: 12 });
                } else {
                    if (Math.random() < 0.22) gems.push({ x: f.x, y: f.y, kind: Math.random() < 0.45 ? 'heal' : 'mana', life: 11 });
                    playTone(290, 0.08, 'triangle', 0.09);
                }
                foes.splice(idx, 1);
            }
        }

        function damageWiz(amt) {
            if (!wiz || wiz.invuln > 0) return;
            wiz.hp -= amt;
            wiz.invuln = 0.6;
            fx.shake(8);
            fx.burst(wiz.x, wiz.y, '#ef4444', 14, 190, 4, 0.4);
            playSweep(210, 80, 0.18, 'sawtooth', 0.14);
            if (wiz.hp <= 0) {
                wiz.hp = 0;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (score >= 300) safeCoins(Math.min(18, Math.floor(score / 200)), 'Arcane Duelist Bonus!', ID, true);
                safeSfx('gameover');
                setElText(ID + '-status', `🧙 Fallen on Wave ${wave}! Final Score: ${score}`);
                updateHud();
                draw('💀 SPELLCASTER DEFEATED!', `Score: ${score} • Wave ${wave} • Tap or START to duel again!`, '#c084fc');
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            resetState();
            setPauseBtn(ID, false);
            updateHud();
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
                draw('⏸️ SPELLCASTER PAUSED', 'Press P or Resume to continue the duel!', '#c084fc');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            time += dt;
            fx.step(dt);
            wiz.mana = Math.min(100, wiz.mana + 26 * dt);
            if (wiz.fireCd > 0) wiz.fireCd -= dt;
            if (wiz.frostCd > 0) wiz.frostCd -= dt;
            if (wiz.blinkCd > 0) wiz.blinkCd -= dt;
            if (wiz.invuln > 0) wiz.invuln -= dt;

            let vx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            let vy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
            const mag = Math.hypot(vx, vy);
            if (mag > 0.01) {
                wiz.x += (vx / mag) * 215 * dt;
                wiz.y += (vy / mag) * 215 * dt;
            }
            // Keep inside rune circle
            const dC = dist(wiz.x, wiz.y, CX, CY);
            if (dC > ARENA_R - 20) {
                wiz.x = CX + ((wiz.x - CX) / dC) * (ARENA_R - 20);
                wiz.y = CY + ((wiz.y - CY) / dC) * (ARENA_R - 20);
            }
            if (mouse.active) wiz.angle = Math.atan2(mouse.y - wiz.y, mouse.x - wiz.x);
            if (keys.fire) castFireball();

            // Player Fireballs (with fiery splash!)
            for (let i = spells.length - 1; i >= 0; i--) {
                const s = spells[i];
                s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
                if (s.life <= 0 || dist(s.x, s.y, CX, CY) > ARENA_R + 24) { spells.splice(i, 1); continue; }
                let hit = false;
                for (let j = foes.length - 1; j >= 0; j--) {
                    const f = foes[j];
                    if (dist(s.x, s.y, f.x, f.y) < f.r + s.r) {
                        hit = true;
                        fx.ring(s.x, s.y, '#f97316', 54, 0.24, 4);
                        fx.burst(s.x, s.y, '#fb923c', 12, 180, 4, 0.34);
                        // Splash damage
                        for (let k = foes.length - 1; k >= 0; k--) {
                            const fk = foes[k];
                            const dd = dist(s.x, s.y, fk.x, fk.y);
                            if (dd < fk.r + 48) damageFoe(k, dd < fk.r + 14 ? 28 : 14);
                        }
                        break;
                    }
                }
                if (hit) spells.splice(i, 1);
            }

            // Enemy Bolts
            for (let i = eBolts.length - 1; i >= 0; i--) {
                const b = eBolts[i];
                b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
                if (b.life <= 0) { eBolts.splice(i, 1); continue; }
                if (dist(b.x, b.y, wiz.x, wiz.y) < wiz.r + 7) {
                    eBolts.splice(i, 1);
                    damageWiz(14);
                    if (!active) return;
                }
            }

            // Pick up Gems
            for (let i = gems.length - 1; i >= 0; i--) {
                const g = gems[i];
                g.life -= dt;
                if (g.life <= 0) { gems.splice(i, 1); continue; }
                if (dist(wiz.x, wiz.y, g.x, g.y) < 28) {
                    if (g.kind === 'heal') {
                        wiz.hp = Math.min(wiz.maxHp, wiz.hp + 28);
                        fx.pop(g.x, g.y - 12, '❤️ +28 HP', '#4ade80', 14);
                    } else {
                        wiz.mana = 100;
                        fx.pop(g.x, g.y - 12, '💧 FULL MANA!', '#38bdf8', 14);
                    }
                    playTone(720, 0.1, 'sine', 0.1);
                    gems.splice(i, 1);
                }
            }

            // Foes AI
            for (const f of foes) {
                if (f.freezeT > 0) { f.freezeT -= dt; continue; }
                const d = dist(f.x, f.y, wiz.x, wiz.y) || 1;
                const nx = (wiz.x - f.x) / d, ny = (wiz.y - f.y) / d;
                if (f.kind === 'imp') {
                    const perp = Math.sin(time * 7 + f.x * 0.05) * 0.65;
                    f.x += (nx - ny * perp) * f.spd * dt;
                    f.y += (ny + nx * perp) * f.spd * dt;
                } else if (f.kind === 'mage') {
                    if (d > 135) { f.x += nx * f.spd * dt; f.y += ny * f.spd * dt; }
                    f.cd -= dt;
                    if (f.cd <= 0) {
                        f.cd = 2.0;
                        eBolts.push({ x: f.x, y: f.y, vx: nx * 210, vy: ny * 210, col: '#a855f7', life: 2.5 });
                    }
                } else if (f.kind === 'knight') {
                    f.x += nx * f.spd * dt; f.y += ny * f.spd * dt;
                } else if (f.kind === 'lich') {
                    f.cd -= dt; f.tpCd -= dt;
                    if (f.tpCd <= 0) {
                        f.tpCd = 4.2;
                        const a = Math.random() * Math.PI * 2;
                        f.x = CX + Math.cos(a) * (ARENA_R - 46);
                        f.y = CY + Math.sin(a) * (ARENA_R - 46);
                        fx.ring(f.x, f.y, '#c084fc', 55, 0.3, 4);
                    }
                    if (f.cd <= 0) {
                        f.cd = 1.65;
                        for (let k = 0; k < 8; k++) {
                            const a = time + (k / 8) * Math.PI * 2;
                            eBolts.push({ x: f.x, y: f.y, vx: Math.cos(a) * 175, vy: Math.sin(a) * 175, col: '#ec4899', life: 2.8 });
                        }
                        playSweep(320, 140, 0.16, 'sawtooth', 0.1);
                    }
                }
                if (dist(f.x, f.y, wiz.x, wiz.y) < f.r + wiz.r - 2) {
                    damageWiz(15);
                    if (!active) return;
                }
            }

            if (foes.length === 0) {
                score += 180 + wave * 60;
                safeCoins(2, `Cleared Arcane Wave ${wave}!`, ID, true);
                spawnWave(wave + 1);
            }

            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            const sh = fx.getShake();
            ctx.save();
            ctx.translate(sh.x, sh.y);

            const real3D = look3D(ID, ctx, { cx: CX, cy: CY, r: ARENA_R, me: wiz, gems, foes, spells, bolts: eBolts, live: active && !paused, skin: skin3D() });
            if (!real3D) {
            // Obsidian Arcane Chamber
            const bg = ctx.createRadialGradient(CX, CY, 30, CX, CY, 380);
            bg.addColorStop(0, '#1e1b4b');
            bg.addColorStop(0.65, '#0f0a24');
            bg.addColorStop(1, '#020617');
            ctx.fillStyle = bg;
            ctx.fillRect(-16, -16, W + 32, H + 32);

            // Rotating Glowing Rune Circle!
            ctx.save();
            ctx.translate(CX, CY);
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.55)'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(0, 0, ARENA_R, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, ARENA_R - 14, 0, Math.PI * 2); ctx.stroke();
            ctx.rotate(time * 0.22);
            ctx.strokeStyle = 'rgba(192, 132, 252, 0.22)'; ctx.lineWidth = 2;
            for (let i = 0; i < 6; i++) {
                const a1 = (i / 6) * Math.PI * 2, a2 = ((i + 2) / 6) * Math.PI * 2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a1) * (ARENA_R - 14), Math.sin(a1) * (ARENA_R - 14));
                ctx.lineTo(Math.cos(a2) * (ARENA_R - 14), Math.sin(a2) * (ARENA_R - 14));
                ctx.stroke();
            }
            ctx.restore();

            // Gems
            for (const g of gems) {
                if (global.CubeProps?.draw(ctx, g.kind === 'heal' ? 'heart' : 'gem', g.x, g.y, 25, { colors: [g.kind === 'heal' ? '#ff3f62' : '#38bdf8'] })) continue;
                ctx.fillStyle = g.kind === 'heal' ? '#4ade80' : '#38bdf8';
                ctx.beginPath();
                ctx.moveTo(g.x, g.y - 10); ctx.lineTo(g.x + 8, g.y);
                ctx.lineTo(g.x, g.y + 10); ctx.lineTo(g.x - 8, g.y);
                ctx.closePath(); ctx.fill();
            }

            // Foes
            for (const f of foes) {
                const st = f.kind === 'lich' ? ['#c084fc', '#fde047', '#ec4899', '#38bdf8']
                         : f.kind === 'imp' ? ['#ef4444', '#f97316', '#facc15', '#dc2626']
                         : f.kind === 'mage' ? ['#7e22ce', '#a855f7', '#c084fc', '#3b0764']
                         : ['#475569', '#94a3b8', '#ef4444', '#1e293b'];
                drawMiniCubie(ctx, f.x, f.y, f.r * 1.8, {
                    body: f.kind === 'lich' ? '#3b0764' : '#0f172a',
                    stickers: st, stroke: f.kind === 'lich' ? '#fde047' : '#a855f7',
                    model: f.kind === 'imp' ? 'alien' : 'zombie', grow: 1.55, flip: wiz && wiz.x < f.x, colors: f.kind === 'imp' ? ['#ef4444'] : f.kind === 'lich' ? ['#d8c9ff', '#3b0764'] : f.kind === 'mage' ? ['#c9a6ee', '#6b21a8'] : ['#b9c4d4', '#39465c']
                });
                if (f.freezeT > 0) {
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
                    ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 2;
                    rr(ctx, f.x - f.r - 3, f.y - f.r - 3, (f.r + 3) * 2, (f.r + 3) * 2, 6);
                    ctx.fill(); ctx.stroke();
                }
                if (f.kind === 'lich' || f.hp < f.maxHp) {
                    const bw = f.kind === 'lich' ? 68 : 28;
                    ctx.fillStyle = '#0f172a'; ctx.fillRect(f.x - bw / 2, f.y - f.r - 12, bw, 5);
                    ctx.fillStyle = '#c084fc'; ctx.fillRect(f.x - bw / 2, f.y - f.r - 12, bw * clamp(f.hp / f.maxHp, 0, 1), 5);
                }
            }

            // Spells & Bolts
            for (const s of spells) {
                ctx.fillStyle = '#f97316';
                ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.5, 0, Math.PI * 2); ctx.fill();
            }
            for (const b of eBolts) {
                ctx.fillStyle = b.col;
                ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2); ctx.fill();
            }

            // Wizard Hero + Pointy Hat
            if (wiz && (wiz.invuln <= 0 || Math.floor(wiz.invuln * 16) % 2 === 0)) {
                drawMiniCubie(ctx, wiz.x, wiz.y, 32, {
                    useSkin: true,
                    body: '#1e3a8a', stickers: ['#38bdf8', '#facc15', '#a855f7', '#60a5fa'], stroke: '#fde047'
                });
                // Pointy wizard hat!
                ctx.fillStyle = '#4c1d95'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(wiz.x - 16, wiz.y - 14);
                ctx.lineTo(wiz.x, wiz.y - 34);
                ctx.lineTo(wiz.x + 16, wiz.y - 14);
                ctx.closePath(); ctx.fill(); ctx.stroke();
            }

            }
            // Bottom Interactive Spell HUD Buttons
            function drawSpellBtn(b, label, col, cd, maxCd) {
                const ready = cd <= 0;
                ctx.fillStyle = ready ? 'rgba(15, 23, 42, 0.92)' : 'rgba(15, 23, 42, 0.6)';
                ctx.strokeStyle = ready ? col : '#475569'; ctx.lineWidth = 2.5;
                rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill(); ctx.stroke();
                if (!ready && maxCd > 0) {
                    ctx.fillStyle = 'rgba(255,255,255,0.12)';
                    rr(ctx, b.x + 2, b.y + 2, (b.w - 4) * (1 - cd / maxCd), b.h - 4, 8); ctx.fill();
                }
                ctx.fillStyle = ready ? '#f8fafc' : '#94a3b8';
                ctx.font = '800 12px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(ready ? label : `${cd.toFixed(1)}s`, b.x + b.w / 2, b.y + 24);
            }
            if (wiz) {
                drawSpellBtn(BTN_FIRE, '🔥 Fireball', '#f97316', wiz.fireCd, 0.24);
                drawSpellBtn(BTN_FROST, '❄️ Frost [Q]', '#38bdf8', wiz.frostCd, 4.2);
                drawSpellBtn(BTN_BLINK, '⚡ Blink [E]', '#c084fc', wiz.blinkCd, 2.6);
            }

            // Top-left HP & Mana Bars
            if (wiz) {
                ctx.fillStyle = 'rgba(15,23,42,0.85)';
                rr(ctx, 14, 12, 174, 38, 8); ctx.fill();
                ctx.fillStyle = '#1e293b'; ctx.fillRect(22, 20, 158, 9);
                ctx.fillStyle = '#22c55e'; ctx.fillRect(22, 20, 158 * clamp(wiz.hp / wiz.maxHp, 0, 1), 9);
                ctx.fillStyle = '#1e293b'; ctx.fillRect(22, 34, 158, 9);
                ctx.fillStyle = '#38bdf8'; ctx.fillRect(22, 34, 158 * clamp(wiz.mana / 100, 0, 1), 9);
            }

            fx.draw(ctx);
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
            resetState();
            updateHud();
            draw('🧙 SPELLCASTER DUEL!', 'WASD to move • Click/Space: Fireball • Q / Frost • E / Blink • Defeat the Arch-Lich!', '#c084fc');
        }

        function inBox(p, b) { return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }

        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const p = getCanvasPoint(canvas, e);
            mouse.x = p.x; mouse.y = p.y; mouse.active = true;
        });
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const p = getCanvasPoint(canvas, e);
            if (inBox(p, BTN_FROST)) { castFrostNova(); return; }
            if (inBox(p, BTN_BLINK)) { castBlink(); return; }
            if (inBox(p, BTN_FIRE)) { castFireball(); return; }
            mouse.x = p.x; mouse.y = p.y; mouse.active = true;
            castFireball(p.x, p.y);
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (e.key === ' ' && !active) { start(); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = true;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = true;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = true;
            if (e.key === ' ') keys.fire = true;
            if (e.key === 'q' || e.key === 'Q') castFrostNova();
            if (e.key === 'e' || e.key === 'E') castBlink();
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
            if (e.key === ' ') keys.fire = false;
        });

        wireButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 6: 🏴‍☠️ PIRATE BROADSIDE (`pirate`)
    // Top-down high-seas naval combat! Steer your Rubik's Galleon, fire port &
    // starboard Broadside Cannons, grab Treasure Chests & battle the Giant Kraken!
    // =========================================================================
    (function initPirateGame() {
        const ID = 'pirate';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width || 720, H = canvas.height || 480;
        const BEST_KEY = 'cube_' + ID + '_best';
        const ISLANDS = [
            { x: 165, y: 135, r: 34 },
            { x: W - 165, y: H - 135, r: 36 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1, chests = 0, time = 0;
        let ship = null, foes = [], kraken = null, balls = [], eBalls = [], loot = [], wakes = [];
        let steerPtr = null;
        let keys = { l: false, r: false, u: false, d: false, fire: false };
        const fx = makeJuice();

        function spawnWave(wNum) {
            wave = wNum;
            foes = []; kraken = null;
            if (wNum % 3 === 0) {
                const khp = 200 + wNum * 50;
                const tentacles = [];
                for (let i = 0; i < 4; i++) {
                    tentacles.push({ ang: (i / 4) * Math.PI * 2, hp: 50 + wNum * 10, maxHp: 50 + wNum * 10, cd: 1.5 + i * 0.4, dead: false });
                }
                kraken = { x: W / 2, y: H / 2, r: 36, hp: khp, maxHp: khp, tentacles, phase: 0 };
                fx.pop(W / 2, 74, `🐙 WAVE ${wNum}: THE GIANT KRAKEN RISES!`, '#ec4899', 19);
                playSweep(150, 52, 0.45, 'sawtooth', 0.16);
                setElText(ID + '-status', '🐙 Blast Kraken tentacles & head with Broadside Cannons!');
            } else {
                const n = 2 + Math.min(5, wNum);
                for (let i = 0; i < n; i++) {
                    const edge = i % 4;
                    const sx = edge === 0 ? 48 : edge === 1 ? W - 48 : rand(80, W - 80);
                    const sy = edge === 2 ? 48 : edge === 3 ? H - 48 : rand(80, H - 80);
                    const heavy = (i === n - 1 && wNum >= 2);
                    foes.push({
                        x: sx, y: sy, ang: Math.atan2(H / 2 - sy, W / 2 - sx),
                        spd: heavy ? 68 : 96 + wNum * 4,
                        hp: heavy ? 85 + wNum * 15 : 42 + wNum * 8,
                        maxHp: heavy ? 85 + wNum * 15 : 42 + wNum * 8,
                        r: heavy ? 22 : 17, heavy, cd: rand(1.1, 2.4), pts: heavy ? 220 : 120
                    });
                }
                fx.pop(W / 2, 74, `🏴‍☠️ WAVE ${wNum}: ${n} RIVAL SHIPS!`, '#facc15', 18);
                setElText(ID + '-status', `Wave ${wNum} • Sail broadside to foes & press Space/Click to fire cannons!`);
            }
        }

        function resetState() {
            score = 0; wave = 1; chests = 0; time = 0;
            balls = []; eBalls = []; loot = []; wakes = []; steerPtr = null;
            fx.clear();
            ship = { x: W / 2, y: H - 90, ang: -Math.PI / 2, spd: 85, hp: 100, maxHp: 100, fireCd: 0, invuln: 0, rumT: 0 };
            spawnWave(1);
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Wave ${wave} • 💰 ${chests}`);
            setElText(ID + '-stat3', `❤️ ${Math.max(0, Math.ceil(ship ? ship.hp : 100))}%${ship && ship.rumT > 0 ? ' • 🔥3x' : ''}`);
            setElText(ID + '-best', best);
        }

        function fireBroadside() {
            if (!active || paused || !ship || ship.fireCd > 0) return;
            ship.fireCd = ship.rumT > 0 ? 0.32 : 0.52;
            const perSide = ship.rumT > 0 ? 4 : 3;
            for (const side of [-1, 1]) {
                const perp = ship.ang + side * (Math.PI / 2);
                for (let k = 0; k < perSide; k++) {
                    const fwd = (k - (perSide - 1) / 2) * 11;
                    const spread = (k - (perSide - 1) / 2) * 0.08;
                    const bx = ship.x + Math.cos(ship.ang) * fwd + Math.cos(perp) * 14;
                    const by = ship.y + Math.sin(ship.ang) * fwd + Math.sin(perp) * 14;
                    balls.push({
                        x: bx, y: by,
                        vx: Math.cos(perp + spread) * 350,
                        vy: Math.sin(perp + spread) * 350,
                        life: 0.72, dmg: 18
                    });
                }
                fx.burst(ship.x + Math.cos(perp) * 18, ship.y + Math.sin(perp) * 18, '#e2e8f0', 7, 100, 5, 0.35);
            }
            fx.shake(4);
            playSweep(180, 58, 0.16, 'sawtooth', 0.14);
        }

        function dropLoot(x, y) {
            const r = Math.random();
            const kind = r < 0.55 ? 'chest' : r < 0.85 ? 'plank' : 'rum';
            loot.push({ x: clamp(x, 45, W - 45), y: clamp(y, 45, H - 45), kind, life: 14, bob: Math.random() * 6 });
        }

        function damageShip(amt) {
            if (!ship || ship.invuln > 0) return;
            ship.hp -= amt;
            ship.invuln = 0.55;
            fx.shake(8);
            fx.burst(ship.x, ship.y, '#fb923c', 14, 180, 4, 0.4);
            playSweep(170, 55, 0.2, 'sawtooth', 0.15);
            if (ship.hp <= 0) {
                ship.hp = 0;
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (score >= 300) safeCoins(Math.min(18, Math.floor(score / 200)), 'Pirate Plunder Bonus!', ID, true);
                safeSfx('gameover');
                setElText(ID + '-status', `⚓ Ship sunk on Wave ${wave}! Plundered ${chests} chests!`);
                updateHud();
                draw('⚓ GALLEON SUNK!', `Score: ${score} • ${chests} Chests • Wave ${wave} • Tap or START to sail again!`, '#facc15');
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            resetState();
            setPauseBtn(ID, false);
            updateHud();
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
                draw('⏸️ VOYAGE PAUSED', 'Press P or Resume to command your Galleon!', '#38bdf8');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function avoidIslands(obj) {
            for (const isl of ISLANDS) {
                const dx = obj.x - isl.x, dy = obj.y - isl.y, d = Math.hypot(dx, dy);
                const minD = isl.r + (obj.r || 18);
                if (d < minD && d > 0.01) {
                    obj.x = isl.x + (dx / d) * minD;
                    obj.y = isl.y + (dy / d) * minD;
                }
            }
        }

        function update(dt) {
            time += dt;
            fx.step(dt);
            if (ship.fireCd > 0) ship.fireCd -= dt;
            if (ship.invuln > 0) ship.invuln -= dt;
            if (ship.rumT > 0) ship.rumT -= dt;

            // Ship Steering (Keyboard OR Pointer click-steer)
            if (steerPtr) {
                const targetAng = Math.atan2(steerPtr.y - ship.y, steerPtr.x - ship.x);
                let diff = targetAng - ship.ang;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                ship.ang += clamp(diff, -3.4 * dt, 3.4 * dt);
                const d = dist(ship.x, ship.y, steerPtr.x, steerPtr.y);
                ship.spd = clamp(d * 1.4, 45, 175);
            } else {
                if (keys.l) ship.ang -= 2.8 * dt;
                if (keys.r) ship.ang += 2.8 * dt;
                if (keys.u) ship.spd = Math.min(185, ship.spd + 220 * dt);
                else if (keys.d) ship.spd = Math.max(25, ship.spd - 220 * dt);
                else ship.spd += (105 - ship.spd) * dt * 1.8;
            }
            ship.x = clamp(ship.x + Math.cos(ship.ang) * ship.spd * dt, 26, W - 26);
            ship.y = clamp(ship.y + Math.sin(ship.ang) * ship.spd * dt, 26, H - 26);
            avoidIslands(ship);

            if (Math.random() < 0.45) {
                wakes.push({ x: ship.x - Math.cos(ship.ang) * 18, y: ship.y - Math.sin(ship.ang) * 18, r: 5, life: 0.65 });
            }
            for (let i = wakes.length - 1; i >= 0; i--) {
                wakes[i].r += dt * 18; wakes[i].life -= dt;
                if (wakes[i].life <= 0) wakes.splice(i, 1);
            }

            if (keys.fire) fireBroadside();

            // Player Cannonballs
            for (let i = balls.length - 1; i >= 0; i--) {
                const b = balls[i];
                b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
                if (b.life <= 0) {
                    fx.ring(b.x, b.y, '#bae6fd', 18, 0.22, 2);
                    balls.splice(i, 1); continue;
                }
                let hit = false;
                for (const isl of ISLANDS) if (dist(b.x, b.y, isl.x, isl.y) < isl.r) { hit = true; break; }
                if (!hit) {
                    for (let j = foes.length - 1; j >= 0; j--) {
                        const f = foes[j];
                        if (dist(b.x, b.y, f.x, f.y) < f.r + 6) {
                            f.hp -= b.dmg; hit = true;
                            fx.burst(b.x, b.y, '#fb923c', 7, 130, 3.5, 0.28);
                            if (f.hp <= 0) {
                                score += f.pts;
                                fx.burst(f.x, f.y, '#f97316', 20, 200, 5, 0.5);
                                fx.ring(f.x, f.y, '#fde047', 60, 0.35, 4);
                                fx.pop(f.x, f.y - 16, `💥 SUNK! +${f.pts}`, '#fde047', 15);
                                dropLoot(f.x, f.y);
                                playSweep(200, 60, 0.22, 'sawtooth', 0.13);
                                foes.splice(j, 1);
                            }
                            break;
                        }
                    }
                }
                if (!hit && kraken) {
                    // Check tentacles first
                    for (const t of kraken.tentacles) {
                        if (t.dead) continue;
                        const tx = kraken.x + Math.cos(t.ang) * 74;
                        const ty = kraken.y + Math.sin(t.ang) * 74;
                        if (dist(b.x, b.y, tx, ty) < 22) {
                            t.hp -= b.dmg; hit = true;
                            fx.burst(b.x, b.y, '#ec4899', 8, 140, 4, 0.3);
                            if (t.hp <= 0) {
                                t.dead = true; score += 160;
                                fx.pop(tx, ty - 14, '🐙 TENTACLE SEVERED!', '#fde047', 14);
                                dropLoot(tx, ty);
                            }
                            break;
                        }
                    }
                    if (!hit && dist(b.x, b.y, kraken.x, kraken.y) < kraken.r + 6) {
                        kraken.hp -= b.dmg; hit = true;
                        fx.burst(b.x, b.y, '#f43f5e', 9, 150, 4, 0.3);
                        if (kraken.hp <= 0) {
                            score += 650;
                            fx.shake(14);
                            fx.ring(kraken.x, kraken.y, '#fde047', 160, 0.6, 8);
                            fx.burst(kraken.x, kraken.y, '#ec4899', 38, 280, 6, 0.7);
                            fx.pop(kraken.x, kraken.y - 28, '🏆 KRAKEN DEFEATED! +650', '#fde047', 20);
                            safeCoins(6, 'Slayed the Giant Kraken!', ID, true);
                            safeConfetti(28);
                            safeSfx('fanfare');
                            dropLoot(kraken.x - 24, kraken.y);
                            dropLoot(kraken.x + 24, kraken.y);
                            kraken = null;
                        }
                    }
                }
                if (hit) balls.splice(i, 1);
            }

            // Rival Pirate Ships AI (circle & fire broadside!)
            for (const f of foes) {
                const toP = Math.atan2(ship.y - f.y, ship.x - f.x);
                const d = dist(f.x, f.y, ship.x, ship.y);
                const desired = d > 150 ? toP : toP + Math.PI * 0.42;
                let diff = desired - f.ang;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                f.ang += clamp(diff, -2.0 * dt, 2.0 * dt);
                f.x = clamp(f.x + Math.cos(f.ang) * f.spd * dt, 28, W - 28);
                f.y = clamp(f.y + Math.sin(f.ang) * f.spd * dt, 28, H - 28);
                avoidIslands(f);

                f.cd -= dt;
                if (f.cd <= 0 && d < 310) {
                    f.cd = f.heavy ? 1.55 : 2.1;
                    eBalls.push({ x: f.x, y: f.y, vx: Math.cos(toP) * 235, vy: Math.sin(toP) * 235, life: 1.6 });
                    if (f.heavy) eBalls.push({ x: f.x, y: f.y, vx: Math.cos(toP + 0.16) * 235, vy: Math.sin(toP + 0.16) * 235, life: 1.6 });
                }
                if (d < f.r + 18) { damageShip(12); if (!active) return; }
            }

            // Kraken Boss AI
            if (kraken) {
                kraken.phase += dt;
                for (const t of kraken.tentacles) {
                    if (t.dead) continue;
                    t.ang += dt * 0.55;
                    const tx = kraken.x + Math.cos(t.ang) * 74;
                    const ty = kraken.y + Math.sin(t.ang) * 74;
                    if (dist(tx, ty, ship.x, ship.y) < 34) { damageShip(16); if (!active) return; }
                    t.cd -= dt;
                    if (t.cd <= 0) {
                        t.cd = 2.4;
                        const a = Math.atan2(ship.y - ty, ship.x - tx);
                        eBalls.push({ x: tx, y: ty, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, life: 2.0, ink: true });
                    }
                }
                if (dist(kraken.x, kraken.y, ship.x, ship.y) < kraken.r + 18) { damageShip(18); if (!active) return; }
            }

            // Enemy Cannonballs
            for (let i = eBalls.length - 1; i >= 0; i--) {
                const b = eBalls[i];
                b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
                if (b.life <= 0) { eBalls.splice(i, 1); continue; }
                if (dist(b.x, b.y, ship.x, ship.y) < 20) {
                    eBalls.splice(i, 1);
                    damageShip(13);
                    if (!active) return;
                }
            }

            // Collect Floating Treasure Chests & Planks
            for (let i = loot.length - 1; i >= 0; i--) {
                const l = loot[i];
                l.life -= dt; l.bob += dt * 4;
                if (l.life <= 0) { loot.splice(i, 1); continue; }
                if (dist(ship.x, ship.y, l.x, l.y) < 32) {
                    if (l.kind === 'chest') {
                        chests++; score += 200;
                        safeCoins(2, 'Plundered Treasure Chest!', ID, true);
                        fx.pop(l.x, l.y - 14, '💰 TREASURE +200!', '#fde047', 16);
                        playChord([587, 740, 880], 0.2, 'triangle', 0.12);
                    } else if (l.kind === 'plank') {
                        ship.hp = Math.min(ship.maxHp, ship.hp + 28);
                        fx.pop(l.x, l.y - 14, '🪵 REPAIRED +28%!', '#4ade80', 14);
                        playTone(540, 0.1, 'sine', 0.11);
                    } else {
                        ship.rumT = 8;
                        fx.pop(l.x, l.y - 14, '🔥 RAPID 4-CANNON!', '#f97316', 15);
                        playChord([440, 659, 880], 0.2, 'sawtooth', 0.1);
                    }
                    loot.splice(i, 1);
                }
            }

            if (foes.length === 0 && !kraken) {
                score += 180 + wave * 60;
                spawnWave(wave + 1);
            }

            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }

        function drawShip(x, y, ang, hullCol, sailCol, isPlayer) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(ang);
            if (global.CubeProps?.draw(ctx, 'boat', 0, 0, 66, { colors: [hullCol, sailCol], angle: Math.PI / 2 })) {
                if (isPlayer) drawMiniCubie(ctx, -13, 0, 13, { useSkin: true, face: false });
                ctx.restore(); return;
            }
            // Wooden Galleon Hull
            ctx.fillStyle = hullCol;
            ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(24, 0); ctx.quadraticCurveTo(14, 14, -18, 11);
            ctx.lineTo(-22, 0); ctx.lineTo(-18, -11); ctx.quadraticCurveTo(14, -14, 24, 0);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Broadside Cannons peeking out
            ctx.fillStyle = '#0f172a';
            for (const cx of [-6, 4]) {
                ctx.fillRect(cx, -14, 4, 4);
                ctx.fillRect(cx, 10, 4, 4);
            }
            // Billowing Sail
            ctx.fillStyle = sailCol;
            ctx.beginPath();
            ctx.ellipse(2, 0, 7, 15, 0, 0, Math.PI * 2); ctx.fill();
            if (isPlayer) {
                drawMiniCubie(ctx, -4, 0, 14, { useSkin: true, stickers: ['#ef4444', '#facc15', '#3b82f6', '#22c55e'], face: false });
            }
            ctx.restore();
        }

        function draw(overlayTitle, overlaySub, accent) {
            const sh = fx.getShake();
            ctx.save();
            ctx.translate(sh.x, sh.y);

            const real3D = look3D(ID, ctx, { me: ship, islands: ISLANDS, wakes, loot, kraken, foes, balls, shots: eBalls, live: active && !paused, skin: skin3D() });
            if (!real3D) {
            // Shimmering Turquoise Caribbean Sea
            const sea = ctx.createLinearGradient(0, 0, 0, H);
            sea.addColorStop(0, '#0369a1');
            sea.addColorStop(0.5, '#0284c7');
            sea.addColorStop(1, '#0c4a6e');
            ctx.fillStyle = sea;
            ctx.fillRect(-16, -16, W + 32, H + 32);

            // Animated Ocean Wave Crests
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)'; ctx.lineWidth = 2;
            for (let wy = 30; wy < H; wy += 44) {
                for (let wx = 20; wx < W; wx += 90) {
                    const ox = (wx + time * 18 + wy) % (W + 40) - 20;
                    ctx.beginPath();
                    ctx.arc(ox, wy, 12, Math.PI * 1.1, Math.PI * 1.9);
                    ctx.stroke();
                }
            }

            // Ship foam wakes
            for (const w of wakes) {
                ctx.strokeStyle = `rgba(224, 242, 254, ${clamp(w.life / 0.65, 0, 1) * 0.45})`;
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2); ctx.stroke();
            }

            // Sandy Palm Islands
            for (const isl of ISLANDS) {
                ctx.fillStyle = 'rgba(125, 211, 252, 0.35)';
                ctx.beginPath(); ctx.arc(isl.x, isl.y, isl.r + 8, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fde68a';
                ctx.beginPath(); ctx.arc(isl.x, isl.y, isl.r, 0, Math.PI * 2); ctx.fill();
                if (global.CubeProps?.draw(ctx, 'palm', isl.x - 6, isl.y - isl.r * 0.55, isl.r * 2.1)) { global.CubeProps.draw(ctx, 'palm', isl.x + isl.r * 0.5, isl.y - isl.r * 0.1, isl.r * 1.4, { flip: true }); global.CubeProps.draw(ctx, 'rock', isl.x - isl.r * 0.45, isl.y + isl.r * 0.45, isl.r * 0.6); continue; }
                ctx.fillStyle = '#16a34a';
                ctx.beginPath(); ctx.arc(isl.x - 4, isl.y - 4, isl.r * 0.55, 0, Math.PI * 2); ctx.fill();
            }

            // Floating Loot
            for (const l of loot) {
                const by = Math.sin(l.bob) * 3;
                if (global.CubeProps?.draw(ctx, l.kind === 'chest' ? 'chest' : l.kind === 'plank' ? 'crate' : 'barrel', l.x, l.y + by, 36, { colors: ['#d8262f'] })) continue;
                ctx.fillStyle = l.kind === 'chest' ? '#f59e0b' : l.kind === 'plank' ? '#a16207' : '#ef4444';
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                rr(ctx, l.x - 11, l.y - 9 + by, 22, 18, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ffffff'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(l.kind === 'chest' ? '💰' : l.kind === 'plank' ? '✚' : '🔥', l.x, l.y + 4 + by);
            }

            // Kraken Boss + Swirling Whirlpool + Tentacles
            if (kraken) {
                ctx.strokeStyle = 'rgba(236, 72, 153, 0.35)'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.arc(kraken.x, kraken.y, 92 + Math.sin(time * 3) * 6, 0, Math.PI * 2); ctx.stroke();
                for (const t of kraken.tentacles) {
                    if (t.dead) continue;
                    const tx = kraken.x + Math.cos(t.ang) * 74;
                    const ty = kraken.y + Math.sin(t.ang) * 74;
                    ctx.strokeStyle = '#be185d'; ctx.lineWidth = 14; ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(kraken.x, kraken.y);
                    ctx.quadraticCurveTo(kraken.x + Math.cos(t.ang + 0.35) * 44, kraken.y + Math.sin(t.ang + 0.35) * 44, tx, ty);
                    ctx.stroke();
                    ctx.fillStyle = '#f472b6';
                    ctx.beginPath(); ctx.arc(tx, ty, 10, 0, Math.PI * 2); ctx.fill();
                }
                drawMiniCubie(ctx, kraken.x, kraken.y, 62, {
                    body: '#831843', stickers: ['#ec4899', '#f43f5e', '#facc15', '#a855f7'], stroke: '#fde047'
                });
                ctx.fillStyle = '#0f172a'; ctx.fillRect(kraken.x - 48, kraken.y - 48, 96, 8);
                ctx.fillStyle = '#ec4899'; ctx.fillRect(kraken.x - 48, kraken.y - 48, 96 * clamp(kraken.hp / kraken.maxHp, 0, 1), 8);
            }

            // Rival Pirate Ships
            for (const f of foes) {
                drawShip(f.x, f.y, f.ang, f.heavy ? '#450a0a' : '#7f1d1d', f.heavy ? '#f97316' : '#ef4444', false);
                ctx.fillStyle = '#0f172a'; ctx.fillRect(f.x - 18, f.y - 24, 36, 4);
                ctx.fillStyle = '#ef4444'; ctx.fillRect(f.x - 18, f.y - 24, 36 * clamp(f.hp / f.maxHp, 0, 1), 4);
            }

            // Player Rubik's Galleon
            if (ship && (ship.invuln <= 0 || Math.floor(ship.invuln * 16) % 2 === 0)) {
                drawShip(ship.x, ship.y, ship.ang, '#92400e', '#f8fafc', true);
                ctx.fillStyle = '#0f172a'; ctx.fillRect(ship.x - 20, ship.y + 20, 40, 5);
                ctx.fillStyle = '#4ade80'; ctx.fillRect(ship.x - 20, ship.y + 20, 40 * clamp(ship.hp / ship.maxHp, 0, 1), 5);
            }

            // Cannonballs
            for (const b of balls) {
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            for (const b of eBalls) {
                ctx.fillStyle = b.ink ? '#ec4899' : '#ef4444';
                ctx.beginPath(); ctx.arc(b.x, b.y, 5.5, 0, Math.PI * 2); ctx.fill();
            }

            }
            fx.draw(ctx);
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
            resetState();
            updateHud();
            draw('🏴‍☠️ PIRATE BROADSIDE!', 'WASD/Arrows or Drag to steer • Space/Click: Broadside Cannon Volley • Defeat the Kraken!', '#facc15');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const p = getCanvasPoint(canvas, e);
            steerPtr = { x: p.x, y: p.y };
            fireBroadside();
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !steerPtr) return;
            const p = getCanvasPoint(canvas, e);
            steerPtr = { x: p.x, y: p.y };
        });
        window.addEventListener('pointerup', () => { steerPtr = null; });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (e.key === ' ' && !active) { start(); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.l = true; steerPtr = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.r = true; steerPtr = null; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { keys.u = true; steerPtr = null; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { keys.d = true; steerPtr = null; }
            if (e.key === ' ') keys.fire = true;
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
            if (e.key === ' ') keys.fire = false;
        });

        wireButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 7: 🥷 SHADOW DASH BLADE (`ninja`)
    // Slow-mo aim & neon lightning teleport-dash! Chain 2x–5x Multi-Slices
    // through guards, dodge pulsing red laser traps & collect Golden Scrolls!
    // =========================================================================
    (function initNinjaGame() {
        const ID = 'ninja';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width || 720, H = canvas.height || 480;
        const BEST_KEY = 'cube_' + ID + '_best';
        const MAX_DASH = 285;

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), stage = 1, scrollsGot = 0, bestChain = 1, time = 0;
        let ninja = null, guards = [], shurikens = [], lasers = [], scrolls = [], slashes = [], ghosts = [], petals = [];
        let aim = { on: false, tx: W / 2, ty: H / 2, kbAim: false };
        let keys = { l: false, r: false, u: false, d: false };
        const fx = makeJuice();

        for (let i = 0; i < 18; i++) {
            petals.push({ x: rand(0, W), y: rand(0, H), vx: rand(-22, -8), vy: rand(14, 30), s: rand(3, 6), a: rand(0, 6) });
        }

        function segCircleDist(ax, ay, bx, by, cx, cy) {
            const dx = bx - ax, dy = by - ay;
            const len2 = dx * dx + dy * dy || 1;
            const t = clamp(((cx - ax) * dx + (cy - ay) * dy) / len2, 0, 1);
            return dist(ax + dx * t, ay + dy * t, cx, cy);
        }

        function segsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
            function ccw(p1x, p1y, p2x, p2y, p3x, p3y) {
                return (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
            }
            return (ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy)) &&
                   (ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy));
        }

        function buildStage(st) {
            stage = st;
            guards = []; shurikens = []; lasers = []; scrolls = [];
            ninja.x = 76; ninja.y = H / 2; ninja.dashCd = 0;
            const nGuards = Math.min(11, 3 + st * 2);
            for (let i = 0; i < nGuards; i++) {
                const gx = rand(180, W - 56), gy = rand(68, H - 64);
                const r = Math.random();
                const kind = (st >= 3 && r < 0.24) ? 'oni' : (st >= 2 && r < 0.56) ? 'thrower' : 'samurai';
                guards.push({
                    x: gx, y: gy, baseX: gx, baseY: gy,
                    vx: rand(-55, 55), vy: rand(-45, 45),
                    r: kind === 'oni' ? 22 : 16,
                    hp: kind === 'oni' ? 2 : 1,
                    kind, cd: rand(1.4, 2.8), pts: kind === 'oni' ? 220 : kind === 'thrower' ? 140 : 100
                });
            }
            // Oscillating Red Laser Traps (1 to 3)
            const nLasers = Math.min(3, Math.floor((st + 1) / 2));
            for (let i = 0; i < nLasers; i++) {
                const vertical = (i % 2 === 0);
                if (vertical) {
                    const lx = 220 + i * 165;
                    lasers.push({ x1: lx, y1: 38, x2: lx, y2: H - 38, period: 3.4, offset: i * 1.1 });
                } else {
                    const ly = 155 + (i % 2) * 165;
                    lasers.push({ x1: 150, y1: ly, x2: W - 45, y2: ly, period: 3.6, offset: i * 0.9 });
                }
            }
            // 2 Golden Scrolls per stage
            for (let i = 0; i < 2; i++) {
                scrolls.push({ x: rand(180, W - 65), y: rand(68, H - 68), bob: Math.random() * 6 });
            }
            fx.pop(W / 2, 72, `🥷 STAGE ${st} — SHADOW COURTYARD!`, '#38bdf8', 19);
            setElText(ID + '-status', `Stage ${st}: Drag/Hold to aim slow-mo lightning dash • Chain Multi-Slices!`);
        }

        function laserState(l) {
            const cyc = (time + l.offset) % l.period;
            if (cyc < 1.35) return 'off';
            if (cyc < 2.05) return 'warn';
            return 'on';
        }

        function resetState() {
            score = 0; stage = 1; scrollsGot = 0; bestChain = 1; time = 0;
            slashes = []; ghosts = []; aim.on = false; aim.kbAim = false;
            fx.clear();
            ninja = { x: 76, y: H / 2, r: 15, hp: 3, maxHp: 3, shield: 0, dashCd: 0, invuln: 0 };
            buildStage(1);
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Stage ${stage} • 📜 ${scrollsGot}`);
            setElText(ID + '-stat3', `❤️ ${ninja ? ninja.hp : 3}/${ninja ? ninja.maxHp : 3}${ninja && ninja.shield > 0 ? ' 🛡️' : ''} • Max ${bestChain}x`);
            setElText(ID + '-best', best);
        }

        function damageNinja(reason) {
            if (!ninja || ninja.invuln > 0) return;
            if (ninja.shield > 0) {
                ninja.shield--;
                ninja.invuln = 0.7;
                fx.ring(ninja.x, ninja.y, '#fde047', 58, 0.3, 4);
                fx.pop(ninja.x, ninja.y - 24, '🛡️ SCROLL SHIELD!', '#fde047', 14);
                playTone(680, 0.1, 'sine', 0.12);
                return;
            }
            ninja.hp--;
            ninja.invuln = 1.0;
            fx.shake(10);
            fx.burst(ninja.x, ninja.y, '#ef4444', 18, 220, 5, 0.45);
            fx.pop(ninja.x, ninja.y - 24, reason || '💥 HIT!', '#f87171', 15);
            playSweep(210, 68, 0.2, 'sawtooth', 0.15);
            if (ninja.hp <= 0) {
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (score >= 300) safeCoins(Math.min(18, Math.floor(score / 220)), 'Shadow Blade Bonus!', ID, true);
                safeSfx('gameover');
                setElText(ID + '-status', `🥷 Fallen on Stage ${stage}! Best Chain: ${bestChain}x • Score: ${score}`);
                updateHud();
                draw('🥷 SHADOW FALLEN!', `Score: ${score} • Stage ${stage} • Max ${bestChain}x Chain • Tap or START to retry!`, '#f43f5e');
            }
        }

        function getDashEnd(tx, ty) {
            const dx = tx - ninja.x, dy = ty - ninja.y;
            const d = Math.hypot(dx, dy);
            if (d < 8) return { x: ninja.x, y: ninja.y };
            const len = Math.min(MAX_DASH, d);
            return {
                x: clamp(ninja.x + (dx / d) * len, 26, W - 26),
                y: clamp(ninja.y + (dy / d) * len, 32, H - 26)
            };
        }

        function executeDash(tx, ty) {
            if (!active || paused || !ninja) return;
            const sx = ninja.x, sy = ninja.y;
            const end = getDashEnd(tx, ty);
            if (dist(sx, sy, end.x, end.y) < 18) return;

            // Check active red laser collision along dash!
            let hitLaser = false;
            for (const l of lasers) {
                if (laserState(l) === 'on' && segsIntersect(sx, sy, end.x, end.y, l.x1, l.y1, l.x2, l.y2)) {
                    hitLaser = true; break;
                }
            }

            // Leave sleek afterimage ghosts along dash
            for (let k = 0; k < 5; k++) {
                const t = k / 5;
                ghosts.push({ x: sx + (end.x - sx) * t, y: sy + (end.y - sy) * t, life: 0.32 - k * 0.04, maxLife: 0.32 });
            }
            slashes.push({ x1: sx, y1: sy, x2: end.x, y2: end.y, life: 0.34, maxLife: 0.34, col: hitLaser ? '#ef4444' : '#22d3ee' });

            ninja.x = end.x; ninja.y = end.y;
            ninja.invuln = Math.max(ninja.invuln, 0.22);

            // Slice guards along lightning trajectory!
            const hitIndices = [];
            for (let i = 0; i < guards.length; i++) {
                const g = guards[i];
                if (segCircleDist(sx, sy, end.x, end.y, g.x, g.y) <= g.r + 18) hitIndices.push(i);
            }
            const chain = hitIndices.length;
            if (chain > bestChain) bestChain = chain;

            let killed = 0;
            for (let i = hitIndices.length - 1; i >= 0; i--) {
                const idx = hitIndices[i];
                const g = guards[idx];
                g.hp -= (chain >= 3 ? 2 : 1);
                fx.burst(g.x, g.y, '#22d3ee', 14, 240, 4, 0.4);
                if (g.hp <= 0) {
                    killed++;
                    score += Math.round(g.pts * (1 + (chain - 1) * 0.5));
                    fx.ring(g.x, g.y, '#fde047', 52, 0.28, 4);
                    guards.splice(idx, 1);
                } else {
                    fx.pop(g.x, g.y - 20, '🛡️ ONI CRACKED!', '#fb923c', 13);
                }
            }

            // Also deflect shurikens along the slice!
            for (let i = shurikens.length - 1; i >= 0; i--) {
                if (segCircleDist(sx, sy, end.x, end.y, shurikens[i].x, shurikens[i].y) < 22) {
                    fx.burst(shurikens[i].x, shurikens[i].y, '#fde047', 6, 130, 3, 0.25);
                    shurikens.splice(i, 1);
                    score += 35;
                }
            }

            // Collect scrolls touched along dash!
            for (let i = scrolls.length - 1; i >= 0; i--) {
                const sc = scrolls[i];
                if (segCircleDist(sx, sy, end.x, end.y, sc.x, sc.y) < 28) {
                    scrollsGot++; score += 180; ninja.shield = Math.min(2, ninja.shield + 1);
                    fx.ring(sc.x, sc.y, '#fde047', 54, 0.3, 4);
                    fx.pop(sc.x, sc.y - 16, '📜 SCROLL +180 & 🛡️!', '#fde047', 15);
                    safeCoins(1, 'Collected Shadow Scroll!', ID, true);
                    scrolls.splice(i, 1);
                }
            }

            if (chain >= 2) {
                const label = chain >= 5 ? `⚡ ${chain}x SHADOW GOD!` : chain >= 3 ? `⚡ ${chain}x MULTI-SLICE!` : `⚡ 2x DOUBLE SLICE!`;
                fx.pop((sx + end.x) / 2, (sy + end.y) / 2 - 20, label, '#fde047', chain >= 3 ? 20 : 17);
                fx.shake(chain >= 3 ? 11 : 6);
                playChord([523, 659, 784, 1046].slice(0, Math.min(4, chain + 1)), 0.25, 'sawtooth', 0.12);
                if (chain >= 3) safeCoins(chain, `${chain}x Shadow Multi-Slice!`, ID, true);
                if (chain >= 4) safeConfetti(20);
            } else if (killed > 0) {
                playSweep(680, 240, 0.12, 'sawtooth', 0.1);
                fx.shake(4);
            } else {
                playSweep(480, 180, 0.09, 'triangle', 0.08);
            }

            if (hitLaser) {
                damageNinja('🔴 LASER TRAP!');
                if (!active) return;
            }

            ninja.dashCd = killed > 0 ? 0.08 : 0.34;
            if (guards.length === 0) {
                score += 220 + stage * 80;
                safeCoins(3, `Cleared Dojo Stage ${stage}!`, ID, true);
                playChord([523, 659, 784, 1046], 0.3, 'triangle', 0.13);
                buildStage(stage + 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            resetState();
            setPauseBtn(ID, false);
            updateHud();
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
                draw('⏸️ SHADOW BLADE PAUSED', 'Press P or Resume to continue slicing!', '#22d3ee');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            const slow = aim.on ? 0.18 : 1.0;
            const wdt = dt * slow;
            time += wdt;
            fx.step(dt);
            if (ninja.dashCd > 0) ninja.dashCd -= dt;
            if (ninja.invuln > 0) ninja.invuln -= dt;

            // Keyboard movement when not aiming; or keyboard aim when Space held
            const kx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
            const ky = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
            if (aim.kbAim) {
                aim.tx = clamp(aim.tx + kx * 380 * dt, 24, W - 24);
                aim.ty = clamp(aim.ty + ky * 380 * dt, 28, H - 24);
            } else if (kx !== 0 || ky !== 0) {
                const m = Math.hypot(kx, ky);
                ninja.x = clamp(ninja.x + (kx / m) * 185 * dt, 26, W - 26);
                ninja.y = clamp(ninja.y + (ky / m) * 185 * dt, 32, H - 26);
            }

            // Cherry blossoms drift
            for (const p of petals) {
                p.x += p.vx * wdt; p.y += p.vy * wdt; p.a += wdt * 2;
                if (p.x < -10) p.x = W + 10;
                if (p.y > H + 10) p.y = -10;
            }

            for (let i = slashes.length - 1; i >= 0; i--) {
                slashes[i].life -= dt;
                if (slashes[i].life <= 0) slashes.splice(i, 1);
            }
            for (let i = ghosts.length - 1; i >= 0; i--) {
                ghosts[i].life -= dt;
                if (ghosts[i].life <= 0) ghosts.splice(i, 1);
            }

            // Guards patrol & throw shurikens
            for (const g of guards) {
                g.x += g.vx * wdt; g.y += g.vy * wdt;
                if (g.x < 50 || g.x > W - 50) g.vx *= -1;
                if (g.y < 52 || g.y > H - 52) g.vy *= -1;
                g.cd -= wdt;
                if (g.cd <= 0 && (g.kind === 'thrower' || g.kind === 'oni')) {
                    g.cd = g.kind === 'oni' ? 2.0 : 2.3;
                    const a = Math.atan2(ninja.y - g.y, ninja.x - g.x);
                    shurikens.push({ x: g.x, y: g.y, vx: Math.cos(a) * 235, vy: Math.sin(a) * 235, rot: 0, life: 3 });
                }
                if (dist(g.x, g.y, ninja.x, ninja.y) < g.r + ninja.r - 2) {
                    damageNinja('⚔️ GUARD HIT!');
                    if (!active) return;
                }
            }

            // Shurikens
            for (let i = shurikens.length - 1; i >= 0; i--) {
                const s = shurikens[i];
                s.x += s.vx * wdt; s.y += s.vy * wdt; s.rot += wdt * 14; s.life -= wdt;
                if (s.life <= 0 || s.x < -20 || s.x > W + 20 || s.y < -20 || s.y > H + 20) { shurikens.splice(i, 1); continue; }
                if (dist(s.x, s.y, ninja.x, ninja.y) < ninja.r + 7) {
                    shurikens.splice(i, 1);
                    damageNinja('✴️ SHURIKEN!');
                    if (!active) return;
                }
            }

            // Active laser touch check while walking
            for (const l of lasers) {
                if (laserState(l) === 'on' && segCircleDist(l.x1, l.y1, l.x2, l.y2, ninja.x, ninja.y) < ninja.r + 3) {
                    damageNinja('🔴 LASER!');
                    if (!active) return;
                }
            }

            // Walking into scrolls
            for (let i = scrolls.length - 1; i >= 0; i--) {
                scrolls[i].bob += dt * 4;
                if (dist(ninja.x, ninja.y, scrolls[i].x, scrolls[i].y) < 26) {
                    scrollsGot++; score += 180; ninja.shield = Math.min(2, ninja.shield + 1);
                    fx.pop(scrolls[i].x, scrolls[i].y - 14, '📜 SCROLL +180!', '#fde047', 15);
                    safeCoins(1, 'Collected Shadow Scroll!', ID, true);
                    scrolls.splice(i, 1);
                }
            }
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            const sh = fx.getShake();
            ctx.save();
            ctx.translate(sh.x, sh.y);

            const dash3 = aim.on && ninja ? getDashEnd(aim.tx, aim.ty) : null;
            const real3D = look3D(ID, ctx, { me: ninja, petals, lasers: lasers.map((l) => ({ x1: l.x1, y1: l.y1, x2: l.x2, y2: l.y2, st: laserState(l) })), scrolls, ghosts, slashes, foes: guards, stars: shurikens, aim: dash3 ? { x: dash3.x, y: dash3.y, hit: guards.filter((g) => segCircleDist(ninja.x, ninja.y, dash3.x, dash3.y, g.x, g.y) <= g.r + 18) } : null, live: active && !paused, skin: skin3D() });
            if (!real3D) {
            // Moonlit Japanese Dojo Courtyard
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#0f172a');
            bg.addColorStop(0.55, '#1e1b4b');
            bg.addColorStop(1, '#31102f');
            ctx.fillStyle = bg;
            ctx.fillRect(-16, -16, W + 32, H + 32);

            // Big crimson harvest moon
            ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
            ctx.beginPath(); ctx.arc(W - 125, 96, 76, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(251, 113, 133, 0.42)';
            ctx.beginPath(); ctx.arc(W - 125, 96, 52, 0, Math.PI * 2); ctx.fill();

            // Dojo Floor Tatami Grid
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)'; ctx.lineWidth = 1;
            for (let x = 0; x < W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = 0; y < H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

            // Cherry Blossom Petals
            ctx.fillStyle = '#fda4af';
            for (const p of petals) {
                ctx.save();
                ctx.translate(p.x, p.y); ctx.rotate(p.a);
                ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6);
                ctx.restore();
            }

            // Red Laser Security Beams
            for (const l of lasers) {
                const st = laserState(l);
                // Emitter nodes
                ctx.fillStyle = '#475569';
                ctx.beginPath(); ctx.arc(l.x1, l.y1, 7, 0, Math.PI * 2); ctx.arc(l.x2, l.y2, 7, 0, Math.PI * 2); ctx.fill();
                if (st === 'warn') {
                    ctx.strokeStyle = 'rgba(248, 113, 113, 0.6)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
                    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
                    ctx.setLineDash([]);
                } else if (st === 'on') {
                    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)'; ctx.lineWidth = 14;
                    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
                    ctx.strokeStyle = '#fecaca'; ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.moveTo(l.x1, l.y1); ctx.lineTo(l.x2, l.y2); ctx.stroke();
                }
            }

            // Golden Scrolls
            for (const sc of scrolls) {
                const by = Math.sin(sc.bob) * 3;
                ctx.fillStyle = '#f59e0b'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2;
                rr(ctx, sc.x - 11, sc.y - 7 + by, 22, 14, 4); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#ef4444'; ctx.fillRect(sc.x - 2, sc.y - 7 + by, 4, 14);
            }

            // Lightning Slash Trails & Ghosts
            for (const gh of ghosts) {
                ctx.save(); ctx.globalAlpha = clamp(gh.life / gh.maxLife, 0, 1) * 0.45;
                ctx.fillStyle = '#22d3ee';
                rr(ctx, gh.x - 13, gh.y - 13, 26, 26, 6); ctx.fill();
                ctx.restore();
            }
            for (const sl of slashes) {
                const a = clamp(sl.life / sl.maxLife, 0, 1);
                ctx.save(); ctx.globalAlpha = a;
                ctx.strokeStyle = sl.col; ctx.lineWidth = 12 * a;
                ctx.beginPath(); ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(sl.x2, sl.y2); ctx.stroke();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4 * a; ctx.stroke();
                ctx.restore();
            }

            // Aiming Bullet-Time Preview!
            if (aim.on && ninja) {
                ctx.fillStyle = 'rgba(14, 165, 233, 0.12)';
                ctx.fillRect(0, 0, W, H);
                const end = getDashEnd(aim.tx, aim.ty);
                ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4; ctx.setLineDash([12, 6]);
                ctx.beginPath(); ctx.moveTo(ninja.x, ninja.y); ctx.lineTo(end.x, end.y); ctx.stroke();
                ctx.setLineDash([]);
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(end.x, end.y, 12, 0, Math.PI * 2); ctx.stroke();
                // Highlight guards in slash line!
                for (const g of guards) {
                    if (segCircleDist(ninja.x, ninja.y, end.x, end.y, g.x, g.y) <= g.r + 18) {
                        ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
                        ctx.beginPath(); ctx.arc(g.x, g.y, g.r + 9, 0, Math.PI * 2); ctx.stroke();
                    }
                }
            }

            // Enemy Guards
            for (const g of guards) {
                const st = g.kind === 'oni' ? ['#ef4444', '#facc15', '#991b1b', '#f97316']
                         : g.kind === 'thrower' ? ['#a855f7', '#ec4899', '#6366f1', '#f43f5e']
                         : ['#ef4444', '#f8fafc', '#dc2626', '#94a3b8'];
                drawMiniCubie(ctx, g.x, g.y, g.r * 1.85, {
                    body: g.kind === 'oni' ? '#7f1d1d' : '#1e293b',
                    stickers: st, stroke: g.kind === 'oni' ? '#fde047' : '#ef4444'
                });
            }

            // Shurikens
            for (const s of shurikens) {
                ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot);
                ctx.fillStyle = '#e2e8f0'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
                ctx.beginPath(); for (let k = 0; k < 8; k++) { const q = k * Math.PI / 4, R = k % 2 ? 3.6 : 10.5; ctx[k ? 'lineTo' : 'moveTo'](Math.cos(q) * R, Math.sin(q) * R); } ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
            }

            // Shadow Ninja Cubie
            if (ninja && (ninja.invuln <= 0 || Math.floor(ninja.invuln * 16) % 2 === 0)) {
                drawMiniCubie(ctx, ninja.x, ninja.y, 30, {
                    useSkin: true,
                    body: '#020617', stickers: ['#22d3ee', '#0ea5e9', '#38bdf8', '#1e293b'], stroke: '#22d3ee'
                });
                // Crimson ninja headband
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(ninja.x - 15, ninja.y - 10, 30, 5);
                if (ninja.shield > 0) {
                    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(ninja.x, ninja.y, 22, 0, Math.PI * 2); ctx.stroke();
                }
            }

            }
            fx.draw(ctx);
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
            resetState();
            updateHud();
            draw('🥷 SHADOW DASH BLADE!', 'Click & Drag (or Hold Space + Arrows) to aim Slow-Mo Lightning Slash • Chain Multi-Slices!', '#22d3ee');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const p = getCanvasPoint(canvas, e);
            aim.on = true; aim.kbAim = false; aim.tx = p.x; aim.ty = p.y;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || !aim.on || aim.kbAim) return;
            const p = getCanvasPoint(canvas, e);
            aim.tx = p.x; aim.ty = p.y;
        });
        window.addEventListener('pointerup', () => {
            if (active && !paused && aim.on && !aim.kbAim) {
                aim.on = false;
                executeDash(aim.tx, aim.ty);
            }
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (e.key === ' ' && !active) { start(); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = true;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = true;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = true;
            if (e.key === ' ' && !aim.on && ninja) {
                aim.on = true; aim.kbAim = true;
                aim.tx = clamp(ninja.x + 150, 30, W - 30);
                aim.ty = ninja.y;
            }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
            if (e.key === ' ' && aim.on && aim.kbAim) {
                aim.on = false; aim.kbAim = false;
                executeDash(aim.tx, aim.ty);
            }
        });

        wireButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 8: 💣 CUBE BOMBERMAN (`bomber`)
    // Classic 13x9 grid bomb mayhem! Cross-flames blast wooden crates, reveal
    // +Bomb/+Flame/+Speed/Shield power-ups & trap 3-5 smart AI Cube Bots!
    // =========================================================================
    (function initBomberGame() {
        const ID = 'bomber';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width || 720, H = canvas.height || 480;
        const BEST_KEY = 'cube_' + ID + '_best';
        const COLS = 13, ROWS = 9, CELL = 48;
        const OX = Math.floor((W - COLS * CELL) / 2);
        const OY = Math.floor((H - ROWS * CELL) / 2) + 8;

        // Grid values: 0 = empty, 1 = solid steel pillar, 2 = destructible crate
        let grid = [], powerups = [], bombs = [], flames = [], bots = [];
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), stage = 1, time = 0;
        let me = null, ptrTarget = null;
        let keys = { l: false, r: false, u: false, d: false };
        let onlineRole = 'none', onlineSlot = 0, onlineRoster = [], onlineWinSlot = -1, onlineWinName = '';
        let guestInputs = Object.create(null), hostBombSeq = Object.create(null), localBombSeq = 0;
        const fx = makeJuice();

        function cellCenter(c, r) { return { x: OX + c * CELL + CELL / 2, y: OY + r * CELL + CELL / 2 }; }
        function posToCell(x, y) { return { c: clamp(Math.floor((x - OX) / CELL), 0, COLS - 1), r: clamp(Math.floor((y - OY) / CELL), 0, ROWS - 1) }; }

        function isBlockedForMove(c, r, ignoreBombId) {
            if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return true;
            if (grid[r][c] !== 0) return true;
            for (const b of bombs) {
                if (b.id !== ignoreBombId && b.c === c && b.r === r) return true;
            }
            return false;
        }

        function isDangerCell(c, r) {
            for (const fl of flames) if (fl.c === c && fl.r === r) return true;
            for (const b of bombs) {
                if (b.c === c && Math.abs(b.r - r) <= b.range) return true;
                if (b.r === r && Math.abs(b.c - c) <= b.range) return true;
            }
            return false;
        }

        function buildStage(st) {
            stage = st;
            grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
            powerups = []; bombs = []; flames = []; bots = [];
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    if (r % 2 === 1 && c % 2 === 1) grid[r][c] = 1;
                    else if (Math.random() < 0.46) grid[r][c] = 2;
                }
            }
            // Keep player spawn corner (0,0), (1,0), (0,1) clear
            grid[0][0] = 0; grid[0][1] = 0; grid[1][0] = 0;
            const botSpawns = [
                { c: COLS - 1, r: 0 }, { c: COLS - 1, r: ROWS - 1 },
                { c: 0, r: ROWS - 1 }, { c: COLS - 1, r: 4 }, { c: 6, r: ROWS - 1 }
            ];
            const humCount = onlineRole !== 'none' ? Math.max(2, onlineRoster.length) : 1;
            const nBots = onlineRole !== 'none' ? Math.max(3, humCount) : Math.min(5, 2 + st);
            const botCols = ['#ef4444', '#a855f7', '#f97316', '#ec4899', '#06b6d4'];
            for (let i = 0; i < nBots; i++) {
                const sp = botSpawns[i % botSpawns.length];
                grid[sp.r][sp.c] = 0;
                if (sp.c > 0 && grid[sp.r][sp.c - 1] === 2) grid[sp.r][sp.c - 1] = 0;
                if (sp.c < COLS - 1 && grid[sp.r][sp.c + 1] === 2) grid[sp.r][sp.c + 1] = 0;
                if (sp.r > 0 && grid[sp.r - 1][sp.c] === 2) grid[sp.r - 1][sp.c] = 0;
                if (sp.r < ROWS - 1 && grid[sp.r + 1][sp.c] === 2) grid[sp.r + 1][sp.c] = 0;
                const pt = cellCenter(sp.c, sp.r);
                const isHum = onlineRole !== 'none' && i < humCount - 1;
                const slot = isHum ? (i + 1) : 0;
                const rInfo = isHum ? onlineRoster[slot] : null;
                bots.push({
                    x: pt.x, y: pt.y, dir: 0, spd: 86 + st * 8,
                    col: botCols[i % botCols.length], bombCd: rand(3.5, 6.5),
                    canBomb: st >= 2 && i === 0, turnCd: 0, passBombId: -1,
                    humanSlot: slot, alive: true,
                    name: isHum ? String((rInfo && rInfo.name) || ('P' + (slot + 1))).slice(0, 10) : ('Bot ' + (i + 1)),
                    maxBombs: 1, range: 2, spdLvl: 1, shield: 0, invuln: 1.0
                });
            }
            const p0 = cellCenter(0, 0);
            me.x = p0.x; me.y = p0.y; me.invuln = 1.0; me.passBombId = -1; me.alive = true;
            fx.pop(W / 2, 72, onlineRole !== 'none' ? `🌐 ${humCount}P BOMBERMAN ARENA!` : `💣 STAGE ${st} — ${nBots} SMART BOTS!`, '#facc15', 18);
            setElText(ID + '-status', onlineRole !== 'none'
                ? `🌐 ${humCount}P Online Bomberman! Blast crates for upgrades & outlast your friends!`
                : `Stage ${st}: Blast crates for 💣/🔥/⚡ upgrades & trap all ${nBots} bots!`);
        }

        function resetState() {
            score = 0; stage = 1; time = 0; ptrTarget = null; onlineWinSlot = -1; onlineWinName = '';
            fx.clear();
            me = { x: OX + CELL / 2, y: OY + CELL / 2, maxBombs: 1, range: 2, spdLvl: 1, shield: 0, invuln: 0, passBombId: -1, alive: true };
            buildStage(1);
        }

        function getMyBomber() {
            if (onlineRole === 'guest') return bots.find(b => b.humanSlot === onlineSlot) || me;
            return me;
        }

        function updateHud() {
            const mb = getMyBomber();
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', onlineRole !== 'none' ? `🌐 ${onlineRoster.length}P • ${bots.filter(b => b.alive !== false).length + (me && me.alive !== false ? 1 : 0)} Alive` : `Stage ${stage} • Bots ${bots.length}`);
            setElText(ID + '-stat3', `💣${mb ? mb.maxBombs : 1} 🔥${mb ? mb.range : 2} ⚡${mb ? mb.spdLvl : 1}${mb && mb.shield > 0 ? ' 🛡️' : ''}`);
            setElText(ID + '-best', best);
        }

        let nextBombId = 1;
        function placeBomb(owner, c, r, range) {
            for (const b of bombs) if (b.c === c && b.r === r) return false;
            const id = nextBombId++;
            bombs.push({ id, owner, c, r, range, timer: 2.05 });
            owner.passBombId = id;
            playTone(220, 0.08, 'triangle', 0.1);
            return true;
        }

        function playerDropBomb() {
            if (!active || paused) return;
            if (onlineRole === 'guest') { localBombSeq++; return; }
            if (!me || me.alive === false) return;
            const myBombs = bombs.filter(b => b.owner === me).length;
            if (myBombs >= me.maxBombs) return;
            const cell = posToCell(me.x, me.y);
            placeBomb(me, cell.c, cell.r, me.range);
        }

        function detonateBomb(b) {
            const pt = cellCenter(b.c, b.r);
            fx.shake(6);
            fx.ring(pt.x, pt.y, '#fb923c', 42, 0.28, 4);
            playSweep(190, 48, 0.24, 'sawtooth', 0.14);

            const dirs = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
            for (let d = 0; d < dirs.length; d++) {
                const maxSteps = d === 0 ? 1 : b.range;
                for (let step = 1; step <= maxSteps; step++) {
                    const nc = b.c + dirs[d][0] * (d === 0 ? 0 : step);
                    const nr = b.r + dirs[d][1] * (d === 0 ? 0 : step);
                    if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) break;
                    if (grid[nr][nc] === 1) break;
                    flames.push({ c: nc, r: nr, life: 0.45, maxLife: 0.45 });
                    // Chain-detonate other bombs!
                    for (const ob of bombs) {
                        if (ob.id !== b.id && ob.c === nc && ob.r === nr && ob.timer > 0.05) ob.timer = 0.04;
                    }
                    if (grid[nr][nc] === 2) {
                        grid[nr][nc] = 0;
                        score += 25;
                        const cp = cellCenter(nc, nr);
                        fx.burst(cp.x, cp.y, '#d97706', 8, 120, 4, 0.35);
                        if (Math.random() < 0.34) {
                            const pKinds = ['bomb', 'flame', 'speed', 'shield'];
                            powerups.push({ c: nc, r: nr, kind: pKinds[Math.floor(Math.random() * pKinds.length)], bob: Math.random() * 6 });
                        }
                        break;
                    }
                }
            }
        }

        function moveEntityGrid(ent, vx, vy, speed, dt) {
            const cell = posToCell(ent.x, ent.y);
            // Clear passBombId once entity leaves its dropped bomb tile
            if (ent.passBombId > 0) {
                const onIt = bombs.some(b => b.id === ent.passBombId && b.c === cell.c && b.r === cell.r);
                if (!onIt) ent.passBombId = -1;
            }
            const nx = ent.x + vx * speed * dt;
            const ny = ent.y + vy * speed * dt;
            const rad = 16;

            function canStand(px, py) {
                const corners = [
                    [px - rad, py - rad], [px + rad, py - rad],
                    [px - rad, py + rad], [px + rad, py + rad]
                ];
                for (const [cx, cy] of corners) {
                    if (cx < OX + 2 || cx > OX + COLS * CELL - 2 || cy < OY + 2 || cy > OY + ROWS * CELL - 2) return false;
                    const tc = Math.floor((cx - OX) / CELL), tr = Math.floor((cy - OY) / CELL);
                    if (isBlockedForMove(tc, tr, ent.passBombId)) return false;
                }
                return true;
            }

            if (canStand(nx, ent.y)) {
                ent.x = nx;
            } else if (vx !== 0) {
                // Smooth corner nudge vertically!
                const centerY = cellCenter(cell.c, cell.r).y;
                const dy = centerY - ent.y;
                if (Math.abs(dy) > 2 && Math.abs(dy) < 20) ent.y += Math.sign(dy) * speed * 0.85 * dt;
            }
            if (canStand(ent.x, ny)) {
                ent.y = ny;
            } else if (vy !== 0) {
                const centerX = cellCenter(cell.c, cell.r).x;
                const dx = centerX - ent.x;
                if (Math.abs(dx) > 2 && Math.abs(dx) < 20) ent.x += Math.sign(dx) * speed * 0.85 * dt;
            }
        }

        function killPlayer(reason) {
            if (me.invuln > 0 || me.alive === false) return;
            if (me.shield > 0) {
                me.shield = 0; me.invuln = 1.4;
                fx.ring(me.x, me.y, '#38bdf8', 55, 0.35, 4);
                fx.pop(me.x, me.y - 22, '🛡️ SHIELD SAVED!', '#38bdf8', 14);
                playTone(740, 0.12, 'sine', 0.12);
                return;
            }
            if (onlineRole === 'host') {
                me.alive = false;
                fx.burst(me.x, me.y, '#38bdf8', 22, 220, 5, 0.5);
                fx.pop(me.x, me.y - 16, '💥 HOST BLASTED!', '#f87171', 15);
                return;
            }
            active = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            if (score >= 250) safeCoins(Math.min(18, Math.floor(score / 180)), 'Bomberman Blast Bonus!', ID, true);
            safeSfx('gameover');
            setElText(ID + '-status', `💥 ${reason} on Stage ${stage}! Score: ${score}`);
            updateHud();
            draw('💥 BLASTED!', `${reason} • Score: ${score} • Stage ${stage} • Tap or START to play again!`, '#ef4444');
        }

        function start() {
            if (playAgain(ID)) return;
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            resetState();
            setPauseBtn(ID, false);
            updateHud();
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
                draw('⏸️ BOMBERMAN PAUSED', 'Press P or Resume to keep blasting!', '#facc15');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            time += dt;
            fx.step(dt);
            if (onlineRole === 'guest') {
                for (const pu of powerups) pu.bob += dt * 4;
                updateHud();
                return;
            }
            if (me.invuln > 0) me.invuln -= dt;

            // Player Movement
            if (me.alive !== false) {
                let vx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
                let vy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
                if (ptrTarget && vx === 0 && vy === 0) {
                    const dx = ptrTarget.x - me.x, dy = ptrTarget.y - me.y;
                    if (Math.hypot(dx, dy) > 10) {
                        if (Math.abs(dx) > Math.abs(dy)) vx = Math.sign(dx); else vy = Math.sign(dy);
                    } else {
                        ptrTarget = null;
                    }
                }
                const pSpd = 148 + (me.spdLvl - 1) * 26;
                if (vx !== 0 || vy !== 0) {
                    const m = Math.hypot(vx, vy);
                    moveEntityGrid(me, vx / m, vy / m, pSpd, dt);
                }
            }

            // Pick up Power-ups (Host + Online Humans!)
            const pCell = posToCell(me.x, me.y);
            for (let i = powerups.length - 1; i >= 0; i--) {
                const pu = powerups[i];
                pu.bob += dt * 4;
                let taker = null;
                if (me.alive !== false && pu.c === pCell.c && pu.r === pCell.r) taker = me;
                if (!taker && onlineRole === 'host') {
                    for (const hb of bots) {
                        if (hb.humanSlot > 0 && hb.alive !== false) {
                            const hc = posToCell(hb.x, hb.y);
                            if (hc.c === pu.c && hc.r === pu.r) { taker = hb; break; }
                        }
                    }
                }
                if (taker) {
                    const pt = cellCenter(pu.c, pu.r);
                    if (pu.kind === 'bomb') { taker.maxBombs = Math.min(5, taker.maxBombs + 1); fx.pop(pt.x, pt.y - 12, '💣 +1 BOMB!', '#fde047', 14); }
                    else if (pu.kind === 'flame') { taker.range = Math.min(6, taker.range + 1); fx.pop(pt.x, pt.y - 12, '🔥 +FLAME RANGE!', '#fb923c', 14); }
                    else if (pu.kind === 'speed') { taker.spdLvl = Math.min(4, taker.spdLvl + 1); fx.pop(pt.x, pt.y - 12, '⚡ +SPEED!', '#38bdf8', 14); }
                    else { taker.shield = 1; fx.pop(pt.x, pt.y - 12, '🛡️ BLAST SHIELD!', '#4ade80', 14); }
                    if (taker === me) score += 60;
                    playChord([523, 659, 784], 0.16, 'triangle', 0.12);
                    powerups.splice(i, 1);
                }
            }

            // Bombs countdown
            for (let i = bombs.length - 1; i >= 0; i--) {
                bombs[i].timer -= dt;
                if (bombs[i].timer <= 0) {
                    const b = bombs.splice(i, 1)[0];
                    detonateBomb(b);
                }
            }

            // Flames decay & lethal check
            for (let i = flames.length - 1; i >= 0; i--) {
                flames[i].life -= dt;
                if (flames[i].life <= 0) flames.splice(i, 1);
            }
            if (me.alive !== false) {
                for (const fl of flames) {
                    if (fl.c === pCell.c && fl.r === pCell.r) {
                        killPlayer('Caught in bomb flames');
                        if (!active) return;
                        break;
                    }
                }
            }

            // Smart AI Bots + Online Human Bombers!
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (let i = bots.length - 1; i >= 0; i--) {
                const bot = bots[i];
                if (bot.alive === false) continue;
                if (bot.invuln > 0) bot.invuln -= dt;
                const bc = posToCell(bot.x, bot.y);
                // Check if bot/human is hit by flame
                if (flames.some(fl => fl.c === bc.c && fl.r === bc.r)) {
                    if (bot.humanSlot > 0) {
                        if (bot.invuln <= 0) {
                            if (bot.shield > 0) {
                                bot.shield = 0; bot.invuln = 1.4;
                                fx.pop(bot.x, bot.y - 18, '🛡️ SHIELD SAVED!', '#38bdf8', 13);
                            } else {
                                bot.alive = false;
                                fx.burst(bot.x, bot.y, bot.col, 20, 220, 5, 0.5);
                                fx.pop(bot.x, bot.y - 16, `💥 ${bot.name} BLASTED!`, '#fde047', 15);
                                playChord([440, 659], 0.15, 'triangle', 0.12);
                            }
                        }
                        continue;
                    }
                    score += 220;
                    fx.burst(bot.x, bot.y, bot.col, 18, 200, 5, 0.45);
                    fx.pop(bot.x, bot.y - 16, '💥 BOT BLASTED +220!', '#fde047', 15);
                    playChord([440, 659], 0.15, 'triangle', 0.12);
                    bots.splice(i, 1);
                    continue;
                }

                if (bot.humanSlot > 0) {
                    const gi = guestInputs[bot.humanSlot] || { vx: 0, vy: 0 };
                    const hSpd = 148 + ((bot.spdLvl || 1) - 1) * 26;
                    if (gi.vx || gi.vy) {
                        const m = Math.hypot(gi.vx, gi.vy) || 1;
                        moveEntityGrid(bot, gi.vx / m, gi.vy / m, hSpd, dt);
                    }
                    continue;
                }

                // Decide direction at cell centers or when stuck
                bot.turnCd -= dt;
                const ctr = cellCenter(bc.c, bc.r);
                const nearCtr = dist(bot.x, bot.y, ctr.x, ctr.y) < 6;
                const dVec = dirs[bot.dir];
                const nextBlocked = isBlockedForMove(bc.c + dVec[0], bc.r + dVec[1], bot.passBombId);
                const inDanger = isDangerCell(bc.c, bc.r);

                if (nearCtr && (nextBlocked || bot.turnCd <= 0 || inDanger)) {
                    const options = [];
                    for (let d = 0; d < 4; d++) {
                        const nc = bc.c + dirs[d][0], nr = bc.r + dirs[d][1];
                        if (!isBlockedForMove(nc, nr, bot.passBombId)) {
                            const safe = !isDangerCell(nc, nr);
                            options.push({ d, safe, distP: dist(nc, nr, pCell.c, pCell.r) });
                        }
                    }
                    if (options.length > 0) {
                        const safeOpts = options.filter(o => o.safe);
                        const pool = safeOpts.length > 0 ? safeOpts : options;
                        if (Math.random() < 0.55) pool.sort((a, b) => a.distP - b.distP);
                        else pool.sort(() => Math.random() - 0.5);
                        bot.dir = pool[0].d;
                        bot.turnCd = rand(0.45, 1.15);
                    }
                }
                const mv = dirs[bot.dir];
                moveEntityGrid(bot, mv[0], mv[1], bot.spd, dt);

                // Stage 2+ bomber bot drops tactical bomb if safe escape exists
                if (bot.canBomb) {
                    bot.bombCd -= dt;
                    if (bot.bombCd <= 0 && !inDanger) {
                        bot.bombCd = rand(4.5, 7.0);
                        placeBomb(bot, bc.c, bc.r, 2);
                    }
                }

                if (me.alive !== false && dist(bot.x, bot.y, me.x, me.y) < 28) {
                    killPlayer('Tagged by a Cube Bot');
                    if (!active) return;
                }
                if (onlineRole === 'host') {
                    for (const hb of bots) {
                        if (hb.humanSlot > 0 && hb.alive !== false && hb.invuln <= 0 && dist(bot.x, bot.y, hb.x, hb.y) < 28) {
                            if (hb.shield > 0) { hb.shield = 0; hb.invuln = 1.4; }
                            else { hb.alive = false; fx.burst(hb.x, hb.y, hb.col, 18, 200, 5, 0.45); }
                        }
                    }
                }
            }

            if (onlineRole === 'host') {
                const aliveH = [];
                if (me.alive !== false) aliveH.push({ slot: 0, name: (onlineRoster[0] && onlineRoster[0].name) || 'Host' });
                for (const b of bots) if (b.humanSlot > 0 && b.alive !== false) aliveH.push({ slot: b.humanSlot, name: b.name });
                if (aliveH.length <= 1) {
                    active = false; if (raf) cancelAnimationFrame(raf);
                    const win = aliveH[0] || { slot: 0, name: 'Draw' };
                    onlineWinSlot = win.slot; onlineWinName = win.name;
                    const iWon = win.slot === 0 && aliveH.length === 1;
                    if (iWon) { safeCoins(20, '💣 Online Bomberman Win!', ID, false); safeConfetti(28); safeSfx('fanfare'); }
                    else safeSfx('gameover');
                    draw(iWon ? '👑 YOU WON BOMBERMAN!' : `💣 ${win.name} WINS!`, againText(ID), iWon ? '#fde047' : '#f97316');
                    return;
                }
            } else if (bots.length === 0) {
                score += 300 + stage * 120;
                safeCoins(3 + stage, `Cleared Bomberman Stage ${stage}!`, ID, true);
                safeConfetti(22);
                safeSfx('fanfare');
                buildStage(stage + 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            const sh = fx.getShake();
            ctx.save();
            ctx.translate(sh.x, sh.y);

            const own3 = skin3D(), blink3 = !me || me.alive === false || (me.invuln > 0 && Math.floor(me.invuln * 14) % 2 !== 0);
            const real3D = look3D(ID, ctx, { ox: OX, oy: OY, cell: CELL, rows: ROWS, cols: COLS, grid, stage, ups: powerups, bombs, flames, people: [...bots.filter((b) => b.alive !== false).map((b) => ({ x: b.x, y: b.y, size: 30, shield: b.shield > 0, stickers: onlineRole === 'guest' && b.humanSlot === onlineSlot && own3 ? own3.stickers4 : [b.col, '#fde047', b.col, '#ffffff'] })), ...(blink3 ? [] : [{ x: me.x, y: me.y, size: 31, shield: me.shield > 0, stickers: onlineRole !== 'guest' && own3 ? own3.stickers4 : ['#38bdf8', '#facc15', '#22c55e', '#ef4444'] }])] });
            if (!real3D) {
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(-16, -16, W + 32, H + 32);

            // Arena stone border
            ctx.fillStyle = '#1e293b';
            rr(ctx, OX - 10, OY - 10, COLS * CELL + 20, ROWS * CELL + 20, 12); ctx.fill();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.stroke();

            // Grid Floor, Pillars & Crates
            for (let r = 0; r < ROWS; r++) {
                for (let c = 0; c < COLS; c++) {
                    const x = OX + c * CELL, y = OY + r * CELL;
                    ctx.fillStyle = (r + c) % 2 === 0 ? '#14532d' : '#166534';
                    ctx.fillRect(x, y, CELL, CELL);
                    if (grid[r][c] === 1 && global.CubeProps?.fit(ctx, 'tile', x + CELL / 2, y + CELL / 2, CELL - 2, CELL - 2, { colors: ['#8c99ac'] })) continue;
                    if (grid[r][c] === 2 && global.CubeProps?.fit(ctx, 'crate', x + CELL / 2, y + CELL / 2, CELL - 3, CELL - 3)) continue;
                    if (grid[r][c] === 1) {
                        // Indestructible Steel Rubik Pillar
                        ctx.fillStyle = '#475569';
                        rr(ctx, x + 2, y + 2, CELL - 4, CELL - 4, 7); ctx.fill();
                        ctx.fillStyle = '#64748b';
                        ctx.fillRect(x + 6, y + 6, CELL - 12, 8);
                        ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.stroke();
                    } else if (grid[r][c] === 2) {
                        // Destructible Wooden Crate
                        ctx.fillStyle = '#b45309';
                        rr(ctx, x + 3, y + 3, CELL - 6, CELL - 6, 6); ctx.fill();
                        ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.stroke();
                        ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2;
                        ctx.beginPath(); ctx.moveTo(x + 7, y + 7); ctx.lineTo(x + CELL - 7, y + CELL - 7);
                        ctx.moveTo(x + CELL - 7, y + 7); ctx.lineTo(x + 7, y + CELL - 7); ctx.stroke();
                    }
                }
            }

            // Power-ups
            for (const pu of powerups) {
                const pt = cellCenter(pu.c, pu.r);
                const by = Math.sin(pu.bob) * 3;
                const col = pu.kind === 'bomb' ? '#facc15' : pu.kind === 'flame' ? '#f97316' : pu.kind === 'speed' ? '#38bdf8' : '#4ade80';
                ctx.fillStyle = '#0f172a'; ctx.strokeStyle = col; ctx.lineWidth = 2.5;
                rr(ctx, pt.x - 14, pt.y - 14 + by, 28, 28, 7); ctx.fill(); ctx.stroke();
                ctx.fillStyle = col; ctx.font = '900 15px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(pu.kind === 'bomb' ? '💣' : pu.kind === 'flame' ? '🔥' : pu.kind === 'speed' ? '⚡' : '🛡️', pt.x, pt.y + 6 + by);
            }

            // Ticking Cube Bombs
            for (const b of bombs) {
                const pt = cellCenter(b.c, b.r);
                const pulse = 1 + Math.sin(time * (12 + (2 - b.timer) * 10)) * 0.14;
                ctx.save(); ctx.translate(pt.x, pt.y); ctx.scale(pulse, pulse);
if (!(global.CubeProps?.draw(ctx, 'bomb', 0, 0, 44, { colors: [b.timer < 0.6 ? '#8a1414' : '#1b1e27'] }))) {
                ctx.fillStyle = '#020617'; ctx.strokeStyle = b.timer < 0.6 ? '#ef4444' : '#facc15'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(0, 2, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(5, -14, 4.5, 0, Math.PI * 2); ctx.fill();
}
                ctx.restore();
            }

            // Cross-Shaped Neon Flames
            for (const fl of flames) {
                const a = clamp(fl.life / fl.maxLife, 0, 1);
                const x = OX + fl.c * CELL, y = OY + fl.r * CELL;
                ctx.save(); ctx.globalAlpha = a;
                ctx.fillStyle = '#f97316';
                rr(ctx, x + 3, y + 3, CELL - 6, CELL - 6, 8); ctx.fill();
                ctx.fillStyle = '#fef08a';
                rr(ctx, x + 11, y + 11, CELL - 22, CELL - 22, 6); ctx.fill();
                ctx.restore();
            }

            }
            // Smart AI Cube Bots + Online Friends
            for (const bot of bots) {
                if (bot.alive === false) continue;
                const isMe = onlineRole === 'guest' && bot.humanSlot === onlineSlot;
                if (!real3D) drawMiniCubie(ctx, bot.x, bot.y, bot.humanSlot > 0 ? 34 : 32, {
                    useSkin: isMe,
                    body: '#0f172a', stickers: [bot.col, '#fde047', bot.col, '#ffffff'], stroke: isMe ? '#38bdf8' : (bot.humanSlot > 0 ? '#facc15' : bot.col)
                });
                if (!real3D && bot.shield > 0) {
                    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(bot.x, bot.y, 21, 0, Math.PI * 2); ctx.stroke();
                }
                if (bot.humanSlot > 0) {
                    const lbl = isMe ? 'YOU' : ('👥 ' + bot.name);
                    const tw = Math.max(36, lbl.length * 6.5 + 10);
                    ctx.fillStyle = isMe ? '#0284c7' : '#d97706';
                    rr(ctx, bot.x - tw / 2, bot.y - (real3D ? 45 : 32), tw, 13, 6); ctx.fill();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 10px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(lbl, bot.x, bot.y - (real3D ? 35 : 22));
                }
            }

            // Player Bomber Cubie
            if (me && me.alive !== false && (me.invuln <= 0 || Math.floor(me.invuln * 14) % 2 === 0)) {
                if (!real3D) drawMiniCubie(ctx, me.x, me.y, 34, {
                    useSkin: onlineRole !== 'guest',
                    body: '#0f172a', stickers: ['#38bdf8', '#facc15', '#22c55e', '#ef4444'], stroke: '#f8fafc'
                });
                if (!real3D && me.shield > 0) {
                    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.arc(me.x, me.y, 21, 0, Math.PI * 2); ctx.stroke();
                }
                if (onlineRole !== 'none') {
                    const isMe = onlineRole === 'host';
                    const hName = (onlineRoster[0] && onlineRoster[0].name) ? String(onlineRoster[0].name).slice(0, 10) : 'Host';
                    const lbl = isMe ? 'YOU' : ('👥 ' + hName);
                    const tw = Math.max(36, lbl.length * 6.5 + 10);
                    ctx.fillStyle = isMe ? '#0284c7' : '#d97706';
                    rr(ctx, me.x - tw / 2, me.y - (real3D ? 45 : 32), tw, 13, 6); ctx.fill();
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 10px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillText(lbl, me.x, me.y - (real3D ? 35 : 22));
                }
            }

            // Tiny Hint Footer
            ctx.fillStyle = '#94a3b8'; ctx.font = '700 12px Outfit, sans-serif'; ctx.textAlign = 'center';
            if (real3D) { edge3D(real3D, ctx, 'WASD / Arrows / Tap tile to Move • Space or Tap your Cubie to Drop Bomb!', W / 2, 18); ctx.fillStyle = '#ffffff'; }
            ctx.fillText('WASD / Arrows / Tap tile to Move • Space or Tap your Cubie to Drop Bomb!', W / 2, 18);

            fx.draw(ctx);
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
            resetState();
            updateHud();
            draw('💣 CUBE BOMBERMAN!', 'WASD/Arrows/Click to move • Space/Tap Cubie to drop Bombs • Trap all AI Bots!', '#facc15');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const p = getCanvasPoint(canvas, e);
            const mb = getMyBomber();
            if (mb && dist(p.x, p.y, mb.x, mb.y) < 38) {
                playerDropBomb();
            } else {
                ptrTarget = { x: p.x, y: p.y };
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused || e.buttons === 0) return;
            const p = getCanvasPoint(canvas, e);
            ptrTarget = { x: p.x, y: p.y };
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (e.key === ' ' && !active) { start(); return; }
            if (e.key === ' ') { playerDropBomb(); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { keys.l = true; ptrTarget = null; }
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { keys.r = true; ptrTarget = null; }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { keys.u = true; ptrTarget = null; }
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { keys.d = true; ptrTarget = null; }
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
        });

        wireButtons(ID, start, togglePause);
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                allowMultiCount: true,
                allowLocal2P: false,
                soloLabel: '🤖 Solo vs Bots',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role === 'host' ? 'host' : 'guest';
                    onlineSlot = typeof ctxInfo.slot === 'number' ? ctxInfo.slot : (onlineRole === 'host' ? 0 : 1);
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    guestInputs = Object.create(null); hostBombSeq = Object.create(null); localBombSeq = 0;
                    start();
                },
                onStopMatch() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onPeerLeft(s) { if (onlineRole !== 'host') return; const b = bots.find((o) => o.humanSlot === s); if (b) { if (b.alive !== false) b.humanSlot = 0; else bots.splice(bots.indexOf(b), 1); } delete guestInputs[s]; }, // a robot takes the place
                onSolo() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; start(); },
                packHostState() {
                    return {
                        g: grid.map(r => r.join('')).join(''),
                        me: me ? [Math.round(me.x), Math.round(me.y), me.alive !== false ? 1 : 0, me.shield, me.maxBombs, me.range, me.spdLvl] : null,
                        bt: bots.map(b => [Math.round(b.x), Math.round(b.y), b.alive !== false ? 1 : 0, b.humanSlot || 0, b.col, b.name, b.shield || 0, b.maxBombs || 1, b.range || 2, b.spdLvl || 1]),
                        bm: bombs.map(b => [b.c, b.r, Number(b.timer.toFixed(2))]),
                        fl: flames.map(f => [f.c, f.r, Number(f.life.toFixed(2))]),
                        pu: powerups.map(p => [p.c, p.r, p.kind]),
                        over: !active && onlineWinSlot >= 0, win: onlineWinSlot, wn: onlineWinName
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.g === 'string' && st.g.length === ROWS * COLS) {
                        for (let r = 0; r < ROWS; r++) {
                            for (let c = 0; c < COLS; c++) grid[r][c] = Number(st.g[r * COLS + c]) || 0;
                        }
                    }
                    if (Array.isArray(st.me) && me) {
                        me.x = st.me[0]; me.y = st.me[1]; me.alive = st.me[2] !== 0; me.shield = st.me[3];
                        me.maxBombs = st.me[4]; me.range = st.me[5]; me.spdLvl = st.me[6];
                    }
                    if (Array.isArray(st.bt)) {
                        bots = st.bt.map(r => ({ x: r[0], y: r[1], alive: r[2] !== 0, humanSlot: r[3] || 0, col: r[4], name: r[5], shield: r[6] || 0, maxBombs: r[7] || 1, range: r[8] || 2, spdLvl: r[9] || 1, invuln: 0 }));
                    }
                    if (Array.isArray(st.bm)) bombs = st.bm.map((b, i) => ({ id: i + 1, c: b[0], r: b[1], timer: b[2], range: 2 }));
                    if (Array.isArray(st.fl)) flames = st.fl.map(f => ({ c: f[0], r: f[1], life: f[2], maxLife: 0.45 }));
                    if (Array.isArray(st.pu)) powerups = st.pu.map(p => ({ c: p[0], r: p[1], kind: p[2], bob: time * 4 }));
                    updateHud();
                    if (st.over && active) {
                        active = false; if (raf) cancelAnimationFrame(raf);
                        const iWon = st.win === onlineSlot;
                        if (iWon) { safeCoins(20, '💣 Online Bomberman Win!', ID, false); safeConfetti(28); safeSfx('fanfare'); }
                        else safeSfx('gameover');
                        draw(iWon ? '👑 YOU WON BOMBERMAN!' : `💣 ${st.wn || 'HOST'} WINS!`, againText(ID), iWon ? '#fde047' : '#f97316');
                    }
                },
                packGuestInput() {
                    let vx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
                    let vy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
                    const mb = getMyBomber();
                    if (ptrTarget && vx === 0 && vy === 0 && mb) {
                        const dx = ptrTarget.x - mb.x, dy = ptrTarget.y - mb.y;
                        if (Math.hypot(dx, dy) > 10) {
                            if (Math.abs(dx) > Math.abs(dy)) vx = Math.sign(dx); else vy = Math.sign(dy);
                        } else ptrTarget = null;
                    }
                    return { vx, vy, bSeq: localBombSeq };
                },
                applyGuestInput(inp, slot) {
                    if (!inp || onlineRole !== 'host') return;
                    const s = slot || 1;
                    guestInputs[s] = { vx: Number(inp.vx) || 0, vy: Number(inp.vy) || 0 };
                    if (inp.bSeq && inp.bSeq > (hostBombSeq[s] || 0)) {
                        hostBombSeq[s] = inp.bSeq;
                        const hb = bots.find(b => b.humanSlot === s && b.alive !== false);
                        if (hb) {
                            const activeB = bombs.filter(b => b.owner === hb).length;
                            if (activeB < (hb.maxBombs || 1)) {
                                const cell = posToCell(hb.x, hb.y);
                                placeBomb(hb, cell.c, cell.r, hb.range || 2);
                            }
                        }
                    }
                }
            });
        }
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 9: 🛸 SKY SHIELD (`turret`)
    // Defend 5 glowing neon Cube Cities from meteors, split-warheads & UFO bombers!
    // Click/Space fires flak interceptors creating chain-reaction shockwaves!
    // =========================================================================
    (function initTurretGame() {
        const ID = 'turret';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width || 720, H = canvas.height || 480;
        const BEST_KEY = 'cube_' + ID + '_best';
        const GROUND_Y = 432;
        const SILOS = [68, W / 2, W - 68];
        const CITY_XS = [152, 248, 472, 568, 650]; // Wait — let's space 5 cities evenly between the 3 silos!
        const CITIES_X = [148, 250, 360 - 0, 470, 572]; // center silo at 360; wait let's put 3 silos at [60, 360, 660] & 5 cities at [132, 206, 280, 440, 588] or [126, 208, 290, 430, 512, 594]? Let's place 5 cities cleanly: [130, 224, 446, 520, 594] — even cleaner: 3 silos at [54, 360, 666] and 5 cities at [134, 214, 294, 466, 576]!
        const CITY_POS = [132, 218, 444, 526, 602];
        const SILO_POS = [52, 332, 672];

        const stars = Array.from({ length: 65 }, () => ({ x: rand(0, W), y: rand(0, GROUND_Y - 40), s: rand(1, 2.4), p: rand(0, 6) }));

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1, ammo = 28, toSpawn = 0, spawnCd = 0, time = 0;
        let cities = [], missiles = [], threats = [], blasts = [], ufos = [];
        let cross = { x: W / 2, y: 190 };
        let keys = { l: false, r: false, u: false, d: false };
        const fx = makeJuice();

        function startWave(wNum) {
            wave = wNum;
            ammo = 22 + wNum * 5;
            toSpawn = 10 + wNum * 4;
            spawnCd = 0.5;
            // Rebuild 1 destroyed city every 2 waves!
            if (wNum > 1 && wNum % 2 === 1) {
                const deadCity = cities.find(c => !c.alive);
                if (deadCity) {
                    deadCity.alive = true;
                    fx.ring(deadCity.x, GROUND_Y - 12, '#4ade80', 55, 0.45, 4);
                    fx.pop(deadCity.x, GROUND_Y - 42, '🏗️ CITY REBUILT!', '#4ade80', 14);
                }
            }
            fx.pop(W / 2, 86, `🛸 WAVE ${wNum} — DEFEND THE CITIES!`, '#38bdf8', 19);
            setElText(ID + '-status', `Wave ${wNum} • Click/Tap sky or Space to launch Interceptor Flak Rockets!`);
        }

        function resetState() {
            score = 0; wave = 1; time = 0;
            missiles = []; threats = []; blasts = []; ufos = [];
            cities = CITY_POS.map((x, idx) => ({ x, alive: true, col: ['#38bdf8', '#22c55e', '#facc15', '#a855f7', '#f43f5e'][idx] }));
            cross = { x: W / 2, y: 190 };
            fx.clear();
            startWave(1);
        }

        function updateHud() {
            const alive = cities.filter(c => c.alive).length;
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', `Wave ${wave} • Threats ${threats.length + toSpawn + ufos.length}`);
            setElText(ID + '-stat3', `🏙️ ${alive}/5 • 🚀 ${ammo}`);
            setElText(ID + '-best', best);
        }

        function fireInterceptor(tx, ty) {
            if (!active || paused || ammo <= 0) return;
            const cy = clamp(ty, 26, GROUND_Y - 24);
            const cx = clamp(tx, 16, W - 16);
            ammo--;
            // Pick nearest silo
            let sx = SILO_POS[1], bestD = 9999;
            for (const p of SILO_POS) {
                const d = Math.abs(p - cx);
                if (d < bestD) { bestD = d; sx = p; }
            }
            const ang = Math.atan2(cy - (GROUND_Y - 12), cx - sx);
            const spd = 610;
            missiles.push({
                sx, sy: GROUND_Y - 12, x: sx, y: GROUND_Y - 12, tx: cx, ty: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd
            });
            playSweep(320, 740, 0.1, 'triangle', 0.09);
            updateHud();
        }

        function spawnBlast(x, y, maxR, chainDepth, col) {
            blasts.push({ x, y, r: 6, maxR: maxR || 54, life: 0.78, maxLife: 0.78, chain: chainDepth || 0, col: col || '#38bdf8' });
            fx.shake(chainDepth > 0 ? 6 : 3);
            playSweep(240 + (chainDepth || 0) * 60, 62, 0.18, 'sawtooth', 0.11);
        }

        function spawnThreat() {
            const aliveCities = cities.filter(c => c.alive);
            const targetX = aliveCities.length > 0 ? aliveCities[Math.floor(Math.random() * aliveCities.length)].x : rand(80, W - 80);
            const sx = rand(30, W - 30);
            const isMirv = wave >= 2 && Math.random() < 0.25;
            const spd = (56 + wave * 11) * (0.85 + Math.random() * 0.4);
            const ang = Math.atan2(GROUND_Y - (-12), targetX - sx);
            threats.push({
                sx, sy: -12, x: sx, y: -12,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                mirv: isMirv, splitY: rand(135, 225), splitDone: false
            });
            // Occasionally spawn UFO bomber
            if (Math.random() < 0.16 && ufos.length < 2) {
                const fromL = Math.random() < 0.5;
                ufos.push({ x: fromL ? -30 : W + 30, y: rand(56, 150), vx: fromL ? (82 + wave * 8) : -(82 + wave * 8), cd: rand(1.2, 2.4) });
            }
        }

        function start() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            resetState();
            setPauseBtn(ID, false);
            updateHud();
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
                draw('⏸️ SKY SHIELD PAUSED', 'Press P or Resume to protect the Cube Cities!', '#38bdf8');
            } else {
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            time += dt;
            fx.step(dt);

            // Keyboard crosshair
            if (keys.l) cross.x -= 360 * dt;
            if (keys.r) cross.x += 360 * dt;
            if (keys.u) cross.y -= 360 * dt;
            if (keys.d) cross.y += 360 * dt;
            cross.x = clamp(cross.x, 20, W - 20);
            cross.y = clamp(cross.y, 26, GROUND_Y - 26);

            // Spawn incoming wave threats
            if (toSpawn > 0) {
                spawnCd -= dt;
                if (spawnCd <= 0) {
                    spawnThreat();
                    toSpawn--;
                    spawnCd = Math.max(0.32, 1.15 - wave * 0.08);
                }
            }

            // Interceptor Missiles
            for (let i = missiles.length - 1; i >= 0; i--) {
                const m = missiles[i];
                m.x += m.vx * dt; m.y += m.vy * dt;
                if (dist(m.x, m.y, m.tx, m.ty) < 16 || m.y <= m.ty) {
                    spawnBlast(m.tx, m.ty, 56, 0, '#38bdf8');
                    missiles.splice(i, 1);
                }
            }

            // UFO Bombers
            for (let i = ufos.length - 1; i >= 0; i--) {
                const u = ufos[i];
                u.x += u.vx * dt;
                u.cd -= dt;
                if (u.cd <= 0) {
                    u.cd = Math.max(1.2, 2.4 - wave * 0.1);
                    const alive = cities.filter(c => c.alive);
                    const tx = alive.length > 0 ? alive[Math.floor(Math.random() * alive.length)].x : W / 2;
                    const a = Math.atan2(GROUND_Y - u.y, tx - u.x);
                    threats.push({ sx: u.x, sy: u.y, x: u.x, y: u.y, vx: Math.cos(a) * (95 + wave * 8), vy: Math.sin(a) * (95 + wave * 8), mirv: false, splitDone: true });
                }
                if (u.x < -55 || u.x > W + 55) ufos.splice(i, 1);
            }

            // Incoming Threats (Meteors & Split-Warheads)
            for (let i = threats.length - 1; i >= 0; i--) {
                const t = threats[i];
                t.x += t.vx * dt; t.y += t.vy * dt;
                if (t.mirv && !t.splitDone && t.y >= t.splitY) {
                    t.splitDone = true;
                    fx.burst(t.x, t.y, '#ec4899', 8, 100, 3, 0.3);
                    for (const off of [-0.34, 0.34]) {
                        const a = Math.atan2(t.vy, t.vx) + off;
                        const sp = Math.hypot(t.vx, t.vy) * 1.05;
                        threats.push({ sx: t.x, sy: t.y, x: t.x, y: t.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, mirv: false, splitDone: true });
                    }
                }
                if (t.y >= GROUND_Y) {
                    fx.shake(10);
                    fx.burst(t.x, GROUND_Y, '#ef4444', 18, 200, 5, 0.45);
                    fx.ring(t.x, GROUND_Y, '#ef4444', 44, 0.3, 4);
                    playSweep(150, 45, 0.25, 'sawtooth', 0.15);
                    for (const c of cities) {
                        if (c.alive && Math.abs(c.x - t.x) < 38) {
                            c.alive = false;
                            fx.pop(c.x, GROUND_Y - 34, '💥 CITY LOST!', '#ef4444', 15);
                        }
                    }
                    threats.splice(i, 1);
                }
            }

            // Shockwave Blasts -> Chain Reactions!
            for (let i = blasts.length - 1; i >= 0; i--) {
                const b = blasts[i];
                b.life -= dt;
                const p = 1 - Math.max(0, b.life / b.maxLife);
                b.r = p < 0.45 ? 6 + (b.maxR - 6) * (p / 0.45) : b.maxR * (1 - (p - 0.45) / 0.55 * 0.25);

                for (let j = threats.length - 1; j >= 0; j--) {
                    const t = threats[j];
                    if (dist(b.x, b.y, t.x, t.y) <= b.r + 7) {
                        const nextChain = b.chain + 1;
                        const pts = (t.mirv ? 90 : 50) * nextChain;
                        score += pts;
                        fx.burst(t.x, t.y, '#fde047', 10, 170, 3.5, 0.35);
                        if (nextChain >= 2) fx.pop(t.x, t.y - 12, `⚡ ${nextChain}x CHAIN +${pts}!`, '#fde047', 15);
                        spawnBlast(t.x, t.y, 46, nextChain, '#fde047');
                        threats.splice(j, 1);
                    }
                }
                for (let j = ufos.length - 1; j >= 0; j--) {
                    const u = ufos[j];
                    if (dist(b.x, b.y, u.x, u.y) <= b.r + 18) {
                        score += 280; ammo += 5;
                        fx.burst(u.x, u.y, '#4ade80', 20, 220, 4.5, 0.45);
                        fx.pop(u.x, u.y - 16, '🛸 UFO DOWN! +280 +5🚀', '#4ade80', 16);
                        safeCoins(2, 'Shot down UFO Bomber!', ID, true);
                        spawnBlast(u.x, u.y, 64, b.chain + 1, '#4ade80');
                        ufos.splice(j, 1);
                    }
                }
                if (b.life <= 0) blasts.splice(i, 1);
            }

            // Check Loss (All 5 Cities Gone)
            const aliveCount = cities.filter(c => c.alive).length;
            if (aliveCount === 0) {
                active = false;
                if (raf) cancelAnimationFrame(raf);
                best = saveBestScore(BEST_KEY, score, ID + '-best');
                if (score >= 300) safeCoins(Math.min(18, Math.floor(score / 220)), 'Missile Defense Bonus!', ID, true);
                safeSfx('gameover');
                setElText(ID + '-status', `💥 All Cube Cities fallen on Wave ${wave}! Score: ${score}`);
                updateHud();
                draw('💥 CITIES FALLEN!', `Final Score: ${score} • Reached Wave ${wave} • Tap or START to defend again!`, '#ef4444');
                return;
            }

            // Wave Complete Bonus!
            if (toSpawn === 0 && threats.length === 0 && ufos.length === 0 && blasts.length === 0) {
                const waveBonus = aliveCount * 100 + ammo * 15;
                score += waveBonus;
                fx.pop(W / 2, 165, `🏙️ WAVE ${wave} CLEAR! +${waveBonus} BONUS`, '#4ade80', 19);
                safeCoins(2 + Math.floor(aliveCount / 2), `Defended Wave ${wave}!`, ID, true);
                playChord([523, 659, 784, 1046], 0.3, 'triangle', 0.13);
                startWave(wave + 1);
            }

            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            const sh = fx.getShake();
            ctx.save();
            ctx.translate(sh.x, sh.y);

            const real3D = look3D(ID, ctx, { gy: GROUND_Y, cities, silos: SILO_POS, ammo, threats, ufos, rockets: missiles, blasts, cross });
            if (!real3D) {
            // Retro Neon Starry Night Sky
            const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
            sky.addColorStop(0, '#020617');
            sky.addColorStop(0.7, '#0f172a');
            sky.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = sky;
            ctx.fillRect(-16, -16, W + 32, H + 32);

            for (const st of stars) {
                ctx.fillStyle = `rgba(248,250,252,${Math.max(0, 0.4 + 0.5 * Math.sin(time * 2.5 + st.p)).toFixed(3)})`;
                ctx.fillRect(st.x, st.y, st.s, st.s);
            }

            // Neon Horizon Ground
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(W, GROUND_Y); ctx.stroke();

            // 5 Neon Cube Cities
            for (const c of cities) {
                if (!c.alive) {
                    ctx.fillStyle = '#334155';
                    ctx.fillRect(c.x - 24, GROUND_Y - 5, 48, 5);
                    continue;
                }
                ctx.fillStyle = c.col;
                ctx.fillRect(c.x - 24, GROUND_Y - 22, 14, 22);
                ctx.fillRect(c.x - 8, GROUND_Y - 34, 16, 34);
                ctx.fillRect(c.x + 10, GROUND_Y - 26, 14, 26);
                ctx.fillStyle = '#fef08a';
                for (let wy = GROUND_Y - 28; wy < GROUND_Y - 4; wy += 7) {
                    ctx.fillRect(c.x - 4, wy, 3, 4);
                    ctx.fillRect(c.x + 2, wy, 3, 4);
                }
            }

            // 3 Interceptor Silo Turrets
            for (const sx of SILO_POS) {
                ctx.fillStyle = '#475569';
                ctx.beginPath();
                ctx.moveTo(sx - 22, GROUND_Y); ctx.lineTo(sx - 10, GROUND_Y - 18);
                ctx.lineTo(sx + 10, GROUND_Y - 18); ctx.lineTo(sx + 22, GROUND_Y);
                ctx.closePath(); ctx.fill();
                ctx.fillStyle = ammo > 0 ? '#38bdf8' : '#ef4444';
                ctx.beginPath(); ctx.arc(sx, GROUND_Y - 18, 6, 0, Math.PI * 2); ctx.fill();
            }

            // Incoming Threat Trails & Warheads
            for (const t of threats) {
                ctx.strokeStyle = t.mirv ? 'rgba(236, 72, 153, 0.7)' : 'rgba(249, 115, 22, 0.65)';
                ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.moveTo(t.sx, t.sy); ctx.lineTo(t.x, t.y); ctx.stroke();
if (!(global.CubeProps?.draw(ctx, t.mirv ? 'missile' : 'rock', t.x, t.y, t.mirv ? 40 : 24, { angle: t.mirv ? Math.atan2(t.y - t.sy, t.x - t.sx) + Math.PI : time * 2 + t.sx }))) {
                ctx.fillStyle = t.mirv ? '#f472b6' : '#facc15';
                ctx.beginPath(); ctx.arc(t.x, t.y, t.mirv ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
}
            }

            // UFO Bombers
            for (const u of ufos) {
                if (global.CubeProps?.draw(ctx, 'saucer', u.x, u.y, 60, { colors: ['#22c55e'] })) continue;
                ctx.fillStyle = '#22c55e';
                ctx.beginPath(); ctx.ellipse(u.x, u.y, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#bae6fd';
                ctx.beginPath(); ctx.arc(u.x, u.y - 4, 10, Math.PI, 0); ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.fillRect(u.x - 14, u.y - 1, 5, 3); ctx.fillRect(u.x - 2, u.y - 1, 5, 3); ctx.fillRect(u.x + 10, u.y - 1, 5, 3);
            }

            // Player Interceptor Trails & Target X
            for (const m of missiles) {
                ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.moveTo(m.sx, m.sy); ctx.lineTo(m.x, m.y); ctx.stroke();
if (!(global.CubeProps?.draw(ctx, 'missile', m.x, m.y, 30, { angle: Math.atan2(m.y - m.sy, m.x - m.sx) + Math.PI }))) {
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(m.x, m.y, 4, 0, Math.PI * 2); ctx.fill();
}
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(m.tx - 6, m.ty - 6); ctx.lineTo(m.tx + 6, m.ty + 6);
                ctx.moveTo(m.tx + 6, m.ty - 6); ctx.lineTo(m.tx - 6, m.ty + 6); ctx.stroke();
            }

            // Expanding Shockwave Rings
            for (const b of blasts) {
                const a = clamp(b.life / b.maxLife, 0, 1);
                ctx.save();
                ctx.globalAlpha = a * 0.42;
                ctx.fillStyle = b.col;
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha = a;
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }

            // Aiming Crosshair
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(cross.x, cross.y, 12, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cross.x - 18, cross.y); ctx.lineTo(cross.x + 18, cross.y);
            ctx.moveTo(cross.x, cross.y - 18); ctx.lineTo(cross.x, cross.y + 18);
            ctx.stroke();

            }
            fx.draw(ctx);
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
            resetState();
            updateHud();
            draw('🛸 SKY SHIELD!', 'Click/Tap the sky (or Aim + Space) to fire Flak Interceptors • Chain-explode Meteors & UFOs!', '#38bdf8');
        }

        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const p = getCanvasPoint(canvas, e);
            cross.x = clamp(p.x, 16, W - 16);
            cross.y = clamp(p.y, 24, GROUND_Y - 24);
        });
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { start(); return; }
            if (paused) { togglePause(); return; }
            const p = getCanvasPoint(canvas, e);
            cross.x = clamp(p.x, 16, W - 16);
            cross.y = clamp(p.y, 24, GROUND_Y - 24);
            fireInterceptor(cross.x, cross.y);
        });

        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
            if (e.key === ' ' && !active) { start(); return; }
            if (e.key === ' ') { fireInterceptor(cross.x, cross.y); return; }
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = true;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = true;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = true;
        });
        window.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.l = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.r = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.u = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.d = false;
        });

        wireButtons(ID, start, togglePause);
        registerGame(ID, {
            start, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 10: ⚔️ DUNGEON KNIGHT (ROGUELIKE ROOM CRAWLER!)
    // =========================================================================
    (function initBrawlerGame() {
        const ID = 'brawler';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), room = 1, shake = 0;
        let p = { x: W / 2, y: H / 2, hp: 6, maxHp: 6, speed: 245, dmg: 25, reach: 66, slashT: 0, slashCd: 0, angle: 0, inv: 0, dashT: 0 };
        let enemies = [], projs = [], parts = [], pops = [], chest = null;
        const keys = {};
        let ptr = { down: false, x: W / 2, y: H / 2 };

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Rm ' + room);
            setElText(ID + '-stat3', '❤️'.repeat(Math.max(0, Math.min(8, p.hp))));
            setElText(ID + '-best', best);
        }
        function burst(x, y, col, n = 12) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 170;
                parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 2.5 + Math.random() * 4, col, life: 0.45 });
            }
        }
        function spawnRoom(n) {
            enemies = []; projs = []; chest = null;
            const isBoss = n % 3 === 0;
            const cnt = isBoss ? 3 : Math.min(12, 3 + n * 2);
            if (isBoss) {
                enemies.push({ x: W - 140, y: H / 2, hp: 160 + n * 45, maxHp: 160 + n * 45, r: 34, kind: 'boss', cd: 1.4, spd: 72, hit: 0 });
            }
            for (let i = 0; i < cnt; i++) {
                const side = Math.random() < 0.5 ? 1 : -1;
                const ex = Math.max(70, Math.min(W - 70, p.x + side * (160 + Math.random() * 220)));
                const ey = 80 + Math.random() * (H - 160);
                const kinds = ['slime', 'archer', 'skull'];
                const kind = kinds[(i + n) % kinds.length];
                const hp = kind === 'slime' ? 40 + n * 10 : (kind === 'archer' ? 35 + n * 8 : 50 + n * 12);
                enemies.push({ x: ex, y: ey, hp, maxHp: hp, r: kind === 'slime' ? 18 : 16, kind, cd: 1.2 + Math.random(), spd: kind === 'skull' ? 115 : 80, hit: 0 });
            }
            pops.push({ x: W / 2, y: 95, txt: isBoss ? `👑 FLOOR ${n} BOSS ROOM!` : `⚔️ DUNGEON ROOM ${n}`, col: '#fde047', life: 1.4 });
        }
        function doSlash() {
            if (!active || paused || p.slashCd > 0) return;
            p.slashT = 0.22; p.slashCd = 0.28; p.dashT = 0.12;
            playTone(340, 0.09, 'sawtooth', 0.14);
            let hits = 0;
            for (const e of enemies) {
                const dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
                if (d < p.reach + e.r) {
                    const ang = Math.atan2(dy, dx);
                    let diff = Math.abs(ang - p.angle);
                    if (diff > Math.PI) diff = Math.PI * 2 - diff;
                    if (diff < 1.35 || d < 36) {
                        e.hp -= p.dmg; e.hit = 0.16; hits++;
                        e.x += Math.cos(ang) * 26; e.y += Math.sin(ang) * 26;
                        burst(e.x, e.y, '#fde047', 10);
                    }
                }
            }
            if (hits > 0) { shake = Math.max(shake, 0.16); safeSfx('score'); }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; room = 1; shake = 0;
            p = { x: 140, y: H / 2, hp: 6, maxHp: 6, speed: 245, dmg: 25, reach: 66, slashT: 0, slashCd: 0, angle: 0, inv: 0, dashT: 0 };
            parts = []; pops = []; spawnRoom(1);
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
                safeSfx('pause'); draw('⏸️ DUNGEON PAUSED', 'Press P or Resume to keep slashing!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (shake > 0) shake = Math.max(0, shake - dt);
            if (p.slashT > 0) p.slashT = Math.max(0, p.slashT - dt);
            if (p.slashCd > 0) p.slashCd = Math.max(0, p.slashCd - dt);
            if (p.inv > 0) p.inv = Math.max(0, p.inv - dt);
            if (p.dashT > 0) p.dashT = Math.max(0, p.dashT - dt);
            let mx = 0, my = 0;
            if (keys.ArrowLeft || keys.KeyA) mx -= 1;
            if (keys.ArrowRight || keys.KeyD) mx += 1;
            if (keys.ArrowUp || keys.KeyW) my -= 1;
            if (keys.ArrowDown || keys.KeyS) my += 1;
            if (ptr.down && mx === 0 && my === 0) {
                const dx = ptr.x - p.x, dy = ptr.y - p.y, d = Math.hypot(dx, dy);
                if (d > 14) { mx = dx / d; my = dy / d; }
                p.angle = Math.atan2(dy, dx);
            } else if (mx || my) {
                const l = Math.hypot(mx, my); mx /= l; my /= l; p.angle = Math.atan2(my, mx);
            }
            const spd = p.speed * (p.dashT > 0 ? 1.85 : 1);
            p.x = Math.max(46, Math.min(W - 46, p.x + mx * spd * dt));
            p.y = Math.max(48, Math.min(H - 46, p.y + my * spd * dt));

            for (let i = enemies.length - 1; i >= 0; i--) {
                const e = enemies[i];
                if (e.hit > 0) e.hit -= dt;
                if (e.hp <= 0) {
                    const pts = e.kind === 'boss' ? 400 : 60;
                    score += pts;
                    safeCoins(e.kind === 'boss' ? 18 : 3, e.kind === 'boss' ? 'Dungeon Boss Slain!' : 'Dungeon Loot', ID, e.kind !== 'boss');
                    burst(e.x, e.y, e.kind === 'boss' ? '#facc15' : '#4ade80', e.kind === 'boss' ? 28 : 14);
                    pops.push({ x: e.x, y: e.y - 16, txt: '+' + pts, col: '#fde047', life: 0.8 });
                    enemies.splice(i, 1);
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                    updateHud();
                    continue;
                }
                const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
                if (e.kind === 'archer') {
                    if (d > 185) { e.x += (dx / d) * e.spd * dt; e.y += (dy / d) * e.spd * dt; }
                    e.cd -= dt;
                    if (e.cd <= 0) {
                        e.cd = Math.max(1.0, 2.0 - room * 0.06);
                        projs.push({ x: e.x, y: e.y, vx: (dx / d) * 250, vy: (dy / d) * 250, r: 6, col: '#f87171' });
                    }
                } else if (e.kind === 'boss') {
                    e.x += (dx / d) * e.spd * dt; e.y += (dy / d) * e.spd * dt;
                    e.cd -= dt;
                    if (e.cd <= 0) {
                        e.cd = 1.65;
                        for (let k = 0; k < 8; k++) {
                            const a = (k / 8) * Math.PI * 2 + performance.now() * 0.002;
                            projs.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, r: 7, col: '#c084fc' });
                        }
                    }
                } else {
                    e.x += (dx / d) * e.spd * dt; e.y += (dy / d) * e.spd * dt;
                }
                e.x = Math.max(46, Math.min(W - 46, e.x));
                e.y = Math.max(48, Math.min(H - 46, e.y));
                if (d < e.r + 18 && p.inv <= 0) {
                    p.hp--; p.inv = 1.1; shake = 0.28; safeSfx('bonk'); updateHud();
                    if (p.hp <= 0) {
                        active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                        safeSfx('gameover'); draw('⚔️ FALLEN IN ROOM ' + room, `Score: ${score} • Best: ${best} • Tap to Retry!`, '#f87171');
                        return;
                    }
                }
            }
            for (let i = projs.length - 1; i >= 0; i--) {
                const b = projs[i]; b.x += b.vx * dt; b.y += b.vy * dt;
                if (b.x < 30 || b.x > W - 30 || b.y < 30 || b.y > H - 30) { projs.splice(i, 1); continue; }
                if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + 16 && p.inv <= 0) {
                    projs.splice(i, 1); p.hp--; p.inv = 1.0; shake = 0.25; safeSfx('bonk'); updateHud();
                    if (p.hp <= 0) {
                        active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                        safeSfx('gameover'); draw('⚔️ FALLEN IN ROOM ' + room, `Score: ${score} • Best: ${best} • Tap to Retry!`, '#f87171');
                        return;
                    }
                }
            }
            if (enemies.length === 0 && !chest) {
                const perks = [
                    { txt: '+12 SWORD DMG!', fn: () => { p.dmg += 12; } },
                    { txt: '+14 BLADE REACH!', fn: () => { p.reach = Math.min(120, p.reach + 14); } },
                    { txt: '+2 HEARTS!', fn: () => { p.maxHp = Math.min(8, p.maxHp + 1); p.hp = Math.min(p.maxHp, p.hp + 2); } }
                ];
                chest = { x: W / 2, y: H / 2, perk: perks[room % perks.length] };
                safeSfx('fanfare');
            }
            if (chest && Math.hypot(p.x - chest.x, p.y - chest.y) < 36) {
                chest.perk.fn();
                pops.push({ x: chest.x, y: chest.y - 22, txt: '🎁 ' + chest.perk.txt, col: '#4ade80', life: 1.4 });
                burst(chest.x, chest.y, '#fde047', 24);
                safeCoins(8, 'Dungeon Chest!', ID);
                room++; spawnRoom(room); updateHud();
            }
            for (let i = parts.length - 1; i >= 0; i--) {
                const pt = parts[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
                if (pt.life <= 0) parts.splice(i, 1);
            }
            for (let i = pops.length - 1; i >= 0; i--) {
                pops[i].y -= 28 * dt; pops[i].life -= dt;
                if (pops[i].life <= 0) pops.splice(i, 1);
            }
        }
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.90, fit: [14, 14, W - 14, H - 14, 4, 74] }) : null;
        const place = (e) => { const q = getCanvasPoint(canvas, e); return S ? S.ground(q) : q; };
        // Every room has its own stone: grey castle, green cave, red lava hall, blue ice hall
        const HALLS = [['#6b7280', '#5b6270', '#7b8392', '#434956'], ['#5f7a5c', '#526b50', '#6f8c6a', '#3a4d39'], ['#80564e', '#704a43', '#93665c', '#4f302b'], ['#6f8fb0', '#6180a0', '#82a3c4', '#40597a']];
        function dungeon(k) {
            const c = HALLS[k], r = S.dice(31 + k); S.sky('#05070d', '#141a28');
            S.face(S.flat(-80, -40, W + 80, H + 80, -0.5), c[3]);
            for (let y = 28; y < H - 28; y += 42.4) for (let x = 28; x < W - 28; x += 47.4) { const f = S.lit(c[Math.floor(r() * 3)], 0.84 + r() * 0.2); S.face(S.flat(x + 1, y + 1, x + 46.4, y + 41.4, 0.2), f); }
            S.specks(30, 30, W - 30, H - 30, 260, ['rgba(0,0,0,0.20)', 'rgba(255,255,255,0.08)'], 5, 3 + k);
            const bricks = (at, len, high) => { for (let z = 0, i = 0; z < high; z += 17, i++) for (let u = i % 2 ? -22 : 0; u < len; u += 44) { const a = Math.max(0, u + 0.8), b = Math.min(len, u + 43.2), f = S.lit(c[Math.floor(r() * 3)], 0.74 + r() * 0.2 + z / high * 0.12); if (b > a) S.face([at(a, z + 0.8), at(b, z + 0.8), at(b, z + 16.2), at(a, z + 16.2)], f); } };
            S.face([[20, 28, 0], [W - 20, 28, 0], [W - 20, 28, 102], [20, 28, 102]], '#1b1f29'); bricks((u, z) => [28 + u, 28, z], W - 56, 102); S.face(S.flat(14, 4, W - 14, 28, 102), S.lit(c[2], 1.06));
            for (const s of [0, 1]) { const x = s ? W - 28 : 28; S.face([[x, 28, 0], [x, H - 20, 0], [x, H - 20, 42], [x, 28, 102]], '#1b1f29'); for (let i = 0; i < 9; i++) { const y0 = 28 + i * 48, y1 = Math.min(H - 20, y0 + 47), z = (y) => 102 - (y - 28) / (H - 48) * 60; S.face([[x, y0, 0], [x, y1, 0], [x, y1, z(y1)], [x, y0, z(y0)]], S.lit(c[i % 3], 0.70)); } }
            // the big gate and two round pillars
            const X = W / 2, g = [[X - 40, 29, 0], [X + 40, 29, 0], [X + 40, 29, 56]]; for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI; g.push([X + Math.cos(t) * 40, 29, 56 + Math.sin(t) * 28]); } S.face(g, '#4a2c14', '#c9a24a', 3); for (let i = -2; i < 3; i++) S.face([[X + i * 15 - 1, 30, 2], [X + i * 15 + 1, 30, 2], [X + i * 15 + 1, 30, 74 - i * i * 5], [X + i * 15 - 1, 30, 74 - i * i * 5]], '#24140a'); for (const z of [18, 48]) S.face([[X - 39, 30.5, z], [X + 39, 30.5, z], [X + 39, 30.5, z + 5], [X - 39, 30.5, z + 5]], '#8c98a8');
            for (const x of [150, W - 150]) { S.box(x, 34, 0, 17, 9, 5, c[2]); S.pipe(x, 34, 10, 11, 11, 78, c[2], 14); S.box(x, 34, 88, 17, 9, 6, c[2]); }
            for (const x of [230, W - 230]) { S.face([[x - 17, 30, 92], [x + 17, 30, 92], [x + 17, 30, 40], [x, 30, 28], [x - 17, 30, 40]], ['#1d4ed8', '#15803d', '#b91c1c', '#7c3aed'][k], '#facc15', 1.5); }
        }
        function foe(e, i) {
            const hot = e.hit > 0, face = Math.atan2(p.y - e.y, p.x - e.x);
            if (e.kind === 'slime') { // a jelly cube that hops
                const j = Math.abs(Math.sin(S.clock * 5 + i * 1.3)), h = e.r * (0.72 + j * 0.24), w = e.r * (1.08 - j * 0.14), z = j * 7, col = hot ? '#ffffff' : ['#34d058', '#38bdf8', '#e879f9'][i % 3];
                S.add(e.x, e.y, -60, () => S.shadow(e.x, e.y, 0.5, e.r, 0.34), true);
                S.add(e.x, e.y, 14, () => { S.box(e.x, e.y, z + 4, w * 0.5, w * 0.5, h * 0.5, S.lit(col, 0.7)); ctx.globalAlpha = 0.74; S.box(e.x, e.y, z, w, w, h, col, (n, br, q) => { if (n === 0) { ctx.globalAlpha = 1; for (const [u, v, a, b, c] of [[0.16, 0.50, 0.40, 0.82, '#ffffff'], [0.60, 0.50, 0.84, 0.82, '#ffffff'], [0.25, 0.54, 0.38, 0.74, '#0f172a'], [0.62, 0.54, 0.75, 0.74, '#0f172a'], [0.32, 0.20, 0.68, 0.32, '#0f172a']]) S.face(S.patch(q, u, v, a, b), c); ctx.globalAlpha = 0.74; } else if (n === 4) S.face(S.patch(q, 0.12, 0.6, 0.5, 0.88), 'rgba(255,255,255,0.5)'); }, face); ctx.globalAlpha = 1; });
                return;
            }
            const boss = e.kind === 'boss', bow = e.kind === 'archer'; S.person(boss
                ? { x: e.x, y: e.y, size: e.r / 15, wide: 1.25, deep: 1.4, shirt: hot ? '#ffffff' : '#6b21a8', armor: '#3b3f4d', pants: '#312e44', skin: '#8f6bb8', plainHead: hot ? '#ffffff' : '#a855f7', headBase: '#3b0764', hat: 'horns', hold: 'sword', pose: 'swing', swing: Math.sin(S.clock * 3), mad: true, face }
                : { x: e.x, y: e.y, size: 1.3, wide: 0.9, look: i + 1, shirt: hot ? '#ffffff' : bow ? '#3f6b3a' : '#c9ccd3', pants: bow ? '#4a3420' : '#a8acb6', skin: bow ? '#e8c39a' : '#eceff4', plainHead: hot ? '#ffffff' : bow ? '#c98f5a' : '#f1f3f7', headBase: bow ? '#4a2f1a' : '#9aa0ad', hat: bow ? 'hood' : 'helmet', hatCol: bow ? '#2f5a2b' : '#7a8494', hold: bow ? 'bow' : 'sword', pose: bow ? 'punch' : 'swing', swing: Math.sin(S.clock * 7 + i), mad: true, badge: false, face }, e);
        }
        function draw(ot, os, oc) {
            if (!S) { if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#facc15'); return; }
            S.begin(); if (shake > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
            const k = Math.floor((room - 1) / 3) % 4; S.still('hall' + k, () => dungeon(k));
            // fire in the wall lamps, with warm light on the wall
            for (const x of [90, 300, W - 300, W - 90]) S.add(x, 34, 60, () => { const q = S.spot(x, 34, 70), f = Math.sin(S.clock * 13 + x) * 1.6; if (q) { const g = ctx.createRadialGradient(q.x, q.y, 2, q.x, q.y, 74); if (g && g.addColorStop) { g.addColorStop(0, 'rgba(255,190,80,0.55)'); g.addColorStop(1, 'rgba(255,140,40,0)'); } ctx.fillStyle = g; ctx.fillRect(q.x - 74, q.y - 74, 148, 148); } S.box(x, 34, 44, 2.6, 2.6, 8, '#6b4526'); S.ball(x + f * 0.4, 34, 66, 6.4, '#f97316', 1.4); S.ball(x + f, 34, 66, 4, '#fde047', 1.5); }, true);
            if (chest) S.add(chest.x, chest.y, 12, () => { const { x, y } = chest, b = Math.sin(S.clock * 4) * 2; S.band(x, y, 0.8, 26, 34 + b, 'rgba(253,224,71,0.55)'); S.box(x, y, 0, 24, 15, 9, '#8a5226', (n, br, q) => { S.face(S.patch(q, 0, 0.80, 1, 1), S.lit('#facc15', br)); if (n < 4) { S.face(S.patch(q, 0.06, 0, 0.16, 1), S.lit('#facc15', br)); S.face(S.patch(q, 0.84, 0, 0.94, 1), S.lit('#facc15', br)); } }); S.box(x, y, 18, 24, 15, 5, '#a3652f', (n, br, q) => { if (n < 4) S.face(S.patch(q, 0, 0, 1, 0.24), S.lit('#facc15', br)); }); S.box(x, y + 16, 13, 4, 1.4, 4.5, '#fde047'); });
            enemies.forEach(foe);
            for (const b of projs) { const a = Math.atan2(b.vy, b.vx), z = 26; S.add(b.x, b.y, -60, () => S.shadow(b.x, b.y, 0.5, 6, 0.28), true); S.add(b.x, b.y, z, () => { if (b.r > 6) { ctx.globalAlpha = 0.35; S.ball(b.x, b.y, z, b.r * 2, b.col); ctx.globalAlpha = 1; S.ball(b.x, b.y, z, b.r, '#f3e8ff'); } else { S.box(b.x, b.y, z, 11, 0.9, 0.9, '#8a5a30', null, a); S.box(b.x + Math.cos(a) * 12, b.y + Math.sin(a) * 12, z - 1, 3, 2, 1.8, '#dbe4f0', null, a); S.box(b.x - Math.cos(a) * 10, b.y - Math.sin(a) * 10, z - 1.5, 3, 2.6, 2, '#ef4444', null, a); } }); }
            if (!(p.inv > 0 && Math.floor(p.inv * 16) % 2 === 0)) S.person({ x: p.x, y: p.y, me: true, size: 1.4, shirt: '#1d4ed8', armor: '#cbd5e1', pants: '#334155', hat: 'helmet', hatCol: '#cbd5e1', hold: 'sword', off: 'shield', shieldCol: '#1d4ed8', pose: p.slashT > 0 ? 'swing' : 'hold', swing: 1 - p.slashT / 0.11, lean: p.slashT > 0 ? 0.25 : 0.04, face: p.angle }, canvas);
            if (p.slashT > 0) S.add(p.x + Math.cos(p.angle) * 20, p.y + Math.sin(p.angle) * 20, 30, () => { const t = p.slashT / 0.22, l = []; for (let i = 0; i < 12; i++) { const a = p.angle - 1.1 + 2.2 * i / 12, b = a + 2.3 / 12, w = 15 * Math.sin((i + 0.5) / 12 * Math.PI), q = (r, g) => [p.x + Math.cos(g) * r, p.y + Math.sin(g) * r, 26]; l.push([q(p.reach - w, a), q(p.reach, a), q(p.reach, b), q(p.reach - w, b)]); } S.many(l, `rgba(255,244,170,${0.85 * t})`); });
            for (const pt of parts) S.add(pt.x, pt.y, 16, () => { const z = 10 + Math.max(0, pt.life) * 40; S.box(pt.x, pt.y, z, pt.r * 0.7, pt.r * 0.7, pt.r * 0.7, pt.col, null, pt.life * 9); });
            S.end();
            ctx.save(); for (const e of enemies) { const q = S.spot(e.x, e.y, e.kind === 'boss' ? 142 : e.kind === 'slime' ? 44 : 84); if (!q) continue; const w = e.r * 2; ctx.fillStyle = 'rgba(8,12,24,0.8)'; ctx.fillRect(q.x - w / 2, q.y, w, 5); ctx.fillStyle = e.kind === 'boss' ? '#c084fc' : '#4ade80'; ctx.fillRect(q.x - w / 2 + 0.8, q.y + 0.8, (w - 1.6) * Math.max(0, e.hp / e.maxHp), 3.4); }
            if (chest) S.words('🎁 OPEN CHEST!', chest.x, chest.y, 44, 15, '#ffffff'); for (const pp of pops) S.words(pp.txt, pp.x, Math.max(60, pp.y), 78, 18, pp.col); ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#facc15');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            const pt = place(e); ptr.down = true; ptr.x = pt.x; ptr.y = pt.y;
            p.angle = Math.atan2(pt.y - p.y, pt.x - p.x); doSlash();
        });
        canvas.addEventListener('pointermove', (e) => { if (!ptr.down) return; const pt = place(e); ptr.x = pt.x; ptr.y = pt.y; });
        window.addEventListener('pointerup', () => { ptr.down = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            keys[e.code] = true;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space') { e.preventDefault(); if (!active) startGame(); else doSlash(); }
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
        function renderIdle() { draw('⚔️ DUNGEON KNIGHT', 'Slash slimes, grab Chest Perks & beat Floor Bosses!', '#facc15'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 11: 🛡️ COLOSSEUM ARENA (PARRY & LUNGE GLADIATOR COMBAT!)
    // =========================================================================
    (function initGladiatorGame() {
        const ID = 'gladiator';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, hype = 0, shake = 0;
        let p = { x: W / 2, y: H / 2, hp: 5, parryT: 0, parryCd: 0, lungeT: 0, lungeCd: 0, ang: 0, inv: 0 };
        let foes = [], parts = [], pops = [];
        const keys = {};
        let ptr = { down: false, x: W / 2, y: H / 2 };

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Rd ' + round);
            setElText(ID + '-stat3', '❤️'.repeat(Math.max(0, p.hp)));
            setElText(ID + '-best', best);
        }
        function spawnRound(r) {
            foes = [];
            const cnt = Math.min(7, 2 + r);
            for (let i = 0; i < cnt; i++) {
                const a = (i / cnt) * Math.PI * 2;
                const isLion = i === 0 && r >= 2;
                foes.push({
                    x: W / 2 + Math.cos(a) * 200, y: H / 2 + Math.sin(a) * 145,
                    hp: isLion ? 90 + r * 20 : 50 + r * 12, maxHp: isLion ? 90 + r * 20 : 50 + r * 12,
                    r: isLion ? 24 : 18, lion: isLion, state: 'stalk', t: 0.9 + Math.random() * 1.1, vx: 0, vy: 0, stun: 0
                });
            }
            pops.push({ x: W / 2, y: 80, txt: `🛡️ COLOSSEUM ROUND ${r}!`, col: '#fde047', life: 1.4 });
        }
        function doParry() {
            if (!active || paused || p.parryCd > 0) return;
            p.parryT = 0.42; p.parryCd = 0.75; playTone(520, 0.12, 'triangle', 0.14);
        }
        function doLunge() {
            if (!active || paused || p.lungeCd > 0) return;
            p.lungeT = 0.18; p.lungeCd = 0.34; playTone(260, 0.1, 'sawtooth', 0.14);
            for (const f of foes) {
                const d = Math.hypot(f.x - p.x, f.y - p.y);
                if (d < 78 + f.r) {
                    const dmg = f.stun > 0 ? 60 : 25;
                    f.hp -= dmg;
                    const a = Math.atan2(f.y - p.y, f.x - p.x);
                    f.x += Math.cos(a) * 28; f.y += Math.sin(a) * 28;
                    if (f.stun > 0) pops.push({ x: f.x, y: f.y - 24, txt: '💥 CRIT -60!', col: '#fde047', life: 0.8 });
                    safeSfx('score'); shake = 0.15;
                }
            }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; round = 1; hype = 0; shake = 0;
            p = { x: W / 2, y: H / 2, hp: 5, parryT: 0, parryCd: 0, lungeT: 0, lungeCd: 0, ang: 0, inv: 0 };
            parts = []; pops = []; spawnRound(1);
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
                safeSfx('pause'); draw('⏸️ COLOSSEUM PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (shake > 0) shake = Math.max(0, shake - dt);
            if (p.parryT > 0) p.parryT -= dt;
            if (p.parryCd > 0) p.parryCd -= dt;
            if (p.lungeT > 0) p.lungeT -= dt;
            if (p.lungeCd > 0) p.lungeCd -= dt;
            if (p.inv > 0) p.inv -= dt;
            let mx = 0, my = 0;
            if (keys.ArrowLeft || keys.KeyA) mx -= 1;
            if (keys.ArrowRight || keys.KeyD) mx += 1;
            if (keys.ArrowUp || keys.KeyW) my -= 1;
            if (keys.ArrowDown || keys.KeyS) my += 1;
            if (ptr.down && !mx && !my) {
                const dx = ptr.x - p.x, dy = ptr.y - p.y, d = Math.hypot(dx, dy);
                if (d > 14) { mx = dx / d; my = dy / d; p.ang = Math.atan2(dy, dx); }
            } else if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; p.ang = Math.atan2(my, mx); }
            const sp = p.lungeT > 0 ? 420 : 230;
            p.x += mx * sp * dt; p.y += my * sp * dt;
            // Clamp to Colosseum oval
            const ox = (p.x - W / 2) / 295, oy = (p.y - H / 2) / 185, od = Math.hypot(ox, oy);
            if (od > 1) { p.x = W / 2 + (ox / od) * 295; p.y = H / 2 + (oy / od) * 185; }

            for (let i = foes.length - 1; i >= 0; i--) {
                const f = foes[i];
                if (f.hp <= 0) {
                    const pts = f.lion ? 220 : 90;
                    score += pts; hype += 25;
                    safeCoins(f.lion ? 10 : 4, 'Colosseum Victory!', ID, !f.lion);
                    pops.push({ x: f.x, y: f.y - 16, txt: '+' + pts, col: '#fde047', life: 0.9 });
                    foes.splice(i, 1);
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                    updateHud(); continue;
                }
                if (f.stun > 0) { f.stun -= dt; continue; }
                const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1;
                f.t -= dt;
                if (f.state === 'stalk') {
                    f.x += (dx / d) * (f.lion ? 95 : 75) * dt; f.y += (dy / d) * (f.lion ? 95 : 75) * dt;
                    if (f.t <= 0) { f.state = 'telegraph'; f.t = 0.55; f.vx = (dx / d) * 340; f.vy = (dy / d) * 340; }
                } else if (f.state === 'telegraph') {
                    if (f.t <= 0) { f.state = 'charge'; f.t = 0.45; }
                } else if (f.state === 'charge') {
                    f.x += f.vx * dt; f.y += f.vy * dt;
                    if (f.t <= 0) { f.state = 'stalk'; f.t = 1.2 + Math.random(); }
                }
                const fx = (f.x - W / 2) / 295, fy = (f.y - H / 2) / 185, fd = Math.hypot(fx, fy);
                if (fd > 1) { f.x = W / 2 + (fx / fd) * 295; f.y = H / 2 + (fy / fd) * 185; }
                if (Math.hypot(p.x - f.x, p.y - f.y) < f.r + 19) {
                    if (p.parryT > 0) {
                        f.stun = 2.0; f.state = 'stalk'; f.t = 1.5; score += 75; hype += 30; shake = 0.2;
                        playTone(760, 0.14, 'triangle', 0.18);
                        pops.push({ x: f.x, y: f.y - 26, txt: '🛡️ PERFECT PARRY!!', col: '#38bdf8', life: 1.0 });
                        updateHud();
                    } else if (p.inv <= 0) {
                        p.hp--; p.inv = 1.1; shake = 0.28; safeSfx('bonk'); updateHud();
                        if (p.hp <= 0) {
                            active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                            safeSfx('gameover'); draw('🛡️ DEFEATED IN ROUND ' + round, `Score: ${score} • Best: ${best} • Tap to Retry!`, '#f87171');
                            return;
                        }
                    }
                }
            }
            if (hype >= 100) { hype = 0; p.hp = Math.min(5, p.hp + 1); safeCoins(8, 'Crowd Laurel!', ID); pops.push({ x: W / 2, y: 120, txt: '🌿 CROWD LAUREL +1 ❤️ +8 💰!', col: '#4ade80', life: 1.3 }); updateHud(); }
            if (foes.length === 0) { round++; score += 150; safeCoins(10, 'Colosseum Round Clear!', ID); spawnRound(round); updateHud(); }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 26 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.80, fit: [W / 2 - 326, H / 2 - 212, W / 2 + 326, H / 2 + 212, 4, 96] }) : null;
        // The Colosseum: sand, a stone wall, stands full of cube people, arches and red flags
        function colosseum() {
            const X = W / 2, Y = H / 2, q = (a, r, z) => [X + Math.cos(a) * (322 + r), Y + Math.sin(a) * (207 + r), z], T = Math.PI * 2; S.sky('#3f8fe0', '#ffe2b0', H * 0.4);
            S.face(S.flat(-500, -500, W + 500, H + 400, -1), '#c79a5c');
            const ring = (r0, z0, r1, z1, col, dark, from = Math.PI * 0.93, to = Math.PI * 2.07, n = 44) => { const l = []; for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; l.push([Math.sin((a + b) / 2), [q(a, r0, z0), q(b, r0, z0), q(b, r1, z1), q(a, r1, z1)], i]); } l.sort((g, h) => g[0] - h[0]).forEach((e) => { const f = S.lit(e[2] % 2 ? col : dark, 0.9 + 0.12 * Math.cos(e[2] * 0.3)); S.face(e[1], f, f); }); };
            ring(170, 118, 170, 205, '#e2c08c', '#d8b480'); for (let i = 0; i < 27; i++) { const a = Math.PI * (1.0 + (i + 0.5) / 27), w = 0.030, p = [q(a - w, 169, 126), q(a + w, 169, 126), q(a + w, 169, 168)]; for (let k = 0; k <= 6; k++) { const t = k / 6 * Math.PI; p.push(q(a + w * Math.cos(t), 169, 168 + Math.sin(t) * 15)); } S.face(p, '#6b4a2c'); }
            for (let k = 4; k >= 0; k--) { ring(20 + k * 30, 40 + k * 17, 50 + k * 30, 40 + k * 17, '#d9b985', '#cfae7a'); ring(20 + k * 30, 23 + k * 17, 20 + k * 30, 40 + k * 17, '#b8935e', '#ac8854'); const l = [], n = 40 + k * 5; for (let i = 0; i < n; i++) { const a = Math.PI * (0.98 + 1.04 * (i + 0.5) / n), c = q(a, 36 + k * 30, 40 + k * 17); l.push({ x: c[0], y: c[1], z: c[2], s: 0.86 }); } S.crowd(l, 11 + k); }
            ring(0, 0, 0, 44, '#c9a36c', '#bd965f'); ring(-2, 40, 22, 44, '#f0d6a6', '#e8cc98');
            for (let i = 0; i < 9; i++) { const a = Math.PI * (1.04 + 0.92 * i / 8), w = 0.024, c = i % 2 ? '#b91c1c' : '#1d4ed8'; S.face([q(a - w, -1, 39), q(a + w, -1, 39), q(a + w, -1, 15), q(a, -1, 7), q(a - w, -1, 15)], c, '#facc15', 1.2); }
            S.face(S.disc(X, Y, 0, 322, 64, 207), '#e8c27e'); S.band(X, Y, 0.2, 296, 322, 'rgba(120,70,24,0.30)', 0.643); S.specks(X - 320, Y - 205, X + 320, Y + 205, 900, ['rgba(130,80,26,0.18)', 'rgba(255,240,200,0.28)', 'rgba(90,50,16,0.13)'], 5, 9, (x, y) => ((x - X) / 312) ** 2 + ((y - Y) / 198) ** 2 < 1);
            for (let i = 0; i < 60; i++) { const a = Math.PI * (0.03 + 0.94 * i / 59), c = q(a, 6, 0); S.box(c[0], c[1], 0, 9, 6, 5, i % 2 ? '#d8b480' : '#c9a36c', null, a + Math.PI / 2); }
        }
        // A lion on four legs that turns to where it goes
        function lion(f) {
            const want = Math.atan2(p.y - f.y, p.x - f.x); if (f.turn === undefined) f.turn = want; let t = want - f.turn; while (t > Math.PI) t -= Math.PI * 2; while (t < -Math.PI) t += Math.PI * 2; f.turn += t * 0.15;
            const c = Math.cos(f.turn), s = Math.sin(f.turn), k = f.r / 20, run = f.state === 'charge' ? 22 : 9, at = (fw, r) => [f.x + (c * fw - s * r) * k, f.y + (s * fw + c * r) * k], fur = f.stun > 0 ? '#8fb7d8' : '#d9963f', parts = [];
            const put = (fw, r, z, a, b, h, col, deco) => { const q = at(fw, r); parts.push([S.see(q[0], q[1], (z + h) * k)[2], () => S.box(q[0], q[1], z * k, a * k, b * k, h * k, col, deco, f.turn)]); }, st = f.stun > 0 ? 0 : Math.sin(S.clock * run);
            S.add(f.x, f.y, -60, () => S.shadow(f.x, f.y, 0, 27 * k, 0.34), true);
            S.add(f.x, f.y, 20, () => {
                for (const [fw, r, m] of [[13, 7, 1], [13, -7, -1], [-13, 7, -1], [-13, -7, 1]]) { put(fw + st * m * 4, r, 0, 3.6, 3.4, 7, fur); put(fw + st * m * 4 + 2, r, 0, 4.4, 3.8, 2, '#f0c98a'); }
                put(0, 0, 13, 19, 8.5, 8, fur); put(-22, 0, 20, 5, 1.6, 1.6, fur); put(-28, Math.sin(S.clock * 5) * 4, 22, 3, 3, 3, '#7c3a10');
                put(18, 0, 14, 5, 14, 14, '#8a3f10'); put(22, 0, 16, 4, 12, 11.5, '#a85418');
                put(29, 0, 20, 6.5, 8, 7.5, fur, (n, br, q) => { if (n) return; for (const [u, v, w, h, col] of [[0.14, 0.56, 0.36, 0.84, '#fff7d0'], [0.64, 0.56, 0.86, 0.84, '#fff7d0'], [0.22, 0.60, 0.34, 0.78, '#111'], [0.66, 0.60, 0.78, 0.78, '#111']]) S.face(S.patch(q, u, v, w, h), col); });
                put(37, 0, 20, 3.4, 5, 3.6, '#f3d6a2', (n, br, q) => { if (n) return; S.face(S.patch(q, 0.3, 0.62, 0.7, 1), '#3b1a10'); S.face(S.patch(q, 0.1, 0.1, 0.9, 0.34), '#7f1d1d'); S.many([S.patch(q, 0.18, 0.2, 0.3, 0.36), S.patch(q, 0.7, 0.2, 0.82, 0.36)], '#ffffff'); }); for (const r of [-7, 7]) put(26, r, 35, 1.6, 2.6, 2.4, '#8a3f10');
                parts.sort((a, b) => b[0] - a[0]).forEach((q) => q[1]());
            });
        }
        function draw(ot, os, oc) {
            if (!S) { if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f59e0b'); return; }
            S.begin(); if (shake > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
            S.still('colosseum', colosseum);
            foes.forEach((f, i) => {
                if (f.state === 'telegraph' && !(f.stun > 0)) S.add(f.x, f.y, -40, () => { const l = Math.hypot(f.vx, f.vy) || 1, ux = f.vx / l, uy = f.vy / l, far = 150, w = f.r; S.face([[f.x - uy * w, f.y + ux * w, 0.8], [f.x - uy * w + ux * far, f.y + ux * w + uy * far, 0.8], [f.x + ux * (far + 30), f.y + uy * (far + 30), 0.8], [f.x + uy * w + ux * far, f.y - ux * w + uy * far, 0.8], [f.x + uy * w, f.y - ux * w, 0.8]], `rgba(239,68,68,${0.28 + 0.2 * Math.sin(S.clock * 22)})`); }, true);
                if (f.lion) lion(f); else S.person({ x: f.x, y: f.y, look: i + 1, size: f.r / 13.5, shirt: '#7f1d1d', armor: '#94a3b8', pants: '#5b3416', hat: 'helmet', hatCol: '#a3aebd', hold: 'spear', off: 'shield', shieldCol: '#b91c1c', pose: f.state === 'stalk' ? 'hold' : 'punch', lean: f.state === 'charge' ? 0.4 : 0.08, mad: true, hurt: f.stun > 0, hp: f.hp / f.maxHp, face: Math.atan2(p.y - f.y, p.x - f.x) }, f);
                if (f.stun > 0) S.add(f.x, f.y, 80, () => { for (let k = 0; k < 4; k++) { const a = S.clock * 5 + k * 1.57; S.ball(f.x + Math.cos(a) * 15, f.y + Math.sin(a) * 15, 70, 3.4, '#fde047'); } });
            });
            if (!(p.inv > 0 && Math.floor(p.inv * 16) % 2 === 0)) S.person({ x: p.x, y: p.y, me: true, size: 1.35, shirt: '#1d4ed8', armor: '#facc15', pants: '#5b3416', hat: 'helmet', hatCol: '#facc15', hold: 'sword', off: 'shield', shieldCol: '#1d4ed8', pose: p.parryT > 0 ? 'guard' : p.lungeT > 0 ? 'punch' : 'hold', lean: p.lungeT > 0 ? 0.4 : 0.06, face: p.ang }, canvas);
            if (p.parryT > 0) S.add(p.x, p.y, 40, () => { S.band(p.x, p.y, 1, 30, 35, 'rgba(125,211,252,0.9)'); const x = p.x + Math.cos(p.ang) * 22, y = p.y + Math.sin(p.ang) * 22; for (let k = 0; k < 5; k++) S.ball(x + Math.sin(k * 9 + S.clock * 30) * 9, y + Math.cos(k * 5) * 9, 26 + k * 5, 3, '#bfe9ff'); });
            if (p.lungeT > 0) S.add(p.x, p.y, 30, () => { S.band(p.x, p.y, 18, 52, 62, 'rgba(255,255,255,0.55)'); });
            S.end();
            ctx.save(); foes.forEach((f) => { if (f.stun > 0) S.words('⭐ STUNNED!', f.x, f.y, 88, 14, '#fde047'); }); for (const pp of pops) S.words(pp.txt, pp.x, Math.max(60, pp.y), 78, 17, pp.col);
            // the crowd's mood: at 100 % it throws a laurel
            ctx.fillStyle = 'rgba(20,10,4,0.7)'; ctx.beginPath(); ctx.roundRect(14, H - 34, 168, 20, 10); ctx.fill(); ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.roundRect(17, H - 31, Math.max(8, 162 * Math.min(1, hype / 100)), 14, 7); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🌿 CROWD', 98, H - 20);
            ctx.fillStyle = p.parryCd > 0 ? 'rgba(30,41,59,0.8)' : 'rgba(2,132,199,0.95)'; ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(W - 142, H - 54, 130, 40, 12); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.font = '900 13px Outfit, sans-serif'; ctx.fillText('🛡️ PARRY [Shift]', W - 77, H - 29); ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#f59e0b');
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
            if (e.button === 2 || (pt.x > W - 146 && pt.y > H - 60)) { doParry(); return; }
            const at = S ? S.ground(pt) : pt; ptr.down = true; ptr.x = at.x; ptr.y = at.y; doLunge();
        });
        canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        canvas.addEventListener('pointermove', (e) => { if (!ptr.down) return; const q = getCanvasPoint(canvas, e), pt = S ? S.ground(q) : q; ptr.x = pt.x; ptr.y = pt.y; });
        window.addEventListener('pointerup', () => { ptr.down = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            keys[e.code] = true;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space') { e.preventDefault(); if (!active) startGame(); else doLunge(); }
            if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { e.preventDefault(); doParry(); }
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
        function renderIdle() { draw('🛡️ COLOSSEUM ARENA', 'Parry charges to STUN enemies, then Lunge for Crits!', '#f59e0b'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();

    // =========================================================================
    // GAME 12: 👽 UFO ABDUCTION (PLAY AS THE FLYING SAUCER!)
    // =========================================================================
    (function initAlienGame() {
        const ID = 'alien';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), beamed = 0, hull = 5, inv = 0;
        let ufo = { x: W / 2, y: 120, vx: 0, beam: false };
        let targets = [], jets = [], missiles = [], pops = [], spawnT = 0, jetT = 2.5;
        const keys = {};
        let ptr = { down: false, x: W / 2, y: 120 };

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', beamed);
            setElText(ID + '-stat3', '🛸'.repeat(Math.max(0, hull)));
            setElText(ID + '-best', best);
        }
        function spawnTarget() {
            const types = [
                { icon: '🐄', pts: 40, coins: 2, w: 28, col: '#f8fafc' },
                { icon: '🚗', pts: 65, coins: 3, w: 34, col: '#ef4444' },
                { icon: '🧊', pts: 120, coins: 6, w: 30, col: '#fde047' }
            ];
            const t = types[Math.random() < 0.18 ? 2 : (Math.random() < 0.5 ? 1 : 0)];
            const dir = Math.random() < 0.5 ? 1 : -1;
            targets.push(Object.assign({}, t, { x: dir > 0 ? -30 : W + 30, y: H - 46, vx: dir * (45 + Math.random() * 55), lifted: false }));
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; beamed = 0; hull = 5; inv = 0;
            ufo = { x: W / 2, y: 120, vx: 0, beam: false };
            targets = []; jets = []; missiles = []; pops = []; spawnT = 0.2; jetT = 2.5;
            for (let i = 0; i < 4; i++) spawnTarget();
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
                safeSfx('pause'); draw('⏸️ UFO PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (inv > 0) inv -= dt;
            let mx = 0, my = 0;
            if (keys.ArrowLeft || keys.KeyA) mx -= 1;
            if (keys.ArrowRight || keys.KeyD) mx += 1;
            if (keys.ArrowUp || keys.KeyW) my -= 1;
            if (keys.ArrowDown || keys.KeyS) my += 1;
            if (ptr.down) {
                ufo.x += (ptr.x - ufo.x) * Math.min(1, dt * 8);
                ufo.y += (Math.min(280, Math.max(60, ptr.y)) - ufo.y) * Math.min(1, dt * 8);
            } else {
                ufo.x += mx * 320 * dt;
                ufo.y += my * 220 * dt;
            }
            ufo.x = Math.max(48, Math.min(W - 48, ufo.x));
            ufo.y = Math.max(58, Math.min(270, ufo.y));
            ufo.beam = !!(ptr.down || keys.Space);

            spawnT -= dt;
            if (spawnT <= 0 && targets.length < 8) { spawnTarget(); spawnT = 1.1; }
            jetT -= dt;
            if (jetT <= 0) {
                const dir = Math.random() < 0.5 ? 1 : -1;
                jets.push({ x: dir > 0 ? -40 : W + 40, y: 70 + Math.random() * 190, vx: dir * (220 + Math.min(160, beamed * 4)), shot: false });
                jetT = Math.max(1.2, 2.9 - beamed * 0.04);
            }
            for (let i = targets.length - 1; i >= 0; i--) {
                const t = targets[i];
                const inBeam = ufo.beam && Math.abs(t.x - ufo.x) < 58 && t.y > ufo.y;
                if (inBeam) {
                    t.x += (ufo.x - t.x) * dt * 4;
                    t.y -= 185 * dt;
                    if (t.y <= ufo.y + 24) {
                        score += t.pts; beamed++;
                        safeCoins(t.coins, 'UFO Abduction!', ID);
                        playTone(580, 0.12, 'sine', 0.14);
                        pops.push({ x: ufo.x, y: ufo.y - 24, txt: `${t.icon} +${t.pts}!`, col: '#4ade80', life: 0.9 });
                        targets.splice(i, 1);
                        if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                        updateHud(); continue;
                    }
                } else {
                    t.x += t.vx * dt;
                    if (t.y < H - 46) t.y = Math.min(H - 46, t.y + 260 * dt);
                    if (t.x < -60 || t.x > W + 60) targets.splice(i, 1);
                }
            }
            for (let i = jets.length - 1; i >= 0; i--) {
                const j = jets[i]; j.x += j.vx * dt;
                if (!j.shot && Math.abs(j.x - ufo.x) < 260) {
                    j.shot = true;
                    const a = Math.atan2(ufo.y - j.y, ufo.x - j.x);
                    missiles.push({ x: j.x, y: j.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240 });
                }
                if (j.x < -80 || j.x > W + 80) jets.splice(i, 1);
            }
            for (let i = missiles.length - 1; i >= 0; i--) {
                const m = missiles[i]; m.x += m.vx * dt; m.y += m.vy * dt;
                if (m.x < -20 || m.x > W + 20 || m.y < -20 || m.y > H + 20) { missiles.splice(i, 1); continue; }
                if (Math.hypot(m.x - ufo.x, m.y - ufo.y) < 28 && inv <= 0) {
                    missiles.splice(i, 1); hull--; inv = 1.2; safeSfx('bonk'); updateHud();
                    if (hull <= 0) {
                        active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                        safeSfx('gameover'); draw('👽 SAUCER DOWN!', `Beamed: ${beamed} • Score: ${score} • Tap to Retry!`, '#f87171');
                        return;
                    }
                }
            }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 28 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            const real3D = look3D(ID, ctx, { ufo, targets, jets, rockets: missiles, blink: inv > 0 && Math.floor(inv * 16) % 2 === 0, live: active && !paused });
            if (!real3D) {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#020617'); g.addColorStop(0.75, '#0f172a'); g.addColorStop(1, '#14532d');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#166534'; ctx.fillRect(0, H - 38, W, 38);
            if (ufo.beam) {
                const bg = ctx.createLinearGradient(ufo.x, ufo.y, ufo.x, H - 20);
                bg.addColorStop(0, 'rgba(74, 222, 128, 0.55)'); bg.addColorStop(1, 'rgba(74, 222, 128, 0.08)');
                ctx.fillStyle = bg;
                ctx.beginPath(); ctx.moveTo(ufo.x - 16, ufo.y + 12); ctx.lineTo(ufo.x + 16, ufo.y + 12);
                ctx.lineTo(ufo.x + 74, H - 20); ctx.lineTo(ufo.x - 74, H - 20); ctx.closePath(); ctx.fill();
            }
            ctx.font = '26px sans-serif'; ctx.textAlign = 'center';
            for (const t of targets) {
                const pic = t.icon === '🐄' ? 'cow' : (t.icon === '🚗' || t.icon === '🚙') ? 'carside' : t.icon === '🤖' ? 'robot' : '';
                if (pic && global.CubeProps?.draw(ctx, pic, t.x, t.y, pic === 'cow' ? 44 : 52, { flip: t.vx < 0, colors: ['#e5322d', '#ffd23a'] })) continue;
                ctx.fillText(t.icon, t.x, t.y + 8);
            }
            for (const j of jets) {
                if (global.CubeProps?.draw(ctx, 'fighter', j.x, j.y, 54, { colors: ['#9fb0c6', '#ef4444'], angle: j.vx > 0 ? Math.PI / 2 : -Math.PI / 2, sx: 0.7 })) continue;
                ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.roundRect(j.x - 20, j.y - 7, 40, 14, 5); ctx.fill();
                ctx.fillStyle = '#ef4444'; ctx.fillRect(j.vx > 0 ? j.x + 12 : j.x - 18, j.y - 4, 6, 8);
            }
            for (const m of missiles) { if (global.CubeProps?.draw(ctx, 'missile', m.x, m.y, 36, { angle: Math.atan2(m.vy, m.vx) + Math.PI })) continue; ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(m.x, m.y, 6, 0, Math.PI * 2); ctx.fill(); }
            if (!(inv > 0 && Math.floor(inv * 16) % 2 === 0)) {
if (!(global.CubeProps?.draw(ctx, 'saucer', ufo.x, ufo.y, 96, { colors: ['#38bdf8'] }))) {
                ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ufo.x, ufo.y - 6, 18, Math.PI, 0); ctx.fill();
                ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.ellipse(ufo.x, ufo.y + 4, 34, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
}
            }
            }
            ctx.font = '900 15px Outfit, sans-serif';
            for (const pp of pops) { edge3D(real3D, ctx, pp.txt, pp.x, pp.y); ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#4ade80');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) { startGame(); return; } ptr.down = true; const pt = getCanvasPoint(canvas, e); ptr.x = pt.x; ptr.y = pt.y; });
        canvas.addEventListener('pointermove', (e) => { const pt = getCanvasPoint(canvas, e); ptr.x = pt.x; ptr.y = pt.y; });
        window.addEventListener('pointerup', () => { ptr.down = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            keys[e.code] = true;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space' && !active) { e.preventDefault(); startGame(); }
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault();
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
        function renderIdle() { draw('👽 UFO ABDUCTION', 'Hold Click / Space to Tractor-Beam cows, cars & gold cubes!', '#4ade80'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        if (isPanelActive(ID)) renderIdle();
    })();
})(typeof window !== 'undefined' ? window : globalThis);
