// 🤳 Face Scan with a small neural network that is trained on faces. It runs in this browser; no picture leaves the device.
// It finds the face anywhere in the picture, turns its features into 128 numbers, and compares those numbers.
// Library and models: vendor/face (MIT license). They load only when somebody opens the face camera.
(function (global) {
    'use strict';
    const DIR = 'vendor/face/', NUMBERS = 128, SCALE = 1000;
    const LIMIT = 0.52; // distance of two faces: 0 = the same picture, above LIMIT = another person
    let loading = null, api = null;
    const later = (ms) => new Promise((go) => setTimeout(go, ms));
    function script(src) {
        return new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = () => bad(new Error('no script')); (document.head || document.documentElement).appendChild(s); });
    }
    async function start() {
        if (!global.faceapi) await script(DIR + 'face-api.js?v=1');
        const f = global.faceapi;
        let fast = false; try { fast = await f.tf.setBackend('webgl'); } catch (_) { /* no graphics chip */ }
        if (!fast) await f.tf.setBackend('cpu');
        await f.tf.ready();
        await Promise.all([f.nets.tinyFaceDetector.loadFromUri(DIR), f.nets.faceLandmark68TinyNet.loadFromUri(DIR), f.nets.faceRecognitionNet.loadFromUri(DIR)]);
        return (api = f);
    }
    // The loaded library, or null when it does not work here (then the old way of matching is used)
    function load() {
        if (!loading) loading = start().catch(() => { loading = null; return null; });
        return loading;
    }
    function copy(source, w, h, mirror) { // a small copy, turned like the saved picture
        const k = Math.min(1, 480 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        const g = c.getContext('2d', { willReadFrequently: true }); if (mirror) { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(source, 0, 0, c.width, c.height); return c;
    }
    function margin(c, k) { // the same picture with an empty edge around it
        const o = document.createElement('canvas'); o.width = Math.round(c.width * (1 + 2 * k)); o.height = Math.round(c.height * (1 + 2 * k)); const g = o.getContext('2d', { willReadFrequently: true });
        g.fillStyle = '#808080'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, Math.round(c.width * k), Math.round(c.height * k), c.width, c.height); return o;
    }
    function light(c) { // average brightness 0 to 255; a dark picture is made brighter
        const g = c.getContext('2d', { willReadFrequently: true }), p = g.getImageData(0, 0, c.width, c.height), d = p.data; let sum = 0, n = 0;
        for (let i = 0; i < d.length; i += 64) { sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; n++; }
        const mean = sum / Math.max(1, n);
        if (mean < 70 && mean > 3) { const e = Math.max(0.42, Math.log(95 / 255) / Math.log(mean / 255)), t = new Uint8ClampedArray(256).map((_, i) => 255 * Math.pow(i / 255, e)); for (let i = 0; i < d.length; i += 4) { d[i] = t[d[i]]; d[i + 1] = t[d[i + 1]]; d[i + 2] = t[d[i + 2]]; } g.putImageData(p, 0, 0); }
        return mean;
    }
    // One picture -> { ok, net: 128 numbers, size: part of the picture, sure } or { ok: false, error }. `off: true` = the network is not available
    async function read(source, w, h, mirror) {
        const f = await load(); if (!f) return { ok: false, off: true, error: 'The face network is not available.' };
        if (!source || !w || !h) return { ok: false, error: 'Camera is warming up...' };
        let c = copy(source, w, h, mirror), list; const mean = light(c);
        try {
            for (const [size, need, room] of [[224, 0.4, 0], [416, 0.4, 0], [224, 0.3, 0.3]]) { // the second look finds small faces, the third one faces that fill the whole picture
                if (room) c = margin(c, room);
                list = await f.detectAllFaces(c, new f.TinyFaceDetectorOptions({ inputSize: size, scoreThreshold: need })).withFaceLandmarks(true).withFaceDescriptors(); if (list.length) break;
            }
        } catch (_) { return { ok: false, off: true, error: 'The face network stopped.' }; }
        if (!list.length) return { ok: false, error: mean < 28 ? '🌙 Too dark! Turn on a light or turn to a window.' : '🔎 I see no face. Look at the camera and take off your mask or cap.' };
        const area = (r) => r.detection.box.width * r.detection.box.height; list.sort((a, b) => area(b) - area(a));
        if (list.length > 1 && area(list[1]) > area(list[0]) * 0.45) return { ok: false, crowd: true, error: '👥 I see two faces. Only one person, please!' };
        const size = list[0].detection.box.width / Math.min(c.width, c.height); if (size < 0.16) return { ok: false, error: '🔍 Come a little closer to the camera.' };
        return { ok: true, net: Array.from(list[0].descriptor), size, sure: list[0].detection.score };
    }
    const length = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0));
    const pack = (net) => net.map((v) => Math.round(v * SCALE)), unpack = (net) => net.map((v) => v / SCALE);
    const valid = (net) => Array.isArray(net) && net.length === NUMBERS && net.every((v) => Number.isFinite(v) && Math.abs(v) <= SCALE) && net.some((v) => v !== 0);
    const distance = (a, b) => { let s = 0; for (let i = 0; i < NUMBERS; i++) s += (a[i] - b[i]) ** 2; return Math.sqrt(s); };
    // Several looks -> one better average. A look that does not fit the others is left out
    function average(looks) {
        if (!looks.length) return null; const mid = looks.map((a) => [a, looks.reduce((s, b) => s + distance(a, b), 0)]).sort((a, b) => a[1] - b[1])[0][0], good = looks.filter((a) => distance(a, mid) < 0.42);
        const sum = mid.map((_, i) => good.reduce((s, a) => s + a[i], 0) / good.length), k = length(mid) / (length(sum) || 1); return sum.map((v) => v * k);
    }
    // Distance -> the score of the screens: 0.60 is just enough, 0.68 and more is very sure
    const score = (dist) => Math.max(0, Math.min(1, 0.6 + (LIMIT - dist) * 1.4));
    const percent = (dist) => Math.round(Math.max(0, Math.min(99, dist <= LIMIT ? 60 + (LIMIT - dist) * 150 : 60 - (dist - LIMIT) * 130)));
    global.CubeFaceNet = { LIMIT, load, read, pack, unpack, valid, distance, average, score, percent, later };
})(typeof window !== 'undefined' ? window : globalThis);
