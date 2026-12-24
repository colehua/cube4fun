// The camera scanner of the cube solving machine: one camera stream, a small picture for the colours, and a clear guide.
// It uses the values of the page (solverSize, solverFaces, PALETTE_COLORS, ...).

// which side is at the top, right, bottom and left edge of the picture, when a side looks at the camera
const SCAN_AROUND = { F: ['U', 'R', 'D', 'L'], R: ['U', 'B', 'D', 'F'], B: ['U', 'L', 'D', 'R'], L: ['U', 'F', 'D', 'B'], U: ['B', 'R', 'F', 'L'], D: ['F', 'R', 'B', 'L'] };
const SCAN_ORDER = ['F', 'R', 'B', 'L', 'U', 'D'], SCAN_COLOUR = { U: 'white', D: 'yellow', F: 'green', B: 'blue', L: 'orange', R: 'red' }, SCAN_SIDE = { U: 'top', D: 'bottom', F: 'front', B: 'back', L: 'left', R: 'right' };
const SCAN_MEGA = { U: 'white', F: 'red', FR: 'yellow', BR: 'darkblue', BL: 'darkgreen', FL: 'purple', D: 'silver', DF: 'cream', DR: 'pink', DBR: 'cyan', DBL: 'orange', DL: 'lime' };
const SCAN_WORD = { darkblue: 'dark blue', darkgreen: 'dark green', cyan: 'light blue', lime: 'light green', silver: 'grey' };
const scanWord = (c) => (SCAN_WORD[c] || c).toUpperCase();
const scanIsCube = () => typeof solverSize === 'number', scanHasMiddles = () => scanIsCube() && solverSize % 2 === 1;
const scanColours = () => (solverSize === 'pyraminx' ? ['yellow', 'green', 'blue', 'red'] : solverSize === 'megaminx' ? Object.values(SCAN_MEGA) : ['white', 'yellow', 'green', 'blue', 'orange', 'red']);
const scanMiddle = () => (solverSize === 'pyraminx' ? -1 : solverSize === 'skewb' || solverSize === 'megaminx' ? 0 : solverSize % 2 ? (solverSize * solverSize - 1) / 2 : -1);

// name = short name, hold = what to do now, arrow = how the cube turns from the side before, edge = [colour, text] at the top, right, bottom, left of the frame
function getFaceListForScanner() {
    if (solverSize === 'pyraminx') return [
        { key: 'U', name: 'FRONT side', hold: 'Hold it with one point up. Show any side to the camera.', arrow: '' },
        { key: 'R', name: 'RIGHT side', hold: 'Keep the same point up. Turn it so that the right side looks at the camera.', arrow: '⬅️' },
        { key: 'L', name: 'LEFT side', hold: 'Keep the same point up. Turn it one more time in the same way.', arrow: '⬅️' },
        { key: 'B', name: 'BOTTOM side', hold: 'Turn back to the front side. Then tip it, so that the bottom looks at the camera. The back point is up.', arrow: '⬆️' }];
    if (solverSize === 'megaminx') return ['U', 'F', 'FR', 'BR', 'BL', 'FL', 'DF', 'DR', 'DBR', 'DL', 'DBL', 'D'].map((k) => {
        const n = CubeSolver.sidesOf(k), low = SCAN_MEGA[n[3]]; return { key: k, colour: SCAN_MEGA[k], name: scanWord(SCAN_MEGA[k]) + ' side', hold: `Show the side with the ${scanWord(SCAN_MEGA[k])} middle. The ${scanWord(low)} side is at the bottom edge.`, arrow: '', edge: [null, [SCAN_MEGA[n[1]], ''], [low, scanWord(low) + ' SIDE HERE'], [SCAN_MEGA[n[5]], '']] };
    });
    return SCAN_ORDER.map((k, i) => {
        const near = SCAN_AROUND[k];
        if (scanHasMiddles()) {
            const c = SCAN_COLOUR[k], w = scanWord(c), top = scanWord(SCAN_COLOUR[near[0]]);
            const hold = k === 'F' ? `Hold the cube with the ${top} middle up. Show the ${w} middle to the camera.` : k === 'U' ? `Turn back to GREEN. Then tip the cube toward the camera, until you see the ${w} middle. BLUE is up.` : k === 'D' ? `Tip the cube the other way, until you see the ${w} middle. GREEN is up.` : `Keep ${top} up. Turn the cube until the ${w} middle looks at the camera.`;
            return { key: k, colour: c, name: w + ' side', hold, arrow: ['', '⬅️', '⬅️', '⬅️', '⬇️', '⬆️⬆️'][i], edge: near.map((n) => [SCAN_COLOUR[n], scanWord(SCAN_COLOUR[n])]) };
        }
        const w = SCAN_SIDE[k].toUpperCase(), hold = k === 'F' ? 'Hold the puzzle as you like. This is now the FRONT. Do not change what is up!' : k === 'U' ? 'Turn back to the FRONT. Then tip it toward the camera, until you see the TOP. The BACK is up.' : k === 'D' ? 'Tip it the other way, until you see the BOTTOM. The FRONT is up.' : `Keep the top up. Turn it until the ${w} side looks at the camera.`;
        return { key: k, name: w + ' side', hold, arrow: ['', '⬅️', '⬅️', '⬅️', '⬇️', '⬆️⬆️'][i], edge: near.map((n) => [null, SCAN_SIDE[n].toUpperCase()]) };
    });
}

