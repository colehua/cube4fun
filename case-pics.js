/* Cube4Fun Case Pictures
 * Realistic pictures of the algorithm cases: one real 3D cube, painted before with light, shine and shadow (tools/make-case-cube.mjs, case-cube-1.png).
 * Each tile gets its colour here. Only pictures on the screen are painted, so a page with hundreds of cases stays fast.
 * Until the cube is loaded, or without a canvas, the simple drawing below stays.
 */
(function (global) {
    'use strict';
    const W = 600, H = 576, w = W / 2, h = H / 2, BODY = 34, SHADOW = 35;
    // plan colour -> colour of the real plastic [r, g, b]
    const PLASTIC = { '#FFE600': [255, 211, 0], '#FFFFFF': [244, 246, 250], '#2ecc71': [0, 165, 74], '#3498db': [10, 92, 214], '#e74c3c': [214, 24, 34], '#e67e22': [255, 104, 10], '#4b5563': [104, 112, 124], '#374151': [52, 57, 66] };
    let parts = null, state = 0, waiting = []; const sprites = new Map();

    function read(img) { // the pixels of each part
        const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, H).data;
        if (!d || d.length !== W * H * 4) throw new Error('no pixels');
        const out = Array.from({ length: 36 }, () => ({ x0: 1e9, y0: 1e9, x1: -1, y1: -1, px: [] }));
        for (let k = 0; k < W * H; k++) { const id = Math.round(d[k * 4] / 6); if (!id || id > SHADOW) continue; const p = out[id], a = (k % W) >> 1, b = Math.floor(k / W) >> 1; p.px.push(a, b, d[k * 4 + 1], d[k * 4 + 2]); if (a < p.x0) p.x0 = a; if (a > p.x1) p.x1 = a; if (b < p.y0) p.y0 = b; if (b > p.y1) p.y1 = b; }
        return out;
    }
    // one part in one colour, half as big: four painted pixels make one smooth pixel
    function sprite(id, col) {
        const key = id + '|' + col; let s = sprites.get(key); if (s) return s;
        const p = parts[id], n = p.x1 - p.x0 + 1, m = p.y1 - p.y0 + 1; if (n < 1) return null;
        const c = document.createElement('canvas'); c.width = n; c.height = m; const x = c.getContext('2d'), im = x.createImageData(n, m), sum = new Float32Array(n * m * 4), rgb = PLASTIC[col] || [104, 112, 124];
        for (let k = 0; k < p.px.length; k += 4) {
            const q = ((p.px[k + 1] - p.y0) * n + p.px[k] - p.x0) * 4, light = p.px[k + 2] / 190, shine = p.px[k + 3];
            if (id === SHADOW) { sum[q + 3] += p.px[k + 2] / 255; continue; }
            for (let t = 0; t < 3; t++) sum[q + t] += Math.min(255, rgb[t] * light + shine); sum[q + 3]++;
        }
        for (let q = 0; q < sum.length; q += 4) { const a = sum[q + 3]; if (!a) continue; if (id === SHADOW) { im.data[q] = 20; im.data[q + 1] = 26; im.data[q + 2] = 44; } else for (let t = 0; t < 3; t++) im.data[q + t] = sum[q + t] / a; im.data[q + 3] = a / 4 * 255 + 0.5; }
        x.putImageData(im, 0, 0); s = { c, x: p.x0, y: p.y0 }; sprites.set(key, s); return s;
    }
    // plan = { U: 9 colours, F: 9, R: 9, L: 3 (or null), B: 3 (or null) }
    function paint(canvas, plan) {
        if (!parts) return false;
        canvas.width = w; canvas.height = h; const g = canvas.getContext('2d'); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; // the soft edges of neighbours add up to one
        const put = (id, col) => { if (!col) return; const s = sprite(id, col); if (s) g.drawImage(s.c, s.x, s.y); };
        put(SHADOW, 'shadow'); put(BODY, '#374151');
        for (let k = 0; k < 9; k++) { put(1 + k, plan.U[k]); put(10 + k, plan.F[k]); put(19 + k, plan.R[k]); }
        for (let k = 0; k < 3; k++) { put(28 + k, plan.L[k]); put(31 + k, plan.B[k]); }
        g.globalCompositeOperation = 'source-over'; return true;
    }
    function load() {
        if (state || typeof global.Image !== 'function') return; state = 1; const img = new global.Image();
        img.onload = () => { try { parts = read(img); state = 2; const list = waiting; waiting = []; list.forEach((f) => f()); } catch (_) { state = 3; waiting = []; } };
        img.onerror = () => { state = 3; waiting = []; }; img.src = 'case-cube-1.png';
    }
    let eye = null; const plans = new WeakMap();
    const show = (box) => { const c = box.querySelector('canvas'), plan = plans.get(box); if (!c || !plan) return; const go = () => { if (box.dataset.seen === '1' && paint(c, plan)) box.classList.add('real'); }; box.dataset.seen = '1'; if (parts) go(); else if (state < 3) { waiting.push(go); load(); } };
    const hide = (box) => { box.dataset.seen = '0'; const c = box.querySelector('canvas'); if (c && box.classList.contains('real')) { box.classList.remove('real'); c.width = c.height = 1; } }; // gives the memory back
    // box holds a canvas and the simple drawing
    function attach(box, plan) {
        if (!box || !plan) return; plans.set(box, plan);
        if (typeof global.IntersectionObserver !== 'function') { show(box); return; }
        eye = eye || new global.IntersectionObserver((list) => list.forEach((e) => (e.isIntersecting ? show(e.target) : hide(e.target))), { rootMargin: '500px' }); eye.observe(box);
    }
    global.CasePics = { attach, paint, load, _use(img) { parts = read(img); state = 2; }, ready: () => Boolean(parts) };
})(window);
