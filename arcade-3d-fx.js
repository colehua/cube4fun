// =========================================================================
// 🧊 CUBE ARCADE 3D FX ENGINE — SHARED GPU-ACCELERATED 3D RENDERER & TOGGLE
// Real WebGL2 / WebGL1 GPU Geometry Batch Renderer with seamless Canvas2D
// fallback (1 shared offscreen GPU context for all 25+ 3D modes — zero
// WebGL context-limit crashes on Desktop, Chromebook, iOS & Android!):
// - Single-draw-call GPU triangle batching (VAOs, Float32Array + bufferSubData)
// - Tilted-Arena 3D Perspective Camera with exact analytical unproject()
// - Forward Over-the-Shoulder 3D Camera (Red Light Green Light, Glass Bridge)
// - Shaded 3D Boxes, 3D Rubik's Cubes, 3D Cylinders, Shadows, Ellipses & Lines
// - Automatic 1-click "🧊 3D: ON / 🖼️ 2D" toggle pill per game (localStorage)
// =========================================================================
(function (global) {
    'use strict';

    const PREF_PREFIX = 'cube_3d_mode_';
    const U3D_PREFIX = 'cube_3d_stage_';
    const stateMap = Object.create(null);
    const u3dStateMap = Object.create(null);
    const listeners = Object.create(null);
    const nativeIds = new Set();
    const UNIVERSAL_EXCLUDED = new Set(['', 'cinema', 'cubecraft']);
    const U3D_D = 980;
    const U3D_DEG = 15;
    const U3D_RAD = (U3D_DEG * Math.PI) / 180;
    const U3D_SCALE = 0.91;
    const U3D_OY = 0.56;
    const U3D_COS = Math.cos(U3D_RAD);
    const U3D_SIN = Math.sin(U3D_RAD);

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

    // =========================================================================
    // ⚡ GPU ACCELERATION & SHARED WEBGL2/WEBGL1 BATCH RENDERER (CubeGPU)
    // Uses 1 shared offscreen high-performance WebGL2 (or WebGL1) context so
    // all 25+ Cube3D games rasterize 3D polygons, strokes, shadows, cylinders,
    // and gradients on the GPU without hitting mobile WebGL context limits.
    // =========================================================================
    let gpuHintsInstalled = false;
    function isReadbackOrOverlayCanvas(el, attrs) {
        if (attrs && (attrs.willReadFrequently === true || attrs.desynchronized === false)) return true;
        const id = el && el.id ? String(el.id).toLowerCase() : '';
        if (id && (id.includes('hud') || id.includes('face') || id.includes('scan') || id.includes('capture') || id.includes('preview') || id.includes('avatar'))) {
            return true;
        }
        return false;
    }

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
                    if (!isReadbackOrOverlayCanvas(this, attrs)) {
                        next = Object.assign({ desynchronized: true }, attrs || {});
                    }
                } else if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') {
                    next = Object.assign({ powerPreference: 'high-performance', antialias: false }, attrs || {});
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
            const gid = btn.id.slice('btn-3d-'.length);
            applyGpuMode(gid, isEnabled(gid));
        }
    }

    let gpuDetectedCache = null;
    function detectGpu() {
        if (gpuDetectedCache !== null) return gpuDetectedCache;
        try {
            if (gpuGl && !gpuContextLost) { gpuDetectedCache = true; return true; }
            if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
                const probe = document.createElement('canvas');
                if (probe && typeof probe.getContext === 'function') {
                    const ctx = probe.getContext('webgl2', { powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false })
                        || probe.getContext('webgl', { powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
                    if (ctx) {
                        try {
                            const ext = typeof ctx.getExtension === 'function' ? ctx.getExtension('WEBGL_lose_context') : null;
                            if (ext && typeof ext.loseContext === 'function') ext.loseContext();
                        } catch (_) {}
                        gpuDetectedCache = true;
                        return true;
                    }
                }
            }
            if (global.navigator && global.navigator.gpu) { gpuDetectedCache = true; return true; }
        } catch (_) {}
        gpuDetectedCache = false;
        return false;
    }

    // ---- Fast Cached CSS Color -> [r, g, b, a] (0..1) Parser ----
    const colorCache = Object.create(null);
    let colorCacheCount = 0;
    const DEFAULT_RGBA = [0.58, 0.64, 0.72, 1.0];

    function hslToRgb(h, s, l) {
        h = ((h % 360) + 360) % 360 / 360;
        if (s === 0) return [l, l, l];
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        const hue = (t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };
        return [hue(h + 1 / 3), hue(h), hue(h - 1 / 3)];
    }

    function parseColor(col) {
        if (!col || typeof col !== 'string') return null;
        const cached = colorCache[col];
        if (cached) return cached;
        let out = null;
        const s = col.trim();
        if (s[0] === '#') {
            const hex = s.slice(1);
            if (hex.length === 3) {
                const r = parseInt(hex[0] + hex[0], 16);
                const g = parseInt(hex[1] + hex[1], 16);
                const b = parseInt(hex[2] + hex[2], 16);
                if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) out = [r / 255, g / 255, b / 255, 1.0];
            } else if (hex.length === 6) {
                const n = parseInt(hex, 16);
                if (Number.isFinite(n)) out = [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1.0];
            } else if (hex.length === 8) {
                const n = parseInt(hex, 16);
                if (Number.isFinite(n)) out = [((n >>> 24) & 255) / 255, ((n >>> 16) & 255) / 255, ((n >>> 8) & 255) / 255, (n & 255) / 255];
            }
        } else if (s.startsWith('rgb')) {
            const m = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
            if (m) {
                out = [
                    Math.max(0, Math.min(255, parseFloat(m[1]))) / 255,
                    Math.max(0, Math.min(255, parseFloat(m[2]))) / 255,
                    Math.max(0, Math.min(255, parseFloat(m[3]))) / 255,
                    m[4] !== undefined ? Math.max(0, Math.min(1, parseFloat(m[4]))) : 1.0
                ];
            }
        } else if (s.startsWith('hsl')) {
            const m = s.match(/^hsla?\(\s*([-\d.]+)\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%(?:\s*,\s*([\d.]+))?\s*\)$/i);
            if (m) {
                const rgb = hslToRgb(parseFloat(m[1]), Math.max(0, Math.min(100, parseFloat(m[2]))) / 100, Math.max(0, Math.min(100, parseFloat(m[3]))) / 100);
                out = [rgb[0], rgb[1], rgb[2], m[4] !== undefined ? Math.max(0, Math.min(1, parseFloat(m[4]))) : 1.0];
            }
        } else if (s === 'transparent') {
            out = [0, 0, 0, 0];
        } else if (s === 'white') {
            out = [1, 1, 1, 1];
        } else if (s === 'black') {
            out = [0, 0, 0, 1];
        }
        if (!out) return DEFAULT_RGBA;
        if (colorCacheCount < 2048) {
            colorCache[col] = out;
            colorCacheCount++;
        }
        return out;
    }

    // ---- Shared WebGL2 / WebGL1 GPU Geometry Batch Renderer ----
    let gpuCanvas = null;
    let gpuGl = null;
    let gpuBackend = '2d'; // 'webgl2' | 'webgl' | '2d'
    let gpuProg = null;
    let gpuVbo = null;
    let gpuVao = null;
    let gpuVaoExt = null;
    let gpuInvSizeLoc = null;
    let gpuVboFloatCap = 0;
    let gpuInitAttempted = false;
    let gpuContextLost = false;

    // Pre-allocated growable CPU-side vertex staging buffer: [x, y, r, g, b, a] per vertex
    const STRIDE_FLOATS = 6;
    let vBuf = new Float32Array(65536 * STRIDE_FLOATS);
    let vFloatLen = 0;

    // Active batching state
    let batchCtx = null;
    let batchW = 0;
    let batchH = 0;
    let batchClearRgba = null;
    let batchHasFlushedOnce = false;

    // Runtime GPU telemetry
    const gpuStats = {
        backend: '2d',
        gpuActive: false,
        framesGpu: 0,
        drawCalls: 0,
        lastTriangles: 0,
        totalTriangles: 0,
        lastVertices: 0,
        contextLost: false
    };

    function initGpuBatcher() {
        if (gpuGl && !gpuContextLost) return true;
        if (gpuInitAttempted && !gpuGl) return false;
        gpuInitAttempted = true;
        if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false;
        try {
            if (!gpuCanvas) {
                gpuCanvas = document.createElement('canvas');
                gpuCanvas.width = 2;
                gpuCanvas.height = 2;
                if (typeof gpuCanvas.addEventListener === 'function') {
                    gpuCanvas.addEventListener('webglcontextlost', (e) => {
                        if (e && typeof e.preventDefault === 'function') e.preventDefault();
                        gpuContextLost = true;
                        gpuStats.contextLost = true;
                        gpuStats.gpuActive = false;
                        gpuStats.backend = '2d';
                        batchCtx = null;
                        vFloatLen = 0;
                    }, false);
                    gpuCanvas.addEventListener('webglcontextrestored', () => {
                        gpuContextLost = false;
                        gpuStats.contextLost = false;
                        gpuGl = null;
                        gpuProg = null;
                        gpuVbo = null;
                        gpuVao = null;
                        gpuVboFloatCap = 0;
                        gpuInitAttempted = false;
                        initGpuBatcher();
                    }, false);
                }
            }
            const glAttrs = {
                powerPreference: 'high-performance',
                alpha: true,
                premultipliedAlpha: true,
                antialias: true,
                depth: false,
                stencil: false,
                preserveDrawingBuffer: false,
                desynchronized: false
            };
            let gl = null;
            let backend = '2d';
            if (typeof gpuCanvas.getContext === 'function') {
                gl = gpuCanvas.getContext('webgl2', glAttrs);
                if (gl && typeof gl.createShader === 'function' && typeof gl.drawArrays === 'function') {
                    backend = 'webgl2';
                } else {
                    gl = gpuCanvas.getContext('webgl', glAttrs) || gpuCanvas.getContext('experimental-webgl', glAttrs);
                    if (gl && typeof gl.createShader === 'function' && typeof gl.drawArrays === 'function') {
                        backend = 'webgl';
                    } else {
                        gl = null;
                    }
                }
            }
            if (!gl) return false;

            const vsSrc =
                'attribute vec2 aPos;' +
                'attribute vec4 aCol;' +
                'uniform vec2 uInvSize;' +
                'varying vec4 vCol;' +
                'void main(){' +
                '  gl_Position=vec4(aPos.x*uInvSize.x-1.0,1.0-aPos.y*uInvSize.y,0.0,1.0);' +
                '  vCol=aCol;' +
                '}';
            const fsSrc =
                'precision mediump float;' +
                'varying vec4 vCol;' +
                'void main(){gl_FragColor=vCol;}';

            const compile = (type, src) => {
                const sh = gl.createShader(type);
                gl.shaderSource(sh, src);
                gl.compileShader(sh);
                if (typeof gl.getShaderParameter === 'function' && !gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
                    gl.deleteShader(sh);
                    return null;
                }
                return sh;
            };
            const vs = compile(gl.VERTEX_SHADER, vsSrc);
            const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
            if (!vs || !fs) return false;

            const prog = gl.createProgram();
            gl.attachShader(prog, vs);
            gl.attachShader(prog, fs);
            gl.linkProgram(prog);
            if (typeof gl.getProgramParameter === 'function' && !gl.getProgramParameter(prog, gl.LINK_STATUS)) {
                gl.deleteProgram(prog);
                return false;
            }
            gl.deleteShader(vs);
            gl.deleteShader(fs);

            const vbo = gl.createBuffer();
            const aPos = gl.getAttribLocation(prog, 'aPos');
            const aCol = gl.getAttribLocation(prog, 'aCol');
            gpuInvSizeLoc = gl.getUniformLocation(prog, 'uInvSize');

            // Setup WebGL2 VAO or WebGL1 OES_vertex_array_object so vertex pointers bind once!
            gpuVao = null;
            gpuVaoExt = null;
            if (backend === 'webgl2' && typeof gl.createVertexArray === 'function') {
                gpuVao = gl.createVertexArray();
                gl.bindVertexArray(gpuVao);
            } else if (typeof gl.getExtension === 'function') {
                gpuVaoExt = gl.getExtension('OES_vertex_array_object');
                if (gpuVaoExt && typeof gpuVaoExt.createVertexArrayOES === 'function') {
                    gpuVao = gpuVaoExt.createVertexArrayOES();
                    gpuVaoExt.bindVertexArrayOES(gpuVao);
                }
            }

            gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
            gpuVboFloatCap = vBuf.length;
            gl.bufferData(gl.ARRAY_BUFFER, vBuf.byteLength, gl.DYNAMIC_DRAW);
            gl.enableVertexAttribArray(aPos);
            gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, STRIDE_FLOATS * 4, 0);
            gl.enableVertexAttribArray(aCol);
            gl.vertexAttribPointer(aCol, 4, gl.FLOAT, false, STRIDE_FLOATS * 4, 8);

            if (gpuVao) {
                if (backend === 'webgl2') gl.bindVertexArray(null);
                else if (gpuVaoExt) gpuVaoExt.bindVertexArrayOES(null);
            }

            gl.disable(gl.DEPTH_TEST);
            gl.disable(gl.CULL_FACE);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

            gpuGl = gl;
            gpuProg = prog;
            gpuVbo = vbo;
            gpuBackend = backend;
            gpuDetectedCache = true;
            gpuStats.backend = backend;
            gpuStats.gpuActive = true;
            gpuStats.contextLost = false;
            return true;
        } catch (_) {
            gpuGl = null;
            gpuBackend = '2d';
            gpuStats.backend = '2d';
            gpuStats.gpuActive = false;
            return false;
        }
    }

    function ensureVertexCapacity(extraFloats) {
        const needed = vFloatLen + extraFloats;
        if (needed <= vBuf.length) return;
        let nextCap = vBuf.length;
        while (nextCap < needed) nextCap *= 2;
        const grown = new Float32Array(nextCap);
        grown.set(vBuf.subarray(0, vFloatLen));
        vBuf = grown;
    }

    function pushTri(x0, y0, x1, y1, x2, y2, r, g, b, a) {
        ensureVertexCapacity(18);
        const o = vFloatLen;
        vBuf[o] = x0; vBuf[o + 1] = y0; vBuf[o + 2] = r; vBuf[o + 3] = g; vBuf[o + 4] = b; vBuf[o + 5] = a;
        vBuf[o + 6] = x1; vBuf[o + 7] = y1; vBuf[o + 8] = r; vBuf[o + 9] = g; vBuf[o + 10] = b; vBuf[o + 11] = a;
        vBuf[o + 12] = x2; vBuf[o + 13] = y2; vBuf[o + 14] = r; vBuf[o + 15] = g; vBuf[o + 16] = b; vBuf[o + 17] = a;
        vFloatLen = o + 18;
    }

    function pushTriGrad(x0, y0, r0, g0, b0, a0, x1, y1, r1, g1, b1, a1, x2, y2, r2, g2, b2, a2) {
        ensureVertexCapacity(18);
        const o = vFloatLen;
        vBuf[o] = x0; vBuf[o + 1] = y0; vBuf[o + 2] = r0; vBuf[o + 3] = g0; vBuf[o + 4] = b0; vBuf[o + 5] = a0;
        vBuf[o + 6] = x1; vBuf[o + 7] = y1; vBuf[o + 8] = r1; vBuf[o + 9] = g1; vBuf[o + 10] = b1; vBuf[o + 11] = a1;
        vBuf[o + 12] = x2; vBuf[o + 13] = y2; vBuf[o + 14] = r2; vBuf[o + 15] = g2; vBuf[o + 16] = b2; vBuf[o + 17] = a2;
        vFloatLen = o + 18;
    }

    function pushQuadRaw(x0, y0, x1, y1, x2, y2, x3, y3, r, g, b, a) {
        ensureVertexCapacity(36);
        const o = vFloatLen;
        vBuf[o] = x0; vBuf[o + 1] = y0; vBuf[o + 2] = r; vBuf[o + 3] = g; vBuf[o + 4] = b; vBuf[o + 5] = a;
        vBuf[o + 6] = x1; vBuf[o + 7] = y1; vBuf[o + 8] = r; vBuf[o + 9] = g; vBuf[o + 10] = b; vBuf[o + 11] = a;
        vBuf[o + 12] = x2; vBuf[o + 13] = y2; vBuf[o + 14] = r; vBuf[o + 15] = g; vBuf[o + 16] = b; vBuf[o + 17] = a;
        vBuf[o + 18] = x0; vBuf[o + 19] = y0; vBuf[o + 20] = r; vBuf[o + 21] = g; vBuf[o + 22] = b; vBuf[o + 23] = a;
        vBuf[o + 24] = x2; vBuf[o + 25] = y2; vBuf[o + 26] = r; vBuf[o + 27] = g; vBuf[o + 28] = b; vBuf[o + 29] = a;
        vBuf[o + 30] = x3; vBuf[o + 31] = y3; vBuf[o + 32] = r; vBuf[o + 33] = g; vBuf[o + 34] = b; vBuf[o + 35] = a;
        vFloatLen = o + 36;
    }

    function pushLineQuad(x0, y0, x1, y1, halfW, r, g, b, a) {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        if (len < 0.001) return;
        const nx = (-dy / len) * halfW;
        const ny = (dx / len) * halfW;
        pushQuadRaw(
            x0 + nx, y0 + ny,
            x1 + nx, y1 + ny,
            x1 - nx, y1 - ny,
            x0 - nx, y0 - ny,
            r, g, b, a
        );
    }

    function ctxAlphaMul(ctx) {
        return (ctx && typeof ctx.globalAlpha === 'number' && ctx.globalAlpha < 1) ? Math.max(0, ctx.globalAlpha) : 1;
    }

    function beginScene(ctx, W, H, opts) {
        if (!ctx || !W || !H) return false;
        if (!initGpuBatcher()) {
            if (opts && opts.clear) {
                ctx.fillStyle = opts.clear;
                ctx.fillRect(0, 0, W, H);
            }
            return false;
        }
        // Flush any stale unfinished batch safely before switching contexts
        if (batchCtx && batchCtx !== ctx) endScene(batchCtx);
        const tw = Math.max(1, Math.round(W));
        const th = Math.max(1, Math.round(H));
        if (gpuCanvas.width !== tw || gpuCanvas.height !== th) {
            gpuCanvas.width = tw;
            gpuCanvas.height = th;
        }
        batchCtx = ctx;
        batchW = tw;
        batchH = th;
        vFloatLen = 0;
        batchHasFlushedOnce = false;
        const clearOpt = opts && opts.clear ? parseColor(opts.clear) : null;
        batchClearRgba = clearOpt;
        gpuStats.framesGpu++;
        return true;
    }

    function flush(ctx) {
        if (!batchCtx || (ctx && ctx !== batchCtx) || !gpuGl || gpuContextLost) return false;
        const hasClear = Boolean(batchClearRgba && !batchHasFlushedOnce);
        const vertCount = vFloatLen / STRIDE_FLOATS;
        if (vertCount === 0 && !hasClear) return false;

        const gl = gpuGl;
        gl.viewport(0, 0, batchW, batchH);
        if (hasClear) {
            const c = batchClearRgba;
            gl.clearColor(c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]);
        } else {
            gl.clearColor(0, 0, 0, 0);
        }
        gl.clear(gl.COLOR_BUFFER_BIT);

        if (vertCount > 0) {
            gl.useProgram(gpuProg);
            gl.uniform2f(gpuInvSizeLoc, 2.0 / batchW, 2.0 / batchH);
            if (gpuVao) {
                if (gpuBackend === 'webgl2') gl.bindVertexArray(gpuVao);
                else if (gpuVaoExt) gpuVaoExt.bindVertexArrayOES(gpuVao);
            }
            gl.bindBuffer(gl.ARRAY_BUFFER, gpuVbo);
            if (vBuf.length > gpuVboFloatCap) {
                gpuVboFloatCap = vBuf.length;
                gl.bufferData(gl.ARRAY_BUFFER, vBuf.byteLength, gl.DYNAMIC_DRAW);
            }
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, vBuf.subarray(0, vFloatLen));
            if (!gpuVao) {
                const aPos = gl.getAttribLocation(gpuProg, 'aPos');
                const aCol = gl.getAttribLocation(gpuProg, 'aCol');
                gl.enableVertexAttribArray(aPos);
                gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, STRIDE_FLOATS * 4, 0);
                gl.enableVertexAttribArray(aCol);
                gl.vertexAttribPointer(aCol, 4, gl.FLOAT, false, STRIDE_FLOATS * 4, 8);
            }
            gl.drawArrays(gl.TRIANGLES, 0, vertCount);
            if (gpuVao) {
                if (gpuBackend === 'webgl2') gl.bindVertexArray(null);
                else if (gpuVaoExt) gpuVaoExt.bindVertexArrayOES(null);
            }
            const tris = Math.floor(vertCount / 3);
            gpuStats.drawCalls++;
            gpuStats.lastTriangles = tris;
            gpuStats.totalTriangles += tris;
            gpuStats.lastVertices = vertCount;
        }

        // Single GPU-to-GPU texture composite onto target Canvas2D (preserving 1:1 pixel coords)
        const prevAlpha = batchCtx.globalAlpha;
        if (prevAlpha !== 1) batchCtx.globalAlpha = 1;
        batchCtx.drawImage(gpuCanvas, 0, 0);
        if (prevAlpha !== 1) batchCtx.globalAlpha = prevAlpha;

        vFloatLen = 0;
        batchHasFlushedOnce = true;
        return true;
    }

    function endScene(ctx) {
        if (!batchCtx || (ctx && ctx !== batchCtx)) return false;
        const ok = flush(batchCtx);
        batchCtx = null;
        batchClearRgba = null;
        vFloatLen = 0;
        return ok;
    }

    function isBatching(ctx) {
        return Boolean(batchCtx && batchCtx === ctx && gpuGl && !gpuContextLost);
    }

    function getStats() {
        return Object.assign({}, gpuStats);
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
            /* ⚡ GPU layer promotion: only the active visible 3D panel gets a compositor layer. */
            .game-panel.active.cube-gpu-3d canvas {
                will-change: transform;
                transform: translateZ(0);
                backface-visibility: hidden;
                -webkit-backface-visibility: hidden;
                contain: layout paint;
            }
            /* 🧊 Universal 3D Stage Mode (for every game without a bespoke Cube3D renderer) */
            .game-panel.active.cube-u3d-on .switch-screen-unit,
            .game-panel.active.cube-u3d-on .fs-canvas-fit,
            .game-panel.active.cube-u3d-on .runner-canvas-container,
            .game-panel.active.cube-u3d-on .stacker-container,
            .gm2-stage-card.cube-u3d-on .gm2-viewport,
            .gm3-stage-card.cube-u3d-on .gm3-viewport {
                background: radial-gradient(ellipse at 50% 35%, rgba(56, 189, 248, 0.14), rgba(2, 6, 23, 0.94) 72%);
            }
            .game-panel.active.cube-u3d-on canvas.cube-u3d-target,
            .gm2-stage-card.cube-u3d-on canvas.cube-u3d-target,
            .gm3-stage-card.cube-u3d-on canvas.cube-u3d-target {
                transform: perspective(980px) rotateX(15deg) scale(0.91) !important;
                transform-origin: 50% 56% !important;
                contain: none !important;
                border-radius: 14px;
                box-shadow:
                    0 4px 0 #1e3a8a,
                    0 8px 0 #172554,
                    0 12px 0 #0f172a,
                    0 16px 0 #020617,
                    0 24px 36px rgba(2, 6, 23, 0.85),
                    0 0 28px rgba(56, 189, 248, 0.35),
                    inset 0 2px 0 rgba(255, 255, 255, 0.32);
                transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease;
            }
            .game-panel.active.cube-u3d-on .cube-u3d-dom-target {
                transform: perspective(980px) rotateX(15deg) scale(0.92);
                transform-origin: 50% 56%;
                transform-style: preserve-3d;
                border-radius: 16px;
                box-shadow:
                    0 5px 0 #1e3a8a,
                    0 10px 0 #0f172a,
                    0 15px 0 #020617,
                    0 24px 34px rgba(2, 6, 23, 0.82),
                    0 0 24px rgba(56, 189, 248, 0.3);
                transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease;
            }
            .game-panel.active.cube-u3d-on .cube-u3d-dom-target > * {
                transform: translateZ(10px);
                box-shadow: 0 5px 0 rgba(2, 6, 23, 0.65), 0 8px 14px rgba(2, 6, 23, 0.45);
            }
            /* Preserve 3D card-flip transforms inside Memory Pairs */
            #panel-pairs.cube-u3d-on .pairs-grid {
                transform-style: preserve-3d;
            }
            #panel-pairs.cube-u3d-on .pairs-grid > * {
                transform: none;
                box-shadow: none;
            }
            /* ↺ Level 1 restart (double-confirm) */
            .btn-level1-restart.is-armed {
                background: #b91c1c !important;
                color: #ffffff !important;
                border-color: #fecaca !important;
            }
        `;
        document.head.appendChild(st);
    }

    function mountToggle(gameId, onChange) {
        if (gameId) nativeIds.add(gameId);
        if (onChange) {
            if (!listeners[gameId]) listeners[gameId] = [];
            listeners[gameId].push(onChange);
        }
        if (typeof document === 'undefined') return null;
        ensureStyles();
        const existing = document.getElementById('btn-3d-' + gameId);
        if (existing) {
            syncToggleBtn(gameId);
            applyGpuMode(gameId, isEnabled(gameId));
            return existing;
        }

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
            const wrap = panel.querySelector('.fs-canvas-fit') || panel.querySelector('canvas');
            if (wrap && wrap.parentElement) wrap.parentElement.insertBefore(btn, wrap);
        }
        syncToggleBtn(gameId);
        applyGpuMode(gameId, isEnabled(gameId));
        return btn;
    }

    // ---------------- Universal 3D Stage Mode (for every other game) ----------------
    function isUniversalEnabled(storageKey) {
        if (!storageKey) return false;
        if (storageKey in u3dStateMap) return u3dStateMap[storageKey];
        let val = false; // Default OFF for universal stage 3D (bespoke 3D games remain ON by default)
        try {
            const raw = localStorage.getItem(U3D_PREFIX + storageKey);
            if (raw === '1' || raw === 'true') val = true;
            else if (raw === '0' || raw === 'false') val = false;
        } catch (_) {}
        u3dStateMap[storageKey] = val;
        return val;
    }

    function markUniversalTargets(stageEl, on) {
        if (!stageEl || typeof stageEl.querySelectorAll !== 'function') return;
        const canvases = stageEl.querySelectorAll('canvas');
        if (canvases && canvases.length > 0) {
            for (let i = 0; i < canvases.length; i++) {
                const cv = canvases[i];
                if (!cv || !cv.classList) continue;
                const cid = cv.id ? String(cv.id).toLowerCase() : '';
                if (cid.includes('hud') || cid.includes('face') || cid.includes('scan') || cid.includes('preview')) continue;
                cv.classList.toggle('cube-u3d-target', Boolean(on));
                if (typeof cv.setAttribute === 'function') cv.setAttribute('data-u3d-target', on ? '1' : '0');
            }
            return;
        }
        const domSel = '.board-2048-stage, .simon-grid, .reflex-grid, .blitz-card, .whack-grid, .pairs-grid';
        const domEl = typeof stageEl.querySelector === 'function' ? stageEl.querySelector(domSel) : null;
        if (domEl && domEl.classList) domEl.classList.toggle('cube-u3d-dom-target', Boolean(on));
    }

    function syncUniversalBtn(btn, on) {
        if (!btn) return;
        if (typeof btn.setAttribute === 'function') btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.textContent = on ? '🧊 3D: ON' : '🖼️ 2D';
        if (btn.classList && typeof btn.classList.toggle === 'function') btn.classList.toggle('is-3d-on', Boolean(on));
        btn.title = on ? 'Switch back to flat 2D view' : 'Enable 3D Arcade Stage view!';
    }

    function applyUniversalStage(stageEl, btn, storageKey, on) {
        const val = Boolean(on);
        if (storageKey) {
            u3dStateMap[storageKey] = val;
            try { localStorage.setItem(U3D_PREFIX + storageKey, val ? '1' : '0'); } catch (_) {}
        }
        if (stageEl && stageEl.classList) {
            stageEl.classList.toggle('cube-u3d-on', val);
            stageEl.classList.toggle('cube-gpu-3d', val);
            if (typeof stageEl.setAttribute === 'function') {
                stageEl.setAttribute('data-u3d', val ? 'on' : 'off');
                stageEl.setAttribute('data-gpu-3d', val ? 'on' : 'off');
            }
            markUniversalTargets(stageEl, val);
        }
        syncUniversalBtn(btn, val);
        if (global.CubePlatform && global.CubePlatform.haptic) {
            try { global.CubePlatform.haptic('light'); } catch (_) {}
        }
        return val;
    }

    function findToggleHost(panel) {
        if (!panel || typeof panel.querySelector !== 'function') return null;
        return panel.querySelector('.switch-bezel-center')
            || panel.querySelector('.hopper-direct-toolbar-group')
            || panel.querySelector('.sa-deck-controls')
            || panel.querySelector('.switch-screen-bar')
            || panel.querySelector('.sa-deck-header')
            || panel.querySelector('.arcade-bezel-actions')
            || panel.querySelector('.switch-bezel-actions')
            || panel.querySelector('.fs-header-actions');
    }

    function mountExternalStage(stageEl, hostEl, initialKey, btnId) {
        if (typeof document === 'undefined' || !stageEl || !hostEl) return null;
        ensureStyles();
        const id = btnId || 'btn-3d-ext';
        let btn = document.getElementById(id);
        let activeKey = initialKey || 'stage';
        if (!btn) {
            btn = document.createElement('button');
            btn.type = 'button';
            btn.id = id;
            btn.className = 'btn-3d-toggle btn-3d-universal';
            btn.addEventListener('click', (e) => {
                if (e && e.stopPropagation) e.stopPropagation();
                const next = !isUniversalEnabled(btn._u3dKey || activeKey);
                applyUniversalStage(stageEl, btn, btn._u3dKey || activeKey, next);
            });
            const firstBtn = typeof hostEl.querySelector === 'function' ? hostEl.querySelector('button') : null;
            if (firstBtn && typeof hostEl.insertBefore === 'function') hostEl.insertBefore(btn, firstBtn);
            else if (typeof hostEl.appendChild === 'function') hostEl.appendChild(btn);
        }
        btn._u3dKey = activeKey;
        btn._u3dStage = stageEl;
        applyUniversalStage(stageEl, btn, activeKey, isUniversalEnabled(activeKey));
        return btn;
    }

    function mountAllUniversal() {
        // 🚫 Removed per user feedback: the CSS "paper on a table" tilt is not real 3D.
        // Games without a bespoke Cube3D renderer now simply stay flat 2D (no fake 3D button).
        return 0;
        if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return 0;
        ensureStyles();
        const panels = document.querySelectorAll('.game-panel[id^="panel-"]');
        let mounted = 0;
        for (let i = 0; i < panels.length; i++) {
            const panel = panels[i];
            if (!panel || !panel.id) continue;
            const pid = panel.id.slice('panel-'.length);
            if (UNIVERSAL_EXCLUDED.has(pid) || nativeIds.has(pid)) continue;
            if (document.getElementById('btn-3d-' + pid)) continue;
            const host = findToggleHost(panel);
            if (!host) continue;
            const hasStage = (typeof panel.querySelector === 'function') && (
                panel.querySelector('canvas') ||
                panel.querySelector('.board-2048-stage, .simon-grid, .reflex-grid, .blitz-card, .whack-grid, .pairs-grid')
            );
            if (!hasStage) continue;
            const key = pid === 'mega200' && global.MegaArcade200 && typeof global.MegaArcade200.current === 'function' && global.MegaArcade200.current()
                ? ('mega_' + global.MegaArcade200.current().id) : pid;
            mountExternalStage(panel, host, key, 'btn-3d-' + pid);
            mounted++;
        }
        return mounted;
    }

    function syncMega(megaGameId) {
        if (typeof document === 'undefined' || !megaGameId) return;
        if (nativeIds.has('mega200')) { syncToggleBtn('mega200'); return; } // real 3D pictures (arcade-look3d-m.js to -p.js)
        const btn = document.getElementById('btn-3d-mega200');
        const panel = document.getElementById('panel-mega200');
        if (!btn || !panel) return;
        const key = 'mega_' + megaGameId;
        btn._u3dKey = key;
        applyUniversalStage(panel, btn, key, isUniversalEnabled(key));
    }

    function syncExternalStage(btnId, stageKey) {
        if (typeof document === 'undefined' || !btnId || !stageKey) return;
        const btn = document.getElementById(btnId);
        if (!btn || !btn._u3dStage) return;
        btn._u3dKey = stageKey;
        applyUniversalStage(btn._u3dStage, btn, stageKey, isUniversalEnabled(stageKey));
    }

    // 🚫 No fake paper-tilt 3D on GM2/GM3 pages either: if a game has no real 3D renderer, it stays flat 2D.
    function initGameMode2Page(initialId) {
        return null;
    }

    function initGameMode3Page(initialId) {
        return null;
    }

    // Exact pointer-to-canvas coordinate converter that accounts for CSS 3D perspective stage tilt!
    function getCanvasPoint(canvas, e) {
        const rect = canvas.getBoundingClientRect();
        const cw = canvas.width || 1;
        const ch = canvas.height || 1;
        const clientX = e && typeof e.clientX === 'number' ? e.clientX : 0;
        const clientY = e && typeof e.clientY === 'number' ? e.clientY : 0;
        const isTilted = Boolean(
            canvas && (
                (canvas.classList && typeof canvas.classList.contains === 'function' && canvas.classList.contains('cube-u3d-target')) ||
                (typeof canvas.getAttribute === 'function' && canvas.getAttribute('data-u3d-target') === '1')
            )
        );
        if (!isTilted) {
            return {
                x: (clientX - rect.left) * (cw / (rect.width || 1)),
                y: (clientY - rect.top) * (ch / (rect.height || 1))
            };
        }
        // Closed-form exact ray-plane inverse for transform: perspective(980px) rotateX(15deg) scale(0.91); origin: 50% 56%
        // Works for window/document pointermove, setPointerCapture, scroll/zoom, and headless VM tests!
        const cssW = (canvas.offsetWidth > 0 ? canvas.offsetWidth : (canvas.clientWidth > 0 ? canvas.clientWidth : (rect.width / U3D_SCALE)));
        const cssH = (canvas.offsetHeight > 0 ? canvas.offsetHeight : (canvas.clientHeight > 0 ? canvas.clientHeight : (rect.height / (U3D_SCALE * U3D_COS))));
        const ox = cssW * 0.5;
        const oy = cssH * U3D_OY;
        const lyTop = -oy;
        const syTop = (U3D_SCALE * lyTop * U3D_COS) / Math.max(0.05, 1 - (U3D_SCALE * lyTop * U3D_SIN) / U3D_D);
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top - syTop;
        const sx = clientX - cx;
        const sy = clientY - cy;
        const denom = U3D_SCALE * (U3D_COS + (sy * U3D_SIN) / U3D_D);
        const ly = denom > 0.05 ? sy / denom : sy / U3D_SCALE;
        const w = 1 - (U3D_SCALE * ly * U3D_SIN) / U3D_D;
        const lx = (sx * w) / U3D_SCALE;
        return {
            x: (lx + ox) * (cw / (cssW || 1)),
            y: (ly + oy) * (ch / (cssH || 1))
        };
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
        const invHalfH = 1 / halfH;

        function project(wx, wy, wz = 0) {
            const dy = wy - cy;
            const d = Math.max(0.55, depthBase - (dy * invHalfH) * tiltStrength);
            const p = depthBase / d;
            return {
                x: screenCx + (wx - cx) * p * scaleX,
                y: screenCy + dy * tiltY * p - wz * p * heightScale,
                s: p,
                sx: p * scaleX,
                sy: p * tiltY
            };
        }

        function unproject(sx, sy) {
            const sdy = sy - screenCy;
            const denom = tiltY * depthBase + (sdy * tiltStrength) * invHalfH;
            const dy = Math.abs(denom) > 0.0001 ? (sdy * depthBase) / denom : 0;
            const wy = cy + dy;
            const d = Math.max(0.55, depthBase - (dy * invHalfH) * tiltStrength);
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
        const n = pts ? pts.length : 0;
        if (n < 3) return;
        if (batchCtx === ctx && gpuGl && !gpuContextLost) {
            const aMul = ctxAlphaMul(ctx);
            if (fill) {
                const c = parseColor(fill);
                if (c) {
                    const a = c[3] * aMul;
                    const r = c[0] * a, g = c[1] * a, b = c[2] * a;
                    if (n === 4) {
                        pushQuadRaw(pts[0].x, pts[0].y, pts[1].x, pts[1].y, pts[2].x, pts[2].y, pts[3].x, pts[3].y, r, g, b, a);
                    } else {
                        const p0 = pts[0];
                        for (let i = 1; i < n - 1; i++) {
                            pushTri(p0.x, p0.y, pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, r, g, b, a);
                        }
                    }
                }
            }
            if (stroke && lw > 0) {
                const sc = parseColor(stroke);
                if (sc) {
                    const a = sc[3] * aMul;
                    const r = sc[0] * a, g = sc[1] * a, b = sc[2] * a;
                    const hw = Math.max(0.5, lw * 0.5);
                    for (let i = 0; i < n; i++) {
                        const p0 = pts[i], p1 = pts[(i + 1) % n];
                        pushLineQuad(p0.x, p0.y, p1.x, p1.y, hw, r, g, b, a);
                    }
                }
            }
            return;
        }
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < n; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    }

    function drawRect(ctx, x, y, w, h, fill, stroke, lw = 1) {
        if (batchCtx === ctx && gpuGl && !gpuContextLost) {
            const aMul = ctxAlphaMul(ctx);
            const x1 = x + w, y1 = y + h;
            if (fill) {
                const c = parseColor(fill);
                if (c) {
                    const a = c[3] * aMul;
                    pushQuadRaw(x, y, x1, y, x1, y1, x, y1, c[0] * a, c[1] * a, c[2] * a, a);
                }
            }
            if (stroke && lw > 0) {
                const sc = parseColor(stroke);
                if (sc) {
                    const a = sc[3] * aMul;
                    const r = sc[0] * a, g = sc[1] * a, b = sc[2] * a;
                    const hw = Math.max(0.5, lw * 0.5);
                    pushLineQuad(x, y, x1, y, hw, r, g, b, a);
                    pushLineQuad(x1, y, x1, y1, hw, r, g, b, a);
                    pushLineQuad(x1, y1, x, y1, hw, r, g, b, a);
                    pushLineQuad(x, y1, x, y, hw, r, g, b, a);
                }
            }
            return;
        }
        if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
    }

    function drawGradientRect(ctx, x, y, w, h, topCol, botCol) {
        if (batchCtx === ctx && gpuGl && !gpuContextLost) {
            const aMul = ctxAlphaMul(ctx);
            const ct = parseColor(topCol) || DEFAULT_RGBA;
            const cb = parseColor(botCol) || DEFAULT_RGBA;
            const at = ct[3] * aMul, ab = cb[3] * aMul;
            const rt = ct[0] * at, gt = ct[1] * at, bt = ct[2] * at;
            const rb = cb[0] * ab, gb = cb[1] * ab, bb = cb[2] * ab;
            const x1 = x + w, y1 = y + h;
            pushTriGrad(x, y, rt, gt, bt, at, x1, y, rt, gt, bt, at, x1, y1, rb, gb, bb, ab);
            pushTriGrad(x, y, rt, gt, bt, at, x1, y1, rb, gb, bb, ab, x, y1, rb, gb, bb, ab);
            return;
        }
        const grad = ctx.createLinearGradient(x, y, x, y + h);
        grad.addColorStop(0, topCol);
        grad.addColorStop(1, botCol);
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);
    }

    function drawLine(ctx, x0, y0, x1, y1, stroke, lw = 1.5) {
        if (!stroke || lw <= 0) return;
        if (batchCtx === ctx && gpuGl && !gpuContextLost) {
            const sc = parseColor(stroke);
            if (!sc) return;
            const a = sc[3] * ctxAlphaMul(ctx);
            pushLineQuad(x0, y0, x1, y1, Math.max(0.5, lw * 0.5), sc[0] * a, sc[1] * a, sc[2] * a, a);
            return;
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
    }

    function drawEllipse(ctx, cx, cy, rx, ry, fill, stroke, lw = 1.5, rot = 0, startAng = 0, endAng = Math.PI * 2) {
        if (rx <= 0.1 || ry <= 0.1) return;
        if (batchCtx === ctx && gpuGl && !gpuContextLost) {
            const aMul = ctxAlphaMul(ctx);
            const span = Math.abs(endAng - startAng);
            const isFull = span >= Math.PI * 1.999;
            const segs = Math.max(8, Math.min(36, Math.round((rx + ry) * 0.32 + 12)));
            const steps = isFull ? segs : Math.max(4, Math.ceil(segs * (span / (Math.PI * 2))));
            const cosR = rot ? Math.cos(rot) : 1;
            const sinR = rot ? Math.sin(rot) : 0;
            const ptX = (ang) => {
                const lx = Math.cos(ang) * rx, ly = Math.sin(ang) * ry;
                return cx + lx * cosR - ly * sinR;
            };
            const ptY = (ang) => {
                const lx = Math.cos(ang) * rx, ly = Math.sin(ang) * ry;
                return cy + lx * sinR + ly * cosR;
            };
            if (fill) {
                const c = parseColor(fill);
                if (c) {
                    const a = c[3] * aMul;
                    const r = c[0] * a, g = c[1] * a, b = c[2] * a;
                    let px = ptX(startAng), py = ptY(startAng);
                    for (let i = 1; i <= steps; i++) {
                        const ang = startAng + (endAng - startAng) * (i / steps);
                        const nx = ptX(ang), ny = ptY(ang);
                        pushTri(cx, cy, px, py, nx, ny, r, g, b, a);
                        px = nx; py = ny;
                    }
                }
            }
            if (stroke && lw > 0) {
                const sc = parseColor(stroke);
                if (sc) {
                    const a = sc[3] * aMul;
                    const r = sc[0] * a, g = sc[1] * a, b = sc[2] * a;
                    const hw = Math.max(0.5, lw * 0.5);
                    let px = ptX(startAng), py = ptY(startAng);
                    for (let i = 1; i <= steps; i++) {
                        const ang = startAng + (endAng - startAng) * (i / steps);
                        const nx = ptX(ang), ny = ptY(ang);
                        pushLineQuad(px, py, nx, ny, hw, r, g, b, a);
                        px = nx; py = ny;
                    }
                }
            }
            return;
        }
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, rot, startAng, endAng);
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
    }

    function drawRadialDisc(ctx, cx, cy, rx, ry, innerCol, outerCol) {
        if (rx <= 0.1 || ry <= 0.1) return;
        if (batchCtx === ctx && gpuGl && !gpuContextLost) {
            const aMul = ctxAlphaMul(ctx);
            const ci = parseColor(innerCol) || DEFAULT_RGBA;
            const co = parseColor(outerCol) || DEFAULT_RGBA;
            const ai = ci[3] * aMul, ao = co[3] * aMul;
            const ri = ci[0] * ai, gi = ci[1] * ai, bi = ci[2] * ai;
            const ro = co[0] * ao, go = co[1] * ao, bo = co[2] * ao;
            const segs = Math.max(14, Math.min(36, Math.round((rx + ry) * 0.35 + 12)));
            let px = cx + rx, py = cy;
            for (let i = 1; i <= segs; i++) {
                const ang = (i / segs) * Math.PI * 2;
                const nx = cx + Math.cos(ang) * rx;
                const ny = cy + Math.sin(ang) * ry;
                pushTriGrad(cx, cy, ri, gi, bi, ai, px, py, ro, go, bo, ao, nx, ny, ro, go, bo, ao);
                px = nx; py = ny;
            }
            return;
        }
        const grad = ctx.createRadialGradient(cx, cy, Math.max(0.5, ry * 0.1), cx, cy, Math.max(1, rx));
        grad.addColorStop(0, innerCol);
        grad.addColorStop(1, outerCol);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    function drawShadow(ctx, cam, wx, wy, rx, ry, alpha = 0.34) {
        const p = cam.project(wx, wy, 0);
        const erx = Math.max(2, rx * (p.sx || p.s));
        const ery = Math.max(1.5, ry * (p.sy || p.s * 0.45));
        if (batchCtx === ctx && gpuGl && !gpuContextLost) {
            const a = Math.max(0, Math.min(1, alpha * ctxAlphaMul(ctx)));
            const r = (2 / 255) * a, g = (6 / 255) * a, b = (23 / 255) * a;
            const segs = 16;
            let px = p.x + erx, py = p.y;
            for (let i = 1; i <= segs; i++) {
                const ang = (i / segs) * Math.PI * 2;
                const nx = p.x + Math.cos(ang) * erx;
                const ny = p.y + Math.sin(ang) * ery;
                pushTri(p.x, p.y, px, py, nx, ny, r, g, b, a);
                px = nx; py = ny;
            }
            return;
        }
        ctx.fillStyle = `rgba(2, 6, 23, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, erx, ery, 0, 0, Math.PI * 2);
        ctx.fill();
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
        if (batchCtx === ctx && gpuGl && !gpuContextLost) {
            const aMul = ctxAlphaMul(ctx);
            const emitFace = (p0, p1, p2, p3, fillCol) => {
                if (fillCol) {
                    const c = parseColor(fillCol);
                    if (c) {
                        const a = c[3] * aMul;
                        pushQuadRaw(p0.x, p0.y, p1.x, p1.y, p2.x, p2.y, p3.x, p3.y, c[0] * a, c[1] * a, c[2] * a, a);
                    }
                }
                if (stroke && lw > 0) {
                    const sc = parseColor(stroke);
                    if (sc) {
                        const a = sc[3] * aMul;
                        const r = sc[0] * a, g = sc[1] * a, b = sc[2] * a;
                        const hw = Math.max(0.5, lw * 0.5);
                        pushLineQuad(p0.x, p0.y, p1.x, p1.y, hw, r, g, b, a);
                        pushLineQuad(p1.x, p1.y, p2.x, p2.y, hw, r, g, b, a);
                        pushLineQuad(p2.x, p2.y, p3.x, p3.y, hw, r, g, b, a);
                        pushLineQuad(p3.x, p3.y, p0.x, p0.y, hw, r, g, b, a);
                    }
                }
            };
            if (midX > cam.cx + 1) emitFace(bBL, bFL, tFL, tBL, sideCol);
            else if (midX < cam.cx - 1) emitFace(bFR, bBR, tBR, tFR, sideCol);
            emitFace(bFL, bFR, tFR, tFL, frontCol);
            emitFace(tBL, tBR, tFR, tFL, topCol);
            return { tBL, tBR, tFR, tFL, bFL, bFR };
        }

        if (midX > cam.cx + 1) {
            drawQuad(ctx, [bBL, bFL, tFL, tBL], sideCol, stroke, lw);
        } else if (midX < cam.cx - 1) {
            drawQuad(ctx, [bFR, bBR, tBR, tFR], sideCol, stroke, lw);
        }
        drawQuad(ctx, [bFL, bFR, tFR, tFL], frontCol, stroke, lw);
        drawQuad(ctx, [tBL, tBR, tFR, tFL], topCol, stroke, lw);
        return { tBL, tBR, tFR, tFL, bFL, bFR };
    }

    // =========================================================================
    // 🎨 CUBESKIN — UNIFIED EQUIPPED CUBE SKIN ENGINE FOR EVERY GAME
    // Reads the active cubeSkin from Upgrade Shop (games.html / localStorage)
    // so every owned & equipped skin (Molten Magma lava, Gold, Rainbow, Matrix,
    // Void, Emerald, Galaxy, Diamond, Omega, Neon Cyan) shows up in EVERY game!
    // =========================================================================
    const SKIN_UPGRADES_KEY = 'cube_arcade_upgrades';
    const CUBE_SKIN_DEFS = {
        default: {
            body: '#0f172a', side: '#1e293b', border: '#00f0ff',
            primary: '#00f0ff', secondary: '#fde047', glow: '#38bdf8',
            trail: 'rgba(56, 189, 248, 0.55)',
            stickers4: ['#ef4444', '#facc15', '#3b82f6', '#22c55e'],
            stickers9: ['#ef4444', '#ffffff', '#3b82f6', '#22c55e', '#FAED27', '#f97316', '#ff007f', '#00f0ff', '#ffffff']
        },
        gold: {
            body: '#78350f', side: '#451a03', border: '#ffd700',
            primary: '#ffd700', secondary: '#fef08a', glow: '#facc15',
            trail: 'rgba(250, 204, 21, 0.60)',
            stickers4: ['#f59e0b', '#fde68a', '#facc15', '#fff7cc'],
            stickers9: ['#ffd700', '#fbbf24', '#fef08a', '#f59e0b', '#fffbeb', '#d97706', '#fde047', '#fbbf24', '#ffd700']
        },
        matrix: {
            body: '#022c22', side: '#052e16', border: '#22c55e',
            primary: '#22c55e', secondary: '#86efac', glow: '#22c55e',
            trail: 'rgba(34, 197, 94, 0.58)',
            stickers4: ['#14532d', '#22c55e', '#16a34a', '#86efac'],
            stickers9: ['#15803d', '#22c55e', '#16a34a', '#4ade80', '#14532d', '#86efac', '#22c55e', '#15803d', '#4ade80']
        },
        void: {
            body: '#18041d', side: '#2e0619', border: '#f43f5e',
            primary: '#e11d48', secondary: '#fda4af', glow: '#f43f5e',
            trail: 'rgba(244, 63, 94, 0.58)',
            stickers4: ['#4c0519', '#e11d48', '#881337', '#fb7185'],
            stickers9: ['#9f1239', '#e11d48', '#881337', '#f43f5e', '#4c0519', '#fb7185', '#be123c', '#fda4af', '#f43f5e']
        },
        emerald: {
            body: '#064e3b', side: '#022c22', border: '#34d399',
            primary: '#10b981', secondary: '#a7f3d0', glow: '#34d399',
            trail: 'rgba(16, 185, 129, 0.58)',
            stickers4: ['#047857', '#34d399', '#10b981', '#a7f3d0'],
            stickers9: ['#047857', '#10b981', '#34d399', '#6ee7b7', '#ecfdf5', '#34d399', '#059669', '#10b981', '#a7f3d0']
        },
        galaxy: {
            body: '#1e1b4b', side: '#0f0c29', border: '#a855f7',
            primary: '#7c3aed', secondary: '#38bdf8', glow: '#a855f7',
            trail: 'rgba(168, 85, 247, 0.58)',
            stickers4: ['#4c1d95', '#38bdf8', '#a855f7', '#ec4899'],
            stickers9: ['#312e81', '#6366f1', '#a855f7', '#ec4899', '#38bdf8', '#c084fc', '#4338ca', '#7c3aed', '#f472b6']
        },
        diamond: {
            body: '#0c4a6e', side: '#082f49', border: '#7dd3fc',
            primary: '#38bdf8', secondary: '#f0f9ff', glow: '#7dd3fc',
            trail: 'rgba(125, 211, 252, 0.62)',
            stickers4: ['#0284c7', '#bae6fd', '#38bdf8', '#ffffff'],
            stickers9: ['#0284c7', '#38bdf8', '#7dd3fc', '#bae6fd', '#ffffff', '#e0f2fe', '#0ea5e9', '#7dd3fc', '#f0f9ff']
        },
        lava: {
            body: '#3b0a0a', side: '#1c0707', border: '#f97316',
            primary: '#ea580c', secondary: '#fde047', glow: '#f97316',
            trail: 'rgba(249, 115, 22, 0.64)',
            stickers4: ['#450a0a', '#ea580c', '#f97316', '#fde047'],
            stickers9: ['#7f1d1d', '#dc2626', '#f97316', '#facc15', '#fef08a', '#ea580c', '#991b1b', '#f97316', '#ef4444']
        },
        omega: {
            body: '#0f172a', side: '#1e1b4b', border: '#ffd700',
            primary: '#00f0ff', secondary: '#ff007f', glow: '#ffd700',
            trail: 'rgba(0, 240, 255, 0.60)',
            stickers4: ['#00f0ff', '#ffd700', '#ff007f', '#a855f7'],
            stickers9: ['#00f0ff', '#ffd700', '#ff007f', '#a855f7', '#ffffff', '#00f0ff', '#ff007f', '#ffd700', '#22c55e']
        }
    };

    function hslToHex(h, s, l) {
        const rgb = hslToRgb(h, s, l);
        const r = Math.max(0, Math.min(255, Math.round(rgb[0] * 255)));
        const g = Math.max(0, Math.min(255, Math.round(rgb[1] * 255)));
        const b = Math.max(0, Math.min(255, Math.round(rgb[2] * 255)));
        return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
    }

    let _skinStoreCache = null;
    let _skinStoreRaw = null;
    function readSkinStoreFallback() {
        try {
            const raw = global.localStorage ? global.localStorage.getItem(SKIN_UPGRADES_KEY) : null;
            if (raw === _skinStoreRaw && _skinStoreCache) return _skinStoreCache;
            _skinStoreRaw = raw;
            _skinStoreCache = raw ? JSON.parse(raw) : {};
            return _skinStoreCache || {};
        } catch (_) {
            return {};
        }
    }
    if (typeof global.addEventListener === 'function') {
        try {
            global.addEventListener('storage', (e) => {
                if (!e || !e.key || e.key === SKIN_UPGRADES_KEY) {
                    _skinStoreCache = null;
                    _skinStoreRaw = null;
                }
            });
        } catch (_) {}
    }

    function getSkinNowMs() {
        try {
            return (global.performance && typeof global.performance.now === 'function')
                ? global.performance.now()
                : Date.now();
        } catch (_) { return 0; }
    }

    function getActiveSkinId() {
        try {
            if (typeof global.getArcadeUpgrades === 'function') {
                const u = global.getArcadeUpgrades();
                if (u && typeof u.cubeSkin === 'string' && u.cubeSkin) return u.cubeSkin;
            }
            if (typeof global.getEffectiveUpgrades === 'function') {
                const eff = global.getEffectiveUpgrades();
                if (eff && typeof eff.cubeSkin === 'string' && eff.cubeSkin) return eff.cubeSkin;
            }
        } catch (_) {}
        const stored = readSkinStoreFallback();
        return (stored && typeof stored.cubeSkin === 'string' && stored.cubeSkin) ? stored.cubeSkin : 'default';
    }

    function getActiveChromaLevel() {
        try {
            if (typeof global.getEffectiveUpgrades === 'function') {
                const eff = global.getEffectiveUpgrades();
                if (eff && typeof eff.chromaSkin === 'number') return eff.chromaSkin;
            }
        } catch (_) {}
        const stored = readSkinStoreFallback();
        if (!stored || stored.powerupsEnabled === false) return 0;
        if (Array.isArray(stored.disabledUpgrades) && stored.disabledUpgrades.includes('chromaSkin')) return 0;
        return Number(stored.chromaSkin) || 0;
    }

    function buildRainbowPalette(chromaLevel) {
        const hue = Math.floor((getSkinNowMs() / 22) % 360);
        const s4 = [
            hslToHex(hue, 0.95, 0.58),
            hslToHex((hue + 90) % 360, 0.95, 0.62),
            hslToHex((hue + 180) % 360, 0.95, 0.58),
            hslToHex((hue + 270) % 360, 0.95, 0.62)
        ];
        const s9 = [];
        for (let i = 0; i < 9; i++) s9.push(hslToHex((hue + i * 40) % 360, 0.95, 0.58));
        const border = hslToHex((hue + 30) % 360, 1.0, 0.65);
        return {
            id: 'rainbow',
            isCustom: true,
            body: '#0f172a',
            side: '#1e1b4b',
            border,
            primary: s4[0],
            secondary: s4[1],
            glow: border,
            trail: s4[0],
            stickers4: s4,
            stickers9: s9,
            chromaLevel
        };
    }

    function getSkinPalette(overrideId) {
        const rawId = overrideId || getActiveSkinId() || 'default';
        const chromaLevel = getActiveChromaLevel();
        if (rawId === 'rainbow') return buildRainbowPalette(chromaLevel);
        const def = CUBE_SKIN_DEFS[rawId] || CUBE_SKIN_DEFS.default;
        const id = CUBE_SKIN_DEFS[rawId] ? rawId : 'default';
        const isCustom = id !== 'default';
        let border = def.border;
        let glow = def.glow;
        if (chromaLevel >= 3) {
            const hue = Math.floor((getSkinNowMs() / 22) % 360);
            glow = hslToHex(hue, 1.0, 0.62);
            if (!isCustom) border = glow;
        }
        return {
            id,
            isCustom,
            body: def.body,
            side: def.side,
            border,
            primary: def.primary,
            secondary: def.secondary,
            glow,
            trail: def.trail,
            stickers4: def.stickers4,
            stickers9: def.stickers9,
            chromaLevel
        };
    }

    function drawSkinSpecialFx(ctx, half, size, pal) {
        const now = getSkinNowMs();
        if (pal.id === 'lava') {
            // Pulsing glowing magma ember veins on obsidian seams
            const pulse = 0.55 + 0.45 * Math.sin(now * 0.008);
            ctx.strokeStyle = `rgba(253, 224, 71, ${(0.45 + pulse * 0.45).toFixed(2)})`;
            ctx.lineWidth = Math.max(1, size * 0.045);
            ctx.beginPath();
            ctx.moveTo(-half * 0.72, 0); ctx.lineTo(half * 0.72, 0);
            ctx.moveTo(0, -half * 0.72); ctx.lineTo(0, half * 0.72);
            ctx.stroke();
        } else if (pal.id === 'gold' && Math.floor(now / 360) % 2 === 0) {
            ctx.fillStyle = '#ffffff';
            const g = Math.max(2, size * 0.11);
            ctx.fillRect(-half * 0.68, -half * 0.68, g, g);
            ctx.fillRect(half * 0.34, -half * 0.38, g * 0.8, g * 0.8);
        } else if (pal.id === 'diamond' && Math.floor(now / 320) % 2 === 0) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
            const g = Math.max(2, size * 0.12);
            ctx.fillRect(-half * 0.62, -half * 0.62, g, g * 0.55);
            ctx.fillRect(half * 0.25, half * 0.25, g * 0.7, g * 0.7);
        } else if (pal.id === 'omega') {
            const pulse = 0.45 + 0.55 * Math.sin(now * 0.009);
            ctx.strokeStyle = `rgba(255, 215, 0, ${pulse.toFixed(2)})`;
            ctx.lineWidth = Math.max(1.2, size * 0.055);
            ctx.strokeRect(-half + 1.5, -half + 1.5, size - 3, size - 3);
        }
    }

    function drawCube2D(ctx, x, y, size, opts) {
        const o = opts || {};
        const pal = getSkinPalette(o.skinId);
        const grid = o.grid || 3;
        const half = size / 2;
        const radius = o.radius !== undefined ? o.radius : Math.max(3, size * 0.16);
        const stickers = grid <= 2 ? pal.stickers4 : pal.stickers9;
        const stroke = o.stroke || pal.border;
        const glowOn = pal.chromaLevel >= 1 || pal.id === 'lava' || pal.id === 'omega' || pal.id === 'rainbow';

        ctx.save();
        ctx.translate(x, y);
        if (o.rot) ctx.rotate(o.rot);
        if (glowOn) {
            try {
                ctx.shadowColor = pal.glow;
                ctx.shadowBlur = pal.chromaLevel >= 2 ? size * 0.5 : (pal.chromaLevel >= 1 ? size * 0.36 : size * 0.24);
            } catch (_) {}
        }
        // The realistic 3D model, as soon as its picture is there
        if (global.CubeProps) {
            const st = pal.stickers4;
            if (o.shape === 'circle' ? global.CubeProps.draw(ctx, 'marble', 0, 0, size, { colors: [st[0], st[1]] })
                : global.CubeProps.hero(ctx, size, { body: o.stroke || o.body || pal.body, stickers: st, face: o.face === true, lookX: o.lookX })) { ctx.restore(); return; }
        }
        ctx.fillStyle = o.body || pal.body;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = o.lineWidth || Math.max(1.8, size * 0.075);
        ctx.beginPath();
        if (o.shape === 'circle') {
            ctx.arc(0, 0, half, 0, Math.PI * 2);
        } else if (typeof ctx.roundRect === 'function' && radius > 0) {
            ctx.roundRect(-half, -half, size, size, radius);
        } else {
            ctx.rect(-half, -half, size, size);
        }
        ctx.fill();
        ctx.stroke();
        try { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; } catch (_) {}

        const inner = o.shape === 'circle' ? size * 0.68 : size;
        const iHalf = inner / 2;
        const pad = Math.max(1.5, inner * (grid >= 4 ? 0.07 : 0.11));
        const gap = Math.max(1, inner * (grid >= 4 ? 0.035 : 0.055));
        const cell = (inner - pad * 2 - gap * (grid - 1)) / grid;
        for (let r = 0; r < grid; r++) {
            for (let c = 0; c < grid; c++) {
                ctx.fillStyle = stickers[(r * grid + c) % stickers.length];
                const sx = -iHalf + pad + c * (cell + gap);
                const sy = -iHalf + pad + r * (cell + gap);
                ctx.fillRect(sx, sy, cell, cell);
            }
        }
        drawSkinSpecialFx(ctx, iHalf, inner, pal);

        if (o.face === true) {
            const lx = o.lookX || 0;
            const ly = o.lookY || 0;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(-size * 0.18, -size * 0.08, Math.max(2.2, size * 0.11), 0, Math.PI * 2);
            ctx.arc(size * 0.18, -size * 0.08, Math.max(2.2, size * 0.11), 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(-size * 0.18 + lx, -size * 0.08 + ly, Math.max(1.2, size * 0.055), 0, Math.PI * 2);
            ctx.arc(size * 0.18 + lx, -size * 0.08 + ly, Math.max(1.2, size * 0.055), 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    const CubeSkin = {
        PALETTES: CUBE_SKIN_DEFS,
        getId: getActiveSkinId,
        getChromaLevel: getActiveChromaLevel,
        isCustom: () => getActiveSkinId() !== 'default',
        getPalette: getSkinPalette,
        invalidate() { _skinStoreCache = null; _skinStoreRaw = null; },
        drawSpecialFx: drawSkinSpecialFx,
        drawCube2D
    };
    global.CubeSkin = CubeSkin;

    // Draw a crisp 3D Rubik's Cube character/block with 3x3 stickers on top & front faces!
    const RUBIK_TOP = ['#facc15', '#ef4444', '#38bdf8', '#4ade80', '#ffffff', '#f97316', '#38bdf8', '#facc15', '#ef4444'];
    const RUBIK_FRONT = ['#ef4444', '#ffffff', '#22c55e', '#f97316', '#38bdf8', '#facc15', '#22c55e', '#ef4444', '#ffffff'];

    function drawRubikCube3D(ctx, cam, wx, wy, wz, size, opts) {
        const o = opts || {};
        const hs = size * 0.5;
        const h = o.height || (size * 0.66);
        const wantsSkin = (o.useSkin === true) || (o.useSkin !== false && !o.topColors && !o.frontColors);
        const skin = wantsSkin ? getSkinPalette(o.skinId) : null;
        const applyCustomSkin = !!(skin && skin.isCustom);

        if (o.shadow !== false) drawShadow(ctx, cam, wx, wy, hs * 1.15, hs * 0.95, 0.36);

        if (skin && (skin.chromaLevel >= 1 || skin.id === 'lava' || skin.id === 'omega')) {
            const auraPt = cam.project(wx, wy, Math.max(0.5, wz));
            const auraR = hs * (skin.chromaLevel >= 2 ? 1.55 : 1.32);
            drawEllipse(ctx, auraPt.x, auraPt.y, auraR * auraPt.sx, auraR * auraPt.sy, null, skin.glow, skin.chromaLevel >= 2 ? 2.6 : 1.8);
        }

        const baseCol = applyCustomSkin ? skin.body : (o.tint || '#0f172a');
        const pts = drawBox(ctx, cam, wx - hs, wy - hs, wx + hs, wy + hs, wz, wz + h, baseCol, {
            top: applyCustomSkin ? skin.body : (o.frame || '#0f172a'),
            front: applyCustomSkin ? skin.body : (o.frame || '#0f172a'),
            side: applyCustomSkin ? skin.side : (o.sideTint || '#1e293b'),
            stroke: o.outline || (applyCustomSkin ? skin.border : '#020617'),
            lw: applyCustomSkin ? 1.8 : 1.4
        });

        const n = o.grid || 3;
        const topPal = applyCustomSkin ? skin.stickers9 : (o.topColors || RUBIK_TOP);
        const frontPal = applyCustomSkin ? skin.stickers9 : (o.frontColors || RUBIK_FRONT);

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

        if (batchCtx === ctx && gpuGl && !gpuContextLost) {
            const aMul = ctxAlphaMul(ctx);
            const sCol = parseColor(sideCol || shade(topCol, 0.65)) || DEFAULT_RGBA;
            const sa = sCol[3] * aMul;
            const sr = sCol[0] * sa, sg = sCol[1] * sa, sb = sCol[2] * sa;
            const segs = Math.max(12, Math.min(28, Math.round((rxT + ryT) * 0.25 + 12)));
            // Front half skirt (angle 0 -> PI)
            let pbx = b.x + rxB, pby = b.y;
            let ptx = t.x + rxT, pty = t.y;
            for (let i = 1; i <= segs; i++) {
                const ang = (i / segs) * Math.PI;
                const ca = Math.cos(ang), si = Math.sin(ang);
                const nbx = b.x + ca * rxB, nby = b.y + si * ryB;
                const ntx = t.x + ca * rxT, nty = t.y + si * ryT;
                pushQuadRaw(pbx, pby, nbx, nby, ntx, nty, ptx, pty, sr, sg, sb, sa);
                pbx = nbx; pby = nby; ptx = ntx; pty = nty;
            }
            if (stroke) {
                const sc = parseColor(stroke);
                if (sc) {
                    const sta = sc[3] * aMul;
                    const str = sc[0] * sta, stg = sc[1] * sta, stb = sc[2] * sta;
                    const hw = 0.6;
                    pushLineQuad(b.x - rxB, b.y, t.x - rxT, t.y, hw, str, stg, stb, sta);
                    pushLineQuad(b.x + rxB, b.y, t.x + rxT, t.y, hw, str, stg, stb, sta);
                    let lx = b.x + rxB, ly = b.y;
                    for (let i = 1; i <= segs; i++) {
                        const ang = (i / segs) * Math.PI;
                        const nx = b.x + Math.cos(ang) * rxB, ny = b.y + Math.sin(ang) * ryB;
                        pushLineQuad(lx, ly, nx, ny, hw, str, stg, stb, sta);
                        lx = nx; ly = ny;
                    }
                }
            }
            // Top disk
            drawEllipse(ctx, t.x, t.y, rxT, ryT, topCol, stroke, 1.2);
            return { b, t, rxT, ryT };
        }

        ctx.save();
        ctx.fillStyle = sideCol || shade(topCol, 0.65);
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, rxB, ryB, 0, 0, Math.PI);
        ctx.lineTo(t.x - rxT, t.y);
        ctx.ellipse(t.x, t.y, rxT, ryT, 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.2; ctx.stroke(); }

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
        const stroke = o.stroke !== undefined ? o.stroke : 'rgba(2, 6, 23, 0.45)';

        drawQuad(ctx, [
            { x: x, y: y },
            { x: x + depthX, y: y - depthY },
            { x: x + w + depthX, y: y - depthY },
            { x: x + w, y: y }
        ], topCol, stroke, 1);

        drawQuad(ctx, [
            { x: x + w, y: y },
            { x: x + w + depthX, y: y - depthY },
            { x: x + w + depthX, y: y + h - depthY },
            { x: x + w, y: y + h }
        ], sideCol, stroke, 1);

        drawRect(ctx, x, y, w, h, frontCol, stroke, 1.2);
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
        let val = false;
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
        refresh: refreshGpuModes,
        init: initGpuBatcher,
        beginScene,
        flush,
        endScene,
        isBatching,
        getBackend: () => gpuBackend,
        getStats
    };

    // ---------------- Saved level progress + double-confirm Level-1 restart ----------------
    const progressRegs = Object.create(null);
    const CubeProgress = {
        load(id, def) {
            const fallback = def == null ? 1 : def;
            try {
                const v = parseInt(localStorage.getItem('cube_prog_' + id), 10);
                return Number.isFinite(v) && v >= 1 ? v : fallback;
            } catch (_) { return fallback; }
        },
        save(id, lv) {
            try { localStorage.setItem('cube_prog_' + id, String(Math.max(1, parseInt(lv, 10) || 1))); } catch (_) {}
        },
        register(id, api) { if (id && api) progressRegs[id] = api; },
        get(id) { return progressRegs[id] || null; },
        restartLevel1(id) {
            this.save(id, 1);
            const r = progressRegs[id];
            if (r && typeof r.restart === 'function') { try { r.restart(); } catch (_) {} }
        },
        mountRestartButtons() {
            let mounted = 0;
            try {
                if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return 0;
                ensureStyles();
                const panels = document.querySelectorAll('.game-panel[id^="panel-"]');
                for (let i = 0; i < panels.length; i++) {
                    const panel = panels[i];
                    if (!panel || !panel.id) continue;
                    const pid = panel.id.slice('panel-'.length);
                    if (!progressRegs[pid]) continue;
                    if (typeof document.getElementById === 'function' && document.getElementById('btn-level1-' + pid)) continue;
                    const host = findToggleHost(panel);
                    if (!host) continue;
                    const btn = document.createElement('button');
                    if (!btn) continue;
                    btn.type = 'button';
                    btn.id = 'btn-level1-' + pid;
                    btn.className = 'btn-3d-toggle btn-level1-restart';
                    btn.textContent = '↺ Level 1';
                    btn.title = 'Restart from Level 1 (press twice to confirm)';
                    if (typeof btn.setAttribute === 'function') btn.setAttribute('aria-pressed', 'false');
                    if (typeof btn.addEventListener === 'function') {
                        btn.addEventListener('click', (e) => {
                            if (e && e.stopPropagation) e.stopPropagation();
                            const armed = btn._level1ArmedUntil && Date.now() < btn._level1ArmedUntil;
                            const disarm = () => {
                                if (btn._level1Timer) clearTimeout(btn._level1Timer);
                                btn._level1ArmedUntil = 0;
                                btn.textContent = '↺ Level 1';
                                if (btn.classList && btn.classList.remove) btn.classList.remove('is-armed');
                                if (typeof btn.setAttribute === 'function') btn.setAttribute('aria-pressed', 'false');
                            };
                            if (!armed) {
                                btn._level1ArmedUntil = Date.now() + 4000;
                                btn.textContent = '⚠️ Sure? Tap again = Level 1';
                                if (btn.classList && btn.classList.add) btn.classList.add('is-armed');
                                if (typeof btn.setAttribute === 'function') btn.setAttribute('aria-pressed', 'true');
                                btn._level1Timer = setTimeout(disarm, 4000);
                                return;
                            }
                            disarm();
                            CubeProgress.restartLevel1(pid);
                        });
                    }
                    const firstBtn = typeof host.querySelector === 'function' ? host.querySelector('button') : null;
                    if (firstBtn && typeof host.insertBefore === 'function') host.insertBefore(btn, firstBtn);
                    else if (typeof host.appendChild === 'function') host.appendChild(btn);
                    else continue;
                    mounted++;
                }
            } catch (_) {}
            return mounted;
        }
    };
    global.CubeProgress = CubeProgress;

    global.Cube3D = {
        isEnabled,
        setEnabled,
        toggle,
        mountToggle,
        syncToggleBtn,
        mountAllUniversal,
        mountExternalStage,
        isUniversalEnabled,
        syncMega,
        syncExternalStage,
        initGameMode2Page,
        initGameMode3Page,
        getCanvasPoint,
        getNativeIds: () => Array.from(nativeIds),
        shade,
        makeTiltedCam,
        makeForwardCam,
        drawQuad,
        drawRect,
        drawGradientRect,
        drawLine,
        drawEllipse,
        drawRadialDisc,
        drawShadow,
        drawBox,
        drawRubikCube3D,
        drawCylinder3D,
        drawObbyBox3D
    };
})(typeof window !== 'undefined' ? window : globalThis);