let scannerRaw = {}, scannerLast = null, scannerStill = 0, scannerWait = 0, scannerSpots = null, scannerCtx = null, scannerFrameId = 0, scannerLastTime = 0, scannerStartNumber = 0, scannerAuto = true, scannerFinished = null;
const SCAN_PIXELS = 160, SCAN_EVERY = 110, SCAN_STILL = 900; // size of the small picture, time between two looks, how long the cube must be still (ms)
const scanEl = (id) => document.getElementById(id), scanSay = (t) => { const e = scanEl('scanner-hud-status-text'); if (e && e.textContent !== t) e.textContent = t; };

function openCameraScannerModal() {
    const modal = scanEl('camera-scanner-modal'); if (!modal) return;
    if (solverSize === 100 || solverSize === 1000) { const b = scanEl('solver-status-banner'); b.className = 'solver-banner warning'; b.innerHTML = '📷 <strong>The camera can read puzzles up to 10x10.</strong> The stickers of this one are too small.'; return; }
    modal.style.display = 'flex'; modal.scrollTop = 0; document.body.style.overflow = 'hidden';
    scannerRaw = {}; scannerFacesDone = {}; scannerFinished = null; isScannerRotating = false;
    const list = getFaceListForScanner(); list.forEach((f) => { scannerFacesDone[f.key] = false; });
    scannerCorrectionColor = solverSize === 'pyraminx' ? 'yellow' : 'white';
    renderScannerReticleGrid(); renderScannerPaletteStrip(); renderScanner3DGuideCube(); setupScanner3DOrbitListeners();
    scanEl('scanner-review-panel').style.display = 'none'; scanEl('scanner-all-done-banner').style.display = 'none';
    showScannerSide(list[0].key, true); startScannerCamera(); playSound('scan');
}

function closeCameraScannerModal() {
    const modal = scanEl('camera-scanner-modal'); if (modal) { modal.style.display = 'none'; modal.scrollTop = 0; }
    document.body.style.overflow = ''; stopScannerCamera();
}

// --- CAMERA: started one time, it stays on for all sides ---
async function startScannerCamera() {
    stopScannerCamera(); const mine = ++scannerStartNumber, video = scanEl('scanner-video'), img = scanEl('scanner-img-preview');
    if (img) img.style.display = 'none'; if (video) video.style.display = 'block';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { scanSay('No camera here. Press "Upload picture" to use a photo.'); return; }
    scanSay('Starting the camera...');
    try {
        // a small picture is enough for the colours and keeps everything smooth
        const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: scannerUsingBackCamera ? { ideal: 'environment' } : 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } });
        if (mine !== scannerStartNumber || scanEl('camera-scanner-modal').style.display === 'none') { stream.getTracks().forEach((t) => t.stop()); return; }
        scannerVideoStream = stream; video.srcObject = stream; await video.play(); scannerSpots = null; scannerFrameId = requestAnimationFrame(scannerTick);
    } catch (err) {
        if (mine !== scannerStartNumber) return;
        scanSay(err && err.name === 'NotAllowedError' ? 'The camera is blocked. Allow it in the browser, or press "Upload picture".' : 'The camera does not start. Press "Upload picture" to use a photo.');
    }
}

