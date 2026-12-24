// =========================================================================
// 🎮 AGENT COLE'S CUBE ARCADE — EXTRA GAMES PACK E (PHYSICS, CHAOS & HITS!)
// 1. Smash Fest Cannon (smashfest)  2. Cube Smash Arena (brawl)
// 3. Cube Survivors (vampire)       4. Cube Slingshot (angry)
// 5. Cube Jetpack Joyride (jetpack) 6. Cube Fruit Slicer (fruit)
// 7. Cube 8-Ball Pool (billiards)   8. Cube Bumper Boats (sub)
// 9. Hill Climb Cube (climb)       10. Laser Mirror Quest (laser)
// 11. Cube Sumo Ring (sumo)        12. Web Swing Hero (whip)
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
            osc.frequency.setValueAtTime(Math.max(40, freq), ac.currentTime);
            g.gain.setValueAtTime(gain, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            osc.connect(g); g.connect(ac.destination);
            osc.start(); osc.stop(ac.currentTime + dur);
        } catch (_) {}
    }

    function playSweep(f1, f2, dur = 0.18, type = 'sine', gain = 0.14) {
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

    function playNoise(dur = 0.16, gain = 0.16, cutoff = 1200) {
        try {
            const ac = typeof global.getAudioContext === 'function' ? global.getAudioContext() : null;
            if (!ac) return;
            const len = Math.max(1, Math.floor(ac.sampleRate * dur));
            const buf = ac.createBuffer(1, len, ac.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
            const src = ac.createBufferSource();
            src.buffer = buf;
            const flt = ac.createBiquadFilter();
            flt.type = 'lowpass';
            flt.frequency.setValueAtTime(cutoff, ac.currentTime);
            const g = ac.createGain();
            g.gain.setValueAtTime(gain, ac.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            src.connect(flt); flt.connect(g); g.connect(ac.destination);
            src.start();
        } catch (_) {}
    }

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
    function rand(a, b) { return a + Math.random() * (b - a); }

    function rrect(ctx, x, y, w, h, r) {
        if (typeof ctx.roundRect === 'function') {
            ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return;
        }
        const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
    }

    function wireButtons(id, startFn, pauseFn) {
        const sb = document.getElementById('btn-' + id + '-start');
        if (sb && !sb.getAttribute('onclick') && !sb.dataset.packEWired) {
            sb.dataset.packEWired = '1';
            sb.addEventListener('click', startFn);
        }
        const pb = document.getElementById('btn-' + id + '-pause');
        if (pb && !pb.getAttribute('onclick') && !pb.dataset.packEWired) {
            pb.dataset.packEWired = '1';
            pb.addEventListener('click', pauseFn);
        }
    }

    // =========================================================================
    // GAME 1: 💥 SMASH FEST CANNON (FLAGSHIP CARNIVAL PHYSICS DESTRUCTION!)
    // =========================================================================
    (function initSmashfestGame() {
        const ID = 'smashfest';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_' + ID + '_best';
        const CANNON_X = 108, CANNON_Y = 390;
        const FLOOR_Y = 432;
        const GRAV = 560;
        const MIN_SPEED = 360, MAX_SPEED = 860;

        const AMMO_META = [
            { key: 'iron', label: '1: IRON', icon: '⚫', color: '#94a3b8', ring: '#e2e8f0', r: 13, dmg: 1.5, mass: 2.2 },
            { key: 'split', label: '2: SPLIT-3', icon: '💠', color: '#22d3ee', ring: '#cffafe', r: 12, dmg: 1.1, mass: 1.5 },
            { key: 'tnt', label: '3: BOMB', icon: '💣', color: '#ef4444', ring: '#fde047', r: 14, dmg: 2.0, mass: 2.0 }
        ];

        const AMMO_BTNS = [
            { x: 14, y: 54, w: 94, h: 36, idx: 0 },
            { x: 114, y: 54, w: 102, h: 36, idx: 1 },
            { x: 222, y: 54, w: 98, h: 36, idx: 2 }
        ];

        const STAGE_THEMES = [
            { name: '🎪 Festival Fair', sky1: '#1e1b4b', sky2: '#4c1d95', sky3: '#c026d3', glow: '#f472b6', lights: ['#fde047', '#fb7185', '#38bdf8', '#4ade80'] },
            { name: '🏺 Glass Pyramid', sky1: '#172554', sky2: '#1e40af', sky3: '#f97316', glow: '#fb923c', lights: ['#fef08a', '#67e8f9', '#f9a8d4', '#a3e635'] },
            { name: '🗼 Twin Towers', sky1: '#0f172a', sky2: '#1e3a8a', sky3: '#0ea5e9', glow: '#38bdf8', lights: ['#fde047', '#22d3ee', '#f43f5e', '#c084fc'] },
            { name: '🪅 Fiesta Piñatas', sky1: '#3b0764', sky2: '#86198f', sky3: '#ec4899', glow: '#facc15', lights: ['#facc15', '#4ade80', '#fb7185', '#38bdf8'] },
            { name: '🧨 TNT Chain Reactor', sky1: '#1c1917', sky2: '#7f1d1d', sky3: '#ea580c', glow: '#ef4444', lights: ['#fde047', '#fb923c', '#f87171', '#fef08a'] },
            { name: '🌃 Neon Midway', sky1: '#020617', sky2: '#0f172a', sky3: '#312e81', glow: '#22d3ee', lights: ['#22d3ee', '#e879f9', '#4ade80', '#fde047'] },
            { name: '🏰 Mega Castle Fortress', sky1: '#0c0a09', sky2: '#1e1b4b', sky3: '#6d28d9', glow: '#c084fc', lights: ['#facc15', '#38bdf8', '#f43f5e', '#a855f7'] }
        ];

        function makeBlock(x, y, w, h, mat, extra) {
            const hpMap = { glass: 1, wood: 2.3, stone: 5.0, tnt: 1, pinata: 1 };
            const b = Object.assign({
                x, y, w, h, mat,
                hp: hpMap[mat] || 2,
                maxHp: hpMap[mat] || 2,
                vx: 0, vy: 0, rot: 0, vrot: 0,
                alive: true, hitFlash: 0,
                jarColor: ['#22d3ee', '#4ade80', '#f472b6', '#facc15', '#a78bfa'][Math.floor(Math.random() * 5)],
                ropeX: x + w / 2, ropeY: 66, ropeLen: 110, swingPhase: Math.random() * Math.PI * 2, detached: false
            }, extra || {});
            return b;
        }

        function buildStage(stageNum) {
            const idx = (stageNum - 1) % 7;
            const loop = Math.floor((stageNum - 1) / 7);
            const blocks = [];
            let stock = [4, 2, 1];
            const F = FLOOR_Y;

            if (idx === 0) {
                // Stage 1: Festival Fair
                stock = [4, 2, 1];
                blocks.push(makeBlock(365, F - 54, 46, 54, 'wood'));
                blocks.push(makeBlock(465, F - 54, 46, 54, 'wood'));
                blocks.push(makeBlock(565, F - 54, 46, 54, 'wood'));
                blocks.push(makeBlock(355, F - 72, 266, 18, 'wood'));
                blocks.push(makeBlock(418, F - 44, 38, 44, 'tnt'));
                blocks.push(makeBlock(518, F - 42, 34, 42, 'glass'));
                blocks.push(makeBlock(376, F - 114, 34, 42, 'glass'));
                blocks.push(makeBlock(472, F - 114, 34, 42, 'glass'));
                blocks.push(makeBlock(568, F - 114, 34, 42, 'glass'));
                blocks.push(makeBlock(424, F - 126, 130, 16, 'wood'));
                blocks.push(makeBlock(472, F - 170, 34, 44, 'glass'));
            } else if (idx === 1) {
                // Stage 2: Glass Pyramid
                stock = [3, 3, 1];
                const base = 365;
                blocks.push(makeBlock(base - 18, F - 44, 38, 44, 'tnt'));
                blocks.push(makeBlock(base + 224, F - 44, 38, 44, 'tnt'));
                for (let i = 0; i < 4; i++) {
                    blocks.push(makeBlock(base + 28 + i * 48, F - 44, 36, 44, 'glass'));
                }
                blocks.push(makeBlock(base + 20, F - 62, 206, 18, 'wood'));
                for (let i = 0; i < 3; i++) {
                    blocks.push(makeBlock(base + 52 + i * 48, F - 106, 36, 44, 'glass'));
                }
                blocks.push(makeBlock(base + 48, F - 124, 150, 18, 'wood'));
                blocks.push(makeBlock(base + 76, F - 168, 36, 44, 'glass'));
                blocks.push(makeBlock(base + 126, F - 168, 36, 44, 'glass'));
                blocks.push(makeBlock(base + 102, F - 216, 36, 44, 'glass'));
            } else if (idx === 2) {
                // Stage 3: Twin Towers
                stock = [3, 2, 2];
                // Left tower
                blocks.push(makeBlock(360, F - 76, 26, 76, 'stone'));
                blocks.push(makeBlock(432, F - 76, 26, 76, 'stone'));
                blocks.push(makeBlock(354, F - 94, 110, 18, 'wood'));
                blocks.push(makeBlock(391, F - 44, 36, 44, 'glass'));
                blocks.push(makeBlock(364, F - 154, 24, 60, 'wood'));
                blocks.push(makeBlock(430, F - 154, 24, 60, 'wood'));
                blocks.push(makeBlock(358, F - 172, 102, 18, 'wood'));
                blocks.push(makeBlock(391, F - 138, 36, 44, 'glass'));
                blocks.push(makeBlock(391, F - 216, 36, 44, 'glass'));
                // Right tower
                blocks.push(makeBlock(548, F - 76, 26, 76, 'stone'));
                blocks.push(makeBlock(620, F - 76, 26, 76, 'stone'));
                blocks.push(makeBlock(542, F - 94, 110, 18, 'wood'));
                blocks.push(makeBlock(579, F - 44, 36, 44, 'glass'));
                blocks.push(makeBlock(552, F - 154, 24, 60, 'wood'));
                blocks.push(makeBlock(618, F - 154, 24, 60, 'wood'));
                blocks.push(makeBlock(546, F - 172, 102, 18, 'wood'));
                blocks.push(makeBlock(579, F - 138, 36, 44, 'glass'));
                blocks.push(makeBlock(579, F - 216, 36, 44, 'glass'));
                // Bridge + TNT + Pinata
                blocks.push(makeBlock(456, F - 172, 94, 18, 'wood'));
                blocks.push(makeBlock(484, F - 216, 38, 44, 'tnt'));
                blocks.push(makeBlock(482, 148, 42, 42, 'pinata', { ropeX: 503, ropeY: 64, ropeLen: 88 }));
            } else if (idx === 3) {
                // Stage 4: Hanging Pinatas
                stock = [2, 4, 1];
                blocks.push(makeBlock(358, 160, 44, 44, 'pinata', { ropeX: 380, ropeY: 64, ropeLen: 98 }));
                blocks.push(makeBlock(478, 142, 44, 44, 'pinata', { ropeX: 500, ropeY: 64, ropeLen: 80 }));
                blocks.push(makeBlock(598, 166, 44, 44, 'pinata', { ropeX: 620, ropeY: 64, ropeLen: 104 }));
                // Pedestals below
                for (let i = 0; i < 3; i++) {
                    const px = 362 + i * 116;
                    blocks.push(makeBlock(px, F - 64, 44, 64, 'wood'));
                    blocks.push(makeBlock(px + 4, F - 108, 36, 44, 'glass'));
                }
                blocks.push(makeBlock(424, F - 44, 38, 44, 'tnt'));
                blocks.push(makeBlock(540, F - 44, 38, 44, 'tnt'));
            } else if (idx === 4) {
                // Stage 5: TNT Chain Reactor
                stock = [3, 2, 2];
                for (let i = 0; i < 4; i++) {
                    const bx = 342 + i * 84;
                    blocks.push(makeBlock(bx, F - 44, 38, 44, 'tnt'));
                    blocks.push(makeBlock(bx + 42, F - 44, 34, 44, 'glass'));
                    blocks.push(makeBlock(bx - 4, F - 62, 82, 18, 'wood'));
                    blocks.push(makeBlock(bx + 18, F - 106, 36, 44, 'glass'));
                }
                blocks.push(makeBlock(380, F - 124, 224, 18, 'stone'));
                blocks.push(makeBlock(472, F - 168, 38, 44, 'tnt'));
                blocks.push(makeBlock(420, F - 168, 36, 44, 'glass'));
                blocks.push(makeBlock(524, F - 168, 36, 44, 'glass'));
                blocks.push(makeBlock(470, 140, 44, 44, 'pinata', { ropeX: 492, ropeY: 64, ropeLen: 76 }));
            } else if (idx === 5) {
                // Stage 6: After-Dark Neon Midway
                stock = [3, 3, 2];
                blocks.push(makeBlock(350, F - 96, 26, 96, 'stone'));
                blocks.push(makeBlock(350, F - 114, 126, 18, 'stone'));
                blocks.push(makeBlock(396, F - 44, 36, 44, 'glass'));
                blocks.push(makeBlock(436, F - 44, 38, 44, 'tnt'));
                blocks.push(makeBlock(394, F - 158, 36, 44, 'glass'));

                blocks.push(makeBlock(500, F - 64, 24, 64, 'wood'));
                blocks.push(makeBlock(634, F - 64, 24, 64, 'wood'));
                blocks.push(makeBlock(494, F - 82, 168, 18, 'wood'));
                blocks.push(makeBlock(536, F - 44, 36, 44, 'glass'));
                blocks.push(makeBlock(582, F - 44, 36, 44, 'glass'));
                blocks.push(makeBlock(556, F - 126, 38, 44, 'tnt'));
                blocks.push(makeBlock(510, F - 126, 36, 44, 'glass'));
                blocks.push(makeBlock(604, F - 126, 36, 44, 'glass'));
                blocks.push(makeBlock(430, 146, 44, 44, 'pinata', { ropeX: 452, ropeY: 64, ropeLen: 84 }));
                blocks.push(makeBlock(560, 152, 44, 44, 'pinata', { ropeX: 582, ropeY: 64, ropeLen: 90 }));
            } else {
                // Stage 7: Mega Castle Fortress
                stock = [3, 3, 3];
                // Outer stone walls
                blocks.push(makeBlock(342, F - 110, 28, 110, 'stone'));
                blocks.push(makeBlock(634, F - 110, 28, 110, 'stone'));
                blocks.push(makeBlock(338, F - 128, 328, 18, 'stone'));
                // Vault inside
                blocks.push(makeBlock(386, F - 44, 36, 44, 'glass'));
                blocks.push(makeBlock(432, F - 44, 38, 44, 'tnt'));
                blocks.push(makeBlock(482, F - 44, 36, 44, 'glass'));
                blocks.push(makeBlock(530, F - 44, 38, 44, 'tnt'));
                blocks.push(makeBlock(578, F - 44, 36, 44, 'glass'));
                // Upper keep
                blocks.push(makeBlock(386, F - 196, 24, 68, 'wood'));
                blocks.push(makeBlock(592, F - 196, 24, 68, 'wood'));
                blocks.push(makeBlock(380, F - 214, 242, 18, 'wood'));
                blocks.push(makeBlock(430, F - 172, 36, 44, 'glass'));
                blocks.push(makeBlock(482, F - 172, 38, 44, 'tnt'));
                blocks.push(makeBlock(534, F - 172, 36, 44, 'glass'));
                blocks.push(makeBlock(482, F - 258, 36, 44, 'glass'));
                blocks.push(makeBlock(396, 126, 42, 42, 'pinata', { ropeX: 417, ropeY: 60, ropeLen: 68 }));
                blocks.push(makeBlock(566, 126, 42, 42, 'pinata', { ropeX: 587, ropeY: 60, ropeLen: 68 }));
            }

            if (loop > 0) {
                for (const b of blocks) {
                    if (b.mat === 'wood' || b.mat === 'stone') {
                        b.hp += loop * 0.8;
                        b.maxHp = b.hp;
                    }
                }
                stock[0] = Math.max(2, stock[0] + 1);
            }
            return { blocks, stock, theme: STAGE_THEMES[idx] };
        }

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), stage = 1;
        let blocks = [], balls = [], particles = [], shockwaves = [], popups = [], smoke = [];
        let stock = [4, 2, 1], selAmmo = 0;
        let aimAngle = -0.58, aimPower = 0.72, aiming = false;
        let recoil = 0, shakeT = 0, shakeMag = 0, hitstop = 0, slowMoT = 0;
        let timeT = 0, stageClearT = 0, settleT = 0, chainCount = 0;
        let theme = STAGE_THEMES[0];
        let keys = {};

        function totalAmmo() { return stock[0] + stock[1] + stock[2]; }
        function targetsLeft() { return blocks.filter(b => b.alive && (b.mat === 'glass' || b.mat === 'pinata')).length; }

        function pickNextAvailableAmmo() {
            if (stock[selAmmo] > 0) return;
            for (let i = 0; i < 3; i++) {
                if (stock[i] > 0) { selAmmo = i; return; }
            }
        }

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Stg ' + stage);
            setElText(ID + '-stat3', '💣 ' + totalAmmo());
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function addPopup(x, y, text, color = '#fde047', size = 16) {
            popups.push({ x, y, text, color, size, life: 1.05, vy: -46 });
        }

        function spawnParticles(x, y, count, colors, opts = {}) {
            for (let i = 0; i < count; i++) {
                const ang = rand(0, Math.PI * 2);
                const spd = rand(opts.minSpd || 70, opts.maxSpd || 260);
                particles.push({
                    x, y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - rand(30, 110),
                    size: rand(opts.minSz || 3, opts.maxSz || 7),
                    color: colors[i % colors.length],
                    life: rand(0.4, 0.95),
                    maxLife: 0.95,
                    shape: opts.shape || 'rect',
                    rot: rand(0, Math.PI * 2),
                    vrot: rand(-10, 10)
                });
            }
        }

        function triggerShake(mag, dur = 0.25) {
            shakeMag = Math.max(shakeMag, mag);
            shakeT = Math.max(shakeT, dur);
        }

        function explodeAt(cx, cy, radius, force, isChain = false) {
            shockwaves.push({ x: cx, y: cy, r: 8, maxR: radius, life: 0.42, maxLife: 0.42, color: '#fb923c' });
            shockwaves.push({ x: cx, y: cy, r: 4, maxR: radius * 0.72, life: 0.3, maxLife: 0.3, color: '#fef08a' });
            spawnParticles(cx, cy, 32, ['#fde047', '#fb923c', '#ef4444', '#ffffff'], { minSpd: 100, maxSpd: 390, minSz: 4, maxSz: 10 });
            triggerShake(isChain ? 16 : 12, 0.36);
            if (isChain) {
                hitstop = 0.085;
                slowMoT = 0.42;
            } else {
                hitstop = Math.max(hitstop, 0.045);
            }
            playNoise(0.28, 0.24, 520);
            playSweep(150, 42, 0.28, 'sawtooth', 0.22);

            for (const b of blocks) {
                if (!b.alive) continue;
                const bx = b.x + b.w / 2, by = b.y + b.h / 2;
                const d = dist(cx, cy, bx, by);
                if (d < radius + Math.max(b.w, b.h) * 0.4) {
                    const falloff = clamp(1 - d / (radius + 30), 0.2, 1);
                    const ang = Math.atan2(by - cy, bx - cx);
                    b.vx += Math.cos(ang) * force * falloff;
                    b.vy += Math.sin(ang) * force * falloff - 140 * falloff;
                    b.vrot += (Math.random() - 0.5) * 9;
                    if (b.mat === 'pinata') b.detached = true;
                    damageBlock(b, 3.6 * falloff, true);
                }
            }
        }

        function damageBlock(b, dmg, fromBlast = false) {
            if (!b.alive) return;
            b.hp -= dmg;
            b.hitFlash = 0.16;
            if (b.hp <= 0) {
                b.alive = false;
                const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
                chainCount++;
                if (b.mat === 'glass') {
                    const pts = 150 + Math.min(250, (chainCount - 1) * 35);
                    score += pts;
                    spawnParticles(cx, cy, 16, [b.jarColor, '#ffffff', '#e0f2fe'], { shape: 'tri', minSpd: 80, maxSpd: 260, minSz: 4, maxSz: 9 });
                    addPopup(cx, cy - 10, '💥 +' + pts, '#67e8f9', 16);
                    playTone(980 + Math.random() * 420, 0.11, 'sine', 0.14);
                    playTone(1480 + Math.random() * 350, 0.08, 'triangle', 0.10);
                    safeSfx('coin');
                } else if (b.mat === 'pinata') {
                    const pts = 300 + Math.min(300, (chainCount - 1) * 50);
                    score += pts;
                    spawnParticles(cx, cy, 26, ['#facc15', '#ec4899', '#22d3ee', '#4ade80', '#a855f7', '#fb923c'], { minSpd: 100, maxSpd: 320, minSz: 5, maxSz: 9 });
                    addPopup(cx, cy - 12, '🪅 PIÑATA! +' + pts, '#facc15', 18);
                    playSweep(520, 1280, 0.22, 'triangle', 0.18);
                    safeCoins(2, 'Piñata Burst!', ID, true);
                } else if (b.mat === 'tnt') {
                    score += 200;
                    addPopup(cx, cy - 14, '🧨 KABOOM! +200', '#fb923c', 19);
                    explodeAt(cx, cy, 148, 460, true);
                } else if (b.mat === 'wood') {
                    score += 50;
                    spawnParticles(cx, cy, 12, ['#b45309', '#d97706', '#f59e0b', '#78350f'], { minSpd: 70, maxSpd: 220, minSz: 4, maxSz: 8 });
                    playNoise(0.11, 0.12, 950);
                } else if (b.mat === 'stone') {
                    score += 90;
                    spawnParticles(cx, cy, 14, ['#94a3b8', '#64748b', '#cbd5e1'], { minSpd: 60, maxSpd: 200, minSz: 4, maxSz: 8 });
                    playNoise(0.14, 0.15, 650);
                }
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                updateHud();
            } else if (!fromBlast) {
                playTone(b.mat === 'stone' ? 190 : 280, 0.07, 'square', 0.08);
            }
        }

        function fireCannon() {
            if (!active || paused || stageClearT > 0) return;
            // If an unsplit cluster ball or bomb is flying, trigger mid-flight ability!
            const flyingSpecial = balls.find(b => b.alive && !b.abilityUsed && (b.type === 1 || b.type === 2));
            if (flyingSpecial) {
                triggerBallAbility(flyingSpecial);
                return;
            }
            pickNextAvailableAmmo();
            if (totalAmmo() <= 0 || stock[selAmmo] <= 0) return;
            const meta = AMMO_META[selAmmo];
            stock[selAmmo]--;
            const spd = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * aimPower;
            const muzzleX = CANNON_X + Math.cos(aimAngle) * 48;
            const muzzleY = CANNON_Y + Math.sin(aimAngle) * 48;
            balls.push({
                x: muzzleX, y: muzzleY,
                vx: Math.cos(aimAngle) * spd,
                vy: Math.sin(aimAngle) * spd,
                r: meta.r, type: selAmmo, alive: true, age: 0,
                bounces: 0, abilityUsed: false, trail: []
            });
            recoil = 14;
            chainCount = 0;
            settleT = 0;
            triggerShake(6, 0.16);
            playNoise(0.18, 0.22, 680);
            playSweep(210, 58, 0.18, 'sawtooth', 0.20);
            for (let i = 0; i < 12; i++) {
                const a = aimAngle + rand(-0.45, 0.45);
                const s = rand(60, 210);
                smoke.push({ x: muzzleX, y: muzzleY, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rand(6, 15), life: rand(0.35, 0.65), maxLife: 0.65 });
            }
            pickNextAvailableAmmo();
            updateHud(selAmmo === 1 ? '💠 Tap canvas or press Space mid-flight to SPLIT-3!' : theme.name);
        }

        function triggerBallAbility(ball) {
            ball.abilityUsed = true;
            if (ball.type === 1) {
                // Split into 3 cluster balls!
                const baseAng = Math.atan2(ball.vy, ball.vx);
                const spd = Math.hypot(ball.vx, ball.vy) * 1.05;
                ball.alive = false;
                for (const da of [-0.22, 0, 0.22]) {
                    balls.push({
                        x: ball.x, y: ball.y,
                        vx: Math.cos(baseAng + da) * spd,
                        vy: Math.sin(baseAng + da) * spd,
                        r: 9.5, type: 1, alive: true, age: 0,
                        bounces: 0, abilityUsed: true, trail: []
                    });
                }
                spawnParticles(ball.x, ball.y, 18, ['#22d3ee', '#cffafe', '#ffffff'], { minSpd: 60, maxSpd: 210 });
                addPopup(ball.x, ball.y - 14, '💠 TRIPLE SPLIT!', '#22d3ee', 15);
                playSweep(520, 1080, 0.14, 'triangle', 0.16);
            } else if (ball.type === 2) {
                // Mid-air TNT detonation!
                ball.alive = false;
                explodeAt(ball.x, ball.y, 145, 450, false);
            }
        }

        function loadStage(num) {
            stage = num;
            const built = buildStage(stage);
            blocks = built.blocks;
            stock = built.stock.slice();
            theme = built.theme;
            selAmmo = 0;
            balls = [];
            shockwaves = [];
            stageClearT = 0;
            settleT = 0;
            updateHud(`${theme.name} — Smash all ${targetsLeft()} Glass Jars & Piñatas!`);
        }

        function startSmashfest() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; particles = []; popups = []; smoke = [];
            aimAngle = -0.58; aimPower = 0.72; aiming = false;
            recoil = 0; shakeT = 0; hitstop = 0; slowMoT = 0;
            loadStage(1);
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ SMASH FEST PAUSED', 'Press P or Resume to keep blasting!', '#fde047');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function endGame() {
            active = false;
            if (raf) cancelAnimationFrame(raf);
            best = saveBestScore(BEST_KEY, score, ID + '-best');
            const coins = Math.min(25, Math.floor(score / 250));
            if (coins > 0) safeCoins(coins, 'Smash Fest Finale!', ID, false);
            safeSfx('gameover');
            updateHud(`Out of cannonballs on Stage ${stage}! Final Score: ${score}`);
            draw('💥 SMASH FEST OVER!', `Stage ${stage} • Score: ${score} • Best: ${best} • Tap to play again!`, '#fb7185');
        }

        function update(rawDt) {
            timeT += rawDt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - rawDt);
            if (recoil > 0) recoil = Math.max(0, recoil - rawDt * 48);
            if (hitstop > 0) { hitstop = Math.max(0, hitstop - rawDt); return; }
            let dt = rawDt;
            if (slowMoT > 0) {
                slowMoT = Math.max(0, slowMoT - rawDt);
                dt = rawDt * 0.36;
            }

            // Keyboard aiming
            if (keys['ArrowUp'] || keys['w'] || keys['W']) aimAngle = clamp(aimAngle - 1.15 * rawDt, -1.42, -0.08);
            if (keys['ArrowDown'] || keys['s'] || keys['S']) aimAngle = clamp(aimAngle + 1.15 * rawDt, -1.42, -0.08);
            if (keys['ArrowRight'] || keys['d'] || keys['D']) aimPower = clamp(aimPower + 0.65 * rawDt, 0.3, 1.0);
            if (keys['ArrowLeft'] || keys['a'] || keys['A']) aimPower = clamp(aimPower - 0.65 * rawDt, 0.3, 1.0);

            // Stage clear transition
            if (stageClearT > 0) {
                stageClearT -= rawDt;
                if (stageClearT <= 0) loadStage(stage + 1);
            }

            // Update balls
            for (const b of balls) {
                if (!b.alive) continue;
                b.age += dt;
                b.vy += GRAV * dt;
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.trail.push({ x: b.x, y: b.y });
                if (b.trail.length > 16) b.trail.shift();

                // Floor bounce
                if (b.y + b.r > FLOOR_Y) {
                    b.y = FLOOR_Y - b.r;
                    if (b.type === 2) {
                        b.alive = false;
                        explodeAt(b.x, b.y, 148, 460, false);
                        continue;
                    }
                    b.vy = -Math.abs(b.vy) * 0.52;
                    b.vx *= 0.78;
                    b.bounces++;
                    playTone(130, 0.06, 'sine', 0.09);
                    if (b.bounces > 3 || Math.hypot(b.vx, b.vy) < 48) b.alive = false;
                }
                if (b.x > W + 40 || b.x < -40 || b.y > H + 40 || b.age > 5.5) {
                    b.alive = false; continue;
                }

                // Ball vs Blocks & Piñata ropes
                for (const blk of blocks) {
                    if (!blk.alive) continue;
                    // Rope sever check for hanging piñatas
                    if (blk.mat === 'pinata' && !blk.detached) {
                        const rx = blk.ropeX, ry1 = blk.ropeY, ry2 = blk.y;
                        if (Math.abs(b.x - rx) < b.r + 7 && b.y > ry1 && b.y < ry2) {
                            blk.detached = true;
                            blk.vy = 40;
                            addPopup(rx, b.y, '✂️ SNIP!', '#facc15', 14);
                            playTone(880, 0.09, 'triangle', 0.13);
                        }
                    }
                    const cx = clamp(b.x, blk.x, blk.x + blk.w);
                    const cy = clamp(b.y, blk.y, blk.y + blk.h);
                    const dx = b.x - cx, dy = b.y - cy;
                    if (dx * dx + dy * dy < b.r * b.r) {
                        if (b.type === 2) {
                            b.alive = false;
                            explodeAt(b.x, b.y, 152, 470, false);
                            break;
                        }
                        const spd = Math.hypot(b.vx, b.vy);
                        const dmg = AMMO_META[b.type].dmg * clamp(spd / 320, 0.75, 2.6);
                        blk.vx += b.vx * (blk.mat === 'stone' ? 0.22 : 0.48);
                        blk.vy += b.vy * 0.35 - 40;
                        blk.vrot += (Math.random() - 0.5) * 6;
                        if (blk.mat === 'pinata') blk.detached = true;
                        damageBlock(blk, dmg, false);

                        if (blk.mat === 'glass' || blk.mat === 'pinata') {
                            // Heavy cannonball plows straight through glass!
                            b.vx *= 0.88; b.vy *= 0.88;
                        } else if (!blk.alive) {
                            b.vx *= 0.72; b.vy *= 0.72;
                        } else {
                            // Deflect off sturdy block
                            if (Math.abs(dx) > Math.abs(dy)) b.vx = -b.vx * 0.55;
                            else b.vy = -b.vy * 0.55;
                            b.x += (dx >= 0 ? 1 : -1) * 4;
                            b.bounces++;
                            if (b.bounces > 3) b.alive = false;
                        }
                    }
                }
            }
            balls = balls.filter(b => b.alive);

            // Update blocks (gravity, falling support collapse, piñata sway)
            // Sort bottom-to-top for clean support stacking
            const liveBlocks = blocks.filter(b => b.alive);
            liveBlocks.sort((a, b) => (b.y + b.h) - (a.y + a.h));

            for (const b of liveBlocks) {
                if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
                if (b.mat === 'pinata' && !b.detached) {
                    const ang = Math.sin(timeT * 2.4 + b.swingPhase) * 0.22;
                    b.x = b.ropeX + Math.sin(ang) * b.ropeLen - b.w / 2;
                    b.y = b.ropeY + Math.cos(ang) * b.ropeLen;
                    b.rot = -ang;
                    continue;
                }
                b.vy += GRAV * 0.92 * dt;
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.vx *= Math.pow(0.18, dt);
                b.rot += b.vrot * dt;
                b.vrot *= Math.pow(0.15, dt);

                // Floor support
                if (b.y + b.h >= FLOOR_Y) {
                    const impact = Math.abs(b.vy);
                    b.y = FLOOR_Y - b.h;
                    b.vy = 0;
                    b.rot *= 0.75;
                    if (impact > 185 && (b.mat === 'glass' || b.mat === 'pinata' || b.mat === 'tnt')) {
                        damageBlock(b, 2.0, false);
                    } else if (impact > 290 && b.mat === 'wood') {
                        damageBlock(b, 1.0, false);
                    }
                }

                // Support on other blocks below
                for (const o of liveBlocks) {
                    if (o === b || !o.alive) continue;
                    if (o.mat === 'pinata' && !o.detached) continue;
                    const overlapX = Math.min(b.x + b.w, o.x + o.w) - Math.max(b.x, o.x);
                    if (overlapX > 6) {
                        if (b.vy >= 0 && b.y + b.h >= o.y && b.y + b.h <= o.y + 22 && b.y < o.y) {
                            const impact = b.vy;
                            b.y = o.y - b.h;
                            b.vy = 0;
                            b.rot *= 0.8;
                            if (impact > 175) {
                                if (o.mat === 'glass' || o.mat === 'tnt') damageBlock(o, 1.8, false);
                                if (b.mat === 'glass' || b.mat === 'pinata') damageBlock(b, 1.8, false);
                            }
                        }
                    }
                }

                // Off-screen push out
                if (b.x > W + 60 || b.x + b.w < -60) {
                    if (b.mat === 'glass' || b.mat === 'pinata') damageBlock(b, 99, false);
                    else b.alive = false;
                }
            }

            // Update particles, shockwaves, smoke, popups
            for (const p of particles) {
                p.vy += GRAV * 0.7 * dt;
                p.x += p.vx * dt; p.y += p.vy * dt;
                p.rot += p.vrot * dt; p.life -= dt;
            }
            particles = particles.filter(p => p.life > 0);

            for (const s of shockwaves) {
                s.life -= rawDt;
                s.r = s.maxR * (1 - s.life / s.maxLife);
            }
            shockwaves = shockwaves.filter(s => s.life > 0);

            for (const sm of smoke) {
                sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.r += 16 * dt; sm.life -= dt;
            }
            smoke = smoke.filter(s => s.life > 0);

            for (const pp of popups) { pp.y += pp.vy * rawDt; pp.life -= rawDt; }
            popups = popups.filter(p => p.life > 0);

            // Check stage clear / game over
            if (stageClearT <= 0) {
                if (targetsLeft() === 0) {
                    const left = totalAmmo();
                    const bonus = left * 250 + stage * 150;
                    score += bonus;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    safeCoins(4 + left, 'Smash Fest Stage Clear!', ID, false);
                    safeConfetti(32);
                    safeSfx('fanfare');
                    addPopup(W / 2, 165, `🎉 STAGE ${stage} CLEAR! +${bonus}`, '#fde047', 24);
                    if (left > 0) addPopup(W / 2, 198, `Ammo Bonus: ${left} × 250`, '#4ade80', 15);
                    stageClearT = 2.1;
                    updateHud(`🎉 Stage ${stage} Cleared! Bonus +${bonus}!`);
                } else if (totalAmmo() === 0 && balls.length === 0) {
                    const anyMoving = liveBlocks.some(b => Math.hypot(b.vx, b.vy) > 25 && !(b.mat === 'pinata' && !b.detached));
                    if (!anyMoving) {
                        settleT += rawDt;
                        if (settleT > 0.95) endGame();
                    } else {
                        settleT = 0;
                    }
                }
            }
        }

        function drawCarnivalBg() {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, theme.sky1);
            g.addColorStop(0.55, theme.sky2);
            g.addColorStop(1, theme.sky3);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);

            // Twinkling stars
            for (let i = 0; i < 36; i++) {
                const sx = (i * 97 + 23) % W;
                const sy = (i * 53 + 17) % 210;
                const tw = 0.35 + 0.65 * Math.abs(Math.sin(timeT * 1.6 + i));
                ctx.fillStyle = `rgba(255,255,255,${tw * 0.7})`;
                ctx.beginPath(); ctx.arc(sx, sy, (i % 3 === 0) ? 2 : 1.2, 0, Math.PI * 2); ctx.fill();
            }

            // Distant rotating Ferris Wheel silhouette
            ctx.save();
            const fwx = 228, fwy = 266, fwr = 112;
            ctx.strokeStyle = 'rgba(255,255,255,0.12)';
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(fwx, fwy, fwr, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(fwx, fwy, fwr * 0.68, 0, Math.PI * 2); ctx.stroke();
            for (let i = 0; i < 12; i++) {
                const a = timeT * 0.16 + (i * Math.PI * 2) / 12;
                const gx = fwx + Math.cos(a) * fwr, gy = fwy + Math.sin(a) * fwr;
                ctx.beginPath(); ctx.moveTo(fwx, fwy); ctx.lineTo(gx, gy); ctx.stroke();
                ctx.fillStyle = theme.lights[i % theme.lights.length];
                ctx.globalAlpha = 0.45;
                ctx.beginPath(); ctx.arc(gx, gy, 5, 0, Math.PI * 2); ctx.fill();
                ctx.globalAlpha = 1;
            }
            ctx.strokeStyle = 'rgba(15,23,42,0.45)';
            ctx.lineWidth = 6;
            ctx.beginPath(); ctx.moveTo(fwx - 45, FLOOR_Y); ctx.lineTo(fwx, fwy); ctx.lineTo(fwx + 45, FLOOR_Y); ctx.stroke();
            ctx.restore();

            // Distant striped carnival tents
            for (const tx of [75, 625]) {
                ctx.fillStyle = 'rgba(15,23,42,0.34)';
                ctx.beginPath(); ctx.moveTo(tx - 65, FLOOR_Y); ctx.lineTo(tx, FLOOR_Y - 96); ctx.lineTo(tx + 65, FLOOR_Y); ctx.closePath(); ctx.fill();
            }

            // Overhead festival bunting & fairy lights
            ctx.save();
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 14);
            ctx.quadraticCurveTo(W * 0.25, 48, W * 0.5, 18);
            ctx.quadraticCurveTo(W * 0.75, 48, W, 14);
            ctx.stroke();
            for (let i = 0; i < 18; i++) {
                const t = (i + 0.5) / 18;
                const x = t * W;
                const segT = t < 0.5 ? t * 2 : (t - 0.5) * 2;
                const y = 14 + Math.sin(segT * Math.PI) * 24;
                const sway = Math.sin(timeT * 3 + i) * 2.5;
                ctx.fillStyle = theme.lights[i % theme.lights.length];
                ctx.beginPath();
                ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); ctx.lineTo(x + sway, y + 18);
                ctx.closePath(); ctx.fill();
                // Fairy bulb glow
                const pulse = 0.55 + 0.45 * Math.sin(timeT * 5 + i * 1.1);
                ctx.fillStyle = `rgba(254, 240, 138, ${pulse})`;
                ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();

            // Carnival wooden stage & striped tablecloth skirt
            ctx.fillStyle = '#78350f';
            ctx.fillRect(0, FLOOR_Y, W, 12);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(0, FLOOR_Y, W, 4);
            for (let x = 0; x < W; x += 32) {
                ctx.fillStyle = ((x / 32) % 2 === 0) ? '#dc2626' : '#f8fafc';
                ctx.fillRect(x, FLOOR_Y + 12, 32, H - FLOOR_Y - 12);
            }
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(0, FLOOR_Y + 12, W, 8);
        }

        function drawBlock(b) {
            ctx.save();
            // Hanging rope for piñatas
            if (b.mat === 'pinata' && !b.detached) {
                ctx.strokeStyle = '#fde68a';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(b.ropeX, b.ropeY);
                ctx.lineTo(b.x + b.w / 2, b.y + 4);
                ctx.stroke();
            }
            const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
            ctx.translate(cx, cy);
            ctx.rotate(b.rot);
            const hw = b.w / 2, hh = b.h / 2;

            if (b.mat === 'glass') {
                // Sparkling Carnival Glass Jar
                rrect(ctx, -hw + 2, -hh + 6, b.w - 4, b.h - 6, 8);
                ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : b.jarColor;
                ctx.globalAlpha = 0.74;
                ctx.fill();
                ctx.globalAlpha = 1;
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = 2;
                ctx.stroke();
                // Cork & neck
                ctx.fillStyle = '#d97706';
                rrect(ctx, -hw * 0.46, -hh, b.w * 0.46, 8, 3);
                ctx.fill();
                // Gloss shine
                ctx.fillStyle = 'rgba(255,255,255,0.6)';
                rrect(ctx, -hw + 6, -hh + 11, 5, b.h - 18, 2);
                ctx.fill();
                // Target sparkle star
                ctx.fillStyle = '#ffffff';
                ctx.font = 'bold 13px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('✦', 2, 4);
            } else if (b.mat === 'pinata') {
                // Colorful Striped Gold Piñata Cube!
                rrect(ctx, -hw, -hh, b.w, b.h, 8);
                ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#facc15';
                ctx.fill();
                ctx.save();
                ctx.clip();
                const stripes = ['#ec4899', '#22d3ee', '#4ade80', '#facc15', '#a855f7'];
                for (let i = 0; i < 5; i++) {
                    ctx.fillStyle = stripes[i];
                    ctx.fillRect(-hw, -hh + i * (b.h / 5), b.w, b.h / 5 + 1);
                }
                ctx.restore();
                rrect(ctx, -hw, -hh, b.w, b.h, 8);
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 18px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🪅', 0, 1);
            } else if (b.mat === 'tnt') {
                rrect(ctx, -hw, -hh, b.w, b.h, 6);
                ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : '#dc2626';
                ctx.fill();
                ctx.fillStyle = '#facc15';
                ctx.fillRect(-hw + 2, -9, b.w - 4, 18);
                ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.fillStyle = '#0f172a';
                ctx.font = '900 11px Outfit, sans-serif';
                ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('TNT', 0, 0);
            } else if (b.mat === 'wood') {
                rrect(ctx, -hw, -hh, b.w, b.h, 4);
                ctx.fillStyle = b.hitFlash > 0 ? '#fde68a' : '#b45309';
                ctx.fill();
                ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2; ctx.stroke();
                ctx.strokeStyle = 'rgba(254,215,170,0.35)';
                ctx.beginPath(); ctx.moveTo(-hw + 4, -hh + 4); ctx.lineTo(hw - 4, hh - 4); ctx.stroke();
                if (b.hp < b.maxHp * 0.65) {
                    ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(-hw * 0.4, -hh); ctx.lineTo(0, 0); ctx.lineTo(hw * 0.3, hh); ctx.stroke();
                }
            } else {
                // Stone
                rrect(ctx, -hw, -hh, b.w, b.h, 4);
                ctx.fillStyle = b.hitFlash > 0 ? '#e2e8f0' : '#64748b';
                ctx.fill();
                ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.5; ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,0.16)';
                ctx.fillRect(-hw + 3, -hh + 3, b.w - 6, 4);
                if (b.hp < b.maxHp * 0.65) {
                    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(-hw * 0.5, 0); ctx.lineTo(0, -hh * 0.3); ctx.lineTo(hw * 0.5, hh * 0.4); ctx.stroke();
                }
            }
            ctx.restore();
        }

        function drawCannonAndArc() {
            // Dotted trajectory preview
            if (active && stageClearT <= 0 && totalAmmo() > 0) {
                const spd = MIN_SPEED + (MAX_SPEED - MIN_SPEED) * aimPower;
                const sx = CANNON_X + Math.cos(aimAngle) * 48;
                const sy = CANNON_Y + Math.sin(aimAngle) * 48;
                const vx = Math.cos(aimAngle) * spd;
                const vy = Math.sin(aimAngle) * spd;
                const meta = AMMO_META[selAmmo];
                for (let i = 1; i <= 15; i++) {
                    const t = i * 0.062 + ((timeT * 0.4) % 0.062);
                    const px = sx + vx * t;
                    const py = sy + vy * t + 0.5 * GRAV * t * t;
                    if (py > FLOOR_Y) break;
                    ctx.fillStyle = meta.ring;
                    ctx.globalAlpha = clamp(1 - i / 17, 0.15, 0.9);
                    ctx.beginPath();
                    ctx.arc(px, py, 4.2 - i * 0.16, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.globalAlpha = 1;
            }

            // Curved Power Gauge next to cannon
            ctx.save();
            ctx.strokeStyle = 'rgba(15,23,42,0.65)';
            ctx.lineWidth = 9;
            ctx.beginPath(); ctx.arc(CANNON_X, CANNON_Y, 64, -1.46, -0.04); ctx.stroke();
            const pCol = aimPower > 0.8 ? '#ef4444' : aimPower > 0.55 ? '#facc15' : '#4ade80';
            ctx.strokeStyle = pCol;
            ctx.lineWidth = 5;
            ctx.beginPath(); ctx.arc(CANNON_X, CANNON_Y, 64, -0.04 - 1.42 * aimPower, -0.04); ctx.stroke();
            ctx.restore();

            // Cannon barrel with recoil
            ctx.save();
            ctx.translate(CANNON_X, CANNON_Y);
            ctx.rotate(aimAngle);
            const rx = -recoil;
            const bg = ctx.createLinearGradient(0, -16, 0, 16);
            bg.addColorStop(0, '#475569'); bg.addColorStop(0.45, '#1e293b'); bg.addColorStop(1, '#0f172a');
            ctx.fillStyle = bg;
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(rx - 14, -17); ctx.lineTo(rx + 48, -12); ctx.lineTo(rx + 48, 12); ctx.lineTo(rx - 14, 17);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            // Brass muzzle ring
            ctx.fillStyle = '#facc15';
            rrect(ctx, rx + 43, -15, 9, 30, 3); ctx.fill();
            // Red carnival stripe
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(rx + 12, -13, 12, 26);
            ctx.restore();

            // Wooden carriage & spoked wheel
            ctx.fillStyle = '#92400e';
            rrect(ctx, CANNON_X - 32, CANNON_Y + 6, 56, 22, 6); ctx.fill();
            ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
            ctx.fillStyle = '#78350f';
            ctx.beginPath(); ctx.arc(CANNON_X - 4, CANNON_Y + 24, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            for (let i = 0; i < 6; i++) {
                const a = i * Math.PI / 3;
                ctx.beginPath();
                ctx.moveTo(CANNON_X - 4, CANNON_Y + 24);
                ctx.lineTo(CANNON_X - 4 + Math.cos(a) * 16, CANNON_Y + 24 + Math.sin(a) * 16);
                ctx.stroke();
            }
            ctx.fillStyle = '#fde047';
            ctx.beginPath(); ctx.arc(CANNON_X - 4, CANNON_Y + 24, 5, 0, Math.PI * 2); ctx.fill();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shakeT > 0) {
                const m = shakeMag * (shakeT / 0.3);
                ctx.translate(rand(-m, m), rand(-m, m));
            }
            drawCarnivalBg();

            // Blocks
            for (const b of blocks) { if (b.alive) drawBlock(b); }

            // Cannon & arc
            drawCannonAndArc();

            // Smoke puffs
            for (const sm of smoke) {
                ctx.fillStyle = `rgba(226, 232, 240, ${(sm.life / sm.maxLife) * 0.55})`;
                ctx.beginPath(); ctx.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2); ctx.fill();
            }

            // Flying cannonballs
            for (const b of balls) {
                const meta = AMMO_META[b.type];
                for (let i = 0; i < b.trail.length; i++) {
                    const tp = b.trail[i];
                    ctx.fillStyle = meta.ring;
                    ctx.globalAlpha = (i / b.trail.length) * 0.45;
                    ctx.beginPath(); ctx.arc(tp.x, tp.y, b.r * (i / b.trail.length) * 0.7, 0, Math.PI * 2); ctx.fill();
                }
                ctx.globalAlpha = 1;
                ctx.fillStyle = meta.color;
                ctx.strokeStyle = meta.ring;
                ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                if (b.type === 2) {
                    ctx.fillStyle = '#fde047';
                    ctx.beginPath(); ctx.arc(b.x - 5, b.y - b.r - 2, 4 + Math.sin(timeT * 30) * 1.5, 0, Math.PI * 2); ctx.fill();
                }
                if (!b.abilityUsed && (b.type === 1 || b.type === 2)) {
                    ctx.fillStyle = '#ffffff';
                    ctx.font = '900 11px Outfit, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(b.type === 1 ? 'TAP TO SPLIT!' : 'TAP TO DETONATE!', b.x, b.y - b.r - 10);
                }
            }

            // Shockwaves
            for (const s of shockwaves) {
                ctx.strokeStyle = s.color;
                ctx.globalAlpha = clamp(s.life / s.maxLife, 0, 1);
                ctx.lineWidth = 7 * (s.life / s.maxLife);
                ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
            }
            ctx.globalAlpha = 1;

            // Particles
            for (const p of particles) {
                ctx.save();
                ctx.translate(p.x, p.y); ctx.rotate(p.rot);
                ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
                ctx.fillStyle = p.color;
                if (p.shape === 'tri') {
                    ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size, p.size); ctx.lineTo(-p.size, p.size * 0.6); ctx.closePath(); ctx.fill();
                } else {
                    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                }
                ctx.restore();
            }
            ctx.globalAlpha = 1;

            // On-canvas Ammo Selector Buttons & Targets Counter
            for (const btn of AMMO_BTNS) {
                const m = AMMO_META[btn.idx];
                const cnt = stock[btn.idx];
                const selected = selAmmo === btn.idx && cnt > 0;
                rrect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
                ctx.fillStyle = selected ? 'rgba(250, 204, 21, 0.25)' : 'rgba(15, 23, 42, 0.78)';
                ctx.fill();
                ctx.strokeStyle = selected ? '#fde047' : (cnt > 0 ? 'rgba(255,255,255,0.28)' : 'rgba(148,163,184,0.2)');
                ctx.lineWidth = selected ? 2.5 : 1.5;
                ctx.stroke();
                ctx.fillStyle = cnt > 0 ? '#f8fafc' : '#64748b';
                ctx.font = '800 12px Outfit, sans-serif';
                ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
                ctx.fillText(`${m.icon} ${m.label.slice(3)} ×${cnt}`, btn.x + 8, btn.y + btn.h / 2);
            }

            // Stage & Targets Pill top-right
            rrect(ctx, W - 216, 54, 202, 36, 10);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.8)'; ctx.fill();
            ctx.strokeStyle = theme.glow; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#f8fafc'; ctx.font = '800 13px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(`🎯 TARGETS: ${targetsLeft()}  •  STG ${stage}`, W - 115, 72);

            // Popups
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const pp of popups) {
                ctx.globalAlpha = clamp(pp.life, 0, 1);
                ctx.font = `900 ${pp.size}px Outfit, sans-serif`;
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
                ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.color;
                ctx.fillText(pp.text, pp.x, pp.y);
            }
            ctx.globalAlpha = 1;
            ctx.restore();

            if (overlayTitle) drawOverlay(ctx, W, H, overlayTitle, overlaySub, accent || '#fde047');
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
            const built = buildStage(1);
            blocks = built.blocks; stock = built.stock.slice(); theme = built.theme;
            balls = []; particles = []; shockwaves = []; popups = []; smoke = [];
            updateHud('Aim the carnival cannon & shatter every Glass Jar & Piñata!');
            draw('💥 SMASH FEST CANNON!', 'Drag/Aim to fire • Tap 1/2/3 for Iron, Split-3 & Bomb • Smash all targets!', '#fde047');
        }

        function updateAimFromPt(pt) {
            const dx = pt.x - CANNON_X, dy = pt.y - CANNON_Y;
            if (dx > 8 || dy < -8) {
                aimAngle = clamp(Math.atan2(dy, Math.max(12, dx)), -1.42, -0.06);
                aimPower = clamp(Math.hypot(dx, dy) / 290, 0.32, 1.0);
            }
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startSmashfest(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            // Check ammo buttons
            for (const btn of AMMO_BTNS) {
                if (pt.x >= btn.x && pt.x <= btn.x + btn.w && pt.y >= btn.y && pt.y <= btn.y + btn.h) {
                    if (stock[btn.idx] > 0) {
                        selAmmo = btn.idx;
                        playTone(620 + btn.idx * 140, 0.08, 'triangle', 0.12);
                    }
                    return;
                }
            }
            // If special ball in flight, activate immediately!
            const flyingSpecial = balls.find(b => b.alive && !b.abilityUsed && (b.type === 1 || b.type === 2));
            if (flyingSpecial) { triggerBallAbility(flyingSpecial); return; }
            aiming = true;
            updateAimFromPt(pt);
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            if (aiming || e.pointerType === 'mouse') updateAimFromPt(pt);
        });
        window.addEventListener('pointerup', () => {
            if (aiming && active && !paused) {
                aiming = false;
                fireCannon();
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            keys[e.key] = true;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
            if (e.key === '1' && stock[0] > 0) { selAmmo = 0; playTone(620, 0.07); }
            if (e.key === '2' && stock[1] > 0) { selAmmo = 1; playTone(760, 0.07); }
            if (e.key === '3' && stock[2] > 0) { selAmmo = 2; playTone(900, 0.07); }
            if (e.key === ' ' || e.key === 'Enter') {
                if (!active) startSmashfest();
                else if (!paused) fireCannon();
            }
        });
        window.addEventListener('keyup', (e) => { keys[e.key] = false; });

        wireButtons(ID, startSmashfest, togglePause);
        registerGame(ID, {
            start: startSmashfest, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 2: 🥊 CUBE SMASH ARENA (PLATFORM FIGHTER WITH KNOCKBACK %!)
    // =========================================================================
    (function initBrawlGame() {
        const ID = 'brawl';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_' + ID + '_best';
        const GRAV = 980;
        const PLATFORMS = [
            { x: 130, y: 365, w: 460, h: 24, solid: true },
            { x: 155, y: 272, w: 135, h: 12, solid: false },
            { x: 430, y: 272, w: 135, h: 12, solid: false },
            { x: 286, y: 186, w: 148, h: 12, solid: false }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), kos = 0, wave = 1;
        let player = null, enemies = [], particles = [], beams = [], popups = [];
        let smashOrb = null, orbTimer = 11, shakeT = 0, timeT = 0;
        let keys = {}, ptrDown = false, ptrX = W / 2, ptrY = H / 2, chargeHeld = false;
        let onlineRole = 'none', onlineRoster = [], onlineWinner = 0;
        let guestInp = { move: 0, drop: false, jSeq: 0, aSeq: 0, aPow: 0, ch: 0 };
        let hostLastJ = 0, hostLastA = 0, localJSeq = 0, localASeq = 0, localAPow = 0, localCharge = 0;

        function makeFighter(x, y, isPlayer, tier = 0) {
            const palettes = [
                ['#ef4444', '#facc15', '#3b82f6', '#22c55e'],
                ['#ec4899', '#a855f7', '#f43f5e', '#f97316'],
                ['#06b6d4', '#3b82f6', '#6366f1', '#22d3ee'],
                ['#facc15', '#ef4444', '#f97316', '#ffffff']
            ];
            return {
                x, y, vx: 0, vy: 0, size: tier === 2 ? 42 : 34,
                facing: isPlayer ? 1 : -1,
                pct: 0, lives: isPlayer ? 3 : 1,
                jumps: 2, onGround: false, dropT: 0,
                atkT: 0, atkCd: 0, charge: 0, stunT: 0, invT: isPlayer ? 1.5 : 0.4,
                isPlayer, tier, aiCd: 0.4,
                stickers: palettes[isPlayer ? 0 : (1 + (tier % 3))],
                name: isPlayer ? 'YOU' : (tier === 2 ? 'TITAN' : tier === 1 ? 'DASHBOT' : 'BRAWLER')
            };
        }

        function spawnWave(wNum) {
            wave = wNum;
            const count = Math.min(3, 1 + Math.floor((wNum + 1) / 2));
            for (let i = 0; i < count; i++) {
                const tier = (wNum >= 3 && i === 0) ? 2 : (i % 2);
                enemies.push(makeFighter(220 + i * 140, 90, false, tier));
            }
            addPopup(W / 2, 118, `🥊 WAVE ${wNum}!`, '#facc15', 22);
        }

        function addPopup(x, y, text, color = '#fde047', size = 16) {
            popups.push({ x, y, text, color, size, life: 1.0, vy: -42 });
        }

        function burst(x, y, count, col) {
            for (let i = 0; i < count; i++) {
                const a = rand(0, Math.PI * 2), s = rand(80, 320);
                particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rand(3, 7), col, life: rand(0.3, 0.7) });
            }
        }

        function updateHud(msg) {
            setElText(ID + '-score', score);
            if (onlineRole !== 'none') {
                const p2 = enemies[0];
                const myF = onlineRole === 'guest' ? p2 : player;
                setElText(ID + '-stat2', p2 ? `P2 ❤️${p2.lives}` : '2P VS');
                setElText(ID + '-stat3', myF ? `❤️${myF.lives} • ${Math.floor(myF.pct)}%` : '❤️3 • 0%');
            } else {
                setElText(ID + '-stat2', 'KO ' + kos);
                setElText(ID + '-stat3', player ? `❤️${player.lives} • ${Math.floor(player.pct)}%` : '❤️3 • 0%');
            }
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function performAttack(f, power) {
            if (f.atkCd > 0 || f.stunT > 0) return;
            f.atkT = 0.18;
            f.atkCd = 0.28;
            const range = f.size * 0.95 + 26 + power * 18;
            const hx = f.x + f.facing * (f.size * 0.5 + 16);
            const hy = f.y;
            playSweep(320 + power * 240, 140, 0.12, 'sawtooth', 0.13);

            // Check Smash Orb hit
            if ((f.isPlayer || onlineRole !== 'none') && smashOrb && dist(hx, hy, smashOrb.x, smashOrb.y) < range + smashOrb.r) {
                smashOrb.hp--;
                burst(smashOrb.x, smashOrb.y, 12, '#facc15');
                playTone(760 + (3 - smashOrb.hp) * 180, 0.1, 'triangle', 0.15);
                if (smashOrb.hp <= 0) {
                    // MEGA STAR-BEAM ULTIMATE!
                    smashOrb = null;
                    orbTimer = 15;
                    beams.push({ y: f.y, dir: f.facing, x: f.x, life: 0.75, maxLife: 0.75 });
                    shakeT = 0.45;
                    playSweep(220, 1200, 0.45, 'sawtooth', 0.22);
                    safeSfx('fanfare');
                    addPopup(W / 2, 130, '🌟 MEGA STAR-BEAM!', '#facc15', 24);
                    const beamTargets = f.isPlayer ? enemies : (player ? [player] : []);
                    for (const e of beamTargets) {
                        e.pct += 55;
                        const kb = 420 * (1 + e.pct / 60);
                        e.vx = (e.x >= f.x ? 1 : -1) * kb;
                        e.vy = -340 - e.pct * 2.2;
                        e.stunT = 0.55;
                        burst(e.x, e.y, 20, '#38bdf8');
                    }
                }
            }

            const targets = f.isPlayer ? enemies : (player ? [player] : []);
            for (const t of targets) {
                if (t.invT > 0) continue;
                if (dist(hx, hy, t.x, t.y) < range + t.size * 0.42) {
                    const dmg = Math.round((10 + power * 18) * (f.tier === 2 ? 1.25 : 1));
                    t.pct += dmg;
                    const kb = (210 + power * 185) * (1 + t.pct / 62) * (t.tier === 2 ? 0.76 : 1);
                    const dir = t.x >= f.x ? 1 : -1;
                    t.vx = dir * kb;
                    t.vy = -(190 + power * 120) * (1 + t.pct / 95);
                    t.stunT = clamp(0.18 + t.pct * 0.0022, 0.18, 0.65);
                    shakeT = Math.max(shakeT, 0.12 + power * 0.14);
                    burst(t.x, t.y, 10 + Math.floor(power * 14), power > 0.5 ? '#facc15' : '#fb7185');
                    addPopup(t.x, t.y - 24, `+${dmg}%` + (power > 0.55 ? ' SMASH!' : ''), power > 0.55 ? '#facc15' : '#f8fafc', power > 0.55 ? 17 : 14);
                    playNoise(0.09, 0.16, 900);
                    playTone(180 + power * 200, 0.1, 'square', 0.14);
                    if (f.isPlayer) score += dmg * 3;
                }
            }
        }

        function stepFighter(f, dt) {
            if (f.atkT > 0) f.atkT -= dt;
            if (f.atkCd > 0) f.atkCd -= dt;
            if (f.stunT > 0) f.stunT -= dt;
            if (f.invT > 0) f.invT -= dt;
            if (f.dropT > 0) f.dropT -= dt;

            const prevBottom = f.y + f.size / 2;
            f.vy += GRAV * dt;
            f.x += f.vx * dt;
            f.y += f.vy * dt;
            f.vx *= f.onGround ? Math.pow(0.004, dt) : Math.pow(0.25, dt);
            f.onGround = false;

            // Platform landing
            if (f.vy >= 0) {
                for (const p of PLATFORMS) {
                    if (!p.solid && f.dropT > 0) continue;
                    if (f.x + f.size * 0.42 > p.x && f.x - f.size * 0.42 < p.x + p.w) {
                        if (prevBottom <= p.y + 8 && f.y + f.size / 2 >= p.y) {
                            f.y = p.y - f.size / 2;
                            f.vy = 0;
                            f.onGround = true;
                            f.jumps = 2;
                        }
                    }
                }
            }
        }

        function startBrawl() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; kos = 0; wave = 1; onlineWinner = 0;
            player = makeFighter(240, 290, true, 0);
            enemies = []; particles = []; beams = []; popups = [];
            smashOrb = null; orbTimer = 10; shakeT = 0;
            if (onlineRole !== 'none') {
                const n0 = (onlineRoster[0] && onlineRoster[0].name) ? String(onlineRoster[0].name).slice(0, 10) : 'P1 HOST';
                const n1 = (onlineRoster[1] && onlineRoster[1].name) ? String(onlineRoster[1].name).slice(0, 10) : 'P2 GUEST';
                player.name = n0;
                const p2 = makeFighter(480, 290, false, 1);
                p2.lives = 3; p2.invT = 1.5; p2.name = n1;
                enemies = [p2];
            } else {
                spawnWave(1);
            }
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud(onlineRole !== 'none'
                ? '🌐 2P SMASH DUEL! A/D Move • W Double-Jump • Space/Tap to Jab & SMASH! First to 3 KOs wins!'
                : 'A/D Move • W Double-Jump • Tap/Hold Space to Jab & SMASH! Break Smash Orbs!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ SMASH ARENA PAUSED', 'Press P or Resume to keep brawling!', '#38bdf8');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            timeT += dt;
            if (shakeT > 0) shakeT = Math.max(0, shakeT - dt);
            if (onlineRole === 'guest') {
                if (chargeHeld) localCharge = Math.min(1, localCharge + dt * 1.45);
                for (const b of beams) b.life -= dt;
                beams = beams.filter(b => b.life > 0);
                for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
                particles = particles.filter(p => p.life > 0);
                for (const pp of popups) { pp.y += pp.vy * dt; pp.life -= dt; }
                popups = popups.filter(p => p.life > 0);
                updateHud();
                return;
            }

            // Player control
            if (player.stunT <= 0) {
                let move = 0;
                if (keys['ArrowLeft'] || keys['a'] || keys['A']) move -= 1;
                if (keys['ArrowRight'] || keys['d'] || keys['D']) move += 1;
                if (ptrDown && Math.abs(ptrX - player.x) > 22) move = ptrX > player.x ? 1 : -1;
                if (move !== 0) {
                    player.vx += move * 1550 * dt;
                    player.vx = clamp(player.vx, -270, 270);
                    player.facing = move;
                }
                if (keys['ArrowDown'] || keys['s'] || keys['S']) player.dropT = 0.22;
                if (chargeHeld) player.charge = Math.min(1, player.charge + dt * 1.45);
            }
            stepFighter(player, dt);

            // Player Blast-zone KO check
            if (player.x < -45 || player.x > W + 45 || player.y > H + 50 || player.y < -85) {
                player.lives--;
                shakeT = 0.38;
                burst(clamp(player.x, 30, W - 30), clamp(player.y, 30, H - 30), 28, '#ef4444');
                playSweep(420, 80, 0.35, 'sawtooth', 0.2);
                if (player.lives <= 0) {
                    active = false;
                    if (raf) cancelAnimationFrame(raf);
                    if (onlineRole === 'host') {
                        onlineWinner = 2;
                        const p2Name = (enemies[0] && enemies[0].name) || 'Friend';
                        safeSfx('gameover');
                        updateHud(`🏆 ${p2Name} won the 2P Smash Duel!`);
                        draw(`🏆 ${p2Name} WINS!`, 'Press 🔄 Rematch in the live bar for another round!', '#f43f5e');
                        return;
                    }
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    const coins = Math.min(24, Math.floor(score / 180));
                    if (coins > 0) safeCoins(coins, 'Smash Arena KO Run!', ID, false);
                    safeSfx('gameover');
                    updateHud(`Game Over! ${kos} KOs across Wave ${wave}!`);
                    draw('🥊 KNOCKED OUT!', `KOs: ${kos} • Score: ${score} • Best: ${best} • Tap to rematch!`, '#fb7185');
                    return;
                }
                player.x = W / 2; player.y = 110; player.vx = 0; player.vy = 0; player.pct = 0; player.invT = 2.2;
                addPopup(W / 2, 140, '🔄 RESPAWN!', '#38bdf8', 18);
            }

            // Smash Orb spawner
            if (!smashOrb) {
                orbTimer -= dt;
                if (orbTimer <= 0) {
                    smashOrb = { x: 180, y: 150, vx: 65, hp: 3, r: 22, phase: 0 };
                    addPopup(W / 2, 95, '🌟 SMASH ORB APPEARED! HIT IT 3x!', '#facc15', 16);
                }
            } else {
                smashOrb.phase += dt * 3;
                smashOrb.x += smashOrb.vx * dt;
                smashOrb.y = 148 + Math.sin(smashOrb.phase) * 44;
                if (smashOrb.x > W - 120 || smashOrb.x < 120) smashOrb.vx = -smashOrb.vx;
            }

            // Enemy AI (or Online 2P Human Rival!)
            for (const e of enemies) {
                if (onlineRole === 'host') {
                    if (e.stunT <= 0) {
                        const mv = Number(guestInp.move) || 0;
                        if (mv !== 0) {
                            e.vx += mv * 1550 * dt;
                            e.vx = clamp(e.vx, -270, 270);
                            e.facing = mv > 0 ? 1 : -1;
                        }
                        if (guestInp.drop) e.dropT = 0.22;
                        e.charge = clamp(Number(guestInp.ch) || 0, 0, 1);
                    }
                    stepFighter(e, dt);
                    if (e.x < -45 || e.x > W + 45 || e.y > H + 50 || e.y < -85) {
                        e.lives--;
                        kos++;
                        shakeT = 0.36;
                        burst(clamp(e.x, 25, W - 25), clamp(e.y, 25, H - 25), 30, '#facc15');
                        playSweep(240, 920, 0.26, 'triangle', 0.2);
                        if (e.lives <= 0) {
                            active = false;
                            if (raf) cancelAnimationFrame(raf);
                            onlineWinner = 1;
                            safeCoins(20, 'Online 2P Smash Arena Win!', ID, false);
                            safeConfetti(28); safeSfx('fanfare');
                            updateHud(`🏆 ${player.name} won the 2P Smash Duel!`);
                            draw(`👑 ${player.name} WINS!`, '+20 Coins! Press 🔄 Rematch in the live bar!', '#fde047');
                            return;
                        }
                        e.x = W / 2; e.y = 110; e.vx = 0; e.vy = 0; e.pct = 0; e.invT = 2.2;
                        addPopup(W / 2, 140, `🔄 ${e.name} RESPAWN!`, '#f43f5e', 18);
                    }
                    continue;
                }
                if (e.stunT <= 0) {
                    const dx = player.x - e.x, dy = player.y - e.y;
                    // Recovery if off main stage!
                    if (e.x < 145 || e.x > 575 || e.y > 375) {
                        const homeDir = e.x < W / 2 ? 1 : -1;
                        e.vx += homeDir * 1200 * dt;
                        e.vx = clamp(e.vx, -240, 240);
                        if (e.vy > 40 && e.jumps > 0) { e.vy = -440; e.jumps--; }
                    } else {
                        const dir = dx >= 0 ? 1 : -1;
                        e.facing = dir;
                        if (Math.abs(dx) > 42) {
                            e.vx += dir * (e.tier === 1 ? 1250 : 950) * dt;
                            e.vx = clamp(e.vx, -225, 225);
                        }
                        if (dy < -55 && e.jumps > 0 && Math.random() < dt * 2.5) {
                            e.vy = -435; e.jumps--;
                        }
                        e.aiCd -= dt;
                        if (Math.abs(dx) < 58 && Math.abs(dy) < 42 && e.aiCd <= 0) {
                            performAttack(e, e.tier === 2 ? 0.65 : 0.25);
                            e.aiCd = rand(0.55, 1.05);
                        }
                    }
                }
                stepFighter(e, dt);

                // Enemy KO check
                if (e.x < -45 || e.x > W + 45 || e.y > H + 50 || e.y < -85) {
                    e.lives = 0;
                    kos++;
                    const pts = 250 + wave * 60 + (e.tier === 2 ? 200 : 0);
                    score += pts;
                    best = saveBestScore(BEST_KEY, score, ID + '-best');
                    shakeT = 0.34;
                    burst(clamp(e.x, 25, W - 25), clamp(e.y, 25, H - 25), 32, '#facc15');
                    addPopup(clamp(e.x, 90, W - 90), clamp(e.y, 70, H - 70), `💥 KO! +${pts}`, '#fde047', 21);
                    playSweep(240, 920, 0.26, 'triangle', 0.2);
                    safeCoins(2, 'Smash Arena KO!', ID, true);
                }
            }
            if (onlineRole === 'none') {
                enemies = enemies.filter(e => e.lives > 0);
                if (enemies.length === 0) {
                    safeConfetti(18);
                    spawnWave(wave + 1);
                }
            }

            for (const b of beams) b.life -= dt;
            beams = beams.filter(b => b.life > 0);
            for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt; }
            particles = particles.filter(p => p.life > 0);
            for (const pp of popups) { pp.y += pp.vy * dt; pp.life -= dt; }
            popups = popups.filter(p => p.life > 0);
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.save();
            if (shakeT > 0) ctx.translate(rand(-8, 8) * shakeT * 2.5, rand(-8, 8) * shakeT * 2.5);

            // Sky arena backdrop
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#0f172a'); bg.addColorStop(0.55, '#1e1b4b'); bg.addColorStop(1, '#312e81');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

            // Glowing nebula rings
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(W / 2, 230, 175 + Math.sin(timeT) * 8, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(W / 2, 230, 265, 0, Math.PI * 2); ctx.stroke();

            // Floating Platforms
            for (const p of PLATFORMS) {
                if (p.solid) {
                    const pg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + 42);
                    pg.addColorStop(0, '#38bdf8'); pg.addColorStop(0.3, '#1e293b'); pg.addColorStop(1, '#0f172a');
                    ctx.fillStyle = pg;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + p.w, p.y);
                    ctx.lineTo(p.x + p.w - 34, p.y + 44); ctx.lineTo(p.x + 34, p.y + 44);
                    ctx.closePath(); ctx.fill();
                    ctx.fillStyle = '#38bdf8'; ctx.fillRect(p.x, p.y, p.w, 5);
                } else {
                    rrect(ctx, p.x, p.y, p.w, p.h, 6);
                    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)'; ctx.fill();
                    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 2; ctx.stroke();
                }
            }

            // Smash Orb
            if (smashOrb) {
                ctx.save();
                ctx.translate(smashOrb.x, smashOrb.y);
                const gr = ctx.createRadialGradient(0, 0, 4, 0, 0, smashOrb.r + 12);
                gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#facc15'); gr.addColorStop(1, 'rgba(236,72,153,0)');
                ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, smashOrb.r + 12, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
                ctx.beginPath(); ctx.arc(0, 0, smashOrb.r, 0, Math.PI * 2); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-smashOrb.r, 2); ctx.lineTo(smashOrb.r, 2); ctx.moveTo(-4, -smashOrb.r); ctx.lineTo(-4, smashOrb.r); ctx.stroke();
                ctx.restore();
            }

            // Star-Beam Ultimate
            for (const b of beams) {
                const a = b.life / b.maxLife;
                const bh = 68 * a;
                ctx.fillStyle = `rgba(250, 204, 21, ${a * 0.8})`;
                ctx.fillRect(0, b.y - bh / 2, W, bh);
                ctx.fillStyle = `rgba(255, 255, 255, ${a})`;
                ctx.fillRect(0, b.y - bh * 0.25, W, bh * 0.5);
            }

            // Fighters
            const allF = player ? [player, ...enemies] : enemies;
            for (const f of allF) {
                ctx.save();
                if (f.invT > 0 && Math.floor(timeT * 18) % 2 === 0) ctx.globalAlpha = 0.5;
                // Charge aura
                if (f.charge > 0.1) {
                    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3 + f.charge * 4;
                    ctx.beginPath(); ctx.arc(f.x, f.y, f.size * 0.72 + f.charge * 10, 0, Math.PI * 2); ctx.stroke();
                }
                drawMiniCubie(ctx, f.x, f.y, f.size, {
                    useSkin: !!f.isPlayer,
                    stickers: f.stickers,
                    lookX: f.facing * 2.5,
                    rot: clamp(f.vx * 0.0008, -0.35, 0.35),
                    stroke: f.isPlayer ? '#fde047' : '#ffffff'
                });
                // Punch hitbox arc
                if (f.atkT > 0) {
                    ctx.fillStyle = f.isPlayer ? 'rgba(250, 204, 21, 0.72)' : 'rgba(251, 113, 133, 0.72)';
                    ctx.beginPath();
                    ctx.arc(f.x + f.facing * (f.size * 0.65), f.y, 18, 0, Math.PI * 2);
                    ctx.fill();
                }
                // Floating % above head
                ctx.fillStyle = f.pct > 120 ? '#ef4444' : f.pct > 60 ? '#facc15' : '#ffffff';
                ctx.font = '900 12px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`${Math.floor(f.pct)}%`, f.x, f.y - f.size * 0.68);
                ctx.restore();
            }

            // Particles & Popups
            for (const p of particles) {
                ctx.fillStyle = p.col; ctx.globalAlpha = clamp(p.life * 1.6, 0, 1);
                ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.font = `900 ${pp.size}px Outfit, sans-serif`;
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4; ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
            }

            // Bottom Smash-Style Damage Cards
            const cards = player ? [player, ...enemies.slice(0, 3)] : [];
            const cw = 136, gap = 14, totalW = cards.length * cw + Math.max(0, cards.length - 1) * gap;
            const startX = (W - totalW) / 2;
            for (let i = 0; i < cards.length; i++) {
                const c = cards[i], cx = startX + i * (cw + gap), cy = H - 52;
                rrect(ctx, cx, cy, cw, 42, 10);
                ctx.fillStyle = 'rgba(15, 23, 42, 0.86)'; ctx.fill();
                ctx.strokeStyle = c.isPlayer ? '#fde047' : '#f43f5e'; ctx.lineWidth = 2; ctx.stroke();
                ctx.fillStyle = '#cbd5e1'; ctx.font = '800 11px Outfit, sans-serif'; ctx.textAlign = 'left';
                const showDots = c.isPlayer || onlineRole !== 'none';
                ctx.fillText(c.name + (showDots ? ` ${'●'.repeat(Math.max(0, c.lives))}` : ''), cx + 10, cy + 14);
                ctx.fillStyle = c.pct > 130 ? '#ef4444' : c.pct > 65 ? '#facc15' : '#ffffff';
                ctx.font = '900 19px Outfit, sans-serif'; ctx.textAlign = 'right';
                ctx.fillText(`${Math.floor(c.pct)}%`, cx + cw - 10, cy + 31);
            }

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
            player = makeFighter(240, 345, true, 0);
            enemies = [makeFighter(480, 345, false, 0)];
            updateHud('Knock rivals off the floating arena! Higher % = bigger launch!');
            draw('🥊 CUBE SMASH ARENA!', 'A/D Move • W Double-Jump • Space/Click to Jab & Smash • Break Smash Orbs!', '#38bdf8');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { if (onlineRole === 'none') startBrawl(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            ptrDown = true; ptrX = pt.x; ptrY = pt.y;
            const myF = (onlineRole === 'guest' && enemies[0]) ? enemies[0] : player;
            if (myF && pt.y < myF.y - 45) {
                if (onlineRole === 'guest') { localJSeq++; playTone(540, 0.09, 'triangle', 0.12); }
                else if (player.jumps > 0) { player.vy = -450; player.jumps--; playTone(540, 0.09, 'triangle', 0.12); }
            } else {
                chargeHeld = true;
            }
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!ptrDown || !active || paused) return;
            const pt = getCanvasPoint(canvas, e);
            ptrX = pt.x; ptrY = pt.y;
        });
        window.addEventListener('pointerup', () => {
            if (ptrDown && active && !paused && chargeHeld) {
                if (onlineRole === 'guest') { localAPow = localCharge; localASeq++; localCharge = 0; }
                else { performAttack(player, player.charge); player.charge = 0; }
            }
            ptrDown = false; chargeHeld = false;
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
            if (!keys[e.key]) {
                if ((e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') && active && !paused) {
                    if (onlineRole === 'guest') { localJSeq++; playTone(540, 0.09, 'triangle', 0.12); }
                    else if (player && player.jumps > 0) { player.vy = -455; player.jumps--; playTone(540, 0.09, 'triangle', 0.12); }
                }
                if (e.key === ' ') {
                    if (!active && onlineRole === 'none') startBrawl();
                    else if (active && !paused) chargeHeld = true;
                }
            }
            keys[e.key] = true;
        });
        window.addEventListener('keyup', (e) => {
            keys[e.key] = false;
            if (e.key === ' ' && chargeHeld && active && !paused) {
                chargeHeld = false;
                if (onlineRole === 'guest') { localAPow = localCharge; localASeq++; localCharge = 0; }
                else if (player) { performAttack(player, player.charge); player.charge = 0; }
            }
        });

        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                allowMultiCount: false,
                allowLocal2P: false,
                soloLabel: '🤖 Solo vs Bots',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role === 'host' ? 'host' : 'guest';
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    guestInp = { move: 0, drop: false, jSeq: 0, aSeq: 0, aPow: 0, ch: 0 };
                    hostLastJ = 0; hostLastA = 0; localJSeq = 0; localASeq = 0; localAPow = 0; localCharge = 0;
                    startBrawl();
                },
                onStopMatch() { onlineRole = 'none'; onlineRoster = []; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onSolo() { onlineRole = 'none'; onlineRoster = []; startBrawl(); },
                packHostState() {
                    const p2 = enemies[0];
                    return {
                        p1: player ? [Math.round(player.x), Math.round(player.y), Math.round(player.vx), player.facing, Math.round(player.pct), player.lives, Number(player.atkT.toFixed(2)), Number(player.charge.toFixed(2)), Number(player.invT.toFixed(2)), player.name] : null,
                        p2: p2 ? [Math.round(p2.x), Math.round(p2.y), Math.round(p2.vx), p2.facing, Math.round(p2.pct), p2.lives, Number(p2.atkT.toFixed(2)), Number(p2.charge.toFixed(2)), Number(p2.invT.toFixed(2)), p2.name] : null,
                        orb: smashOrb ? [Math.round(smashOrb.x), Math.round(smashOrb.y), smashOrb.hp] : null,
                        over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.p1) && player) {
                        player.x = st.p1[0]; player.y = st.p1[1]; player.vx = st.p1[2]; player.facing = st.p1[3];
                        player.pct = st.p1[4]; player.lives = st.p1[5]; player.atkT = st.p1[6]; player.charge = st.p1[7]; player.invT = st.p1[8];
                        if (st.p1[9]) player.name = st.p1[9];
                    }
                    if (Array.isArray(st.p2) && enemies[0]) {
                        const p2 = enemies[0];
                        p2.x = st.p2[0]; p2.y = st.p2[1]; p2.vx = st.p2[2]; p2.facing = st.p2[3];
                        p2.pct = st.p2[4]; p2.lives = st.p2[5]; p2.atkT = st.p2[6]; p2.charge = st.p2[7]; p2.invT = st.p2[8];
                        if (st.p2[9]) p2.name = st.p2[9];
                    }
                    smashOrb = Array.isArray(st.orb) ? { x: st.orb[0], y: st.orb[1], vx: 0, hp: st.orb[2], r: 22, phase: timeT * 3 } : null;
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        const iWon = st.win === 2;
                        if (iWon) { safeCoins(20, 'Online 2P Smash Arena Win!', ID, false); safeConfetti(28); safeSfx('fanfare'); }
                        else safeSfx('gameover');
                        const wName = iWon ? ((enemies[0] && enemies[0].name) || 'YOU') : ((player && player.name) || 'HOST');
                        draw(iWon ? '👑 YOU WON!' : `🏆 ${wName} WINS!`, 'Press 🔄 Rematch in the live bar!', iWon ? '#fde047' : '#f43f5e');
                    }
                },
                packGuestInput() {
                    let move = 0;
                    if (keys['ArrowLeft'] || keys['a'] || keys['A']) move -= 1;
                    if (keys['ArrowRight'] || keys['d'] || keys['D']) move += 1;
                    const p2 = enemies[0];
                    if (ptrDown && p2 && Math.abs(ptrX - p2.x) > 22) move = ptrX > p2.x ? 1 : -1;
                    const drop = Boolean(keys['ArrowDown'] || keys['s'] || keys['S']);
                    return { move, drop, jSeq: localJSeq, aSeq: localASeq, aPow: Number(localAPow.toFixed(2)), ch: Number(localCharge.toFixed(2)) };
                },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    guestInp = inp;
                    const p2 = enemies[0];
                    if (!p2 || !active) return;
                    if (inp.jSeq && inp.jSeq > hostLastJ) {
                        hostLastJ = inp.jSeq;
                        if (p2.jumps > 0 && p2.stunT <= 0) { p2.vy = -455; p2.jumps--; playTone(540, 0.09, 'triangle', 0.12); }
                    }
                    if (inp.aSeq && inp.aSeq > hostLastA) {
                        hostLastA = inp.aSeq;
                        performAttack(p2, clamp(Number(inp.aPow) || 0, 0, 1));
                        p2.charge = 0;
                    }
                }
            });
        }

        wireButtons(ID, startBrawl, togglePause);
        registerGame(ID, {
            start: startBrawl, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 3: 🦇 CUBE SURVIVORS (VAMPIRE-SURVIVORS AUTO-WEAPON HORDE!)
    // =========================================================================
    (function initVampireGame() {
        const ID = 'vampire';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';

        const W = canvas.width, H = canvas.height;
        const BEST_KEY = 'cube_' + ID + '_best';

        const UPGRADE_POOL = [
            { id: 'orbit', name: '⚔️ Orbital Blades', desc: '+1 spinning blade & faster orbit', color: '#38bdf8' },
            { id: 'bolt', name: '⚡ Chain Lightning', desc: 'Zaps +1 extra enemy & shorter CD', color: '#facc15' },
            { id: 'boom', name: '🪃 Boomerang Cubes', desc: 'Throws extra piercing boomerang', color: '#4ade80' },
            { id: 'aura', name: '🔥 Fire Aura', desc: 'Bigger plasma ring & higher burn', color: '#fb7185' },
            { id: 'heal', name: '❤️ Nano Repair', desc: 'Heal +35 HP & +12% Move Speed', color: '#a855f7' }
        ];

        const CARD_RECTS = [
            { x: 64, y: 158, w: 184, h: 176 },
            { x: 268, y: 158, w: 184, h: 176 },
            { x: 472, y: 158, w: 184, h: 176 }
        ];

        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), elapsed = 0, kills = 0;
        let p = null, weapons = null, enemies = [], gems = [], booms = [], bolts = [], particles = [], popups = [];
        let spawnCd = 0, bossTimer = 30, boltCd = 0, boomCd = 0, auraTick = 0, orbitAng = 0;
        let levelChoices = null, keys = {}, dragActive = false, dragOrigin = null, dragVec = { x: 0, y: 0 };

        function updateHud(msg) {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', p ? 'Lv ' + p.lv : 'Lv 1');
            setElText(ID + '-stat3', '⏱ ' + Math.floor(elapsed) + 's');
            setElText(ID + '-best', best);
            if (msg !== undefined) setElText(ID + '-status', msg);
        }

        function addPopup(x, y, text, color = '#fde047') {
            popups.push({ x, y, text, color, life: 0.75, vy: -34 });
        }

        function spawnEnemy(isBoss = false) {
            const ang = rand(0, Math.PI * 2);
            const r = 410 + rand(20, 70);
            const x = p.x + Math.cos(ang) * r;
            const y = p.y + Math.sin(ang) * r;
            const scale = 1 + elapsed / 55;
            if (isBoss) {
                enemies.push({
                    x, y, hp: Math.round(280 * scale), maxHp: Math.round(280 * scale),
                    spd: 72 + elapsed * 0.25, size: 42, dmg: 22, xp: 60, isBoss: true,
                    hitT: 0, stickers: ['#facc15', '#ef4444', '#a855f7', '#f97316']
                });
                addPopup(p.x, p.y - 60, '👑 MINI-BOSS APPROACHING!', '#facc15');
                playSweep(180, 90, 0.35, 'sawtooth', 0.2);
                return;
            }
            const kind = Math.random();
            if (kind < 0.22 && elapsed > 12) {
                enemies.push({ x, y, hp: Math.round(38 * scale), maxHp: Math.round(38 * scale), spd: 66, size: 28, dmg: 14, xp: 10, hitT: 0, stickers: ['#f97316', '#ea580c', '#fbbf24', '#7c2d12'] });
            } else if (kind < 0.45 && elapsed > 20) {
                enemies.push({ x, y, hp: Math.round(14 * scale), maxHp: Math.round(14 * scale), spd: 128, size: 20, dmg: 10, xp: 8, hitT: 0, stickers: ['#ef4444', '#fb7185', '#991b1b', '#fde047'] });
            } else {
                enemies.push({ x, y, hp: Math.round(18 * scale), maxHp: Math.round(18 * scale), spd: 86 + elapsed * 0.3, size: 22, dmg: 8, xp: 6, hitT: 0, stickers: ['#a855f7', '#7e22ce', '#c084fc', '#38bdf8'] });
            }
        }

        function damageEnemy(e, dmg, knockX = 0, knockY = 0) {
            e.hp -= dmg;
            e.hitT = 0.1;
            e.x += knockX; e.y += knockY;
            if (e.hp <= 0) {
                e.dead = true;
                kills++;
                score += e.isBoss ? 500 : 25;
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                gems.push({ x: e.x, y: e.y, val: e.xp, gold: e.isBoss || e.xp >= 10 });
                for (let i = 0; i < (e.isBoss ? 24 : 7); i++) {
                    const a = rand(0, Math.PI * 2), s = rand(40, 180);
                    particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: rand(2.5, 5), col: e.stickers[0], life: 0.4 });
                }
                if (e.isBoss) {
                    p.hp = Math.min(p.maxHp, p.hp + 30);
                    safeCoins(5, 'Boss Defeated!', ID, false);
                    safeConfetti(22);
                    addPopup(e.x, e.y - 20, '👑 BOSS SLAIN! +500', '#facc15');
                }
            }
        }

        function openLevelUp() {
            const shuffled = UPGRADE_POOL.slice().sort(() => Math.random() - 0.5);
            levelChoices = shuffled.slice(0, 3);
            playSweep(440, 990, 0.22, 'triangle', 0.16);
            updateHud('⬆️ LEVEL UP! Click a power-up card or press 1, 2, or 3!');
        }

        function applyUpgrade(choice) {
            if (!choice) return;
            if (choice.id === 'orbit') weapons.orbit++;
            else if (choice.id === 'bolt') weapons.bolt++;
            else if (choice.id === 'boom') weapons.boom++;
            else if (choice.id === 'aura') weapons.aura++;
            else if (choice.id === 'heal') { p.hp = Math.min(p.maxHp, p.hp + 35); p.spd = Math.min(280, p.spd * 1.1); }
            levelChoices = null;
            playTone(880, 0.14, 'triangle', 0.15);
            addPopup(p.x, p.y - 34, choice.name + ' UP!', choice.color);
            updateHud('Survive the horde! Mini-bosses every 30s!');
            lastTs = performance.now();
        }

        function startVampire() {
            safeAudio();
            if (raf) cancelAnimationFrame(raf);
            pauseOthers(ID);
            active = true; paused = false;
            score = 0; elapsed = 0; kills = 0;
            p = { x: 0, y: 0, hp: 100, maxHp: 100, spd: 185, lv: 1, xp: 0, xpNeed: 24, hurtCd: 0 };
            weapons = { orbit: 2, bolt: 1, boom: 1, aura: 1 };
            enemies = []; gems = []; booms = []; bolts = []; particles = []; popups = [];
            spawnCd = 0.5; bossTimer = 30; boltCd = 1.2; boomCd = 1.6; auraTick = 0; orbitAng = 0;
            levelChoices = null; dragActive = false;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
            updateHud('WASD / Arrows / Drag to move! Auto-weapons fire automatically!');
            safeSfx('fanfare');
            lastTs = performance.now();
            raf = requestAnimationFrame(loop);
        }

        function togglePause() {
            if (!active) return;
            paused = !paused;
            const pBtn = document.getElementById('btn-' + ID + '-pause');
            if (paused) {
                if (raf) cancelAnimationFrame(raf);
                if (pBtn) { pBtn.classList.add('paused'); pBtn.textContent = '▶ Resume'; }
                safeSfx('pause');
                draw('⏸️ CUBE SURVIVORS PAUSED', 'Press P or Resume to keep surviving!', '#a855f7');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume');
                lastTs = performance.now();
                raf = requestAnimationFrame(loop);
            }
        }

        function update(dt) {
            if (levelChoices) return;
            elapsed += dt;
            if (p.hurtCd > 0) p.hurtCd -= dt;

            // Movement
            let mx = 0, my = 0;
            if (keys['ArrowLeft'] || keys['a'] || keys['A']) mx -= 1;
            if (keys['ArrowRight'] || keys['d'] || keys['D']) mx += 1;
            if (keys['ArrowUp'] || keys['w'] || keys['W']) my -= 1;
            if (keys['ArrowDown'] || keys['s'] || keys['S']) my += 1;
            if (dragActive) { mx = dragVec.x; my = dragVec.y; }
            const ml = Math.hypot(mx, my);
            if (ml > 0.05) {
                p.x += (mx / Math.max(1, ml)) * p.spd * dt;
                p.y += (my / Math.max(1, ml)) * p.spd * dt;
            }

            // Spawns
            spawnCd -= dt;
            if (spawnCd <= 0 && enemies.length < 75) {
                const batch = 1 + Math.floor(elapsed / 24);
                for (let i = 0; i < batch; i++) spawnEnemy(false);
                spawnCd = clamp(1.05 - elapsed * 0.007, 0.28, 1.05);
            }
            bossTimer -= dt;
            if (bossTimer <= 0) {
                spawnEnemy(true);
                bossTimer = 30;
            }

            // Weapon 1: Orbital Blades
            orbitAng += (2.8 + weapons.orbit * 0.35) * dt;
            const orbitR = 64 + weapons.orbit * 5;
            for (let i = 0; i < weapons.orbit; i++) {
                const a = orbitAng + (i * Math.PI * 2) / weapons.orbit;
                const bx = p.x + Math.cos(a) * orbitR, by = p.y + Math.sin(a) * orbitR;
                for (const e of enemies) {
                    if (!e.dead && dist(bx, by, e.x, e.y) < e.size * 0.6 + 13) {
                        damageEnemy(e, (20 + weapons.orbit * 5) * dt * 6, Math.cos(a) * 4, Math.sin(a) * 4);
                    }
                }
            }

            // Weapon 2: Chain Lightning
            boltCd -= dt;
            if (boltCd <= 0 && enemies.length > 0) {
                boltCd = Math.max(0.55, 1.75 - weapons.bolt * 0.22);
                const targets = [];
                let curX = p.x, curY = p.y;
                const used = new Set();
                for (let c = 0; c < weapons.bolt + 1; c++) {
                    let bestE = null, bestD = 260;
                    for (const e of enemies) {
                        if (e.dead || used.has(e)) continue;
                        const d = dist(curX, curY, e.x, e.y);
                        if (d < bestD) { bestD = d; bestE = e; }
                    }
                    if (!bestE) break;
                    used.add(bestE);
                    targets.push({ x1: curX, y1: curY, x2: bestE.x, y2: bestE.y });
                    damageEnemy(bestE, 22 + weapons.bolt * 9);
                    curX = bestE.x; curY = bestE.y;
                }
                if (targets.length > 0) {
                    bolts.push({ segs: targets, life: 0.22 });
                    playTone(960, 0.08, 'sawtooth', 0.09);
                }
            }

            // Weapon 3: Boomerang Cubes
            boomCd -= dt;
            if (boomCd <= 0 && enemies.length > 0) {
                boomCd = Math.max(0.75, 2.0 - weapons.boom * 0.18);
                let near = enemies[0], nd = 9999;
                for (const e of enemies) { const d = dist(p.x, p.y, e.x, e.y); if (d < nd) { nd = d; near = e; } }
                const baseA = Math.atan2(near.y - p.y, near.x - p.x);
                for (let i = 0; i < weapons.boom; i++) {
                    const a = baseA + (i - (weapons.boom - 1) / 2) * 0.35;
                    booms.push({ x: p.x, y: p.y, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340, age: 0, rot: 0 });
                }
                playSweep(380, 680, 0.1, 'triangle', 0.09);
            }
            for (const bm of booms) {
                bm.age += dt; bm.rot += 14 * dt;
                if (bm.age > 0.55) {
                    const a = Math.atan2(p.y - bm.y, p.x - bm.x);
                    bm.vx += Math.cos(a) * 980 * dt;
                    bm.vy += Math.sin(a) * 980 * dt;
                }
                bm.x += bm.vx * dt; bm.y += bm.vy * dt;
                for (const e of enemies) {
                    if (!e.dead && dist(bm.x, bm.y, e.x, e.y) < e.size * 0.6 + 12) {
                        damageEnemy(e, (14 + weapons.boom * 4) * dt * 8);
                    }
                }
            }
            booms = booms.filter(bm => bm.age < 2.2 && !(bm.age > 0.7 && dist(bm.x, bm.y, p.x, p.y) < 24));

            // Weapon 4: Fire Aura
            const auraR = 54 + weapons.aura * 14;
            auraTick -= dt;
            if (auraTick <= 0) {
                auraTick = 0.25;
                for (const e of enemies) {
                    if (!e.dead && dist(p.x, p.y, e.x, e.y) < auraR + e.size * 0.4) {
                        damageEnemy(e, 6 + weapons.aura * 4.5);
                    }
                }
            }

            // Enemy movement & player contact
            for (const e of enemies) {
                if (e.dead) continue;
                if (e.hitT > 0) e.hitT -= dt;
                const a = Math.atan2(p.y - e.y, p.x - e.x);
                e.x += Math.cos(a) * e.spd * dt;
                e.y += Math.sin(a) * e.spd * dt;
                if (dist(p.x, p.y, e.x, e.y) < e.size * 0.5 + 14 && p.hurtCd <= 0) {
                    p.hp -= e.dmg;
                    p.hurtCd = 0.45;
                    playNoise(0.1, 0.14, 520);
                    if (p.hp <= 0) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        best = saveBestScore(BEST_KEY, score, ID + '-best');
                        const coins = Math.min(25, Math.floor(score / 220));
                        if (coins > 0) safeCoins(coins, 'Cube Survivors Run!', ID, false);
                        safeSfx('gameover');
                        updateHud(`Survived ${Math.floor(elapsed)}s • ${kills} KOs • Level ${p.lv}!`);
                        draw('🦇 OVERRUN BY THE HORDE!', `Time: ${Math.floor(elapsed)}s • Score: ${score} • Best: ${best} • Tap to retry!`, '#fb7185');
                        return;
                    }
                }
            }
            enemies = enemies.filter(e => !e.dead);

            // XP Gems magnet & pickup
            for (const g of gems) {
                const d = dist(p.x, p.y, g.x, g.y);
                if (d < 125) {
                    const a = Math.atan2(p.y - g.y, p.x - g.x);
                    g.x += Math.cos(a) * 340 * dt;
                    g.y += Math.sin(a) * 340 * dt;
                }
                if (d < 20) {
                    g.taken = true;
                    p.xp += g.val;
                    score += g.val;
                    playTone(g.gold ? 1040 : 780, 0.06, 'sine', 0.08);
                    if (p.xp >= p.xpNeed) {
                        p.xp -= p.xpNeed;
                        p.lv++;
                        p.xpNeed = Math.round(p.xpNeed * 1.32 + 12);
                        openLevelUp();
                    }
                }
            }
            gems = gems.filter(g => !g.taken);

            for (const bt of bolts) bt.life -= dt;
            bolts = bolts.filter(bt => bt.life > 0);
            for (const pt of particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
            particles = particles.filter(pt => pt.life > 0);
            for (const pp of popups) { pp.y += pp.vy * dt; pp.life -= dt; }
            popups = popups.filter(pp => pp.life > 0);
            updateHud();
        }

        function draw(overlayTitle, overlaySub, accent) {
            ctx.fillStyle = '#090d1f';
            ctx.fillRect(0, 0, W, H);
            const camX = (p ? p.x : 0) - W / 2;
            const camY = (p ? p.y : 0) - H / 2;

            // Scrolling neon cyber grid
            const gs = 48;
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
            ctx.lineWidth = 1;
            const ox = ((-camX % gs) + gs) % gs;
            const oy = ((-camY % gs) + gs) % gs;
            for (let x = ox; x < W; x += gs) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
            for (let y = oy; y < H; y += gs) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

            ctx.save();
            ctx.translate(-camX, -camY);

            if (p) {
                // Fire Aura ring
                const auraR = 54 + weapons.aura * 14;
                const ag = ctx.createRadialGradient(p.x, p.y, auraR * 0.4, p.x, p.y, auraR);
                ag.addColorStop(0, 'rgba(244,63,94,0.03)');
                ag.addColorStop(0.8, 'rgba(244,63,94,0.22)');
                ag.addColorStop(1, 'rgba(251,146,60,0.45)');
                ctx.fillStyle = ag;
                ctx.beginPath(); ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(251,113,133,0.55)'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2); ctx.stroke();
            }

            // XP Gems
            for (const g of gems) {
                if (global.CubeProps?.draw(ctx, 'gem', g.x, g.y, 19, { colors: [g.gold ? '#ffc91f' : '#38bdf8'] })) continue;
                ctx.fillStyle = g.gold ? '#facc15' : '#38bdf8';
                ctx.beginPath();
                ctx.moveTo(g.x, g.y - 7); ctx.lineTo(g.x + 6, g.y); ctx.lineTo(g.x, g.y + 7); ctx.lineTo(g.x - 6, g.y);
                ctx.closePath(); ctx.fill();
            }

            // Enemies
            for (const e of enemies) {
                drawMiniCubie(ctx, e.x, e.y, e.size, {
                    stickers: e.hitT > 0 ? ['#ffffff', '#ffffff', '#ffffff', '#ffffff'] : e.stickers,
                    stroke: e.isBoss ? '#facc15' : '#0f172a', model: e.isBoss ? 'robot' : 'zombie', grow: 1.55, flip: p && p.x < e.x, colors: e.hitT > 0 ? ['#ffffff', '#ffffff'] : e.isBoss ? [e.stickers[0], '#ffd23a'] : ['#a9c98b', e.stickers[0]]
                });
                if (e.isBoss) {
                    ctx.fillStyle = '#0f172a'; ctx.fillRect(e.x - 28, e.y - 32, 56, 7);
                    ctx.fillStyle = '#ef4444'; ctx.fillRect(e.x - 28, e.y - 32, 56 * clamp(e.hp / e.maxHp, 0, 1), 7);
                }
            }

            // Boomerangs
            for (const bm of booms) {
                drawMiniCubie(ctx, bm.x, bm.y, 16, { rot: bm.rot, stickers: ['#4ade80', '#22d3ee', '#4ade80', '#ffffff'], face: false });
            }

            // Chain Lightning bolts
            for (const bt of bolts) {
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3.5;
                for (const s of bt.segs) {
                    const mx = (s.x1 + s.x2) / 2 + rand(-14, 14), my = (s.y1 + s.y2) / 2 + rand(-14, 14);
                    ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(mx, my); ctx.lineTo(s.x2, s.y2); ctx.stroke();
                }
            }

            // Orbital Blades & Player
            if (p) {
                const orbitR = 64 + weapons.orbit * 5;
                for (let i = 0; i < weapons.orbit; i++) {
                    const a = orbitAng + (i * Math.PI * 2) / weapons.orbit;
                    drawMiniCubie(ctx, p.x + Math.cos(a) * orbitR, p.y + Math.sin(a) * orbitR, 17, {
                        rot: a * 3, stickers: ['#38bdf8', '#ffffff', '#06b6d4', '#fde047'], face: false
                    });
                }
                drawMiniCubie(ctx, p.x, p.y, 30, {
                    useSkin: !(p.hurtCd > 0.3),
                    stickers: p.hurtCd > 0.3 ? ['#ef4444', '#ffffff', '#ef4444', '#ffffff'] : ['#22c55e', '#3b82f6', '#facc15', '#ef4444'],
                    stroke: '#ffffff'
                });
                // Player HP bar under feet
                ctx.fillStyle = 'rgba(15,23,42,0.85)'; ctx.fillRect(p.x - 22, p.y + 20, 44, 6);
                ctx.fillStyle = p.hp > 35 ? '#4ade80' : '#ef4444';
                ctx.fillRect(p.x - 22, p.y + 20, 44 * clamp(p.hp / p.maxHp, 0, 1), 6);
            }

            for (const pt of particles) {
                ctx.fillStyle = pt.col; ctx.globalAlpha = clamp(pt.life * 2.5, 0, 1);
                ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;
            ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of popups) {
                ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3; ctx.strokeText(pp.text, pp.x, pp.y);
                ctx.fillStyle = pp.color; ctx.fillText(pp.text, pp.x, pp.y);
            }
            ctx.restore();

            // Top XP Bar & Boss Countdown
            if (p) {
                ctx.fillStyle = 'rgba(15,23,42,0.82)'; ctx.fillRect(0, 0, W, 18);
                ctx.fillStyle = '#38bdf8'; ctx.fillRect(0, 0, W * clamp(p.xp / p.xpNeed, 0, 1), 18);
                ctx.fillStyle = '#ffffff'; ctx.font = '900 11px Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(`LV ${p.lv}  •  KILLS: ${kills}  •  NEXT BOSS: ${Math.ceil(bossTimer)}s`, W / 2, 13);
            }

            // Virtual joystick visual while dragging
            if (dragActive && dragOrigin) {
                ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(dragOrigin.x, dragOrigin.y, 44, 0, Math.PI * 2); ctx.stroke();
                ctx.fillStyle = 'rgba(56,189,248,0.6)';
                ctx.beginPath(); ctx.arc(dragOrigin.x + dragVec.x * 36, dragOrigin.y + dragVec.y * 36, 16, 0, Math.PI * 2); ctx.fill();
            }

            // On-canvas 3-Card Level Up Picker!
            if (levelChoices) {
                ctx.fillStyle = 'rgba(2,6,23,0.78)'; ctx.fillRect(0, 0, W, H);
                ctx.fillStyle = '#fde047'; ctx.font = '900 28px DynaPuff, Outfit, sans-serif'; ctx.textAlign = 'center';
                ctx.fillText('⬆️ LEVEL UP! PICK AN UPGRADE (1 / 2 / 3)', W / 2, 114);
                for (let i = 0; i < 3; i++) {
                    const c = levelChoices[i], rc = CARD_RECTS[i];
                    rrect(ctx, rc.x, rc.y, rc.w, rc.h, 14);
                    ctx.fillStyle = 'rgba(15,23,42,0.96)'; ctx.fill();
                    ctx.strokeStyle = c.color; ctx.lineWidth = 3; ctx.stroke();
                    ctx.fillStyle = c.color; ctx.font = '900 13px Outfit, sans-serif';
                    ctx.fillText(`KEY ${i + 1}`, rc.x + rc.w / 2, rc.y + 24);
                    ctx.fillStyle = '#ffffff'; ctx.font = '900 16px Outfit, sans-serif';
                    ctx.fillText(c.name, rc.x + rc.w / 2, rc.y + 72);
                    ctx.fillStyle = '#cbd5e1'; ctx.font = '700 12px Outfit, sans-serif';
                    ctx.fillText(c.desc.slice(0, 26), rc.x + rc.w / 2, rc.y + 114);
                    if (c.desc.length > 26) ctx.fillText(c.desc.slice(26), rc.x + rc.w / 2, rc.y + 134);
                    ctx.fillStyle = c.color; ctx.font = '800 12px Outfit, sans-serif';
                    ctx.fillText('CLICK TO EQUIP ▶', rc.x + rc.w / 2, rc.y + 158);
                }
            }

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
            p = { x: 0, y: 0, hp: 100, maxHp: 100, lv: 1, xp: 0, xpNeed: 24 };
            weapons = { orbit: 2, bolt: 1, boom: 1, aura: 1 };
            enemies = []; gems = []; levelChoices = null;
            updateHud('Move 360°, dodge the swarm, collect XP gems & upgrade auto-weapons!');
            draw('🦇 CUBE SURVIVORS!', 'WASD/Arrows or Drag to move • Auto-weapons fire • Pick upgrades on Level Up!', '#a855f7');
        }

        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startVampire(); return; }
            if (paused) { togglePause(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (levelChoices) {
                for (let i = 0; i < 3; i++) {
                    const rc = CARD_RECTS[i];
                    if (pt.x >= rc.x && pt.x <= rc.x + rc.w && pt.y >= rc.y && pt.y <= rc.y + rc.h) {
                        applyUpgrade(levelChoices[i]); return;
                    }
                }
                return;
            }
            dragActive = true; dragOrigin = pt; dragVec = { x: 0, y: 0 };
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!dragActive || !active || paused || levelChoices) return;
            const pt = getCanvasPoint(canvas, e);
            const dx = pt.x - dragOrigin.x, dy = pt.y - dragOrigin.y;
            const d = Math.hypot(dx, dy);
            dragVec = d > 6 ? { x: dx / Math.max(36, d), y: dy / Math.max(36, d) } : { x: 0, y: 0 };
        });
        window.addEventListener('pointerup', () => { dragActive = false; dragVec = { x: 0, y: 0 }; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
            keys[e.key] = true;
            if (levelChoices) {
                if (e.key === '1') applyUpgrade(levelChoices[0]);
                if (e.key === '2') applyUpgrade(levelChoices[1]);
                if (e.key === '3') applyUpgrade(levelChoices[2]);
            } else if (e.key === ' ' && !active) startVampire();
        });
        window.addEventListener('keyup', (e) => { keys[e.key] = false; });

        wireButtons(ID, startVampire, togglePause);
        registerGame(ID, {
            start: startVampire, togglePause,
            stop() { active = false; paused = false; if (raf) cancelAnimationFrame(raf); },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 4: 🐦 CUBE SLINGSHOT (PULL-BACK RUBBER BAND LAUNCH PHYSICS!)
    // =========================================================================
    (function initAngryGame() {
        const ID = 'angry';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const SLING_X = 132, SLING_Y = 345, GROUND_Y = 428;
        const BIRDS = [
            { kind: 'dash', col: '#facc15', name: '⚡ Dash Bird' },
            { kind: 'split', col: '#38bdf8', name: '🔵 Split-3 Bird' },
            { kind: 'bomb', col: '#1e293b', name: '💣 Bomb Bird' }
        ];
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), stage = 1, birdsLeft = 5, shake = 0;
        let drag = null, bird = null, extras = [], blocks = [], pigs = [], parts = [], pops = [];

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Stg ' + stage);
            setElText(ID + '-stat3', '🐦'.repeat(Math.max(0, birdsLeft)));
            setElText(ID + '-best', best);
        }
        function burst(x, y, col, n = 14) {
            for (let i = 0; i < n; i++) {
                const a = Math.random() * Math.PI * 2, s = 50 + Math.random() * 190;
                parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, r: 3 + Math.random() * 4, col, life: 0.55 });
            }
        }
        function buildFort(s) {
            blocks = []; pigs = []; extras = []; birdsLeft = 5; drag = null;
            const bx = 460 + (s % 2) * 30;
            const cols = Math.min(4, 2 + Math.floor(s / 2));
            for (let c = 0; c < cols; c++) {
                const x = bx + c * 62;
                blocks.push({ x, y: GROUND_Y - 56, w: 18, h: 56, hp: 50, mat: 'wood' });
                blocks.push({ x: x + 40, y: GROUND_Y - 56, w: 18, h: 56, hp: 50, mat: 'wood' });
                blocks.push({ x: x - 2, y: GROUND_Y - 72, w: 62, h: 16, hp: 35, mat: c % 2 ? 'glass' : 'wood' });
                pigs.push({ x: x + 29, y: GROUND_Y - 20, r: 16, hp: 30, vy: 0 });
                if (s >= 2 && c === 0) {
                    blocks.push({ x: x + 8, y: GROUND_Y - 122, w: 16, h: 50, hp: 35, mat: 'glass' });
                    blocks.push({ x: x + 36, y: GROUND_Y - 122, w: 16, h: 50, hp: 35, mat: 'glass' });
                    pigs.push({ x: x + 29, y: GROUND_Y - 90, r: 15, hp: 30, vy: 0 });
                }
            }
            spawnNextBird();
        }
        function spawnNextBird() {
            const cfg = BIRDS[(5 - birdsLeft) % BIRDS.length];
            bird = { x: SLING_X, y: SLING_Y, vx: 0, vy: 0, flying: false, used: false, r: 15, kind: cfg.kind, col: cfg.col, life: 5 };
            updateHud();
        }
        function activateAbility() {
            if (!bird || !bird.flying || bird.used) return;
            bird.used = true;
            if (bird.kind === 'dash') {
                bird.vx *= 1.85; bird.vy *= 0.5; playTone(760, 0.14, 'sawtooth', 0.15);
                pops.push({ x: bird.x, y: bird.y - 20, txt: '⚡ TURBO DASH!', col: '#fde047', life: 0.8 });
            } else if (bird.kind === 'split') {
                playTone(620, 0.12, 'triangle', 0.14);
                extras.push({ x: bird.x, y: bird.y, vx: bird.vx * 0.95, vy: bird.vy - 110, r: 11, col: '#38bdf8', life: 3.5 });
                extras.push({ x: bird.x, y: bird.y, vx: bird.vx * 0.95, vy: bird.vy + 110, r: 11, col: '#38bdf8', life: 3.5 });
                pops.push({ x: bird.x, y: bird.y - 20, txt: '🔵 TRIPLE SPLIT!', col: '#38bdf8', life: 0.8 });
            } else if (bird.kind === 'bomb') {
                shake = 0.35; safeSfx('explosion'); burst(bird.x, bird.y, '#f97316', 28);
                for (const b of blocks) if (Math.hypot(b.x + b.w / 2 - bird.x, b.y + b.h / 2 - bird.y) < 120) b.hp -= 120;
                for (const pg of pigs) if (Math.hypot(pg.x - bird.x, pg.y - bird.y) < 120) pg.hp -= 120;
                pops.push({ x: bird.x, y: bird.y - 24, txt: '💥 KABOOM!', col: '#f97316', life: 0.9 });
                bird.life = 0.05;
            }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; stage = 1; shake = 0; parts = []; pops = [];
            buildFort(1);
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
                safeSfx('pause'); draw('⏸️ SLINGSHOT PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function stepProj(pr, dt) {
            pr.vy += 580 * dt; pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
            if (pr.y + pr.r >= GROUND_Y) { pr.y = GROUND_Y - pr.r; pr.vy *= -0.45; pr.vx *= 0.72; }
            for (const b of blocks) {
                if (b.hp <= 0) continue;
                if (pr.x + pr.r > b.x && pr.x - pr.r < b.x + b.w && pr.y + pr.r > b.y && pr.y - pr.r < b.y + b.h) {
                    const spd = Math.hypot(pr.vx, pr.vy);
                    b.hp -= Math.max(24, spd * 0.13);
                    pr.vx *= 0.58; pr.vy *= 0.6;
                    playTone(220, 0.07, 'square', 0.1);
                    if (b.hp <= 0) { score += 45; burst(b.x + b.w / 2, b.y + b.h / 2, b.mat === 'glass' ? '#7dd3fc' : '#d97706', 10); }
                }
            }
            for (const pg of pigs) {
                if (pg.hp <= 0) continue;
                if (Math.hypot(pr.x - pg.x, pr.y - pg.y) < pr.r + pg.r + 4) {
                    pg.hp = 0; score += 150; shake = 0.2;
                    safeSfx('score'); safeCoins(4, 'Pig-Cube Popped!', ID);
                    burst(pg.x, pg.y, '#4ade80', 16);
                    pops.push({ x: pg.x, y: pg.y - 20, txt: '🐷 +150!', col: '#4ade80', life: 0.9 });
                }
            }
        }
        function update(dt) {
            if (shake > 0) shake = Math.max(0, shake - dt);
            if (bird && bird.flying) {
                stepProj(bird, dt);
                if (bird.life <= 0 || bird.x > W + 40 || (Math.hypot(bird.vx, bird.vy) < 18 && bird.y > GROUND_Y - 22)) {
                    birdsLeft--; bird = null;
                    if (pigs.some(pg => pg.hp > 0)) {
                        if (birdsLeft > 0) spawnNextBird();
                        else {
                            active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                            safeSfx('gameover'); draw('🐦 OUT OF BIRDS!', `Stage ${stage} • Score: ${score} • Tap to Retry!`, '#f87171');
                            return;
                        }
                    }
                }
            }
            for (let i = extras.length - 1; i >= 0; i--) {
                stepProj(extras[i], dt);
                if (extras[i].life <= 0 || extras[i].x > W + 40) extras.splice(i, 1);
            }
            // Falling gravity for unsupported pigs
            blocks = blocks.filter(b => b.hp > 0);
            for (const pg of pigs) {
                if (pg.hp <= 0) continue;
                const supported = pg.y + pg.r >= GROUND_Y - 2 || blocks.some(b => pg.x > b.x - 10 && pg.x < b.x + b.w + 10 && Math.abs((pg.y + pg.r) - b.y) < 10);
                if (!supported) {
                    pg.vy += 520 * dt; pg.y += pg.vy * dt;
                    if (pg.y + pg.r >= GROUND_Y) { pg.y = GROUND_Y - pg.r; if (pg.vy > 210) { pg.hp = 0; score += 150; burst(pg.x, pg.y, '#4ade80', 14); } pg.vy = 0; }
                }
            }
            pigs = pigs.filter(pg => pg.hp > 0);
            if (pigs.length === 0) {
                const bonus = 200 + birdsLeft * 80; score += bonus; stage++;
                safeCoins(12, `Slingshot Stage ${stage - 1} Clear!`, ID, false); safeConfetti(28);
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                pops.push({ x: W / 2, y: 120, txt: `🏆 FORT SMASHED +${bonus}!`, col: '#fde047', life: 1.4 });
                buildFort(stage);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            for (let i = parts.length - 1; i >= 0; i--) { const pt = parts[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 420 * dt; pt.life -= dt; if (pt.life <= 0) parts.splice(i, 1); }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 28 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            ctx.save();
            if (shake > 0) ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10);
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#0ea5e9'); g.addColorStop(0.75, '#7dd3fc'); g.addColorStop(1, '#15803d');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#16a34a'; ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
            // Slingshot fork
            ctx.strokeStyle = '#78350f'; ctx.lineWidth = 10; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(SLING_X, GROUND_Y); ctx.lineTo(SLING_X, SLING_Y + 26); ctx.lineTo(SLING_X - 16, SLING_Y - 8);
            ctx.moveTo(SLING_X, SLING_Y + 26); ctx.lineTo(SLING_X + 16, SLING_Y - 8); ctx.stroke();
            if (drag && bird && !bird.flying) {
                const vx = (SLING_X - bird.x) * 7.8, vy = (SLING_Y - bird.y) * 7.8;
                ctx.strokeStyle = '#451a03'; ctx.lineWidth = 4;
                ctx.beginPath(); ctx.moveTo(SLING_X - 14, SLING_Y - 6); ctx.lineTo(bird.x, bird.y); ctx.lineTo(SLING_X + 14, SLING_Y - 6); ctx.stroke();
                for (let k = 1; k <= 12; k++) {
                    const t = k * 0.085, px = bird.x + vx * t, py = bird.y + vy * t + 0.5 * 580 * t * t;
                    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(px, py, 3.5, 0, Math.PI * 2); ctx.fill();
                }
            }
            for (const b of blocks) {
                if (b.mat !== 'glass' && global.CubeProps?.fit(ctx, b.w > b.h * 1.6 || b.h > b.w * 1.6 ? 'brick' : 'crate', b.x + b.w / 2, b.y + b.h / 2, b.w > b.h || b.w * 1.6 >= b.h ? b.w : b.h, b.w > b.h || b.w * 1.6 >= b.h ? b.h : b.w, { colors: ['#b5743a'], angle: b.h > b.w * 1.6 ? Math.PI / 2 : 0 })) continue;
                ctx.fillStyle = b.mat === 'glass' ? 'rgba(125,211,252,0.82)' : '#b45309';
                ctx.strokeStyle = b.mat === 'glass' ? '#e0f2fe' : '#451a03'; ctx.lineWidth = 2;
                ctx.fillRect(b.x, b.y, b.w, b.h); ctx.strokeRect(b.x, b.y, b.w, b.h);
            }
            for (const pg of pigs) {
                drawMiniCubie(ctx, pg.x, pg.y, pg.r * 2, { body: '#22c55e', stickers: ['#4ade80', '#16a34a', '#86efac', '#15803d'], model: 'pig', colors: ['#62bd3e', '#8fdc62'], grow: 1.12 });
            }
            if (bird) drawMiniCubie(ctx, bird.x, bird.y, bird.r * 2, { useSkin: true, body: bird.col, stickers: ['#ef4444', '#fde047', '#ffffff', bird.col], model: 'bird', colors: [bird.col], grow: 1.25 });
            for (const ex of extras) drawMiniCubie(ctx, ex.x, ex.y, ex.r * 2, { useSkin: true, body: ex.col, stickers: ['#38bdf8', '#ffffff', '#0284c7', '#fde047'], model: 'bird', colors: [ex.col], grow: 1.25 });
            for (const pt of parts) { ctx.fillStyle = pt.col; ctx.fillRect(pt.x, pt.y, pt.r, pt.r); }
            ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#ef4444');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            if (bird && bird.flying) { activateAbility(); return; }
            const pt = getCanvasPoint(canvas, e);
            if (bird && Math.hypot(pt.x - bird.x, pt.y - bird.y) < 90) drag = pt;
        });
        canvas.addEventListener('pointermove', (e) => {
            if (!drag || !bird || bird.flying) return;
            const pt = getCanvasPoint(canvas, e);
            const dx = pt.x - SLING_X, dy = pt.y - SLING_Y, d = Math.hypot(dx, dy), maxD = 88;
            const sc = d > maxD ? maxD / d : 1;
            bird.x = SLING_X + dx * sc; bird.y = SLING_Y + dy * sc;
        });
        window.addEventListener('pointerup', () => {
            if (!drag || !bird || bird.flying) return;
            const dx = SLING_X - bird.x, dy = SLING_Y - bird.y;
            if (Math.hypot(dx, dy) > 14) {
                bird.vx = dx * 7.8; bird.vy = dy * 7.8; bird.flying = true; playTone(320, 0.14, 'triangle', 0.14);
            } else { bird.x = SLING_X; bird.y = SLING_Y; }
            drag = null;
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space') {
                e.preventDefault();
                if (!active) startGame();
                else if (bird && bird.flying) activateAbility();
                else if (bird) { bird.vx = 560; bird.vy = -340; bird.flying = true; }
            }
        });
        function renderIdle() { draw('🐦 CUBE SLINGSHOT', 'Drag cubie back & release to smash forts — tap mid-air for Power!', '#ef4444'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 5: 🎒 CUBE JETPACK JOYRIDE (NEON LAB JETPACK RUNNER!)
    // =========================================================================
    (function initJetpackGame() {
        const ID = 'jetpack';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), dist = 0, mech = false, inv = 0, hold = false;
        let p = { x: 140, y: H - 80, vy: 0 }, zappers = [], missiles = [], coins = [], bullets = [], spawnT = 0, misT = 3;

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', Math.floor(dist) + 'm');
            setElText(ID + '-stat3', mech ? '🤖 MECH!' : '🎒 JET');
            setElText(ID + '-best', best);
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; dist = 0; mech = false; inv = 0; hold = false;
            p = { x: 140, y: H - 80, vy: 0 }; zappers = []; missiles = []; coins = []; bullets = []; spawnT = 0.8; misT = 3.2;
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
                safeSfx('pause'); draw('⏸️ JETPACK PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            const spd = 280 + Math.min(260, dist * 0.28);
            dist += spd * dt * 0.04;
            score = Math.max(score, Math.floor(dist * 3));
            if (inv > 0) inv -= dt;
            p.vy += (hold ? -1120 : 980) * dt;
            p.vy = Math.max(-390, Math.min(430, p.vy));
            p.y += p.vy * dt;
            if (p.y < 52) { p.y = 52; p.vy = 0; }
            if (p.y > H - 56) { p.y = H - 56; p.vy = 0; }
            if (hold && Math.random() < 0.65) bullets.push({ x: p.x - 10 + (Math.random() - 0.5) * 12, y: p.y + 18, vy: 520 });

            spawnT -= dt;
            if (spawnT <= 0) {
                spawnT = Math.max(0.75, 1.45 - dist * 0.0005);
                const zy = 100 + Math.random() * (H - 200);
                zappers.push({ x: W + 60, y: zy, len: 55 + Math.random() * 45, ang: Math.random() * Math.PI, rot: Math.random() < 0.45 ? 1.8 : 0 });
                // Arc of coins + occasional Mech powerup
                for (let k = 0; k < 5; k++) coins.push({ x: W + 190 + k * 34, y: 120 + Math.sin(k * 0.7) * 80 + 80, mech: false });
                if (!mech && Math.random() < 0.14) coins.push({ x: W + 260, y: 140 + Math.random() * 200, mech: true });
            }
            misT -= dt;
            if (misT <= 0) {
                misT = Math.max(1.8, 3.8 - dist * 0.001);
                missiles.push({ x: W + 30, y: p.y, warn: 1.0, spd: spd * 1.9 });
            }
            const hitPlayer = () => {
                if (inv > 0) return false;
                if (mech) { mech = false; inv = 1.4; safeSfx('explosion'); updateHud(); return false; }
                active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeSfx('gameover'); draw('💥 ZAPPED IN THE LAB!', `Distance: ${Math.floor(dist)}m • Score: ${score} • Tap to Retry!`, '#f87171');
                return true;
            };
            for (let i = zappers.length - 1; i >= 0; i--) {
                const z = zappers[i]; z.x -= spd * dt; z.ang += z.rot * dt;
                if (z.x < -120) { zappers.splice(i, 1); continue; }
                const x1 = z.x - Math.cos(z.ang) * z.len, y1 = z.y - Math.sin(z.ang) * z.len;
                const x2 = z.x + Math.cos(z.ang) * z.len, y2 = z.y + Math.sin(z.ang) * z.len;
                const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
                const t = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / l2));
                if (Math.hypot(p.x - (x1 + t * dx), p.y - (y1 + t * dy)) < 22) { if (hitPlayer()) return; }
            }
            for (let i = missiles.length - 1; i >= 0; i--) {
                const m = missiles[i];
                if (m.warn > 0) { m.warn -= dt; m.y += (p.y - m.y) * Math.min(1, dt * 4); continue; }
                m.x -= m.spd * dt;
                if (m.x < -40) { missiles.splice(i, 1); continue; }
                if (Math.hypot(m.x - p.x, m.y - p.y) < 25) { missiles.splice(i, 1); if (hitPlayer()) return; }
            }
            for (let i = coins.length - 1; i >= 0; i--) {
                const c = coins[i]; c.x -= spd * dt;
                if (c.x < -30) { coins.splice(i, 1); continue; }
                if (Math.hypot(c.x - p.x, c.y - p.y) < 28) {
                    if (c.mech) { mech = true; safeSfx('fanfare'); score += 100; }
                    else { score += 15; safeCoins(1, 'Lab Coin', ID); playTone(760, 0.05, 'sine', 0.08); }
                    coins.splice(i, 1);
                }
            }
            for (let i = bullets.length - 1; i >= 0; i--) {
                bullets[i].y += bullets[i].vy * dt;
                if (bullets[i].y > H - 36) bullets.splice(i, 1);
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            updateHud();
        }
        function draw(ot, os, oc) {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 34, W, 34);
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(W, 34); ctx.moveTo(0, H - 34); ctx.lineTo(W, H - 34); ctx.stroke();
            for (const b of bullets) { ctx.fillStyle = '#fde047'; ctx.fillRect(b.x - 2, b.y, 4, 14); }
            for (const c of coins) {
                if (global.CubeProps?.draw(ctx, c.mech ? 'robot' : 'coin', c.x, c.y, c.mech ? 44 : 23, c.mech ? { colors: ['#ffc21a', '#2f6fe0'] } : undefined)) continue;
                if (c.mech) { ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🤖', c.x, c.y + 8); }
                else { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(c.x, c.y, 9, 0, Math.PI * 2); ctx.fill(); }
            }
            for (const z of zappers) {
                const x1 = z.x - Math.cos(z.ang) * z.len, y1 = z.y - Math.sin(z.ang) * z.len;
                const x2 = z.x + Math.cos(z.ang) * z.len, y2 = z.y + Math.sin(z.ang) * z.len;
                ctx.strokeStyle = '#facc15'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
                ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4; ctx.stroke();
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(x1, y1, 9, 0, Math.PI * 2); ctx.arc(x2, y2, 9, 0, Math.PI * 2); ctx.fill();
            }
            for (const m of missiles) {
                if (m.warn > 0) {
                    ctx.fillStyle = '#ef4444'; ctx.font = '900 22px Outfit, sans-serif'; ctx.textAlign = 'right';
                    ctx.fillText('⚠️ 🚀', W - 18, m.y + 8);
                } else {
                    if (global.CubeProps?.draw(ctx, 'missile', m.x, m.y, 56)) continue;
                    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.roundRect(m.x - 20, m.y - 8, 40, 16, 6); ctx.fill();
                }
            }
            if (!(inv > 0 && Math.floor(inv * 16) % 2 === 0)) {
                if (global.CubeProps?.ready()) { // two steel bottles and their fire
                    for (const s of [-1, 1]) global.CubeProps.bar(ctx, p.x - 22 + (s > 0 ? 5 : -4), p.y - 12, 8, 24, '#b8c2d2', { up: true });
                    const len = 14 + Math.random() * 12, fg = ctx.createLinearGradient(0, p.y + 12, 0, p.y + 12 + len); fg.addColorStop(0, '#fff6c8'); fg.addColorStop(0.4, 'rgba(255,170,40,0.9)'); fg.addColorStop(1, 'rgba(255,60,10,0)');
                    ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(p.x - 27, p.y + 12); ctx.lineTo(p.x - 18, p.y + 12 + len); ctx.lineTo(p.x - 9, p.y + 12); ctx.fill();
                }
                drawMiniCubie(ctx, p.x, p.y, mech ? 44 : 34, { model: mech ? 'robot' : undefined, grow: 1.35, colors: ['#ffc21a', '#2f6fe0'], useSkin: true, body: mech ? '#facc15' : '#0284c7', stickers: ['#38bdf8', '#fde047', '#ef4444', '#ffffff'] });
            }
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#38bdf8');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) { startGame(); return; } hold = true; });
        window.addEventListener('pointerup', () => { hold = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); if (!active) startGame(); else hold = true; }
        });
        window.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') hold = false; });
        function renderIdle() { draw('🎒 CUBE JETPACK JOYRIDE', 'Hold Click / Space to fly — dodge zappers & grab the 🤖 Mech!', '#38bdf8'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; hold = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 6: ⚔️ CUBE FRUIT SLICER (FAST SWIPE KATANA COMBOS!)
    // =========================================================================
    (function initFruitGame() {
        const ID = 'fruit';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const FRUITS = [
            { ico: '🍉', model: 'melon', col: '#ef4444', pts: 20 },
            { ico: '🍍', model: 'pineapple', col: '#facc15', pts: 25 },
            { ico: '🥝', model: 'kiwi', col: '#22c55e', pts: 20 },
            { ico: '🍇', model: 'grapes', col: '#a855f7', pts: 25 },
            { ico: '🍌', model: 'banana', col: '#fde047', pts: 40, freeze: true }
        ];
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), lives = 3, combo = 0, comboT = 0, freezeT = 0;
        let items = [], halves = [], trail = [], pops = [], spawnT = 0, slicing = false, juice = [], stains = [];
        const HALF = { melon: 'melonhalf', pineapple: 'pinehalf', kiwi: 'kiwihalf', grapes: 'grapes', banana: 'banana' }, JUICE = { melon: '#ff3b4a', pineapple: '#ffd23c', kiwi: '#8fd63a', grapes: '#9a4fd8', banana: '#fff0a8' }, BIG = { melon: 76, pineapple: 82, kiwi: 56, grapes: 68, banana: 74 };
        const model = (name, x, y, size, o) => !!(window.CubeProps && window.CubeProps.draw(ctx, name, x, y, size, o));
        function splash(it) { // juice flies away and leaves a stain on the wood
            const col = JUICE[it.model]; if (!col) return;
            for (let i = 0; i < 16; i++) { const a = Math.random() * 6.283, v = 60 + Math.random() * 250; juice.push({ x: it.x, y: it.y, vx: Math.cos(a) * v + it.vx * 0.4, vy: Math.sin(a) * v - 60, r: 2 + Math.random() * 4.5, col, life: 0.5 + Math.random() * 0.4 }); }
            stains.push({ x: it.x, y: it.y, col, life: 3.2, drops: Array.from({ length: 11 }, (_, i) => { const a = Math.random() * 6.283, d = i < 4 ? Math.random() * 12 : 14 + Math.random() * 30; return [Math.cos(a) * d, Math.sin(a) * d, i < 4 ? 12 + Math.random() * 9 : 2 + Math.random() * 5]; }) });
            if (stains.length > 9) stains.shift();
        }

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'x' + Math.max(1, combo));
            setElText(ID + '-stat3', '🍉'.repeat(Math.max(0, lives)));
            setElText(ID + '-best', best);
        }
        function spawnWave() {
            const cnt = 2 + Math.floor(Math.random() * 3);
            for (let i = 0; i < cnt; i++) {
                const isBomb = Math.random() < 0.16;
                const f = FRUITS[Math.floor(Math.random() * FRUITS.length)];
                const x = 90 + Math.random() * (W - 180);
                items.push({
                    x, y: H + 30, vx: (W / 2 - x) * (0.35 + Math.random() * 0.4), vy: -(540 + Math.random() * 170),
                    r: 26, bomb: isBomb, model: isBomb ? 'bomb' : f.model, turn: Math.random() * 6.28, spin: (Math.random() - 0.5) * 5, ico: isBomb ? '💣' : f.ico, col: isBomb ? '#ef4444' : f.col,
                    pts: f.pts, freeze: !isBomb && !!f.freeze, sliced: false
                });
            }
        }
        function sliceAt(pt) {
            trail.push({ x: pt.x, y: pt.y, life: 0.18 });
            let hitNow = 0;
            for (const it of items) {
                if (it.sliced) continue;
                if (Math.hypot(pt.x - it.x, pt.y - it.y) < it.r + 16) {
                    it.sliced = true;
                    if (it.bomb) {
                        active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                        safeSfx('explosion'); draw('💣 SLICED A BOMB!', `Score: ${score} • Best: ${best} • Tap to Retry!`, '#ef4444');
                        return;
                    }
                    hitNow++; combo++; comboT = 0.45;
                    const mult = combo >= 3 ? combo : 1;
                    const pts = it.pts * mult; score += pts;
                    if (it.freeze) { freezeT = 4.0; pops.push({ x: it.x, y: it.y - 24, txt: '❄️ FREEZE TIME!', col: '#38bdf8', life: 1.0 }); }
                    splash(it);
                    halves.push({ x: it.x - 8, y: it.y, vx: it.vx - 90, vy: it.vy - 40, col: it.col, life: 0.9, model: it.model, turn: it.turn, spin: -4 });
                    halves.push({ x: it.x + 8, y: it.y, vx: it.vx + 90, vy: it.vy - 40, col: it.col, life: 0.9, model: it.model, turn: it.turn + 2.6, spin: 4 });
                    playTone(500 + combo * 55, 0.08, 'triangle', 0.12);
                    pops.push({ x: it.x, y: it.y - 12, txt: combo >= 3 ? `⚔️ ${combo}x COMBO +${pts}!` : `+${pts}`, col: '#fde047', life: 0.75 });
                    if (combo >= 3) safeCoins(combo, `${combo}x Fruit Combo!`, ID);
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                    updateHud();
                }
            }
            if (hitNow > 0) safeSfx('score');
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; lives = 3; combo = 0; comboT = 0; freezeT = 0;
            items = []; halves = []; trail = []; pops = []; juice = []; stains = []; spawnT = 0.25;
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
                safeSfx('pause'); draw('⏸️ FRUIT SLICER PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            const sm = freezeT > 0 ? 0.5 : 1.0;
            if (freezeT > 0) freezeT -= dt;
            if (comboT > 0) { comboT -= dt; if (comboT <= 0) { combo = 0; updateHud(); } }
            spawnT -= dt * sm;
            if (spawnT <= 0) { spawnWave(); spawnT = Math.max(0.85, 1.65 - score * 0.0003); }
            for (let i = items.length - 1; i >= 0; i--) {
                const it = items[i];
                if (it.sliced) { items.splice(i, 1); continue; }
                it.x += it.vx * dt * sm; it.y += it.vy * dt * sm; it.vy += 580 * dt * sm; it.turn += it.spin * dt * sm;
                if (it.y > H + 55 && it.vy > 0) {
                    items.splice(i, 1);
                    if (!it.bomb) {
                        lives--; safeSfx('bonk'); updateHud();
                        if (lives <= 0) {
                            active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                            safeSfx('gameover'); draw('⚔️ 3 FRUITS DROPPED!', `Score: ${score} • Best: ${best} • Tap to Retry!`, '#f87171');
                            return;
                        }
                    }
                }
            }
            for (let i = halves.length - 1; i >= 0; i--) {
                const h = halves[i]; h.x += h.vx * dt; h.y += h.vy * dt; h.vy += 620 * dt; h.life -= dt; h.turn += h.spin * dt;
                if (h.life <= 0) halves.splice(i, 1);
            }
            for (let i = juice.length - 1; i >= 0; i--) { const j = juice[i]; j.x += j.vx * dt; j.y += j.vy * dt; j.vy += 700 * dt; j.life -= dt; if (j.life <= 0) juice.splice(i, 1); }
            for (let i = stains.length - 1; i >= 0; i--) { stains[i].life -= dt; if (stains[i].life <= 0) stains.splice(i, 1); }
            for (let i = trail.length - 1; i >= 0; i--) { trail[i].life -= dt; if (trail[i].life <= 0) trail.splice(i, 1); }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 30 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            ctx.fillStyle = freezeT > 0 ? '#0c4a6e' : '#1c1917'; ctx.fillRect(0, 0, W, H);
            for (let y = 0; y < H; y += 60) { ctx.strokeStyle = 'rgba(255,255,255,0.05)'; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
            for (const st of stains) { ctx.globalAlpha = Math.min(0.42, st.life * 0.3); ctx.fillStyle = st.col; for (const [a, b, q] of st.drops) { ctx.beginPath(); ctx.arc(st.x + a, st.y + b, q, 0, Math.PI * 2); ctx.fill(); } }
            ctx.globalAlpha = 1;
            for (const h of halves) { if (h.model && model(HALF[h.model], h.x, h.y, BIG[h.model] * (HALF[h.model] === h.model ? 0.7 : 0.92), { angle: h.turn })) continue; ctx.fillStyle = h.col; ctx.beginPath(); ctx.arc(h.x, h.y, 13, 0, Math.PI); ctx.fill(); }
            ctx.font = '38px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            for (const it of items) {
                if (it.bomb) { ctx.fillStyle = `rgba(255,60,40,${0.22 + 0.14 * Math.sin(it.turn * 9)})`; ctx.beginPath(); ctx.arc(it.x, it.y, 36, 0, Math.PI * 2); ctx.fill(); }
                if (it.model && model(it.model, it.x, it.y, it.bomb ? 58 : BIG[it.model], { angle: it.turn })) continue;
                ctx.fillStyle = it.col; ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
                ctx.fillText(it.ico, it.x, it.y + 2);
            }
            for (const j of juice) { ctx.globalAlpha = Math.min(1, j.life * 3); ctx.fillStyle = j.col; ctx.beginPath(); ctx.arc(j.x, j.y, j.r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(j.x - j.r * 0.3, j.y - j.r * 0.3, j.r * 0.3, 0, Math.PI * 2); ctx.fill(); }
            ctx.globalAlpha = 1; ctx.textBaseline = 'alphabetic';
            if (trail.length > 1) { // the blade: thin at the end, bright in the middle
                ctx.lineCap = 'round';
                for (const [w, c] of [[13, 'rgba(56,189,248,0.35)'], [7, 'rgba(186,230,253,0.85)'], [3, '#ffffff']]) for (let i = 1; i < trail.length; i++) { ctx.strokeStyle = c; ctx.lineWidth = w * (0.15 + 0.85 * i / trail.length); ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke(); }
            }
            ctx.font = '900 17px Outfit, sans-serif';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#22c55e');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) { startGame(); return; } slicing = true; sliceAt(getCanvasPoint(canvas, e)); });
        canvas.addEventListener('pointermove', (e) => { if (!slicing || !active || paused) return; sliceAt(getCanvasPoint(canvas, e)); });
        window.addEventListener('pointerup', () => { slicing = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space') {
                e.preventDefault();
                if (!active) startGame();
                else if (items.length) { const tgt = items.find(i => !i.bomb && !i.sliced); if (tgt) sliceAt({ x: tgt.x, y: tgt.y }); }
            }
        });
        function renderIdle() { draw('⚔️ CUBE FRUIT SLICER', 'Swipe fast across flying fruits for multi-slice Combos — avoid Bombs!', '#22c55e'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            _testStep(dt) { if (active) update(dt); },
            _testSlice() { for (const it of [...items]) if (!it.bomb && !it.sliced) sliceAt({ x: it.x, y: it.y }); return { halves, juice, stains }; }, reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 7: 🎱 CUBE 8-BALL POOL (VELVET TABLE CUE PHYSICS!)
    // =========================================================================
    (function initBilliardsGame() {
        const ID = 'billiards';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const TX = 48, TY = 44, TW = W - 96, TH = H - 88;
        const POCKETS = [
            { x: TX + 6, y: TY + 6 }, { x: TX + TW / 2, y: TY + 2 }, { x: TX + TW - 6, y: TY + 6 },
            { x: TX + 6, y: TY + TH - 6 }, { x: TX + TW / 2, y: TY + TH - 2 }, { x: TX + TW - 6, y: TY + TH - 6 }
        ];
        const BCOLS = ['#facc15', '#3b82f6', '#ef4444', '#a855f7', '#f97316', '#22c55e', '#ec4899', '#0f172a', '#06b6d4', '#84cc16'];
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), rack = 1, shots = 14, drag = null;
        let balls = [], pops = [];

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Rack ' + rack);
            setElText(ID + '-stat3', shots + ' Shots');
            setElText(ID + '-best', best);
        }
        function setupRack() {
            balls = [{ x: TX + 145, y: TY + TH / 2, vx: 0, vy: 0, r: 13, cue: true, col: '#ffffff', num: 0 }];
            let idx = 0;
            for (let row = 0; row < 4; row++) {
                for (let k = 0; k <= row; k++) {
                    balls.push({
                        x: TX + TW - 185 + row * 24,
                        y: TY + TH / 2 + (k - row / 2) * 27,
                        vx: 0, vy: 0, r: 13, cue: false, col: BCOLS[idx % BCOLS.length], num: idx + 1
                    });
                    idx++;
                }
            }
            shots = 15; updateHud();
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; rack = 1; drag = null; pops = []; setupRack();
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
                safeSfx('pause'); draw('⏸️ POOL PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function isMoving() { return balls.some(b => Math.hypot(b.vx, b.vy) > 6); }
        function update(dt) {
            const wasMoving = isMoving();
            for (const b of balls) {
                b.x += b.vx * dt; b.y += b.vy * dt;
                const fr = Math.pow(0.985, dt * 60);
                b.vx *= fr; b.vy *= fr;
                if (Math.hypot(b.vx, b.vy) < 6) { b.vx = 0; b.vy = 0; }
                if (b.x - b.r < TX + 10) { b.x = TX + 10 + b.r; b.vx = Math.abs(b.vx) * 0.85; }
                if (b.x + b.r > TX + TW - 10) { b.x = TX + TW - 10 - b.r; b.vx = -Math.abs(b.vx) * 0.85; }
                if (b.y - b.r < TY + 10) { b.y = TY + 10 + b.r; b.vy = Math.abs(b.vy) * 0.85; }
                if (b.y + b.r > TY + TH - 10) { b.y = TY + TH - 10 - b.r; b.vy = -Math.abs(b.vy) * 0.85; }
            }
            for (let i = 0; i < balls.length; i++) {
                for (let j = i + 1; j < balls.length; j++) {
                    const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
                    if (d > 0 && d < a.r + b.r) {
                        const nx = dx / d, ny = dy / d, ov = (a.r + b.r - d) / 2;
                        a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
                        const dot = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
                        if (dot > 0) {
                            a.vx -= dot * nx * 0.94; a.vy -= dot * ny * 0.94;
                            b.vx += dot * nx * 0.94; b.vy += dot * ny * 0.94;
                            playTone(420, 0.04, 'triangle', 0.09);
                        }
                    }
                }
            }
            for (let i = balls.length - 1; i >= 0; i--) {
                const b = balls[i];
                if (POCKETS.some(pk => Math.hypot(b.x - pk.x, b.y - pk.y) < 24)) {
                    if (b.cue) {
                        b.x = TX + 145; b.y = TY + TH / 2; b.vx = 0; b.vy = 0; safeSfx('bonk');
                        pops.push({ x: b.x, y: b.y - 20, txt: 'SCRATCH!', col: '#f87171', life: 0.9 });
                    } else {
                        balls.splice(i, 1); score += 100; shots = Math.min(18, shots + 1);
                        safeSfx('score'); safeCoins(4, 'Pool Ball Sunk!', ID);
                        pops.push({ x: b.x, y: b.y - 16, txt: '🎱 +100!', col: '#fde047', life: 0.9 });
                        if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                        updateHud();
                    }
                }
            }
            if (balls.length <= 1) {
                rack++; score += 300; safeCoins(15, 'Pool Rack Cleared!', ID, false); safeConfetti(30);
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                setupRack(); return;
            }
            if (wasMoving && !isMoving() && shots <= 0) {
                active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeSfx('gameover'); draw('🎱 OUT OF SHOTS!', `Rack ${rack} • Score: ${score} • Tap to Retry!`, '#10b981');
                return;
            }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 26 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            ctx.fillStyle = '#451a03'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#065f46'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 14;
            ctx.beginPath(); ctx.roundRect(TX, TY, TW, TH, 16); ctx.fill(); ctx.stroke();
            for (const pk of POCKETS) { ctx.fillStyle = '#020617'; ctx.beginPath(); ctx.arc(pk.x, pk.y, 18, 0, Math.PI * 2); ctx.fill(); }
            const cue = balls[0];
            if (drag && cue && !isMoving()) {
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
                ctx.beginPath(); ctx.moveTo(cue.x, cue.y); ctx.lineTo(cue.x + (cue.x - drag.x) * 2.2, cue.y + (cue.y - drag.y) * 2.2); ctx.stroke(); ctx.setLineDash([]);
            }
            for (const b of balls) {
                ctx.fillStyle = b.col; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                if (!b.cue) {
                    ctx.fillStyle = '#fff'; ctx.font = '800 10px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(String(b.num), b.x, b.y + 0.5);
                }
            }
            ctx.textBaseline = 'alphabetic'; ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#10b981');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            if (!isMoving()) drag = getCanvasPoint(canvas, e);
        });
        canvas.addEventListener('pointermove', (e) => { if (drag) drag = getCanvasPoint(canvas, e); });
        window.addEventListener('pointerup', () => {
            const cue = balls[0];
            if (!drag || !cue || isMoving()) return;
            const dx = cue.x - drag.x, dy = cue.y - drag.y, d = Math.min(160, Math.hypot(dx, dy));
            if (d > 10) {
                const sc = (d * 5.6) / (Math.hypot(dx, dy) || 1);
                cue.vx = dx * sc; cue.vy = dy * sc; shots--; playTone(320, 0.08, 'triangle', 0.14); updateHud();
            }
            drag = null;
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space') {
                e.preventDefault();
                if (!active) startGame();
                else if (!isMoving() && balls[0] && balls[1]) {
                    const a = Math.atan2(balls[1].y - balls[0].y, balls[1].x - balls[0].x);
                    balls[0].vx = Math.cos(a) * 620; balls[0].vy = Math.sin(a) * 620; shots--; updateHud();
                }
            }
        });
        function renderIdle() { draw('🎱 CUBE 8-BALL POOL', 'Pull back from the white Cue Ball & release to sink the rack!', '#10b981'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 8: 🚤 CUBE BUMPER BOATS (CHAOTIC WATER ARENA RAM BATTLE!)
    // =========================================================================
    (function initSubGame() {
        const ID = 'sub';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), wave = 1, shake = 0;
        let p = { x: 180, y: H / 2, vx: 0, vy: 0, hp: 5, boostT: 0, boostCd: 0, inv: 0 };
        let bots = [], buoys = [], pops = [];
        const keys = {};
        let ptr = { down: false, x: 180, y: H / 2 };
        let onlineRole = 'none', onlineSlot = 0, onlineRoster = [], onlineWinSlot = -1, onlineWinName = '';
        let guestInputs = Object.create(null), hostRamSeq = Object.create(null), localRamSeq = 0;

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', onlineRole !== 'none' ? `🌐 ${onlineRoster.length}P ARENA` : ('Wave ' + wave));
            const myB = (onlineRole === 'guest' && onlineSlot > 0) ? bots.find(b => b.humanSlot === onlineSlot) : p;
            setElText(ID + '-stat3', '❤️'.repeat(Math.max(0, myB ? myB.hp : 0)));
            setElText(ID + '-best', best);
        }
        function spawnWave(w) {
            bots = [];
            const humans = onlineRole !== 'none' ? Math.max(2, onlineRoster.length) : 1;
            const cnt = onlineRole !== 'none' ? Math.max(4, humans + 2) : Math.min(7, 2 + w);
            for (let i = 0; i < cnt; i++) {
                const a = (i / cnt) * Math.PI * 2;
                const isHum = onlineRole !== 'none' && i < humans - 1;
                const slot = isHum ? (i + 1) : 0;
                const rInfo = isHum ? onlineRoster[slot] : null;
                bots.push({
                    x: W / 2 + Math.cos(a) * 190, y: H / 2 + Math.sin(a) * 140,
                    vx: 0, vy: 0, r: 21,
                    col: ['#ef4444', '#f97316', '#a855f7', '#ec4899', '#22c55e', '#facc15'][i % 6],
                    humanSlot: slot,
                    name: isHum ? String((rInfo && rInfo.name) || ('Player ' + (slot + 1))).slice(0, 10) : ('Bot ' + (i + 1)),
                    hp: isHum ? 5 : 1, inv: isHum ? 1.0 : 0, boostT: 0, boostCd: 0
                });
            }
            buoys = [{ x: W / 2 + 120, y: 120 }, { x: W / 2 - 120, y: H - 120 }];
            updateHud();
        }
        function doRam() {
            if (!active || paused) return;
            if (onlineRole === 'guest') { localRamSeq++; playTone(520, 0.12, 'sawtooth', 0.14); return; }
            if (p.boostCd > 0 || p.hp <= 0) return;
            p.boostT = 0.28; p.boostCd = 0.85; playTone(520, 0.12, 'sawtooth', 0.14);
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; wave = 1; shake = 0; onlineWinSlot = -1; onlineWinName = '';
            p = { x: 180, y: H / 2, vx: 0, vy: 0, hp: 5, boostT: 0, boostCd: 0, inv: 0 };
            pops = []; spawnWave(1);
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
                safeSfx('pause'); draw('⏸️ BUMPER BOATS PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (shake > 0) shake -= dt;
            if (onlineRole === 'guest') {
                for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 26 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
                updateHud();
                return;
            }
            if (p.boostT > 0) p.boostT -= dt;
            if (p.boostCd > 0) p.boostCd -= dt;
            if (p.inv > 0) p.inv -= dt;
            const pull = (o) => {
                const dx = W / 2 - o.x, dy = H / 2 - o.y, d = Math.hypot(dx, dy) || 1;
                if (d < 110) { o.vx += (dx / d) * 160 * dt; o.vy += (dy / d) * 160 * dt; }
            };
            const isDanger = (o) => Math.hypot(o.x - W / 2, o.y - H / 2) < 34 || o.x < 34 || o.x > W - 34 || o.y < 34 || o.y > H - 34;

            if (p.hp > 0) {
                let mx = 0, my = 0;
                if (keys.ArrowLeft || keys.KeyA) mx -= 1;
                if (keys.ArrowRight || keys.KeyD) mx += 1;
                if (keys.ArrowUp || keys.KeyW) my -= 1;
                if (keys.ArrowDown || keys.KeyS) my += 1;
                if (ptr.down && !mx && !my) { const dx = ptr.x - p.x, dy = ptr.y - p.y, d = Math.hypot(dx, dy); if (d > 14) { mx = dx / d; my = dy / d; } }
                else if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
                const acc = p.boostT > 0 ? 1400 : 720;
                p.vx = (p.vx + mx * acc * dt) * Math.pow(0.92, dt * 60);
                p.vy = (p.vy + my * acc * dt) * Math.pow(0.92, dt * 60);
                p.x += p.vx * dt; p.y += p.vy * dt;
                pull(p);
                if (isDanger(p) && p.inv <= 0) {
                    p.hp--; p.inv = 1.1; p.x = 180; p.y = H / 2; p.vx = 0; p.vy = 0; safeSfx('bonk'); updateHud();
                    if (p.hp <= 0 && onlineRole === 'none') {
                        active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                        safeSfx('gameover'); draw('🚤 BOAT SUNK!', `Wave ${wave} • Score: ${score} • Best: ${best} • Tap to Retry!`, '#f87171');
                        return;
                    }
                }
            }
            for (let i = bots.length - 1; i >= 0; i--) {
                const b = bots[i];
                if (b.boostT > 0) b.boostT -= dt;
                if (b.boostCd > 0) b.boostCd -= dt;
                if (b.inv > 0) b.inv -= dt;
                if (b.humanSlot > 0) {
                    if (b.hp <= 0) continue;
                    const gi = guestInputs[b.humanSlot] || { mx: 0, my: 0 };
                    const acc = b.boostT > 0 ? 1400 : 720;
                    b.vx = (b.vx + (Number(gi.mx) || 0) * acc * dt) * Math.pow(0.92, dt * 60);
                    b.vy = (b.vy + (Number(gi.my) || 0) * acc * dt) * Math.pow(0.92, dt * 60);
                    b.x += b.vx * dt; b.y += b.vy * dt;
                    pull(b);
                } else {
                    const tgt = p.hp > 0 ? p : (bots.find(o => o.humanSlot > 0 && o.hp > 0) || p);
                    const dx = tgt.x - b.x, dy = tgt.y - b.y, d = Math.hypot(dx, dy) || 1;
                    b.vx = (b.vx + (dx / d) * (280 + wave * 25) * dt) * Math.pow(0.94, dt * 60);
                    b.vy = (b.vy + (dy / d) * (280 + wave * 25) * dt) * Math.pow(0.94, dt * 60);
                    pull(b); b.x += b.vx * dt; b.y += b.vy * dt;
                }
                if (p.hp > 0 && b.hp > 0) {
                    const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1;
                    if (d < 44) {
                        const nx = dx / d, ny = dy / d;
                        const pForce = p.boostT > 0 ? 520 : 280;
                        const bForce = b.boostT > 0 ? 520 : 180;
                        b.vx -= nx * pForce; b.vy -= ny * pForce;
                        p.vx += nx * bForce; p.vy += ny * bForce;
                        shake = 0.16; playTone(320, 0.08, 'triangle', 0.14);
                    }
                }
                if (b.humanSlot > 0 && b.hp > 0 && isDanger(b) && b.inv <= 0) {
                    b.hp--; b.inv = 1.1; b.x = W - 180; b.y = H / 2 + (b.humanSlot - 1) * 55; b.vx = 0; b.vy = 0;
                    safeSfx('bonk');
                    pops.push({ x: b.x, y: b.y - 16, txt: b.hp > 0 ? `💥 ${b.name} -1❤️` : `💀 ${b.name} SUNK!`, col: '#fb7185', life: 0.9 });
                    updateHud();
                } else if (!b.humanSlot && isDanger(b)) {
                    score += 120; safeSfx('explosion'); safeCoins(5, 'Bumper Boat KO!', ID);
                    pops.push({ x: b.x, y: b.y - 14, txt: '💥 SPLASH KO +120!', col: '#fde047', life: 0.9 });
                    bots.splice(i, 1);
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                    updateHud();
                }
            }
            // Boat-vs-boat bumps among bots & human rivals
            for (let i = 0; i < bots.length; i++) {
                const a = bots[i]; if (a.hp <= 0) continue;
                for (let j = i + 1; j < bots.length; j++) {
                    const b = bots[j]; if (b.hp <= 0) continue;
                    const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1;
                    if (d < 44) {
                        const nx = dx / d, ny = dy / d;
                        a.vx += nx * (b.boostT > 0 ? 480 : 220); a.vy += ny * (b.boostT > 0 ? 480 : 220);
                        b.vx -= nx * (a.boostT > 0 ? 480 : 220); b.vy -= ny * (a.boostT > 0 ? 480 : 220);
                    }
                }
            }
            for (let i = buoys.length - 1; i >= 0; i--) {
                if (p.hp > 0 && Math.hypot(p.x - buoys[i].x, p.y - buoys[i].y) < 30) {
                    score += 60; safeCoins(3, 'Golden Buoy!', ID); playTone(740, 0.09, 'sine', 0.12);
                    buoys.splice(i, 1); updateHud();
                }
            }
            if (onlineRole === 'host') {
                const aliveHumans = [];
                if (p.hp > 0) aliveHumans.push({ slot: 0, name: (onlineRoster[0] && onlineRoster[0].name) || 'Host' });
                for (const b of bots) if (b.humanSlot > 0 && b.hp > 0) aliveHumans.push({ slot: b.humanSlot, name: b.name });
                if (aliveHumans.length <= 1) {
                    active = false; if (raf) cancelAnimationFrame(raf);
                    const win = aliveHumans[0] || { slot: 0, name: 'Host' };
                    onlineWinSlot = win.slot; onlineWinName = win.name;
                    const iWon = win.slot === 0;
                    if (iWon) { safeCoins(20, 'Online Bumper Boats Win!', ID, false); safeConfetti(26); safeSfx('fanfare'); }
                    else safeSfx('gameover');
                    draw(iWon ? '👑 YOU WON THE ARENA!' : `🏆 ${win.name} WINS!`, 'Press 🔄 Rematch in the live bar!', iWon ? '#fde047' : '#38bdf8');
                    return;
                }
            } else if (bots.length === 0) {
                wave++; score += 150; safeCoins(10, 'Water Arena Clear!', ID, false); spawnWave(wave);
            }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 26 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        function draw(ot, os, oc) {
            ctx.save();
            if (shake > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
            ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 10; ctx.strokeRect(18, 18, W - 36, H - 36);
            // Center whirlpool
            ctx.fillStyle = '#082f49'; ctx.beginPath(); ctx.arc(W / 2, H / 2, 34, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(W / 2, H / 2, 50, performance.now() * 0.005, performance.now() * 0.005 + 4.5); ctx.stroke();
            for (const bu of buoys) { if (global.CubeProps?.draw(ctx, 'barrel', bu.x, bu.y, 34, { colors: ['#ffc21a'] })) continue; ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(bu.x, bu.y, 11, 0, Math.PI * 2); ctx.fill(); }
            for (const b of bots) {
                if (b.hp <= 0) continue;
                if (b.inv > 0 && Math.floor(b.inv * 16) % 2 === 0) continue;
                const isMe = onlineRole === 'guest' && b.humanSlot === onlineSlot;
                ctx.fillStyle = b.boostT > 0 ? '#fde047' : (isMe ? '#38bdf8' : b.col);
                if (!(global.CubeProps?.draw(ctx, 'ringboat', b.x, b.y, (b.r + 6) * 2.2, { colors: [ctx.fillStyle], angle: Math.sin(performance.now() * 0.001 + b.x * 0.01) * 0.3 }))) {
                ctx.beginPath(); ctx.arc(b.x, b.y, b.r + (b.humanSlot > 0 ? 4 : 3), 0, Math.PI * 2); ctx.fill();
                }
                drawMiniCubie(ctx, b.x, b.y, b.humanSlot > 0 ? 28 : 26, { useSkin: isMe, body: b.col, stickers: ['#fde047', '#ef4444', '#ffffff', '#0f172a'] });
                if (b.humanSlot > 0) {
                    const lbl = isMe ? `YOU ${'❤️'.repeat(Math.max(0, b.hp))}` : `👥 ${b.name}`;
                    ctx.font = '900 10px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillStyle = isMe ? '#0284c7' : '#d97706';
                    const tw = Math.max(48, lbl.length * 6.5 + 10);
                    ctx.beginPath(); ctx.roundRect(b.x - tw / 2, b.y - 38, tw, 14, 6); ctx.fill();
                    ctx.fillStyle = '#ffffff'; ctx.fillText(lbl, b.x, b.y - 27);
                }
            }
            if (p.hp > 0 && !(p.inv > 0 && Math.floor(p.inv * 16) % 2 === 0)) {
                ctx.fillStyle = p.boostT > 0 ? '#fde047' : '#38bdf8'; if (!(global.CubeProps?.draw(ctx, 'ringboat', p.x, p.y, 62, { colors: [ctx.fillStyle] }))) {
ctx.beginPath(); ctx.arc(p.x, p.y, 25, 0, Math.PI * 2); ctx.fill();
}
                drawMiniCubie(ctx, p.x, p.y, 28, { useSkin: onlineRole !== 'guest', body: '#0284c7', stickers: ['#00f0ff', '#fde047', '#22c55e', '#ffffff'] });
                if (onlineRole !== 'none') {
                    const isMe = onlineRole === 'host';
                    const hName = (onlineRoster[0] && onlineRoster[0].name) ? String(onlineRoster[0].name).slice(0, 10) : 'Host';
                    const lbl = isMe ? 'YOU' : `👥 ${hName}`;
                    ctx.font = '900 10px Outfit, sans-serif'; ctx.textAlign = 'center';
                    ctx.fillStyle = isMe ? '#0284c7' : '#d97706';
                    const tw = Math.max(40, lbl.length * 6.8 + 10);
                    ctx.beginPath(); ctx.roundRect(p.x - tw / 2, p.y - 38, tw, 14, 6); ctx.fill();
                    ctx.fillStyle = '#ffffff'; ctx.fillText(lbl, p.x, p.y - 27);
                }
            }
            ctx.font = '900 16px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#06b6d4');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) { startGame(); return; } ptr.down = true; const pt = getCanvasPoint(canvas, e); ptr.x = pt.x; ptr.y = pt.y; doRam(); });
        canvas.addEventListener('pointermove', (e) => { if (!ptr.down) return; const pt = getCanvasPoint(canvas, e); ptr.x = pt.x; ptr.y = pt.y; });
        window.addEventListener('pointerup', () => { ptr.down = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            keys[e.code] = true;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space') { e.preventDefault(); if (!active) startGame(); else doRam(); }
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
        function renderIdle() { draw('🚤 CUBE BUMPER BOATS', 'Turbo-Ram rival boats into the Whirlpool & Mine Walls!', '#06b6d4'); }
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                allowMultiCount: true,
                allowLocal2P: false,
                soloLabel: '🤖 Solo vs Bots',
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role === 'host' ? 'host' : 'guest';
                    onlineSlot = typeof ctxInfo.slot === 'number' ? ctxInfo.slot : (onlineRole === 'host' ? 0 : 1);
                    onlineRoster = Array.isArray(ctxInfo.roster) ? ctxInfo.roster.slice() : [];
                    guestInputs = Object.create(null); hostRamSeq = Object.create(null); localRamSeq = 0;
                    startGame();
                },
                onStopMatch() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; active = false; if (raf) { cancelAnimationFrame(raf); raf = null; } renderIdle(); },
                onSolo() { onlineRole = 'none'; onlineSlot = 0; onlineRoster = []; startGame(); },
                packHostState() {
                    return {
                        p: [Math.round(p.x), Math.round(p.y), p.hp, Number(p.boostT.toFixed(2)), Number(p.inv.toFixed(2))],
                        b: bots.map(b => [Math.round(b.x), Math.round(b.y), b.hp, b.humanSlot || 0, b.col, b.name, Number((b.boostT || 0).toFixed(2)), Number((b.inv || 0).toFixed(2))]),
                        bu: buoys.map(u => [Math.round(u.x), Math.round(u.y)]),
                        over: !active && onlineWinSlot >= 0, win: onlineWinSlot, wn: onlineWinName
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (Array.isArray(st.p)) { p.x = st.p[0]; p.y = st.p[1]; p.hp = st.p[2]; p.boostT = st.p[3]; p.inv = st.p[4]; }
                    if (Array.isArray(st.b)) {
                        bots = st.b.map(r => ({ x: r[0], y: r[1], vx: 0, vy: 0, r: 21, hp: r[2], humanSlot: r[3] || 0, col: r[4], name: r[5], boostT: r[6] || 0, inv: r[7] || 0, boostCd: 0 }));
                    }
                    if (Array.isArray(st.bu)) buoys = st.bu.map(u => ({ x: u[0], y: u[1] }));
                    updateHud();
                    if (st.over && active) {
                        active = false; if (raf) { cancelAnimationFrame(raf); raf = null; }
                        const iWon = st.win === onlineSlot;
                        if (iWon) { safeCoins(20, 'Online Bumper Boats Win!', ID, false); safeConfetti(26); safeSfx('fanfare'); }
                        else safeSfx('gameover');
                        draw(iWon ? '👑 YOU WON THE ARENA!' : `🏆 ${st.wn || 'HOST'} WINS!`, 'Press 🔄 Rematch in the live bar!', iWon ? '#fde047' : '#38bdf8');
                    }
                },
                packGuestInput() {
                    let mx = 0, my = 0;
                    if (keys.ArrowLeft || keys.KeyA) mx -= 1;
                    if (keys.ArrowRight || keys.KeyD) mx += 1;
                    if (keys.ArrowUp || keys.KeyW) my -= 1;
                    if (keys.ArrowDown || keys.KeyS) my += 1;
                    const myB = bots.find(b => b.humanSlot === onlineSlot);
                    if (ptr.down && !mx && !my && myB) {
                        const dx = ptr.x - myB.x, dy = ptr.y - myB.y, d = Math.hypot(dx, dy);
                        if (d > 14) { mx = dx / d; my = dy / d; }
                    } else if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
                    return { mx: Number(mx.toFixed(2)), my: Number(my.toFixed(2)), rSeq: localRamSeq };
                },
                applyGuestInput(inp, slot) {
                    if (!inp || onlineRole !== 'host') return;
                    const s = slot || 1;
                    guestInputs[s] = { mx: Number(inp.mx) || 0, my: Number(inp.my) || 0 };
                    if (inp.rSeq && inp.rSeq > (hostRamSeq[s] || 0)) {
                        hostRamSeq[s] = inp.rSeq;
                        const b = bots.find(o => o.humanSlot === s && o.hp > 0);
                        if (b && b.boostCd <= 0) { b.boostT = 0.28; b.boostCd = 0.85; playTone(520, 0.12, 'sawtooth', 0.14); }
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
    // GAME 9: ⛰️ HILL CLIMB CUBE (MONSTER TRUCK HILLS, FLIPS & FUEL!)
    // =========================================================================
    (function initClimbGame() {
        const ID = 'climb';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), fuel = 100, flipAccum = 0, flips = 0;
        let car = { x: 100, y: 260, vx: 0, vy: 0, ang: 0, vAng: 0, ground: false };
        let items = [], pops = [], gas = false, brake = false;

        function hillY(x) {
            return 345 + Math.sin(x * 0.0045) * 48 + Math.sin(x * 0.0115) * (24 + Math.min(34, x * 0.003));
        }
        function hillSlope(x) { return Math.atan2(hillY(x + 12) - hillY(x - 12), 24); }
        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', Math.max(0, Math.floor((car.x - 100) / 14)) + 'm');
            setElText(ID + '-stat3', `⛽ ${Math.max(0, Math.round(fuel))}%`);
            setElText(ID + '-best', best);
        }
        function ensureItems() {
            const far = items.length ? items[items.length - 1].x : 260;
            if (far < car.x + 1100) {
                for (let x = far + 160; x < car.x + 1300; x += 155) {
                    const isFuel = Math.floor(x / 155) % 4 === 0;
                    items.push({ x, y: hillY(x) - 34, fuel: isFuel, got: false });
                }
            }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; fuel = 100; flipAccum = 0; flips = 0; gas = false; brake = false;
            car = { x: 100, y: hillY(100) - 24, vx: 0, vy: 0, ang: 0, vAng: 0, ground: true };
            items = []; pops = []; ensureItems();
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
                safeSfx('pause'); draw('⏸️ HILL CLIMB PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            fuel -= (gas ? 5.8 : 3.2) * dt;
            if (fuel <= 0) {
                fuel = 0; active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeSfx('gameover'); draw('⛽ OUT OF FUEL!', `Score: ${score} • Flips: ${flips} • Tap to Retry!`, '#f59e0b');
                return;
            }
            if (gas) { car.vx += (car.ground ? 380 : 120) * dt; if (!car.ground) car.vAng -= 6.5 * dt; }
            if (brake) { car.vx -= (car.ground ? 300 : 80) * dt; if (!car.ground) car.vAng += 6.5 * dt; }
            car.vx = Math.max(-160, Math.min(460, car.vx * Math.pow(0.992, dt * 60)));
            car.vy += 680 * dt;
            car.x = Math.max(40, car.x + car.vx * dt);
            car.y += car.vy * dt;
            const gy = hillY(car.x) - 22;
            if (car.y >= gy) {
                if (!car.ground) {
                    const normA = Math.atan2(Math.sin(car.ang), Math.cos(car.ang));
                    if (Math.abs(normA) > 2.15) {
                        active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                        safeSfx('gameover'); draw('💥 FLIPPED UPSIDE DOWN!', `Score: ${score} • Flips: ${flips} • Tap to Retry!`, '#f87171');
                        return;
                    }
                    if (Math.abs(flipAccum) >= 5.2) {
                        flips++; score += 200; safeCoins(6, 'Monster Truck Flip!', ID); safeSfx('fanfare');
                        pops.push({ x: car.x, y: car.y - 45, txt: '🔄 RAD FLIP +200!', col: '#fde047', life: 1.0 });
                    }
                    flipAccum = 0;
                }
                car.y = gy; car.vy = 0; car.ground = true;
                const sl = hillSlope(car.x);
                car.ang += (sl - car.ang) * Math.min(1, dt * 12);
                car.vAng = 0;
                if (gas && car.vx > 240 && sl < -0.18) { car.vy = -210; car.ground = false; }
            } else {
                car.ground = false;
                car.vAng = Math.max(-6, Math.min(6, car.vAng * 0.96));
                car.ang += car.vAng * dt;
                flipAccum += car.vAng * dt;
            }
            const distPts = Math.max(0, Math.floor((car.x - 100) * 0.35));
            if (distPts > score) score = distPts;
            ensureItems();
            for (const it of items) {
                if (!it.got && Math.hypot(car.x - it.x, car.y - it.y) < 34) {
                    it.got = true;
                    if (it.fuel) {
                        fuel = 100; score += 50; playTone(620, 0.12, 'triangle', 0.15);
                        pops.push({ x: it.x, y: it.y - 20, txt: '⛽ FUEL FULL!', col: '#4ade80', life: 0.9 });
                    } else {
                        score += 25; safeCoins(2, 'Hill Coin', ID); playTone(780, 0.06, 'sine', 0.1);
                    }
                }
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 28 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
            updateHud();
        }
        function draw(ot, os, oc) {
            const camX = car.x - 210;
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#0f172a'); g.addColorStop(0.65, '#312e81'); g.addColorStop(1, '#1e293b');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.save(); ctx.translate(-camX, 0);
            ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.moveTo(camX - 20, H);
            for (let x = camX - 20; x <= camX + W + 40; x += 16) ctx.lineTo(x, hillY(x));
            ctx.lineTo(camX + W + 40, H); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 5; ctx.beginPath();
            for (let x = camX - 20; x <= camX + W + 40; x += 16) {
                if (x === camX - 20) ctx.moveTo(x, hillY(x)); else ctx.lineTo(x, hillY(x));
            }
            ctx.stroke();
            ctx.font = '24px sans-serif'; ctx.textAlign = 'center';
            for (const it of items) {
                if (it.got || it.x < camX - 40 || it.x > camX + W + 40) continue;
                ctx.fillText(it.fuel ? '⛽' : '🪙', it.x, it.y + 8);
            }
            ctx.save(); ctx.translate(car.x, car.y); ctx.rotate(car.ang);
            drawMiniCubie(ctx, 0, -14, 34, { useSkin: true, body: '#f59e0b', stickers: ['#fde047', '#ef4444', '#ffffff', '#0284c7'] });
            if (global.CubeProps?.fit(ctx, 'carside', 0, 6, 84, 38, { colors: ['#f2a413'] })) { ctx.restore(); ctx.save(); } else {
            ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(-18, 12, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(18, 12, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.restore();
            ctx.font = '900 17px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            ctx.restore();
            // On-canvas pedals
            ctx.fillStyle = brake ? '#ef4444' : 'rgba(239,68,68,0.6)'; ctx.beginPath(); ctx.roundRect(18, H - 62, 110, 44, 12); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '900 14px Outfit, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('◀ BRAKE', 73, H - 35);
            ctx.fillStyle = gas ? '#22c55e' : 'rgba(34,197,94,0.6)'; ctx.beginPath(); ctx.roundRect(W - 128, H - 62, 110, 44, 12); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.fillText('GAS ▶', W - 73, H - 35);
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
            if (pt.x < W / 2) brake = true; else gas = true;
        });
        window.addEventListener('pointerup', () => { gas = false; brake = false; });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space' && !active) { e.preventDefault(); startGame(); return; }
            if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); gas = true; }
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); brake = true; }
        });
        window.addEventListener('keyup', (e) => {
            if (e.code === 'ArrowRight' || e.code === 'KeyD') gas = false;
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') brake = false;
        });
        function renderIdle() { draw('⛰️ HILL CLIMB CUBE', 'Hold Right/Gas & Left/Brake to flip hills & grab ⛽ Fuel!', '#f59e0b'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; gas = false; brake = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 10: 🔦 LASER MIRROR QUEST (OPTICAL NEON RAYTRACE PUZZLE!)
    // =========================================================================
    (function initLaserGame() {
        const ID = 'laser';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        const COLS = 9, ROWS = 6, CS = 64, GX = 72, GY = 52;
        // 0=empty, 1='/', 2='\'', 3=wall, 4=gem
        const LEVELS = [
            { emit: { r: 1, c: 0, dir: 0 }, tgt: { r: 4, c: 8 }, mirrors: [[1, 4, 2], [4, 4, 1]], gems: [[2, 4]], walls: [[1, 6]] },
            { emit: { r: 0, c: 0, dir: 0 }, tgt: { r: 5, c: 8 }, mirrors: [[0, 6, 1], [3, 6, 2], [3, 2, 1], [5, 2, 2]], gems: [[3, 4], [5, 5]], walls: [[2, 4]] },
            { emit: { r: 5, c: 0, dir: 0 }, tgt: { r: 0, c: 8 }, mirrors: [[5, 3, 2], [2, 3, 1], [2, 7, 2], [0, 7, 1]], gems: [[3, 3], [2, 5]], walls: [[4, 5], [1, 5]] },
            { emit: { r: 2, c: 0, dir: 0 }, tgt: { r: 2, c: 8 }, mirrors: [[2, 2, 1], [0, 2, 2], [0, 6, 1], [4, 6, 2], [4, 4, 1], [2, 4, 2]], gems: [[0, 4], [4, 5]], walls: [[2, 3], [2, 5]] }
        ];
        const DR = [0, 1, 0, -1], DC = [1, 0, -1, 0]; // 0=R,1=D,2=L,3=U
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), stage = 1, timer = 45;
        let grid = [], emit = null, tgt = null, beamPts = [], solvedWait = 0;

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', 'Stg ' + stage);
            setElText(ID + '-stat3', Math.ceil(timer) + 's');
            setElText(ID + '-best', best);
        }
        function loadStage(s) {
            const lv = LEVELS[(s - 1) % LEVELS.length];
            emit = Object.assign({}, lv.emit); tgt = Object.assign({}, lv.tgt);
            grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
            for (const [r, c, m] of lv.mirrors) grid[r][c] = m; // starts scrambled!
            for (const [r, c] of lv.walls) grid[r][c] = 3;
            for (const [r, c] of lv.gems) grid[r][c] = 4;
            timer = Math.max(22, 46 - s * 2); solvedWait = 0;
            traceBeam(); updateHud();
        }
        function traceBeam() {
            beamPts = [];
            let r = emit.r, c = emit.c, dir = emit.dir, hitTgt = false, gemsHit = 0;
            beamPts.push({ x: GX + c * CS + CS / 2, y: GY + r * CS + CS / 2 });
            for (let step = 0; step < 50; step++) {
                r += DR[dir]; c += DC[dir];
                if (r < 0 || r >= ROWS || c < 0 || c >= COLS) break;
                beamPts.push({ x: GX + c * CS + CS / 2, y: GY + r * CS + CS / 2 });
                if (r === tgt.r && c === tgt.c) { hitTgt = true; break; }
                const cell = grid[r][c];
                if (cell === 3) break;
                if (cell === 4) gemsHit++;
                if (cell === 1) dir = [3, 2, 1, 0][dir]; // '/'
                if (cell === 2) dir = [1, 0, 3, 2][dir]; // '\'
            }
            if (hitTgt && solvedWait === 0 && active) {
                solvedWait = 0.65;
                const pts = 200 + Math.round(timer * 5) + gemsHit * 75;
                score += pts; safeSfx('fanfare'); safeCoins(10 + gemsHit * 3, `Laser Stage ${stage}!`, ID, false); safeConfetti(26);
                if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                updateHud();
            }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; stage = 1; loadStage(1);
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
                safeSfx('pause'); draw('⏸️ LASER QUEST PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            if (solvedWait > 0) {
                solvedWait -= dt;
                if (solvedWait <= 0) { stage++; loadStage(stage); }
                return;
            }
            timer -= dt;
            if (timer <= 0) {
                timer = 0; active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeSfx('gameover'); draw('🔦 REACTOR TIMED OUT!', `Stage ${stage} • Score: ${score} • Tap to Retry!`, '#ec4899');
                return;
            }
            updateHud();
        }
        function draw(ot, os, oc) {
            ctx.fillStyle = '#090d1e'; ctx.fillRect(0, 0, W, H);
            for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
                const x = GX + c * CS, y = GY + r * CS, cell = grid[r] ? grid[r][c] : 0;
                ctx.fillStyle = cell === 3 ? '#334155' : '#111827';
                ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.lineWidth = 1.5;
                ctx.fillRect(x, y, CS, CS); ctx.strokeRect(x, y, CS, CS);
                if (cell === 1 || cell === 2) {
                    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
                    ctx.beginPath();
                    if (cell === 1) { ctx.moveTo(x + 12, y + CS - 12); ctx.lineTo(x + CS - 12, y + 12); }
                    else { ctx.moveTo(x + 12, y + 12); ctx.lineTo(x + CS - 12, y + CS - 12); }
                    ctx.stroke();
                } else if (cell === 4) {
                    ctx.font = '24px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('💎', x + CS / 2, y + CS / 2);
                }
            }
            if (emit) {
                ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(GX + emit.c * CS + CS / 2, GY + emit.r * CS + CS / 2, 18, 0, Math.PI * 2); ctx.fill();
            }
            if (tgt) {
                ctx.fillStyle = solvedWait > 0 ? '#4ade80' : '#facc15';
                ctx.beginPath(); ctx.arc(GX + tgt.c * CS + CS / 2, GY + tgt.r * CS + CS / 2, 20, 0, Math.PI * 2); ctx.fill();
                ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                ctx.fillText('🎯', GX + tgt.c * CS + CS / 2, GY + tgt.r * CS + CS / 2);
            }
            if (beamPts.length > 1) {
                ctx.strokeStyle = '#ec4899'; ctx.lineWidth = 8; ctx.globalAlpha = 0.35;
                ctx.beginPath(); ctx.moveTo(beamPts[0].x, beamPts[0].y);
                for (let i = 1; i < beamPts.length; i++) ctx.lineTo(beamPts[i].x, beamPts[i].y);
                ctx.stroke(); ctx.globalAlpha = 1;
                ctx.strokeStyle = '#f9a8d4'; ctx.lineWidth = 3; ctx.stroke();
            }
            ctx.textBaseline = 'alphabetic';
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#ec4899');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!active) { startGame(); return; }
            if (solvedWait > 0) return;
            const pt = getCanvasPoint(canvas, e);
            const c = Math.floor((pt.x - GX) / CS), r = Math.floor((pt.y - GY) / CS);
            if (r >= 0 && r < ROWS && c >= 0 && c < COLS && (grid[r][c] === 1 || grid[r][c] === 2)) {
                grid[r][c] = grid[r][c] === 1 ? 2 : 1;
                playTone(540, 0.06, 'triangle', 0.12);
                traceBeam();
            }
        });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); }
            if (e.code === 'Space' && !active) { e.preventDefault(); startGame(); }
        });
        function renderIdle() { loadStage(1); draw('🔦 LASER MIRROR QUEST', 'Tap blue mirrors to rotate & route the Laser into 🎯 Target!', '#ec4899'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 11: 🤼 CUBE SUMO RING (TOP-DOWN DOJO RING-OUT BATTLE!)
    // =========================================================================
    (function initSumoGame() {
        const ID = 'sumo';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), round = 1, kos = 0, p1Wins = 0, p2Wins = 0, ringR = 195, shake = 0;
        let p = { x: W / 2 - 75, y: H / 2, vx: 0, vy: 0, r: 24, slamT: 0, slamCd: 0 };
        let foes = [], pops = [];
        const keys = {};
        let ptr = { down: false, id: null, x: W / 2, y: H / 2 };
        let ptr2 = { down: false, id: null, x: W / 2, y: H / 2 };
        let onlineRole = 'none', onlineWinner = 0, guestSlamSeq = 0, hostLastSlamSeq = 0;
        let guestMove = { mx: 0, my: 0 };
        const is2P = () => onlineRole !== 'none' || Boolean(global.Cube2P && global.Cube2P.isEnabled(ID));

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', is2P() ? `P1 ${p1Wins}-${p2Wins} P2` : ('Rd ' + round));
            setElText(ID + '-stat3', is2P() ? 'First to 3' : (kos + ' KOs'));
            setElText(ID + '-best', best);
        }
        function spawnRound(r) {
            ringR = 195; p.x = W / 2 - 70; p.y = H / 2; p.vx = 0; p.vy = 0; p.slamT = 0; p.slamCd = 0;
            foes = [];
            if (is2P()) {
                foes.push({
                    x: W / 2 + 70, y: H / 2, vx: 0, vy: 0, r: 24, mass: 1.0, boss: false,
                    col: '#dc2626', slamT: 0, slamCd: 0, isP2: true
                });
                updateHud();
                return;
            }
            const cnt = Math.min(5, 1 + Math.floor((r + 1) / 2));
            for (let i = 0; i < cnt; i++) {
                const isBoss = i === 0 && r % 3 === 0;
                const a = (i / cnt) * Math.PI * 2;
                foes.push({
                    x: W / 2 + Math.cos(a) * 85, y: H / 2 + Math.sin(a) * 85,
                    vx: 0, vy: 0, r: isBoss ? 32 : 23, mass: isBoss ? 1.55 : 1.0, boss: isBoss,
                    col: isBoss ? '#9333ea' : '#dc2626', slamT: 0, slamCd: 0, isP2: false
                });
            }
            updateHud();
        }
        function doSlam() {
            if (!active || paused || p.slamCd > 0) return;
            p.slamT = 0.24; p.slamCd = 0.72; playTone(260, 0.12, 'sawtooth', 0.16);
        }
        function doSlamP2() {
            const p2 = foes[0];
            if (!active || paused || !p2 || !p2.isP2 || p2.slamCd > 0) return;
            p2.slamT = 0.24; p2.slamCd = 0.72; playTone(220, 0.12, 'sawtooth', 0.16);
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; round = 1; kos = 0; p1Wins = 0; p2Wins = 0; shake = 0; pops = [];
            spawnRound(1);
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
                safeSfx('pause'); draw('⏸️ SUMO RING PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            const twoP = is2P();
            if (shake > 0) shake -= dt;
            if (onlineRole === 'guest') {
                for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 26 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
                return;
            }
            if (p.slamT > 0) p.slamT -= dt;
            if (p.slamCd > 0) p.slamCd -= dt;
            ringR = Math.max(108, ringR - 4.2 * dt);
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
            if (ptr.down && !mx && !my) { const dx = ptr.x - p.x, dy = ptr.y - p.y, d = Math.hypot(dx, dy); if (d > 10) { mx = dx / d; my = dy / d; } }
            else if (mx || my) { const l = Math.hypot(mx, my); mx /= l; my /= l; }
            const acc = p.slamT > 0 ? 1550 : 760;
            p.vx = (p.vx + mx * acc * dt) * Math.pow(0.91, dt * 60);
            p.vy = (p.vy + my * acc * dt) * Math.pow(0.91, dt * 60);
            p.x += p.vx * dt; p.y += p.vy * dt;

            if (Math.hypot(p.x - W / 2, p.y - H / 2) > ringR + 10) {
                if (twoP) {
                    p2Wins++;
                    safeSfx('explosion');
                    pops.push({ x: p.x, y: p.y - 16, txt: `💥 P2 RING-OUT! (${p1Wins}-${p2Wins})`, col: '#fb7185', life: 1.2 });
                    updateHud();
                    if (p2Wins >= 3) {
                        active = false;
                        onlineWinner = 2;
                        if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow(ID);
                        safeCoins(12, '2P Sumo Dojo Champion!', ID, false);
                        safeSfx('fanfare'); safeConfetti(28);
                        draw('🏆 PLAYER 2 WINS THE DOJO!', `Final Score: P1 ${p1Wins} - ${p2Wins} P2 • Tap for Rematch!`, '#fb7185');
                        return;
                    }
                    spawnRound(++round);
                    return;
                }
                active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeSfx('gameover'); draw('🤼 PUSHED OUT OF DOJO!', `Round ${round} • KOs: ${kos} • Score: ${score} • Tap to Retry!`, '#f87171');
                return;
            }
            for (let i = foes.length - 1; i >= 0; i--) {
                const f = foes[i];
                if (f.slamT > 0) f.slamT -= dt;
                if (f.slamCd > 0) f.slamCd -= dt;
                if (twoP && f.isP2) {
                    let m2x = 0, m2y = 0;
                    if (onlineRole === 'host') {
                        m2x = guestMove.mx; m2y = guestMove.my;
                    } else {
                        if (keys.ArrowLeft) m2x -= 1;
                        if (keys.ArrowRight) m2x += 1;
                        if (keys.ArrowUp) m2y -= 1;
                        if (keys.ArrowDown) m2y += 1;
                    }
                    if (ptr2.down && !m2x && !m2y) { const ddx = ptr2.x - f.x, ddy = ptr2.y - f.y, dd = Math.hypot(ddx, ddy); if (dd > 10) { m2x = ddx / dd; m2y = ddy / dd; } }
                    else if (m2x || m2y) { const ll = Math.hypot(m2x, m2y); m2x /= ll; m2y /= ll; }
                    const acc2 = f.slamT > 0 ? 1550 : 760;
                    f.vx = (f.vx + m2x * acc2 * dt) * Math.pow(0.91, dt * 60);
                    f.vy = (f.vy + m2y * acc2 * dt) * Math.pow(0.91, dt * 60);
                    f.x += f.vx * dt; f.y += f.vy * dt;
                } else {
                    const dxA = p.x - f.x, dyA = p.y - f.y, dA = Math.hypot(dxA, dyA) || 1;
                    f.vx = (f.vx + (dxA / dA) * (360 + round * 22) * dt) * Math.pow(0.92, dt * 60);
                    f.vy = (f.vy + (dyA / dA) * (360 + round * 22) * dt) * Math.pow(0.92, dt * 60);
                    f.x += f.vx * dt; f.y += f.vy * dt;
                }
                const dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy) || 1;
                if (d < p.r + f.r) {
                    const nx = dx / d, ny = dy / d, ov = (p.r + f.r - d) / 2;
                    p.x += nx * ov; p.y += ny * ov; f.x -= nx * ov; f.y -= ny * ov;
                    const pushF = (p.slamT > 0 ? 580 : 300) / f.mass;
                    const pushP = twoP ? (f.slamT > 0 ? 580 : 300) : (190 * f.mass);
                    f.vx -= nx * pushF; f.vy -= ny * pushF;
                    p.vx += nx * pushP; p.vy += ny * pushP;
                    shake = 0.16; playTone(200, 0.08, 'triangle', 0.16);
                }
                if (Math.hypot(f.x - W / 2, f.y - H / 2) > ringR + 10) {
                    if (twoP && f.isP2) {
                        p1Wins++; score += 150;
                        safeSfx('explosion');
                        pops.push({ x: f.x, y: f.y - 16, txt: `💥 P1 RING-OUT! (${p1Wins}-${p2Wins})`, col: '#38bdf8', life: 1.2 });
                        if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                        updateHud();
                        if (p1Wins >= 3) {
                            active = false;
                            onlineWinner = 1;
                            if (onlineRole === 'host' && global.CubeJoin) global.CubeJoin.pushNow(ID);
                            safeCoins(12, '2P Sumo Dojo Champion!', ID, false);
                            safeSfx('fanfare'); safeConfetti(28);
                            draw('🏆 PLAYER 1 WINS THE DOJO!', `Final Score: P1 ${p1Wins} - ${p2Wins} P2 • Tap for Rematch!`, '#38bdf8');
                            return;
                        }
                        spawnRound(++round);
                        return;
                    }
                    kos++; const pts = f.boss ? 280 : 120; score += pts;
                    safeSfx('explosion'); safeCoins(f.boss ? 12 : 5, 'Sumo Ring-Out!', ID);
                    pops.push({ x: f.x, y: f.y - 16, txt: `💥 RING-OUT +${pts}!`, col: '#fde047', life: 1.0 });
                    foes.splice(i, 1);
                    if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
                    updateHud();
                }
            }
            if (!twoP && foes.length === 0) { round++; score += 100; safeCoins(8, 'Sumo Round Win!', ID, false); spawnRound(round); }
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 26 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
        }
        const S = global.Block3D ? global.Block3D(ctx, W, H, { pitch: 0.70, fit: [W / 2 - 212, H / 2 - 212, W / 2 + 212, H / 2 + 212, 4, 104] }) : null;
        const place = (e) => { const q = getCanvasPoint(canvas, e); return S ? S.ground(q) : q; };
        // The dojo: a raised clay ring, wooden floor, people who watch, paper walls and lanterns
        function dojo() {
            const X = W / 2, Y = H / 2; S.sky('#2a1710', '#5a3420');
            S.face([[-160, -120, -26], [W + 160, -120, -26], [W + 160, -120, 330], [-160, -120, 330]], '#7a4a28');
            for (let i = 0; i < 12; i++) { const x = -150 + i * 88; S.face([[x, -119, 20], [x + 74, -119, 20], [x + 74, -119, 190], [x, -119, 190]], '#f6e8c8'); for (let k = 1; k < 3; k++) S.face([[x + k * 25 - 1.5, -118, 20], [x + k * 25 + 1.5, -118, 20], [x + k * 25 + 1.5, -118, 190], [x + k * 25 - 1.5, -118, 190]], '#6b3f20'); S.face([[x, -118, 100], [x + 74, -118, 100], [x + 74, -118, 104], [x, -118, 104]], '#6b3f20'); }
            S.planks(-160, -120, W + 160, H + 190, 26, ['#a9693a', '#9c5f33', '#b27342', '#a4653a']); 
            for (const [z, y] of [[34, -92], [18, -62], [2, -32]]) { S.box(X, y, -26, 330, 15, z * 0.5 + 13, '#7c2d2d'); S.crowd(S.row(X - 320, y, X + 320, y, z, 26, 0.95), y + 200); }
            for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const x = X + s * (282 + k * 34); S.crowd(S.row(x, 40, x, H + 20, k * 14 - 8, 12, 0.95), 40 + k + s); }
            S.box(X, Y, -26, 232, 222, 13, '#96612f'); S.face(S.flat(X - 232, Y - 222, X + 232, Y + 222, 0), '#a8713f'); S.specks(X - 230, Y - 220, X + 230, Y + 220, 620, ['rgba(120,70,20,0.16)', 'rgba(255,236,190,0.22)', 'rgba(90,50,16,0.12)'], 4, 5);
            S.many([S.flat(X - 232, Y - 222, X + 232, Y - 216, 0.4), S.flat(X - 232, Y + 216, X + 232, Y + 222, 0.4), S.flat(X - 232, Y - 222, X - 226, Y + 222, 0.4), S.flat(X + 226, Y - 222, X + 232, Y + 222, 0.4)], '#f3dca4');
        }
        function draw(ot, os, oc) {
            const twoP = is2P();
            if (!S) { if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#fbbf24'); return; }
            S.begin(); if (shake > 0) ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9);
            S.still('dojo', dojo);
            const X = W / 2, Y = H / 2; S.face(S.disc(X, Y, 0.6, ringR, 56), '#c08a55'); S.band(X, Y, 0.8, ringR * 0.50, ringR * 0.52, 'rgba(255,240,210,0.55)');
            S.line(X - 26, Y - 20, X - 26, Y + 20, 6, '#fffaf0', 0.9); S.line(X + 26, Y - 20, X + 26, Y + 20, 6, '#fffaf0', 0.9);
            // the ring of rice straw gets smaller, so the bales come nearer
            const n = Math.round(ringR / 6.4); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, x = X + Math.cos(a) * (ringR + 6), y = Y + Math.sin(a) * (ringR + 6); S.add(x, y, 3, () => S.box(x, y, 0, 6, ringR * Math.PI / n * 0.94, 3.6, i % 2 ? '#e9cf86' : '#dcbd6c', null, a)); }
            for (const [a, c] of [[0.4, '#ef4444'], [1.25, '#f8fafc'], [1.9, '#facc15'], [2.74, '#38bdf8']]) { const x = X + Math.cos(a) * 236, y = Y - 250; S.add(x, y, 80, () => { const t = Math.sin(S.clock * 1.6 + a) * 2; S.ball(x + t, y, 92, 13, c, 1.2); S.box(x + t, y, 104, 6, 6, 2, '#1f1410'); S.box(x + t, y, 76, 5, 5, 2, '#1f1410'); }); }
            const man = (f, me, look, belt, name) => S.person({ x: f.x, y: f.y, me, look, bare: true, belly: true, belt, shoes: f.boss ? '#e8b080' : '#ffd2a0', wide: 1.5, deep: 1.6, size: f.r / 14, hat: f.boss ? 'horns' : 'topknot', skin: f.boss ? '#e8b080' : '#ffd2a0', pose: f.slamT > 0 ? 'push' : 'guard', lean: f.slamT > 0 ? 0.42 : 0.14, mad: f.boss, stance: 0.16, name, nameCol: me ? '#a5e3ff' : '#ffb4bd', face: f === p && foes[0] ? Math.atan2(near(f).y - f.y, near(f).x - f.x) : Math.atan2(p.y - f.y, p.x - f.x) }, f);
            const near = (f) => foes.reduce((q, g) => (Math.hypot(g.x - f.x, g.y - f.y) < Math.hypot(q.x - f.x, q.y - f.y) ? g : q), foes[0]);
            foes.forEach((f, i) => man(f, false, f.boss ? 2 : i + 1, f.boss ? '#9333ea' : '#dc2626', twoP && f.isP2 ? 'P2 (Arrows+Enter)' : f.boss ? 'YOKOZUNA' : ''));
            man(p, true, 0, '#1d4ed8', twoP ? 'P1 (WASD+Space)' : '');
            for (const f of [p, ...foes]) if (f.slamT > 0) S.add(f.x, f.y, 2, () => { for (let k = 0; k < 6; k++) S.ball(f.x - f.vx * 0.05 * k + Math.sin(k * 5 + S.clock * 20) * 9, f.y - f.vy * 0.05 * k + Math.cos(k * 7) * 9, 5 + k, 5 + k * 0.7, '#ead2a2'); });
            S.end();
            ctx.save(); for (const pp of pops) S.words(pp.txt, pp.x, pp.y, 66, 20, pp.col); ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#fbbf24');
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
                guestSlamSeq++; if (global.CubeJoin) global.CubeJoin.pushNow(ID); return;
            }
            if (onlineRole === 'none' && is2P() && pt.x >= W / 2) {
                ptr2.down = true; ptr2.id = e.pointerId; ptr2.x = pt.x; ptr2.y = pt.y; doSlamP2();
            } else {
                ptr.down = true; ptr.id = e.pointerId; ptr.x = pt.x; ptr.y = pt.y; doSlam();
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
                    else if (!e.repeat) { guestSlamSeq++; if (global.CubeJoin) global.CubeJoin.pushNow(ID); }
                }
                if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
                return;
            }
            if (onlineRole === 'host') {
                if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') {
                    e.preventDefault(); if (!active && global.CubeJoin) global.CubeJoin.rematch(); else doSlam();
                }
                if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
                return;
            }
            if (e.code === 'Space' || (is2P() && e.code === 'KeyF')) { e.preventDefault(); if (!active) startGame(); else doSlam(); }
            if (is2P() && (e.code === 'Enter' || e.code === 'Slash')) { e.preventDefault(); if (!active) startGame(); else doSlamP2(); }
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault();
        });
        window.addEventListener('keyup', (e) => { keys[e.code] = false; });
        function renderIdle() {
            draw(
                is2P() ? '🤼 SUMO RING — 2 PLAYERS!' : '🤼 CUBE SUMO RING',
                is2P() ? 'P1: WASD + Space Slam vs P2: Arrows + Enter Slam • First to 3 Ring-Outs!' : 'Power-Slam rival Sumo Cubes out of the shrinking dojo ring!',
                '#fbbf24'
            );
        }
        if (global.Cube2P) global.Cube2P.mountToggle(ID, () => {
            setElText(ID + '-status', is2P()
                ? '👥 2P SUMO DUEL! P1: WASD + Space Slam vs P2: Arrows + Enter Slam — First to 3 KOs!'
                : '🤼 Power-Slam rival Sumo Cubes out of the shrinking dojo ring!');
            if (!active) renderIdle(); else { spawnRound(1); updateHud(); draw(); }
        });
        if (global.CubeJoin && typeof global.CubeJoin.registerOnline2P === 'function') {
            global.CubeJoin.registerOnline2P(ID, {
                title: '🤼 Sumo Ring',
                desc: 'Online 2-Player Sumo Dojo! Host (🔵 Blue) vs Joiner (🔴 Red) • First to 3 Ring-Outs wins!',
                allowSolo: true,
                allowLocal2P: true,
                onStartMatch(ctxInfo) {
                    onlineRole = ctxInfo.role; onlineWinner = 0;
                    guestSlamSeq = 0; hostLastSlamSeq = 0; guestMove = { mx: 0, my: 0 };
                    startGame();
                    setElText(ID + '-status', onlineRole === 'host'
                        ? `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔵 Blue Sumo vs ${ctxInfo.peerName} (🔴 Red) • WASD/Arrows + Space Slam!`
                        : `🌐 ONLINE 2P (${ctxInfo.code}) • You are 🔴 Red Sumo vs ${ctxInfo.peerName} (🔵 Blue) • WASD/Arrows + Space Slam!`);
                },
                onStopMatch() { onlineRole = 'none'; active = false; if (raf) cancelAnimationFrame(raf); renderIdle(); },
                onLocal2P() { onlineRole = 'none'; startGame(); },
                onSolo() { onlineRole = 'none'; startGame(); },
                packHostState() {
                    const f = foes[0];
                    return {
                        rr: Math.round(ringR),
                        p1: [Math.round(p.x), Math.round(p.y), p.slamT > 0 ? 1 : 0],
                        p2: f ? [Math.round(f.x), Math.round(f.y), f.slamT > 0 ? 1 : 0] : [W / 2 + 70, H / 2, 0],
                        w1: p1Wins, w2: p2Wins, over: !active && onlineWinner > 0, win: onlineWinner
                    };
                },
                applyHostState(st) {
                    if (!st || onlineRole !== 'guest') return;
                    if (typeof st.rr === 'number') ringR = st.rr;
                    if (Array.isArray(st.p1)) { p.x = st.p1[0]; p.y = st.p1[1]; p.slamT = st.p1[2] ? 0.15 : 0; }
                    if (Array.isArray(st.p2) && foes[0]) { foes[0].x = st.p2[0]; foes[0].y = st.p2[1]; foes[0].slamT = st.p2[2] ? 0.15 : 0; }
                    if (typeof st.w1 === 'number') p1Wins = st.w1;
                    if (typeof st.w2 === 'number') p2Wins = st.w2;
                    updateHud();
                    if (st.over && active) {
                        active = false;
                        if (raf) cancelAnimationFrame(raf);
                        if (st.win === 2) { safeCoins(12, 'Online 2P Sumo Win!', ID, false); safeConfetti(28); }
                        draw(st.win === 2 ? '🏆 YOU WIN THE DOJO! (P2)' : '🏆 PLAYER 1 WINS THE DOJO!', `Final Score: P1 ${p1Wins} - ${p2Wins} P2 • Press Rematch!`, st.win === 2 ? '#fb7185' : '#38bdf8');
                    }
                },
                packGuestInput() {
                    let mx = 0, my = 0;
                    if (keys.ArrowLeft || keys.KeyA) mx -= 1;
                    if (keys.ArrowRight || keys.KeyD) mx += 1;
                    if (keys.ArrowUp || keys.KeyW) my -= 1;
                    if (keys.ArrowDown || keys.KeyS) my += 1;
                    if (ptr2.down && !mx && !my && foes[0]) {
                        const dx = ptr2.x - foes[0].x, dy = ptr2.y - foes[0].y, d = Math.hypot(dx, dy);
                        if (d > 10) { mx = Number((dx / d).toFixed(2)); my = Number((dy / d).toFixed(2)); }
                    }
                    return { mx, my, sSeq: guestSlamSeq };
                },
                applyGuestInput(inp) {
                    if (!inp || onlineRole !== 'host') return;
                    guestMove.mx = Number(inp.mx) || 0;
                    guestMove.my = Number(inp.my) || 0;
                    if (inp.sSeq && inp.sSeq > hostLastSlamSeq) { hostLastSlamSeq = inp.sSeq; doSlamP2(); }
                }
            });
        }
        global.__getSumoState = () => ({ active, is2P: is2P(), p1X: p.x, p1Y: p.y, p2X: foes[0] ? foes[0].x : 0, p2Y: foes[0] ? foes[0].y : 0, p1Wins, p2Wins, _testStep(dt) { update(dt); draw(); } });
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();

    // =========================================================================
    // GAME 12: 🕸️ WEB SWING HERO (SPIDER PENDULUM SKYLINE SWING!)
    // =========================================================================
    (function initWhipGame() {
        const ID = 'whip';
        const canvas = document.getElementById('canvas-' + ID);
        const ctx = canvas ? canvas.getContext('2d') : null;
        if (!canvas || !ctx) return;
        canvas.style.touchAction = 'none';
        const W = canvas.width, H = canvas.height, BEST_KEY = 'cube_' + ID + '_best';
        let active = false, paused = false, raf = null, lastTs = 0;
        let score = 0, best = readBestScore(BEST_KEY), ringsGot = 0;
        let p = { x: 160, y: 200, vx: 220, vy: 0 };
        let anchor = null, ropeLen = 140, anchors = [], rings = [], pops = [];

        function updateHud() {
            setElText(ID + '-score', score);
            setElText(ID + '-stat2', '⭕ ' + ringsGot);
            setElText(ID + '-stat3', Math.round(Math.hypot(p.vx, p.vy)) + ' mph');
            setElText(ID + '-best', best);
        }
        function ensureWorld() {
            const far = anchors.length ? anchors[anchors.length - 1].x : 180;
            if (far < p.x + 1000) {
                for (let x = far + 190; x < p.x + 1200; x += 190) {
                    anchors.push({ x, y: 65 + Math.random() * 65 });
                    rings.push({ x: x + 95, y: 170 + Math.random() * 140, got: false });
                }
            }
        }
        function grapple() {
            if (!active || paused) return;
            const ahead = anchors.filter(a => a.x > p.x - 40 && a.x < p.x + 310);
            if (ahead.length) {
                ahead.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
                anchor = ahead[0];
                ropeLen = Math.max(70, Math.min(240, Math.hypot(anchor.x - p.x, anchor.y - p.y)));
                playTone(620, 0.08, 'triangle', 0.12);
            }
        }
        function release() {
            if (anchor) {
                anchor = null;
                p.vx = Math.max(p.vx, 220); p.vy -= 60; // clean launch boost!
                playTone(440, 0.06, 'sine', 0.1);
            }
        }
        function startGame() {
            safeAudio(); if (raf) cancelAnimationFrame(raf); pauseOthers(ID);
            active = true; paused = false; score = 0; ringsGot = 0; anchor = null;
            p = { x: 140, y: 200, vx: 260, vy: -80 };
            anchors = [{ x: 250, y: 80 }]; rings = [{ x: 340, y: 220, got: false }]; pops = [];
            ensureWorld();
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
                safeSfx('pause'); draw('⏸️ WEB SWING PAUSED', 'Press P or Resume!');
            } else {
                if (pBtn) { pBtn.classList.remove('paused'); pBtn.textContent = '⏸️ Pause'; }
                safeSfx('resume'); lastTs = performance.now(); raf = requestAnimationFrame(loop);
            }
        }
        function update(dt) {
            p.vy += 640 * dt;
            if (anchor) {
                // Pendulum radial constraint + swing pump
                p.vx += 130 * dt;
                p.x += p.vx * dt; p.y += p.vy * dt;
                const dx = p.x - anchor.x, dy = p.y - anchor.y, d = Math.hypot(dx, dy) || 1;
                if (d > ropeLen) {
                    const nx = dx / d, ny = dy / d;
                    p.x = anchor.x + nx * ropeLen; p.y = anchor.y + ny * ropeLen;
                    const radV = p.vx * nx + p.vy * ny;
                    if (radV > 0) { p.vx -= radV * nx; p.vy -= radV * ny; }
                }
            } else {
                p.x += p.vx * dt; p.y += p.vy * dt;
            }
            if (p.y < 24) { p.y = 24; p.vy = Math.max(0, p.vy); }
            if (p.y > H + 35) {
                active = false; best = saveBestScore(BEST_KEY, score, ID + '-best');
                safeSfx('gameover'); draw('🕸️ FELL OFF SKYLINE!', `Rings: ${ringsGot} • Score: ${score} • Tap to Retry!`, '#60a5fa');
                return;
            }
            const distPts = Math.max(0, Math.floor((p.x - 140) * 0.25));
            if (distPts > score) score = distPts;
            ensureWorld();
            for (const rg of rings) {
                if (!rg.got && Math.hypot(p.x - rg.x, p.y - rg.y) < 38) {
                    rg.got = true; ringsGot++; score += 100;
                    safeSfx('score'); safeCoins(4, 'Skyline Ring!', ID);
                    pops.push({ x: rg.x, y: rg.y - 24, txt: '⭕ +100!', col: '#fde047', life: 0.9 });
                }
            }
            if (score > best) best = saveBestScore(BEST_KEY, score, ID + '-best');
            for (let i = pops.length - 1; i >= 0; i--) { pops[i].y -= 28 * dt; pops[i].life -= dt; if (pops[i].life <= 0) pops.splice(i, 1); }
            updateHud();
        }
        function draw(ot, os, oc) {
            const camX = p.x - 210;
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#020617'); g.addColorStop(1, '#1e1b4b');
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            ctx.save(); ctx.translate(-camX, 0);
            // Neon city skyline silhouettes
            for (let bx = Math.floor(camX / 120) * 120; bx < camX + W + 140; bx += 120) {
                const bh = 80 + ((Math.abs(bx * 17) % 120));
                ctx.fillStyle = '#0f172a'; ctx.fillRect(bx, H - bh, 96, bh);
                ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.strokeRect(bx, H - bh, 96, bh);
            }
            for (const a of anchors) {
                if (a.x < camX - 40 || a.x > camX + W + 40) continue;
                ctx.fillStyle = anchor === a ? '#fde047' : '#38bdf8';
                ctx.beginPath(); ctx.arc(a.x, a.y, 10, 0, Math.PI * 2); ctx.fill();
            }
            for (const rg of rings) {
                if (rg.got || rg.x < camX - 40 || rg.x > camX + W + 40) continue;
                ctx.strokeStyle = '#fde047'; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.arc(rg.x, rg.y, 22, 0, Math.PI * 2); ctx.stroke();
            }
            if (anchor) {
                ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(anchor.x, anchor.y); ctx.stroke();
            }
            drawMiniCubie(ctx, p.x, p.y, 32, { useSkin: true, body: '#ef4444', stickers: ['#3b82f6', '#ef4444', '#ffffff', '#0f172a'] });
            ctx.font = '900 17px Outfit, sans-serif'; ctx.textAlign = 'center';
            for (const pp of pops) { ctx.fillStyle = pp.col; ctx.fillText(pp.txt, pp.x, pp.y); }
            ctx.restore();
            if (ot) drawOverlay(ctx, W, H, ot, os, oc || '#60a5fa');
        }
        function loop(ts) {
            if (!active || paused) return;
            const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000)); lastTs = ts;
            update(dt); if (active) { draw(); raf = requestAnimationFrame(loop); }
        }
        canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!active) { startGame(); return; } grapple(); });
        window.addEventListener('pointerup', () => { release(); });
        window.addEventListener('keydown', (e) => {
            if (!isPanelActive(ID) || isTypingTarget(e)) return;
            if (e.code === 'KeyP') { e.preventDefault(); togglePause(); return; }
            if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); if (!active) startGame(); else if (!e.repeat) grapple(); }
        });
        window.addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') release(); });
        function renderIdle() { draw('🕸️ WEB SWING HERO', 'Hold Click / Space to grapple skyline anchors & fly through Rings!', '#60a5fa'); }
        registerGame(ID, {
            start: startGame, togglePause,
            stop() { active = false; paused = false; anchor = null; if (raf) { cancelAnimationFrame(raf); raf = null; } },
            isActive: () => active, isPaused: () => paused, renderIdle,
            reloadBest() { best = readBestScore(BEST_KEY); updateHud(); }
        });
        renderIdle();
    })();
})(typeof window !== 'undefined' ? window : globalThis);
