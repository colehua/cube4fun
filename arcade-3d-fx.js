// =========================================================================
// 🧊 CUBE ARCADE 3D FX ENGINE — SHARED PERSPECTIVE 3D RENDERER & MODE TOGGLE
// Zero-dependency Canvas2D 3D projection engine (works offline + iOS/Android
// Capacitor WebViews without hitting WebGL context limits!):
// - Tilted-Arena 3D Perspective Camera with exact analytical unproject()
// - Forward Over-the-Shoulder 3D Camera (Red Light Green Light, Glass Bridge)
// - Shaded 3D Boxes, 3D Rubik's Cubes, 3D Cylinders, Shadows & Laser Beams
// - Automatic 1-click "🧊 3D: ON / 🖼️ 2D" toggle pill per game (localStorage)
// =========================================================================
(function (global) {
    'use strict';

    const PREF_PREFIX = 'cube_3d_mode_';
    const stateMap = Object.create(null);
    const listeners = Object.create(null);

    function isEnabled(gameId) {
        if (gameId in stateMap) return stateMap[gameId];
        let val = true; // 3D Mode ON by default for 3D-enhanced games (1-click switch to 2D!)
        try {
            const raw = localStorage.getItem(PREF_PREFIX + gameId);
            if (raw === '0' || raw === 'false') val = false;
            else if (raw === '1' || raw === 'true') val = true;
        } catch (_) {}
        stateMap[gameId] = val;
        return val;
    }

    function setEnabled(gameId, on) {
        const val = Boolean(on);
        stateMap[gameId] = val;
        try { localStorage.setItem(PREF_PREFIX + gameId, val ? '1' : '0'); } catch (_) {}
        syncToggleBtn(gameId);
        applyGpuMode(gameId, val);
        const cbs = listeners[gameId];
        if (cbs) for (const cb of cbs) { try { cb(val); } catch (_) {} }
        if (global.CubePlatform && global.CubePlatform.haptic) {
            try { global.CubePlatform.haptic('light'); } catch (_) {}
        }
        return val;
    }

    // ⚡ GPU ACCELERATION: ask Chrome/Safari for high-performance GPU contexts and
    // promote every 3D canvas to its own compositor layer. This keeps the Canvas2D
    // drawing API but moves rasterization/compositing work onto the GPU.
    let gpuHintsInstalled = false;
    function installGpuHints() {
        if (gpuHintsInstalled) return true;
        gpuHintsInstalled = true;
        const proto = (typeof global.HTMLCanvasElement !== 'undefined' && global.HTMLCanvasElement)
            ? global.HTMLCanvasElement.prototype : null;
        if (!proto || typeof proto.getContext !== 'function' || proto.__cubeGpuHints) return false;
        const originalGetContext = proto.getContext;
        try {
            proto.getContext = function (type, attrs) {
                const kind = String(type || '').toLowerCase();
                let next = attrs;
                if (kind === '2d') {
                    next = Object.assign({ desynchronized: true }, attrs || {});
                } else if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') {
                    next = Object.assign({ powerPreference: 'high-performance', desynchronized: true, antialias: false }, attrs || {});
                }
                return originalGetContext.call(this, type, next);
            };
            proto.__cubeGpuHints = true;
            return true;
        } catch (_) {
            return false;
        }
    }

    function applyGpuMode(gameId, on) {
        if (typeof document === 'undefined' || !gameId) return;
        const panel = document.getElementById('panel-' + gameId);
        if (!panel || !panel.classList || typeof panel.classList.toggle !== 'function') return;
        panel.classList.toggle('cube-gpu-3d', Boolean(on));
        if (typeof panel.setAttribute === 'function') panel.setAttribute('data-gpu-3d', on ? 'on' : 'off');
    }

    function refreshGpuModes() {
        if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
        const buttons = document.querySelectorAll('[id^="btn-3d-"]');
        for (let i = 0; i < buttons.length; i++) {
            const btn = buttons[i];
            if (!btn || !btn.id) continue;
            applyGpuMode(btn.id.slice('btn-3d-'.length), isEnabled(btn.id.slice('btn-3d-'.length)));
        }
    }

    function detectGpu() {
        try {
            if (global.navigator && global.navigator.gpu) return true;
            if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false;
            const probe = document.createElement('canvas');
            if (!probe || typeof probe.getContext !== 'function') return false;
            return Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
        } catch (_) {
            return false;
        }
    }


    function toggle(gameId) {
        return setEnabled(gameId, !isEnabled(gameId));
    }

    function syncToggleBtn(gameId) {
        if (typeof document === 'undefined') return;
        const btn = document.getElementById('btn-3d-' + gameId);
        if (!btn) return;
        const on = isEnabled(gameId);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = on ? '🧊 3D: ON' : '🖼️ 2D';
        btn.classList.toggle('is-3d-on', on);
        btn.title = on ? 'Switch to classic 2D view (GPU-accelerated 3D is ON)' : 'Turn on GPU-accelerated 3D Mode!';
    }

    function ensureStyles() {
        if (typeof document === 'undefined' || document.getElementById('cube-3d-toggle-css')) return;
        const st = document.createElement('style');
        st.id = 'cube-3d-toggle-css';
        st.textContent = `
            .btn-3d-toggle {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 5px 11px;
                border-radius: 999px;
                border: 1.5px solid rgba(148, 163, 184, 0.55);
                background: rgba(15, 23, 42, 0.85);
                color: #cbd5e1;
                font-family: 'DynaPuff', 'Outfit', sans-serif;
                font-size: 0.78rem;
                font-weight: 800;
                letter-spacing: 0.02em;
                cursor: pointer;
                white-space: nowrap;
                transition: transform 0.14s ease, background 0.18s ease, box-shadow 0.18s ease;
                user-select: none;
                -webkit-user-select: none;
                touch-action: manipulation;
            }
            .btn-3d-toggle.is-3d-on {
                border-color: #38bdf8;
                background: linear-gradient(135deg, #0284c7, #7c3aed);
                color: #ffffff;
                box-shadow: 0 0 12px rgba(56, 189, 248, 0.45);
            }
            .btn-3d-toggle:hover { transform: translateY(-1px); }
            .btn-3d-toggle:active { transform: scale(0.95); }
            .btn-3d-toggle:focus-visible { outline: 2px solid #fde047; outline-offset: 2px; }
            /* ⚡ GPU layer promotion: only the visible 3D canvas gets a compositor layer. */
            .game-panel.active.cube-gpu-3d canvas {
                will-change: transform;
                backface-visibility: hidden;
                -webkit-backface-visibility: hidden;
            }
        `;
        document.head.appendChild(st);
    }

    function mountToggle(gameId, onChange) {
        if (onChange) {
            if (!listeners[gameId]) listeners[gameId] = [];
            listeners[gameId].push(onChange);
        }
        if (typeof document === 'undefined') return null;
        ensureStyles();
        const existing = document.getElementById('btn-3d-' + gameId);
        if (existing) { syncToggleBtn(gameId); return existing; }

        const panel = document.getElementById('panel-' + gameId);
        if (!panel) return null;
        // Find the game's top control bar (works for standalone arcade decks, Hopper, & Switch consoles!)
        const host = panel.querySelector('.switch-bezel-center')
            || panel.querySelector('.hopper-direct-toolbar-group')
            || panel.querySelector('.sa-deck-controls')
            || panel.querySelector('.switch-screen-bar')
            || panel.querySelector('.sa-deck-header')
            || panel.querySelector('.arcade-bezel-actions')
            || panel.querySelector('.switch-bezel-actions')
            || panel.querySelector('.fs-header-actions');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'btn-3d-' + gameId;
        btn.className = 'btn-3d-toggle';
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggle(gameId);
        });

        if (host) {
            const firstBtn = host.querySelector('button');
            if (firstBtn) host.insertBefore(btn, firstBtn);
            else host.appendChild(btn);
        } else {
            // Fallback: place neatly right before canvas wrapper
            const wrap = panel.querySelector('.fs-canvas-fit') || panel.querySelector('canvas');
            if (wrap && wrap.parentElement) wrap.parentElement.insertBefore(btn, wrap);
        }
        syncToggleBtn(gameId);
        return btn;
    }

    // Fast hex color shade helper (#rrggbb -> shaded #rrggbb)
    const shadeCache = Object.create(null);
    function shade(hex, mult) {
        if (!hex || typeof hex !== 'string' || hex[0] !== '#') return hex || '#94a3b8';
        const key = hex + '|' + mult;
        if (shadeCache[key]) return shadeCache[key];
        let h = hex.slice(1);
        if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
        const n = parseInt(h, 16);
        if (!Number.isFinite(n)) return hex;
        const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * mult)));
        const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * mult)));
        const b = Math.max(0, Math.min(255, Math.round((n & 255) * mult)));
        const out = '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
        shadeCache[key] = out;
        return out;
    }

    // True Tilted-Arena Perspective Camera with EXACT inverse unproject(sx, sy) -> { x, y }
    function makeTiltedCam(W, H, opts) {
        const o = opts || {};
        const cx = o.cx !== undefined ? o.cx : W * 0.5;
        const cy = o.cy !== undefined ? o.cy : H * 0.5;
        const halfW = o.halfW || W * 0.5;
        const halfH = o.halfH || H * 0.5;
        const screenCx = o.screenCx !== undefined ? o.screenCx : W * 0.5;
        const screenCy = o.screenCy !== undefined ? o.screenCy : H * 0.55;
        const depthBase = o.depthBase || 2.9;
        const tiltStrength = o.tiltStrength !== undefined ? o.tiltStrength : 0.68;
        const scaleX = o.scaleX !== undefined ? o.scaleX : 0.86;
        const tiltY = o.tiltY !== undefined ? o.tiltY : 0.72;
        const heightScale = o.heightScale !== undefined ? o.heightScale : 0.92;

        function project(wx, wy, wz = 0) {
            const dy = wy - cy;
            const ny = dy / halfH;
            const d = Math.max(0.55, depthBase - ny * tiltStrength);
            const p = depthBase / d;
            return {
                x: screenCx + (wx - cx) * p * scaleX,
                y: screenCy + dy * tiltY * p - wz * p * heightScale,
                s: p,
                sx: p * scaleX,
                sy: p * tiltY
            };
        }

        // Exact analytical inverse on ground plane wz = 0
        function unproject(sx, sy) {
            const sdy = sy - screenCy;
            const denom = tiltY * depthBase + (sdy * tiltStrength) / halfH;
            const dy = Math.abs(denom) > 0.0001 ? (sdy * depthBase) / denom : 0;
            const wy = cy + dy;
            const ny = dy / halfH;
            const d = Math.max(0.55, depthBase - ny * tiltStrength);
            const p = depthBase / d;
            const wx = cx + (sx - screenCx) / Math.max(0.0001, p * scaleX);
            return { x: wx, y: wy };
        }

        return { W, H, cx, cy, halfW, halfH, screenCx, screenCy, depthBase, tiltStrength, scaleX, tiltY, heightScale, project, unproject };
    }

    // Forward Over-the-Shoulder / First-Person Corridor 3D Camera
    function makeForwardCam(W, H, opts) {
        const o = opts || {};
        const focal = o.focal || W * 0.72;
        const horizonY = o.horizonY !== undefined ? o.horizonY : H * 0.34;
        const camH = o.camH !== undefined ? o.camH : 135;
        const camX = o.camX !== undefined ? o.camX : 0;
        const centerX = o.centerX !== undefined ? o.centerX : W * 0.5;

        function project(wx, wy, wz) {
            const z = Math.max(12, wz);
            const s = focal / z;
            return {
                x: centerX + (wx - camX) * s,
                y: horizonY - (wy - camH) * s,
                s
            };
        }
        return { W, H, focal, horizonY, camH, camX, centerX, project };
    }

    function drawQuad(ctx, pts, fill, stroke, lw = 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    }

    function drawShadow(ctx, cam, wx, wy, rx, ry, alpha = 0.34) {
        const p = cam.project(wx, wy, 0);
        ctx.save();
        ctx.fillStyle = `rgba(2, 6, 23, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, Math.max(2, rx * (p.sx || p.s)), Math.max(1.5, ry * (p.sy || p.s * 0.45)), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // True perspective 3D extruded shaded box in Tilted-Arena camera coordinates!
    function drawBox(ctx, cam, x0, y0, x1, y1, z0, z1, baseCol, opts) {
        const o = opts || {};
        const topCol = o.top || shade(baseCol, 1.15);
        const frontCol = o.front || shade(baseCol, 0.88);
        const sideCol = o.side || shade(baseCol, 0.66);
        const stroke = o.stroke !== undefined ? o.stroke : 'rgba(2, 6, 23, 0.42)';
        const lw = o.lw || 1;

        const bFL = cam.project(x0, y1, z0);
        const bFR = cam.project(x1, y1, z0);
        const bBL = cam.project(x0, y0, z0);
        const bBR = cam.project(x1, y0, z0);
        const tFL = cam.project(x0, y1, z1);
        const tFR = cam.project(x1, y1, z1);
        const tBL = cam.project(x0, y0, z1);
        const tBR = cam.project(x1, y0, z1);

        const midX = (x0 + x1) * 0.5;
        // Draw left side if box is to the RIGHT of camera center, right side if to the LEFT
        if (midX > cam.cx + 1) {
            drawQuad(ctx, [bBL, bFL, tFL, tBL], sideCol, stroke, lw);
        } else if (midX < cam.cx - 1) {
            drawQuad(ctx, [bFR, bBR, tBR, tFR], sideCol, stroke, lw);
        }
        // Front face (+Y toward viewer)
        drawQuad(ctx, [bFL, bFR, tFR, tFL], frontCol, stroke, lw);
        // Top face (+Z)
        drawQuad(ctx, [tBL, tBR, tFR, tFL], topCol, stroke, lw);
        return { tBL, tBR, tFR, tFL, bFL, bFR };
    }

    // Draw a crisp 3D Rubik's Cube character/block with 3x3 stickers on top & front faces!
    const RUBIK_TOP = ['#facc15','#ef4444','#38bdf8','#4ade80','#ffffff','#f97316','#38bdf8','#facc15','#ef4444'];
    const RUBIK_FRONT = ['#ef4444','#ffffff','#22c55e','#f97316','#38bdf8','#facc15','#22c55e','#ef4444','#ffffff'];

    function drawRubikCube3D(ctx, cam, wx, wy, wz, size, opts) {
        const o = opts || {};
        const hs = size * 0.5;
        const h = o.height || (size * 0.66);
        if (o.shadow !== false) drawShadow(ctx, cam, wx, wy, hs * 1.15, hs * 0.95, 0.36);

        const baseCol = o.tint || '#0f172a';
        const pts = drawBox(ctx, cam, wx - hs, wy - hs, wx + hs, wy + hs, wz, wz + h, baseCol, {
            top: o.frame || '#0f172a',
            front: o.frame || '#0f172a',
            side: o.sideTint || '#1e293b',
            stroke: o.outline || '#020617',
            lw: 1.4
        });

        const n = o.grid || 3;
        const topPal = o.topColors || RUBIK_TOP;
        const frontPal = o.frontColors || RUBIK_FRONT;

        // Helper for bilinear quad interpolation
        const bilerp = (q, u, v) => ({
            x: (1 - u) * (1 - v) * q[0].x + u * (1 - v) * q[1].x + u * v * q[2].x + (1 - u) * v * q[3].x,
            y: (1 - u) * (1 - v) * q[0].y + u * (1 - v) * q[1].y + u * v * q[2].y + (1 - u) * v * q[3].y
        });

        const topQ = [pts.tBL, pts.tBR, pts.tFR, pts.tFL];
        const frontQ = [pts.tFL, pts.tFR, pts.bFR, pts.bFL];
        const pad = 0.08 / n;
        for (let r = 0; r < n; r++) {
            for (let c = 0; c < n; c++) {
                const u0 = c / n + pad, u1 = (c + 1) / n - pad;
                const v0 = r / n + pad, v1 = (r + 1) / n - pad;
                const colT = topPal[(r * n + c) % topPal.length];
                drawQuad(ctx, [bilerp(topQ, u0, v0), bilerp(topQ, u1, v0), bilerp(topQ, u1, v1), bilerp(topQ, u0, v1)], colT, null);
                const colF = shade(frontPal[(r * n + c) % frontPal.length], 0.88);
                drawQuad(ctx, [bilerp(frontQ, u0, v0), bilerp(frontQ, u1, v0), bilerp(frontQ, u1, v1), bilerp(frontQ, u0, v1)], colF, null);
            }
        }
        return pts;
    }

    // 3D Extruded Cylinder / Pillar / Arena Disk
    function drawCylinder3D(ctx, cam, wx, wy, radius, z0, z1, topCol, sideCol, stroke) {
        const b = cam.project(wx, wy, z0);
        const t = cam.project(wx, wy, z1);
        const rxB = Math.max(2, radius * b.sx), ryB = Math.max(1.5, radius * b.sy);
        const rxT = Math.max(2, radius * t.sx), ryT = Math.max(1.5, radius * t.sy);

        ctx.save();
        // Side skirt
        ctx.fillStyle = sideCol || shade(topCol, 0.65);
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, rxB, ryB, 0, 0, Math.PI);
        ctx.lineTo(t.x - rxT, t.y);
        ctx.ellipse(t.x, t.y, rxT, ryT, 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }

        // Top disk
        ctx.fillStyle = topCol;
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, rxT, ryT, 0, 0, Math.PI * 2);
        ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }
        ctx.restore();
        return { b, t, rxT, ryT };
    }

    // Isometric / Oblique 3D Extruded Block for Side-Scroller Platforms (Cube Obby!)
    function drawObbyBox3D(ctx, x, y, w, h, depthX, depthY, baseCol, opts) {
        const o = opts || {};
        const topCol = o.top || shade(baseCol, 1.22);
        const sideCol = o.side || shade(baseCol, 0.64);
        const frontCol = o.front || baseCol;
        const stroke = o.stroke || 'rgba(2, 6, 23, 0.45)';

        // Top bevel polygon (receding back-right or back-up)
        drawQuad(ctx, [
            { x: x, y: y },
            { x: x + depthX, y: y - depthY },
            { x: x + w + depthX, y: y - depthY },
            { x: x + w, y: y }
        ], topCol, stroke, 1);

        // Right 3D side wall
        drawQuad(ctx, [
            { x: x + w, y: y },
            { x: x + w + depthX, y: y - depthY },
            { x: x + w + depthX, y: y + h - depthY },
            { x: x + w, y: y + h }
        ], sideCol, stroke, 1);

        // Front face
        ctx.fillStyle = frontCol;
        ctx.fillRect(x, y, w, h);
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(x, y, w, h);
        }
    }

    // =========================================================================
    // 👥 CUBE2P — SHARED 1-CLICK LOCAL 2-PLAYER MODE TOGGLE (localStorage)
    // Defaults to 1P vs CPU (OFF); 1 click toggles "👥 2P: ON" on head-to-head
    // arcade games with keyboard (WASD vs Arrows) & split-screen touch support!
    // =========================================================================
    const PREF_2P_PREFIX = 'cube_2p_mode_';
    const state2P = Object.create(null);
    const listeners2P = Object.create(null);

    function is2PEnabled(gameId) {
        if (gameId in state2P) return state2P[gameId];
        let val = false; // 1P vs CPU by default; 1 click enables Local 2P!
        try {
            const raw = localStorage.getItem(PREF_2P_PREFIX + gameId);
            if (raw === '1' || raw === 'true') val = true;
            else if (raw === '0' || raw === 'false') val = false;
        } catch (_) {}
        state2P[gameId] = val;
        return val;
    }

    function set2PEnabled(gameId, on) {
        const val = Boolean(on);
        state2P[gameId] = val;
        try { localStorage.setItem(PREF_2P_PREFIX + gameId, val ? '1' : '0'); } catch (_) {}
        sync2PToggleBtn(gameId);
        const cbs = listeners2P[gameId];
        if (cbs) for (const cb of cbs) { try { cb(val); } catch (_) {} }
        if (global.CubePlatform && global.CubePlatform.haptic) {
            try { global.CubePlatform.haptic('light'); } catch (_) {}
        }
        return val;
    }

    function toggle2P(gameId) {
        return set2PEnabled(gameId, !is2PEnabled(gameId));
    }

    function sync2PToggleBtn(gameId) {
        if (typeof document === 'undefined') return;
        const btn = document.getElementById('btn-2p-' + gameId);
        if (!btn) return;
        const on = is2PEnabled(gameId);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = on ? '👥 2P: ON' : '👤 1P vs CPU';
        btn.classList.toggle('is-2p-on', on);
        btn.title = on ? 'Switch back to 1-Player vs CPU' : 'Turn on 2-Player Local Versus Mode!';
    }

    function ensure2PStyles() {
        if (typeof document === 'undefined' || document.getElementById('cube-2p-toggle-css')) return;
        const st = document.createElement('style');
        st.id = 'cube-2p-toggle-css';
        st.textContent = `
            .btn-2p-toggle {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 5px 11px;
                border-radius: 999px;
                border: 1.5px solid rgba(148, 163, 184, 0.55);
                background: rgba(15, 23, 42, 0.85);
                color: #cbd5e1;
                font-family: 'DynaPuff', 'Outfit', sans-serif;
                font-size: 0.78rem;
                font-weight: 800;
                letter-spacing: 0.02em;
                cursor: pointer;
                white-space: nowrap;
                transition: transform 0.14s ease, background 0.18s ease, box-shadow 0.18s ease;
                user-select: none;
                -webkit-user-select: none;
                touch-action: manipulation;
            }
            .btn-2p-toggle.is-2p-on {
                border-color: #4ade80;
                background: linear-gradient(135deg, #16a34a, #0284c7);
                color: #ffffff;
                box-shadow: 0 0 12px rgba(74, 222, 128, 0.5);
            }
            .btn-2p-toggle:hover { transform: translateY(-1px); }
            .btn-2p-toggle:active { transform: scale(0.95); }
            .btn-2p-toggle:focus-visible { outline: 2px solid #fde047; outline-offset: 2px; }
        `;
        document.head.appendChild(st);
    }

    function mount2PToggle(gameId, onChange) {
        if (onChange) {
            if (!listeners2P[gameId]) listeners2P[gameId] = [];
            listeners2P[gameId].push(onChange);
        }
        if (typeof document === 'undefined') return null;
        // When unified Battle-style CubeJoin lobby is loaded, it mounts the single
        // Host / Join / Same-Device 2P button so players never see two confusing buttons!
        if (global.CubeJoin) return null;
        ensure2PStyles();
        const existing = document.getElementById('btn-2p-' + gameId);
        if (existing) { sync2PToggleBtn(gameId); return existing; }

        const panel = document.getElementById('panel-' + gameId);
        if (!panel) return null;
        const host = panel.querySelector('.switch-bezel-center')
            || panel.querySelector('.hopper-direct-toolbar-group')
            || panel.querySelector('.sa-deck-controls')
            || panel.querySelector('.switch-screen-bar')
            || panel.querySelector('.sa-deck-header')
            || panel.querySelector('.arcade-bezel-actions')
            || panel.querySelector('.switch-bezel-actions')
            || panel.querySelector('.fs-header-actions');

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'btn-2p-' + gameId;
        btn.className = 'btn-2p-toggle';
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggle2P(gameId);
        });

        if (host) {
            const firstBtn = host.querySelector('button');
            if (firstBtn) host.insertBefore(btn, firstBtn);
            else host.appendChild(btn);
        } else {
            const wrap = panel.querySelector('.fs-canvas-fit') || panel.querySelector('canvas');
            if (wrap && wrap.parentElement) wrap.parentElement.insertBefore(btn, wrap);
        }
        sync2PToggleBtn(gameId);
        applyGpuMode(gameId, isEnabled(gameId));
        return btn;
    }

    global.Cube2P = {
        isEnabled: is2PEnabled,
        setEnabled: set2PEnabled,
        toggle: toggle2P,
        mountToggle: mount2PToggle,
        syncToggleBtn: sync2PToggleBtn
    };

    installGpuHints();

    global.CubeGPU = {
        install: installGpuHints,
        detect: detectGpu,
        apply: applyGpuMode,
        refresh: refreshGpuModes
    };

    global.Cube3D = {
        isEnabled,
        setEnabled,
        toggle,
        mountToggle,
        syncToggleBtn,
        shade,
        makeTiltedCam,
        makeForwardCam,
        drawQuad,
        drawShadow,
        drawBox,
        drawRubikCube3D,
        drawCylinder3D,
        drawObbyBox3D
    };
})(typeof window !== 'undefined' ? window : globalThis);