function stopScannerCamera() {
    scannerStartNumber++; if (scannerVideoStream) { try { scannerVideoStream.getTracks().forEach((t) => t.stop()); } catch (e) { /* it is off already */ } scannerVideoStream = null; }
    cancelAnimationFrame(scannerFrameId); scannerFrameId = 0; const video = scanEl('scanner-video'); if (video) video.srcObject = null;
}

function flipCameraFacing() { scannerUsingBackCamera = !scannerUsingBackCamera; startScannerCamera(); playSound('turn'); }
function toggleScannerAuto() { scannerAuto = !scannerAuto; scannerStill = 0; const b = scanEl('btn-scanner-auto'); if (b) { b.textContent = scannerAuto ? '✨ Auto photo: ON' : '✋ Auto photo: OFF'; b.setAttribute('aria-pressed', String(scannerAuto)); } playSound('turn'); }

// the part of the camera picture that lies inside the drawn frame (the picture fills its box, so some of it is cut off)
function scannerFrameBox(view, box, w, h) { const k = Math.max(view.width / w, view.height / h); return { x: (box.left - view.left - (view.width - w * k) / 2) / k, y: (box.top - view.top - (view.height - h * k) / 2) / k, w: box.width / k, h: box.height / k }; }
function scannerSource() {
    const img = scanEl('scanner-img-preview'), video = scanEl('scanner-video');
    if (img && img.style.display !== 'none' && img.complete && img.naturalWidth) return [img, img.naturalWidth, img.naturalHeight];
    return video && video.srcObject && video.readyState >= 2 && video.videoWidth ? [video, video.videoWidth, video.videoHeight] : null;
}
// measures the colour of every sticker: the middle value of a small patch, so that a gleam or a scratch does not count
function measureScanner() {
    const src = scannerSource(); if (!src) return null; const [el, w, h] = src, grid = scanEl('scanner-grid-overlay'), dots = grid.querySelectorAll('.scanner-cell-dot');
    if (!scannerSpots || scannerSpots.w !== w || scannerSpots.h !== h || scannerSpots.el !== el || scannerSpots.n !== dots.length) {
        const box = grid.getBoundingClientRect(), view = el.getBoundingClientRect(); if (!box.width || !view.width) return null;
        scannerSpots = { el, w, h, n: dots.length, part: scannerFrameBox(view, box, w, h), at: [...dots].map((d) => { const r = d.getBoundingClientRect(); return [(r.left + r.width / 2 - box.left) / box.width * SCAN_PIXELS, (r.top + r.height / 2 - box.top) / box.height * SCAN_PIXELS]; }) };
    }
    if (!scannerCtx) { const c = scanEl('scanner-canvas'); c.width = c.height = SCAN_PIXELS; scannerCtx = c.getContext('2d', { willReadFrequently: true }); }
    const p = scannerSpots.part; scannerCtx.drawImage(el, p.x, p.y, p.w, p.h, 0, 0, SCAN_PIXELS, SCAN_PIXELS);
    const px = scannerCtx.getImageData(0, 0, SCAN_PIXELS, SCAN_PIXELS).data, size = scanIsCube() ? SCAN_PIXELS / solverSize * 0.2 : 7, r = Math.max(1, Math.round(size)), step = r > 5 ? 2 : 1;
    return scannerSpots.at.map(([cx, cy]) => { const v = [[], [], []]; for (let y = Math.round(cy) - r; y <= cy + r; y += step) for (let x = Math.round(cx) - r; x <= cx + r; x += step) if (x >= 0 && y >= 0 && x < SCAN_PIXELS && y < SCAN_PIXELS) { const o = (y * SCAN_PIXELS + x) * 4; v[0].push(px[o]); v[1].push(px[o + 1]); v[2].push(px[o + 2]); } return v.map((l) => l.sort((a, b) => a - b)[l.length >> 1] || 0); });
}
// the middles that were seen already show how the colours look in this light
function scannerKnown() { const k = {}, m = scanMiddle(); if (m >= 0 && solverSize !== 'skewb') getFaceListForScanner().forEach((f) => { if (f.colour && scannerRaw[f.key]) k[f.colour] = scannerRaw[f.key][m]; }); return k; }
const guessSide = (raw) => { const all = scanColours(), known = scannerKnown(); return raw.map((v) => CubeScanColours.guess(v, all, known)); };

function scannerTick(time) {
    if (!scannerVideoStream) return; scannerFrameId = requestAnimationFrame(scannerTick);
    if (time - scannerLastTime < SCAN_EVERY) return; const passed = Math.min(300, time - scannerLastTime); scannerLastTime = time;
    const img = scanEl('scanner-img-preview'); if (img && img.style.display !== 'none') return;
    const raw = measureScanner(); if (!raw) return; const seen = guessSide(raw), dots = scanEl('scanner-grid-overlay').querySelectorAll('.scanner-cell-dot');
    seen.forEach((s, i) => { if (dots[i] && dots[i].dataset.colour !== s.colour) { dots[i].dataset.colour = s.colour; dots[i].style.backgroundColor = PALETTE_COLORS[s.colour].hex; } });
    lookAtScannerSide(raw, seen, passed);
}
// automatic photo: the right side is in the frame and the cube is still
function lookAtScannerSide(raw, seen, passed) {
    const ring = scanEl('scanner-still'), cur = getFaceListForScanner().find((f) => f.key === scannerCurrentFace), moved = scannerLast ? Math.max(...raw.map((v, i) => Math.max(...v.map((x, k) => Math.abs(x - scannerLast[i][k]))))) : 255; scannerLast = raw;
    const show = (part) => { if (ring) ring.style.transform = `scaleX(${part.toFixed(2)})`; };
    if (scannerWait > 0) { scannerWait -= passed; scannerStill = 0; show(0); return false; }
    if (scannerFinished || isScannerRotating) { show(0); return false; }
    const m = scanMiddle(), middle = m >= 0 ? seen[m] : null, colours = new Set(seen.map((s) => s.colour)).size, clear = seen.filter((s) => s.far < 34).length >= seen.length * 0.85;
    if (scannerFacesDone[cur.key]) { scanSay(`${cur.name}: done. Press the button to take it again.`); show(0); return false; }
    if (cur.colour && middle && clear && colours > 1 && middle.colour !== cur.colour && middle.sure > 6) { scannerStill = 0; show(0); scanSay(`I see ${scanWord(middle.colour)} in the middle. Show me the ${cur.name}.`); return false; }
    if (!clear || colours < 2) { scannerStill = 0; show(0); scanSay(`Put the ${cur.name} into the frame.`); return false; }
    if (!scannerAuto) { show(0); scanSay(`Looks good. Press "Take picture" for the ${cur.name}.`); return false; }
    // cubes without a fixed middle: the picture must be another one than before
    if (!cur.colour) { const old = scannerRaw[scannerBefore(cur.key)]; if (old && raw.filter((v, i) => CubeScanColours.unlike(CubeScanColours.lab(v), CubeScanColours.lab(old[i])) < 12).length > raw.length * 0.85) { scannerStill = 0; show(0); scanSay(`Turn to the ${cur.name}.`); return false; } }
    scannerStill = moved < 26 ? scannerStill + passed : 0; show(Math.min(1, scannerStill / SCAN_STILL)); scanSay(scannerStill ? 'Hold still...' : `I see the ${cur.name}. Hold still.`);
    if (scannerStill >= SCAN_STILL) { scannerStill = 0; show(0); takeScannerSide(raw); return true; } return false;
}
const scannerBefore = (key) => { const l = getFaceListForScanner(), i = l.findIndex((f) => f.key === key); return i > 0 ? l[i - 1].key : null; };

function captureAndAnalyzeFrame() {
    if (isScannerRotating) return; const raw = measureScanner();
    if (!raw) { scanSay('There is no camera picture yet. Allow the camera, or press "Upload picture".'); playSound('glitch'); return; } // never invent a side
    takeScannerSide(raw);
}

function takeScannerSide(raw) {
    const key = scannerCurrentFace, list = getFaceListForScanner(); scannerRaw[key] = raw.map((v) => v.slice()); scannerFacesDone[key] = true; scannerWait = 700; scannerLast = null;
    const seen = guessSide(raw); solverFaces[key] = seen.map((s) => s.colour); playSound('snap');
    const view = scanEl('scanner-viewport'); if (view) { view.classList.remove('scan-taken'); void view.offsetWidth; view.classList.add('scan-taken'); }
    const img = scanEl('scanner-img-preview'); if (img && scannerVideoStream) img.style.display = 'none';
    scanEl('scanner-review-panel').style.display = 'none'; renderScanner3DGuideCube();
    const next = list.find((f) => !scannerFacesDone[f.key]); if (next) { playSound('lock'); showScannerSide(next.key); } else finishScannerColours();
}

// all sides are there: compare all stickers and look for the real cube
function finishScannerColours() {
    const box = scanEl('scanner-all-done-banner'), note = scanEl('scanner-done-note'), m = scanMiddle(); let text = 'All sides are done!', good = true;
    if (scanIsCube()) {
        const r = CubeScanColours.readCube(CubeSolver, solverSize, scannerRaw); solverFaces = r.faces; scannerRaw = r.raw; good = r.sure;
        if (!good) text = 'The pictures do not fit together. Tap a side above and take it again, or tap a wrong sticker in the picture below.';
        else text = '✅ All 6 sides fit together!' + (r.moved ? ' I put the sides into the right order.' : '') + (r.turned.length ? ` I turned ${r.turned.length === 1 ? 'one side' : r.turned.length + ' sides'} the right way.` : '');
    } else { solverFaces = CubeScanColours.match(scannerRaw, scanColours(), m).faces; text = 'All sides are done! Look at the stickers. Tap a side above to change one.'; }
    scannerFinished = { good }; if (note) { note.textContent = text; note.style.color = good ? '#4ade80' : '#fbbf24'; }
    box.style.display = 'block'; scanSay(good ? '🎉 Ready to solve!' : 'Something does not fit. Read the text.'); playSound(good ? 'victory' : 'glitch');
    renderScannerGuide(); redrawAfterScan(); const cube = scanEl('scanner-mini-3d-cube'); if (cube) { cube.querySelectorAll('.active-target').forEach((e) => e.classList.remove('active-target')); scannerRotX = -25; scannerRotY = -45; cube.style.transform = 'rotateX(-25deg) rotateY(-45deg)'; }
    if (!good) { const list = getFaceListForScanner(); openScannerReview(list[0].key); }
}
function redrawAfterScan() { renderSolver3DCube(); renderSolverNet(); updateColorBadgesAndBanner(); renderScanner3DGuideCube(); }

function handleImageFileUpload(event) {
    const file = event.target.files && event.target.files[0]; if (!file) return; const img = scanEl('scanner-img-preview'), url = URL.createObjectURL(file); event.target.value = '';
    img.onload = () => { img.style.display = 'block'; const video = scanEl('scanner-video'); if (!scannerVideoStream && video) video.style.display = 'none'; scannerSpots = null; captureAndAnalyzeFrame(); scannerSpots = null; URL.revokeObjectURL(url); };
    img.onerror = () => { URL.revokeObjectURL(url); scanSay('This file is not a picture.'); }; img.src = url;
}

// --- GUIDE: which side now, how to hold it, which side is next ---
function showScannerSide(key, first) {
    const list = getFaceListForScanner(), cur = list.find((f) => f.key === key); scannerCurrentFace = key; scannerLast = null; scannerStill = 0;
    renderScannerGuide(); updateScanner3DGuideRotation(key, first ? '0s' : '0.9s');
    const arrow = scanEl('scanner-arrow'); if (arrow) { arrow.textContent = first ? '' : cur.arrow; arrow.classList.remove('go'); void arrow.offsetWidth; if (!first && cur.arrow) arrow.classList.add('go'); }
}
function setScannerFace(key) { if (scannerFacesDone[key]) openScannerReview(key); else scanEl('scanner-review-panel').style.display = 'none'; showScannerSide(key); }

function renderScannerGuide() {
    const list = getFaceListForScanner(), i = list.findIndex((f) => f.key === scannerCurrentFace), cur = list[i], next = list.find((f, k) => k > i && !scannerFacesDone[f.key]) || list.find((f, k) => k !== i && !scannerFacesDone[f.key]), chip = (c) => (c ? `<i class="scan-chip" style="background:${PALETTE_COLORS[c].hex}"></i>` : '');
    scanEl('scanner-now').innerHTML = scannerFinished ? '<b>🎉 All sides are scanned</b>' : `<small>Side ${i + 1} of ${list.length}</small><b>${chip(cur.colour)}Show the ${cur.name}</b><span>${cur.hold}</span>`;
    scanEl('scanner-next').innerHTML = scannerFinished ? 'Press <strong>SOLVE NOW</strong>.' : next ? `Next: ${chip(next.colour)}<strong>${next.name}</strong> ${next.arrow}` : 'This is the <strong>last side</strong>!';
    const tabs = scanEl('scanner-face-tabs'); tabs.replaceChildren();
    list.forEach((f) => { const b = document.createElement('button'), done = scannerFacesDone[f.key]; b.type = 'button'; b.className = 'scanner-face-tab' + (f.key === scannerCurrentFace ? ' active' : '') + (done ? ' memorized' : ''); b.innerHTML = `${chip(f.colour)}${f.name.replace(' side', '')}${done ? ' ✅' : ''}`; b.title = done ? 'Look at this side or change a sticker' : 'Scan this side now'; b.onclick = () => { setScannerFace(f.key); playSound('turn'); }; tabs.appendChild(b); });
    // the coloured bars around the frame show which neighbour belongs at which edge
    ['top', 'right', 'bottom', 'left'].forEach((side, k) => { const bar = scanEl('scan-edge-' + side), e = cur.edge && cur.edge[k]; if (!bar) return; bar.style.display = e && !scannerFinished ? 'flex' : 'none'; if (e) { bar.style.background = e[0] ? PALETTE_COLORS[e[0]].hex : '#334155'; bar.style.color = e[0] && !['blue', 'red', 'purple', 'darkblue', 'darkgreen'].includes(e[0]) ? '#0f172a' : '#ffffff'; bar.firstElementChild.textContent = e[1]; } });
}

// --- LOOK AT A SIDE AGAIN ---
function openScannerReview(key) { scannerCurrentFace = key; scannerDetectedColors = [...solverFaces[key]]; renderScannerPaletteStrip(); renderScannerReviewGrid(); scanEl('scanner-review-name').textContent = getFaceListForScanner().find((f) => f.key === key).name; scanEl('scanner-review-panel').style.display = 'block'; }
function confirmAndApplyScannedFace() {
    const key = scannerCurrentFace; if (!scannerFacesDone[key]) return;
    // a sticker that you changed by hand keeps your colour, also when the other sides follow later
    scannerDetectedColors.forEach((c, i) => { if (c !== solverFaces[key][i]) scannerRaw[key][i] = (scannerKnown()[c] || CubeScanColours.LOOK[c]).slice(); }); solverFaces[key] = [...scannerDetectedColors];
    scanEl('scanner-review-panel').style.display = 'none'; const next = getFaceListForScanner().find((f) => !scannerFacesDone[f.key]);
    if (next) { renderScanner3DGuideCube(); showScannerSide(next.key); playSound('lock'); return; }
    redrawAfterScan(); const good = !scanIsCube() || Boolean(CubeSolver.fitScan(solverSize, solverFaces)), note = scanEl('scanner-done-note'); scannerFinished = { good }; note.textContent = good ? '✅ Saved.' + (scanIsCube() ? ' All sides fit together!' : '') : 'Saved. The sides do not fit together yet. Look at the other sides too.'; note.style.color = good ? '#4ade80' : '#fbbf24'; renderScannerGuide(); playSound(good ? 'victory' : 'lock');
}
function retakeCurrentFaceScan() {
    const key = scannerCurrentFace; scannerFacesDone[key] = false; delete scannerRaw[key]; scannerFinished = null; scannerWait = 1200; scanEl('scanner-review-panel').style.display = 'none'; scanEl('scanner-all-done-banner').style.display = 'none';
    const img = scanEl('scanner-img-preview'); if (img) img.style.display = 'none'; if (!scannerVideoStream) startScannerCamera(); showScannerSide(key); playSound('turn');
}
function finishScannerAndSolve() { closeCameraScannerModal(); calculateCubeSolution(); }
window.addEventListener('resize', () => { scannerSpots = null; });
window.addEventListener('scroll', () => { scannerSpots = null; }, true);
