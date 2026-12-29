#!/usr/bin/env node
// =============================================================================
// Cube4Fun Zero-Dependency Automated Site Verification Suite (Node 20+)
// Runs full JS/HTML syntax checks, asset/link integrity, mobile portability
// guardrails, JSON/PWA checks, and headless VM smoke tests for core arcade
// engines — works on Chromebook Crostini without installing Linux Chrome.
// Usage:
//   node verify-site.mjs
//   node verify-site.mjs --http-check=http://127.0.0.1:8080/games.html
// =============================================================================
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const httpCheckArg = args.find((a) => a.startsWith('--http-check='));
const httpCheckUrl = httpCheckArg ? httpCheckArg.slice('--http-check='.length) : '';

let passed = 0;
let failed = 0;

function pass(msg) {
    passed++;
    console.log(`  [PASS] ${msg}`);
}

function fail(msg, err) {
    failed++;
    console.error(`  [FAIL] ${msg}${err ? `: ${err.message || err}` : ''}`);
}

function createMockCtx() {
    const grad = { addColorStop() {} };
    return new Proxy({
        canvas: { width: 780, height: 480 },
        fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
        font: '12px sans-serif', textAlign: 'left', textBaseline: 'alphabetic',
        globalAlpha: 1, shadowColor: 'transparent', shadowBlur: 0,
        lineCap: 'butt', lineJoin: 'miter',
        createLinearGradient: () => grad,
        createRadialGradient: () => grad,
        measureText: (t) => ({ width: String(t || '').length * 7 }),
        getImageData: () => ({ data: new Uint8ClampedArray(48 * 48 * 4) }),
        setLineDash() {},
        getLineDash: () => []
    }, {
        get(target, prop) {
            if (prop in target) return target[prop];
            return () => {};
        }
    });
}

function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
        add(...cls) { cls.forEach((c) => set.add(c)); },
        remove(...cls) { cls.forEach((c) => set.delete(c)); },
        contains: (c) => set.has(c),
        toggle(c, force) {
            if (force === undefined) {
                if (set.has(c)) { set.delete(c); return false; }
                set.add(c); return true;
            }
            if (force) set.add(c); else set.delete(c);
            return !!force;
        }
    };
}

function makeEl(id, tag = 'div') {
    const attrs = new Map();
    const listeners = {};
    const children = [];
    return {
        id,
        tagName: tag.toUpperCase(),
        style: {},
        classList: makeClassList(),
        textContent: '',
        innerHTML: '',
        value: '',
        checked: false,
        disabled: false,
        width: tag === 'canvas' ? 780 : 0,
        height: tag === 'canvas' ? 480 : 0,
        children,
        getContext: () => createMockCtx(),
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 780, height: 480 }),
        setPointerCapture() {},
        focus() {},
        click() {},
        appendChild(child) { children.push(child); return child; },
        replaceChildren(...nodes) { children.length = 0; children.push(...nodes); },
        setAttribute(k, v) { attrs.set(k, String(v)); },
        getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
        removeAttribute(k) { attrs.delete(k); },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); }
    };
}

// CubeCraft runs with local names for the built-ins: Node looks up every sandbox global slowly (browsers do not), this makes its tests 2-3 times faster
const BUILT_INS = 'Math, Map, Set, Array, Object, Number, String, JSON, Float32Array, Float64Array, Uint8Array, Uint8ClampedArray, Uint16Array, Int16Array, Int32Array, Uint32Array, DataView, parseInt, parseFloat';
function runCubeCraft(sandbox, edit = (code) => code) {
    const code = edit(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8'));
    vm.runInContext(`((${BUILT_INS}) => {${code}\n})(${BUILT_INS});`, sandbox, { filename: 'arcade-extra-games-k.js' });
}
function makeBaseSandbox(panelId) {
    const els = new Map();
    const getEl = (id) => {
        if (!els.has(id)) els.set(id, makeEl(id, id.startsWith('canvas-') ? 'canvas' : 'div'));
        return els.get(id);
    };
    if (panelId) getEl(`panel-${panelId}`).classList.add('active');
    const store = new Map();
    const sandbox = {
        console, Math, Date, Number, String, Array, Object, Boolean, JSON, Set, Map,
        Uint8Array, Uint8ClampedArray, Float32Array, Promise,
        setTimeout, clearTimeout, setInterval, clearInterval,
        performance: { now: () => 1000 },
        requestAnimationFrame: () => 1,
        cancelAnimationFrame: () => {},
        localStorage: {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k)
        },
        sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
        document: {
            readyState: 'complete',
            head: { appendChild() {} },
            body: { appendChild() {} },
            getElementById: getEl,
            querySelector: () => null,
            createElement: (t) => makeEl('tmp', t),
            addEventListener() {}
        },
        addEventListener() {},
        ExtraArcadeGames: {
            registry: Object.create(null),
            pauseAll() {},
            initAll() {},
            helpers: {
                safeAudio() {},
                safeSfx() {},
                safeCoins: (a) => a,
                safeConfetti() {},
                readBestScore: () => 0,
                saveBestScore: (_k, s) => s,
                setElText(id, txt) { getEl(id).textContent = String(txt); },
                isPanelActive: (id) => id === panelId,
                isTypingTarget: () => false,
                getCanvasPoint: (_c, e) => ({ x: e?.x || 0, y: e?.y || 0 }),
                drawOverlay() {},
                drawMiniCubie() {},
                registerGame(id, api) { sandbox.ExtraArcadeGames.registry[id] = api; }
            }
        }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);
    return { sandbox, getEl };
}

console.log('=== Cube4Fun Automated Site Verification ===');

const entries = fs.readdirSync(ROOT);
const jsFiles = entries.filter((f) => f.endsWith('.js')).sort();
const htmlFiles = entries.filter((f) => f.endsWith('.html')).sort();

// 1. Parse all top-level JS files
console.log(`\n[1/5] Checking ${jsFiles.length} JavaScript files...`);
let jsErrs = 0;
for (const file of jsFiles) {
    try {
        const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
        new vm.Script(src, { filename: file });
    } catch (err) {
        jsErrs++;
        fail(`JS syntax error in ${file}`, err);
    }
}
if (jsErrs === 0) pass(`All ${jsFiles.length} .js files parsed with 0 syntax errors`);

// 2. Parse all HTML inline scripts, JSON islands, local asset refs, & relative-path rules
console.log(`\n[2/5] Checking ${htmlFiles.length} HTML files (inline scripts + portability + local assets)...`);
let totalInlineScripts = 0;
let totalJsonIslands = 0;
let htmlIssues = 0;
for (const file of htmlFiles) {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');

    // Relative-path guardrail (exclude protocol-relative // and external URLs)
    const rootRel = html.match(/(?:src|href)=["']\/(?!\/)/g);
    if (rootRel) {
        htmlIssues++;
        fail(`${file} has root-relative paths (${rootRel.slice(0, 3).join(', ')})`);
    }

    // Inline <script> syntax + JSON islands
    const scriptRe = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
    let m;
    let idx = 0;
    while ((m = scriptRe.exec(html)) !== null) {
        const openTag = m[1] || '';
        const body = m[2].trim();
        const srcMatch = openTag.match(/\bsrc=["']([^"']+)["']/i);
        if (srcMatch) {
            const ref = srcMatch[1];
            if (!/^(https?:|data:|blob:|\/\/)/i.test(ref)) {
                const clean = ref.split('?')[0].split('#')[0];
                if (clean && !fs.existsSync(path.join(ROOT, clean))) {
                    htmlIssues++;
                    fail(`${file} references missing script: ${ref}`);
                }
            }
            continue;
        }
        if (!body) continue;
        if (/type=["']application\/(json|ld\+json)["']/i.test(openTag)) {
            try {
                JSON.parse(body);
                totalJsonIslands++;
            } catch (err) {
                htmlIssues++;
                fail(`${file} has invalid JSON script island #${idx}`, err);
            }
        } else {
            try {
                new vm.Script(body, { filename: `${file}#script${idx}` });
                totalInlineScripts++;
            } catch (err) {
                htmlIssues++;
                fail(`${file} inline script #${idx} syntax error`, err);
            }
        }
        idx++;
    }

    // Local stylesheet links
    const cssRe = /<link[^>]+rel=["']stylesheet["'][^>]*href=["']([^"']+)["']/gi;
    while ((m = cssRe.exec(html)) !== null) {
        const ref = m[1];
        if (!/^(https?:|data:|\/\/)/i.test(ref)) {
            const clean = ref.split('?')[0].split('#')[0];
            if (clean && !fs.existsSync(path.join(ROOT, clean))) {
                htmlIssues++;
                fail(`${file} references missing stylesheet: ${ref}`);
            }
        }
    }
}
if (htmlIssues === 0) {
    pass(`All ${htmlFiles.length} .html files passed (${totalInlineScripts} inline scripts, ${totalJsonIslands} JSON islands, 0 missing assets, 0 root-relative paths)`);
}

// 3. Config & Service Worker integrity
console.log('\n[3/5] Checking JSON configs & sw.js precache manifest...');
try {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
    assert.ok(manifest.name && Array.isArray(manifest.icons), 'manifest.webmanifest missing required fields');
    if (fs.existsSync(path.join(ROOT, 'capacitor.config.json'))) {
        const cap = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
        assert.ok(cap.appId && cap.webDir, 'capacitor.config.json missing appId/webDir');
    }
    const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const urlBlock = swSrc.match(/const\s+APP_SHELL_URLS\s*=\s*\[([\s\S]*?)\];/);
    assert.ok(urlBlock, 'sw.js missing APP_SHELL_URLS');
    const swUrls = [...urlBlock[1].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
    const missingSw = swUrls.filter((u) => u !== './' && !fs.existsSync(path.join(ROOT, u.replace(/^\.\//, ''))));
    assert.equal(missingSw.length, 0, `sw.js precache lists missing files: ${missingSw.join(', ')}`);
    pass(`manifest.webmanifest, capacitor.config.json, and sw.js (${swUrls.length} precached URLs) verified`);
} catch (err) {
    fail('Config / Service Worker check', err);
}

// 4. Headless VM behavioral smoke tests (Accounts + 3D/2P + Log Balance + Cover Run)
console.log('\n[4/5] Running headless VM behavioral smoke tests...');
try {
    // 4a. CubeAccounts + Face ID identification + password security
    const { sandbox } = makeBaseSandbox(null);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-accounts.js'), 'utf8'), sandbox, { filename: 'arcade-accounts.js' });
    const CA = sandbox.CubeAccounts;
    assert.ok(CA && typeof CA.matchFaceAgainstCandidates === 'function', 'CubeAccounts missing Face ID API');

    const makeFace = (invert) => {
        const N = 48;
        const buf = new Uint8ClampedArray(N * N * 4);
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                const i = (y * N + x) * 4;
                const eye = Math.hypot(x - 16, y - 18) < 4 || Math.hypot(x - 32, y - 18) < 4;
                const band = invert ? ((Math.floor(x / 6) + Math.floor(y / 10)) % 2 === 0) : (y < 12 || eye);
                buf[i] = band ? 35 : 225;
                buf[i + 1] = band ? (invert ? 210 : 30) : 180;
                buf[i + 2] = band ? (invert ? 230 : 35) : 145;
                buf[i + 3] = 255;
            }
        }
        return CA.extractFaceSignatureFromRGBA(buf, N);
    };
    const f1 = makeFace(false);
    const f2 = makeFace(true);
    assert.ok(f1.ok && f2.ok, 'Face signature extraction failed');
    const photo = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    assert.ok(CA.createAccount('Cole', '😎', { password: 'testpassword', facePhoto: photo, faceSignature: f1.signature, faceScanRequired: true }).ok);
    assert.ok(CA.createAccount('Sam', '🧊', { password: 'sampassword', faceScanRequired: false }).ok);
    CA.signOutToGuest();
    const enrolled = await CA.listFaceEnrolledAccountsAsync('');
    assert.equal(enrolled.accounts.length, 1);
    assert.equal(CA.matchFaceAgainstCandidates(f1.signature, enrolled.accounts).account?.name, 'Cole');
    assert.equal(CA.matchFaceAgainstCandidates(f2.signature, enrolled.accounts).matched, false);
    assert.equal((await CA.signInByNameAsync('Sam', '', { faceVerified: true, faceDirectVerified: true })).ok, false);
    // Both factors required: face alone (even with legacy direct flag) fails,
    // password alone stops at needsFaceScan, wrong password + face fails,
    // correct password + verified face succeeds.
    const faceOnlyCole = await CA.signInByNameAsync('Cole', '', { faceVerified: true, faceDirectVerified: true });
    assert.equal(faceOnlyCole.ok, false, 'Face-only sign-in must fail (password also required)');
    assert.equal(faceOnlyCole.needsPassword, true, 'Face-only sign-in must ask for the password');
    const pwOnlyCole = await CA.signInByNameAsync('Cole', 'testpassword', {});
    assert.equal(pwOnlyCole.ok, false, 'Password-only sign-in must fail for Face Scan accounts');
    assert.equal(pwOnlyCole.needsFaceScan, true, 'Password-only sign-in must ask for the face scan');
    assert.equal((await CA.signInByNameAsync('Cole', 'wrongpassword', { faceVerified: true })).ok, false, 'Wrong password + face must fail');
    assert.equal((await CA.signInByNameAsync('Cole', 'testpassword', { faceVerified: true })).ok, true, 'Correct password + verified face must succeed');
    CA.signOutToGuest();
    // Regression: Face Scan v4 checks boy/girl facial profile, moles, eye color,
    // hair color & permanent face features (and stays resilient to lighting, background & slight shifts).
    assert.ok(f1.signature.includes('"v":4'), 'New face signatures must be v4 (profile + eye + hair + moles + permanent landmarks)');
    const makeTraitFace = ({ bg = [240, 236, 226], hair = [40, 28, 20], mustache = false, eye = [110, 62, 28], mole = true, moleDx = 0, moleDy = 0, girlProfile = false } = {}) => {
        const N = 48;
        const buf = new Uint8ClampedArray(N * N * 4);
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                const i = (y * N + x) * 4;
                const ex = (x - 23.5) / (N * (girlProfile ? 0.40 : 0.44)), ey = (y - 23.5) / (N * 0.47);
                if (ex * ex + ey * ey > 1) {
                    buf[i] = bg[0]; buf[i + 1] = bg[1]; buf[i + 2] = bg[2]; buf[i + 3] = 255;
                    continue;
                }
                let r = 225, g = 180, b = 148;
                if (y < 12) { r = hair[0]; g = hair[1]; b = hair[2]; }
                if (girlProfile && (x < 9 || x > 38) && y >= 10 && y <= 38) { r = hair[0]; g = hair[1]; b = hair[2]; }
                if (!girlProfile && y >= 13 && y <= 15 && ((x >= 12 && x <= 20) || (x >= 28 && x <= 36))) { r = 42; g = 30; b = 22; }
                if (mustache && y >= 31 && y <= 45 && x >= 11 && x <= 37) { r = 24; g = 18; b = 15; }
                const inEye = Math.hypot(x - 16, y - 18) < 3.4 || Math.hypot(x - 32, y - 18) < 3.4;
                if (inEye) { r = eye[0]; g = eye[1]; b = eye[2]; }
                if (mole && Math.hypot(x - (15 + moleDx), y - (27 + moleDy)) < 2.2) { r = 60; g = 34; b = 22; }
                if (girlProfile && y >= 33 && y <= 36 && x >= 19 && x <= 29) { r = 205; g = 115; b = 125; }
                buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = 255;
            }
        }
        return CA.extractFaceSignatureFromRGBA(buf, N);
    };
    const baseTrait = makeTraitFace();
    const diffBgAndShiftedMole = makeTraitFace({ bg: [25, 195, 220], moleDx: 1, moleDy: 1, mustache: true });
    const diffHairSamePerson = makeTraitFace({ bg: [25, 195, 220], hair: [235, 215, 35], mustache: true });
    const diffPerson = makeTraitFace({ hair: [235, 215, 70], eye: [32, 145, 245], mole: false, girlProfile: true });
    assert.ok(baseTrait.ok && diffBgAndShiftedMole.ok && diffHairSamePerson.ok && diffPerson.ok, 'v4 permanent-trait face extraction failed');
    const sameBgCmp = CA.compareFaceSignatures(baseTrait.signature, diffBgAndShiftedMole.signature);
    const sameHairCutCmp = CA.compareFaceSignatures(baseTrait.signature, diffHairSamePerson.signature);
    const diffPersonCmp = CA.compareFaceSignatures(baseTrait.signature, diffPerson.signature);
    assert.equal(sameBgCmp.matched, true, 'Same person in different room with slight mole shift must match');
    assert.ok(sameBgCmp.percent >= 88, `Same person with different room & shifted mole must score high (got ${sameBgCmp.percent}%)`);
    assert.equal(sameHairCutCmp.matched, true, 'Same person with haircut + mustache change must STILL match');
    assert.equal(diffPersonCmp.matched, false, 'Different person (different hair, eye color, no mole, girl vs boy profile) must be rejected');
    const parsedTrait = JSON.parse(baseTrait.signature);
    assert.equal(parsedTrait.v, 4, 'v4 signature version must be 4');
    assert.equal(parsedTrait.eye.length, 12, 'v4 signature must include 12-dim eye-color vector');
    assert.equal(parsedTrait.hair.length, 6, 'v4 signature must include 6-dim hair-color vector');
    assert.equal(parsedTrait.profile.length, 6, 'v4 signature must include 6-dim boy/girl facial profile vector');
    assert.equal(parsedTrait.perm.length, 8, 'v4 signature must include 8-dim permanent landmark vector');
    assert.equal(parsedTrait.moles.length, 32, 'v4 signature must include 32-dim mole map');
    assert.ok(parsedTrait.moles.some((v) => v > 150), 'v4 mole map must detect permanent cheek mole');
    const traitDesc = CA.describeFaceTraits(baseTrait.signature);
    assert.ok(traitDesc && traitDesc.moleCount >= 1 && traitDesc.eyeLabel && traitDesc.hairLabel && traitDesc.profileHint && traitDesc.permanentTracked, 'describeFaceTraits must summarize mole, eye color, hair color, profile & permanent landmarks');
    // ⭕ Circled-focus Face ID: user circles the face parts to focus on; the 8x8 focus mask persists in the signature and scoring uses it.
    {
        const FN = 48;
        const focusBuf = new Uint8ClampedArray(FN * FN * 4);
        for (let y = 0; y < FN; y++) for (let x = 0; x < FN; x++) {
            const i = (y * FN + x) * 4;
            const ex = (x - 23.5) / (FN * 0.44), ey = (y - 23.5) / (FN * 0.47);
            if (ex * ex + ey * ey > 1) { focusBuf[i] = 240; focusBuf[i + 1] = 236; focusBuf[i + 2] = 226; focusBuf[i + 3] = 255; continue; }
            let r = 225, g = 180, b = 148;
            if (y < 12) { r = 40; g = 28; b = 20; }
            const inEye = Math.hypot(x - 16, y - 18) < 3.4 || Math.hypot(x - 32, y - 18) < 3.4;
            if (inEye) { r = 110; g = 62; b = 28; }
            if (Math.hypot(x - 15, y - 27) < 2.2) { r = 60; g = 34; b = 22; }
            focusBuf[i] = r; focusBuf[i + 1] = g; focusBuf[i + 2] = b; focusBuf[i + 3] = 255;
        }
        const focusGrid = new Array(64).fill(0);
        for (let gy = 1; gy <= 5; gy++) for (let gx = 1; gx <= 5; gx++) focusGrid[gy * 8 + gx] = 1;
        const focusSig = CA.extractFaceSignatureFromRGBA(focusBuf, FN, { focusGrid });
        assert.ok(focusSig.ok, 'Focused face extraction must succeed');
        const parsedFocus = JSON.parse(focusSig.signature).focus;
        assert.ok(Array.isArray(parsedFocus) && parsedFocus.length === 64, 'Focused signature must persist the 64-cell 8x8 focus mask');
        assert.equal(parsedFocus.reduce((a, b) => a + (b ? 1 : 0), 0), 25, 'Focused signature must keep exactly the 25 circled 8x8 cells');
        const focusSelfCmp = CA.compareFaceSignatures(focusSig.signature, focusSig.signature);
        assert.equal(focusSelfCmp.matched, true, 'Focused signature must match itself');
        assert.ok(focusSelfCmp.percent >= 95, `Focused self-match must score very high (got ${focusSelfCmp.percent}%)`);
        const normalFocusCmp = CA.compareFaceSignatures(focusSig.signature, CA.extractFaceSignatureFromRGBA(focusBuf, FN).signature);
        assert.ok(Number.isFinite(normalFocusCmp.percent), 'Focused vs normal signature comparison must stay numeric');
        const gamesHtmlSrcFaceUi = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
        assert.ok(gamesHtmlSrcFaceUi.includes('account-face-focus-canvas') && gamesHtmlSrcFaceUi.includes('faceFocusGridFromEllipses') && gamesHtmlSrcFaceUi.includes('Circle the parts'), 'games.html must let users circle the face parts Face ID focuses on');
    }
    const makeFaceWithBg = (bgR, bgG, bgB, legacy) => {
        const N = 48;
        const buf = new Uint8ClampedArray(N * N * 4);
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                const i = (y * N + x) * 4;
                const ex = (x - 23.5) / (N * 0.44), ey = (y - 23.5) / (N * 0.47);
                if (ex * ex + ey * ey > 1) {
                    buf[i] = bgR; buf[i + 1] = bgG; buf[i + 2] = bgB; buf[i + 3] = 255;
                    continue;
                }
                const eye = Math.hypot(x - 16, y - 18) < 4 || Math.hypot(x - 32, y - 18) < 4;
                const band = y < 12 || eye;
                buf[i] = band ? 35 : 225;
                buf[i + 1] = band ? 30 : 180;
                buf[i + 2] = band ? 35 : 145;
                buf[i + 3] = 255;
            }
        }
        return CA.extractFaceSignatureFromRGBA(buf, N, legacy ? { legacy: true } : null);
    };
    const darkRoom = makeFaceWithBg(52, 48, 70);
    const brightRoom = makeFaceWithBg(250, 246, 236);
    assert.ok(darkRoom.ok && brightRoom.ok, 'Background-variant face extraction failed');
    assert.equal(CA.compareFaceSignatures(f1.signature, darkRoom.signature).matched, true, 'Same face in a dark room must match');
    assert.equal(CA.compareFaceSignatures(darkRoom.signature, brightRoom.signature).matched, true, 'Same face across different room backgrounds must match');
    // Regression: a little darker must still recognize. At ~0.18x brightness
    // the old absolute std gate rejected the frame outright ("No face
    // visible") before matching ever ran. The low-light lift must extract
    // and match in both directions, while a near-black blank still rejects.
    const makeDarkFace = (scale) => {
        const N = 48;
        const buf = new Uint8ClampedArray(N * N * 4);
        let seed = 1234567;
        for (let y = 0; y < N; y++) {
            for (let x = 0; x < N; x++) {
                const i = (y * N + x) * 4;
                const eye = Math.hypot(x - 16, y - 18) < 4 || Math.hypot(x - 32, y - 18) < 4;
                const band = y < 12 || eye;
                seed = (seed * 16807) % 2147483647;
                const noise = (seed % 13) - 6;
                buf[i] = Math.max(0, Math.round((band ? 35 : 225) * scale) + noise);
                buf[i + 1] = Math.max(0, Math.round((band ? 30 : 180) * scale) + noise);
                buf[i + 2] = Math.max(0, Math.round((band ? 35 : 145) * scale) + noise);
                buf[i + 3] = 255;
            }
        }
        return CA.extractFaceSignatureFromRGBA(buf, N);
    };
    const dim18 = makeDarkFace(0.18);
    assert.ok(dim18.ok, 'Dim (0.18x) face must extract, not hard-fail');
    assert.equal(CA.compareFaceSignatures(f1.signature, dim18.signature).matched, true, 'Bright enrollment must match dim scan');
    assert.equal(CA.compareFaceSignatures(dim18.signature, f1.signature).matched, true, 'Dim enrollment must match bright scan');
    const dim12 = makeDarkFace(0.12);
    assert.ok(dim12.ok && CA.compareFaceSignatures(f1.signature, dim12.signature).matched, 'Very dim (0.12x) face must still match');
    const blankBuf = new Uint8ClampedArray(48 * 48 * 4);
    for (let i = 0; i < 48 * 48; i++) { blankBuf[i * 4] = 10; blankBuf[i * 4 + 1] = 10; blankBuf[i * 4 + 2] = 10; blankBuf[i * 4 + 3] = 255; }
    assert.equal(CA.extractFaceSignatureFromRGBA(blankBuf, 48).ok, false, 'Near-black blank frame must still be rejected');
    // Legacy v1 extraction (pre-upgrade enrollments without a photo) works.
    const legacyF1 = makeFaceWithBg(52, 48, 70, true);
    assert.ok(legacyF1.ok && legacyF1.signature.includes('"v":1'), 'Legacy v1 extraction broken');
    assert.equal(CA.compareFaceSignatures(legacyF1.signature, makeFaceWithBg(52, 48, 70, true).signature).matched, true, 'Identical legacy v1 signatures must match');
    // 🏆 Richest Players Top-3 chart + 🛡️ admin account deletion (type "admin")
    assert.ok(typeof CA.getCoinLeaderboard === 'function', 'CubeAccounts must expose the Top-3 richest leaderboard');
    assert.ok(typeof CA.deleteAccountCloud === 'function', 'CubeAccounts must expose cloud account deletion for Admin mode');
    assert.equal((await CA.signInByNameAsync('Sam', 'sampassword')).ok, true, 'Sam must sign in to seed leaderboard coins');
    sandbox.localStorage.setItem('cube_arcade_coins', '4321');
    CA.saveActiveProgress({ skipPush: true });
    CA.signOutToGuest();
    const top3 = CA.getCoinLeaderboard(3);
    assert.ok(top3.length >= 2, 'Richest chart must include local accounts');
    assert.equal(top3[0].name, 'Sam', 'Sam must rank 1st with 4,321 coins');
    assert.equal(top3[0].coins, 4321, 'Rank 1 must show the exact coin total');
    assert.equal(top3[0].place, 1, 'Richest chart must label 1st place');
    assert.ok(top3.every((row, i) => i === 0 || row.coins <= top3[i - 1].coins), 'Richest chart must sort by coins descending');
    const delRes = await CA.deleteAccountCloud('Sam');
    assert.equal(delRes.ok, true, 'Admin delete must remove an account');
    assert.equal(delRes.removedName, 'Sam', 'Admin delete must report the removed account name');
    assert.equal(CA.listAccounts().some(a => a.name === 'Sam'), false, 'Deleted account must disappear from the account list');
    assert.equal(CA.getCoinLeaderboard(3).some(a => a.name === 'Sam'), false, 'Deleted account must disappear from the richest chart');
    const acctHtmlSrc = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    assert.ok(acctHtmlSrc.includes('id="account-podium"') && acctHtmlSrc.includes('id="account-admin-panel"'), 'games.html must include the Richest Players chart and Admin panel');
    assert.ok(acctHtmlSrc.includes('function unlockAccountAdmin') && acctHtmlSrc.includes('function adminDeleteAccount'), 'games.html must unlock Admin by typing admin and support account deletion');
    assert.ok(/function closeAccountModal\(\)[\s\S]{0,400}accountAdminUnlocked\s*=\s*false/.test(acctHtmlSrc), 'closeAccountModal must auto-lock Admin Mode when modal closes');
    pass('CubeAccounts: Face ID identify, stranger reject, password+face both-required guard, background/legacy face checks, Top-3 richest chart & admin account deletion verified');
} catch (err) {
    fail('CubeAccounts VM smoke test', err);
}

try {
    // 4b. Log Balance (Game #188): 5 block types (1 each), 6s countdown auto-place, equal weight survive, mismatch fail, Bot mode!
    const { sandbox } = makeBaseSandbox('logbalance');
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-o.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-o.js' });
    sandbox.startLogBalanceGame('local2p');
    let st = sandbox.__getLogBalanceState();
    assert.equal(st.blockTypes, 5, 'Must have exactly 5 block types');
    assert.deepEqual(Array.from(st.p1Bag), [1, 1, 1, 1, 1], 'P1 must start with 1 block of each of the 5 types');
    assert.deepEqual(Array.from(st.p2Bag), [1, 1, 1, 1, 1], 'P2 must start with 1 block of each of the 5 types');
    assert.equal(st.countdownSecs, 6, 'Normal countdown must be 6 seconds');
    assert.equal(st.riddleCountdownSecs, 8, 'Riddle countdown must be 8 seconds');
    assert.equal(st.roundCountdownMax, 6, '2P turn must use 6-second countdown');

    // Select same weight (Iron = idx 3, 6kg) and let 6s countdown finish -> auto-place & survive!
    assert.equal(st._testSelect(1, 3), true);
    assert.equal(st._testSelect(2, 3), true);
    for (let i = 0; i < 370; i++) st._testStep(1 / 60); // > 6.0s
    st = sandbox.__getLogBalanceState();
    assert.equal(st.totalMatched, 1, 'Matching weight at 0s must succeed');
    assert.equal(st.streak, 1, 'Matching must increment streak');
    assert.equal(st.p1Bag[3], 0, 'Used P1 block must be consumed (1 per type)');
    assert.equal(st.p2Bag[3], 0, 'Used P2 block must be consumed (1 per type)');
    assert.equal(st.gameOver, false, 'Equal weight must not die');

    // Advance past 1.55s celebrate pause into next 6s pick round
    for (let i = 0; i < 110; i++) st._testStep(1 / 60);
    st = sandbox.__getLogBalanceState();
    assert.equal(st.phase, 'pick');
    assert.equal(st._testSelect(1, 3), false, 'Cannot reuse already-placed block in same set');

    // Pick mismatched weights (Wool 1kg vs Obsidian 10kg) -> auto-place at 0s -> tip & die!
    assert.equal(st._testSelect(1, 0), true);
    assert.equal(st._testSelect(2, 4), true);
    for (let i = 0; i < 520 && !sandbox.__getLogBalanceState().gameOver; i++) st._testStep(1 / 60);
    assert.equal(sandbox.__getLogBalanceState().gameOver, true, 'Unequal weight after 6s auto-place must tip log & fail');

    // Verify Easy Bot ALWAYS tells you directly (6s countdown)
    for (let k = 0; k < 15; k++) {
        sandbox.startLogBalanceBot('easy');
        const es = sandbox.__getLogBalanceState();
        assert.equal(es.botClueKind, 'tell', 'Easy Bot must always tell you what to place');
        assert.equal(es.roundCountdownMax, 6, 'Easy Bot tell turn must use 6-second countdown');
        assert.ok(es.botHintText.includes('kg)'), 'Easy Bot tell must name the block and weight');
    }

    // Verify Medium Bot ALWAYS gives riddles with an 8-second countdown!
    for (let k = 0; k < 15; k++) {
        sandbox.startLogBalanceBot('medium');
        const ms = sandbox.__getLogBalanceState();
        assert.equal(ms.botClueKind, 'riddle', 'Medium Bot must give riddles');
        assert.equal(ms.roundCountdownMax, 8, 'Medium Bot riddle must use 8-second countdown');
        assert.ok(ms.countdown > 7.5 && ms.countdown <= 8, 'Riddle turn must start at 8s');
        assert.ok(!ms.botHintText.includes('kg)'), 'Medium riddle must not spoil exact kg answer directly');
        assert.ok(!ms.botHintText.toLowerCase().includes('kg'), 'Devious riddles must never mention weights at all');
        assert.ok(ms.botHintText.length >= 45, `Medium riddles must be long/devious now (got ${ms.botHintText.length} chars: "${ms.botHintText}")`);
        assert.equal(ms.riddlePoolSize, 30, 'Log Balance must ship 30 devious riddles (6 per block)');
        assert.equal(ms.hardRiddlePoolSize, 15, 'Log Balance Hard Bot must ship 15 cryptic short riddles (3 per block)');
    }
    sandbox.startLogBalanceBot('medium');
    st = sandbox.__getLogBalanceState();
    assert.equal(st._testSelect(1, st.botPlannedIdx), true);
    // At 6.5s (past normal 6s limit!), Medium riddle turn must STILL be in pick phase!
    for (let i = 0; i < 390; i++) st._testStep(1 / 60);
    assert.equal(sandbox.__getLogBalanceState().phase, 'pick', '8s riddle turn must NOT auto-place at 6.5s');
    // Finish remaining ~1.7s -> auto-places at 8s & matches!
    for (let i = 0; i < 110; i++) st._testStep(1 / 60);
    assert.equal(sandbox.__getLogBalanceState().totalMatched, 1, '8s riddle turn must auto-place & survive at 8s');
    assert.equal(sandbox.__getLogBalanceState().streak, 1, 'Riddle solve must increment streak');
    pass('Log Balance (#188): Easy Bot tells (6s), Medium Bot riddles (8s), 5 blocks (1 each), streaks, equal survive & mismatch fail verified');
} catch (err) {
    fail('Log Balance VM smoke test', err);
}

try {
    // 4c. Cover Run (#180) + real Cube3D engine
    const { sandbox } = makeBaseSandbox('coverrun');
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sandbox, { filename: 'arcade-3d-fx.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-l.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-l.js' });
    sandbox.setCoverRunDifficulty('hard');
    sandbox.startCoverRunGame();
    let st = sandbox.__getCoverRunState();
    assert.ok(st.bulletSpeed >= 1300 && st.leadFactor >= 0.9, 'Hard sniper speed/lead tuning missing');
    const hardCoverCount = st.carCount + st.wallCount;
    assert.ok(hardCoverCount <= 24 && hardCoverCount >= 10, `Hard level must have fewer covers to hide behind (got ${hardCoverCount}: ${st.carCount} cars + ${st.wallCount} walls)`);
    st._testTeleport(-12, 65);
    st._testForceSniperFire(5);
    for (let i = 0; i < 120; i++) st._testStep(1 / 60);
    st = sandbox.__getCoverRunState();
    assert.equal(st.player.hp, 3, 'Car cover must block sniper bullets');
    assert.ok(st.shotsBlocked >= 1, 'Expected blocked shots behind car');
    assert.equal(st.maxShotBulletCount, 1, `Bot must shoot one bullet at a time (max simultaneous in one shot event was ${st.maxShotBulletCount})`);
    assert.equal(st.lastShotBulletCount, 1, 'Bot last shot must be a single bullet');
    pass(`Cover Run (#180) + Cube3D: Hard sniper (${st.bulletSpeed} px/s), lead aim, and cover blocking (${st.shotsBlocked} blocked) verified`);
} catch (err) {
    fail('Cover Run VM smoke test', err);
}

try {
    // 4c2. Real WebGL2 GPU Batch Renderer + GPU hints + compositor promotion for all 3D modes
    const { sandbox } = makeBaseSandbox('holeio');
    const glLog = { vaos: 0, subData: 0, draws: 0, verts: 0, lost: 0 };
    const makeFakeWebGL2 = () => ({
        VERTEX_SHADER: 0x8B31, FRAGMENT_SHADER: 0x8B30, COMPILE_STATUS: 0x8B81, LINK_STATUS: 0x8B82,
        ARRAY_BUFFER: 0x8892, DYNAMIC_DRAW: 0x88E8, FLOAT: 0x1406, TRIANGLES: 0x0004,
        DEPTH_TEST: 0x0B71, CULL_FACE: 0x0B44, BLEND: 0x0BE2, ONE: 1, ONE_MINUS_SRC_ALPHA: 0x0303, COLOR_BUFFER_BIT: 0x4000,
        RENDERER: 0x1F01, VENDOR: 0x1F00,
        createShader: () => ({}),
        shaderSource: () => {},
        compileShader: () => {},
        getShaderParameter: () => true,
        deleteShader: () => {},
        createProgram: () => ({}),
        attachShader: () => {},
        linkProgram: () => {},
        getProgramParameter: () => true,
        deleteProgram: () => {},
        useProgram: () => {},
        getAttribLocation: () => 0,
        getUniformLocation: () => ({}),
        uniform2f: () => {},
        createBuffer: () => ({}),
        bindBuffer: () => {},
        bufferData: () => {},
        bufferSubData: () => { glLog.subData++; },
        createVertexArray: () => { glLog.vaos++; return {}; },
        bindVertexArray: () => {},
        enableVertexAttribArray: () => {},
        vertexAttribPointer: () => {},
        enable: () => {},
        disable: () => {},
        blendFunc: () => {},
        viewport: () => {},
        clearColor: () => {},
        clear: () => {},
        drawArrays: (_mode, _first, count) => { glLog.draws++; glLog.verts += count; },
        getParameter: (p) => p === 0x1F01 ? 'Mock RTX WebGL2 GPU' : 'MockVendor',
        getExtension: (name) => name === 'WEBGL_lose_context' ? { loseContext: () => { glLog.lost++; } } : null
    });
    function FakeCanvas(id) { this.id = id || ''; this.width = 640; this.height = 480; this._ev = {}; }
    FakeCanvas.prototype.addEventListener = function (t, fn) { this._ev[t] = fn; };
    FakeCanvas.prototype.getContext = function (type, attrs) {
        this.calls = this.calls || [];
        this.calls.push({ type, attrs });
        if (type === 'webgl2') return makeFakeWebGL2();
        return { fake: true };
    };
    sandbox.HTMLCanvasElement = FakeCanvas;
    const origCreateEl = sandbox.document.createElement;
    sandbox.document.createElement = function (tag) {
        if (String(tag).toLowerCase() === 'canvas') return new FakeCanvas('cube-gpu-offscreen');
        return origCreateEl.call(this, tag);
    };
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sandbox, { filename: 'arcade-3d-fx.js' });
    assert.ok(sandbox.CubeGPU && typeof sandbox.CubeGPU.install === 'function' && typeof sandbox.CubeGPU.beginScene === 'function', 'CubeGPU GPU accelerator & WebGL2 batcher API missing');

    // Hint scoping: normal game canvas gets desynchronized; HUD/face/readback canvases do NOT
    const gpuCanvas = new FakeCanvas('canvas-holeio');
    gpuCanvas.getContext('2d');
    gpuCanvas.getContext('webgl');
    assert.equal(gpuCanvas.calls[0].attrs.desynchronized, true, '2D 3D-mode game canvases must request desynchronized GPU compositing');
    assert.equal(gpuCanvas.calls[1].attrs.powerPreference, 'high-performance', 'WebGL contexts must request the high-performance GPU');
    assert.equal(gpuCanvas.calls[1].attrs.antialias, false, 'WebGL must default to no antialias for speed');

    const hudCanvas = new FakeCanvas('canvas-cubecraft-hud');
    hudCanvas.getContext('2d');
    assert.ok(!hudCanvas.calls[0].attrs || hudCanvas.calls[0].attrs.desynchronized !== true, 'Transparent HUD overlay canvas must NOT force desynchronized: true');
    const scanCanvas = new FakeCanvas('face-scan-canvas');
    scanCanvas.getContext('2d');
    assert.ok(!scanCanvas.calls[0].attrs || scanCanvas.calls[0].attrs.desynchronized !== true, 'Face scan readback canvas must NOT force desynchronized: true');

    // Regression test for 1fbb955 bug: mountToggle MUST apply GPU mode on initial mount (not only in dead mount2PToggle)
    sandbox.Cube3D.mountToggle('holeio', () => {});
    assert.equal(sandbox.document.getElementById('panel-holeio').getAttribute('data-gpu-3d'), 'on', 'mountToggle must immediately mark 3D panel with data-gpu-3d="on"');
    sandbox.CubeGPU.apply('holeio', false);
    assert.equal(sandbox.document.getElementById('panel-holeio').getAttribute('data-gpu-3d'), 'off', '2D mode must remove GPU layer promotion');
    sandbox.CubeGPU.apply('holeio', true);
    assert.equal(sandbox.document.getElementById('panel-holeio').getAttribute('data-gpu-3d'), 'on', '3D panel must re-apply GPU layer promotion');

    // detectGpu must release probe WebGL context via WEBGL_lose_context (before main GPU context is lazily initialized)
    const det = sandbox.CubeGPU.detect();
    assert.equal(det, true, 'CubeGPU.detect must detect WebGL2 GPU');
    assert.ok(glLog.lost >= 1, 'CubeGPU.detect must release its probe context via WEBGL_lose_context');

    // Real WebGL2 GPU geometry batch pipeline: beginScene -> Cube3D primitives -> endScene -> drawImage composite
    let drawImageCount = 0;
    const targetCtx = {
        save() {}, restore() {}, setTransform() {},
        drawImage() { drawImageCount++; },
        fillRect() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {}, ellipse() {}
    };
    const cam = sandbox.Cube3D.makeTiltedCam(640, 480);
    assert.equal(sandbox.CubeGPU.beginScene(targetCtx, 640, 480, { clear: '#0f172a' }), true, 'CubeGPU.beginScene must activate WebGL2 GPU batching');
    assert.equal(sandbox.CubeGPU.isBatching(targetCtx), true, 'CubeGPU.isBatching must be true during an active scene');
    sandbox.Cube3D.drawBox(targetCtx, cam, 80, 80, 180, 180, 0, 40, '#38bdf8', { stroke: '#0f172a' });
    sandbox.Cube3D.drawRubikCube3D(targetCtx, cam, 300, 240, 0, 32);
    sandbox.Cube3D.drawRadialDisc(targetCtx, 420, 260, 45, 32, '#facc15', 'rgba(250,204,21,0)', 18);
    sandbox.CubeGPU.endScene(targetCtx);
    const gpuStats = sandbox.CubeGPU.getStats();
    assert.equal(gpuStats.backend, 'webgl2', `CubeGPU must use webgl2 backend when available (got ${gpuStats.backend})`);
    assert.ok(glLog.vaos >= 1, 'CubeGPU must initialize a WebGL2 Vertex Array Object (VAO)');
    assert.ok(glLog.subData >= 1 && glLog.draws === 1 && glLog.verts >= 60, `CubeGPU must batch all 3D geometry into 1 WebGL2 draw call (draws=${glLog.draws}, verts=${glLog.verts})`);
    assert.equal(drawImageCount, 1, 'CubeGPU.endScene must composite the GPU framebuffer onto the game canvas once');
    assert.ok(gpuStats.totalTriangles >= 20, `CubeGPU stats must report batched GPU triangles (got ${gpuStats.totalTriangles})`);

    const fxSrc = fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8');
    assert.ok(fxSrc.includes('.cube-gpu-3d canvas') && fxSrc.includes('will-change: transform'), '3D canvases must get a dedicated GPU compositor layer');
    pass(`3D GPU acceleration: WebGL2 shared VAO batcher (${glLog.draws} draw call, ${gpuStats.totalTriangles} tris), safe hint scoping & mountToggle wiring verified`);
} catch (err) {
    fail('3D GPU acceleration VM test', err);
}

try {
    // 4d. Unified Battle...-style CubeJoin multi-client sync (Log Balance Online 2P + Red Light + Battle)
    const sharedStore = new Map();
    const makeClient = (panelId) => {
        const ctxObj = makeBaseSandbox(panelId);
        const sb = ctxObj.sandbox;
        sb.localStorage = {
            getItem: (k) => (sharedStore.has(k) ? sharedStore.get(k) : null),
            setItem: (k, v) => sharedStore.set(k, String(v)),
            removeItem: (k) => sharedStore.delete(k)
        };
        sb.CUBE_FIREBASE_CONFIG = { projectId: 'cube4fun-eefe2' };
        sb.document.querySelectorAll = () => [];
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sb, { filename: 'arcade-3d-fx.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-multiplayer.js'), 'utf8'), sb, { filename: 'arcade-multiplayer.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-o.js'), 'utf8'), sb, { filename: 'arcade-extra-games-o.js' });
        return sb;
    };
    const hostSb = makeClient('logbalance');
    const guestSb = makeClient('logbalance');
    hostSb.CubeJoin.openLobby('logbalance');
    hostSb.CubeJoin.openHostSetup();
    assert.equal(await hostSb.CubeJoin.setHostCode('CUBE77'), true);
    assert.equal(hostSb.CubeJoin.getState().uiView, 'host_waiting');

    guestSb.CubeJoin.openLobby('logbalance');
    guestSb.CubeJoin.openJoinSetup();
    assert.equal(await guestSb.CubeJoin.sendJoinRequest('BAD99', 'Alex'), false);
    assert.ok(guestSb.CubeJoin.getState().lastError.includes('not found'));
    assert.equal(await guestSb.CubeJoin.sendJoinRequest('CUBE77', 'Alex'), true);

    await hostSb.CubeJoin._pollNow();
    await guestSb.CubeJoin._pollNow();
    assert.equal(hostSb.CubeJoin.getState().uiView, 'playing', 'Host must auto-start at 2/2');
    assert.equal(guestSb.CubeJoin.getState().uiView, 'playing', 'Guest must auto-start at 2/2');

    // Floating top room-code/player-name bar must be removed so it never blocks game controls, while session roster keeps both players synced
    const mpSrcCheck = fs.readFileSync(path.join(ROOT, 'arcade-multiplayer.js'), 'utf8');
    assert.ok(!mpSrcCheck.includes("bar.id = 'cube-join-livebar'") && !mpSrcCheck.includes('ensureLiveBarDOM'), 'arcade-multiplayer.js must not inject the floating top #cube-join-livebar');
    for (const sb of [hostSb, guestSb]) {
        const bodyKids = (sb.document.body && sb.document.body.children) || [];
        assert.ok(!bodyKids.some(c => c && c.id === 'cube-join-livebar'), 'Floating top #cube-join-livebar must not be appended to document.body');
        const sess = sb.CubeJoin.getSession('logbalance');
        assert.ok(sess && Array.isArray(sess.roster) && sess.roster.length >= 2, 'Live session roster must track both players');
        assert.ok(sess.roster.some(r => r.name === 'Alex'), 'Live session roster must carry friend name (Alex)');
        assert.ok(sess.roster.every(r => Boolean(r.avatar)), 'Live session roster must carry presence avatars');
    }

    // Multiplayer only where it fits: mounting removes Host/Join from
    // solo-only games and keeps/creates it on true 2P adapter games.
    const fakeJoinBtn = { removed: false, remove() { this.removed = true; } };
    const fakeHostEl = {
        appended: [],
        querySelector: () => null,
        appendChild(b) { this.appended.push(b); },
        insertBefore(b) { this.appended.push(b); }
    };
    const fakePanels = [
        { id: 'panel-runner', querySelector: (sel) => sel === '.cube-join-bezel-btn' ? fakeJoinBtn : null },
        { id: 'panel-logbalance', querySelector: (sel) => sel === '.switch-bezel-center' ? fakeHostEl : null }
    ];
    const origQSA = hostSb.document.querySelectorAll;
    hostSb.document.querySelectorAll = (sel) => String(sel).includes('.game-panel') ? fakePanels : [];
    hostSb.CubeJoin.mountAllGameButtons();
    hostSb.document.querySelectorAll = origQSA;
    assert.ok(fakeJoinBtn.removed, 'Solo-only game panel must lose its Host/Join button');
    assert.ok(fakeHostEl.appended.length >= 1, 'True 2P adapter game panel must keep/gain its Host/Join button');
    hostSb.CubeJoin.openLobby('runner');
    assert.equal(hostSb.CubeJoin.getState().gameId, 'logbalance', 'Lobby must refuse solo-only games');

    // Sync Guest pick (Obsidian = idx 4) -> Host picks same (idx 4) -> 6s countdown ends -> BOTH survive!
    assert.equal(guestSb.__getLogBalanceState()._testSelect(2, 4), true);
    await hostSb.CubeJoin._pollNow();
    assert.equal(hostSb.__getLogBalanceState()._testSelect(1, 4), true);
    hostSb.__getLogBalanceState()._testForceCountdownEnd();
    await guestSb.CubeJoin._pollNow();
    assert.equal(hostSb.__getLogBalanceState().totalMatched, 1, 'Host must match synced Guest block');
    assert.equal(guestSb.__getLogBalanceState().totalMatched, 1, 'Guest must receive synced match');

    // Verify Red Light uses real cube4fun-eefe2 project, HTML hidden, and still has NPC mode
    const rlSrc = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-a.js'), 'utf8');
    assert.ok(!rlSrc.includes('cube4fun-leaderboard'), 'Red Light must not reference broken cube4fun-leaderboard project');
    const gamesHtml = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    assert.ok(gamesHtml.includes('id="redlight-lobby-overlay" class="battle-lobby-overlay" hidden'), 'Red Light lobby must use hidden attribute matching Battle...');
    assert.ok(gamesHtml.includes('Play NPC Mode (vs 10 NPCs)'), 'Red Light must keep NPC Mode option');
    assert.ok(gamesHtml.includes('arcade-multiplayer.js'), 'games.html must load arcade-multiplayer.js');

    // Host/Join cloud-save verification must exist in ALL THREE lobby systems
    // (CubeJoin generic, Battle bespoke, Redlight bespoke) — a silently
    // dropped PATCH in any of them produced the exact user report:
    // Host saw "Room LIVE", dad typed the code, guest got "code not found".
    const battleSrcCheck = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-n.js'), 'utf8');
    assert.ok(mpSrcCheck.includes('confirmHostRoomInCloud') && battleSrcCheck.includes('confirmHostRoomInCloud') && rlSrc.includes('mpConfirmHostRoomInCloud'), 'All 3 lobby systems must verify the cloud room save before claiming LIVE');
    assert.ok(mpSrcCheck.includes('readRoomWithStatus') && battleSrcCheck.includes('readRoomWithStatus') && rlSrc.includes('mpCloudReadWithStatus'), 'All 3 lobby systems must use status-aware room lookups (transient 429 is not "not found")');

    hostSb.CubeJoin.leaveRoom(false);
    guestSb.CubeJoin.leaveRoom(false);

    // Real-world regression: Host/Join with 1-hour cross-device clock skew AND CubeCraft 3D onStartMatch(matchCtx) object unpacking!
    {
        const skewStore = new Map();
        const mkSkewClient = (gameId, clockOffsetMs, loadCubeCraft) => {
            const { sandbox: sb } = makeBaseSandbox(gameId);
            const RealDate = Date;
            sb.Date = class extends RealDate {
                static now() { return RealDate.now() + clockOffsetMs; }
            };
            sb.localStorage = {
                getItem: (k) => (skewStore.has(k) ? skewStore.get(k) : null),
                setItem: (k, v) => skewStore.set(k, String(v)),
                removeItem: (k) => skewStore.delete(k)
            };
            sb.CUBE_FIREBASE_CONFIG = { projectId: 'cube4fun-eefe2' };
            sb.HTMLElement = { prototype: {} };
            sb.HTMLDialogElement = { prototype: {} };
            sb.document.querySelectorAll = () => [];
            vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sb, { filename: 'arcade-3d-fx.js' });
            vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-multiplayer.js'), 'utf8'), sb, { filename: 'arcade-multiplayer.js' });
            if (loadCubeCraft) {
                runCubeCraft(sb);
            } else {
                vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-o.js'), 'utf8'), sb, { filename: 'arcade-extra-games-o.js' });
            }
            return sb;
        };
        // Host clock 1 hour ahead of Guest clock — must NEVER drop Guest or get stuck waiting at 2/2!
        const ccHost = mkSkewClient('cubecraft', 3600000, true);
        const ccGuest = mkSkewClient('cubecraft', 0, true);
        ccHost.CubeJoin.openLobby('cubecraft');
        ccHost.CubeJoin.openHostSetup();
        assert.equal(await ccHost.CubeJoin.setHostCode('DAD2P'), true);
        assert.equal(ccHost.CubeJoin.getState().uiView, 'host_waiting');
        ccGuest.CubeJoin.openLobby('cubecraft');
        ccGuest.CubeJoin.openJoinSetup();
        assert.equal(await ccGuest.CubeJoin.sendJoinRequest('DAD2P', 'Cole'), true);
        await ccHost.CubeJoin._pollNow();
        await ccGuest.CubeJoin._pollNow();
        assert.equal(ccHost.CubeJoin.getState().uiView, 'playing', 'CubeCraft Host must auto-start at 2/2 even with 1h clock skew (no onStartMatch crash)');
        assert.equal(ccGuest.CubeJoin.getState().uiView, 'playing', 'CubeCraft Guest must auto-start at 2/2 and never stay stuck on wait until all 2 players join');
        const hostReg = ccHost.ExtraArcadeGames.registry.cubecraft;
        const guestReg = ccGuest.ExtraArcadeGames.registry.cubecraft;
        assert.equal(hostReg.getDebugState().onlineRole, 'host', 'CubeCraft Host onlineRole must be string "host", not matchCtx object');
        assert.equal(guestReg.getDebugState().onlineRole, 'guest', 'CubeCraft Guest onlineRole must be string "guest", not matchCtx object');
        ccHost.CubeJoin.leaveRoom(false);
        ccGuest.CubeJoin.leaveRoom(false);
    }
    // Regression (real user report): Host creates a code, dad types it, guest
    // screen says "no code called that" even though Host made it. Root cause
    // chain against real Firestore: writes returned 429 RESOURCE_EXHAUSTED
    // (quota) while reads still worked, and every lobby swallowed the failed
    // PATCH — Host UI claimed LIVE from localStorage alone, guest (other
    // device, no local copy) correctly got 404 and reported "not found".
    {
        const makeFlakyCloudClient = (fetchImpl) => {
            const { sandbox: sb } = makeBaseSandbox('logbalance');
            const ownStore = new Map();
            sb.localStorage = {
                getItem: (k) => (ownStore.has(k) ? ownStore.get(k) : null),
                setItem: (k, v) => ownStore.set(k, String(v)),
                removeItem: (k) => ownStore.delete(k)
            };
            sb.CUBE_FIREBASE_CONFIG = { projectId: 'cube4fun-eefe2' };
            sb.document.querySelectorAll = () => [];
            sb.fetch = fetchImpl;
            vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sb, { filename: 'arcade-3d-fx.js' });
            vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-multiplayer.js'), 'utf8'), sb, { filename: 'arcade-multiplayer.js' });
            vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-o.js'), 'utf8'), sb, { filename: 'arcade-extra-games-o.js' });
            return sb;
        };
        // Host side: every PATCH is rejected with 429 (Firestore quota) exactly
        // like the live incident. Host must NOT enter host_waiting/LIVE and
        // must explain honestly instead of sharing a phantom code.
        const quotaFetch = async (url, init = {}) => (init.method === 'PATCH')
            ? { ok: false, status: 429, json: async () => ({}) }
            : { ok: false, status: 404, json: async () => ({}) };
        const qHost = makeFlakyCloudClient(quotaFetch);
        qHost.CubeJoin.openLobby('logbalance');
        qHost.CubeJoin.openHostSetup();
        assert.equal(await qHost.CubeJoin.setHostCode('QUOTA9'), false, 'Host must refuse to go LIVE when the cloud save fails with 429');
        assert.notEqual(qHost.CubeJoin.getState().uiView, 'host_waiting', 'Host must stay on host_setup when the cloud save fails');
        assert.ok(/cloud/i.test(qHost.CubeJoin.getState().lastError), `Host must honestly explain the failed cloud save, got: ${qHost.CubeJoin.getState().lastError}`);

        // Guest side: transient 429 on lookup must NOT be misreported as a
        // plain "room not found" (the room may exist; we just cannot ask).
        const qGuest = makeFlakyCloudClient(async () => ({ ok: false, status: 429, json: async () => ({}) }));
        qGuest.CubeJoin.openLobby('logbalance');
        qGuest.CubeJoin.openJoinSetup();
        assert.equal(await qGuest.CubeJoin.sendJoinRequest('QUOTA9', 'Alex'), false);
        assert.ok(!qGuest.CubeJoin.getState().lastError.includes('not found'), `Transient 429 must not be reported as not-found, got: ${qGuest.CubeJoin.getState().lastError}`);
        assert.ok(/room server/i.test(qGuest.CubeJoin.getState().lastError), 'Guest transient error must point at the room server/retry');

        // Guest retry window: room appears in the cloud a moment after the
        // first lookups (Host was mid "Set Code") — join must still succeed.
        const delayedDocs = new Map();
        let delayGets = 0;
        const delayedFetch = async (url, init = {}) => {
            const docId = decodeURIComponent(String(url).split('/documents/')[1].split('?')[0]);
            if ((init.method || 'GET') === 'PATCH') {
                const body = JSON.parse(init.body);
                const cur = delayedDocs.get(docId) || { fields: {} };
                Object.assign(cur.fields, body.fields);
                delayedDocs.set(docId, cur);
                return { ok: true, status: 200, json: async () => cur };
            }
            delayGets++;
            if (delayGets === 2) {
                delayedDocs.set(docId, { fields: { hostJson: { stringValue: JSON.stringify({ status: 'waiting', code: 'DELAY9', sessionId: 's_delay', targetPlayers: 2, hostId: 'host_delay', hostName: 'Host', roster: [{ slot: 0, clientId: 'host_delay', name: 'Host' }], kickedIds: [] }) } } });
                return { ok: false, status: 404, json: async () => ({}) };
            }
            const doc = delayedDocs.get(docId);
            if (!doc) return { ok: false, status: 404, json: async () => ({}) };
            return { ok: true, status: 200, json: async () => doc };
        };
        const dGuest = makeFlakyCloudClient(delayedFetch);
        dGuest.CubeJoin.openLobby('logbalance');
        dGuest.CubeJoin.openJoinSetup();
        assert.equal(await dGuest.CubeJoin.sendJoinRequest('DELAY9', 'Alex'), true, 'Guest must keep looking and join a room that appears moments later');
        assert.equal(dGuest.CubeJoin.getState().uiView, 'join_waiting', 'Delayed-room guest must land in join_waiting');
    }
    pass('Unified Battle-style CubeJoin: 2-client Host/Join/Error/Auto-Start (Log Balance + CubeCraft 3D with 1h clock-skew guard) + Red Light Firebase/HTML verified');
} catch (err) {
    fail('Unified CubeJoin VM smoke test', err);
}

try {
    // 4e. CubeCraft 3D Minecraft+ (#123): 171 unique tiles, 152 blocks, unlimited Creative fly, Wool as block, animal food drops, eat-on-press food!
    const { sandbox } = makeBaseSandbox('cubecraft');
    let fakeNow = 1000;
    sandbox.performance = { now: () => fakeNow };
    sandbox.HTMLElement = { prototype: {} };
    sandbox.HTMLDialogElement = { prototype: {} };
    sandbox.document.querySelectorAll = () => [];
    runCubeCraft(sandbox);
    const Core = sandbox.CubeCraftCore;
    const CC = sandbox.CubeCraftActions;
    const reg = sandbox.ExtraArcadeGames.registry.cubecraft;
    assert.ok(Core && CC && reg, 'CubeCraftCore, CubeCraftActions and registry must exist');
    assert.equal(Core.MAX_HEARTS, 10, 'CubeCraft must have authentic 10 Hearts');
    assert.equal(Core.MAX_HUNGER, 10, 'CubeCraft must have authentic 10 Hunger');
    assert.equal(Core.ATLAS_TILES, 246, 'CubeCraft must have 246 painted tiles (215 materials + 23 flavours of grass, stone, sand, leaves... + the Cube Portal + 3 for the Bee Hive + 4 for the Bee Nest)');
    assert.equal(Core.BLOCKS.filter(Boolean).length, 198, 'CubeCraft must have 198 blocks (Cube Portal 194, Bee Hive 196 and 197, Bee Nest 198 and 199, incl. 4 Saplings 179..182, Iron Bars 183, 5 Stairs 184..188, Crimson/Warped Nylium 189-190, Basalt 191, Blackstone 192 & Soul Soil 193)');
    assert.ok(Core.ITEMS.b_179 && Core.ITEMS.b_180 && Core.ITEMS.b_181 && Core.ITEMS.b_182 && Core.ITEMS.b_183 && Core.ITEMS.bone_meal && Core.ITEMS.saddle && Core.ITEMS.egg_horse, 'CubeCraft must include 4 Saplings (179..182), Iron Bars (183), Bone Meal, Saddle & Horse Spawn Egg');
    assert.ok(Core.WOOD_BURNABLE_BLOCKS.has(4) && Core.WOOD_BURNABLE_BLOCKS.has(6) && Core.WOOD_BURNABLE_BLOCKS.has(17) && Core.WOOD_BURNABLE_BLOCKS.has(166) && Core.WOOD_BURNABLE_BLOCKS.has(174) && Core.WOOD_BURNABLE_BLOCKS.has(177) && Core.WOOD_BURNABLE_BLOCKS.has(178), 'WOOD_BURNABLE_BLOCKS must include wood logs, planks, Ladder, Oak Fence & wood-made blocks');
    assert.ok(!Core.WOOD_BURNABLE_BLOCKS.has(1) && !Core.WOOD_BURNABLE_BLOCKS.has(2) && !Core.WOOD_BURNABLE_BLOCKS.has(3) && !Core.WOOD_BURNABLE_BLOCKS.has(9) && !Core.WOOD_BURNABLE_BLOCKS.has(14) && !Core.WOOD_BURNABLE_BLOCKS.has(33), 'WOOD_BURNABLE_BLOCKS must NEVER burn non-wood blocks (grass, dirt, stone, bricks, cobble, wool)');
    assert.equal(Core.MAX_GOD_ORE_PER_WORLD, 10, 'Rainbow God Ore must be limited to strictly 10 per world');
    assert.ok(Core.CH >= 96 && Core.WATER_Y >= 60, `CubeCraft world must be extra deep to Bedrock (CH=${Core.CH}, WATER_Y=${Core.WATER_Y})`);
    assert.ok(Core.OVERWORLD_BIOMES && Core.OVERWORLD_BIOMES.length >= 10, 'CubeCraft must have at least 10 Overworld biomes');
    // Sample wide Overworld coordinates to verify new biomes (cherry, jungle, badlands, taiga, swamp, desert, snow, forest, plains) generate!
    const foundBiomes = new Set();
    for (let x = -400; x <= 400; x += 25) for (let z = -400; z <= 400; z += 25) foundBiomes.add(Core.getBiomeAt(x, z, 2026));
    assert.ok(foundBiomes.size >= 8, `Overworld must generate at least 8 distinct biomes across map (got ${[...foundBiomes].join(',')})`);
    assert.ok(Core.ITEMS.flint_steel && Core.ITEMS.ender_pearl && Core.ITEMS.eye_ender && Core.ITEMS.bone && Core.ITEMS.gunpowder && Core.ITEMS.blaze_rod && Core.ITEMS.nether_star, 'CubeCraft must include Flint & Steel, Ender Pearl, Eye of Ender, Bone, Gunpowder, Blaze Rod & Nether Star');
    assert.ok(Core.ITEMS.b_157 && Core.ITEMS.b_158 && Core.ITEMS.b_161 && Core.ITEMS.b_162 && Core.ITEMS.b_163 && Core.ITEMS.god_ore, 'CubeCraft must include Piston (157), Sticky Piston (158), Mob Spawner (161), Wither Skull (162) & Rainbow God Ore (163 / god_ore)');
    assert.ok(Core.ITEMS.b_168 && Core.ITEMS.b_170 && Core.ITEMS.b_172 && Core.ITEMS.b_174, 'CubeCraft must include Redstone Dust (168), Lever (170), Oak Pressure Plate (172) & Oak Trapdoor (174)');
    assert.equal(Core.BLOCKS[100].item, 'b_168', 'Redstone Ore (100) must drop Redstone Dust (b_168)');
    assert.equal(Core.BLOCKS[100].dropQty, 4, 'Redstone Ore (100) must drop 4 Redstone Dust');
    for (const rid of ['lever', 'pressure_plate', 'trapdoor', 'redstone_block', 'redstone_dust']) {
        assert.ok(Core.RECIPES.some(r => r.id === rid), `CubeCraft RECIPES must include ${rid}`);
    }
    assert.ok(Core.ITEMS.gold_helmet && Core.ITEMS.iron_chestplate && Core.ITEMS.diamond_leggings && Core.ITEMS.netherite_boots, 'CubeCraft must include wearable Helmet, Chestplate, Leggings & Boots armor');
    assert.ok(Core.ITEMS.egg_creeper && Core.ITEMS.egg_warden && Core.ITEMS.egg_dragon && Core.ITEMS.egg_titan_mech && Core.ITEMS.egg_titan_mech.godOnly, 'CubeCraft must include Mob Spawn Eggs and God Mode Ultra Titan Mech Spawn Egg');
    assert.ok(Core.ITEMS.wheat && Core.ITEMS.wheat.breedAnimal && Core.ITEMS.b_164 && Core.ITEMS.b_164.blockId === 164 && Core.ITEMS.b_164.breedAnimal, 'CubeCraft must include Wheat breeding item + Wheat Crop block (b_164) with breedAnimal');
    assert.ok(Core.ITEMS.b_163 && Core.ITEMS.b_163.breedMech && Core.ITEMS.b_163.godOnly, 'Creative catalog b_163 (God Ore block) must also carry breedMech and godOnly');
    assert.ok(Core.ITEMS.rainbow_sword && Core.ITEMS.rainbow_sword.rainbowSword && Core.ITEMS.rainbow_sword.dmg === 15000, 'CubeCraft must include the Rainbow Sword (15,000 DMG = 10-hit Mech kill)');
    assert.ok(Core.ITEMS.egg_villager && Core.ITEMS.egg_villager.spawnMob === 'villager' && Core.ITEMS.egg_ghost && Core.ITEMS.egg_chicken_jockey, 'CubeCraft must include Villager, Ghost & Chicken Jockey Spawn Eggs');
    const wheatSearch = Core.searchCreativeItems('wheat');
    assert.ok(wheatSearch.includes('wheat') && wheatSearch.includes('b_164'), `Creative search "wheat" must find Wheat + Wheat Crop (got ${wheatSearch.join(',')})`);
    assert.ok(Core.searchCreativeItems('rainbow sword').includes('rainbow_sword'), 'Creative search "rainbow sword" must find the Rainbow Sword');
    assert.ok(Core.searchCreativeItems('villager').includes('egg_villager'), 'Creative search "villager" must find the Villager Spawn Egg');
    assert.equal(Core.searchCreativeItems('bed')[0], 'b_27', `Creative search "bed" must give the Red Bed FIRST, not Bedrock (got ${Core.searchCreativeItems('bed').slice(0, 3).join(',')})`);
    assert.equal(Core.ITEMS.wool.blockId, 33, 'Wool must be a placeable block (ID 33), NOT a tool');
    assert.ok(!Core.ITEMS.wool.toolType, 'Wool must NEVER have a toolType');
    // All 16 Wool colors (IDs 33..48) must be classified as blocks in ITEMS and grouped with Blocks before any Tools in Creative Catalog
    const woolMatches = Core.searchCreativeItems('wool');
    assert.ok(woolMatches.length >= 16, `Creative search "wool" must find all 16 wool blocks (got ${woolMatches.length})`);
    for (const wk of woolMatches) {
        assert.ok(Core.ITEMS[wk].blockId >= 33 && Core.ITEMS[wk].blockId <= 48 && !Core.ITEMS[wk].toolType, `Wool entry "${wk}" must be a real block (ID 33..48), never a tool`);
    }
    const allCat = Core.searchCreativeItems('');
    const firstToolIdx = allCat.findIndex(k => Core.ITEMS[k].toolType);
    const lastWoolIdx = Math.max(...woolMatches.map(k => allCat.indexOf(k)));
    assert.ok(firstToolIdx > 0 && lastWoolIdx < firstToolIdx, 'All 16 Wool blocks must be grouped in Blocks BEFORE Tools in the Creative Catalog');

    // Every painted tile must look different!
    const tileSigs = new Set();
    for (let t = 0; t < Core.ATLAS_TILES; t++) {
        let sig = '';
        for (let y = 0; y < 16; y += 2) for (let x = 0; x < 16; x += 2) sig += Core.getAtlasPixelColor(t, x, y);
        tileSigs.add(sig);
    }
    assert.equal(tileSigs.size, Core.ATLAS_TILES, 'All painted tiles must be different');

    // Verify AO chunk mesh builder produces clean finite triangles
    const wTest = Core.createInfiniteWorld(2026);
    const ch0 = wTest.getChunk(0, 0, true);
    const mesh0 = Core.buildChunkMesh(wTest, ch0);
    assert.ok(mesh0.length > 6000 && mesh0.length % 6 === 0, 'AO chunk mesh must contain valid vertices');
    assert.ok(Number.isFinite(ch0.minY) && Number.isFinite(ch0.maxY) && ch0.maxY >= ch0.minY, 'Chunk mesh builder must compute tight vertical bounds for GPU frustum culling');
    // Natural wild golden Wheat Crops (164) must seed on Overworld surface!
    let wildWheatCount = 0;
    for (let wx = 0; wx < 16; wx++) for (let wz = 0; wz < 16; wz++) for (let wy = 20; wy < Core.CH; wy++) if (wTest.get(wx, wy, wz) === 164) wildWheatCount++;
    assert.ok(wildWheatCount >= 3, `Starter chunk must seed natural Wheat Crop patches (got ${wildWheatCount})`);
    // 🌈📦 Fresh world must bury exactly ONE Rainbow Sword chest underground with a stone seal!
    assert.ok(wTest.rainbowChestSpot && wTest.rainbowChestSpot.y >= 12 && wTest.rainbowChestSpot.y <= 28, 'Fresh world must have a buried Rainbow Chest spot (y12..28)');
    const rcSpot = wTest.rainbowChestSpot;
    wTest.getChunk(Math.floor(rcSpot.x / 16), Math.floor(rcSpot.z / 16), true);
    assert.equal(wTest.get(rcSpot.x, rcSpot.y, rcSpot.z), 29, 'Buried Rainbow Sword chest block must generate underground');
    assert.equal(wTest.get(rcSpot.x, rcSpot.y + 1, rcSpot.z), 3, 'Rainbow chest must be sealed under stone (buried!)');
    // 🏘️ Fresh world must contain seeded villages with houses!
    assert.ok(wTest.villages && wTest.villages.length >= 2, 'Fresh world must generate at least 2 villages');
    const fv = wTest.villages[0];
    wTest.ensureAround(fv.x, fv.z, null, 30);
    assert.equal(wTest.get(fv.x, fv.y, fv.z), 69, 'FRESH-WORLD village center must generate as a gravel path');
    assert.equal(wTest.get(fv.x - 8, fv.y + 1, fv.z - 7), 6, 'Village House A corner wall must generate as Oak Planks');

    reg.start();
    assert.ok(reg.getDebugState().cloudY >= 80, `CubeCraft clouds must fly high (cloudY=${reg.getDebugState().cloudY}, above the 64-block world)`);

    // Survival mode: double-clicking Jump button must NOT enable fly
    CC.setMode('survival');
    CC.setJumpHold(true); fakeNow += 40; CC.setJumpHold(false); fakeNow += 5; CC.jump();
    fakeNow += 120;
    CC.setJumpHold(true); fakeNow += 40; CC.setJumpHold(false); fakeNow += 5; CC.jump();
    assert.equal(reg.getDebugState().flyMode, false, 'Double-clicking Jump in Survival must NOT fly');

    // Night spawns hostiles (Zombies, Creepers & Skeletons) strictly on safe ground!
    reg._testSetDayPhase(0.72);
    const nightSt = reg.getDebugState();
    assert.ok(nightSt.isNight && nightSt.hostileCount >= 3, 'Night in Normal Survival must spawn hostiles');
    const hTypes = new Set(nightSt.zombies.map(z => z.type));
    assert.ok(hTypes.has('zombie') && hTypes.has('creeper') && hTypes.has('skeleton'), 'Night must spawn Zombies, Creepers & Skeletons');
    assert.equal(nightSt.endermanCount, 0, 'Endermen must NOT spawn randomly in Overworld (The End only!)');
    assert.equal(nightSt.wardenCount, 0, 'Warden must NOT spawn on the Overworld surface (underground Ancient City only!)');
    assert.ok(nightSt.animals.some(a => a.type === 'wolf'), 'World must spawn friendly tameable Wolves');
    for (const m of [...nightSt.animals, ...nightSt.zombies]) {
        assert.ok(![0, 4, 5, 8, 19, 25, 26].includes(m.groundId), `Mob ${m.type || 'hostile'} stood on unsafe block ${m.groundId}`);
    }

    // Creative mode: single click must NOT falsely fly; double-click toggles Fly ON/OFF; Armor, Bow, Weather & Home work!
    CC.setMode('creative');
    fakeNow += 500;
    CC.setJumpHold(true); fakeNow += 50; CC.setJumpHold(false); fakeNow += 10; CC.jump();
    assert.equal(reg.getDebugState().flyMode, false, 'Single click on Jump must NOT falsely fly');
    fakeNow += 150;
    CC.setJumpHold(true); fakeNow += 40; CC.setJumpHold(false); fakeNow += 10; CC.jump();
    assert.equal(reg.getDebugState().flyMode, true, 'Double-clicking Jump in Creative MUST enable flyMode');
    fakeNow += 600;
    CC.setJumpHold(true); fakeNow += 40; CC.setJumpHold(false); fakeNow += 10; CC.jump();
    assert.equal(reg.getDebugState().flyMode, true, 'Single tap while flying must stay flying');
    fakeNow += 150;
    CC.setJumpHold(true); fakeNow += 40; CC.setJumpHold(false); fakeNow += 10; CC.jump();
    assert.equal(reg.getDebugState().flyMode, false, 'Double-clicking Jump again MUST disable flyMode');

    assert.equal(CC.craftRecipe('iron_armor'), true, 'Iron Armor recipe must craft & equip');
    assert.equal(reg.getDebugState().armor, 5, 'Iron Armor must grant 5 armor');
    assert.equal(CC.shootBow(), true, 'Bow must shoot 3D arrow');
    assert.ok(reg.getDebugState().arrowCount >= 1, 'Arrow must enter active 3D projectiles');
    CC.toggleWeather();
    assert.equal(reg.getDebugState().weather, 'rain', 'Weather toggle must switch clear -> rain');

    // 🌧️ MINECRAFT RAIN SHELTER (but better): open sky = exposed; a roof, tree leaves AND a glass roof = sheltered (☔, exposure 0), exactly like Minecraft!
    reg._testMove(20.5, 80, 20.5, 0, 0);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) for (let dy = 82; dy <= 120; dy++) reg._testSetBlock(20 + dx, dy, 20 + dz, 0);
    let precipOpen = reg._testRefreshPrecipExposure();
    assert.equal(precipOpen.sheltered, false, 'Open-sky player must NOT be sheltered from rain');
    assert.ok(precipOpen.exposure > 0.9, `Open-sky rain exposure must be ~1 (got ${precipOpen.exposure})`);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) reg._testSetBlock(20 + dx, 83, 20 + dz, 10); // Glass (10, transparent)
    precipOpen = reg._testRefreshPrecipExposure();
    assert.equal(precipOpen.sheltered, true, 'A glass roof keeps the rain out, like in Minecraft');
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) reg._testSetBlock(20 + dx, 83, 20 + dz, 5); // Oak Leaves (5)
    precipOpen = reg._testRefreshPrecipExposure();
    assert.equal(precipOpen.sheltered, true, 'Tree leaf canopy overhead MUST shelter the player from rain');
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) reg._testSetBlock(20 + dx, 83, 20 + dz, 21); // Bedrock roof (21)
    precipOpen = reg._testRefreshPrecipExposure();
    assert.equal(precipOpen.sheltered, true, 'Solid roof overhead MUST shelter the player (no rain indoors!)');
    assert.ok(precipOpen.exposure < 0.1, `Fully roofed rain exposure must be ~0 (got ${precipOpen.exposure})`);
    assert.equal(reg._testPrecipCeiling(20.5, 80, 20.5), 84, 'Precipitation ceiling under a y=83 roof must be 84');
    assert.equal(reg.getDebugState().precipSheltered, true, 'Debug state must report the player as sheltered under a roof');
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) reg._testSetBlock(20 + dx, 83, 20 + dz, 0);
    precipOpen = reg._testRefreshPrecipExposure();
    assert.equal(precipOpen.sheltered, false, 'Removing the roof must expose the player to rain again');
    // 3D drops initialize + fall while raining; intensity fades in smoothly (never snaps 0->1 instantly)
    reg._testSetWeatherIntensity(0);
    for (let s = 0; s < 12; s++) reg._testStep(0.1);
    const dbgRain = reg.getDebugState();
    assert.ok(dbgRain.weatherIntensity > 0.05 && dbgRain.weatherIntensity < 1, `Rain intensity must fade in gradually (got ${dbgRain.weatherIntensity})`);
    assert.ok(dbgRain.precipDropCount >= 100, `3D rain drops must initialize around the player (got ${dbgRain.precipDropCount})`);
    assert.equal(reg._testStrikeThunder(), 1, 'Thunder strike must set the lightning flash to full');
    assert.ok(reg.getDebugState().thunderFlash > 0, 'Debug state must report active thunder flash');
    reg._testSetWeatherIntensity(1);
    reg._testMove(0.5, 88, 0.5, 0, 0); // restore a sane test position for the flight tests below

    // 🤢 Rotten Flesh always fills HALF + damages; raw meat is fine on Peaceful/Easy and must be cooked on Normal/Hard
    CC.setMode('survival');
    if (typeof CC.setDifficulty === 'function') CC.setDifficulty('easy');
    reg._testSetHealthHunger(10, 0);
    reg._testGiveAndSelect('raw_meat', 1);
    assert.equal(reg._testEatSelected(), true, 'Eating Raw Beef on Easy must work');
    let dbgFood = reg.getDebugState();
    assert.equal(dbgFood.hunger, 3, `Raw Beef on Easy must fill FULL hunger (+3, got ${dbgFood.hunger})`);
    assert.ok(dbgFood.hearts >= 10, `Raw Beef on Easy must NOT damage the player (hearts ${dbgFood.hearts})`);
    if (typeof CC.setDifficulty === 'function') CC.setDifficulty('normal');
    reg._testSetHealthHunger(10, 0);
    reg._testGiveAndSelect('raw_meat', 1);
    assert.equal(reg._testEatSelected(), false, 'Raw Beef on Normal must be cooked first');
    dbgFood = reg.getDebugState();
    assert.ok(dbgFood.hunger === 0 && dbgFood.hearts === 10 && dbgFood.inv.raw_meat === 1, 'Raw meat that you cannot eat must stay in the bag and not hurt');
    if (typeof CC.setDifficulty === 'function') CC.setDifficulty('easy');
    reg._testSetHealthHunger(10, 0);
    reg._testGiveAndSelect('rotten_flesh', 1);
    assert.equal(reg._testEatSelected(), true, 'Eating Rotten Flesh on Easy must work');
    dbgFood = reg.getDebugState();
    assert.equal(dbgFood.hunger, 1, `Rotten Flesh must fill only HALF hunger (+1, got ${dbgFood.hunger})`);
    assert.ok(dbgFood.hearts < 10, `Rotten Flesh must damage the player even on Easy (hearts ${dbgFood.hearts})`);
    if (typeof CC.setDifficulty === 'function') CC.setDifficulty('normal');
    reg._testSetHealthHunger(10, 10);
    CC.setMode('creative');

    // 🧪 BREWED POTIONS: Healing instant +4, Regen queues heal, Swiftness/Strength/NightVision/WaterBreath timers, FireResist & Invis protections!
    CC.setMode('survival');
    reg._testSetHealthHunger(5, 5);
    assert.equal(reg._testDrinkPotion('potion_healing'), true, 'Drinking Healing Potion must work');
    assert.equal(reg.getDebugState().hearts, 9, 'Healing Potion must restore +4 hearts instantly (5 -> 9)');
    reg._testMove(20.5, null, 20.5, 0, 0); // stand ON the ground (no fall damage cancelling the regen!)
    reg._testSetHealthHunger(5, 5);
    assert.equal(reg._testDrinkPotion('potion_regen'), true, 'Drinking Regeneration Potion must work');
    assert.ok(reg.getDebugState().foodHealPool >= 6, 'Regeneration Potion must queue +6 slow healing');
    CC.setDifficulty('peaceful'); // no monster may bite during this check
    for (let s = 0; s < 30; s++) reg._testStep(0.2);
    assert.ok(reg.getDebugState().hearts > 5, `Regeneration must heal hearts over time (${reg.getDebugState().hearts} hearts, ${JSON.stringify(reg.getDebugState().player)})`);
    assert.equal(reg._testDrinkPotion('potion_swiftness'), true, 'Drinking Swiftness Potion must work');
    assert.ok(reg.getDebugState().potionEffects.swiftness >= 25, 'Swiftness must last ~30 seconds');
    const atkBeforeStrength = reg._testPlayerAttackDmg(10);
    assert.equal(reg._testDrinkPotion('potion_strength'), true, 'Drinking Strength Potion must work');
    assert.ok(reg.getDebugState().potionEffects.strength >= 55, 'Strength must last ~60 seconds');
    assert.equal(reg._testPlayerAttackDmg(10), atkBeforeStrength * 2, 'Strength Potion must DOUBLE attack damage');
    assert.equal(reg._testDrinkPotion('potion_nightvision'), true, 'Drinking Night Vision Potion must work');
    assert.ok(reg.getDebugState().potionEffects.nightVision >= 55, 'Night Vision must last ~60 seconds');
    assert.equal(reg._testDrinkPotion('potion_waterbreath'), true, 'Drinking Water Breathing Potion must work');
    assert.ok(reg.getDebugState().potionEffects.waterBreath >= 55, 'Water Breathing must last ~60 seconds');
    assert.equal(reg._testDrinkPotion('potion_fireresist'), true, 'Drinking Fire Resistance Potion must work');
    const heartsBeforeFire = reg.getDebugState().hearts;
    reg._testDamagePlayer(2, '🌋 HOT LAVA BURN!', true);
    assert.equal(reg.getDebugState().hearts, heartsBeforeFire, 'Fire Resistance must BLOCK lava damage');
    assert.equal(reg._testDrinkPotion('potion_invis'), true, 'Drinking Invisibility Potion must work');
    assert.ok(reg.getDebugState().potionEffects.invis >= 40, 'Invisibility must last ~45 seconds');
    const heartsBeforeInvis = reg.getDebugState().hearts;
    reg._testDamagePlayer(2, '🧟 ZOMBIE BITE!', false);
    assert.equal(reg.getDebugState().hearts, heartsBeforeInvis, 'Invisibility must BLOCK monster damage');
    reg._testSetHealthHunger(10, 10);
    CC.setMode('creative');

    // 🪜 STAIR BLOCKS: 5 stair types, oriented collision shape (bottom slab + raised back), upside-down flip, crafting!
    assert.ok(Core.BLOCKS[184] && Core.BLOCKS[184].stairs && Core.BLOCKS[188] && Core.BLOCKS[188].stairs, 'CubeCraft must define stair blocks 184..188');
    assert.equal(reg._testPlaceStair(24, 85, 24, 184, { dx: 0, dy: 0, dz: 1 }), true, 'Must place a normal Oak Stair ascending +Z');
    assert.equal(reg._testIsSolid(24.5, 85.25, 24.5), true, 'Stair bottom slab must be solid');
    assert.equal(reg._testIsSolid(24.5, 85.75, 24.75), true, 'Stair raised BACK-top half must be solid');
    assert.equal(reg._testIsSolid(24.5, 85.75, 24.25), false, 'Stair low FRONT-top half must be open (walk-up step!)');
    assert.equal(reg._testPlaceStair(26, 85, 24, 187, { dx: 0, dy: 1, dz: 1 }), true, 'Must place an upside-down Stone Bricks Stair');
    assert.equal(reg._testIsSolid(26.5, 85.75, 24.5), true, 'Upside-down stair top slab must be solid');
    assert.equal(reg._testIsSolid(26.5, 85.25, 24.25), false, 'Upside-down stair front-bottom must be open (walk under the front!)');
    assert.equal(reg._testIsSolid(26.5, 85.25, 24.75), true, 'Upside-down stair raised back-bottom half must be solid');
    reg._testGiveItem('b_6', 12);
    assert.equal(CC.craftRecipe('stairs_oak'), true, 'Oak Stairs recipe (6 Oak Planks) must craft');
    assert.ok((reg.getDebugState().inv.b_184 || 0) >= 4, 'Oak Stairs recipe must yield 4 stairs');

    // Bedrock: Survival cannot break it at any depth; Creative CAN mine it, incl. y=0.
    reg._testSetBlock(0, 3, 0, 0);
    reg._testSetBlock(0, 2, 0, 0);
    reg._testSetBlock(0, 1, 0, 21);
    reg._testSetBlock(0, 0, 0, 21);
    CC.setMode('survival');
    reg._testMove(0.5, 1.2, 0.5, 0, -Math.PI / 2);
    for (let t = 0; t < 4; t++) CC.mine();
    assert.equal(reg._testGetBlock(0, 1, 0), 21, 'Survival must NOT break Bedrock');
    CC.setMode('creative');
    reg._testMove(0.5, 1.2, 0.5, 0, -Math.PI / 2);
    for (let t = 0; t < 4; t++) CC.mine();
    assert.equal(reg._testGetBlock(0, 1, 0), 0, 'Creative must mine Bedrock at y=1');
    reg._testMove(0.5, 1.2, 0.5, 0, -Math.PI / 2);
    for (let t = 0; t < 4; t++) CC.mine();
    assert.equal(reg._testGetBlock(0, 0, 0), 0, 'Creative must mine Bedrock at y=0 (bottom layer)');

    // Unlimited Creative vertical flight (fly past Y=150 with no upper ceiling)
    CC.setMode('creative');
    reg._testMove(0.5, 88, 0.5, 0, 0);
    if (!reg.getDebugState().flyMode) CC.toggleFly();
    CC.setJumpHold(true);
    for (let s = 0; s < 350; s++) reg._testStep(0.05);
    CC.setJumpHold(false);
    assert.ok(reg.getDebugState().player.y > 150, `Creative fly must climb past Y=150 without ceiling (got Y=${reg.getDebugState().player.y})`);
    CC.toggleFly();

    // Wool is a placeable block (places block ID 33)
    for (let y = 41; y <= 46; y++) reg._testSetBlock(2, y, 2, 0);
    reg._testSetBlock(2, 40, 2, 1);
    reg._testGiveAndSelect('wool', 5);
    reg._testMove(2.5, 42.6, 2.5, 0, -Math.PI / 2);
    CC.place();
    assert.equal(reg._testGetBlock(2, 41, 2), 33, 'Placing White Wool must place block ID 33');

    CC.setDifficulty('normal');
    // Killing Cow/Pig/Sheep/Chicken drops authentic food (+ Wool block for Sheep)
    CC.setMode('survival');
    const invBefore = Object.assign({}, reg.getDebugState().inv);
    assert.equal(reg._testKillAnimalType('cow'), true, 'World must have a Cow to test food drops');
    assert.equal(reg._testKillAnimalType('pig'), true, 'World must have a Pig to test food drops');
    assert.equal(reg._testKillAnimalType('sheep'), true, 'World must have a Sheep to test wool + mutton drops');
    assert.equal(reg._testKillAnimalType('chicken'), true, 'World must have a Chicken to test food drops');
    reg._testCollectDrops(); // the loot lies on the ground
    const invAfter = reg.getDebugState().inv;
    assert.ok((invAfter.raw_meat || 0) > (invBefore.raw_meat || 0), 'Killing Cow must drop Raw Beef');
    assert.ok((invAfter.raw_porkchop || 0) > (invBefore.raw_porkchop || 0), 'Killing Pig must drop Raw Porkchop');
    assert.ok((invAfter.wool || 0) > (invBefore.wool || 0) && (invAfter.raw_mutton || 0) > (invBefore.raw_mutton || 0), 'Killing Sheep must drop White Wool block + Raw Mutton');
    assert.ok((invAfter.raw_chicken || 0) > (invBefore.raw_chicken || 0), 'Killing Chicken must drop Raw Chicken');

    // 🍖 HOLD-TO-EAT: Holding food MUST NOT mine blocks AND a quick single tap MUST NOT accidentally eat food — must keep pressing & holding (1.5s like mining)!
    for (let y = 41; y <= 46; y++) reg._testSetBlock(3, y, 3, 0);
    reg._testSetBlock(3, 40, 3, 2); // Dirt block
    reg._testSetHealthHunger(6, 5);
    reg._testGiveAndSelect('cooked_porkchop', 3);
    reg._testMove(3.5, 41.2, 3.5, 0, -Math.PI / 2);
    const porkBefore = reg.getDebugState().inv.cooked_porkchop;
    CC.mine();
    assert.equal(reg._testGetBlock(3, 40, 3), 2, 'Tapping Mine while holding food must NOT break the block');
    assert.equal(reg.getDebugState().hunger, 5, 'Single quick tap must NOT accidentally eat food');
    assert.equal(reg.getDebugState().inv.cooked_porkchop, porkBefore, 'Single quick tap must NOT consume food');
    CC.place();
    assert.equal(reg.getDebugState().inv.cooked_porkchop, porkBefore, 'Single quick place tap must NOT accidentally consume food');
    // Partial hold (< 1.5s) then releasing early MUST cancel safely with ZERO food consumed!
    assert.equal(CC.setEatHold(true), true, 'Starting Hold-to-Eat while holding food must succeed');
    for (let s = 0; s < 6; s++) reg._testStep(0.1); // 0.6s partial hold
    assert.ok(reg.getDebugState().isEating && reg.getDebugState().eatHoldProgress > 0.25 && reg.getDebugState().eatHoldProgress < 0.85, `Mid-hold must show live eating progress (got ${reg.getDebugState().eatHoldProgress})`);
    CC.setEatHold(false);
    assert.equal(reg.getDebugState().isEating, false, 'Releasing early must cancel eating');
    assert.equal(reg.getDebugState().inv.cooked_porkchop, porkBefore, 'Releasing before 1.5s must NOT accidentally consume food');
    assert.equal(reg.getDebugState().hunger, 5, 'Releasing before 1.5s must NOT change hunger');
    // Continuous hold for 1.5s (same mechanic as holding to mine!) finishes eating cleanly!
    CC.setMineHold(true);
    for (let s = 0; s < 16; s++) reg._testStep(0.1); // 1.6s continuous hold -> eats!
    CC.setMineHold(false);
    assert.equal(reg._testGetBlock(3, 40, 3), 2, 'Holding Mine while holding food must eat, NEVER break blocks');
    assert.equal(reg.getDebugState().inv.cooked_porkchop, porkBefore - 1, 'Continuous 1.5s hold must consume exact 1 food item');
    assert.ok(reg.getDebugState().hunger > 5, 'Continuous 1.5s hold must eat food and restore hunger');
    assert.equal(reg.getDebugState().hearts, 6, 'Eating must NOT insta-heal — healing stays slow/queued!');
    assert.ok(reg.getDebugState().foodHealPool > 0, 'Eating food while hurt must queue slow food healing');
    // Exact 5-minute (300s) Survival hunger drain (-0.5 half hunger nugget every 5 mins) + ONLY eating food heals (slowly!) when hurt!
    {
        CC.setMode('survival');
        reg._testSetDayPhase(0.16); // Daytime so night mobs cannot interfere during 5-minute hunger test
        CC.setDifficulty('peaceful'); // ten minutes without a bite
        reg._testSetHealthHunger(5, 10);
        assert.equal(reg.getDebugState().hungerDrainSeconds, 300, 'Survival hunger drain interval must be exact 300s (5 minutes)');
        assert.equal(reg.getDebugState().hungerDrainAmount, 0.5, 'Survival hunger drain amount must be exact 0.5 (half a hunger nugget)');
        // Step 4 min 59 sec (299s) WITHOUT eating food: NO auto-heal AND hunger must still be 10!
        for (let s = 0; s < 1495; s++) reg._testStep(0.2);
        const st4m59 = reg.getDebugState();
        assert.equal(st4m59.hearts, 5, 'In Survival, hurt player must NOT auto-heal without eating food');
        assert.equal(st4m59.hunger, 10, `Hunger must NOT drop before 5 full minutes (at 299s got ${st4m59.hunger})`);
        // Step 1 more second -> exact 5 minutes (300s): hunger drops by exact 0.5 (half a hunger nugget: 10 -> 9.5)!
        for (let s = 0; s < 5; s++) reg._testStep(0.2);
        const st5m = reg.getDebugState();
        assert.equal(st5m.hunger, 9.5, `At exact 5 minutes (300s), hunger must drop by 0.5 (10 -> ${st5m.hunger})`);
        assert.equal(st5m.hearts, 5, 'Hurt player must STILL have 0 passive regen without eating food');
        // Step another 5 minutes (300s -> 600s total): hunger drops by another 0.5 (9.5 -> 9.0)!
        for (let s = 0; s < 1500; s++) reg._testStep(0.2);
        const st10m = reg.getDebugState();
        CC.setDifficulty('normal');
        assert.equal(st10m.hunger, 9, `At 10 minutes (600s), hunger must drop by 1.0 total (9.5 -> ${st10m.hunger})`);
        // Now eat food via continuous 1.5s hold -> hunger restores right away, hearts do NOT jump instantly, then heal slowly (+0.5 heart every 2.5s)!
        const hPreEat = st10m.hearts;
        reg._testGiveAndSelect('steak', 2);
        CC.setEatHold(true);
        for (let s = 0; s < 16; s++) reg._testStep(0.1);
        CC.setEatHold(false);
        assert.equal(reg.getDebugState().hearts, hPreEat, 'Eating food must NOT heal instantly on the same frame');
        assert.ok(reg.getDebugState().foodHealPool >= 4, 'Eating Cooked Steak must queue slow healing');
        for (let s = 0; s < 26; s++) reg._testStep(0.1); // 2.6s -> +0.5 heart slow tick!
        const stHeal1 = reg.getDebugState();
        assert.equal(stHeal1.hearts, hPreEat + 0.5, `Food must heal slowly (+0.5 heart after ~2.5s; got ${hPreEat} -> ${stHeal1.hearts})`);
        for (let s = 0; s < 26; s++) reg._testStep(0.1); // another 2.6s -> +0.5 more heart!
        const stHeal2 = reg.getDebugState();
        assert.equal(stHeal2.hearts, hPreEat + 1.0, `Food must continue healing slowly (+1.0 heart after ~5s; got ${stHeal2.hearts})`);
    }

    // Hitting a wild Wolf turns it angry and makes it chase & bite the player!
    CC.setMode('survival');
    reg._testSetHealthHunger(10, 10);
    // Clear flat safe ground around (0, 20, 0) so wolf steps straight to player
    for (let dx = -3; dx <= 4; dx++) for (let dz = -2; dz <= 2; dz++) {
        reg._testSetBlock(dx, 20, dz, 1);
        for (let dy = 21; dy <= 24; dy++) reg._testSetBlock(dx, dy, dz, 0);
    }
    reg._testMove(0.5, 21.001, 0.5, Math.PI / 2, -0.15);
    assert.equal(reg._testHitWildWolf(), true, 'Must be able to hit a wild Wolf');
    assert.ok(reg.getDebugState().animals.some(a => a.type === 'wolf' && a.angry), 'Hitting a wild Wolf must make it angry');
    for (let s = 0; s < 60; s++) reg._testStep(0.05);
    assert.ok(reg.getDebugState().hearts < 10, `Angry Wolf must chase and attack player reducing hearts (got hearts=${reg.getDebugState().hearts})`);

    // Stopping mining immediately clears block cracks (no lingering cracks!)
    CC.setMode('survival');
    for (let y = 41; y <= 46; y++) reg._testSetBlock(4, y, 4, 0);
    reg._testSetBlock(4, 40, 4, 3); // Stone block
    reg._testGiveAndSelect('wood_pick', 1);
    reg._testMove(4.5, 41.2, 4.5, 0, -Math.PI / 2);
    CC.setMineHold(true);
    reg._testStep(0.10);
    assert.ok(reg.getDebugState().miningProgress > 0 && reg.getDebugState().crackStage > 0, 'Holding Mine must show growing cracks');
    CC.setMineHold(false);
    assert.equal(reg.getDebugState().miningProgress, 0, 'Stopping mining must reset miningProgress to 0 right away');
    assert.equal(reg.getDebugState().crackStage, 0, 'Stopping mining must clear block cracks right away');

    // Authentic Minecraft Water & Lava liquid flow + Water+Lava -> Obsidian / Cobblestone!
    for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
        reg._testSetBlock(10 + dx, 48, 10 + dz, 3);
        for (let dy = 49; dy <= 52; dy++) reg._testSetBlock(10 + dx, dy, 10 + dz, 0);
    }
    reg._testSetBlock(12, 48, 10, 0); // Drop hole so leaking water cascades down!
    reg._testSetBlock(12, 47, 10, 0);
    reg._testSetBlock(10, 49, 10, 8); // Water source
    reg._testStepFluids(6);
    assert.equal(reg._testGetBlock(11, 49, 10), 8, 'Water must leak & flow horizontally');
    assert.equal(reg._testGetBlock(12, 48, 10), 8, 'Leaking water must cascade straight downward into open air');
    // Water flowing into source Lava creates Obsidian (16) AND Wood burns in Lava!
    reg._testSetBlock(10, 50, 12, 3);
    reg._testSetBlock(11, 50, 12, 3);
    reg._testSetBlock(12, 50, 12, 3);
    reg._testSetBlock(10, 51, 12, 8);  // Water source
    reg._testSetBlock(12, 51, 12, 25); // Lava source
    reg._testStepFluids(4);
    assert.ok(reg._testGetBlock(12, 51, 12) === 16 || reg._testGetBlock(11, 51, 12) === 14 || reg._testGetBlock(11, 51, 12) === 16, 'Water meeting Lava must create Obsidian or Cobblestone');
    // Wood burns away when touching Lava!
    reg._testSetBlock(14, 51, 12, 25); // Lava
    reg._testSetBlock(15, 51, 12, 6);  // Oak Planks next to Lava
    reg._testSetBlock(14, 52, 12, 4);  // Oak Log above Lava
    const burnRes = reg._testStepFluids(2);
    assert.ok(burnRes.burned && burnRes.burned.length >= 2, 'Lava must burn adjacent Wood blocks');
    assert.ok(reg._testGetBlock(15, 51, 12) === 0 || reg._testGetBlock(15, 51, 12) === 25, 'Oak Planks next to Lava must burn away (to Air or flowing Lava)');
    assert.equal(reg._testGetBlock(14, 52, 12), 0, 'Oak Log above Lava must burn away to Air');

    // TNT REQUIRES Flint & Steel to ignite (tapping without Flint & Steel must NOT light it!)
    CC.setMode('creative');
    for (let y = 52; y <= 55; y++) reg._testSetBlock(6, y, 6, 0);
    reg._testSetBlock(6, 51, 6, 22); // TNT
    reg._testGiveAndSelect('b_6', 1); // Holding Oak Planks, NOT Flint & Steel
    reg._testMove(6.5, 52.2, 6.5, 0, -Math.PI / 2);
    const beforeNoFlint = reg.getDebugState().primedTntCount;
    assert.equal(CC.place(), false, 'Tapping TNT WITHOUT Flint & Steel must NOT ignite it');
    assert.equal(reg._testGetBlock(6, 51, 6), 22, 'TNT must stay unlit without Flint & Steel');
    assert.equal(reg.getDebugState().primedTntCount, beforeNoFlint, 'No primed TNT may spawn without Flint & Steel');
    reg._testGiveAndSelect('flint_steel', 1);
    CC.place();
    assert.ok(reg.getDebugState().primedTntCount > beforeNoFlint, 'Flint & Steel MUST ignite TNT blocks');

    // Build a 4x5 Obsidian Nether Portal frame at x=14..17, y=50..54, z=14 and light with Flint & Steel!
    for (let px = 14; px <= 17; px++) for (let py = 50; py <= 54; py++) {
        const edge = (px === 14 || px === 17 || py === 50 || py === 54);
        reg._testSetBlock(px, py, 14, edge ? 16 : 0);
    }
    assert.equal(reg._testLightNetherPortal(15, 50, 14), true, 'Flint & Steel on Obsidian frame must light Nether Portal');
    assert.equal(reg._testGetBlock(15, 51, 14), 153, 'Lit Nether Portal interior must contain Nether Portal blocks (153)');
    assert.equal(reg._testTravelDimension('nether'), true, 'Stepping into Nether Portal must enter The Nether');
    assert.equal(reg.getDebugState().dimension, 'nether', 'Dimension must switch to nether');
    // Nether must spawn ALL authentic Minecraft Nether mobs (Ghasts, Blazes, Wither Skeletons, Piglins, Piglin Brute, Zombified Piglins, Magma Cubes, Hoglins, Striders, NO Endermen!),
    // build a real COLOSSAL Nether Fortress with FOUR Blaze Spawners per Fortress & Lava Well Keep, and have ZERO random standalone Nether Brick pillars outside the Fortress!
    const netherSt = reg.getDebugState();
    assert.ok(netherSt.ghastCount >= 3, `The Nether must spawn Ghasts (got ${netherSt.ghastCount})`);
    assert.ok(netherSt.witherSkeletonCount >= 3, `The Nether must spawn Wither Skeletons (got ${netherSt.witherSkeletonCount})`);
    assert.ok(netherSt.piglinCount >= 3, `The Nether must spawn Piglins (got ${netherSt.piglinCount})`);
    assert.ok(netherSt.piglinBruteCount >= 1, `The Nether Fortress must spawn a Piglin Brute (got ${netherSt.piglinBruteCount})`);
    assert.ok(netherSt.zombifiedPiglinCount >= 3, `The Nether must spawn Zombified Piglins (got ${netherSt.zombifiedPiglinCount})`);
    assert.ok(netherSt.blazeCount >= 4, `The Nether must spawn Blazes (got ${netherSt.blazeCount})`);
    assert.ok(netherSt.magmaCubeCount >= 2, `The Nether must spawn Magma Cubes (got ${netherSt.magmaCubeCount})`);
    assert.ok(netherSt.hoglinCount >= 2, `The Nether must spawn Hoglins (got ${netherSt.hoglinCount})`);
    assert.ok(netherSt.striderCount >= 2, `The Nether must spawn Striders (got ${netherSt.striderCount})`);
    assert.equal(netherSt.endermanCount, 0, 'Endermen must NOT spawn randomly in The Nether (The End only!)');
    assert.equal(reg._testGetBlock(0, 28, -11), 161, 'Nether Fortress South Bastion must have a Blaze Mob Spawner (161)');
    assert.equal(reg._testGetBlock(14, 28, -23), 161, 'Nether Fortress East Wing must have a Blaze Mob Spawner (161)');
    assert.equal(reg._testGetBlock(-14, 28, -23), 161, 'Nether Fortress West Wing must have a Blaze Mob Spawner (161)');
    assert.equal(reg._testGetBlock(0, 27, -23), 25, 'Nether Fortress Central Keep must have a glowing Lava Well (25)');
    assert.equal(reg._testGetBlock(4, 28, -23), 29, 'Nether Fortress Central Keep must have a Treasure Chest (29)');
    // 🏰 COLOSSAL scaling: ~80-block footprint, 4th North bastion, Great Hall crown + corner towers!
    // (world.get only sees streamed chunks, so distant asserts walk the player there first)
    assert.equal(reg._testGetBlock(40, 27, -23), 118, 'Colossal Fortress East-West bridge must reach 40 blocks east of the Keep');
    assert.equal(reg._testGetBlock(0, 27, 9), 118, 'Colossal Fortress main bridge must reach 32 blocks south of the Keep');
    assert.equal(reg._testGetBlock(14, 32, -26), 0, 'Colossal Keep window embrasure must be open air (east wall, dz=-3)');
    assert.equal(reg._testGetBlock(14, 30, -23), 0, 'Colossal Keep east arch doorway must be open air');
    assert.equal(reg._testGetBlock(7, 47, -28), 11, 'Great Hall crown corner must carry a Glowstone finial (11)');
    reg._testMove(0.5, 28, -52, 0, 0);
    for (let s = 0; s < 10; s++) reg._testStep(0.1);
    assert.equal(reg._testGetBlock(0, 28, -52), 161, 'Colossal Nether Fortress North Bastion must have a Blaze Mob Spawner (161)');
    assert.equal(reg._testGetBlock(0, 27, -53), 118, 'Colossal Fortress main bridge must reach 30 blocks north of the Keep');
    reg._testMove(16.5, 28, -36, 0, 0);
    for (let s = 0; s < 10; s++) reg._testStep(0.1);
    assert.equal(reg._testGetBlock(16, 43, -36), 11, 'Colossal corner tower top corner must carry a Glowstone finial (11)');
    reg._testSetBlock(-41, 40, -23, 118); // force-generate the west-bridge-end chunk (outside test streaming radius)
    assert.equal(reg._testGetBlock(-40, 27, -23), 118, 'Colossal Fortress East-West bridge must reach 40 blocks west of the Keep');
    reg._testSetBlock(111, 40, -23, 118); // force-generate the repeating-fortress chunk 96 blocks east
    assert.equal(reg._testGetBlock(110, 28, -23), 161, 'Repeating Fortress 96 blocks east must also have its East Blaze Spawner (161)');
    reg._testMove(0.5, 28, 0.5, 0, 0); // walk back to the arrival portal for the asserts below
    for (let s = 0; s < 10; s++) reg._testStep(0.1);
    // Verify ZERO random standalone Nether Brick support pillars outside the Nether Fortress!
    for (const [px, pz] of [[14, 14], [28, 28], [-28, 14], [14, 28], [-14, 14]]) {
        for (let py = 20; py <= 52; py++) {
            assert.notEqual(reg._testGetBlock(px, py, pz), 118, `No random standalone Nether Brick support pillar allowed at (${px}, ${py}, ${pz})`);
        }
    }
    // Verify Creative Mode in The Nether keeps ALL mobs VISIBLE inside the cavern (y < 52 — NEVER shot above the roof to WATER_Y=64!)
    CC.setMode('creative');
    for (let s = 0; s < 25; s++) reg._testStep(0.1);
    const netherCreativeSt = reg.getDebugState();
    assert.ok(netherCreativeSt.ghastCount >= 3 && netherCreativeSt.blazeCount >= 4 && netherCreativeSt.piglinCount >= 3 && netherCreativeSt.witherSkeletonCount >= 3, 'Nether mobs must remain spawned and visible in Creative mode');
    for (const nm of netherCreativeSt.netherMobYs) {
        assert.ok(nm.y >= 16 && nm.y <= 52, `Creative-mode Nether mob ${nm.type} must stay visible inside cavern (got y=${nm.y})`);
    }
    CC.setMode('survival');
    assert.equal(reg._testKillHostileType('ghast'), true, 'Must defeat a Nether Ghast');
    assert.equal(reg._testKillHostileType('wither_skeleton'), true, 'Must defeat a Nether Wither Skeleton');
    reg._testCollectDrops(); // the loot lies on the ground
    assert.ok((reg.getDebugState().inv.b_162 || 0) >= 1, 'Defeating a Wither Skeleton must drop a Wither Skeleton Skull (b_162)');
    assert.equal(reg._testKillHostileType('piglin'), true, 'Must defeat a Nether Piglin');
    reg._testCollectDrops(); // the loot lies on the ground
    assert.ok((reg.getDebugState().inv.gold || 0) >= 2, 'Defeating a Piglin must drop Gold Ingots');
    assert.equal(reg._testKillHostileType('blaze'), true, 'Must defeat a Nether Blaze');
    reg._testCollectDrops(); // the loot lies on the ground
    assert.ok((reg.getDebugState().inv.blaze_rod || 0) >= 2, 'Defeating a Blaze must drop Blaze Rods');
    assert.equal(reg._testTravelDimension('overworld'), true, 'Return Nether Portal must bring player back to Overworld');
    assert.equal(reg.getDebugState().dimension, 'overworld', 'Dimension must return to overworld');

    // Skeletons drop Bones -> tame wild Wolves; Creepers drop Gunpowder!
    CC.setMode('survival');
    reg._testSetDayPhase(0.72);
    assert.equal(reg._testKillHostileType('skeleton'), true, 'Night must have a Skeleton');
    reg._testCollectDrops(); // the loot lies on the ground
    assert.ok((reg.getDebugState().inv.bone || 0) >= 2, 'Defeating a Skeleton must drop Bones');
    assert.equal(reg._testKillHostileType('creeper'), true, 'Night must have a Creeper');
    reg._testCollectDrops(); // the loot lies on the ground
    assert.ok((reg.getDebugState().inv.gunpowder || 0) >= 2, 'Defeating a Creeper must drop Gunpowder');
    assert.equal(reg._testTameWolfWithBone(), true, 'Using a Bone on a wild Wolf must tame it as your pet');
    assert.ok(reg.getDebugState().tamedWolfCount >= 1, 'Tamed Wolf count must increase after feeding a Bone');

    // Ender Pearl teleport + Eye of Ender Stronghold locator + Stronghold End Portal -> The End!
    CC.setMode('creative');
    reg._testMove(2.5, 86, 2.5, 0, -0.35);
    // 👁️💥 Ender Eye luck: 10% per throw it POPS mid-air (gone forever); 90% it survives & returns to your bag!
    assert.equal(reg.getDebugState().enderEyePopChance, 0.10, 'Ender Eye pop chance must be exactly 10%');
    const eyePops0 = reg.getDebugState().enderEyePops;
    const eyeSurv0 = reg.getDebugState().enderEyeSurvived;
    reg._testForceEnderEyePop(true);
    CC.setMode('survival');
    reg._testGiveAndSelect('eye_ender', 2);
    const eyeInv0 = reg.getDebugState().inv.eye_ender || 0;
    assert.equal(reg._testThrowEnder('eye_ender'), true, 'Throwing a doomed Eye must launch it');
    assert.equal(reg.getDebugState().inv.eye_ender, eyeInv0 - 1, 'Throwing Eye must consume it from inventory');
    for (let s = 0; s < 30; s++) reg._testStep(0.05);
    assert.equal(reg.getDebugState().enderEyePops, eyePops0 + 1, 'Unlucky Eye must POP mid-air (the 10% roll)');
    assert.equal(reg.getDebugState().inv.eye_ender, eyeInv0 - 1, 'Popped Eye must be GONE FOREVER (no refund!)');
    reg._testForceEnderEyePop(false);
    assert.equal(reg._testThrowEnder('eye_ender'), true, 'Throwing a lucky Eye must launch it');
    for (let s = 0; s < 70; s++) reg._testStep(0.05);
    assert.equal(reg.getDebugState().enderEyeSurvived, eyeSurv0 + 1, 'Lucky Eye must survive its throw (the 90% roll)');
    assert.equal(reg.getDebugState().inv.eye_ender, eyeInv0 - 1, 'Survived Eye must RETURN to inventory so it can be thrown again');
    reg._testForceEnderEyePop(null);
    CC.setMode('creative');
    reg._testMove(2.5, 86, 2.5, 0, -0.35);
    assert.equal(reg._testThrowEnder('eye_ender'), true, 'Throwing Eye of Ender must launch Stronghold guide orb');
    assert.ok(reg.getDebugState().enderProjCount >= 1, 'Eye of Ender must spawn an active 3D projectile');
    const prePearlZ = reg.getDebugState().player.z;
    assert.equal(reg._testThrowEnder('ender_pearl', { x: 0, y: -0.25, z: -1 }), true, 'Throwing Ender Pearl must launch pearl');
    for (let s = 0; s < 55; s++) reg._testStep(0.05);
    assert.ok(Math.abs(reg.getDebugState().player.z - prePearlZ) > 3.0, 'Ender Pearl landing must teleport the player');

    // Stronghold End Portal at (40, 18, 40): fill remaining empty End Portal Frames (154 -> 155) to open End Portal (156) -> The End!
    const sh = Core.STRONGHOLD;
    reg._testMove(sh.x + 0.5, sh.y + 1.5, sh.z + 3.5, 0, 0);
    let emptyFrames = 0;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        if (reg._testGetBlock(sh.x + dx, sh.y, sh.z + dz) === 154) {
            emptyFrames++;
            assert.equal(reg._testPlaceEyeInFrame(sh.x + dx, sh.y, sh.z + dz), true, 'Eye of Ender must fill Stronghold End Portal Frame');
        }
    }
    assert.ok(emptyFrames >= 1, 'Underground Stronghold must contain End Portal Frames');
    assert.equal(reg._testGetBlock(sh.x, sh.y, sh.z), 156, 'Filling all 12 Stronghold End Portal Frames must ignite the 3x3 End Portal (156)');
    assert.equal(reg._testTravelDimension('end'), true, 'Entering End Portal must warp to The End');
    assert.equal(reg.getDebugState().dimension, 'end', 'Dimension must switch to end');
    assert.ok(reg.getDebugState().dragonCount >= 1, 'The End must spawn the Ender Dragon');
    assert.ok(reg.getDebugState().bossBars.some(b => b.kind === 'dragon' && b.maxHp === 80), 'Ender Dragon must display a top-of-screen Boss Health Bar');
    assert.ok(reg.getDebugState().endermanCount >= 8, `The End must have a bunch of Endermen (got ${reg.getDebugState().endermanCount})`);
    reg._testCollectDrops();
    const pearlsBeforeEnderman = reg.getDebugState().inv.ender_pearl || 0;
    assert.equal(reg._testKillHostileType('enderman'), true, 'Must defeat an Enderman in The End');
    reg._testCollectDrops(); // the loot lies on the ground
    assert.equal((reg.getDebugState().inv.ender_pearl || 0) - pearlsBeforeEnderman, 1, 'Defeating an Enderman must drop exactly ONE Ender Pearl (never a pile of pearls)');

    CC.goHome();
    assert.equal(reg.getDebugState().dimension, 'overworld', 'Home warp from The End must safely return to Overworld');

    // Pistons (157) push blocks & Sticky Pistons (158) push AND pull blocks back!
    for (let x = 20; x <= 26; x++) reg._testSetBlock(x, 55, 20, 0);
    reg._testSetBlock(20, 55, 20, 157); // Piston facing +X
    reg._testSetBlock(21, 55, 20, 6);   // Oak Planks in front
    assert.equal(reg._testTogglePiston(20, 55, 20, { dx: 1, dy: 0, dz: 0 }), true, 'Piston must extend');
    assert.equal(reg._testGetBlock(21, 55, 20), 159, 'Extended Piston must place Piston Head (159)');
    assert.equal(reg._testGetBlock(22, 55, 20), 6, 'Piston must push Oak Planks 1 block forward');
    assert.equal(reg._testTogglePiston(20, 55, 20), true, 'Piston must retract');
    assert.equal(reg._testGetBlock(21, 55, 20), 0, 'Regular Piston retract must leave block at 22');
    assert.equal(reg._testGetBlock(22, 55, 20), 6, 'Regular Piston must NOT pull block back');

    reg._testSetBlock(20, 56, 20, 158); // Sticky Piston facing +X
    reg._testSetBlock(21, 56, 20, 108); // Block of Gold in front
    reg._testSetBlock(22, 56, 20, 0);
    assert.equal(reg._testTogglePiston(20, 56, 20, { dx: 1, dy: 0, dz: 0 }), true, 'Sticky Piston must extend');
    assert.equal(reg._testGetBlock(21, 56, 20), 160, 'Extended Sticky Piston must place Sticky Piston Head (160)');
    assert.equal(reg._testGetBlock(22, 56, 20), 108, 'Sticky Piston must push Block of Gold forward');
    assert.equal(reg._testTogglePiston(20, 56, 20), true, 'Sticky Piston must retract');
    assert.equal(reg._testGetBlock(21, 56, 20), 108, 'Sticky Piston MUST pull Block of Gold back!');
    assert.equal(reg._testGetBlock(22, 56, 20), 0, 'Pulled block old position must become Air');

    // 🔩🔴 6-WAY DIRECTIONAL PISTONS (East/West/North/South/Up/Down) + LEVERS + REDSTONE DUST + PRESSURE PLATES + TRAPDOORS!
    {
        CC.setMode('creative');
        // 1) Verify automatic 6-way piston placement facing ALL 6 sides like Minecraft!
        const dirChecks = [
            ['East (+X)',  25.5, 55, 22.5, 0,  0.0,  22, 55, 22, { dx: 1, dy: 0, dz: 0 }],
            ['West (-X)',  19.5, 55, 22.5, 0,  0.0,  22, 55, 22, { dx: -1, dy: 0, dz: 0 }],
            ['South (+Z)', 22.5, 55, 25.5, 0,  0.0,  22, 55, 22, { dx: 0, dy: 0, dz: 1 }],
            ['North (-Z)', 22.5, 55, 19.5, 0,  0.0,  22, 55, 22, { dx: 0, dy: 0, dz: -1 }],
            ['Up (+Y)',    22.5, 57, 22.5, 0, -1.1,  22, 55, 22, { dx: 0, dy: 1, dz: 0 }],
            ['Down (-Y)',  22.5, 52, 22.5, 0,  1.1,  22, 55, 22, { dx: 0, dy: -1, dz: 0 }]
        ];
        for (const [label, px, py, pz, yaw, pitch, bx, by, bz, exp] of dirChecks) {
            reg._testMove(px, py, pz, yaw, pitch);
            const st = reg._testPlacePiston(bx, by, bz, false);
            assert.deepEqual({ dx: st.dx, dy: st.dy, dz: st.dz }, exp, `Piston placed from ${label} must face ${label}`);
            assert.deepEqual(Object.assign({}, reg._testGetPistonDir(bx, by, bz)), exp, `world.getBlockDir must store ${label} facing for 3D rendering`);
        }
        // Verify 3D chunk mesh actually puts the wooden pusher plate tile (175) on the +X face for an East-facing Piston (NOT locked to +Y top)!
        {
            const wP = Core.createInfiniteWorld(777, 'overworld');
            wP.ensureAround(0, 0, null, 4);
            for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) wP.set(4 + dx, 50 + dy, 4 + dz, 0);
            wP.set(4, 50, 4, 157);
            wP.setBlockDir(4, 50, 4, { dx: 1, dy: 0, dz: 0 });
            const chP = wP.getChunk(0, 0, true);
            const meshP = Core.buildChunkMesh(wP, chP);
            const t175Col = 175 % Core.ATLAS_COLS, t175Row = Math.floor(175 / Core.ATLAS_COLS);
            const uMin = t175Col / Core.ATLAS_COLS, uMax = (t175Col + 1) / Core.ATLAS_COLS;
            const vMin = t175Row / Core.ATLAS_ROWS, vMax = (t175Row + 1) / Core.ATLAS_ROWS;
            let eastFacePusherTris = 0, topFacePusherTris = 0;
            for (let i = 0; i + 17 < meshP.length; i += 18) {
                const vx0 = meshP[i], vy0 = meshP[i + 1], vz0 = meshP[i + 2], vu0 = meshP[i + 3], vv0 = meshP[i + 4];
                const vx1 = meshP[i + 6], vy1 = meshP[i + 7], vz1 = meshP[i + 8];
                const vx2 = meshP[i + 12], vy2 = meshP[i + 13], vz2 = meshP[i + 14];
                const inBlk = [vx0, vx1, vx2].every(v => v >= 3.99 && v <= 5.01)
                    && [vy0, vy1, vy2].every(v => v >= 49.99 && v <= 51.01)
                    && [vz0, vz1, vz2].every(v => v >= 3.99 && v <= 5.01);
                if (inBlk && vu0 >= uMin && vu0 <= uMax && vv0 >= vMin && vv0 <= vMax) {
                    if (Math.abs(vx0 - 5) < 0.01 && Math.abs(vx1 - 5) < 0.01 && Math.abs(vx2 - 5) < 0.01) eastFacePusherTris++;
                    if (Math.abs(vy0 - 51) < 0.01 && Math.abs(vy1 - 51) < 0.01 && Math.abs(vy2 - 51) < 0.01) topFacePusherTris++;
                }
            }
            assert.equal(eastFacePusherTris, 2, 'East-facing (+X) Piston must render its wooden pusher plate (tile 175) on the +X East face (2 triangles)');
            assert.equal(topFacePusherTris, 0, 'East-facing (+X) Piston must NOT render its pusher plate on the +Y Top face');
        }
        // Verify DOWN (-Y) piston pushes a block downward!
        reg._testSetBlock(22, 55, 22, 0);
        reg._testSetBlock(22, 54, 22, 6);
        reg._testSetBlock(22, 53, 22, 0);
        reg._testPlacePiston(22, 55, 22, false, { dx: 0, dy: -1, dz: 0 });
        assert.equal(reg._testTogglePiston(22, 55, 22), true, 'Down-facing (-Y) Piston must extend downward');
        assert.equal(reg._testGetBlock(22, 54, 22), 159, 'Down-facing Piston must place Piston Head below it');
        assert.equal(reg._testGetBlock(22, 53, 22), 6, 'Down-facing Piston must push Oak Planks downward');
        assert.equal(reg._testTogglePiston(22, 55, 22), true, 'Down-facing Piston must retract cleanly');

        // 2) Lever + Redstone Dust trail -> powers sideways Sticky Piston (+Z) to push & pull a Diamond Block!
        for (let x = 28; x <= 48; x++) for (let z = 28; z <= 34; z++) {
            reg._testSetBlock(x, 54, z, 3); // solid stone floor
            reg._testSetBlock(x, 55, z, 0);
            reg._testSetBlock(x, 56, z, 0);
        }
        reg._testSetBlock(30, 55, 30, 170); // Lever OFF
        for (let x = 31; x <= 34; x++) reg._testSetBlock(x, 55, 30, 168); // 4-block Redstone Dust wire
        reg._testPlacePiston(35, 55, 30, true, { dx: 0, dy: 0, dz: 1 }); // Sticky Piston facing South (+Z)
        reg._testSetBlock(35, 55, 31, 111); // Diamond Block in front
        assert.equal(reg._testToggleLever(30, 55, 30), true, 'Tapping Lever must flip it ON');
        assert.equal(reg._testGetBlock(30, 55, 30), 171, 'Lever must become Lever ON (171)');
        for (let x = 31; x <= 34; x++) {
            assert.equal(reg._testGetBlock(x, 55, 30), 169, `Redstone Dust at x=${x} must glow Powered (169)`);
        }
        assert.equal(reg._testGetBlock(35, 55, 31), 160, 'Powered Redstone Dust must auto-extend sideways Sticky Piston (+Z)');
        assert.equal(reg._testGetBlock(35, 55, 32), 111, 'Sideways Sticky Piston must push Diamond Block to z=32');
        assert.deepEqual(Object.assign({}, reg._testGetPistonDir(35, 55, 31)), { dx: 0, dy: 0, dz: 1 }, 'Extended Sticky Piston Head must carry +Z facing');
        // Flip Lever OFF -> Dust unpowers & Sticky Piston retracts, pulling Diamond Block back!
        assert.equal(reg._testToggleLever(30, 55, 30), true, 'Tapping Lever again must flip it OFF');
        assert.equal(reg._testGetBlock(30, 55, 30), 170, 'Lever must return to Lever OFF (170)');
        for (let x = 31; x <= 34; x++) {
            assert.equal(reg._testGetBlock(x, 55, 30), 168, `Redstone Dust at x=${x} must turn Unpowered (168)`);
        }
        assert.equal(reg._testGetBlock(35, 55, 31), 111, 'Unpowered Sticky Piston must auto-retract and pull Diamond Block back to z=31');
        assert.equal(reg._testGetBlock(35, 55, 32), 0, 'Pulled Diamond Block previous cell must be Air');

        // 3) Authentic 15-block Redstone signal distance limit!
        reg._testSetBlock(30, 55, 33, 170);
        for (let i = 1; i <= 17; i++) reg._testSetBlock(30 + i, 55, 33, 168);
        reg._testToggleLever(30, 55, 33);
        assert.equal(reg._testGetBlock(45, 55, 33), 169, '15th Redstone Dust block from Lever must still be Powered (169)');
        assert.equal(reg._testGetBlock(46, 55, 33), 168, '16th Redstone Dust block must drop to Unpowered (168)');
        reg._testToggleLever(30, 55, 33);

        // 4) Oak Trapdoor solid when closed (174), walk-through when open (175), + Pressure Plate auto-opens Trapdoor & 2-block Oak Door!
        reg._testSetBlock(32, 55, 32, 174); // Closed Oak Trapdoor
        assert.equal(reg._testIsSolid(32.5, 55.1, 32.5), true, 'Closed Oak Trapdoor (174) must be SOLID');
        assert.equal(reg._testToggleTrapdoor(32, 55, 32), true, 'Tapping Trapdoor must open it');
        assert.equal(reg._testGetBlock(32, 55, 32), 175, 'Open Oak Trapdoor must become ID 175');
        assert.equal(reg._testIsSolid(32.5, 55.1, 32.5), false, 'Open Oak Trapdoor (175) must be walk-through / fall-through');
        assert.equal(reg._testToggleTrapdoor(32, 55, 32), true, 'Tapping Trapdoor again must close it back to 174');
        assert.equal(reg._testGetBlock(32, 55, 32), 174, 'Closed Oak Trapdoor must be ID 174');
        // Pressure Plate at (31, 55, 32) next to Trapdoor (32, 55, 32) AND 2-block Oak Door at (30, 55..56, 32)
        reg._testSetBlock(31, 55, 32, 172);
        reg._testRegisterPlate(31, 55, 32);
        assert.equal(reg._testIsSolid(31.5, 55.1, 32.5), false, 'Pressure Plate (172) must be walk-through non-solid');
        reg._testSetBlock(30, 55, 32, 166);
        reg._testSetBlock(30, 56, 32, 166);
        // Step player onto the Pressure Plate!
        reg._testMove(31.5, 55.01, 32.5, 0, 0);
        reg._testStep(0.08);
        assert.equal(reg._testGetBlock(31, 55, 32), 173, 'Stepping on Pressure Plate must depress it to Pressed (173)');
        assert.equal(reg._testGetBlock(32, 55, 32), 175, 'Pressed Pressure Plate must automatically OPEN adjacent Oak Trapdoor');
        assert.equal(reg._testGetBlock(30, 55, 32), 167, 'Pressed Pressure Plate must automatically OPEN Oak Door bottom half');
        assert.equal(reg._testGetBlock(30, 56, 32), 167, 'Pressed Pressure Plate must automatically OPEN Oak Door top half');
        // Step off the Pressure Plate and wait > 0.35s release grace!
        reg._testMove(28.5, 55.01, 28.5, 0, 0);
        for (let s = 0; s < 10; s++) reg._testStep(0.08);
        assert.equal(reg._testGetBlock(31, 55, 32), 172, 'Stepping off Pressure Plate must release it back to Idle (172)');
        assert.equal(reg._testGetBlock(32, 55, 32), 174, 'Released Pressure Plate must automatically CLOSE Oak Trapdoor');
        assert.equal(reg._testGetBlock(30, 55, 32), 166, 'Released Pressure Plate must automatically CLOSE Oak Door bottom half');
        assert.equal(reg._testGetBlock(30, 56, 32), 166, 'Released Pressure Plate must automatically CLOSE Oak Door top half');

        // 5) 🔥 Flint & Steel Ground Fire + WOOD-ONLY burning (wood & wood-made blocks burn up and disappear; stone/dirt/grass stay untouched!)
        for (let x = 38; x <= 44; x++) for (let z = 38; z <= 44; z++) {
            reg._testSetBlock(x, 54, z, 3); // Stone floor
            reg._testSetBlock(x, 55, z, 0);
            reg._testSetBlock(x, 56, z, 0);
        }
        reg._testMove(36.5, 55.01, 36.5, 0, 0);
        // Light fire on bare Stone ground -> fire burns on top, Stone NEVER disappears, fire goes out cleanly!
        assert.equal(reg._testIgniteFire(40, 55, 40), true, 'Flint & Steel must light Fire (176) on open ground');
        assert.equal(reg._testGetBlock(40, 55, 40), 176, 'Lit ground cell must become Fire (176)');
        assert.equal(reg._testIsSolid(40.5, 55.2, 40.5), false, 'Fire (176) must be non-solid walk-through');
        for (let s = 0; s < 16; s++) reg._testStep(0.3); // 4.8s
        assert.equal(reg._testGetBlock(40, 54, 40), 3, 'Stone ground under fire must NEVER burn up or disappear');
        for (let s = 0; s < 25; s++) reg._testStep(0.3); // past 10s maxLife
        assert.equal(reg._testGetBlock(40, 55, 40), 0, 'Fire on non-wood ground must extinguish cleanly after burning out');
        assert.equal(reg._testGetBlock(40, 54, 40), 3, 'Stone ground must still be intact after fire extinguishes');
        // Light fire on wood blocks (Oak Planks 6, Oak Log 4, Oak Trapdoor 174) beside non-wood (Cobblestone 14, Dirt 2)!
        reg._testSetBlock(42, 55, 40, 6);   // Oak Planks (WOOD!)
        reg._testSetBlock(42, 56, 40, 4);   // Oak Log stacked on top (WOOD!)
        reg._testSetBlock(43, 55, 40, 174); // Oak Trapdoor (MADE OF WOOD!)
        reg._testSetBlock(41, 55, 41, 14);  // Cobblestone (NON-WOOD!)
        reg._testSetBlock(40, 55, 40, 2);   // Dirt (NON-WOOD!)
        assert.equal(reg._testIgniteFire(41, 55, 40), true, 'Lighting Fire touching Oak Planks & Cobblestone & Dirt must succeed');
        for (let s = 0; s < 55; s++) reg._testStep(0.3); // 16.5s -> enough to burn, spread across wood chain & extinguish!
        assert.equal(reg._testGetBlock(42, 55, 40), 0, 'Oak Planks touched by fire MUST burn up and disappear');
        assert.equal(reg._testGetBlock(42, 56, 40), 0, 'Adjacent Oak Log MUST catch fire, burn up, and disappear');
        assert.equal(reg._testGetBlock(43, 55, 40), 0, 'Adjacent Oak Trapdoor (made of wood) MUST burn up and disappear');
        assert.equal(reg._testGetBlock(41, 55, 41), 14, 'Cobblestone (non-wood) next to fire MUST NOT burn up');
        assert.equal(reg._testGetBlock(40, 55, 40), 2, 'Dirt (non-wood) next to fire MUST NOT burn up');
        assert.equal(reg._testGetBlock(42, 54, 40), 3, 'Stone floor under burned wood MUST stay completely intact');
    }

    // Mob Spawner (161): cycling mob type & spawning a Blaze on demand!
    reg._testSetBlock(24, 55, 24, 161);
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
        reg._testSetBlock(24 + dx, 54, 24 + dz, 31);
        if (dx !== 0 || dz !== 0) reg._testSetBlock(24 + dx, 55, 24 + dz, 0);
        reg._testSetBlock(24 + dx, 56, 24 + dz, 0);
    }
    assert.equal(reg._testCycleSpawner(24, 55, 24, 'blaze'), true, 'Mob Spawner must accept cycling to Blaze');
    const preBlazes = reg.getDebugState().blazeCount;
    assert.equal(reg._testSpawnFromSpawner(24, 55, 24, 'blaze'), true, 'Mob Spawner must spawn a Blaze');
    assert.ok(reg.getDebugState().blazeCount > preBlazes, 'Blaze count must increase after Mob Spawner fires');

    // Inventory & Wearable Armor (4 slots: Helmet, Chestplate, Leggings, Boots + Piglin Gold neutrality!)
    reg._testUnequipArmor('helmet'); reg._testUnequipArmor('chestplate'); reg._testUnequipArmor('leggings'); reg._testUnequipArmor('boots');
    assert.equal(reg._testEquipArmor('gold_helmet'), true, 'Must wear Gold Helmet');
    assert.equal(reg._testEquipArmor('iron_chestplate'), true, 'Must wear Iron Chestplate');
    assert.equal(reg._testEquipArmor('diamond_leggings'), true, 'Must wear Diamond Leggings');
    assert.equal(reg._testEquipArmor('netherite_boots'), true, 'Must wear Netherite Boots');
    const armSt = reg.getDebugState();
    assert.equal(armSt.armor, 13, `Summed 4-slot Wearable Armor must equal 13 (got ${armSt.armor})`);
    assert.equal(armSt.wearingGoldArmor, true, 'Wearing Gold Helmet must activate Gold Armor Piglin protection');
    assert.equal(reg._testUnequipArmor('helmet'), true, 'Must unequip Helmet back to inventory');
    assert.equal(reg.getDebugState().armor, 12, 'Unequipping Gold Helmet must drop armor to 12');

    // ⚡ GOD MODE + ULTRA-BIG CLOUD-REACHING TITAN MECH BOT + UNDERGROUND ANCIENT CITY WARDEN ONE-SHOT!
    // Summon The Wither from 4 Soul Sand (117) T-shape + 3 Wither Skeleton Skulls (162)!
    for (let x = 28; x <= 32; x++) for (let y = 55; y <= 60; y++) reg._testSetBlock(x, y, 28, 0);
    reg._testSetBlock(30, 55, 28, 117);
    reg._testSetBlock(29, 56, 28, 117); reg._testSetBlock(30, 56, 28, 117); reg._testSetBlock(31, 56, 28, 117);
    reg._testSetBlock(29, 57, 28, 162); reg._testSetBlock(30, 57, 28, 162); reg._testSetBlock(31, 57, 28, 162);
    assert.equal(reg._testSummonWither(30, 57, 28), true, 'Placing 3 Wither Skulls on Soul Sand T-shape must summon The Wither');
    assert.ok(reg.getDebugState().witherCount >= 1, 'The Wither boss must spawn');
    assert.equal(reg._testGetBlock(30, 55, 28), 0, 'Soul Sand T-shape must vanish into The Wither');
    assert.equal(reg._testKillHostileType('wither'), true, 'Must defeat The Wither');
    reg._testCollectDrops(); // the loot lies on the ground
    assert.ok((reg.getDebugState().inv.nether_star || 0) >= 1, 'Defeating The Wither must drop a Nether Star');

    // Underground Ancient City (-40, 14, -40): Warden ONLY spawns here, and God Mode Ultra Titan Mech ONE-SHOTS it!
    const ac = Core.ANCIENT_CITY;
    assert.equal(reg.getDebugState().wardenCount, 0, 'Warden must NOT exist outside the underground Ancient City');
    reg._testMove(ac.x + 0.5, ac.y + 0.5, ac.z + 2.5, 0, 0);
    const wSpawned = reg._testSyncAncientCity();
    assert.equal(wSpawned, 1, 'Entering the underground Ancient City must awaken The Warden (100 HP)');
    assert.equal(reg._testSetGodMode(true), true, 'God Mode must turn ON');
    const godSt = reg.getDebugState();
    assert.equal(godSt.godMode, true, 'godMode flag must be true');
    assert.equal(godSt.flyMode, true, 'God Mode must enable Flight');
    assert.ok(godSt.titanMech && godSt.titanMech.height >= 70 && godSt.titanMech.height <= 95, `God Mode Ultra Titan Mech must keep exact ~70-block size (NOT oversized, got ${godSt.titanMech && godSt.titanMech.height})`);
    assert.ok(godSt.titanMech.topY >= Core.CLOUD_Y, `Ultra Titan Mech crown MUST reach the clouds (topY=${godSt.titanMech.topY} >= CLOUD_Y=${Core.CLOUD_Y})`);
    assert.equal(godSt.titanMech.flying, false, 'Ultra Titan Mech must start grounded (NOT auto-flying!)');
    assert.equal(godSt.mechAttackDockVisible, true, 'Side Mech Attack Dock must be visible in God Mode (even in Big Screen before riding!)');
    assert.ok(godSt.bossBars.some(b => b.kind === 'titan_mech' && b.hp === 150000 && b.maxHp === 150000), 'Ultra Titan Mech must have 100x stronger 150,000/150,000 HP Health Bar at top');
    // ❤️ Boss Bars show/hide button: defaults shown, toggle persists, debug data still reports while hidden
    assert.equal(godSt.bossBarsVisible, true, 'Boss bars must default to shown');
    assert.equal(reg._testToggleBossBars(false), false, 'Boss bars toggle OFF must return false');
    assert.equal(reg.getDebugState().bossBarsVisible, false, 'Boss bars visibility must turn off');
    assert.equal(sandbox.localStorage.getItem('cube_cc_bossbars_visible'), '0', 'Hidden boss-bar preference must persist');
    assert.ok(reg.getDebugState().bossBars.some(b => b.kind === 'titan_mech'), 'Debug boss bar data must still report while bars are hidden on screen');
    assert.equal(reg._testToggleBossBars(true), true, 'Boss bars toggle ON must return true');
    assert.equal(sandbox.localStorage.getItem('cube_cc_bossbars_visible'), '1', 'Shown boss-bar preference must persist');
    // Strong Mob Scanner triggers a full 5.0-second alert sound immediately when a strong mob (Warden) is near Mech!
    reg._testStepScanner(0.05);
    assert.ok(reg.getDebugState().scannerAlertTimer >= 4.9, `Strong Mob Scanner must start a 5-second alert sound (got ${reg.getDebugState().scannerAlertTimer}s)`);
    assert.ok(reg.getDebugState().scannerTarget && reg.getDebugState().scannerTarget.type === 'warden', 'Strong Mob Scanner must identify nearby strong mob (Warden)');
    // Grounded Mech must NEVER fly when pressed/clicked on the ground or stepped without explicit Mech Fly (V)!
    assert.equal(reg._testClickMechPart('body'), true, 'Clicking grounded Mech body must register hit');
    assert.equal(reg.getDebugState().titanMech.flying, false, 'Pressing Mech on the ground MUST NOT make it fly');
    for (let s = 0; s < 10; s++) reg._testStep(0.05);
    assert.equal(reg.getDebugState().titanMech.flying, false, 'Grounded Mech must stay on the ground until Mech Fly (V) is pressed');
    // Weak spot has been DELETED — hitting anywhere on the Mech deals normal 1x damage (no 5x crit)!
    const hpBeforeChestHit = reg.getDebugState().titanMech.hp;
    assert.equal(reg.getDebugState().hasWeakSpot, false, 'Titan Mech weak spot must be deleted (hasWeakSpot === false)');
    assert.equal(reg._testClickMechPart('heart'), true, 'Clicking center chest of Mech must deal normal 1x damage');
    assert.equal(reg.getDebugState().titanMech.hp, hpBeforeChestHit - 20, `Center chest hit must deal normal 1x damage (-20 HP, NOT 5x crit; got ${hpBeforeChestHit} -> ${reg.getDebugState().titanMech.hp})`);
    // Stomp Instant-Death when grounded Mech steps on you!
    const preStomps = reg.getDebugState().mechStompCount;
    const footPos = reg._testGetMechFootPos();
    assert.ok(footPos, 'Must compute Mech foot world center');
    reg._testMove(footPos.x, reg.getDebugState().titanMech.y + 0.5, footPos.z, 0, 0);
    assert.equal(reg._testCheckMechStomp(), true, 'Standing under grounded Titan Mech foot must trigger instant-death stomp');
    assert.equal(reg.getDebugState().mechStompCount, preStomps + 1, 'mechStompCount must increment on stomp instant-death');
    // Respawn fresh 150,000 HP grounded Mech via Spawn Egg!
    reg._testMove(ac.x + 0.5, ac.y + 0.5, ac.z + 2.5, 0, 0);
    reg._testUseSpawnEgg('egg_titan_mech');
    assert.equal(reg.getDebugState().titanMech.hp, 150000, 'Re-summoned Titan Mech from Spawn Egg must start at full 150,000 HP');
    assert.equal(reg.getDebugState().titanMech.flying, false, 'Spawn Egg Titan Mech must spawn grounded (not flying)');
    // Ride & Pilot Mech via lower-front Pelvis Hatch button (must NOT trigger flying!), move & aim attacks!
    assert.equal(reg._testClickMechPart('ride_hatch'), true, 'Clicking lower-front pelvis hatch must board & ride the Titan Mech');
    const rideSt = reg.getDebugState();
    assert.equal(rideSt.ridingMech, true, 'ridingMech must be true after boarding pelvis hatch');
    assert.equal(rideSt.titanMech.flying, false, 'Boarding grounded Mech must NOT make it fly');
    assert.equal(rideSt.cloudsRendered, false, 'Clouds MUST be hidden while riding the Mech');
    assert.equal(rideSt.mechBodyHiddenForPilot, true, 'Ridden Mech body must be hidden in first-person cockpit so looking down is unobstructed');
    assert.equal(rideSt.mechFlyButtonVisible, true, 'Dedicated Flying button MUST be visible inside the Mech cockpit');
    assert.ok(rideSt.player.y >= rideSt.titanMech.y + 55, `Riding Mech must place camera in head cockpit (player.y=${rideSt.player.y}, mech.y=${rideSt.titanMech.y})`);
    // Cockpit Hyper Shield Button: blocks incoming attacks completely & takes 2 seconds to reload!
    const hpBeforeShield = reg.getDebugState().titanMech.hp;
    assert.equal(reg._testActivateMechShield(), true, 'Mech Shield must activate cleanly');
    assert.equal(reg._testDamageTitanMech(12000), false, 'Active Mech Shield MUST block incoming damage');
    assert.equal(reg.getDebugState().titanMech.hp, hpBeforeShield, 'Mech HP must stay unchanged when Shield blocks attack');
    assert.ok(reg.getDebugState().mechShieldBlocksCount >= 1, 'mechShieldBlocksCount must increment when blocking an attack');
    for (let s = 0; s < 52; s++) reg._testStep(0.05); // 2.6s -> 2.4s active shield drops, enters 2.0s reload
    assert.equal(reg._testActivateMechShield(), false, 'Mech Shield must refuse activation during 2-second reload');
    assert.ok(reg.getDebugState().mechShieldReloadTimer > 0, 'mechShieldReloadTimer must count down during 2s reload');
    for (let s = 0; s < 44; s++) reg._testStep(0.05); // 2.2s -> 2-second reload finishes
    assert.equal(reg.getDebugState().mechShieldReloadTimer, 0, 'Shield reload must reach 0 after 2 seconds');
    assert.equal(reg._testActivateMechShield(), true, 'Mech Shield must be ready again after 2s reload');
    for (let s = 0; s < 96; s++) reg._testStep(0.05); // 4.8s -> let 2.4s shield & 2.0s reload clear before later damage checks
    // Cockpit Supersonic Dash Button: 140+ m/s rapid burst forward!
    const dashStartX = reg.getDebugState().titanMech.x, dashStartZ = reg.getDebugState().titanMech.z;
    assert.equal(reg._testMechDash(), true, 'Mech Dash button must fire');
    for (let s = 0; s < 8; s++) reg._testStep(0.05);
    const dashMoved = Math.hypot(reg.getDebugState().titanMech.x - dashStartX, reg.getDebugState().titanMech.z - dashStartZ);
    assert.ok(dashMoved >= 30, `Supersonic Mech Dash must burst rapidly forward (moved ${dashMoved.toFixed(1)} blocks)`);
    assert.ok(reg.getDebugState().mechDashCount >= 1, 'mechDashCount must increment on dash');
    // Cockpit Fly + Fly Down control!
    CC.toggleFly();
    assert.equal(reg.getDebugState().titanMech.flying, true, 'Pressing Fly while riding Mech must make the Mech fly');
    for (let s = 0; s < 25; s++) reg._testStep(0.05);
    const highRideY = reg.getDebugState().titanMech.y;
    CC.setFlyDownHold(true);
    for (let s = 0; s < 30; s++) reg._testStep(0.05);
    CC.setFlyDownHold(false);
    assert.ok(reg.getDebugState().titanMech.y < highRideY - 4, `Pressing Down while flying Mech must fly DOWN (${highRideY} -> ${reg.getDebugState().titanMech.y})`);
    CC.toggleFly(); // Land Mech again
    // Cockpit Laser Eyes Cut-in-Ruins Mode!
    assert.equal(reg._testToggleMechLaserCut(true), true, 'Cockpit Laser Eyes Cut Mode must toggle ON');
    const ruinX = Math.floor(reg.getDebugState().player.x), ruinY = 58, ruinZ = Math.floor(reg.getDebugState().player.z);
    for (let dx = -6; dx <= 6; dx++) for (let dy = -5; dy <= 5; dy++) for (let dz = -6; dz <= 6; dz++) reg._testSetBlock(ruinX + dx, ruinY + dy, ruinZ + dz, 3);
    for (let cy = ruinY + 6; cy < Core.CH; cy++) reg._testSetBlock(ruinX, cy, ruinZ, 0);
    assert.equal(reg._testTouchLaserRuins({ x: 0, y: -1, z: 0 }), true, 'Touching with Laser Eyes ON must slice target into ruins');
    assert.ok(reg.getDebugState().lastLaserRuinBlocksCut >= 20, `Laser Eyes cut-in-ruins must carve a big gash (cut ${reg.getDebugState().lastLaserRuinBlocksCut})`);
    assert.equal(reg._testToggleMechLaserCut(false), false, 'Cockpit Laser Eyes Cut Mode must toggle OFF');
    // Blade Mode: 2.6x speed boost + cuts straight through ANYTHING (including Obsidian 16)!
    assert.equal(reg._testToggleMechBlade(true), true, 'Blade Mode must turn ON');
    assert.equal(reg.getDebugState().titanMech.bladeMode, true, 'titanMech.bladeMode must be true');
    const mechPreDriveX = reg.getDebugState().titanMech.x;
    const mechPreDriveZ = reg.getDebugState().titanMech.z;
    CC.setMoveDir(1, 0);
    for (let s = 0; s < 12; s++) reg._testStep(0.05);
    CC.setMoveDir(0, 0);
    const movedDist = Math.hypot(reg.getDebugState().titanMech.x - mechPreDriveX, reg.getDebugState().titanMech.z - mechPreDriveZ);
    assert.ok(movedDist > 12, `Driving Mech in Blade Mode (2.6x speed boost!) must move rapidly (moved ${movedDist.toFixed(1)} blocks)`);
    const stRide2 = reg.getDebugState();
    const obsX = Math.floor(stRide2.titanMech.x), obsY = Math.min(Core.CH - 6, Math.floor(stRide2.titanMech.y + 5)), obsZ = Math.floor(stRide2.titanMech.z - 10);
    reg._testSetBlock(obsX, obsY, obsZ, 16); // Solid Obsidian right in front of the Mech!
    assert.equal(reg._testGetBlock(obsX, obsY, obsZ), 16, 'Obsidian target block must exist before Blade Slash');
    assert.equal(reg._testMechBladeSlash({ x: 0, y: 0, z: -1 }), true, 'Blade Mode slash must execute');
    assert.equal(reg._testGetBlock(obsX, obsY, obsZ), 0, 'Blade Mode slash must cut straight through Obsidian (16)!');
    // Laser Eyes aimed down from Mech cockpit: explodes ONLY if Mech wants to (false = spares blocks, true = blasts crater)!
    const lzX = Math.floor(stRide2.player.x), lzY = Math.min(Core.CH - 8, Math.floor(stRide2.titanMech.y + 6)), lzZ = Math.floor(stRide2.player.z);
    for (let cy = lzY + 1; cy < Core.CH; cy++) reg._testSetBlock(lzX, cy, lzZ, 0);
    reg._testSetBlock(lzX, lzY, lzZ, 3);
    assert.equal(reg._testGetBlock(lzX, lzY, lzZ), 3, 'Laser Eyes target stone must exist before firing');
    assert.equal(reg._testSetMechLaserMode('off'), 'off', 'Laser boom mode must switch to off');
    assert.equal(reg._testFireMechLaserEyes({ x: 0, y: -1, z: 0 }, false), true, 'Laser Eyes (no explode) must fire from cockpit');
    assert.equal(reg.getDebugState().lastLaserExploded, false, 'Laser Eyes with wantExplode=false must NOT explode');
    assert.equal(reg._testGetBlock(lzX, lzY, lzZ), 3, 'Laser Eyes sparing terrain must leave target stone intact');
    assert.equal(reg._testFireMechLaserEyes({ x: 0, y: -1, z: 0 }, true), true, 'Laser Eyes (explode) must fire from cockpit');
    assert.equal(reg.getDebugState().lastLaserExploded, true, 'Laser Eyes with wantExplode=true MUST explode');
    assert.equal(reg._testGetBlock(lzX, lzY, lzZ), 0, 'Exploding Laser Eyes must blast the target stone');
    assert.equal(reg._testSetMechLaserMode('auto'), 'auto', 'Laser boom mode must reset to auto');
    // 10x STRONGER (100,000x TNT!) Omega-Nuke Missile aimed into solid ground!
    const msX = Math.floor(stRide2.player.x), msY = 42, msZ = Math.floor(stRide2.player.z);
    for (let cy = msY + 1; cy < Core.CH; cy++) reg._testSetBlock(msX, cy, msZ, 0);
    reg._testSetBlock(msX, msY, msZ, 3);
    assert.equal(reg._testFireMechMissile({ x: 0, y: -1, z: 0 }, true), true, '100,000x TNT Omega-Nuke Missile must fire & detonate');
    assert.ok(reg.getDebugState().lastMissileBlocksBlasted >= 80000, `100,000x TNT Omega-Nuke Missile (10x stronger!) must obliterate >= 80,000 blocks (got ${reg.getDebugState().lastMissileBlocksBlasted})`);
    assert.ok(reg.getDebugState().mechExplosionCount >= 1, 'Omega-Nuke must spawn 3D nuclear fireball/shockwave explosion effect');
    // ⬛💥 10 MISSILES ON BEDROCK EXPLODES BEDROCK! (Hits 1..9 keep Bedrock intact; 10th hit shatters y=0 Bedrock!)
    reg._testResetBedrockHits();
    const brX = Math.floor(stRide2.player.x), brZ = Math.floor(stRide2.player.z);
    for (let cy = 1; cy < Core.CH; cy++) reg._testSetBlock(brX, cy, brZ, 0);
    reg._testSetBlock(brX, 0, brZ, 21); // Solid Bedrock floor at y=0
    for (let h = 1; h <= 9; h++) {
        reg._testFireMechMissile({ x: 0, y: -1, z: 0 }, true);
        assert.equal(reg.getDebugState().bedrockMissileHits, h, `Missile hit #${h} on Bedrock must increment bedrockMissileHits to ${h}/10`);
        assert.equal(reg._testGetBlock(brX, 0, brZ), 21, `Bedrock must stay intact on hit ${h}/10 before the 10th missile`);
    }
    reg._testFireMechMissile({ x: 0, y: -1, z: 0 }, true); // 10th missile -> BEDROCK EXPLODES!
    assert.equal(reg.getDebugState().bedrockExplodedCount, 1, '10th missile on Bedrock MUST explode Bedrock!');
    assert.ok(reg.getDebugState().lastBedrockBlocksExploded >= 100, `Exploding Bedrock must shatter >= 100 Bedrock blocks (got ${reg.getDebugState().lastBedrockBlocksExploded})`);
    assert.equal(reg._testGetBlock(brX, 0, brZ), 0, 'Bedrock at y=0 MUST be blown away after 10 missile hits!');
    // Original Mech Eyes restored!
    assert.equal(reg.getDebugState().mechEyeStyle, 'original_visor', 'Titan Mech must restore original glowing crimson-white visor eyes from the beginning');
    // Big, deep Titan Mech Footprints stamped into solid ground!
    reg._testToggleRideMech(false); // Dismount FIRST so _testMove isn't overwritten by dismount position
    const fpX = Math.floor(stRide2.titanMech.x) + 160, fpZ = Math.floor(stRide2.titanMech.z) + 160;
    for (let dx = -18; dx <= 18; dx++) for (let dz = -18; dz <= 18; dz++) {
        for (let y = 58; y <= 70; y++) reg._testSetBlock(fpX + dx, y, fpZ + dz, 3);
        for (let y = 71; y <= 84; y++) reg._testSetBlock(fpX + dx, y, fpZ + dz, 0);
    }
    reg._testMove(fpX, 71, fpZ + 24, 0, 0); // yaw=0 looks along -Z, so +24 -> spawns Mech right on (fpX, 71, fpZ)!
    reg._testUseSpawnEgg('egg_titan_mech');
    const footC = reg._testGetMechFootPos();
    const fcX = Math.floor(footC.x), fcY = Math.floor(reg.getDebugState().titanMech.y), fcZ = Math.floor(footC.z);
    const preFp = reg.getDebugState().mechFootprintCount;
    const fpBlocks = reg._testStampMechFootprint(-1);
    assert.ok(fpBlocks >= 150, `Titan Mech footprint must be BIG and DEEP (>= 150 blocks indented, got ${fpBlocks})`);
    assert.equal(reg.getDebugState().mechFootprintCount, preFp + 1, 'mechFootprintCount must increment when Mech stamps a footprint');
    assert.equal(reg._testGetBlock(fcX, fcY - 2, fcZ), 0, 'Deep Mech footprint must indent at least 3 blocks deep into solid stone!');
    // Restore position & clean up back to riding-exit verification flow
    reg._testToggleRideMech(true);
    // Exit Mech cleanly & confirm clouds return and in-Mech Flying button hides!
    assert.equal(reg._testToggleMechBlade(false), false, 'Blade Mode must turn OFF cleanly');
    assert.equal(reg._testToggleRideMech(false), false, 'Exiting Mech cockpit must succeed');
    assert.equal(reg.getDebugState().ridingMech, false, 'ridingMech must be false after exit');
    assert.equal(reg.getDebugState().mechFlyButtonVisible, false, 'In-Mech Flying button must hide after exiting Mech');
    assert.equal(reg.getDebugState().cloudsRendered, true, 'Clouds must reappear after exiting the Mech');
    // Ultra Titan Mech can STILL FLY when explicitly toggled with Mech Fly (V)!
    const mechGroundY = reg.getDebugState().titanMech.y;
    assert.equal(reg._testToggleMechFly(true), true, 'Ultra Titan Mech must engage Flight mode on explicit toggle');
    for (let s = 0; s < 35; s++) reg._testStep(0.05);
    assert.ok(reg.getDebugState().titanMech.flying && reg.getDebugState().titanMech.y > mechGroundY + 10, `Flying Titan Mech must soar into the sky (y=${reg.getDebugState().titanMech.y} vs ground ${mechGroundY})`);
    // Ultra Titan Mech takes real damage & updates its top Health Bar; lethal 150,000+ damage destroys it in a 1,000,000x TNT SUPERNOVA EXPLOSION!
    const preDmgHp = reg.getDebugState().titanMech.hp;
    assert.equal(reg._testDamageTitanMech(6000), true, 'Ultra Titan Mech must take body damage');
    assert.equal(reg.getDebugState().titanMech.hp, preDmgHp - 6000, `Ultra Titan Mech HP must drop by 6000 (${preDmgHp} -> ${preDmgHp - 6000})`);
    assert.ok(reg.getDebugState().bossBars.some(b => b.kind === 'titan_mech' && b.hp === preDmgHp - 6000), 'Top Mech Health Bar must update live after taking damage');
    assert.equal(reg._testDamageTitanMech(160000), true, 'Lethal damage must destroy 150,000 HP Ultra Titan Mech');
    assert.equal(reg.getDebugState().titanMech, null, 'Destroyed Titan Mech must vanish until re-summoned');
    assert.equal(reg.getDebugState().lastMechDeathExplosionTnt, 1000000, 'Dying Titan Mech MUST trigger a 1,000,000x TNT explosion!');
    assert.ok(reg.getDebugState().lastMechDeathBlocksBlasted >= 50000, `1,000,000x TNT Mech Death Supernova must vaporize massive terrain (got ${reg.getDebugState().lastMechDeathBlocksBlasted})`);
    assert.equal(reg._testUseSpawnEgg('egg_titan_mech'), true, 'Ultra Titan Mech Spawn Egg in God Mode must summon a fresh 150,000 HP Mech');
    assert.equal(reg.getDebugState().titanMech.hp, 150000, 'Re-summoned Titan Mech from Spawn Egg must start at full 150,000 HP');
    // 👑 OP BUTTON (costs 999,999 coins -> 1,000,000,000,000,000,000x = 1e18 better!)
    reg._testResetOpOwned();
    sandbox.localStorage.setItem('cube_arcade_coins', '500');
    assert.equal(reg._testToggleOpMode(), false, 'OP Mode must refuse unlock when coins < 999,999');
    assert.equal(reg.getDebugState().opOwned, false, 'opOwned must stay false when coins < 999,999');
    assert.equal(sandbox.localStorage.getItem('cube_arcade_coins'), '500', 'Coins must not be spent on failed OP purchase');
    sandbox.localStorage.setItem('cube_arcade_coins', '1000000');
    assert.equal(reg._testToggleOpMode(), true, 'OP Mode MUST unlock when player has >= 999,999 coins');
    assert.equal(sandbox.localStorage.getItem('cube_arcade_coins'), '1', 'OP Mode MUST cost strictly 999,999 coins (1,000,000 - 999,999 = 1)');
    const opSt = reg.getDebugState();
    assert.equal(opSt.opOwned, true, 'opOwned must persist true after buying OP Mode');
    assert.equal(opSt.opMode, true, 'opMode must be active immediately after purchase');
    assert.equal(opSt.mechEyeStyle, 'rainbow_op', 'Mech eyes must turn RAINBOW while OP Mode is ON');
    assert.equal(sandbox.localStorage.getItem('cube_cubecraft_op_owned'), '1', 'OP purchase must write the ACCOUNT-SYNCED ownership key (cube_cubecraft_op_owned)');
    assert.equal(opSt.opMult, 1e18, 'OP Mode multiplier must be strictly 1e18 (1,000,000,000,000,000,000x)');
    assert.equal(opSt.titanMech.maxHp, 150000 * 1e18, 'OP Mode must scale Mech maxHp by 1e18 while keeping 70-block size!');
    assert.ok(opSt.titanMech.height >= 70 && opSt.titanMech.height <= 95, 'OP Mode must NOT make Mech size too big');
    assert.equal(opSt.mechBladeSpeedMult, 5.0, 'OP Mode must boost Blade Mode speed');
    // Toggle OP OFF cleanly for free (owned!) so normal damage/survival assertions below test normal physics
    assert.equal(reg._testToggleOpMode(false), false, 'Owned OP Mode must toggle OFF for free');
    assert.equal(reg.getDebugState().titanMech.maxHp, 150000, 'Turning OP Mode OFF must restore normal 150,000 HP');
    assert.equal(reg.getDebugState().mechEyeStyle, 'original_visor', 'Mech eyes must return to crimson visor when OP Mode is OFF');
    // 📱👑 OP bought on one phone must NOT need re-buying on another phone (same account syncs ownership)!
    reg._testResetOpOwned();
    sandbox.localStorage.setItem('cube_cubecraft_op_owned', '1'); // as if account sync applied it on a new phone
    sandbox.localStorage.setItem('cube_arcade_coins', '0');
    assert.equal(reg._testToggleOpMode(true), true, 'Account-synced OP ownership must unlock OP with ZERO coins on a new device');
    assert.equal(reg.getDebugState().opOwned, true, 'opOwned must restore from the synced account key');
    assert.equal(sandbox.localStorage.getItem('cube_arcade_coins'), '0', 'Synced OP ownership must NEVER charge coins twice');
    assert.equal(reg._testToggleOpMode(false), false, 'Synced OP Mode must toggle OFF cleanly for free');
    // Mob Spawn Eggs work reliably even via held-click & NEVER despawn on surface/daytime!
    const preMobCreepers = reg.getDebugState().zombies.filter(z => z.type === 'creeper').length;
    assert.equal(reg._testClickHeldSpawnEgg('egg_creeper'), true, 'Clicking while holding Creeper Spawn Egg must spawn a Creeper immediately');
    assert.ok(reg.getDebugState().zombies.filter(z => z.type === 'creeper').length > preMobCreepers, 'Creeper count must increase after using Creeper Spawn Egg');
    // Spawn-Egg Warden on the surface (y > 40) must NOT be deleted by syncAncientCityWarden!
    reg._testMove(10.5, 75.0, 10.5, 0, 0);
    reg._testSetGodMode(false); // Pause Mech auto-guard while testing Spawn Egg Warden survival on surface
    assert.equal(reg._testClickHeldSpawnEgg('egg_warden'), true, 'Clicking while holding Warden Spawn Egg on surface must spawn a Warden');
    for (let s = 0; s < 10; s++) reg._testStep(0.05);
    assert.ok(reg.getDebugState().wardenCount >= 1, 'Egg-spawned Warden on surface MUST NOT be despawned by Ancient City check');
    reg._testKillHostileType('warden');
    reg._testSetGodMode(true);
    // 🌈 SUPER-RARE RAINBOW GOD ORE (ONLY 10 IN ONE WORLD) + WILD MECH + BREEDING -> GROWING BABY MECH -> ALL 3 FOLLOW & PROTECT!
    const famSt0 = reg.getDebugState();
    assert.equal(famSt0.godOreTotal, 10, `There must be strictly 10 Rainbow God Ore blocks in one world (got ${famSt0.godOreTotal})`);
    assert.equal(famSt0.godOreRemaining, 10, 'All 10 Rainbow God Ore blocks must be unmined initially');
    assert.ok(famSt0.titanMech && famSt0.titanMech.role === 'follower', 'Primary Titan Mech must be a follower');
    assert.ok(famSt0.wildMech && famSt0.wildMech.role === 'wild', 'A second Wild Titan Mech must spawn in a random distant spot');
    assert.equal(famSt0.mechsFollowingCount, 1, 'Only 1 Mech must follow the player before breeding (Wild Mech does NOT follow!)');
    assert.equal(famSt0.rideableMechCount, 1, 'Only 1 Mech must be rideable before breeding (Wild Mech must be bred first)');
    assert.equal(reg._testClickMechPart('ride_hatch', 'wild'), false, 'Unbred Wild Mech must NOT be rideable before breeding');
    const wildDist0 = Math.hypot(famSt0.wildMech.x - famSt0.player.x, famSt0.wildMech.z - famSt0.player.z);
    const folDist0 = Math.hypot(famSt0.titanMech.x - famSt0.player.x, famSt0.titanMech.z - famSt0.player.z);
    assert.ok(folDist0 <= 40, `Follower Mech #1 must spawn right next to player <= 40 blocks (got ${folDist0.toFixed(1)})`);
    assert.ok(wildDist0 >= 120, `Wild 2nd Titan Mech must spawn FAR away >= 120 blocks — NEVER right next to player (got ${wildDist0.toFixed(1)})`);
    assert.ok(famSt0.wildMechTrailCount >= 8, `Wild 2nd Mech must leave a giant footprint trail >= 8 footprints (got ${famSt0.wildMechTrailCount})`);
    for (let s = 0; s < 20; s++) reg._testStep(0.1); // let nearby trail chunks finish loading/stamping (terrain-dependent)
    assert.ok(reg.getDebugState().wildMechTrailStampedCount >= 3, `First footprints of Wild Mech trail must be carved near player right away (got ${reg.getDebugState().wildMechTrailStampedCount})`);
    // 🦖⚡ GOD MODE GODZILLAS: 10× stronger (1,500,000 HP!) + Missile-power (100,000x TNT, 5,000,000 DMG) Atomic Mouth Laser!
    assert.ok(famSt0.godzillaCount >= 2, `God Mode must spawn at least 2 Godzillas (got ${famSt0.godzillaCount})`);
    assert.equal(famSt0.godzillas[0].maxHp, 1500000, 'Godzilla must have 10× stronger 1,500,000 HP in God Mode');
    reg._testToggleOpMode(true);
    assert.equal(reg.getDebugState().godzillas[0].maxHp, 1500000 * 1e18, 'OP Mode must scale existing Godzilla HP to 1.5e24');
    reg._testToggleOpMode(false);
    assert.equal(reg.getDebugState().godzillas[0].maxHp, 1500000, 'Turning OP Mode OFF must restore Godzilla HP to 1,500,000');
    assert.ok(famSt0.godzillas[0].height >= 65, `Godzilla must be towering Kaiju height >= 65 blocks (got ${famSt0.godzillas[0].height})`);
    const gzBlasted = reg._testFireGodzillaLaser(true);
    const gzAfter = reg.getDebugState();
    assert.ok(gzBlasted > 1000, `Godzilla Atomic Mouth Laser must carve a massive 100,000x TNT crater (> 1,000 blocks, got ${gzBlasted})`);
    assert.equal(gzAfter.lastGodzillaLaserTnt, 100000, 'Godzilla Mouth Laser must have exact same 100,000x TNT power as Mech Missile');
    assert.equal(gzAfter.lastGodzillaLaserDmg, 5000000, 'Godzilla Mouth Laser must deal exact same 5,000,000 DMG as Mech Missile');
    assert.ok(gzAfter.godzillaLaserCount >= 1, 'godzillaLaserCount must increment when Godzilla fires its mouth laser');
    assert.ok(Core.ITEMS.egg_godzilla && Core.ITEMS.egg_godzilla.godOnly === true, 'Godzilla Spawn Egg must exist and be godOnly');
    assert.ok(Core.ITEMS.egg_kraken && Core.ITEMS.egg_kraken.spawnMob === 'kraken', 'Kraken Spawn Egg must exist');
    const wildStartX = famSt0.wildMech.x, wildStartZ = famSt0.wildMech.z;
    reg._testMove(famSt0.player.x + 60, 74, famSt0.player.z, 0, 0);
    for (let s = 0; s < 20; s++) reg._testStep(0.1);
    const wildAfterMove = reg.getDebugState().wildMech;
    assert.ok(Math.hypot(wildAfterMove.x - wildStartX, wildAfterMove.z - wildStartZ) < 6, 'Wild Titan Mech must NOT follow the player before breeding');
    // Mine 2 of the 10 Rainbow God Ores!
    assert.equal(reg._testMineGodOre(0), true, 'Mining Rainbow God Ore #1 must succeed');
    assert.equal(reg._testMineGodOre(1), true, 'Mining Rainbow God Ore #2 must succeed');
    assert.equal(reg._testMineGodOre(0), false, 'Already-mined Rainbow God Ore spot must never respawn');
    const oreSt = reg.getDebugState();
    assert.equal(oreSt.godOreRemaining, 8, `Mining 2 of 10 God Ores must leave strictly 8 remaining (got ${oreSt.godOreRemaining})`);
    assert.ok((oreSt.inv.god_ore || 0) >= 2, 'Mining 2 Rainbow God Ores must grant 2 god_ore items');
    // Holding Rainbow God Ore CANNOT mine blocks OR hit mobs — ONLY breeds Mechs!
    const noMineX = Math.floor(reg.getDebugState().player.x) + 2, noMineY = Math.floor(reg.getDebugState().player.y) + 1, noMineZ = Math.floor(reg.getDebugState().player.z);
    reg._testSetBlock(noMineX, noMineY, noMineZ, 3); // Stone block directly in front
    reg._testMove(noMineX - 2, noMineY - 1, noMineZ, -Math.PI / 2, 0);
    // Equip god_ore and verify mining & hitting mobs are strictly blocked!
    reg._testGiveAndSelect('god_ore', 2);
    CC.setMineHold(true);
    for (let s = 0; s < 25; s++) reg._testStep(0.05);
    CC.setMineHold(false);
    CC.mine();
    assert.equal(reg._testGetBlock(noMineX, noMineY, noMineZ), 3, 'Holding Rainbow God Ore MUST NOT mine blocks!');
    assert.equal(reg.getDebugState().miningProgress, 0, 'Holding Rainbow God Ore must keep miningProgress at 0');
    // Also prove holding Rainbow God Ore CANNOT hit/damage mobs!
    assert.equal(reg._testUseSpawnEgg('egg_pig'), true, 'Pig Spawn Egg must spawn a Pig right in front of player');
    reg._testGiveAndSelect('god_ore', 2);
    const pigBefore = reg.getDebugState().animals[reg.getDebugState().animals.length - 1];
    CC.mine();
    const pigAfter = reg.getDebugState().animals[reg.getDebugState().animals.length - 1];
    assert.equal(pigAfter.hp, pigBefore.hp, 'Holding Rainbow God Ore MUST NOT hit or damage mobs!');
    assert.equal(pigAfter.hurt, 0, 'Holding Rainbow God Ore MUST NOT hurt mobs!');
    // Touch FIRST Mech with Rainbow God Ore -> Touch SECOND Mech with Rainbow God Ore -> AUTOMATICALLY BREEDS!
    reg._testResetMechLove(); // clear any love auto-touch triggered incidentally during earlier movement checks
    assert.equal(reg._testTouchMechWithGodOre('follower'), true, 'Touching FIRST Mech while holding God Ore must activate Love Mode');
    assert.ok(reg.getDebugState().titanMech.inLove > 0, 'First Mech must enter Love Mode immediately on touch with God Ore');
    assert.equal(reg._testTouchMechWithGodOre('wild'), true, 'Touching SECOND Mech while holding God Ore must immediately breed both Mechs!');
    const bredSt = reg.getDebugState();
    assert.equal(bredSt.mechBreedCount, 1, 'mechBreedCount must increment to 1 after breeding');
    assert.equal(bredSt.wildMech.role, 'mate', 'Wild Mech must convert to bonded mate after breeding');
    assert.ok(bredSt.babyMech && bredSt.babyMech.role === 'baby', 'A Baby Little Mech must be born after breeding');
    assert.ok(bredSt.babyMech.effHeight < 25, `Newborn Baby Mech must start small (< 25 blocks, got ${bredSt.babyMech.effHeight})`);
    assert.equal(bredSt.babyMech.growDuration, 600, 'Baby Mech must take 10 REAL minutes (600s) to grow up');
    assert.equal(bredSt.babyGrowSeconds, 600, 'Debug must expose babyGrowSeconds=600 (10 real minutes)');
    assert.ok(bredSt.mechBreedReadyInSec > 86000, `After breeding a Baby Mech, next Mech baby must wait ~1 real day (got ${bredSt.mechBreedReadyInSec}s)`);
    assert.equal(bredSt.mechsFollowingCount, 3, 'ALL 3 Mechs (Follower + Former Wild + Baby) must now follow & protect you!');
    assert.equal(bredSt.rideableMechCount, 3, 'After breeding, ALL 3 Mechs must be rideable!');
    // You can go inside ALL THREE Mechs right after breeding (Follower, Partner/Mate, AND Baby Mech!)
    assert.equal(reg._testClickMechPart('ride_hatch', 'mate'), true, 'Clicking Partner (formerly Wild) Mech hatch must board Partner Mech');
    assert.equal(reg.getDebugState().ridingMech, true, 'ridingMech must be true while inside Partner Mech');
    assert.equal(reg.getDebugState().riddenMechRole, 'mate', 'riddenMechRole must be mate while piloting Partner Mech');
    const mateStartX = reg.getDebugState().wildMech.x;
    CC.setMoveDir(1, 0);
    for (let s = 0; s < 10; s++) reg._testStep(0.05);
    CC.setMoveDir(0, 0);
    assert.ok(Math.hypot(reg.getDebugState().wildMech.x - mateStartX, reg.getDebugState().wildMech.z - bredSt.wildMech.z) > 3, 'Driving Partner Mech must move Partner Mech cleanly');
    assert.equal(reg._testToggleMechFly(true), true, 'Partner Mech must fly when toggled from cockpit');
    assert.equal(reg.getDebugState().wildMech.flying, true, 'wildMech.flying must be true');
    assert.equal(reg._testToggleMechFly(false), false, 'Partner Mech must land cleanly');
    // Go inside the newborn Baby Little Mech too (camera height scales to Baby Mech scale!)
    assert.equal(reg._testClickMechPart('ride_hatch', 'baby'), true, 'Clicking Baby Mech hatch must board Baby Mech');
    const babyRideSt = reg.getDebugState();
    assert.equal(babyRideSt.ridingMech, true, 'ridingMech must be true while inside Baby Mech');
    assert.equal(babyRideSt.riddenMechRole, 'baby', 'riddenMechRole must be baby while piloting Baby Mech');
    assert.ok(babyRideSt.player.y < babyRideSt.babyMech.y + 38, `Newborn Baby Mech cockpit camera must scale to Baby height (player.y=${babyRideSt.player.y}, baby.y=${babyRideSt.babyMech.y})`);
    assert.equal(reg._testToggleMechFly(true), true, 'Baby Mech must fly when toggled from cockpit');
    assert.equal(reg.getDebugState().babyMech.flying, true, 'babyMech.flying must be true');
    assert.equal(reg._testToggleMechFly(false), false, 'Baby Mech must land cleanly');
    // Switch Mech cycles smoothly through ALL 3 Mechs: baby -> follower -> mate -> baby!
    assert.equal(reg._testSwitchRideMech(), true, 'Switch Mech must jump from Baby to Follower Mech');
    assert.equal(reg.getDebugState().riddenMechRole, 'follower', 'Switch Mech 1 must land in follower');
    assert.equal(reg._testSwitchRideMech(), true, 'Switch Mech must jump from Follower to Partner Mech');
    assert.equal(reg.getDebugState().riddenMechRole, 'mate', 'Switch Mech 2 must land in mate');
    assert.equal(reg._testSwitchRideMech(), true, 'Switch Mech must jump from Partner to Baby Mech');
    assert.equal(reg.getDebugState().riddenMechRole, 'baby', 'Switch Mech 3 must land in baby');
    assert.equal(reg._testToggleRideMech(false), false, 'Exiting Baby Mech cockpit must succeed cleanly');
    assert.equal(reg.getDebugState().riddenMechRole, null, 'riddenMechRole must be null after exiting');
    // Baby Little Mech grows up over time to full 70+ block 1500 HP Titan Mech, and all 3 follow player!
    const preGrowH = bredSt.babyMech.effHeight;
    assert.equal(reg.getDebugState().babyMech.grown, false, 'Baby Mech must NOT be grown after only seconds (needs 10 real minutes)');
    assert.equal(reg._testAgeBabyMech(601), true, 'Aging the Baby Mech by 601 real seconds must finish its 10-minute growth');
    for (let s = 0; s < 20; s++) reg._testStep(0.1);
    const grownSt = reg.getDebugState();
    assert.equal(grownSt.babyMech.grown, true, 'Baby Little Mech must grow up over time into a full Titan Mech');
    assert.ok(grownSt.babyMech.effHeight >= 70 && grownSt.babyMech.effHeight > preGrowH * 3, `Grown Baby Mech must reach full 70+ block height (got ${grownSt.babyMech.effHeight})`);
    assert.equal(grownSt.babyMech.maxHp, 150000, 'Fully grown Baby Mech must reach full 150,000 maxHp');
    // Move VERY far away (+190 blocks!) and prove ALL 3 Mechs follow right beside you!
    const targetFollowX = grownSt.player.x + 190, targetFollowZ = grownSt.player.z + 190;
    reg._testMove(targetFollowX, 74, targetFollowZ, 0, 0);
    for (let s = 0; s < 60; s++) reg._testStep(0.1);
    const folSt = reg.getDebugState();
    assert.ok(Math.hypot(folSt.titanMech.x - targetFollowX, folSt.titanMech.z - targetFollowZ) < 48, 'Follower Mech must follow player across long distances');
    assert.ok(Math.hypot(folSt.wildMech.x - targetFollowX, folSt.wildMech.z - targetFollowZ) < 48, 'Bonded Partner (formerly Wild) Mech must follow player across long distances');
    assert.ok(Math.hypot(folSt.babyMech.x - targetFollowX, folSt.babyMech.z - targetFollowZ) < 48, 'Grown Baby Mech must follow player across long distances');
    // Also prove while riding Mech #2 (Partner), Mech #1 (Follower) and Mech #3 (Baby) follow along with you!
    assert.equal(reg._testToggleRideMech(true, 'mate'), true, 'Must board Partner Mech directly');
    const rideFollowStartX = reg.getDebugState().wildMech.x;
    CC.setMoveDir(1, 0);
    for (let s = 0; s < 60; s++) reg._testStep(0.1);
    CC.setMoveDir(0, 0);
    const rideFolSt = reg.getDebugState();
    assert.ok(Math.hypot(rideFolSt.titanMech.x - rideFolSt.wildMech.x, rideFolSt.titanMech.z - rideFolSt.wildMech.z) < 60, 'Follower Mech must follow while you ride Partner Mech');
    assert.ok(Math.hypot(rideFolSt.babyMech.x - rideFolSt.wildMech.x, rideFolSt.babyMech.z - rideFolSt.wildMech.z) < 60, 'Baby Mech must follow while you ride Partner Mech');
    assert.equal(reg._testToggleRideMech(false), false, 'Must exit Partner Mech cleanly');
    // 🪑 SIT BUTTON: all friendly Mechs sit & stay (no following); stand up and they follow again!
    {
        const sitStart = reg.getDebugState();
        const sitPos = { titan: { x: sitStart.titanMech.x, z: sitStart.titanMech.z }, wild: { x: sitStart.wildMech.x, z: sitStart.wildMech.z }, baby: { x: sitStart.babyMech.x, z: sitStart.babyMech.z } };
        assert.equal(reg._testToggleMechSit(true), true, 'Sit button must sit all friendly Titan Mechs');
        assert.equal(reg.getDebugState().sittingMechCount, 3, 'All 3 friendly Mechs must be sitting');
        assert.equal(reg.getDebugState().mechsSitting, true, 'mechsSitting debug must be true while sitting');
        reg._testMove(sitStart.player.x + 190, 74, sitStart.player.z + 190, 0, 0);
        for (let s = 0; s < 40; s++) reg._testStep(0.1);
        const sitSt = reg.getDebugState();
        assert.ok(Math.hypot(sitSt.titanMech.x - sitPos.titan.x, sitSt.titanMech.z - sitPos.titan.z) < 3, 'Sitting Follower Mech must STAY put and NOT follow');
        assert.ok(Math.hypot(sitSt.wildMech.x - sitPos.wild.x, sitSt.wildMech.z - sitPos.wild.z) < 3, 'Sitting Partner Mech must STAY put and NOT follow');
        assert.ok(Math.hypot(sitSt.babyMech.x - sitPos.baby.x, sitSt.babyMech.z - sitPos.baby.z) < 3, 'Sitting Baby Mech must STAY put and NOT follow');
        assert.equal(reg._testToggleMechSit(false), false, 'Pressing Sit again must stand all Mechs up');
        for (let s = 0; s < 60; s++) reg._testStep(0.1);
        const standSt = reg.getDebugState();
        assert.ok(Math.hypot(standSt.titanMech.x - standSt.player.x, standSt.titanMech.z - standSt.player.z) < 55, 'Stood-up Follower Mech must follow the player again');
    }
    // 🌾🐮 WHEAT BREEDING (Minecraft cow style): tap-feed two adult Cows with Wheat = zero-hit baby, 1-day cooldown!
    {
        reg._testResetAnimalBreedCooldown();
        assert.equal(reg._testUseSpawnEgg('egg_cow'), true, 'Cow Spawn Egg must spawn a Cow for wheat breeding');
        assert.equal(reg._testUseSpawnEgg('egg_cow'), true, 'Second Cow Spawn Egg must spawn a second Cow');
        const cowsBefore = reg.getDebugState().animals.filter(a => a.type === 'cow' && !a.isBaby);
        assert.ok(cowsBefore.length >= 2, `Wheat breeding needs at least 2 adult cows (got ${cowsBefore.length})`);
        const cowHpsBefore = cowsBefore.map(a => a.hp).sort((a, b) => a - b).join(',');
        assert.equal(reg._testFeedWheatByAim('cow', 0), true, 'Tapping a Cow with Wheat must FEED it (handled, no hit)');
        const cowsAfter1 = reg.getDebugState().animals.filter(a => a.type === 'cow' && !a.isBaby);
        assert.equal(cowsAfter1.map(a => a.hp).sort((a, b) => a - b).join(','), cowHpsBefore, 'Feeding Wheat to a Cow must deal ZERO damage to every Cow');
        assert.ok(cowsAfter1.every(a => a.hurt === 0), 'Feeding Wheat to a Cow must never hurt-mark it');
        assert.ok(cowsAfter1.some(a => a.inLove > 0) || reg.getDebugState().animalBreedCount >= 1, 'Fed Cow must enter Love Mode with hearts (or breed instantly)');
        assert.equal(reg._testFeedWheatPair('cow'), true, 'Feeding Wheat to a close Cow pair must breed them');
        for (let s = 0; s < 160; s++) reg._testStep(0.1); // in-love cows seek each other & breed when they meet!
        const breedSt2 = reg.getDebugState();
        assert.equal(breedSt2.animalBreedCount, 1, 'Two Wheat-fed Cows must breed exactly one baby');
        assert.ok(breedSt2.babyAnimalCount >= 1, 'A baby animal must be born from wheat breeding');
        const babyCow = breedSt2.animals.find(a => a.type === 'cow' && a.isBaby);
        assert.ok(babyCow && babyCow.growth < 0.1 && babyCow.scale < 1, `Newborn baby Cow must start tiny & young (got ${JSON.stringify(babyCow)})`);
        assert.ok(breedSt2.animalBreedReadyInSec > 86000, `Next animal baby must wait ~1 REAL day (got ${breedSt2.animalBreedReadyInSec}s)`);
        assert.equal(reg._testFeedWheatToMob('cow'), true, 'Breeding during the 1-day cooldown must be refused gently (handled)');
        assert.equal(reg.getDebugState().animalBreedCount, 1, 'Cooldown must block a second baby within the same real day');
        assert.ok(reg._testAgeBabyAnimals(601) >= 1, 'Aging baby animals by 601s must apply to the newborn');
        for (let s = 0; s < 10; s++) reg._testStep(0.1);
        assert.ok(!reg.getDebugState().animals.some(a => a.type === 'cow' && a.isBaby), 'Baby Cow must grow up after 10 REAL minutes');
    }
    // 🌈⚔️ RAINBOW SWORD in the ONE buried chest: dig it up, kill a Mech in exactly 10 hits!
    {
        const chestPos = reg._testGetRainbowChestPos();
        assert.ok(chestPos && chestPos.y >= 12 && chestPos.y <= 28 && !chestPos.opened, `Rainbow chest must be buried underground y12..28 (got ${JSON.stringify(chestPos)})`);
        reg._testRegenArea(chestPos.x, chestPos.z, 12); // restore chest chunk if earlier 100,000x TNT nuke crater overlapped it
        assert.equal(reg._testOpenRainbowChest(), true, 'Opening the buried chest must grant the Rainbow Sword');
        assert.ok((reg.getDebugState().inv.rainbow_sword || 0) >= 1, 'Player must receive exactly the Rainbow Sword from the chest');
        assert.equal(reg._testOpenRainbowChest(), false, 'The Rainbow Sword chest must open ONLY once (only one sword ever)');
        reg._testGiveAndSelect('rainbow_sword', 1);
        assert.equal(reg._testHealMechs(), true, 'Test must top up Mech HP disturbed by ambient mobs during earlier steps');
        assert.equal(reg.getDebugState().titanMech.hp, 150000, 'Titan Mech must be at full 150,000 HP for the 10-hit sword test');
        for (let hitN = 1; hitN <= 9; hitN++) {
            assert.equal(reg._testHitMechWithHeldTool('follower'), true, `Rainbow Sword hit #${hitN} must land`);
            assert.ok(reg.getDebugState().titanMech, `Titan Mech must SURVIVE Rainbow Sword hit #${hitN}/10`);
        }
        assert.equal(reg.getDebugState().titanMech.hp, 15000, 'After 9 Rainbow Sword hits the Mech must have exactly 15,000 HP left');
        assert.equal(reg._testHitMechWithHeldTool('follower'), true, 'Rainbow Sword hit #10 must land');
        assert.equal(reg.getDebugState().titanMech, null, 'Titan Mech must DIE on exactly Rainbow Sword hit #10');
        assert.equal(reg._testUseSpawnEgg('egg_titan_mech'), true, 'Titan Mech Spawn Egg must summon a fresh Mech after sword test');
    }
    // 🛏️ Beds are TWO blocks long: placing a bed creates head (27) + foot (165)
    {
        const bedHead = reg._testPlaceBedPair();
        assert.ok(bedHead, 'bed pair placement helper must succeed');
        assert.equal(reg._testGetBlock(bedHead.x, bedHead.y, bedHead.z), 27, 'bed head block (27) must be placed');
        assert.equal(reg._testGetBlock(bedHead.x + 1, bedHead.y, bedHead.z), 165, 'bed foot block (165) must extend the bed to two blocks long');
    }
    // 🌈🤖 10 GOD ORE IN A LINE on the ground spawns a Mech (and consumes the line)!
    {
        const stLine = reg.getDebugState();
        const gx = Math.floor(stLine.player.x) + 30, gz = Math.floor(stLine.player.z), gy = Math.floor(stLine.player.y) + 2;
        for (let i = 0; i < 10; i++) {
            reg._testSetBlock(gx + i, gy - 1, gz, 3);
            reg._testSetBlock(gx + i, gy, gz, 0);
            reg._testSetBlock(gx + i, gy + 1, gz, 0);
            reg._testSetBlock(gx + i, gy, gz, 163);
        }
        assert.equal(reg._testCheckGodOreLine(gx, gy, gz), true, 'Ten God Ore blocks in a straight line must trigger the Mech spawn');
        const lineSt = reg.getDebugState();
        assert.equal(lineSt.godOreLineSpawnCount, 1, 'God Ore line ritual must count exactly one Mech spawned');
        assert.ok(lineSt.summonedMech && lineSt.summonedMech.role === 'summoned', 'A new Titan Mech must spawn from the 10-God-Ore line');
        assert.equal(reg._testGetBlock(gx, gy, gz), 0, 'The God Ore line blocks must be consumed by the ritual');
    }
    // 🌈 Placing ONE God Ore block summons the Ultra Titan Mech right on that spot (preserving live Mech HP if already active)!
    {
        const stSingle = reg.getDebugState();
        const hpPreSummon = stSingle.titanMech ? stSingle.titanMech.hp : 150000;
        const sx = Math.floor(stSingle.player.x) - 30, sz = Math.floor(stSingle.player.z), sy = Math.floor(stSingle.player.y) + 2;
        reg._testSetBlock(sx, sy - 1, sz, 3);
        reg._testSetBlock(sx, sy + 1, sz, 0);
        reg._testSetBlock(sx, sy, sz, 163);
        assert.equal(reg._testCheckGodOreLine(sx, sy, sz), true, 'Placing one God Ore block must summon a Titan Mech');
        const singleSt = reg.getDebugState();
        assert.equal(singleSt.godOreLineSpawnCount, 2, 'Single God Ore summon must count exactly one more Mech');
        assert.ok(singleSt.titanMech, 'A placed God Ore must summon the main Ultra Titan Mech');
        assert.equal(singleSt.titanMech.role, 'follower', 'The summoned Mech must be the main Ultra Titan Mech');
        assert.equal(singleSt.titanMech.hp, hpPreSummon, 'Placing another God Ore while Mech is alive must reposition it without wiping its HP');
        assert.equal(singleSt.godMode, true, 'Placing God Ore must enable God Mode so the Mech can live');
        assert.ok(Math.abs(singleSt.titanMech.x - (sx + 0.5)) < 2.5 && Math.abs(singleSt.titanMech.z - (sz + 0.5)) < 2.5, 'The Titan Mech must appear at the placed God Ore');
        assert.equal(reg._testGetBlock(sx, sy, sz), 163, 'The placed God Ore block stays as a glowing summon pad');
    }
    // 🚀 Verify CubeCraft GPU engine configuration (preserveDrawingBuffer: false, desynchronized: false anti-blink, frustum culling, GPU telemetry)
    {
        const gpuSt = reg.getDebugState();
        assert.equal(gpuSt.preserveDrawingBuffer, false, 'CubeCraft WebGL must use preserveDrawingBuffer: false for zero-copy GPU swapchain flip');
        assert.equal(gpuSt.desynchronized, false, 'CubeCraft WebGL must use desynchronized: false so Windows Intel Arc / Optimus laptops never blink under stacked HUD overlays');
        assert.equal(gpuSt.frustumCulling, true, 'CubeCraft must enable 6-plane View-Projection chunk frustum culling');
        assert.ok(typeof gpuSt.gpuBackend === 'string' && typeof gpuSt.vaoEnabled === 'boolean', 'CubeCraft debug state must expose gpuBackend and vaoEnabled telemetry');
    }
    // 🏘️ VILLAGES & VILLAGERS: seeded villages with houses/paths, villagers wander & trade!
    {
        const vilSt0 = reg.getDebugState();
        assert.ok(vilSt0.villages.length >= 2, `Overworld must generate at least 2 villages (got ${vilSt0.villages.length})`);
        const v0 = vilSt0.villages[0];
        // Earlier Mech stomps / bedrock nuke tests may have carved the spawn-area village:
        // regenerate the village chunk so this assert checks pure world generation!
        reg._testRegenArea(v0.x, v0.z, 30);
        reg._testMove(v0.x + 0.5, v0.y + 1, v0.z + 0.5, 0, 0);
        assert.equal(reg._testGetBlock(v0.x, v0.y, v0.z), 69, 'Village center must be a gravel path block');
        assert.equal(reg._testGetBlock(v0.x - 8, v0.y + 1, v0.z - 7), 6, 'Village house A corner wall must be Oak Planks');
        for (let s = 0; s < 40; s++) reg._testStep(0.1);
        assert.ok(reg.getDebugState().villagerCount >= 2, `Visiting a village must spawn its Villagers (got ${reg.getDebugState().villagerCount})`);
        assert.ok(reg._testSyncVillagers() >= 2, 'syncVillagers must keep village Villagers present');
    }
    // 👻🏰 HAUNTED MODE: ghosts + towering Haunted Castles spawn ONLY when Haunted Mode is ON (0 castles in Normal/God mode!); 🐔🧟 CHICKEN JOCKEY!
    {
        assert.equal(reg.getDebugState().hauntedCastleCount, 0, 'Normal/God mode must have 0 Haunted Castles before Haunted Mode is explicitly enabled');
        const preHauntPlayer = reg.getDebugState().player;
        reg._testSetScary('hard');
        assert.equal(reg._testToggleHaunted(true), true, 'Haunted Mode must turn ON');
        assert.ok(reg._testSyncHauntedGhosts() >= 3, 'Haunted Mode must spawn at least 3 scary Ghosts');
        const hSt = reg.getDebugState();
        assert.ok(hSt.ghostCount >= 3, 'Ghosts must be live hostile mobs in Haunted Mode');
        assert.equal(hSt.hauntedCastleCount, 11, `Haunted Mode must spawn exactly 11 Haunted Castles (got ${hSt.hauntedCastleCount})`);
        const hc0 = hSt.hauntedCastles[0];
        assert.ok(hc0.size >= 61, `Haunted Castle must be massive >= 61x61 (got ${hc0.size})`);
        assert.ok(Math.hypot(hc0.x - preHauntPlayer.x, hc0.z - preHauntPlayer.z) < 75, `Castle #0 must spawn right next to you (castle ${hc0.x},${hc0.z} vs player ${preHauntPlayer.x},${preHauntPlayer.z})`);
        assert.ok(hSt.hauntedCastles.every(hc => hc.size >= 61), 'Every Haunted Castle must be >= 61x61');
        // 🏰 Castles must sit SUPER far apart (not clustered near spawn)
        let minCastleGap = Infinity;
        for (let ci2 = 0; ci2 < hSt.hauntedCastles.length; ci2++) for (let cj2 = ci2 + 1; cj2 < hSt.hauntedCastles.length; cj2++) {
            const ga = hSt.hauntedCastles[ci2], gb = hSt.hauntedCastles[cj2];
            minCastleGap = Math.min(minCastleGap, Math.hypot(ga.x - gb.x, ga.z - gb.z));
        }
        assert.ok(minCastleGap >= 300, `Haunted Castles must sit super far apart (closest pair only ${minCastleGap.toFixed(0)} blocks)`);
        assert.equal(hSt.horrorAnimalCount, 1, `Exactly ONE farm animal must start infected in Haunted Mode (got ${hSt.horrorAnimalCount})`);
        assert.equal(reg._testSeedHorror(), 0, 'setHorrorAnimals must NEVER seed a second horror animal while one already exists');
        assert.equal(reg.getDebugState().horrorAnimalCount, 1, 'Horror animal count must stay exactly 1 after a re-seed attempt');
        assert.ok(hc0.topY >= Core.CLOUD_Y, `Haunted Castle spire must touch/pierce the clouds >= ${Core.CLOUD_Y} (got ${hc0.topY})`);
        assert.equal(hc0.topY, Core.CH - 2, 'Haunted Castle spire must reach the very top of the world');
        assert.ok(Core.CH > Core.CLOUD_Y, `World height CH (${Core.CH}) must exceed CLOUD_Y (${Core.CLOUD_Y})`);
        assert.equal(reg._testGetBlock(hc0.x, hc0.topY, hc0.z - 1), 126, 'Haunted Castle cloud-piercing spire beacon must be placed at topY');
        assert.equal(reg._testGetBlock(hc0.x, hc0.y, hc0.z), 43, 'Haunted Castle center floor must have haunted purple carpet');
        assert.equal(reg._testGetBlock(hc0.x, hc0.y + 1, hc0.z - 3), 16, 'Haunted Castle throne room must contain the Obsidian Haunted Throne');
        assert.equal(reg._testGetBlock(hc0.x, hc0.y + 2, hc0.z - 3), 118, 'Bloody throne seat must be dark crimson');
        assert.equal(reg._testGetBlock(hc0.x, hc0.y + 1, hc0.z - 2), 118, 'Throne dais front edge must be blood-stained crimson');
        assert.equal(reg._testGetBlock(hc0.x, hc0.y + 8, hc0.z - 4), 33, 'Throne backrest must be crowned with a white skull');
        assert.equal(reg._testGetBlock(hc0.x, hc0.y + 8, hc0.z - 3), 48, 'Throne crown skull must have black eye blocks');
        assert.equal(reg._testGetBlock(hc0.x + 1, hc0.y + 4, hc0.z - 3), 33, 'Throne armrest must hold a skull');
        assert.equal(reg._testGetBlock(hc0.x + 1, hc0.y + 4, hc0.z - 2), 48, 'Armrest skull must have a black eye block');
        assert.equal(reg._testGetBlock(hc0.x, hc0.y + 1, hc0.z), 147, 'Haunted Castle interior must have an Enchanting Altar');
        assert.ok(hc0.basementY <= hc0.y - 12, `Haunted Castle must have a deep basement <= cy-12 (got ${hc0.basementY} vs ${hc0.y})`);
        assert.equal(reg._testGetBlock(hc0.x + 1, hc0.y - 8, hc0.z + 1), 0, 'Haunted Castle basement must be carved hollow air');
        assert.notEqual(reg._testGetBlock(hc0.x, hc0.basementY, hc0.z), 0, 'Haunted Castle basement must have a solid floor');
        assert.equal(reg._testGetBlock(hc0.x + 7, hc0.y, hc0.z + 4), 0, 'Haunted Castle must have an open stairwell walking down to the basement');
        assert.notEqual(reg._testGetBlock(hc0.x + 22, hc0.y + 3, hc0.z + 22), 0, 'Haunted Castle corner towers must be THICK 9x9 (solid wall at R-8=22 from center!)');
        assert.notEqual(reg._testGetBlock(hc0.x + 10, hc0.y + 40, hc0.z), 0, 'Haunted Castle CENTRAL bell-tower must be THICK 21-wide (solid wall at ax=10, dy=40!)');
        assert.equal(reg._testGetBlock(hc0.x + 16, hc0.y + 4, hc0.z + 36), 29, 'Gate skulls must hide TREASURE CHESTS inside (right skull vault chest at dx+1,dy-3,dz+2)!');
        assert.ok(Core.BLOCKS[113] && Core.BLOCKS[113].name === 'Block of Netherite', 'Block of Netherite (113) must exist for skull treasure');
        assert.deepEqual(Object.keys(Core.ITEMS).filter(k => /netherite/i.test(Core.ITEMS[k].name) && !Core.ITEMS[k].armor && !Core.ITEMS[k].toolType), ['b_113'], 'There must be exactly ONE netherite material: the Block of Netherite');
        assert.ok(Core.BLOCKS[191] && Core.BLOCKS[191].name === 'Basalt' && Core.BLOCKS[189] && Core.BLOCKS[190] && Core.BLOCKS[192] && Core.BLOCKS[193], 'Nether biome blocks (Nylium/Basalt/Blackstone/Soul Soil) must exist');
        // 🪜 Stairs to EVERY layer: ground->2nd, 2nd->3rd, 3rd->roof/bell, turret spirals
        assert.equal(reg._testGetBlock(hc0.x - 8, hc0.y + 1, hc0.z + 5), 93, 'Ground->2nd stairwell first step must exist');
        assert.equal(reg._testGetBlock(hc0.x + 7, hc0.y + 13, hc0.z + 5), 93, '2nd->3rd stairwell first step must sit on the 2nd floor');
        assert.equal(reg._testGetBlock(hc0.x + 8, hc0.y + 19, hc0.z - 1), 93, '2nd->3rd stairwell mid step must exist');
        assert.equal(reg._testGetBlock(hc0.x + 7, hc0.y + 24, hc0.z - 6), 93, '2nd->3rd top step must replace the 3rd slab');
        assert.equal(reg._testGetBlock(hc0.x + 7, hc0.y + 24, hc0.z - 5), 0, '2nd->3rd stairwell must carve an emerge hole in the 3rd slab');
        assert.equal(reg._testGetBlock(hc0.x + 2, hc0.y + 25, hc0.z + 2), 93, '3rd->roof stairwell first step must sit on the 3rd floor');
        assert.equal(reg._testGetBlock(hc0.x + 3, hc0.y + 34, hc0.z - 7), 93, '3rd->roof top step must replace the roof slab');
        assert.equal(reg._testGetBlock(hc0.x + 2, hc0.y + 35, hc0.z - 5), 0, 'Bell tower door must be carved at roof level');
        assert.equal(reg._testGetBlock(hc0.x + 25, hc0.y + 2, hc0.z + 27), 0, 'Corner turret ground door must be open');
        assert.equal(reg._testGetBlock(hc0.x + 23, hc0.y + 1, hc0.z + 23), 93, 'Turret spiral stair step 1 must exist (9x9 tower: R-7=23 from center)');
        assert.equal(reg._testGetBlock(hc0.x + 23, hc0.y + 2, hc0.z + 24), 93, 'Turret spiral stair step 2 must exist');
        assert.equal(reg._testGetBlock(hc0.x + 28, hc0.y + 12, hc0.z + 29), 93, 'Turret spiral top step must replace the floor slab at dy12');
        assert.equal(reg._testGetBlock(hc0.x + 29, hc0.y + 13, hc0.z + 29), 93, 'Turret spiral must continue onto the next floor at dy13');
        assert.equal(hSt.horrorBossCount, hSt.hauntedCastleCount, `Each castle must have exactly ONE giant Horror Boss (${hSt.horrorBossCount} bosses for ${hSt.hauntedCastleCount} castles)`);
        const bossCastleIds = new Set(hSt.horrorBosses.map(b => b.castleId));
        for (const hc of hSt.hauntedCastles) {
            assert.ok(bossCastleIds.has(hc.id), `Castle #${hc.id} must have its own Horror Bosses`);
            const castleBosses = hSt.horrorBosses.filter(b => b.castleId === hc.id);
            assert.equal(castleBosses.length, 1, `Castle #${hc.id} must have exactly one giant Horror Boss (got ${castleBosses.length})`);
            assert.equal(castleBosses[0].layerIdx, 1, 'The single castle boss must be the main-hall giant');
        }
        assert.ok(hSt.horrorBosses.every(b => b.height >= 16), 'Castle Horror Bosses must be giant (>= 16 blocks tall)');
        const layerBossMain = hSt.horrorBosses.find(b => b.castleId === hc0.id && b.layerIdx === 1);
        assert.ok(layerBossMain && layerBossMain.maxHp >= 45000, 'The single giant Horror Boss must be far stronger than the old 1500 HP boss');
        assert.ok(Math.abs(layerBossMain.z - (hc0.z - 2.5)) < 1.6 && layerBossMain.y >= hc0.y + 3, `Castle Horror Boss must SIT on the bloody throne (boss at ${layerBossMain.x},${layerBossMain.y},${layerBossMain.z}, throne seat ${hc0.x},${hc0.y + 4},${hc0.z - 2.5})`);
        // 💀 TWO giant skeleton skulls flanking EVERY castle entrance (left + right of the gate) + voxel proof on Castle #0
        assert.equal(hSt.hauntedSkulls.length, 22, `Every castle must have TWO giant skeleton skulls at its gate (got ${hSt.hauntedSkulls.length})`);
        const skL = hSt.hauntedSkulls.find(sk => sk.castleId === hc0.id && sk.side === -1);
        const skR = hSt.hauntedSkulls.find(sk => sk.castleId === hc0.id && sk.side === 1);
        assert.ok(skL && skR && skL.x === hc0.x - 15 && skR.x === hc0.x + 15 && skL.z === hc0.z + hc0.radius + 4 && skR.z === skL.z, `Castle #0 must have skulls left (${skL && skL.x}) and right (${skR && skR.x}) of its entrance`);
        assert.equal(reg._testGetBlock(skL.x - 3, skL.y + 1, skL.z + 5), 48, 'Left skull eye socket must be black wool');
        assert.equal(reg._testGetBlock(skR.x - 3, skR.y + 1, skR.z + 5), 48, 'Right skull eye socket must be black wool');
        assert.equal(reg._testGetBlock(skL.x, skL.y - 4, skL.z + 5), 33, 'Left skull upper front tooth must be white wool');
        // 💀 Realistic skull: eyes and nose are SEPARATED by bone (bridge between eyes, bone row above nose)
        assert.equal(reg._testGetBlock(skL.x, skL.y + 1, skL.z + 5), 33, 'Bone bridge between the eye sockets must be white (eyes not connected)');
        assert.notEqual(reg._testGetBlock(skL.x, skL.y - 1, skL.z + 5), 48, 'Bone between eyes and nose must not be black (nose not connected to eyes)');
        assert.equal(reg._testGetBlock(skL.x, skL.y - 2, skL.z + 5), 48, 'Triangular nose cavity must be black wool');
        assert.equal(reg._testGetBlock(skL.x, skL.y - 5, skL.z + 5), 48, 'Dark mouth line must sit between upper and lower teeth');
        // 🏰 Middle tower MEGA thicker: keep walls at ax13, bell chamber walls at ax10, spire tier at ax6
        assert.notEqual(reg._testGetBlock(hc0.x + 13, hc0.y + 3, hc0.z), 0, 'Middle keep east wall must sit at ax13 (27-wide tower)');
        assert.equal(reg._testGetBlock(hc0.x + 10, hc0.y + 3, hc0.z), 0, 'Old ax10 wall line must now be open interior');
        assert.equal(reg._testGetBlock(hc0.x + 10, hc0.y + 41, hc0.z), 16, 'Bell tower east wall must sit at ax10 (21-wide chamber)');
        assert.equal(reg._testGetBlock(hc0.x + 7, hc0.y + 41, hc0.z), 0, 'Old ax7 bell wall line must now be open bell-chamber interior');
        assert.equal(reg._testGetBlock(hc0.x + 6, hc0.y + (Core.CH - 2 - hc0.y) - 10, hc0.z), 16, 'Spire tier wall must sit at ax6 (13-wide tier)');
        // 🎨 Creative stealth: Horror Boss stalks in Survival, completely ignores the player in Creative
        CC.setMode('survival');
        assert.equal(reg.getDebugState().mode, 'survival', 'Boss stalk test must run in Survival Mode');
        reg._testToggleMechSit(true); // parked Mechs must not shoot the boss mid-test
        reg._testMove(layerBossMain.x + 8, layerBossMain.y + 1, layerBossMain.z + 0.5, 0, 0);
        for (let s = 0; s < 10; s++) reg._testStep(0.1);
        const bossSurv = reg.getDebugState().horrorBosses.find(b => b.castleId === hc0.id && b.layerIdx === 1);
        assert.ok(bossSurv, 'Main-hall Horror Boss must still exist after 1s of Survival steps');
        assert.ok(Math.hypot(bossSurv.x - layerBossMain.x, bossSurv.z - layerBossMain.z) > 1.5, `Horror Boss must stalk the player in Survival (boss ${layerBossMain.x},${layerBossMain.y},${layerBossMain.z} -> ${bossSurv.x},${bossSurv.y},${bossSurv.z} player ${reg.getDebugState().player.x},${reg.getDebugState().player.y},${reg.getDebugState().player.z})`);
        CC.setMode('creative');
        const bossCre0 = reg.getDebugState().horrorBosses.find(b => b.castleId === hc0.id && b.layerIdx === 1);
        assert.ok(bossCre0, 'Main-hall Horror Boss must still exist when Creative begins');
        for (let s = 0; s < 10; s++) reg._testStep(0.1);
        const bossCre1 = reg.getDebugState().horrorBosses.find(b => b.castleId === hc0.id && b.layerIdx === 1);
        assert.ok(bossCre1, 'Main-hall Horror Boss must still exist after Creative steps');
        assert.equal(bossCre1.x, bossCre0.x, 'Horror Boss must NOT notice or move toward the player in Creative Mode');
        assert.equal(bossCre1.z, bossCre0.z, 'Horror Boss must stay perfectly still in Creative Mode');
        reg._testToggleMechSit(false);
        CC.setMode('survival');
        // 🕷️ Horror Spider Mother: one colossal spider boss wandering Haunted Mode
        const spSt = reg.getDebugState();
        assert.equal(spSt.horrorSpiderCount, 1, `Haunted Mode must have exactly one Horror Spider Mother (got ${spSt.horrorSpiderCount})`);
        assert.ok(spSt.horrorSpiders[0].height >= 100 && spSt.horrorSpiders[0].maxHp >= 10000000, `Horror Spider must be truly colossal (>= 100 blocks, >= 10,000,000 HP; got height ${spSt.horrorSpiders[0].height}, maxHp ${spSt.horrorSpiders[0].maxHp})`);
        const spX0 = spSt.horrorSpiders[0].x, spZ0 = spSt.horrorSpiders[0].z;
        for (let s = 0; s < 30; s++) reg._testStep(0.1);
        const spSt2 = reg.getDebugState().horrorSpiders[0];
        assert.ok(Math.hypot(spSt2.x - spX0, spSt2.z - spZ0) > 3, 'Horror Spider must wander around the map');
        assert.ok(spSt2.mouth && Number.isFinite(spSt2.mouth.y), 'The Horror Spider must know where her mouth is');
        // 🕸️ Web shot: spider snares the player, reels them to her mouth, and EATS them
        {
            CC.setMode('survival');
            reg._testToggleMechSit(true);
            const heartsBeforeWeb = reg.getDebugState().hearts;
            assert.equal(reg._testSpiderWebSetup(), true, 'web test setup must place the player before the spider mouth');
            let webbedPlayer = false;
            for (let s = 0; s < 40 && !webbedPlayer; s++) { reg._testStep(0.1); webbedPlayer = reg.getDebugState().horrorSpiders[0].webbed === 'player'; }
            assert.ok(webbedPlayer, 'Horror Spider must shoot a web and snare the player');
            let eaten = false;
            for (let s = 0; s < 250 && !eaten; s++) { reg._testStep(0.1); eaten = reg.getDebugState().horrorSpiders[0].webEatenCount >= 1; }
            assert.ok(eaten, 'webbed player must be reeled into the mouth and eaten');
            const heartsAfterWeb = reg.getDebugState().hearts;
            assert.ok(heartsAfterWeb < heartsBeforeWeb || heartsAfterWeb === reg.getDebugState().maxHearts, `being eaten must hurt the player (hearts ${heartsBeforeWeb} -> ${heartsAfterWeb})`);
            reg._testToggleMechSit(false);
        }
        // ☠️ Horror animals: farm animals become bigger, stronger, scarier — and they attack!
        assert.ok(reg.getDebugState().horrorAnimalCount >= 1, 'Haunted Mode must turn farm animals into horror animals');
        const hAnimals = reg.getDebugState().animals.filter(a => a.horror);
        assert.ok(hAnimals.length >= 1, 'At least one farm animal must be a horror animal in Haunted Mode');
        assert.ok(hAnimals.every(a => a.scale > 1.2) && hAnimals.some(a => a.scale >= 1.8), `Horror animals must be much bigger (got scales ${hAnimals.map(a => a.scale).join(',')})`);
        assert.ok(hAnimals.some(a => a.hp >= 30), `Horror animals must be much stronger (boosted HP, got ${hAnimals.map(a => a.hp).join(',')})`);
        reg._testToggleMechSit(true);
        // Deterministic stalk test: fresh cow egg at a regenerated open-field spot east of Castle #0
        const hCastle0 = reg.getDebugState().hauntedCastles[0];
        const hSpotX = hCastle0.x + 62, hSpotZ = hCastle0.z + 62;
        reg._testRegenArea(hSpotX, hSpotZ, 24);
        reg._testMove(hSpotX + 0.5, undefined, hSpotZ + 0.5, 0, 0);
        for (let s = 0; s < 3; s++) reg._testStep(0.1); // let the player land
        const preEggHorror = reg.getDebugState().horrorAnimalCount;
        reg._testGiveAndSelect('egg_cow', 1);
        assert.equal(reg._testUseSpawnEgg('egg_cow'), true, 'Cow egg must spawn a cow for the horror stalk test');
        const eggSt = reg.getDebugState();
        assert.equal(eggSt.horrorAnimalCount, preEggHorror, 'Spawning a farm animal in Haunted Mode must start it NORMAL (only one initial horror animal; touch spreads it)');
        assert.ok(eggSt.animals.some(a => a.type === 'cow' && !a.horror && Math.hypot(a.x - eggSt.player.x, a.z - eggSt.player.z) < 12), 'Newly spawned cow must remain healthy until touched by a horror animal');
        assert.equal(reg._testBringHorrorToEggAnimal('cow'), true, 'test must bring the horror animal into physical contact with the freshly spawned cow');
        assert.ok(reg._testSyncInfection() >= 1, 'touching a horror animal must turn the fresh cow into a horror animal');
        const hLandSt = reg.getDebugState();
        const hCow0 = hLandSt.animals.filter(a => a.horror && a.type === 'cow').sort((a, b) => Math.hypot(a.x - hLandSt.player.x, a.z - hLandSt.player.z) - Math.hypot(b.x - hLandSt.player.x, b.z - hLandSt.player.z))[0];
        assert.ok(hCow0, 'Spawned cow must become a horror animal after touching a horror animal');
        const hDist0 = Math.hypot(hLandSt.player.x - hCow0.x, hLandSt.player.z - hCow0.z);
        assert.ok(hDist0 <= 9, `Spawned horror cow must start close to the player (dist ${hDist0.toFixed(1)})`);
        for (let s = 0; s < 30; s++) reg._testStep(0.1);
        const hEndSt = reg.getDebugState();
        const hNearCands = hEndSt.animals.filter(a => a.horror && a.type === 'cow' && Math.hypot(a.x - hCow0.x, a.z - hCow0.z) < 9);
        assert.ok(hNearCands.length >= 1, 'Horror cow must survive the stalk-test steps');
        const hDist1 = Math.min(...hNearCands.map(a => Math.hypot(hEndSt.player.x - a.x, hEndSt.player.z - a.z)));
        assert.ok(hDist1 <= 3.2 || hDist1 < hDist0 - 0.5, `Horror animal must stalk toward the player (dist ${hDist0.toFixed(1)} -> ${hDist1.toFixed(1)})`);
        reg._testToggleMechSit(false);
        // 👑 KING: stand on the very middle of a Haunted Castle and the monsters protect you
        reg._testToggleMechSit(true);
        const kcSt0 = reg.getDebugState();
        const kcBoss0 = kcSt0.horrorBosses[0];
        assert.ok(kcBoss0, 'At least one castle boss must exist for the king test (Castle #0 boss may already be defeated by your Mech)');
        const kcSt = kcSt0.hauntedCastles.find(c => c.id === kcBoss0.castleId);
        reg._testMove(kcSt.x + 0.5, kcSt.y + 2, kcSt.z + 0.5, 0, 0);
        for (let s = 0; s < 5; s++) reg._testStep(0.1);
        let kingSt = reg.getDebugState();
        assert.ok(kingSt.isKing && kingSt.kingCastleId === kcSt.id, `Standing on the castle middle must make you king (got isKing=${kingSt.isKing} id=${kingSt.kingCastleId})`);
        const kb0 = kingSt.horrorBosses.find(b => b.castleId === kcSt.id);
        assert.ok(kb0, 'Castle boss must exist for the king test');
        for (let s = 0; s < 10; s++) reg._testStep(0.1);
        const kb1 = reg.getDebugState().horrorBosses.find(b => b.castleId === kcSt.id);
        assert.ok(kb1, 'Castle boss must still exist while you are king');
        assert.equal(kb1.x, kb0.x, 'Your monster boss must NOT move toward you while you are king (it protects you)');
        assert.equal(kb1.z, kb0.z, 'Your monster boss must stay still beside your throne while you are king');
        reg._testMove(kcSt.x + 20, kcSt.y + 2, kcSt.z + 0.5, 0, 0);
        for (let s = 0; s < 5; s++) reg._testStep(0.1);
        assert.equal(reg.getDebugState().isKing, false, 'Leaving the middle must end your kingship');
        reg._testToggleMechSit(false);
        // 🦠 Infection spreads by touch, 🌈🍎 Rainbow Apple cures (immune), 📦 castle chests hold loot + storage
        {
            CC.setMode('survival');
            const inf0 = reg.getDebugState().horrorAnimalCount;
            assert.ok(inf0 >= 1, 'infection test needs a horror animal');
            assert.equal(reg._testPlaceAnimalNearHorror(), true, 'test must place a healthy animal next to a horror animal');
            assert.ok(reg._testSyncInfection() >= 1, 'touching a horror animal must infect the healthy one');
            assert.ok(reg.getDebugState().horrorAnimalCount > inf0, 'infection count must grow after touch');
            assert.ok(reg.getDebugState().animals.some(a => a.horror && a.scale > 1.2), 'newly infected animal must be a giant horror animal');
            const chestPos = reg._testFindHauntedChest();
            assert.ok(chestPos, 'a haunted castle chest block must exist in Castle #0');
            const loot = reg._testChestSlots(chestPos.x, chestPos.y, chestPos.z);
            assert.equal(loot.length, 27, 'chest must have 27 little squares');
            assert.ok(loot.some(s => s && s.id === 'rainbow_apple'), 'haunted castle chest must contain a Rainbow Apple');
            reg._testGiveAndSelect('bread', 3);
            const breadBefore = (reg.getDebugState().inv.bread || 0);
            const dep = reg._testDepositToChest(chestPos.x, chestPos.y, chestPos.z, 'bread', 2);
            assert.ok(dep >= 1, 'depositing bread into a chest square must work');
            const bSlot = reg._testChestSlots(chestPos.x, chestPos.y, chestPos.z).findIndex(s => s && s.id === 'bread');
            assert.ok(bSlot >= 0, 'deposited bread must appear in a chest square');
            assert.equal(reg._testTakeFromChest(chestPos.x, chestPos.y, chestPos.z, bSlot, 1), 1, 'taking 1 bread back out of the chest must work');
            assert.ok((reg.getDebugState().inv.bread || 0) >= breadBefore - dep + 1, 'taken bread must return to the player inventory');
            const horBefore = reg.getDebugState().horrorAnimalCount;
            assert.equal(reg._testCureHorrorAnimal(), true, 'feeding a Rainbow Apple must cure a horror animal');
            const curedSt = reg.getDebugState();
            assert.equal(curedSt.horrorAnimalCount, horBefore - 1, 'cured animal must no longer be horror');
            assert.ok(curedSt.animals.some(a => a.cured && !a.horror), 'cured animal must be normal again (and immune)');
            assert.equal(reg._testPlaceCuredNearHorror(), true, 'test must place the cured animal next to a horror animal');
            reg._testSyncInfection();
            assert.ok(reg.getDebugState().animals.some(a => a.cured && !a.horror), 'cured animal must stay immune when a horror animal touches it');
        }
        // 🚪👻 HAUNTED DOOR KNOCKING (inside house with Oak Door, works in Creative & Survival) + 🟣🕷️ SPIDER POTION + SPIDER RIDING!
        {
            const hx = 140, hz = 140;
            reg._testRegenArea(hx, hz, 12);
            for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) {
                reg._testSetBlock(hx + dx, 70, hz + dz, 6);
                for (let dy = 1; dy <= 5; dy++) reg._testSetBlock(hx + dx, 70 + dy, hz + dz, 0);
            }
            // 🚪 TWO-BLOCK-TALL MINECRAFT OAK DOOR: placing 1 places BOTH bottom+top (2 blocks tall), tapping either opens/closes BOTH, breaking either removes BOTH!
            {
                const dx = hx - 2, dz = hz;
                reg._testSetBlock(dx, 70, dz, 6);
                reg._testSetBlock(dx, 71, dz, 0);
                reg._testSetBlock(dx, 72, dz, 0);
                reg._testSetBlock(dx, 73, dz, 6); // lintel right above the 2-block doorway
                reg._testMove(hx + 0.5, 71.001, hz + 0.5, Math.PI / 2, 0);
                assert.equal(reg._testPlaceDoorAt(dx, 71, dz), true, 'Placing 1 Oak Door must succeed in a 2-block-tall opening');
                assert.equal(reg._testGetBlock(dx, 71, dz), 166, 'Oak Door bottom half must be placed at y');
                assert.equal(reg._testGetBlock(dx, 72, dz), 166, 'Oak Door top half must automatically be placed at y+1 (2 blocks tall like Minecraft)');
                // Tapping the TOP half opens BOTH halves together!
                assert.equal(reg._testToggleDoorAt(dx, 72, dz), true, 'Tapping upper half of Oak Door must open it');
                assert.equal(reg._testGetBlock(dx, 71, dz), 167, 'Opening upper half must also open bottom half');
                assert.equal(reg._testGetBlock(dx, 72, dz), 167, 'Upper half must be open (167)');
                // Tapping the BOTTOM half closes BOTH halves together!
                assert.equal(reg._testToggleDoorAt(dx, 71, dz), true, 'Tapping lower half of open Oak Door must close it');
                assert.equal(reg._testGetBlock(dx, 71, dz), 166, 'Closing lower half must close bottom half');
                assert.equal(reg._testGetBlock(dx, 72, dz), 166, 'Closing lower half must also close upper half');
                // Breaking the TOP half removes BOTH halves (no floating half-doors!)
                assert.equal(reg._testBreakBlockAt(dx, 72, dz), true, 'Breaking top half of Oak Door must succeed');
                assert.equal(reg._testGetBlock(dx, 71, dz), 0, 'Breaking top half of Oak Door must also remove bottom half');
                assert.equal(reg._testGetBlock(dx, 72, dz), 0, 'Breaking top half must clear top half');
                // Refuses to place when only 1 block of headroom is open (blocked above AND below)
                reg._testSetBlock(dx, 72, dz, 6);
                assert.equal(reg._testPlaceDoorAt(dx, 71, dz), false, 'Oak Door must refuse to place when headroom above is blocked (2 blocks required)');
                reg._testSetBlock(dx, 72, dz, 0);
                // Restore house wall
                reg._testSetBlock(dx, 71, dz, 6);
                reg._testSetBlock(dx, 72, dz, 6);
                reg._testSetBlock(dx, 73, dz, 6);
            }
            // Outdoors with just a door: must NOT count as inside a house!
            reg._testSetBlock(hx + 2, 71, hz, 166);
            reg._testSetBlock(hx + 2, 72, hz, 166);
            reg._testMove(hx + 0.5, 71.001, hz + 0.5, -Math.PI / 2, 0);
            assert.equal(reg._testIsInsideHouse(), false, 'Open field with a standalone door must NOT count as inside a house');
            assert.equal(reg._testForceDoorKnock(true), false, 'Automatic door knock must NOT trigger when player is outside a house');
            // Build walls + roof around the player to form a real house with an Oak Door!
            for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
                reg._testSetBlock(hx + dx, 74, hz + dz, 6); // solid roof
                const edge = Math.abs(dx) === 2 || Math.abs(dz) === 2;
                if (edge && !(dx === 2 && dz === 0)) {
                    for (let dy = 1; dy <= 3; dy++) reg._testSetBlock(hx + dx, 70 + dy, hz + dz, 6);
                }
            }
            CC.setMode('creative'); // Door knock sequence must work in Creative mode too!
            assert.equal(reg._testIsInsideHouse(), true, 'Roofed enclosed room with Oak Door must count as inside a house');
            assert.equal(reg._testForceDoorKnock(true), true, 'Door knock MUST trigger inside a house with an Oak Door');
            assert.equal(reg._testDoorKnockState().stage, 1, '1st knock must enter stage 1');
            assert.equal(reg._testToggleDoorAt(hx + 2, 71, hz), true, 'Opening knocked door must succeed');
            assert.equal(reg._testDoorKnockState().stage, 2, 'Opening 1st knock must advance to stage 2 (nobody there)');
            for (let s = 0; s < 110; s++) reg._testTickDoorKnock(0.1); // 11s -> triggers 2nd knock (stage 3)
            assert.equal(reg._testDoorKnockState().stage, 3, '2nd knock must enter stage 3 after 6-10s');
            reg._testSetBlock(hx + 2, 71, hz, 166); // close door before opening 2nd knock
            assert.equal(reg._testToggleDoorAt(hx + 2, 71, hz), true, 'Opening 2nd knocked door must succeed');
            const stW1 = reg._testDoorKnockState();
            assert.equal(stW1.stage, 4, 'Opening 2nd knock must spawn The Watcher (stage 4 staring)');
            assert.equal(stW1.watcherType, 'door_watcher', 'Watcher mob must spawn on 2nd knock');
            assert.equal(stW1.watcherFrozen, true, 'Watcher must stare motionless for 2 seconds first');
            for (let s = 0; s < 25; s++) reg._testTickDoorKnock(0.1); // 2.5s -> chases!
            const stW2 = reg._testDoorKnockState();
            assert.equal(stW2.stage, 5, 'Watcher must advance to stage 5 chasing after 2s stare');
            assert.equal(stW2.watcherChasing, true, 'Watcher must chase after staring');
            assert.equal(reg._testKillHostileType('door_watcher'), true, 'Watcher must be defeatable');
            // 🟣🕷️ Spider Potion transforms Horror Spider Mother into a normal rideable Spider in all modes — AND no new Horror Spider respawns!
            assert.ok(reg.getDebugState().horrorSpiderCount >= 1, 'Horror Spider must exist before Spider Potion test');
            const hsPos = reg.getDebugState().horrorSpiders[0];
            reg._testMove(hsPos.x + 8, hsPos.y + 1, hsPos.z + 8, 0, 0);
            assert.equal(reg._testDrinkSpiderPotion(), true, 'Drinking Spider Potion must succeed in Creative/Survival');
            assert.equal(reg.getDebugState().horrorSpiderCount, 0, 'Spider Potion must transform nearby Horror Spider into a normal Spider');
            assert.equal(reg._testSpiderClimbState().horrorSpiderCured, true, 'Spider Potion must mark horrorSpiderCured so another Horror Spider will not respawn');
            reg._testSyncHauntedGhosts();
            for (let s = 0; s < 20; s++) reg._testStep(0.1);
            assert.equal(reg.getDebugState().horrorSpiderCount, 0, 'No new Horror Spider may spawn back in after Spider Potion cures the Horror Spider');
            assert.ok(reg._testNormalSpiderCount() >= 1, 'A normal rideable Spider must exist after Spider Potion');
            // 🕷️🪜 Climb up a normal Spider's legs onto its back to control him!
            assert.equal(reg._testPlacePlayerAtSpiderLeg('spider'), true, 'Must place player at normal Spider leg');
            CC.setMoveDir(1, 0);
            for (let s = 0; s < 30 && !reg._testIsRidingSpider(); s++) reg._testStep(0.05);
            CC.setMoveDir(0, 0);
            assert.equal(reg._testIsRidingSpider(), true, 'Walking up a normal Spider\'s legs must climb onto its back and mount it');
            assert.equal(reg._testSpiderClimbState().ridingType, 'spider', 'Player must be controlling the normal Spider');
            reg._testStep(0.05);
            const normSeat = reg._testGetSpiderSeat();
            assert.ok(normSeat && Math.abs(normSeat.y - reg.getDebugState().player.y) <= 0.2, 'Normal Spider rider seat must stay aligned cleanly above the spider head');
            const rPreX = reg.getDebugState().player.x, rPreZ = reg.getDebugState().player.z;
            CC.setMoveDir(1, 0);
            for (let s = 0; s < 15; s++) reg._testStep(0.05);
            CC.setMoveDir(0, 0);
            const rPost = reg.getDebugState().player;
            assert.ok(Number.isFinite(rPost.x) && Number.isFinite(rPost.y) && Number.isFinite(rPost.z), 'Spider riding coordinates must stay finite (no NaN)');
            assert.ok(Math.hypot(rPost.x - rPreX, rPost.z - rPreZ) > 0.5, 'Steering a mounted Spider must move both Spider and player smoothly');
            assert.equal(CC.dismountSpider(), true, 'CubeCraftActions.dismountSpider() must cleanly dismount normal Spider');
            assert.equal(reg._testIsRidingSpider(), false, 'Player must no longer be riding after dismount');
            // 🧪🩸 Horror Potion: turns normal Spiders into giant Horror Spiders & normal Animals into Horror Animals!
            assert.ok(Core.ITEMS.horror_potion && Core.ITEMS.horror_potion.infectsHorror, 'CubeCraft must define Horror Potion item');
            assert.equal(reg._testUseSpawnEgg('egg_cow'), true, 'Must spawn a normal cow for Horror Potion test');
            const horrorAnimalsBefore = reg.getDebugState().horrorAnimalCount;
            assert.equal(reg._testDrinkHorrorPotion(), true, 'Drinking Horror Potion must succeed');
            assert.ok(reg.getDebugState().horrorSpiderCount >= 1, 'Horror Potion must turn nearby normal Spider into a giant Horror Spider');
            assert.ok(reg.getDebugState().horrorAnimalCount > horrorAnimalsBefore, 'Horror Potion must turn nearby normal animals into Horror Animals');
            // 🧪☠️ PRESS-TO-INFECT: holding Horror Potion & pressing a fresh cow infects THAT animal!
            assert.equal(reg._testUseSpawnEgg('egg_cow'), true, 'Must spawn a fresh cow for press-infect test');
            const pressHorrorBefore = reg.getDebugState().horrorAnimalCount;
            assert.ok(reg.getDebugState().animals.some(a => a.type === 'cow' && !a.horror), 'Fresh spawned cow must start UNINFECTED');
            assert.equal(reg._testPressHorrorPotionOn('cow'), true, 'Pressing Horror Potion on a cow must infect it');
            assert.equal(reg.getDebugState().horrorAnimalCount, pressHorrorBefore + 1, 'Press-infected cow must become a horror animal (exactly +1)');
            assert.ok(reg.getDebugState().animals.some(a => a.horror && a.scale > 1.2), 'Press-infected animal must take giant horror form');
            // 🐴☠️ Horses CAN be infected too — press Horror Potion on a fresh Horse!
            assert.equal(reg._testUseSpawnEgg('egg_horse'), true, 'Must spawn a fresh horse for press-infect test');
            const pressHorseBefore = reg.getDebugState().horrorAnimalCount;
            assert.equal(reg._testPressHorrorPotionOn('horse'), true, 'Pressing Horror Potion on a Horse must infect it');
            assert.equal(reg.getDebugState().horrorAnimalCount, pressHorseBefore + 1, 'Press-infected Horse must become a horror animal (exactly +1)');
            assert.ok(reg.getDebugState().animals.some(a => a.type === 'horse' && a.horror), 'Infected Horse must be flagged horror in debug state');
            // 🧑‍🌾☠️ Villagers CAN be infected too — press Horror Potion on a fresh Villager!
            assert.equal(reg._testUseSpawnEgg('egg_villager'), true, 'Must spawn a fresh villager for press-infect test');
            const pressVillagerBefore = reg.getDebugState().horrorAnimalCount;
            assert.equal(reg._testPressHorrorPotionOn('villager'), true, 'Pressing Horror Potion on a Villager must infect it');
            assert.equal(reg.getDebugState().horrorAnimalCount, pressVillagerBefore + 1, 'Press-infected Villager must become a horror animal (exactly +1)');
            assert.ok(reg.getDebugState().animals.some(a => a.type === 'villager' && a.horror), 'Infected Villager must be flagged horror in debug state');
            // 🕷️👑 Climb up the giant Horror Spider's colossal legs onto its back and control him!
            assert.equal(reg._testPlacePlayerAtSpiderLeg('horror_spider'), true, 'Must place player at giant Horror Spider leg');
            CC.setMoveDir(1, 0);
            let sawMidClimb = false;
            for (let s = 0; s < 65 && !reg._testIsRidingSpider(); s++) {
                reg._testStep(0.05);
                const cs = reg._testSpiderClimbState();
                if (cs.climbing && cs.climbingType === 'horror_spider' && cs.legT > 0.1) sawMidClimb = true;
            }
            CC.setMoveDir(0, 0);
            assert.equal(sawMidClimb, true, 'Player must physically climb up the giant Horror Spider\'s leg');
            assert.equal(reg._testIsRidingSpider(), true, 'Reaching the top of the Horror Spider\'s leg must mount onto its back');
            assert.equal(reg._testSpiderClimbState().ridingType, 'horror_spider', 'Player must control the giant Horror Spider');
            const gSp = reg.getDebugState().horrorSpiders[0];
            const gSeat = reg._testGetSpiderSeat('horror_spider');
            const gScale = (gSp.height || 132) / 34;
            assert.ok(gSeat && gSeat.y >= gSp.y + 37.0 * gScale, 'Giant Horror Spider rider seat must sit high above its head, shell plate & back spikes so head never blocks vision');
            const gPreX = reg.getDebugState().player.x, gPreZ = reg.getDebugState().player.z;
            CC.setMoveDir(1, 0);
            for (let s = 0; s < 15; s++) reg._testStep(0.05);
            CC.setMoveDir(0, 0);
            const gPost = reg.getDebugState().player;
            assert.ok(Number.isFinite(gPost.x) && Number.isFinite(gPost.y) && Number.isFinite(gPost.z), 'Giant Horror Spider riding coordinates must stay finite');
            assert.ok(Math.hypot(gPost.x - gPreX, gPost.z - gPreZ) > 1.5, 'Controlling the giant Horror Spider must steer it smoothly');
            assert.equal(CC.dismountSpider(), true, 'CubeCraftActions.dismountSpider() must cleanly dismount giant Horror Spider');
            assert.equal(reg._testIsRidingSpider(), false, 'Player must no longer be riding after dismounting giant Horror Spider');
            const gSpAfter = reg.getDebugState().horrorSpiders[0];
            assert.ok(Math.hypot(reg.getDebugState().player.x - gSpAfter.x, reg.getDebugState().player.z - gSpAfter.z) > 38 * gScale, 'Dismounting giant Horror Spider must place player safely clear of leg climb range');
            // 🕷️ Normal Spider spawn egg + death drop (1 bone + XP + coins)
            CC.setMode('survival');
            const bonesPre = reg.getDebugState().inv.bone || 0;
            assert.equal(reg._testUseSpawnEgg('egg_spider'), true, 'Spider Spawn Egg must spawn a normal Spider');
            assert.equal(reg._testKillAnimalType('spider'), true, 'Defeating a normal Spider must succeed');
            reg._testCollectDrops(); assert.ok((reg.getDebugState().inv.bone || 0) >= bonesPre + 1, 'Defeating a normal Spider must drop at least 1 Bone');
        }
        assert.equal(reg._testToggleHaunted(false), false, 'Haunted Mode must turn OFF');
        assert.equal(reg.getDebugState().hauntedCastleCount, 0, 'Turning Haunted Mode OFF must remove Haunted Castles from Normal/God mode');
        assert.equal(reg.getDebugState().ghostCount, 0, 'Ghosts must fade away when Haunted Mode turns off');
        assert.equal(reg.getDebugState().horrorBossCount, 0, 'Castle Horror Bosses must fade away when Haunted Mode turns off');
        assert.equal(reg.getDebugState().horrorSpiderCount, 0, 'Horror Spider Mother must fade away when Haunted Mode turns off');
        assert.equal(reg.getDebugState().horrorAnimalCount, 0, 'Horror animals must calm down when Haunted Mode turns off');
        assert.ok(reg.getDebugState().animals.some(a => a.type === 'cow' || a.type === 'pig' || a.type === 'sheep' || a.type === 'chicken'), 'Farm animals must still exist (calmed, not deleted) after Haunted Mode off');
        assert.equal(reg.getDebugState().hauntedSkulls.length, 0, 'Castle skulls must vanish from debug state when Haunted Mode is off');
        assert.ok(reg._testSpawnChickenJockey() >= 1, 'A Chicken Jockey must spawn on demand');
        assert.equal(reg.getDebugState().chickenJockeyCount, 1, 'Exactly one Chicken Jockey must ride at a time here');
        assert.ok(reg.getDebugState().zombies.some(z => z.type === 'chicken_jockey'), 'Chicken Jockey must be a hostile mob (Baby Zombie rider attacks!)');
        const chickensBefore = reg.getDebugState().animals.filter(a => a.type === 'chicken').length;
        assert.equal(reg._testKillHostileType('chicken_jockey'), true, 'Chicken Jockey must be defeatable');
        assert.equal(reg.getDebugState().chickenJockeyCount, 0, 'Chicken Jockey must be gone after defeat');
        assert.ok(reg.getDebugState().animals.filter(a => a.type === 'chicken').length >= chickensBefore + 1, 'The Jockeys Chicken must survive and run away after the rider is blasted');
        // 💀 Skeletons are in CubeCraft: spawn egg + night/spawner pools + bow shooter (egg-spawn proof here)
        assert.ok(Core.ITEMS.egg_skeleton && Core.ITEMS.egg_skeleton.spawnMob === 'skeleton', 'CubeCraft must include the Skeleton Spawn Egg');
        reg._testGiveAndSelect('egg_skeleton', 1);
        assert.equal(reg._testUseSpawnEgg('egg_skeleton'), true, 'Skeleton egg must spawn a skeleton');
        assert.ok(reg.getDebugState().zombies.some(z => z.type === 'skeleton'), 'Spawned skeleton must be a live hostile mob (bow shooter)');
        assert.equal(reg._testKillHostileType('skeleton'), true, 'Skeleton must be defeatable');
    }
    // 🌊🦑 DEEP OCEAN BIOME + SUPER POWERFUL KRAKENS WITH FAST-DRAIN TENTACLE WRAP!
    {
        assert.ok(Core.OVERWORLD_BIOMES.includes('ocean'), 'Overworld biomes must include deep ocean');
        const ozSt = reg.getDebugState();
        assert.ok(ozSt.oceanZones && ozSt.oceanZones.length >= 1, 'Overworld must include a guaranteed Ocean Bay zone');
        const oz = ozSt.oceanZones[0];
        reg._testSetGodMode(false);
        CC.setMode('survival');
        reg._testUnequipArmor('helmet'); reg._testUnequipArmor('chestplate'); reg._testUnequipArmor('leggings'); reg._testUnequipArmor('boots');
        reg._testSetHealthHunger(10, 10);
        reg._testRegenArea(oz.x, oz.z, 20);
        reg._testMove(oz.x + 0.5, Core.WATER_Y + 0.2, oz.z + 0.5, 0, 0);
        assert.equal(reg._testGetBlock(oz.x, Core.WATER_Y, oz.z), 8, 'Deep Ocean zone must be filled with Water at WATER_Y');
        // Normal CubeCraft (Haunted OFF, God OFF) must have NO natural Krakens!
        assert.equal(reg._testSyncOceanKrakens(), 0, 'Normal CubeCraft must NOT spawn natural Krakens in the Ocean');
        assert.equal(reg.getDebugState().krakenCount, 0, 'krakenCount must be 0 in normal CubeCraft');
        // Haunted Mode alone must NOT spawn Krakens — natural Krakens are God-Mode only!
        reg._testToggleHaunted(true);
        assert.equal(reg._testSyncOceanKrakens(), 0, 'Haunted Mode must NOT spawn natural Krakens (God Mode only)');
        assert.equal(reg.getDebugState().krakenCount, 0, 'krakenCount must stay 0 in Haunted Mode');
        reg._testSetGodMode(true);
        assert.ok(reg._testSyncOceanKrakens() >= 1, 'God Mode Ocean must spawn a super powerful Ocean Kraken');
        const krSt0 = reg.getDebugState();
        assert.ok(krSt0.krakens.some(k => k.maxHp >= 500), `Ocean Kraken must be super powerful >= 500 HP (got ${JSON.stringify(krSt0.krakens)})`);
        assert.ok(krSt0.godzillaCount >= 1, 'God Mode must also spawn its natural Godzilla (Krakens/Godzillas are God-Mode creatures)');
        reg._testSetGodMode(false);
        assert.equal(reg._testSyncOceanKrakens(), 0, 'Turning God Mode OFF must clear natural Krakens');
        // Spawn one with an egg for the wrap test below (eggs always work; natural ones are God-only)
        assert.equal(reg._testUseSpawnEgg('egg_kraken'), true, 'Kraken Spawn Egg must spawn a Kraken in any mode');
        // Tentacle Wrap grabs prey & drains health VERY fast!
        assert.equal(reg._testKrakenWrapPlayer(), true, 'Kraken must be able to wrap the player in its tentacles');
        assert.equal(reg.getDebugState().krakenWrappedPlayer, true, 'krakenWrappedPlayer must be true while wrapped');
        for (let s = 0; s < 24; s++) reg._testStep(0.05); // 1.2 seconds wrapped -> multiple fast crush ticks!
        const krSt1 = reg.getDebugState();
        assert.ok(krSt1.hearts <= 7.5, `Kraken tentacle wrap must drain prey health FAST (expected <= 7.5 hearts after 1.2s, got ${krSt1.hearts})`);
        // Struggling / jumping 4 times breaks free cleanly!
        for (let st = 0; st < 4; st++) reg._testStruggleKrakenWrap();
        assert.equal(reg.getDebugState().krakenWrappedPlayer, false, 'Struggling 4 times must break free from Kraken tentacles');
        reg._testToggleHaunted(false);
        assert.equal(reg._testKillHostileType('kraken'), true, 'Egg Kraken must be defeatable after the wrap test');
        assert.equal(reg.getDebugState().krakenCount, 0, 'All Krakens must be gone at the end of the Kraken test');
        reg._testSetGodMode(true);
    }
    // Aim at the Warden in the Ancient City and fire ONE Titan Mech strike -> ONE-SHOTS the 100 HP Warden!
    reg._testMove(ac.x + 0.5, ac.y + 0.5, ac.z + 2.5, 0, 0);
    reg._testSyncAncientCity();
    assert.equal(reg._testMechStrike(), true, 'Titan Mech Orbital Beam strike must fire');
    assert.ok(reg.getDebugState().mechBeamCount >= 1, 'Titan Mech strike must spawn a 3D plasma beam');
    assert.equal(reg.getDebugState().wardenCount, 0, 'God Mode Ultra Titan Mech MUST one-shot the 100 HP Warden!');
    assert.equal(reg._testSetGodMode(false), false, 'God Mode must turn OFF cleanly');
    assert.equal(reg.getDebugState().titanMech, null, 'Turning OFF God Mode must dismiss Titan Mech');
    assert.equal(reg._testUseSpawnEgg('egg_titan_mech'), false, 'Ultra Titan Mech Spawn Egg must require God Mode');

    // Real Minecraft Fall Damage: falling > 3 blocks in Survival reduces hearts!
    CC.setMode('survival');
    reg._testUnequipArmor('helmet'); reg._testUnequipArmor('chestplate'); reg._testUnequipArmor('leggings'); reg._testUnequipArmor('boots');
    reg._testSetHealthHunger(10, 10);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
        reg._testSetBlock(8 + dx, 70, 8 + dz, 3); // Solid stone landing pad at y=70
        for (let y = 71; y <= 86; y++) reg._testSetBlock(8 + dx, y, 8 + dz, 0);
    }
    reg._testMove(8.5, 82.0, 8.5, 0, 0); // 11-block fall down onto y=71!
    for (let s = 0; s < 50; s++) reg._testStep(0.05);
    assert.ok(reg.getDebugState().hearts < 10, `Falling 11 blocks in Survival MUST deal fall damage (got hearts=${reg.getDebugState().hearts})`);

    // 🗺️ MINECRAFT-STYLE MULTIPLE INFINITE WORLDS (Make Named Worlds, Save & Quit, Switch, Rename & Delete!)
    const w1 = reg._testCreateWorld('Mech Kingdom', 'creative');
    assert.ok(w1 && w1.id && w1.name === 'Mech Kingdom', 'Must create named world "Mech Kingdom"');
    assert.equal(reg.getDebugState().worldName, 'Mech Kingdom', 'Active worldName must be "Mech Kingdom"');
    assert.equal(reg.getDebugState().mode, 'creative', 'New world must apply chosen Creative mode');
    reg._testSetBlock(6, 72, 6, 111); // Unique Block of Diamond marker in World 1
    assert.equal(reg._testGetBlock(6, 72, 6), 111, 'Diamond marker must be placed in World 1');
    const sq1 = reg._testSaveAndQuit();
    assert.ok(sq1 && sq1.id === w1.id, 'Save & Quit must persist active world');
    assert.equal(reg.getDebugState().paused, true, 'Save & Quit must pause gameplay cleanly');

    const w2 = reg._testCreateWorld('Diamond Castle', 'survival');
    assert.ok(w2 && w2.id !== w1.id && w2.seed !== w1.seed, 'Second named world must get unique ID & seed');
    assert.equal(reg.getDebugState().worldName, 'Diamond Castle', 'Active worldName must switch to "Diamond Castle"');
    assert.equal(reg.getDebugState().mode, 'survival', 'Second world must apply chosen Survival mode');
    reg._testSetBlock(6, 72, 6, 112); // Unique Block of Emerald marker in World 2
    CC.save();

    const w3 = reg._testCreateWorld('Rainbow Valley', 'creative');
    assert.ok(w3 && w3.id !== w2.id, 'Third named world must be created cleanly');
    const allWorlds = reg._testListWorlds();
    assert.ok(allWorlds.length >= 3, `Worlds list must hold all created worlds (got ${allWorlds.length})`);
    assert.ok(allWorlds.some(w => w.name === 'Mech Kingdom') && allWorlds.some(w => w.name === 'Diamond Castle') && allWorlds.some(w => w.name === 'Rainbow Valley'), 'All 3 custom-named worlds must appear in the Worlds list');

    // Load World 1 & World 2 independently and verify their names, modes & edited blocks are isolated!
    assert.equal(reg._testLoadWorld(w1.id), true, 'Must load World 1 by ID');
    assert.equal(reg.getDebugState().worldName, 'Mech Kingdom', 'Loading World 1 must restore its exact name');
    assert.equal(reg.getDebugState().mode, 'creative', 'Loading World 1 must restore Creative mode');
    assert.equal(reg._testGetBlock(6, 72, 6), 111, 'Loading World 1 must restore its unique Diamond block edit (111)');

    assert.equal(reg._testLoadWorld(w2.id), true, 'Must load World 2 by ID');
    assert.equal(reg.getDebugState().worldName, 'Diamond Castle', 'Loading World 2 must restore its exact name');
    assert.equal(reg.getDebugState().mode, 'survival', 'Loading World 2 must restore Survival mode');
    assert.equal(reg._testGetBlock(6, 72, 6), 112, 'Loading World 2 must restore its unique Emerald block edit (112)');

    // Rename & Delete World 3!
    assert.equal(reg._testRenameWorld(w3.id, 'Ultra Valley'), true, 'Must rename World 3');
    assert.ok(reg._testListWorlds().some(w => w.id === w3.id && w.name === 'Ultra Valley'), 'Renamed world must appear with new name');
    assert.equal(reg._testDeleteWorld(w3.id), true, 'Must delete World 3');
    assert.ok(!reg._testListWorlds().some(w => w.id === w3.id), 'Deleted world must no longer appear in Worlds list');

    // 🏠🌐 CUBECRAFT 3D HOST / JOIN ONLINE MULTIPLAYER (2P-4P SHARED WORLD!)
    const gamesHtmlSrc = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    assert.ok(gamesHtmlSrc.includes('id="btn-cj-cubecraft"'), 'games.html must include CubeCraft Host / Join button (#btn-cj-cubecraft)');
    assert.ok(gamesHtmlSrc.includes('id="cubecraft-chest-dialog"'), 'games.html must include the Minecraft-style chest dialog (#cubecraft-chest-dialog)');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-op"'), 'games.html must include CubeCraft OP button (#btn-cc-op)');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-overlay-mech-fly"'), 'games.html must include dedicated In-Mech Flying button (#btn-cc-overlay-mech-fly)');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-cockpit-switch"') && gamesHtmlSrc.includes('id="btn-cc-mech-switch"'), 'games.html must include Switch Mech buttons for riding all 3 bred Mechs');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-mech-sit"') && gamesHtmlSrc.includes('id="btn-cc-cockpit-sit"'), 'games.html must include Sit buttons (toolbar + cockpit dock) for sitting Mechs');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-haunted"') && gamesHtmlSrc.includes('id="cc-haunted-overlay"'), 'games.html must include Haunted Mode button + scary overlay');
    assert.ok(gamesHtmlSrc.includes('cc-mech-dock-left') && gamesHtmlSrc.includes('cc-mech-dock-right'), 'games.html must split Mech phone controls into Left & Right rails so center viewport stays unobstructed');
    assert.ok(gamesHtmlSrc.includes('arcade-extra-games-k.js?v=103') && gamesHtmlSrc.includes('arcade-multiplayer.js?v=9') && gamesHtmlSrc.includes('arcade-accounts.js?v=sync30') && gamesHtmlSrc.includes('arcade-3d-fx.js?v=10'), 'games.html must load bumped CubeCraft/Multiplayer/Accounts/3D cache-busters');
    for (const accPage of ['games.html', 'game-mode2.html', 'game-mode3.html', 'rocket-vault.html']) {
        assert.ok(fs.readFileSync(path.join(ROOT, accPage), 'utf8').includes('arcade-accounts.js?v=sync30'), `${accPage} must stay synced on arcade-accounts.js?v=1sync23`);
    }
    const mpSlotSrc = fs.readFileSync(path.join(ROOT, 'arcade-multiplayer.js'), 'utf8');
    assert.ok(mpSlotSrc.includes("slotSuffix ? ('__' + slotSuffix) : ''") && mpSlotSrc.includes('liveSlotDoc: true'), 'arcade-multiplayer.js must write Guest live updates to dedicated zero-contention per-slot Firestore docs');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-pvp"') && gamesHtmlSrc.includes('CubeCraftActions.togglePvpConsent()'), 'games.html must include Allow Punch PvP consent toggle button (#btn-cc-pvp)');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-find-friend"') && gamesHtmlSrc.includes('CubeCraftActions.toggleFriendFinder()'), 'games.html must include Find Friend Arrow toggle button (#btn-cc-find-friend)');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-give"') && gamesHtmlSrc.includes('CubeCraftActions.openGive()') && gamesHtmlSrc.includes('id="cubecraft-give-dialog"') && gamesHtmlSrc.includes('id="cc-give-players"') && gamesHtmlSrc.includes('id="cc-give-items"'), 'games.html must include the 🎁 Give button (#btn-cc-give) and Give Items dialog (#cubecraft-give-dialog)');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-hotbar-inv"') && gamesHtmlSrc.includes('CubeCraftActions.openInventory()'), 'games.html must include Bag Inventory button (#btn-cc-hotbar-inv) on the bottom hotbar');
    assert.ok(gamesHtmlSrc.includes('id="cc-craft-table-locked"') && gamesHtmlSrc.includes('id="cc-craft-recipes-section"'), 'games.html must include the Survival Crafting Table Required notice inside #cubecraft-craft-dialog');
    assert.ok(gamesHtmlSrc.indexOf('id="cc-survival-inv-section"') < gamesHtmlSrc.indexOf('id="cc-armor-section"'), 'Inventory & Hotbar switcher section must appear at the top of the CubeCraft Inventory dialog');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-skins"') && gamesHtmlSrc.includes('👕 Skins') && gamesHtmlSrc.includes('id="cubecraft-skins-dialog"') && gamesHtmlSrc.includes('id="cc-skin-preview-canvas"') && gamesHtmlSrc.includes('id="cc-skins-faces-grid"') && gamesHtmlSrc.includes('id="cc-face-draw-canvas"') && gamesHtmlSrc.includes('id="btn-cc-unlock-face-draw"') && gamesHtmlSrc.includes('id="btn-cc-face-done"') && gamesHtmlSrc.includes('id="cc-face-name-input"') && gamesHtmlSrc.includes('id="cc-face-rename-bar"') && gamesHtmlSrc.includes('id="cc-face-rename-input"') && gamesHtmlSrc.includes('id="btn-cc-face-rename-save"') && gamesHtmlSrc.includes('id="btn-cc-rename-active-face"') && gamesHtmlSrc.includes('CubeCraftActions.openRenameCustomFace()') && gamesHtmlSrc.includes('id="btn-cc-face-size-toggle"') && gamesHtmlSrc.includes('id="cc-face-size-input"') && gamesHtmlSrc.includes('id="btn-cc-face-size-apply"') && gamesHtmlSrc.includes('CubeCraftActions.finishCustomFace()') && gamesHtmlSrc.includes('id="cc-outfit-studio"') && gamesHtmlSrc.includes('id="cc-outfit-draw-locked"') && gamesHtmlSrc.includes('id="btn-cc-unlock-outfit-draw"') && gamesHtmlSrc.includes('id="cc-outfit-draw-editor"') && gamesHtmlSrc.includes('CubeCraftActions.unlockOutfitDesigner()') && gamesHtmlSrc.includes('100,000 💰') && gamesHtmlSrc.includes('id="cc-outfit-draw-canvas"') && gamesHtmlSrc.includes('id="btn-cc-design-shirt"') && gamesHtmlSrc.includes('id="btn-cc-design-pants"') && gamesHtmlSrc.includes('id="btn-cc-design-shoes"') && gamesHtmlSrc.includes('id="btn-cc-outfit-done"') && gamesHtmlSrc.includes('700 💰') && gamesHtmlSrc.includes('id="cc-rainbow-upgrades-panel"') && gamesHtmlSrc.includes('id="cc-rainbow-upgrades-grid"'), 'games.html must include CubeCraft Skins button, faces grid, 700-coin Face Drawer with Name/Rename UI, Done & ?x? Frame buttons, Custom Shirt/Pants/Shoes Designer Studio, and Rainbow Outfit Upgrades + Level Selector');
    assert.ok(gamesHtmlSrc.includes('id="btn-cc-overlay-dismount"') && gamesHtmlSrc.includes('id="btn-cc-spider-dismount"') && gamesHtmlSrc.includes('CubeCraftActions.dismountSpider()'), 'games.html must expose on-screen and toolbar Get Off Spider buttons');
    assert.ok(gamesHtmlSrc.includes('id="cc-face-shades"') && gamesHtmlSrc.includes('id="cc-outfit-shades"') && gamesHtmlSrc.includes('.cc-shade-picker'), 'games.html must render the 7-level Color Shade Picker below both Face and Outfit palettes');
    const ccOnlineAdapters = [];
    const makeCcOnlineClient = () => {
        const { sandbox: osb } = makeBaseSandbox('cubecraft');
        osb.HTMLElement = { prototype: {} };
        osb.HTMLDialogElement = { prototype: {} };
        osb.document.querySelectorAll = () => [];
        osb.CubeJoin = {
            registerOnline2P(gid, ad) { if (gid === 'cubecraft') ccOnlineAdapters.push({ gid, ad, sb: osb }); },
            mountAllGameButtons() {}
        };
        runCubeCraft(osb);
        const oreg = osb.ExtraArcadeGames.registry.cubecraft;
        oreg.start();
        return { sb: osb, reg: oreg, ad: ccOnlineAdapters[ccOnlineAdapters.length - 1].ad };
    };
    const ccHost = makeCcOnlineClient();
    const ccGuest = makeCcOnlineClient();
    const roster2 = [{ slot: 0, name: 'Cole', avatar: '😎' }, { slot: 1, name: 'Daddy', avatar: '🎮' }];
    // Place Host & Guest FAR apart in different modes BEFORE joining!
    ccHost.reg._testMove(84.5, 76, -42.5, 0.3, 0);
    ccGuest.reg._testMove(-65.5, 76, 91.5, -0.4, 0);
    ccHost.sb.CubeCraftActions.setMode('creative');
    ccHost.sb.CubeCraftActions.setDifficulty('peaceful');
    ccHost.sb.CubeCraftActions.toggleGodMode(true);
    ccHost.sb.CubeCraftActions.toggleHaunted(true);
    ccHost.ad.onStartMatch({ role: 'host', roster: roster2, matchId: 'm-cc-1', mySlot: 0 });
    ccGuest.ad.onStartMatch({ role: 'guest', roster: roster2, matchId: 'm-cc-1', mySlot: 1 });
    // Host pushes state -> Guest MUST spawn right in front of Host (<6 blocks away, facing Host!) AND match ALL Host modes!
    const hSt1 = ccHost.ad.packHostState();
    ccGuest.ad.applyHostState(hSt1, 1);
    const gAfterJoin = ccGuest.reg.getDebugState();
    const hNow = ccHost.reg.getDebugState();
    assert.equal(gAfterJoin.seed, hNow.seed, 'Guest must sync exact Host world seed');
    assert.equal(gAfterJoin.onlineSpawnedNearHost, true, 'Guest must auto-spawn right in front of Host on join');
    const joinDist = Math.hypot(gAfterJoin.player.x - hNow.player.x, gAfterJoin.player.z - hNow.player.z);
    assert.ok(joinDist >= 2.0 && joinDist <= 6.5, `Guest must spawn face-to-face ~3.8 blocks in front of Host so they immediately see each other (got ${joinDist.toFixed(2)}m)`);
    assert.equal(gAfterJoin.mode, 'creative', 'Guest must mirror Host Creative mode');
    assert.equal(gAfterJoin.difficulty, 'peaceful', 'Guest must mirror Host Peaceful difficulty');
    assert.equal(gAfterJoin.godMode, true, 'Guest must mirror Host God Mode');
    assert.equal(gAfterJoin.hauntedMode, true, 'Guest must mirror Host Haunted Mode');
    // ONLY THE HOST CAN CONTROL MODES: Guest mode clicks must be blocked & toolbar controls disabled!
    assert.equal(ccGuest.sb.document.getElementById('btn-cc-survival').disabled, true, 'Guest mode buttons must be disabled (Host controls modes)');
    assert.equal(ccGuest.sb.document.getElementById('btn-cc-god').disabled, true, 'Guest God Mode button must be disabled');
    assert.equal(ccGuest.sb.document.getElementById('btn-cc-haunted').disabled, true, 'Guest Haunted Mode button must be disabled');
    assert.equal(ccGuest.sb.document.getElementById('cc-difficulty-select').disabled, true, 'Guest difficulty selector must be disabled');
    assert.equal(ccHost.sb.document.getElementById('btn-cc-survival').disabled, false, 'Host mode buttons must stay enabled');
    assert.equal(ccGuest.sb.CubeCraftActions.setMode('survival'), false, 'Guest must NOT be able to switch to Survival');
    assert.equal(ccGuest.sb.CubeCraftActions.setDifficulty('hard'), false, 'Guest must NOT be able to change difficulty');
    assert.equal(ccGuest.sb.CubeCraftActions.toggleGodMode(false), false, 'Guest must NOT be able to turn off God Mode');
    assert.equal(ccGuest.sb.CubeCraftActions.toggleHaunted(false), false, 'Guest must NOT be able to turn off Haunted Mode');
    assert.equal(ccGuest.sb.CubeCraftActions.toggleNight(), false, 'Guest must NOT be able to toggle Day/Night');
    assert.equal(ccGuest.sb.CubeCraftActions.toggleWeather(), false, 'Guest must NOT be able to toggle Weather');
    assert.equal(ccGuest.reg.getDebugState().mode, 'creative', 'Guest mode must remain Creative after blocked attempt');
    assert.equal(ccGuest.reg.getDebugState().godMode, true, 'Guest God Mode must remain ON after blocked attempt');
    // Host switches back to Survival + Hard + Haunted OFF + God OFF -> Guest immediately syncs!
    ccHost.sb.CubeCraftActions.toggleHaunted(false);
    ccHost.sb.CubeCraftActions.toggleGodMode(false);
    ccHost.sb.CubeCraftActions.setMode('survival');
    ccHost.sb.CubeCraftActions.setDifficulty('hard');
    ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
    const gAfterHostSwitch = ccGuest.reg.getDebugState();
    assert.equal(gAfterHostSwitch.mode, 'survival', 'Guest must switch to Survival when Host switches');
    assert.equal(gAfterHostSwitch.difficulty, 'hard', 'Guest must switch to Hard when Host switches');
    assert.equal(gAfterHostSwitch.godMode, false, 'Guest must turn OFF God Mode when Host turns it OFF');
    assert.equal(gAfterHostSwitch.hauntedMode, false, 'Guest must turn OFF Haunted Mode when Host turns it OFF');
    // Guest sends position + block edit -> Host sees Guest right in front of Host AND sees block edit!
    const gInp = ccGuest.ad.packGuestInput();
    gInp.edits.push([1, 86, 72, -40, 112]); // Guest places Emerald block
    ccHost.ad.applyGuestInput(gInp, 1);
    assert.equal(ccHost.reg._testGetBlock(86, 72, -40), 112, 'Host must receive Guest Emerald block edit (112)');
    const hSt2 = ccHost.ad.packHostState();
    ccGuest.ad.applyHostState(hSt2, 1);
    assert.equal(ccGuest.reg._testGetBlock(86, 72, -40), 112, 'Guest must have synced world edits');
    assert.equal(ccHost.reg.getDebugState().remotePlayerCount, 1, 'Host must see 1 live remote friend in 3D');
    assert.equal(ccGuest.reg.getDebugState().remotePlayerCount, 1, 'Guest must see 1 live remote friend in 3D');
    assert.equal(ccHost.reg.getDebugState().remotePlayers['1'].name, 'Daddy', 'Host must see Guest real name Daddy');
    assert.equal(ccGuest.reg.getDebugState().remotePlayers['0'].name, 'Cole', 'Guest must see Host real name Cole');
    // 🥊 CONSENT-BASED ONLINE PVP PUNCHING: punch your friend to hurt them ONLY if THAT person turned Allow Punch ON!
    {
        // Both start SAFE (pvpConsent = false); Guest CAN toggle their own Allow Punch button (never host-locked!)
        assert.equal(ccHost.sb.CubeCraftActions.getPvpConsent(), false, 'Host Allow Punch must start OFF (safe by default)');
        assert.equal(ccGuest.sb.CubeCraftActions.getPvpConsent(), false, 'Guest Allow Punch must start OFF (safe by default)');
        assert.equal(ccGuest.sb.document.getElementById('btn-cc-pvp').disabled, false, 'Guest must ALWAYS be allowed to toggle their own Allow Punch consent');
        ccHost.reg._testSetHealthHunger(10, 10);
        ccGuest.reg._testSetHealthHunger(10, 10);
        // Host tries to punch Guest while Guest has Allow Punch OFF -> Guest must NOT get hurt!
        assert.equal(ccHost.reg._testPunchRemotePlayer(1), true, 'Aiming at friend must hit friend raycast');
        ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
        assert.equal(ccGuest.reg.getDebugState().hearts, 10, 'Guest with Allow Punch OFF must take 0 damage when punched');
        assert.equal(ccGuest.reg.getDebugState().pvpHitsTaken, 0, 'Guest with Allow Punch OFF must record 0 PvP hits taken');
        // Guest turns Allow Punch ON -> Host punches Guest -> Guest gets hurt (and repeated polls NEVER double-hurt!)
        assert.equal(ccGuest.sb.CubeCraftActions.togglePvpConsent(true), true, 'Guest must turn Allow Punch ON');
        ccHost.ad.applyGuestInput(ccGuest.ad.packGuestInput(), 1);
        assert.equal(ccHost.reg.getDebugState().remotePlayers['1'].pvpConsent, true, 'Host must sync Guest Allow Punch ON');
        assert.equal(ccHost.reg._testPunchRemotePlayer(1), true, 'Host must punch willing Guest');
        const hStateWithPunch = ccHost.ad.packHostState();
        ccGuest.ad.applyHostState(hStateWithPunch, 1);
        const guestHeartsAfter1 = ccGuest.reg.getDebugState().hearts;
        assert.ok(guestHeartsAfter1 < 10, `Guest with Allow Punch ON must get hurt when punched (hearts=${guestHeartsAfter1})`);
        assert.equal(ccGuest.reg.getDebugState().pvpHitsTaken, 1, 'Guest must record exactly 1 PvP hit');
        ccGuest.ad.applyHostState(hStateWithPunch, 1); // duplicate poll must be deduplicated!
        assert.equal(ccGuest.reg.getDebugState().hearts, guestHeartsAfter1, 'Repeated sync poll must NEVER apply the same punch twice');
        // Meanwhile Host STILL has Allow Punch OFF -> Guest punching Host must NOT hurt Host!
        assert.equal(ccGuest.reg._testPunchRemotePlayer(0), true, 'Guest aiming at Host hits Host raycast');
        ccHost.ad.applyGuestInput(ccGuest.ad.packGuestInput(), 1);
        assert.equal(ccHost.reg.getDebugState().hearts, 10, 'Host with Allow Punch OFF must stay at full 10 hearts when punched by Guest');
        assert.equal(ccHost.reg.getDebugState().pvpHitsTaken, 0, 'Host with Allow Punch OFF must record 0 PvP hits taken');
        // Host turns Allow Punch ON -> Guest punches Host -> Host gets hurt!
        assert.equal(ccHost.sb.CubeCraftActions.togglePvpConsent(true), true, 'Host must turn Allow Punch ON');
        ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
        assert.equal(ccGuest.reg.getDebugState().remotePlayers['0'].pvpConsent, true, 'Guest must sync Host Allow Punch ON');
        assert.equal(ccGuest.reg._testPunchRemotePlayer(0), true, 'Guest must punch willing Host');
        ccHost.ad.applyGuestInput(ccGuest.ad.packGuestInput(), 1);
        assert.ok(ccHost.reg.getDebugState().hearts < 10, `Host with Allow Punch ON must get hurt when punched by Guest (hearts=${ccHost.reg.getDebugState().hearts})`);
        assert.equal(ccHost.reg.getDebugState().pvpHitsTaken, 1, 'Host must record 1 PvP hit taken');
        // Guest turns Allow Punch OFF again -> Host punches Guest -> Guest is immediately protected again!
        assert.equal(ccGuest.sb.CubeCraftActions.togglePvpConsent(false), false, 'Guest must turn Allow Punch OFF');
        ccHost.ad.applyGuestInput(ccGuest.ad.packGuestInput(), 1);
        assert.equal(ccHost.reg._testPunchRemotePlayer(1), true, 'Host punch ray hits protected Guest');
        ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
        assert.equal(ccGuest.reg.getDebugState().hearts, guestHeartsAfter1, 'Turning Allow Punch OFF must immediately protect Guest from further punches');
        assert.equal(ccGuest.reg.getDebugState().pvpHitsTaken, 1, 'Protected Guest pvpHitsTaken must not increment');
        ccHost.sb.CubeCraftActions.togglePvpConsent(false);

        // 🧭 FRIEND FINDER ARROW BUTTON: toggle ON/OFF and verify live directional arrow angle + direction toward online friend!
        {
            const hostFF = ccHost.sb.CubeCraftActions;
            assert.equal(ccHost.reg.getDebugState().friendFinderOn, false, 'Friend Finder Arrow must start OFF');
            assert.equal(hostFF.toggleFriendFinder(true), true, 'Clicking Find Friend button must turn Friend Arrow ON');
            assert.equal(ccHost.reg.getDebugState().friendFinderOn, true, 'Debug state must report friendFinderOn=true');
            // Place Host at (0, 76, 0) facing North (yaw=0 -> forward -Z, right +X) and Guest 20 blocks East at (20, 80, 0)
            ccHost.reg._testMove(0.5, 76, 0.5, 0, 0);
            ccGuest.reg._testMove(20.5, 80, 0.5, 0, 0);
            ccHost.ad.applyGuestInput(ccGuest.ad.packGuestInput(), 1);
            const ptrRight = hostFF.getFriendPointerInfo();
            assert.equal(ptrRight.length, 1, 'Friend Finder must track the connected online friend');
            assert.equal(ptrRight[0].name, 'Daddy', 'Friend Finder must display exact friend name');
            assert.ok(ptrRight[0].dist >= 19 && ptrRight[0].dist <= 22, `Friend Finder must measure exact distance (~20.4m, got ${ptrRight[0].dist})`);
            assert.equal(ptrRight[0].dy, 4, 'Friend Finder must report +4 blocks elevation difference');
            assert.equal(ptrRight[0].direction, 'Turn Right', `Friend East while facing North must report Turn Right (got ${ptrRight[0].direction})`);
            // Turn Host to face East (yaw = -PI/2 -> forward +X) -> arrow points Straight Ahead!
            ccHost.reg._testMove(0.5, 76, 0.5, -Math.PI / 2, 0);
            const ptrAhead = hostFF.getFriendPointerInfo()[0];
            assert.equal(ptrAhead.direction, 'Ahead', `Facing friend directly must report Ahead (got ${ptrAhead.direction})`);
            assert.ok(Math.abs(ptrAhead.angleRad) < 0.2, `Facing friend directly must have arrow angle ~0 rad (got ${ptrAhead.angleRad})`);
            // Turn Host to face West (yaw = +PI/2 -> forward -X) -> arrow points Behind You!
            ccHost.reg._testMove(0.5, 76, 0.5, Math.PI / 2, 0);
            const ptrBehind = hostFF.getFriendPointerInfo()[0];
            assert.equal(ptrBehind.direction, 'Behind You', `Facing away from friend must report Behind You (got ${ptrBehind.direction})`);
            assert.equal(hostFF.toggleFriendFinder(false), false, 'Clicking Find Friend button again must turn Friend Arrow OFF');
            assert.equal(ccHost.reg.getDebugState().friendFinderOn, false, 'Debug state must report friendFinderOn=false');
        }

        // 🏃‍♂️🐷🐔 LIVE REMOTE MOVEMENT & 100% SHARED AUTHORITATIVE MOBS (Host & Guest ALWAYS see each other moving AND see the exact same Pigs, Chickens & mobs!)
        {
            // 1) Host walks 5 blocks East -> Guest MUST see Host smoothly move to the new position (never frozen!)
            ccHost.reg._testMove(1.5, 76, 1.5, 0, 0);
            ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
            for (let s = 0; s < 12; s++) ccGuest.reg._testStep(0.05);
            const hPosBefore = ccGuest.reg.getDebugState().remotePlayers['0'];
            ccHost.reg._testMove(6.5, 76, 1.5, -0.6, 0);
            ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
            for (let s = 0; s < 16; s++) ccGuest.reg._testStep(0.05);
            const hPosAfter = ccGuest.reg.getDebugState().remotePlayers['0'];
            assert.ok(hPosAfter.x > hPosBefore.x + 3.8 && Math.abs(hPosAfter.x - 6.5) < 0.6, `Guest must see Host move smoothly from ${hPosBefore.x} to ~6.5 (got ${hPosAfter.x})`);

            // 2) Guest walks 6 blocks North -> Host MUST see Guest smoothly move to the new position!
            ccGuest.reg._testMove(2.5, 76, 3.5, 0, 0);
            ccHost.ad.applyGuestInput(ccGuest.ad.packGuestInput(), 1);
            for (let s = 0; s < 12; s++) ccHost.reg._testStep(0.05);
            const gPosBefore = ccHost.reg.getDebugState().remotePlayers['1'];
            ccGuest.reg._testMove(2.5, 76, -2.5, 0.4, 0);
            ccHost.ad.applyGuestInput(ccGuest.ad.packGuestInput(), 1);
            for (let s = 0; s < 16; s++) ccHost.reg._testStep(0.05);
            const gPosAfter = ccHost.reg.getDebugState().remotePlayers['1'];
            assert.ok(gPosAfter.z < gPosBefore.z - 4.5 && Math.abs(gPosAfter.z - (-2.5)) < 0.6, `Host must see Guest move smoothly from ${gPosBefore.z} to ~-2.5 (got ${gPosAfter.z})`);

            // 3) Shared Mobs: Host spawns a Pig -> Guest MUST see the EXACT same mob list (same Pig count, Chicken count & positions — NO phantom local mobs!)
            ccHost.sb.CubeCraftActions.setMode('creative');
            ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
            const hostPigsBefore = ccHost.reg.getDebugState().animals.filter(a => a.type === 'pig').length;
            assert.equal(ccHost.reg._testUseSpawnEgg('egg_pig'), true, 'Host spawning a Pig must succeed');
            const hostStMobs = ccHost.ad.packHostState();
            assert.ok(Array.isArray(hostStMobs.mobs) && hostStMobs.mobs.length >= 1, 'packHostState must include authoritative shared mobs array');
            ccGuest.ad.applyHostState(hostStMobs, 1);
            for (let s = 0; s < 12; s++) ccGuest.reg._testStep(0.05);
            const hostAnimals1 = ccHost.reg.getDebugState().animals;
            const guestAnimals1 = ccGuest.reg.getDebugState().animals;
            assert.equal(guestAnimals1.filter(a => a.type === 'pig').length, hostAnimals1.filter(a => a.type === 'pig').length, 'Guest must see the EXACT same number of Pigs as Host');
            assert.ok(guestAnimals1.filter(a => a.type === 'pig').length > hostPigsBefore, 'Host-spawned Pig must appear on Guest screen');
            assert.equal(guestAnimals1.filter(a => a.type === 'chicken').length, hostAnimals1.filter(a => a.type === 'chicken').length, 'Guest must see the EXACT same number of Chickens as Host (no phantom local Chickens!)');

            // 4) Guest uses a Chicken Spawn Egg -> relayed to Host -> BOTH Host & Guest see the EXACT same new Chicken!
            const hostChickensBefore = hostAnimals1.filter(a => a.type === 'chicken').length;
            assert.equal(ccGuest.reg._testUseSpawnEgg('egg_chicken'), true, 'Guest spawning a Chicken must succeed');
            ccHost.ad.applyGuestInput(ccGuest.ad.packGuestInput(), 1);
            const hostChickensAfter = ccHost.reg.getDebugState().animals.filter(a => a.type === 'chicken').length;
            assert.equal(hostChickensAfter, hostChickensBefore + 1, 'Host must receive Guest-spawned Chicken so both see it!');
            ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
            assert.equal(ccGuest.reg.getDebugState().animals.filter(a => a.type === 'chicken').length, hostChickensAfter, 'Guest and Host must agree on exact Chicken count after round-trip sync');
        }

        // 🎁 GIVE ITEMS BUTTON: Host & Guest can give food, blocks, tools, or any item to each other in Survival & Creative!
        ccHost.sb.CubeCraftActions.setMode('survival');
        ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
        ccHost.reg._testResetSurvivalInventory();
        ccGuest.reg._testResetSurvivalInventory();
        ccHost.reg._testGiveItem('steak', 5);
        ccHost.reg._testGiveItem('b_6', 10);
        ccGuest.reg._testGiveItem('apple', 3);
        const gift1 = ccHost.sb.CubeCraftActions.giveItem(1, 'steak', 3);
        assert.equal(gift1.ok && gift1.qty === 3 && gift1.itemKey === 'steak', true, 'Host giving 3 Steak to Guest must succeed');
        assert.equal(ccHost.sb.CubeCraftActions.getInventoryState().inv.steak, 2, 'Host Steak count must drop from 5 to 2 after giving 3');
        const hostStateWithGift = ccHost.ad.packHostState();
        ccGuest.ad.applyHostState(hostStateWithGift, 1);
        assert.equal(ccGuest.sb.CubeCraftActions.getInventoryState().inv.steak, 3, 'Guest must receive exact 3 Steak from Host');
        ccGuest.ad.applyHostState(hostStateWithGift, 1);
        assert.equal(ccGuest.sb.CubeCraftActions.getInventoryState().inv.steak, 3, 'Duplicate state packet must NOT double-grant gifted Steak');
        const gift2 = ccGuest.sb.CubeCraftActions.giveItem(0, 'apple', 2);
        assert.equal(gift2.ok && gift2.qty === 2 && gift2.itemKey === 'apple', true, 'Guest giving 2 Apples to Host must succeed');
        assert.equal(ccGuest.sb.CubeCraftActions.getInventoryState().inv.apple, 1, 'Guest Apple count must drop from 3 to 1 after giving 2');
        ccHost.ad.applyGuestInput(ccGuest.ad.packGuestInput(), 1);
        assert.equal(ccHost.sb.CubeCraftActions.getInventoryState().inv.apple, 2, 'Host must receive exact 2 Apples from Guest');
        assert.equal(ccGuest.sb.CubeCraftActions.giveItem(0, 'diamond', 1).ok, false, 'Cannot give an unowned item in Survival');
    }
    // Leaving online match restores Guest's solo mode buttons!
    ccHost.ad.onStopMatch();
    ccGuest.ad.onStopMatch();
    assert.equal(ccGuest.sb.document.getElementById('btn-cc-survival').disabled, false, 'Leaving online match must re-enable Guest mode buttons for solo play');

    // 👕 CubeCraft Skins Wardrobe: free starters (Green/Blue/Red shirts, Orange/Brown/Green shorts, Black/Brown/White shoes), buyable ~400-coin Shirts, Long Pants in all colors, Shoes & online 3D sync!
    {
        const w0 = ccHost.sb.CubeCraftActions.getWardrobeState();
        for (const freeId of ['face_classic', 'face_cool', 'face_happy', 'face_ninja', 'shirt_green', 'shirt_blue', 'shirt_red', 'shorts_orange', 'shorts_brown', 'shorts_green', 'shoes_black', 'shoes_brown', 'shoes_white']) {
            assert.ok(w0.owned.includes(freeId), `Starter skin ${freeId} must be owned for free at start`);
        }
        assert.ok(w0.catalog.faces.length >= 10, `Must offer rich selectable faces (>=10, got ${w0.catalog.faces.length})`);
        assert.equal(w0.customFaceCost, 700, 'Custom Face Drawer must cost strictly 700 coins');
        assert.equal(w0.customFaceUnlocked, false, 'Custom Face Drawer must start locked until unlocked for 700 coins');
        assert.equal(w0.customOutfitCost, 100000, 'Custom Clothes Designer (Shirt, Pants & Shoes) must cost strictly 100,000 coins');
        assert.equal(w0.customOutfitUnlocked, false, 'Custom Clothes Designer must start locked until unlocked for 100,000 coins');
        const longPants = w0.catalog.pants.filter(p => p.style === 'long');
        assert.ok(longPants.length >= 10, `Must offer Long Pants in all different colors (>=10, got ${longPants.length})`);
        assert.ok(longPants.every(p => p.cost >= 380 && p.cost <= 450), 'Long Pants must cost around 400 coins');
        assert.ok(w0.catalog.shirts.filter(s => s.cost > 0).every(s => s.cost >= 380 && s.cost <= 450), 'Buyable Shirts must cost around 400 coins');
        assert.ok(w0.catalog.shoes.filter(s => s.cost > 0).every(s => s.cost >= 380 && s.cost <= 450), 'Buyable Shoes must cost around 400 coins');
        // Switching free starters (including free faces!) costs 0 coins
        ccHost.sb.localStorage.setItem('cube_arcade_coins', '100');
        assert.equal(ccHost.sb.CubeCraftActions.selectSkin('faces', 'face_cool').ok, true, 'Switching to free Cool Shades face must succeed');
        assert.equal(ccHost.sb.CubeCraftActions.selectSkin('shirts', 'shirt_red').ok, true, 'Switching to free Red Shirt must succeed');
        assert.equal(ccHost.sb.CubeCraftActions.selectSkin('pants', 'shorts_green').ok, true, 'Switching to free Green Shorts must succeed');
        assert.equal(ccHost.sb.CubeCraftActions.selectSkin('shoes', 'shoes_white').ok, true, 'Switching to free White Shoes must succeed');
        assert.equal(ccHost.sb.localStorage.getItem('cube_arcade_coins'), '100', 'Free starters must cost 0 coins');
        // Insufficient coins must block buying Long Pants & unlocking 700-coin Face Drawer cleanly
        const failBuy = ccHost.sb.CubeCraftActions.selectSkin('pants', 'pants_purple');
        assert.equal(failBuy.ok, false, 'Buying Purple Long Pants with only 100 coins must be blocked');
        const failFaceDraw = ccHost.sb.CubeCraftActions.unlockFaceDrawer();
        assert.equal(failFaceDraw.ok, false, 'Unlocking 700-coin Custom Face Drawer with only 100 coins must be blocked');
        assert.equal(ccHost.sb.CubeCraftActions.setCustomFacePixel(2, 2, '6'), false, 'Drawing pixels before unlocking Face Drawer must be blocked');
        assert.equal(ccHost.sb.localStorage.getItem('cube_arcade_coins'), '100', 'Failed purchases must spend 0 coins');
        // With 2600 coins, buying a preset Face (300), Shirt (400), Long Pants (400), Shoes (390) & unlocking Custom Face Drawer (700) deducts exact coins!
        ccHost.sb.localStorage.setItem('cube_arcade_coins', '2600');
        const buyFace = ccHost.sb.CubeCraftActions.selectSkin('faces', 'face_robot');
        const buyShirt = ccHost.sb.CubeCraftActions.selectSkin('shirts', 'shirt_purple');
        const buyPants = ccHost.sb.CubeCraftActions.selectSkin('pants', 'pants_blue');
        const buyShoes = ccHost.sb.CubeCraftActions.selectSkin('shoes', 'shoes_red');
        assert.equal(buyFace.ok && buyFace.purchased, true, 'Buying Cyber Robot face must succeed');
        assert.equal(buyShirt.ok && buyShirt.purchased, true, 'Buying Purple Shirt must succeed');
        assert.equal(buyPants.ok && buyPants.purchased, true, 'Buying Blue Long Pants must succeed');
        assert.equal(buyShoes.ok && buyShoes.purchased, true, 'Buying Red Sneakers must succeed');
        const unlockDraw = ccHost.sb.CubeCraftActions.unlockFaceDrawer();
        assert.equal(unlockDraw.ok && unlockDraw.purchased && unlockDraw.cost === 700, true, 'Unlocking Custom Face Drawer must succeed for exact 700 coins');
        assert.equal(Number(ccHost.sb.localStorage.getItem('cube_arcade_coins')), 2600 - 300 - 400 - 400 - 390 - 700, 'Coins must deduct exact 300 + 400 + 400 + 390 + 700 = 2190');
        // Draw custom pixels on the 8x8 face, switch to preset face & back to My Drawn Face for FREE!
        assert.equal(ccHost.sb.CubeCraftActions.fillCustomFace('a'), true, 'Filling custom face with Cyan must work after unlock');
        assert.equal(ccHost.sb.CubeCraftActions.setCustomFacePixel(2, 3, '6'), true, 'Painting red pixel at (2,3) must work');
        assert.equal(ccHost.sb.CubeCraftActions.setCustomFacePixel(5, 3, '6'), true, 'Painting red pixel at (5,3) must work');
        const drawnGrid = ccHost.sb.CubeCraftActions.getWardrobeState().customFace;
        assert.equal(drawnGrid.length, 64, 'Custom drawn face must be an exact 8x8 (64-char) pixel grid');
        assert.equal(drawnGrid[3 * 8 + 2], '6', 'Painted pixel (2,3) must be saved as Red (6)');
        assert.equal(drawnGrid[3 * 8 + 5], '6', 'Painted pixel (5,3) must be saved as Red (6)');
        // Switching to a preset face and back to Custom Drawn Face costs 0 extra coins!
        const coinsAfterUnlock = ccHost.sb.localStorage.getItem('cube_arcade_coins');
        assert.equal(ccHost.sb.CubeCraftActions.selectSkin('faces', 'face_robot').ok, true, 'Switching back to owned Cyber Robot face must work');
        assert.equal(ccHost.sb.CubeCraftActions.equipCustomFace().ok, true, 'Re-equipping My Drawn Face must work for free');
        assert.equal(ccHost.sb.localStorage.getItem('cube_arcade_coins'), coinsAfterUnlock, 'Re-equipping Custom Drawn Face must cost 0 extra coins');
        const w1 = ccHost.sb.CubeCraftActions.getWardrobeState();
        assert.equal(w1.face, 'face_custom', 'My Drawn Face must be equipped');
        assert.equal(w1.customFaceUnlocked, true, 'customFaceUnlocked must stay true');
        assert.equal(w1.shirt, 'shirt_purple', 'Purple Shirt must be equipped');
        assert.equal(w1.pants, 'pants_blue', 'Blue Long Pants must be equipped');
        assert.equal(w1.shoes, 'shoes_red', 'Red Sneakers must be equipped');
        // Verify online 3D sync carries exact outfit AND custom drawn face between Host and Guest!
        ccHost.ad.onStartMatch({ role: 'host', roster: roster2, matchId: 'm-cc-skin', mySlot: 0 });
        ccGuest.ad.onStartMatch({ role: 'guest', roster: roster2, matchId: 'm-cc-skin', mySlot: 1 });
        ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
        const hostSkinSeenByGuest = ccGuest.reg.getDebugState().remotePlayers['0'].skin;
        assert.equal(hostSkinSeenByGuest.face, 'face_custom', 'Guest must see Host custom drawn face in 3D');
        assert.equal(hostSkinSeenByGuest.customFace, drawnGrid, 'Guest must receive exact 64-char drawn pixel face from Host');
        assert.equal(hostSkinSeenByGuest.shirt, 'shirt_purple', 'Guest must see Host Purple Shirt in 3D');
        assert.equal(hostSkinSeenByGuest.pants, 'pants_blue', 'Guest must see Host Blue Long Pants in 3D');
        assert.equal(hostSkinSeenByGuest.shoes, 'shoes_red', 'Guest must see Host Red Sneakers in 3D');

        // ✅ "Done" button saves drawn face to Face Collection, resets canvas clean, and lets you make another & another & another!
        const done1 = ccHost.sb.CubeCraftActions.finishCustomFace();
        assert.equal(done1.ok && done1.count === 1, true, 'Pressing Done must save Face #1 to your Face Collection');
        assert.equal(done1.grid, drawnGrid, 'Saved Face #1 must preserve exact 64-char pixel drawing');
        assert.equal(ccHost.sb.CubeCraftActions.getWardrobeState().face, done1.id, 'Pressing Done must equip the newly saved face right away');
        assert.equal(ccHost.sb.CubeCraftActions.getWardrobeState().customFace, '0'.repeat(64), 'Pressing Done must clear the drawing canvas so you can draw another one immediately');
        // Draw Face #2 -> press Done
        assert.equal(ccHost.sb.CubeCraftActions.fillCustomFace('d'), true, 'Must draw Face #2 after clicking Done');
        assert.equal(ccHost.sb.CubeCraftActions.setCustomFacePixel(1, 2, '2'), true, 'Painting pixel on Face #2 must work');
        const grid2 = ccHost.sb.CubeCraftActions.getWardrobeState().customFace;
        const done2 = ccHost.sb.CubeCraftActions.finishCustomFace('Robot King');
        assert.equal(done2.ok && done2.count === 2 && done2.name === 'Robot King', true, 'Pressing Done a 2nd time must add Face #2 to collection');
        assert.equal(ccHost.sb.CubeCraftActions.getWardrobeState().customFace, '0'.repeat(64), 'Canvas must reset clean again after Face #2');
        // Draw Face #3 -> press Done
        assert.equal(ccHost.sb.CubeCraftActions.fillCustomFace('8'), true, 'Must draw Face #3 after clicking Done');
        assert.equal(ccHost.sb.CubeCraftActions.setCustomFacePixel(4, 4, '3'), true, 'Painting pixel on Face #3 must work');
        const grid3 = ccHost.sb.CubeCraftActions.getWardrobeState().customFace;
        const done3 = ccHost.sb.CubeCraftActions.finishCustomFace();
        assert.equal(done3.ok && done3.count === 3, true, 'Pressing Done a 3rd time must add Face #3 to collection');
        const colState = ccHost.sb.CubeCraftActions.getWardrobeState();
        assert.equal(colState.customFaces.length, 3, 'All 3 custom faces must stay saved in the Face Collection');
        assert.equal(colState.customFaces[0].grid, drawnGrid, 'Face #1 grid must remain unchanged');
        assert.equal(colState.customFaces[1].grid, grid2, 'Face #2 grid must remain unchanged');
        assert.equal(colState.customFaces[2].grid, grid3, 'Face #3 grid must remain unchanged');
        // Switch back to saved Face #1 for free AND verify 3D online sync sends Face #1's exact grid!
        assert.equal(ccHost.sb.CubeCraftActions.selectSkin('faces', done1.id).ok, true, 'Must switch back to saved Face #1 anytime');
        // 🏷️ Name & rename any saved custom face after making it!
        assert.equal(ccHost.sb.CubeCraftActions.openRenameCustomFace(done1.id), true, 'Opening rename UI for saved Face #1 must succeed');
        assert.equal(ccHost.sb.CubeCraftActions.getWardrobeState().renamingFaceId, done1.id, 'Wardrobe must track which saved face is being renamed');
        assert.equal(ccHost.sb.CubeCraftActions.renameCustomFace(done1.id, '   ').ok, false, 'Empty/whitespace custom face name must be rejected');
        const ren1 = ccHost.sb.CubeCraftActions.renameCustomFace(done1.id, '  Super   Cole  ');
        assert.equal(ren1.ok && ren1.id === done1.id && ren1.name === 'Super Cole', true, 'Renaming saved Face #1 must tidy spaces and return the new name');
        assert.equal(ccHost.sb.CubeCraftActions.getWardrobeState().renamingFaceId, null, 'Renaming must close the inline rename state after saving');
        assert.equal(ccHost.sb.CubeCraftActions.getWardrobeState().activeFace.name, 'Super Cole', 'Equipped active face info must reflect the new name immediately');
        const savedWardrobeRaw = JSON.parse(ccHost.sb.localStorage.getItem('cube_cubecraft_wardrobe_v1'));
        assert.equal(savedWardrobeRaw.customFaces.find(cf => cf.id === done1.id).name, 'Super Cole', 'Renamed custom face must persist in localStorage');
        assert.equal(ccHost.sb.CubeCraftActions.openRenameCustomFace(done3.id), true, 'Opening rename UI for Face #3 must work');
        assert.equal(ccHost.sb.CubeCraftActions.cancelRenameCustomFace(), true, 'Canceling custom face rename must succeed');
        assert.equal(ccHost.sb.CubeCraftActions.getWardrobeState().renamingFaceId, null, 'Canceling rename must clear renamingFaceId');
        const renLong = ccHost.sb.CubeCraftActions.renameCustomFace(done3.id, '123456789012345678901234567890');
        assert.equal(renLong.ok && renLong.name.length === 24, true, 'Custom face names longer than 24 chars must clamp cleanly to 24 chars');
        ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
        assert.equal(ccGuest.reg.getDebugState().remotePlayers['0'].skin.customFace, drawnGrid, '3D online sync must show the exact selected saved Face #1');
        assert.equal(ccHost.sb.CubeCraftActions.deleteCustomFace(done2.id), true, 'Must delete a saved custom face cleanly');
        assert.equal(ccHost.sb.CubeCraftActions.getWardrobeState().customFaces.length, 2, 'Collection count must drop to 2 after deleting Face #2');

        // 📐 CUSTOM ?x? SQUARE FRAME PICKER FOR FACE DRAWER (4x4 less detail <-> 16x16 / 32x32 high detail + typed "?x?" parsing + 3D sync!)
        {
            const fCC = ccHost.sb.CubeCraftActions;
            assert.equal(fCC.setCustomFaceGridSize('2x2').ok, false, 'Sizes smaller than 4x4 must be rejected');
            assert.equal(fCC.setCustomFaceGridSize('99x99').ok, false, 'Sizes larger than 32x32 must be rejected');
            assert.equal(fCC.setCustomFaceGridSize('banana').ok, false, 'Invalid frame text must be rejected');
            // Type "16x16" for MORE details!
            const sz16 = fCC.setCustomFaceGridSize('16x16');
            assert.equal(sz16.ok && sz16.size === 16 && sz16.pixels === 256, true, 'Typing "16x16" must resize Face Drawer to exact 16x16 (256 squares)');
            assert.equal(fCC.getWardrobeState().customFaceSize, 16, 'Wardrobe must track active 16x16 face frame size');
            assert.equal(fCC.setCustomFacePixel(15, 14, '6'), true, 'Painting high-detail pixel at (15,14) on 16x16 frame must work');
            assert.equal(fCC.setCustomFacePixel(16, 0, '6'), false, 'Out-of-bounds pixel (16,0) on 16x16 frame must be rejected');
            const hiResGrid = fCC.getWardrobeState().customFace;
            assert.equal(hiResGrid.length, 256, '16x16 custom face must be exact 256 chars');
            assert.equal(hiResGrid[14 * 16 + 15], '6', 'High-detail pixel (15,14) must be saved as Red (6)');
            const doneHi = fCC.finishCustomFace('Ultra 16x16');
            assert.equal(doneHi.ok && doneHi.size === 16 && doneHi.grid === hiResGrid, true, 'Done must save 16x16 high-detail face cleanly');
            assert.equal(fCC.getWardrobeState().customFace.length, 256, 'Fresh canvas after Done must stay at chosen 16x16 size');
            // Verify 3D online sync carries exact 16x16 custom face (256 chars) cleanly!
            ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
            assert.equal(ccGuest.reg.getDebugState().remotePlayers['0'].skin.customFace, hiResGrid, '3D online sync must transmit exact 16x16 high-detail face');
            // Type "4×4" for LESS details (chunky retro 16-square frame!)
            const sz4 = fCC.setCustomFaceGridSize('4×4');
            assert.equal(sz4.ok && sz4.size === 4 && sz4.pixels === 16, true, 'Typing "4×4" must resize Face Drawer to exact 4x4 (16 squares)');
            assert.equal(fCC.setCustomFacePixel(3, 3, 'a'), true, 'Painting pixel (3,3) on 4x4 frame must work');
            assert.equal(fCC.setCustomFacePixel(4, 0, 'a'), false, 'Out-of-bounds pixel (4,0) on 4x4 frame must be rejected');
            const lowResGrid = fCC.getWardrobeState().customFace;
            assert.equal(lowResGrid.length, 16, '4x4 custom face must be exact 16 chars');
            const doneLow = fCC.finishCustomFace('Chunky 4x4');
            assert.equal(doneLow.ok && doneLow.size === 4 && doneLow.grid === lowResGrid, true, 'Done must save 4x4 low-detail face cleanly');
            ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
            assert.equal(ccGuest.reg.getDebugState().remotePlayers['0'].skin.customFace, lowResGrid, '3D online sync must transmit exact 4x4 face too');
            // Type plain number "12" (without x) -> sets 12x12 cleanly, test Undo + Edit saved face, then restore 8x8!
            assert.equal(fCC.setCustomFaceGridSize('12').size, 12, 'Typing plain number "12" must set 12x12 square frame');
            assert.equal(fCC.undoCustomFace(), true, 'Face Drawer Undo must restore previous 4x4 frame cleanly');
            assert.equal(fCC.getWardrobeState().customFaceSize, 4, 'After Undo, Face Drawer must be back at 4x4');
            assert.equal(fCC.editCustomFace(doneHi.id), true, 'Editing saved 16x16 face must load it back into the editor');
            assert.equal(fCC.getWardrobeState().customFaceSize, 16, 'Loaded 16x16 face must restore 16x16 frame size');
            assert.equal(fCC.setCustomFaceGridSize(8).size, 8, 'Restoring classic 8x8 square frame must work');
        }

        // ✂️🎨 CUSTOM OUTFIT DESIGNER (100,000 💰 unlocks Shirt, Pants & Shoes ALL AT ONCE): locked until paid, then unlimited custom Shirts, Pants/Shorts & Shoes + 3D Online sync!
        {
            const hostCC = ccHost.sb.CubeCraftActions;
            // 0) Must start locked & block designing Shirt, Pants or Shoes when coins < 100,000!
            assert.equal(hostCC.getWardrobeState().customOutfitUnlocked, false, 'Clothes Designer must start locked before paying 100,000 coins');
            ccHost.sb.localStorage.setItem('cube_arcade_coins', '50000');
            const failOutfitUnlock = hostCC.unlockOutfitDesigner();
            assert.equal(failOutfitUnlock.ok, false, 'Unlocking Clothes Designer with only 50,000 coins must be blocked');
            assert.equal(failOutfitUnlock.reason, 'coins', 'Failed Clothes Designer unlock must report coins');
            assert.equal(hostCC.getWardrobeState().customOutfitUnlocked, false, 'Clothes Designer must remain locked after failed unlock');
            assert.equal(hostCC.setOutfitDesignerSlot('shirt'), false, 'Locked Clothes Designer must block switching to Shirt designer');
            assert.equal(hostCC.fillCustomOutfit('shirt', '6'), false, 'Locked Clothes Designer must block painting Shirt');
            assert.equal(hostCC.fillCustomOutfit('pants', '9'), false, 'Locked Clothes Designer must block painting Pants');
            assert.equal(hostCC.fillCustomOutfit('shoes', 'a'), false, 'Locked Clothes Designer must block painting Shoes');
            assert.equal(hostCC.finishCustomOutfit('shirt', 'Blocked Tee').ok, false, 'Locked Clothes Designer must block saving custom clothes');
            assert.equal(Number(ccHost.sb.localStorage.getItem('cube_arcade_coins')), 50000, 'Blocked Clothes Designer attempts must deduct 0 coins');
            // Pay 100,000 coins ONCE -> unlocks Shirt, Pants & Shoes ALL AT ONCE!
            ccHost.sb.localStorage.setItem('cube_arcade_coins', '100410');
            const unlockOutfitRes = hostCC.unlockOutfitDesigner();
            assert.equal(unlockOutfitRes.ok && unlockOutfitRes.purchased && unlockOutfitRes.cost === 100000, true, 'Paying 100,000 coins must unlock Clothes Designer (Shirt, Pants & Shoes all at once)');
            assert.equal(hostCC.getWardrobeState().customOutfitUnlocked, true, 'customOutfitUnlocked must now be true');
            assert.equal(Number(ccHost.sb.localStorage.getItem('cube_arcade_coins')), 410, 'Unlocking Clothes Designer must deduct exact 100,000 coins');
            const savedAfterOutfitUnlock = JSON.parse(ccHost.sb.localStorage.getItem('cube_cubecraft_wardrobe_v1'));
            assert.equal(savedAfterOutfitUnlock.customOutfitUnlocked, true, 'customOutfitUnlocked must persist in localStorage');
            const coinsBeforeDesign = ccHost.sb.localStorage.getItem('cube_arcade_coins');
            // 1) Design Custom Shirt -> click Done
            assert.equal(hostCC.setOutfitDesignerSlot('shirt'), true, 'Must switch outfit designer to Shirt once unlocked');
            assert.equal(hostCC.fillCustomOutfit('shirt', '6'), true, 'Must fill custom shirt canvas with Red');
            assert.equal(hostCC.setCustomOutfitPixel('shirt', 3, 3, '8'), true, 'Must paint gold star center on custom shirt');
            assert.equal(hostCC.setCustomOutfitPixel('shirt', 4, 3, '8'), true, 'Must paint gold star pixel on custom shirt');
            const shirtGrid1 = hostCC.getWardrobeState().customDrafts.shirt;
            const doneSh1 = hostCC.finishCustomOutfit('shirt', 'Fire Tee');
            assert.equal(doneSh1.ok && doneSh1.count === 1 && doneSh1.name === 'Fire Tee', true, 'Saving custom Shirt via Done must succeed');
            assert.equal(hostCC.getWardrobeState().shirt, doneSh1.id, 'Saved custom Shirt must auto-equip');
            assert.equal(doneSh1.grid, shirtGrid1, 'Saved custom Shirt must preserve exact 64-char pixel design');
            // 2) Design Custom Pants (Shorts style!) -> click Done, then design a 2nd Long Pants -> click Done
            assert.equal(hostCC.setOutfitDesignerSlot('pants'), true, 'Must switch outfit designer to Pants (unlocked together with Shirt & Shoes)');
            assert.equal(hostCC.setCustomPantsStyle('shorts'), 'shorts', 'Must select Shorts style for custom Pants');
            assert.equal(hostCC.fillCustomOutfit('pants', '9'), true, 'Must fill custom shorts with Green');
            assert.equal(hostCC.setCustomOutfitPixel('pants', 2, 2, '3'), true, 'Must paint white stripe on custom shorts');
            const pantsGrid1 = hostCC.getWardrobeState().customDrafts.pants;
            const donePa1 = hostCC.finishCustomOutfit('pants', 'Jungle Shorts');
            assert.equal(donePa1.ok && donePa1.count === 1 && donePa1.style === 'shorts', true, 'Saving custom Shorts via Done must preserve shorts style');
            assert.equal(hostCC.setCustomPantsStyle('long'), 'long', 'Must switch to Long Pants style for 2nd design');
            assert.equal(hostCC.fillCustomOutfit('pants', 'c'), true, 'Must fill 2nd custom pants with Purple');
            const donePa2 = hostCC.finishCustomOutfit('pants', 'Galaxy Jeans');
            assert.equal(donePa2.ok && donePa2.count === 2 && donePa2.style === 'long', true, 'Saving 2nd custom Long Pants must add to collection');
            // 3) Design Custom Shoes -> click Done
            assert.equal(hostCC.setOutfitDesignerSlot('shoes'), true, 'Must switch outfit designer to Shoes (unlocked together with Shirt & Pants)');
            assert.equal(hostCC.fillCustomOutfit('shoes', 'a'), true, 'Must fill custom shoes with Cyan');
            assert.equal(hostCC.setCustomOutfitPixel('shoes', 4, 5, '8'), true, 'Must paint gold lightning bolt on custom shoes');
            const shoesGrid1 = hostCC.getWardrobeState().customDrafts.shoes;
            const doneSo1 = hostCC.finishCustomOutfit('shoes', 'Turbo Kicks');
            assert.equal(doneSo1.ok && doneSo1.count === 1 && doneSo1.name === 'Turbo Kicks', true, 'Saving custom Shoes via Done must succeed');
            assert.equal(ccHost.sb.localStorage.getItem('cube_arcade_coins'), coinsBeforeDesign, 'Once unlocked for 100,000 coins, designing unlimited Shirt, Pants & Shoes must cost 0 extra coins');
            // Switch back to Jungle Shorts and verify live 3D online sync carries exact customShirt, customPants, customPantsStyle & customShoes!
            assert.equal(hostCC.selectSkin('pants', donePa1.id).ok, true, 'Must switch back to saved Jungle Shorts anytime');
            ccGuest.ad.applyHostState(ccHost.ad.packHostState(), 1);
            const syncedOutfit = ccGuest.reg.getDebugState().remotePlayers['0'].skin;
            assert.equal(syncedOutfit.shirt, 'shirt_custom', 'Guest must see Host custom Shirt');
            assert.equal(syncedOutfit.customShirt, shirtGrid1, 'Guest must receive exact 64-char custom Shirt design');
            assert.equal(syncedOutfit.pants, 'pants_custom', 'Guest must see Host custom Pants');
            assert.equal(syncedOutfit.customPants, pantsGrid1, 'Guest must receive exact 64-char custom Shorts design');
            assert.equal(syncedOutfit.customPantsStyle, 'shorts', 'Guest must receive exact Shorts style');
            assert.equal(syncedOutfit.shoes, 'shoes_custom', 'Guest must see Host custom Shoes');
            assert.equal(syncedOutfit.customShoes, shoesGrid1, 'Guest must receive exact 64-char custom Shoes design');
            // Upgrade check: Custom Outfit ?x? frame (16x16), Undo & Edit saved outfit!
            assert.equal(hostCC.setCustomOutfitGridSize('shirt', '16x16').size, 16, 'Outfit Designer must support 16x16 high-detail Shirt frame');
            assert.equal(hostCC.setCustomOutfitPixel('shirt', 14, 15, '8'), true, 'Painting (14,15) on 16x16 Shirt must work');
            assert.equal(hostCC.undoCustomOutfit('shirt'), true, 'Outfit Designer Undo must step back cleanly');
            assert.equal(hostCC.editCustomOutfit('shirt', doneSh1.id), true, 'Editing saved Fire Tee must load it into the designer');
            assert.equal(hostCC.setCustomOutfitGridSize('shirt', 8).size, 8, 'Restoring Shirt frame to 8x8 must work');
            // 🎨🌈 7-LEVEL COLOR SHADE PICKER (Mega Light -> Super Light -> Light -> Base -> Dark -> Super Dark -> Mega Dark for EVERY Skins color!)
            {
                const redShades = hostCC.getColorShades('6');
                assert.equal(redShades.length, 7, 'Pressing Red must expose all 7 light-to-dark shades');
                assert.deepEqual(
                    Array.from(redShades, s => s.name),
                    ['Mega Light Red', 'Super Light Red', 'Light Red', 'Red', 'Dark Red', 'Super Dark Red', 'Mega Dark Red'],
                    'Red shades must follow exact Mega Light -> Super Light -> Light -> Red -> Dark -> Super Dark -> Mega Dark order'
                );
                const lumOf = (hex) => {
                    const h = hex.replace('#', '');
                    return 0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16);
                };
                for (let si = 0; si < redShades.length - 1; si++) {
                    assert.ok(lumOf(redShades[si].hex) > lumOf(redShades[si + 1].hex), `Shade ${redShades[si].name} (${redShades[si].hex}) must be brighter than ${redShades[si + 1].name} (${redShades[si + 1].hex})`);
                }
                const wShadeCheck = hostCC.getWardrobeState();
                assert.equal(Object.keys(wShadeCheck.paletteMap).length, 112, '16 base colors x 7 shades must expose 112 usable palette colors');
                // Face Drawer: press Red -> select Mega Light Red -> paint pixel (2,2) -> verify exact shade token & hex persist!
                assert.equal(hostCC.selectFaceColorFamily('6'), true, 'Pressing Red in Face Drawer must open Red shades');
                assert.equal(hostCC.getWardrobeState().activeFaceShadeFamily, '6', 'Face Drawer active shade family must be Red (6)');
                assert.equal(hostCC.selectFaceShade('mega_light'), true, 'Selecting Mega Light Red in Face Drawer must succeed');
                assert.equal(hostCC.getWardrobeState().activeFaceColor.name, 'Mega Light Red', 'Active Face color must be Mega Light Red');
                assert.equal(hostCC.setCustomFacePixel(2, 2), true, 'Painting pixel (2,2) with Mega Light Red must succeed');
                const faceAfterShade = hostCC.getWardrobeState();
                const faceSzNow = faceAfterShade.customFaceSize || 8;
                const paintedFaceTok = faceAfterShade.customFace[2 * faceSzNow + 2];
                assert.equal(paintedFaceTok, redShades[0].idx, 'Painted Face pixel must store exact Mega Light Red shade token');
                assert.equal(faceAfterShade.paletteMap[paintedFaceTok], redShades[0].hex, 'Painted Mega Light Red token must resolve to Mega Light Red hex');
                // Outfit Designer: press Red -> select Super Dark Red -> fill custom Shirt -> verify active shirt hex becomes Super Dark Red, then test Mega Dark Red too!
                assert.equal(hostCC.selectOutfitColorFamily('6'), true, 'Pressing Red in Outfit Designer must open Red shades');
                assert.equal(hostCC.getWardrobeState().activeOutfitShadeFamily, '6', 'Outfit Designer active shade family must be Red (6)');
                assert.equal(hostCC.selectOutfitShade('super_dark'), true, 'Selecting Super Dark Red in Outfit Designer must succeed');
                assert.equal(hostCC.fillCustomOutfit('shirt'), true, 'Filling custom Shirt with Super Dark Red must succeed');
                assert.equal(hostCC.getWardrobeState().activeOutfit.shirt.hex, redShades[5].hex, 'Custom Shirt active hex must match Super Dark Red');
                assert.equal(hostCC.selectOutfitShade('mega_dark'), true, 'Selecting Mega Dark Red in Outfit Designer must succeed');
                assert.equal(hostCC.setCustomOutfitPixel('shirt', 0, 0), true, 'Painting Shirt pixel (0,0) with Mega Dark Red must succeed');
                assert.equal(hostCC.getWardrobeState().customDrafts.shirt[0], redShades[6].idx, 'Shirt pixel (0,0) must store exact Mega Dark Red shade token');
            }
            // Delete 2nd custom pants cleanly & restore normal non-custom outfit before Rainbow tests
            assert.equal(hostCC.deleteCustomOutfit('pants', donePa2.id), true, 'Must delete saved custom Pants cleanly');
            assert.equal(hostCC.getWardrobeState().customOutfits.pants.length, 1, 'Custom Pants count must drop to 1 after deletion');
            assert.equal(hostCC.selectSkin('shirts', 'shirt_purple').ok, true, 'Must switch cleanly from custom Shirt back to preset Shirt');
            assert.equal(hostCC.selectSkin('pants', 'pants_blue').ok, true, 'Must switch cleanly from custom Pants back to preset Pants');
            assert.equal(hostCC.selectSkin('shoes', 'shoes_red').ok, true, 'Must switch cleanly from custom Shoes back to preset Shoes');
        }

        ccHost.ad.onStopMatch();
        ccGuest.ad.onStopMatch();

        // 🌈⚡ RAINBOW OUTFITS (Rainbow Shirt + Rainbow Pants = Stronger & Harder to Kill; Rainbow Shoes = 2x Walk Speed; Rainbow-Only Escalating Upgrades & Exact Level Selector!)
        const rbCC = ccHost.sb.CubeCraftActions;
        const rbReg = ccHost.reg;
        assert.ok(w0.catalog.shirts.some(s => s.id === 'shirt_rainbow' && s.rainbow), 'Rainbow Shirt must exist');
        assert.ok(w0.catalog.pants.some(p => p.id === 'pants_rainbow' && p.rainbow), 'Rainbow Pants must exist');
        assert.ok(w0.catalog.shoes.some(s => s.id === 'shoes_rainbow' && s.rainbow), 'Rainbow Shoes must exist');
        // Non-rainbow outfit gets 0 rainbow buffs and CANNOT be upgraded!
        const nonRb = rbCC.getRainbowStats();
        assert.equal(nonRb.attackMult, 1, 'Non-rainbow outfit must have 1x attack');
        assert.equal(nonRb.defenseReduction, 0, 'Non-rainbow outfit must have 0% rainbow defense');
        assert.equal(nonRb.speedMult, 1, 'Non-rainbow shoes must have 1x walk speed');
        assert.equal(rbCC.upgradeRainbow('shirt').ok, false, 'Cannot upgrade Rainbow Shirt before buying it');
        assert.equal(rbCC.upgradeRainbow('pants').ok, false, 'Cannot upgrade Rainbow Pants before buying it');
        assert.equal(rbCC.upgradeRainbow('shoes').ok, false, 'Cannot upgrade Rainbow Shoes before buying it');
        assert.equal(rbCC.upgradeRainbow('hat').ok, false, 'Non-rainbow/invalid slot must never upgrade');
        // Measure baseline walk distance & baseline damage taken on flat ground in Survival (non-rainbow!)
        rbCC.setMode('survival');
        rbReg._testSetGodMode(false);
        rbReg._testUnequipArmor('helmet'); rbReg._testUnequipArmor('chestplate'); rbReg._testUnequipArmor('leggings'); rbReg._testUnequipArmor('boots');
        for (let dx = -3; dx <= 3; dx++) for (let dz = -25; dz <= 5; dz++) {
            rbReg._testSetBlock(dx, 70, dz, 3);
            for (let y = 71; y <= 75; y++) rbReg._testSetBlock(dx, y, dz, 0);
        }
        rbReg._testMove(0.5, 71.001, 0.5, 0, 0);
        rbCC.setMoveDir(1, 0);
        for (let s = 0; s < 10; s++) rbReg._testStep(0.05);
        rbCC.setMoveDir(0, 0);
        const normalWalkDist = Math.abs(rbReg.getDebugState().player.z - 0.5);
        rbReg._testSetHealthHunger(10, 10);
        const normalHit = rbReg._testDamagePlayer(4, 'Normal Test');
        const normalAtk = rbReg._testPlayerAttackDmg(10);
        assert.equal(normalHit.lost, 4, 'Baseline 4-heart hit without Rainbow outfit must deal 4 damage');
        assert.equal(normalAtk, 10, 'Baseline attack without Rainbow outfit must deal 10');

        // Buy all 3 Rainbow pieces (450 each = 1350 coins) -> Lv 1 active!
        ccHost.sb.localStorage.setItem('cube_arcade_coins', '50000');
        assert.equal(rbCC.selectSkin('shirts', 'shirt_rainbow').ok, true, 'Buying Rainbow Shirt must succeed');
        assert.equal(rbCC.selectSkin('pants', 'pants_rainbow').ok, true, 'Buying Rainbow Pants must succeed');
        assert.equal(rbCC.selectSkin('shoes', 'shoes_rainbow').ok, true, 'Buying Rainbow Shoes must succeed');
        const rbLv1 = rbCC.getRainbowStats();
        assert.equal(rbLv1.speedMult, 2.0, 'Rainbow Shoes Lv 1 must give EXACT 2x walk speed');
        assert.equal(rbLv1.attackMult, 2.0, 'Rainbow Shirt Lv 1 + Rainbow Pants Lv 1 must double attack strength (2x)');
        assert.equal(rbLv1.defenseReduction, 0.40, 'Rainbow Shirt Lv 1 + Rainbow Pants Lv 1 must grant 40% damage reduction');
        // Verify REAL 2x walk speed in player physics!
        rbReg._testMove(0.5, 71.001, 0.5, 0, 0);
        rbCC.setMoveDir(1, 0);
        for (let s = 0; s < 10; s++) rbReg._testStep(0.05);
        rbCC.setMoveDir(0, 0);
        const rbLv1WalkDist = Math.abs(rbReg.getDebugState().player.z - 0.5);
        const walkRatio = rbLv1WalkDist / Math.max(0.01, normalWalkDist);
        assert.ok(Math.abs(walkRatio - 2.0) < 0.08, `Rainbow Shoes Lv 1 must walk 2x faster in real physics (got ${walkRatio.toFixed(2)}x: ${normalWalkDist.toFixed(2)} -> ${rbLv1WalkDist.toFixed(2)})`);
        // Verify REAL stronger attack + harder to kill at Lv 1!
        rbReg._testSetHealthHunger(10, 10);
        const rbLv1Hit = rbReg._testDamagePlayer(4, 'Rainbow Lv1 Test');
        assert.ok(rbLv1Hit.lost < normalHit.lost, `Rainbow Shirt+Pants Lv 1 must reduce incoming damage (${normalHit.lost} -> ${rbLv1Hit.lost})`);
        assert.equal(rbReg._testPlayerAttackDmg(10), 20, 'Rainbow Shirt+Pants Lv 1 must raise 10 dmg -> 20 dmg');

        // Cannot select a level you haven't bought yet!
        assert.equal(rbCC.setRainbowLevel('shoes', 2).ok, false, 'Cannot select Lv 2 Shoes before buying Lv 2');
        assert.equal(rbCC.setRainbowLevel('shirt', 5).ok, false, 'Cannot select Lv 5 Shirt before buying Lv 5');

        // Upgrades get strictly MORE AND MORE EXPENSIVE (600 < 1200 < 2400 < 4800) up to MAX Lv 5!
        const expectedCosts = [600, 1200, 2400, 4800];
        for (const slot of ['shirt', 'pants', 'shoes']) {
            let prevCost = 0;
            for (let i = 0; i < expectedCosts.length; i++) {
                const up = rbCC.upgradeRainbow(slot);
                assert.equal(up.ok, true, `Upgrading ${slot} to Lv ${i + 2} must succeed`);
                assert.equal(up.cost, expectedCosts[i], `${slot} Lv ${i + 2} must cost ${expectedCosts[i]} coins`);
                assert.ok(up.cost > prevCost, `${slot} upgrades must get more expensive each level`);
                prevCost = up.cost;
            }
            assert.equal(rbCC.upgradeRainbow(slot).ok, false, `Cannot upgrade ${slot} past MAX Lv 5`);
        }
        const rbMax = rbCC.getRainbowStats();
        assert.equal(rbMax.attackMult, 9.0, 'MAX Lv 5 Rainbow Shirt + Pants must grant 9x attack strength');
        assert.equal(rbMax.defenseReduction, 0.90, 'MAX Lv 5 Rainbow Shirt + Pants must grant 90% damage reduction');
        assert.equal(rbMax.speedMult, 4.5, 'MAX Lv 5 Rainbow Shoes must grant 4.5x walk speed');
        rbReg._testSetHealthHunger(10, 10);
        const rbLv5Hit = rbReg._testDamagePlayer(4, 'Rainbow Lv5 Test');
        assert.ok(rbLv5Hit.lost < rbLv1Hit.lost, `MAX Lv 5 Rainbow Shirt+Pants must be way harder to kill than Lv 1 (${rbLv1Hit.lost} -> ${rbLv5Hit.lost})`);
        assert.equal(rbReg._testPlayerAttackDmg(10), 90, 'MAX Lv 5 Rainbow Shirt+Pants must deal 90 dmg (9x)');

        // Exact Level Selector: if MAX Lv 5 feels too strong/fast/boring, dial back to ANY exact bought level (e.g. Lv 2 Shirt, Lv 1 Pants, Lv 1 Shoes, or OFF Lv 0)!
        assert.equal(rbCC.setRainbowLevel('shirt', 2).ok, true, 'Must select exact bought Lv 2 for Rainbow Shirt');
        assert.equal(rbCC.setRainbowLevel('pants', 1).ok, true, 'Must select exact bought Lv 1 for Rainbow Pants');
        assert.equal(rbCC.setRainbowLevel('shoes', 1).ok, true, 'Must select exact bought Lv 1 for Rainbow Shoes');
        const rbDialed = rbCC.getRainbowStats();
        assert.equal(rbDialed.attackMult, 2.5, 'Dialed Lv 2 Shirt (+1.0) + Lv 1 Pants (+0.5) must give exact 2.5x attack');
        assert.equal(rbDialed.defenseReduction, 0.50, 'Dialed Lv 2 Shirt (30%) + Lv 1 Pants (20%) must give exact 50% defense');
        assert.equal(rbDialed.speedMult, 2.0, 'Dialed Lv 1 Rainbow Shoes must drop back to exact 2.0x walk speed');
        assert.equal(rbDialed.maxLevels.shoes, 5, 'Dialing active level down must NEVER lose your bought Lv 5 unlock');
        // Can dial back UP to Lv 4 or Lv 5 anytime for 0 coins, or OFF (Lv 0) for pure cosmetic look!
        const coinsPreDial = ccHost.sb.localStorage.getItem('cube_arcade_coins');
        assert.equal(rbCC.setRainbowLevel('shoes', 0).ok, true, 'Must allow Lv 0 (cosmetic only) for Rainbow Shoes');
        assert.equal(rbCC.getRainbowStats().speedMult, 1.0, 'Lv 0 Rainbow Shoes must walk at normal 1x speed');
        assert.equal(rbCC.setRainbowLevel('shoes', 4).ok, true, 'Must allow switching back up to bought Lv 4 anytime');
        assert.equal(rbCC.getRainbowStats().speedMult, 3.75, 'Lv 4 Rainbow Shoes must give exact 3.75x walk speed');
        assert.equal(ccHost.sb.localStorage.getItem('cube_arcade_coins'), coinsPreDial, 'Switching between already-bought levels must cost 0 coins');
        // Switching back to non-rainbow shoes immediately removes Rainbow speed boost!
        assert.equal(rbCC.selectSkin('shoes', 'shoes_black').ok, true, 'Switching back to normal Black Shoes must succeed');
        assert.equal(rbCC.getRainbowStats().speedMult, 1.0, 'Non-rainbow shoes must never get Rainbow Shoes speed boost');
    }

    // 🎒 MINECRAFT-STYLE INVENTORY OVERFLOW + HOTBAR SWITCHING (Survival & Creative + Save/Load!)
    {
        CC.setMode('survival');
        reg._testResetInventory();
        const firstNine = ['b_1', 'b_2', 'b_3', 'b_4', 'b_6', 'coal', 'iron', 'gold', 'apple'];
        for (let i = 0; i < firstNine.length; i++) {
            const r = reg._testAddItem(firstNine[i], 2);
            assert.equal(r.zone, 'hotbar', `Item #${i + 1} (${firstNine[i]}) must fit into bottom hotbar slot ${i}`);
            assert.equal(r.idx, i, `Item #${i + 1} must fill slot ${i}`);
            assert.equal(r.overflowed, false, 'Items 1..9 must not overflow when hotbar has space');
        }
        assert.equal(CC.getInventoryState().bagUsed, 0, 'Inventory bag must still be empty at 9/9 hotbar items');
        // Picking up more of an item already on the hotbar stacks without overflowing
        const stackHot = reg._testAddItem('b_1', 5);
        assert.equal(stackHot.zone, 'hotbar', 'Stacking existing hotbar item must stay in hotbar');
        assert.equal(CC.getInventoryState().inv.b_1, 7, 'Existing hotbar item count must stack to 7');
        assert.equal(CC.getInventoryState().bagUsed, 0, 'Stacking existing hotbar item must NOT use an inventory slot');

        // Hotbar is FULL (9/9) -> 10th, 11th, 12th items MUST overflow into the Inventory Bag without overwriting hotbar!
        const ov1 = reg._testAddItem('diamond', 3);
        const ov2 = reg._testAddItem('emerald', 2);
        const ov3 = reg._testAddItem('b_22', 1);
        assert.equal(ov1.zone, 'bag', '10th item must overflow into Inventory Bag');
        assert.equal(ov1.overflowed, true, '10th item must report overflowed=true');
        assert.equal(ov2.zone, 'bag', '11th item must overflow into Inventory Bag');
        assert.equal(ov3.zone, 'bag', '12th item must overflow into Inventory Bag');
        let invSt = CC.getInventoryState();
        assert.deepEqual(invSt.hotbar, firstNine, 'Overflowing items must NEVER overwrite existing 9 bottom hotbar slots');
        assert.equal(invSt.bag[0], 'diamond', 'First overflow item must go into Inventory slot 0');
        assert.equal(invSt.bag[1], 'emerald', 'Second overflow item must go into Inventory slot 1');
        assert.equal(invSt.bag[2], 'b_22', 'Third overflow item must go into Inventory slot 2');
        assert.equal(invSt.bagUsed, 3, 'Inventory bag must report 3 occupied slots');
        assert.ok(invSt.bagCapacity >= 27, 'Inventory bag must have at least 27 Minecraft-style slots');
        // Stacking more of an item already in the Inventory Bag keeps it in that bag slot
        const stackBag = reg._testAddItem('diamond', 4);
        assert.equal(stackBag.zone, 'bag', 'More Diamonds must stack into existing Inventory slot');
        assert.equal(CC.getInventoryState().inv.diamond, 7, 'Diamond count in Inventory must stack to 7');
        assert.equal(CC.getInventoryState().bagUsed, 3, 'Stacking into Inventory must not duplicate slots');

        // Switch an Inventory item (diamond @ bag[0]) with a Bottom Hotbar item (b_3 @ hotbar[2])!
        const sw1 = CC.swapInventorySlots('bag', 0, 'hotbar', 2);
        assert.equal(sw1.ok && sw1.changed, true, 'Switching Inventory item with Hotbar item must succeed');
        invSt = CC.getInventoryState();
        assert.equal(invSt.hotbar[2], 'diamond', 'Diamond must move from Inventory into Hotbar slot 3');
        assert.equal(invSt.bag[0], 'b_3', 'Stone (b_3) must switch from Hotbar slot 3 into Inventory slot 1');
        assert.equal(invSt.inv.diamond, 7, 'Diamond stack count must stay intact after switching');
        assert.equal(invSt.inv.b_3, 2, 'Stone stack count must stay intact after switching');

        // Move a Hotbar item (apple @ hotbar[8]) into an EMPTY Inventory slot (bag[5]), freeing hotbar slot 9!
        const swEmpty = CC.swapInventorySlots('hotbar', 8, 'bag', 5);
        assert.equal(swEmpty.ok && swEmpty.changed, true, 'Moving Hotbar item into empty Inventory slot must succeed');
        invSt = CC.getInventoryState();
        assert.equal(invSt.hotbar[8], null, 'Hotbar slot 9 must become empty after moving Apple to Inventory');
        assert.equal(invSt.bag[5], 'apple', 'Apple must land in exact Inventory slot 6');
        assert.equal(invSt.bagUsed, 4, 'Inventory bag must now have 4 items');

        // Picking up a new item while Hotbar has an open slot fills that open Hotbar slot first!
        const fitBack = reg._testAddItem('wool', 2);
        assert.equal(fitBack.zone, 'hotbar', 'New item must fill the open Hotbar slot first');
        assert.equal(fitBack.idx, 8, 'New item must fill empty Hotbar slot 9');
        assert.equal(fitBack.overflowed, false, 'Must not overflow when Hotbar has an empty slot');

        // Rearrange two Hotbar slots (slot 1 <-> slot 3)
        assert.equal(CC.swapInventorySlots('hotbar', 0, 'hotbar', 2).ok, true, 'Must switch two Hotbar slots');
        assert.equal(CC.getInventoryState().hotbar[0], 'diamond', 'Diamond must move to Hotbar slot 1');
        assert.equal(CC.getInventoryState().hotbar[2], 'b_1', 'Grass must move to Hotbar slot 3');

        // Quick-Move (Shift-Click / Quick Switch) from Inventory -> Hotbar & Hotbar -> Inventory
        CC.selectSlot(0);
        const qm1 = CC.quickMoveInventorySlot('bag', 1); // emerald -> hotbar[0] (swaps diamond -> bag[1])
        assert.equal(qm1.ok && qm1.changed, true, 'Quick-move from Inventory to full Hotbar must switch cleanly');
        invSt = CC.getInventoryState();
        assert.equal(invSt.hotbar[0], 'emerald', 'Emerald must quick-switch into selected Hotbar slot 1');
        assert.equal(invSt.bag[1], 'diamond', 'Displaced Diamond must move into Inventory slot 2');
        const qm2 = CC.quickMoveInventorySlot('hotbar', 0); // emerald -> first empty bag slot
        assert.equal(qm2.ok && qm2.changed, true, 'Quick-move from Hotbar to Inventory must succeed');
        invSt = CC.getInventoryState();
        assert.equal(invSt.hotbar[0], null, 'Hotbar slot 1 must become empty after quick-moving to Inventory');
        assert.ok(invSt.bag.includes('emerald'), 'Emerald must move into Inventory Bag');

        // Consuming the last count of an item in the Inventory clears it from the Inventory Bag cleanly
        assert.equal(reg._testConsumeItem('b_22', 1), true, 'Must consume TNT (b_22) stored in Inventory');
        assert.equal(CC.getInventoryState().bag.includes('b_22'), false, 'Depleted item must be removed from Inventory Bag');

        // Tidy Bag compacts gaps in Inventory Backpack without touching Hotbar!
        const tidyCount = CC.tidyInventoryBag();
        assert.ok(tidyCount >= 2, 'Tidy Bag must report compacted items');
        assert.equal(CC.getInventoryState().bag[0] !== null && CC.getInventoryState().bag[1] !== null, true, 'Tidy Bag must compact Inventory items to the front slots');

        // 🗑️ DELETE (throw away): frees a slot held by a useless tool/food so
        // the player is never stuck "cooked" with a full inventory that
        // cannot take new blocks. Every copy of the tapped type goes.
        {
            const fillLast = reg._testAddItem('b_178', 1);
            assert.equal(fillLast.zone, 'hotbar', 'Pickup must fill the last empty Hotbar slot');
            assert.equal(CC.getInventoryState().hotbar.filter(k => k).length, 9, 'Hotbar must be full (9/9) before the Delete test');
            const delHotIdx = 4;
            const delKey = CC.getInventoryState().hotbar[delHotIdx];
            assert.ok(delKey && (CC.getInventoryState().inv[delKey] || 0) >= 1, 'Delete target slot must hold a real counted item');
            assert.equal(CC.deleteInventorySlotItem('hotbar', delHotIdx), true, 'Survival Delete must succeed on a filled slot');
            const afterDel = CC.getInventoryState();
            assert.equal(afterDel.inv[delKey] || 0, 0, 'Deleted item count must drop to zero (every copy thrown away)');
            assert.equal(afterDel.hotbar.includes(delKey), false, 'Deleted item must leave the Hotbar layout');
            assert.equal(afterDel.bag.includes(delKey), false, 'Deleted item must leave the Inventory Bag too');
            assert.equal(afterDel.hotbar[delHotIdx], null, 'Freed hotbar slot must be empty');
            assert.equal(CC.deleteInventorySlotItem('hotbar', delHotIdx), false, 'Deleting an empty slot must be a safe no-op');
            assert.equal(CC.deleteInventorySlotItem('nowhere', 0), false, 'Deleting an invalid zone must be a safe no-op');
            const refill = reg._testAddItem('b_29', 1);
            assert.equal(refill.zone, 'hotbar', 'New pickup must fill the freed hotbar slot instead of overflowing to the Bag');
            assert.equal(refill.idx, delHotIdx, 'New pickup must land in the exact freed slot');
            assert.equal(CC.getInventoryState().hotbar[delHotIdx], 'b_29', 'Freed slot must now hold the new item');
            // The Delete BUTTON must double-check every time (source-level UI
            // contract: first press arms, explicit Yes deletes, Keep cancels).
            const ccDelSrc = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8');
            assert.ok(ccDelSrc.includes('function deleteInventorySlotItem'), 'CubeCraft must expose a real delete/throw-away inventory action');
            assert.ok(ccDelSrc.includes('data-inv-delete-yes') && ccDelSrc.includes('✅ Yes, Delete') && ccDelSrc.includes('data-inv-delete-no') && ccDelSrc.includes('✕ Keep it'), 'Inventory Delete must double-check with Yes, Delete / Keep it confirmation every time');
            assert.ok(ccDelSrc.includes('invDeleteConfirmSlot'), 'Inventory Delete must require the armed double-check state before deleting');
        }

        // Save & reload preserves BOTH Hotbar AND Inventory Bag slot layouts!
        const snapBeforeSave = CC.getInventoryState();
        const savedInvWorld = CC.save(true);
        assert.ok(savedInvWorld && Array.isArray(savedInvWorld.survivalBag), 'Saved world must persist survivalBag');
        assert.equal(reg._testLoadWorld(savedInvWorld.id), true, 'Reloading saved world must succeed');
        const snapAfterLoad = CC.getInventoryState();
        assert.deepEqual(snapAfterLoad.hotbar, snapBeforeSave.hotbar, 'Reloaded world must keep exact Hotbar slots');
        assert.deepEqual(snapAfterLoad.bag, snapBeforeSave.bag, 'Reloaded world must keep exact Inventory Bag slots');

        // Creative Mode: starts with ALL 9 bottom hotbar squares completely EMPTY (null); once filled, 10th block overflows into Creative Inventory Bag + switching works!
        assert.equal(Core.CREATIVE_DEFAULT_HOTBAR.length, 9, 'Creative default hotbar must have 9 slots');
        assert.equal(Core.CREATIVE_DEFAULT_HOTBAR.every(s => s === null), true, 'Creative Mode must start with ALL 9 bottom hotbar squares completely empty (nothing pre-filled)');
        const freshCreativeW = reg._testCreateWorld('Fresh Empty Creative', 'creative', 'normal');
        assert.ok(freshCreativeW && freshCreativeW.id, 'Must create fresh Creative world');
        assert.equal(CC.getInventoryState().hotbar.every(s => s === null), true, 'Fresh Creative world must start with ALL 9 bottom hotbar squares empty');
        CC.setMode('creative');
        // Fill all 9 Creative hotbar squares first, then test overflow on slot 0!
        const nineBlocks = ['b_1', 'b_6', 'b_16', 'wool', 'b_22', 'b_14', 'b_30', 'b_11', 'b_178'];
        for (let i = 0; i < 9; i++) {
            CC.selectSlot(i);
            assert.equal(CC.equipCreativeBlock(nineBlocks[i]), true, `Equipping ${nineBlocks[i]} in empty Creative slot ${i + 1} must succeed`);
        }
        CC.selectSlot(0);
        const oldCreativeSlot0 = CC.getInventoryState().hotbar[0];
        assert.equal(CC.equipCreativeBlock('b_29'), true, 'Creative equip Oak Chest must succeed');
        let cSt = CC.getInventoryState();
        assert.equal(cSt.hotbar[0], 'b_29', 'Oak Chest must equip in Creative Hotbar slot 1');
        assert.ok(cSt.bag.includes(oldCreativeSlot0), `Displaced Creative block (${oldCreativeSlot0}) must move safely into Creative Inventory Bag`);
        assert.equal(CC.equipCreativeBlock('b_166', { toBag: true }), true, 'Creative +Bag must send Oak Door straight into Creative Inventory');
        cSt = CC.getInventoryState();
        assert.ok(cSt.bag.includes('b_166'), 'Oak Door must appear in Creative Inventory Bag');
        const doorBagIdx = cSt.bag.indexOf('b_166');
        const oldSlot1 = cSt.hotbar[1];
        assert.equal(CC.swapInventorySlots('bag', doorBagIdx, 'hotbar', 1).ok, true, 'Creative Hotbar <-> Inventory switch must succeed');
        cSt = CC.getInventoryState();
        assert.equal(cSt.hotbar[1], 'b_166', 'Oak Door must switch into Creative Hotbar slot 2');
        assert.equal(cSt.bag[doorBagIdx], oldSlot1, 'Old Creative Hotbar slot 2 block must switch into Creative Inventory');
        assert.equal(CC.clearCreativeSlot('hotbar', 1), true, 'Creative Clear Slot must empty Hotbar slot 2');
        assert.equal(CC.getInventoryState().hotbar[1], null, 'Cleared Creative Hotbar slot 2 must be null');
        assert.equal(CC.deleteInventorySlotItem('hotbar', 0), true, 'Creative Delete must clear the tapped layout slot');
        assert.equal(CC.getInventoryState().hotbar[0], null, 'Creative Delete must empty Hotbar slot 1');
        reg._testDeleteWorld(freshCreativeW.id);
    }

    // 🧰 SURVIVAL CRAFTING TABLE RULE: Without a Crafting Table in Survival, the ONLY block you can craft is a 🧰 Crafting Table (b_17); ALL other items REQUIRE a placed Crafting Table!
    {
        const handOnlyRecipes = Core.RECIPES.filter(Core.isHandCraftableRecipe);
        assert.equal(handOnlyRecipes.length, 1, 'Strictly ONLY 1 recipe (Crafting Table) may be hand-craftable without a Crafting Table');
        assert.equal(handOnlyRecipes[0].id, 'table', 'The sole hand-craftable recipe must be id="table"');
        assert.equal(handOnlyRecipes[0].out, 'b_17', 'The sole hand-craftable recipe must output Crafting Table (b_17)');

        CC.setMode('survival');
        reg._testResetSurvivalInventory();
        assert.equal(CC.isUsingCraftingTable(), false, 'Survival must NOT start at a Crafting Table');
        assert.equal(CC.craftRecipe('table'), false, 'Hand-crafting a Crafting Table with 0 wood/planks must fail');

        // 1) Hand-craft Crafting Table from 1 Oak Log (no Crafting Table needed!)
        reg._testGiveItem('b_4', 4);
        assert.equal(CC.openCraft(), true, 'Pressing Craft without a Crafting Table in Survival opens Hand Crafting (Crafting Table only)');
        assert.equal(CC.isUsingCraftingTable(), false, 'Opening Craft without a placed Crafting Table must NOT unlock full table crafting');
        assert.equal(CC.craftRecipe('planks'), false, 'Survival must BLOCK crafting Oak Planks without a placed Crafting Table');
        assert.equal(CC.getInventoryState().inv.b_4, 4, 'Blocked planks craft must NOT consume Oak Logs');
        assert.equal(CC.getInventoryState().inv.b_6 || 0, 0, 'Blocked planks craft must NOT produce Oak Planks');
        assert.equal(CC.craftRecipe('table'), true, 'Survival MUST allow crafting a Crafting Table without a Crafting Table (from 1 Oak Log)');
        assert.equal(CC.getInventoryState().inv.b_17, 1, 'Hand-crafting a Crafting Table from 1 Oak Log must yield 1 Crafting Table');
        assert.equal(CC.getInventoryState().inv.b_4, 3, 'Hand-crafting a Crafting Table from Oak Log must consume exactly 1 Oak Log');

        // 2) Hand-craft Crafting Table from any other biome log (e.g. Cherry Log) AND from 4 Oak Planks!
        reg._testResetSurvivalInventory();
        reg._testGiveItem('b_63', 1);
        assert.equal(CC.craftRecipe('table'), true, 'Survival MUST allow crafting a Crafting Table from 1 Cherry Log without a Crafting Table');
        assert.equal(CC.getInventoryState().inv.b_17, 1, 'Hand-crafting from Cherry Log must yield 1 Crafting Table');
        assert.equal(CC.getInventoryState().inv.b_63 || 0, 0, 'Hand-crafting from Cherry Log must consume 1 Cherry Log');
        reg._testGiveItem('b_6', 4);
        assert.equal(CC.craftRecipe('table'), true, 'Survival MUST allow crafting a Crafting Table from 4 Oak Planks without a Crafting Table');
        assert.equal(CC.getInventoryState().inv.b_17, 2, 'Hand-crafting from 4 Oak Planks must yield a 2nd Crafting Table');
        assert.equal(CC.getInventoryState().inv.b_6 || 0, 0, 'Hand-crafting from Oak Planks must consume 4 Oak Planks');

        // 3) Opening Inventory without a Crafting Table must STILL block EVERY non-Crafting-Table recipe in Core.RECIPES!
        assert.equal(CC.openInventory(), true, 'Opening Inventory in Survival must still succeed');
        assert.equal(CC.isUsingCraftingTable(), false, 'Opening Inventory alone must NOT unlock Crafting Table in Survival');
        for (const r of Core.RECIPES) {
            if (r.out === 'b_17') continue;
            for (const [ck, need] of Object.entries(r.cost)) reg._testGiveItem(ck, need);
        }
        for (const r of Core.RECIPES) {
            if (r.out === 'b_17') continue;
            assert.equal(CC.craftRecipe(r.id), false, `Recipe "${r.id}" MUST be blocked in Survival without a placed Crafting Table`);
        }

        // 4) Place a real Crafting Table block (17) next to the player and tap/use it -> ALL other items unlock!
        reg._testResetSurvivalInventory();
        reg._testGiveItem('b_4', 4);
        reg._testGiveItem('b_51', 1);
        reg._testGiveItem('b_63', 1);
        reg._testMove(10.5, undefined, 10.5, 0, 0);
        const stAt = reg.getDebugState();
        const tx = Math.floor(stAt.player.x) + 1, ty = Math.floor(stAt.player.y), tz = Math.floor(stAt.player.z);
        reg._testSetBlock(tx, ty, tz, 17);
        // Too far away -> rejected
        reg._testMove(tx + 20, undefined, tz + 20, 0, 0);
        assert.equal(CC.openCraftingTableAt(tx, ty, tz), false, 'Cannot open a Crafting Table from 20+ blocks away');
        // Walk next to Crafting Table -> openCraftingTableAt succeeds & other recipes succeed!
        reg._testMove(tx - 1.5, ty, tz + 0.5, 0, 0);
        assert.equal(CC.openCraftingTableAt(tx, ty, tz), true, 'Tapping/opening a nearby placed Crafting Table in Survival must succeed');
        assert.equal(CC.isUsingCraftingTable(), true, 'Using placed Crafting Table must unlock Survival crafting');
        assert.equal(CC.craftRecipe('planks'), true, 'Crafting Oak Planks at a placed Crafting Table must succeed in Survival');
        assert.equal(CC.getInventoryState().inv.b_6, 4, 'Crafting at the Crafting Table must produce 4 Oak Planks');
        assert.equal(CC.craftRecipe('spruce_planks'), true, 'Crafting Spruce Planks at a placed Crafting Table must succeed');
        assert.equal(CC.craftRecipe('cherry_planks'), true, 'Crafting Cherry Planks at a placed Crafting Table must succeed');
        assert.equal(CC.craftRecipe('sticks'), true, 'Crafting Sticks at a placed Crafting Table must succeed');
        assert.equal(CC.getInventoryState().inv.stick, 4, 'Crafting Sticks at the Crafting Table must produce 4 Sticks');
        // Breaking the Crafting Table immediately revokes crafting for all other items (but Crafting Table itself stays hand-craftable)!
        reg._testSetBlock(tx, ty, tz, 0);
        assert.equal(CC.isUsingCraftingTable(), false, 'Removing the Crafting Table block must immediately revoke Survival table crafting');
        assert.equal(CC.craftRecipe('planks'), false, 'Survival planks crafting must fail again once the Crafting Table block is gone');
        assert.equal(CC.craftRecipe('table'), true, 'Hand-crafting a replacement Crafting Table must still work once the table is gone');
        // Re-place table, open, then close -> crafting other items is blocked again once closed!
        reg._testSetBlock(tx, ty, tz, 17);
        assert.equal(CC.openCraftingTableAt(tx, ty, tz), true, 'Re-opening replaced Crafting Table must succeed');
        assert.equal(CC.closeCraft(), true, 'Closing Crafting Table dialog must succeed');
        assert.equal(CC.isUsingCraftingTable(), false, 'Closing dialog must exit Crafting Table state');
        assert.equal(CC.craftRecipe('planks'), false, 'Cannot craft other items after closing the Crafting Table dialog in Survival');
        // Blast-proof Obsidian (16), Crying Obsidian (120) & Rainbow God Ore (163) against TNT and Creepers!
        reg._testSetBlock(tx + 4, ty, tz + 4, 16);  // Obsidian
        reg._testSetBlock(tx + 5, ty, tz + 4, 120); // Crying Obsidian
        reg._testSetBlock(tx + 6, ty, tz + 4, 163); // Rainbow God Ore
        reg._testSetBlock(tx + 5, ty, tz + 3, 2);   // Dirt (should blow up)
        reg._testDetonateTNTAt(tx + 5, ty, tz + 3);
        assert.equal(reg._testGetBlock(tx + 4, ty, tz + 4), 16, 'Obsidian (16) MUST NOT blow up from TNT');
        assert.equal(reg._testGetBlock(tx + 5, ty, tz + 4), 120, 'Crying Obsidian (120) MUST NOT blow up from TNT');
        assert.equal(reg._testGetBlock(tx + 6, ty, tz + 4), 163, 'Rainbow God Ore (163) MUST NOT blow up from TNT');
        assert.equal(reg._testGetBlock(tx + 5, ty, tz + 3), 0, 'Normal Dirt next to TNT must still blow up');
        reg._testSetBlock(tx + 5, ty, tz + 3, 2);
        reg._testCreeperExplodeAt(tx + 5, ty, tz + 3);
        assert.equal(reg._testGetBlock(tx + 4, ty, tz + 4), 16, 'Obsidian (16) MUST NOT blow up from a Creeper');
        assert.equal(reg._testGetBlock(tx + 5, ty, tz + 4), 120, 'Crying Obsidian (120) MUST NOT blow up from a Creeper');
        assert.equal(reg._testGetBlock(tx + 6, ty, tz + 4), 163, 'Rainbow God Ore (163) MUST NOT blow up from a Creeper');
        assert.equal(reg._testGetBlock(tx + 5, ty, tz + 3), 0, 'Normal Dirt next to Creeper must still blow up');
        // Spawn camp Crafting Table must exist near (0.5, 0.5) so new Survival worlds always have a reachable Crafting Table!
        const newW = CC.makeWorld('CraftTableTest', 'survival', 'normal');
        assert.ok(newW && newW.id, 'Fresh Survival world must create cleanly');
        let foundSpawnTable = false;
        for (const [cx, cz] of [[3, -2], [2, -2], [3, -1], [2, 2], [3, 2], [-2, -2]]) {
            for (let y = 1; y < Core.CH - 1; y++) {
                if (reg._testGetBlock(cx, y, cz) === 17) { foundSpawnTable = true; break; }
            }
            if (foundSpawnTable) break;
        }
        assert.equal(foundSpawnTable, false, 'A fresh world must NOT have a crafting table next to you: you craft your own');
    }

    // 🌊 SLIGHTLY SEE-THROUGH WATER + NO RANDOM SEA LANTERNS UNDER THE SEA!
    {
        assert.ok(Core.WATER_SURFACE_ALPHA >= 0.55 && Core.WATER_SURFACE_ALPHA <= 0.85, `Water alpha must be slightly see-through (0.55..0.85, got ${Core.WATER_SURFACE_ALPHA})`);
        const wOcean = Core.createInfiniteWorld(2026, 'overworld');
        const oz = wOcean.oceanZones[0];
        let seaLanternsUnderSea = 0;
        let oceanWaterBlocks = 0;
        const ozCx = Math.floor(oz.x / Core.CS), ozCz = Math.floor(oz.z / Core.CS);
        let waterMeshFloats = 0;
        let opaqueSeabedFloats = 0;
        for (let dcx = -2; dcx <= 2; dcx++) {
            for (let dcz = -2; dcz <= 2; dcz++) {
                const ch = wOcean.getChunk(ozCx + dcx, ozCz + dcz, true);
                const opaqueMesh = Core.buildChunkMesh(wOcean, ch);
                opaqueSeabedFloats += opaqueMesh.length;
                if (ch.waterMesh) waterMeshFloats += ch.waterMesh.length;
                for (let lx = 0; lx < Core.CS; lx++) {
                    for (let lz = 0; lz < Core.CS; lz++) {
                        for (let y = Core.WATER_Y - 22; y <= Core.WATER_Y; y++) {
                            const bid = ch.vox[(y * Core.CS + lz) * Core.CS + lx];
                            if (bid === 8) oceanWaterBlocks++;
                            if (bid === 126) seaLanternsUnderSea++;
                        }
                    }
                }
            }
        }
        assert.ok(oceanWaterBlocks > 500, `Ocean Bay chunks must contain substantial sea water (got ${oceanWaterBlocks})`);
        assert.equal(seaLanternsUnderSea, 0, `Ocean must NEVER randomly generate Sea Lanterns (126) under the sea (found ${seaLanternsUnderSea})`);
        assert.ok(waterMeshFloats > 0 && waterMeshFloats % 6 === 0, `Ocean chunks must emit separate semi-transparent waterMesh vertices (got ${waterMeshFloats})`);
        assert.ok(opaqueSeabedFloats > 0, 'Ocean chunks must still emit opaque seabed vertices visible through translucent water');
        // Dive under water in the live engine and verify eyeInWater + translucent render pass succeed with zero errors
        reg._testMove(oz.x + 0.5, Core.WATER_Y - 3.5, oz.z + 0.5, 0, -0.2);
        reg._testStep(0.05);
        const uwSt = reg.getDebugState();
        assert.equal(uwSt.eyeInWater, true, 'Diving below WATER_Y in Ocean Bay must set eyeInWater=true');
        assert.equal(uwSt.waterAlpha, Core.WATER_SURFACE_ALPHA, 'Debug state must expose translucent waterAlpha');
    }

    // ☀️🔥 ALL ZOMBIES BURN IN THE SUN + 🦴 BONE-ONLY WOLF TAMING + 🥓 MEAT/FLESH WOLF BREEDING + 🐺 LOYAL FOLLOWING & COMBAT!
    {
        // 1. Item metadata: ONLY Bone has tameWolf=true; Raw Porkchop (Ham), Rotten Flesh & all meats have breedWolf=true!
        const tameItems = Object.keys(Core.ITEMS).filter(k => Core.ITEMS[k] && Core.ITEMS[k].tameWolf);
        assert.deepEqual(tameItems, ['bone'], `ONLY bone may tame a wild wolf (found: ${tameItems.join(', ')})`);
        for (const meatKey of ['raw_porkchop', 'cooked_porkchop', 'raw_meat', 'steak', 'raw_mutton', 'cooked_mutton', 'raw_chicken', 'cooked_chicken', 'rotten_flesh']) {
            assert.equal(Boolean(Core.ITEMS[meatKey] && Core.ITEMS[meatKey].breedWolf), true, `${meatKey} must support breeding tamed wolves (breedWolf=true)`);
            assert.equal(Boolean(Core.ITEMS[meatKey] && Core.ITEMS[meatKey].tameWolf), false, `${meatKey} must NOT tame wild wolves`);
        }

        // 2. All Zombies burn in daytime sun (unless sheltered under a solid roof!)
        CC.setMode('survival');
        reg._testSetDayPhase(0.20); // Bright midday sun
        // Build high open-sky arena at y=100 (well above terrain surface!) with open sky on left and stone roof on right
        for (let x = 18; x <= 38; x++) for (let z = 18; z <= 30; z++) {
            reg._testSetBlock(x, 100, z, 1);
            for (let y = 101; y <= Core.CH - 1; y++) reg._testSetBlock(x, y, z, 0);
        }
        // Enclosed shaded stone shelter around x=33, z=23 (walls y=101..103 + roof y=104) so shadeZombie stays in shade and isn't chased out or bitten by a tamed wolf!
        for (let x = 31; x <= 35; x++) for (let z = 21; z <= 25; z++) {
            reg._testSetBlock(x, 104, z, 3);
            if (x === 32 || x === 34 || z === 22 || z === 24) {
                for (let y = 101; y <= 103; y++) reg._testSetBlock(x, y, z, 3);
            }
        }
        reg._testSetBlock(33, 101, 23, 0); reg._testSetBlock(33, 102, 23, 0); reg._testSetBlock(33, 103, 23, 0);
        reg._testMove(20.5, 101.001, 23.5, 0, 0);
        const sunZombie = reg._testSpawnZombieAt(25.5, 101.001, 23.5, 4);
        const shadeZombie = reg._testSpawnZombieAt(33.5, 101.001, 23.5, 4);
        reg._testStep(0.1);
        assert.equal(Boolean(sunZombie.sunBurning), true, 'Zombie in open daytime sunlight MUST catch fire (sunBurning=true)');
        assert.equal(Boolean(shadeZombie.sunBurning), false, 'Zombie sheltered under a solid stone roof must NOT burn in the sun');
        assert.ok(reg.getDebugState().burningZombieCount >= 1, 'Debug state must report burningZombieCount >= 1 for sun-exposed zombies');
        // Step ~4.5 seconds -> sun-exposed zombie must burn to death (hp <= 0), while shaded zombie survives!
        for (let s = 0; s < 48; s++) reg._testStep(0.1);
        assert.ok(sunZombie.hp <= 0, `Sun-exposed zombie must burn to death in sunlight (remaining hp=${sunZombie.hp})`);
        assert.ok(shadeZombie.hp > 0, `Roof-sheltered zombie must stay alive in shade (hp=${shadeZombie.hp})`);
        // Also verify Creative-mode spawned zombies burn in the sun too ("all zombies should burn in the sun")!
        CC.setMode('creative');
        const creativeSunZ = reg._testSpawnZombieAt(25.5, 101.001, 23.5, 3);
        reg._testStep(0.1);
        assert.equal(Boolean(creativeSunZ.sunBurning), true, 'Even in Creative mode, all sun-exposed zombies must burn in the sun');
        for (let s = 0; s < 35; s++) reg._testStep(0.1);
        assert.ok(creativeSunZ.hp <= 0, `Creative-mode sun-exposed zombie must also burn up in sunlight (hp=${creativeSunZ.hp})`);

        // 3. Bone-only Wolf Taming + Raw Ham / Rotten Flesh Wolf Breeding!
        CC.setMode('survival');
        reg._testSetHealthHunger(10, 10);
        reg._testMove(21.5, 101.001, 23.5, 0, 0);
        assert.equal(reg._testTryTameWildWolfWith('raw_porkchop'), false, 'Feeding Raw Porkchop (Raw Ham) to a wild wolf must NOT tame it');
        assert.equal(reg._testTryTameWildWolfWith('raw_meat'), false, 'Feeding Raw Beef to a wild wolf must NOT tame it');
        assert.equal(reg._testTryTameWildWolfWith('rotten_flesh'), false, 'Feeding Rotten Flesh to a wild wolf must NOT tame it');
        assert.equal(reg._testTryTameWildWolfWith('apple'), false, 'Feeding Apple to a wild wolf must NOT tame it');
        assert.equal(reg._testTryTameWildWolfWith('bone'), true, 'Feeding a Bone to a wild wolf MUST tame it');
        assert.equal(reg._testBreedTamedWolvesWith('raw_porkchop'), true, 'Feeding Raw Porkchop (Raw Ham) to two tamed wolves must breed a tamed Baby Wolf');
        assert.ok(reg.getDebugState().tamedBabyWolfCount >= 1, 'Tamed Baby Wolf count must increase after breeding with Raw Porkchop');
        assert.equal(reg._testBreedTamedWolvesWith('rotten_flesh'), true, 'Feeding Rotten Flesh to two tamed wolves must also breed a tamed Baby Wolf');

        // 4. INSTANT Pet Wolf Teleport ("in no time"): moving far away teleports the tamed wolf right beside you on the VERY FIRST tick!
        for (let x = 48; x <= 58; x++) for (let z = 19; z <= 27; z++) {
            reg._testSetBlock(x, 100, z, 1);
            for (let y = 101; y <= 112; y++) reg._testSetBlock(x, y, z, 0);
        }
        reg._testMove(53.5, 101.001, 23.5, 0, 0);
        reg._testStep(0.05); // Literally 1 single frame (0.05s) — must teleport IMMEDIATELY!
        const wolfDistInstant = reg._testNearestTamedWolfDist();
        assert.ok(wolfDistInstant >= 0 && wolfDistInstant <= 4.6, `Far-away pet wolf must teleport right beside player in no time (1 tick: got dist=${wolfDistInstant})`);

        // 5. Tamed Wolf Combat Assistance: helps attack whatever player attacks AND attacks whatever attacks player!
        const helpAtk = reg._testGetWolfCombatCheck('player_attack');
        assert.ok(helpAtk.hpAfterWolf < helpAtk.hpAfterPlayerHit || !helpAtk.alive, `Tamed wolf must help attack whatever the player attacks (afterPlayer=${helpAtk.hpAfterPlayerHit}, afterWolf=${helpAtk.hpAfterWolf}, alive=${helpAtk.alive})`);
        const defendAtk = reg._testGetWolfCombatCheck('mob_attack');
        assert.ok(defendAtk.hpAfterWolf < defendAtk.hpBeforeWolf || !defendAtk.alive, `Tamed wolf must attack whatever attacks the player (before=${defendAtk.hpBeforeWolf}, after=${defendAtk.hpAfterWolf}, alive=${defendAtk.alive})`);

        // 6. MINECRAFT HD 24x24 & 16x16 PIXEL-ART & 3D ISOMETRIC BLOCK PICTURES (UPGRADED CHICKEN LEGS, FOODS & TOOLS!)
        const allItemKeys = Object.keys(Core.ITEMS);
        assert.ok(allItemKeys.length >= 200, `CubeCraft must have 200+ items/blocks (got ${allItemKeys.length})`);
        for (const ik of allItemKeys) {
            const spInfo = Core.getItemSpriteInfo(ik);
            assert.ok(spInfo && spInfo.hasArt && typeof spInfo.dataUrl === 'string' && spInfo.dataUrl.startsWith('data:image/'), `Item "${ik}" must have a real Minecraft pixel-art or 3D isometric picture (got ${JSON.stringify(spInfo)})`);
            if (spInfo.gridSize > 0) {
                assert.equal(spInfo.square, true, `Pixel-art item "${ik}" must have a valid square grid (gridSize=${spInfo.gridSize})`);
                assert.equal(spInfo.unmappedCount, 0, `Pixel-art item "${ik}" must have 0 unmapped palette characters (got ${spInfo.unmappedCount})`);
            }
        }
        // Verify HD 24x24 upgraded Foods (especially Chicken Legs!) & Tools with rich multi-tone shading & distinct shapes!
        const hdFoods = ['cooked_chicken', 'raw_chicken', 'steak', 'raw_meat', 'cooked_porkchop', 'raw_porkchop', 'cooked_mutton', 'raw_mutton', 'rotten_flesh', 'apple', 'golden_apple', 'rainbow_apple', 'bread', 'melon_slice', 'spider_potion', 'horror_potion'];
        for (const fk of hdFoods) {
            const info = Core.getItemSpriteInfo(fk);
            assert.equal(info.gridSize, 24, `Food "${fk}" must be upgraded to HD 24x24 pixel art (got ${info.gridSize})`);
            assert.ok(info.colorCount >= 7, `Food "${fk}" must have rich multi-tone shading (>=7 colors, got ${info.colorCount})`);
            assert.ok(info.pixelCount >= 180, `Food "${fk}" must have high pixel detail (>=180 pixels, got ${info.pixelCount})`);
        }
        const cookedCh = Core.getItemSpriteInfo('cooked_chicken');
        const rawCh = Core.getItemSpriteInfo('raw_chicken');
        assert.ok(cookedCh.colorCount >= 12 && cookedCh.pixelCount >= 260, `Cooked Chicken Leg must have gourmet 12+ color 24x24 shading (colors=${cookedCh.colorCount}, px=${cookedCh.pixelCount})`);
        assert.ok(rawCh.colorCount >= 12 && rawCh.pixelCount >= 260, `Raw Chicken Leg must have 12+ color 24x24 shading (colors=${rawCh.colorCount}, px=${rawCh.pixelCount})`);
        assert.notEqual(cookedCh.dataUrl, rawCh.dataUrl, 'Cooked and Raw Chicken Legs must have distinct dedicated pictures');
        assert.notEqual(Core.getItemSpriteInfo('cooked_mutton').dataUrl, Core.getItemSpriteInfo('cooked_porkchop').dataUrl, 'Mutton must have its own dedicated lamb-chop picture distinct from Porkchop');
        assert.notEqual(Core.getItemSpriteInfo('rotten_flesh').dataUrl, Core.getItemSpriteInfo('steak').dataUrl, 'Rotten Flesh must have its own dedicated tattered picture distinct from Steak');
        assert.notEqual(Core.getItemSpriteInfo('rainbow_apple').dataUrl, Core.getItemSpriteInfo('apple').dataUrl, 'Rainbow Apple must have its own prismatic rainbow picture');
        const hdTools = ['wood_pick', 'stone_pick', 'iron_pick', 'diamond_pick', 'wood_axe', 'iron_axe', 'wood_sword', 'stone_sword', 'iron_sword', 'diamond_sword', ...['wood', 'stone', 'iron', 'diamond', 'netherite'].flatMap((t) => ['shovel', 'hoe', 'axe'].map((k) => `${t}_${k}`)), 'netherite_pick', 'netherite_sword', 'mushroom_stew', 'rainbow_sword', 'bow', 'arrow', 'flint_steel'];
        for (const tk of hdTools) {
            const info = Core.getItemSpriteInfo(tk);
            assert.equal(info.gridSize, 24, `Tool "${tk}" must be upgraded to HD 24x24 pixel art (got ${info.gridSize})`);
            assert.ok(info.colorCount >= 7, `Tool "${tk}" must have rich multi-tone metallic/wood shading (>=7 colors, got ${info.colorCount})`);
            assert.ok(info.pixelCount >= 130, `Tool "${tk}" must have high pixel detail (>=130 pixels, got ${info.pixelCount})`);
        }
        const ccSrcPic = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8');
        assert.ok(ccSrcPic.includes('drawHungerDrumstick') && ccSrcPic.includes('getPixelSpecForItem(itemKey) ? 48 : 64'), 'HUD Hunger bar must render detailed twin-knuckle chicken legs; pixel-art icons are crisp 48x48 pictures, painted blocks 64x64');
        for (const rec of Core.RECIPES) {
            for (const cell of rec.grid) {
                if (!cell) continue;
                const rk = Core.resolveRecipeGridKey(rec, cell);
                assert.ok(rk && Core.ITEMS[rk] && Core.getItemSpriteInfo(rk).hasArt, `Recipe "${rec.id}" grid cell "${cell}" must map to a real item picture (got ${rk})`);
            }
        }
        // Verify bottom hotbar squares actually render <img class="cc-item-pic cc-hb-pic"> pictures (not emoji+text walls!)
        const mockSlotBtns = Array.from({ length: 9 }, (_, i) => makeEl(`hb-${i}`, 'button'));
        const prevQSA = sandbox.document.querySelectorAll;
        sandbox.document.querySelectorAll = (sel) => (sel === '.cc-hotbar-slot' ? mockSlotBtns : (prevQSA ? prevQSA(sel) : []));
        CC.setMode('creative');
        CC.selectSlot(0);
        CC.equipCreativeBlock('b_1');
        CC.selectSlot(8);
        CC.equipCreativeBlock('diamond_pick');
        CC.selectSlot(0);
        sandbox.document.querySelectorAll = prevQSA;
        assert.ok(mockSlotBtns[0].innerHTML.includes('class="cc-item-pic cc-hb-pic') && mockSlotBtns[0].innerHTML.includes('src="data:image/'), `Bottom hotbar square 1 must display a real block/tool picture <img> (got ${mockSlotBtns[0].innerHTML})`);
        assert.ok(mockSlotBtns[8].innerHTML.includes('class="cc-item-pic cc-hb-pic"') && mockSlotBtns[8].innerHTML.includes('Diamond Pickaxe'), `Bottom hotbar square 9 (Diamond Pickaxe) must display its crisp pixel-art tool picture (got ${mockSlotBtns[8].innerHTML})`);
        assert.ok(gamesHtmlSrc.includes('.cc-item-pic') && gamesHtmlSrc.includes('image-rendering: pixelated') && gamesHtmlSrc.includes('.cc-hb-pic'), 'games.html must style square pixel-art hotbar & item pictures');

        // 7. 🪜 MINECRAFT LADDERS (ID 177): Crafting (7 Sticks -> 3 Ladders), Wall-Mounted 3D Mesh, Climb Up, Hold with Shift & Zero Fall Damage!
        assert.ok(Core.ITEMS.b_177 && Core.ITEMS.b_177.blockId === 177 && Core.ITEMS.b_177.name === 'Ladder', 'CubeCraft must include Ladder item (b_177 / blockId 177)');
        assert.ok(Core.RECIPES.some(r => r.id === 'ladder' && r.out === 'b_177' && r.qty === 3 && r.cost.stick === 7), 'CubeCraft RECIPES must include authentic Minecraft Ladder recipe (7 Sticks -> 3 Ladders)');
        CC.setMode('survival');
        reg._testResetSurvivalInventory();
        reg._testGiveItem('stick', 7);
        reg._testSetBlock(52, 101, 23, 17); // Crafting table right next to player
        reg._testMove(53.5, 101.001, 23.5, 0, 0);
        assert.equal(CC.openCraftingTableAt(52, 101, 23), true, 'Must open nearby Crafting Table to craft Ladders');
        assert.equal(CC.craftRecipe('ladder'), true, 'Crafting Ladders (7 Sticks -> 3 Ladders) must succeed at Crafting Table');
        assert.equal(CC.getInventoryState().inv.b_177, 3, 'Crafting ladder recipe must give 3 Ladders');
        CC.closeCraft();
        // Build a 6-block vertical stone wall at x=56, z=23 (y=101..106) and mount Ladders on its West face (x=55, y=101..106, z=23)
        for (let y = 101; y <= 106; y++) {
            reg._testSetBlock(56, y, 23, 3);
            assert.equal(reg._testPlaceLadder(55, y, 23, { dx: 1, dy: 0, dz: 0 }), true, `Placing Ladder at y=${y} must succeed`);
        }
        assert.equal(reg._testIsSolid(55.5, 101.5, 23.5), false, 'Ladder (177) must be non-solid walk-in/climbable');
        // Stand inside the base of the ladder -> climb UP smoothly by holding Jump!
        reg._testSetHealthHunger(10, 10);
        reg._testMove(55.5, 101.001, 23.5, 0, 0);
        reg._testStep(0.05);
        assert.equal(reg.getDebugState().onLadder, true, 'Player inside Ladder cell must report onLadder=true');
        CC.setJumpHold(true);
        for (let s = 0; s < 18; s++) reg._testStep(0.05); // 0.9s climb up (~4.3 blocks!)
        CC.setJumpHold(false);
        const yAfterClimb = reg.getDebugState().player.y;
        assert.ok(yAfterClimb >= 104.2, `Holding Jump on a Ladder must climb smoothly upward (started 101 -> got ${yAfterClimb})`);
        // Hold Sneak (Shift) on the ladder -> player must hold position steadily without falling!
        reg._testSetKey('ShiftLeft', true);
        for (let s = 0; s < 10; s++) reg._testStep(0.05);
        reg._testSetKey('ShiftLeft', false);
        assert.ok(Math.abs(reg.getDebugState().player.y - yAfterClimb) < 0.15, `Holding Shift on a Ladder must hold position steadily (was ${yAfterClimb}, now ${reg.getDebugState().player.y})`);
        // Drop from high above (y=116) onto the Ladder column -> ZERO fall damage!
        reg._testMove(55.5, 116.0, 23.5, 0, 0);
        for (let s = 0; s < 50; s++) reg._testStep(0.05);
        assert.equal(reg.getDebugState().hearts, 10, `Catching a Ladder from a high drop must deal ZERO fall damage (got hearts=${reg.getDebugState().hearts})`);

        // 🪵 AUTHENTIC MINECRAFT OAK FENCE (178): pixel-art icon, crafting recipe (4 Planks + 2 Sticks -> 3 Fences), 1.5-block animal pen barrier & auto-connecting 3D horizontal cross-rails!
        assert.ok(Core.ITEMS.b_178 && Core.ITEMS.b_178.blockId === 178 && Core.ITEMS.b_178.name === 'Oak Fence', 'CubeCraft must include Oak Fence item (b_178 / blockId 178)');
        assert.equal(Core.getItemSpriteInfo('b_178').hasArt, true, 'Oak Fence (b_178) must have a crisp pixel-art sprite');
        assert.ok(Core.RECIPES.some(r => r.id === 'fence' && r.out === 'b_178' && r.qty === 3 && r.cost.b_6 === 4 && r.cost.stick === 2), 'CubeCraft RECIPES must include Oak Fence recipe (4 Oak Planks + 2 Sticks -> 3 Oak Fences)');
        reg._testResetSurvivalInventory();
        reg._testGiveItem('b_6', 4);
        reg._testGiveItem('stick', 2);
        reg._testSetBlock(52, 101, 23, 17);
        reg._testMove(53.5, 101.001, 23.5, 0, 0);
        assert.equal(CC.openCraftingTableAt(52, 101, 23), true, 'Must open nearby Crafting Table to craft Oak Fences');
        assert.equal(CC.craftRecipe('fence'), true, 'Crafting Oak Fences (4 Planks + 2 Sticks -> 3 Fences) must succeed');
        assert.equal(CC.getInventoryState().inv.b_178, 3, 'Crafting fence recipe must yield 3 Oak Fences');
        CC.closeCraft();
        // Verify 1.5-block fence barrier collision (blocks jumping over single fence while allowing space above +0.52)
        for (let y = 101; y <= 104; y++) {
            reg._testSetBlock(60, y, 24, 0);
            reg._testSetBlock(61, y, 24, 0);
        }
        reg._testSetBlock(60, 101, 24, 178);
        assert.equal(reg._testIsSolid(60.5, 101.5, 24.5), true, 'Oak Fence post itself must be solid');
        assert.equal(reg._testIsSolid(60.5, 102.25, 24.5), true, 'Oak Fence must enforce a 1.5-block tall barrier so mobs/players cannot jump straight over');
        assert.equal(reg._testIsSolid(60.5, 102.6, 24.5), false, 'Space above the 1.5-block Oak Fence barrier must stay open');
        // Verify auto-connecting 3D horizontal cross-rails in buildChunkMesh
        const wFence = Core.createInfiniteWorld(9090, 'overworld');
        wFence.ensureAround(6, 6, null, 2);
        const chFence = wFence.getChunk(0, 0);
        for (let fx = 4; fx <= 8; fx++) for (let fy = 120; fy <= 122; fy++) for (let fz = 4; fz <= 8; fz++) wFence.set(fx, fy, fz, 0);
        const baseFenceFloats = Core.buildChunkMesh(wFence, chFence).length;
        wFence.set(6, 121, 6, 178);
        const loneFenceDelta = Core.buildChunkMesh(wFence, chFence).length - baseFenceFloats;
        wFence.set(7, 121, 6, 178);
        const pairFenceDelta = Core.buildChunkMesh(wFence, chFence).length - baseFenceFloats;
        assert.ok(loneFenceDelta >= 216, `Lone Oak Fence post must emit 3D post mesh (got delta=${loneFenceDelta})`);
        assert.ok(pairFenceDelta > loneFenceDelta * 2, `Adjacent Oak Fences must emit extra auto-connecting 3D horizontal cross-rails (lone=${loneFenceDelta}, pair=${pairFenceDelta})`);

        // 🔥 EXACT MINECRAFT 3D TORCHES (id 30): non-solid walk-through, 2/16 x 2/16 x 10/16 slender upright floor stick & 22° angled wall torch!
        assert.equal(Core.BLOCKS[30].nonSolid, true, 'Minecraft Torch (30) must be nonSolid (walk-through)');
        assert.equal(Core.BLOCKS[30].torch, true, 'Minecraft Torch (30) must be flagged torch:true');
        reg._testPlaceTorch(62, 101, 24, { dx: 0, dy: -1, dz: 0 });
        assert.equal(reg._testIsSolid(62.5, 101.3, 24.5), false, 'Player must walk cleanly through Minecraft Torches');
        wFence.set(6, 121, 6, 0); wFence.set(7, 121, 6, 0);
        const baseTorchLen = Core.buildChunkMesh(wFence, chFence).length;
        wFence.set(5, 121, 5, 30);
        wFence.setBlockDir(5, 121, 5, { dx: 0, dy: -1, dz: 0 });
        const floorTorchMesh = Core.buildChunkMesh(wFence, chFence);
        const floorTorchVerts = [];
        for (let i = baseTorchLen; i < floorTorchMesh.length; i += 6) {
            const vx = floorTorchMesh[i], vy = floorTorchMesh[i + 1], vz = floorTorchMesh[i + 2];
            if (vx >= 5 && vx <= 6 && vy >= 121 && vy <= 122 && vz >= 5 && vz <= 6) floorTorchVerts.push([vx - 5, vy - 121, vz - 5]);
        }
        assert.ok(floorTorchVerts.length >= 36, `Floor Torch must emit 3D stick geometry (got ${floorTorchVerts.length} verts)`);
        const minTX = Math.min(...floorTorchVerts.map(v => v[0])), maxTX = Math.max(...floorTorchVerts.map(v => v[0]));
        const maxTY = Math.max(...floorTorchVerts.map(v => v[1]));
        assert.ok(minTX >= 0.42 && maxTX <= 0.58 && maxTY <= 0.64, `Floor Torch must be a slender 2/16x10/16 Minecraft stick, not a giant 1x1 cube (x=${minTX.toFixed(3)}..${maxTX.toFixed(3)}, maxY=${maxTY.toFixed(3)})`);
        // Angled Wall Torch leaning off +X wall!
        wFence.setBlockDir(5, 121, 5, { dx: 1, dy: 0, dz: 0 });
        const wallTorchMesh = Core.buildChunkMesh(wFence, chFence);
        let topSumX = 0, topCnt = 0, botSumX = 0, botCnt = 0;
        for (let i = baseTorchLen; i < wallTorchMesh.length; i += 6) {
            const vx = wallTorchMesh[i] - 5, vy = wallTorchMesh[i + 1] - 121, vz = wallTorchMesh[i + 2] - 5;
            if (vx >= 0 && vx <= 1 && vy >= 0 && vy <= 1 && vz >= 0 && vz <= 1) {
                if (vy > 0.7) { topSumX += vx; topCnt++; }
                else if (vy < 0.25) { botSumX += vx; botCnt++; }
            }
        }
        assert.ok(topCnt > 0 && botCnt > 0 && (botSumX / botCnt) > (topSumX / topCnt) + 0.15, `Wall Torch on +X wall must lean cleanly away from the wall (botX=${(botSumX / Math.max(1, botCnt)).toFixed(3)}, topX=${(topSumX / Math.max(1, topCnt)).toFixed(3)})`);

        // 🚪🪟 SEE-THROUGH OAK DOOR WINDOWS (id 166/167, tile 186): transparent 4-pane glass windows + thin door slab while closed door remains SOLID!
        assert.equal(Core.BLOCKS[166].transparent, true, 'Closed Oak Door (166) must be transparent:true so blocks behind its 4 glass windows render visibly');
        assert.equal(Core.isAtlasPixelTransparent(186, 5, 5), true, 'Oak Door top-left window pane must be genuinely transparent see-through glass');
        assert.equal(Core.isAtlasPixelTransparent(186, 11, 5), true, 'Oak Door top-right window pane must be genuinely transparent see-through glass');
        assert.equal(Core.isAtlasPixelTransparent(186, 5, 11), true, 'Oak Door bottom-left window pane must be genuinely transparent see-through glass');
        assert.equal(Core.isAtlasPixelTransparent(186, 11, 11), true, 'Oak Door bottom-right window pane must be genuinely transparent see-through glass');
        assert.equal(Core.isAtlasPixelTransparent(186, 7, 7), false, 'Oak Door center wood mullion crossbar must remain solid opaque');
        assert.equal(Core.isAtlasPixelTransparent(185, 5, 5), false, 'Oak Door bottom wood panel must remain solid opaque');
        reg._testSetBlock(64, 101, 24, 166);
        reg._testSetBlock(64, 102, 24, 166);
        assert.equal(reg._testIsSolid(64.5, 101.5, 24.5), true, 'Closed Oak Door (166) must STILL be solid even though its glass windows are see-through');
        // Verify closed Oak Door (166) renders as a thin Minecraft door panel (0.18 thick, not a full 1.0 cube)
        wFence.set(5, 121, 5, 0);
        wFence.set(4, 121, 5, 3); wFence.set(6, 121, 5, 3); // walls along -X/+X doorway jambs
        wFence.set(5, 121, 5, 166);
        const doorMesh = Core.buildChunkMesh(wFence, chFence);
        const doorZs = [];
        for (let i = 0; i < doorMesh.length; i += 6) {
            const vx = doorMesh[i], vy = doorMesh[i + 1], vz = doorMesh[i + 2];
            if (vx >= 5 && vx <= 6 && vy >= 121 && vy <= 122 && vz > 5.05 && vz < 5.95) doorZs.push(vz - 5);
        }
        assert.ok(doorZs.length >= 12 && (Math.max(...doorZs) - Math.min(...doorZs)) <= 0.22, `Closed Oak Door (166) must be a thin Minecraft door slab (thickness=${doorZs.length ? (Math.max(...doorZs) - Math.min(...doorZs)).toFixed(3) : 'none'})`);

        // 🥚 Verify all 6 new Minecraft Nether Spawn Eggs exist with crisp pixel-art sprites!
        for (const ek of ['egg_ghast', 'egg_zombified_piglin', 'egg_piglin_brute', 'egg_magma_cube', 'egg_hoglin', 'egg_strider']) {
            assert.ok(Core.ITEMS[ek] && Core.ITEMS[ek].spawnMob, `CubeCraft must include ${ek}`);
            assert.equal(Core.getItemSpriteInfo(ek).hasArt, true, `${ek} must render a crisp pixel-art Spawn Egg picture`);
        }

        // Verify upgraded CubeCraft 3D visuals (living animated mob limbs/wagging wolf tails, 40-star night sky, fire embers & N/E/S/W radar compass)
        const ccSrcCheck = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8');
        assert.ok(ccSrcCheck.includes('const AnimalKit') && ccSrcCheck.includes('function queueAnimal') && ccSrcCheck.includes('function monsterMood') && ccSrcCheck.includes('function animalMood'), 'CubeCraft must ship the skinned AnimalKit bodies plus animated legs and wings for the other mobs');
        assert.ok(ccSrcCheck.includes("hctx.fillText('N'") && ccSrcCheck.includes("hctx.fillText('E'") && ccSrcCheck.includes("hctx.fillText('S'") && ccSrcCheck.includes("hctx.fillText('W'") && ccSrcCheck.includes('1.5-Block Animal Pen Barrier!'), 'CubeCraft HUD must render N/E/S/W radar compass & Oak Fence crosshair callout');

        // 👆⛏️ DIRECT PRESS-ON-BLOCK-ONLY MINING: pressing sky/empty air NEVER breaks the block behind the center '+' sign!
        CC.setMode('survival');
        reg._testResetSurvivalInventory();
        for (let y = 100; y <= 108; y++) for (let dx = -3; dx <= 3; dx++) for (let dz = -5; dz <= 3; dz++) reg._testSetBlock(40 + dx, y, 40 + dz, y === 100 ? 3 : 0);
        reg._testSetBlock(40, 102, 37, 2); // Single Dirt block dead-center 3 blocks straight ahead at eye level!
        reg._testMove(40.5, 101.001, 40.5, 0, 0); // Looking straight -Z at (40, 102, 37)!
        // 1) Hold top-left open sky (0.08, 0.08) for 1.6s -> MUST NOT mine or break the center Dirt block!
        const skyHold = reg._testCanvasPressAt(0.08, 0.08, 1.6);
        assert.equal(skyHold.mineBtnHeld, false, 'Pressing empty sky must NOT engage mining');
        assert.equal(reg._testGetBlock(40, 102, 37), 2, 'Pressing empty sky for 1.6s must NEVER accidentally break the block in the center of the screen!');
        // 2) Brief accidental tap directly on the Dirt block (0.15s < 0.35s hold threshold) -> MUST NOT break it!
        reg._testCanvasPressAt(0.5, 0.5, 0.15);
        assert.equal(reg._testGetBlock(40, 102, 37), 2, 'Quick accidental press (<0.35s) on a block must NOT immediately break it');
        // 3) Deliberately press & hold directly ON the Dirt block (0.5, 0.5) for 1.6s -> breaks THAT block cleanly!
        reg._testCanvasPressAt(0.5, 0.5, 1.6);
        assert.equal(reg._testGetBlock(40, 102, 37), 0, 'Holding directly on the Dirt block for >1s must mine and break it cleanly');

        // 🧑‍🌾🐾 UPGRADED VILLAGERS & ANIMALS: clean normal faces, Villager professions/hats/emerald eyes/continuous robe!
        assert.ok(ccSrcCheck.includes("const FACE_STYLES = ['normal']") && ccSrcCheck.includes('VILLAGER_PROFS') && ccSrcCheck.includes('SPECIES.villager = person('), 'CubeCraft must ship upgraded Villagers and clean animal faces');

        // 🐴⛓️🪑 HORSES IN CAGES + BREAK CAGE + RESCUE CHEST SADDLE + RIDE HORSE!
        const cages = reg._testGetHorseCages();
        assert.ok(cages.length >= 3, `Overworld must generate at least 3 Horse Rescue Cages (got ${cages.length})`);
        const cg0 = cages[0];
        reg._testMove(cg0.x + 5.5, cg0.y + 1.001, cg0.z + 0.5, 0, 0);
        reg._testSyncHorseCages();
        assert.equal(reg._testGetBlock(cg0.x + 2, cg0.y + 1, cg0.z), 183, 'Horse Cage walls must be see-through Iron Bars (183)');
        assert.equal(reg._testGetBlock(cg0.chestX, cg0.chestY, cg0.chestZ), 29, 'Horse Cage must include a Rescue Chest (29) right beside it');
        const rescueSlots = reg._testChestSlots(cg0.chestX, cg0.chestY, cg0.chestZ);
        assert.ok(rescueSlots.some(s => s && s.id === 'saddle' && s.qty >= 1), 'Horse Cage Rescue Chest must contain a Saddle');
        assert.ok(rescueSlots.some(s => s && s.id === 'bone_meal' && s.qty >= 1), 'Horse Cage Rescue Chest must contain Bone Meal');
        const hPre = reg._testGetHorses().find(h => h.cageId === 0);
        assert.ok(hPre && hPre.trappedInCage === true && hPre.saddled === false, 'Caged Horse #0 must start trapped inside its Iron Bars cage');
        assert.equal(reg._testSaddleHorse(0), false, 'Cannot saddle a Horse while it is still trapped inside an intact cage');
        assert.equal(reg._testMountHorse(0), false, 'Cannot mount a Horse while it is still trapped inside an intact cage');
        assert.equal(reg._testBreakCageBar(0), true, 'Breaking an Iron Bar on the Horse Cage must FREE the Horse');
        const hFreed = reg._testGetHorses().find(h => h.cageId === 0);
        assert.ok(hFreed && hFreed.trappedInCage === false, 'Horse #0 must be free after its cage bar is broken');
        assert.equal(reg._testMountHorse(0), false, 'Cannot ride a freed Horse until you equip a Saddle on it');
        reg._testGiveItem('saddle', 1);
        assert.equal(reg._testSaddleHorse(0), true, 'Using a Saddle on the freed Horse must saddle it');
        assert.equal(reg._testMountHorse(0), true, 'Mounting the saddled Horse must succeed');
        assert.equal(reg._testIsRidingHorse(), true, 'Player must now be riding the saddled Horse');
        assert.equal(reg._testDismountHorse(), true, 'Dismounting the Horse must succeed');
        assert.equal(reg._testIsRidingHorse(), false, 'Player must no longer be riding the Horse after dismounting');

        // 🌱✨ SAPLINGS (179..182) + BONE MEAL (bone_meal) GROW ANY PLANT WAY FASTER!
        for (const sk of ['b_179', 'b_180', 'b_181', 'b_182', 'b_183', 'bone_meal', 'saddle', 'egg_horse']) {
            assert.equal(Core.getItemSpriteInfo(sk).hasArt, true, `${sk} must render a crisp pixel-art sprite`);
        }
        reg._testGiveItem('bone_meal', 10);
        // 1) Oak Sapling (179) + Bone Meal -> instant full Oak Tree (Logs 4 + Leaves 5)!
        for (let y = 100; y <= 112; y++) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) reg._testSetBlock(80 + dx, y, 80 + dz, y === 100 ? 1 : 0);
        reg._testMove(84.5, 101.001, 80.5, 0, 0);
        reg._testSetBlock(80, 101, 80, 179);
        assert.equal(reg._testApplyBoneMealAt(80, 101, 80), true, 'Bone Meal on Oak Sapling (179) must succeed');
        assert.equal(reg._testGetBlock(80, 101, 80), 4, 'Bone Meal on Oak Sapling must grow an Oak Log trunk (4)');
        assert.equal(reg._testGetBlock(80, 104, 80), 4, 'Grown Oak Tree trunk must reach at least 4 blocks tall');
        assert.equal(reg._testGetBlock(81, 105, 80), 5, 'Grown Oak Tree must sprout Oak Leaves canopy (5)');
        // 2) Cherry Sapling (182) + Bone Meal -> instant Cherry Blossom Tree (Cherry Logs 63 + Cherry Leaves 65)!
        for (let y = 100; y <= 112; y++) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) reg._testSetBlock(92 + dx, y, 80 + dz, y === 100 ? 1 : 0);
        reg._testSetBlock(92, 101, 80, 182);
        assert.equal(reg._testApplyBoneMealAt(92, 101, 80), true, 'Bone Meal on Cherry Sapling (182) must succeed');
        assert.equal(reg._testGetBlock(92, 101, 80), 63, 'Bone Meal on Cherry Sapling must grow a Cherry Log trunk (63)');
        assert.equal(reg._testGetBlock(93, 105, 80), 65, 'Grown Cherry Tree must sprout pink Cherry Leaves (65)');
        // 3) Cactus (19) + Bone Meal -> shoots +2 blocks taller!
        reg._testSetBlock(74, 100, 80, 7);
        reg._testSetBlock(74, 101, 80, 19);
        reg._testSetBlock(74, 102, 80, 0); reg._testSetBlock(74, 103, 80, 0);
        assert.equal(reg._testApplyBoneMealAt(74, 101, 80), true, 'Bone Meal on Cactus (19) must succeed');
        assert.equal(reg._testGetBlock(74, 103, 80), 19, 'Bone Meal on Cactus must grow it +2 blocks taller');
        // 4) Wheat Crop (164) + Bone Meal -> spreads surrounding crops & awards bonus Wheat!
        reg._testSetBlock(70, 100, 80, 1); reg._testSetBlock(71, 100, 80, 1); reg._testSetBlock(69, 100, 80, 1);
        reg._testSetBlock(70, 101, 80, 164); reg._testSetBlock(71, 101, 80, 0); reg._testSetBlock(69, 101, 80, 0);
        const wPre = CC.getInventoryState().inv.wheat || 0;
        assert.equal(reg._testApplyBoneMealAt(70, 101, 80), true, 'Bone Meal on Wheat Crop (164) must succeed');
        assert.ok((CC.getInventoryState().inv.wheat || 0) >= wPre + 2, 'Bone Meal on Wheat Crop must grant bonus Wheat');
        assert.equal(reg._testGetBlock(71, 101, 80), 164, 'Bone Meal on Wheat Crop must spread lush Wheat Crops nearby');
        // 5) Grass Block (1) + Bone Meal -> blooms plants/saplings on top!
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { reg._testSetBlock(64 + dx, 100, 80 + dz, 1); reg._testSetBlock(64 + dx, 101, 80 + dz, 0); }
        assert.equal(reg._testApplyBoneMealAt(64, 100, 80), true, 'Bone Meal on Grass Block (1) must bloom plants');
        assert.ok(reg._testGetBlock(64, 101, 80) === 164 || (reg._testGetBlock(64, 101, 80) >= 179 && reg._testGetBlock(64, 101, 80) <= 182), 'Bone Meal on Grass Block must sprout a Wheat Crop or Sapling on top');

        // ✨🌅 REALISTIC MODE & ULTRA-REALISTIC ANIMALS: WebGL shaders (water waves, Fresnel reflection, ACES tone map, Mie fog), volumetric clouds, sunbeams, fireflies, ground shadows & lifelike breed coats!
        const gamesHtmlRealistic = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
        assert.ok(gamesHtmlRealistic.includes('id="btn-cc-realistic"') && gamesHtmlRealistic.includes('CubeCraftActions.toggleRealisticMode()'), 'games.html must include the Realistic Mode toolbar toggle button');
        assert.ok(ccSrcCheck.includes('uniform mediump float uRealistic') && ccSrcCheck.includes('uniform mediump float uIsWater') && ccSrcCheck.includes('uniform vec3 uSunDir') && ccSrcCheck.includes('uniform mediump float uUnlit') && ccSrcCheck.includes('uniform vec4 uHeldGlow'), 'CubeCraft WebGL shaders must wire matching-precision uRealistic, uIsWater, uSunDir, uUnlit & uHeldGlow uniforms');
        // Static GLSL ES 1.00 link-safety audit: verify shared VS/FS uniforms declare identical explicit precision so ANGLE/Chrome NEVER drops worldProg!
        assert.equal((ccSrcCheck.match(/uniform mediump float uRealistic; uniform mediump float uTime; uniform mediump float uIsWater;/g) || []).length, 2, 'worldProg VS and FS must BOTH declare identical mediump precision on shared uniforms (uRealistic, uTime, uIsWater) so WebGL linking always succeeds');
        assert.ok(ccSrcCheck.includes('gl.LINK_STATUS') && ccSrcCheck.includes('gl.COMPILE_STATUS'), 'CubeCraft WebGL shader compiler must verify COMPILE_STATUS & LINK_STATUS with automatic failsafe fallback');
        assert.ok((ccSrcCheck.match(/varying UVP vec2 vUv; varying mediump float vLight; varying mediump float vDist; varying mediump vec3 vWorldPos;/g) || []).length === 2 && (ccSrcCheck.match(/`\$\{UV_PRECISION\}/g) || []).length === 4 && (ccSrcCheck.match(/varying UVP vec3 vRel; varying UVP vec3 vRay; varying mediump vec3 vGlow; varying mediump float vDeep; varying mediump float vSide;/g) || []).length === 2, 'World terrain VS+FS must declare identical varyings (strict drivers reject differing varying precision at link time, which hides ALL terrain while mobs stay visible)');
        assert.ok(ccSrcCheck.includes('culledChunks') && ccSrcCheck.includes('SELF-HEAL') && ccSrcCheck.includes('Number.isFinite(fogFarVal)'), 'Terrain must self-heal: zero-drawn-chunks redraws unculled, and fog/sky uniforms are NaN-sanitized before upload');
        assert.ok(ccSrcCheck.includes('function pushGroundShadow') && ccSrcCheck.includes('function flushGroundShadows'), 'Animals must stand on soft round shadows');
        assert.ok(Number(ccSrcCheck.match(/SHADOW_LAYER_ALPHA = ([\d.]+)/)[1]) <= 0.08, 'Animal ground shadows must be WAY lighter (no more near-black shadow blobs!)');
        assert.ok(ccSrcCheck.includes('SPECIES.creeper = ') && ccSrcCheck.includes('SPECIES.skeleton = ') && ccSrcCheck.includes('SPECIES.zombie = ') && ccSrcCheck.includes('function ensureMobVariant'), 'Realistic Mode must upgrade Zombies, Skeletons, Creepers & other mobs and lock every animal color permanently via ensureMobVariant');
        assert.ok(ccSrcCheck.includes('function precipColumnInfo') && ccSrcCheck.includes('function updatePrecipDrops') && ccSrcCheck.includes('precipSheltered') && ccSrcCheck.includes('Dry (sheltered)') && ccSrcCheck.includes("kind === 'thunder'") && ccSrcCheck.includes('function updateRainAudio'), 'CubeCraft rain must be Minecraft-style 3D precipitation: per-column shelter ceilings (no rain under roofs/canopies), splash ripples, thunder, and shelter-muffled rain audio');
        assert.ok((ccSrcCheck.match(/updateRainAudio\(dt\);/g) || []).length >= 2 && ccSrcCheck.includes('function fadeRainAudioNow') && ccSrcCheck.includes('visibilitychange') && ccSrcCheck.includes("H_API.isPanelActive('cubecraft')"), 'Rain audio must be driven from the RAF loop (not only update()) and silenced on pause/stop/panel-close/dialog/tab-hidden');
        assert.ok(ccSrcCheck.includes("const animalTypes = ['pig', 'cow', 'sheep', 'chicken', 'wolf', 'pig', 'cow', 'chicken'];"), 'CubeCraft initial herd must be a little smaller (8 animals, down from 10) while keeping every species present');
        assert.ok(!ccSrcCheck.includes('ensureSpawnCraftingTable') && ccSrcCheck.includes('NO starter Crafting Table at spawn'), 'CubeCraft must NOT place a starter Crafting Table next to the player at spawn');
        assert.ok(ccSrcCheck.includes('function runCodeCommand') && ccSrcCheck.includes('function setLandRules') && gamesHtmlRealistic.includes('id="btn-cc-code"') && gamesHtmlRealistic.includes('id="cubecraft-code-dialog"'), 'CubeCraft must ship the 💻 Code button + command dialog with always-day/night/clear, no-water, no-trees, flat, flood & animal-rain commands');
        assert.ok(!ccSrcCheck.includes('cost: { ender_pearl: 1, gold: 1 }') && ccSrcCheck.includes("cost: { ender_pearl: 1, blaze_rod: 1 }"), 'Eye of Ender must ONLY be craftable from Ender Pearl + Blaze Rod (gold recipe removed!)');
        { let veins = 0; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const [r, g, b] = [1, 3, 5].map(k => parseInt(Core.getAtlasPixelColor(16, x, y).slice(k, k + 2), 16)); if (r - b > 24) veins++; assert.ok(r - b < 105, `Iron Ore must be beige raw iron, never golden (${r},${g},${b})`); } assert.ok(veins > 20, `Iron Ore must show beige veins (${veins} of 256 cells)`); }
        assert.ok(ccSrcCheck.includes("potion_healing:") && ccSrcCheck.includes("potion: 'healing'") && ccSrcCheck.includes("potion: 'fireresist'") && ccSrcCheck.includes("out: 'potion_strength'") && ccSrcCheck.includes('potionStrengthMult'), 'CubeCraft must ship Minecraft-style brewed potions (healing/regen/swiftness/strength/night-vision/fire-resist/water-breathing/invisibility) with recipes & effects');
        assert.ok(ccSrcCheck.includes('function tryInfectAnimalWithHorrorPotion') && (ccSrcCheck.match(/tryInfectAnimalWithHorrorPotion\(/g) || []).length >= 3, 'Holding Horror Potion and pressing/tapping an animal must infect it (both tap paths + definition)');
        assert.ok(ccSrcCheck.includes("HORROR_POTION_ANIMAL_TYPES = new Set(['cow', 'pig', 'sheep', 'chicken', 'wolf', 'horse', 'villager'])"), 'Horses AND Villagers must be horror-infectable (potion set includes horse + villager)');
        assert.ok(ccSrcCheck.includes('emitStairBox') && ccSrcCheck.includes('STAIR_BLOCK_IDS') && ccSrcCheck.includes("out: 'b_184'") && ccSrcCheck.includes("out: 'b_188'"), 'CubeCraft must ship stair blocks (custom slab+raised-half mesh, shaped collision, 6-blocks-to-4-stairs recipes)');
        assert.ok(ccSrcCheck.includes('function isInGateSkull') && ccSrcCheck.includes("slots[ti] = { id: 'diamond', qty: 64 }") && ccSrcCheck.includes("slots[ti] = { id: 'b_113', qty: 64 }"), 'Gate skulls must contain treasure chests stacked with diamonds & Blocks of Netherite');
        assert.ok(ccSrcCheck.includes("loot('ender_pearl', 1)") && ccSrcCheck.includes('basalt_deltas') && ccSrcCheck.includes('crimson_forest') && ccSrcCheck.includes('soul_sand_valley'), 'Endermen must drop at most 1 pearl; all 5 Nether biomes must exist with labels');
        assert.ok(ccSrcCheck.includes('const STARTER_COST = 1000000') && ccSrcCheck.includes('function grantStarterKit') && ccSrcCheck.includes('function maybeGrantStarterKitForNewWorld') && gamesHtmlRealistic.includes('id="btn-cc-starter"'), 'CubeCraft must ship the 1,000,000-coin Starting Tools purchase with per-world kit grants + new-world auto-grant');
        assert.ok(!/const\s+(?:sheepVar|cowVar|chkVar)\s*=\s*Math\.abs\(Math\.floor\(\(m\.x/.test(ccSrcCheck), 'Animal breed/coat colors must NEVER be derived from moving m.x/m.z coordinates (prevents color flickering while walking!)');
        // Ensure zero accidental duplicate Horse branch inside render3D()
        const horseBranches = ccSrcCheck.match(/\} else if \(m\.type === 'horse'\) \{/g) || [];
        assert.equal(horseBranches.length, 1, `Expected exactly 1 horse branch (its AI; the AnimalKit draws it), got ${horseBranches.length}`);
        // 💰 300-Coin Realistic Mode Purchase Guard!
        assert.equal(CC.getRealisticCost(), 300, 'Realistic Mode must cost 300 coins');
        assert.equal(CC.isRealisticOwned(), false, 'Realistic Mode must start unowned in a fresh session');
        assert.equal(CC.isRealisticMode(), false, 'Realistic Mode must start OFF by default in a fresh session');
        const realBtn = sandbox.document.getElementById('btn-cc-realistic');
        // With < 300 coins (150 coins), buying Realistic Mode MUST be refused with 0 coins deducted!
        sandbox.localStorage.setItem('cube_arcade_coins', '150');
        assert.equal(CC.toggleRealisticMode(true), false, 'Realistic Mode must be blocked when player has fewer than 300 coins');
        assert.ok(realBtn.textContent.includes('300'), `Before purchase, Realistic Mode button must show 300 coins (got "${realBtn.textContent}")`);
        assert.equal(CC.isRealisticOwned(), false, 'Realistic Mode must remain unowned after insufficient-coin attempt');
        assert.equal(CC.isRealisticMode(), false, 'Realistic Mode must stay OFF after insufficient-coin attempt');
        assert.equal(sandbox.localStorage.getItem('cube_arcade_coins'), '150', 'Failed Realistic Mode purchase must deduct 0 coins');
        // With 500 coins, buying Realistic Mode deducts exactly 300 coins (500 -> 200), unlocks permanently & enables Realistic Mode!
        sandbox.localStorage.setItem('cube_arcade_coins', '500');
        assert.equal(CC.toggleRealisticMode(true), true, 'toggleRealisticMode(true) with 500 coins must purchase & enable Realistic Mode');
        assert.equal(CC.isRealisticOwned(), true, 'Realistic Mode must be permanently owned after 300-coin purchase');
        assert.equal(sandbox.localStorage.getItem('cube_cubecraft_realistic_owned'), '1', 'Realistic Mode ownership must persist to cube_cubecraft_realistic_owned');
        assert.equal(sandbox.localStorage.getItem('cube_arcade_coins'), '200', 'Buying Realistic Mode must spend exactly 300 coins (500 -> 200)');
        assert.equal(CC.isRealisticMode(), true, 'isRealisticMode() must report true when ON');
        assert.equal(sandbox.localStorage.getItem('cube_cc_realistic_mode'), '1', 'Realistic Mode preference must persist to localStorage');
        assert.equal(realBtn.getAttribute('aria-pressed'), 'true', 'Realistic Mode toolbar button must reflect aria-pressed="true"');
        // Turning OFF then back ON again must be FREE once owned (coins stay at 200)!
        assert.equal(CC.toggleRealisticMode(false), false, 'Owned Realistic Mode must toggle OFF cleanly');
        assert.equal(CC.toggleRealisticMode(true), true, 'Owned Realistic Mode must toggle back ON for free');
        assert.equal(sandbox.localStorage.getItem('cube_arcade_coins'), '200', 'Re-enabling owned Realistic Mode must spend 0 extra coins');
        // 🧰 STARTING TOOLS: 1,000,000-coin one-time purchase -> kit granted once per world!
        assert.equal(CC.getStarterCost(), 1000000, 'Starting Tools must cost exactly 1,000,000 coins');
        assert.equal(CC.isStarterOwned(), false, 'Starting Tools must start unowned in a fresh session');
        const starterBtn = sandbox.document.getElementById('btn-cc-starter');
        assert.ok(starterBtn.textContent.includes('1,000,000'), `Starting Tools button must show the 1,000,000 price before purchase (got "${starterBtn.textContent}")`);
        CC.setMode('survival');
        sandbox.localStorage.setItem('cube_arcade_coins', '150000');
        assert.equal(reg._testBuyStartingTools(), false, 'Starting Tools must refuse purchase with fewer than 1,000,000 coins');
        assert.equal(sandbox.localStorage.getItem('cube_arcade_coins'), '150000', 'Failed Starting Tools purchase must deduct 0 coins');
        assert.equal(CC.isStarterOwned(), false, 'Starting Tools must remain unowned after insufficient-coin attempt');
        sandbox.localStorage.setItem('cube_arcade_coins', '1500000');
        assert.equal(reg._testBuyStartingTools(), true, 'Buying Starting Tools with 1,500,000 coins must succeed');
        assert.equal(sandbox.localStorage.getItem('cube_arcade_coins'), '500000', 'Buying Starting Tools must deduct exactly 1,000,000 coins (1,500,000 -> 500,000)');
        assert.equal(CC.isStarterOwned(), true, 'Starting Tools must be owned after purchase');
        assert.equal(sandbox.localStorage.getItem('cube_cubecraft_starter_owned'), '1', 'Starting Tools ownership must persist to cube_cubecraft_starter_owned');
        const dbgStarter = reg.getDebugState();
        assert.ok((dbgStarter.inv.iron_sword || 0) >= 1 && (dbgStarter.inv.iron_pick || 0) >= 1 && (dbgStarter.inv.iron_axe || 0) >= 1, 'Starter kit purchase must grant Iron Sword/Pickaxe/Axe right away');
        assert.ok((dbgStarter.inv.b_30 || 0) >= 32 && (dbgStarter.inv.steak || 0) >= 1 && (dbgStarter.inv.bread || 0) >= 1 && (dbgStarter.inv.apple || 0) >= 1, 'Starter kit must grant torches & food right away');
        assert.equal(dbgStarter.starterKitInCurrentWorld, true, 'Kit must count as claimed in the current world after purchase grant');
        assert.equal(reg._testBuyStartingTools(), true, 'Owned Starting Tools button must respond');
        assert.equal(reg.getDebugState().inv.iron_sword, 1, 'Starter kit must grant only ONCE per world (no farming the same world!)');
        assert.ok(starterBtn.textContent.includes('Claimed'), `Starting Tools button must show Claimed for this world (got "${starterBtn.textContent}")`);
        const dbgReal = reg.getDebugState();
        assert.equal(dbgReal.realisticMode, true, 'getDebugState().realisticMode must be true when enabled');
        assert.equal(dbgReal.realisticOwned, true, 'getDebugState().realisticOwned must be true after purchase');
        assert.equal(dbgReal.realisticCost, 300, 'getDebugState().realisticCost must equal 300');
        assert.equal(dbgReal.realisticShaders, true, 'Realistic Mode shader uniforms (incl. uHeldGlow) must be compiled & wired');
        assert.equal(typeof dbgReal.worldShaderFallback, 'boolean', 'Debug state must expose whether the terrain-shader fallback program had to take over');
        assert.ok(dbgReal.chunksDrawn >= 0, 'Debug state must report terrain chunks drawn');
        // Permanent Animal Color Lock Test: moving Chickens/Cows/Sheep/Pigs/Wolves/Horses/Villagers across the world must NEVER change their colorVariant/coat/profession!
        const colorsBeforeMove = reg.getDebugState().animals.map(a => `${a.type}:${a.colorVariant}:${a.coat}:${a.profession}`);
        assert.ok(colorsBeforeMove.length >= 4, 'Must have live animals to test permanent color stability');
        const movedSnap1 = reg._testMoveAllAnimals(7.3, 5.7).map(a => `${a.type}:${a.colorVariant}:${a.coat}:${a.profession}`);
        const movedSnap2 = reg._testMoveAllAnimals(-4.9, 8.1).map(a => `${a.type}:${a.colorVariant}:${a.coat}:${a.profession}`);
        assert.deepEqual(movedSnap1, colorsBeforeMove, 'Animals must NEVER change colorVariant/coat/profession after walking (+7.3, +5.7)');
        assert.deepEqual(movedSnap2, colorsBeforeMove, 'Animals must NEVER change colorVariant/coat/profession after walking again (-4.9, +8.1)');
        // Dynamic Hand-Held Torch Lighting in Realistic Mode!
        reg._testGiveAndSelect('b_30', 1);
        reg._testSetDayPhase(0.72);
        assert.equal(reg.getDebugState().heldGlowActive, true, 'Holding a Torch in Realistic Mode must activate dynamic hand-held point lighting (uHeldGlow)');
        // Horse Apple Healing!
        reg._testGiveItem('apple', 2);
        assert.equal(reg._testFeedHorseApple(0, 'apple'), true, 'Feeding an Apple to a Horse must heal it');
        // Spawn Realistic Mode hostile mobs (Zombie, Skeleton, Creeper, Spider, Enderman, Blaze, Wither Skeleton, Piglin, Ghast, Hoglin, Magma Cube, Strider, Chicken Jockey) and render cleanly!
        CC.setMode('creative');
        for (const rEgg of ['egg_zombie', 'egg_skeleton', 'egg_creeper', 'egg_spider', 'egg_enderman', 'egg_blaze', 'egg_wither_skeleton', 'egg_piglin', 'egg_ghast', 'egg_hoglin', 'egg_magma_cube', 'egg_strider', 'egg_chicken_jockey']) {
            assert.equal(reg._testUseSpawnEgg(rEgg), true, `Must spawn ${rEgg} in Realistic Mode render test`);
        }
        // 💻 CODE COMMANDS: always day/night locks, never-rain lock, no trees, no water, flood, flat world, animal rain, reset!
        reg._testMove(20.5, 80, 20.5, 0, 0);
        assert.ok(reg._testRunCode('make it always daytime').includes('ALWAYS DAYTIME'), 'Code "always daytime" must confirm the lock');
        assert.equal(reg._testGetCodeState().alwaysDay, true, 'Code always-day flag must latch ON');
        for (let s = 0; s < 5; s++) reg._testStep(0.1);
        assert.ok(Math.abs(reg.getDebugState().dayPhase - 0.18) < 0.01, `Always Day must pin dayPhase to 0.18 (got ${reg.getDebugState().dayPhase})`);
        assert.ok(reg._testRunCode('make it always night time').includes('ALWAYS NIGHT'), 'Code "always night" must confirm the lock');
        assert.equal(reg._testGetCodeState().alwaysNight, true, 'Code always-night flag must latch ON');
        for (let s = 0; s < 5; s++) reg._testStep(0.1);
        assert.ok(Math.abs(reg.getDebugState().dayPhase - 0.70) < 0.01, `Always Night must pin dayPhase to 0.70 (got ${reg.getDebugState().dayPhase})`);
        assert.ok(reg._testRunCode('make it always not raining').includes('NEVER RAINING'), 'Code "always not raining" must confirm never-rain');
        assert.equal(reg._testGetCodeState().alwaysClear, true, 'Code never-rain flag must latch ON');
        for (let s = 0; s < 5; s++) reg._testStep(0.1);
        assert.equal(reg.getDebugState().weather, 'clear', 'Never-rain lock must keep weather clear');
        const landCount = (ids) => { let n = 0; for (let x = 0; x <= 40; x += 2) for (let z = 0; z <= 40; z += 2) for (let y = 58; y <= 110; y++) if (ids.has(reg._testGetBlock(x, y, z))) n++; return n; };
        const WOOD_AND_LEAVES = new Set([4, 5, 26, 50, 51, 53, 54, 56, 57, 59, 60, 62, 63, 65]), WATER = new Set([8]);
        reg._testSetBlock(21, 104, 21, 6); // a plank of your own house
        reg._testRunCode('no more trees'); for (let k = 0; k < 24; k++) reg._testStep(0.05); // far chunks follow within a few pictures
        assert.equal(landCount(new Set([5, 50, 53, 56, 59, 62, 65])), 0, /* leaves only: the posts of village houses are logs and stay */ 'Code "no more trees" must remove every tree');
        reg._testRunCode('whole world is water'); reg._testStep(0.05);
        assert.ok(landCount(WATER) > 400, `Code flood must turn the land into a sea (${landCount(WATER)} water cells)`);
        reg._testRunCode('no more water'); reg._testStep(0.05);
        assert.equal(landCount(WATER), 0, 'Code "no more water" must dry out the whole world');
        reg._testRunCode('make the world flat'); reg._testStep(0.05);
        assert.equal(reg._testGetBlock(20, 66, 20), 1, 'Code flat world must put Grass surface at Y=66');
        assert.equal(reg._testGetBlock(20, 67, 20), 0, 'Code flat world must clear everything above Y=66');
        assert.equal(reg._testGetBlock(21, 104, 21), 6, 'Code rules must never destroy what you built');
        const animalsBeforeCode = reg.getDebugState().animals.length;
        reg._testRunCode('animal rain');
        assert.equal(reg.getDebugState().animals.length, animalsBeforeCode + 12, 'Code "animal rain" must drop exactly 12 animals from the sky');
        assert.ok(reg._testRunCode('help').includes('animal rain'), 'Code help must list animal rain');
        assert.ok(reg._testRunCode('xyzzy nonsense').includes('Unknown command'), 'Unknown Code commands must be rejected with help guidance');
        // 🔊 Rain audio must STOP when paused (and resume computed target when unpaused)!
        reg._testRunCode('rain');
        reg._testSetWeatherIntensity(1);
        for (let s = 0; s < 8; s++) reg._testStep(0.1);
        reg._testTogglePause();
        for (let s = 0; s < 8; s++) reg._testStep(0.1);
        assert.equal(reg.getDebugState().rainAudioTarget, 0, 'Rain audio target must be ZERO while paused');
        reg._testTogglePause();
        reg._testRunCode('reset');
        const codeEnd = reg._testGetCodeState();
        assert.ok(!codeEnd.alwaysDay && !codeEnd.alwaysNight && !codeEnd.alwaysClear && !codeEnd.noWater && !codeEnd.noTrees && !codeEnd.flat && !codeEnd.flood, 'Code "reset" must clear every Code rule');
        reg._testSetHealthHunger(10, 10);

        // 👾 Enderman: stare = angry forever, water burns + teleports, MAX 1 pearl; 🐾 animals wander to NEW places!
        CC.setMode('survival');
        reg._testSetDayPhase(0.16);
        for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) for (let y = 119; y <= 126; y++) reg._testSetBlock(x, y, z, y === 119 ? 3 : 0); // an open stone floor
        reg._testMove(0.5, 120.001, 7.5, 0, 0);
        while (reg._testKillHostileType('enderman')) { /* only the new one may stay */ }
        CC.setMode('creative');
        assert.equal(reg._testUseSpawnEgg('egg_enderman'), true, 'Must spawn an Enderman for stare test');
        CC.setMode('survival');
        const newestEnderman = () => reg.getDebugState().zombies.filter(z => z.type === 'enderman').pop();
        const enderSpawn = newestEnderman();
        assert.ok(enderSpawn, 'Spawned Enderman must be tracked');
        const epp = reg.getDebugState().player, eyeGap = Math.hypot(enderSpawn.x - epp.x, enderSpawn.z - epp.z);
        reg._testMove(epp.x, epp.y, epp.z, Math.atan2(-(enderSpawn.x - epp.x), -(enderSpawn.z - epp.z)), Math.atan2(enderSpawn.y + 2.54 - epp.y - 1.52, eyeGap)); // straight into its eyes!
        reg._testStep(0.05);
        assert.ok(reg.getDebugState().endermanProvoked >= 1, 'Looking an Enderman in the eyes must ANGER it (stare aggro)!');
        let burned = false; // it blinks around by itself, so the water may miss it once
        for (let round = 0; round < 4 && !burned; round++) {
            const enderNow = newestEnderman();
            if (!enderNow) break;
            for (const up of [0, 1]) reg._testSetBlock(Math.floor(enderNow.x), Math.floor(enderNow.y) + up, Math.floor(enderNow.z), 8);
            for (let s = 0; s < 24 && !burned; s++) { reg._testStep(0.05); burned = reg.getDebugState().zombies.some(z => z.type === 'enderman' && z.hp < 12); }
        }
        assert.ok(burned, 'Water must DAMAGE the Enderman (then it teleports away)!');
        reg._testCollectDrops();
        const pearlsBeforeKill = reg.getDebugState().inv.ender_pearl || 0;
        assert.equal(reg._testKillHostileType('enderman'), true, 'Must kill an Enderman for pearl-cap test');
        reg._testCollectDrops();
        assert.equal((reg.getDebugState().inv.ender_pearl || 0) - pearlsBeforeKill, 1, 'Enderman must drop AT MOST ONE Ender Pearl');
        const chickStart = reg.getDebugState().animals.find(a => a.type === 'chicken');
        assert.ok(chickStart, 'Wander test needs a chicken');
        let chickMoved = 0; // the farthest place it reached: it may well walk back again
        for (let s = 0; s < 240; s++) { reg._testStep(0.1); const at = reg.getDebugState().animals.find(a => a.type === 'chicken'); if (at) chickMoved = Math.max(chickMoved, Math.hypot(at.x - chickStart.x, at.z - chickStart.z)); }
        if (process.env.LOUD) console.log('chicken', chickMoved.toFixed(1));
        assert.ok(chickMoved > 3.5, `Animals must wander to NEW places (chicken moved only ${chickMoved.toFixed(1)} blocks in 24s — circling bug!)`);

        // Render Realistic Mode cleanly across Daytime, Golden Sunset, Starry Night (fireflies), and Rain!
        for (const pDay of [0.16, 0.45, 0.72]) {
            reg._testSetDayPhase(pDay);
            reg._testStep(0.05);
        }
        CC.toggleWeather();
        reg._testStep(0.05);
        CC.toggleWeather();
        assert.equal(CC.toggleRealisticMode(false), false, 'toggleRealisticMode(false) must cleanly disable Realistic Mode');
        assert.equal(sandbox.localStorage.getItem('cube_cc_realistic_mode'), '0', 'Disabling Realistic Mode must persist "0" to localStorage');
        reg._testSetDayPhase(0.16);

        // 🔥🟣🌌 NO EARTH ANIMALS IN NETHER + ANIMALS WALKING INTO NETHER OR END PORTALS TELEPORT THERE!
        {
            reg._testTravelTo('nether');
            assert.equal(reg.getDebugState().dimension, 'nether', 'Must enter The Nether');
            assert.equal(reg._testGetEarthAnimals().length, 0, 'The Nether must NEVER naturally have any Earth animals (pig/cow/sheep/chicken/wolf/horse)');
            // Spawn eggs for Earth animals must ALSO be blocked in The Nether (only portal entry allowed!)
            CC.setMode('creative');
            for (const eggK of ['egg_pig', 'egg_cow', 'egg_sheep', 'egg_chicken', 'egg_wolf', 'egg_horse']) {
                reg._testClickHeldSpawnEgg(eggK);
            }
            assert.equal(reg._testGetEarthAnimals().length, 0, 'Earth animal Spawn Eggs must NOT spawn Earth animals directly inside The Nether');
            // Return to Overworld -> let a Pig naturally walk into a 🟣 Nether Portal (153) AND a Cow walk into a 🌌 End Portal (156)!
            reg._testTravelTo('overworld');
            assert.equal(reg.getDebugState().dimension, 'overworld', 'Must return to Overworld');
            reg._testMove(52.5, 101.001, 52.5, 0, 0);
            assert.equal(reg._testWalkAnimalIntoPortal('pig', 153, 50, 101, 50), true, 'A Pig walking into a Nether Portal (153) must teleport out of the Overworld');
            assert.ok(reg._testGetPortalAnimals().nether.some(a => a.type === 'pig'), 'Teleported Pig must be queued for The Nether');
            assert.equal(reg._testWalkAnimalIntoPortal('cow', 156, 56, 101, 50), true, 'A Cow stepping onto an End Portal (156) must teleport out of the Overworld');
            assert.ok(reg._testGetPortalAnimals().end.some(a => a.type === 'cow'), 'Teleported Cow must be queued for The End');
            // Travel to The Nether -> the Pig that walked through the Nether Portal MUST now be there (and ONLY that Pig — not the Cow!)
            reg._testTravelTo('nether');
            const netherEarth = reg._testGetEarthAnimals();
            assert.equal(netherEarth.length, 1, 'Exactly 1 Earth animal (the portal Pig) must be in The Nether');
            assert.equal(netherEarth[0].type, 'pig', 'The Earth animal in The Nether must be the Pig that went through the Nether Portal');
            assert.equal(netherEarth[0].viaPortal, true, 'The Pig in The Nether must be marked viaPortal=true');
            // Travel to The End -> the Cow that walked into the End Portal MUST now be there!
            reg._testTravelTo('end');
            const endEarth = reg._testGetEarthAnimals();
            assert.equal(endEarth.length, 1, 'Exactly 1 Earth animal (the portal Cow) must be in The End');
            assert.equal(endEarth[0].type, 'cow', 'The Earth animal in The End must be the Cow that went through the End Portal');
            assert.equal(endEarth[0].viaPortal, true, 'The Cow in The End must be marked viaPortal=true');
            // Travel back to The Nether -> the Pig must STILL be waiting there!
            reg._testTravelTo('nether');
            assert.equal(reg._testGetEarthAnimals().some(a => a.type === 'pig' && a.viaPortal), true, 'The Pig that teleported to The Nether must persist when revisiting The Nether');
            // Return cleanly to Overworld!
            reg._testTravelTo('overworld');
        }

        // 📦 CHEST DIALOG STAYS OPEN (closedby="closerequest" — NEVER flashes closed on tap!) + PUT CHEST ITEMS INTO ANY OF YOUR 9 BOTTOM HOTBAR SQUARES!
        {
            const htmlChest = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
            assert.ok(htmlChest.includes('id="cubecraft-chest-dialog" class="cc-craft-dialog" closedby="closerequest"'), 'Chest dialog must use closedby="closerequest" so tapping a Chest NEVER auto-dismisses it in <1s');
            assert.ok(htmlChest.includes('id="cubecraft-craft-dialog" class="cc-craft-dialog" closedby="closerequest"'), 'Crafting Table dialog must also use closedby="closerequest" so tapping a Crafting Table NEVER auto-dismisses it');
            assert.ok(ccSrcCheck.includes('data-chest-hotbar-slot') && ccSrcCheck.includes('YOUR LITTLE SQUARES ON THE BOTTOM'), 'Chest dialog must display all 9 bottom Hotbar squares so players can put chest items straight into any bottom square');
            CC.setMode('survival');
            reg._testResetSurvivalInventory();
            const cgChest = reg._testGetHorseCages()[0];
            reg._testMove(cgChest.chestX + 1.5, cgChest.chestY + 1.001, cgChest.chestZ + 1.5, 0, 0);
            assert.equal(reg._testOpenChestAt(cgChest.chestX, cgChest.chestY, cgChest.chestZ), true, 'Opening the Horse Rescue Chest must succeed');
            const rSlotsNow = reg._testChestSlots(cgChest.chestX, cgChest.chestY, cgChest.chestZ);
            const saddleIdx = rSlotsNow.findIndex(s => s && s.id === 'saddle');
            assert.ok(saddleIdx >= 0, 'Rescue Chest must contain a Saddle to move into a bottom square');
            const movedSaddle = CC.moveChestSlotToHotbar(saddleIdx, 4);
            assert.equal(movedSaddle, 1, 'Moving Saddle from Chest into Bottom Square #5 must move 1 Saddle');
            assert.equal(CC.getInventoryState().hotbar[4], 'saddle', 'Saddle moved from Chest must appear right inside Bottom Square #5 (index 4)');
            assert.equal(reg._testChestSlots(cgChest.chestX, cgChest.chestY, cgChest.chestZ)[saddleIdx], null, 'Taken Saddle must be removed from its Chest square');
            // Also works in Creative Mode: moving Bone Meal from Chest straight into Bottom Square #2!
            CC.setMode('creative');
            const bmIdx = reg._testChestSlots(cgChest.chestX, cgChest.chestY, cgChest.chestZ).findIndex(s => s && s.id === 'bone_meal');
            assert.ok(bmIdx >= 0, 'Rescue Chest must contain Bone Meal');
            assert.ok(CC.moveChestSlotToHotbar(bmIdx, 1) >= 1, 'Moving Bone Meal from Chest into Bottom Square #2 must work in Creative too');
            assert.equal(CC.getInventoryState().hotbar[1], 'bone_meal', 'Bone Meal moved from Chest must appear right inside Bottom Square #2 in Creative mode');
        }
    }

    // 🧰 Every NEW world auto-grants Starting Tools when owned (last CubeCraft check before pass!)
    reg._testCreateWorld('Starter Kit World', 'survival', 'normal');
    const dbgNewWorld = reg.getDebugState();
    assert.ok((dbgNewWorld.inv.iron_sword || 0) >= 1 && (dbgNewWorld.inv.iron_pick || 0) >= 1 && (dbgNewWorld.inv.iron_axe || 0) >= 1, 'A brand-new world must AUTO-GRANT Starting Tools (owned) without pressing the button');
    assert.ok((dbgNewWorld.inv.b_30 || 0) >= 32 && (dbgNewWorld.inv.b_17 || 0) >= 1 && (dbgNewWorld.inv.steak || 0) >= 1, 'New-world starter kit must include torches, Crafting Table & food');
    assert.equal(dbgNewWorld.starterKitInCurrentWorld, true, 'New world must count Starting Tools as claimed there');
    pass('CubeCraft 3D Minecraft+ (#123): Realistic Mode Shaders/Water/Sunbeams/Shadows, Lifelike Animals & Villagers, Caged Horses + Saddle Riding, Saplings + Bone Meal, Direct Press Mining, Survival Crafting Table, Host/Join Online, God/OP/Haunted Modes & Multiple Infinite Worlds verified');
} catch (err) {
    fail('CubeCraft 3D Minecraft+ VM smoke test', err);
}

try {
    // 4f. Battle... (#187): Shifting Arena Walls every round + identical Host/Guest sync on start & rematch!
    const sharedBattleStore = new Map();
    const makeBattleClient = () => {
        const { sandbox } = makeBaseSandbox('battle');
        sandbox.localStorage = {
            getItem: (k) => (sharedBattleStore.has(k) ? sharedBattleStore.get(k) : null),
            setItem: (k, v) => sharedBattleStore.set(k, String(v)),
            removeItem: (k) => sharedBattleStore.delete(k)
        };
        sandbox.CUBE_FIREBASE_CONFIG = { projectId: 'cube4fun-eefe2' };
        sandbox.document.querySelectorAll = () => [];
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sandbox, { filename: 'arcade-3d-fx.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-n.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-n.js' });
        return sandbox;
    };

    // Solo / Robot mode: walls MUST change layout & positions on EVERY rematch!
    const soloSb = makeBattleClient();
    let prevIdx = -1;
    let prevSig = '';
    const seenLayouts = new Set();
    for (let r = 0; r < 12; r++) {
        if (r === 0) soloSb.BattleActions.startSoloBot('insane');
        else soloSb.BattleActions.rematch();
        const st = soloSb.__getBattleState();
        const sig = st.walls.map(w => `${w.x},${w.y},${w.w},${w.h}`).join('|');
        if (r > 0) {
            assert.notEqual(st.wallLayoutIdx, prevIdx, `Round ${r + 1} must change to a different wall layout`);
            assert.notEqual(sig, prevSig, `Round ${r + 1} wall coordinates must change`);
        }
        assert.ok(st.walls.length >= 6, 'Arena must have at least 6 solid cover walls');
        prevIdx = st.wallLayoutIdx;
        prevSig = sig;
        seenLayouts.add(st.wallLayoutName);
    }
    assert.ok(seenLayouts.size >= 4, `Expected multiple distinct wall layouts across 12 rounds (got ${seenLayouts.size})`);

    // Online 2P Host + Guest: capture poll callback to verify exact same walls on start AND synchronized shift on Rematch!
    const makeSyncedBattleClient = () => {
        const sb = makeBattleClient();
        let pollFn = null;
        sb.setInterval = (fn) => { pollFn = fn; return 1; };
        sb.clearInterval = () => { pollFn = null; };
        sb._poll = async () => { if (pollFn) await pollFn(); };
        return sb;
    };
    const hostSb = makeSyncedBattleClient();
    const guestSb = makeSyncedBattleClient();
    hostSb.BattleActions.openHostSetup();
    hostSb.document.getElementById('battle-host-code-input').value = 'WALL88';
    await hostSb.BattleActions.setHostCode();
    guestSb.BattleActions.openJoinSetup();
    guestSb.document.getElementById('battle-join-name-input').value = 'Alex';
    guestSb.document.getElementById('battle-join-code-input').value = 'WALL88';
    await guestSb.BattleActions.sendJoinRequest();

    await hostSb._poll();
    await guestSb._poll();
    const hR1 = hostSb.__getBattleState();
    const gR1 = guestSb.__getBattleState();
    assert.equal(hR1.uiView, 'playing', 'Host must auto-start at 2/2');
    assert.equal(gR1.uiView, 'playing', 'Guest must auto-start at 2/2');
    assert.equal(gR1.wallLayoutIdx, hR1.wallLayoutIdx, 'Guest must match Host wallLayoutIdx on Round 1');
    assert.equal(gR1.wallSeed, hR1.wallSeed, 'Guest must match Host wallSeed on Round 1');
    const r1SigH = hR1.walls.map(w => `${w.x},${w.y},${w.w},${w.h}`).join('|');
    const r1SigG = gR1.walls.map(w => `${w.x},${w.y},${w.w},${w.h}`).join('|');
    assert.equal(r1SigG, r1SigH, 'Host and Guest wall positions must be 100% identical on Round 1');

    // Host triggers Rematch -> BOTH Host & Guest shift together to a brand-new wall layout!
    hostSb.BattleActions.rematch();
    await guestSb._poll();
    const hR2 = hostSb.__getBattleState();
    const gR2 = guestSb.__getBattleState();
    assert.notEqual(hR2.wallLayoutIdx, hR1.wallLayoutIdx, 'Rematch must change wall layout');
    assert.equal(gR2.wallLayoutIdx, hR2.wallLayoutIdx, 'Guest must sync to new wallLayoutIdx on Rematch');
    assert.equal(gR2.wallSeed, hR2.wallSeed, 'Guest must sync to new wallSeed on Rematch');
    const r2SigH = hR2.walls.map(w => `${w.x},${w.y},${w.w},${w.h}`).join('|');
    const r2SigG = gR2.walls.map(w => `${w.x},${w.y},${w.w},${w.h}`).join('|');
    assert.equal(r2SigG, r2SigH, 'Host and Guest wall positions must be 100% identical on Round 2');
    assert.notEqual(r2SigH, r1SigH, 'Round 2 walls must move to different positions than Round 1');

    // Cross-device cloud path: SEPARATE localStorage per client + shared mock
    // Firestore REST store. The shared-localStorage test above cannot catch a
    // join that never reaches the cloud (host saw no request from friend).
    const cloudDocs = new Map();
    const cloudFetch = async (url, init = {}) => {
        const docId = decodeURIComponent(String(url).split('/documents/')[1].split('?')[0]);
        if ((init.method || 'GET') === 'PATCH') {
            const body = JSON.parse(init.body);
            const cur = cloudDocs.get(docId) || { fields: {} };
            Object.assign(cur.fields, body.fields);
            cloudDocs.set(docId, cur);
            return { ok: true, json: async () => cur };
        }
        const doc = cloudDocs.get(docId);
        if (!doc) return { ok: false, status: 404, json: async () => ({}) };
        return { ok: true, json: async () => doc };
    };
    const makeCloudBattleClient = () => {
        const { sandbox } = makeBaseSandbox('battle');
        const ownStore = new Map();
        sandbox.localStorage = {
            getItem: (k) => (ownStore.has(k) ? ownStore.get(k) : null),
            setItem: (k, v) => ownStore.set(k, String(v)),
            removeItem: (k) => ownStore.delete(k)
        };
        sandbox.CUBE_FIREBASE_CONFIG = { projectId: 'cube4fun-eefe2' };
        sandbox.document.querySelectorAll = () => [];
        sandbox.fetch = cloudFetch;
        let pollFn = null;
        sandbox.setInterval = (fn) => { pollFn = fn; return 1; };
        sandbox.clearInterval = () => { pollFn = null; };
        sandbox._poll = async () => { if (pollFn) await pollFn(); };
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sandbox, { filename: 'arcade-3d-fx.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-n.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-n.js' });
        return sandbox;
    };
    const cHost = makeCloudBattleClient();
    const cGuest = makeCloudBattleClient();
    cHost.BattleActions.openHostSetup();
    cHost.document.getElementById('battle-host-code-input').value = 'CLOUD7';
    await cHost.BattleActions.setHostCode();
    cGuest.BattleActions.openJoinSetup();
    cGuest.document.getElementById('battle-join-name-input').value = 'Sam';
    cGuest.document.getElementById('battle-join-code-input').value = 'CLOUD7';
    await cGuest.BattleActions.sendJoinRequest();
    assert.equal(cGuest.__getBattleState().uiView, 'join_waiting', 'Guest cloud join must confirm into join_waiting');
    assert.ok(cloudDocs.has('battle_rooms/room_CLOUD7'), 'Guest join must land in the cloud room doc');
    await cGuest._poll();
    await cHost._poll();
    const cHR = cHost.__getBattleState();
    assert.equal(cHR.uiView, 'playing', 'Cloud-only Host must see the guest request and auto-start');
    assert.ok(cHR.roster.some(r => r.name === 'Sam' && r.slot === 1), `Host roster must include cloud guest Sam, got ${JSON.stringify(cHR.roster)}`);
    await cGuest._poll();
    assert.equal(cGuest.__getBattleState().uiView, 'playing', 'Cloud-only Guest must auto-start with the Host');

    // Gun shop and KILL ALL: prices grow with the power, every gun works, one press on a full purse knocks everybody else out
    {
        const shop = makeCloudBattleClient(), coins = (c, n) => { if (n !== undefined) c.localStorage.setItem('cube_arcade_coins', n); return Number(c.localStorage.getItem('cube_arcade_coins')); }, state = () => shop.__getBattleState();
        const guns = state().guns; assert.ok(guns.length >= 8 && guns.some((g) => g.id === 'bazooka'), 'The shop must sell many guns and a bazooka');
        for (let i = 1; i < guns.length; i++) { assert.ok(guns[i].price > guns[i - 1].price, guns[i].id + ' must cost more'); assert.ok(guns[i].power > guns[i - 1].power, guns[i].id + ' must be stronger'); }
        coins(shop, 599); assert.equal(shop.BattleActions.buyGun('smg'), false, 'Too few coins buy nothing'); assert.equal(coins(shop), 599); assert.equal(guns.map((g) => g.price).join(), '0,600,1200,2000,3000,4400,6000,9000,16000', 'The prices of the shop');
        const all = guns.reduce((n, g) => n + g.price, 0); coins(shop, all); for (const g of guns.slice(1)) assert.equal(shop.BattleActions.buyGun(g.id), true); assert.equal(coins(shop), 0, 'Every gun is paid once');
        shop.BattleActions.buyGun('smg'); assert.equal(coins(shop), 0, 'A gun that you own is free'); assert.equal(JSON.parse(shop.localStorage.getItem('cube_battle_guns')).own.length, guns.length);
        for (const g of guns) for (const mode of ['easy', 'hard']) {
            shop.BattleActions.startSoloBot(mode); shop.BattleActions.buyGun(g.id); assert.equal(state().playerGuns[0], g.id); assert.equal(state().playerGuns[1], 'rifle', 'The robot keeps its gun');
            let spot = null; const walls = state().walls, free = (x, y, m) => walls.every((w) => Math.abs(x - w.x) > w.w / 2 + m || Math.abs(y - w.y) > w.h / 2 + m);
            for (let y = 110; y < 440 && !spot; y += 10) for (let x = 60; x < 640 && !spot; x += 10) { let ok = true; for (let k = 0; k <= 100 && ok; k += 10) ok = free(x + k, y, 22); if (ok) spot = [x, y]; }
            assert.ok(spot, 'A free place for the shot'); const full = state().players[1].hp; let shots = 0;
            for (let t = 0; t < 400 && state().players[1].hp > 0 && (mode === 'easy' || t < 60); t++) { shop.__battleTestSetPos(0, ...spot); shop.__battleTestSetPos(1, spot[0] + 95, spot[1]); if (shop.__battleTestFire(0) !== false) shots++; shop.__battleTestStep(0.016); }
            const left = state().players[1].hp; assert.ok(left < full, `${g.id} must hurt the robot (${mode})`); if (mode === 'easy') assert.equal(left, 0, `${g.id} must win`);
            assert.ok(state().players[0].hp > 0, 'My own shots never hurt me');
        }
        // KILL ALL alone against a robot: two presses, 1000 coins, no charge without a battle
        coins(shop, 999); shop.BattleActions.startSoloBot('insane'); assert.equal(shop.BattleActions.killAll(), false); assert.equal(shop.BattleActions.killAll(), false); assert.equal(coins(shop), 999, 'Not enough coins: nothing is paid');
        coins(shop, 1700); assert.equal(shop.BattleActions.killAll(), false, 'The first press only asks'); assert.equal(coins(shop), 1700); assert.equal(shop.BattleActions.killAll(), true);
        assert.ok(state().players[0].hp > 0 && state().players[1].hp === 0, 'Everybody is out except me'); assert.ok(coins(shop) >= 700, 'KILL ALL costs 1000 coins'); assert.ok(coins(shop) <= 1100, 'KILL ALL costs 1000 coins');
        const after = coins(shop); shop.BattleActions.killAll(); shop.BattleActions.killAll(); assert.equal(coins(shop), after, 'No charge when the battle is over');
        // Three players online, with the big robot: a guest shows the gun to the others and presses KILL ALL
        const room = [makeCloudBattleClient(), makeCloudBattleClient(), makeCloudBattleClient()], polls = async (n) => { for (let i = 0; i < n; i++) for (const c of room) await c._poll(); };
        room[0].BattleActions.openHostSetup(); room[0].BattleActions.selectPlayerCount(3); room[0].document.getElementById('battle-host-code-input').value = 'GUNS33'; await room[0].BattleActions.setHostCode();
        for (const i of [1, 2]) { coins(room[i], 10000); room[i].BattleActions.buyGun('bazooka'); room[i].BattleActions.openJoinSetup(); room[i].document.getElementById('battle-join-name-input').value = 'Kid' + i; room[i].document.getElementById('battle-join-code-input').value = 'GUNS33'; await room[i].BattleActions.sendJoinRequest(); await polls(1); }
        await polls(2); for (const c of room) { assert.equal(c.__getBattleState().uiView, 'playing', 'Three players must start'); assert.equal(c.__getBattleState().players.length, 3); }
        for (let i = 0; i < 12; i++) { for (const c of room) c.__battleTestStep(0.05); await polls(1); }
        const me2 = room[1].__getBattleState().mySlot; assert.equal(room[0].__getBattleState().playerGuns[me2], 'bazooka', 'The host sees the bazooka of the guest');
        assert.equal(room[1].BattleActions.killAll(), false); assert.equal(room[1].BattleActions.killAll(), true); assert.equal(coins(room[1]), 0, 'The guest pays 1000 coins');
        await polls(3); for (const c of room) { const st = c.__getBattleState(); assert.deepEqual(Array.from(st.players, (x) => x.hp > 0), [0, 1, 2].map((n) => n === me2), 'Only the one who pressed the button stands'); assert.equal(st.matchWinnerSlot, me2, 'and wins'); }
        assert.ok(!room[0].__getBattleState().boss || !room[0].__getBattleState().boss.alive, 'The big robot is out too');
        for (const id of ['btn-battle-shop', 'btn-battle-killall', 'battle-shop-overlay', 'battle-shop-list', 'battle-shop-coins', 'battle-shop-note']) assert.ok(fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8').includes(`id="${id}"`), 'games.html needs ' + id);
    }

    // Regression: Battle host must NOT claim LIVE when the cloud save fails
    // with 429 quota — the exact "dad typed my code, no such code" report.
    {
        const qBattle = makeCloudBattleClient();
        qBattle.fetch = async (url, init = {}) => (init.method === 'PATCH')
            ? { ok: false, status: 429, json: async () => ({}) }
            : { ok: false, status: 404, json: async () => ({}) };
        qBattle.BattleActions.openHostSetup();
        qBattle.document.getElementById('battle-host-code-input').value = 'QUOTA7';
        assert.equal(await qBattle.BattleActions.setHostCode(), false, 'Battle host must refuse LIVE when cloud save fails (429)');
        const qBattleState = qBattle.__getBattleState();
        assert.equal(qBattleState.uiView, 'host_setup', 'Battle host must stay on host_setup after a failed cloud save');
        assert.ok(/cloud/i.test(qBattleState.lastLobbyError), `Battle host must explain the cloud-save failure honestly, got: ${qBattleState.lastLobbyError}`);
    }

    pass(`Battle... (#187): Dynamic shifting arena walls verified across 12 solo rounds (${seenLayouts.size} layouts) + 2-client Host/Guest start & rematch sync + cloud-only join!`);
} catch (err) {
    fail('Battle... dynamic walls VM smoke test', err);
}

try {
    // 4g. Battle... (#187): realistic little mechs, the big boss mech and the arena are drawn from pictures; without pictures the simple look stays
    const src = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-n.js'), 'utf8');
    for (const rule of ['const PLAYER_RAD = 16;', 'const MAX_HP = 7;', 'const BULLET_SPD = 580;', 'const BOSS_RAD = 26;', 'const BOSS_BULLET_SPD = 420;', 'const FIRE_COOLDOWN = 0.25;']) assert.ok(src.includes(rule), `The new look must not change the rule ${rule}`);
    const boot = (pictures) => {
        const { sandbox, getEl } = makeBaseSandbox('battle'), count = { drawImage: 0, fill: 0, stroke: 0 }, painted = [];
        const makeCtx = (main) => new Proxy({ globalAlpha: 1, globalCompositeOperation: 'source-over', createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }), measureText: () => ({ width: 9 }),
            createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(pictures ? w * h * 4 : 9).fill(200) }), putImageData: (im) => { if (im.width === 88 || im.width === 132) painted.push(im.data.slice()); } },
        { get: (t, k) => (k in t ? t[k] : (...a) => { if (k === 'drawImage') assert.ok(a.slice(1).every(Number.isFinite), 'Every picture must have a place'); if (main && k in count) count[k]++; }) });
        const main = makeCtx(true), make = sandbox.document.createElement; getEl('canvas-battle').getContext = () => main;
        sandbox.document.createElement = (t) => { const el = make(t); if (t === 'canvas') { const g = makeCtx(false); el.getContext = () => g; } return el; };
        sandbox.document.querySelectorAll = () => []; const frames = []; sandbox.requestAnimationFrame = (f) => frames.push(f); let clock = 1000; sandbox.performance = { now: () => (clock += 0.2) };
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sandbox, { filename: 'arcade-3d-fx.js' });
        vm.runInContext(`((${BUILT_INS}) => {${src}\n})(${BUILT_INS});`, sandbox, { filename: 'arcade-extra-games-n.js' });
        return { sandbox, count, painted, play(n) { for (let i = 0; i < n; i++) { clock += 16; for (const f of frames.splice(0)) f(clock); } } };
    };
    const rich = boot(true); rich.sandbox.BattleActions.startSoloBot('insane'); rich.play(150);
    for (const k in rich.count) rich.count[k] = 0; rich.play(1);
    assert.ok(rich.count.drawImage >= 15, `The mechs, the walls and the floor must be pictures (${rich.count.drawImage})`);
    assert.ok(rich.count.fill + rich.count.stroke < 260, `One picture of the battle must stay cheap (${rich.count.fill + rich.count.stroke} shapes)`);
    const seen = (d) => { let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; }, small = rich.painted.filter((d) => d.length === 88 * 118 * 4), big = rich.painted.filter((d) => d.length === 132 * 196 * 4);
    assert.ok(small.length > 1 && small.every((d) => seen(d) > 900), `Every little mech picture must show a mech (${Math.min(...small.map(seen))})`);
    assert.ok(big.length > 1 && big.every((d) => seen(d) > 3000), `Every boss picture must show a big mech (${Math.min(...big.map(seen))})`);
    const plain = boot(false); plain.sandbox.BattleActions.startSoloBot('insane'); plain.play(20); for (const k in plain.count) plain.count[k] = 0; plain.play(1);
    assert.ok(plain.count.drawImage === 0 && plain.count.fill > 60, 'A browser that cannot make pictures must keep the simple look');
    pass(`Battle... (#187): realistic mechs, boss and arena (${small.length} mech and ${big.length} boss pictures, ${rich.count.drawImage} copies and ${rich.count.fill + rich.count.stroke} shapes in one frame), simple look as a spare`);
} catch (err) {
    fail('Battle... realistic look check', err);
}

// 4g. Cover Run invited-friend 2P: RANDOM Shooter vs Runner roles + synced play
try {
    assert.ok(fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8').includes('id="btn-cj-coverrun"'), 'Cover Run panel must keep its explicit Invite Friend button');
    const covStore = new Map();
    const makeCovClient = () => {
        const { sandbox } = makeBaseSandbox('coverrun');
        sandbox.localStorage = {
            getItem: (k) => (covStore.has(k) ? covStore.get(k) : null),
            setItem: (k, v) => covStore.set(k, String(v)),
            removeItem: (k) => covStore.delete(k)
        };
        sandbox.CUBE_FIREBASE_CONFIG = { projectId: 'cube4fun-eefe2' };
        sandbox.document.querySelectorAll = () => [];
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sandbox, { filename: 'arcade-3d-fx.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-multiplayer.js'), 'utf8'), sandbox, { filename: 'arcade-multiplayer.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-l.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-l.js' });
        return sandbox;
    };
    const covHost = makeCovClient();
    const covGuest = makeCovClient();
    covHost.CubeJoin.openLobby('coverrun');
    covHost.CubeJoin.openHostSetup();
    assert.equal(await covHost.CubeJoin.setHostCode('COV99'), true, 'Cover Run host code must set');
    covGuest.CubeJoin.openLobby('coverrun');
    covGuest.CubeJoin.openJoinSetup();
    assert.equal(await covGuest.CubeJoin.sendJoinRequest('COV99', 'Alex'), true, 'Cover Run guest join must succeed');
    await covHost.CubeJoin._pollNow();
    await covGuest.CubeJoin._pollNow();
    await covHost.CubeJoin._pollNow();
    const ch = covHost.__getCoverRunState();
    const cg = covGuest.__getCoverRunState();
    assert.equal(ch.onlineRole, 'host', 'Cover host role missing');
    assert.equal(cg.onlineRole, 'guest', 'Cover guest role missing');
    assert.ok(ch.shooterSlot === 0 || ch.shooterSlot === 1, `Shooter slot must be randomly 0 or 1 (got ${ch.shooterSlot})`);
    assert.equal(cg.shooterSlot, ch.shooterSlot, 'Both clients must agree on the random shooter slot');
    assert.notEqual(ch.isShooter, cg.isShooter, 'Exactly one player must be the Shooter');
    assert.notEqual(ch.isRunner, cg.isRunner, 'Exactly one player must be the Runner');
    assert.equal(ch.levelSeed, cg.levelSeed, 'Both clients must share the same seeded level');
    assert.equal(ch.carCount + ch.wallCount, cg.carCount + cg.wallCount, 'Both clients must see identical covers');
    assert.ok(ch.roleSplashActive && cg.roleSplashActive, 'Both clients must show the role splash at match start');
    assert.ok(ch.roleSplashText.includes(ch.isShooter ? 'SHOOTER' : 'RUNNER'), `Host splash must name its role, got "${ch.roleSplashText}"`);
    assert.ok(cg.roleSplashText.includes(cg.isShooter ? 'SHOOTER' : 'RUNNER'), `Guest splash must name its role, got "${cg.roleSplashText}"`);
    assert.ok(!ch.isShooter || !cg.isShooter ? true : false, 'Roles must be opposite');

    // Runner runs forward (whoever the coin flip picked) -> Host simulates -> Guest syncs back
    const runnerSb = ch.isRunner ? covHost : covGuest;
    const shooterSb = ch.isShooter ? covHost : covGuest;
    const runnerStartZ = (ch.isRunner ? ch : cg).player.z;
    runnerSb.__getCoverRunState()._testSetKeys({ KeyW: true });
    if (runnerSb === covGuest) {
        covGuest.CubeJoin.pushNow('coverrun');
        await covHost.CubeJoin._pollNow();
    }
    for (let i = 0; i < 90; i++) covHost.__getCoverRunState()._testStep(1 / 60);
    runnerSb.__getCoverRunState()._testSetKeys({});
    const chAfterRun = covHost.__getCoverRunState();
    assert.ok(chAfterRun.player.z > runnerStartZ + 35, `Runner must move forward on Host (z ${runnerStartZ} -> ${chAfterRun.player.z})`);
    covHost.CubeJoin.pushNow('coverrun');
    await covGuest.CubeJoin._pollNow();
    const cgAfterRun = covGuest.__getCoverRunState();
    assert.equal(cgAfterRun.player.z, chAfterRun.player.z, 'Guest Runner position must sync from Host');

    // Shooter: ONE bullet per shot, 5-round magazine, then MANUAL reload.
    shooterSb.__getCoverRunState()._testSetAim(chAfterRun.player.x, chAfterRun.player.z);
    for (let c = 0; c < 6; c++) shooterSb.__getCoverRunState()._testFire();
    if (shooterSb === covGuest) {
        covGuest.CubeJoin.pushNow('coverrun');
        await covHost.CubeJoin._pollNow();
    }
    for (let i = 0; i < 220; i++) covHost.__getCoverRunState()._testStep(1 / 60);
    const chAfterShot = covHost.__getCoverRunState();
    assert.equal(chAfterShot.magSize, 5, 'Shooter magazine must be 5');
    assert.equal(chAfterShot.shotsFiredTotal, 5, `Exactly 5 bullets from 6 clicks (6th denied, empty mag), got ${chAfterShot.shotsFiredTotal}`);
    assert.equal(chAfterShot.ammo, 0, 'Magazine must be empty after 5 shots');
    assert.equal(chAfterShot.reloading, false, 'Empty magazine must NOT auto-reload — manual reload required');
    // More clicks while empty still fire nothing
    shooterSb.__getCoverRunState()._testFire();
    if (shooterSb === covGuest) {
        covGuest.CubeJoin.pushNow('coverrun');
        await covHost.CubeJoin._pollNow();
    }
    for (let i = 0; i < 60; i++) covHost.__getCoverRunState()._testStep(1 / 60);
    assert.equal(covHost.__getCoverRunState().shotsFiredTotal, 5, 'Clicking with an empty magazine must not fire');
    // Manual reload (button/R) refills, then single shots work again
    shooterSb.__getCoverRunState()._testReload();
    if (shooterSb === covGuest) {
        covGuest.CubeJoin.pushNow('coverrun');
        await covHost.CubeJoin._pollNow();
    }
    for (let i = 0; i < 130; i++) covHost.__getCoverRunState()._testStep(1 / 60);
    const chReloaded = covHost.__getCoverRunState();
    assert.equal(chReloaded.ammo, 5, `Manual reload must refill to 5 (got ${chReloaded.ammo})`);
    assert.equal(chReloaded.reloading, false, 'Reload must finish');
    shooterSb.__getCoverRunState()._testFire();
    if (shooterSb === covGuest) {
        covGuest.CubeJoin.pushNow('coverrun');
        await covHost.CubeJoin._pollNow();
    }
    for (let i = 0; i < 40; i++) covHost.__getCoverRunState()._testStep(1 / 60);
    const chFinal = covHost.__getCoverRunState();
    assert.equal(chFinal.shotsFiredTotal, 6, 'One click after reload must fire exactly one bullet');
    assert.equal(chFinal.ammo, 4, 'Ammo must drop by exactly one per shot');
    pass('Cover Run invites: random Shooter/Runner roles, seeded identical covers, runner movement + shooter 1-bullet/5-round magazine + manual reload sync verified');
} catch (err) {
    fail('Cover Run online random-roles test', err);
}

// 4h. Cube Word Dash difficulties: Easy everyday / Medium tricky / Hard rare pools
try {
    const { sandbox } = makeBaseSandbox('wordle');
    sandbox.document.querySelectorAll = () => [];
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-h.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-h.js' });
    assert.equal(typeof sandbox.setWordleDifficulty, 'function', 'setWordleDifficulty must be global');
    assert.equal(typeof sandbox.__getWordleState, 'function', '__getWordleState must exist');
    const w0 = sandbox.__getWordleState();
    assert.ok(w0.poolSizes.easy >= 40 && w0.poolSizes.medium >= 40 && w0.poolSizes.hard >= 40, `Each difficulty pool needs 40+ words: ${JSON.stringify(w0.poolSizes)}`);
    const allPoolWords = [...w0.pools.easy, ...w0.pools.medium, ...w0.pools.hard];
    assert.ok(allPoolWords.every(w => /^[A-Z]{5}$/.test(w)), 'Every difficulty word must be 5 capital letters');
    assert.equal(new Set(allPoolWords).size, allPoolWords.length, 'Difficulty pools must be disjoint (no word in two tiers)');
    assert.ok(w0.pools.easy.includes('PIZZA') && w0.pools.easy.includes('APPLE'), 'Easy pool must hold everyday words');
    assert.ok(w0.pools.hard.includes('XYLEM') && w0.pools.hard.includes('OUIJA'), 'Hard pool must hold rare words');
    assert.ok(w0.pools[w0.difficulty].includes(w0.secret), `Secret "${w0.secret}" must come from the ${w0.difficulty} pool`);
    sandbox.setWordleDifficulty('hard');
    const wHard = sandbox.__getWordleState();
    assert.equal(wHard.difficulty, 'hard');
    assert.ok(wHard.pools.hard.includes(wHard.secret), `Hard secret "${wHard.secret}" must be a hard word`);
    sandbox.setWordleDifficulty('medium');
    const wMed = sandbox.__getWordleState();
    assert.equal(wMed.difficulty, 'medium');
    assert.ok(wMed.pools.medium.includes(wMed.secret), `Medium secret "${wMed.secret}" must be a medium word`);
    sandbox.setWordleDifficulty('easy');
    const wEasy = sandbox.__getWordleState();
    assert.equal(wEasy.difficulty, 'easy');
    assert.ok(wEasy.pools.easy.includes(wEasy.secret), `Easy secret "${wEasy.secret}" must be an easy word`);
    pass('Cube Word Dash: Easy/Medium/Hard word pools (disjoint, 5-letter, secret drawn per tier) verified');
} catch (err) {
    fail('Cube Word Dash difficulty test', err);
}

// 4i. Stuff (#189): giant color arena, forbidden color touch = death + respawn, 5-min rotation
//     + v2: 🧊 3D mode toggle, 🤖 Money Robot chase/lure/catch, 🌀 white portals
try {
    const { sandbox } = makeBaseSandbox('stuff');
    sandbox.document.querySelectorAll = () => [];
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sandbox, { filename: 'arcade-3d-fx.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-p.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-p.js' });
    const reg = sandbox.ExtraArcadeGames.registry.stuff;
    assert.ok(reg, 'Stuff must register with the arcade');
    reg.start();
    let st = sandbox.__getStuffState();
    assert.ok(st.active, 'Stuff must be active after start');
    assert.equal(st.cycleSec, 60, 'Forbidden color must rotate every minute (60s)');
    assert.ok(st.palette.includes(st.forbiddenColor), 'Forbidden color must be in the zone palette');
    assert.ok(st.colorTimer > 59, `Color timer must start at a full cycle (got ${st.colorTimer})`);
    assert.equal(st.zoneColorAt(st.spawn.x, st.spawn.y), 'safe', 'Spawn pad must always be safe');
    // 🧊 3D mode toggle (shared Cube3D pill): on draws the 3D world, off back to 2D
    assert.equal(st._testSet3D(true), true, 'Cube3D toggle must turn Stuff 3D ON');
    st._testStep(1 / 60);
    assert.equal(sandbox.__getStuffState().mode3d, true, 'Stuff state must report 3D mode on');
    assert.equal(st._testSet3D(false), false, 'Cube3D toggle must turn Stuff 3D OFF (2D)');
    st._testStep(1 / 60);
    assert.equal(sandbox.__getStuffState().mode3d, false, 'Stuff state must report 3D mode off');
    st._testSet3D(true);
    // 🤖 Money Robot + 🌀 portals present at start, robot luring to forbidden ground
    st = sandbox.__getStuffState();
    assert.ok(st.robot.active, 'Money Robot must be active at start');
    assert.equal(st.robot.speed, 180, 'Money Robot cruise speed must be the slower 180');
    assert.equal(st.robot.escapeSpeed, 195, 'Money Robot escape speed must be the slower 195 (below walk 230)');
    assert.ok(st.robot.escapeSpeed < 230, 'Money Robot escape must be slower than player walk speed');
    assert.equal(st.robotCoins, 100, 'Catching the Money Robot must pay lots of moolah (+100 coins)');
    assert.equal(st.portalCount, 6, 'Stuff must place 6 white portals (3 pairs)');
    assert.equal(st.portalCoins, 25, 'White portals must pay +25 coins');
    const pairCounts = {};
    for (const p of st.portals) pairCounts[p.pair] = (pairCounts[p.pair] || 0) + 1;
    assert.deepEqual(Object.values(pairCounts).sort(), [2, 2, 2], 'Portals must form exact pairs');
    assert.ok(st.robot.lure, 'Money Robot must pick a lure spot');
    assert.equal(st.zoneColorAt(st.robot.lure.x, st.robot.lure.y), st.forbiddenColor, 'Robot lure spot must be ON the forbidden color');
    assert.equal(st.robot.lureIsForbidden, true, 'Robot lure must be flagged forbidden');
    // Robot flees/drifts and drops its 💰 money trail while the player idles at spawn
    const deathsBefore = st.deaths;
    for (let i = 0; i < 180; i++) st._testStep(1 / 60);
    st = sandbox.__getStuffState();
    assert.equal(st.deaths, deathsBefore, 'Idling on the safe pad must not kill the player');
    assert.ok(st.trailCoinCount > 0, `Money Robot must drop a 💰 trail (got ${st.trailCoinCount})`);
    // 🌀 White disc: touch -> collect +25 ONCE, NO teleport (stay put), same disc is spent after
    const portal0 = st.portals[0];
    assert.ok(portal0 && !portal0.used, 'White disc 0 must start unused');
    st._testTeleport(portal0.x, portal0.y);
    st._testStep(1 / 60);
    const afterPortal = sandbox.__getStuffState();
    assert.equal(afterPortal.portalsUsed, 1, 'Touching a white disc must collect it');
    assert.equal(afterPortal.portalCoinsEarned, 25, 'White disc must pay +25 coins');
    assert.equal(afterPortal.player.x, portal0.x, 'White disc must NOT teleport the player (x stays)');
    assert.equal(afterPortal.player.y, portal0.y, 'White disc must NOT teleport the player (y stays)');
    assert.equal(afterPortal.portals[0].used, true, 'Collected white disc must be marked used');
    assert.equal(afterPortal.lastPortalIdx, 0, 'Last collected disc index must be 0');
    // Same disc again: dead — no second payout, ever
    afterPortal._testTeleport(portal0.x, portal0.y);
    for (let i = 0; i < 10; i++) afterPortal._testStep(1 / 60);
    const afterReenter = sandbox.__getStuffState();
    assert.equal(afterReenter.portalsUsed, 1, 'Spent disc must not collect twice');
    assert.equal(afterReenter.portalCoinsEarned, 25, 'Spent disc must not pay again');
    // A DIFFERENT white disc still works (once)
    const portal1 = afterReenter.portals[1];
    afterReenter._testTeleport(portal1.x, portal1.y);
    afterReenter._testStep(1 / 60);
    const afterSecond = sandbox.__getStuffState();
    assert.equal(afterSecond.portalsUsed, 2, 'A different white disc must still collect');
    assert.equal(afterSecond.portalCoinsEarned, 50, 'Second white disc must pay another +25 coins');
    assert.equal(afterSecond.portals[1].used, true, 'Second disc must be marked used');
    assert.equal(afterSecond.player.x, portal1.x, 'Second disc must not teleport either (x)');
    assert.equal(afterSecond.player.y, portal1.y, 'Second disc must not teleport either (y)');
    // 🤖 Catch the Money Robot: place it deterministically (it may have despawned/wandered during portal steps), teleport onto it, expect +100 coins, then respawn
    const hunt = sandbox.__getStuffState();
    hunt._testTeleportRobot(hunt.spawn.x + 200, hunt.spawn.y);
    const botPos = sandbox.__getStuffState().robot;
    assert.ok(botPos.active, 'Money Robot must still be active before the catch');
    hunt._testTeleport(botPos.x, botPos.y);
    hunt._testStep(1 / 60);
    hunt._testStep(1 / 60);
    const caught = sandbox.__getStuffState();
    assert.equal(caught.robotCaught, 1, 'Touching the Money Robot must catch it');
    assert.equal(caught.robotCoinsEarned, 100, 'Catching the Money Robot must earn +100 coins');
    assert.equal(caught.robot.active, false, 'Caught robot must despawn (respawn timer)');
    caught._testTeleport(caught.spawn.x, caught.spawn.y);
    for (let i = 0; i < 420; i++) caught._testStep(1 / 60);
    assert.equal(sandbox.__getStuffState().robot.active, true, 'Money Robot must respawn after the 6s timer');
    // Back to 2D-safe ground for the classic death/rotation asserts below
    const safeGround = sandbox.__getStuffState();
    safeGround._testTeleport(safeGround.spawn.x, safeGround.spawn.y);
    safeGround._testStep(1 / 60);
    st = sandbox.__getStuffState();
    const deathsBeforeClassic = st.deaths; // spent-disc re-entry on forbidden ground may legitimately add one above
    const spot = st._testFindColor(st.forbiddenColor);
    assert.ok(spot, 'Arena must contain forbidden-color ground to touch');
    st._testTeleport(spot.x, spot.y);
    st._testStep(1 / 60);
    st._testStep(1 / 60);
    const afterDeath = sandbox.__getStuffState();
    assert.equal(afterDeath.deaths, deathsBeforeClassic + 1, 'Touching the forbidden color must kill you');
    assert.equal(afterDeath.player.x, afterDeath.spawn.x, 'Death must respawn at the safe middle (x)');
    assert.equal(afterDeath.player.y, afterDeath.spawn.y, 'Death must respawn at the safe middle (y)');
    const prevColor = afterDeath.forbiddenColor;
    afterDeath._testForceColorChange();
    const changed = sandbox.__getStuffState();
    assert.notEqual(changed.forbiddenColor, prevColor, 'Color change must pick a DIFFERENT color');
    assert.ok(changed.colorTimer > 59, `Color timer must reset to a full cycle (got ${changed.colorTimer})`);
    pass('Stuff (#189): giant arena, 3D mode toggle, Money Robot lure/catch +100 coins, one-time white discs +25 coins (no teleport), forbidden touch = death + respawn verified');
} catch (err) {
    fail('Stuff (#189) VM smoke test', err);
}

// 4i2. Cube Hole.io (#54): 🧊 3D Mode tilted city, 3D props + black-hole pit, live timer
try {
    const { sandbox } = makeBaseSandbox('holeio');
    sandbox.document.querySelectorAll = () => [];
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sandbox, { filename: 'arcade-3d-fx.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-d.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-d.js' });
    const reg = sandbox.ExtraArcadeGames.registry.holeio;
    assert.ok(reg, 'Cube Hole.io must register with the arcade');
    assert.equal(typeof sandbox.__getHoleioState, 'function', 'Cube Hole.io must expose debug state');
    assert.equal(reg._testSet3D(true), true, 'Cube Hole.io must turn 3D Mode ON');
    assert.equal(reg._testSet3D(false), false, 'Cube Hole.io must switch back to classic 2D');
    assert.equal(reg._testSet3D(true), true, 'Cube Hole.io must switch back to 3D');
    reg.start();
    const h0 = sandbox.__getHoleioState();
    assert.equal(h0.active, true, 'Cube Hole.io must start');
    assert.equal(h0.mode3d, true, 'Hole.io state must report 3D Mode ON');
    assert.ok(h0.props > 100, `Hole.io must seed the full blocky city in 3D (got ${h0.props} props)`);
    for (let s = 0; s < 30; s++) reg._testStep(1 / 60);
    const h1 = sandbox.__getHoleioState();
    assert.ok(h1.timeLeft < h0.timeLeft, 'Hole.io 3D loop must tick the 60-second timer');
    assert.equal(h1.mode3d, true, 'Hole.io must stay in 3D while playing');
    // the city is ordered: cars drive in their lane, houses stand on the blocks; what fits into the hole falls in, what is too big stays
    const city = reg._testHole(700, 700, 22), offRoad = (v) => Math.abs(((v + 110) % 220) - 110); assert.equal(city.props.length + city.falling.length >= 178, true); for (const pr of city.props) { assert.ok([pr.x, pr.y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1400)); if (pr.kind === 'car') assert.ok(Math.abs(offRoad(pr.lane === 'x' ? pr.y : pr.x) - 12) < 0.01, 'A car must stay in its lane'); if (pr.kind === 'house' || pr.kind === 'tower') assert.ok(offRoad(pr.x) > 24 && offRoad(pr.y) > 24, 'A house must not stand on a street'); }
    const home = city.props.find((pr) => pr.kind === 'house'), before = sandbox.__getHoleioState().score; reg._testHole(home.x, home.y, 30); reg._testStep(0.001); assert.ok(city.props.includes(home), 'Too big: the house stays'); reg._testHole(home.x, home.y, 60); reg._testStep(0.001); assert.ok(!city.props.includes(home) && city.falling.some((f) => f.p === home) && sandbox.__getHoleioState().score >= before + 130, 'Now the house falls in'); reg._testHole(5, 5, 5); for (let s = 0; s < 40; s++) reg._testStep(1 / 60); assert.equal(city.falling.filter((f) => f.p === home).length, 0, 'and it is gone');
    const src = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-d.js'), 'utf8'), models = fs.readFileSync(path.join(ROOT, 'arcade-props.js'), 'utf8'); for (const n of ['trafficcone', 'hydrant', 'bushes', 'parkbench', 'citycar', 'citycarback', 'citycarside', 'taxi', 'toptree', 'toppine', 'townhouse', 'cornershop', 'glasstower', 'bricktower']) assert.ok(src.includes(`'${n}'`) && models.includes(`        ${n}: [`), `Hole.io needs the model ${n}`);
    { const byId = sandbox.document.getElementById; sandbox.document.getElementById = (id) => { const el = byId(id); if (el && !el.dataset) el.dataset = {}; return el; }; vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-e.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-e.js' }); const f = sandbox.ExtraArcadeGames.registry.fruit; f.start(); let cut = null; for (let n = 0; n < 400 && !(cut && cut.halves.length); n++) { f._testStep(1 / 60); cut = f._testSlice(); } assert.ok(cut.halves.length >= 2 && cut.halves.every((h) => h.model) && cut.juice.length >= 16 && cut.stains.length >= 1, 'A cut fruit falls apart, with juice and a stain'); f.stop(); }
    reg.stop();
    pass('Cube Hole.io (#189b): 🧊 3D tilted city with 3D props + black-hole pit, 2D/3D toggle & 60s timer verified');
} catch (err) {
    fail('Cube Hole.io 3D VM smoke test', err);
}

// 4j. Best Drawing (#190): paper draw -> gallery star-vote -> stars become layers -> lava sinks `level` layers, last alive wins
try {
    const { sandbox } = makeBaseSandbox('bestdrawing');
    sandbox.document.querySelectorAll = () => [];
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sandbox, { filename: 'arcade-3d-fx.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-q.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-q.js' });
    const regBd = sandbox.ExtraArcadeGames.registry.bestdrawing;
    assert.ok(regBd, 'Best Drawing must register with the arcade');
    regBd.start();
    let bd = sandbox.__getBestDrawingState();
    assert.equal(bd.phase, 'menu', 'Best Drawing must open on the mode menu');
    // 🤖 Bot match 3P: you + 2 bots, everyone starts with 5 layers
    bd._testStartBot(3);
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.phase, 'draw', 'Bot match must start in the draw phase');
    assert.equal(bd.drawSecs, 120, 'Drawing countdown must be 2 minutes (120s)');
    assert.equal(bd.drawLocalSecs, 120, 'Local drawing countdown must be 2 minutes (120s)');
    assert.equal(bd.players.length, 3, 'Bot 3P match must have 3 players');
    assert.ok(bd.prompt, 'Draw phase must show a prompt');
    assert.ok(bd.prompt.length <= 20, `Drawing topic must stay EASY/short (got "${bd.prompt}")`);
    assert.ok(!/(astronaut|volcano|unicorn|castle|monster|underwater|tea party|pirate|superhero|mermaid|cowboy|picnic|spaghetti|balloon|snowman|treehouse)/i.test(bd.prompt), `Drawing topic must be a single easy thing, not a hard combo (got "${bd.prompt}")`);
    assert.ok(bd.players.every((p) => p.layers === 5 && p.alive), 'Every player must start with 5 layers');
    assert.ok(bd.players[1].strokeCount > 0 && bd.players[2].strokeCount > 0, 'Bots must generate their own drawings');
    { // The bots draw a little worse than before: shaky and crooked, but you can still see what it is; and other bots give fewer stars for it
        let moved = 0, n = 0; for (let k = 0; k < 60; k++) { const [good, bot] = bd._testBotDrawing(['Cat', 'House', 'Car', 'Penguin', 'Robot', 'Sun'][k % 6], 0.4, k * 7919 + 3); assert.ok(bot.length >= good.length * 0.6 && bot.length <= good.length, 'Most parts are there'); for (const s of bot) { assert.ok(s.pts.length > 1 && s.pts.every((p) => p.every(Number.isFinite))); const c = (q) => [0, 1].map((i) => q.pts.reduce((a, p) => a + p[i], 0) / q.pts.length), m = c(s), d = Math.min(...good.map((g) => Math.hypot(c(g)[0] - m[0], c(g)[1] - m[1]))); moved += d; n++; assert.ok(d < 40, 'A part never flies away'); } } assert.ok(moved / n > 2.5, 'A shaky hand'); for (let k = 0; k < 20; k++) { bd._testStartBot(3); assert.ok(sandbox.__getBestDrawingState().players.length === 3); }
    }
    assert.equal(bd._testStroke([[100, 100], [200, 150], [300, 140]]), true, 'Player stroke must land on their paper');
    // 🧊 3D toggle draws in both modes without throwing
    assert.equal(bd._testSet3D(true), true, 'Best Drawing 3D must toggle ON');
    bd._testStep(1 / 60);
    assert.equal(bd._testSet3D(false), false, 'Best Drawing 3D must toggle OFF (2D)');
    bd._testStep(1 / 60);
    bd._testSet3D(true);
    // ✏️ Live-stroke persistence: a stroke commits the MOMENT it starts — timer/end/cancel can never delete it
    assert.equal(bd._testBeginStroke(50, 50, 7), true, 'Live stroke must begin');
    bd._testExtendStroke(150, 120, 7);
    bd._testExtendStroke(250, 90, 7);
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.players[0].strokeCount, 2, 'In-progress stroke must already be in the drawing (live-committed)');
    assert.equal(bd._testBeginStroke(300, 200, 9), false, 'A second touch must not start/overwrite a stroke while drawing');
    const ptsBeforeSecondTouch = bd.players[0].pointCount;
    bd._testExtendStroke(400, 250, 9);
    assert.equal(sandbox.__getBestDrawingState().players[0].pointCount, ptsBeforeSecondTouch, 'Second touch must not extend the stroke');
    const promptL1 = bd.prompt;
    bd._testForcePhaseEnd(); // timer ends MID-STROKE (no pointer-up yet)
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.phase, 'vote', 'Timer up must move to the star-vote gallery');
    assert.equal(bd.players[0].strokeCount, 2, 'Mid-stroke timer end must NOT delete the drawing');
    assert.ok(bd.players[0].pointCount > 3, 'Live stroke points must survive into the gallery');
    // ⭐ 5-Star Ranking UI verification (BOTH 3D and 2D): card stars + big bottom 5-star dock, zero self-stars, zero dock overlap
    for (const mode3d of [true, false]) {
        bd._testSet3D(mode3d);
        bd = sandbox.__getBestDrawingState();
        const tag = mode3d ? '3D' : '2D';
        const cardStars = bd.starHits.filter((h) => h.source === 'card');
        const dockStars = bd.starHits.filter((h) => h.source === 'dock');
        const selfStars = bd.starHits.filter((h) => h.star > 0 && h.targetIdx === 0);
        assert.equal(selfStars.length, 0, `${tag}: Your own drawing must NEVER render clickable star hitboxes`);
        assert.equal(cardStars.length, 10, `${tag}: 3P vote must expose 5 clickable card stars for each of the 2 rivals`);
        assert.equal(dockStars.length, 5, `${tag}: Bottom 5-star ranking dock must expose 5 clickable stars (1..5)`);
        assert.equal(dockStars.map((h) => h.star).join(','), '1,2,3,4,5', `${tag}: Bottom dock must expose stars 1 through 5`);
        assert.ok(cardStars.every((h) => h.rect && (h.rect.y + h.rect.h) <= 388), `${tag}: Card star rows must never collide with the bottom 5-star dock`);
        assert.ok(dockStars.every((h) => h.rect && h.rect.y >= 390 && (h.rect.y + h.rect.h) <= 474), `${tag}: Bottom 5-star dock buttons must stay cleanly inside canvas`);
    }
    // Click star #5 on Bot 1 via the BIG bottom 5-star ranking dock, and star #4 on Bot 2 via its card 5-star row
    bd._testSet3D(true);
    bd = sandbox.__getBestDrawingState();
    const dockStar5 = bd.starHits.find((h) => h.source === 'dock' && h.targetIdx === 1 && h.star === 5);
    assert.ok(dockStar5, 'Bottom 5-star dock must target first unrated rival (Bot 1)');
    bd._testClickCanvas(dockStar5.x, dockStar5.y);
    bd = sandbox.__getBestDrawingState();
    assert.equal((bd.votesBy['0'] || {})['1'], 5, 'Clicking 5★ on the bottom ranking dock must record 5 stars for Bot 1');
    assert.equal(bd.selectedVoteTarget, 2, 'Ranking Bot 1 must auto-focus the next unrated rival (Bot 2)');
    // Clicking DONE VOTING before rating Bot 2 must stay in vote and prompt rather than skip
    const doneHitEarly = bd.starHits.find((h) => h.done);
    assert.ok(doneHitEarly, 'Vote screen must expose DONE VOTING button');
    bd._testClickCanvas(doneHitEarly.x, doneHitEarly.y);
    assert.equal(sandbox.__getBestDrawingState().phase, 'vote', 'Clicking DONE before ranking all rivals must stay in vote phase');
    // Now click 4★ directly on Bot 2's card star bar
    const cardStar4 = sandbox.__getBestDrawingState().starHits.find((h) => h.source === 'card' && h.targetIdx === 2 && h.star === 4);
    assert.ok(cardStar4, 'Bot 2 card must expose a clickable 4★ button');
    bd._testClickCanvas(cardStar4.x, cardStar4.y);
    bd = sandbox.__getBestDrawingState();
    assert.equal((bd.votesBy['0'] || {})['2'], 4, 'Clicking 4★ on Bot 2 card must record 4 stars');
    // Clicking DONE VOTING in bot mode once all rivals are rated must immediately finish bots & advance to lava
    const doneHitReady = bd.starHits.find((h) => h.done);
    bd._testClickCanvas(doneHitReady.x, doneHitReady.y);
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.phase, 'lava', 'Clicking DONE VOTING after ranking all rivals must move immediately to lava');
    assert.ok(bd.players[1].roundStars >= 5, 'Bot 1 must receive at least your 5 stars');
    assert.ok(bd.players[2].roundStars >= 4, 'Bot 2 must receive at least your 4 stars');
    assert.ok(bd.players.every((p) => p.preSinkLayers === 5 + p.roundStars), 'Stars received must become layers (5 base + round stars)');
    assert.ok(bd.players.every((p) => p.totalStars === p.roundStars), 'Total stars must equal round stars after level 1');
    const starsL1 = bd.players.map((p) => p.roundStars);
    bd._testForcePhaseEnd();
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.level, 2, 'Match must advance to level 2');
    assert.equal(bd.phase, 'draw', 'Level 2 must start a new draw phase');
    assert.equal(bd.sink, 2, 'Level 2 lava must sink 2 layers (sink increases by 1 per level)');
    assert.notEqual(bd.prompt, promptL1, 'Level 2 must draw a new prompt');
    assert.ok(bd.players.every((p, i) => p.layers === 5 + starsL1[i] - 1), 'Level 1 lava must sink exactly 1 layer from everyone');
    // 5P layout check: 4 rivals => 20 card stars + 5 dock stars, all cleanly above dock (zero row/dock overlap)
    bd._testStartBot(5);
    bd._testForcePhaseEnd();
    bd = sandbox.__getBestDrawingState();
    const cardStars5p = bd.starHits.filter((h) => h.source === 'card');
    const dockStars5p = bd.starHits.filter((h) => h.source === 'dock');
    assert.equal(cardStars5p.length, 20, '5P vote must expose 5 clickable card stars for all 4 rivals');
    assert.equal(dockStars5p.length, 5, '5P vote must expose all 5 stars on the bottom ranking dock');
    assert.ok(cardStars5p.every((h) => h.rect && (h.rect.y + h.rect.h) <= 388), '5P card star rows must never collide with the bottom 5-star dock');
    assert.equal(bd.starHits.filter((h) => h.star > 0 && h.targetIdx === 0).length, 0, '5P vote must never put clickable stars on your own tile');
    // Also verify auto-advance after voting without clicking DONE (bots finish + 1.1s star-glow beat)
    for (let ti = 1; ti <= 4; ti++) assert.equal(bd._testVote(0, ti, 5), true, `Must be able to vote on 5P bot ${ti}`);
    let voteSteps = 0;
    while (sandbox.__getBestDrawingState().phase === 'vote' && voteSteps < 3600) {
        sandbox.__getBestDrawingState()._testStep(1 / 60);
        voteSteps++;
    }
    assert.equal(sandbox.__getBestDrawingState().phase, 'lava', '5P bot vote must also auto-advance to lava after all votes in');
    // 👥 Local 2P pass-and-play: take turns drawing, then take turns voting
    bd._testStartLocal(2);
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.currentDrawer, 0, 'Local match must start with Player 1 drawing');
    assert.equal(bd._testStroke([[50, 50], [150, 80]]), true, 'Player 1 stroke must land');
    bd._testForcePhaseEnd();
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.phase, 'draw', 'Local turn must pass before voting');
    assert.equal(bd.currentDrawer, 1, 'Local match must pass the paper to Player 2');
    bd._testStroke([[80, 90], [180, 60]]);
    bd._testForcePhaseEnd();
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.phase, 'vote', 'Local voting must start after both drawings');
    assert.equal(bd.currentVoter, 0, 'Local voting must start with Player 1');
    bd._testVote(0, 1, 5);
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.currentVoter, 1, 'Local voting must pass to Player 2');
    bd._testVote(1, 0, 3);
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.phase, 'lava', 'Local voting must end in the lava phase');
    assert.equal(bd.players[0].roundStars, 3, 'Player 1 must receive 3 stars');
    assert.equal(bd.players[1].roundStars, 5, 'Player 2 must receive 5 stars');
    bd._testForcePhaseEnd();
    bd = sandbox.__getBestDrawingState();
    assert.equal(bd.players[0].layers, 7, 'Player 1 layers must be 5 + 3 stars - 1 sink');
    assert.equal(bd.players[1].layers, 9, 'Player 2 layers must be 5 + 5 stars - 1 sink');

    // 🌐 Online 2P via CubeJoin (TWO SEPARATE DEVICES over cloud fetch — zero shared localStorage!):
    // Daddy (Host) & Cole (Guest) keep exact names (never swapped!), rate each other cleanly, grow towers by points received, and carry ZERO stale votes into Level 2!
    const bdCloudDocs = new Map();
    const bdCloudFetch = async (url, init = {}) => {
        const docId = decodeURIComponent(String(url).split('/documents/')[1].split('?')[0]);
        if ((init.method || 'GET') === 'PATCH') {
            const body = JSON.parse(init.body);
            const cur = bdCloudDocs.get(docId) || { fields: {} };
            Object.assign(cur.fields, body.fields);
            bdCloudDocs.set(docId, cur);
            return { ok: true, json: async () => cur };
        }
        const doc = bdCloudDocs.get(docId);
        if (!doc) return { ok: false, status: 404, json: async () => ({}) };
        return { ok: true, json: async () => doc };
    };
    const makeBdClient = (playerName) => {
        const ctxObj = makeBaseSandbox('bestdrawing');
        const sb = ctxObj.sandbox;
        const ownStore = new Map();
        sb.localStorage = {
            getItem: (k) => (ownStore.has(k) ? ownStore.get(k) : null),
            setItem: (k, v) => ownStore.set(k, String(v)),
            removeItem: (k) => ownStore.delete(k)
        };
        sb.CUBE_FIREBASE_CONFIG = { projectId: 'cube4fun-eefe2' };
        sb.document.querySelectorAll = () => [];
        sb.fetch = bdCloudFetch;
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), sb, { filename: 'arcade-3d-fx.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-multiplayer.js'), 'utf8'), sb, { filename: 'arcade-multiplayer.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-q.js'), 'utf8'), sb, { filename: 'arcade-extra-games-q.js' });
        if (playerName) {
            const nInp = sb.document.getElementById('cj-name-input');
            if (nInp) nInp.value = playerName;
        }
        return sb;
    };
    const hostBd = makeBdClient('Daddy');
    const guestBd = makeBdClient('Cole');
    hostBd.CubeJoin.openLobby('bestdrawing');
    hostBd.CubeJoin.openHostSetup();
    assert.equal(hostBd.document.getElementById('cj-host-name-input').value, 'Daddy', 'Host setup must preserve & display Host name Daddy');
    assert.equal(await hostBd.CubeJoin.setHostCode('DRAW77'), true, 'Best Drawing host code must set');
    guestBd.CubeJoin.openLobby('bestdrawing');
    guestBd.CubeJoin.openJoinSetup();
    assert.equal(await guestBd.CubeJoin.sendJoinRequest('DRAW77', 'Cole'), true, 'Best Drawing guest must join');
    await hostBd.CubeJoin._pollNow();
    await guestBd.CubeJoin._pollNow();
    assert.equal(hostBd.CubeJoin.getState().uiView, 'playing', 'Best Drawing host must auto-start online');
    assert.equal(guestBd.CubeJoin.getState().uiView, 'playing', 'Best Drawing guest must auto-start online');
    await guestBd.CubeJoin._pollNow();
    let gBd = guestBd.__getBestDrawingState();
    let hBd = hostBd.__getBestDrawingState();
    // Exact player identity check — names must NEVER be swapped on either Host or Guest!
    assert.equal(hBd.meIdx, 0, 'Host must be meIdx 0');
    assert.equal(gBd.meIdx, 1, 'Guest must be meIdx 1');
    assert.equal(hBd.players[0].name, 'Daddy', 'Host slot 0 name must be Daddy');
    assert.equal(hBd.players[1].name, 'Cole', 'Host slot 1 name must be Cole');
    assert.equal(gBd.players[0].name, 'Daddy', 'Guest slot 0 name must be Daddy (never swapped!)');
    assert.equal(gBd.players[1].name, 'Cole', 'Guest slot 1 name must be Cole (never swapped!)');
    assert.equal(gBd.phase, 'draw', 'Online guest must mirror the draw phase');
    assert.equal(gBd.prompt, hBd.prompt, 'Online players must share the same prompt');
    assert.ok(gBd.prompt, 'Online prompt must sync from host');
    assert.equal(gBd._testStroke([[120, 120], [220, 180]]), true, 'Online guest stroke must land');
    guestBd.CubeJoin.pushNow('bestdrawing');
    await hostBd.CubeJoin._pollNow();
    hBd = hostBd.__getBestDrawingState();
    assert.equal(hBd.players[1].strokeCount, 1, 'Host must receive the guest drawing stroke');
    assert.equal(hBd._testStroke([[90, 90], [180, 140]]), true, 'Online host stroke must land');
    hBd._testForcePhaseEnd();
    hBd = hostBd.__getBestDrawingState();
    assert.equal(hBd.phase, 'vote', 'Host must move online match to voting');
    hostBd.CubeJoin.pushNow('bestdrawing');
    await guestBd.CubeJoin._pollNow();
    gBd = guestBd.__getBestDrawingState();
    assert.equal(gBd.phase, 'vote', 'Online guest must mirror the vote phase');
    assert.equal(gBd.players[0].strokeCount, 1, 'Guest must receive the host drawing for the gallery');
    assert.equal(gBd.players[1].strokeCount, 1, 'Guest must keep its own drawing intact');
    // Neither player can rate themselves; Guest rates Host (Daddy), Host rates Guest (Cole)!
    assert.equal(gBd._testVote(1, 1, 5), false, 'Guest must NOT be allowed to rate themselves');
    assert.equal(hBd._testVote(0, 0, 5), false, 'Host must NOT be allowed to rate themselves');
    assert.equal(gBd._testVote(1, 0, 4), true, 'Online guest (Cole) must star-rate the host (Daddy)');
    // Stale host packet arriving before guest vote echoes back must NOT wipe guest's local vote
    gBd._applyHostState({ phase: 'vote', level: 1, prompt: hBd.prompt, timer: 28, votesBy: {} });
    assert.equal((guestBd.__getBestDrawingState().votesBy['1'] || {})['0'], 4, 'Stale host poll must not erase guest 5-star vote');
    gBd._testConfirmVote(); // Guest taps ✅ DONE RATING
    guestBd.CubeJoin.pushNow('bestdrawing');
    await hostBd.CubeJoin._pollNow();
    hBd = hostBd.__getBestDrawingState();
    assert.equal((hBd.votesBy['1'] || {})['0'], 4, 'Host must receive the guest star vote');
    assert.equal(hBd.phase, 'vote', 'Host must stay in vote phase until Host ALSO finishes rating');
    assert.equal(hBd._testVote(0, 1, 5), true, 'Online host (Daddy) must star-rate the guest (Cole)');
    // Stepping 3s BEFORE Host taps ✅ DONE RATING must NOT abruptly cut away mid-rating!
    hBd._testStep(3.0);
    assert.equal(hostBd.__getBestDrawingState().phase, 'vote', 'Host must NOT cut away abruptly while Host is still deciding stars before tapping DONE RATING');
    hBd._testConfirmVote(); // Host taps ✅ DONE RATING -> both finished rating -> towers grow!
    hBd = hostBd.__getBestDrawingState();
    assert.equal(hBd.phase, 'lava', 'Once both players finish rating, host must advance to tower growth & lava');
    assert.equal(hBd.players[0].beforeStarsLayers, 5, 'Host tower must grow starting from 5 base layers');
    assert.equal(hBd.players[1].beforeStarsLayers, 5, 'Guest tower must grow starting from 5 base layers');
    assert.equal(hBd.players[0].roundStars, 4, 'Online host (Daddy) must receive 4 stars from Cole');
    assert.equal(hBd.players[1].roundStars, 5, 'Online guest (Cole) must receive 5 stars from Daddy');
    assert.equal(hBd.players[0].preSinkLayers, 9, 'Online host tower must grow to 5 + 4 = 9 layers');
    assert.equal(hBd.players[1].preSinkLayers, 10, 'Online guest tower must grow to 5 + 5 = 10 layers');
    hostBd.CubeJoin.pushNow('bestdrawing');
    await guestBd.CubeJoin._pollNow();
    gBd = guestBd.__getBestDrawingState();
    assert.equal(gBd.phase, 'lava', 'Online guest must mirror tower growth & lava phase');
    assert.equal(gBd.players[0].beforeStarsLayers, 5, 'Guest must receive Host beforeStarsLayers for growth animation');
    assert.equal(gBd.players[1].beforeStarsLayers, 5, 'Guest must receive own beforeStarsLayers for growth animation');
    assert.equal(gBd.players[0].totalStars, 4, 'Guest must see host total stars');
    assert.equal(gBd.players[1].totalStars, 5, 'Guest must see own total stars');
    assert.equal(gBd.players[1].roundStars, 5, 'Guest must receive own roundStars (+5) for tower growth banner');
    // Level 2: verify ZERO stale Level-1 votes or done flags leak into Level 2!
    hBd._testForcePhaseEnd();
    hostBd.CubeJoin.pushNow('bestdrawing');
    await guestBd.CubeJoin._pollNow();
    guestBd.CubeJoin.pushNow('bestdrawing');
    await hostBd.CubeJoin._pollNow();
    hBd = hostBd.__getBestDrawingState();
    gBd = guestBd.__getBestDrawingState();
    assert.equal(hBd.level, 2, 'Host must reach Level 2');
    assert.equal(gBd.level, 2, 'Guest must reach Level 2');
    assert.equal(hBd.phase, 'draw', 'Level 2 must start in draw phase (no stale guestDone auto-skip!)');
    assert.equal(gBd.phase, 'draw', 'Guest Level 2 must start in draw phase');
    hBd._testForcePhaseEnd(); // enter Level 2 vote
    hostBd.CubeJoin.pushNow('bestdrawing');
    await guestBd.CubeJoin._pollNow();
    guestBd.CubeJoin.pushNow('bestdrawing');
    await hostBd.CubeJoin._pollNow();
    hBd = hostBd.__getBestDrawingState();
    assert.equal(hBd.phase, 'vote', 'Level 2 must enter vote phase cleanly');
    assert.equal(Object.keys(hBd.votesBy['1'] || {}).length, 0, 'Stale Level-1 Guest votes must NEVER leak into Level 2');
    hostBd.CubeJoin.leaveRoom(false);
    guestBd.CubeJoin.leaveRoom(false);
    pass('Best Drawing (#190): bot/local 2P-3P-5P paper timers, gallery star voting, stars-to-layers, per-level lava sink, 3D mode + online 2P sync verified');
} catch (err) {
    fail('Best Drawing (#190) VM smoke test', err);
}

// 4l. Make Your Game (#191): starts with NOTHING — you give commands to build your world, then play it. Commands are whitelist-only (can never change the site/other games)
try {
    const { sandbox } = makeBaseSandbox('mygame');
    sandbox.document.querySelectorAll = () => [];
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-r.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-r.js' });
    const regMg = sandbox.ExtraArcadeGames.registry.mygame;
    assert.ok(regMg, 'Make Your Game must register with the arcade');
    regMg.start();
    let mg = sandbox.__getMyGameState();
    assert.equal(mg.phase, 'design', 'Maker must open on the blank builder stage');
    assert.equal(mg.hasHero, false, 'World must start with NOTHING (no hero)');
    assert.equal(mg.worldCoins, 0, 'World must start with no coins');
    assert.equal(mg.worldHazards, 0, 'World must start with no enemies');
    assert.equal(mg.theme, 'blank', 'World must start blank-themed');
    // Unknown/dangerous commands are rejected kindly — never executed
    assert.equal(mg._testCommand('xyzzy flibberty'), false, 'Unknown command must be rejected');
    assert.ok(sandbox.__getMyGameState().commandLog.some((l) => l.includes("didn't understand")), 'Unknown command must explain itself in the log');
    assert.equal(mg._testCommand('delete the website'), false, 'Dangerous command must be rejected (maker can never change the site)');
    assert.equal(sandbox.__getMyGameState().hasHero, false, 'Rejected commands must not change the blank world');
    assert.equal(mg._testCommand('play'), false, 'Play with no hero must refuse');
    // Build by commands
    assert.equal(mg._testCommand('add hero cat'), true, 'add hero cat must work');
    mg = sandbox.__getMyGameState();
    assert.equal(mg.hasHero, true, 'Hero must exist after add hero');
    assert.equal(mg.character.shape, 'cat', 'Hero shape must follow the command');
    assert.equal(mg._testCommand('make hero purple'), true, 'make hero purple (no word "color") must work');
    assert.equal(sandbox.__getMyGameState().character.color, '#a855f7', 'make hero purple must recolor');
    assert.equal(mg._testCommand('hero color red'), true, 'hero color red must work');
    assert.equal(sandbox.__getMyGameState().character.color, '#ef4444', 'Hero color must turn red');
    assert.equal(mg._testCommand('give hero a crown'), true, 'give hero a crown must work');
    assert.equal(sandbox.__getMyGameState().character.accessory, 'crown', 'Accessory must follow the command');
    assert.equal(mg._testCommand('hero name Rex'), true, 'hero name must work');
    assert.equal(sandbox.__getMyGameState().character.name, 'Rex', 'Hero name must follow the command');
    assert.equal(mg._testCommand('add coins 3'), true, 'add coins 3 must work');
    assert.equal(mg._testCommand('add star'), true, 'add star must work');
    assert.equal(mg._testCommand('add enemy'), true, 'add enemy must work');
    mg = sandbox.__getMyGameState();
    assert.equal(mg.worldCoins, 4, 'World must hold 3 coins + 1 star');
    assert.equal(mg.worldStars, 1, 'Star must be counted separately');
    assert.equal(mg.worldHazards, 1, 'World must hold 1 enemy');
    assert.equal(mg._testCommand('theme space'), true, 'theme space must work');
    assert.equal(mg._testCommand('speed fast'), true, 'speed fast must work');
    assert.equal(mg._testCommand('timer 90'), true, 'timer 90 must work');
    mg = sandbox.__getMyGameState();
    assert.equal(mg.theme, 'space', 'Theme must follow the command');
    assert.equal(mg.speed, 320, 'Speed must follow the command');
    assert.equal(mg.timer, 90, 'Timer must follow the command');
    const heroXBefore = sandbox.__getMyGameState().heroPos.x;
    assert.equal(mg._testCommand('move hero left'), true, 'move hero left must work');
    assert.ok(sandbox.__getMyGameState().heroPos.x < heroXBefore, 'Hero must move left');
    assert.equal(mg._testCommand('theme evil'), false, 'Bad theme must be rejected');
    assert.equal(sandbox.__getMyGameState().theme, 'space', 'Bad theme must not change the world');
    assert.equal(mg._testCommand('remove coin'), true, 'remove coin must work');
    assert.equal(sandbox.__getMyGameState().worldCoins, 3, 'Remove coin must drop the last coin');
    // Play the built world: collect everything -> win
    assert.equal(mg._testCommand('play'), true, 'play command must start the built world');
    mg = sandbox.__getMyGameState();
    assert.equal(mg.phase, 'play', 'Play command must enter the play phase');
    assert.equal(mg.totalToCollect, 3, 'Play must copy the built collectibles (2 coins + 1 star after remove)');
    mg._testClearHazards();
    let guardMg = 0;
    while (sandbox.__getMyGameState().phase === 'play' && sandbox.__getMyGameState().playCoins.length && guardMg++ < 20) {
        const cur = sandbox.__getMyGameState();
        const c = cur.playCoins[0];
        cur._testTeleport(c.x, c.y);
        cur._testStep(1 / 60);
    }
    mg = sandbox.__getMyGameState();
    assert.equal(mg.phase, 'gameover', 'Collecting everything you placed must win');
    assert.equal(mg.won, true, 'Built-world completion must be a win');
    assert.ok(mg.score > 0, 'Collecting must score');
    // Back to builder: design world is intact (play used copies)
    mg._testBackToDesign();
    mg = sandbox.__getMyGameState();
    assert.equal(mg.phase, 'design', 'BUILD MORE must return to the builder');
    assert.equal(mg.worldCoins, 3, 'Design world coins must survive a play session');
    // Save / load roundtrip through commands + API
    assert.equal(mg._testCommand('save'), true, 'save command must work');
    mg._testCommand('add coin');
    assert.equal(sandbox.__getMyGameState().worldCoins, 4, 'Extra coin must be placed before load');
    mg._testLoad();
    mg = sandbox.__getMyGameState();
    assert.equal(mg.worldCoins, 3, 'Load must restore the saved world');
    assert.equal(mg.character.name, 'Rex', 'Load must restore the hero');
    // Natural phrasing a kid would type must also work
    assert.equal(mg._testCommand('add a robot'), true, 'add a robot (no word "hero") must add that hero');
    assert.equal(sandbox.__getMyGameState().character.shape, 'robot', 'add a robot must set shape');
    assert.equal(mg._testCommand('add 2 coins'), true, 'add 2 coins (number first) must work');
    assert.equal(sandbox.__getMyGameState().worldCoins, 5, 'add 2 coins must add two');
    assert.equal(mg._testCommand('remove coins'), true, 'remove coins (plural) must work');
    assert.equal(sandbox.__getMyGameState().worldCoins, 0, 'remove coins must clear every coin');
    assert.equal(mg._testCommand('add hero cat; add coin'), true, 'semicolon multi-command must run both');
    assert.equal(sandbox.__getMyGameState().character.shape, 'cat', 'multi-command hero shape must apply');
    assert.equal(mg._testCommand('start the game'), true, 'start the game must play');
    assert.equal(sandbox.__getMyGameState().phase, 'play', 'start the game must enter play');
    mg._testBackToDesign();
    // Natural conversational AI-style multi-clause prompt + typos + weapons + platformer + undo
    assert.equal(mg._testCommand('reset'), true, 'reset before natural-language check');
    assert.equal(mg._testCommand('can you please make me a giant red dragno with wings in lava and add five cions, 2 ghosts, a boss, 5 hearts, and let me shoot fireballs!'), true, 'Full natural conversational prompt with typos must succeed');
    mg = sandbox.__getMyGameState();
    assert.equal(mg.character.shape, 'dragon', 'Typo "dragno" must resolve to dragon hero');
    assert.equal(mg.character.color, '#ef4444', 'Natural prompt must set hero color red');
    assert.equal(mg.character.accessory, 'wings', 'Natural prompt must equip wings');
    assert.equal(mg.theme, 'lava', 'Natural prompt must set lava theme');
    assert.equal(mg.worldCoins, 5, 'Natural prompt "five cions" must place 5 coins');
    assert.equal(mg.worldHazards, 3, 'Natural prompt must place 2 ghosts + 1 boss');
    assert.equal(mg.maxHearts, 5, 'Natural prompt must set 5 hearts');
    assert.equal(mg.weapon, 'fireball', 'Natural prompt must unlock fireball weapon');
    assert.equal(mg._testCommand('make a cool space platformer game'), true, 'Whole-game natural prompt must build a complete space platformer');
    mg = sandbox.__getMyGameState();
    assert.equal(mg.theme, 'space', 'Space platformer prompt must set space theme');
    assert.equal(mg.gravity, true, 'Space platformer prompt must enable gravity');
    assert.ok(mg.worldPlatforms >= 3, 'Space platformer prompt must add platforms');
    assert.equal(mg._testCommand('undo'), true, 'Undo command must work');
    assert.equal(sandbox.__getMyGameState().theme, 'lava', 'Undo must restore previous lava world');
    // Expanded kid-friendly Make Your Game commands: custom <noun> monster, jump button, Doodle Jump platforms, treasure chests, custom background props & delete character!
    assert.equal(mg._testCommand('reset'), true, 'Reset before expanded commands check');
    assert.equal(mg._testCommand('make a duck monster'), true, 'make a duck monster must succeed');
    assert.equal(mg._testCommand('add a jump button'), true, 'add a jump button must succeed');
    assert.equal(mg._testCommand('add platforms like in doodle jump'), true, 'add platforms like in doodle jump must succeed');
    assert.equal(mg._testCommand('make treasure chests'), true, 'make treasure chests must succeed');
    assert.equal(mg._testCommand('i want a poop in the background'), true, 'i want a poop in the background must succeed');
    mg = sandbox.__getMyGameState();
    assert.ok(mg.worldHazards >= 1 && mg.worldHazardDetails.some((h) => /duck monster/i.test(h.label || '')), 'make a duck monster must create a Duck Monster enemy');
    assert.equal(mg.jumpButton, true, 'add a jump button must enable the on-screen Jump button');
    assert.equal(mg.doodleJump, true, 'add platforms like in doodle jump must enable Doodle Jump mode');
    assert.ok(mg.worldPlatforms >= 6, `Doodle Jump platforms must spawn at least 6 platforms (got ${mg.worldPlatforms})`);
    assert.ok(mg.worldChests >= 1, 'make treasure chests must add interactive treasure chests');
    assert.ok(mg.worldBgProps.length >= 1 && mg.worldBgProps.some((p) => p.icon === '💩'), 'i want a poop in the background must place 💩 background prop');
    assert.equal(mg._testCommand('add hero cat'), true, 'add hero cat before delete character check');
    assert.equal(sandbox.__getMyGameState().hasHero, true, 'Hero must exist before deleting');
    assert.equal(mg._testCommand('delete the character'), true, 'delete the character must succeed');
    assert.equal(sandbox.__getMyGameState().hasHero, false, 'delete the character must remove the hero');
    // Reset to NOTHING
    assert.equal(mg._testCommand('reset'), true, 'reset command must work');
    mg = sandbox.__getMyGameState();
    assert.equal(mg.hasHero, false, 'Reset must remove the hero (nothing)');
    assert.equal(mg.worldCoins, 0, 'Reset must remove coins');
    assert.equal(mg.worldHazards, 0, 'Reset must remove enemies');
    assert.equal(mg.theme, 'blank', 'Reset must blank the theme');
    pass('Make Your Game (#191): natural conversational multi-clause commands, typo forgiveness, weapons/bosses/platformer/undo, play-win, save/load/reset & whitelist safety verified');
} catch (err) {
    fail('Make Your Game (#191) VM smoke test', err);
}

// 4m. 6 Brand-New Completely Distinct Games (#192–#197 in arcade-extra-games-s.js)
try {
    const { sandbox } = makeBaseSandbox('polarity');
    sandbox.document.querySelectorAll = () => [];
    const origGet = sandbox.document.getElementById;
    const extraCanvases = new Map();
    const makeCanvasMock = (id) => {
        if (extraCanvases.has(id)) return extraCanvases.get(id);
        const grad = { addColorStop() {} };
        const ctx2d = new Proxy({
            canvas: { width: 780, height: 480 },
            save(){}, restore(){}, beginPath(){}, closePath(){}, moveTo(){}, lineTo(){},
            arc(){}, ellipse(){}, rect(){}, roundRect(){}, quadraticCurveTo(){}, bezierCurveTo(){},
            fill(){}, stroke(){}, clip(){}, fillRect(){}, strokeRect(){}, clearRect(){},
            fillText(){}, strokeText(){}, measureText(t){ return { width: String(t || '').length * 8 }; },
            translate(){}, rotate(){}, scale(){}, setTransform(){}, resetTransform(){},
            setLineDash(){}, drawImage(){},
            createLinearGradient(){ return grad; }, createRadialGradient(){ return grad; },
            globalAlpha: 1, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '12px sans-serif',
            textAlign: 'left', textBaseline: 'top', shadowBlur: 0, shadowColor: 'transparent'
        }, { get(t, p) { return p in t ? t[p] : (() => {}); } });
        const el = {
            id, width: 780, height: 480, style: {}, textContent: '', innerHTML: '',
            classList: { add(){}, remove(){}, toggle(){}, contains(){ return true; } },
            addEventListener(){}, removeEventListener(){}, setAttribute(){},
            getBoundingClientRect(){ return { left: 0, top: 0, width: 780, height: 480 }; },
            getContext(){ return ctx2d; }
        };
        extraCanvases.set(id, el);
        return el;
    };
    sandbox.document.getElementById = (id) => {
        if (/^canvas-(polarity|shadowmaze|beatmaker|orbitsling|railswitch|alchemylab)$/.test(id)) return makeCanvasMock(id);
        return origGet(id) || makeCanvasMock(id);
    };
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-s.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-s.js' });
    const newIds = ['polarity', 'shadowmaze', 'beatmaker', 'orbitsling', 'railswitch', 'alchemylab'];
    for (const id of newIds) assert.ok(sandbox.ExtraArcadeGames.registry[id], `Game "${id}" must register`);

    // #192 Magnet Flip
    sandbox.ExtraArcadeGames.registry.polarity.start();
    let ps0 = sandbox.__getPolarityState();
    ps0._testFlip(); ps0._testStep(0.08);
    let ps1 = sandbox.__getPolarityState();
    assert.notEqual(ps1.player.pole, ps0.player.pole, 'Magnet Flip must flip N/S polarity');
    ps1._testTeleport(380, 155); ps1._testStep(0.02);
    ps1._testTeleport(685, 120); ps1._testStep(0.02);
    assert.equal(sandbox.__getPolarityState().levelIdx, 1, 'Magnet Flip must advance to Chamber 2 after key + portal');
    sandbox.ExtraArcadeGames.registry.polarity.stop();

    // #193 Shadow Heist
    sandbox.ExtraArcadeGames.registry.shadowmaze.start();
    let sh0 = sandbox.__getShadowMazeState();
    sh0._testSmoke(); sh0._testStep(0.05);
    let sh1 = sandbox.__getShadowMazeState();
    assert.equal(sh1.smokes, sh0.smokes - 1, 'Shadow Heist smoke bomb must decrement count');
    assert.equal(sh1.hasSmoke, true, 'Shadow Heist must deploy active smoke cloud');
    sandbox.ExtraArcadeGames.registry.shadowmaze.stop();

    // #194 Beat Maker DJ
    sandbox.ExtraArcadeGames.registry.beatmaker.start();
    let bm0 = sandbox.__getBeatMakerState();
    bm0._testTogglePad(0, 2);
    assert.notEqual(sandbox.__getBeatMakerState().activePads, bm0.activePads, 'Beat Maker DJ must toggle sequencer pads');
    bm0._testStartChallenge();
    assert.equal(sandbox.__getBeatMakerState().challengeMode, true, 'Beat Maker DJ Challenge mode must start');
    sandbox.ExtraArcadeGames.registry.beatmaker.stop();

    // #195 Gravity Slingshot
    sandbox.ExtraArcadeGames.registry.orbitsling.start();
    let os0 = sandbox.__getOrbitSlingState();
    os0._testLaunch(240, -140);
    for (let i = 0; i < 20; i++) os0._testStep(0.03);
    let os1 = sandbox.__getOrbitSlingState();
    assert.ok(os1.hasRocket && Math.abs(os1.rocket.vx - 240) > 20, `Gravity Slingshot must strongly bend rocket trajectory via Newtonian gravity (vx=${os1.rocket?.vx})`);
    sandbox.ExtraArcadeGames.registry.orbitsling.stop();

    // #196 Rail Switcher
    sandbox.ExtraArcadeGames.registry.railswitch.start();
    let rs0 = sandbox.__getRailSwitchState();
    rs0._testFlip('j0');
    assert.notEqual(sandbox.__getRailSwitchState().switches.j0, rs0.switches.j0, 'Rail Switcher must flip track junctions');
    rs0._testFlip('j0'); // back to 0 (up -> j1 -> s0 Red)
    rs0._testSpawn('s0');
    for (let i = 0; i < 85; i++) rs0._testStep(0.05);
    assert.ok(sandbox.__getRailSwitchState().delivered >= 1, 'Rail Switcher must route Red train into Red Station');
    sandbox.ExtraArcadeGames.registry.railswitch.stop();

    // #197 Alchemy Lab
    sandbox.ExtraArcadeGames.registry.alchemylab.start();
    let al0 = sandbox.__getAlchemyLabState();
    assert.equal(al0.totalRecipes, 21, 'Alchemy Lab must have all 21 unique element recipes');
    const [elA, elB] = al0.orderKey.split('+');
    al0._testMix(elA, elB);
    let al1 = sandbox.__getAlchemyLabState();
    assert.equal(al1.discoveredCount, 1, 'Alchemy Lab must record newly discovered potion');
    assert.ok(al1.score >= 100 && al1.streak === 1, 'Alchemy Lab must reward fulfilling wizard customer order');
    sandbox.ExtraArcadeGames.registry.alchemylab.stop();

    pass('6 New Unique Games (#192–#197): Magnet Flip, Shadow Heist, Beat Maker DJ, Gravity Slingshot, Rail Switcher & Alchemy Lab all verified');
} catch (err) {
    fail('6 New Unique Games (#192–#197) VM smoke test', err);
}

// 4m2. 3 More Brand-New Completely Distinct Games (#198–#200 in arcade-extra-games-t.js)
try {
    const { sandbox } = makeBaseSandbox('mintdetective');
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-t.js'), 'utf8'), sandbox, { filename: 'arcade-extra-games-t.js' });
    const tIds = ['mintdetective', 'untangle', 'boomerang'];
    for (const id of tIds) assert.ok(sandbox.ExtraArcadeGames.registry[id], `Game "${id}" must register`);

    // #198 Mint Detective: load pans, weigh, accuse correctly, and move to next case
    sandbox.ExtraArcadeGames.registry.mintdetective.start();
    let md0 = sandbox.__getMintDetectiveState();
    assert.equal(md0.caseIdx, 0, 'Mint Detective must start on Case 1');
    md0._testPlace(0, 'left');
    md0._testPlace(1, 'right');
    const weighRes = md0._testWeigh();
    assert.ok(['left', 'right', 'even'].includes(weighRes), 'Mint Detective weigh must return a valid balance result');
    const md1 = sandbox.__getMintDetectiveState();
    assert.equal(md1.weighUsed, 1, 'Mint Detective must track weighings used');
    const solvedMsg = md1._testAccuse(md1.fakeId, md1.fakeHeavy);
    assert.equal(solvedMsg, true, 'Mint Detective must accept the correct fake coin accusation');
    const md2 = sandbox.__getMintDetectiveState();
    assert.equal(md2.caseIdx, 1, 'Mint Detective must advance to Case 2');
    assert.ok(md2.score >= 80, `Mint Detective must award case points (score=${md2.score})`);
    sandbox.ExtraArcadeGames.registry.mintdetective.stop();

    // #199 Untangle: solving a graph removes all crossings, awards points, and advances levels
    sandbox.ExtraArcadeGames.registry.untangle.start();
    const un0 = sandbox.__getUntangleState();
    assert.ok(un0.edgeCount >= 5 && un0.nodeCount >= 5, 'Untangle must build graph nodes and edges');
    const remaining = un0._testSolveCurrent();
    assert.equal(remaining, 0, 'Untangle must report zero crossings when nodes are placed in planar solution');
    const un1 = sandbox.__getUntangleState();
    assert.ok(un1.score >= 100, `Untangle must award points for a solved graph (score=${un1.score})`);
    un1._testStep(0.9);
    const un2 = sandbox.__getUntangleState();
    assert.equal(un2.levelIdx, 1, 'Untangle must advance to Level 2 after solving');
    sandbox.ExtraArcadeGames.registry.untangle.stop();

    // #200 Boomerang Blitz: curved throw hits a balloon, bomb penalizes time, finish saves result
    sandbox.ExtraArcadeGames.registry.boomerang.start();
    const bo0 = sandbox.__getBoomerangState();
    assert.equal(bo0._testThrowAt(390, 120), true, 'Boomerang Blitz must launch a throw');
    bo0._testStep(0.06);
    const bo1 = sandbox.__getBoomerangState();
    assert.ok(bo1.boomerang && bo1.boomerang.t > 0, 'Boomerang Blitz must fly on a curved return path');
    bo1._testSpawn('normal', bo1.boomerang.x, bo1.boomerang.y);
    bo1._testStep(0.02);
    const bo2 = sandbox.__getBoomerangState();
    assert.ok(bo2.hits >= 1 && bo2.score >= 10, `Boomerang Blitz must score a balloon hit (hits=${bo2.hits}, score=${bo2.score})`);
    const tBefore = bo2.timeLeft;
    bo2._testSpawn('bomb', bo2.boomerang.x, bo2.boomerang.y);
    bo2._testStep(0.02);
    const bo3 = sandbox.__getBoomerangState();
    assert.ok(bo3.timeLeft <= tBefore - 3.5, 'Boomerang Blitz bomb must deduct ~4 seconds');
    bo3._testFinish();
    const bo4 = sandbox.__getBoomerangState();
    assert.equal(bo4.gameOver, true, 'Boomerang Blitz must end when the timer reaches zero');
    assert.equal(bo4.won, false, 'Boomerang Blitz under goal must not be marked won');
    sandbox.ExtraArcadeGames.registry.boomerang.stop();

    const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.ok(swSrc.includes("./arcade-extra-games-t.js"), 'sw.js must precache arcade-extra-games-t.js');
    const acctSrc = fs.readFileSync(path.join(ROOT, 'arcade-accounts.js'), 'utf8');
    for (const k of ['cube_mintdetective_best', 'cube_untangle_best', 'cube_boomerang_best']) {
        assert.ok(acctSrc.includes(k), `arcade-accounts.js must sync ${k}`);
    }

    pass('3 New Unique Games (#198–#200): Mint Detective, Untangle & Boomerang Blitz all verified');
} catch (err) {
    fail('3 New Unique Games (#198–#200) VM smoke test', err);
}

// 4n. 10 Upgraded Unique Mega Engines (43 total, 64 games) + "newest" Search Order (#1 -> #3 -> #2) + Secret 💰 Money Bag Coin Editor
try {
    // Part A: All 64 Mega 200 games & 43 unique engines (including the 10 brand-new anti-clone engines)
    const mWin = {
        document: { readyState: 'complete', getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {} },
        addEventListener() {}, localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
        Math, Date, JSON, Array, Object, Number, String, Boolean, Set, Map, Uint8Array, console
    };
    mWin.window = mWin; mWin.globalThis = mWin;
    const mCtx = vm.createContext(mWin);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-mega-200-catalog.js'), 'utf8'), mCtx, { filename: 'arcade-mega-200-catalog.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-mega-200-engines-a.js'), 'utf8'), mCtx, { filename: 'arcade-mega-200-engines-a.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-mega-200-engines-b.js'), 'utf8'), mCtx, { filename: 'arcade-mega-200-engines-b.js' });
    mWin.MEGA_200_ART = null; vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-mega-200-art.js'), 'utf8'), mCtx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-mega-200-engines-c.js'), 'utf8'), mCtx, { filename: 'arcade-mega-200-engines-c.js' });
    assert.equal(mWin.MEGA_200_GAMES.length, 64, 'Mega catalog must have 64 curated unique games');
    const newEngines = ['mirror_optics', 'star_constellation', 'sonar_ping', 'clockwork_gears', 'sand_physics', 'sheep_herder', 'logic_gates', 'bot_programmer', 'sym_mirror', 'pipe_valves'];
    for (const ne of newEngines) assert.ok(mWin.MEGA_200_ENGINES[ne], `Upgraded unique engine "${ne}" must exist`);
    const noopCtx = new Proxy({
        canvas: { width: 780, height: 480 },
        save(){}, restore(){}, beginPath(){}, closePath(){}, moveTo(){}, lineTo(){},
        arc(){}, ellipse(){}, rect(){}, roundRect(){}, fill(){}, stroke(){}, fillRect(){}, strokeRect(){},
        fillText(){}, strokeText(){}, translate(){}, rotate(){}, setLineDash(){},
        createLinearGradient(){ return { addColorStop(){} }; },
        createRadialGradient(){ return { addColorStop(){} }; }
    }, { get(t, p) { return p in t ? t[p] : (() => {}); } });
    mWin.document.createElement = () => ({ width: 0, height: 0, getContext: () => noopCtx });
    for (const g of mWin.MEGA_200_GAMES) {
        const eng = mWin.MEGA_200_ENGINES[g.engine];
        assert.ok(eng, `Engine "${g.engine}" missing for "${g.id}"`);
        const S = { W: 780, H: 480, game: g, keys: {}, ptr: { x: 390, y: 240, down: false, moved: false }, score: 0, elapsed: 0, sfx(){}, addScore(p){ this.score += p || 0; }, addPopup(){}, burst(){}, setStats(){}, gameOver(){} };
        eng.init(S);
        if (eng.onPointerDown) eng.onPointerDown(200, 200, 0, S);
        if (eng.onKeyDown) eng.onKeyDown('Space', ' ', S);
        for (let i = 0; i < 4; i++) { S.elapsed += 0.05; if (eng.update) eng.update(0.05, S); }
        if (eng.render) eng.render(noopCtx, S);
    }
    { // The painted places and figures: every catalog game has its own place, nothing throws in any state, and no two games share a place
        const paintCtx = () => new Proxy({ measureText: (t) => ({ width: String(t).length * 9 }), createLinearGradient: () => ({ addColorStop(k) { assert.ok(k >= 0 && k <= 1); } }), createRadialGradient: (a, b, r, c, d, q) => { assert.ok(r >= 0 && q >= 0, 'no negative glow'); return { addColorStop() {} }; }, arc: (x, y, r) => assert.ok(r >= 0 && Number.isFinite(x + y + r), 'circle ' + [x, y, r]), ellipse: (x, y, a, b) => assert.ok(a >= 0 && b >= 0 && Number.isFinite(x + y + a + b), 'oval ' + [x, y, a, b]), drawImage: (im, x, y, w, h) => { shown.push(im); assert.ok(Number.isFinite(x + y + (w || 0) + (h || 0)), 'picture place'); } }, { get: (t, p) => (p in t ? t[p] : () => {}), set: (t, p, v) => { t[p] = v; return true; } });
        let shown = []; mWin.document.createElement = () => { const g = paintCtx(); return { width: 0, height: 0, getContext: () => g }; };
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-mega-200-art.js'), 'utf8'), mCtx, { filename: 'arcade-mega-200-art.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-mega-200-engines-c.js'), 'utf8'), mCtx, { filename: 'arcade-mega-200-engines-c.js' });
        const ART = mWin.MEGA_200_ART, ids = mWin.MEGA_200_GAMES.map((g) => g.id), places = new Set(), ctx2 = paintCtx();
        assert.equal([...ART.ids()].sort().join(), [...ids].sort().join(), 'a painted place for every catalog game'); assert.ok(ART.drawn().every((id) => ids.includes(id)) && ART.drawn().length >= 50, 'own figures: ' + ART.drawn().length);
        for (const g of mWin.MEGA_200_GAMES) {
            const eng = mWin.MEGA_200_ENGINES[g.engine], S = { W: 780, H: 480, game: g, keys: {}, ptr: { x: 390, y: 240, down: false, moved: false }, score: 0, elapsed: 0, sfx() {}, addScore(p) { this.score += p || 0; }, addPopup() {}, burst() {}, setStats() {}, gameOver() { this.end = true; } };
            shown = []; assert.equal(ART.back(ctx2, g.id, 780, 480), true, g.id + ' place: ' + (ART.error && ART.error.stack)); places.add(shown[0]); eng.init(S);
            for (let i = 0; i < 260; i++) { S.elapsed += 0.05; if (i % 23 === 5) { S.ptr.moved = true; S.ptr.x = 60 + (i * 97) % 660; S.ptr.y = 50 + (i * 61) % 380; S.ptr.down = i % 2 === 0; if (eng.onPointerDown) eng.onPointerDown(S.ptr.x, S.ptr.y, 0, S); } if (i % 31 === 7 && eng.onKeyDown) eng.onKeyDown('Space', ' ', S); if (i === 200) S.keys.Space = true; if (eng.update) eng.update(0.05, S); if (S.end) { S.end = false; eng.init(S); } if (i % 5 === 0) { const own = ART.draw(ctx2, S, eng); assert.ok(!ART.error, `${g.id}: ${ART.error && ART.error.stack}`); assert.equal(own, ART.drawn().includes(g.id)); } }
        }
        assert.equal(places.size, 64, 'no two games share a place');
    }

    { // The eight new games can be won and lost: a player who plays well comes far, and nobody who does nothing goes on for ever
        const run = (id, sec, bot) => { const g = mWin.MEGA_200_GAMES.find((q) => q.id === 'm_' + id), e = mWin.MEGA_200_ENGINES[id], S = { W: 780, H: 480, game: g, keys: {}, ptr: { x: 390, y: 240, down: false, moved: false }, score: 0, elapsed: 0, sfx() {}, addScore(p) { this.score += p || 0; }, addPopup() {}, burst() {}, setStats() {}, gameOver(m) { this.end = this.end || m || 'end'; } }; e.init(S); for (let i = 0; i < sec * 60 && !S.end; i++) { S.elapsed += 1 / 60; if (bot) bot(S, e, i); e.update(1 / 60, S); for (const k of Object.keys(S)) if (typeof S[k] === 'number') assert.ok(Number.isFinite(S[k]), id + '.' + k); } return S; };
        const best = (id, sec, bot, n = 3) => Array.from({ length: n }, () => run(id, sec, bot)).sort((a, b) => b.elapsed - a.elapsed || b.score - a.score)[0], idle = {}; for (const id of ['penguin_dive', 'traffic_cop', 'scoop_tower', 'elevator_boss', 'chameleon', 'rope_swinger']) { idle[id] = run(id, 240); assert.ok(idle[id].end, id + ': doing nothing ends the game (' + idle[id].score + ')'); assert.ok(idle[id].elapsed > 3, id + ': time to start'); }
        const slope = (x) => (0.0062 * 62 * Math.cos(x * 0.0062)) + 26 * 0.0141 * Math.cos(x * 0.0141 + 1.3), p = best('penguin_dive', 90, (S) => { S.ptr.down = slope(S.x + S.vx * 0.12) > 0.05; }); assert.ok(p.x / p.elapsed > idle.penguin_dive.x / idle.penguin_dive.elapsed * 1.15, 'Diving makes the penguin faster ' + p.x / p.elapsed); assert.ok(p.elapsed > 45, 'A good penguin goes far: ' + p.elapsed);
        const c = best('traffic_cop', 70, (S, e, i) => { if (i % 150 === 149) e.turn(S); }); assert.ok(c.done > 25 && c.elapsed > 40, 'Cars get over the crossing: ' + c.done + ' in ' + c.elapsed);
        const s = best('scoop_tower', 60, (S, e) => { const n = S.stack.length, [tx, ty] = e.spot(S, n - 1), up = Math.max(0, 408 - ty - 210), f = S.fall.filter((q) => !q.lost && !q.bad && q.y - up < ty).sort((a, b) => b.y - a.y)[0]; S.ptr.moved = true; S.ptr.x = f ? S.x + Math.max(-26, Math.min(26, f.x - tx)) : S.x; }); assert.ok(s.top >= 8, 'A tower of scoops grows: ' + s.top);
        const l = best('elevator_boss', 80, (S) => { if (S.door > 0 || S.y !== S.goal) return; const want = [...S.in.map((q) => [q.to, q.mood]), ...(S.in.length < 5 ? S.wait.map((q) => [q.f, q.mood]) : [])]; if (want.length) S.goal = want.sort((a, b) => a[1] * 6 + Math.abs(a[0] - S.y) - b[1] * 6 - Math.abs(b[0] - S.y))[0][0]; }); assert.ok(l.done > 20 && l.elapsed > 55, 'The lift brings people: ' + l.done + ' in ' + l.elapsed);
        const h = run('chameleon', 60, (S, e) => { e.paint(S, e.wall(S, S.scroll + 200).c); }); assert.ok(!h.end && h.hp === 3 && h.streak > 8, 'The right colour hides you: ' + h.streak);
        const a = best('airport', 80, (S, e) => { for (const f of S.fly) if (!f.land && !f.sure) { const T = f.kind === 'plane' ? [250, 330] : [600, 170]; S.ptr.down = true; e.onPointerDown(f.x, f.y, 0, S); const n = Math.ceil(Math.hypot(T[0] - f.x, T[1] - f.y) / 14); for (let i = 1; i <= n; i++) e.onPointerMove(f.x + (T[0] - f.x) * i / n, f.y + (T[1] - f.y) * i / n, S); e.onPointerUp(0, 0, S); } }, 5); assert.ok(a.done >= 4, 'Planes follow their line and land: ' + a.done);
        const r = best('rope_swinger', 60, (S, e) => { if (S.on) { if (S.x > S.on.x + S.len * 0.5 && S.vy < 0) { S.ptr.down = false; } } else if (S.vy > 40 || S.start) { S.ptr.down = true; e.grab(S); if (!S.on) S.ptr.down = false; } }, 6); assert.ok(r.far > 2500, 'Swinging goes far: ' + r.far);
        { const e = mWin.MEGA_200_ENGINES.draw_ramp; let solved = 0; for (let n = 1; n <= 12; n++) { let ok = false; for (let t = 0; t < 60 && !ok; t++) { const S = { W: 780, H: 480, ptr: { down: true }, keys: {}, score: 0, elapsed: 0, sfx() {}, addScore(q) { this.score += q; }, addPopup() {}, burst() {}, setStats() {}, gameOver() { this.end = true; } }; e.init(S); S.lvl = n; e.level(S); const F = S.from, C = S.cup, d = Math.sign(C.x - F.x), bow = (t % 10) * 14 - 40, y0 = 92 + (t % 3) * 14, end = C.x - d * (20 + (t % 6) * 14), y1 = C.y - 42 - Math.floor(t / 10) * 12; e.onPointerDown(F.x - d * 24, y0 - 12, 0, S); for (let i = 1; i <= 30; i++) { const u = i / 30; e.onPointerMove(F.x - d * 24 + (end - F.x + d * 24) * u, y0 + (y1 - y0) * u + bow * Math.sin(u * Math.PI), S); } e.onPointerUp(0, 0, S); assert.ok(S.ink >= 0 && S.ink < 760, 'Drawing costs ink'); e.go(S); for (let i = 0; i < 900 && S.ball; i++) e.update(1 / 60, S); ok = S.won > 0; } if (ok) solved++; else if (process.env.SOFT) console.log('ramp level', n, 'not solved by one line'); } assert.ok(solved >= 9, 'One line is enough for most ramps: ' + solved); }
    }

    { // Reversi and 4 in a row have their real rules
        const eng = mWin.MEGA_200_ENGINES.card_board, play = (id, pick, rounds) => { const g = mWin.MEGA_200_GAMES.find((q) => q.id === id), S = { W: 780, H: 480, game: g, keys: {}, ptr: {}, score: 0, elapsed: 0, sfx() {}, addScore(p) { this.score += p; }, addPopup() {}, burst() {}, setStats() {}, gameOver() { this.end = true; } }; eng.init(S); const m = g.cfg.mode, c = 336 / S.n; let ends = 0, was = 0;
            for (let i = 0; i < 40000 && !S.end && S.round <= rounds; i++) { if (S.turn === 1 && !S.over) { const list = eng.moves(S, m, 1); assert.ok(list.length, 'your turn has a move'); const [r, q] = pick(S, list, eng), before = S.board.flat().filter(Boolean).length; eng.onPointerDown(222 + (q + 0.5) * c, 66 + (r + 0.5) * c, 0, S); assert.equal(S.board.flat().filter(Boolean).length, before + 1); } eng.update(0.1, S); if (S.over > 0 && !was) ends++; was = S.over > 0; } return { S, ends }; };
        const any = (S, l) => l[Math.floor(Math.random() * l.length)], good = (S, l, e) => [...l].sort((a, b) => e.flips(S.board, ...b, 1).length - e.flips(S.board, ...a, 1).length)[0];
        const B = [[0, 2, 2, 1], [2, 2, 0, 0], [2, 0, 2, 0], [1, 0, 0, 2]]; assert.equal(eng.flips(B, 0, 0, 1).length, 4, 'whole lines turn over, not only the next disc; a line without an end does not'); assert.equal(eng.flips(B, 3, 1, 1).length, 0);
        let won = 0, lost = 0; for (let i = 0; i < 60; i++) for (const [id, pick] of [['m_reversi_ai', good], ['m_ttt_4x4', any]]) { const { S, ends } = play(id, pick, 6); assert.ok(S.end || S.round > 6, id + ' always comes to an end'); assert.ok(ends >= 1); won += S.wins; lost += S.lost; if (S.end) assert.equal(S.lost, 3); } assert.ok(won > 5 && lost > 20, `won ${won}, lost ${lost}: the computer is good, but you can win`);
        const S = { W: 780, H: 480, game: mWin.MEGA_200_GAMES.find((q) => q.id === 'm_ttt_4x4'), sfx() {}, addScore(p) { this.score = (this.score || 0) + p; }, addPopup() {}, setStats() {} }; eng.init(S); S.board = [[1, 1, 1, 0], [2, 2, 0, 0], [2, 0, 0, 0], [0, 0, 0, 0]]; eng.onPointerDown(222 + 3.5 * 84, 66 + 0.5 * 84, 0, S); assert.equal(S.won, 1); assert.equal(S.wins, 1); assert.ok(S.score >= 120 && S.line.length === 4);
    }

    // Part B: "newest" search order (#1 newest, #3 newest, #2 newest) verified directly against games.html picker markup & logic
    const gamesHtml = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    const pickerSectionM = gamesHtml.match(/<dialog id="games-picker-dialog"[\s\S]*?<\/dialog>/);
    assert.ok(pickerSectionM, 'games-picker-dialog must exist in games.html');
    const pickerBtns = [];
    for (const m of pickerSectionM[0].matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
        const attrs = m[1], inner = m[2];
        if (!attrs.includes('games-picker-item')) continue;
        const dM = attrs.match(/data-added-date="([^"]+)"/) || inner.match(/data-added-date="([^"]+)"/);
        const tM = attrs.match(/data-added-time="([^"]+)"/) || inner.match(/data-added-time="([^"]+)"/);
        const idM = attrs.match(/data-game-id="([^"]+)"/) || attrs.match(/pickGameFromDialog\('([^']+)'\)/);
        const spanM = inner.match(/<span>([^<]+)<\/span>/);
        if (dM && idM) {
            pickerBtns.push({
                id: idM[1],
                label: spanM ? spanM[1] : idM[1],
                date: dM[1],
                time: tM ? tM[1] : '00:00:00'
            });
        }
    }
    const fnSrcM = gamesHtml.match(/function getNewestPickerGamesOrdered\(\)[\s\S]*?window\.getNewestPickerGamesOrdered = getNewestPickerGamesOrdered;/);
    assert.ok(fnSrcM, 'getNewestPickerGamesOrdered must exist in games.html');
    const mockItems = pickerBtns.map(b => ({
        closest() { return null; },
        getAttribute(k) {
            if (k === 'data-added-date') return b.date;
            if (k === 'data-added-time') return b.time;
            if (k === 'data-game-id') return b.id;
            if (k === 'onclick') return `pickGameFromDialog('${b.id}')`;
            return '';
        },
        querySelector(sel) {
            if (sel === 'span') return { textContent: b.label };
            return null;
        },
        textContent: b.label
    }));
    const pWin = {
        document: {
            querySelector(sel) {
                if (sel === '#games-picker-dialog .games-picker-body') return { querySelectorAll() { return mockItems; } };
                return null;
            }
        },
        Date, Object, Array
    };
    pWin.window = pWin;
    vm.runInContext(fnSrcM[0], vm.createContext(pWin));
    const orderedNewest = pWin.getNewestPickerGamesOrdered();
    assert.equal(orderedNewest.length, 3, 'Searching "newest" must return the 3 newest games');
    assert.equal(orderedNewest.map(x => x.rankNum).join(','), '1,3,2', 'Searching "newest" must order results as 1st newest, 3rd newest, 2nd newest');
    assert.equal(orderedNewest.map(x => x.gameId).join(','), 'gobblox,cubegarden,bonkdummy', 'Top 3 newest games must be Gobblox Escape, Cube a Garden and Bonk the Dummy');

    // Part C: Secret 💰 Money Bag opens Secret Game Mode 3 (game-mode3.html)
    assert.ok(gamesHtml.includes('id="secret-coin-bag-btn"') && gamesHtml.includes('href="game-mode3.html"'), 'Top bar 💰 money bag must open Secret Game Mode 3 (game-mode3.html)');
    assert.ok(gamesHtml.includes('id="secret-coin-bag-wallet-btn"'), 'Coin Bank dialog 💰 money bag must also link to Secret Game Mode 3');

    pass('64 Mega games (43 unique engines, 10 upgraded), "newest" search (#1→#3→#2 order) & Secret 💰 Money Bag -> Game Mode 3 verified');
} catch (err) {
    fail('Upgraded Mega engines / newest search / secret coin bag smoke test', err);
}

// 4o. Game Mode Likes & Play History (all 200 GM1 games + 6 GM2 games + cloud-sync merge)
try {
    const gamesHtml = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    const gm2Html = fs.readFileSync(path.join(ROOT, 'game-mode2.html'), 'utf8');
    const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');

    assert.ok(gamesHtml.includes('arcade-likes-history.js'), 'games.html must load arcade-likes-history.js');
    assert.ok(gamesHtml.includes('id="btn-liked-games"') && gamesHtml.includes('id="btn-history-games"'), 'games.html must include Liked and History buttons');
    assert.ok(gamesHtml.includes('id="liked-games-dialog"') && gamesHtml.includes('id="history-games-dialog"'), 'games.html must include Liked and History dialogs');
    assert.ok(gm2Html.includes('arcade-likes-history.js') && gm2Html.includes('id="gm2-like-btn"') && gm2Html.includes('id="gm2-liked-btn"') && gm2Html.includes('id="gm2-history-btn"'), 'game-mode2.html must wire Like, Liked, and History controls');
    assert.ok(swSrc.includes('./arcade-likes-history.js'), 'sw.js must precache arcade-likes-history.js');

    // Run arcade-likes-history.js in an isolated VM sandbox
    const lhStore = new Map();
    let currentMega = { id: 'm_orbit_strike', name: 'Orbital Strike', icon: '🚀' };
    const lhWin = {
        console, Math, Date, Number, String, Array, Object, Boolean, JSON, Set, Map, Intl,
        setTimeout, clearTimeout,
        localStorage: {
            getItem: (k) => (lhStore.has(k) ? lhStore.get(k) : null),
            setItem: (k, v) => lhStore.set(k, String(v)),
            removeItem: (k) => lhStore.delete(k)
        },
        MEGA_200_GAMES: [
            { id: 'm_orbit_strike', name: 'Orbital Strike', icon: '🚀' },
            { id: 'm_sand_fall', name: 'Falling Sand Lab', icon: '⏳' }
        ],
        MegaArcade200: {
            current: () => currentMega,
            has: (id) => id === 'm_orbit_strike' || id === 'm_sand_fall'
        }
    };
    lhWin.window = lhWin;
    lhWin.globalThis = lhWin;
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-likes-history.js'), 'utf8'), vm.createContext(lhWin), { filename: 'arcade-likes-history.js' });
    const LH = lhWin.CubeLikesHistory;
    assert.ok(LH, 'CubeLikesHistory API must initialize');

    // Standalone, dynamic Mega 200, and Game Mode 2 likes
    assert.equal(LH.toggleLike('runner', { silent: true }), true, 'Liking runner must return true');
    assert.equal(LH.isLiked('runner'), true, 'runner must be liked');
    assert.equal(LH.toggleLike('__mega200__', { silent: true }), true, 'Liking __mega200__ must resolve active Mega game');
    assert.equal(LH.isLiked('m_orbit_strike'), true, 'Active Mega game m_orbit_strike must be liked');
    currentMega = { id: 'm_sand_fall', name: 'Falling Sand Lab', icon: '⏳' };
    assert.equal(LH.isLiked('__mega200__'), false, 'Switching Mega game must reflect unliked state for m_sand_fall');
    assert.equal(LH.toggleLike('gm2:orbit', { silent: true }), true, 'Game Mode 2 game gm2:orbit must be likeable');
    assert.equal(LH.toggleLike('cinema', { silent: true }), false, 'Non-game panel cinema must not be liked');
    assert.equal(LH.getLikedIds().sort().join(','), 'gm2:orbit,m_orbit_strike,runner', 'Liked list must contain exact liked games');
    assert.equal(LH.toggleLike('runner', { silent: true }), false, 'Unliking runner must return false');
    assert.equal(LH.isLiked('runner'), false, 'runner must no longer be liked after toggle');

    // Play history newest-first ordering, dedup, play count, and clear
    LH.recordPlay('runner', { now: 10000, explicitStart: true });
    LH.recordPlay('runner', { now: 10500, explicitStart: false }); // rapid tap dedup
    assert.equal(LH.getHistory()[0].plays, 1, 'Rapid tap within 2.5s must not inflate play count');
    LH.recordPlay('cubecraft', { now: 15000, explicitStart: true });
    LH.recordPlay('__mega200__', { now: 20000, explicitStart: true });
    LH.recordPlay('runner', { now: 25000, explicitStart: true });
    LH.recordPlay('cinema', { now: 30000, explicitStart: true }); // excluded
    const hist = LH.getHistory();
    assert.equal(hist.map((x) => x.id).join(','), 'runner,m_sand_fall,cubecraft', 'History must be ordered newest-first and resolve __mega200__');
    assert.equal(hist[0].plays, 2, 'Returning to runner must increment its play count to 2');
    LH.clearHistory();
    assert.equal(LH.getHistory().length, 0, 'clearHistory() must empty play history');

    // Account profile keys & cloud-sync merge verification (actual merge execution)
    const acctSrc = fs.readFileSync(path.join(ROOT, 'arcade-accounts.js'), 'utf8');
    assert.ok(acctSrc.includes('cube_arcade_liked_games') && acctSrc.includes('cube_arcade_play_history'), 'arcade-accounts.js must include liked games & play history keys in PROFILE_DEFAULTS');
    const mergeLikesM = acctSrc.match(/function mergeLikedGames\(localRaw, cloudRaw\)[\s\S]*?\n    \}/);
    const mergeHistM = acctSrc.match(/function mergePlayHistory\(localRaw, cloudRaw\)[\s\S]*?\n    \}/);
    assert.ok(mergeLikesM && mergeHistM, 'arcade-accounts.js must define mergeLikedGames and mergePlayHistory');
    const mSb = { Math, Number, String, Array, Object, JSON };
    vm.runInContext(`${mergeLikesM[0]}\n${mergeHistM[0]}\nglobalThis.mergeLikedGames = mergeLikedGames; globalThis.mergePlayHistory = mergePlayHistory;`, vm.createContext(mSb));
    // Device A liked runner@100 & cubecraft@300; Device B unliked runner@-200 & liked snake@250 -> cubecraft(+300), snake(+250), runner(-200)
    const mergedLikes = JSON.parse(mSb.mergeLikedGames(
        JSON.stringify({ runner: 100, cubecraft: 300 }),
        JSON.stringify({ runner: -200, snake: 250 })
    ));
    assert.equal(mergedLikes.runner, -200, 'Newer unlike tombstone must win over older like during cloud merge');
    assert.equal(mergedLikes.cubecraft, 300, 'Local like must be preserved during cloud merge');
    assert.equal(mergedLikes.snake, 250, 'Cloud like must be preserved during cloud merge');
    // History merge respects clearedAt and keeps max plays
    const mergedHist = JSON.parse(mSb.mergePlayHistory(
        JSON.stringify({ clearedAt: 500, items: [{ id: 'runner', lastPlayedAt: 700, plays: 2 }, { id: 'oldgame', lastPlayedAt: 400, plays: 5 }] }),
        JSON.stringify({ clearedAt: 100, items: [{ id: 'runner', lastPlayedAt: 650, plays: 4 }, { id: 'preclear', lastPlayedAt: 300, plays: 1 }, { id: 'cubecraft', lastPlayedAt: 800, plays: 1 }] })
    ));
    assert.equal(mergedHist.clearedAt, 500, 'History merge must take latest clearedAt');
    assert.equal(mergedHist.items.map((x) => x.id).join(','), 'cubecraft,runner', 'History merge must drop pre-clear entries and sort newest-first');
    assert.equal(mergedHist.items.find((x) => x.id === 'runner').plays, 4, 'History merge must preserve max play count');

    const lhSrc = fs.readFileSync(path.join(ROOT, 'arcade-likes-history.js'), 'utf8');
    assert.ok(lhSrc.includes('lh-unlike-btn') && lhSrc.includes('data-unlike-game-id') && lhSrc.includes('Unlike'), 'Liked Games dialog must include an Unlike button on every liked game');
    assert.equal(LH.setLiked('m_orbit_strike', false, { silent: true }), false, 'setLiked(id, false) must unlike a game directly');
    assert.equal(LH.isLiked('m_orbit_strike'), false, 'Unliked game must no longer be in liked list');

    pass('Game Mode Likes (with per-game Unlike button) & Play History (GM1 200 games, dynamic Mega 200, GM2 6 games, dedup, clear & account sync) verified');
} catch (err) {
    fail('Game Mode Likes & Play History smoke test', err);
}

// 4p. Secret Game Mode 3 (💰 Money Bag -> 6 VIP Games) & Bot-Game Online Host/Join Multiplayer (13 Games)
try {
    const gm3Html = fs.readFileSync(path.join(ROOT, 'game-mode3.html'), 'utf8');
    const gm3Js = fs.readFileSync(path.join(ROOT, 'game-mode3-engine.js'), 'utf8');
    const swSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    const acctSrc = fs.readFileSync(path.join(ROOT, 'arcade-accounts.js'), 'utf8');

    const gm3Ids = ['vaultlaser', 'cyberpin', 'dragonraid', 'driftapex', 'crystaldrop', 'shadowarena'];
    assert.ok(gm3Html.includes('game-mode3-engine.js') && gm3Html.includes('arcade-likes-history.js'), 'game-mode3.html must load game-mode3-engine.js and arcade-likes-history.js');
    assert.ok(gm3Html.includes('@view-transition') && gm3Html.includes('viewport-fit=cover'), 'game-mode3.html must include view-transition & mobile viewport-fit=cover');
    assert.ok(swSrc.includes('./game-mode3.html') && swSrc.includes('./game-mode3-engine.js'), 'sw.js must precache game-mode3.html and game-mode3-engine.js');
    for (const id of gm3Ids) {
        assert.ok(gm3Html.includes(`data-gm3="${id}"`), `game-mode3.html must include tab for ${id}`);
        assert.ok(acctSrc.includes(`cube_gm3_${id}_best`), `arcade-accounts.js must sync cube_gm3_${id}_best`);
    }

    // Smoke-test all 6 Game Mode 3 game factories headlessly
    const noopCtx = new Proxy({}, {
        get(_, prop) {
            if (prop === 'createLinearGradient' || prop === 'createRadialGradient') return () => ({ addColorStop() {} });
            if (prop === 'measureText') return () => ({ width: 50 });
            return () => {};
        },
        set() { return true; }
    });
    const gm3Els = Object.create(null);
    const makeMockEl = (id = '') => ({
        id, textContent: '', innerHTML: '', className: '',
        style: { setProperty() {}, removeProperty() {} }, dataset: {},
        classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
        setAttribute() {}, getAttribute: () => null, addEventListener() {}, removeEventListener() {},
        replaceChildren() {}, appendChild(x) { return x; }, removeChild(x) { return x; }, focus() {}, blur() {},
        querySelector: () => null, querySelectorAll: () => [],
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 920, height: 560 }),
        width: 920, height: 560, getContext: () => noopCtx
    });
    const gm3Store = new Map();
    const gm3Win = {
        console, Math, Date, Number, String, Array, Object, Boolean, JSON, Set, Map, Float32Array, Int8Array, URLSearchParams,
        performance: { now: () => 1000 },
        requestAnimationFrame: () => 1, cancelAnimationFrame() {},
        setTimeout, clearTimeout,
        innerWidth: 1280, innerHeight: 800,
        location: { search: '', href: 'http://localhost/game-mode3.html', pathname: '/game-mode3.html' },
        localStorage: {
            getItem: (k) => (gm3Store.has(k) ? gm3Store.get(k) : null),
            setItem: (k, v) => gm3Store.set(k, String(v)),
            removeItem: (k) => gm3Store.delete(k)
        },
        document: {
            getElementById(id) { if (!gm3Els[id]) gm3Els[id] = makeMockEl(id); return gm3Els[id]; },
            querySelector: () => makeMockEl(), querySelectorAll: () => [],
            createElement: () => makeMockEl(),
            addEventListener() {}, body: makeMockEl('body'), documentElement: makeMockEl('html')
        },
        addEventListener() {}, removeEventListener() {}
    };
    gm3Win.window = gm3Win; gm3Win.globalThis = gm3Win; gm3Win.self = gm3Win;
    vm.runInContext(gm3Js, vm.createContext(gm3Win), { filename: 'game-mode3-engine.js' });
    assert.ok(gm3Win.GameMode3 && gm3Win.GameMode3Factories, 'GameMode3 and GameMode3Factories must be exported');
    for (const id of gm3Ids) {
        const fn = gm3Win.GameMode3Factories[id];
        assert.equal(typeof fn, 'function', `GameMode3Factories.${id} must be a function`);
        const g = fn({
            W: 920, H: 560,
            addScore() {}, addCoins() {}, setHud() {}, sfx() {}, shake() {}, burst() {},
            endRun() {}, winRun() {}
        });
        assert.ok(g && typeof g.update === 'function' && typeof g.draw === 'function', `GM3 game ${id} must implement update & draw`);
        if (typeof g.reset === 'function') g.reset();
        if (typeof g.onPointer === 'function') g.onPointer('down', 460, 280);
        if (typeof g.onKey === 'function') g.onKey('ArrowRight', true);
        for (let f = 0; f < 25; f++) g.update(0.016);
        g.draw(noopCtx);
        if (typeof g.onPointer === 'function') g.onPointer('up', 480, 280);
        if (typeof g.onKey === 'function') g.onKey('ArrowRight', false);
    }

    // Verify all 13 bot/AI games register with CubeJoin.registerOnline2P + live Host/Guest sync test for circle & battleship
    const botMultiPacks = [
        { file: 'arcade-extra-games-a.js', ids: ['circle', 'slither'], multi: ['circle', 'slither'] },
        { file: 'arcade-extra-games-c.js', ids: ['marbles', 'squidfinal', 'mingle'], multi: ['mingle'] },
        { file: 'arcade-extra-games-e.js', ids: ['brawl', 'sub'], multi: ['sub'] },
        { file: 'arcade-extra-games-f.js', ids: ['boxing', 'f1', 'curling'], multi: ['f1'] },
        { file: 'arcade-extra-games-g.js', ids: ['bomber'], multi: ['bomber'] },
        { file: 'arcade-extra-games-h.js', ids: ['battleship'], multi: [] },
        { file: 'arcade-extra-games-i.js', ids: ['snakeio'], multi: ['snakeio'] }
    ];

    function runPackForAdapters(filename) {
        const adapters = Object.create(null);
        const els = Object.create(null);
        const makeEl = (id = '') => {
            const listeners = Object.create(null);
            return {
                id, textContent: '', innerHTML: '', value: '', className: '', style: {}, dataset: {},
                classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
                setAttribute() {}, getAttribute: () => null,
                addEventListener(t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
                removeEventListener() {},
                dispatch(t, ev) { (listeners[t] || []).forEach(fn => fn(ev)); },
                querySelector: () => null, querySelectorAll: () => [],
                getBoundingClientRect: () => ({ left: 0, top: 0, width: 720, height: 480 }),
                width: 720, height: 480, getContext: () => noopCtx
            };
        };
        const st = new Map();
        let rafCb = null;
        const sb = {
            console, Math, Date, Number, String, Array, Object, Boolean, JSON, Set, Map, Float32Array, Int8Array, Uint8Array,
            performance: { now: () => 1000 },
            requestAnimationFrame: (cb) => { rafCb = cb; return 1; },
            cancelAnimationFrame() {},
            setTimeout, clearTimeout,
            localStorage: { getItem: (k) => (st.has(k) ? st.get(k) : null), setItem: (k, v) => st.set(k, String(v)), removeItem: (k) => st.delete(k) },
            document: {
                getElementById(id) { if (!els[id]) els[id] = makeEl(id); return els[id]; },
                querySelector: () => makeEl(), querySelectorAll: () => [],
                createElement: () => makeEl(), addEventListener() {}, body: makeEl('body'), documentElement: makeEl('html')
            },
            addEventListener() {}, removeEventListener() {},
            CubeJoin: {
                registerOnline2P(id, cfg) { adapters[id] = cfg; },
                getSlot: () => 0
            },
            Cube3D: { isEnabled: () => false, mountToggle() {} },
            Cube2P: { isEnabled: () => false, mountToggle() {} },
            ExtraArcadeGames: {},
            addArcadeCoins() {}, playSfx() {}, spawnConfetti() {}, pauseOtherGames() {}, ensureAudio() {}
        };
        sb.window = sb; sb.globalThis = sb; sb.self = sb;
        const ctxVm = vm.createContext(sb);
        if (filename !== 'arcade-extra-games-a.js') {
            vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-a.js'), 'utf8'), ctxVm, { filename: 'arcade-extra-games-a.js' });
        }
        vm.runInContext(fs.readFileSync(path.join(ROOT, filename), 'utf8'), ctxVm, { filename });
        return { adapters, sb, els, stepRaf: (ts) => { if (rafCb) { const fn = rafCb; rafCb = null; fn(ts); } } };
    }

    let totalNewBotAdapters = 0;
    for (const pack of botMultiPacks) {
        const res = runPackForAdapters(pack.file);
        for (const id of pack.ids) {
            const ad = res.adapters[id];
            assert.ok(ad && typeof ad.onStartMatch === 'function' && typeof ad.packHostState === 'function' && typeof ad.applyHostState === 'function', `${pack.file}: ${id} must register full CubeJoin online adapter`);
            if (pack.multi.includes(id)) {
                assert.equal(ad.allowMultiCount, true, `${id} must enable allowMultiCount (2P–4P + bots)`);
            }
            totalNewBotAdapters++;
        }
    }
    assert.equal(totalNewBotAdapters, 13, 'All 13 bot/AI games must register CubeJoin adapters');

    // Live 2-client Host + Guest sync test: Stay in the Circle (circle)
    const cHost = runPackForAdapters('arcade-extra-games-a.js');
    const cGuest = runPackForAdapters('arcade-extra-games-a.js');
    const circleRoster = [{ slot: 0, name: 'Cole' }, { slot: 1, name: 'Alex' }];
    cHost.adapters.circle.onStartMatch({ role: 'host', slot: 0, code: 'CIRC', roster: circleRoster });
    cGuest.adapters.circle.onStartMatch({ role: 'guest', slot: 1, code: 'CIRC', roster: circleRoster });
    const cSt0 = cHost.adapters.circle.packHostState();
    assert.equal(cSt0.rv[0][4], 1, 'circle Host must assign rivals[0] to humanSlot 1');
    assert.equal(cSt0.rv[0][5], 'Alex', 'circle Host must name rivals[0] after Guest Alex');
    const beforeX = cSt0.rv[0][0];
    cHost.adapters.circle.applyGuestInput({ ix: 1, iy: 0, jSeq: 1 }, 1);
    cHost.stepRaf(1032);
    cHost.stepRaf(1064);
    const cSt1 = cHost.adapters.circle.packHostState();
    assert.ok(cSt1.rv[0][0] > beforeX, 'circle Host must move Guest rival right on Guest input');
    assert.ok(cSt1.rv[0][2] > 0, 'circle Host must jump Guest rival on jSeq increment');
    cGuest.adapters.circle.applyHostState(cSt1);

    // Live 2-client Host + Guest sync + anti-cheat masked radar test: Naval Battleship (battleship)
    const bHost = runPackForAdapters('arcade-extra-games-h.js');
    const bGuest = runPackForAdapters('arcade-extra-games-h.js');
    const bsRoster = [{ slot: 0, name: 'Cole' }, { slot: 1, name: 'Sam' }];
    bHost.adapters.battleship.onStartMatch({ role: 'host', slot: 0, code: 'SHIP', roster: bsRoster });
    bGuest.adapters.battleship.onStartMatch({ role: 'guest', slot: 1, code: 'SHIP', roster: bsRoster });
    const bSt0 = bHost.adapters.battleship.packHostState();
    let leakedHostShipCells = 0, guestOwnShipCells = 0;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            if (bSt0.hGrid[r][c][0] !== -1) leakedHostShipCells++;
            if (bSt0.gGrid[r][c][0] >= 0) guestOwnShipCells++;
        }
    }
    assert.equal(leakedHostShipCells, 0, 'battleship must NOT leak unshot Host ship positions to Guest');
    assert.equal(guestOwnShipCells, 17, 'battleship must send Guest all 17 of Guest own fleet cells (5+4+3+3+2)');
    assert.equal(bSt0.gTurn, 'ai', 'Host shoots first so Guest waits initially');
    bGuest.adapters.battleship.applyHostState(bSt0);

    pass('Secret Game Mode 3 (6 playable VIP games + sw.js precache) & 13 Bot-Game Host/Join online adapters (incl. 2-client circle & anti-cheat battleship sync) verified');
} catch (err) {
    fail('Secret Game Mode 3 & Bot-Game Host/Join smoke test', err);
}

// 4q. Cube Parking Jam & Cut the Candy Rope — all-levels solvability regression
try {
    // 1) Cube Parking Jam: BFS-verify every level is valid & solvable, then replay via pointer drags in VM
    const packDSrc = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-d.js'), 'utf8');
    const pStart = packDSrc.indexOf('function initParkingGame()');
    const pMatch = packDSrc.slice(pStart).match(/const LEVELS = (\[[\s\S]*?\n        \]);/);
    assert.ok(pMatch, 'Must find Parking Jam LEVELS array');
    const parkingLevels = vm.runInNewContext(pMatch[1]);
    assert.ok(parkingLevels.length >= 5, `Expected >= 5 Parking Jam levels (got ${parkingLevels.length})`);

    function bfsParking(cars) {
        const N = 6;
        const grid = Array.from({ length: N }, () => Array(N).fill(-1));
        let heroIdx = -1;
        cars.forEach((car, i) => {
            if (car.hero) heroIdx = i;
            for (let k = 0; k < car.len; k++) {
                const r = car.dir === 'v' ? car.r + k : car.r;
                const c = car.dir === 'h' ? car.c + k : car.c;
                assert.ok(r >= 0 && r < N && c >= 0 && c < N, `Car ${i} out of bounds (${r},${c})`);
                assert.equal(grid[r][c], -1, `Car ${i} overlaps car ${grid[r][c]} at (${r},${c})`);
                grid[r][c] = i;
            }
        });
        assert.ok(heroIdx >= 0 && cars[heroIdx].dir === 'h' && cars[heroIdx].r === 2, 'Hero must be horizontal on row 2');
        const init = cars.map((c) => (c.dir === 'h' ? c.c : c.r));
        const vis = new Set([init.join(',')]);
        const q = [{ pos: init, slides: 0, steps: [] }];
        for (let qi = 0; qi < q.length; qi++) {
            const cur = q[qi];
            if (cur.pos[heroIdx] + cars[heroIdx].len >= N) return { slides: cur.slides, steps: cur.steps };
            const g = new Int8Array(36).fill(-1);
            for (let i = 0; i < cars.length; i++) {
                const car = cars[i], p = cur.pos[i];
                for (let k = 0; k < car.len; k++) g[(car.dir === 'v' ? p + k : car.r) * 6 + (car.dir === 'h' ? p + k : car.c)] = i;
            }
            for (let i = 0; i < cars.length; i++) {
                const car = cars[i], p = cur.pos[i];
                for (const dir of [-1, 1]) {
                    for (let d = 1; d < 6; d++) {
                        const cp = dir > 0 ? p + car.len - 1 + d : p - d;
                        if (cp < 0 || cp >= 6) break;
                        const cr = car.dir === 'v' ? cp : car.r;
                        const cc = car.dir === 'h' ? cp : car.c;
                        if (g[cr * 6 + cc] !== -1) break;
                        const np = cur.pos.slice(); np[i] = p + dir * d;
                        const key = np.join(',');
                        if (!vis.has(key)) {
                            vis.add(key);
                            q.push({ pos: np, slides: cur.slides + 1, steps: [...cur.steps, { i, dir, d }] });
                        }
                    }
                }
            }
        }
        return null;
    }

    const parkingSols = parkingLevels.map((lvl, idx) => {
        const sol = bfsParking(lvl);
        assert.ok(sol, `Parking Jam Level ${idx + 1} must be solvable`);
        return sol;
    });

    // Replay all 5 solutions via real pointer drags inside VM
    const { sandbox: pSb, getEl: pGet } = makeBaseSandbox('parking');
    const pCanvas = pGet('canvas-parking');
    pCanvas.width = 540; pCanvas.height = 540;
    const pCListeners = {};
    const pWListeners = {};
    pCanvas.addEventListener = (ev, fn) => { (pCListeners[ev] ||= []).push(fn); };
    pSb.addEventListener = (ev, fn) => { (pWListeners[ev] ||= []).push(fn); };
    pSb.removeEventListener = () => {};
    vm.runInContext(packDSrc, pSb, { filename: 'arcade-extra-games-d.js' });
    pSb.startParkingGame();
    const CELL = 70, OX = (540 - 420) / 2, OY = 88;
    const emitP = (map, ev, pt) => (map[ev] || []).forEach((fn) => fn({ ...pt, preventDefault() {} }));
    for (let li = 0; li < parkingLevels.length; li++) {
        assert.equal(Number(pGet('parking-level').textContent), li + 1, `Expected parking level ${li + 1}`);
        const curPos = parkingLevels[li].map((c) => (c.dir === 'h' ? c.c : c.r));
        for (const mv of parkingSols[li].steps) {
            const car = parkingLevels[li][mv.i];
            const startR = car.dir === 'v' ? curPos[mv.i] : car.r;
            const startC = car.dir === 'h' ? curPos[mv.i] : car.c;
            let x = OX + (startC + 0.5) * CELL;
            let y = OY + (startR + 0.5) * CELL;
            emitP(pCListeners, 'pointerdown', { x, y });
            for (let s = 0; s < mv.d; s++) {
                if (car.dir === 'h') x += mv.dir * CELL; else y += mv.dir * CELL;
                emitP(pCListeners, 'pointermove', { x, y });
            }
            emitP(pWListeners, 'pointerup', { x, y });
            curPos[mv.i] += mv.dir * mv.d;
        }
    }
    // Replay all 295 generated levels (6-300) via their solver-proven _solution slides
    const allParkingLevels = pSb.ExtraArcadeGames.registry.parking.getLevels();
    assert.ok(allParkingLevels.length >= 5 && allParkingLevels.length <= 6, `Parking Jam must load with only the 5 handcrafted lots (level 6 mints on the first clear; got ${allParkingLevels.length})`);
    const parkSig = (cars) => JSON.stringify(cars.map(c => [c.r, c.c, c.len, c.dir, c.hero ? 1 : 0]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]));
    assert.equal(new Set(allParkingLevels.map(parkSig)).size, allParkingLevels.length, 'All prebuilt Parking Jam layouts must be different');
    const solBands = [[], [], []];
    for (let li = 5; li < 300; li++) {
        const lvl = allParkingLevels[li];
        assert.ok(lvl, `Parking level ${li + 1} must be minted for play (levels array length ${allParkingLevels.length})`);
        const sol = lvl._solution;
        assert.ok(Array.isArray(sol) && sol.length >= 3, `Parking Level ${li + 1} must carry a solution`);
        const hero0 = lvl.find(c => c.hero);
        let laneBlocked = false;
        lvl.forEach((car) => { if (car.hero) return; for (let k = 0; k < car.len; k++) { const cr = car.dir === 'v' ? car.r + k : car.r; const cc = car.dir === 'h' ? car.c + k : car.c; if (cr === 2 && cc >= hero0.c + 2) laneBlocked = true; } });
        assert.ok(laneBlocked, `Parking Level ${li + 1} hero lane must start blocked`);
        solBands[li + 1 <= 80 ? 0 : li + 1 <= 180 ? 1 : 2].push(sol.length);
        assert.equal(Number(pGet('parking-level').textContent), li + 1, `Expected parking level ${li + 1}`);
        const curPos2 = lvl.map((c) => (c.dir === 'h' ? c.c : c.r));
        for (const mv of sol) {
            const car = lvl[mv.i];
            const startR = car.dir === 'v' ? curPos2[mv.i] : car.r;
            const startC = car.dir === 'h' ? curPos2[mv.i] : car.c;
            let x = OX + (startC + 0.5) * CELL;
            let y = OY + (startR + 0.5) * CELL;
            emitP(pCListeners, 'pointerdown', { x, y });
            for (let s2 = 0; s2 < mv.d; s2++) {
                if (car.dir === 'h') x += mv.dir * CELL; else y += mv.dir * CELL;
                emitP(pCListeners, 'pointermove', { x, y });
            }
            emitP(pWListeners, 'pointerup', { x, y });
            curPos2[mv.i] += mv.dir * mv.d;
        }
    }
    const bandAvg = (a) => a.reduce((sum, v) => sum + v, 0) / a.length;
    assert.ok(bandAvg(solBands[1]) > bandAvg(solBands[0]) && bandAvg(solBands[2]) > bandAvg(solBands[1]),
        `Parking difficulty must rise by band (got ${solBands.map((b) => bandAvg(b).toFixed(1)).join('/')})`);
    assert.equal(new Set(allParkingLevels.map(parkSig)).size, allParkingLevels.length, 'Every minted Parking Jam layout (incl. on-demand tail) must be different');
    // 🎚️ No one-move levels: BFS-optimal slide depth on sampled generated lots must clear the band floor (node-capped BFS; cap-hit counts as deep)
    const bfsSlidesCapped = (carsIn, cap) => {
        const heroIdx2 = carsIn.findIndex(c => c.hero);
        const init2 = carsIn.map(c => c.dir === 'h' ? c.c : c.r);
        const vis2 = new Set([init2.join(',')]);
        const queue = [{ pos: init2, d: 0 }];
        let nodes2 = 0;
        for (let qi = 0; qi < queue.length; qi++) {
            const cur = queue[qi];
            if (cur.pos[heroIdx2] + carsIn[heroIdx2].len >= 6) return cur.d;
            if (++nodes2 > cap) return Infinity;
            const g2 = new Int8Array(36).fill(-1);
            carsIn.forEach((car, ci3) => { for (let k = 0; k < car.len; k++) g2[(car.dir === 'v' ? cur.pos[ci3] + k : car.r) * 6 + (car.dir === 'h' ? cur.pos[ci3] + k : car.c)] = ci3; });
            carsIn.forEach((car, ci3) => {
                for (const dir3 of [-1, 1]) for (let dist3 = 1; dist3 < 6; dist3++) {
                    const edge3 = dir3 > 0 ? cur.pos[ci3] + car.len - 1 + dist3 : cur.pos[ci3] - dist3;
                    if (edge3 < 0 || edge3 >= 6) break;
                    const rr3 = car.dir === 'v' ? edge3 : car.r; const cc3 = car.dir === 'h' ? edge3 : car.c;
                    if (g2[rr3 * 6 + cc3] !== -1) break;
                    const np3 = cur.pos.slice(); np3[ci3] = cur.pos[ci3] + dir3 * dist3;
                    const key3 = np3.join(',');
                    if (!vis2.has(key3)) { vis2.add(key3); queue.push({ pos: np3, d: cur.d + 1 }); }
                }
            });
        }
        return Infinity;
    };
    for (const sIdx of [5, 30, 79, 120, 179, 220, 299]) {
        const lvN = sIdx + 1;
        const minReq = 4; // every generated lot is BFS-proven to need at least 4 slides (never a one-move/one-car finish)
        const opt = bfsSlidesCapped(allParkingLevels[sIdx], 300000);
        assert.ok(opt >= minReq, `Parking Level ${lvN} optimal solution must need >= ${minReq} slides (got ${opt === Infinity ? 'deep (capped)' : opt})`);
        const sampHero = allParkingLevels[sIdx].find(c => c.hero);
        let sampBlockers = 0;
        allParkingLevels[sIdx].forEach((car, ci9) => { if (car.hero) return; for (let k = 0; k < car.len; k++) { const cr9 = car.dir === 'v' ? car.r + k : car.r; const cc9 = car.dir === 'h' ? car.c + k : car.c; if (cr9 === 2 && cc9 >= sampHero.c + 2) { sampBlockers++; break; } } });
        assert.ok(sampBlockers >= (lvN <= 80 ? 1 : 2), `Parking Level ${lvN} must start with ${lvN <= 80 ? 1 : 2}+ cars blocking the hero lane (got ${sampBlockers})`);
    }
    assert.equal(Number(pGet('parking-level').textContent), 301, 'Replaying all Parking Jam solutions must advance past level 300');
    assert.ok(Number(pGet('parking-score').textContent) > 0, 'Parking Jam score must increase after clearing lots');
    assert.equal(pSb.localStorage.getItem('cube_prog_parking'), '301', 'Parking Jam must remember the level reached');
    // Verify pointercancel safely releases drag without throwing
    emitP(pCListeners, 'pointerdown', { x: OX + 35, y: OY + 2.5 * CELL });
    emitP(pCListeners, 'pointercancel', {});
    assert.ok((pCListeners.pointercancel || []).length >= 1, 'Parking Jam must register pointercancel listener');

    // 2) Cut the Candy Rope: 1100 stages, played in the real game with their stored solutions
    const packISrc = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-i.js'), 'utf8');
    // A plain drawing mock: faster than the shared one and it fails on every unknown method
    const ropeCtx = { createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }) };
    for (const m of 'save restore translate rotate scale beginPath closePath moveTo lineTo quadraticCurveTo bezierCurveTo arc ellipse roundRect rect clip fill stroke fillRect fillText strokeText setLineDash drawImage'.split(' ')) ropeCtx[m] = () => {};
    function openRope(saved) {
        const { sandbox: rSb, getEl: rGet } = makeBaseSandbox('rope');
        const rCanvas = rGet('canvas-rope'), rWin = {}, rCan = {};
        rCanvas.width = 720; rCanvas.height = 480;
        rCanvas.getContext = () => ropeCtx;
        rCanvas.addEventListener = (ev, fn) => { (rCan[ev] ||= []).push(fn); };
        const g = { now: 1000, raf: null, overlay: '', get: rGet, store: rSb.localStorage };
        for (const [k, v] of Object.entries(saved || {})) rSb.localStorage.setItem(k, v);
        rSb.performance = { now: () => g.now };
        rSb.requestAnimationFrame = (cb) => { g.raf = cb; return 1; };
        rSb.cancelAnimationFrame = () => { g.raf = null; };
        rSb.addEventListener = (ev, fn) => { (rWin[ev] ||= []).push(fn); };
        rSb.removeEventListener = () => {};
        rSb.ExtraArcadeGames.helpers.drawOverlay = (_c, _w, _h, title) => { g.overlay = String(title || ''); };
        vm.runInContext(`((${BUILT_INS}) => {${packISrc}\n})(${BUILT_INS});`, rSb, { filename: 'arcade-extra-games-i.js' });
        g.api = rSb.ExtraArcadeGames.registry.rope;
        assert.ok(g.api, 'Cut the Candy Rope must register with the arcade');
        g.key = (key) => (rWin.keydown || []).forEach((fn) => fn({ key, target: { tagName: 'BODY' }, preventDefault() {} }));
        g.tap = (x, y) => { (rCan.pointerdown || []).forEach((fn) => fn({ x, y, preventDefault() {} })); (rWin.pointerup || []).forEach((fn) => fn({})); };
        g.frame = (ms) => { g.now += ms; const cb = g.raf; g.raf = null; if (cb) cb(g.now); };
        g.stage = () => Number(rGet('rope-stat2').textContent.match(/Stage (\d+)/)[1]);
        g.stars = () => Number(rGet('rope-stat3').textContent.match(/(\d+)\//)[1]);
        return g;
    }
    // Plays stage n with its stored solution up to the end; true = Cubie is fed.
    // quick: between two actions several steps share one picture
    function playRope(g, n, fps, quick) {
        const plan = g.api.stageAt(n - 1)._solve;
        for (let k = 0, f = 0; f < fps * 20; f++) {
            const p = g.api.peek();
            if (p.state !== 'PLAY') return p.state === 'WIN';
            while (k < plan.length && p.n >= plan[k].n) g.key(plan[k++].key);
            const wait = k < plan.length ? plan[k].n - p.n : 99;
            g.frame(quick && wait > 6 ? 100 : 1000 / fps);
        }
        return false;
    }
    const rope = openRope();
    const ropeStages = rope.api.getStages();
    assert.equal(ropeStages.length, 1100, `Candy Rope must have 1100 stages (got ${ropeStages.length})`);
    ropeStages.forEach((st, i) => {
        assert.ok(st.name.startsWith(`${i + 1}. `), `Rope stage ${i + 1} has the wrong name "${st.name}"`);
        assert.equal(st.stars.length, 3, `Rope stage ${i + 1} must have 3 stars`);
    });
    const ropeSig = (st) => JSON.stringify({ ...st, name: 0, _solve: 0 });
    assert.equal(new Set(ropeStages.map(ropeSig)).size, 1100, 'All 1100 Candy Rope stages must be different');
    assert.equal(new Set(ropeStages.slice(1000).map((st) => st.name.replace(/^\d+/, ''))).size, 100, 'The super-hard stages need different names');
    // No two stages have the same tricks in the same order, and all names and rooms are different
    assert.equal(new Set(ropeStages.map((st) => st._recipe)).size, 1100, 'Every Candy Rope stage needs its own tricks'); assert.equal(new Set(ropeStages.map((st) => st.name.replace(/^\d+/, ''))).size, 1100, 'Every Candy Rope stage needs its own name');
    // No swings: a rope pulls the candy straight below its hook, never past it to the other side, and then it hangs still
    for (const st of ropeStages) {
        const w = rope.api.physics.makeWorld(st), plan = st._solve; let caught = 0, last = null, still = false, side = 0;
        for (let k = 0; !w.end && w.n < 1500;) {
            while (k < plan.length && w.n >= plan[k].n) rope.api.physics.act(w, plan[k++].key);
            rope.api.physics.stepWorld(w); const held = w.ropes.find((q) => !q.cut); if (held !== last) { caught = 0; still = false; side = 0; last = held; } if (!held) continue;
            const dx = w.x - held.ax, off = Math.max(Math.abs(dx), Math.abs(Math.abs(w.y - held.ay) - held.len)); still = still || off < 0.01; caught++;
            assert.ok(!still || off < 0.01, `Rope stage ${st.name} must hang still`); assert.ok(caught < 70 || still, `Rope stage ${st.name} must come to rest`);
            if (Math.abs(dx) > 4.5) { assert.ok(!side || Math.sign(dx) === side, `Rope stage ${st.name} must not swing`); side = Math.sign(dx); }
        }
    }
    // No free falls: neither by the rule in the game nor when everything is cut at once at the start
    const falls = ropeStages.filter((st) => rope.api.isFreeFall(st)).map((st) => st.name);
    assert.deepEqual(falls, [], 'No Candy Rope stage may be a free fall');
    const { makeWorld: ropeWorld, stepWorld: ropeStep, act: ropeAct } = rope.api.physics;
    for (const st of ropeStages) {
        const w = ropeWorld(st);
        while (!w.end && w.n < 240) { if (w.n % 4 < 2) for (const key of ' 1234') ropeAct(w, key); w.ev.length = 0; ropeStep(w); }
        assert.notEqual(w.end, 'win', `Rope stage ${st.name} is won by cutting everything at once`);
    }
    // "Boing things" stay a minority after stage 12
    const ropeClassic = ropeStages.slice(12, 1000), ropeBump = ropeClassic.filter((st) => st.bumpers.length).length;
    assert.ok(ropeBump <= ropeClassic.length * 0.46, `Bumper stages must be a minority (got ${ropeBump}/${ropeClassic.length})`);
    // Every stage at 60 FPS in one go, up to the final overlay
    rope.api.start();
    for (let n = 1; n <= 1100; n++) {
        assert.equal(rope.stage(), n, `Rope must go on to stage ${n}`);
        assert.ok(playRope(rope, n, 60, n < 1001 || n % 10 > 0), `Rope stage ${ropeStages[n - 1].name} must be won by its solution at 60 FPS`);
        assert.equal(rope.stars(), n * 3, `Rope stage ${ropeStages[n - 1].name} must give 3 stars`);
        for (let f = 0; f < 120 && rope.raf && rope.api.peek().state === 'WIN'; f++) rope.frame(100);
    }
    assert.equal(rope.api.isActive(), false, 'Rope must stop after the last stage');
    assert.ok(rope.overlay.includes('ALL 1100 STAGES CLEARED'), `Rope must show the victory overlay (got "${rope.overlay}")`);
    assert.equal(rope.store.getItem('cube_prog_rope'), '1100', 'Rope must remember stage 1100');
    // Other screens: the first 12, some classic and some super-hard stages
    for (const fps of [30, 144]) {
        const g = openRope();
        g.api.start();
        for (let n = 1; n <= 1100; n += n < 12 ? 1 : n < 1000 ? 76 : fps < 60 ? 5 : 9) {
            g.api.loadStage(n - 1);
            const before = g.stars();
            assert.ok(playRope(g, n, fps), `Rope stage ${n} must be won at ${fps} FPS`);
            assert.equal(g.stars(), before + 3, `Rope stage ${n} must give 3 stars at ${fps} FPS`);
        }
    }
    // Difficulty: the free time around every action, measured with the real physics in every second super-hard stage
    const ropeWins = (st, i, d) => {
        const w = ropeWorld(st), plan = st._solve;
        for (let k = 0; !w.end && w.n < 1500;) {
            while (k < plan.length && w.n >= plan[k].n + (k >= i ? d : 0)) ropeAct(w, plan[k++].key);
            w.ev.length = 0;
            ropeStep(w);
        }
        return w.end === 'win' && w.stars.every((s) => s.got);
    };
    let tightest = 99;
    const bits = ropeStages.slice(1000).filter((_st, i) => i % 2).map((st) => st._solve.reduce((sum, _a, i) => {
        let lo = 0, hi = 0;
        while (lo < 30 && ropeWins(st, i, -lo - 1)) lo++;
        while (hi < 30 && ropeWins(st, i, hi + 1)) hi++;
        tightest = Math.min(tightest, lo + hi + 1);
        return sum + Math.log2(61 / (lo + hi + 1));
    }, 0));
    const tens = Array.from({ length: 5 }, (_, i) => bits.slice(i * 10, i * 10 + 10).reduce((a, b) => a + b, 0) / 10);
    for (let i = 1; i < 5; i++) assert.ok(tens[i] > tens[i - 1], `Super-hard stages must get harder (${tens.map((v) => v.toFixed(1)).join(' < ')})`);
    assert.ok(tightest >= 6, `The tightest cut must leave 100 ms (got ${tightest} frames)`);
    // Progress, stage keys, buttons, both sides and a sleeping tab
    const back = openRope({ cube_prog_rope: '437' });
    back.api.start();
    assert.equal(back.stage(), 437, 'Rope must open the saved stage');
    back.key('ArrowRight'); assert.equal(back.stage(), 438, 'Arrow right opens the next stage');
    back.key('ArrowLeft'); back.key('ArrowLeft'); assert.equal(back.stage(), 436, 'Arrow left opens the stage before');
    back.key('h'); assert.equal(back.stage(), 1001, 'H opens the super-hard stages');
    back.key('ArrowRight'); assert.equal(back.store.getItem('cube_prog_rope'), '1002', 'Rope must save super-hard stages too');
    back.tap(390, 30); assert.equal(back.stage(), 436, 'The button leads back to the classic stage');
    back.tap(390, 30); assert.equal(back.stage(), 1002, 'The button remembers the super-hard stage');
    back.tap(280, 30); assert.equal(back.stage(), 1003, 'The arrow button opens the next stage');
    back.key('r'); assert.equal(back.api.peek().n, 0, 'R starts the stage again');
    back.frame(60000); assert.ok(back.api.peek().n <= 6, 'Rope must not catch up after a sleeping tab');
    back.api.togglePause(); assert.ok(back.api.isPaused(), 'Rope must pause');
    back.tap(300, 300); assert.ok(!back.api.isPaused(), 'A tap ends the pause');
    pass(`Cube Parking Jam (${allParkingLevels.length}/300 lots all different & pointer-replayed solved, Level 3 fixed in ${parkingSols[2].slides} slides, difficulty rising by band) & Cut the Candy Rope (1100/1100 stages all different, no free fall, all won with 3 stars at 60 FPS and samples at 30/144 FPS, super-hard bits ${tens.map((v) => v.toFixed(1)).join(' < ')}, tightest cut ${tightest} frames) verified`);
} catch (err) {
    fail('Parking Jam & Cut the Candy Rope solvability check', err);
}

// 4s. Secret parking hold-delete, saved levels + double-confirm Level-1 restart, Color Sort 2P race
try {
    const packDSrcS = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-d.js'), 'utf8');
    // 1) Secret 20-second hold-delete in Cube Parking Jam (hero exempt) + lot persistence
    {
        const { sandbox: sSb, getEl: sGet } = makeBaseSandbox('parking');
        const sCanvas = sGet('canvas-parking'); sCanvas.width = 540; sCanvas.height = 540;
        const cLis = {}, wLis = {};
        sCanvas.addEventListener = (ev, fn) => { (cLis[ev] ||= []).push(fn); };
        sSb.addEventListener = (ev, fn) => { (wLis[ev] ||= []).push(fn); };
        sSb.removeEventListener = () => {};
        vm.runInContext(packDSrcS, sSb, { filename: 'arcade-extra-games-d.js' });
        const pApi = sSb.ExtraArcadeGames.registry.parking;
        assert.ok(pApi, 'Parking api for secret-hold test');
        pApi.start();
        const emitS = (map, ev, pt) => (map[ev] || []).forEach((fn) => fn({ ...pt, preventDefault() {} }));
        const CELLs = 70, OX2 = 60, OY2 = 88;
        let st = pApi._testParkingState();
        const victimIdx = st.cars.findIndex(c => !c.hero);
        const victim = st.cars[victimIdx];
        const carsBefore = st.cars.length;
        const carPt = (car) => ({ x: OX2 + (car.c + 0.5) * CELLs, y: OY2 + (car.r + 0.5) * CELLs });
        emitS(cLis, 'pointerdown', carPt(victim));
        st = pApi._testParkingState();
        assert.ok(st.hold && st.hold.idx === victimIdx, 'Pressing a car must start the secret hold');
        assert.equal(pApi.serviceSecretHold(st.hold.since + 19999), false, 'A car must survive a press just under 20 seconds');
        assert.equal(pApi._testParkingState().cars.length, carsBefore);
        assert.equal(pApi.serviceSecretHold(st.hold.since + 20000), true, 'A car held for 20 seconds must disappear');
        st = pApi._testParkingState();
        assert.equal(st.cars.length, carsBefore - 1, 'The held car must be gone');
        assert.ok(st.cars.some(c => c.hero), 'Hero car must remain after a secret deletion');
        assert.ok(!st.cars.some(c => c.col === victim.col && c.r === victim.r && c.c === victim.c && c.len === victim.len && c.dir === victim.dir), 'The specifically held car must be the one deleted');
        const heroCar = st.cars.find(c => c.hero);
        emitS(cLis, 'pointerdown', carPt(heroCar));
        st = pApi._testParkingState();
        assert.ok(st.hold, 'Pressing the hero car must register a hold');
        assert.equal(pApi.serviceSecretHold(st.hold.since + 60000), false, 'The red hero car must never disappear');
        assert.ok(pApi._testParkingState().cars.some(c => c.hero), 'Hero car must still exist after a long press');
        emitS(wLis, 'pointerup', {});
        assert.equal(pApi._testParkingState().hold, null, 'Releasing the press must cancel the secret hold');
        pApi._testLoadLevel(4);
        assert.equal(sSb.localStorage.getItem('cube_prog_parking'), '4', 'Parking Jam must save the current lot');
        pApi.start();
        assert.equal(pApi._testParkingState().level, 4, 'Parking Jam start must resume the saved lot');
        pApi.stop();
    }
    // 2) Color Sort: solver-proven boards, saved level, 2P race to Level 20 for 300 coins
    {
        const coinCalls = [];
        const { sandbox: cSb, getEl: cGet } = makeBaseSandbox('colorsort');
        const cCanvas = cGet('canvas-colorsort'); cCanvas.width = 640; cCanvas.height = 480;
        cSb.ExtraArcadeGames.helpers.safeCoins = (n) => { coinCalls.push(n); return n; };
        vm.runInContext(packDSrcS, cSb, { filename: 'arcade-extra-games-d.js' });
        const cApi = cSb.ExtraArcadeGames.registry.colorsort;
        assert.ok(cApi, 'Color Sort api');
        const solvedTs = (ts) => ts.every(t => t.length === 0 || (t.length === 4 && t.every(c => c === t[0])));
        const testSolve = (startTs, maxNodes) => {
            const ts = startTs.map(t => t.slice());
            const vis = new Set();
            let nodes = 0, aborted = false;
            const dfs = () => {
                if (aborted) return false;
                if (solvedTs(ts)) return true;
                if (++nodes > maxNodes) { aborted = true; return false; }
                const k = ts.map(t => t.join(',')).sort().join('|');
                if (vis.has(k)) return false;
                vis.add(k);
                const moves = [];
                for (let i = 0; i < ts.length; i++) {
                    const src = ts[i]; if (!src.length) continue;
                    const top = src[src.length - 1];
                    let run = 0;
                    for (let x = src.length - 1; x >= 0 && src[x] === top; x--) run++;
                    if (run === 4) continue;
                    for (let j = 0; j < ts.length; j++) {
                        if (j === i) continue;
                        const dst = ts[j];
                        if (dst.length >= 4) continue;
                        if (dst.length === 0) { if (run !== src.length) moves.push({ i, j, run, score: 1 }); }
                        else if (dst[dst.length - 1] === top) moves.push({ i, j, run, score: dst.length + run === 4 ? 3 : 2 });
                    }
                }
                moves.sort((a, b) => b.score - a.score);
                for (const m of moves) {
                    for (let n = 0; n < m.run; n++) ts[m.j].push(ts[m.i].pop());
                    if (dfs()) return true;
                    for (let n = 0; n < m.run; n++) ts[m.i].push(ts[m.j].pop());
                    if (aborted) return false;
                }
                return false;
            };
            return dfs() && !aborted;
        };
        cApi.start();
        for (const lv of [1, 2, 3]) {
            cApi._testGenerateLevel(lv);
            const ts = cApi._testState().tubes;
            assert.ok(!solvedTs(ts), `Color Sort Level ${lv} must not start solved`);
            assert.ok(testSolve(ts, 200000), `Color Sort Level ${lv} board must be solvable (independent DFS)`);
        }
        cApi._testGenerateLevel(20);
        const ts20 = cApi._testState().tubes;
        const counts20 = {};
        ts20.forEach(t => t.forEach(c => { counts20[c] = (counts20[c] || 0) + 1; }));
        assert.equal(Object.keys(counts20).length, 6, 'Level 20 must use 6 colors');
        assert.ok(Object.values(counts20).every(v => v === 4), 'Every Level 20 color must appear exactly 4 times');
        assert.ok(cApi._testSolve(ts20).solvable, 'Color Sort Level 20 board must be solvable');
        cApi._testGenerateLevel(7);
        assert.equal(cSb.localStorage.getItem('cube_prog_colorsort'), '7', 'Color Sort must save the current level');
        cApi.start();
        assert.equal(cApi._testState().level, 7, 'Color Sort start must resume the saved level');
        // 🌐 Online Host/Join race: two clients driven through the real CubeJoin adapter
        // (CubeJoin transport itself is covered in 4d; here we drive the colorsort adapter directly)
        const mkColorClient = (coins) => {
            const { sandbox: xSb, getEl: xGet } = makeBaseSandbox('colorsort');
            const xCanvas = xGet('canvas-colorsort'); xCanvas.width = 640; xCanvas.height = 480;
            const captured = {};
            xSb.CubeJoin = {
                registerOnline2P(id, ad) { captured.id = id; captured.adapter = ad; },
                openLobby() {}, pushNow() {}
            };
            xSb.ExtraArcadeGames.helpers.safeCoins = (n) => { coins.push(n); return n; };
            vm.runInContext(packDSrcS, xSb, { filename: 'arcade-extra-games-d.js' });
            return { api: xSb.ExtraArcadeGames.registry.colorsort, adapter: captured.adapter, capturedId: captured.id };
        };
        const hCoin = [], gCoin = [];
        const hostC = mkColorClient(hCoin);
        const guestC = mkColorClient(gCoin);
        assert.equal(hostC.capturedId, 'colorsort', 'Color Sort must register a CubeJoin online adapter');
        assert.ok(hostC.adapter && hostC.adapter.allowLocal2P === false, 'Color Sort race must be online Host/Join only (no same-device split screen)');
        hostC.adapter.onStartMatch({ role: 'host', peerName: 'Guest', code: 'TEST' });
        guestC.adapter.onStartMatch({ role: 'guest', peerName: 'Host', code: 'TEST' });
        const hostPack = hostC.adapter.packHostState();
        assert.ok(hostPack.seed > 0, 'Host must publish the race seed');
        assert.ok(!('level' in hostPack) && !('tubes' in hostPack) && !('score' in hostPack), 'Host state must NOT leak progress (hidden race)');
        guestC.adapter.applyHostState(hostPack);
        const hState0 = hostC.api._testOnlineState();
        const gState0 = guestC.api._testOnlineState();
        assert.equal(gState0.seed, hState0.seed, 'Guest must adopt the host race seed');
        assert.equal(JSON.stringify(gState0.tubes), JSON.stringify(hState0.tubes), 'Host and Guest must get identical Level 1 boards from the shared seed');
        assert.ok(testSolve(gState0.tubes, 200000), 'Online race Level 1 board must be solvable');
        // Guest wins the race at Level 12 (host learns of it only via the win claim — progress stayed hidden)
        guestC.api._testSetOnlineNearWin();
        guestC.api._testTapTube(3); guestC.api._testTapTube(6);
        guestC.api._testTapTube(4); guestC.api._testTapTube(3);
        guestC.api._testTapTube(6); guestC.api._testTapTube(4);
        const gWin = guestC.api._testOnlineState();
        assert.ok(gWin.over && gWin.winner === 2 && gWin.level === 12, `Guest must win by clearing Level 12 (got over=${gWin.over} winner=${gWin.winner} level=${gWin.level})`);
        assert.equal(gCoin.filter(n => n === 300).length, 1, 'Guest winner must be paid 300 coins exactly once');
        assert.equal(hCoin.filter(n => n === 300).length, 0, 'Losing host must not be paid');
        const guestInput = guestC.adapter.packGuestInput(2);
        assert.ok(!('level' in guestInput) && !('tubes' in guestInput), 'Guest input must NOT leak progress either');
        hostC.adapter.applyGuestInput(guestInput);
        const hAfter = hostC.api._testOnlineState();
        assert.ok(hAfter.over && hAfter.winner === 2, 'Host must stop the race the moment the guest claim arrives');
        assert.equal(hCoin.filter(n => n === 300).length, 0, 'Host must not pay itself for the guest win');
        // Race stops for the host too: taps no longer change the board
        const hTubesBefore = JSON.stringify(hostC.api._testOnlineState().tubes);
        hostC.api._testTapTube(0); hostC.api._testTapTube(1);
        assert.equal(JSON.stringify(hostC.api._testOnlineState().tubes), hTubesBefore, 'Host board must freeze once the race is over');
        // Guest seeing the host echo of its own win must not double-pay
        guestC.adapter.applyHostState(hostC.adapter.packHostState());
        assert.equal(gCoin.filter(n => n === 300).length, 1, 'Guest must not be paid twice');
    }
    // 3) CubeProgress: save/load + double-confirm Level 1 restart button
    {
        const { sandbox: gSb, getEl: gGet } = makeBaseSandbox('parking');
        const panel = gGet('panel-parking');
        const host = makeEl('host-level1', 'div');
        host.insertBefore = (node) => { host.children.unshift(node); node.parentElement = host; return node; };
        panel.querySelector = (sel) => (sel === '.switch-bezel-center' ? host : null);
        const created = new Map();
        const byId0 = gSb.document.getElementById;
        gSb.document.createElement = (tag) => {
            const e = makeEl('', tag);
            let _id = '';
            Object.defineProperty(e, 'id', { get: () => _id, set: (v) => { _id = v; created.set(v, e); } });
            const ls = {};
            e.addEventListener = (ev, fn) => { (ls[ev] ||= []).push(fn); };
            e.click = () => (ls.click || []).forEach((fn) => fn({ stopPropagation() {} }));
            return e;
        };
        gSb.document.getElementById = (id) => (created.has(id) ? created.get(id) : (id.startsWith('btn-level1-') ? null : byId0(id)));
        gSb.document.querySelectorAll = (sel) => (sel === '.game-panel[id^="panel-"]' ? [panel] : []);
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), gSb, { filename: 'arcade-3d-fx.js' });
        const CP = gSb.CubeProgress;
        assert.ok(CP, 'CubeProgress must be published by arcade-3d-fx.js');
        let restarts = 0;
        CP.register('parking', { restart() { restarts++; } });
        CP.save('parking', 9);
        assert.equal(CP.load('parking', 1), 9, 'CubeProgress must round-trip a saved level');
        assert.equal(gSb.localStorage.getItem('cube_prog_parking'), '9');
        assert.equal(CP.mountRestartButtons(), 1, 'One registered panel must receive a Level 1 button');
        const btn = created.get('btn-level1-parking');
        assert.ok(btn, 'Level 1 button must be created for the registered game');
        btn.click();
        assert.equal(restarts, 0, 'First press must only ask for confirmation');
        assert.ok(btn.textContent.includes('Sure?'), 'First press must show the double-check warning');
        btn.click();
        assert.equal(restarts, 1, 'Second press must restart to Level 1');
        assert.equal(CP.load('parking', 1), 1, 'Restart must save Level 1');
        btn.click();
        assert.equal(restarts, 1, 'Button must re-arm after a completed restart');
    }
    pass('Parking secret 20s hold-delete (hero exempt), saved-level persistence (Parking Jam/Rope/Color Sort), double-confirm Level 1 restart, and Color Sort online Host/Join race to Level 12 for 300 coins verified');
} catch (err) {
    fail('Secret hold / saved levels / Color Sort race check', err);
}

// 4t. CubeCraft anti-shake/anti-flash fixes, see-through glass, Creative stealth & God-Mode-only natural bosses
try {
    const kSrc = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8');
    assert.ok(kSrc.includes('tex.a < 0.5') && kSrc.includes('discard'), 'Glass must be see-through via shader discard of transparent atlas pixels');
    assert.equal(typeof kSrc.includes('const BlockArt') && /if \(tex\.a < 0\.5\) discard;/.test(kSrc), true, 'See-through parts of the painted tiles (glass, doors, plants) must be cut out by the shader');
    assert.ok(kSrc.includes('isOwnMech'), 'Your own Mech footsteps must not shake the camera');
    assert.ok(kSrc.includes('shiverCd'), 'Ghost proximity shake must pulse on a cooldown, not retrigger every frame');
    assert.ok(kSrc.includes('Math.pow(Math.max(0, Math.sin(elapsed * 0.43)), 24)'), 'Haunted lightning must be a smooth swell, not a high-frequency strobe');
    assert.ok(kSrc.includes('Math.abs(tw - W) > 24'), 'Viewport resizes must use hysteresis so the GL canvas is not reset by jitter');
    assert.ok(kSrc.includes('desynchronized: false') && !kSrc.includes('desynchronized: true'), 'CubeCraft WebGL must use desynchronized: false to eliminate Windows laptop blinking');
    assert.ok(!kSrc.includes('setTimeout(() => syncViewportSize'), 'CubeCraft must never render WebGL out-of-vsync from setTimeout');
    assert.ok(kSrc.includes('initGlResources()') && kSrc.includes('webglcontextrestored'), 'CubeCraft must rebuild GPU resources cleanly on webglcontextrestored');
    assert.ok(kSrc.includes('CREATIVE_STEALTH_TYPES.has(m.type)'), 'Creative Mode must make hostile mobs ignore the player');
    assert.ok(kSrc.includes('allowNaturalKrakens = Boolean(godMode)'), 'Natural Krakens must spawn only in God Mode');
    assert.ok(kSrc.includes("if (!godMode || dimension !== 'overworld') return mobs.filter(m => m.type === 'godzilla')"), 'Natural Godzillas must spawn only in God Mode');
    assert.ok(kSrc.includes('syncHorrorSpider'), 'Horror Spider Mother sync must exist');
    assert.ok(kSrc.includes("m.type === 'horror_spider'"), 'Horror Spider AI/render branches must exist');
    assert.ok(kSrc.includes('HORROR_LAYER_BOSSES'), 'The single giant castle Horror Boss config must exist');
    assert.ok(kSrc.includes('setHorrorAnimals') && kSrc.includes('HORROR_ANIMAL_TYPES'), 'Haunted farm animals must become horror animals');
    assert.ok(kSrc.includes('si < 11'), 'Exactly 11 Haunted Castles must be spec\'d');
    // 🕷️ Monster face audit: spider rebuilt in corner coords from SPIDER_HEAD; farm faces on their head fronts; no buried Godzilla/dragon eyes
    assert.ok(!kSrc.includes('SB(0, 25, -7'), 'Horror Spider must not use the old centre-style body/face boxes that buried its face');
    assert.ok(kSrc.includes('SPIDER_HEAD') && kSrc.includes('SPECIES.horror_spider'), 'The Horror Spider must have its own body and a known mouth position');
    assert.ok(kSrc.includes('const AnimalKit = ') && !kSrc.includes('0.74 * mScale, 0.52 * mScale, 0.44 * mScale'), 'Pig/Cow/Chicken faces must be painted on their AnimalKit skins (no loose face boxes that can sink into the head)');
    assert.ok(!kSrc.includes('for (let seg = 0; seg < 3; seg++)'), 'Horror Spider legs must not use the old 3-dots-per-segment rendering');
    assert.ok(kSrc.includes('stepDy6') && kSrc.includes('stepDy7') && kSrc.includes('PERIM'), 'Haunted Castle must have stairs 2nd->3rd, 3rd->roof/bell, and turret spirals');
    assert.ok(kSrc.includes('Math.hypot(cx0 - hc.x, cz0 - hc.z) < 420'), 'Haunted Castles must be spaced 420+ blocks apart');
    assert.ok(kSrc.includes('syncHorrorInfection') && kSrc.includes('tryCureWithRainbowApple') && kSrc.includes('rainbow_apple'), 'Horror infection must spread by touch and be curable with a Rainbow Apple');
    assert.ok(kSrc.includes('if (mobs.some(m => m.horrorAnimal)) return 0;'), 'Haunted Mode must seed exactly ONE initial horror animal, never a second');
    assert.ok(!kSrc.includes('IT SPAWNS INFECTED IN HAUNTED MODE'), 'Farm animals spawned in Haunted Mode must stay normal until touched by a horror animal');
    assert.ok(kSrc.includes('const HORROR_TOUCH_DIST = 2.3;'), 'Horror animals must infect at visual body-contact range');
    assert.ok(kSrc.includes('ensureChestSlots') && kSrc.includes('cubecraft-chest-dialog') && kSrc.includes('data-chest-slot'), 'Chests must be Minecraft-style 27-square storage with castle loot');
    assert.ok(kSrc.includes('spiderMouthPos') && kSrc.includes("webbed === 'player'") && kSrc.includes('EATEN BY THE HORROR SPIDER MOTHER'), 'Horror Spider must web prey, pull it to her mouth, and eat it');
    assert.ok(kSrc.includes("setW(wx, cy + 8, wz, 33)") && kSrc.includes('hc.z - 2.5'), 'Castle Horror Boss must sit on the bloody skull throne');
    assert.ok(kSrc.includes('placeGateSkull(castle.x - 15') && kSrc.includes('placeGateSkull(castle.x + 15'), 'Every castle entrance must have highlight skulls LEFT and RIGHT of the gate');
    assert.ok(kSrc.includes('ax <= 13 && rz >= -12 && rz <= 10') && kSrc.includes('ax <= 10 && rz >= -11 && rz <= 8'), 'Middle tower (keep + bell chamber) must be MEGA thicker (21-wide bell chamber)');
    assert.ok(kSrc.includes('placeBedPair') && kSrc.includes("id === 27 ? 165 : 27"), 'Beds must be placed and broken as two-block head+foot pairs');
    assert.ok(kSrc.includes('words.includes(q)') && kSrc.includes('name.startsWith(q)'), 'Creative search must rank whole-word name matches (bed) above substrings (bedrock)');
    assert.ok(kSrc.includes("spawnMob: 'skeleton'") && kSrc.includes("m.type === 'skeleton' && active"), 'CubeCraft skeletons must exist (spawn egg + bow-shooter AI)');
    assert.ok(kSrc.includes('placeGateSkull') && kSrc.includes('eyeL') && kSrc.includes('bridge'), 'Gate skulls must have separated realistic eye sockets, nose, and bone bridge');
    pass('CubeCraft anti-shake/anti-flash fixes, see-through glass, Creative stealth, and God-Mode-only natural Krakens/Godzillas verified');
} catch (err) {
    fail('CubeCraft shake/flash/glass/stealth check', err);
}

// 4r. Universal 3D Mode & Make Your Game complex command compiler regression
try {
    // 1) Universal 3D Stage Mode: auto-mount skips native/cubecraft/cinema, defaults OFF, toggles & unprojects accurately
    const { sandbox: uSb, getEl: uGet } = makeBaseSandbox('parking');
    const makePanelMock = (id, hasCanvas = true, hasDom = false) => {
        const p = uGet('panel-' + id);
        const host = makeEl('host-' + id, 'div');
        const origInsert = host.replaceChildren;
        host.insertBefore = (node) => { host.children.unshift(node); node.parentElement = host; return node; };
        const cv = hasCanvas ? makeEl('canvas-' + id, 'canvas') : null;
        const dom = hasDom ? makeEl('grid-' + id, 'div') : null;
        p.querySelector = (sel) => {
            if (sel === '.switch-bezel-center') return host;
            if (sel === 'canvas') return cv;
            if (sel.includes('grid-2048') || sel.includes('board-2048')) return dom;
            return null;
        };
        p.querySelectorAll = (sel) => (sel === 'canvas' && cv ? [cv] : []);
        return { p, host, cv, dom };
    };
    const mkNative = makePanelMock('holeio', true);
    const mkParking = makePanelMock('parking', true);
    const mk2048 = makePanelMock('2048', false, true);
    const mkMega = makePanelMock('mega200', true);
    const mkCubeCraft = makePanelMock('cubecraft', true);
    const mkCinema = makePanelMock('cinema', false, false);
    const byIdOrig = uSb.document.getElementById;
    const createdById = new Map();
    uSb.document.createElement = (tag) => {
        const e = makeEl('', tag);
        let _id = '';
        Object.defineProperty(e, 'id', { get: () => _id, set: (v) => { _id = v; createdById.set(v, e); } });
        const ls = {};
        e.addEventListener = (ev, fn) => { (ls[ev] ||= []).push(fn); };
        e.click = () => (ls.click || []).forEach((fn) => fn({ stopPropagation() {} }));
        return e;
    };
    uSb.document.getElementById = (id) => (createdById.has(id) ? createdById.get(id) : (id.startsWith('btn-3d-') ? null : byIdOrig(id)));
    uSb.document.querySelectorAll = (sel) => (sel === '.game-panel[id^="panel-"]' ? [mkNative.p, mkParking.p, mk2048.p, mkMega.p, mkCubeCraft.p, mkCinema.p] : []);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8'), uSb, { filename: 'arcade-3d-fx.js' });
    uSb.Cube3D.mountToggle('holeio', () => {});
    const mountedCnt = uSb.Cube3D.mountAllUniversal();
    assert.equal(mountedCnt, 0, `Universal paper-tilt must NOT auto-mount anymore (removed per user feedback; got ${mountedCnt})`);
    assert.equal(createdById.has('btn-3d-parking'), false, 'No flat paper-tilt 3D button may be created for Parking Jam');
    assert.equal(createdById.has('btn-3d-2048'), false, 'No flat paper-tilt 3D button may be created for 2048');
    assert.equal(createdById.has('btn-3d-mega200'), false, 'No flat paper-tilt 3D button may be created for Mega 200');
    assert.equal(createdById.has('btn-3d-cubecraft'), false, 'Native WebGL CubeCraft must not get universal CSS 3D toggle');
    assert.equal(createdById.has('btn-3d-cinema'), false, 'CubeTube cinema panel must not get universal 3D toggle');
    assert.equal(uSb.Cube3D.isUniversalEnabled('parking'), false, 'Universal stage stays OFF and unmounted');
    assert.equal(uSb.Cube3D.initGameMode2Page('orbit'), null, 'GM2 must not get a fake paper-tilt stage');
    assert.equal(uSb.Cube3D.initGameMode3Page('vaultlaser'), null, 'GM3 must not get a fake paper-tilt stage');
    // Exact inverse perspective round-trip for Cube3D.getCanvasPoint (perspective 980, rotateX 15deg, scale 0.91, origin 50% 56%)
    const D = 980, rad = (15 * Math.PI) / 180, sc = 0.91, cosA = Math.cos(rad), sinA = Math.sin(rad);
    const cssW = 720, cssH = 480, ox = cssW * 0.5, oy = cssH * 0.56;
    const project = (u, v) => {
        const lx = u - ox, ly = v - oy;
        const w = 1 - (sc * ly * sinA) / D;
        return { x: 100 + ox + (sc * lx) / w, y: 50 + oy + (sc * ly * cosA) / w };
    };
    const pTop = project(ox, 0), pBotL = project(0, cssH), pBotR = project(cssW, cssH);
    const mockTiltedCanvas = {
        width: 720, height: 480, offsetWidth: cssW, offsetHeight: cssH,
        classList: { contains: (c) => c === 'cube-u3d-target' },
        getAttribute: () => '1',
        getBoundingClientRect: () => ({ left: pBotL.x, right: pBotR.x, width: pBotR.x - pBotL.x, top: pTop.y, bottom: pBotL.y, height: pBotL.y - pTop.y })
    };
    for (const [u, v] of [[40, 30], [360, 240], [680, 440], [180, 90], [600, 120]]) {
        const sp = project(u, v);
        const out = uSb.Cube3D.getCanvasPoint(mockTiltedCanvas, { clientX: sp.x, clientY: sp.y });
        assert.ok(Math.hypot(out.x - u, out.y - v) < 0.5, `getCanvasPoint round-trip failed for (${u},${v}) -> (${out.x.toFixed(2)},${out.y.toFixed(2)})`);
    }
    // Verify GM2 & GM3 load arcade-3d-fx.js
    assert.ok(fs.readFileSync(path.join(ROOT, 'game-mode2.html'), 'utf8').includes('arcade-3d-fx.js'), 'game-mode2.html must load arcade-3d-fx.js');
    assert.ok(fs.readFileSync(path.join(ROOT, 'game-mode3.html'), 'utf8').includes('arcade-3d-fx.js'), 'game-mode3.html must load arcade-3d-fx.js');

    // 2) Make Your Game complex command compiler
    const { sandbox: mSb } = makeBaseSandbox('mygame');
    mSb.document.querySelectorAll = () => [];
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-r.js'), 'utf8'), mSb, { filename: 'arcade-extra-games-r.js' });
    const regM = mSb.ExtraArcadeGames.registry.mygame;
    regM.start();
    const cmd = (s) => mSb.__getMyGameState()._testCommand(s);
    assert.equal(cmd('modify the website'), false, 'Strengthened safety wall must reject modifying website');
    assert.equal(cmd('fetch("https://example.com")'), false, 'Strengthened safety wall must reject fetch()');
    assert.equal(cmd('add hero cat'), true);
    const heroColBefore = mSb.__getMyGameState().character.color;
    assert.equal(cmd('add a giant red dragon boss with 20 hp that shoots fireballs and chases me named Bowser'), true);
    let ms = mSb.__getMyGameState();
    assert.equal(ms.character.color, heroColBefore, 'Spawning a red boss must NOT recolor the hero');
    const bowser = ms.worldHazardFull.find(h => h.boss);
    assert.ok(bowser && bowser.hp === 20 && bowser.shoots === 'fireball' && bowser.ai === 'chase' && bowser.label === 'Bowser', `Boss attributes must parse cleanly (got ${JSON.stringify(bowser)})`);
    assert.equal(cmd('no damage'), true);
    assert.equal(mSb.__getMyGameState().invincible, true, '"no damage" must enable invincibility (not turn it off)');
    assert.equal(cmd('add 8 coins in a circle'), true);
    assert.equal(mSb.__getMyGameState().worldCoins, 8);
    assert.equal(cmd('turn all coins into gems'), true);
    assert.ok(mSb.__getMyGameState().worldCoinPositions.every(c => c.kind === 'gem'), 'turn all coins into gems must convert all 8 coins');
    assert.equal(cmd('spawn 2 zombies every 2 seconds'), true);
    assert.equal(cmd('rain stars'), true);
    assert.equal(mSb.__getMyGameState().worldSpawners.length, 2, 'Both spawners must register');
    assert.equal(cmd('repeat 3 times add a star'), true);
    assert.equal(mSb.__getMyGameState().worldStars, 3, 'repeat 3 times must add 3 stars');
    assert.equal(cmd('floor is lava; add a finish flag at top right; add a pet dog that collects coins; theme haunted; storm weather'), true);
    ms = mSb.__getMyGameState();
    assert.equal(ms.floorIsLava, true);
    assert.ok(ms.worldGoal && ms.worldGoal.x > 500, 'Goal flag must be placed at top right');
    assert.ok(ms.worldPets.length === 1 && ms.worldPets[0].behavior === 'collect', 'Collecting pet dog must be added');
    assert.equal(ms.theme, 'haunted');
    assert.equal(ms.weather, 'storm');
    assert.equal(cmd('undo'), true);
    assert.equal(mSb.__getMyGameState().theme, 'blank', 'Single undo must revert the entire multi-clause prompt');
    assert.equal(cmd('redo'), true);
    assert.equal(mSb.__getMyGameState().theme, 'haunted', 'Redo must restore the reverted multi-clause prompt');
    assert.equal(cmd('when I touch a coin give 150 points'), true);
    assert.equal(cmd('if score reaches 100 then win'), true);
    assert.equal(mSb.__getMyGameState().worldRules.length, 2, 'Both if/when rules must compile');
    assert.equal(cmd('add a coin'), true);
    assert.equal(cmd('play'), true);
    ms = mSb.__getMyGameState();
    ms._testClearHazards();
    const coin0 = ms.playCoins.find(c => c.kind === 'coin');
    ms._testTeleport(coin0.x, coin0.y);
    for (let s = 0; s < 30; s++) ms._testStep(1 / 60); // step past the rule's 0.35s pickup cooldown
    ms = mSb.__getMyGameState();
    assert.ok(ms.score >= 150, `Rule must grant +150 points on coin pickup (got ${ms.score})`);
    assert.equal(ms.phase, 'gameover', 'Score rule >= 100 must trigger win');
    assert.equal(ms.won, true);
    regM.stop();

    pass('No fake paper-tilt Universal 3D anywhere (real bespoke 3D modes unchanged, exact CSS 3D inverse still available internally) & Make Your Game complex command compiler (rules, spawners, repeat, formations, per-entity boss, undo/redo, safety wall) verified');
} catch (err) {
    fail('Universal 3D Mode & Make Your Game complex command test', err);
}

// 4p. CubeTube 90 episodes (Ep 1-10 originals, Ep 11-30 five-minute cartoons, Ep 31-90 short real cube movies with voices)
try {
    const ctHtml = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    const ctMatch = ctHtml.match(/const CUBETUBE_CACHE_V = '([^']+)';\s*const CUBETUBE_EPISODES = (\[[\s\S]*?\n        \]);/);
    assert.ok(ctMatch, 'CUBETUBE_EPISODES array not found in games.html');
    assert.equal(ctMatch[1], 'fun2d30', 'CUBETUBE_CACHE_V must stay fun2d30 (the movies have new file names, so old videos stay cached)');
    const ctEps = vm.runInNewContext('(' + ctMatch[2] + ')', { CUBETUBE_CACHE_V: ctMatch[1] });
    assert.equal(ctEps.length, 90, `CubeTube library must have 90 episodes (got ${ctEps.length})`);
    const ctTriviaMatch = ctHtml.match(/const CUBETUBE_TRIVIA = (\{[\s\S]*?\n        \});/);
    assert.ok(ctTriviaMatch, 'CUBETUBE_TRIVIA not found in games.html');
    const ctTrivia = vm.runInNewContext('(' + ctTriviaMatch[1] + ')', {});
    const ctTitles = new Set();
    const ctDurSec = (s) => { const p = String(s).split(':').map(Number); return p.length === 2 ? p[0] * 60 + p[1] : 0; };
    // real length of an MP4: timescale and duration from the mvhd box
    const ctMp4Sec = (buf) => { const i = buf.indexOf('mvhd', 0, 'latin1'); if (i < 0) return 0; const v1 = buf[i + 4] === 1; const ts = buf.readUInt32BE(i + (v1 ? 24 : 16)); const d = v1 ? Number(buf.readBigUInt64BE(i + 28)) : buf.readUInt32BE(i + 20); return d / ts; };
    const ctVttSec = (s) => s.split(':').reduce((a, b) => a * 60 + Number(b), 0);
    for (let i = 0; i < ctEps.length; i++) {
        const ep = ctEps[i];
        const isMovie = ep.num >= 31;
        assert.equal(ep.num, i + 1, `Episode index ${i} must have num ${i + 1}`);
        assert.equal(ep.id, `ep${ep.num}`, `Episode ${ep.num} must have id ep${ep.num}`);
        assert.ok(ep.title && ep.genre && ep.shortDesc && ep.fullDesc && ep.cast.length >= 3 && ep.scenes.length >= 5, `Episode ${ep.num} metadata incomplete`);
        ctTitles.add(ep.title);
        const srcBase = ep.src.split('?')[0], posterBase = ep.poster.split('?')[0], vttBase = ep.vtt.split('?')[0];
        assert.ok(ep.src.includes(`v=${ctMatch[1]}`) && ep.poster.includes(`v=${ctMatch[1]}`) && ep.vtt.includes(`v=${ctMatch[1]}`), `Episode ${ep.num} assets must use cache buster ${ctMatch[1]}`);
        for (const [label, rel, minBytes] of [['video', srcBase, isMovie ? 1000000 : ep.num >= 11 ? 2000000 : 100000], ['poster', posterBase, 5000], ['captions', vttBase, 500]]) {
            const fp = path.join(ROOT, rel);
            assert.ok(fs.existsSync(fp) && fs.statSync(fp).size >= minBytes, `Episode ${ep.num} ${label} missing or too small: ${rel}`);
        }
        const vttText = fs.readFileSync(path.join(ROOT, vttBase), 'utf8');
        assert.ok(vttText.startsWith('WEBVTT') && /-->/.test(vttText), `Episode ${ep.num} VTT captions must be valid WEBVTT`);
        if (ep.num >= 11) {
            const mp4 = fs.readFileSync(path.join(ROOT, srcBase));
            assert.ok(mp4.subarray(0, 16).toString('latin1').includes('ftyp'), `Episode ${ep.num} video must be a real playable MP4 (ftyp header)`);
            if (!isMovie) {
                assert.ok(ctDurSec(ep.duration) >= 300, `Episode ${ep.num} must be 5:00+ (got ${ep.duration})`);
            } else {
                assert.ok(mp4.length <= (ep.num >= 41 ? 6000000 : 14000000), `Movie ${ep.num} must stay small (got ${mp4.length} bytes)`);
                const moov = mp4.indexOf('moov', 0, 'latin1');
                assert.ok(moov > 0 && moov < mp4.indexOf('mdat', 0, 'latin1'), `Movie ${ep.num} must start fast (moov before mdat)`);
                const sec = ctMp4Sec(mp4);
                assert.ok(sec >= 30 && sec <= 80 && Math.abs(sec - ctDurSec(ep.duration)) <= 1.1, `Movie ${ep.num} length ${sec} must match ${ep.duration}`);
                assert.equal(ep.scenes[0].slice(0, 4), '0:00', `Movie ${ep.num} must start with a scene at 0:00`);
                const st = ep.scenes.map((s) => ctDurSec(s.split(' ')[0]));
                assert.ok(st.every((t, k) => t < sec && (k === 0 || t > st[k - 1])), `Movie ${ep.num} scene times must go up and stay inside the movie`);
                const cues = [...vttText.matchAll(/([\d:.]+) --> ([\d:.]+)/g)].map((m) => [ctVttSec(m[1]), ctVttSec(m[2])]);
                assert.ok(cues.length >= 8 && cues.every((c, k) => c[1] > c[0] && c[1] <= sec + 0.5 && (k === 0 || c[0] >= cues[k - 1][1])), `Movie ${ep.num} captions must be in order and inside the movie`);
                assert.ok(new Set([...vttText.matchAll(/^([A-Z][\w ]*): /gm)].map((m) => m[1])).size >= 2, `Movie ${ep.num} must have two voices`);
            }
        }
        const tr = ctTrivia[ep.id];
        assert.ok(tr && tr.q && (ep.num <= 10 ? tr.opts.length >= 3 : tr.opts.length === 4) && new Set(tr.opts).size === tr.opts.length && tr.opts[tr.ans] && tr.winMsg, `CubeTube trivia must include a full question for ${ep.id}`);
    }
    assert.equal(ctTitles.size, 90, 'All CubeTube episode titles must be unique');
    assert.ok(!ctHtml.includes(`id: 'ep${90 + 1}'`), 'games.html must not reference an episode without files');
    for (const oldFile of ['cube-ep11-museum-heist.mp4', 'cube-ep30-time-capsule.mp4', 'cube-ep41-desert-crossing.mp4', 'cube-ep60-rainbow-falls.mp4']) {
        assert.ok(!fs.existsSync(path.join(ROOT, oldFile)), `Deleted boring episode file must be gone: ${oldFile}`);
    }
    assert.ok(ctHtml.includes('90 EPS • EP11-30: 5-MIN COMEDY CARTOONS! • EP31-90: REAL CUBE MOVIES!') && ctHtml.includes('WATCHED 0/90') && ctHtml.includes('EP 1 / 90') && ctHtml.includes('(90 Fun Videos'), 'games.html CubeTube UI copy must show 90 episodes');
    assert.ok(ctHtml.includes('cube-ep11-prank-war.mp4?v=${CUBETUBE_CACHE_V}') && ctHtml.includes('cube-ep20-alien-cookoff.mp4?v=${CUBETUBE_CACHE_V}') && ctHtml.includes('cube-ep30-comedy-awards.mp4?v=${CUBETUBE_CACHE_V}') && ctHtml.includes('cube-real1-speed-solve.mp4?v=${CUBETUBE_CACHE_V}') && ctHtml.includes('cube-fun11-drop-test.mp4?v=${CUBETUBE_CACHE_V}'), 'games.html must wire the comedy episodes and the real cube movies');
    pass('CubeTube 90 episodes (Ep 1-10 originals, Ep 11-30 five-minute cartoons, Ep 31-90 real cube movies: MP4 length, fast start, captions with two voices, scenes and trivia) verified');
} catch (err) {
    fail('CubeTube 90 episodes verification', err);
}

// 4q. Visual Realism Polish for every game canvas & card
try {
    const realismPath = path.join(ROOT, 'arcade-realism-fx.js');
    assert.ok(fs.existsSync(realismPath), 'arcade-realism-fx.js must exist');
    const realismSrc = fs.readFileSync(realismPath, 'utf8');
    for (const needle of ['contrast(1.085)', 'saturate(1.16)', 'box-shadow: 0 14px 34px', '.game-panel canvas', '#gm2-canvas', '#gm3-canvas', 'games-picker-item', 'game-tab-btn', '.gm2-shelf-card', '.gm3-shelf-card', 'prefers-reduced-motion', 'CubeRealism']) {
        assert.ok(realismSrc.includes(needle), `arcade-realism-fx.js must contain ${needle}`);
    }
    for (const page of ['games.html', 'game-mode2.html', 'game-mode3.html', 'rocket-vault.html']) {
        assert.ok(fs.readFileSync(path.join(ROOT, page), 'utf8').includes('arcade-realism-fx.js?v=4'), `${page} must load arcade-realism-fx.js?v=4`);
    }
    assert.ok(realismSrc.includes('#panel-cubecraft canvas') && realismSrc.includes('filter: none !important'), 'arcade-realism-fx.js must exempt CubeCraft WebGL2/HUD canvases from CSS filter to prevent Windows laptop blinking');
    const swRealism = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.ok(swRealism.includes("'./arcade-realism-fx.js'") && /cube4fun-app-v(2[1-9]\d|[3-9]\d\d)'/.test(swRealism), 'sw.js must precache arcade-realism-fx.js in version 210 or newer');
    const injectedStyles = [];
    const rootClasses = [];
    const rDoc = {
        readyState: 'complete',
        documentElement: { classList: { add: (c) => rootClasses.push(c) } },
        head: { appendChild: (n) => injectedStyles.push(n) },
        getElementById: () => null,
        createElement: () => ({ id: '', textContent: '' }),
        addEventListener() {}
    };
    const rSandbox = { document: rDoc, window: {} };
    vm.runInNewContext(realismSrc, rSandbox, { filename: 'arcade-realism-fx.js' });
    assert.equal(rSandbox.window.CubeRealism.version, 3, 'CubeRealism exposes version 3');
    assert.ok(rootClasses.includes('cube-realism-on'), 'Realism layer marks html.cube-realism-on');
    assert.ok(injectedStyles.length === 1 && injectedStyles[0].id === 'cube-realism-fx-style' && injectedStyles[0].textContent.includes('saturate(1.16)'), 'Realism layer injects the filmic tone stylesheet');
    pass('Visual Realism Polish v3 (photo-tone, hover card lift, reduced-motion guard, CubeCraft anti-blink exemption, wired across GM1/GM2/GM3/Vault & sw.js v135) verified');
} catch (err) {
    fail('Visual Realism Polish verification', err);
}

// 4r. Suika Cube Merge — 12x12x12 max tier, side Shake/Delete (3 free uses each, then 300 coins)
try {
    const suikaHtml = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    assert.ok(suikaHtml.includes('id="btn-suika-shake"') && suikaHtml.includes('onclick="shakeSuika()"'), 'Suika side Shake button must exist in games.html');
    assert.ok(suikaHtml.includes('id="btn-suika-delete"') && suikaHtml.includes('onclick="toggleDeleteSuika()"'), 'Suika side Delete button must exist in games.html');
    assert.ok(suikaHtml.includes('suika-side-rail') && suikaHtml.includes('12x12x12'), 'Suika side rail + 12x12x12 max copy must be in games.html');
    assert.ok(suikaHtml.includes('arcade-extra-games-d.js?v=28'), 'games.html must load arcade-extra-games-d.js?v=28');

    const packDSuika = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-d.js'), 'utf8');
    const { sandbox: skSb, getEl: skGet } = makeBaseSandbox('suika');
    const skCanvas = skGet('canvas-suika'); skCanvas.width = 480; skCanvas.height = 560;
    const skLis = {};
    skCanvas.addEventListener = (ev, fn) => { (skLis[ev] ||= []).push(fn); };
    let skNow = 1000, skRafCb = null;
    skSb.performance = { now: () => skNow };
    skSb.requestAnimationFrame = (cb) => { skRafCb = cb; return 1; };
    skSb.cancelAnimationFrame = () => { skRafCb = null; };
    skSb.localStorage.setItem('cube_arcade_coins', '1000');
    vm.runInContext(packDSuika, skSb, { filename: 'arcade-extra-games-d.js' });
    const skApi = skSb.ExtraArcadeGames.registry.suika;
    assert.ok(skApi && typeof skApi.shake === 'function' && typeof skApi.toggleDelete === 'function', 'Suika api must expose shake + toggleDelete');
    const skLabels = skApi._testState().tierLabels;
    assert.equal(skLabels.length, 12, `Suika must have exactly 12 tiers (got ${skLabels.length})`);
    assert.equal(skLabels[0], '1x1');
    assert.equal(skLabels[10], '11x11');
    assert.equal(skLabels[11], '12x12x12', 'Suika max tier must be 12x12x12');

    const skCoins = () => skSb.localStorage.getItem('cube_arcade_coins');
    const skEmit = (ev, pt) => (skLis[ev] || []).forEach((fn) => fn({ ...pt, preventDefault() {} }));
    skApi.start();
    assert.equal(skApi._testState().shakeUses, 0);
    assert.equal(skGet('suika-shake-cost').textContent, 'FREE • 3 left', 'Shake must start with 3 free uses');
    assert.equal(skGet('suika-delete-cost').textContent, 'FREE • 3 left', 'Delete must start with 3 free uses');
    // Shake with an empty jar: no charge, no use consumed
    assert.equal(skApi.shake(), false, 'Shake on empty jar must refuse');
    assert.equal(skApi._testState().shakeUses, 0);
    assert.equal(skCoins(), '1000');
    // Drop 3 cubes, then burn the 3 free shakes (velocities must change, coins untouched)
    skApi._testDropAt(200); skApi._testDropAt(240); skApi._testDropAt(280);
    assert.equal(skApi._testState().balls.length, 3);
    for (let i = 1; i <= 3; i++) {
        const before = JSON.stringify(skApi._testState().balls.map((b) => [b.vx, b.vy]));
        assert.equal(skApi.shake(), true, `Free shake #${i} must succeed`);
        const st = skApi._testState();
        assert.equal(st.shakeUses, i, `Shake counter must be ${i} after free shake #${i}`);
        assert.notEqual(JSON.stringify(st.balls.map((b) => [b.vx, b.vy])), before, `Shake #${i} must jostle cube velocities`);
        assert.equal(skCoins(), '1000', `Free shake #${i} must not spend coins`);
    }
    assert.equal(skGet('suika-shake-cost').textContent, '300 💰', 'Shake button must show 300 coins after free uses');
    // 4th shake costs 300 coins
    assert.equal(skApi.shake(), true, 'Paid shake must succeed with enough coins');
    assert.equal(skCoins(), '700', 'Paid shake must spend exactly 300 coins');
    // Insufficient coins: shake refuses, nothing charged, velocities untouched
    skSb.localStorage.setItem('cube_arcade_coins', '299');
    const skVelBefore = JSON.stringify(skApi._testState().balls.map((b) => [b.vx, b.vy]));
    assert.equal(skApi.shake(), false, 'Shake must refuse when coins < 300 after free uses');
    assert.equal(skCoins(), '299');
    assert.equal(JSON.stringify(skApi._testState().balls.map((b) => [b.vx, b.vy])), skVelBefore);
    skSb.localStorage.setItem('cube_arcade_coins', '1000');
    // Delete: arm, miss tap (no charge, stays armed), hit tap deletes the tapped cube FREE
    assert.equal(skApi.toggleDelete(), true, 'Delete must arm');
    assert.equal(skApi._testState().deleteArmed, true);
    assert.equal(skGet('suika-delete-label').textContent, 'Cancel');
    const skCount0 = skApi._testState().balls.length;
    skEmit('pointerdown', { x: 70, y: 520 });
    assert.equal(skApi._testState().deleteArmed, true, 'Tapping empty jar must keep delete armed');
    assert.equal(skApi._testState().balls.length, skCount0, 'Miss tap must not delete or drop');
    assert.equal(skApi._testState().deleteUses, 0, 'Miss tap must not consume a free delete');
    const skFirst = skApi._testState().balls[0];
    skEmit('pointerdown', { x: skFirst.x, y: skFirst.y });
    assert.equal(skApi._testState().balls.length, skCount0 - 1, 'Tapping a cube in delete mode must delete exactly that cube');
    assert.equal(skApi._testState().deleteUses, 1);
    assert.equal(skApi._testState().deleteArmed, false, 'Delete must disarm after a successful deletion');
    assert.equal(skCoins(), '1000', 'Free delete must not spend coins');
    // Cancel via the button again: no charge
    assert.equal(skApi.toggleDelete(), true);
    assert.equal(skApi.toggleDelete(), false, 'Toggling Delete while armed must cancel');
    assert.equal(skApi._testState().deleteUses, 1);
    // Burn remaining free deletes, then verify paid delete + unaffordable arm refusal
    skApi._testDropAt(160); skApi._testDropAt(320);
    for (let i = 0; i < 2; i++) {
        assert.equal(skApi.toggleDelete(), true);
        const b = skApi._testState().balls[0];
        skEmit('pointerdown', { x: b.x, y: b.y });
    }
    assert.equal(skApi._testState().deleteUses, 3, 'All 3 free deletes must be consumed');
    assert.equal(skGet('suika-delete-cost').textContent, '300 💰', 'Delete button must show 300 coins after free uses');
    assert.ok(skApi._testState().balls.length >= 1, 'Need a cube left for the paid delete');
    assert.equal(skApi.toggleDelete(), true);
    const skPaidTarget = skApi._testState().balls[0];
    skEmit('pointerdown', { x: skPaidTarget.x, y: skPaidTarget.y });
    assert.equal(skCoins(), '700', 'Paid delete must spend exactly 300 coins');
    assert.equal(skApi._testState().deleteUses, 4);
    skSb.localStorage.setItem('cube_arcade_coins', '100');
    assert.equal(skApi.toggleDelete(), false, 'Delete must refuse to arm when coins < 300 after free uses');
    assert.equal(skApi._testState().deleteArmed, false);
    // Merge two 11x11 cubes into the 12x12x12 max tier
    skApi._testPlaceBall(10, 200, 320);
    skApi._testPlaceBall(10, 260, 320);
    for (let f = 0; f < 25 && skRafCb; f++) {
        skNow += 16;
        const cb = skRafCb; skRafCb = null;
        cb(skNow);
    }
    const skAfterMerge = skApi._testState();
    assert.ok(skAfterMerge.merges >= 1, 'Overlapping 11x11 cubes must merge');
    assert.ok(skAfterMerge.balls.some((b) => b.tier === 11), 'Merged cube must be the max 12x12x12 tier (index 11)');
    assert.ok(skAfterMerge.score > 0, 'Merging to 12x12x12 must score');
    // Switching to another game (stop + renderIdle) and returning (start) MUST NOT restore already-used free Shake/Delete turns!
    skApi.stop();
    skApi.renderIdle();
    skApi.start();
    const skReturned = skApi._testState();
    assert.ok(skReturned.shakeUses >= 3, `Returning after switching games must NOT reset shakeUses (got ${skReturned.shakeUses})`);
    assert.ok(skReturned.deleteUses >= 3, `Returning after switching games must NOT reset deleteUses (got ${skReturned.deleteUses})`);
    assert.equal(skReturned.balls.length, 0);
    assert.equal(skGet('suika-shake-cost').textContent, '300 💰', 'Shake must remain 300 coins after switching games');
    assert.equal(skGet('suika-delete-cost').textContent, '300 💰', 'Delete must remain 300 coins after switching games');
    assert.equal(skSb.localStorage.getItem('cube_suika_shake_uses'), String(skReturned.shakeUses), 'shakeUses must persist in localStorage');
    assert.equal(skSb.localStorage.getItem('cube_suika_delete_uses'), String(skReturned.deleteUses), 'deleteUses must persist in localStorage');
    pass('Suika Cube Merge (12 tiers to 12x12x12 max, side Shake/Delete buttons, 3 free uses persisted across game switches/restarts then 300 coins) verified');
} catch (err) {
    fail('Suika Cube Merge 12x12x12 + Shake/Delete verification', err);
}

// 4t. Universal upgrades for EVERY game (Hint Sense / Time Bank Rush / XP Scholar / Chroma Skin + panel tray) & boring bar-game deletions (Tower Stacker, Squid Tug of War)
try {
    const upHtml = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    for (const key of ['hintSense', 'timeBank', 'xpBoost', 'chromaSkin']) {
        assert.ok(upHtml.includes(`${key}: {`), `UPGRADE_CONFIG must define universal upgrade ${key}`);
        assert.ok(upHtml.includes(`${key}: 0`), `upgrade defaults must include ${key}: 0`);
    }
    assert.ok(upHtml.includes('hintSense: 0, timeBank: 0, xpBoost: 0, chromaSkin: 0'), 'universal upgrade defaults must be present');
    assert.ok(upHtml.includes('installUniversalUpgradeTrays') && upHtml.includes('ensureUniversalUpgradeTray'), 'universal upgrade tray installer must exist');
    assert.ok(upHtml.includes('tray-skin-btn') && !upHtml.includes('tray-hint-btn') && !upHtml.includes('tray-rush-btn') && !upHtml.includes('tray-shop-btn'), 'every game panel tray must keep ONLY the Skin button (no Hint, Rush, or Upgrades buttons)');
    assert.ok(upHtml.includes("#panel-cubecraft > .upgrade-tray { display: none !important; }") && upHtml.includes("resolvedGameId === 'cubecraft' || panel.id === 'panel-cubecraft'"), 'games.html must omit the top generic Skin tray ONLY for CubeCraft while keeping CubeCraft Skins button (#btn-cc-skins)');
    // Behavioral: ensureUniversalUpgradeTray skips CubeCraft (removing any stale tray) while still injecting the Skin button for every other game
    {
        const mTray = upHtml.match(/function ensureUniversalUpgradeTray\b[\s\S]*?\n        \}\n/);
        assert.ok(mTray, 'must extract ensureUniversalUpgradeTray from games.html');
        const makeMockPanel = (id, withStaleTray = false) => {
            const kids = [];
            const header = { className: 'game-header-bar', nextSibling: null };
            header.parentNode = null;
            const panel = {
                id,
                classList: { contains: () => true },
                firstChild: header,
                children: kids,
                querySelector(sel) {
                    if (sel === ':scope > .upgrade-tray') return kids.find(k => k.className === 'upgrade-tray') || null;
                    if (sel === ':scope > .game-header-bar') return header;
                    return null;
                },
                insertBefore(node) {
                    node.parentNode = panel;
                    kids.push(node);
                    return node;
                }
            };
            header.parentNode = panel;
            if (withStaleTray) {
                const stale = { className: 'upgrade-tray', dataset: { game: id.replace('panel-', '') }, remove() { const i = kids.indexOf(stale); if (i >= 0) kids.splice(i, 1); } };
                kids.push(stale);
            }
            return panel;
        };
        const traySb = {
            CUBE_SKINS: { default: { icon: '🧊', name: 'Classic' } },
            getArcadeUpgrades: () => ({ cubeSkin: 'default', unlockedCubeSkins: ['default'] }),
            saveArcadeUpgrades: () => {},
            playSfx: () => {},
            showToast: () => {},
            document: {
                createElement: (tag) => ({
                    tagName: tag.toUpperCase(),
                    className: '',
                    dataset: {},
                    children: [],
                    setAttribute() {},
                    addEventListener() {},
                    appendChild(c) { this.children.push(c); return c; },
                    remove() {}
                })
            }
        };
        vm.runInNewContext(mTray[0], traySb, { filename: 'games-tray.js' });
        const ccPanel = makeMockPanel('panel-cubecraft', true);
        traySb.ensureUniversalUpgradeTray(ccPanel, 'cubecraft');
        assert.equal(ccPanel.children.length, 0, 'CubeCraft must NOT render the generic top Skin tray button');
        const runnerPanel = makeMockPanel('panel-runner', false);
        traySb.ensureUniversalUpgradeTray(runnerPanel, 'runner');
        assert.equal(runnerPanel.children.length, 1, 'Other games (like Cube Runner) must still get the generic top Skin tray button');
        assert.equal(runnerPanel.children[0].children[0].className, 'upgrade-tray-btn tray-skin-btn', 'Other game panels must keep the tray-skin-btn button');
    }
    assert.ok(upHtml.includes('cube_rush_until'), 'Rush Time must persist via cube_rush_until');
    assert.ok(upHtml.includes('getEffectiveUpgrades().xpBoost'), 'XP Scholar boost must read effective upgrades');
    // Deleted boring press-the-bar-or-lose games: Tower Stacker (sliding bar) + Squid Tug of War (mash-or-drain)
    for (const gone of ["switchGame('stacker')", "switchGame('tugwar')", 'id="panel-stacker"', 'id="panel-tugwar"', 'initStackerGrid', 'startTugwarGame', 'togglePauseStacker']) {
        assert.ok(!upHtml.includes(gone), `games.html must not reference deleted bar game artifact: ${gone}`);
    }
    const packCSrcNow = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-c.js'), 'utf8');
    assert.ok(!packCSrcNow.includes('initTugwarGame'), 'Pack C must not contain the deleted Tug of War engine');
    assert.ok(upHtml.includes('arcade-extra-games-c.js?v=22') && upHtml.includes('arcade-extra-games-a.js?v=36'), 'cache-busters must be bumped for Pack A/C changes');

    // Behavioral: Rush doubles coin rewards; XP Scholar multiplies XP (extracted real functions)
    {
        const grab = (name) => {
            const m = upHtml.match(new RegExp(`function ${name}\\b[\\s\\S]*?\\n        \\}\\n`));
            assert.ok(m, `must extract ${name} from games.html`);
            return m[0];
        };
        const { sandbox: uSb } = makeBaseSandbox('suika');
        const uState = { coins: 0, xpToasts: [], coinToasts: [], xpStored: [] };
        uSb.performance = { now: () => 1000 };
        uSb.lastCoinChimeAt = 0;
        uSb.currentActiveGameId = 'suika';
        uSb.getEffectiveUpgrades = () => ({ multiplier: 0, lucky: 0, xpBoost: 0 });
        uSb.getArcadeCoins = () => uState.coins;
        uSb.setArcadeCoins = (v) => { uState.coins = v; };
        uSb.recordArcadeCoinLedger = () => {};
        uSb.playSfx = () => {};
        uSb.showFloatingCoinToast = (amt, label) => uState.coinToasts.push([amt, label]);
        uSb.addArcadeXP = (n) => uState.xpToasts.push(n);
        vm.runInContext(grab('addArcadeCoins'), uSb, { filename: 'addArcadeCoins.js' });
        uSb.addArcadeCoins(100, 'Test reward', {});
        assert.equal(uState.coins, 100, 'Base coin reward must pay 100 without Rush');
        uSb.localStorage.setItem('cube_rush_until', String(Date.now() + 60000));
        uSb.addArcadeCoins(100, 'Test reward', {});
        assert.equal(uState.coins, 300, 'Rush Time must double coin rewards (100 -> +200)');
        assert.ok(uState.coinToasts.some(([, l]) => String(l).includes('RUSH 2X')), 'Rush toast must announce 2X');

        const { sandbox: xSb2 } = makeBaseSandbox('suika');
        let xBoost = 4;
        xSb2.getEffectiveUpgrades = () => ({ xpBoost: xBoost });
        xSb2.getArcadeXP = () => parseInt(xSb2.localStorage.getItem('cube_arcade_xp') || '0', 10) || 0;
        xSb2.getArcadeRank = () => ({ rank: 1, title: 'Test' });
        xSb2.updateXPDisplays = () => {};
        xSb2.playSfx = () => {};
        xSb2.triggerConfetti = () => {};
        xSb2.showToast = () => {};
        vm.runInContext(grab('addArcadeXP'), xSb2, { filename: 'addArcadeXP.js' });
        xSb2.addArcadeXP(100);
        assert.equal(xSb2.localStorage.getItem('cube_arcade_xp'), '200', 'XP Scholar Lv4 must double XP (+100% of 25%/level)');
        xBoost = 0;
        xSb2.addArcadeXP(100);
        assert.equal(xSb2.localStorage.getItem('cube_arcade_xp'), '300', 'Without XP Scholar, XP must be +100');
    }

    // Behavioral: Owned & equipped Cube Skin (e.g. lava, gold, rainbow) works EVERYWHERE immediately (even at chromaSkin: 0!),
    // while non-player custom stickers (e.g. Suika tiers) stay intact unless useSkin: true is explicitly requested.
    {
        const fxSrcSkin = fs.readFileSync(path.join(ROOT, 'arcade-3d-fx.js'), 'utf8');
        const packASrc = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-a.js'), 'utf8');
        assert.ok(packASrc.includes('CHROMA_PALETTES') && packASrc.includes('getChromaSkin'), 'Pack A must define Chroma Skin palettes');
        const { sandbox: aSb } = makeBaseSandbox('circle');
        vm.runInContext(fxSrcSkin, aSb, { filename: 'arcade-3d-fx.js' });
        vm.runInContext(packASrc, aSb, { filename: 'arcade-extra-games-a.js' });
        assert.ok(aSb.CubeSkin && typeof aSb.CubeSkin.getPalette === 'function' && typeof aSb.CubeSkin.drawCube2D === 'function', 'CubeSkin global engine must be published by arcade-3d-fx.js');
        const drawCubie = aSb.ExtraArcadeGames.helpers.drawMiniCubie;
        assert.equal(typeof drawCubie, 'function');
        const rec = { fills: [], strokes: [], shadow: 0 };
        const recCtx = new Proxy({}, {
            get(t, p) {
                if (p === 'fillStyle') return rec._f || '';
                if (p === 'strokeStyle') return rec._s || '';
                if (p === 'shadowBlur') return rec.shadow;
                if (p === 'shadowColor') return rec._sc || '';
                return () => {};
            },
            set(t, p, v) {
                if (p === 'fillStyle') { rec._f = v; rec.fills.push(v); }
                if (p === 'strokeStyle') { rec._s = v; rec.strokes.push(v); }
                if (p === 'shadowBlur') rec.shadow = v;
                if (p === 'shadowColor') rec._sc = v;
                return true;
            }
        });
        // 1. Equipped lava skin with chromaSkin: 0 MUST immediately render Molten Magma in drawMiniCubie & Cube3D.drawRubikCube3D!
        aSb.getArcadeUpgrades = () => ({ cubeSkin: 'lava', chromaSkin: 0, unlockedCubeSkins: ['default', 'lava'] });
        aSb.getEffectiveUpgrades = () => ({ chromaSkin: 0, cubeSkin: 'lava' });
        const lavaPal = aSb.CubeSkin.getPalette();
        assert.equal(lavaPal.id, 'lava', 'CubeSkin must read equipped lava skin');
        assert.equal(lavaPal.isCustom, true, 'lava skin must be marked custom');
        assert.ok(lavaPal.stickers4.includes('#ea580c') && lavaPal.stickers9.includes('#f97316'), 'lava palette must include molten magma colors');

        rec.fills = []; rec.strokes = [];
        drawCubie(recCtx, 50, 50, 40, {});
        assert.ok(rec.fills.includes('#ea580c') && rec.fills.includes('#f97316'), 'Equipped lava skin must apply in extra games even with chromaSkin: 0');
        assert.ok(rec.strokes.includes('#f97316'), 'Equipped lava skin must apply glowing lava border');

        // 2. Player calls passing useSkin: true MUST override hardcoded player stickers with equipped lava skin!
        rec.fills = [];
        drawCubie(recCtx, 50, 50, 40, { useSkin: true, body: '#0284c7', stickers: ['#38bdf8', '#fde047', '#ffffff', '#22c55e'] });
        assert.ok(rec.fills.includes('#ea580c') && !rec.fills.includes('#38bdf8'), 'Player calls with useSkin: true must display equipped lava skin');

        // 3. Non-player / gameplay-coded custom stickers (e.g. Suika tiers, enemies) WITHOUT useSkin: true stay untouched!
        rec.fills = [];
        drawCubie(recCtx, 50, 50, 40, { stickers: ['#123456', '#654321', '#abcdef', '#fedcba'] });
        assert.ok(rec.fills.includes('#123456') && !rec.fills.includes('#ea580c'), 'Custom tier/enemy stickers without useSkin: true must stay intact');

        // 4. All 10 shop skins resolve cleanly in CubeSkin (including rainbow dynamic hex!)
        for (const skId of ['default', 'gold', 'rainbow', 'matrix', 'void', 'emerald', 'galaxy', 'diamond', 'lava', 'omega']) {
            const p = aSb.CubeSkin.getPalette(skId);
            assert.equal(p.id, skId, `CubeSkin.getPalette('${skId}') must return matching id`);
            assert.equal(p.stickers4.length, 4, `CubeSkin '${skId}' must have 4-cell stickers`);
            assert.equal(p.stickers9.length, 9, `CubeSkin '${skId}' must have 9-cell stickers`);
            assert.ok(p.stickers9.every((c) => /^#[0-9a-f]{6}$/i.test(c)), `CubeSkin '${skId}' stickers9 must be crisp #rrggbb hex for WebGL2 GPU shading`);
        }

        // 5. Cube3D.drawRubikCube3D applies equipped lava skin automatically for 3D player cubes and respects custom enemy colors!
        const cam = aSb.Cube3D.makeTiltedCam(640, 480);
        rec.fills = [];
        aSb.Cube3D.drawRubikCube3D(recCtx, cam, 320, 240, 0, 32);
        assert.ok(rec.fills.includes('#f97316') && rec.fills.includes('#dc2626'), 'Cube3D.drawRubikCube3D must automatically apply equipped lava skin');
        rec.fills = [];
        aSb.Cube3D.drawRubikCube3D(recCtx, cam, 320, 240, 0, 32, { useSkin: true, topColors: ['#112233'], frontColors: ['#112233'] });
        assert.ok(rec.fills.includes('#f97316') && !rec.fills.includes('#112233'), 'Cube3D.drawRubikCube3D with useSkin: true must override fallback stickers with equipped lava skin');
        rec.fills = [];
        aSb.Cube3D.drawRubikCube3D(recCtx, cam, 320, 240, 0, 32, { topColors: ['#112233'], frontColors: ['#112233'] });
        assert.ok(rec.fills.includes('#112233') && !rec.fills.includes('#f97316'), 'Cube3D.drawRubikCube3D with enemy/custom topColors (without useSkin) must keep custom colors');

        // 6. Default skin without chromaSkin keeps standard default cubie colors
        aSb.getArcadeUpgrades = () => ({ cubeSkin: 'default', chromaSkin: 0 });
        aSb.getEffectiveUpgrades = () => ({ chromaSkin: 0, cubeSkin: 'default' });
        rec.fills = [];
        drawCubie(recCtx, 50, 50, 40, {});
        assert.ok(rec.fills.includes('#ef4444') && !rec.fills.includes('#ea580c'), 'Default skin must render classic Rubik colors');

        // 7. Cross-arcade wiring check: built-in games, extra packs, Mega 200, GM2 & GM3 all integrate CubeSkin
        assert.ok(upHtml.includes('window.CubeSkin.getPalette') && upHtml.includes('window.CubeSkin.drawCube2D'), 'games.html built-in games must use CubeSkin');
        for (const packFile of [
            'arcade-extra-games-a.js', 'arcade-extra-games-b.js', 'arcade-extra-games-c.js',
            'arcade-extra-games-d.js', 'arcade-extra-games-e.js', 'arcade-extra-games-f.js',
            'arcade-extra-games-g.js', 'arcade-extra-games-i.js', 'arcade-extra-games-l.js',
            'arcade-extra-games-m.js', 'arcade-extra-games-n.js', 'arcade-extra-games-o.js',
            'arcade-extra-games-s.js', 'arcade-extra-games-t.js',
            'arcade-mega-200-engines-a.js', 'arcade-mega-200-art.js', 'arcade-mega-200-engines-b.js',
            'game-mode2-engine.js', 'game-mode3-engine.js'
        ]) {
            const src = fs.readFileSync(path.join(ROOT, packFile), 'utf8');
            const by3D = src.includes('Block3D') && src.includes('me: true') && fs.readFileSync(path.join(ROOT, 'arcade-block3d.js'), 'utf8').includes('CubeSkin.getPalette'); assert.ok(src.includes('CubeSkin') || src.includes('useSkin:') || by3D, `${packFile} must wire global CubeSkin / useSkin for equipped skins`);
        }

        // 8. GM2 & GM3 headless draw smoke test with lava skin equipped via localStorage (catches any global vs window ReferenceError)
        const prepModeSb = () => {
            const sb = makeBaseSandbox(null).sandbox;
            const origGet = sb.document.getElementById;
            sb.URLSearchParams = URLSearchParams;
            sb.Int8Array = Int8Array;
            sb.location = { search: '', href: 'http://localhost/', pathname: '/' };
            sb.innerWidth = 1280;
            sb.innerHeight = 800;
            sb.document.getElementById = (id) => {
                const el = origGet(id);
                if (!el.getContext) {
                    el.width = 920; el.height = 560;
                    el.getContext = () => new Proxy({}, { get: () => () => {} });
                }
                return el;
            };
            sb.document.documentElement = { style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } };
            sb.document.querySelectorAll = () => [];
            sb.document.querySelector = () => null;
            sb.document.addEventListener = () => {};
            sb.document.body = { appendChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } };
            sb.localStorage.setItem('cube_arcade_upgrades', JSON.stringify({ cubeSkin: 'lava', unlockedCubeSkins: ['default', 'lava'] }));
            return sb;
        };
        const gm2Sb = prepModeSb();
        vm.runInContext(fxSrcSkin, gm2Sb, { filename: 'arcade-3d-fx.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'game-mode2-engine.js'), 'utf8'), gm2Sb, { filename: 'game-mode2-engine.js' });
        assert.equal(gm2Sb.CubeSkin.getId(), 'lava', 'GM2 CubeSkin must read lava from localStorage');
        const gm3Sb = prepModeSb();
        vm.runInContext(fxSrcSkin, gm3Sb, { filename: 'arcade-3d-fx.js' });
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'game-mode3-engine.js'), 'utf8'), gm3Sb, { filename: 'game-mode3-engine.js' });
        assert.equal(gm3Sb.CubeSkin.getId(), 'lava', 'GM3 CubeSkin must read lava from localStorage');
    }
    pass('Universal Upgrades & Global Equipped Cube Skins (lava + all 10 shop skins active in EVERY game, 2D + 3D + Extra Packs + Mega 200 + GM2/GM3) verified');
} catch (err) {
    fail('Universal upgrades + bar-game deletions verification', err);
}

// 4u. 4-Day Auto-Expiry for ALL "NEW" Badges across games.html & Mega 200
try {
    const ghNew = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    const megaNew = fs.readFileSync(path.join(ROOT, 'arcade-mega-200-engines-b.js'), 'utf8');
    assert.ok(ghNew.includes('arcade-mega-200-engines-b.js?v=9'), 'games.html must load bumped arcade-mega-200-engines-b.js?v=9');
    for (const [name, src] of [['games.html', ghNew], ['arcade-mega-200-engines-b.js', megaNew]]) {
        const over4 = [...src.matchAll(/data-new-days="(\d+)"/g)].filter(m => Number(m[1]) > 4);
        assert.equal(over4.length, 0, `${name} must never have data-new-days > 4 (found ${over4.length})`);
        const staticNew = [...src.matchAll(/<span class="badge-best"(?!.*badge-new-auto)[^>]*>[^<]*NEW[^<]*<\/span>/gi)];
        assert.equal(staticNew.length, 0, `${name} must not have permanent static NEW badges outside .badge-new-auto (found ${staticNew.length})`);
    }
    assert.ok(megaNew.includes('window.refreshNewGameBadges()'), 'Mega 200 hydrator must call window.refreshNewGameBadges()');
    const fnMatch = ghNew.match(/const NEW_BADGE_MAX_DAYS = 4;[\s\S]*?window\.refreshNewGameBadges = refreshNewGameBadges;/);
    assert.ok(fnMatch, 'games.html must define NEW_BADGE_MAX_DAYS = 4 and refreshNewGameBadges');
    const mkBadge = (date, time, days) => {
        const attrs = { 'data-added-date': date, 'data-added-time': time, 'data-added-tz': 'America/Edmonton', 'data-new-days': String(days) };
        return { hidden: false, title: '', getAttribute: (k) => attrs[k] ?? null };
    };
    const bFresh = mkBadge('2026-12-18', '12:00:00', 4);  // 2 days old at 2026-12-20 12:00 -> still NEW!
    const bEdge = mkBadge('2026-12-16', '11:59:00', 4);   // 4 days + 1 min old -> expired!
    const bTampered = mkBadge('2026-12-15', '12:00:00', 9); // 5 days old with data-new-days=9 -> still capped at 4 days & expired!
    const nSb = {
        window: {},
        Date,
        Number,
        Math,
        parseInt,
        String,
        document: { querySelectorAll: () => [bFresh, bEdge, bTampered] }
    };
    vm.createContext(nSb);
    vm.runInContext(fnMatch[0], nSb, { filename: 'new-badges.js' });
    const nowEpoch = Date.parse('2026-12-20T12:00:00-07:00');
    const res = nSb.window.refreshNewGameBadges({ epochMilliseconds: nowEpoch });
    assert.equal(bFresh.hidden, false, 'Item added 2 days ago must still show NEW badge');
    assert.equal(bEdge.hidden, true, 'Item added 4 days + 1 minute ago must no longer be NEW');
    assert.equal(bTampered.hidden, true, 'NEW badge max window must be strictly capped at 4 days even if attribute is higher');
    assert.equal(res.visibleCount, 1, 'refreshNewGameBadges must report 1 visible fresh badge');
    assert.equal(res.hiddenCount, 2, 'refreshNewGameBadges must report 2 hidden expired badges');
    pass('4-Day Auto-Expiry for ALL NEW Badges (0 permanent NEW badges, 0 >4d timers, strict 4-day cap verified across tabs, picker, headers & Mega 200) verified');
} catch (err) {
    fail('4-Day NEW badge expiry verification', err);
}

// 4v. Full-Screen ("Big") Controls Switch (Starts ON by default; turning OFF hides extra clutter while ALWAYS keeping Jump & Forwards/Back/Left/Right!)
try {
    const ghFs = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    const gm2Fs = fs.readFileSync(path.join(ROOT, 'game-mode2.html'), 'utf8');
    const gm3Fs = fs.readFileSync(path.join(ROOT, 'game-mode3.html'), 'utf8');
    assert.ok(ghFs.includes('id="fs-controls-dock"') && ghFs.includes('id="btn-fs-controls-toggle"') && ghFs.includes('role="switch"') && ghFs.includes('id="btn-fs-exit-mini"'), 'games.html must render the full-screen Controls switch + mini exit dock');
    for (const sel of [
        'body.switch-fullscreen-mode:not(.switch-fs-controls-shown) .switch-bezel-bar',
        'body.switch-fullscreen-mode:not(.switch-fs-controls-shown) .joycon',
        'body.switch-fullscreen-mode:not(.switch-fs-controls-shown) .maze-diff-bar',
        'body.switch-fullscreen-mode:not(.switch-fs-controls-shown) .upgrade-tray',
        'body.switch-fullscreen-mode:not(.switch-fs-controls-shown) #panel-cubecraft .cc-toolbar',
        'body.switch-fullscreen-mode:not(.switch-fs-controls-shown) #panel-cubecraft .cc-overlay-mine',
        'body.switch-fullscreen-mode:not(.switch-fs-controls-shown) #panel-cubecraft .cc-mech-cockpit-dock'
    ]) {
        assert.ok(ghFs.includes(sel), `games.html clean full-screen CSS must hide ${sel} when Controls switch is OFF`);
    }
    // Essential movement & jump buttons MUST stay visible even when Controls switch is turned OFF!
    assert.ok(!ghFs.includes('body.switch-fullscreen-mode:not(.switch-fs-controls-shown) #panel-cubecraft .cc-dpad'), 'Forwards/Back/Left/Right D-Pad (.cc-dpad) must STAY VISIBLE when Controls switch is turned OFF');
    assert.ok(!ghFs.includes('body.switch-fullscreen-mode:not(.switch-fs-controls-shown) #panel-cubecraft .cc-overlay-jump'), 'Jump button (.cc-overlay-jump) must STAY VISIBLE when Controls switch is turned OFF');
    assert.ok(!ghFs.includes('body.switch-fullscreen-mode:not(.switch-fs-controls-shown) #panel-cubecraft .cc-overlay-dismount'), 'Emergency Get Off Spider button must never be hidden in clean full screen');
    assert.ok(gm2Fs.includes('id="gm2-fs-controls-dock"') && gm2Fs.includes('id="btn-gm2-fs-controls"') && gm2Fs.includes('body.gm2-fullscreen:not(.gm2-fs-controls-shown) .gm2-hud') && gm2Fs.includes('game-mode2-engine.js?v=9'), 'game-mode2.html must expose the Controls switch starting ON');
    assert.ok(gm3Fs.includes('id="gm3-fs-controls-dock"') && gm3Fs.includes('id="btn-gm3-fs-controls"') && gm3Fs.includes('body.gm3-bigscreen:not(.gm3-fs-controls-shown) .gm3-hud') && gm3Fs.includes('game-mode3-engine.js?v=6'), 'game-mode3.html must expose the Controls switch starting ON');
    const gm2EngSrc = fs.readFileSync(path.join(ROOT, 'game-mode2-engine.js'), 'utf8');
    const gm3EngSrc = fs.readFileSync(path.join(ROOT, 'game-mode3-engine.js'), 'utf8');
    assert.ok(gm2EngSrc.includes('🏆 NEW BEST!') && gm2EngSrc.includes('⭐ STAR UNLOCKED!') && gm2EngSrc.includes('runNewBestShown'), 'game-mode2-engine.js must trigger live NEW BEST & star-unlock celebrations mid-run');
    assert.ok(gm3EngSrc.includes('🏆 NEW BEST!') && gm3EngSrc.includes('⭐ STAR UNLOCKED!') && gm3EngSrc.includes("e.code === 'KeyP' || e.code === 'Escape'"), 'game-mode3-engine.js must trigger live NEW BEST & star-unlock celebrations and support Escape pause');
    // Verify upgraded Quick-Jump Palette in theme.js (GM2/GM3 destinations + multi-word fuzzy token search)
    const themeQjSrc = fs.readFileSync(path.join(ROOT, 'theme.js'), 'utf8');
    const qjWin = {
        addEventListener() {},
        dispatchEvent() {},
        location: { pathname: '/index.html', href: 'index.html' },
        matchMedia: () => ({ matches: false, addEventListener() {} }),
        CustomEvent: function CustomEvent(t, d) { this.type = t; this.detail = d && d.detail; }
    };
    qjWin.window = qjWin;
    const qjDoc = {
        readyState: 'complete',
        head: { appendChild() {} },
        body: { classList: { toggle() {}, contains: () => false }, appendChild() {} },
        documentElement: { classList: { add() {}, toggle() {}, contains: () => false }, appendChild() {} },
        querySelector: () => null,
        querySelectorAll: () => [],
        getElementById: () => null,
        createElement: () => ({ style: {}, setAttribute() {}, classList: { add() {}, toggle() {} }, addEventListener() {}, append() {}, appendChild() {}, replaceChildren() {} }),
        addEventListener() {}
    };
    const qjSb = { window: qjWin, document: qjDoc, localStorage: { getItem: () => null, setItem() {} }, console, HTMLButtonElement: { prototype: {} }, HTMLDialogElement: { prototype: {} }, Event: function Event(t) { this.type = t; } };
    vm.runInNewContext(themeQjSrc, qjSb, { filename: 'theme.js' });
    assert.ok(qjWin.CubeQuickJump && Array.isArray(qjWin.CubeQuickJump.destinations), 'theme.js must expose window.CubeQuickJump');
    assert.ok(qjWin.CubeQuickJump.destinations.some(d => d.href === 'game-mode2.html') && qjWin.CubeQuickJump.destinations.some(d => d.href === 'game-mode3.html'), 'Quick-Jump destinations must include Game Mode 2 & Secret Game Mode 3');
    assert.ok(qjWin.CubeQuickJump.filter('secret vault').some(d => d.href === 'game-mode3.html'), 'Quick-Jump multi-word search "secret vault" must match game-mode3.html');
    assert.ok(qjWin.CubeQuickJump.filter('deluxe orbit').some(d => d.href === 'game-mode2.html'), 'Quick-Jump multi-word search "deluxe orbit" must match game-mode2.html');
    assert.ok(qjWin.CubeQuickJump.filter('cubecraft fence').some(d => d.href === 'games.html'), 'Quick-Jump multi-word search "cubecraft fence" must match games.html');

    // Behavioral VM check for Game Mode 1 fullscreen controls switch lifecycle (starts ON!)
    const fsBlock = ghFs.match(/function syncFullscreenControlsDock\(\)[\s\S]*?document\.addEventListener\('webkitfullscreenchange', handleNativeFullscreenChange\);/);
    assert.ok(fsBlock, 'games.html must define full-screen controls switch functions');
    const bodyClasses = new Set();
    const dockEl = { hidden: true };
    const swAttrs = { 'aria-checked': 'true', 'aria-label': 'Hide extra control buttons' };
    const swEl = { title: '', setAttribute: (k, v) => { swAttrs[k] = String(v); }, getAttribute: (k) => swAttrs[k] };
    let resizeCount = 0;
    const fsSb = {
        _switchFsSavedScrollY: 0,
        window: {
            scrollY: 0,
            scrollTo: () => {},
            dispatchEvent: (ev) => { if (ev && ev.type === 'resize') resizeCount++; }
        },
        Event: function Event(type) { this.type = type; },
        requestAnimationFrame: (fn) => fn(),
        playSfx: () => {},
        document: {
            fullscreenElement: null,
            webkitFullscreenElement: null,
            documentElement: { scrollTop: 0 },
            body: {
                classList: {
                    add: (c) => bodyClasses.add(c),
                    remove: (c) => bodyClasses.delete(c),
                    contains: (c) => bodyClasses.has(c),
                    toggle: (c, force) => {
                        const on = force !== undefined ? Boolean(force) : !bodyClasses.has(c);
                        if (on) bodyClasses.add(c); else bodyClasses.delete(c);
                        return on;
                    }
                }
            },
            getElementById: (id) => (id === 'fs-controls-dock' ? dockEl : id === 'btn-fs-controls-toggle' ? swEl : null),
            querySelectorAll: () => [],
            addEventListener: () => {}
        }
    };
    vm.createContext(fsSb);
    vm.runInContext(fsBlock[0], fsSb, { filename: 'fs-controls.js' });
    await fsSb.enterSwitchFullscreen();
    assert.equal(bodyClasses.has('switch-fullscreen-mode'), true, 'enterSwitchFullscreen must activate Big Screen');
    assert.equal(bodyClasses.has('switch-fs-controls-shown'), true, 'Controls must START ON when entering Big Screen');
    assert.equal(dockEl.hidden, false, 'Top-right Controls switch dock must appear in Big Screen');
    assert.equal(swEl.getAttribute('aria-checked'), 'true', 'Controls switch must start ON (aria-checked=true)');
    assert.equal(fsSb.window.toggleFullscreenControls(), false, 'Flipping Controls switch OFF must return false');
    assert.equal(bodyClasses.has('switch-fs-controls-shown'), false, 'Flipping Controls switch OFF must clear switch-fs-controls-shown');
    assert.equal(swEl.getAttribute('aria-checked'), 'false', 'Controls switch must report aria-checked=false when OFF');
    assert.ok(resizeCount >= 2, `Toggling Controls switch must dispatch resize (got ${resizeCount})`);
    assert.equal(fsSb.window.toggleFullscreenControls(), true, 'Flipping Controls switch back ON must return true');
    assert.equal(bodyClasses.has('switch-fs-controls-shown'), true, 'Flipping Controls switch back ON must restore switch-fs-controls-shown');
    await fsSb.exitSwitchFullscreen();
    assert.equal(bodyClasses.has('switch-fullscreen-mode'), false, 'exitSwitchFullscreen must leave Big Screen');
    assert.equal(bodyClasses.has('switch-fs-controls-shown'), false, 'exitSwitchFullscreen must reset controls-shown state');
    assert.equal(dockEl.hidden, true, 'Controls switch dock must hide after exiting Big Screen');

    pass('Full-Screen Controls Switch (starts ON by default; turning OFF hides extra clutter while keeping Jump + Forwards/Back/Left/Right D-Pad visible) verified');
} catch (err) {
    fail('Full-Screen Controls Switch verification', err);
}

// 4w. Site-Wide Persistent Language (site-lang.js) across Main Page, ALL Secret Pages & Subpages
try {
    const langSrc = fs.readFileSync(path.join(ROOT, 'site-lang.js'), 'utf8');
    const themeSrc = fs.readFileSync(path.join(ROOT, 'theme.js'), 'utf8');
    const swLangSrc = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert.ok(swLangSrc.includes("'./site-lang.js'"), 'sw.js must precache ./site-lang.js');
    assert.ok(themeSrc.includes('site-lang.js?v=1'), 'theme.js must auto-load site-lang.js on all theme.js subpages');
    for (const page of ['index.html', 'news.html', 'secret.html', 'rocket-vault.html', 'games.html', 'game-mode2.html', 'game-mode3.html']) {
        const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
        assert.ok(html.includes('site-lang.js?v=1'), `${page} must load site-lang.js?v=1 so language persists on secret & main pages`);
    }

    // Live VM simulation: switch to Chinese on index.html -> navigate to a secret page -> must stay Chinese!
    const sharedLangStore = new Map();
    const makeLangPage = (pagePath, withDropdown) => {
        const headChildren = [];
        const bodyChildren = [];
        const byId = new Map();
        const cookies = [];
        let comboEl = null;
        let comboChanges = 0;
        let translateInits = 0;
        let latestCookie = '';
        if (withDropdown) {
            const sel = { id: 'cube-lang-select', value: 'en', classList: { add: () => {} }, setAttribute: () => {} };
            byId.set('cube-lang-select', sel);
        }
        const mkEl = (tag) => {
            const attrs = {};
            const el = {
                tagName: String(tag).toUpperCase(),
                id: '',
                src: '',
                async: false,
                className: '',
                textContent: '',
                style: {},
                classList: { add: () => {}, contains: () => false },
                setAttribute: (k, v) => { attrs[k] = String(v); },
                getAttribute: (k) => attrs[k] ?? null
            };
            return el;
        };
        const sb = {
            localStorage: {
                getItem: (k) => (sharedLangStore.has(k) ? sharedLangStore.get(k) : null),
                setItem: (k, v) => sharedLangStore.set(k, String(v)),
                removeItem: (k) => sharedLangStore.delete(k)
            },
            location: { hostname: 'colehua.github.io', pathname: pagePath, reload: () => {} },
            Event: function Event(type) { this.type = type; },
            setInterval: (fn) => { fn(); return 1; },
            clearInterval: () => {},
            addEventListener: () => {},
            google: {
                translate: {
                    TranslateElement: function TranslateElement(cfg, targetId) {
                        translateInits++;
                        this.cfg = cfg;
                        this.targetId = targetId;
                        comboEl = {
                            value: 'en',
                            dispatchEvent: (ev) => { if (ev && ev.type === 'change') comboChanges++; }
                        };
                    }
                }
            },
            document: {
                readyState: 'complete',
                documentElement: { classList: { contains: () => false } },
                head: { appendChild: (n) => { headChildren.push(n); if (n.id) byId.set(n.id, n); return n; } },
                body: { appendChild: (n) => { bodyChildren.push(n); if (n.id) byId.set(n.id, n); return n; } },
                createElement: mkEl,
                getElementById: (id) => byId.get(id) || null,
                querySelector: (sel) => {
                    if (sel === '.goog-te-combo') return comboEl;
                    if (sel.includes('translate_a/element.js')) {
                        return [...headChildren, ...bodyChildren].find(n => String(n.src || '').includes('translate_a/element.js')) || null;
                    }
                    return null;
                },
                get cookie() { return latestCookie; },
                set cookie(v) {
                    cookies.push(String(v));
                    const m = String(v).match(/^googtrans=([^;]*)/);
                    if (m) latestCookie = m[1] ? `googtrans=${m[1]}` : '';
                }
            }
        };
        sb.window = sb;
        sb.globalThis = sb;
        vm.createContext(sb);
        vm.runInContext(langSrc, sb, { filename: 'site-lang.js' });
        return { sb, headChildren, bodyChildren, cookies, byId, getCombo: () => comboEl, getComboChanges: () => comboChanges, getTranslateInits: () => translateInits };
    };

    // 1) Main page: default English must NOT load Google Translate unnecessarily
    const homePg = makeLangPage('/cube4fun/index.html', true);
    assert.equal(homePg.sb.CubeSiteLang.getLanguage(), 'en', 'Default site language must be en');
    assert.equal(homePg.bodyChildren.filter(n => String(n.src || '').includes('translate_a/element.js')).length, 0, 'English default must not eagerly load Google Translate');
    // Switch to Chinese on index.html
    homePg.sb.changeLanguage('zh-CN');
    assert.equal(sharedLangStore.get('cube4fun_lang'), 'zh-CN', 'changeLanguage(zh-CN) must persist cube4fun_lang in localStorage');
    assert.ok(homePg.cookies.some(c => c.includes('googtrans=/en/zh-CN')), 'changeLanguage(zh-CN) must write googtrans=/en/zh-CN cookie');

    // 2) Navigate to a Secret Page (secret.html / games.html / rocket-vault.html) — NO inline dropdown or mount div!
    const secretPg = makeLangPage('/cube4fun/secret.html', false);
    assert.equal(secretPg.sb.CubeSiteLang.getLanguage(), 'zh-CN', 'Secret page must read saved zh-CN language from localStorage');
    assert.ok(secretPg.cookies.some(c => c.includes('googtrans=/en/zh-CN')), 'Secret page must ensure googtrans=/en/zh-CN cookie before loading Google Translate');
    assert.ok(secretPg.byId.has('c4f-site-lang-style'), 'Secret page must inject banner-hiding CSS #c4f-site-lang-style');
    assert.ok(secretPg.byId.has('google_translate_element'), 'Secret page must auto-create hidden #google_translate_element mount');
    assert.ok(secretPg.bodyChildren.some(n => String(n.src || '').includes('translate_a/element.js?cb=googleTranslateElementInit')), 'Secret page must load Google Translate script automatically when non-English is active');
    // Simulate Google Translate callback firing on secret page -> must drive .goog-te-combo to zh-CN!
    secretPg.sb.googleTranslateElementInit();
    assert.equal(secretPg.getTranslateInits(), 1, 'googleTranslateElementInit must instantiate TranslateElement on secret page');
    assert.equal(secretPg.getCombo().value, 'zh-CN', 'Secret page must actively drive .goog-te-combo to zh-CN');
    assert.ok(secretPg.getComboChanges() >= 1, 'Secret page must dispatch change event on .goog-te-combo');

    // 3) Switch back to English -> secret page stays clean English without loading Google Translate
    homePg.sb.changeLanguage('en');
    assert.equal(sharedLangStore.get('cube4fun_lang'), 'en', 'Switching back to English must persist en');
    const vaultEnPg = makeLangPage('/cube4fun/rocket-vault.html', false);
    assert.equal(vaultEnPg.sb.CubeSiteLang.getLanguage(), 'en', 'Secret Rocket Vault must read en after switching back');
    assert.equal(vaultEnPg.bodyChildren.filter(n => String(n.src || '').includes('translate_a/element.js')).length, 0, 'Secret page in English must not load Google Translate');

    pass('Site-Wide Persistent Language (site-lang.js across index, news, ALL secret pages secret/rocket-vault/games/GM2/GM3 & theme.js subpages; Chinese persists seamlessly) verified');
} catch (err) {
    fail('Site-Wide Persistent Language verification', err);
}

// 4x. Comments Section Admin Login & Comment Deletion (Cloud + Bundled comments.json tombstones + REST fallback + 2-tap confirm)
try {
    const idxHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const commentsJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'comments.json'), 'utf8'));
    assert.ok(idxHtml.includes('id="admin-login-form"') && idxHtml.includes('id="admin-login-error"'), 'index.html must include admin login form & inline error element');
    assert.ok(idxHtml.includes('type="text" id="admin-email"'), 'index.html admin login input must accept both email and username');
    assert.ok(!idxHtml.includes('parentComments.toSorted('), 'index.html must not rely on ES2023 .toSorted() for comment sorting');
    const ghCtDel = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    assert.ok(ghCtDel.includes('function isCubeTubeAdmin()') && ghCtDel.includes('async function deleteCinemaComment('), 'games.html CubeTube comments must also support admin deletion');

    // Extract the real inline comments <script> from index.html
    const scriptMatches = [...idxHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    const commentScriptMatch = scriptMatches.find(m => m[1].includes('window.__CubeComments ='));
    assert.ok(commentScriptMatch, 'index.html must contain the comments & admin script exposing window.__CubeComments');
    const commentScriptSrc = commentScriptMatch[1];

    // Shared mock Firestore database backing BOTH Firebase JS SDK and Firestore REST API!
    const cloudDb = new Map([
        ['comment-other-user', { id: 'comment-other-user', name: 'Other Player', text: 'Hello from someone else!', date: '2026-12-20T12:00:00.000Z', avatarcolor: '#0066FF' }],
        ['reply-to-other', { id: 'reply-to-other', parent_id: 'comment-other-user', name: 'Another Fan', text: 'Replying to other!', date: '2026-12-20T12:05:00.000Z', avatarcolor: '#FF6B6B' }],
        ['comment-royson-reply', { id: 'comment-royson-reply', parent_id: 'comment-david-cube', name: 'Royson', text: 'Nice cube!', date: '2026-12-20T00:13:06.861Z', avatarcolor: '#029347' }]
    ]);

    const makeMockCommentsEnv = ({ withFirebaseSdk = true, storageMap = new Map() } = {}) => {
        const elems = new Map();
        const mkNode = (id = '', tag = 'DIV') => {
            const listeners = {};
            const attrs = {};
            const children = [];
            let _html = '';
            const node = {
                id,
                tagName: tag,
                style: {},
                dataset: {},
                disabled: false,
                value: '',
                textContent: '',
                children,
                parentNode: null,
                get innerHTML() { return _html; },
                set innerHTML(v) { _html = String(v); },
                setAttribute(k, v) { attrs[k] = String(v); },
                getAttribute(k) { return attrs[k] ?? null; },
                addEventListener(ev, fn) { (listeners[ev] ||= []).push(fn); },
                dispatch(ev, extra = {}) {
                    const e = Object.assign({ preventDefault() {}, stopPropagation() {}, target: node }, extra);
                    return Promise.all((listeners[ev] || []).map(fn => fn.call(node, e)));
                },
                appendChild(ch) { ch.parentNode = node; children.push(ch); return ch; },
                insertBefore(ch) { ch.parentNode = node; children.unshift(ch); if (ch.id) elems.set(ch.id, ch); return ch; },
                replaceChildren() { children.length = 0; _html = ''; },
                querySelector() { return null; },
                querySelectorAll() { return []; },
                focus() {},
                scrollIntoView() {}
            };
            if (id) elems.set(id, node);
            return node;
        };

        const sectionParent = mkNode('comments-section');
        const commentsContainer = mkNode('comments-container');
        commentsContainer.parentNode = sectionParent;
        const adminModal = mkNode('admin-modal');
        adminModal.style.display = 'none';
        const adminToggleBtn = mkNode('admin-toggle-btn', 'BUTTON');
        const adminModalClose = mkNode('admin-modal-close', 'BUTTON');
        const adminLoginForm = mkNode('admin-login-form', 'FORM');
        const adminEmailInput = mkNode('admin-email', 'INPUT');
        const adminPasswordInput = mkNode('admin-password', 'INPUT');
        const adminLoginError = mkNode('admin-login-error', 'DIV');
        const commentForm = mkNode('comment-form', 'FORM');
        const commentName = mkNode('comment-name', 'INPUT');
        const commentText = mkNode('comment-text', 'TEXTAREA');
        const scheduleList = mkNode('schedule-list', 'UL');
        const pastScheduleList = mkNode('past-schedule-list', 'UL');
        const totalClasses = mkNode('total-classes', 'DIV');
        const topBanner = mkNode('top-banner', 'DIV');

        // Track dynamically rendered delete buttons parsed from card.innerHTML
        let renderedDeleteButtons = [];
        const origAppend = commentsContainer.appendChild.bind(commentsContainer);
        commentsContainer.appendChild = (ch) => {
            origAppend(ch);
            // Scan nested innerHTML for data-id buttons so querySelectorAll('.delete-comment-btn') returns real clickable mock buttons!
            const scan = (n) => {
                const html = String(n.innerHTML || '');
                for (const m of html.matchAll(/class="delete-comment-btn"\s+data-id="([^"]+)"/g)) {
                    const b = mkNode('', 'BUTTON');
                    b.setAttribute('data-id', m[1]);
                    b.textContent = '🗑️ Delete';
                    renderedDeleteButtons.push(b);
                }
                (n.children || []).forEach(scan);
            };
            scan(ch);
            return ch;
        };
        const origReplace = commentsContainer.replaceChildren.bind(commentsContainer);
        commentsContainer.replaceChildren = () => {
            renderedDeleteButtons = [];
            origReplace();
        };

        const docListeners = {};
        const docObj = {
            getElementById: (id) => elems.get(id) || null,
            createElement: (tag) => mkNode('', String(tag).toUpperCase()),
            querySelectorAll: (sel) => (sel === '.delete-comment-btn' ? renderedDeleteButtons : []),
            addEventListener: (ev, fn) => { (docListeners[ev] ||= []).push(fn); }
        };

        const mockFirestore = {
            collection(name) {
                assert.equal(name, 'comments');
                return {
                    async get() {
                        const docs = [...cloudDb.entries()].map(([id, data]) => ({ id, data: () => ({ ...data }) }));
                        return { empty: docs.length === 0, docs };
                    },
                    where(field, op, val) {
                        assert.equal(op, '==');
                        return {
                            async get() {
                                const docs = [...cloudDb.entries()]
                                    .filter(([, d]) => d && d[field] === val)
                                    .map(([id, data]) => ({ id, data: () => ({ ...data }), ref: { id } }));
                                return {
                                    empty: docs.length === 0,
                                    docs,
                                    forEach: (cb) => docs.forEach(cb)
                                };
                            }
                        };
                    },
                    doc(docId) {
                        return {
                            async set(obj, opts) {
                                const prev = (opts && opts.merge && cloudDb.get(docId)) || {};
                                cloudDb.set(docId, { ...prev, ...obj });
                            },
                            async delete() {
                                cloudDb.delete(docId);
                            }
                        };
                    }
                };
            }
        };

        const toRestFields = (obj) => {
            const fields = {};
            for (const [k, v] of Object.entries(obj || {})) {
                if (v === null || v === undefined) continue;
                if (typeof v === 'boolean') fields[k] = { booleanValue: v };
                else fields[k] = { stringValue: String(v) };
            }
            return fields;
        };
        const fromRestFields = (fields) => {
            const out = {};
            for (const [k, v] of Object.entries(fields || {})) {
                if (!v) continue;
                if ('booleanValue' in v) out[k] = Boolean(v.booleanValue);
                else if ('stringValue' in v) out[k] = String(v.stringValue);
            }
            return out;
        };

        const mockFetch = async (url, init = {}) => {
            const u = String(url);
            if (u.startsWith('comments.json')) {
                return { ok: true, status: 200, json: async () => commentsJson };
            }
            if (u.includes('/documents/comments')) {
                const method = (init.method || 'GET').toUpperCase();
                if (method === 'GET') {
                    const documents = [...cloudDb.entries()].map(([id, data]) => ({
                        name: `projects/cube4fun-eefe2/databases/(default)/documents/comments/${id}`,
                        fields: toRestFields(data)
                    }));
                    return { ok: true, status: 200, json: async () => ({ documents }) };
                }
                const docId = decodeURIComponent(u.split('/documents/comments/')[1].split('?')[0]);
                if (method === 'PATCH') {
                    const body = JSON.parse(init.body || '{}');
                    cloudDb.set(docId, { ...(cloudDb.get(docId) || {}), ...fromRestFields(body.fields) });
                    return { ok: true, status: 200, json: async () => ({}) };
                }
                if (method === 'DELETE') {
                    cloudDb.delete(docId);
                    return { ok: true, status: 200, json: async () => ({}) };
                }
            }
            return { ok: false, status: 404, json: async () => ({}) };
        };

        const sb = {
            console: { log() {}, warn() {}, error() {} },
            Date, Math, Set, Map, Array, Object, JSON, String, Number, Boolean, Promise,
            encodeURIComponent, decodeURIComponent,
            setTimeout: () => 1,
            clearTimeout: () => {},
            alert: () => {},
            confirm: () => { throw new Error('Delete must use inline 2-tap confirm, never blocking window.confirm()!'); },
            navigator: { onLine: true },
            fetch: mockFetch,
            localStorage: {
                getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
                setItem: (k, v) => storageMap.set(k, String(v)),
                removeItem: (k) => storageMap.delete(k)
            },
            document: docObj,
            CUBE_FIREBASE_CONFIG: { projectId: 'cube4fun-eefe2' },
            CUBE_SUPABASE_CONFIG: { url: '', anonKey: '' },
            addEventListener: () => {}
        };
        if (withFirebaseSdk) {
            sb.firebase = {
                apps: [],
                initializeApp() { this.apps.push({}); },
                firestore: () => mockFirestore
            };
        }
        sb.window = sb;
        sb.globalThis = sb;
        vm.createContext(sb);
        vm.runInContext(commentScriptSrc, sb, { filename: 'index-comments.js' });
        // Trigger DOMContentLoaded
        (docListeners.DOMContentLoaded || []).forEach(fn => fn());
        return {
            sb,
            elems,
            getDeleteBtns: () => renderedDeleteButtons,
            adminModal,
            adminLoginForm,
            adminEmailInput,
            adminPasswordInput
        };
    };

    // 1) Logged-out visitor: zero Delete buttons, direct deleteComment blocked!
    const adminStorage = new Map();
    const env1 = makeMockCommentsEnv({ withFirebaseSdk: true, storageMap: adminStorage });
    await env1.sb.__CubeComments.renderComments();
    assert.equal(await env1.sb.__CubeComments.isAdminLoggedIn(), false, 'Visitor must start logged out');
    assert.equal(env1.getDeleteBtns().length, 0, 'Logged-out visitor must see 0 Delete buttons');
    assert.equal(await env1.sb.__CubeComments.deleteComment('comment-other-user'), false, 'Logged-out user must NOT be able to delete comments');
    assert.ok(cloudDb.has('comment-other-user'), 'Blocked delete must leave cloud comment intact');

    // 2) Admin logs in via #admin-login-form with email + password -> modal closes & Delete buttons appear on ALL comments!
    env1.adminModal.style.display = 'flex';
    env1.adminEmailInput.value = 'cole@cube4fun.com';
    env1.adminPasswordInput.value = 'secret123';
    await env1.adminLoginForm.dispatch('submit');
    assert.equal(await env1.sb.__CubeComments.isAdminLoggedIn(), true, 'Admin login must activate admin session');
    assert.equal(env1.adminModal.style.display, 'none', 'Admin modal must close after successful login');
    assert.ok(env1.getDeleteBtns().length >= 10, `Logged-in admin must see Delete buttons on ALL comments & replies (got ${env1.getDeleteBtns().length})`);

    // 3) Click Delete on ANOTHER user's Firestore comment (2-tap confirm): 1st click arms, 2nd click hard-deletes comment + reply!
    const otherBtn = env1.getDeleteBtns().find(b => b.getAttribute('data-id') === 'comment-other-user');
    assert.ok(otherBtn, 'Admin must see Delete button on another user comment');
    await otherBtn.dispatch('click');
    assert.equal(otherBtn.dataset.armed, 'true', '1st Delete tap must arm confirmation without deleting yet');
    assert.ok(cloudDb.has('comment-other-user'), '1st tap must not delete before 2nd tap');
    await otherBtn.dispatch('click');
    assert.equal(cloudDb.has('comment-other-user'), false, '2nd Delete tap must hard-delete other user comment from Firestore');
    assert.equal(cloudDb.has('reply-to-other'), false, 'Deleting a parent comment must also delete its Firestore replies');
    const afterDel1 = await env1.sb.__CubeComments.loadComments();
    assert.ok(!afterDel1.some(c => c.id === 'comment-other-user' || c.id === 'reply-to-other'), 'Deleted other user comment & reply must NOT reappear on reload');

    // 4) Delete a BUNDLED comments.json comment (David ⚡ + Cole's bundled reply + Royson's Firestore reply)
    const davidBtn = env1.getDeleteBtns().find(b => b.getAttribute('data-id') === 'comment-david-cube');
    assert.ok(davidBtn, 'Admin must see Delete button on bundled comments.json comment');
    await davidBtn.dispatch('click');
    await davidBtn.dispatch('click');
    assert.equal(cloudDb.get('comment-david-cube')?.deleted, true, 'Deleting bundled comment must write a cloud tombstone in Firestore');
    assert.equal(cloudDb.get('reply-cole-to-david')?.deleted, true, 'Deleting bundled parent must tombstone its bundled replies too');
    assert.equal(cloudDb.has('comment-royson-reply'), false, 'Deleting bundled parent must hard-delete visitor replies in Firestore');
    const afterDel2 = await env1.sb.__CubeComments.loadComments();
    assert.ok(!afterDel2.some(c => c.id === 'comment-david-cube' || c.id === 'reply-cole-to-david' || c.id === 'comment-royson-reply'), 'Deleted bundled comment & all replies must vanish immediately');

    // 5) Brand-new visitor on another device (empty localStorage, Firestore REST fallback WITHOUT Firebase SDK!) STILL sees deleted comments gone & can delete with REST fallback!
    cloudDb.set('comment-rest-test', { id: 'comment-rest-test', name: 'REST Fan', text: 'Delete me via REST!', date: '2026-12-21T10:00:00.000Z', avatarcolor: '#FAED27' });
    const freshVisitorEnv = makeMockCommentsEnv({ withFirebaseSdk: false, storageMap: new Map() });
    const visitorList = await freshVisitorEnv.sb.__CubeComments.loadComments();
    assert.ok(!visitorList.some(c => c.id === 'comment-david-cube' || c.id === 'reply-cole-to-david'), 'Fresh visitor on another device must NOT see tombstoned comments.json comment');
    assert.ok(visitorList.some(c => c.id === 'comment-rest-test'), 'Fresh visitor via REST fallback must load live cloud comments');
    // Admin logs in on REST-only browser with username ("cole") and deletes comment-rest-test + bundled comment-liam-1
    freshVisitorEnv.adminEmailInput.value = 'cole';
    freshVisitorEnv.adminPasswordInput.value = 'pass';
    await freshVisitorEnv.adminLoginForm.dispatch('submit');
    assert.equal(await freshVisitorEnv.sb.__CubeComments.deleteComment('comment-rest-test'), true, 'REST fallback must delete other user cloud comment');
    assert.equal(cloudDb.has('comment-rest-test'), false, 'REST DELETE must remove cloud comment from Firestore');
    assert.equal(await freshVisitorEnv.sb.__CubeComments.deleteComment('comment-liam-1'), true, 'REST fallback must tombstone bundled comment');
    assert.equal(cloudDb.get('comment-liam-1')?.deleted, true, 'REST PATCH must write cloud tombstone for bundled comment');
    // Logout removes admin session & Delete buttons
    await freshVisitorEnv.sb.__CubeComments.logoutAdmin();
    assert.equal(await freshVisitorEnv.sb.__CubeComments.isAdminLoggedIn(), false, 'Logout must clear admin state');
    assert.equal(freshVisitorEnv.getDeleteBtns().length, 0, 'Logout must remove all Delete buttons');

    pass('Comments Admin Login & Comment Deletion (email/username login, 2-tap confirm, delete other users Firestore comments + replies, cloud tombstones for bundled comments.json, REST fallback, logout guard & CubeTube admin delete) verified');
} catch (err) {
    fail('Comments Admin Login & Deletion verification', err);
}

// =========================================================================
// 🌫️ Plants vs Cubes: the mist of Foggy Twilight must be solid (nobody can see through it)
// =========================================================================
try {
    const pvzHtml = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    const pvzFrom = pvzHtml.indexOf("        const pvzCanvas = document.getElementById('canvas-pvz');");
    const pvzIdleAt = pvzHtml.indexOf('        function renderPvzIdle() {', pvzFrom);
    assert.ok(pvzFrom > 0 && pvzIdleAt > pvzFrom, 'Plants vs Cubes code must be in games.html');
    const pvzCode = pvzHtml.slice(pvzFrom, pvzHtml.indexOf('\n        }\n', pvzIdleAt) + 11);
    const { sandbox: pvzBox, getEl: pvzEl } = makeBaseSandbox('pvz');
    // A canvas that writes down every drawing command with its colour and transparency
    let pvzLog = [];
    const pvzPen = { globalAlpha: 1, fillStyle: '#000' };
    const pvzPens = [];
    const pvzCtxLog = new Proxy({}, {
        get: (_, k) => (k in pvzPen ? pvzPen[k] : (...a) => {
            if (k === 'save') pvzPens.push({ ...pvzPen });
            if (k === 'restore') Object.assign(pvzPen, pvzPens.pop());
            pvzLog.push(`${String(k)}(${a.join(',')}) ${typeof pvzPen.fillStyle === 'string' ? pvzPen.fillStyle : 'gradient'} @${pvzPen.globalAlpha}`);
            return { addColorStop() {} };
        }),
        set: (_, k, v) => { pvzPen[k] = v; return true; }
    });
    Object.assign(pvzEl('canvas-pvz'), { width: 900, height: 520, getContext: () => pvzCtxLog });
    Object.assign(pvzBox, { HTMLElement: function HTMLElement() {}, addArcadeCoins: (n) => n, getArcadeCoins: () => 500, playSfx() {}, showToast() {} });
    if (!pvzBox.document.querySelectorAll) pvzBox.document.querySelectorAll = () => [];
    const pvzRun = vm.runInContext(`(() => { ${pvzCode}\n return (code) => eval(code); })()`, pvzBox, { filename: 'plants-vs-cubes.js' });
    const pvzPicture = () => { pvzLog = []; pvzRun('drawPvzScene()'); assert.equal(pvzPens.length, 0, 'Every ctx.save() needs its ctx.restore()'); return pvzLog.join('\n'); };
    assert.equal(pvzRun("pvzStageFor('levels', 8, 1)"), 'fog', 'Level 8 must be the mist level');
    pvzRun("pvzMode = 'levels'; pvzLevel = 8; renderPvzIdle(); pvzStage = 'fog'; pvzZombies = []; pvzPeas = []; pvzSuns = []; pvzHoverCell = null;");
    const emptyMist = pvzPicture();
    for (let r = 0; r < 5; r++) assert.ok(emptyMist.includes(`fillRect(616,${38 + r * 88},344,88) #a7b7c4 @1`), `Row ${r + 1} must be covered by fully opaque mist from column 7 to the right edge`);
    let hiddenKinds = 0;
    for (const kind of Object.keys(pvzRun('PVZ_ZOMBIES')).filter((k) => k !== 'zomboss')) {
        for (let r = 0; r < 5; r++) {
            pvzRun(`pvzZombies = []; spawnPvzZombie('${kind}', ${r}); pvzZombies.forEach((z) => { z.x = ${690 + r * 45}; z.hp = z.maxHp / 2; z.isBoss = false; }); spawnPvzBurst(${680 + r * 40}, ${50 + r * 88}, '#ff0000', 8); pvzPopups.push({ x: 740, y: ${60 + r * 88}, text: '+15', color: '#ffffff', life: 1 });`);
            assert.ok(pvzPicture() === emptyMist, `A ${kind} in the mist of row ${r + 1} (or its sparks and pop-ups) must be completely invisible`);
        }
        pvzRun('pvzParticles = []; pvzPopups = [];');
        hiddenKinds++;
    }
    // Fire Pea and Jalapeño blow one row free; the rows beside it stay solid
    pvzRun("pvzZombies = []; spawnPvzZombie('basic', 2); pvzZombies[0].x = 760; pvzMist = [1, 1, 0, 1, 1];");
    const freeRow = pvzPicture();
    pvzRun('pvzZombies = [];');
    assert.ok(freeRow.length > pvzPicture().length + 500, 'A zombie in a row that is blown free must be visible');
    assert.ok(!freeRow.includes('fillRect(616,214,344') && freeRow.includes('fillRect(616,126,344,88) #a7b7c4 @1'), 'Only the blown-free row loses its mist');
    pvzRun("pvzMist = [1, 1, 1, 1, 1]; pvzFogClearTimers = [0, 0, 1, 0, 0]; pvzWaveQueue = ['basic']; pvzSpawnTimer = 99; for (let i = 0; i < 12; i++) updatePvz(0.05);");
    assert.deepEqual([...pvzRun('pvzMist')], [1, 1, 0, 1, 1], 'A cleared row must lose its mist quickly while the other rows stay solid');
    pvzRun('for (let i = 0; i < 40; i++) updatePvz(0.05);');
    assert.deepEqual([...pvzRun('pvzMist')], [1, 1, 1, 1, 1], 'The mist must roll back in until it is solid again');
    pvzRun("pvzStage = 'day'; for (let i = 0; i < 40; i++) updatePvz(0.05);");
    assert.ok(!pvzPicture().includes('#a7b7c4'), 'Other stages must have no mist');
    pass(`Plants vs Cubes mist is solid (${hiddenKinds} zombie kinds × 5 rows leave no trace in the picture; Fire Pea & Jalapeño blow one row free, then it rolls back in)`);
} catch (err) {
    fail('Plants vs Cubes solid mist check', err);
}

// CubeCraft rules checked inside the running game (a test hook is added to the loaded copy only)
const bootCraft = () => {
    const { sandbox } = makeBaseSandbox('cubecraft');
    const kept = new Map();
    sandbox.performance = { now: () => 1000 };
    sandbox.HTMLElement = { prototype: {} };
    sandbox.HTMLDialogElement = { prototype: {} };
    sandbox.document.querySelectorAll = () => [];
    sandbox.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k), clear: () => kept.clear(), key: (i) => [...kept.keys()][i], get length() { return kept.size; } };
    runCubeCraft(sandbox, (code) => code.replace('        function render3D() {', '        global.__run = (text) => eval(text);\n$&'));
    return { sandbox, run: sandbox.__run, reg: sandbox.ExtraArcadeGames.registry.cubecraft, CC: sandbox.CubeCraftActions, Core: sandbox.CubeCraftCore };
};

try { // Blocks, light and rain
    const { run, reg, CC, Core } = bootCraft();
    // 🧱 Block pictures: nothing is painted while the page loads, then every tile in 7 sizes
    assert.equal(run('tileView.filter(Boolean).length'), 0, 'Loading the page must not paint block pictures (that would make the site slow)');
    const tiles = Array.from({ length: Core.ATLAS_TILES }, (_, t) => run(`paintTile(${t})`));
    const cellsOf = (px) => { const out = []; for (let i = 0; i < px.length; i += 4) out.push([px[i], px[i + 1], px[i + 2], px[i + 3]]); return out; };
    const mean = (t) => { const c = cellsOf(tiles[t][3]).filter(p => p[3] > 127); return [0, 1, 2].map(k => c.reduce((a, p) => a + p[k], 0) / c.length); };
    tiles.forEach((sizes, t) => {
        assert.deepEqual(Array.from(sizes, s => s.length), [64, 32, 16, 8, 4, 2, 1].map(w => w * w * 4), `Tile ${t} must have 7 sizes`);
        assert.ok(cellsOf(sizes[2]).filter(p => p[3] > 127).length > 12, `Tile ${t} must not be empty`);
    });
    for (const b of Core.BLOCKS.filter(Boolean)) for (const f of ['top', 'side', 'bot']) {
        assert.ok(b[f] >= 0 && (b[f] < 215 || (b[f] >= 238 && b[f] < 246)), `${b.name} must use a real tile (${f}: ${b[f]})`);
        if (!b.transparent) assert.ok(cellsOf(tiles[b[f]][0]).every(p => p[3] === 255), `${b.name} is solid: its picture must not have holes`);
    }
    const holes = (t) => cellsOf(tiles[t][0]).filter(p => p[3] < 128).length / 4096;
    assert.ok(holes(Core.BLOCKS[10].side) > 0.6 && holes(Core.BLOCKS[10].side) < 0.95, 'Glass must be see-through with a visible frame');
    const [gr, gg, gb] = mean(0), [dr, dg, db] = mean(2), stone = mean(3), [sr, sg, sb] = mean(Core.BLOCKS[7].top);
    assert.ok(gg > gr && gr > gb && (gg - gb) / gg < 0.8, `Grass must be natural green, not neon (${[gr, gg, gb].map(Math.round)})`);
    assert.ok(dr > dg && dg > db && dr - db < 70, `Dirt must be brown (${[dr, dg, db].map(Math.round)})`);
    assert.ok(Math.max(...stone) - Math.min(...stone) < 16, `Stone must be grey (${stone.map(Math.round)})`);
    assert.ok(sr > sg && sg > sb && sr > 180, `Sand must be pale yellow (${[sr, sg, sb].map(Math.round)})`);
    // Special shapes are real geometry with finite corners, and every used tile is asked for
    CC.makeWorld('Deep', 'creative', 'peaceful');
    const W = run('world');
    for (let x = 60; x < 76; x++) for (let z = 60; z < 76; z++) for (let y = 118; y < 124; y++) W.set(x, y, z, 0);
    const meshOf = (id, dir) => {
        W.set(66, 120, 66, id);
        if (dir) W.setBlockDir(66, 120, 66, dir);
        const m = Core.buildChunkMesh(W, W.getChunk(4, 4, true)), found = [];
        for (let i = 0; i < m.length; i += 6) if (m[i] > 65.4 && m[i] < 67.6 && m[i + 1] > 119.9 && m[i + 1] < 121.5 && m[i + 2] > 65.4 && m[i + 2] < 67.6) found.push(Array.from(m.slice(i, i + 6)));
        W.set(66, 120, 66, 0);
        assert.ok(found.every(v => v.every(Number.isFinite) && v[3] > 0 && v[3] < 1 && v[4] > 0 && v[4] < 1), `Block ${id}: broken corners`);
        return found;
    };
    assert.equal(meshOf(3).length, 36, 'A free block has 6 faces');
    assert.equal(meshOf(184, { dx: 0, dy: 0, dz: 1 }).length, 72, 'Stairs are two boxes');
    assert.equal(meshOf(168).length, 6, 'Redstone Dust lies flat on the ground');
    assert.equal(meshOf(170).length, 72, 'A Lever is a stone foot with a stick');
    assert.equal(meshOf(176).length, 4 * 6 + 2 * 12, 'Fire has flames on 4 sides and in the middle');
    // 🌑 Buried without light it is completely dark, one torch or a hole in the roof makes it bright again
    CC.setMode('survival');
    const settle = () => { for (const cx of [3, 4]) for (const cz of [3, 4]) W.ensureLight(W.getChunk(cx, cz, true)); }; // the light of changed chunks
    const cell = (roof) => { for (let x = 65; x <= 67; x++) for (let z = 65; z <= 67; z++) for (let y = 119; y <= 123; y++) W.set(x, y, z, x === 66 && z === 66 && y > 119 && y < 123 ? 0 : 2); if (!roof) { W.set(66, 123, 66, 0); } };
    const sit = (n = 60) => { settle(); for (let i = 0; i < n; i++) { run('Object.assign(player, { x: 66.5, y: 120.001, z: 66.5, vy: 0 })'); reg._testStep(0.05); run('updateEyeLight(121.52)'); } return run('eyeBrightness()'); };
    reg._testSetDayPhase(0.18);
    cell(true); const dark = sit();
    cell(false); const open = sit();
    cell(true); W.set(66, 122, 66, 30); const torch = sit(); W.set(66, 122, 66, 0);
    assert.ok(dark < 0.02, `Buried in dirt without light must be completely dark (${dark})`);
    assert.ok(open > 0.8 && torch > 0.6, `Daylight (${open}) and a torch (${torch}) must light the hole`);
    // 🌧️ Rain lands on the roof: leaves, glass and water stop it, nothing falls inside
    for (const roof of [6, 10, 5]) {
        for (let x = 55; x <= 77; x++) for (let z = 55; z <= 77; z++) for (let y = 119; y <= 132; y++) W.set(x, y, z, y === 126 ? roof : 0);
        run("weather = 'rain'; weatherIntensity = 1; Object.assign(player, { x: 66.5, y: 120, z: 66.5, vy: 0 }); flyMode = true");
        settle();
        for (let i = 0; i < 40; i++) run('updatePrecipDrops(0.05)');
        const inside = run('precipDrops.filter((d) => d.on && d.x > 56 && d.x < 77 && d.z > 56 && d.z < 77 && d.y < 126).length'), above = run('precipDrops.filter((d) => d.on).length');
        assert.equal(inside, 0, `No rain may fall below a roof of ${Core.BLOCKS[roof].name}`);
        assert.ok(above > 60, `It must still rain outside and above (${above} drops)`);
    }
    pass('CubeCraft: painted blocks, special shapes, complete darkness, light and rain shelter');
} catch (err) {
    fail('CubeCraft blocks, light and rain', err);
}

try { // One netherite, the dragon, Code rules
    const { sandbox, run, reg, CC, Core } = bootCraft();
    const known = new Set(Object.keys(Core.ITEMS));
    for (const r of Core.RECIPES) for (const k of [r.out, ...Object.keys(r.cost)]) assert.ok(known.has(k), `Recipe ${r.id} uses the unknown item ${k}`);
    // every netherite tool: you can craft it, and it is better than the diamond one
    for (const kind of ['pick', 'axe', 'shovel', 'hoe', 'sword']) { const best = Core.ITEMS[`netherite_${kind}`], dia = Core.ITEMS[`diamond_${kind}`]; assert.ok(best && dia && best.tier === 5 && best.speed > dia.speed && best.dmg >= dia.dmg, kind); assert.ok(Core.RECIPES.some((r) => r.out === `netherite_${kind}` && r.cost.b_113 && r.cost[`diamond_${kind}`]), kind); for (const t of ['wood', 'stone', 'iron', 'diamond']) assert.ok(Core.RECIPES.some((r) => r.out === `${t}_${kind}`), `${t} ${kind}`); }
    assert.equal(new Set(Core.RECIPES.map((r) => r.id)).size, Core.RECIPES.length, 'Every recipe has its own name');
    CC.makeWorld('Old', 'survival', 'normal');
    const old = JSON.parse(JSON.stringify(run('snapshotCurrentWorld()')));
    old.inv = { netherite: 3, netherite_ingot: 70, b_113: 5, diamond: 1 };
    old.hotbar = ['netherite_ingot', 'b_113', null, 'netherite', null, null, null, null, 'diamond'];
    old.survivalBag = [null, 'netherite'];
    old.chests = { 'overworld:1,2,3': [{ id: 'netherite_ingot', qty: 64 }, { id: 'diamond', qty: 2 }] };
    sandbox.__old = old;
    run('applyLoadedWorldRecord(global.__old)');
    assert.deepEqual({ ...run('inv') }, { b_113: 78, diamond: 1 }, 'Old kinds of netherite must be added up into the one Block of Netherite');
    assert.equal(run("chestStore['overworld:1,2,3'][0].id"), 'b_113', 'Netherite in old chests must become Blocks of Netherite');
    { const at = JSON.parse(run("(() => { const x = Math.floor(player.x) + 3, z = Math.floor(player.z) + 3, y = Math.floor(world.groundHeight(x + 0.5, z + 0.5)); world.set(x, y - 1, z, 1); world.set(x, y, z, 0); return JSON.stringify([x, y, z]); })()")); run(`hoeAt({ hit: { x: ${at[0]}, y: ${at[1] - 1}, z: ${at[2]}, id: 1 } })`); assert.equal(run(`world.get(${at.join()})`), 164, 'A hoe makes a wheat field'); }
    const levelBefore = run('xpLevel');
    run("mobs.push({ type: 'dragon', x: 0, y: 80, z: 0, hp: 1, maxHp: 40 }); handleMobDeath(mobs[mobs.length - 1], mobs.length - 1)");
    reg._testStep(0.05);
    assert.ok(run('xpLevel') >= levelBefore + 100, `Beating the Ender Dragon must give 100 levels (${levelBefore} -> ${run('xpLevel')})`);
    assert.equal(run('snapshotCurrentWorld().xpLevel'), run('xpLevel'), 'Levels must be saved with the world');
    // 💻 Code rules change the land, never your buildings, and "reset" brings the old land back
    const W = run('world'), look = () => { const out = []; for (let x = -18; x <= 18; x += 4) for (let z = -18; z <= 18; z += 4) for (let y = 56; y < 104; y += 2) out.push(W.get(x, y, z)); return out.join(); };
    for (let x = 8; x < 11; x++) for (let z = 8; z < 11; z++) W.set(x, 104, z, 6);
    const before = look(), house = () => [8, 9, 10].every(x => [8, 9, 10].every(z => W.get(x, 104, z) === 6)), editsBefore = run('world.edits.size');
    for (const rule of ['make the world flat', 'no more trees', 'whole world is water', 'no more water']) { reg._testRunCode(rule); reg._testStep(0.05); assert.ok(house(), `"${rule}" must not touch your house`); assert.notEqual(look(), before, `"${rule}" must change the land`); }
    reg._testRunCode('make the world flat');
    assert.ok(run('world.edits.size') < editsBefore + 40, 'A Code rule must be saved as a rule, not as thousands of changed blocks');
    assert.equal(run('snapshotCurrentWorld().codeRules && snapshotCurrentWorld().codeRules.land'), 'flat', 'Code rules must be saved with their world');
    CC.makeWorld('Other', 'survival', 'normal');
    assert.equal(run('codeRules.land || ""'), '', 'A new world must start without Code rules');
    // ⛓️ Mob Spawner: only Creative players choose the mob, and the choice is saved with the world
    run('world').set(4, 90, 4, 161);
    const mob = () => run('getSpawnerEntry(4, 90, 4).mobType'), own = mob();
    const tap = () => run('placeOrUseAction({ hit: { x: 4, y: 90, z: 4, id: 161 }, prev: { x: 4, y: 91, z: 4 } }, true, null)');
    assert.equal(tap(), false, 'Tapping a Mob Spawner in Survival must do nothing');
    assert.equal(CC.cycleSpawner(4, 90, 4, 'blaze'), false, 'Survival must refuse every way to change a Mob Spawner');
    assert.equal(mob(), own, 'A Mob Spawner must keep its own mob in Survival');
    CC.setMode('creative');
    assert.equal(tap(), true, 'Creative players must be able to choose the mob');
    assert.notEqual(mob(), own, 'Every tap in Creative must pick the next mob');
    run("creativeHotbar[selectedSlot] = 'egg_cow'"); tap();
    assert.equal(mob(), 'cow', 'A Spawn Egg in the hand must pick exactly that mob');
    CC.setMode('survival'); tap();
    assert.equal(mob(), 'cow', 'The choice of a Creative player must stay in Survival');
    sandbox.__old = JSON.parse(JSON.stringify(run('snapshotCurrentWorld()')));
    run('spawnerConfig.clear(); applyLoadedWorldRecord(global.__old)');
    assert.equal(mob(), 'cow', 'The chosen mob must be saved with the world');
    // ☠️ The outbreak starts with an animal: a Villager would take it away when the village is left behind
    run("mobs.length = 0; for (const [type, d] of [['villager', 2], ['pig', 9], ['cow', 14]]) mobs.push({ type, face: 'normal', x: player.x + d, y: player.y, z: player.z, hp: 5, maxHp: 5 }); setHorrorAnimals(true)");
    assert.equal(run("mobs.filter((m) => m.horrorAnimal).map((m) => m.type).join()"), 'pig', 'The nearest animal must be the first horror animal, not a Villager');
    pass('CubeCraft: one netherite (old saves too), 100 dragon levels, Code rules that keep your buildings, Mob Spawner choice in Creative only');
} catch (err) {
    fail('CubeCraft netherite, dragon and Code rules', err);
}

try { // Ghasts, walking animals and their bodies
    const { run, reg, CC } = bootCraft();
    CC.makeWorld('Mobs', 'survival', 'normal');
    const W = run('world'), P = run('player');
    for (let x = -30; x <= 30; x++) for (let z = -30; z <= 30; z++) { W.set(x, 119, z, 3); }
    const ready = () => { run("mode = 'survival'; difficulty = 'normal'; godMode = opMode = flyMode = false; paused = false; active = true; mobs.length = 0; arrows.length = 0; hearts = MAX_HEARTS; hurtCd = 0"); Object.assign(P, { x: 0.5, y: 120, z: 0.5, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0.1, grounded: true }); };
    const ghast = (dx, dy, dz, shootCd = 0.2) => { run(`mobs.push({ type: 'ghast', face: 'normal', x: ${0.5 + dx}, y: ${120 + dy}, z: ${0.5 + dz}, hoverBaseY: ${120 + dy}, yaw: 0, hp: 10, maxHp: 10, timer: 2, hurt: 0, shootCd: ${shootCd}, firingT: 0 })`); const m = run('mobs[mobs.length - 1]'); P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy + 2.6 - 1.52, Math.hypot(dx, dz)); return m; };
    const step = (n, until) => { for (let i = 0; i < n; i++) { run('update(0.05)'); if (until && until()) return true; } return !until; };
    ready(); ghast(0, 9, -20);
    assert.ok(step(60, () => run("arrows.some((a) => a.owner === 'ghast')")), 'A Ghast must shoot fireballs');
    assert.equal(run('bounceGhastBall()'), false, 'A fireball far away cannot be pressed yet');
    assert.ok(step(80, () => run('hearts < MAX_HEARTS')), 'A fireball that you do not press must hurt');
    ready(); ghast(0, 9, -20); step(60, () => run('arrows.length > 0'));
    assert.ok(step(80, () => run('Boolean(ghastBallInReach())')), 'The fireball must come close enough to press');
    assert.equal(run('bounceGhastBall()'), true, 'Pressing the fireball just before it touches you must bounce it back');
    assert.ok(step(60, () => !run("mobs.some((m) => m.type === 'ghast')")), 'The bounced fireball must one-shot its Ghast');
    assert.equal(run('hearts'), run('MAX_HEARTS'), 'A bounced fireball must not hurt you');
    ready(); ghast(0, 1, -12, 99);
    run("arrows.push({ x: 0.5, y: 121.5, z: 0.5, vx: 0, vy: 3, vz: -34, owner: 'player', dmg: 4, life: 3 })");
    assert.ok(step(20, () => !run("mobs.some((m) => m.type === 'ghast')")), 'One arrow must beat a Ghast');
    // 🐾 Animals walk to places: they travel, step over single blocks and never spin around
    ready(); run("mode = 'creative'; difficulty = 'peaceful'; flyMode = true; Object.assign(player, { x: 0.5, y: 160, z: 0.5 })");
    for (let x = -30; x <= 30; x += 6) for (let z = -30; z <= 30; z++) W.set(x, 120, z, 3); // long steps, one block high
    const herd = ['pig', 'cow', 'sheep', 'chicken', 'wolf', 'horse'].flatMap((type, i) => [0, 1].map((k) => run(`mobs.push({ type: '${type}', face: 'normal', x: ${-10 + i * 4 + 0.5}, y: ${(-10 + i * 4) % 6 === 0 ? 121 : 120}, z: ${k * 8 - 3.5}, yaw: ${i}, hp: 10, maxHp: 10, timer: 1, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, biteCd: 0, colorVariant: ${i} }); mobs[mobs.length - 1]`)));
    const notes = herd.map((m) => ({ m, x0: m.x, z0: m.z, x: m.x, z: m.z, yaw: m.yaw, path: 0, far: 0, turned: 0, jerk: 0 }));
    for (let i = 0; i < 800; i++) {
        run('updateMobs(0.05)');
        for (const n of notes) {
            const turn = Math.abs(Math.atan2(Math.sin(n.m.yaw - n.yaw), Math.cos(n.m.yaw - n.yaw)));
            n.path += Math.hypot(n.m.x - n.x, n.m.z - n.z); n.turned += turn; if (turn > 0.5) n.jerk++;
            n.far = Math.max(n.far, Math.hypot(n.m.x - n.x0, n.m.z - n.z0));
            Object.assign(n, { x: n.m.x, z: n.m.z, yaw: n.m.yaw });
        }
    }
    const average = (k) => notes.reduce((a, n) => a + n[k], 0) / notes.length;
    assert.ok(average('path') > 7 && average('far') > 4, `Animals must travel to places (walked ${average('path').toFixed(1)}, got ${average('far').toFixed(1)} blocks away in 40 s)`);
    assert.ok(average('turned') / average('path') < 1.6, `Animals must not walk in circles (${(average('turned') / average('path')).toFixed(2)} radians per block)`);
    assert.equal(notes.reduce((a, n) => a + n.jerk, 0), 0, 'Animals must turn smoothly');
    // 🐄 Bodies: every species and breed is one closed, finite, detailed model whose legs move
    const Kit = run('AnimalKit');
    // (the big parts of the park have the name of a ride as their look, so they have no breeds and no horror look)
    for (const species of Object.keys(Kit.SPECIES).filter((k) => !k.startsWith('park_'))) for (const look of [...Array(Kit.SPECIES[species].breeds).keys(), 'horror', ...Object.keys(Kit.SPECIES[species].extras || {}).filter((k) => k.startsWith('shorn'))]) {
        const body = Kit.build(species, look), num = new Float32Array(body.data);
        assert.ok(body.verts > 900 && body.verts < 65536, `${species} ${look} must be detailed (${body.verts} corners)`);
        const kind = Kit.SPECIES[species], limit = Math.max(4, kind.reach || 0, 2 * Math.max(...kind.pivots.flat().map(Math.abs))); let far = 0;
        for (let v = 0; v < body.verts; v++) for (let k = 0; k < 3; k++) { const d = Math.abs(num[v * 8 + k]); if (!(d <= far)) far = d; }
        assert.ok(far < limit, `${species} ${look}: a corner flies away (${far} of ${limit})`);
    }
    pass('CubeCraft: Ghast fireballs (press to bounce back, arrows one-shot), animals that walk to places, detailed animal bodies');
} catch (err) {
    fail('CubeCraft Ghasts and animals', err);
}

try { // things on the ground: drops, tossing, dying, level orbs, saving, playing with a friend
    const { run, reg, CC, sandbox } = bootCraft();
    CC.makeWorld('Drops', 'survival', 'peaceful');
    const W = run('world'), P = run('player'), things = () => run('thingsOf[dimension]'), inv = (k) => run(`inv['${k}'] || 0`);
    for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { W.set(x, 119, z, 3); for (let y = 120; y < 128; y++) W.set(x, y, z, 0); }
    const stand = (x, z) => { Object.assign(P, { x, y: 120.001, z, vx: 0, vy: 0, vz: 0, grounded: true, yaw: 0, pitch: 0 }); run('mobs.length = 0; mode = "survival"; godMode = opMode = flyMode = false'); };
    const step = (n = 60) => reg._testStepThings(0.05, n);
    // ⛏️ A mined block falls down, stays there, and comes with you only when you walk to it
    stand(0.5, 0.5); run('resetSurvivalInventory()');
    W.set(8, 120, 0, 3); reg._testBreakBlockAt(8, 120, 0); assert.equal(things().length, 0, 'Stone without a pickaxe drops nothing');
    W.set(8, 120, 0, 2); reg._testBreakBlockAt(8, 120, 0);
    const drop = run('BLOCKS[2].item');
    assert.equal(things().length, 1, 'A mined block must lie on the ground'); assert.equal(inv(drop), 0, 'It must not jump into the bag from far away');
    step(200);
    assert.ok(things().length === 1 && things()[0].rest && things()[0].y === 120, 'It must rest on the ground and stay there');
    stand(7, 0.5); step(20);
    assert.equal(inv(drop), 1, 'Walking to it must pick it up'); assert.equal(things().length, 0, 'and it is gone from the ground');
    // A wall between you and the thing keeps it there; a hole under it makes it fall
    stand(0.5, 0.5); for (let y = 120; y < 124; y++) for (let z = -4; z <= 4; z++) W.set(1, y, z, 3);
    reg._testDropThing('coal', 1, 2.3, 120.2, 0.5, { vx: 0, vz: 0 }); step(60);
    assert.equal(inv('coal'), 0, 'Things behind a wall must stay there');
    for (let y = 120; y < 124; y++) for (let z = -4; z <= 4; z++) W.set(1, y, z, 0); step(20);
    assert.equal(inv('coal'), 1, 'Without the wall it can be picked up');
    reg._testDropThing('coal', 2, 9.5, 120.1, 0.5, { vx: 0, vz: 0 }); step(30); W.set(9, 119, 0, 0); W.set(9, 118, 0, 3); step(40);
    assert.equal(things()[0].y, 119, 'A thing must fall when its block is gone'); W.set(9, 119, 0, 3); step(20);
    assert.ok(things()[0].y >= 120, 'A block put on it must push it out'); things().length = 0;
    // 🌊 floats on water and on lava
    for (const [id, name] of [[8, 'water'], [25, 'lava']]) {
        for (let x = 5; x <= 9; x++) for (let z = 5; z <= 9; z++) W.set(x, 119, z, id);
        reg._testDropThing('coal', 1, 7.5, 121, 7.5, { vx: 0, vz: 0 }); step(200);
        assert.ok(things().length === 1 && things()[0].y > 119.4 && things()[0].y < 120.1, `Things must float on ${name} (y ${things()[0] && things()[0].y})`); things().length = 0;
    }
    for (let x = 5; x <= 9; x++) for (let z = 5; z <= 9; z++) W.set(x, 119, z, 3);
    // 🫳 Tossing: it flies away, it stays, and you get it when you come back
    stand(0.5, 0.5); run('resetSurvivalInventory()'); reg._testGiveAndSelect('coal', 5);
    assert.equal(reg._testToss(false), true, 'Tossing must work'); assert.equal(inv('coal'), 4, 'One is gone from the bag');
    step(200);
    assert.ok(things().length === 1 && things()[0].z < -1.5, 'It must land in front of you and stay there');
    assert.equal(inv('coal'), 4); reg._testToss(true); assert.equal(inv('coal'), 0, 'Shift+Q must toss all'); step(100);
    assert.equal(reg._testToss(false), false, 'An empty hand tosses nothing');
    stand(things()[0].x, things()[0].z); step(40); assert.equal(inv('coal'), 5, 'You must get them back');
    // At your feet it stays too, until you walked away
    stand(0.5, 0.5); P.pitch = -1.55; reg._testToss(true); step(60); assert.equal(inv('coal'), 0, 'Tossed at your feet it must stay on the ground');
    stand(4.5, 0.5); step(4); stand(0.5, 0.5); step(30); assert.equal(inv('coal'), 5); 
    // 📦 A chest spills everything
    W.set(6, 120, 0, 29); run("ensureChestSlots(6, 120, 0)[3] = { id: 'diamond', qty: 7 }"); reg._testBreakBlockAt(6, 120, 0);
    assert.ok(things().some((t) => t.id === 'diamond' && t.qty === 7), 'A broken chest must drop its things');
    assert.ok(run('ensureChestSlots(6, 120, 0)').every((s) => !s), 'and is empty afterwards'); reg._testCollectDrops();
    // 💀 Dying: everything stays there, levels too
    stand(-6.5, -6.5); step(5); run("resetSurvivalInventory(); addItem('diamond', 3); addItem('stone_pick' in ITEMS ? 'stone_pick' : 'coal', 1); addItem('dirt' in ITEMS ? 'dirt' : 'b_2', 40)");
    run("survivalHotbar[0] = null; survivalHotbar[7] = 'diamond'; equippedArmor.helmet = Object.keys(ITEMS).find((k) => ITEMS[k].armorSlot === 'helmet'); recomputeArmor(); xpLevel = 100; xp = 5; bestLevel = 100");
    const had = JSON.stringify(run('Object.entries(inv).sort()')), helmet = run('equippedArmor.helmet');
    reg._testDamage(99, '🧪 TEST!');
    assert.equal(run('Object.keys(inv).length'), 0, 'Dying must empty the bag'); assert.equal(run('xpLevel'), 0, 'and take the levels'); assert.equal(run('equippedArmor.helmet'), null, 'and the armor');
    assert.equal(run('hearts'), run('MAX_HEARTS')); assert.ok(Math.hypot(P.x + 6.5, P.z + 6.5) > 5, 'You wake up at home');
    const orbs = things().filter((t) => t.id === 'orb'); assert.ok(orbs.length >= 20, 'The levels must lie there as green dots');
    step(200); const pile = reg._testLostPile();
    assert.ok(pile && Math.hypot(pile.x + 6.5, pile.z + 6.5) < 8 && pile.dist > 1, 'The arrow must lead to the pile');
    // 💾 It waits also after saving and loading
    const before = things().length; run('applyLoadedWorldRecord(JSON.parse(JSON.stringify(snapshotCurrentWorld())))');
    assert.equal(things().length, before, 'Things must be saved with the world');
    const P2 = run('player'); run('mode = "survival"; mobs.length = 0');
    for (let i = 0; i < 40 && reg._testLostPile(); i++) { const p = reg._testLostPile(); Object.assign(P2, { x: p.x, y: p.y, z: p.z }); step(30); }
    assert.equal(reg._testLostPile(), null, 'Everything must be found again');
    assert.equal(JSON.stringify(run('Object.entries(inv).sort()')), had, 'You must get back exactly what you had');
    assert.equal(run('xpLevel'), 100, 'and all your levels'); assert.equal(run('Math.round(xp)'), 5); assert.equal(run('equippedArmor.helmet'), helmet, 'Your helmet is worn again');
    assert.equal(run("survivalHotbar[7]"), 'diamond', 'Items go back to their old slot');
    // 🎒 Code rule: keep my items
    run("runCodeCommand('keep my items')"); reg._testDamage(99, 'TEST'); assert.equal(inv('diamond'), 3, '"keep my items" must keep them');
    run("runCodeCommand('drop my items')"); assert.equal(run('codeRules.keepItems'), false);
    // 🔥 Dying in the Nether: you wake up in the Overworld, your things wait in the Nether, a save made there is fine
    reg._testTravelDimension('nether'); const spot = run('snapshotCurrentWorld().p'); assert.ok(spot.y > 40, `A world saved in the Nether must load on the Overworld ground (y ${spot.y})`);
    run('difficulty = "peaceful"; mobs.length = 0; mode = "survival"'); reg._testDamage(99, 'TEST'); step(1);
    assert.equal(run('dimension'), 'overworld', 'You must wake up in the Overworld'); assert.equal(reg._testLostPile().dim, 'nether', 'and see where your things wait');
    // Nothing falls out of the world, and old leftovers are limited while lost things stay
    run('clearThings()'); for (let i = 0; i < 600; i++) reg._testDropThing('coal', 1, i, 120, 0); reg._testDropThing('coal', 1, 0, 120, 0, { keep: true }); assert.ok(things().length <= 421, 'Leftovers must be limited'); assert.ok(things().some((t) => t.keep));
    assert.equal(reg._testDropThing('constructor', 1, 0, 0, 0), null); assert.equal(reg._testDropThing('coal', NaN, 0, 0, 0), null);
    // 🌐 A friend sees a tossed item and whoever takes it first has it
    run("clearThings(); onlineActive = true; onlineRole = 'guest'; onlineSlot = 1"); 
    run("receiveThings([['a', 'toss', 'g1', 'overworld', 'coal', 2, 0, 120, 0, 0, 0, 0], ['b', 'pile', 'g2', 'overworld', 1, 120, 1, [['diamond', 2], ['orb', 9]]], ['c', 'toss', 'g3', '__proto__', 'coal', 1, 0, 0, 0, 0, 0, 0], ['a', 'toss', 'g1', 'overworld', 'coal', 2, 0, 120, 0, 0, 0, 0]])");
    assert.equal(things().length, 3, 'Each event must count once'); run("receiveThings([['d', 'take', 'g1']])"); assert.equal(things().length, 2);
    run("onlineActive = false; onlineRole = 'none'");
    // an animal in creative gives nothing, in survival it does
    for (const [how, some] of [['creative', false], ['survival', true]]) { run(`clearThings(); mode = '${how}'`); const xp = run('xpLevel * 100000 + xp'); run("mobs.push({ type: 'cow', x: player.x + 3, y: player.y, z: player.z, hp: 0, maxHp: 10 }); handleMobDeath(mobs[mobs.length - 1], mobs.length - 1)"); assert.equal(things().length > 0, some, `A cow in ${how} mode`); if (!some) assert.equal(run('xpLevel * 100000 + xp'), xp); } run('clearThings()');
    for (let i = 0; i < 3; i++) run('render3D(); renderHUD()');
    pass('CubeCraft: mined blocks drop, items can be tossed, everything waits where you died (saved, in every dimension, online)');
} catch (err) {
    fail('CubeCraft things on the ground', err);
}

try { // the new monsters, the people of Haunted Mode, and the Shears
    const { run, reg, CC } = bootCraft();
    CC.makeWorld('Night', 'survival', 'normal');
    const W = run('world'), P = run('player'), inv = (k) => run(`inv['${k}'] || 0`);
    for (let x = -34; x <= 34; x++) for (let z = -34; z <= 34; z++) { W.set(x, 119, z, 1); for (let y = 120; y < 126; y++) W.set(x, y, z, 0); }
    const ready = (more = '') => { run(`mode = 'survival'; difficulty = 'normal'; godMode = opMode = flyMode = false; paused = false; active = true; mobs.length = 0; arrows.length = 0; hearts = MAX_HEARTS; hurtCd = 0; ${more}`); Object.assign(P, { x: 0.5, y: 120, z: 0.5, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, grounded: true }); };
    const put = (type, x, z, more = '{}') => run(`(() => { const m = Object.assign({ type: '${type}', face: 'normal', x: ${x}, y: 120, z: ${z}, yaw: 0, hp: 10, maxHp: 10, timer: 9, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, biteCd: 0, shootCd: 9, tpCd: 9 }, ${more}); mobs.push(m); return m; })()`);
    // 🧟 every monster is drawn with a body of its own, awake, hurt and near
    const kinds = ['zombie', 'skeleton', 'wither_skeleton', 'piglin', 'zombified_piglin', 'piglin_brute', 'enderman', 'creeper', 'villager', 'door_watcher', 'ghost', 'horror_boss', 'spider', 'horror_spider', 'dragon', 'ghast', 'wither', 'blaze', 'magma_cube', 'hoglin', 'strider', 'warden', 'godzilla', 'kraken', 'pale_lady', 'dark_clown', 'sack_man', 'cracked_doll', 'crawler'];
    run("animalProg = {}; drawAnimals = () => {}; setScaryLevel('hard')"); // this test computer has no graphics card: look at the list of bodies
    for (const type of kinds) {
        ready(); const m = put(type, 0.5, -9); run('render3D()'); m.hurt = 0.3; m.x += 0.4; run('render3D()');
        assert.ok(run('animalQueue').some((q) => q.species === type), `${type} must be drawn with its own body`);
        assert.ok(run('animalQueue').every((q) => [q.at.x, q.at.y, q.at.z, q.at.yaw, ...Object.values(q.a).filter((n) => typeof n === 'number')].every(Number.isFinite)), `${type} must move with real numbers`);
    }
    // 🕷️ the webs of the Horror Spider must start at the front of her drawn head
    ready(); put('horror_spider', 0.5, 0.5, '{ height: 132 }'); const mouth = run('spiderMouthPos(mobs[0])'), size = run('bodyLook(mobs[0], 0).scale'), spider = run("AnimalKit.build('horror_spider', 0)"), corner = new Float32Array(spider.data);
    let front = 0; for (let v = 0; v < spider.verts; v++) if (Math.abs(corner[v * 8]) * size < 12 && Math.abs(corner[v * 8 + 1] * size - (mouth.y - 120)) < 20) front = Math.max(front, corner[v * 8 + 2] * size);
    assert.ok(Math.abs(front - (mouth.z - 0.5)) < 24, `The webs must start at her mouth (head front ${front.toFixed(0)}, webs from ${(mouth.z - 0.5).toFixed(0)})`);
    // 🎬 Haunted Mode: the people come, scare, never too many, and go when it is over
    // 🎃 Easy (for kids): friendly toy monsters, nobody from a horror film, no scares, no fog
    ready(); run("setScaryLevel('easy'); toggleHauntedMode(true); mobs.length = 0"); for (let i = 0; i < 500; i++) { run('hearts = MAX_HEARTS; hurtCd = 0; update(0.1)'); assert.equal(run('mobs.filter((m) => isNightmare(m.type)).length'), 0, 'No nightmare people on Easy'); }
    assert.equal(run("nightmare.catchCd = 0; jumpScare('ghost')"), false, 'No jump scares on Easy'); assert.equal(run('nightmareRoom()'), false); assert.equal(run('nightmare.fog'), 0);
    for (const type of ['ghost', 'horror_boss', 'horror_spider', 'door_watcher', 'dark_clown', 'cow', 'villager']) {
        ready(); run('hauntedMode = true; animalProg = {}; drawAnimals = () => {}'); put(type, 0.5, -9, "{ horrorAnimal: " + (type === 'cow' || type === 'villager') + ", profession: 'farmer', height: 7.5 }"); run('dynFloatLen = 0; render3D()');
        assert.ok(!run('animalQueue').some((d) => d.species === type), `${type} must be a friendly toy on Easy`);
    }
    assert.equal(run("bodyLook({ type: 'zombie' }, 1).look"), 1, 'Zombies keep their friendly look on Easy');
    { run('hauntedMode = true; doorWatcher = null; mobs.length = 0'); const had = run("inv.golden_apple || 0"); run('spawnDoorWatcher(2, 120, 2)'); assert.equal(run('mobs.length'), 1); for (let i = 0; i < 30; i++) run('updateDoorKnock(0.1)'); assert.equal(run('mobs.filter((m) => m.type === "door_watcher").length'), 0, 'The visitor goes home'); assert.equal(run("inv.golden_apple || 0"), had + 1, 'and leaves a present'); run('hauntedMode = false'); }
    ready(); run("setScaryLevel('hard'); toggleHauntedMode(true); mobs.length = 0"); let most = 0; const met = new Set();
    for (let i = 0; i < 1500; i++) { run('hearts = MAX_HEARTS; hurtCd = 0; update(0.1)'); const here = run('mobs.filter((m) => NIGHTMARE_PEOPLE[m.type] && !m.sight && m.guard === undefined).map((m) => m.type)'); most = Math.max(most, here.length); here.forEach((t) => met.add(t)); if (i % 60 === 0) { P.yaw += 1.1; run('render3D(); renderHUD()'); } }
    assert.ok(met.size >= 3, `Different people must come in Haunted Mode (met ${[...met]})`); assert.ok(most <= 3, `Never more than three around you at once (${most})`);
    for (const type of ['pale_lady', 'dark_clown', 'sack_man', 'cracked_doll', 'crawler', 'door_watcher']) {
        run('nightmare.catchCd = 0'); assert.equal(run(`jumpScare('${type}')`), true, `${type} must scare`); run('render3D(); renderHUD()');
        assert.equal(run('animalQueue[0].species'), type, 'The face must fill the screen'); assert.equal(run(`jumpScare('${type}')`), false, 'Two scares must not follow at once');
    }
    run("setScaryLevel('easy')"); assert.equal(run('mobs.filter((m) => NIGHTMARE_PEOPLE[m.type]).length'), 0, 'Easy sends them away at once'); run("setScaryLevel('hard')");
    run('toggleHauntedMode(false)'); run('update(0.1)');
    assert.equal(run('mobs.filter((m) => NIGHTMARE_PEOPLE[m.type]).length'), 0, 'They must be gone without Haunted Mode'); assert.equal(run('nightmare.faceT'), 0);
    ready("difficulty = 'peaceful'"); for (let i = 0; i < 400; i++) run('update(0.1)');
    assert.equal(run('mobs.filter((m) => NIGHTMARE_PEOPLE[m.type]).length'), 0, 'They must never come in a normal world');
    // 🐺 A wolf hunts a sheep; it can catch it, but most sheep escape
    for (let x = -34; x <= 34; x++) for (let z = -34; z <= 34; z++) { W.set(x, 119, z, 1); for (let y = 120; y < 126; y++) W.set(x, y, z, 0); } // a castle may stand here since Haunted Mode
    let caught = 0, escaped = 0, chased = 0;
    for (let n = 0; n < 36; n++) {
        ready("difficulty = 'normal'"); run('mobs.length = 0; hauntedMode = false'); Object.assign(P, { x: 14.5, z: 14.5 }); put('wolf', 0.5, 0.5, '{ huntRest: 0 }'); put('sheep', 7.5, 3.5); let dead = false, ran = false;
        for (let i = 0; i < 400 && !dead; i++) { run('updateMobs(0.05); elapsed += 0.05'); const s = run('mobs.find((m) => m.type === "sheep")'); if (!s) dead = true; else if (s.scared > 0) ran = true; }
        if (ran || dead) chased++; if (dead) caught++; else escaped++;
    }
    assert.ok(chased >= 16, `Wolves must hunt sheep (${chased} of 36, ${run('JSON.stringify([dimension, difficulty, mobs.map((m) => [m.type, m.x, m.y, m.z, m.huntRest, m.horrorAnimal, m.angry, m.tamed])])')})`); assert.ok(caught >= 1 && escaped > caught, `Some are caught, most escape (${caught} caught, ${escaped} escaped)`);
    // 🧟🧑‍🌾 A zombie turns a villager into a villager zombie, an apple heals it
    ready("difficulty = 'normal'"); run('mobs.length = 0; hauntedMode = false; dayPhase = 0.7'); Object.assign(P, { x: 20.5, z: 0.5 }); put('zombie', 0.5, 0.5); const folk = put('villager', 5.5, 0.5, "{ profession: 'librarian', homeX: 5.5, homeZ: 0.5 }");
    let turned = 0; for (let i = 0; i < 900 && !turned; i++) { run('updateMobs(0.05); elapsed += 0.05'); if (folk.villagerZombie) turned = i; }
    assert.ok(turned > 0, 'The zombie must reach the villager'); assert.equal(folk.type, 'zombie'); assert.equal(folk.villagerZombie, 'librarian'); assert.deepEqual([run('bodyLook(mobs.find((m) => m.villagerZombie), 0).species'), run('bodyLook(mobs.find((m) => m.villagerZombie), 0).look')], ['villager', 'green1'], 'It must look like a villager zombie');
    run('inv.golden_apple = 2'); assert.equal(run("healVillagerZombie(mobs.find((m) => m.villagerZombie), 'golden_apple')"), true); assert.equal(folk.type, 'villager'); assert.equal(folk.profession, 'librarian'); assert.equal(run('inv.golden_apple'), 1, 'One apple is used');
    const zed = run('mobs.find((m) => m.type === "zombie")'); Object.assign(zed, { x: folk.x + 0.5, y: folk.y, z: folk.z }); for (let i = 0; i < 40; i++) run('updateMobs(0.05); elapsed += 0.05'); assert.equal(folk.type, 'villager', 'A healed villager is safe for a while');
    run('villagerToZombie(mobs.find((m) => m.type === "villager")); dayPhase = 0.2'); assert.equal(folk.type, 'zombie'); folk.hp = 10; for (let i = 0; i < 100; i++) run('updateMobs(0.05)'); assert.ok(!folk.sunBurning, 'Villager zombies do not burn'); run("difficulty = 'peaceful'; keepThePeace()"); assert.equal(folk.type, 'villager', 'On Peaceful everybody is healthy');
    // 🦠 horror infection by touch, also outside Haunted Mode
    ready("difficulty = 'normal'"); run('mobs.length = 0; hauntedMode = false; elapsed = 100'); put('cow', 0.5, 0.5, '{ horrorAnimal: true, infectedAt: 1 }'); const ill = put('villager', 1.2, 0.5, "{ profession: 'farmer', homeX: 1.2, homeZ: 0.5 }"); for (let i = 0; i < 20 && !ill.horrorAnimal; i++) run('updateMobs(0.05)'); assert.equal(ill.horrorAnimal, true, 'A villager must catch the infection by touch');
    // ✂️ Shears
    ready("difficulty = 'peaceful'"); run('resetSurvivalInventory(); clearThings()');
    assert.ok(run("RECIPES.some((r) => r.out === 'shears' && r.cost.iron === 2)"), 'Shears are made from 2 iron');
    let sheep = put('sheep', 0.5, -2.5, '{ colorVariant: 1 }'); reg._testGiveAndSelect('shears', 1); const hp = sheep.hp;
    assert.equal(run('shearSheep(mobs[0])'), true); const wool = () => run("thingsOf[dimension].filter((t) => t.id === 'wool').reduce((a, t) => a + t.qty, 0)");
    const first = wool(); assert.ok(first >= 1 && first <= 3, `Shearing gives 1 to 3 wool (${first})`); assert.equal(sheep.hp, hp, 'and never hurts'); assert.equal(sheep.sheared, true);
    assert.equal(run("bodyLook(mobs[0], 1).look"), 'shorn1', 'The sheep must have no wool on its body');
    run('shearSheep(mobs[0])'); assert.equal(wool(), first, 'A sheep without wool gives nothing');
    const saved = run('JSON.parse(JSON.stringify(snapshotCurrentWorld()))'); assert.ok(saved);
    Object.assign(P, { x: 20.5, z: 20.5 }); let ate = 0, eating = 0;
    for (let i = 0; i < 1600 && !ate; i++) { run('update(0.05)'); if (sheep.eating > 0) eating++; if (!sheep.sheared) ate = i; }
    assert.ok(ate > 0 && eating > 20, 'The sheep must put its head down and eat grass by itself');
    assert.ok([-1, 0, 1].some((a) => [-1, 0, 1].some((b) => W.get(Math.floor(sheep.x) + a, Math.floor(sheep.y + 0.01) - 1, Math.floor(sheep.z) + b) === 2)), 'The eaten grass is dirt now'); assert.equal(run('bodyLook(mobs.find((m) => m.type === "sheep"), 1).look'), 1, 'and the wool is back at once');
    ready("difficulty = 'peaceful'"); sheep = put('sheep', 0.5, -2.5, '{ sheared: true, eatWait: 0 }'); for (let x = -34; x <= 34; x++) for (let z = -34; z <= 34; z++) W.set(x, 119, z, 3);
    for (let i = 0; i < 200; i++) run('update(0.05)'); assert.equal(sheep.sheared, true, 'Without grass the wool must not grow');
    const lamb = put('sheep', 3.5, -2.5, '{ isBaby: true }'); run('shearSheep(mobs[mobs.length - 1])'); assert.ok(!lamb.sheared, 'Lambs keep their wool');
    // 🍃 leaves fall at once with Shears, not with a hand
    ready("difficulty = 'peaceful'"); run('mobs.length = 0'); const leafTime = (item) => { run('resetSurvivalInventory(); miningProgress = 0'); if (item) reg._testGiveAndSelect(item, 1); W.set(0, 121, -2, 5); let t = 0; while (W.get(0, 121, -2) === 5 && t < 100) { run("mineBtnHeld = true; update(0.05)"); t++; } run('mineBtnHeld = false'); return t; };
    const slow = leafTime(''), quick = leafTime('shears'); assert.ok(quick <= 2 && slow > quick + 2, `Shears must cut leaves at once (${quick} steps, by hand ${slow})`);
    // 🌊 the picture of the waves has no seam, and the water knows how deep it is
    const sea = run('paintWaves()'), N = run('WAVE_SIZE'), jump = (i, j) => Math.abs(sea[i * 4 + 2] - sea[j * 4 + 2]); let inside = 0, seam = 0;
    assert.equal(sea.length, N * N * 4); for (let q = 0; q < N; q++) { for (let x = 0; x < N - 1; x++) inside = Math.max(inside, jump(q * N + x, q * N + x + 1), jump(x * N + q, (x + 1) * N + q)); seam = Math.max(seam, jump(q * N, q * N + N - 1), jump(q, (N - 1) * N + q)); }
    assert.ok(inside > 3 && seam <= inside * 1.2, `The waves must repeat without a seam (${seam} at the edge, ${inside} inside)`);
    pass('CubeCraft: 29 new monster bodies, the people of Haunted Mode, Shears (wool, eating grass, leaves)');
} catch (err) {
    fail('CubeCraft monsters, Haunted Mode and Shears', err);
}

try { // the horror movie people never end, and most of them guard the castles
    const { run, reg, CC } = bootCraft();
    CC.makeWorld('Castle', 'survival', 'normal');
    const P = run('player'); run("mode = 'survival'; paused = false; active = true; animalProg = {}; drawAnimals = () => {}; setScaryLevel('hard'); toggleHauntedMode(true)");
    const W = run('world'), hc = run('worlds.overworld.hauntedCastles[0]'), go = (n) => { for (let i = 0; i < n; i++) run('hearts = MAX_HEARTS; hunger = MAX_HUNGER; hurtCd = 9; update(0.1)'); };
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) W.getChunk(Math.floor(hc.x / 16) + x, Math.floor(hc.z / 16) + z, true);
    const stay = () => { Object.assign(P, { x: hc.x + 0.5, y: hc.y + 1.001, z: hc.z + 56.5, vy: 0, yaw: Math.PI }); run('flyMode = false'); };
    for (let x = -3; x <= 4; x++) for (let z = 53; z <= 60; z++) { W.set(hc.x + x, hc.y, hc.z + z, 3); for (let y = 1; y < 5; y++) W.set(hc.x + x, hc.y + y, hc.z + z, 0); }
    stay();
    const guards = () => run('mobs.filter((m) => m.guard !== undefined)'), roam = () => run('mobs.filter((m) => isNightmare(m.type) && m.guard === undefined && !m.sight)');
    for (let i = 0; i < 160 && !(i > 60 && guards().length === 7); i++) { go(5); stay(); }
    assert.equal(guards().length, 7, 'Seven people must guard the castle'); assert.ok(guards().length > roam().length, 'Most of them are at the castle'); assert.ok(new Set(guards().map((m) => m.type)).size >= 4, 'of different kinds'); assert.equal(new Set(guards().map((m) => m.post)).size, 7, 'each at a post of its own');
    for (const m of guards()) assert.ok(Math.hypot(m.x - hc.x, m.z - hc.z) < 82 && Number.isFinite(m.x + m.y + m.z), 'A guard stays at the castle');
    // beat them again and again: there is always a next one
    for (let round = 0; round < 25; round++) {
        stay(); const before = guards().length, victim = guards()[0], coins = run('nightmare.beaten'); assert.ok(victim, 'There must always be a guard');
        run('handleMobDeath(mobs.find((m) => m.guard !== undefined), mobs.findIndex((m) => m.guard !== undefined))'); assert.equal(guards().length, before - 1); assert.equal(run('nightmare.beaten'), coins + 1); assert.ok(!run("thingsOf.overworld.some((t) => t.id === 'raw_meat')"), 'People drop no meat');
        for (let i = 0; i < 60 && guards().length < 7; i++) { go(5); stay(); } assert.ok(guards().length >= 7, `Another guard must come (round ${round}: ${guards().length})`);
    }
    // the ones around you come back quickly, too
    for (let i = 0; i < 200 && !roam().length; i++) { go(5); stay(); } assert.ok(roam().length);
    run('nightmare.nextT = 30; const q = mobs.find((m) => isNightmare(m.type) && m.guard === undefined && !m.sight); handleMobDeath(q, mobs.indexOf(q))'); assert.ok(run('nightmare.nextT') <= 2.5, 'The next one is already on its way');
    // a guard hunts you when it sees you, and goes back when you are gone
    const g = guards().find((m) => m.homeY > hc.y); Object.assign(g, { x: g.homeX, y: g.homeY, z: g.homeZ, alert: 0 }); Object.assign(P, { x: g.x + 3, y: g.y, z: g.z }); run('updateMobs(0.05)'); assert.ok(g.alert > 0, 'It must notice you'); stay(); P.y = 130; run('flyMode = true; mode = "creative"'); go(150); assert.equal(g.alert || 0, 0, 'It must calm down');
    run('mode = "survival"; toggleHauntedMode(false)'); assert.equal(run('mobs.filter((m) => isNightmare(m.type)).length'), 0, 'Without Haunted Mode everybody is gone'); go(60); assert.equal(run('mobs.filter((m) => isNightmare(m.type)).length'), 0);
    pass('CubeCraft: endless horror movie people, 7 guards at the Haunted Castle, each one is replaced at once');
} catch (err) {
    fail('CubeCraft castle guards', err);
}

try { // Peaceful, Easy, Normal and Hard are really different
    const { run, reg, CC } = bootCraft();
    CC.makeWorld('Rules', 'survival', 'normal');
    const W = run('world'), P = run('player');
    for (let x = -20; x <= 20; x++) for (let z = -20; z <= 20; z++) { W.set(x, 119, z, 3); for (let y = 120; y < 124; y++) W.set(x, y, z, 0); }
    const evil = ['zombie', 'skeleton', 'spider', 'creeper', 'enderman', 'warden', 'wither', 'blaze', 'ghast'];
    const ready = (d) => { run(`mode = 'survival'; godMode = opMode = flyMode = false; paused = false; active = true; mobs.length = 0; hearts = MAX_HEARTS; hurtCd = 0; hauntedMode = false`); CC.setDifficulty(d); Object.assign(P, { x: 0.5, y: 120, z: 0.5, vx: 0, vy: 0, vz: 0, grounded: true }); };
    const put = (type, more = '') => run(`mobs[mobs.push({ type: '${type}', x: 12.5, y: 120, z: 12.5, yaw: 0, hp: 10, maxHp: 10, hurt: 0, hopY: 0, hopVy: 0, fleeTimer: 0, shootCd: 9, tpCd: 9, biteCd: 9, timer: 9 ${more} }) - 1]`);
    // 🍖 raw food
    for (const [d, may] of [['peaceful', true], ['easy', true], ['normal', false], ['hard', false]]) for (const meat of ['raw_meat', 'raw_porkchop', 'raw_mutton', 'raw_chicken']) {
        ready(d); run('resetSurvivalInventory(); hunger = 2'); reg._testGiveAndSelect(meat, 2);
        assert.equal(run('startEatingHold(null)'), may, `${meat} on ${d}`); run('cancelEatingHold()');
        assert.equal(run('eatHeldFood()') !== false, may, `Eating ${meat} on ${d}`); assert.equal(run(`inv.${meat}`), may ? 1 : 2);
        if (may) assert.equal(run('hearts'), run('MAX_HEARTS'), 'Raw food must not hurt on ' + d);
        reg._testGiveAndSelect('steak', 1); run('hunger = 2'); assert.notEqual(run('eatHeldFood()'), false, 'Cooked meat is always fine');
    }
    for (const m of ['steak', 'cooked_porkchop', 'cooked_mutton', 'cooked_chicken']) assert.ok(run(`RECIPES.some((r) => r.out === '${m}')`), `${m} must be cookable`);
    // 🕊️ Peaceful: evil mobs go away, animals, villagers and your own spider stay
    ready('peaceful'); evil.forEach((t) => put(t)); for (const t of ['pig', 'villager', 'wolf']) put(t); put('spider', ', tamed: true');
    run('updateMobs(0.05)'); assert.equal(run('mobs.filter((m) => isHostileMob(m) && !m.tamed).map((m) => m.type).join()'), '', 'Only friendly mobs may stay on Peaceful'); // wild animals of the biome may walk in
    for (const t of ['pig', 'villager', 'wolf', 'spider']) assert.ok(run(`mobs.some((m) => m.type === '${t}' && (m.type !== 'spider' || m.tamed))`), `${t} must stay on Peaceful`);
    for (const t of evil) assert.ok(!run(`mobs.some((m) => m.type === '${t}' && !m.tamed)`), `${t} must go away on Peaceful`);
    run('isNight = true; dayPhase = 0.7; syncNightZombies(false)'); for (let i = 0; i < 100; i++) run('update(0.05)'); assert.equal(run('mobs.filter((m) => isHostileMob(m) && !m.tamed).length'), 0, 'and none may come at night');
    for (const d of ['easy', 'normal']) { ready(d); const z = put('zombie'); run('updateMobs(0.05)'); assert.equal(z.hp, 10, `Mobs keep their health on ${d}`); }
    // 💀 Hard: far stronger mobs, once each
    ready('hard'); const zombie = put('zombie'), ghast = put('ghast'), pig = put('pig'); run('updateMobs(0.05); updateMobs(0.05)');
    assert.equal(zombie.hp, 25, 'A Zombie on Hard has 2.5 times the health, and only once'); assert.equal(ghast.hp, 10); assert.equal(pig.hp, 10);
    const D = run('DIFFICULTIES'); assert.ok(D.hard.dmg >= 3 * D.normal.dmg && D.hard.speed > D.normal.speed && D.hard.maxZombies > 2 * D.normal.maxZombies);
    // one life
    ready('normal'); reg._testDamage(99, 'TEST'); assert.equal(run('gameOver'), false, 'On Normal you wake up again');
    ready('hard'); run('damagePlayer(99, "🧟 ZOMBIE!", true)'); assert.equal(run('gameOver'), true, 'On Hard the world is over'); const spot = run('player.x');
    CC.pause ? CC.pause() : run('togglePause()'); for (let i = 0; i < 20; i++) run('keys.KeyW = true; update(0.05)'); run('keys.KeyW = false');
    assert.equal(run('paused'), true, 'and cannot be played on'); assert.equal(run('player.x'), spot);
    const saved = JSON.parse(JSON.stringify(run('snapshotCurrentWorld()'))); assert.equal(saved.gameOver, true, 'It is saved'); 
    CC.makeWorld('Again', 'survival', 'hard'); assert.equal(run('gameOver'), false, 'A new world is a new life'); run('update(0.05)'); assert.equal(run('paused'), false);
    run(`applyLoadedWorldRecord(${JSON.stringify(saved)}); syncHUD()`); assert.equal(run('gameOver && paused'), true, 'Loading the old world does not give a second life');
    CC.makeWorld('Build', 'creative', 'hard'); run('damagePlayer(99, "TEST")'); assert.equal(run('gameOver'), false, 'Creative has no Game Over');
    pass('CubeCraft: Peaceful without evil mobs, raw food on Peaceful and Easy, cooking on Normal, strong mobs and one life on Hard');
} catch (err) {
    fail('CubeCraft difficulty rules', err);
}

try { // the Cube Portal and the Cube-a-Verse behind it
    const { run, reg, CC } = bootCraft();
    CC.makeWorld('Cubes', 'survival', 'normal');
    const W = run('world'), P = run('player'), go = (n, dt = 0.05) => { for (let i = 0; i < n; i++) run(`hunger = MAX_HUNGER; update(${dt})`); };
    for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { W.set(x, 119, z, 3); for (let y = 120; y < 128; y++) W.set(x, y, z, 0); }
    run("mobs.length = 0; mode = 'survival'; paused = false; active = true; flyMode = godMode = opMode = false");
    const frame = (z, id, corners = true) => { for (let x = -1; x <= 2; x++) for (let y = 120; y <= 124; y++) { const side = x === -1 || x === 2, end = y === 120 || y === 124; W.set(x, y, z, (side || end) && (corners || !(side && end)) ? id : 0); } };
    // 🔥 only a whole frame lights up, and each frame gets its own portal
    frame(-5, 20); W.set(2, 122, -5, 0); assert.equal(reg._testLightNetherPortal(0, 120, -5, 20), false, 'A frame with a hole must stay dark');
    frame(-5, 20); W.set(2, 122, -5, 16); assert.equal(reg._testLightNetherPortal(0, 120, -5, 20), false, 'Obsidian and trophies do not mix');
    frame(-5, 16); assert.equal(reg._testLightNetherPortal(0, 120, -5, 16), true); assert.equal(W.get(0, 121, -5), 153, 'Obsidian still opens the Nether');
    frame(-5, 20, false); reg._testGiveAndSelect('flint_steel', 1); reg._testMove(0.5, 120.001, -1.5, 0, -0.38);
    CC.place(); for (let x = 0; x <= 1; x++) for (let y = 121; y <= 123; y++) assert.equal(W.get(x, y, -5), 194, 'Flint & Steel on a Cube Trophy frame (corners optional) must open the Cube Portal');
    // 🚶 walk in
    run('portalCooldown = 0; overworldReturnPos = null'); Object.assign(P, { x: 0.5, y: 121.001, z: -4.5 }); go(1);
    assert.equal(run('dimension'), 'cube', 'Walking into the Cube Portal must lead to the Cube-a-Verse');
    const H = run('world'), land = run('CubeLand'), park = run('CubePark'); for (let x = -3; x <= 3; x++) for (let z = -15; z <= 3; z++) H.getChunk(x, z, true);
    assert.ok(Math.abs(P.x - 0.5) < 0.6 && P.y > 40.9 && P.y < 41.6, 'You must stand on the arrival square'); assert.equal(H.getBiomeAt(0, 0), 'cube_heaven');
    assert.equal(H.get(0, 43, 13), 194, 'The way home must stand behind you'); assert.equal(H.get(-1, 42, 13), 20);
    go(60); assert.equal(run('dimension'), 'cube', 'and you must not fall back through it');
    // 🗺️ the park: every way is free and every place has ground
    const solid = (x, y, z) => { H.getChunk(Math.floor(x / 16), Math.floor(z / 16), true); return reg._testIsSolid(x + 0.5, y + 0.5, z + 0.5); };
    for (let z = 5; z > -203; z--) { if (Math.hypot(0, z + 90) < 8) continue; for (const y of [41, 42, 45]) assert.ok(!solid(0, y, z), `The rainbow road to the throne must be free (${z})`); assert.ok(H.get(0, 40, z), `and have a floor (${z})`); }
    assert.ok(solid(25, 45, -181) && !solid(0, 45, -181), 'The castle wall is solid, its gate is open'); assert.equal(run('raycastVoxel(world, 25.5, 45.5, -170, 0, 0, -1, 14)'), null, 'You cannot mine the castle');
    assert.equal(H.set(25, 45, -181, 3), false, 'and not build into it'); assert.ok(solid(25, 45, -181));
    assert.equal(new Set(park.STATUES.map(([k]) => k)).size, 10, 'Ten different statues'); const kit = run('AnimalKit');
    for (const name of ['cube_statue', 'cube_shop', 'cube_pet', 'cube_kid', 'cube_adult', 'cube_chef', 'cube_god', 'cube_castle', 'cube_sign', 'ride_wheel']) assert.ok(kit.SPECIES[name], name);
    for (const [cx, cy, cz] of land.CHESTS) { H.getChunk(Math.floor(cx / 16), Math.floor(cz / 16), true); assert.equal(H.get(cx, cy, cz), 29); assert.ok(run(`ensureChestSlots(${cx}, ${cy}, ${cz})`).filter(Boolean).length >= 5, 'The treasure chest must be full'); }
    assert.ok(park.CROWD.length > 130 && park.PETS.length > 20, 'The park is full of visitors');
    for (const p of park.CROWD.concat(park.PETS)) for (let s = 0; s < p.way.len; s += 2.3) { const [x, z] = p.way.at(s); assert.ok(Math.hypot(x, z + 90) < park.R - 1 && !park.wallAt(Math.floor(x + 0.5), 41, Math.floor(z + 0.5)), `Nobody walks through a wall (${x.toFixed(1)}, ${z.toFixed(1)})`); }
    // 🎡 every ride: get on, move, stay in the park, get off on free ground
    for (const ride of park.RIDES) {
        const spot = []; for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) if (ride.zone(ride.at[0] + x, ride.at[1] + z)) spot.push([ride.at[0] + x, ride.at[1] + z]); assert.ok(spot.length > 10, `${ride.name} has an entrance`);
        const [sx, sz] = spot[spot.length >> 1]; Object.assign(P, { x: sx + 0.5, y: 41.001, z: sz + 0.5, vx: 0, vy: 0, vz: 0 }); run('player.ridingHorse = null; hearts = MAX_HEARTS'); go(16); assert.equal(run('parkSpot && parkSpot.ride && parkSpot.ride.id'), ride.id, `X must offer the ride ${ride.name}`);
        assert.ok(run('useParkSpot()')); assert.ok(run('Boolean(parkRide)')); const from = [P.x, P.y, P.z]; let far = 0, top = 0;
        for (let i = 0; i < 260 && run('Boolean(parkRide)'); i++) { go(1, 0.1); assert.ok([P.x, P.y, P.z, P.yaw, P.pitch].every(Number.isFinite)); assert.ok(Math.hypot(P.x, P.z + 90) < park.R && P.y > 39, `${ride.name} stays in the park`); far = Math.max(far, Math.hypot(P.x - from[0], P.y - from[1], P.z - from[2])); top = Math.max(top, P.y); }
        assert.ok(far > (ride.id === 'cups' ? 5 : 7), `${ride.name} must move you (${far.toFixed(1)})`); if (ride.id === 'coaster' || ride.id === 'drop' || ride.id === 'wheel') assert.ok(top > 72, `${ride.name} must go high (${top.toFixed(1)})`);
        if (run('Boolean(parkRide)')) run('exitSpiderAction()'); assert.equal(run('parkRide'), null); assert.ok(!solid(Math.floor(P.x), 41, Math.floor(P.z)) && H.get(Math.floor(P.x), 40, Math.floor(P.z)), `${ride.name}: you get off on free ground`); assert.equal(run('hearts'), run('MAX_HEARTS'));
    }
    assert.equal(run('parkPass().rides.length'), 20, 'Twenty stamps for twenty rides');
    // 🍕 the shops: one free snack, then you wait
    run('king.clock = 0; crooks.forEach((c) => { c.caught = true; })'); // no crook stands in front of a shop now
    for (const shop of park.SHOPS) {
        const [x, z] = park.toWorld(shop, 0, 5.6); Object.assign(P, { x: x + 0.5, y: 41.001, z: z + 0.5, vx: 0, vy: 0, vz: 0 }); go(14); assert.equal(run('parkSpot && parkSpot.shop && parkSpot.shop.name'), shop.name); assert.ok(run(`Boolean(ITEMS['${shop.gift}'])`));
        const had = run(`inv['${shop.gift}'] || 0`); const have = () => run(`inv['${shop.gift}'] || 0`) - had, t0 = run('elapsed'); const words = () => run('document.getElementById("cubecraft-status").textContent'), hot = ['BAKERY', 'PIZZA', 'BURGERS', 'POPCORN', 'DONUTS'].includes(shop.name); assert.ok(run('parkSpot.text').includes(hot ? 'ORDER' : 'GET')); run('useParkSpot(); useParkSpot()');
        if (hot) { assert.equal(have(), 0, 'The chef has to cook first'); assert.ok(/ready in 7 seconds/.test(words()), 'The chef says how long it takes'); while (!have() && run('elapsed') - t0 < 12) go(1); const took = run('elapsed') - t0; assert.ok(took >= 7 && took < 7.6, `${shop.name} must cook for 7 seconds (${took})`); }
        else { assert.equal(have(), 1, `${shop.name} has nothing to cook: you get it at once`); assert.ok(!/cook|chef/i.test(words() + run('findParkSpot().text')), `${shop.name} must not talk about cooking`); }
        go(10); assert.equal(have(), 1, `${shop.name} gives one snack`);
    }
    // 🧊✨ golden cubes, a talk, and the edge of the island
    const gold = run('inv.gold || 0'); for (const [x, z] of park.GOLD) { Object.assign(P, { x: x + 0.5, y: 41.001, z: z + 0.5, vx: 0, vy: 0, vz: 0 }); go(1); } assert.equal(run('parkPass().gold.length'), 12, 'All golden cubes can be found'); assert.equal(run('inv.gold'), gold + 24);
    run('for (const [p, f] of parkFolk) if (p.kind) { player.x = f.x; player.z = f.z; break; }'); P.y = 41.001; go(8); run('stepParkFolk(0); parkLookCd = 0; stepPark(0.01)'); assert.ok(!run('parkSpot') || !/HELLO|TALK/i.test(run('parkSpot.text')), 'Nobody has a hello button'); assert.ok(!/SAY HELLO \(X\)/i.test(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8')), 'The hello button is gone');
    Object.assign(P, { x: 400, y: 41.001, z: -90, vx: 0, vy: 0, vz: 0 }); go(2); assert.ok(Math.hypot(P.x, P.z + 90) < park.R - 1.4 && P.y > 40, 'You cannot fall off the island');
    // 🪶 light, soft and safe
    for (let i = 0; i < 40; i++) run('update(0.05)'); Object.assign(P, { x: 3.5, y: 41.001, z: -6.5, vy: 0 }); go(4); let high = 0; run('jumpBufferTimer = 0.2; coyoteTimer = 0.2'); for (let i = 0; i < 60; i++) { go(1, 0.03); high = Math.max(high, P.y); }
    assert.ok(high > 43.2 && high < 45, `You must jump high here (${(high - 41).toFixed(1)} blocks)`);
    run('hearts = MAX_HEARTS'); Object.assign(P, { x: 3.5, y: 100, z: -6.5, vy: 0 }); go(200); assert.ok(P.y < 42); assert.equal(run('hearts'), run('MAX_HEARTS'), 'Falling must not hurt');
    Object.assign(P, { x: park.STATUES[0][1] + 6.5, y: 41.2, z: park.STATUES[0][2] + 0.5, vy: 0 }); high = 0; for (let i = 0; i < 80; i++) { go(1, 0.03); high = Math.max(high, P.y); } assert.ok(high > 57.5, `A bounce pad must throw you to the top of the statues (${high.toFixed(1)})`);
    run('dayPhase = 0.7; isNight = true; syncNightZombies(false)'); go(100); assert.equal(run('mobs.filter(isHostileMob).length'), 0, 'No monster may come in here'); assert.ok(run("mobs.filter((m) => m.type === 'sheep' || m.type === 'horse').length") >= 3, 'Friendly animals live here');
    // 🎠 the pictures: real numbers, with every colour, and everybody is there
    Object.assign(P, { x: 0.5, y: 41.001, z: -60 }); run('animalProg = {}; animalQueue.length = 0; drawAnimals = () => {}; frustumPlanes24.fill(0); dynFloatLen = 0; drawCubeAVerse()'); const drawn = run('dynFloatLen'), arr = run('dynArr'), inks = new Set(); assert.ok(drawn > 20000 && drawn < 900000, `The sky must be full (${drawn})`);
    for (let i = 0; i < drawn; i++) assert.ok(Number.isFinite(arr[i]), 'only real numbers'); for (let i = 3; i < drawn; i += 6) inks.add([arr[i], arr[i + 1], arr[i + 2]].map((c) => c.toFixed(1)).join()); assert.ok(inks.size > 12);
    const shown = run('animalQueue.slice()'), seen = new Set(shown.map((q) => q.species)); for (const name of ['cube_island', 'cube_castle', 'cube_god', 'cube_sign', 'cube_shop', 'cube_statue', 'cube_fountain', 'cube_kid', 'cube_adult', 'cube_chef', 'cube_pet', 'ride_wheel', 'ride_carousel', 'ride_cups', 'coaster_track', 'coaster_car', 'ride_rockets', 'ride_drop', 'park_train', 'park_rails']) assert.ok(seen.has(name), `${name} must be drawn`);
    for (const q of shown) assert.ok([...kit.pose(q.species, q.at, q.a)].every(Number.isFinite), `${q.species} must stand on real numbers`);
    run('render3D(); renderHUD(); dynFloatLen = 0');
    // 💾 what you build here stays, and things on the ground too
    H.set(5, 45, 5, 12); const saved = JSON.parse(JSON.stringify(run('snapshotCurrentWorld()'))); assert.ok(saved.cubeEdits.some(([k, id]) => k === '5,45,5' && id === 12), 'Your blocks must be saved');
    assert.ok(Math.abs(saved.p.z + 4.5) < 4, 'A saved world starts again beside the portal in the Overworld');
    // 🏠 home again, and an animal can come along
    run('portalCooldown = 0'); Object.assign(P, { x: 0.5, y: 42.001, z: 13.5, vy: 0 }); go(1); assert.equal(run('dimension'), 'overworld', 'The portal must lead home'); assert.ok(Math.hypot(P.x - 0.5, P.z + 4.5) < 5, 'to the place where you went in');
    run("mobs.length = 0; mobs.push({ type: 'pig', x: 0.5, y: 121, z: -4.5, yaw: 0, hp: 3, maxHp: 3, hurt: 0, timer: 9 }); updateMobs(0.02)"); assert.ok(run("portalAnimalsByDim.cube.some((a) => a.type === 'pig')"), 'Animals can walk in, too');
    run("travelToDimension('cube')"); assert.ok(run("mobs.some((m) => m.type === 'pig')")); assert.ok(run('mobs.length') <= 7, 'Every visit must not add more animals'); run('world.getChunk(0, 0, true)'); assert.equal(run('world.get(5, 45, 5)'), 12);
    run('hearts = MAX_HEARTS'); const back = run('getRespawnPoint()'); assert.ok(back.y > 41 && back.y < 41.1 && back.x === 0.5);
    run(`applyLoadedWorldRecord(${JSON.stringify(saved)})`); assert.equal(run('dimension'), 'overworld'); run('worlds.cube.getChunk(0, 0, true)'); assert.equal(run('worlds.cube.get(5, 45, 5)'), 12, 'Loading must bring your cube buildings back');
    run(`applyLoadedWorldRecord(${JSON.stringify(Object.assign({}, saved, { cubeLand: undefined, cubeEdits: [['12,45,5', 12], ['25,45,-181', 0], ['0,40,-20', 0], ['0,43,-90', 7]] }))})`); assert.equal(run('worlds.cube.edits.size'), 1, 'A save from the old Cube Heaven keeps your blocks, but makes no holes in the park');
    pass('CubeCraft: the Cube Portal (trophy frame + Flint & Steel), the Cube-a-Verse with 20 rides, twelve lands, 10 shops, visitors, pets, the castle, 10 statues, golden cubes, light jumps, bounce pads, saving and the way home');
} catch (err) {
    fail('CubeCraft Cube Portal', err);
}
try { // the bigger park: twelve lands, twenty rides
    const { run, CC } = bootCraft(); CC.makeWorld('Big', 'survival', 'peaceful'); run("travelToDimension('cube'); mode = 'survival'; paused = false; active = true; flyMode = godMode = opMode = false");
    const P = run('player'), park = run('CubePark'), kit = run('AnimalKit'), H = run('world'); assert.equal(park.ZONES.length, 12); assert.equal(park.RIDES.length, 20); assert.equal(park.R, 250); assert.equal(new Set(park.RIDES.map((r) => r.id)).size, 20);
    // the lands do not touch each other, the promenade or the edge
    park.ZONES.forEach((a, i) => { assert.ok(Math.hypot(a.x, a.z + 90) + park.LANDR < park.R, `${a.id} is on the island`); assert.ok(Math.hypot(a.x, a.z + 90) - park.LANDR > park.PROM + 3, `${a.id} is outside the promenade`); park.ZONES.forEach((b, k) => { if (k > i) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > park.LANDR * 2, `${a.id} and ${b.id}`); }); });
    // every model fits into one body, near and far
    for (const z of park.ZONES) for (const look of [z.id, z.id + '_far']) { const m = kit.build('park_land', look); assert.ok(m.verts > 300 && m.verts < 65000 && new Float32Array(m.data).length > 0, `${look}: ${m.verts}`); } for (const id of Object.keys(park.TRACKS)) if (id !== 'balloon') { const m = kit.build('park_way', id); assert.ok(m.verts > 300 && m.verts < 65000, `${id}: ${m.verts}`); }
    // the cars run without a jump: you never move more than the speed allows, and your seat never goes under the ground
    for (const ride of park.RIDES.slice(7)) { let last = null; for (let t = 0; t < ride.lap && t < 120; t += 0.05) { const s = ride.seat(0, t); assert.ok([s.x, s.y, s.z, s.yaw].every(Number.isFinite) && s.y > 0.3, `${ride.name} at ${t}`); if (last) assert.ok(Math.hypot(s.x - last.x, s.y - last.y, s.z - last.z) < 1.6, `${ride.name} jumps at ${t.toFixed(2)}`); last = s; } }
    // a whole trip: you get off by itself at the station
    for (const id of ['star', 'splash', 'race', 'balloon']) { const ride = park.RIDES.find((r) => r.id === id); run(`boardParkRide(CubePark.RIDES.find((r) => r.id === '${id}'))`); assert.equal(run('parkRide.seat') < (ride.track.rows.length), true, 'You sit in the first car'); let t = 0; while (run('Boolean(parkRide)') && t < 200) { run('elapsed += 0.1; stepParkRide(0.1)'); t += 0.1; } assert.ok(t < 130 && t > 15, `${ride.name}: ${t.toFixed(0)} s`); assert.ok(Math.hypot(P.x - ride.off[0], P.z - ride.off[1]) < 2); }
    // the giant tree: walk up all the stairs to the treasure
    const tree = park.Z.tree, at = (x, y, z) => { H.getChunk(Math.floor(x / 16), Math.floor(z / 16), true); return H.get(x, y, z); }; const steps = []; for (let k = 0; k < 11; k++) { const a = (k + 0.5) / 2.1, [x, z] = park.toWorld(tree, Math.sin(a) * 5, -4 + Math.cos(a) * 5), X = Math.round(x), Z = Math.round(z); steps.push([k, at(X, 41 + k, Z), at(X, 42 + k, Z), at(X, 43 + k, Z)]); }
    assert.ok(steps.filter(([, a, b, c]) => a === 6 && !b && !c).length >= 9, `The stairs are free to walk (${JSON.stringify(steps)})`); const chest = run('CubeLand.CHESTS[2]'); assert.equal(at(...chest), 29); assert.equal(at(chest[0], chest[1] - 1, chest[2]), 6);
    // an old save (cubeLand 2): what you built and dug in the small park stays, blocks inside the new lands do not cut holes
    const star = park.Z.star, inside = `${Math.round(star.x)},43,${Math.round(star.z)}`; const old = JSON.parse(JSON.stringify(run('snapshotCurrentWorld()'))); const keep = (n) => { run(`worlds.cube.edits.clear()`); run(`applyLoadedWorldRecord(${JSON.stringify({ ...old, cubeLand: n, cubeEdits: [['12,45,5', 12], ['20,40,-20', 0], [inside, 0]] })})`); return run('[...worlds.cube.edits.keys()]'); };
    assert.equal(keep(2).join('|'), '12,45,5|20,40,-20'); assert.equal(keep(3).length, 3); run("if (dimension !== 'cube') travelToDimension('cube')");
    // the parade and the pictures
    Object.assign(P, { x: 0.5, y: 41.001, z: 66 }); run('stepPark(0.01); animalProg = {}; animalQueue.length = 0; drawAnimals = () => {}; frustumPlanes24.fill(0); dynFloatLen = 0; drawCubeAVerse()'); const shown = new Set(run('animalQueue.map((q) => q.species)')); for (const s of ['park_land', 'park_way', 'park_car', 'park_float', 'park_deco', 'park_balloon', 'park_jumbo']) assert.ok(shown.has(s), `${s} is in the picture`); assert.ok(run('animalQueue.every((q) => [q.at.x, q.at.y, q.at.z, q.at.yaw].every(Number.isFinite))'));
    pass('CubeCraft: the bigger Cube-a-Verse has twelve lands and twenty rides; all cars run smoothly, the tree house can be climbed, and the parade is there');
} catch (err) {
    fail('CubeCraft bigger park', err);
}

try { // the Cube King walks around the park, and the sneaky crooks
    const { run, reg, CC } = bootCraft(); void reg;
    CC.makeWorld('King', 'survival', 'peaceful'); run("travelToDimension('cube'); mode = 'survival'; paused = false; active = true; flyMode = godMode = opMode = false");
    const P = run('player'), park = run('CubePark'), king = run('king'), kit = run('AnimalKit'), step = (n, dt = 0.05) => { for (let i = 0; i < n; i++) run(`elapsed += ${dt}; stepPark(${dt})`); };
    assert.ok(park.HIDES.length > 20, `Many hiding places (${park.HIDES.length})`); for (const [x, z] of park.HIDES) assert.ok(run(`crookFree(${x}, ${z})`), 'A hiding place is not inside a wall');
    for (let s = 40; s < park.KING_WAY.len - 40; s += 2) { const [x, z] = park.KING_WAY.at(s); for (const r of park.RIDES.slice(0, 6)) assert.ok(Math.hypot(x - r.at[0], z - r.at[1]) > (r.id === 'coaster' ? 12 : 23), `The King must not walk through ${r.name}`); if (Math.hypot(x, z + 170) > 14) assert.ok(!park.wallAt(Math.floor(x), 41, Math.floor(z)), 'and not through a wall'); }
    for (const p of park.CROWD) for (let s = 0; s < p.way.len; s += 2) { const [x, z] = p.way.at(s); for (const r of park.RIDES.slice(0, 3)) assert.ok(Math.hypot(x - r.at[0], z - r.at[1]) > 11, `Nobody walks through ${r.name}`); }
    // 🤖👑 on the throne, then every five minutes one round
    Object.assign(P, { x: 60.5, y: 41.001, z: -60, yaw: 0 }); step(200); assert.equal(king.s, -1); assert.ok(king.sit > 0.99 && Math.abs(king.z + 210.3) < 0.1, 'The King sits on the throne'); assert.equal(run('crooks.length'), 6);
    const outs = []; let was = -1, t = 0, wide = 0, small = 1, gate = 9; for (; t < 760; t += 0.1) { step(1, 0.1); if (was < 0 && king.s >= 0) outs.push([t]); if (was >= 0 && king.s < 0) outs[outs.length - 1].push(t); was = king.s; wide = Math.max(wide, Math.hypot(king.x, king.z + 210)); small = Math.min(small, king.size); if (Math.abs(king.z + 182) < 2) gate = Math.min(gate, 75 * king.size); assert.ok([king.x, king.y, king.z, king.yaw, king.size, king.stride].every(Number.isFinite)); }
    assert.ok(outs.length === 3, `The King goes out every five minutes (${outs.length})`); assert.ok(Math.abs(outs[1][0] - outs[0][0] - 300) < 1, 'exactly every five minutes'); assert.ok(outs[0][1] - outs[0][0] > 60 && outs[0][1] - outs[0][0] < 240, `and comes back in time (${(outs[0][1] - outs[0][0]).toFixed(0)} s)`); assert.ok(wide > 190, 'The King walks around the whole park'); assert.ok(gate < 9, `The King fits through the gate (${gate.toFixed(1)})`);
    // he bends down to you, and makes the visitors cheer
    run('king.clock = KING_EVERY; for (const c of crooks) c.caught = true'); step(20); while (king.size < 0.4) step(5, 0.1); let joy = 0; for (let i = 0; i < 200; i++) { step(1, 0.1); joy = Math.max(joy, ...[...run('parkFolk').values()].map((f) => f.cheer)); } assert.ok(joy > 0.5, `Visitors cheer for the King (${joy})`); Object.assign(P, { x: king.x + Math.sin(king.yaw) * 9, z: king.z + Math.cos(king.yaw) * 9 }); step(20); assert.ok(king.bend > 0.5 && king.go < 0.3, 'The King stops in front of you'); assert.ok(!run('parkSpot') || run('parkSpot.kind') !== 'mech', 'No hello button at the King'); step(200); assert.ok(king.s > 0 && king.go > 0.5, 'and goes on');
    // 🤫 the crooks: they freeze while you look, move when you look away, and never walk through walls
    run('king.s = -1; king.clock = 0'); const c = run('crooks[0]'), look = (away) => { P.yaw = Math.atan2(-(c.x + 0.5 - P.x), -(c.z + 0.5 - P.z)) + (away ? Math.PI : 0); };
    run('for (const c of crooks) Object.assign(c, { caught: false, state: "hide", stay: 99 })'); Object.assign(P, { x: c.x + 15, z: c.z }); run('crookGoes(crooks[0], false)'); let from = [c.x, c.z]; for (let i = 0; i < 40; i++) { look(false); step(1); } assert.ok(Math.hypot(c.x - from[0], c.z - from[1]) < 0.2, 'A crook freezes while you look at it'); for (let i = 0; i < 60; i++) { look(true); step(1); } assert.ok(Math.hypot(c.x - from[0], c.z - from[1]) > 2, 'and sneaks on when you look away');
    Object.assign(P, { x: 0.5, z: -90 }); let moved = 0, hid = 0; run('for (const c of crooks) c.stay = 0'); for (let i = 0; i < 3000; i++) { step(1, 0.05); for (const o of run('crooks')) if (o.state === 'hide') hid++; else if (o.state === 'sneak') { moved++; assert.ok(!park.wallAt(Math.floor(o.x + 0.5), 41, Math.floor(o.z + 0.5)), 'A crook never walks through a wall'); } } assert.ok(moved > 1000 && hid > 1000, `They sneak (${moved}) and hide (${hid})`);
    // catch them all
    const had = run('inv.diamond || 0'); for (const o of run('crooks')) { Object.assign(P, { x: o.x + 1.5, z: o.z + 0.5 }); run('parkLookCd = 0'); run('stepCrooks(0); parkSpot = findParkSpot()'); assert.equal(run('parkSpot && parkSpot.kind'), 'crook'); run('useParkSpot()'); } assert.ok(run('crooks.every((c) => c.caught)')); assert.equal(run('inv.diamond'), had + 3, 'All six caught: a prize');
    run('king.clock = KING_EVERY'); step(2); assert.ok(run('crooks.every((c) => !c.caught)'), 'New crooks come with the next round of the King');
    run('while (king.size < 0.41 || king.sit > 0.1 || king.s < 90) stepKing(0.1); Object.assign(crooks[1], { x: king.x + 6, z: king.z, state: "sneak", caught: false }); stepKing(0.05)'); assert.ok(run('crooks[1].caught && Boolean(king.beam)'), 'The King catches crooks, too');
    // the pictures
    Object.assign(P, { x: king.x + 20, z: king.z }); run('Object.assign(crooks[2], { x: player.x + 4, z: player.z, far: 4 }); animalProg = {}; animalQueue.length = 0; drawAnimals = () => {}; frustumPlanes24.fill(0); dynFloatLen = 0; drawCubeAVerse()'); const shown = run('animalQueue.slice()'); for (const name of ['titan_mech', 'cube_sneak']) { const q = shown.find((o) => o.species === name); assert.ok(q, `${name} must be drawn`); assert.ok([...kit.pose(q.species, q.at, q.a)].every(Number.isFinite)); }
    assert.match(fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'), /\.cc-overlay-dismount \{[^}]*font-size: 0\.68rem/, 'The button near a ride is small');
    pass('CubeCraft: the Cube King walks around the Cube-a-Verse every five minutes, six sneaky crooks hide, freeze, run and can be caught');
} catch (err) {
    fail('CubeCraft Cube King and crooks', err);
}

try { // 🔒 the prison of the Cube-a-Verse
    const { run, CC } = bootCraft(); CC.makeWorld('Jail', 'survival', 'peaceful'); run("travelToDimension('cube'); mode = 'survival'; paused = false; active = true; flyMode = godMode = opMode = false; king.clock = 0; stepPark(0.05)");
    const P = run('player'), park = run('CubePark'), J = park.PRISON, kit = run('AnimalKit'), H = run('world'), at = (lx, h, lz) => { const [x, z] = park.toWorld(J, lx, lz), X = Math.round(x), Z = Math.round(z); H.getChunk(Math.floor(X / 16), Math.floor(Z / 16), true); assert.equal(H.get(X, 41 + h, Z) === 195, park.wallAt(X, 41 + h, Z), 'The world has the walls of the plan'); return park.wallAt(X, 41 + h, Z); };
    const m = kit.build('cube_prison', 0); assert.ok(m.verts > 20000 && m.verts < 65000, `${m.verts} corners`);
    for (let lz = 10; lz > -3; lz--) assert.ok(!at(0, 0, lz) && !at(0, 1, lz), `The door is open at ${lz}`); for (let lx = -11; lx < 12; lx++) { assert.ok(at(lx, 0, -3) && at(lx, 5, -3), 'Bars'); assert.ok(at(lx, 1, -7) && at(lx, 6, 0)); if (Math.abs(lx) > 1) assert.ok(at(lx, 1, 6)); assert.ok(!at(lx, 0, 1)); }
    // nothing stands on or walks through this place
    const free = (x, z) => { const [lx, lz] = park.toLocal(J, x, z); return Math.abs(lx) > 13.5 || Math.abs(lz) > 9; }; for (const p of park.CROWD) for (let s = 0; s < p.way.len; s += 2) { const [x, z] = p.way.at(s); assert.ok(free(x, z), 'No visitor walks through the prison'); } for (let s = 0; s < park.KING_WAY.len; s += 2) { const [x, z] = park.KING_WAY.at(s); assert.ok(free(x, z), 'nor does the King'); } for (const [x, z] of park.HIDES) assert.ok(free(x, z)); for (const g of park.GOLD) assert.ok(free(g[0], g[1]));
    // three old rascals are always there; every caught crook gets its own cell
    assert.equal(run('jailed().length'), 3); assert.equal(new Set([...J.old, ...J.crook]).size, 9); for (let i = 0; i < 6; i++) { run(`catchCrook(crooks[${i}], ${i % 2 === 0}, ${i === 1})`); assert.equal(run('jailed().length'), 4 + i); } assert.equal(new Set(run('jailed().map((j) => j.cell)')).size, 9);
    for (let i = 0; i < 400; i++) { run('elapsed += 0.13'); for (const j of run('jailed()')) { const p = run('jailPlace')(j); assert.ok(Math.abs(p.lx - J.cells[j.cell][0]) < 0.9 && p.lz > -6.6 && p.lz < -3.3 && [p.go, p.turn].every(Number.isFinite), 'It stays in its cell'); } }
    // you go in, talk to them, and see them
    const [x, z] = park.toWorld(J, J.cells[4][0], -1.5); Object.assign(P, { x: x + 0.5, y: 41.001, z: z + 0.5 }); run('parkLookCd = 0; stepPark(0.02)'); assert.equal(run('parkSpot && parkSpot.kind'), 'jail'); run('useParkSpot()'); assert.equal(run('Object.keys(jailTalk).length'), 1); assert.equal(run('jailSeen'), true);
    run('animalProg = {}; animalQueue.length = 0; drawAnimals = () => {}; frustumPlanes24.fill(0); dynFloatLen = 0; drawCubeAVerse()'); const q = run('animalQueue.slice()'); assert.ok(q.some((o) => o.species === 'cube_prison')); assert.ok(q.filter((o) => o.species === 'cube_sneak').length >= 9, 'All nine are in the picture'); assert.ok(q.filter((o) => o.species === 'cube_police').length >= 3); for (const o of q) if (/sneak|police|prison/.test(o.species)) assert.ok([...kit.pose(o.species, o.at, o.a)].every(Number.isFinite));
    // the guard sleeps, you take the keys and set two crooks free: one of the six and one old rascal
    { const look = () => { run('parkLookCd = 0; stepPark(0.02)'); return run('parkSpot && parkSpot.kind'); }, stand = (lx, lz) => { const [a, b] = park.toWorld(J, lx, lz); Object.assign(P, { x: a + 0.5, y: 41.001, z: b + 0.5 }); }, keys = () => { stand(5.6, 4.3); run('elapsed = 1201'); assert.equal(look(), 'bankkeys', 'The keys hang there for everybody'); run('useParkSpot()'); assert.equal(run('bank.keys'), true); };
      assert.equal(run('freeCrook(jailed()[0])'), false, 'Not without the keys'); keys(); const c0 = run('jailed().find((j) => !j.old)'); stand(J.cells[c0.cell][0], -1.5); assert.equal(look(), 'jailopen'); run('useParkSpot()'); assert.equal(run('jailed().length'), 8); assert.equal(run('bank.keys'), false, 'One cell only'); assert.equal(run(`crooks[${c0.id}].caught`), false); run('for (let i = 0; i < 100; i++) stepCrooks(0.05)'); assert.ok(run(`(() => { const c = crooks[${c0.id}]; const [lx, lz] = CubePark.toLocal(CubePark.PRISON, c.x, c.z); return Math.abs(lx) > 13 || lz > 12; })()`), 'It runs away');
      keys(); const old = run('jailed().find((j) => j.old)'); stand(J.cells[old.cell][0], -1.5); assert.equal(look(), 'jailopen'); run('useParkSpot()'); assert.equal(run('jailed().length'), 7); run(`catchCrook(crooks[${c0.id}], false)`); }
    run('king.clock = KING_EVERY; stepKing(0.05)'); assert.equal(run('jailed().length'), 3, 'With the next round of the King the six sneak out again');
    { // two secret ways out: 20 flushes of the toilet, and a vent with a giant maze behind it
      const look = () => { run('parkLookCd = 0; stepPark(0.02)'); return run('parkSpot && parkSpot.kind'); }, face = (lx, lz) => { const [a, b] = run('cellPoint')(run('bank.cell'), lx, lz); let best = 0, most = -9; for (let k = 0; k < 360; k++) { P.yaw = k * Math.PI / 180; const d = run('lookDir()'), q = d.x * (a - P.x) + d.z * (b - P.z); if (q > most) { most = q; best = P.yaw; } } P.yaw = best; P.pitch = 0; };
      const jailMe = () => { run("inv.b_113 = 5; bank.loot = { b_113: 5 }; bankJail('Test.')"); assert.ok(run('bank.cell') >= 0); assert.equal(run('inv.b_113 || 0'), 0); };
      jailMe(); assert.equal(look(), 'bankdig', 'First you see the bars'); face(0.72, -6.3); assert.equal(look(), 'bankflush', 'You see the toilet');
      for (let k = 0; k < 19; k++) { run('elapsed += 1; useParkSpot()'); assert.equal(look(), 'bankflush'); } assert.ok(run('bank.cell') >= 0 && run('secret.flood') < 0, '19 times is not enough'); run('elapsed += 1; useParkSpot()'); assert.ok(run('secret.flood') >= 0, 'The flood');
      let top = 0; for (let i = 0; i < 160 && run('bank.cell') >= 0; i++) { run('elapsed += 0.05; stepPark(0.05)'); top = Math.max(top, P.y); assert.ok([P.x, P.y, P.z].every(Number.isFinite)); } assert.equal(run('bank.cell'), -1, 'You are free'); assert.ok(top > 43.4 && top < 44.4, `Through the window (${top})`); { const [lx, lz] = park.toLocal(J, P.x - 0.5, P.z - 0.5); assert.ok(lz < -8.5 && Math.abs(lx) < 12, `Behind the prison (${lx}, ${lz})`); assert.ok(!park.wallAt(Math.round(P.x - 0.5), 41, Math.round(P.z - 0.5)) && !park.wallAt(Math.round(P.x - 0.5), 42, Math.round(P.z - 0.5))); } assert.equal(run('inv.b_113'), 5, 'You keep what you took');
      jailMe(); assert.equal(run('secret.flushes'), 0); face(-1.5, -4.75); assert.equal(look(), 'bankventin'); run('useParkSpot()'); assert.equal(run('bank.cell'), -1); const L = run('CubeLand'), V = L.VENT, M = L.ventMaze; run('stepPark(0.05)'); assert.ok(run('inVents(player.x, player.y, player.z)'), 'You stay in the vents'); assert.equal(look(), 'bankventback');
      { const [gx, gz] = L.ventSpot(9, 9), mined = run('secret.mined'); Object.assign(P, { x: gx, z: gz }); assert.equal(look(), 'bankgiveup', 'You can give up everywhere in the maze'); assert.ok(run('parkSpot.text').includes('GIVE UP')); run('useParkSpot()'); assert.ok(run('bank.cell') >= 0 && !run('inVents(player.x, player.y, player.z)') && P.y > 40, 'Giving up brings you back to jail'); assert.equal(run('bank.mined'), mined, 'and your work on the bars is not lost'); face(-1.5, -4.75); assert.equal(look(), 'bankventin'); run('useParkSpot()'); assert.equal(look(), 'bankventback'); }
      assert.ok(M.dist.every((d) => d >= 0), 'Every room is connected'); assert.ok(M.dist[0] >= 40, `The way is long (${M.dist[0]} rooms)`); let X = P.x, Z = P.z, n = 0; const air = (px, pz) => { H.getChunk(Math.floor(px / 16), Math.floor(pz / 16), true); return [1, 2].every((h) => H.get(Math.floor(px), V.floor + h, Math.floor(pz)) === 0) && H.get(Math.floor(px), V.floor, Math.floor(pz)) !== 0 && H.get(Math.floor(px), V.top, Math.floor(pz)) !== 0; };
      for (let go; (go = L.ventNext(X, Z)); n++) { assert.ok(n < 400); assert.ok(air(X, Z) && air(X + go[0], Z + go[1]) && air(X + 2 * go[0], Z + 2 * go[1]), 'A free pipe with a floor and a roof'); X += 2 * go[0]; Z += 2 * go[1]; } assert.equal(n, M.dist[0]);
      for (let a = -1; a <= M.W; a++) for (const b of [0, M.W - 1]) if (a >= 0 && a < M.W) for (const [p, q] of [[a, b], [b, a]]) { H.getChunk(Math.floor((V.x + p) / 16), Math.floor((V.z + q) / 16), true); assert.ok(H.get(V.x + p, V.floor + 1, V.z + q) !== 0, 'No hole at the edge'); } assert.equal(H.set(V.x + 1, V.floor, V.z + 1, 0), false, 'Nobody breaks the vents');
      run('dynFloatLen = 0; drawCubeAVerse()'); P.x = X; P.z = Z; assert.equal(look(), 'bankventout'); run('useParkSpot()'); { const [, lz] = park.toLocal(J, P.x - 0.5, P.z - 0.5); assert.ok(lz < -8.5 && Math.abs(P.y - 41) < 0.1); } run('stepPark(0.05)'); assert.ok(Math.abs(P.y - 41) < 0.1); assert.equal(run('bank.cell'), -1); assert.ok(!run("JAIL_WORDS.some((w) => /toilet|flush|vent|maze/i.test(w))"), 'The crooks do not know it'); }
    { // 🎆 the fireworks: every kind has its stars, shells climb, burst high over the castle, fall and go out; nothing is ever broken or without an end
      const F = run('FIRE'); for (const k of F.kinds) { const list = run('starsOf')(k); assert.ok(list.length >= 13 && list.length <= 130, `${k}: ${list.length}`); for (const o of list) assert.ok(o.length === 5 && o.every(Number.isFinite) && Math.hypot(o[0], o[1], o[2]) < 1.7, k); assert.equal(run('starsOf')(k), list, 'made once'); }
      { const E = run('cubeEve'), all = Array.from({ length: 3000 }, (_, i) => E(i * 0.1)); assert.ok(all.every((v) => v >= 0 && v <= 1) && Math.max(...all) === 1 && Math.min(...all) === 0, 'Day and evening'); assert.ok(all.filter((v) => v === 0).length > 1500, 'More day than evening'); for (let i = 1; i < all.length; i++) assert.ok(Math.abs(all[i] - all[i - 1]) < 0.02, 'The evening comes slowly'); assert.equal(E(0), 0); }
      const seen = new Set(), shell = run('fireShell'), C = park.CASTLE; for (let t = 0; t < 900; t += 0.7) for (let b = 0; b < 5; b++) { const f = shell(b, t); seen.add(f.kind); assert.ok(f.age >= 0 && f.age <= F.every && f.y > 120 && f.y < 175 && Math.abs(f.x) < 70 && Math.abs(f.z - C[1]) < 25, 'High over the castle'); } assert.equal(seen.size, F.kinds.length, 'Every kind comes');
      run('camPosVec3[0] = 0.5; camPosVec3[1] = 44; camPosVec3[2] = -60; frustumPlanes24.fill(0); __glow = []; __push = pushGlow; pushGlow = (...a) => { __glow.push(a); }'.replace(/__/g, 'globalThis.__')); let most = 0, some = 0; const t0 = run('elapsed');
      for (let i = 0; i < 300; i++) { run('elapsed += 0.05; globalThis.__glow.length = 0; drawFireworks(new Float32Array(16), new Float32Array(16))'); const G = run('globalThis.__glow'); most = Math.max(most, G.length); if (G.length) some++; for (const q of G) for (let k = 0; k < 11; k++) assert.ok(Number.isFinite(q[k]), 'A broken spark'); for (const q of G) assert.ok(q[1] > 41 && q[7] <= 1.001 && q[8] <= 1.001 && q[9] <= 1.001 && q[7] >= 0 && q[8] >= 0 && q[9] >= 0, 'Colours and height'); }
      assert.ok(some > 280 && most > 150 && most < 2600, `${some} pictures with sparks, at most ${most}`); run('pushGlow = globalThis.__push; globalThis.__sent = 0; globalThis.__send = sendSky; sendSky = () => { globalThis.__sent += skyLen / 54; for (let k = 0; k < skyLen; k++) if (!Number.isFinite(skyVerts[k])) throw new Error("broken corner"); skyLen = 0; }; drawFireworks(new Float32Array(16), new Float32Array(16)); sendSky = globalThis.__send'); assert.equal(run('skyLen'), 0, 'All sparks are sent'); assert.ok(run('globalThis.__sent') > 20); assert.ok(run('elapsed') > t0); }
    pass('CubeCraft: the Cube Prison has nine cells; every crook that you, the police or the King catch sits behind bars, and you can visit and talk to them');
} catch (err) {
    fail('CubeCraft prison', err);
}

try { // 🏦 the bank: 1000 chests, the alarm, the lasers, the jail and a friend with the keys
    const { run, CC } = bootCraft(); CC.makeWorld('Bank', 'survival', 'peaceful'); run("travelToDimension('cube'); mode = 'survival'; paused = false; active = true; flyMode = godMode = opMode = false; king.clock = 0; difficulty = 'peaceful'");
    const P = run('player'), park = run('CubePark'), V = run('CubeLand.VAULT'), H = run('world'), B = park.BANK, up = run('update'), step = (n, dt = 0.05) => { for (let i = 0; i < n; i++) up(dt); }, spot = () => run('parkSpot && parkSpot.kind'), bank = run('bank');
    const go = (o, lx, lz) => { const [x, z] = park.toWorld(o, lx, lz); Object.assign(P, { x: x + 0.5, y: 41.001, z: z + 0.5, vx: 0, vy: 0, vz: 0 }); step(5); };
    // the building: nobody walks through it, you can walk in, and the counters are solid
    const m = run('AnimalKit').build('cube_bank', 0); assert.ok(m.verts > 15000 && m.verts < 65000, `${m.verts} corners`); assert.ok(run('AnimalKit').build('cube_bank', 1).verts < 65000);
    const free = (x, z) => { const [lx, lz] = park.toLocal(B, x, z); return Math.abs(lx) > 10.5 || lz > 9 || lz < -8; }; for (const p of park.CROWD.concat(park.PETS)) for (let s = 0; s < p.way.len; s += 2) { const [x, z] = p.way.at(s); assert.ok(free(x, z), 'No visitor walks through the bank'); } for (let s = 0; s < park.KING_WAY.len; s += 2) { const [x, z] = park.KING_WAY.at(s); assert.ok(free(x, z), 'nor does the King'); } for (const h of park.HIDES) assert.ok(free(h[0], h[1]));
    for (let lz = 11; lz > -7; lz--) { const [x, z] = park.toWorld(B, 0, lz); for (const h of [0, 1, 2]) assert.ok(!park.wallAt(Math.round(x), 41 + h, Math.round(z)), `The way to the elevator is free at ${lz}`); }
    // the vault: closed, bright, exactly 1000 chests, and you can reach every one
    let chests = 0, holes = 0; const at = (x, y, z) => { H.getChunk(Math.floor(x / 16), Math.floor(z / 16), true); return H.get(x, y, z); };
    for (let x = V.x - 18; x <= V.x + 18; x++) for (let z = V.z - 63; z <= V.z + 4; z++) for (let y = V.floor; y <= V.top; y++) { const id = at(x, y, z); assert.equal(id, run('CubeLand').vaultBlock(x, y, z)); if (id === 29) { chests++; assert.ok(run('CubeLand').isBankChest(x, y, z)); assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => at(x + dx, y, z + dz) === 0), 'A chest that you can touch'); } }
    assert.equal(chests, 1000, `${chests} chests`);
    const seen = new Set(), todo = [[V.x, V.floor + 1, V.z - 2]]; while (todo.length) { const [x, y, z] = todo.pop(), k = `${x},${y},${z}`; if (seen.has(k)) continue; seen.add(k); assert.ok(run('CubeLand').inVault(x, y, z), 'No hole in the walls'); for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) if (at(x + dx, y + dy, z + dz) === 0) todo.push([x + dx, y + dy, z + dz]); } assert.ok(seen.size > 3000 && !holes);
    // nobody can break it, build in it or blow it up
    assert.equal(H.set(V.x + 3, V.floor + 1, V.z - 40, 0), false); assert.equal(H.set(V.x, V.floor + 1, V.z - 40, 1), false); assert.equal(H.set(V.x, V.floor, V.z - 40, 0), false);
    // the elevator
    go(B, 0, -5); assert.equal(spot(), 'bankdown'); run('useParkSpot()'); step(10); assert.ok(Math.abs(P.y - V.floor - 1) < 0.1, `You stand in the vault (${P.y})`); assert.equal(spot(), 'bankup'); run('useParkSpot()'); step(5); assert.ok(Math.abs(P.y - 41) < 0.1); assert.equal(bank.cell, -1);
    // the first thief: no lasers yet, alarm, jail, and the police keep the money
    go(B, 0, -5); run('useParkSpot()'); assert.equal(bank.on, false); const chest = [V.x + 4, V.floor + 2, V.z - 45], walk = (n) => { run('keys.KeyW = true'); step(n); run('keys.KeyW = false'); }; walk(140); assert.ok(run('bankAt()')[1] > 34 && bank.cell < 0, 'Without lasers you just walk in');
    const slots = run('ensureChestSlots')(...chest); assert.ok(slots.length === 27 && slots.every((s) => s.id === 'b_113' && s.qty === 64), 'Full of netherite'); run('openChestAt')(...chest); assert.equal(run('takeFromChest')(...chest, 0, 64), 64); run('takeFromChest')(...chest, 1, 10); assert.equal(run('inv.b_113'), 74); assert.ok(bank.on && bank.alarm > 0); run("travelToDimension('overworld')"); assert.equal(run('dimension'), 'cube', 'You cannot run away'); step(90);
    assert.ok(bank.cell >= 0, 'Caught'); assert.equal(run('inv.b_113 || 0'), 0); assert.equal(bank.loot.b_113, 74); assert.equal(spot(), 'bankdig');
    const inCell = () => { const [lx, lz] = park.toLocal(park.PRISON, P.x - 0.5, P.z - 0.5), c = park.PRISON.cells[bank.cell]; return Math.abs(lx - c[0]) < 1.2 && lz > -5.8 && lz < -3.2 && Math.abs(P.y - 41) < 2; };
    for (const yaw of [0, 1.6, 3.1, 4.7]) { P.yaw = yaw; run('keys.Space = true'); walk(40); run('keys.Space = false'); assert.ok(inCell(), 'You stay in the cell'); } run("travelToDimension('overworld'); damagePlayer(100, 'x', true)"); assert.equal(run('dimension'), 'cube'); assert.ok(run('hearts') > 5); assert.ok(run('jailed()').every((j) => j.cell !== bank.cell), 'The cell is yours alone');
    // five minutes of work, not less; it is saved, and a new start of the world does not free you
    for (let i = 0; i < 24 && (run('parkLookCd = 0; stepPark(0.01)'), spot() !== 'bankdig'); i++) P.yaw += 0.27; assert.equal(spot(), 'bankdig', 'Look at the bars, not at the toilet');
    step(10); assert.equal(run('bank.mined'), 0); run('useParkSpot()'); step(100, 0.1); assert.ok(Math.abs(bank.mined - 10) < 0.2, `${bank.mined}`); run('useParkSpot()'); step(20); assert.ok(bank.mined < 10.3, 'You rest');
    const save = run('JSON.parse(JSON.stringify(snapshotCurrentWorld()))'); assert.equal(save.bank.cell, bank.cell); run('resetBank()'); assert.equal(bank.cell, -1); run('resetBank')(save.bank); assert.ok(bank.cell === save.bank.cell && bank.mined >= 9 && bank.loot.b_113 === 74 && bank.on); for (const bad of [{ cell: 99, loot: { nope: 5, b_113: -3 } }, 'x', { cell: 'a' }]) { run('resetBank')(bad); assert.ok(bank.cell === -1 && !Object.keys(bank.loot).length); } run('resetBank')(save.bank);
    let t = 0; run('stepPark(0.05); useParkSpot()'); while (bank.cell >= 0 && t < 400) { step(10, 0.1); t++; } assert.ok(Math.abs(t - 290) <= 2, `Five minutes together (${t + 10} s)`); assert.equal(run('inv.b_113'), 74, 'Free, and the money is yours'); step(10); assert.ok(!inCell || Math.abs(park.toLocal(park.PRISON, P.x - 0.5, P.z - 0.5)[1] + 1.2) < 0.2, 'You stand in front of the bars'); assert.ok(run("Boolean(travelToDimension('overworld'))")); run("travelToDimension('cube')");
    // the lasers are on now: a robot player passes all of them with real steps and jumps
    const way = () => run('bankAt()'), stop = () => { for (const k of ['KeyW', 'KeyA', 'KeyD', 'KeyS', 'Space']) run(`keys.${k} = false`); }, beam = (w) => run('bankLasers(elapsed)').filter((l) => l[3] === w);
    const until = (test, what) => { for (let i = 0; i < 600; i++) { if (test()) { stop(); return; } step(1, 0.025); assert.equal(bank.cell, -1, `Touched a laser: ${what}, at ${way().map((v) => v.toFixed(2))}`); } assert.fail(`Stuck: ${what}, at ${way().map((v) => v.toFixed(2))}`); }, ahead = (w, what) => { run('keys.KeyW = true'); until(() => way()[1] >= w, what); }, aside = (a, what) => { const right = a > way()[0]; run(`keys.${right ? 'KeyD' : 'KeyA'} = true`); until(() => (right ? way()[0] >= a : way()[0] <= a), what); }, jump = (from, to, what) => { ahead(from, what); run('keys.KeyW = keys.Space = true'); step(3, 0.025); run('keys.Space = false'); ahead(to, what); };
    const pass1 = () => {
        P.yaw = 0; jump(7.4, 10.2, 'the low beam'); aside(-1.6, 'side'); ahead(11.8, 'before the standing beam'); let old = beam(13)[0][0]; until(() => { const now = beam(13)[0][0], ok = now > 0.4 && now > old; old = now; return ok; }, 'wait'); ahead(14, 'the standing beam'); ahead(15.8, 'before the blinking wall');
        until(() => beam(17).length > 0, 'wait'); until(() => !beam(17).length, 'wait'); ahead(18.2, 'the blinking wall'); aside(2.4, 'to the right'); ahead(22.2, 'the first half wall'); aside(-2.4, 'to the left'); ahead(25.6, 'the second half wall'); ahead(27.3, 'before the moving beam'); old = 9;
        until(() => { const now = beam(28.5)[0][2], ok = now > 2.1 && now > old; old = now; return ok; }, 'wait'); ahead(29.6, 'under the moving beam'); jump(30.7, 36, 'the long jump over two beams');
    };
    go(B, 0, -5); run('useParkSpot()'); step(4); pass1(); assert.ok(bank.sneaked, 'Through all lasers without touching one'); run('takeFromChest')(...chest, 2, 64); step(200); assert.equal(bank.cell, -1, 'Nobody saw it'); assert.equal(run('inv.b_113'), 138);
    // one touch, and you are in jail; a teleport does not help
    P.yaw = Math.PI; run('keys.KeyW = true'); for (let i = 0; i < 400 && bank.cell < 0; i++) step(1); stop(); assert.ok(bank.cell >= 0, 'Touched: jail'); assert.equal(bank.loot.b_113, 64, 'Only the new money is held'); run("bankRelease('')"); assert.equal(run('inv.b_113'), 138); go(B, 0, -5); run('useParkSpot()'); step(3); P.z = V.z - 40; step(2); assert.ok(bank.cell >= 0); run("bankRelease('')");
    // 🗝️ online: you sit in a cell, and a friend steals the keys while the guard sleeps
    run("onlineActive = true; onlineRole = 'host'; onlineSlot = 0; onlineRoster = [{ slot: 0, name: 'Ann' }, { slot: 1, name: 'Bo' }]"); const cell = park.PRISON.cells[1], [fx, fz] = park.toWorld(park.PRISON, cell[0], -4.6); run('remotePlayers')['1'] = { x: fx + 0.5, y: 41, z: fz + 0.5, tx: fx + 0.5, ty: 41, tz: fz + 0.5, name: 'Bo', avatar: 'x' };
    const look = () => { run('parkLookCd = 0; stepPark(0.01)'); return spot(); }; assert.equal(run('bankPals()').map((o) => `${o.slot}:${o.cell}`).join(), '1:1'); go(park.PRISON, cell[0], -1.5); assert.equal(look(), 'bankfree'); run('useParkSpot()'); assert.ok(!run('freshThings()').some((e) => e[1] === 'jailfree'), 'Not without keys');
    go(park.PRISON, 5.6, 4.3); run('elapsed = 129'); assert.equal(look(), 'bankkeys'); run('useParkSpot()'); assert.equal(bank.keys, false, 'The guard is awake'); run('elapsed = 133'); look(); run('useParkSpot()'); assert.equal(bank.keys, true); go(park.PRISON, cell[0], -1.5); look(); run('useParkSpot()'); const ev = run('freshThings()').find((e) => e[1] === 'jailfree'); assert.ok(ev && ev[2] === 1 && ev[3] === 'Ann' && !bank.keys, 'The message goes to the friend');
    run("delete remotePlayers['1']; onlineRole = 'guest'; onlineSlot = 1; sharedThingIds.clear(); bank.loot = { b_113: 5 }; bankJail('x')"); bank.loot.b_113 = 5; const had = run('inv.b_113 || 0'); run('receiveThings')([['z1', 'jailfree', 0, 'Ann']]); assert.ok(bank.cell >= 0, 'Not for me'); run('receiveThings')([['z2', 'jailfree', 1, 'Ann']]); assert.equal(bank.cell, -1); assert.equal(run('inv.b_113'), had + 5, 'Free with all the money'); run("bank.on = false"); run('receiveThings')([['z3', 'bankalarm', 1]]); assert.equal(bank.on, true, 'The lasers are on for everybody');
    pass('CubeCraft: the Cube Bank has 1000 chests of netherite; the first thief goes to jail for five minutes, every laser can be passed, and a friend can steal the keys');
} catch (err) {
    fail('CubeCraft bank', err);
}

try { // 🧱 solid things, and 🏰 the pillow fort: tiny outside, giant inside
    const { run, CC } = bootCraft(); CC.makeWorld('Fort', 'survival', 'peaceful'); run("travelToDimension('cube'); mode = 'survival'; paused = false; active = true; flyMode = godMode = opMode = false; king.clock = 0; difficulty = 'peaceful'; parkShapesNow = true; frustumPlanes24.fill(0)");
    const P = run('player'), park = run('CubePark'), F = park.FORT, up = run('update'), spot = () => run('parkSpot && parkSpot.kind'), step = (n, dt = 0.05) => { for (let i = 0; i < n; i++) { run('animalQueue.length = 0; dynFloatLen = 0; drawCubeAVerse()'); up(dt); } }, walk = (n) => { run('keys.KeyW = true'); step(n); run('keys.KeyW = false'); };
    const put = (x, z, y = 41.001) => { Object.assign(P, { x: x + 0.5, y, z: z + 0.5, vx: 0, vy: 0, vz: 0, pitch: 0 }); run('fallPeakY = player.y'); step(3); };
    // walk against real things from outside: you never get to the middle
    const towards = (name, x, z, from, n = 90) => { const a = Math.atan2(from[0] - x, from[1] - z); put(from[0], from[1]); P.yaw = a; const far = Math.hypot(from[0] - x, from[1] - z); walk(n); const left = Math.hypot(P.x - 0.5 - x, P.z - 0.5 - z); assert.ok(left > 0.4, `${name}: you walk into it (${left.toFixed(2)})`); assert.ok(left < far - 0.2, `${name}: you can come close`); };
    { const [fx, fz] = park.toWorld(F, 0, 5); towards('the small fort', F.x, F.z, [fx, fz]); }
    const trees = run('CubePark.LANDS'); assert.ok(trees.length === 4); for (const s of park.SHOPS.slice(0, 3)) { const [x, z] = park.toWorld(s, 0, 8); towards(s.name, s.x, s.z, [x, z]); }
    assert.ok(run("SolidShapes.isSolid('ride_wheel', 0) && SolidShapes.isSolid('park_train', 0) && SolidShapes.isSolid('titan_mech', 'cube') && SolidShapes.isSolid('cube_castle', 0)")); for (const k of ['cube_adult', 'cube_kid', 'cube_pet', 'cube_sneak', 'cube_police', 'park_ghosts']) assert.ok(!run(`SolidShapes.isSolid('${k}', 0)`), `${k}: you can walk through people and pets`);
    { const f = [...run('parkFolk')].find(([p]) => p.kind); assert.ok(f); }
    // go in and out
    { const [x, z] = park.toWorld(F, 0, 2.2); put(x, z); run('parkLookCd = 0'); step(1); } assert.equal(spot(), 'fortin'); run('useParkSpot()'); step(3); assert.ok(run('inFort(player.x, player.y, player.z)'), 'You are inside'); assert.ok(!run('playerCollides(player.x, player.y, player.z)'));
    const kit = run('AnimalKit'), small = kit.build('cube_fort', 0), parts = [1, 2, 3].map((k) => kit.build('cube_fort', k)), wide = (m) => { const f = new Float32Array(m.data); let a = 9e9, b = -9e9; for (let i = 0; i < m.verts; i++) { a = Math.min(a, f[i * 8]); b = Math.max(b, f[i * 8]); } return b - a; }; assert.ok(wide(small) < 4 && wide(parts[0]) > 65, `outside ${wide(small)}, inside ${wide(parts[0])} blocks wide`); for (const m of parts) assert.ok(m.verts < 65000); for (let k = 0; k < 8; k++) assert.ok(kit.build('cube_fort', 'plush' + k).verts > 100);
    const X = F.hall[0], Z = F.hall[1], G = F.floor + 1.001, H = run('world'); H.getChunk(0, -3, true); assert.equal(H.set(X, F.floor, Z, 3), false, 'Nobody digs in the pillow fort');
    // 🧗 up the stairs without a jump, and down the slide
    { const s = F.stairs[0]; put(X + s.x + 1.6 * Math.cos(s.turn), Z + s.z - 1.6 * Math.sin(s.turn), G); run('keys.KeyW = true'); let k = 0, climb = 0; for (let i = 0; i < 1600 && k < 34; i++) { climb++; const t = F.stairs[k], dx = X + t.x + 0.5 - P.x, dz = Z + t.z + 0.5 - P.z; if (Math.hypot(dx, dz) < 0.7) { k++; continue; } P.yaw = Math.atan2(-dx, -dz); step(1, 0.03); } assert.ok(k === 34 && P.y - G > 12.5, `You climb the pillow stairs (${k} steps, ${(P.y - G).toFixed(1)} high, ${climb} tries)`);
      P.yaw = Math.atan2(P.x - (X + F.tower[0] + 0.5), P.z - (Z + F.tower[1] + 0.5)); step(14, 0.05); run('keys.KeyW = false'); run('parkLookCd = 0'); step(1); assert.equal(spot(), 'fortslide'); run('useParkSpot()'); step(110); assert.ok(run('fort.slide') < 0 && P.y - G < 0.6 && !run('playerCollides(player.x, player.y, player.z)'), 'The slide brings you down'); }
    // 🧸 the lost toys, the hug, the snack, the nap
    const had = run('inv.diamond || 0'); for (const [a, b] of F.plush) put(X + a, Z + b, G); assert.equal(run('parkPass().plush.length'), 8, 'All plush cubes can be found'); assert.equal(run('inv.diamond || 0'), had + 5);
    for (const [kind, a, b] of [['forthug', -22, -15], ['fortsnack', 16.6, 12], ['fortnap', 22, -12.8]]) { put(X + a, Z + b, G); run('hearts = 5; hunger = 3; parkLookCd = 0'); step(1); assert.equal(spot(), kind); run('useParkSpot()'); step(kind === 'fortnap' ? 75 : 2); assert.ok(run('hearts') > 5 && (kind !== 'fortsnack' || run('hunger') > 9), `${kind} makes you healthy`); assert.ok(run('inFort(player.x, player.y, player.z)') && !run('playerCollides(player.x, player.y, player.z)')); }
    // a pad throws you up, the roof stays closed
    put(X + F.pads[0][0], Z + F.pads[0][1], G + 2); let top = 0; for (let i = 0; i < 60; i++) { step(1); top = Math.max(top, P.y - G); } assert.ok(top > 6 && top < 28, `The green pads throw you up (${top.toFixed(1)})`); assert.ok(run('inFort(player.x, player.y, player.z)'));
    put(X, Z + 28.5, G); run('parkLookCd = 0'); step(1); assert.equal(spot(), 'fortout'); run('useParkSpot()'); step(3); assert.ok(P.y > 40.9 && Math.hypot(P.x - F.x, P.z - F.z) < 6 && !run('playerCollides(player.x, player.y, player.z)'), 'You are back in the park');
    // the visitors do not walk through the fort
    for (const p of park.CROWD.concat(park.PETS)) for (let s = 0; s < p.way.len; s += 1) { const [x, z] = p.way.at(s); assert.ok(Math.hypot(x - F.x, z - F.z) > 2.2, 'No visitor walks through the pillow fort'); }
    pass('CubeCraft: the things in the Cube-a-Verse are solid (people and pets are not); the pillow fort is tiny outside and giant inside, with stairs, a slide, toys, snacks and a bed');
} catch (err) {
    fail('CubeCraft pillow fort', err);
}

try { // the police, and the food of the park
    const { run, reg, CC } = bootCraft(); void reg;
    CC.makeWorld('Police', 'survival', 'normal'); run("mode = 'survival'; paused = false; active = true; flyMode = godMode = opMode = false; dimension = 'overworld'");
    const P = run('player'), pol = run('police'), step = (n, dt = 0.05) => { for (let i = 0; i < n; i++) run(`elapsed += ${dt}; stepPolice(${dt})`); }, words = () => run('document.getElementById("cc-status-live") && ""') || '';
    void words; const gy = 60; run(`isNight = true; mobs.length = 0`);
    // in the normal land there are no crooks and no police: no button, no helicopter, no picture
    Object.assign(P, { x: 0.5, y: gy, z: 8.5, yaw: 0, pitch: 0 }); run(`mobs.push({ type: 'zombie', x: 0.5, y: player.y, z: 4.5, yaw: 0, hp: 20, maxHp: 20, height: 1.9 })`);
    for (const d of ['overworld', 'nether', 'end']) { run(`dimension = '${d}'`); assert.equal(run('seenBadGuy()'), null); assert.equal(run('callPolice()'), false, `No police in ${d}`); step(10); assert.equal(pol.state, ''); assert.equal(run('Boolean(police.seen)'), false, 'No button'); } run("dimension = 'overworld'; mobs.length = 0");
    run('animalProg = {}; drawAnimals = () => {}; animalQueue.length = 0; police.state = "come"; drawPolice(); police.state = ""'); assert.equal(run('animalQueue.length'), 0, 'No helicopter in the picture of the normal land');
    // the animals of the park stay in the park; your own horse goes home with you
    run("travelToDimension('cube')"); assert.ok(run('mobs.length >= 5 && mobs.every(livesInPark)')); run("player.ridingHorse = mobs.find((m) => m.type === 'horse'); travelToDimension('overworld')"); assert.equal(run('mobs.filter((m) => m.park).length'), 0, 'No animal of the park at home'); assert.equal(run('player.ridingHorse'), null); assert.equal(run('portalAnimalsByDim.overworld.length'), 0);
    run("mobs.length = 0; mobs.push({ type: 'horse', x: player.x, y: player.y, z: player.z, yaw: 0, hp: 15, maxHp: 15, tamed: true }); player.ridingHorse = mobs[0]; travelToDimension('cube')"); assert.equal(run('mobs.filter((m) => m.tamed && !livesInPark(m)).length'), 1, 'Your horse came with you'); assert.equal(run('mobs.filter(livesInPark).length'), 5); run("player.ridingHorse = mobs.find((m) => m.tamed); travelToDimension('overworld')"); assert.equal(run('mobs.filter((m) => m.tamed && m.type === "horse").length'), 1, 'Your horse is home again'); run('mobs.length = 0');
    // in the Cube-a-Verse: all six crooks
    run("travelToDimension('cube'); king.clock = 0"); run('stepPark(0.05); stepCrooks(0)'); const crooks = run('crooks'); assert.equal(crooks.length, 6);
    const dia = run('inv.diamond || 0'); let got = 0; for (const c of crooks) { Object.assign(c, { x: 0, z: -40 - 4 * (c.id % 2), state: 'hide', stay: 99 }); Object.assign(P, { x: 0.5, y: 41.001, z: c.z + 14, yaw: 0, pitch: 0 }); crooks.forEach((o) => { if (o !== c && !o.caught) Object.assign(o, { x: 0, z: 40, state: 'hide', stay: 99 }); });
        assert.equal(run('callPolice()'), true, `Crook ${c.id}: the police come`); for (let i = 0; i < 700 && !c.caught; i++) { step(1); run('king.clock = 0; stepCrooks(0.05)'); if (c.held) assert.equal(run('Boolean(catchCrook) && crooks.filter((o) => o.held).length'), 1); } assert.ok(c.caught && !c.held, 'The police took the crook'); got++; step(400); }
    assert.equal(got, 6); assert.equal(run('inv.diamond || 0'), dia + 3, 'Six crooks: three diamonds');
    // you go home while the police work
    run("Object.assign(crooks[0], { caught: false, x: 0, z: -40 }); police.rest = 0"); Object.assign(P, { x: 0.5, y: 41.001, z: -26, yaw: 0 }); assert.equal(run('callPolice()'), true); for (let i = 0; i < 300 && pol.state !== 'cuff'; i++) step(1); run("travelToDimension('overworld')"); step(1); assert.equal(pol.state, ''); assert.equal(run('crooks[0].held'), false);
    // 🍕 the food: you really have it in both modes, you eat it, it stays in the park and the search does not know it
    const shops = run('CubePark.SHOPS'), foods = run('Object.keys(ITEMS).filter((k) => ITEMS[k].parkOnly)'); assert.equal(foods.length, 8);
    for (const f of foods) { assert.ok(shops.some((s) => s.gift === f), `${f} has a shop`); for (const q of ['', f.replace('_', ' '), 'cube-a-verse', 'food', 'eat']) assert.ok(!run('searchCreativeItems')(q).includes(f), `The search does not show ${f}`); }
    for (const m of ['survival', 'creative']) {
        run(`travelToDimension('cube'); mode = '${m}'; selectedSlot = 0; activeHotbarList().fill(null)`); run('giveParkFood')(shops[0]); assert.equal(run('getHeldItemKey()'), 'cube_bread', `${m}: it is in your hand`); for (const s of shops.slice(1)) run('giveParkFood')(s);
        for (const s of shops) { assert.ok(run(`inv['${s.gift}']`) >= 1, `${m}: you have ${s.gift}`); assert.ok(run(`activeHotbarList().includes('${s.gift}') || activeBagList().includes('${s.gift}')`), `${m}: you see ${s.gift}`); }
        run("giveParkFood(CubePark.SHOPS[1]); selectedSlot = activeHotbarList().indexOf('pizza_slice'); hunger = 5"); assert.equal(run('inv.pizza_slice'), 2); run('eatHeldFood()'); assert.equal(run('inv.pizza_slice'), 1); assert.ok(run('hunger') > 5); run('eatHeldFood()'); assert.equal(run('inv.pizza_slice || 0'), 0); assert.ok(!run("activeHotbarList().includes('pizza_slice')"), 'eaten');
        run("addItem('apple', 2); travelToDimension('overworld'); parkLookCd = 0; stepPark(0.05)"); for (const f of foods) assert.ok(!run(`inv['${f}']`) && !run(`[...survivalHotbar, ...survivalBag, ...creativeHotbar, ...creativeBag].includes('${f}')`), `${m}: ${f} stays in the park`); assert.ok(run('inv.apple') >= 2, 'Other food stays with you'); assert.ok(run('inv.gold_helmet') >= 1, 'The hat too');
    }
    assert.ok(fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8').includes('CubeCraftActions.callPolice()'), 'The button calls the police');
    pass('CubeCraft: crooks, police and park animals are only in the Cube-a-Verse, and the helicopter takes all six crooks; the food of the Cube-a-Verse is real, eaten, lost at home and not in the search');
} catch (err) {
    fail('CubeCraft police and park food', err);
}

// 🤖🐉 New machines in God Mode, the new Ender Dragon, and Endermen that never disappear
try {
    const { run, reg, CC } = bootCraft();
    CC.makeWorld('Dragon', 'creative', 'peaceful');
    run('active = true; paused = false; flyMode = false; godMode = opMode = false');
    const P = run('player'), kit = run('AnimalKit'), enders = () => run("mobs.filter((m) => m.type === 'enderman').length"), dragon = () => run("mobs.find((m) => m.type === 'dragon')");
    // 👾 Creative -> Survival -> Creative, also on Peaceful
    run("travelToDimension('end')"); assert.equal(enders(), 10); assert.equal(run("mobs.filter((m) => m.type === 'dragon').length"), 1);
    CC.setMode('survival'); for (let i = 0; i < 100; i++) run('hearts = MAX_HEARTS; update(0.05)'); assert.equal(enders(), 10, 'The Endermen must stay when you change to Survival'); assert.equal(run('hearts'), run('MAX_HEARTS'));
    CC.setMode('creative'); for (let i = 0; i < 40; i++) run('update(0.05)'); assert.equal(enders(), 10, 'and when you change back');
    run("mobs = mobs.filter((m) => m.type !== 'enderman')"); for (let i = 0; i < 1600; i++) run('update(0.05)'); assert.equal(enders(), 10, 'An empty End must fill up again'); 
    // Other evil mobs go away on Peaceful and come back afterwards
    run("travelToDimension('nether')"); const evil = run('mobs.filter(isHostileMob).length'); assert.ok(evil > 5);
    CC.setMode('survival'); for (let i = 0; i < 10; i++) run('update(0.05)'); assert.equal(run('mobs.filter(isHostileMob).length'), 0, 'Peaceful stays peaceful'); CC.setMode('creative'); for (let i = 0; i < 4; i++) run('update(0.05)'); assert.equal(run('mobs.filter(isHostileMob).length'), evil, 'and in Creative they are all back');
    CC.setMode('survival'); run("update(0.05); travelToDimension('overworld')"); CC.setMode('creative'); run('update(0.05); update(0.05)'); assert.equal(run("mobs.filter((m) => m.type === 'ghast').length"), 0, 'but never in another place');
    // 🐉 The dragon circles, shoots, dives and rests. She never leaves the island and her numbers stay real
    run("travelToDimension('end'); mode = 'survival'; difficulty = 'normal'"); const acts = new Set(), hits = []; let balls = 0, near = 99, landed = false; const D = dragon(); assert.ok(D.hp >= 80);
    Object.assign(P, { x: 8.5, z: 12.5 }); P.y = run('world.groundHeight(8.5, 12.5)') + 0.01;
    for (let i = 0; i < 1400; i++) { run('mobs = mobs.filter((m) => m.type !== "enderman"); hearts = MAX_HEARTS; hurtCd = 0; player.x = 8.5; player.z = 12.5; update(0.05)'); acts.add(D.act); balls = Math.max(balls, run("arrows.filter((a) => a.owner === 'dragon').length")); landed = landed || D.landed; near = Math.min(near, Math.hypot(D.x - P.x, D.z - P.z)); assert.ok([D.x, D.y, D.z, D.yaw, D.bank, D.climb].every(Number.isFinite) && Math.hypot(D.x, D.z) < 60 && D.y > 34 && D.y < 90, `Dragon lost at ${D.x} ${D.y} ${D.z}`); }
    assert.deepEqual([...acts].sort(), ['breath', 'circle', 'dive', 'rest']); assert.ok(balls >= 2 && landed && near < 9, `She must fight (${balls} balls, landed ${landed}, nearest ${near.toFixed(1)})`);
    run("arrows = [{ x: 5.5, y: 50, z: 12.5, vx: 0, vy: -10, vz: 0, owner: 'dragon', dmg: 2, life: 5 }]; dragonClouds = []; for (let i = 0; i < 40; i++) updateArrows(0.05)"); assert.equal(run('dragonClouds.length'), 1, 'Her fire keeps burning on the ground');
    run('hearts = 10; hurtCd = 0; player.x = 5.5; player.y = dragonClouds[0].y; updateDragonClouds(0.05)'); assert.ok(run('hearts') < 10, 'and it burns');
    run("mode = 'creative'"); D.act = 'circle'; D.actT = 0; const seen = new Set(); for (let i = 0; i < 700; i++) { run('update(0.05)'); seen.add(D.act); } assert.ok(!seen.has('breath') && !seen.has('dive'), 'In Creative she leaves you alone');
    D.hp = 10; run('xpLevel = 0; render3D()'); assert.equal(run("bodyLook(mobs.find((m) => m.type === 'dragon'), 0).look"), 1, 'Below half health she glows red'); run("handleMobDeath(mobs.find((m) => m.type === 'dragon'), mobs.findIndex((m) => m.type === 'dragon')); dynFloatLen = 0; drawDragonMagic()"); assert.equal(run('xpLevel'), 100); assert.ok(run('dragonGone')); for (let i = 0; i < 110; i++) run('update(0.05)'); assert.equal(run('dragonGone'), null, 'The star of light ends');
    // 🤖 The machine: every look has real numbers, fits into its limits and has its door where the game looks for it
    for (const look of ['follower', 'wild', 'baby', 'op', 'cube', 'door', 'door_shut', 'shield']) {
        const made = kit.build('titan_mech', look), num = new Float32Array(made.data), byte = new Uint8Array(made.data); let lo = [99, 99, 99], hi = [-99, -99, -99], gloss = 0;
        for (let v = 0; v < made.verts; v++) { for (let k = 0; k < 3; k++) { const q = num[v * 8 + k]; assert.ok(Number.isFinite(q)); lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); } assert.ok(byte[v * 32 + 28] < kit.BONES); if (byte[v * 32 + 31]) gloss++; }
        for (const i of made.index) assert.ok(i < made.verts); assert.ok(made.verts < 65536);
        if (look === 'door') assert.ok(run(`isMechLocalRideHatch(${(lo[0] + hi[0]) / 2}, ${lo[1]}, ${hi[2]}) && isMechLocalRideHatch(0, ${hi[1]}, ${hi[2]})`), 'The green door must be the boarding place'); else if (!/door|shield/.test(look)) { assert.ok(made.verts > 12000 && gloss > made.verts * 0.6, `${look} must be detailed metal`); assert.ok(hi[1] > 66 && lo[1] > -0.5, 'as tall as before'); }
    }
    run("travelToDimension('overworld'); godMode = true; summonTitanMech(null, false); animalProg = {}; drawAnimals = () => {}; frustumPlanes24.fill(0)"); const tm = run('titanMech');
    for (const state of ['', 'flying', 'sitting', 'bladeMode']) { Object.assign(tm, { flying: false, sitting: false, bladeMode: false }); if (state) tm[state] = true; run('for (let i = 0; i < 40; i++) { elapsed += 0.05; animalQueue.length = 0; dynFloatLen = 0; queueMech(titanMech); }'); const q = run('animalQueue'); assert.ok(q.some((it) => it.species === 'titan_mech' && it.look === 'follower') && q.some((it) => it.worn === 'door' || it.look === 'door'), 'machine and door'); assert.equal(q.some((it) => it.species === 'mech_fire'), state !== 'sitting'); for (const it of q) assert.ok([...kit.pose(it.species, it.at, it.a)].every(Number.isFinite), `Pose ${state}`); }
    assert.ok(run('isMechLocalRideHatch(0, 5.5, 6, true)') && !run('isMechLocalRideHatch(0, 5.5, 6)'), 'The door of a sitting mech is low');
    // Everything that flies has a real body: pearls, eyes, arrows, fireballs, skulls, rockets, TNT, beams, explosions
    const looks = ['ender_pearl', 'eye_ender', 'arrow', 'bone_arrow', 'blaze', 'ghast', 'dragon', 'wither', 'warden', 'horror_boss', 'missile', 'tnt'];
    run("travelToDimension('overworld'); player.y += 30; mobs.length = 0; primedTnts = [{ x: player.x, y: player.y, z: player.z, fuse: 2, vx: 0, vy: 0, vz: 0 }]; arrows = ['player', 'skeleton', 'blaze', 'ghast', 'dragon', 'wither', 'warden', 'horror_boss'].map((owner) => ({ owner, x: player.x + 1, y: player.y, z: player.z, vx: 0, vy: 9, vz: 9, dmg: 0, life: 5 })); enderProjs = ['ender_pearl', 'eye_ender'].map((kind) => ({ kind, x: player.x, y: player.y, z: player.z + 1, vx: 5, vy: 0, vz: 0, life: 4 })); mechMissiles = [{ x: player.x, y: player.y, z: player.z + 9, vx: 0, vy: 0, vz: 20, life: 5 }]; mechBeams = [{ x0: 0, y0: 90, z0: 0, x1: 30, y1: 90, z1: 40, life: 0.5, maxLife: 1, col: [0.1, 0.9, 1] }]; mechExplosions = [{ x: 0, y: 90, z: 0, maxRad: 9, colCore: [1, 0.5, 0.1], colRing: [0, 1, 1], life: 0.5, maxLife: 1 }]; render3D()");
    const air = run("animalQueue.filter((q) => ['flying', 'ray', 'blast'].includes(q.species))");
    for (const look of looks) assert.ok(air.some((q) => q.look === look), `${look} must fly with a real body`);
    const up = air.find((q) => q.look === 'arrow'), beam = air.find((q) => q.species === 'ray');
    assert.ok(Math.abs(up.a.pitch + Math.PI / 4) < 0.01 && Math.abs(up.at.yaw) < 0.01, 'An arrow must point where it flies'); assert.ok(Math.abs(beam.a.long - 50) < 0.01, 'A beam must reach its target');
    for (const q of air) { const m = run(`AnimalKit.build('${q.species}', '${q.look}')`); assert.ok(m && Object.values(m).some((v) => v && v.length > 300), `${q.species} ${q.look} needs a mesh`); }
    assert.ok(run("['sheep', 'wolf', 'cow', 'horse', 'pig', 'chicken'].every((k) => FURRY[k] > 0) && Object.keys(FURRY).every((k) => AnimalKit.SPECIES[k])"), 'Animals must have real fur, and only creatures that exist');
    const kFur = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8'); assert.ok(kFur.includes('furPace < 0.042') && kFur.includes('if (!cubes && furProg &&'), 'A slow device, or a graphics card that refuses the hair, must still draw the animals');
    run('animalProg = null; render3D(); primedTnts = []; arrows = []; enderProjs = []; mechMissiles = []; mechBeams = []; mechExplosions = [];');
    pass('CubeCraft: Endermen stay in every mode, the Ender Dragon fights (fire, dives, rest, fury), realistic metal mechs with a working door, real bodies for everything that flies');
} catch (err) {
    fail('CubeCraft dragon, Endermen and mechs', err);
}

try { // 🧱 Blocky Mode: everybody is built from real blocks, keeps its colours, joints and clothes, and the switch is remembered
    const { sandbox, run, CC } = bootCraft(), kit = run('AnimalKit'), html = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'), kSrcBlocks = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8');
    assert.ok(html.includes('id="btn-cc-blocky"') && html.includes('CubeCraftActions.toggleBlocky()')); assert.equal(run('blockyMode'), false, 'Off at the start');
    const alive = Object.keys(kit.SPECIES).filter((k) => !run('NOT_ALIVE').test(k)); assert.ok(alive.length > 40, `${alive.length} kinds`);
    for (const must of ['pig', 'sheep', 'cow', 'chicken', 'wolf', 'horse', 'zombie', 'creeper', 'skeleton', 'spider', 'enderman', 'villager', 'dragon', 'godzilla', 'titan_mech', 'kraken', 'ghast', 'wither', 'warden', 'cube_kid', 'cube_police', 'cube_sneak', 'ghost']) assert.ok(alive.includes(must), must);
    for (const kind of alive) {
        const look = kind === 'titan_mech' ? 'follower' : 0, real = kit.build(kind, look), m = kit.blocks(kind, look, real), f = new Float32Array(m.data), b = new Uint8Array(m.data), n = new Int8Array(m.data), bones = new Set(), had = new Set(); let round = 0; assert.ok(m.verts > 400 && m.verts < 65536 && m.count === m.index.length && m.left === 0, `${kind}: ${m.verts} corners`);
        if (kind === 'creeper') assert.ok(!kSrcBlocks.includes('{ col: [0.13, 0.13, 0.10] }'), 'Creepers have no claws');
        const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9], lo2 = lo.slice(), hi2 = hi.slice(), rf = new Float32Array(real.data), rb = new Uint8Array(real.data), sum = [0, 0, 0], sum2 = [0, 0, 0];
        for (let v = 0; v < m.verts; v++) { for (let k = 0; k < 3; k++) { const p = f[v * 8 + k]; if (!Number.isFinite(p)) assert.fail(kind); lo[k] = Math.min(lo[k], p); hi[k] = Math.max(hi[k], p); sum[k] += b[v * 32 + 24 + k] / m.verts; } const flat = [20, 21, 22].filter((q) => n[v * 32 + q]).length; if (!flat) assert.fail(`${kind}: every side needs light`); if (flat > 1) round++; bones.add(b[v * 32 + 28]); if (b[v * 32 + 28] !== b[v * 32 + 29]) assert.fail('one block, one bone'); }
        for (let v = 0; v < real.verts; v++) { for (let k = 0; k < 3; k++) { const p = rf[v * 8 + k]; lo2[k] = Math.min(lo2[k], p); hi2[k] = Math.max(hi2[k], p); sum2[k] += rb[v * 32 + 24 + k] / real.verts; } had.add(rb[v * 32 + 28]); }
        assert.ok(round > m.verts * 0.05 && round < m.verts * 0.95, `${kind}: round edges and flat sides (${round} of ${m.verts})`);
        const wide = Math.max(...hi2.map((h2, k) => h2 - lo2[k])); for (let k = 0; k < 3; k++) assert.ok(Math.abs(lo[k] - lo2[k]) < wide * 0.13 && Math.abs(hi[k] - hi2[k]) < wide * 0.13, `${kind}: the same size (${lo[k]} ${lo2[k]} ${hi[k]} ${hi2[k]})`);
        for (const i of m.index) if (i >= m.verts) assert.fail(kind); assert.ok(bones.size >= Math.max(1, had.size * 0.6), `${kind}: ${bones.size} of ${had.size} joints`);
        for (let q = 0; q < m.count; q += 3 * 301) { const [x, y, z] = [0, 1, 2].map((j) => m.index[q + j] * 8), A = [0, 1, 2].map((k) => f[y + k] - f[x + k]), B = [0, 1, 2].map((k) => f[z + k] - f[x + k]), C = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]]; assert.ok(C.reduce((s, c, k) => s + c * n[x * 4 + 20 + k], 0) > 0, `${kind}: sides look outside`); }
    }
    // The saddle is cut together with the horse
    const plain = kit.build('horse', 0), saddle = kit.build('horse', 'saddle'), both = kit.together(plain, saddle); assert.equal(both.verts, plain.verts + saddle.verts); assert.notDeepEqual([...new Uint8Array(kit.blocks('horse', 0, both).data)].slice(0, 90000), [...new Uint8Array(kit.blocks('horse', 0).data)].slice(0, 90000));
    // In the game: the normal body shows first, then the blocks; houses and rides never change
    CC.makeWorld('Blocks', 'creative', 'peaceful'); let made = 0, drawn = 0, gone = 0; const none = () => {}; sandbox.fakeGl = new Proxy({ createBuffer: () => ({ n: ++made }), deleteBuffer: () => { gone++; }, createTexture: () => ({}), drawElements: () => { drawn++; } }, { get: (t, k) => (k in t ? t[k] : /^[A-Z_0-9]+$/.test(k) ? 1 : none) });
    run("global.__gl = gl; gl = global.fakeGl; vaoEnabled = false; animalProg = {}; aLoc = {}; furProg = null; animalBodies.clear()"); const frame = () => run("animalQueue.length = 0; for (const [species, look, worn] of [['cow', 1, ''], ['horse', 0, 'saddle'], ['cube_castle', 0, '']]) animalQueue.push({ species, look, worn, a: { time: 1, walk: 0, go: 0 }, at: { x: 0, y: 40, z: 0, yaw: 0, scale: 1 }, light: 1, hurt: 0 }); drawAnimals(new Float32Array(16), new Float32Array(16), 0, 90, 1)");
    for (let i = 0; i < 6; i++) frame(); assert.ok(!run('[...animalBodies.keys()]').some((k) => k.startsWith('blocky')), 'No blocks while it is off'); drawn = 0; frame(); assert.equal(drawn, 4);
    assert.equal(run('ExtraArcadeGames.registry.cubecraft._testBlocky(true)'), true); assert.equal(sandbox.localStorage.getItem('cube_craft_blocky'), '1'); drawn = 0; frame(); assert.equal(drawn, 4, 'Everybody stays in sight'); for (let i = 0; i < 6; i++) frame(); const keys = run('[...animalBodies.keys()]').filter((k) => k.startsWith('blocky')); assert.equal([...keys].sort().join(), 'blocky cow 1,blocky horse 0+saddle'); drawn = 0; frame(); assert.equal(drawn, 3, 'Horse and saddle are one body now');
    CC.toggleBlocky(); assert.equal(run('blockyMode'), false); assert.equal(sandbox.localStorage.getItem('cube_craft_blocky'), '0'); assert.equal(gone, 4, 'The memory is free again'); drawn = 0; frame(); assert.equal(drawn, 4);
    pass(`CubeCraft Blocky Mode: ${alive.length} kinds of creatures are built from blocks, with their own colours and joints; saddles stay on top; the switch is remembered`);
} catch (err) {
    fail('CubeCraft Blocky Mode', err);
}

// 📰 Cubing news: official stories, newest first, new ones come by themselves
try {
    const box = { module: { exports: {} } }; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'news-feed.js'), 'utf8'), box); const News = box.module.exports;
    assert.deepEqual([['333', 'single', 251], ['555bf', 'single', 11859], ['333fm', 'single', 16], ['333fm', 'average', 1900], ['333mbf', 'single', 380350302]].map((q) => News.result(...q)), ['2.51 seconds', '1:58.59', '16 moves', '19.00 moves', '63/65 cubes in 58:23']);
    const was = { world: { 333: { single: 276, average: 351 } }, canada: { 333: { single: 313, average: 480 } } }, now = { world: { 333: { single: 251, average: 351 } }, canada: { 333: { single: 251, average: 479 } } };
    const wr = News.recordNews(was, now, '2026-12-24T00:00:00Z');
    assert.deepEqual([...wr].map((n) => n.id), ['wr-world-333-single-251', 'wr-canada-333-average-479'], 'Each better record is one story, the biggest one only');
    assert.equal(News.recordNews(null, now, 'x').length + News.recordNews(now, now, 'x').length + News.recordNews(now, was, 'x').length, 0);
    const comps = News.competitionNews([{ id: 'Fun2027', name: 'Fun <b>2027', city: 'Vancouver, British Columbia', country_iso2: 'CA', announced_at: '2026-12-20T00:00:00Z', end_date: '2027-01-02', event_ids: ['333', 'clock'] }, { id: 'X', name: 'X', country_iso2: 'US', announced_at: '2026-12-20T00:00:00Z' }]);
    assert.ok(comps.length === 1 && comps[0].title === '⭐ In BC: Fun 2027 is coming!' && comps[0].text.includes('3x3, Clock') && comps[0].until === '2027-01-02');
    const item = (title, date, link, text) => `<item><title>${title}</title><description><![CDATA[${text}]]></description><pubDate>${date}</pubDate><dc:creator>A</dc:creator><link>${link}</link></item>`;
    const posts = News.postNews(item('Big &amp; New', 'Wed, 23 Dec 2026 01:00:00 +0000', 'https://www.worldcubeassociation.org/posts/big-new', '<p>Dear WCA Community, <script>bad()</script>hello</p>') + item('Integrity Committee Digest', 'Wed, 23 Dec 2026 01:00:00 +0000', 'https://www.worldcubeassociation.org/posts/i', 'x') + item('Trick', 'Wed, 23 Dec 2026 02:00:00 +0000', 'javascript:alert(1)', 'x'));
    assert.deepEqual([...posts].map((p) => [p.title, p.text, p.url].join('|')), ['📰 Big & New|hello|https://www.worldcubeassociation.org/posts/big-new', '📰 Trick|x|https://www.worldcubeassociation.org/']);
    assert.deepEqual([...News.merge(comps, posts, posts)].map((p) => p.iso.slice(0, 13)), ['2026-12-23T02', '2026-12-23T01', '2026-12-20T00'], 'Newest first, each story once');
    // The page: the robot file first, then the official site; a second look adds the new story
    const page = fs.readFileSync(path.join(ROOT, 'news.html'), 'utf8'), feed = JSON.parse(fs.readFileSync(path.join(ROOT, 'news-feed.json'), 'utf8'));
    assert.ok(feed.items.length >= 20 && feed.records.world['333'].single > 0 && feed.items.every((n) => n.url.startsWith('https://www.worldcubeassociation.org/')));
    const code = page.slice(page.indexOf('        // --- LIVE NEWS'), page.indexOf('        function getCategoryName(cat)')), help = page.slice(page.indexOf('        function escapeHTML(str)'), page.indexOf('        // --- REACTION HANDLER'));
    const els = {}, el = () => ({ innerHTML: '', textContent: '', hidden: false, classList: { toggle() {} }, kids: [], replaceChildren() { this.kids = []; }, appendChild(k) { this.kids.push(k); } }), said = [];
    let answers = {}; const get = async (url) => { const a = Object.entries(answers).find(([k]) => url.includes(k)); return { ok: Boolean(a), json: async () => a && a[1] }; };
    const run = new Function('document', 'fetch', 'CubeNews', 'showToast', 'isAdminLoggedIn', 'newsListContainer', 'articlesCountBadge', 'getCategoryName', `let newsArticles = [{ id: 'news-1', title: 'Old', date: 'June 2026', category: 'tips', author: 'a', content: 'c' }], userReactions = {}, currentFilter = 'all', searchQuery = '';\n${code}\n${help}\nreturn { refreshLiveNews, renderArticles, shown: () => newsShown };`)(
        { getElementById: (id) => (els[id] ||= el()), createElement: el }, get, News, (t) => said.push(t), async () => false, els.list = el(), els.count = el(), String);
    const story = (id, iso, title) => ({ id, iso, title, category: 'community', badge: 'B', author: 'A', text: 'T', url: 'https://www.worldcubeassociation.org/x', link: 'Go' });
    answers = { 'news-data/news-feed.json': { items: [story('a', '2026-12-01T00:00:00Z', 'First')], records: { world: { 333: { single: 276 } }, canada: {} } } };
    await run.refreshLiveNews(); await run.renderArticles();
    assert.ok(els.list.kids.length === 2 && els.list.kids[0].innerHTML.includes('First') && els.list.kids[1].innerHTML.includes('Old'));
    answers['news-data/news-feed.json'].items.unshift(story('b', '2026-12-24T00:00:00Z', 'Second <img>'));
    answers['api/v0/records'] = { world_records: { 333: { single: 251 } }, national_records: {} };
    await run.refreshLiveNews(); await run.renderArticles();
    const top = els.list.kids.map((k) => k.innerHTML);
    assert.ok(top.length === 4 && top.some((t) => t.includes('Second &lt;img&gt;')) && top.slice(0, 2).some((t) => t.includes('New 3x3 single world record: 2.51 seconds')) && said.join().includes('2 new stories'), 'New stories must come by themselves');
    assert.ok(els['live-records'].innerHTML.includes('2.51 seconds'));
    answers = {}; await run.refreshLiveNews(); await run.renderArticles();
    assert.equal(els.list.kids.length, 4, 'Without internet the stories stay'); assert.match(els['live-status'].textContent, /Offline/);
    const job = fs.readFileSync(path.join(ROOT, '.github/workflows/cubing-news.yml'), 'utf8');
    assert.ok(/cron: '7,37 /.test(job) && job.includes('tools/update-news.mjs') && job.includes('HEAD:news-data'));
    pass('Cubing news: official records, competitions and posts become stories, newest first; the page adds new ones by itself, stays safe and works offline');
} catch (err) {
    fail('Cubing news check', err);
}

// ⛳ Cube Golf: one shot for each hole, and each hole can be done with one shot
try {
    const html = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'), from = html.indexOf("        const golfCanvas = document.getElementById('canvas-golf');");
    const code = html.slice(from, html.indexOf('        // ==========================================\n        // GAME 26', from));
    const els = {}, hear = {}, el = (id) => (els[id] ||= { textContent: '', addEventListener: (t, f) => { hear[id + t] = f; }, getContext: () => null, getBoundingClientRect: () => ({ left: 0, top: 0, width: 720, height: 440 }), width: 720, height: 440, classList: { contains: () => false } });
    const run = new Function('document', 'window', 'localStorage', 'playSfx', 'addArcadeCoins', 'pauseAllActiveGames', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'Prop', code + '\nreturn (c) => eval(c);')({ getElementById: el }, {}, { getItem: () => null, setItem() {} }, () => {}, (n) => n, () => {}, () => 1, () => {}, { now: () => 0 }, {});
    const holes = run('GOLF_HOLES');
    assert.equal(holes.length, 9);
    const shoot = (H, deg, dist, wait = 0) => {
        const a = deg * Math.PI / 180, b = { x: H.tee.x, y: H.tee.y, vx: Math.cos(a) * dist * run('GOLF_POWER'), vy: Math.sin(a) * dist * run('GOLF_POWER') }, gates = H.movers.map((m) => ({ ...m }));
        const move = run('golfMoveGates'), step = run('golfStep');
        for (let i = 0; i < wait; i++) move(gates);
        for (let i = 0; i < 900; i++) { move(gates); const end = step(b, gates, H); if (end) return end; }
        return 'stop';
    };
    const good = holes.map((H, n) => { // a good shot must also work when the hand is not exact
        for (let wait = 0; wait <= (H.movers.length ? 120 : 0); wait += 40) for (let dist = 70; dist <= 125; dist += 5) for (let deg = 0; deg < 360; deg += 1) {
            if (shoot(H, deg, dist, wait) !== 'in') continue;
            let near = 0;
            for (const d of [-0.8, 0.8]) for (const p of [-4, 0, 4]) near += shoot(H, deg + d, dist + p, wait) === 'in';
            if (near >= 5) return { deg, dist, wait };
        }
        return assert.fail(`Hole ${n + 1} (${H.name}) cannot be done in one shot`);
    });
    // Play the real game with these shots: nine holes in one
    const tap = (type, x, y) => hear['canvas-golf' + type]({ preventDefault() {}, clientX: x, clientY: y });
    const pull = ({ deg, dist }) => { const a = deg * Math.PI / 180; tap('pointerdown', 400, 200); tap('pointermove', 400 - Math.cos(a) * dist, 200 - Math.sin(a) * dist); tap('pointerup', 0, 0); };
    run('startGolfGame()');
    good.forEach((shot, n) => {
        assert.equal(run('golfHoleIdx'), n, `Hole ${n} did not count`);
        for (let i = 0; i < shot.wait; i++) run('updateGolf()');
        pull(shot);
        assert.equal(els['golf-shot'].textContent, '0');
        for (let i = 0; i < 1000 && run('golfHoleIdx') === n && !run('golfLost'); i++) run('updateGolf()');
    });
    assert.equal(run('golfHoleIdx'), 9);
    assert.ok(run('golfScore') >= 1800);
    // A bad shot loses at once; a tap starts the same hole again without points
    run('startGolfGame(4)');
    pull({ deg: 0, dist: 60 });
    for (let i = 0; i < 1000 && !run('golfLost'); i++) run('updateGolf()');
    assert.match(run('golfLost'), /SPLASH/);
    pull(good[4]);
    assert.ok(run('golfLost'), 'There must be no second shot');
    for (let i = 0; i < 50; i++) run('updateGolf()');
    tap('pointerdown', 300, 200);
    assert.equal([run('golfHoleIdx'), run('golfLost'), run('golfScore'), run('golfStrokes')].join(), '4,,0,0');
    run('startGolfGame(0)'); pull({ deg: 180, dist: 40 });
    for (let i = 0; i < 1000 && !run('golfLost'); i++) run('updateGolf()');
    assert.match(run('golfLost'), /NOT IN/);
    pass('Cube Golf: each of the 9 holes can be done in one shot (also with a hand that is not exact), a miss or a splash loses, then the same hole starts again');
} catch (err) {
    fail('Cube Golf one-shot check', err);
}

// 🌻 Plants vs Cubes: 74 plants, 76 zombies, 100 levels, one rising difficulty curve, old saves, and a bot that has to win
try {
    const pvHtml = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8');
    const pvFrom = pvHtml.indexOf("        const pvzCanvas = document.getElementById('canvas-pvz');");
    const pvCode = pvHtml.slice(pvFrom, pvHtml.indexOf('\n        }\n', pvHtml.indexOf('        function renderPvzIdle() {', pvFrom)) + 11);
    const pvBot = `// The bot: suns first, then a shooter where zombies come, walls in front, bombs in an emergency. It cannot see into solid mist.
        const BOT = {
            pace: 0.3, // seconds between two moves
            power: { puffshroom: 21, peashooter: 28, snowpea: 32, repeater: 50, firepea: 42, gatling: 90, starfruit: 26, threepeater: 40, cattail: 44, bamboo: 40, boomer: 60, venom: 38, zap: 50, splash: 42, dragon: 85, gourd: 45, laser: 62, cornlob: 30, melonpult: 60, wintermelon: 68, pine: 55, oak: 70, clam: 50, bee: 30, berry: 42, cactus: 45, banana: 40, lavalily: 45, popcorn: 90, storm: 90, egg: 55, cubeflower: 95 },
            wide: ['popcorn', 'storm', 'pine', 'cubeflower'], // these help every lane
            traps: ['cherry', 'jalapeno', 'squash', 'potatomine', 'iceshroom', 'plum', 'starfall', 'frostmine', 'ghostpepper', 'thyme', 'chomper', 'twister', 'hypno', 'bouncer'],
            close: ['dragon', 'boomer', 'puffshroom']
        };
        spawnPvzBurst = () => {}; updatePvzHud = () => {}; renderPvzSeedSlots = () => {};
        function botWave(level, loadout, secondsMax = 900) {
            pvzMode = 'levels'; pvzLevelUnlocked = Math.max(1, level); pvzPickerPendingLevel = null; pvzLevel = level;
            pvzLoadout = loadout || pvzBestLoadout(level);
            const bad = pvzLoadout.filter((id) => PVZ_PLANTS[id].unlockLevel > level && !(id === 'lilypad' && pvzLevelInfo(level).stage === 'water'));
            if (bad.length) throw new Error('locked plants used: ' + bad);
            beginPvzBattle(level);
            pvzFastMode = true; // the game's own 2x button: steps of 0.1 s
            let t = 0, think = 0, lost = 0, close = 0;
            const hurtPlant = pvzDamagePlant; pvzDamagePlant = (p, d) => { const dead = hurtPlant(p, d); if (dead) lost++; return dead; };
            const DT = 0.05;
            while (pvzActive && t < secondsMax) {
                updatePvz(DT); t += 2 * DT; think -= 2 * DT;
                if (pvzActive && think <= 0) { think = BOT.pace; botThink(t); close += Math.max(0, 620 - pvzZombies.reduce((m, z) => Math.min(m, z.x), 620)) * BOT.pace; }
            }
            pvzDamagePlant = hurtPlant;
            const mowers = pvzMowers.filter((m) => m.state === 'ready').length;
            return botWave.last = { lost, close: Math.round(close / t), won: pvzLevelComplete, t: Math.round(t), wave: pvzWave, mowers, plants: pvzGrid.flat().filter(Boolean).length, sun: pvzSun, stuck: t >= secondsMax };
        }
        function botPut(id, r, c) {
            if (!pvzLoadout.includes(id) || (pvzCooldowns[id] || 0) > 0.05 || pvzSun < PVZ_PLANTS[id].cost || !isPvzPlantUnlocked(id)) return false;
            const p = pvzGrid[r][c], cfg = PVZ_PLANTS[id], wetTile = pvzIsWaterRow(r);
            if (p && p.type !== 'lilypad' && !(p.type === id && ['wallnut', 'tallnut', 'thistle', 'phoenix'].includes(id))) return false;
            if (wetTile && !cfg.aquatic && !cfg.instant && !(p && p.type === 'lilypad')) { if (p) return false; return id !== 'lilypad' && botPut('lilypad', r, c); }
            if (!wetTile && cfg.aquatic) return false;
            if (pvzGraveAt(r, c)) return false;
            if (pvzNeedsPot(r, c) && !cfg.isPot) return botPut('flowerpot', r, c); // on the roof: first the pot
            pvzSelectedPlant = id; pvzShovelMode = pvzFoodMode = false;
            const before = pvzGrid[r][c], had = pvzSun;
            handlePvzLawnClick(PVZ_LAWN_X + (c + 0.5) * PVZ_CELL_W, PVZ_LAWN_Y + (r + 0.5) * PVZ_CELL_H);
            return pvzGrid[r][c] !== before || pvzSun < had;
        }
        function botThink(t) {
            for (const s of [...pvzSuns]) if (!s.collecting && s.life < PVZ_SUN_LIFE - 1) collectPvzSunAt(s.x, s.y);
            for (const l of [...pvzLeaves]) pvzTakeLeafAt(l.x, l.y);
            const have = (id) => pvzLoadout.includes(id), ready = (id) => have(id) && !(pvzCooldowns[id] > 0.05), bank = pvzRule() === 'bank';
            const seen = pvzZombies.filter((z) => z.hp > 0 && z.x < 890 && !pvzBehindMist(z.x, z.y)), colOf = (x) => Math.floor((x - PVZ_LAWN_X) / PVZ_CELL_W);
            const rows = [0, 1, 2, 3, 4].map((r) => {
                const zs = seen.filter((z) => pvzZombieOccupiesRow(z, r)), front = zs.reduce((m, z) => Math.min(m, z.x), 999);
                let guns = 0; for (const p of pvzGrid[r]) if (p) guns += BOT.power[p.type] || 0;
                for (const q of [r - 1, r + 1]) if (pvzGrid[q]) for (const p of pvzGrid[q]) if (p && ['threepeater', 'splash', 'dragon', 'oak'].includes(p.type)) guns += BOT.power[p.type] * 0.9;
                for (const p of pvzGrid.flat()) if (p && p.row !== r && BOT.wide.includes(p.type)) guns += BOT.power[p.type] * 0.25;
                const hp = zs.reduce((n, z) => n + z.hp + z.shieldHp, 0);
                return { r, zs, front, guns, hp, need: hp / 8 - guns, mower: pvzMowers[r].state === 'ready' };
            });
            // 0. The balls of the boss, and Plant Food for the best gun of a lane in danger
            const ball = pvzBossHazards.find((h) => h.type === 'boulder' && h.x < 800);
            if (ball && ball.sub === 'fire' && ready('iceshroom')) for (let k = 0; k < 9; k++) if (botPut('iceshroom', ball.row, k) || botPut('iceshroom', (ball.row + 1) % 5, k)) return;
            if (ball && ball.sub === 'ice' && ready('jalapeno')) for (let k = 0; k < 9; k++) if (botPut('jalapeno', ball.row, k)) return;
            const hungry = pvzFood && [...rows].filter((w) => w.guns && (w.front < 520 || pvzFood === 3 || pvzLevelInfo(pvzLevel).boss)).sort((a, b) => a.front - b.front)[0];
            if (hungry) { const p = pvzGrid[hungry.r].filter((q) => q && BOT.power[q.type] && !(q.boost > 0)).sort((a, b) => BOT.power[b.type] - BOT.power[a.type])[0]; if (p) { togglePvzFood(); handlePvzLawnClick(pvzTileX(p.col), pvzTileY(p.row)); return; } }
            // 1. Emergency: somebody is close and the guns will not stop them in time
            for (const w of [...rows].sort((a, b) => a.front - b.front)) {
                if (w.front > 560) continue;
                const near = w.zs.filter((z) => z.x < w.front + 150), hp = near.reduce((n, z) => n + z.hp, 0), time = Math.max(0.5, (w.front - 200) / 14);
                if (hp < w.guns * time * 0.6 && w.front > 300) continue;
                const c = Math.max(0, Math.min(8, colOf(w.front - 10)));
                const spots = [c, c + 1, c - 1, c - 2].filter((k) => k >= 0 && k < 9);
                if (w.zs.length && ready('jalapeno') && (hp > 200 || w.front < 300)) for (let k = 0; k < 9; k++) if (botPut('jalapeno', w.r, k)) return;
                if (ready('cherry')) for (const q of [w.r, w.r - 1, w.r + 1]) if (q >= 0 && q < 5) for (const k of spots) if (botPut('cherry', q, k)) return;
                for (const id of ['twister', 'plum', 'starfall', 'iceshroom', 'thyme', 'clover']) if (ready(id)) for (let k = 0; k < 9; k++) if (botPut(id, w.r, id === 'plum' ? spots[k % spots.length] : k)) return;
                for (const id of ['squash', 'ghostpepper', 'hypno', 'bouncer', 'frostmine', 'potatomine', 'chomper']) if (ready(id)) for (const k of id === 'squash' || id === 'ghostpepper' ? spots : [c - 2, c - 1, c]) if (k >= 0 && botPut(id, w.r, k)) return;
            }
            // 2. A lane with visitors and no gun at all
            const cool = pvzZombies.some((z) => z.kind === 'lava'), hot = (id) => cool && ['dragon', 'firepea', 'lavalily'].includes(id) ? 0.3 : 1; // fire is weak against lava
            const guns = pvzLoadout.filter((id) => BOT.power[id]).sort((a, b) => BOT.power[b] * hot(b) - BOT.power[a] * hot(a));
            const gun = (w, max) => {
                for (const id of guns) {
                    if (PVZ_PLANTS[id].cost > max || !ready(id) || pvzSun < PVZ_PLANTS[id].cost) continue;
                    const cols = BOT.close.includes(id) ? [4, 5, 3, 2] : [2, 3, 1, 4, 5, 0];
                    for (const c of cols) if (w.front > PVZ_LAWN_X + (c + 1) * PVZ_CELL_W && botPut(id, w.r, c)) return true;
                }
                return false;
            };
            const suns = pvzGrid.flat().filter((p) => p && PVZ_SUN_PLANTS.includes(p.type) && p.type !== 'lantern').length;
            const bare = rows.filter((w) => w.zs.length && !w.guns).sort((a, b) => a.front - b.front);
            const early = suns < 3 && !bank;
            for (const w of bare) if (!early || w.front < 720) { if (gun(w, 999)) return; if (w.front < 640 && ready('potatomine') && botPut('potatomine', w.r, Math.max(0, colOf(w.front) - 2))) return; if (w.front < 560) { for (const id of ['squash', 'wallnut', 'thistle', 'tallnut', 'phoenix']) if (ready(id) && botPut(id, w.r, Math.max(0, colOf(w.front) - 1))) return; } }
            // save up for the lane without a gun
            const saving = bare.some((w) => w.front < 700);
            // 3. Sun
            const goal = bank ? 0 : Math.min(10, 4 + Math.floor(t / 14));
            if (!saving && suns < goal) for (const id of pvzDark(pvzStage) ? ['goldrose', 'moonbell', 'sunshroom'] : ['goldrose', 'twinsunflower', 'sunflower', 'moonbell']) if (ready(id) && (id === 'sunflower' || id === 'sunshroom' || suns >= 4)) for (const c of [0, 1]) for (const r of [2, 1, 3, 0, 4]) if (rows[r].front > 330 && botPut(id, r, c)) return;
            // 4. Light
            if (pvzStage === 'fog' && ready('lantern') && pvzGrid.flat().filter((p) => p && p.type === 'lantern').length < 2) for (const r of [1, 3]) if (!pvzGrid[r].some((p) => p && p.type === 'lantern') && botPut('lantern', r, 1) ) return;
            if (saving) return;
            // 5. More guns where they are needed most, walls in front of guns
            for (const w of [...rows].sort((a, b) => b.need - a.need)) if (w.need > 0 && w.front < 900 && gun(w, 999)) return;
            for (const id of ['phoenix', 'thistle', 'tallnut', 'wallnut']) if (ready(id) && (suns >= Math.min(goal, 6))) {
                for (const w of [...rows].sort((a, b) => b.hp - a.hp)) { if (!w.guns) continue; for (const c of [6]) { const p = pvzGrid[w.r][c]; if ((!p || p.type === 'lilypad' || (p.type === id && p.hp < p.maxHp * 0.4)) && w.front > PVZ_LAWN_X + c * PVZ_CELL_W + 20 && botPut(id, w.r, c)) return; } }
            }
            if (suns < goal && !bank && pvzSun < 400) return;
            for (const w of [...rows].sort((a, b) => a.guns - b.guns)) { const best = guns.find((id) => ready(id)); if (best && pvzSun >= PVZ_PLANTS[best].cost + (t < 60 ? 0 : 150) && gun(w, 999)) return; }
        }`;
    // Own small page: the game without a canvas, with its own storage
    const pvBoot = (store = {}, bot = '') => {
        const el = () => ({ style: {}, dataset: {}, innerHTML: '', textContent: '', classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, addEventListener() {}, appendChild() {}, querySelectorAll: () => [], setAttribute() {}, focus() {}, close() { this.open = false; }, showModal() { this.open = true; } });
        const els = {}, dice = { n: 1 }, M = Object.create(null);
        for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k];
        M.random = () => { dice.n = (dice.n * 1664525 + 1013904223) % 4294967296; return dice.n / 4294967296; };
        const doc = { getElementById: (id) => (id === 'canvas-pvz' ? null : (els[id] ||= el())), querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, createElement: el, body: el(), head: el() };
        const world = {
            window: { addEventListener() {}, document: doc }, document: doc, Math: M, HTMLElement: function HTMLElement() {}, performance: { now: () => 0 }, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, setTimeout: () => 1, clearTimeout() {},
            localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } }, addArcadeCoins: (n) => n, getArcadeCoins: () => 0, playSfx() {}, showToast() {}, pauseAllActiveGames() {}
        };
        return { run: new Function(...Object.keys(world), `${pvCode}\n${bot}\nreturn (code) => eval(code);`)(...Object.values(world)), els, store, dice };
    };
    const pv = pvBoot({ cube_pvz_level: '101' }), run = pv.run;

    // 1. Every plant: data, card, tab, picture, price
    const plants = run('PVZ_PLANTS'), order = run('PVZ_PLANT_ORDER'), tabs = run('PVZ_TABS');
    assert.equal(Object.keys(plants).length, 119);
    assert.equal(order.length, 119, 'There must be 119 plants');
    for (let n = 2; n <= 101; n++) assert.ok(order.some((id) => plants[id].unlockLevel === n), `Winning level ${n - 1} must give a new plant`);
    const oldPlants = { sunflower: 1, peashooter: 1, wallnut: 2, cherry: 2, potatomine: 3, snowpea: 3, puffshroom: 4, repeater: 4, jalapeno: 5, chomper: 5, lilypad: 6, cattail: 6, firepea: 7, tallnut: 7, squash: 8, starfruit: 8, threepeater: 9, twinsunflower: 9, melonpult: 10, wintermelon: 10, gatling: 11, iceshroom: 8, flowerpot: 9 };
    for (const [id, level] of Object.entries(oldPlants)) assert.equal(plants[id].unlockLevel, level, `${id} must keep its old unlock level`);
    const inTabs = new Set(Object.keys(tabs).filter((t) => t !== 'all').flatMap((t) => [...tabs[t].ids]));
    run("pvzMode = 'levels'; setPvzTab('all'); renderPvzPickerDialog()");
    const cards = pv.els['pvz-almanac-grid'].innerHTML;
    order.forEach((id) => {
        const p = plants[id];
        assert.ok(p.id === id && p.name && p.icon && p.desc && p.desc.length <= 60, `${id} needs a name, an icon and a short text`);
        assert.ok(p.cost >= 0 && p.cost <= 500 && p.cd > 0 && p.hp > 0 && p.unlockLevel >= 1 && p.unlockLevel <= 101, `${id} needs a sensible price, reload time, health and unlock level`);
        assert.ok(inTabs.has(id), `${id} must be on a page of the plant chooser`);
        assert.ok(cards.includes(p.name), `${id} needs a card in the plant chooser`);
        assert.ok(new RegExp(`[\\s,{]${id}(\\(ctx|:|,)`).test(pvCode.slice(pvCode.indexOf('const PvzArt'))), `${id} needs its own painted picture`);
    });

    // 2. Every new plant does its own job on the lawn
    const act = (stage, setup, seconds) => run(`{ pvzMode = 'levels'; pvzLevel = 35; pvzPickerPendingLevel = null; pvzLoadout = ['sunflower']; beginPvzBattle(35); pvzStage = '${stage}'; pvzGraves = []; pvzWaveQueue = ['basic']; pvzSpawnTimer = 9999; pvzSkySunTimer = Infinity; pvzSun = 0;
        const put = (id, r, c, o) => (pvzGrid[r][c] = Object.assign({ type: id, row: r, col: c, hp: PVZ_PLANTS[id].hp, maxHp: PVZ_PLANTS[id].hp, timer: 0.05, armed: true, recoil: 0, chillTimer: 0, squashAnim: 0, bobPhase: 0 }, o));
        const foe = (kind, r, x, o) => { const z = spawnPvzZombie(kind, r); z.x = x; z.hp = z.maxHp = 900; return Object.assign(z, o); };
        const go = (s) => { for (let i = 0; i < s * 20; i++) updatePvz(0.05); };
        globalThis.__pv = (() => { ${setup} })(); }`) || (() => { const r = globalThis.__pv; delete globalThis.__pv; return r; })();
    const jobs = {
        prickle: ["put('prickle', 1, 4); const z = foe('cone', 1, 500); go(2); return z.hp < 880 && pvzGrid[1][4].hp === 300;"],
        cornlob: ["const p = put('cornlob', 1, 1); const z = foe('cone', 1, 760); let held = false; for (let i = 0; i < 10; i++) { go(1); held = held || z.holdTimer > 0; } return z.hp < 780 && held;"],
        lantern: ["put('lantern', 2, 1); go(0.5); return [...pvzFogClearTimers].map((t) => t > 0).join() === 'false,true,true,true,false';", 'fog'],
        aloe: ["put('aloe', 2, 2); const n = put('wallnut', 2, 3); n.hp = 50; go(2); return n.hp > 80;"],
        bamboo: ["put('bamboo', 1, 1); const a = foe('cone', 1, 500), b = foe('cone', 1, 700); go(1.5); return a.hp < 900 && b.hp < 900;"],
        honey: ["put('honey', 1, 1); const a = foe('cone', 1, 700), b = foe('cone', 2, 700); go(5); return a.x > b.x + 8;"],
        frostmine: ["put('frostmine', 1, 4); const a = foe('cone', 1, 500), b = foe('cone', 2, 520); go(0.5); return a.holdTimer > 3 && b.holdTimer > 3 && !pvzGrid[1][4];"],
        blower: ["put('blower', 1, 2); const a = foe('cone', 1, 500); go(1.5); return a.x > 560;"],
        stump: ["put('peashooter', 1, 1); put('stump', 1, 3); foe('cone', 1, 860); let hot = false; for (let i = 0; i < 60; i++) { go(0.05); hot = hot || pvzPeas.some((q) => q.fire); } return hot;"],
        boomer: ["put('boomer', 1, 1); const a = foe('cone', 1, 430); let least = 900, hits = 0; for (let i = 0; i < 50; i++) { go(0.05); if (a.hp < least) { hits++; least = a.hp; } } return hits >= 2;"],
        clover: ["put('clover', 1, 1, { timer: 0.1 }); const w = put('wallnut', 3, 3); w.hp = 9; const a = foe('cone', 1, 500), x = a.x; go(0.6); return !pvzGrid[1][1] && (a.holdTimer > 0 || a.x > x || w.hp > 9 || pvzSuns.length > 2);"],
        magnet: ["put('magnet', 1, 3); const a = foe('bucket', 1, 600); go(0.5); return a.armorLost === true && a.hp < 500;"],
        venom: ["put('venom', 1, 1); const a = foe('cone', 1, 400); go(0.9); pvzGrid[1][1] = null; pvzPeas = []; const h = a.hp; go(2); return h < 900 && a.hp < h - 12;"],
        kelp: ["put('kelp', 2, 4); const a = foe('cone', 2, 500), n = pvzDefeated; go(0.3); return !pvzGrid[2][4] && !pvzZombies.includes(a) && pvzDefeated === n + 1;", 'water'],
        zap: ["put('zap', 1, 1); const l = [foe('cone', 1, 500), foe('cone', 1, 620), foe('cone', 2, 700), foe('cone', 3, 740)]; go(0.3); return l.every((z) => z.hp < 900);"],
        thistle: ["put('thistle', 1, 4); const a = foe('cone', 1, 500); go(4); return a.hp < 860 && pvzGrid[1][4].hp < 720;"],
        splash: ["put('splash', 2, 1); const l = [1, 2, 3].map((r) => foe('cone', r, 600)); go(2.5); return l.every((z) => z.hp < 900);", 'water'],
        bubble: ["put('bubble', 1, 2); const w = put('wallnut', 1, 3), h = w.hp; go(0.5); pvzDamagePlant(w, 60); return w.shield > 0 && w.hp === h;"],
        drum: ["put('drum', 1, 1); put('peashooter', 1, 2); put('peashooter', 4, 2); const a = foe('garg', 1, 860, { speed: 0, maxHp: 9e4, hp: 9e4 }), b = foe('garg', 4, 860, { speed: 0, maxHp: 9e4, hp: 9e4 }); go(24); return 9e4 - a.hp > (9e4 - b.hp) * 1.2;"],
        sunshroom: ["const p = put('sunshroom', 1, 1); const got = []; for (let i = 0; i < 80 / 0.05; i++) { pvzSkySunTimer = 99; go(0.05); for (const s of pvzSuns) got.push(s.value); pvzSuns.length = 0; if (i === 13 * 20 || i === 17 * 20 || i === 28 * 20 || i === 32 * 20) got.push('size' + p.size); } return got.join();", 'night', '25,size1,size2,50,size2,size3,75,75'],
        moonbell: ["put('moonbell', 1, 1); go(1); return pvzSuns.length === 1 && pvzSuns[0].value === 50;", 'night'],
        ghostpepper: ["put('ghostpepper', 1, 4, { timer: 2 }); const a = foe('cone', 1, 500, { speed: 0 }); go(1.5); const h = a.hp; go(1); return h < 900 && a.hp < h - 200 && !pvzGrid[1][4];"],
        dragon: ["put('dragon', 2, 2); const l = [1, 2, 3].map((r) => foe('cone', r, 480)); go(1.2); return l.every((z) => z.hp < 870);"],
        gourd: ["put('gourd', 1, 1); const l = [450, 560, 670].map((x) => foe('cone', 1, x)); go(3); return l.every((z) => z.hp <= 750);"],
        plum: ["put('plum', 2, 4, { timer: 0.05 }); const a = foe('cone', 1, 640), b = foe('cone', 3, 400); go(0.3); return a.row === 2 && b.row === 2 && Math.abs(a.x - b.x) < 60;"],
        goldrose: ["put('goldrose', 1, 1); go(1); return pvzSuns.reduce((n, s) => n + s.value, 0) === 150;"],
        laser: ["put('laser', 1, 1); const l = [450, 600, 800].map((x) => foe('cone', 1, x)); go(0.3); return l.every((z) => z.hp < 900);"],
        starfall: ["put('starfall', 1, 1, { timer: 0.05 }); const l = [0, 2, 4].map((r) => foe('cone', r, 600)); go(3); return l.every((z) => z.hp < 900);"],
        pine: ["put('pine', 0, 0); const a = foe('cone', 4, 700), b = foe('garg', 3, 500, { maxHp: 5000, hp: 5000 }); go(2); return b.hp < 5000;"],
        oak: ["const o = put('oak', 2, 1); o.hp = 1000; const l = [1, 2, 3].map((r) => foe('cone', r, 700)); go(2.5); return l.every((z) => z.hp < 900) && o.hp > 1010;"],
        thyme: ["put('thyme', 1, 1, { timer: 0.05 }); pvzCooldowns.cherry = 30; const a = foe('cone', 1, 600); go(0.2); return pvzCooldowns.cherry < 1 && a.holdTimer > 2;"],
        clam: ["const p = put('clam', 1, 1), a = foe('cone', 1, 860); go(5.3); const small = 900 - a.hp; p.charge = 8; a.hp = 900; go(2.4); return small > 100 && 900 - a.hp > small + 200;"],
        bee: ["put('bee', 2, 2); const a = foe('cone', 0, 700); pvzSuns.push({ x: 600, y: 300, targetY: 300, vy: 0, value: 25, life: 9, collecting: false }); go(2.5); return pvzSun >= 25 && a.hp < 900;"],
        banana: ["put('banana', 1, 1); const a = foe('cone', 1, 600); let slip = false; for (let i = 0; i < 30; i++) { go(0.25); slip = slip || (a.holdTimer > 0 && a.hp < 800); } return slip;"],
        mirror: ["const p = put('mirror', 1, 3), a = foe('cone', 1, 800); p.timer = 99; pvzZombieShots.push({ row: 1, x: 560, y: 0, vx: 235, dmg: 30, spin: 0, style: 'pea' }); go(3); return a.hp < 900 && p.hp === p.maxHp;"],
        berry: ["put('berry', 1, 1); const w = put('wallnut', 3, 3); w.hp = 50; const a = foe('cone', 1, 700); go(4); return a.hp < 850 && w.hp > 100;"],
        bouncer: ["put('bouncer', 1, 4); const a = foe('cone', 1, 500); go(1.5); return a.x > 620 && pvzGrid[1][4].hp === 300;"],
        umbrella: ["put('umbrella', 1, 3); const w = put('wallnut', 2, 4), v = put('wallnut', 4, 4), shot = (r) => pvzBossHazards.push({ type: 'missile', sub: 'egg', targetRow: r, targetCol: 4, x: 700, y: 50, startX: 700, startY: 50, targetX: pvzTileX(4), targetY: pvzTileY(r), t: 0, dur: 0.5, dmg: 70 }); shot(2); shot(4); go(1); return w.hp === w.maxHp && v.hp === v.maxHp - 70;"],
        lavalily: ["put('lavalily', 1, 1); const a = foe('cone', 1, 700); let lava = false; for (let i = 0; i < 30; i++) { go(0.1); lava = lava || pvzPuddles.some((q) => q.kind === 'lava'); } return lava && a.hp < 800;"],
        phoenix: ["const p = put('phoenix', 1, 4), all = p.maxHp; const back = [1, 2, 3].map(() => { pvzDamagePlant(p, 9999); return pvzGrid[1][4] === p && p.hp > all * 0.3; }); return back.join() === 'true,true,false';"],
        popcorn: ["put('popcorn', 2, 1); const all = [0, 2, 4].map((r) => foe('cone', r, 700)); go(14); return all.every((a) => a.hp < 900);"],
        prism: ["put('peashooter', 2, 1); put('prism', 2, 3); const all = [1, 2, 3].map((r) => foe('cone', r, 760)); go(6); return all.every((a) => a.hp < 900) && all[1].hp <= all[0].hp;"],
        cactus: ["put('cactus', 2, 1); const a = foe('ptero', 1, 700); go(1.2); return a.hp <= 900 - 38 * 3;"],
        egg: ["put('egg', 1, 1, { timer: 0.1 }); const a = foe('cone', 1, 420); go(1); const n = pvzFriends.length; go(4); return n === 1 && a.hp < 850;"],
        evergreen: ["put('evergreen', 1, 2); const p = put('peashooter', 1, 3); go(0.2); pvzDamagePlant(p, 9999); go(1); const gone = !pvzGrid[1][3]; go(6); return gone && pvzGrid[1][3].type === 'peashooter';"],
        hypno: ["put('hypno', 1, 4); foe('cone', 1, 505); go(1.5); return !pvzGrid[1][4] && pvzZombies.length === 0 && pvzFriends.length === 1 && pvzFriends[0].charmed === true;"],
        boxer: ["const p = put('boxer', 2, 4), x = pvzTileX(4); const a = foe('cone', 2, x + 60, { speed: 0 }); go(1); const front = a.hp < 850; a.x = 800; const b = foe('cone', 2, x - 60, { speed: 0 }); go(1); const behind = b.hp < 850 && a.hp > 700; const c = foe('cone', 2, x + 200, { speed: 0 }); go(1); const far = c.hp === 900; pvzZombies = []; const ring = [-1, 0, 1].flatMap((r) => [-1, 0, 1].filter((q) => r || q).map((q) => foe('basic', 2 + r, x + q * 84, { speed: 0 }))), out = foe('basic', 4, x, { speed: 0 }); pvzFeed(p); return front && behind && far && ring.length === 8 && ring.every((z) => z.hp <= 0) && out.hp === 900;"],
        radish: ["put('radish', 1, 1, { timer: 0.05 }); const a = foe('cone', 1, 500), b = foe('cone', 1, 760); b.hp = b.maxHp = 1200; go(0.2); return a.hp === 900 && b.hp === 400 && !pvzGrid[1][1];"],
        pumpkin: ["const p = put('pumpkin', 1, 3); go(0.2); pvzDamagePlant(p, 500); go(0.2); return pvzSuns.length === 2 && pvzSuns.every((s) => s.value === 50);"],
        carrot: ["put('carrot', 1, 1); const a = foe('cone', 1, 500, { speed: 0 }), b = foe('cone', 1, 600, { speed: 0 }); go(1.4); return a.hp < 870 && b.hp < 870;"],
        onion: ["put('onion', 1, 4); const a = foe('cone', 1, 505); go(4); return a.row !== 1 && Math.abs(a.y - (PVZ_LAWN_Y + a.row * PVZ_CELL_H + PVZ_CELL_H * 0.56)) < 1 && pvzGrid[1][4].hp > 300;"],
        choir: ["put('choir', 2, 1); const l = [1, 2, 3].map((r) => foe('cone', r, 420)), far = foe('cone', 2, 700); go(0.2); return l.every((z) => z.hp < 900 && z.sticky > 0) && far.hp === 900;"],
        ginger: ["put('ginger', 1, 1); const a = foe('cone', 1, 560), b = foe('cone', 1, 860); go(1); return a.hp <= 805 && b.hp === 900;"],
        dandy: ["put('dandy', 2, 1); const l = [0, 4].map((r) => foe('cone', r, 700, { speed: 0 })); go(12); return l.every((z) => z.hp < 900);"],
        leek: ["put('leek', 1, 1); const a = foe('cone', 1, 300, { speed: 0 }), b = foe('cone', 1, 440, { speed: 0 }), c = foe('cone', 1, 640, { speed: 0 }); go(0.3); return a.hp <= 854 && b.hp <= 854 && c.hp === 900;"],
        mango: ["put('mango', 2, 1); const l = [1, 2, 3].map((r) => foe('cone', r, 600, { speed: 0 })); go(2); return l[1].hp <= 830 && l[0].hp < 900 && l[2].hp < 900 && l[0].hp > l[1].hp;"],
        lotus: ["put('lotus', 1, 0); const w = put('wallnut', 1, 7), v = put('wallnut', 2, 1); w.hp = v.hp = 50; go(0.3); return w.hp === 120 && v.hp === 50;"],
        nettle: ["put('nettle', 1, 3); foe('cone', 1, pvzTileX(3) + 20); const far = foe('cone', 1, 800); go(0.2); return far.holdTimer > 4 && !pvzGrid[1][3];"],
        magicbean: ["const p = put('magicbean', 1, 1); go(1); const a = p.size; go(40); const z = foe('cone', 1, 500, { speed: 0 }); go(1.6); return a === 1 && p.size === 4 && z.hp <= 900 - 88;"],
        coffee: ["put('coffee', 1, 1, { timer: 0.05 }); const a = put('peashooter', 1, 2), b = put('peashooter', 1, 5); go(0.2); return a.beat > 13 && !(b.beat > 0) && !pvzGrid[1][1];"],
        coconut: ["put('coconut', 1, 1); const a = foe('cone', 1, 500, { speed: 0 }), b = foe('cone', 2, 520, { speed: 0 }); go(1.5); return a.hp <= 900 - 310 && b.hp <= 900 - 190;"],
        mint: ["put('mint', 0, 0); const l = [0, 4].map((r) => foe('cone', r, 700)); go(0.2); return l.every((z) => z.chillTimer > 4 && z.hp < 900);"],
        tomato: ["put('tomato', 2, 1); const l = [1, 2, 3].flatMap((r) => [500, 640].map((x) => foe('cone', r, x, { speed: 0 }))); go(2.6); return l.every((z) => z.hp <= 838);"],
        piggy: ["put('piggy', 1, 1); go(1); const n = pvzSuns.reduce((q, z) => q + z.value, 0); pvzSuns.length = 0; go(20); return n === 225 && pvzSuns.length === 0;"],
        bigpea: ["put('bigpea', 1, 1); const a = foe('cone', 1, 500, { speed: 0 }), b = foe('cone', 1, 640, { speed: 0 }); go(1.8); return a.hp <= 670 && b.hp <= 670;"],
        vine: ["put('vine', 2, 4); const back = foe('cone', 2, pvzTileX(4) - 120, { speed: 0 }); go(0.2); const one = back.hp < 900; back.hp = 0; const f = foe('ptero', 1, pvzTileX(4) + 90); f.flying = true; go(1.5); return one && f.flying === false && f.hp < 900;"],
        truffle: ["put('truffle', 1, 1, { dug1: true }); let n = 0; for (let i = 0; i < 12; i++) { go(16.2); n += pvzSuns.length + pvzLeaves.length + pvzGrid.flat().filter((q) => q && q.type === 'potatomine').length; pvzSuns.length = 0; pvzLeaves.length = 0; pvzGrid = pvzGrid.map((r) => r.map((q) => (q && q.type === 'potatomine' ? null : q))); } return n >= 10;"],
        lemon: ["put('lemon', 1, 1); const a = foe('shield', 1, 500, { speed: 0, shieldHp: 200, shieldMax: 200 }), b = put('lemon', 3, 1), c = foe('bucket', 3, 500, { speed: 0 }); go(1); return a.shieldHp <= 200 - 116 && a.hp === 900 && c.hp <= 840;"],
        twinfern: ["put('peashooter', 1, 1); put('twinfern', 1, 2); const z = foe('garg', 1, 860, { speed: 0, maxHp: 9e4, hp: 9e4 }); put('peashooter', 3, 1); const y = foe('garg', 3, 860, { speed: 0, maxHp: 9e4, hp: 9e4 }); go(16); return 9e4 - z.hp > (9e4 - y.hp) * 1.5;"],
        moonmelon: ["put('moonmelon', 1, 1); const a = foe('cone', 1, 600, { speed: 0 }); let up = false; for (let i = 0; i < 40; i++) { go(0.05); up = up || a.holdTimer > 1; } return up && a.hp <= 840;"],
        pitcher: ["put('pitcher', 1, 3); const x = pvzTileX(3) + 60, a = foe('basic', 1, x); a.hp = 90; const b = foe('cone', 1, x + 10); go(0.2); const ate = !pvzZombies.includes(a) && pvzSuns.length === 1; go(6); return ate && b.hp < 900 && b.hp > 600;"],
        ivy: ["put('ivy', 2, 4); const a = foe('cone', 2, 560), b = foe('cone', 4, 560); go(4); return b.x < a.x - 8 && a.hp < 900 && pvzGrid[2][4].hp === 200;"],
        gong: ["put('gong', 2, 1); const l = [1, 2, 3].map((r) => foe('cone', r, 700)), o = foe('cone', 0, 700); go(0.2); return l.every((z) => z.holdTimer > 1) && !(o.holdTimer > 0);"],
        quill: ["const p = put('quill', 2, 4), a = foe('cone', 1, pvzTileX(4) + 40, { speed: 0 }); go(1); const calm = a.hp === 900; pvzDamagePlant(p, 30); go(0.7); return calm && a.hp <= 855;"],
        solar: ["put('solar', 1, 1); const l = [400, 600, 840].map((x) => foe('cone', 1, x)); go(0.2); return l.every((z) => z.hp === 790);"],
        turnip: ["put('turnip', 1, 1); const a = foe('cone', 1, 400), b = foe('cone', 1, 500); go(2); return a.x > 600 && b.x < 500;"],
        grapes: ["put('grapes', 2, 1, { timer: 0.05 }); const l = [0, 1, 2, 3, 4].map((r) => foe('cone', r, 500 + r * 50)); go(0.2); return l.every((z) => z.hp === 520) && !pvzGrid[2][1];"],
        avocado: ["put('avocado', 2, 0); const a = put('wallnut', 2, 5), b = put('peashooter', 2, 2), c = put('peashooter', 4, 3); go(0.2); return a.shield === 150 && !b.shield && c.shield === 150;"],
        spore: ["put('spore', 2, 1); const l = [1, 2, 3].map((r) => foe('cone', r, 500, { speed: 0 })); go(3); return l.every((z) => z.hp < 900);"],
        robo: ["put('robo', 1, 4); const x = pvzTileX(4), a = foe('cone', 1, x + 120), b = foe('cone', 1, x - 120); go(0.2); return a.hp < 900 && b.hp < 900;"],
        glacier: ["put('glacier', 1, 1); const a = foe('cone', 1, 800), b = foe('cone', 2, 800); go(0.2); return a.holdTimer > 2 && a.holdIce && a.hp <= 850 && b.hp === 900;"],
        fruitfire: ["put('fruitfire', 0, 0); const a = foe('cone', 4, 700, { speed: 0 }), b = foe('garg', 3, 600, { maxHp: 5000, hp: 5000 }); go(1.6); return b.hp <= 4905 && a.hp === 900 && !pvzFreeze(pvzGrid[0][0]);"],
        meteor: ["put('meteor', 0, 0); const l = [foe('cone', 3, 600), foe('cone', 3, 620), foe('cone', 1, 860)]; go(1.4); return l[0].hp <= 700 && l[1].hp <= 700 && l[2].hp === 900;"],
        phantom: ["const p = put('phantom', 1, 4), a = foe('cone', 1, 560); go(9); return a.hp <= 780 && p.hp === p.maxHp && a.x < pvzTileX(4) + 40;"],
        wisteria: ["put('wisteria', 1, 1); foe('football', 2, 700); const b = foe('boss_king', 3, 800); go(0.2); return pvzZombies.length === 2 && pvzZombies.some((z) => z.kind === 'imp' && z.row === 2 && Math.abs(z.x - 700) < 8) && pvzZombies.includes(b);"],
        foxglove: ["put('foxglove', 1, 1); pvzFood = 0; go(20); const none = pvzLeaves.length + pvzFood; go(8); return none === 0 && pvzLeaves.length + pvzFood === 1;"],
        blackhole: ["put('blackhole', 2, 4, { timer: 0.05 }); const l = [0, 1, 3, 4].map((r) => foe('cone', r, 820)); go(0.2); const x = pvzTileX(4); return l.every((z) => z.hp === 480 && z.row === 2 && Math.abs(z.x - x) < 90) && !pvzGrid[2][4];"],
        rainbow: ["put('rainbow', 2, 0); const l = [0, 1, 2, 3, 4].map((r) => foe('cone', r, 600 + r * 30, { speed: 0 })); go(2); return l.every((z) => z.hp <= 856);"],
        king: ["put('king', 2, 0); const l = [0, 2, 4].map((r) => foe('cone', r, 600, { speed: 0 })); go(2); return l.every((z) => z.hp <= 780);"],
        galaxy: ["put('galaxy', 2, 0); const l = [0, 2, 4].map((r) => foe('cone', r, 700)); go(0.2); return l.every((z) => z.hp === 790 && z.holdTimer > 1);"],
        portal: ["put('portal', 1, 1); const l = [foe('cone', 0, 200), foe('bucket', 1, 400), foe('garg', 2, 300), foe('miner', 3, 500), foe('balloon', 4, 250), foe('boss_king', 3, 420)]; go(1); return l.every((z) => z.x > 850 && pvzZombies.includes(z)) && !pvzGrid[1][1];"],
        twister: ["put('twister', 1, 1); const a = foe('cone', 1, 300), b = foe('cone', 2, 300); go(3); return a.x > 780 && b.x < 310 && !pvzGrid[1][1];"],
        frostfir: ["put('frostfir', 2, 4); const a = foe('cone', 1, 600), b = foe('cone', 4, 600); go(3); return a.x > b.x + 6 && a.hp < 900;"],
        storm: ["put('storm', 2, 1); const a = foe('cone', 0, 600), b = foe('cone', 4, 605); go(3); return a.hp <= 780 && b.hp <= 780;"],
        copycat: ["put('peashooter', 1, 1); put('gatling', 0, 2); put('copycat', 1, 2); go(1.5); return pvzGrid[1][2].type === 'gatling';"],
        cubeflower: ["const p = put('cubeflower', 2, 1); foe('cone', 2, 700); const seen = new Set(); let ice = false, sun = false; for (let i = 0; i < 48; i++) { go(0.25); if (p.face >= 0) seen.add(p.face); pvzZombies.forEach((z) => { z.hp = 900; ice = ice || z.holdTimer > 0.5; }); sun = sun || pvzSuns.length > 0; } return [seen.size, ice, sun].join() === '6,true,true';"]
    };
    const newPlants = Object.keys(run('PVZ_ACT'));
    assert.deepEqual(Object.keys(jobs).sort(), [...newPlants].sort(), 'Every new plant needs a check of its ability');
    for (const [id, [setup, stage = 'day', want = true]] of Object.entries(jobs)) assert.equal(act(stage, setup), want, `${plants[id].name} does not do its job ("${plants[id].desc}")`);
    // The ice of the Ice-Shroom really holds zombies
    assert.equal(act('night', "put('iceshroom', 1, 1, { timer: 0.05 }); const a = foe('cone', 2, 600); go(0.5); return a.holdTimer > 2;"), true, 'Ice-Shroom must freeze');

    // Ice on plants: 7 seconds, 1 second with a fire plant near it, fire plants never freeze
    const ice = "const cold = (p) => { let t = 0; while (p.chillTimer > 0 && t < 20) { go(0.05); t += 0.05; } return Math.round(t * 10) / 10; }; ";
    assert.equal(act('day', ice + "const p = put('peashooter', 1, 3, { hp: 9999 }); foe('cone', 1, 800); pvzFreeze(p); go(3); const quiet = pvzPeas.length; pvzFreeze(p); return [quiet, cold(p)].join();"), '0,4', 'A frozen plant must stand still for exactly 7 seconds, new ice must not add time');
    for (const [fire, r, c] of [['firepea', 1, 7], ['stump', 2, 4], ['dragon', 0, 2], ['lavalily', 2, 3], ['phoenix', 1, 4]]) assert.equal(act('day', ice + `const p = put('peashooter', 1, 3), f = put('${fire}', ${r}, ${c}); pvzFreeze(p); return cold(p) + ',' + pvzFreeze(f) + ',' + f.chillTimer;`), '1,false,0', `${fire} must melt ice in 1 second and never freeze`);
    assert.equal(act('day', "const p = put('peashooter', 1, 3), f = put('firepea', 1, 5); pvzZombieShots.push({ row: 1, x: 640, y: 0, vx: 235, dmg: 1, spin: 0, style: 'icepea' }); go(2); return f.chillTimer;"), 0, 'An ice pea must not freeze a Fire Pea');
    assert.equal(act('zomboss', "const f = put('firepea', 1, 4), w = put('wallnut', 2, 4); for (const row of [1, 2]) pvzBossHazards.push({ type: 'boulder', sub: 'ice', row, x: pvzTileX(5), speed: 92, hp: 2, maxHp: 2, rot: 0 }); go(1); return [pvzGrid[1][4] === f, pvzGrid[2][4] === w].join();"), 'true,false', 'An iceball must melt on a fire plant');
    // The trick of every new zombie and boss, the new places and the new rules of levels
    // 🐑 The Wizard Cube: one plant becomes a sheep every 3 seconds, and only without that wizard it is a plant again
    assert.equal(act('day', `const list = ['peashooter', 'wallnut', 'sunflower', 'chomper', 'umbrella'].map((id, i) => put(id, i, 2, { timer: 9 })); const pad = put('cherry', 0, 0, { timer: 99 }); const a = foe('wizard', 1, 860), b = foe('wizard', 3, 860, { sheepTimer: 99999 }), out = [];
        const still = () => { a.x = b.x = 860; a.hp = b.hp = 900; }, sheep = () => list.filter((p) => p.type === 'sheep').length; a.sheepTimer = 2.99; for (let s = 0; s < 6; s++) { for (let i = 0; i < 60; i++) { still(); pvzPeas = []; pvzZombies = [a, b]; updatePvz(0.05); if (s === 0 && i === 50) out.push(sheep()); } out.push(sheep()); }
        const hp = list.map((p) => p.hp).join(); out.push(pad.type, pvzCanFeed(list[0]), Object.keys(PVZ_PLANTS).includes('sheep')); const shots = pvzPeas.length; go(0.5); out.push(shots, sheep()); a.hp = 0; go(0.1); out.push(sheep(), list.map((p) => p.type).join(' ')); return out.join();`, 0),
        '0,1,2,3,4,5,5,cherry,false,false,0,5,0,peashooter wallnut sunflower chomper umbrella');
    const tricks = {
        diver: ["const a = foe('diver', 1, 700, { wet: false, dive: 0.05 }); go(0.2); const down = a.under; pvzPeas.push({ row: 1, x: a.x - 40, y: pvzTileY(1) - 8, vx: 300, dmg: 50 }); go(0.5); const dry = a.hp === 900; go(3.2); return down && dry && !a.under;"],
        crab: ["const a = foe('crab', 1, 700); a.shieldHp = 0; a.rest = 0; go(5); return a.shieldHp > a.shieldMax * 0.4;"],
        octo: ["const p = put('peashooter', 1, 4); foe('octo', 1, 700, { actTimer: 0.1 }); go(3); return p.numbKind === 'ink' && p.numb > 0 && pvzPeas.length === 0;"],
        lava: ["const cold = foe('lava', 1, 700), hot = foe('lava', 3, 700); pvzHold(cold, 2, true); go(1.5); const w = put('wallnut', 3, 7), h = w.hp; hot.x = 760; hot.hp = 0; go(0.1); return cold.hp < 900 && w.hp < h;"],
        miner: ["const w = put('wallnut', 1, 6); const a = foe('miner', 1, 700); go(1); const under = a.dig && pvzInRow(1, 0, 895).length === 0; go(30); return under && !a.dig && w.hp === w.maxHp && a.x < 480;"],
        bomber: ["const w = put('wallnut', 1, 4), v = put('wallnut', 2, 4); foe('bomber', 1, 500); go(3); return pvzZombies.length === 0 && (!pvzGrid[1][4] || w.hp < w.maxHp) && v.hp < v.maxHp;"],
        dino: ["const w = put('tallnut', 1, 4), a = foe('dino', 1, 505); go(0.3); return a.rammed === true && w.maxHp - w.hp >= 260 && w.maxHp - w.hp < 330;"],
        ptero: ["const w = put('wallnut', 1, 4), a = foe('ptero', 1, 520, { actTimer: 0.05 }); go(1.5); const egg = w.hp < w.maxHp, flew = a.flying; a.hp = 200; go(0.1); return egg && flew && !a.flying;"],
        shaman: ["const a = foe('cone', 2, 700); foe('shaman', 1, 700, { actTimer: 0.3 }); a.hp = 0; go(0.7); return pvzZombies.length === 2 && pvzZombies.some((z) => z.kind === 'cone' && z.revived);"],
        knight: ["const a = foe('basic', 1, 700); foe('knight', 1, 720, { actTimer: 0.1 }); go(0.3); return a.gold === true && a.shieldHp > 0;"],
        jester: ["const a = foe('jester', 1, 700, { actTimer: 0.05 }); go(0.1); const shoot = () => { pvzPeas.push({ row: 1, x: a.x - 40, y: pvzTileY(1) - 8, vx: 300, dmg: 20 }); go(0.3); return a.hp; }; const first = shoot(); a.juggle = 0; a.actTimer = 99; return first === 900 && shoot() < 900;"],
        cannon: ["const a = foe('cannon', 1, 780, { actTimer: 0.05 }); go(0.2); return a.ammo === 4 && pvzZombies.some((z) => z.kind === 'imp' && z.flyTimer > 0) && a.x === 780;"],
        boss_kraken: ["for (let r = 0; r < 5; r++) put('wallnut', r, 3); foe('boss_kraken', 2, 800, { actTimer: 0.05 }); go(0.2); const arms = pvzBossHazards.filter((h) => h.type === 'tentacle').length; go(2); return arms > 0 && pvzGrid.flat().some((p) => p && p.hp < p.maxHp);"],
        boss_magma: ["const w = put('wallnut', 2, 3), f = put('firepea', 2, 2); const a = foe('boss_magma', 2, 800, { actTimer: 0.05, turn: 1 }); go(0.2); const row = pvzBossHazards.some((h) => h.type === 'lavarow' && h.row === 2); go(2.6); return row && w.hp < w.maxHp && w.maxHp - w.hp > f.maxHp - f.hp;"],
        boss_trex: ["const p = put('peashooter', 2, 5), far = put('peashooter', 4, 5); foe('boss_trex', 2, 800, { actTimer: 0.05 }); go(0.2); return p.numb > 0 && p.numbKind === 'fear' && !(far.numb > 0);"],
        boss_king: ["const p = put('wallnut', 1, 3), q = put('peashooter', 4, 3); foe('boss_king', 2, 800, { actTimer: 0.05 }); go(0.3); const h = pvzBossHazards.find((o) => o.type === 'plantturn'); go(2); return h.col === 3 && pvzGrid[2][3] === p && p.row === 2 && pvzGrid[0][3] === q;"],
        reef: ["const a = foe('cone', 0, 600), all = [a, ...[1, 2, 3, 4].map((r) => foe('cone', r, 600))]; pvzPlaceTimer = 0.05; go(0.7); return all.filter((z) => z.x > 640 || z.hasteTimer > 0).length === 1;", 'reef'],
        volcano: ["const all = [0, 1, 2, 3, 4].map((r) => put('wallnut', r, 3)); pvzPlaceTimer = 0.05; go(0.1); const warned = pvzBossHazards.some((h) => h.type === 'lavarow') && all.every((w) => w.hp === w.maxHp); go(3); return warned && all.filter((w) => w.hp < w.maxHp).length === 1;", 'volcano'],
        jungle: ["for (let r = 0; r < 5; r++) foe('cone', r, 600); pvzPlaceTimer = 0.05; go(0.1); const herd = pvzFriends.filter((f) => f.kind === 'herd').length; go(4); return herd === 3 && pvzZombies.filter((z) => z.hp < 900).length === 1;", 'jungle'],
        castle: ["const a = foe('cone', 1, 700), b = foe('cone', 1, 400); pvzPlaceTimer = 0.05; go(2); return [0, 2].includes(a.row) && b.row === 1;", 'castle']
    };
    for (const [id, [setup, stage = 'day']] of Object.entries(tricks)) assert.equal(act(stage, setup), true, `${id}: the trick does not work`);
    // The 28 newest zombies, each with its own trick
    const guests = {
        news: ["const a = foe('news', 1, 700, { shieldHp: 100 }), v = a.speed; go(0.2); const calm = a.speed === v; a.shieldHp = 0; go(0.1); return calm && a.speed > v * 1.5;"],
        skeleton: ["const a = foe('skeleton', 1, 700); a.hp = -10; go(0.1); const back = pvzZombies.includes(a) && a.hp > 400; go(3); a.hp = -10; go(0.1); return back && !pvzZombies.includes(a);"],
        skater: ["put('wallnut', 1, 4); const a = foe('skater', 1, 520), v = a.speed; go(2); return a.fell && a.speed < v;"],
        parasol: ["const a = foe('parasol', 1, 600), b = foe('basic', 3, 600); return pvzLobbed(a) === 0.25 && pvzLobbed(b) === 1 && pvzStraight(a) === 1;"],
        lumber: ["const w = put('wallnut', 1, 4), v = put('wallnut', 3, 4); foe('lumber', 1, 480, { dmg: 20 }); foe('basic', 3, 480, { dmg: 20 }); go(3); return w.maxHp - w.hp > (v.maxHp - v.hp) * 2.5;"],
        scarecrow: ["const p = put('peashooter', 1, 6); foe('scarecrow', 1, 800, { actTimer: 0.05 }); go(0.2); return p.numb > 0;"],
        chef: ["const p = put('wallnut', 1, 4); foe('chef', 1, 760, { actTimer: 0.05 }); go(2.4); return p.numb > 0 && p.hp < p.maxHp;"],
        pogo: ["put('wallnut', 1, 5); put('wallnut', 1, 4); const a = foe('pogo', 1, 590); go(7); const over = a.x < 440; put('tallnut', 3, 5); const b = foe('pogo', 3, 590); go(6); return over && b.x > 500;"],
        snowman: ["const p = put('wallnut', 1, 4), a = foe('snowman', 1, 480); pvzHold(a, 3, true); go(1); return p.chillTimer > 0 && !(a.holdTimer > 0) && pvzHeat(a, true, false) === 2;"],
        iceblock: ["const a = foe('iceblock', 1, 700); return a.shieldHp > 0 && pvzHeat(a, true, false) === 2;"],
        rocket: ["put('wallnut', 1, 6); const a = foe('rocket', 1, 755); go(0.2); const up = a.flying; go(4); return up && !a.flying && a.x < 600;"],
        thief: ["const a = foe('thief', 1, 600, { actTimer: 0.05 }); pvzSuns.push({ x: 600, y: a.y, targetY: a.y, vy: 0, value: 50, life: 9, collecting: false }); go(0.2); const gone = !pvzSuns.length && a.loot === 50; a.hp = 0; go(0.1); return gone && pvzSuns[0].value === 50;"],
        cowboy: ["const p = put('wallnut', 1, 4); foe('cowboy', 1, 760, { actTimer: 0.05 }); go(0.1); const two = pvzZombieShots.length === 2; go(2.5); return two && p.maxHp - p.hp === 28;"],
        statue: ["const a = foe('statue', 1, 700); pvzPeas.push({ row: 1, x: 660, y: pvzTileY(1) - 8, vx: 300, dmg: 100 }); go(0.4); return a.hp >= 850 && a.hp < 900 && pvzLobbed(a) === 2;"],
        granny: ["const a = foe('granny', 1, 700, { actTimer: 0.05 }); a.hp = 300; go(0.1); return a.hp > 312 && a.hp < 316;"],
        golden: ["foe('golden', 1, 700, { food: false }).hp = 0; go(0.1); return pvzSuns.length === 2;"],
        pumpkin: ["return foe('pumpkin', 1, 700).shieldHp > 0;"],
        witch: ["put('wallnut', 1, 6); const a = foe('witch', 1, 700); go(9); const over = a.flying && a.x < 600; a.hp = 200; go(0.1); return over && !a.flying;"],
        vampire: ["put('wallnut', 1, 4); const a = foe('vampire', 1, 480); a.hp = 300; go(2); return a.hp > 310 && a.hp < 320;"],
        clown: ["const p = put('peashooter', 1, 4), a = foe('clown', 1, 520); a.hp = 0; go(0.1); return p.numb > 0;"],
        disco: ["foe('disco', 2, 700, { actTimer: 0.05 }); go(0.2); return pvzZombies.filter((z) => z.kind === 'dancer').map((z) => z.row).sort().join() === '1,3';"],
        dancer: ["return foe('dancer', 1, 700).speed > 0;"],
        drummer: ["const a = foe('basic', 1, 700); foe('drummer', 1, 720, { actTimer: 0.05 }); go(0.1); return a.hasteTimer > 2;"],
        robot: ["const a = foe('robot', 1, 700); pvzHold(a, 3, true); a.poison = 3; go(0.1); return !(a.holdTimer > 0) && a.poison === 0;"],
        chief: ["const a = foe('chief', 1, 700); return pvzHeat(a, true, false) === 0.2 && pvzHeat(a, false, true) === 1;"],
        viking: ["return PVZ_ZOMBIES.viking.dmg >= 24;"],
        samurai: ["const a = foe('samurai', 1, 700, { speed: 0 }); for (let i = 0; i < 6; i++) { pvzPeas.push({ row: 1, x: 660, y: pvzTileY(1) - 8, vx: 300, dmg: 50 }); go(0.4); } return a.hp === 700;"],
        ninja: ["const a = foe('ninja', 1, 700, { actTimer: 0.05 }); go(0.1); const dash = a.x < 640; put('wallnut', 3, 6); const b = foe('ninja', 3, 700, { actTimer: 0.05 }); go(0.1); return dash && b.x > 680;"]
    };
    const kinds = Object.keys(run('PVZ_ZOMBIES'));
    assert.ok(kinds.length > 70, `There must be more than 70 kinds of zombies (${kinds.length})`);
    for (const [id, [setup, stage = 'day']] of Object.entries(guests)) assert.equal(act(stage, setup), true, `${id}: the trick does not work`);
    for (const id of Object.keys(guests)) assert.ok(id === 'dancer' || [...run('PVZ_LEVELS')].filter((L) => L.mix.some((m) => m[0] === id)).length >= 2, `${id} must come in at least two levels`);
    // 📰 Without its newspaper: 8 times as fast on foot and 10 times as fast with its teeth
    assert.equal(act('day', "const a = foe('news', 1, 800, { shieldHp: 100, shieldMax: 100 }), b = foe('news', 3, 800, { shieldHp: 0, shieldMax: 100 }); go(0.9); const x = a.x, y = b.x; go(3); const run = (y - b.x) / (x - a.x); const w = put('wallnut', 2, 4, { hp: 9000, maxHp: 9000 }), v = put('wallnut', 4, 4, { hp: 9000, maxHp: 9000 }); foe('news', 2, 505, { shieldHp: 100, dmg: 20 }); foe('news', 4, 505, { shieldHp: 0, angry: true, dmg: 20 }); go(1); return [Math.round(run), Math.round((v.maxHp - v.hp) / (w.maxHp - w.hp)), b.x < 600].join();"), '8,10,true', 'The angry Newspaper Cube must run and eat as fast as lightning');
    // 🏈 The All-Star Cube: 6 times the health of a Zombie Cube in every level, its armour breaks when one normal zombie is left
    for (const L of [17, 35, 60, 90]) assert.ok(Math.abs(run(`(() => { const keep = pvzLevel; pvzMode = 'levels'; pvzLevel = ${L}; const a = spawnPvzZombie('football', 1), b = spawnPvzZombie('basic', 1); pvzLevel = keep; pvzZombies = []; return a.maxHp / b.maxHp; })()`) - 6) < 0.06, 'The All-Star Cube must be 6 times as strong as a normal zombie');
    assert.equal(act('day', "const a = spawnPvzZombie('football', 1), all = a.maxHp; pvzHit(a, all * 0.8); const on = !a.armorLost; pvzHit(a, all * 0.05); return on && a.armorLost;"), true, 'The armour of the All-Star Cube must hold five parts of six');
    // It runs, crashes into the first plant, and that plant is gone, no matter which one. After that it only walks
    const crash = (stage, id, o = '{}', row = 1) => act(stage, `put('wallnut', ${row}, 3, { hp: 5000, maxHp: 5000 }); const p = put('${id}', ${row}, 5, Object.assign({ timer: 99, armed: false }, ${o})), a = foe('football', ${row}, 700, { hp: 90000, maxHp: 90000 }), b = foe('basic', 0, 700, { speed: a.speed / PVZ_STAR_RUN }), v = a.speed; let t = 0; while (!a.crashed && t < 200) { updatePvz(0.05); t++; } const gone = () => !pvzGrid[${row}][5] || pvzGrid[${row}][5] !== p; go(0.2); const dead = gone(); go(1.2); const x = a.x; go(1); return [a.crashed, dead, a.speed < v / 6.9, x - a.x < 25, t < 60, !!pvzGrid[${row}][3], pvzZombies.includes(a)].join();`);
    for (const id of Object.keys(run('PVZ_PLANTS')).filter((k) => !['kelp', 'lilypad', 'flowerpot', 'squash', 'bouncer', 'nettle'].includes(k) && !run('PVZ_PLANTS')[k].aquatic && !run('PVZ_PLANTS')[k].isPot)) {
        const got = crash('day', id); assert.equal(got, 'true,true,true,true,true,true,true', `The All-Star Cube must crash into ${id} and end it (${got})`);
    }
    assert.equal(crash('day', 'peashooter', '{ shield: 9999 }'), 'true,true,true,true,true,true,true', 'A bubble does not save a plant from the crash');
    assert.equal(act('water', "const r = [0, 1, 2, 3, 4].find((k) => pvzIsWaterRow(k)); put('peashooter', r, 5, { hasLilypad: true, lilyHp: 130, timer: 99 }); const a = foe('football', r, 620); go(2); const left = pvzGrid[r][5] && pvzGrid[r][5].type; return [a.crashed, left].join();"), 'true,lilypad', 'The crash ends the plant on the lily pad');
    assert.equal(act('day', "const a = foe('football', 1, 800); go(4); const far = a.x; const b = foe('basic', 3, 800); go(4); return !a.crashed && far < 480 && b.x > 700;"), true, 'With no plant in its way the All-Star Cube keeps running');
    // ❤️ Health doubles after every boss level (10, 20, 30); after that a Gigantaur more in every world, and in each world one level full of them
    const life = (L) => run(`(() => { const keep = pvzLevel; pvzMode = 'levels'; pvzLevel = ${L}; const z = spawnPvzZombie('basic', 1); pvzLevel = keep; pvzZombies = []; return z.maxHp; })()`), base = life(1);
    for (const [L, k] of [[9, 1], [11, 2], [19, 2], [21, 4], [29, 4], [31, 8], [39, 8], [41, 8], [77, 8], [99, 8]]) assert.ok(Math.abs(life(L) / base - k) < k * 0.02, `Level ${L}: a zombie must have ${k} times the health of level 1 (${life(L) / base})`);
    const parade = (L) => run(`(() => { pvzMode = 'levels'; pvzLevel = ${L}; let n = 0, all = 0; for (let w = 1; w <= pvzLevelInfo(${L}).waves; w++) { pvzWave = w; buildPvzWaveQueue(w); n += pvzWaveQueue.filter((q) => q.kind === 'garg').length; all += pvzWaveQueue.filter((q) => q.kind !== 'flag').length; } return [n, all].join(); })()`).split(',').map(Number);
    for (const [L, n] of [[5, 0], [39, 0], [41, 1], [53, 2], [64, 3], [77, 4], [83, 5], [99, 6]]) assert.equal(parade(L)[0], n, `Level ${L} must have ${n} Gigantaurs`); for (const L of [42, 52, 62, 72, 82, 92]) { const [n, all] = parade(L); assert.ok(n >= 9 && n / all > 0.7, `Level ${L} must be full of Gigantaurs (${n} of ${all})`); }
    // One bomb is not enough for a Gigantaur, it throws its Imp, and the second bomb beats it
    for (const [one, two] of [['cherry', 'jalapeno'], ['cherry', 'cherry'], ['jalapeno', 'cherry']]) assert.equal(act('day', `const g = spawnPvzZombie('garg', 1); g.x = 700; put('${one}', 1, 6); go(1); const hurt = g.hp > 0 && g.hp < g.maxHp / 2; go(1); const imp = g.impThrown && pvzZombies.some((z) => z.kind === 'imp'); put('${two}', 1, 6); go(1); return [g.maxHp, hurt, imp, pvzZombies.includes(g)].join();`), '2600,true,true,false', `${one} and ${two} must beat a Gigantaur`);
    // The balls of the boss roll over plants AND zombies
    for (const sub of ['fire', 'ice']) assert.equal(act('zomboss', `put('wallnut', 1, 4); const a = foe('football', 1, 560), b = foe('basic', 2, 560), c = foe('garg', 1, 620, { hp: 5000, maxHp: 5000, speed: 0 }); pvzBossHazards.push({ type: 'boulder', sub: '${sub}', row: 1, x: 700, speed: 92, hp: 2, maxHp: 2, rot: 0 }); go(3.4); return [pvzZombies.includes(a), pvzZombies.includes(b), c.hp < 5000 && c.hp > 0, !!pvzGrid[1][4]].join();`), 'false,true,true,false', `The ${sub} ball must crush everybody in its row`);
    assert.equal(act('zomboss', "pvzBossHazards.push({ type: 'boulder', sub: 'fire', row: 1, x: 700, speed: 92, hp: 2, maxHp: 2, rot: 0 }, { type: 'boulder', sub: 'ice', row: 2, x: 700, speed: 92, hp: 2, maxHp: 2, rot: 0 }); put('iceshroom', 4, 1, { timer: 0.05 }); go(0.2); const fire = pvzBossHazards.map((h) => h.sub).join(); put('jalapeno', 2, 1, { timer: 0.05 }); go(0.2); return fire + '/' + pvzBossHazards.length;"), 'ice/0', 'Ice-Shroom must put out the fire ball, Jalapeño must melt the ice ball');
    // Flower Pots on the roof: three columns have them, the rest is work
    assert.equal(run(`{ pvzMode = 'levels'; pvzLevelUnlocked = 9; pvzPickerPendingLevel = null; pvzLoadout = ['peashooter', 'flowerpot', 'cherry']; beginPvzBattle(9); const tap = (id, r, c) => { pvzSun = 1000; pvzCooldowns = {}; pvzSelectedPlant = id; pvzPopups = []; handlePvzLawnClick(pvzTileX(c), pvzTileY(r)); return (pvzGrid[r][c] ? 'plant' : pvzPots[r][c] ? 'pot' : 'no') + (1000 - pvzSun); };
        globalThis.__pv = [tap('peashooter', 0, 2), tap('peashooter', 0, 3), tap('cherry', 1, 5), tap('flowerpot', 0, 3), tap('flowerpot', 0, 3), tap('peashooter', 0, 3), tap('flowerpot', 0, 0)].join(); } globalThis.__pv`), 'plant100,no0,no0,pot25,pot0,plant100,pot0', 'Flower Pots do not work');
    assert.equal(run("pvzPots.flat().filter(Boolean).length"), 16, 'The first three columns have pots from the start');
    // Before the boss of level 10 the player has Ice-Shroom, Jalapeño and Flower Pot, and they are in the seeds
    assert.ok(['iceshroom', 'jalapeno', 'flowerpot'].every((id) => plants[id].unlockLevel < 10));
    for (const seeds of ["['sunflower', 'peashooter', 'wallnut', 'cherry', 'snowpea', 'repeater', 'chomper']", 'pvzBestLoadout(10)', "['sunflower']"]) { const got = run(`pvzMode = 'levels'; pvzLevelUnlocked = 10; pvzLevel = 10; pvzPickerPendingLevel = null; pvzLoadout = ${seeds}; pvzEnsureWaterLoadoutHint('zomboss'); pvzLoadout.join()`); for (const id of ['iceshroom', 'jalapeno', 'flowerpot']) assert.ok(got.includes(id), `The boss seeds need ${id}: ${got}`); assert.ok(got.includes('sunflower')); }
    // Dr. Cube Zomboss: five times the health, and no crowd
    assert.equal(run("(() => { beginPvzBattle(10); const z = spawnPvzZombie('zomboss', 2), five = z.maxHp; return Math.round(five / (PVZ_ZOMBIES.zomboss.hp * pvzMightHp('zomboss') * pvzPlan(10).bossScale)); })()"), 5, 'The boss needs five times its health');
    assert.ok(run("(() => { beginPvzBattle(10); pvzWaveQueue = []; pvzSpawnTimer = 9999; spawnPvzZombie('zomboss', 2); let most = 0; for (let i = 0; i < 2400; i++) { updatePvz(0.05); if (!pvzActive) break; most = Math.max(most, pvzZombies.length); for (const z of pvzZombies) if (z.kind !== 'zomboss' && z.x < 400) z.hp = 0; } return most; })()") <= 10, 'The boss must not call a crowd');
    // Puff-Shroom: 30 seconds, then it slowly fades away
    assert.equal(act('night', "const p = put('puffshroom', 1, 1, { hp: 9999 }); go(52); const full = p.fade === 1; let low = 1, high = 0, ups = 0, was = 1; for (let i = 0; i < 65; i++) { go(0.1); low = Math.min(low, p.fade); high = Math.max(high, p.fade); if (was < 0.7 && p.fade >= 0.7) ups++; was = p.fade; } const there = pvzGrid[1][1] === p; go(3); return [full, low < 0.45, high > 0.9, ups >= 4, there, !pvzGrid[1][1]].join();"), 'true,true,true,true,true,true', 'A Puff-Shroom stays 60 seconds, flickers and is gone'); assert.ok(run('[0, 30, 52.9].every((a) => pvzPuffLook(a) === 1) && pvzPuffLook(60) === 0'));
    // Plant Food: from green zombies and glowing graves; every plant that stays can eat it
    assert.equal(act('day', "const a = foe('basic', 1, 500, { food: true }), p = put('peashooter', 2, 1), b = foe('garg', 2, 850, { hp: 9e4, maxHp: 9e4, speed: 0 }); pvzFood = 0; a.hp = 0; go(0.1); const leaf = pvzLeaves[0]; handlePvzLawnClick(leaf.x, leaf.y); const got = pvzFood; togglePvzFood(); handlePvzLawnClick(pvzTileX(1), pvzTileY(2)); go(5); return [got, pvzFood, 9e4 - b.hp > 400, pvzFoodMode].join();"), '1,0,true,false', 'Plant Food does not work');
    for (const id of order) assert.equal(act(plants[id].aquatic ? 'water' : 'day', `foe('cone', 2, 700); foe('garg', 1, 800); const p = put('${id}', 2, 2); const ok = pvzFeed(p); go(1); return ok;`), !(plants[id].instant || plants[id].fuse || plants[id].isPot), `${id}: Plant Food`);
    assert.equal(act('night', "pvzPlaceGraves(); const n = pvzGraves.length, g = pvzGraves.find((q) => q.food); g.hp = 60; pvzPeas.push({ row: g.row, x: g.x - 60, y: pvzTileY(g.row) - 8, vx: 300, dmg: 40 }, { row: g.row, x: g.x - 120, y: pvzTileY(g.row) - 8, vx: 300, dmg: 40 }); go(1); return [n, pvzGraves.length, pvzLeaves.length].join();"), '3,2,1', 'A glowing gravestone must break and drop a leaf');
    assert.ok(run("(() => { let n = 0; for (const L of [3, 12, 35, 77]) { pvzLevel = L; pvzMode = 'levels'; beginPvzBattle(L); buildPvzWaveQueue(1); n += pvzWaveQueue.filter((q) => q.food).length === 1; } return n; })()") === 4, 'Every wave needs one green zombie');
    // The book knows every plant and every zombie
    for (const id of order) { run(`pvzInfoPlant = '${id}'; renderPvzPlantInfo()`); const card = pv.els['pvz-plant-info'].innerHTML; assert.ok(card.includes(plants[id].name) && card.includes('Damage') && card.includes('Plant Food') && !card.includes('undefined'), `${id}: its info card is not complete`); }
    // ℹ️ a blue i on every plant in the chooser, and only the i opens the info. In a battle there is no i, so nobody presses it by accident
    { const dots = (id) => (pv.els[id].innerHTML.match(/class="pvz-i"/g) || []).length; run("pvzTab = 'all'; pvzMode = 'levels'; pvzLevelUnlocked = 100; pvzLoadout = PVZ_PLANT_ORDER.slice(0, 7); openPvzPlantPicker({ forStart: true })"); assert.equal(dots('pvz-almanac-grid'), order.length, 'Every plant has its info button'); assert.equal(dots('pvz-picker-slots'), 7); run('renderPvzSeedSlots()'); assert.equal(dots('pvz-slot-tray'), 0, 'No info button on the cards of a battle'); assert.ok((pv.els['pvz-slot-tray'].innerHTML.match(/data-pvz-plant/g) || []).length === 7); assert.equal(run('PVZ_PLANT_ORDER.every((id) => pvzInfoDot(id).includes("stopPropagation"))'), true);
        const had = run('pvzLoadout.join()'); pv.els['pvz-picker-dialog'].open = true; run("showPvzPlantInfo('melonpult')"); assert.ok(pv.els['pvz-plant-info'].innerHTML.includes('Melon-Pult')); assert.equal(run('pvzLoadout.join()'), had, 'The info button does not change your slots'); pv.els['pvz-picker-dialog'].open = false;
        run("togglePvzLoadoutPlant('melonpult'); togglePvzLoadoutPlant('peashooter'); togglePvzLoadoutPlant('peashooter')"); assert.equal(run('pvzInfoPlant'), null, 'A tap on a plant picks it and shows no info'); assert.equal(pv.els['pvz-plant-info'].hidden, true);
        run("pvzLoadout = PVZ_PLANT_ORDER.slice(0, 7); beginPvzBattle(1); renderPvzSeedSlots()"); assert.equal(dots('pvz-slot-tray'), 0); run("showPvzPlantInfo('peashooter')"); assert.ok(pv.els['pvz-book-info'].innerHTML.includes('Peashooter')); assert.equal(run('pvzPaused'), true, 'The battle waits'); assert.equal(run('pvzBookPausedBattle'), true, 'Closing the book lets it go on'); run('pvzPaused = false; pvzBookPausedBattle = false'); assert.equal(run("showPvzPlantInfo('nobody')"), false); }
    // 🧟 the zombie button: found and not found, and it remembers
    run("pvzFound = null; localStorage.setItem('cube_pvz_zombies', ''); pvzLevelUnlocked = 1; pvzLevel = 1; pvzMode = 'levels'; openPvzBook('zombies')"); const zGrid = () => pv.els['pvz-book-grid'].innerHTML, hidden = () => zGrid().split('???').length - 1;
    assert.equal(hidden(), kinds.length, 'A new player has found nobody'); assert.ok(pv.els['pvz-book-tabs'].innerHTML.includes(`0 of ${kinds.length} found`)); run("showPvzBookPage('cone')"); assert.ok(pv.els['pvz-book-info'].innerHTML.includes('Not found yet') && !pv.els['pvz-book-info'].innerHTML.includes('Conehead') && pv.els['pvz-book-info'].innerHTML.includes(run("pvzFirstMeet('cone')")));
    run("beginPvzBattle(1); spawnPvzZombie('cone', 1); renderPvzBook()"); assert.ok(!run("pvzFoundSet().has('garg')") && run("pvzFoundSet().has('cone')")); assert.ok(zGrid().includes('Conehead') && zGrid().includes('✅ Found (') && pv.els['pvz-book-info'].innerHTML.includes('Conehead')); run('pvzFound = null; renderPvzBook()'); assert.ok(zGrid().includes('Conehead'), 'It is saved');
    run("pvzFound = null; localStorage.setItem('cube_pvz_zombies', ''); pvzLevelUnlocked = 11; renderPvzBook()"); assert.ok(run('pvzFoundSet().size') >= 5 && run("pvzFoundSet().has('zomboss')") && hidden() > 5, 'Old wins count, too'); assert.ok(pvHtml.includes("onclick=\"openPvzBook('zombies')\" title=\"All zombies"), 'The button');
    run('for (const k of Object.keys(PVZ_ZOMBIES)) pvzMeetZombie(k)'); run("openPvzBook('zombies')"); assert.equal(hidden(), 0); assert.ok(!zGrid().includes('Not found yet'));
    for (const k of kinds) { run(`showPvzBookPage('${k}')`); const card = pv.els['pvz-book-info'].innerHTML; assert.ok(card.includes(run('PVZ_ZOMBIES')[k].label) && card.includes('First seen') && card.includes('Tip') && !card.includes('undefined'), `${k}: its page in the book is not complete`); assert.ok(pv.els['pvz-book-grid'].innerHTML.includes(`showPvzBookPage('${k}')`)); assert.ok(new RegExp(`[\\s,{]${k}(:|\\()`).test(pvCode.slice(pvCode.indexOf('const PvzArt'))) || run('PVZ_ZOMBIES')[k].isPlantHead, `${k} needs its own look`); }
    assert.ok(pv.els['pvz-book-tabs'].innerHTML.includes(`Zombies (${kinds.length} of ${kinds.length} found)`));
    const modern = [...run('PVZ_LEVELS')].slice(60), known = new Set([...run('PVZ_LEVELS')].slice(0, 60).flatMap((L) => [...L.mix].map((m) => m[0]).concat(L.boss && L.boss !== 'boss_king' ? L.boss : [])));
    const fresh = new Set(modern.flatMap((L) => [...L.mix].map((m) => m[0]).concat(L.boss || [], L.level === 100 ? 'boss_king' : [])).filter((k) => !known.has(k) && !guests[k]));
    assert.deepEqual([...fresh].sort(), Object.keys(tricks).filter((k) => run('PVZ_ZOMBIES')[k]).sort(), 'Every new zombie needs a check of its trick and stays out of the old levels');
    assert.equal(new Set(modern.map((L) => L.rule).filter((r) => ['seeds', 'cloudy', 'double', 'bubbly'].includes(r))).size, 4, 'The four new rules must all be used');
    assert.equal(run("(() => { pvzMode = 'levels'; pvzLevelUnlocked = 101; pvzPickerPendingLevel = null; pvzLoadout = ['sunflower']; beginPvzBattle(64); const z = spawnPvzZombie('basic', 1), b = spawnPvzZombie('boss_king', 1); return z.suds && z.shieldHp > 0 && !b.suds; })()"), true, 'In Bubble Party every zombie walks in a bubble, but no boss');

    // Sunflowers sleep at night
    for (const [place, id, want] of [['night', 'sunflower', 2], ['haunted', 'twinsunflower', 2], ['day', 'sunflower', 3]]) assert.equal(act(place, `put('${id}', 1, 0, { timer: ${place === 'day' ? 24 : 30} }); let n = 0; for (let i = 0; i < 74 / 0.05; i++) { pvzSkySunTimer = 99; go(0.05); n += pvzSuns.length; pvzSuns.length = 0; } return n;`), want, `${id}: wrong number of suns (${place})`);

    // 3. Every level is valid and a bit harder than the one before
    const levels = run('PVZ_LEVELS'), zombies = run('PVZ_ZOMBIES'), stages = run('PVZ_STAGES'), rules = run('PVZ_RULES');
    assert.equal(levels.length, 100);
    // ☠️ the last level is the Cube Zomboss, and he is the strongest of all bosses
    assert.equal(levels[99].boss, 'zomboss'); assert.deepEqual([...levels].filter((L) => L.boss === 'zomboss').map((L) => L.level), [10, 100], 'He runs away in level 10 and comes back in the last level');
    { const life = (L) => run(`(() => { pvzMode = 'levels'; pvzLevelUnlocked = ${L.level}; pvzPickerPendingLevel = null; pvzLoadout = ['sunflower']; beginPvzBattle(${L.level}); pvzZombies.length = 0; spawnPvzZombie('${L.boss}', 2); return pvzZombies[0].maxHp; })()`), all = [...levels].filter((L) => L.boss && L.level < 100).map(life), last = life(levels[99]); assert.ok(last > 5 * Math.max(...all), `The last boss has ${last} health, the next one ${Math.max(...all)}`); assert.equal(run('pvzSun'), run('PVZ_LAST_SUN'));
      assert.equal(run(`(() => { const z = pvzZombies[0]; pvzWaveQueue = []; for (const part of [0.6, 0.3, 0.1]) { pvzZombies.length = 1; z.hp = z.maxHp * part; updatePvz(0.05); } return z.zbPhase + ',' + pvzZombies.some((q) => q.kind === 'boss_king'); })()`), '4,true', 'His fourth phase brings the Cube King'); run("beginPvzBattle(1); pvzZombies.length = 0; pvzLevelUnlocked = 1"); }
    ['day', 'day', 'day', 'night', 'day', 'water', 'day', 'fog', 'roof', 'zomboss'].forEach((s, i) => assert.equal(levels[i].stage, s, `Level ${i + 1} must stay the level that old players know`));
    let before = 0;
    levels.forEach((L, i) => {
        assert.ok(L.level === i + 1 && L.name && stages[L.stage] && L.waves >= 1 && L.mix.length && (!L.rule || rules[L.rule]) && (!L.boss || zombies[L.boss].isBoss), `Level ${i + 1} is not valid`);
        assert.equal(Boolean(L.boss), L.level % 10 === 0, `Level ${L.level}: a boss comes in every 10th level and nowhere else`);
        for (const [kind, n] of L.mix) assert.ok(zombies[kind] && !zombies[kind].isPlantHead && n > 0, `Level ${L.level}: unknown zombie ${kind}`);
        const plan = run(`pvzPlan(${L.level})`);
        plan.difficulty *= run(`pvzMode = 'levels'; pvzLevel = ${L.level}; pvzMightHp('basic')`); // with the extra strength of the zombies
        assert.ok(plan.difficulty > before && plan.scale > 0.5 && plan.scale < 12, `Level ${L.level} must be harder than the one before (${plan.difficulty.toFixed(2)} after ${before.toFixed(2)})`);
        before = plan.difficulty;
        const pick = run(`pvzLevelUnlocked = ${L.level}; pvzBestLoadout(${L.level})`);
        assert.ok(pick.length <= 7 && new Set(pick).size === pick.length && pick.every((id) => plants[id].unlockLevel <= L.level || id === 'lilypad' || (id === 'flowerpot' && L.level === 9)), `Level ${L.level}: the automatic choice may use only plants that the player has`);
    });

    // 4. Old saves keep their level and plants; Infinite mode never takes anything away
    for (const [saved, plantsNow] of [['1', 2], ['4', 8], ['11', 0], ['61', 0]]) {
        const old = pvBoot({ cube_pvz_level: saved, cube_pvz_loadout: '["sunflower","peashooter"]' });
        assert.equal(old.run('pvzLevelUnlocked'), Number(saved), `A saved level ${saved} must stay ${saved}`);
        const open = [...order].filter((id) => old.run(`isPvzPlantUnlocked('${id}')`));
        for (const id of order) if (plants[id].unlockLevel <= Number(saved)) assert.ok(open.includes(id), `${id} must stay unlocked in an old save of level ${saved}`);
        if (plantsNow) assert.ok(open.length >= plantsNow);
    }
    const sixty = pvBoot({ cube_pvz_level: '61' });
    assert.equal(sixty.run("pvzLevelUnlocked + ',' + pvzLevelInfo(61).name"), '61,Splashdown', 'Who has won level 60 must go on with level 61');
    const rich = pvBoot({ cube_pvz_level: '37' });
    rich.run("pvzMode = 'infinite'; pvzLevelUnlocked = 37; pvzPickerPendingLevel = null; beginPvzBattle(1); pvzWave = 12; pvzWaveQueue = []; pvzZombies = []; for (let i = 0; i < 100; i++) updatePvz(0.05);");
    assert.equal(rich.run('pvzLevelUnlocked'), 37, 'Infinite mode must not lower the saved level');

    // 5. Quick proof: a sensible bot with the plants of that moment wins (all 100 levels were played this way before release)
    const game = pvBoot({}, pvBot);
    for (const level of [1, 6, 10, 18, 20, 30, 40, 50, 57, 60, 66, 73, 95, 100]) {
        game.dice.n = level === 100 ? 100 + 977 * 5 : level;
        const end = game.run(`botWave(${level})`);
        assert.ok(end.won, `The bot must be able to win level ${level} (it lost in wave ${end.wave})`);
        assert.equal(Number(game.store.cube_pvz_level), level + 1, `Winning level ${level} must save the next level`);
    }

    // 6. Vase Smash: 60 different levels, and a bot that sees only the colours and the pictures of the vases can win each one
    const vaseBot = `// the bot does not look into the vases: it only sees the colour and the picture
function vasePlay(level, way = 0, secondsMax = 1500) {
  pvzMode = 'vases'; pvzVaseLevel = level; pvzLevelComplete = false; beginPvzBattle();
  let t = 0, think = 0, lost = 0; const hurt = pvzDamagePlant; pvzDamagePlant = (p, d) => { const k = hurt(p, d); if (k) lost++; return k; };
  const tap = (r, c) => handlePvzLawnClick(pvzTileX(c), pvzTileY(r)), free = (r, c) => c >= 0 && c < PVZ_COLS && !pvzGrid[r][c] && !pvzVaseAt(r, c);
  const put = (id, r, c) => { if (!(pvzHand[id] > 0) || !free(r, c)) return false; pvzSelectedPlant = id; const n = pvzHand[id]; tap(r, c); return pvzHand[id] < n; };
  const guns = (r) => pvzGrid[r].filter((p) => p && ['peashooter', 'snowpea', 'boxer'].includes(p.type)).length;
  const step = () => {
    const zs = pvzZombies.filter((z) => z.hp > 0).sort((p, q) => p.x - q.x);
    for (const z of zs) { const c = Math.floor((z.x - PVZ_LAWN_X) / PVZ_CELL_W), big = z.kind === 'garg', others = pvzHand.squash > pvzVases.filter((q) => q.look === 'purple').length + zs.filter((q) => q.kind === 'garg').length;
      if ((big || (others && c <= 3) || c <= 1) && !pvzGrid[z.row].some((p) => p && p.type === 'squash') && (put('squash', z.row, c - 1) || put('squash', z.row, c))) return;
      if (put('boxer', z.row, Math.min(c - 1, 3))) return; if (c <= 5 && !pvzGrid[z.row].some((p) => p && p.type === 'wallnut') && put('wallnut', z.row, c - 1)) return; }
    const rows = [0, 1, 2, 3, 4].sort((p, q) => zs.filter((z) => z.row === q).length * 3 - guns(q) - (zs.filter((z) => z.row === p).length * 3 - guns(p)));
    for (const id of ['snowpea', 'peashooter']) for (const r of rows) for (const c of [0, 1, 2, 3]) if (put(id, r, c)) return;
    if (zs.length === 0 && pvzVases.length) { const o = pvzVases.map((q) => ({ q, s: (q.look === 'leaf' ? 100 : 0) + (q.look === 'purple' ? (pvzHand.squash ? 5 : -50) : 0) + q.col + guns(q.row) * 1.5 + (way ? (q.row * 7 * way + q.col * 5 + way * 3) % 11 / 3 : 0) })).sort((p, q) => q.s - p.s)[0].q; tap(o.row, o.col); }
  };
  while (pvzActive && t < secondsMax) { updatePvz(0.05); t += 0.05; think -= 0.05; if (pvzActive && think <= 0) { think = 0.5; step(); } }
  pvzDamagePlant = hurt; return { won: pvzLevelComplete, left: pvzVases.length, lost, mowers: pvzMowers.filter((m) => m.state === 'ready').length, t: Math.round(t) };
}
`;
    const vg = pvBoot({ cube_pvz_level: '5', cube_pvz_loadout: '["sunflower","cherry"]' }, pvBot + '\n' + vaseBot), plansSeen = new Set(), basicZ = ['basic', 'cone', 'bucket', 'flag', 'garg'], basicP = ['peashooter', 'snowpea', 'wallnut', 'squash', 'boxer'];
    for (let n = 1; n <= 60; n++) {
        const { list } = vg.run(`pvzVasePlan(${n})`), titans = Math.floor((n - 1) / 10), shown = list.filter((v) => v.look === 'leaf');
        assert.equal(new Set(list.map((v) => `${v.row},${v.col}`)).size, list.length, `Vase level ${n}: one vase in a tile`);
        assert.ok(list.every((v) => v.row >= 0 && v.row < 5 && v.col >= 2 && v.col < 9 && Boolean(v.plant) !== Boolean(v.zombie) && (!v.plant || basicP.includes(v.plant)) && (!v.zombie || basicZ.includes(v.zombie))), `Vase level ${n}: only basic plants and zombies`);
        assert.ok(shown.length === 3 && shown.every((v) => v.plant), `Vase level ${n}: three vases show a plant and have one inside`);
        assert.ok(list.filter((v) => v.zombie === 'garg').length === titans && list.every((v) => (v.look === 'purple') === (v.zombie === 'garg')), `Vase level ${n}: ${titans} Gigantaurs, all in purple vases`);
        plansSeen.add(JSON.stringify(list.map((v) => [v.row, v.col, v.plant || v.zombie])));
    }
    assert.equal(plansSeen.size, 60, 'All vase levels must be different');
    const lostVase = []; for (let n = 1; n <= 60; n++) if (![0, 1, 2].some((way) => { vg.dice.n = n + way * 31; return vg.run(`vasePlay(${n}, ${way})`).won; })) lostVase.push(n);
    assert.deepEqual(lostVase, [], 'The bot must be able to win every vase level');
    assert.equal(vg.store.cube_pvz_vase_best, '60', 'The highest open vase level is saved'); assert.equal(Number(vg.store.cube_pvz_level), 5, 'Vases do not change the levels of the other mode');
    vg.run("pvzVaseLevel = 1; pvzLevelComplete = false; beginPvzBattle(); pvzHand = {}; pvzSelectedPlant = 'peashooter'; handlePvzLawnClick(pvzTileX(0), pvzTileY(0))"); assert.equal(vg.run('pvzGrid[0][0]'), null, 'Without a plant from a vase you cannot plant'); assert.equal(vg.run('pvzSun'), 0);
    vg.run("setPvzModeFromPicker('levels')"); assert.ok(vg.run("!pvzActive && pvzLoadout.includes('sunflower') && pvzLoadout.includes('cherry')") && !vg.run('pvzVaseAt(0, 8)'), 'Back in the levels your own plants are there again');
    pass('Plants vs Cubes: Vase Smash with 60 different levels, all won by a bot; 119 plants, a new one for every level; with card, info, picture and working ability; Plant Food, gravestones, Flower Pots and boss balls; the tricks of 40 zombies, 4 new bosses and 4 new places; 100 valid levels, each harder than the last; old saves stay; a bot wins levels 1, 6, 10, 18, 20, 30, 40, 50, 57, 60, 66, 73 and 95');
} catch (err) {
    fail('Plants vs Cubes 100 levels and 119 plants check', err);
}

try { // the light, the places and the materials that every arcade game gets
    const src = fs.readFileSync(path.join(ROOT, 'arcade-studio-fx.js'), 'utf8');
    for (const page of ['games.html', 'game-mode2.html', 'game-mode3.html']) {
        const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
        assert.ok(/arcade-studio-fx\.js\?v=\d+/.test(html) && html.indexOf('arcade-studio-fx.js') < html.indexOf('arcade-3d-fx.js?'), `${page} must load arcade-studio-fx.js before the games`);
    }
    assert.ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes("'./arcade-studio-fx.js'"), 'sw.js must precache arcade-studio-fx.js');
    const boot = (off) => {
        class HTMLCanvasElement {
            constructor(id = '') { this.id = id; this.width = 640; this.height = 400; this.calls = []; }
            getContext() {
                if (this.ctx) return this.ctx;
                const calls = this.calls, note = (name) => (...a) => { calls.push([name, ...a]); }, grad = () => ({ addColorStop() {} });
                const c = { canvas: this, fillStyle: '#000000', globalAlpha: 1, globalCompositeOperation: 'source-over', shadowBlur: 0, shadowColor: '', font: '20px x', textAlign: 'left', textBaseline: 'alphabetic', getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }), createPattern: () => ({}), createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), measureText: () => ({ width: 20, actualBoundingBoxAscent: 15, actualBoundingBoxDescent: 5 }) };
                for (const k of ['fill', 'stroke', 'fillRect', 'fillText', 'beginPath', 'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'roundRect', 'closePath', 'quadraticCurveTo', 'bezierCurveTo', 'arcTo', 'drawImage', 'save', 'restore', 'clip', 'translate', 'scale', 'setTransform', 'putImageData']) c[k] = note(k);
                c.createLinearGradient = grad; c.createRadialGradient = grad;
                return (this.ctx = c);
            }
        }
        const frames = [], sb = { console, Math, HTMLCanvasElement, performance: { now: () => 0 }, requestAnimationFrame: (f) => frames.push(f), localStorage: { getItem: () => (off ? '0' : null), setItem() {} }, document: { createElement: () => new HTMLCanvasElement() } };
        sb.window = sb; vm.createContext(sb); vm.runInContext(src, sb, { filename: 'arcade-studio-fx.js' });
        return { sb, make: (id) => new HTMLCanvasElement(id), frame: (t) => frames.splice(0).forEach((f) => f(t)) };
    };
    const { sb, make, frame } = boot(false), S = sb.CubeStudio;
    const early = make('canvas-tank'), eg = early.getContext('2d'); eg.fillStyle = '#000000'; eg.fillRect(0, 0, 640, 400);
    assert.equal(early.calls.length, 1, 'While the page loads nothing may be painted'); frame(0); frame(16);
    early.offsetWidth = 0; eg.fillRect(0, 0, 640, 400); assert.equal(early.calls.length, 2, 'A hidden game must cost nothing');
    for (const p of S.places) assert.ok(S._place(p, 320, 200), `The place ${p} must be painted without an error`);
    for (const m of S.materials) assert.ok(S._material(m), `The material ${m} must be painted without an error`);
    const names = (cv) => cv.calls.map((c) => c[0]), space = make('canvas-space'), g = space.getContext('2d');
    g.fillStyle = '#050816'; g.fillRect(0, 0, 640, 400);
    assert.ok(names(space).includes('drawImage') && g.fillStyle === '#050816' && g.globalAlpha === 1, 'A black background must become a painted place, and the colour of the game must stay');
    space.calls.length = 0; g.fillStyle = '#ff0000'; g.beginPath(); g.arc(100, 100, 12, 0, Math.PI * 2); g.fill();
    assert.ok(names(space).filter((n) => n === 'drawImage').length === 2, 'A ball must get a soft shadow and light');
    space.calls.length = 0; g.fillStyle = 'rgba(255,0,0,0.3)'; g.fillRect(10, 10, 40, 40); g.globalAlpha = 0.3; g.fillStyle = '#ff0000'; g.fillRect(10, 10, 40, 40); g.globalAlpha = 1;
    assert.equal(space.calls.length, 2, 'See-through shapes must stay as they are');
    space.calls.length = 0; g.fillStyle = '#ffffff'; g.fillText('SCORE 12', 5, 20); g.fillText('🚀', 50, 50);
    assert.deepEqual(names(space).filter((n) => n === 'fillText' || n === 'drawImage'), ['fillText', 'drawImage'], 'Words stay words, an emoji becomes a picture with depth');
    space.calls.length = 0; for (let i = 0; i < 5000; i++) { g.fillStyle = '#22c55e'; g.fillRect(20, 20, 20, 20); }
    assert.ok(space.calls.length < 6100, 'There must be a limit of extra work in one frame'); frame(16);
    for (const id of ['canvas-cubecraft', 'canvas-pvz', 'my-face-canvas', '']) { const cv = make(id), c = cv.getContext('2d'); c.fillStyle = '#000000'; c.fillRect(0, 0, 640, 400); assert.equal(cv.calls.length, 1, `The canvas "${id}" must not be changed`); }
    const quiet = boot(true).make('canvas-space'), q = quiet.getContext('2d'); q.fillRect(0, 0, 640, 400); assert.equal(quiet.calls.length, 1, 'The player can turn it off');
    const page = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'), canvases = [...page.matchAll(/id="canvas-([a-z0-9]+)"/g)].map((m) => m[1]);
    assert.ok(canvases.length > 100 && canvases.every((id) => S.placeOf(id) === 'none' || S.places.includes(S.placeOf(id))), 'Every game must have a place that exists');

    // The sun, the moon and the ten steps of cracks in CubeCraft
    const k = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8'), from = k.indexOf('const SKY_SHEET ='), px = new Function(`${k.slice(from, k.indexOf('function paintWaves', from))}; return paintSkySheet();`)();
    const at = (x, y) => [...px.subarray((y * 1024 + x) * 4, (y * 1024 + x) * 4 + 4)];
    assert.ok(at(127, 127)[0] > 250 && at(127, 127)[3] === 255 && at(1, 1)[3] === 0, 'The sun must be a bright disc with soft edges');
    assert.ok(at(384, 128)[3] === 255 && at(258, 2)[3] === 0, 'The moon must be round');
    let before = 0; for (let s = 0; s < 10; s++) { let dark = 0; for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const p = at(512 + (s % 4) * 128 + x, (s >> 2) * 128 + y); if (p[3] > 200 && p[0] < 40) dark++; } assert.ok(dark > before, `Crack step ${s + 1} must show more than step ${s}`); before = dark; }
    assert.ok(before > 1200 && before < 7000, 'The last step must be full of cracks, and the block still visible');
    pass(`Every arcade game: ${S.places.length} painted places, ${S.materials.length} materials, light on balls, boxes and emojis, a work limit and an off switch; CubeCraft sun, moon and 10 crack steps`);
} catch (err) {
    fail('Studio light, sun, moon and cracks check', err);
}

try { // 🔇 Sound FX OFF is silence in every game
    const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), page = read('games.html'), store = new Map(), made = [];
    class Fake { constructor() { this.end = { name: 'speaker' }; made.push(this); } get destination() { return this.end; } createGain() { return { gain: { value: 1, cancelScheduledValues() {} }, to: null, connect(x) { this.to = x; } }; } }
    const boot = () => { const win = { AudioContext: Fake, webkitAudioContext: Fake }; vm.runInNewContext(read('sound-gate.js'), { window: win, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, Object, Boolean }); return win; };
    const win = boot(), a = new win.AudioContext(), b = new win.webkitAudioContext(), music = new win.CubeSound.Music(); assert.ok(a instanceof Fake);
    for (const c of [a, b]) { assert.equal(c.destination.to, c.end, 'The master volume goes to the speaker'); assert.equal(c.destination.gain.value, 1); } assert.equal(music.destination, music.end, 'The music has its own buttons');
    win.CubeSound.set(false); assert.equal(a.destination.gain.value + b.destination.gain.value, 0, 'OFF: every game is silent at once'); assert.equal(new win.AudioContext().destination.gain.value, 0, 'also a game that starts later'); const again = boot(); assert.equal(again.CubeSound.isOn(), false, 'and after you open the page again'); assert.equal(new again.AudioContext().destination.gain.value, 0); win.CubeSound.set(true); assert.equal(a.destination.gain.value, 1);
    assert.ok(page.indexOf('sound-gate.js') > 0 && page.indexOf('sound-gate.js') < page.indexOf('gangnam-music.js'), 'The switch comes before every game'); assert.ok(page.includes('window.CubeSound.set(sfxEnabled)')); assert.ok(read('gangnam-music.js').includes('window.CubeSound.Music')); assert.ok(read('sw.js').includes("'./sound-gate.js'"));
    for (const f of fs.readdirSync(ROOT).filter((n) => /\.(js|html)$/.test(n) && n !== 'verify-site.mjs')) { const t = read(f); if (/OfflineAudioContext|new Audio\(['"`]/.test(t)) assert.ok(!page.includes(f), `${f} makes sound without the switch`); }
    for (const f of ['game-mode2-engine.js', 'game-mode3-engine.js']) assert.ok(read('sound-gate.js').includes(`'${read(f).match(/SOUND_KEY = '([^']+)'/)[1]}'`), `${f} listens to the switch, too`);
    pass('Sound FX OFF is silence in every game, at once, and it stays off');
} catch (err) {
    fail('Sound switch', err);
}

try { // the big 3D cube of the home page
    const src = fs.readFileSync(path.join(ROOT, 'home-cube.js'), 'utf8'), html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    for (const id of ['home-cube', 'home-cube-say', 'home-cube-mix', 'home-cube-solve', 'home-cube-down', 'home-cube-colours', 'home-times']) assert.ok(html.includes(`id="${id}"`), `index.html must have #${id}`);
    assert.ok(html.includes('Try pressing every rocket emoji...') && html.includes('class="secret-rocket-btn"'), 'The hint and the secret rocket must be there');
    assert.equal((html.match(/href="games\.html/g) || []).length, 1, 'Only the rocket at the very bottom opens the game mode'); assert.ok(html.lastIndexOf('class="rocket-try"') < html.indexOf('class="secret-rocket-btn"'));
    const nodes = {}, frames = []; let clock = 0;
    const node = (id) => (nodes[id] ||= { id, textContent: '', on: {}, kids: [], attr: {}, style: {}, hidden: id === 'home-cube-colours', appendChild(k) { this.kids.push(k); }, setAttribute(k, v) { this.attr[k] = v; }, clientWidth: 400, clientHeight: 390, classList: { add(c) { nodes.broken = c; } }, addEventListener(k, f) { this.on[k] = f; }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 390 }), querySelectorAll: () => [], getContext: () => glFake });
    const glFake = new Proxy({}, { get: (t, k) => (k === 'getProgramParameter' ? () => true : k === 'getAttribLocation' ? () => 0 : /^[A-Z_0-9]+$/.test(String(k)) ? 1 : () => ({})) });
    node('home-cube').parentElement = node('stage');
    const win = { addEventListener() {}, devicePixelRatio: 1, matchMedia: () => ({ matches: false }) };
    vm.runInNewContext(src, { window: win, document: { readyState: 'complete', hidden: false, getElementById: node, addEventListener() {}, createElement: () => ({ style: {}, on: {}, attr: {}, addEventListener(k, f) { this.on[k] = f; }, setAttribute(k, v) { this.attr[k] = v; }, animate: () => ({}), remove() {} }) }, requestAnimationFrame: (f) => frames.push(f), fetch: () => new Promise(() => {}), Date, Math, console, Float32Array, Uint16Array }, { filename: 'home-cube.js' });
    const H = win.HomeCube, go = (n) => { for (let q = 0; q < n && frames.length; q++) frames.shift()(clock += 16); };
    assert.equal(nodes.broken, undefined); const P = H.puzzle; assert.equal(P.stickers().length, 54); assert.ok(P.solved());
    for (let axis = 0; axis < 3; axis++) for (const layer of [-1, 0, 1]) { const q = H.createPuzzle(); q.turn(axis, layer, 1); assert.ok(!q.solved()); assert.equal(new Set(q.pieces.map((c) => c.pos.join())).size, 26, 'No two pieces in one place'); q.turn(axis, layer, -1); assert.ok(q.solved()); for (let k = 0; k < 4; k++) q.turn(axis, layer, -1); assert.ok(q.solved(), 'Four turns bring a layer back'); }
    { const q = H.createPuzzle(); for (let k = 0; k < 6; k++) { q.turn(0, 1, -1); q.turn(1, 1, -1); q.turn(0, 1, 1); q.turn(1, 1, 1); } assert.ok(q.solved(), 'R U R\' U\' six times is a solved cube again'); }
    assert.equal(JSON.stringify(H.shortWay([[0, 1, 1], [0, 1, 1], [0, 1, 1]])), '[[0,1,-1]]'); assert.equal(H.shortWay([[0, 1, 1], [0, 1, -1]]).length, 0);
    go(1500); assert.ok(H.state().demo, 'It plays by itself first'); node('home-cube-mix').on.click(); go(400); node('home-cube-mix').on.click(); go(600);
    assert.ok(!P.solved(), 'Scramble must mix it'); assert.ok(H.state().playing);
    const c = node('home-cube'), before = JSON.stringify(P.stickers()), drag = (x0, y0, x1, y1) => { c.on.pointerdown({ clientX: x0, clientY: y0, pointerId: 1 }); for (let k = 1; k <= 6; k++) { c.on.pointermove({ clientX: x0 + (x1 - x0) * k / 6, clientY: y0 + (y1 - y0) * k / 6 }); go(1); } c.on.pointerup({}); go(40); };
    drag(200, 200, 290, 205); assert.notEqual(JSON.stringify(P.stickers()), before, 'A drag on the cube must turn a layer'); assert.equal(H.state().moves, 1);
    const yaw = H.state().view.join(), now = JSON.stringify(P.stickers()); drag(8, 8, 80, 8); assert.notEqual(H.state().view.join(), yaw, 'A drag next to the cube looks around'); assert.equal(JSON.stringify(P.stickers()), now);
    { // every side can come to the bottom and to the top: there is no stop. view[axis * 3 + 1] = how far this side looks up
        const up = (k) => H.state().view[k * 3 + 1], reach = (x0, y0, x1, y1, test, what) => { for (let i = 0; i < 40; i++) { if (test()) return; drag(x0, y0, x1, y1); go(400); } assert.fail(what); };
        assert.ok(up(1) > 0.5, 'White starts at the top'); reach(6, 10, 6, 40, () => up(1) < -0.9, 'White goes to the bottom'); before2(); reach(6, 10, 6, 40, () => up(1) > 0.9, 'And all the way round'); reach(6, 40, 6, 10, () => up(1) < -0.9, 'The other way too');
        function before2() { const old = JSON.stringify(P.stickers()); drag(200, 200, 290, 205); assert.notEqual(JSON.stringify(P.stickers()), old, 'A sticker turns when the cube is upside down'); }
        for (const [k, sign] of [[0, 1], [0, -1], [2, 1], [2, -1], [1, 1]]) { for (let i = 0; i < 400 && up(k) * sign < 0.9; i++) { if (i % 9 < 5) drag(6, 10, 6, 34); else drag(6, 6, 30, 6); go(300); } assert.ok(up(k) * sign > 0.9, `Side ${k} ${sign} can be on top`); }
        const v = H.state().view; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) assert.ok(Math.abs(v[a * 3] * v[b * 3] + v[a * 3 + 1] * v[b * 3 + 1] + v[a * 3 + 2] * v[b * 3 + 2] - (a === b ? 1 : 0)) < 1e-9, 'The cube keeps its form');
    }
    { // 🎨 the button for the colour at the bottom: every colour, from every colour, also after a middle layer moved
        const shelf = node('home-cube-colours'), dots = shelf.kids, names = ['red', 'orange', 'white', 'yellow', 'green', 'blue']; go(400); assert.equal(dots.length, 6); assert.equal(shelf.hidden, true); node('home-cube-down').on.click(); assert.equal(shelf.hidden, false, 'The button opens the six colours'); assert.equal(node('home-cube-down').attr['aria-expanded'], 'true');
        const low = () => { const v = H.state().view, all = P.pieces.filter((p) => p.home.filter(Boolean).length === 1).map((p) => [p.pos.reduce((n, c, k) => n + c * v[k * 3 + 1], 0), p.home]).sort((a, b) => a[0] - b[0]); const h = all[0][1], axis = h.findIndex(Boolean); return [names[axis * 2 + (h[axis] < 0 ? 1 : 0)], all[0][0]]; };
        const all = () => { for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (const k of [a, b]) { const stickers = JSON.stringify(P.stickers()); dots[k].on.click(); go(90); const [name, deep] = low(); assert.equal(name, names[k], `${names[k]} goes to the bottom`); assert.ok(deep < -0.8, `${name} is really down (${deep})`); assert.equal(dots.filter((d) => d.attr['aria-pressed'] === 'true').length, 1); assert.equal(JSON.stringify(P.stickers()), stickers, 'Only the view turns'); const v = H.state().view; assert.ok(v.every(Number.isFinite) && Math.abs(Math.hypot(v[0], v[1], v[2]) - 1) < 1e-9); } };
        all(); P.turn(0, 0, 1); all(); P.turn(0, 0, -1); drag(6, 10, 6, 40); assert.ok(dots.every((d) => d.attr['aria-pressed'] === 'false'), 'After a turn by hand no colour is marked'); go(400); assert.equal(H.state().goal, null);
    }
    go(400); node('home-cube-solve').on.click(); go(1500); assert.ok(P.solved(), 'Solve must solve it'); assert.equal(H.state().history.length, 0); assert.ok(!frames.length || H.state().queue.length === 0);
    pass('Home page: the 3D cube turns, mixes and solves itself, the hint for the secret rocket is there');
} catch (err) {
    fail('Home page 3D cube', err);
}

try { // the realistic models of the arcade games: one picture with all of them, and the simple shape as long as it is not there
    const src = fs.readFileSync(path.join(ROOT, 'arcade-props.js'), 'utf8'), sheetName = /sheet\.src = '([\w.-]+)'/.exec(src)[1], png = fs.readFileSync(path.join(ROOT, sheetName)), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    for (const page of ['games.html', 'game-mode2.html', 'game-mode3.html']) {
        const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
        assert.ok(/arcade-props\.js\?v=\d+/.test(html) && html.indexOf('arcade-props.js') < html.indexOf('arcade-3d-fx.js?'), `${page} must load arcade-props.js before the games`);
    }
    assert.ok(/^arcade-props-\d+\.png$/.test(sheetName), 'The picture needs a number in its name'); assert.ok(/caches\.match\(req\)\.then/.test(sw), 'An old picture must never stand in for a new one');
    for (const f of ['arcade-props.js', sheetName]) assert.ok(sw.includes(`'./${f}'`), `sw.js must precache ${f}`);
    const pictures = []; let bad = 0;
    const context = () => new Proxy({ globalAlpha: 1, drawImage() { pictures.push(1); }, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(16) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }), createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad++; o[k] = v; return true; } });
    let clock = 0; const box = { console, Math, performance: { now: () => (clock += 20) }, document: { createElement: () => ({ width: 1, height: 1, getContext: context }) }, Image: class {} };
    box.window = box; vm.createContext(box); vm.runInContext(src, box, { filename: 'arcade-props.js' });
    const P = box.CubeProps, c = context();
    assert.equal(P.ready(), false); assert.equal(P.draw(c, 'cow', 10, 10, 40), false, 'Before the picture is there, the game must draw its simple shape'); assert.equal(P.me(c, 5, 5, 30), false);
    assert.equal(png.readUInt32BE(16), 8 * 160, 'The picture is 8 models wide'); assert.equal(png.readUInt32BE(20), Math.ceil(P.names.length / 8) * 160, 'The table and the picture must hold the same number of models');
    P._use({}); for (const n of P.names) { pictures.length = 0; assert.equal(P.draw(c, n, 50, 50, 60, { colors: ['#ff0000', '#00ff00'], angle: 1, flip: true, shadow: 0.4 }), true, `${n} must be drawn`); assert.ok(pictures.length); assert.equal(P.fit(c, n, 50, 50, 60, 30), true); }
    assert.equal(P.draw(c, 'nothing', 1, 1, 10), false); assert.equal(P.draw(c, 'cow', 1, 1, 0), false); assert.ok(P.me(c, 5, 5, 30)); assert.equal(bad, 0, 'No number may be broken');
    // every model that a game asks for must exist
    const asked = new Set(), files = fs.readdirSync(ROOT).filter((f) => /^arcade-extra-games-[a-jl-z]\.js$/.test(f)).concat('games.html', 'arcade-3d-fx.js');
    for (const f of files) { const code = fs.readFileSync(path.join(ROOT, f), 'utf8'); for (const m of code.matchAll(/(?:CubeProps\??\.|Prop\??\.)(?:draw|fit)\([\w.]+, '(\w+)'/g)) asked.add(m[1]); for (const m of code.matchAll(/\bmodel: '(\w+)'/g)) asked.add(m[1]); for (const m of code.matchAll(/\bshow\('(\w+)', /g)) asked.add(m[1]); }
    for (const f of files) for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/\bP\.draw\((?:ctx|c), '(\w+)'/g)) asked.add(m[1]);
    for (const n of ['melon', 'melonhalf', 'pineapple', 'pinehalf', 'kiwi', 'kiwihalf', 'grapes', 'banana', 'bunbottom', 'buntop', 'beefpatty', 'cheeseslice', 'lettuceleaf', 'tomatoslice', 'baconstrip', 'oldboot', 'fishbone', 'nigiri', 'maki', 'tempura', 'dragonroll', 'teacup', 'corn', 'strawberry', 'pumpkin', 'sprout', 'pepperoni', 'mushroomslice', 'pineapplechunk', 'pepperring']) asked.add(n); // chosen by a table
    assert.ok(asked.size > 30, `The games must use many models (${asked.size})`); for (const n of asked) assert.ok(P.names.includes(n), `There is no model with the name ${n}`);
    const runner = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'); for (const n of ['roadblock', 'signgate', 'stripegate', 'cubeblock', 'cubewall', 'coinsack']) assert.ok(P.names.includes(n) && runner.includes(`'${n}'`), `Cube Run must use the model ${n}`);
    assert.ok(!/horizonW \+ (?:t|gt|playerT) \* \(bottomW/.test(runner), 'Obstacles must stand in their lane at every distance');
    pass(`Realistic models: ${P.names.length} models in one picture, ${asked.size} used by the games, simple shapes until the picture is ready`);
} catch (err) {
    fail('Realistic models of the arcade games', err);
}

try { // the realistic cube of the Virtual Cube Playground
    const html = fs.readFileSync(path.join(ROOT, 'play.html'), 'utf8'), inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((c) => c.includes('function rotateLayerCW'));
    assert.ok(html.indexOf('home-cube.js?v=4') < html.indexOf('play-cube.js?v=3') && html.indexOf('play-cube.js?v=3') < html.indexOf('function rotateLayerCW'), 'The cube files must load before the page script');
    const world = (with3d) => {
        const nodes = {}, frames = [], doc = {}; let clock = 0;
        const fakeGl = new Proxy({}, { get: (t, k) => (k === 'getProgramParameter' ? () => true : k === 'getAttribLocation' ? () => 0 : /^[A-Z_0-9]+$/.test(String(k)) ? 1 : () => ({})) });
        const make = (id) => ({ id, style: {}, on: {}, kids: [], clientWidth: 400, clientHeight: 400, textContent: '', innerHTML: '', classList: { all: new Set(), add(c) { this.all.add(c); }, remove(c) { this.all.delete(c); } }, addEventListener(k, f) { this.on[k] = f; }, setPointerCapture() {}, appendChild(k) { this.kids.push(k); }, replaceChildren() { this.kids = []; }, remove() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 400 }), getContext: () => (with3d ? fakeGl : null) });
        const node = (id) => (id === 'home-cube' || id === 'home-times' ? null : (nodes[id] ||= make(id)));
        const box = { console, Math, Date, URLSearchParams, setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, performance: { now: () => clock }, navigator: {}, sessionStorage: { getItem: () => null, removeItem() {}, setItem() {} }, localStorage: { getItem: () => null, setItem() {} }, requestAnimationFrame: (f) => frames.push(f), addEventListener() {}, matchMedia: () => ({ matches: false }), devicePixelRatio: 1, location: { search: '' }, document: { readyState: 'complete', body: make('body'), getElementById: node, querySelector: () => null, querySelectorAll: () => [], createElement: () => make('new'), addEventListener(k, f) { doc[k] = f; } } };
        box.window = box; vm.createContext(box);
        for (const f of ['home-cube.js', 'play-cube.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { filename: f });
        vm.runInContext(inline, box, { filename: 'play.html' });
        return { nodes, box, run: (c) => vm.runInContext(c, box), go: (n) => { for (let q = 0; q < n && frames.length; q++) frames.shift()(clock += 16); }, frames };
    };
    const w = world(true), run = w.run, kit = w.box.PlayCube; assert.ok(run('Boolean(glossyCube)') && w.nodes['cube-3d-container'].classList.all.has('has-gl'), 'With 3D the page must use the realistic cube');
    // the picture and the colours must agree: every sticker lands where the turning layer carries it
    const spinV = (v, axis, q) => { let r = v.slice(); for (let k = 0; k < ((q % 4) + 4) % 4; k++) { const a = (axis + 1) % 3, b = (axis + 2) % 3, t = r.slice(); t[a] = -r[b]; t[b] = r[a]; r = t; } return r.map((x) => x || 0); };
    let turnsChecked = 0;
    for (let N = 2; N <= 7; N++) {
        run(`switchCubeType(${N})`); const at = {}; for (const side in kit.SIDES) for (let i = 0; i < N * N; i++) { const [ax, s] = kit.SIDES[side], nor = [0, 0, 0]; nor[ax] = s; at[side + i] = { p: [...kit.placeOf(side, Math.floor(i / N), i % N, N)].map((v) => v * 2 - (N - 1)), nor }; }
        const where = new Map(Object.entries(at).map(([n, o]) => [o.p + '|' + o.nor, n])); assert.equal(where.size, 6 * N * N);
        for (const side in kit.SIDES) for (let k = 0; k < N; k++) for (const count of [1, 2, 3]) {
            run(`cubeFaces = Object.fromEntries(['U','D','F','B','L','R'].map((s) => [s, Array.from({ length: ${N * N} }, (_, i) => s + i)])); pendingTurns = []; turnLayers('${side}', [${k}], ${count})`);
            const faces = run('cubeFaces'), t = run('pendingTurns[0]'), way = kit.wayOf(side, k, t.quarters, N);
            for (const name in at) { let { p, nor } = at[name]; if (p[way.axis] === way.layer * 2 - (N - 1)) { p = spinV(p, way.axis, way.quarters); nor = spinV(nor, way.axis, way.quarters); } const goal = where.get(p + '|' + nor); assert.equal(faces[goal[0]][goal.slice(1)], name, `${N}x${N} ${side} layer ${k}: the picture and the colours disagree`); }
            turnsChecked++;
        }
    }
    // fingers: a tap, a drag that turns, a small drag that springs back, a drag beside the cube
    run('pendingTurns = []; switchCubeType(3)'); w.go(400); const c = w.nodes['play-cube-canvas'], look = () => run('JSON.stringify(cubeFaces)'), st = () => run('glossyCube.state()');
    const drag = (x0, y0, x1, y1) => { c.on.pointerdown({ clientX: x0, clientY: y0, pointerId: 1, pointerType: 'touch' }); for (let q = 1; q <= 5; q++) c.on.pointermove({ clientX: x0 + (x1 - x0) * q / 5, clientY: y0 + (y1 - y0) * q / 5, pointerId: 1 }); c.on.pointerup({ clientX: x1, clientY: y1, pointerId: 1 }); };
    const clean = look(); c.on.pointerdown({ clientX: 170, clientY: 230, pointerId: 1, pointerType: 'touch' }); c.on.pointerup({ clientX: 170, clientY: 230, pointerId: 1 }); assert.notEqual(look(), clean, 'A tap must turn a side'); w.go(60);
    assert.equal(JSON.stringify(st().shown), look(), 'After the turn the cube must show the real colours'); let was = look(); drag(150, 230, 230, 235); assert.notEqual(look(), was, 'A drag must turn a layer'); w.go(60); assert.equal(JSON.stringify(st().shown), look());
    was = look(); drag(150, 230, 164, 230); w.go(60); assert.equal(look(), was, 'A small drag must spring back'); assert.equal(st().turn, null); const yaw = st().view.join(); drag(8, 8, 60, 20); assert.notEqual(st().view.join(), yaw, 'A drag beside the cube must look around'); assert.equal(look(), was);
    { // white can go to the bottom and on, all the way round, and the layers still turn there
        const up = () => st().view[4], reach = (test, what) => { for (let i = 0; i < 40; i++) { if (test()) return; drag(6, 10, 6, 40); w.go(200); } assert.fail(what); }; reach(() => up() < -0.9, 'White goes to the bottom'); assert.equal(look(), was);
        drag(150, 230, 230, 235); assert.notEqual(look(), was, 'A layer turns when the cube is upside down'); w.go(60); assert.equal(JSON.stringify(st().shown), look()); reach(() => up() > 0.9, 'And all the way round'); run('glossyCube.home()'); assert.ok(up() > 0.8);
    }
    // the hint must still solve the cube after turns by finger
    run('scramblePlayground()'); w.go(5); for (const [x, y, a, b] of [[150, 230, 230, 235], [170, 170, 172, 260], [150, 280, 60, 275], [190, 230, 190, 140]]) drag(x, y, a, b); run('for (let q = 0; q < 200 && solutionMoves.length; q++) playMove(solutionMoves[0])'); assert.ok(run('isCubeSolved()'), 'The solver hint must stay right after turns by finger'); w.go(3000); assert.equal(JSON.stringify(st().shown), look());
    for (let N = 2; N <= 7; N++) { run(`switchCubeType(${N}); scramblePlayground()`); w.go(900); assert.equal(JSON.stringify(st().shown), look(), `${N}x${N}: the scramble must end with the real colours`); assert.equal(st().pieces.length, N ** 3 - Math.max(0, N - 2) ** 3); }
    w.go(2000); assert.equal(w.frames.length, 0, 'A cube at rest must not use the computer');
    const flat = world(false); assert.ok(!flat.run('glossyCube') && flat.nodes['cube-3d'].kids.length === 6, 'Without 3D the simple cube must stay'); flat.run("playMove('R')");
    pass(`Virtual Cube Playground: realistic cube 2x2 to 7x7, ${turnsChecked} turns agree with the colours, taps, drags, hints and the simple cube without 3D`);
} catch (err) {
    fail('Virtual Cube Playground check', err);
}

try { // the guide: pictures of the pieces and the film with sound
    const guide = fs.readFileSync(path.join(ROOT, 'guide.html'), 'utf8'), used = [...new Set([...guide.matchAll(/(?:src|poster)="(media\/[^"#?]+)"/g)].map((m) => m[1]))];
    for (const f of used) assert.ok(fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).size > 4000, `${f} is there`);
    for (const n of ['center', 'edge', 'corner', 'core', 'exploded']) assert.ok(used.includes(`media/pieces/${n}.jpg`), `The picture of the ${n}`);
    const film = fs.readFileSync(path.join(ROOT, 'media/pieces/pieces.mp4')), tag = guide.slice(guide.indexOf('<video class="piece-video"'), guide.indexOf('</video>'));
    assert.ok(film.includes('vide') && film.includes('soun') && film.includes('mp4a'), 'The film has a picture and a sound track'); assert.ok(/ controls /.test(tag) && !/ (muted|loop|autoplay)/.test(tag) && tag.includes('kind="captions"') && tag.includes('playsinline') && tag.includes('poster='), 'The player');
    pass('Guide: real pictures of center, edge, corner and core, and a film with voices, sounds and captions');
} catch (err) {
    fail('Guide pictures and film', err);
}
try { // the realistic cube videos: scrambles in the timer, algorithms
    const timer = fs.readFileSync(path.join(ROOT, 'timer.html'), 'utf8'), algs = fs.readFileSync(path.join(ROOT, 'algorithms.html'), 'utf8');
    for (const [name, h, id] of [['timer.html', timer, 'scramble-video'], ['algorithms.html', algs, 'alg-video']]) { const at = ['home-cube.js?v=4', 'play-cube.js?v=3', 'cube-video.js?v=1'].map((f) => h.indexOf(f)); assert.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2] && h.includes(`id="${id}"`), `${name} must load the cube video`); }
    assert.ok(!/Green on Bottom/i.test(timer), 'White on top means green in front, never on the bottom');
    const frames = [], waits = []; let clock = 0;
    const fakeGl = new Proxy({}, { get: (t, k) => (k === 'getProgramParameter' ? () => true : k === 'getAttribLocation' ? () => 0 : /^[A-Z_0-9]+$/.test(String(k)) ? 1 : () => ({})) });
    const make = (tag) => ({ tag, style: {}, on: {}, kids: [], clientWidth: 400, clientHeight: 300, set textContent(v) { this.text = v; this.kids = []; }, get textContent() { return this.text || ''; }, setAttribute() {}, addEventListener(k, f) { this.on[k] = f; }, appendChild(k) { this.kids.push(k); return k; }, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 300 }), getContext: () => fakeGl });
    const box = { console, Math, requestAnimationFrame: (f) => frames.push(f), setTimeout: (f, ms) => waits.push([f, ms]), clearTimeout() { waits.length = 0; }, addEventListener() {}, devicePixelRatio: 1, document: { readyState: 'complete', head: make('head'), getElementById: () => null, createElement: make, addEventListener() {} } }; box.window = box; vm.createContext(box);
    for (const f of ['home-cube.js', 'play-cube.js', 'cube-video.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { filename: f });
    const V = box.CubeVideo, video = V.mount(make('div')); assert.ok(video);
    const cut = (h, a, b) => { const i = h.indexOf(a); return h.slice(i, h.indexOf(b, i)); };
    // the timer's own scramble picture and the video must show the same cube
    vm.runInContext(cut(timer, '        function rotateFaceCWState(', '        function initAnimatorDrag'), box);
    for (const N of [2, 3]) { const base = JSON.parse(JSON.stringify(V.solvedFaces(N, V.WHITE_UP))); let mine = base; const theirs = JSON.parse(JSON.stringify(base)); for (let q = 0; q < 240; q++) { const m = 'UDFBLR'[(q * 7 + (q >> 2)) % 6]; mine = V.turnFaces(mine, V.readMove(m, N), N); box[N === 2 ? 'rotate2x2State' : 'rotate3x3State'](theirs, m); assert.equal(JSON.stringify(mine), JSON.stringify(theirs), `${N}x${N} ${m}`); } }
    // the simulator behind the algorithm pictures and the video must agree on every kind of move
    vm.runInContext(cut(algs, '        class CubeEngine {', '        // Color mapping for SVG rendering') + '; globalThis.CubeEngine = CubeEngine;', box);
    const eng = new box.CubeEngine(); let f = JSON.parse(JSON.stringify(eng.faces));
    for (let q = 0; q < 3; q++) for (const m of "R U' F2 L D' B M E' S2 r l' u d2 f' b x y' z2 Rw Lw' Uw2 Dw Fw' Bw M' S E2".split(' ')) { eng.applyMove(m); f = V.turnFaces(f, V.readMove(m, 3), 3); assert.equal(JSON.stringify(f), JSON.stringify(eng.faces), 'The picture and the video disagree at ' + m); }
    // every algorithm of the page can be played, and its video ends with the solved cube (F2L and other parts included, because it starts from the reverse)
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'zbll-data.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'zbls-data.js'), 'utf8') + cut(algs, '        function buildZbll() {', 'const ALGORITHMS = '), box);
    vm.runInContext('globalThis.ALGORITHMS = ' + cut(algs, 'const ALGORITHMS = ', '        // ====').replace('const ALGORITHMS = ', ''), box);
    let played = 0; const solvedSides = (x) => Object.values(x).every((side) => side.every((c) => c === side[0]));
    const all = Object.values(box.ALGORITHMS).flatMap((g) => (Array.isArray(g) ? g : Object.values(g).flat()));
    for (const item of all) for (const alg of new Set([item.moves, ...(item.algs || [])])) { const bad = V.splitMoves(alg).filter((t) => !V.readMove(t, 3)); assert.equal(bad.length, 0, `${item.name}: "${alg}" has parts that are not moves: ${bad}`); video.load({ moves: alg, look: 'yellow', backwards: true }); const st = video.state(); assert.equal(st.faces.U[4], 'yellow'); assert.equal(st.faces.F[4], 'green'); assert.ok(st.moves.length && solvedSides(st.states[st.moves.length]), `${item.name}: the video must end solved`); played++; }
    // ZBLL is complete: every last layer with good edges, each case one time, held any way, with any U turn before or after
    const Z = box.ALGORITHMS.zbll, sizes = { T: 72, U: 72, L: 72, H: 40, Pi: 72, Sune: 72, ASune: 72, PLL: 21 }, cases = new Set(); for (const k in sizes) assert.equal(Z[k].length, sizes[k], `ZBLL ${k} must be complete`);
    const spinU = V.readMove('U', 3), whole = V.readMove('y', 3), caseOf = (x) => { let best = ''; for (let u = 0; u < 4; u++) { let g = x; for (let y = 0; y < 4; y++) { const m = {}; for (const c of 'UFRBLD') m[g[c][4]] = c; for (let shift = 0; shift < 4; shift++) { const side = 'FRBL', name = (c) => (side.includes(m[c]) ? side[(side.indexOf(m[c]) + shift) % 4] : m[c]), t = ['U', 'F', 'R', 'B', 'L'].map((c) => [...g[c]].slice(0, c === 'U' ? 9 : 3).map(name).join('')).join(''); if (!best || t < best) best = t; } g = V.turnFaces(g, whole, 3); } x = V.turnFaces(x, spinU, 3); } return best; };
    for (const item of Object.values(Z).flat()) for (const [n, alg] of item.algs.entries()) {
        video.load({ moves: alg, look: 'yellow', backwards: true }); const x = video.state().faces; assert.ok(x.D.every((c) => c === 'white') && [1, 3, 5, 7].every((q) => x.U[q] === 'yellow') && 'FRBL'.split('').every((c) => x[c].slice(3).every((q) => q === x[c][4])), `${item.name}: only the last layer may be open, with good edges`);
        const id = caseOf(x); if (n) assert.ok(item.id === id, `${item.name}: the other way solves a different case`); else { assert.ok(!cases.has(id), `${item.name} is there twice`); cases.add(id); item.id = id; }
    }
    assert.equal(cases.size, 493, 'ZBLL has 493 cases'); assert.ok(!cases.has(caseOf(V.solvedFaces(3, V.YELLOW_UP))), 'A solved cube is not a case');
    // ZBLS is complete: only the front right slot is open; the slot pieces and the flips of the other top edges name the case
    const S = box.ALGORITHMS.zbls, sizeS = { WhiteUp: 64, WhiteRight: 64, WhiteFront: 64, EdgeIn: 48, CornerIn: 48, BothIn: 14 }, seen = new Set(); for (const k in sizeS) { assert.equal(S[k].length, sizeS[k], `ZBLS ${k} must be complete`); assert.ok(algs.includes(`<option value="${k}">`)); }
    const E5 = [['U', 7, 'F', 1], ['U', 5, 'R', 1], ['U', 1, 'B', 1], ['U', 3, 'L', 1], ['F', 5, 'R', 3]], C5 = [['U', 8, 'F', 2, 'R', 0], ['U', 6, 'L', 2, 'F', 0], ['U', 0, 'B', 2, 'L', 0], ['U', 2, 'R', 2, 'B', 0], ['D', 2, 'R', 6, 'F', 8]];
    const lookS = (x) => [...E5, ...C5].map((p) => { const c = []; for (let q = 0; q < p.length; q += 2) c.push(x[p[q]][p[q + 1]]); return c.includes('yellow') ? (p.length === 4 ? 'y' + c.indexOf('yellow') : 'top') : c.join(); }).join('|');
    const caseS = (x) => { let best = ''; for (let q = 0; q < 4; q++) { const t = lookS(x); if (!best || t < best) best = t; x = V.turnFaces(x, spinU, 3); } return best; };
    const rest = { D: [0, 1, 3, 4, 5, 6, 7, 8], F: [3, 4, 6, 7], R: [4, 5, 7, 8], B: [3, 4, 5, 6, 7, 8], L: [3, 4, 5, 6, 7, 8] };
    for (const k in S) for (const item of S[k]) for (const [n, alg] of item.algs.entries()) {
        video.load({ moves: alg, look: 'yellow', backwards: true }); const x = video.state().faces; for (const side in rest) assert.ok(rest[side].every((q) => x[side][q] === x[side][4]), `${item.name}: only the front right slot and the top may be open`);
        const id = caseS(x); if (n) assert.equal(id, item.id, `${item.name}: the other way solves a different case`); else { assert.ok(!seen.has(id), `${item.name} is there twice`); seen.add(id); item.id = id; }
        if (/^White/.test(k) && !n) { let y = x, at = -1; for (let q = 0; q < 4 && at < 0; q++) { const c = [y.U[8], y.F[2], y.R[0]]; if (c.includes('white')) at = c.indexOf('white'); y = V.turnFaces(y, spinU, 3); } assert.equal(at, { WhiteUp: 0, WhiteFront: 1, WhiteRight: 2 }[k], `${item.name} must be in the right group`); }
    }
    assert.equal(seen.size, 302, 'ZBLS has 302 cases'); assert.ok(!seen.has(caseS(V.solvedFaces(3, V.YELLOW_UP))));
    // every case has a realistic picture: each of the 27 tiles gets a colour, and top, front and right agree with the simple drawing
    { const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), pics = fs.readFileSync(path.join(ROOT, 'case-pics.js'), 'utf8'), png = fs.readFileSync(path.join(ROOT, 'case-cube-1.png')); assert.ok(algs.includes('case-pics.js?v=1') && ['case-pics.js', 'case-cube-1.png'].every((x) => sw.includes(`'./${x}'`)) && pics.includes("'case-cube-1.png'")); assert.equal(png.readUInt32BE(16), 600); assert.equal(png.readUInt32BE(20), 576);
        vm.runInContext(cut(algs, '        // Color mapping for SVG rendering', '        // Initialize lists') + ';' + cut(algs, '        function invertAlgorithm(', '        // Color mapping for SVG rendering') + '; globalThis.svg = generateCubeSvg;', box); const known = new Set([...pics.matchAll(/'(#\w{6})': \[/g)].map((m) => m[1]));
        for (const item of all) { const text = box.svg(item), plan = box.svg.plan; assert.ok(!/NaN|undefined/.test(text), item.name); for (const side of 'UFR') { assert.equal(plan[side].length, 9, item.name); for (const c of plan[side]) assert.ok(known.has(c), `${item.name}: no plastic for ${c}`); } for (const side of 'LB') for (const c of plan[side]) assert.ok(c === null || known.has(c)); const flat = [...text.slice(0, text.indexOf('class="arrows"')).matchAll(/<path [^>]*fill="(#\w+)"/g)].map((m) => m[1]); assert.equal(flat.join(), [...plan.U, ...plan.F, ...plan.R].join(), item.name); } }
    // complete groups: no case is wrong and none is there twice
    vm.runInContext('Object.assign(globalThis, { caseFaces, caseArrows, slotPair, CASE_CORNERS, CASE_EDGES, tileSpot, pieceSpot });', box);
    { const A = box.ALGORITHMS, C4 = ['UBL', 'UBR', 'UFR', 'UFL'], E4 = ['UB', 'UR', 'UF', 'UL'], home = { U: 'Y', D: 'W', F: 'G', B: 'B', L: 'O', R: 'R' }, flat = (g) => (Array.isArray(g) ? g : Object.values(g).flat()), list = (c) => all.filter((i) => i.cat === c), fine = (F, T, at) => T[at].every(([f, i]) => F[f][i] === home[f]);
        const pieces = { ...box.CASE_CORNERS, ...box.CASE_EDGES }, openTop = (F, more = []) => Object.keys(pieces).every((at) => at[0] === 'U' || more.includes(at) || fine(F, pieces, at));
        for (const c of ['F2L', 'WV', 'VLS']) for (const i of list(c)) for (const m of i.algs) assert.ok(openTop(box.caseFaces(m), ['DFR', 'FR']), `${i.name}: only the front right slot and the top may be open`);
        for (const c of ['OLL', 'PLL', 'COLL', 'ELL']) for (const i of list(c)) for (const m of i.algs) assert.ok(openTop(box.caseFaces(m)), `${i.name}: only the top may be open`);
        for (const i of list('CMLL')) for (const m of i.algs) assert.ok(openTop(box.caseFaces(m), ['DF', 'DB']), `${i.name}: only the top and the middle slice may be open`);
        for (const i of list('ELL')) { const F = box.caseFaces(i.moves); assert.ok(C4.every((at) => fine(F, pieces, at)), `${i.name}: all corners are right`); }
        for (const [c, n] of [['WV', 27], ['VLS', 14], ['F2L', 41], ['OLL', 57], ['PLL', 21], ['ELL', 29], ['COLL', 42], ['CMLL', 42]]) { assert.equal(list(c).length, n, c); const seen = new Set();
            for (const i of list(c)) { const only = c === 'OLL' ? 'Y' : /WV|VLS/.test(c) ? 'YWGR' : '', key = []; for (let u = 0; u < 4; u++) { for (let w = 0; w < (/F2L|WV|VLS/.test(c) ? 1 : 4); w++) { const m = ['', 'U', 'U2', "U'"], F = box.caseFaces(`${m[w]} ${i.moves} ${m[u]}`.trim()); if (/WV|VLS|F2L/.test(c)) { const slot = box.slotPair(box.caseFaces(`${m[u]} ${i.moves}`.trim())), G = box.caseFaces(`${m[u]} ${i.moves}`.trim()), mine = [...pieces[slot.corner], ...pieces[slot.edge]].map(([f, k]) => f + k); key.push([...'UFRBL'].map((f) => G[f].map((x, k) => (mine.includes(f + k) ? x : c !== 'F2L' && x === 'Y' ? 'Y' : '.')).join('')).join('')); continue; }
                    const look = c === 'COLL' || c === 'CMLL' ? C4 : [...C4, ...E4], show = look.flatMap((at) => pieces[at]).map(([f, k]) => (only && !only.includes(F[f][k]) ? '.' : F[f][k])).join(''); key.push(show); } }
                const id = key.sort()[0]; assert.ok(!seen.has(id), `${i.name} is there twice`); seen.add(id); } }
        // the pictures: every colour of the pair of the slot can be seen, also when it is at the back; the arrows end where the piece must go
        const paint = { '#FFFFFF': 'W', '#2ecc71': 'G', '#e67e22': 'R', '#e74c3c': 'O', '#FFE600': 'Y', '#3498db': 'B' };
        for (const i of [...list('F2L'), ...list('ZBLS'), ...list('WV'), ...list('VLS')]) { const F = box.caseFaces(i.moves), text = box.svg(i), plan = box.svg.plan, slot = box.slotPair(F), arrows = box.caseArrows(i, F).filter((a) => a.to); 
            for (const [f, k] of [...pieces[slot.corner], ...pieces[slot.edge]]) { if (f === 'D') continue; const c = f === 'L' ? plan.L[k] : f === 'B' ? plan.B[2 - k] : plan[f][k]; assert.equal(paint[c], F[f][k], `${i.name}: ${f}${k} must be clear`); }
            assert.equal(arrows.length, Number(!slot.cornerGood) + Number(!slot.edgeGood), i.name); for (const a of arrows) assert.ok(a.type === 'corner' ? a.at === slot.corner && a.to === 'DFR' : a.at === slot.edge && a.to === 'FR', i.name);
            const moves = [...text.matchAll(/<path d="M ([\d.]+),([\d.]+) Q [^"]+" fill="none" stroke="#(2563eb|a21caf)"/g)]; for (const m of moves) { const p = box.pieceSpot(pieces[m[3] === '2563eb' ? slot.corner : slot.edge]); assert.ok(Math.hypot(p.x - m[1], p.y - m[2]) < 0.2, `${i.name}: the arrow must start at the piece`); }
            for (const m of text.matchAll(/<polygon points="([\d.]+),([\d.]+) [^"]+" fill="#(2563eb|a21caf)"/g)) { const q = box.pieceSpot(pieces[m[3] === '2563eb' ? 'DFR' : 'FR']); assert.ok(Math.hypot(q.x - m[1], q.y - m[2]) < 7.5, `${i.name}: the arrow must end in the slot`); } }
        for (const i of all) { const F = box.caseFaces(i.moves), arrows = box.caseArrows(i, F); assert.ok(arrows.length && arrows.every((a) => a.svg && !/NaN|undefined/.test(a.svg)), `${i.name} needs arrows`); for (const a of arrows) { if (a.to && !a.type) { assert.equal(pieces[a.at].map(([f, k]) => F[f][k]).sort().join(''), pieces[a.to].map(([f]) => home[f]).sort().join(''), `${i.name}: ${a.at} goes to ${a.to}`); } if (a.side) assert.equal(F[a.side[0]][a.side[1]], 'Y', `${i.name}: the arrow starts at yellow`); } }
        assert.ok(flat(A.wv).length === 27 && box.caseArrows(list('PLL').find((i) => i.name === 'T Perm'), box.caseFaces(list('PLL').find((i) => i.name === 'T Perm').moves)).filter((a) => a.double).length === 2, 'The T perm has two double arrows'); }
    { // the arrow button
        const cls = new Set(), store = {}, button = { setAttribute(k, v) { this[k] = v; } }, kit = vm.createContext({ document: { body: { classList: { toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) } }, getElementById: (id) => (id === 'arrow-toggle' ? button : null) }, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } } }), code = cut(algs, '        function setArrows(on) {', '        // Initialize lists');
        vm.runInContext(code, kit); assert.ok(!cls.has('no-arrows')); kit.setArrows(false); assert.ok(cls.has('no-arrows') && button['aria-pressed'] === 'false' && /OFF/.test(button.textContent)); cls.clear(); vm.runInContext(code, kit); assert.ok(cls.has('no-arrows'), 'The page remembers it'); kit.setArrows(true); assert.ok(!cls.has('no-arrows') && /ON/.test(button.textContent)); assert.ok(algs.includes('.no-arrows .case-pic .arrows') && algs.includes('id="arrow-toggle"')); }
    // the buttons
    video.load({ moves: "R U R' U'", N: 3 }); video.start(); let guard = 0; while (waits.length && guard++ < 50) { const [fn] = waits.shift(); fn(); for (let q = 0; q < 60 && frames.length; q++) frames.shift()(clock += 16); }
    assert.equal(video.state().step, 4); assert.ok(!video.state().playing); assert.equal(JSON.stringify(video.view.state().shown), JSON.stringify(video.state().faces), 'The cube must show the last move');
    video.go(3); video.go(0); for (let q = 0; q < 60 && frames.length; q++) frames.shift()(clock += 16); assert.ok(solvedSides(video.view.state().shown)); assert.ok(video.key({ key: 'ArrowRight', preventDefault() {} })); assert.equal(video.state().step, 1); video.start(); video.pause(); assert.equal(waits.length, 0, 'Pause must stop the video');
    pass(`Cube videos: ${played} algorithms play to the end, all 493 ZBLL and all 302 ZBLS cases are there and proven, pictures and videos agree, play, pause, back and jump work`);
} catch (err) {
    fail('Cube video player check', err);
}

// 4q. Cube solving machine: every puzzle is solved for real, wrong inputs are explained, and the camera reads all sides
try {
    const page = fs.readFileSync(path.join(ROOT, 'cube-solving-machine.html'), 'utf8'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), box = vm.createContext({ console, setTimeout, performance });
    box.self = box; box.postMessage = (m) => box.out.push(m); box.out = []; box.location = { search: '?v=2' }; box.importScripts = (f) => vm.runInContext(read(f.split('?')[0]), box); vm.runInContext(read('cube-solver-worker.js'), box); // like in the real worker: no window
    const cut = (t, a, b) => { const i = t.indexOf(a); assert.ok(i >= 0, a); return t.slice(i, t.indexOf(b, i)); };
    const S = box.CubeSolver; box.window = undefined; vm.runInContext(read('cube-scan-colours.js'), box); const C = box.CubeScanColours;
    let seed = 41; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >> 8) % n; };
    const cube = { U: 'white', D: 'yellow', F: 'green', B: 'blue', L: 'orange', R: 'red' }, mega = { U: 'white', F: 'red', FR: 'yellow', BR: 'darkblue', BL: 'darkgreen', FL: 'purple', D: 'silver', DF: 'cream', DR: 'pink', DBR: 'cyan', DBL: 'orange', DL: 'lime' }, pyra = { U: 'yellow', L: 'green', R: 'red', B: 'blue' };
    const solved = (k) => { const m = k === 'megaminx' ? mega : k === 'pyraminx' ? pyra : cube, n = k === 'megaminx' ? 11 : k === 'pyraminx' ? 9 : k === 'skewb' ? 5 : k * k; return Object.fromEntries(Object.keys(m).map((f) => [f, Array(n).fill(m[f])])); };
    const turnsOf = (k) => (k === 'skewb' ? ['R', 'U', 'L', 'B'] : k === 'pyraminx' ? [...'ULRBulrb'] : k === 'megaminx' ? Object.keys(mega) : Object.keys(cube).flatMap((f) => ['', '2', '3'].slice(0, Math.max(1, k >> 1)).map((d) => d + f))).flatMap((f) => [f, f + "'"]);
    const mix = (k, n) => { const f = solved(k), m = turnsOf(k); for (let i = 0; i < n; i++) S.applyMoveToFaces(f, k, m[rnd(m.length)]); return f; }, same = (a, b) => Object.keys(b).every((f) => Array.from(a[f]).join() === b[f].join());
    // each turn is a real turn: after its full circle everything is back, and forward and back cancel
    for (const [k, circle] of [[2, 4], [3, 4], [5, 4], [7, 4], ['skewb', 3], ['pyraminx', 3], ['megaminx', 5]]) for (const m of turnsOf(k)) { const start = mix(k, 25), f = S.cloneFaces(start); S.applyMoveToFaces(f, k, m); assert.ok(!same(f, start), `${k} ${m} does nothing`); S.applyMoveToFaces(f, k, m.endsWith("'") ? m.slice(0, -1) : m + "'"); assert.ok(same(f, start), `${k} ${m}`); for (let i = 0; i < circle; i++) S.applyMoveToFaces(f, k, m); assert.ok(same(f, start), `${k} ${m} circle`); }
    { const f = mix(5, 30), g = S.cloneFaces(f); S.applyMoveToFaces(f, 5, 'Rw'); S.applyMoveToFaces(g, 5, 'R'); S.applyMoveToFaces(g, 5, '2R'); assert.ok(same(f, g), 'Rw must be R and 2R together'); assert.ok(!same(S.cloneFaces(f), solved(5))); }
    // the corners and middles of a real Skewb: a half turn of the puzzle moves one middle ring and four corners. (The old tables moved the wrong stickers)
    { const f = solved('skewb'); S.applyMoveToFaces(f, 'skewb', 'R'); assert.equal(Object.keys(f).filter((s) => f[s][0] !== cube[s]).sort().join(''), 'FRU'); assert.equal(Object.values(f).flat().length - Object.keys(f).reduce((n, s) => n + f[s].filter((c) => c === cube[s]).length, 0), 15); }
    // random puzzles, solved in the worker, and every answer played on the puzzle
    for (const [k, times] of [[2, 12], [3, 8], [4, 2], [5, 1], ['skewb', 6], ['pyraminx', 8], ['megaminx', 3]]) for (let i = 0; i < times; i++) {
        const f = mix(k, k === 'megaminx' ? 70 : 40), g = S.cloneFaces(f); box.onmessage({ data: { id: i, job: 'solve', size: k, faces: S.cloneFaces(f) } }); const r = box.out.pop().result; assert.ok(r && r.success, `${k} must be solved: ${r && r.reason}`);
        for (const m of r.moves.split(' ').filter(Boolean)) S.applyMoveToFaces(g, k, m); assert.ok(S.checkFacesSolved(k, g), `${k}: the moves must solve it`); assert.equal(r.steps.length, r.moveCount); if (r.steps.length) { assert.ok(same(r.steps[0].facesBefore, f)); assert.ok(r.steps.every((s) => s.explanation && !/undefined|Turn layer/.test(s.explanation))); }
        if (k === 3) assert.ok(r.moveCount <= 24); if (k === 'skewb' || k === 2) assert.ok(r.moveCount <= 12);
    }
    // impossible puzzles get the reason, quickly
    const swap = (f, a, b) => { const t = f[a[0]][a[1]]; f[a[0]][a[1]] = f[b[0]][b[1]]; f[b[0]][b[1]] = t; return f; }, twist = (f, a, b, c) => { const t = f[a[0]][a[1]]; f[a[0]][a[1]] = f[b[0]][b[1]]; f[b[0]][b[1]] = f[c[0]][c[1]]; f[c[0]][c[1]] = t; return f; };
    const says = (k, f, text) => { const r = S.solveCube(k, f); assert.ok(!r.success, text); assert.match(r.reason, text); return r; };
    says(3, swap(solved(3), ['U', 7], ['F', 1]), /edge is flipped/); says(3, swap(solved(3), ['F', 1], ['R', 1]), /Two pieces are swapped/); says(3, twist(solved(3), ['U', 8], ['R', 0], ['F', 2]), /corner is twisted/); says(2, twist(solved(2), ['U', 3], ['R', 0], ['F', 1]), /corner is twisted/);
    { const f = solved(3); f.U[0] = 'red'; says(3, f, /1 red too many, 1 white too few/); const g = solved(4); g.B[5] = 'grey'; assert.equal(JSON.stringify(says(4, g, /grey/).spots), '[["B",5]]'); const h = says(3, swap(solved(3), ['F', 0], ['D', 8]), /Look at this/); assert.ok(h.spots.length); }
    says('pyraminx', swap(solved('pyraminx'), ['U', 0], ['L', 0]), /tip/); says('skewb', swap(solved('skewb'), ['F', 1], ['R', 2]), /corner/); says('megaminx', swap(solved('megaminx'), ['U', 1], ['F', 3]), /edge/);
    // sides that were filled in turned are found
    for (const N of [2, 3, 4]) for (let i = 0; i < 4; i++) { const f = mix(N, 30), t = { ...S.cloneFaces(f), U: S.turnFace(f.U, N, rnd(4)), D: S.turnFace(f.D, N, rnd(4)) }, r = S.fitScan(N, t); assert.ok(r, `${N}: must fit`); if (r.ways === 1) assert.ok(same(r.faces, f)); }

    // the camera: warm light, shadow, noise. All sides one after the other, taken by itself when the cube is still
    const els = {}, el = (id) => (els[id] ??= { id, style: {}, dataset: {}, className: '', innerHTML: '', textContent: '', children: [], classList: { add() {}, remove() {}, toggle() {} }, firstElementChild: { textContent: '' }, setAttribute() {}, replaceChildren() { this.children = []; }, appendChild(x) { this.children.push(x); }, querySelectorAll: () => [] });
    const scan = vm.createContext({ console, Math, performance, CubeSolver: S, CubeScanColours: C, document: { getElementById: el, createElement: () => el('new' + Math.random()), body: { style: {} } }, window: { addEventListener() {} }, navigator: {}, cancelAnimationFrame() {}, requestAnimationFrame() {} });
    vm.runInContext(cut(page, '        const PALETTE_COLORS = {', '        };\n') + '};' + "let solverSize = 3, solverFaces = {}, scannerCurrentFace = 'U', scannerVideoStream = null, scannerUsingBackCamera = true, scannerDetectedColors = [], scannerCorrectionColor = 'white', scannerFacesDone = {}, isScannerRotating = false, scannerRotX, scannerRotY; const nothing = () => {}; var renderSolver3DCube = nothing, renderSolverNet = nothing, updateColorBadgesAndBanner = nothing, renderScanner3DGuideCube = nothing, renderScannerReticleGrid = nothing, renderScannerPaletteStrip = nothing, setupScanner3DOrbitListeners = nothing, renderScannerReviewGrid = nothing, playSound = nothing, updateScanner3DGuideRotation = nothing, calculateCubeSolution = nothing;" + read('cube-scanner.js') + '; globalThis.test = { size: (n) => { solverSize = n; solverFaces = {}; }, open: openCameraScannerModal, look: (raw, ms) => lookAtScannerSide(raw, guessSide(raw), ms), state: () => ({ faces: solverFaces, side: scannerCurrentFace, done: scannerFacesDone, end: scannerFinished }), box: scannerFrameBox, list: getFaceListForScanner, snap: captureAndAnalyzeFrame };', scan);
    const photo = (f, side, N) => { const dim = 0.75 + rnd(100) / 250; return f[side].map((c, i) => C.LOOK[c].map((v, k) => Math.max(0, Math.min(255, v * dim * [1.08, 1, 0.9][k] * (1 + 0.1 * ((i % N) / N - 0.5)) + rnd(9) - 4)))); };
    for (const N of [3, 2, 4, 5]) {
        const f = mix(N, 30), T = scan.test; T.size(N); T.open(); T.snap(); assert.ok(!Object.values(T.state().done).some(Boolean), 'Without a camera picture no side may be invented');
        const order = Array.from(T.list(), (s) => s.key); assert.equal(order.join(''), 'FRBLUD'); if (N === 3) { assert.match(els['scanner-now'].innerHTML, /Side 1 of 6[\s\S]*GREEN side/); assert.match(els['scanner-next'].innerHTML, /RED side/); assert.equal(els['scan-edge-top'].firstElementChild.textContent, 'WHITE'); }
        if (N === 3) { const wrong = photo(f, 'L', 3); for (let q = 0; q < 20; q++) T.look(wrong, 110); assert.ok(!T.state().done.F, 'The orange side is not the green side'); assert.match(els['scanner-hud-status-text'].textContent, /I see ORANGE/); }
        for (const side of order) { assert.equal(T.state().side, side); const raw = photo(f, side, N); let q = 0; while (!T.state().done[side] && q++ < 60) T.look(raw.map((v) => v.map((x) => x + rnd(5) - 2)), 110); assert.ok(q > 7 && q < 30, `${N} ${side}: taken after ${q} looks`); }
        assert.ok(T.state().end && T.state().end.good, `${N}: the six sides must fit`); assert.ok(same(T.state().faces, f), `${N}: the camera must read the right colours`);
    }
    { const b = scan.test.box({ left: 0, top: 0, width: 600, height: 340 }, { left: 187, top: 57, width: 226, height: 226 }, 640, 480); assert.ok(Math.abs(b.x + b.w / 2 - 320) < 1 && Math.abs(b.y + b.h / 2 - 240) < 1 && Math.abs(b.w - 226 / (600 / 640)) < 0.01, 'The measured part must be the drawn frame'); }
    for (const size of ['pyraminx', 'megaminx', 'skewb']) { scan.test.size(size); for (const s of scan.test.list()) { assert.ok(s.name && s.hold && !/undefined/.test(JSON.stringify(s))); } }
    // the page: all parts are there and no old part is left
    for (const id of new Set([...read('cube-scanner.js').matchAll(/scanEl\('([\w-]+)'\)/g)].map((m) => m[1]))) assert.ok(page.includes(`id="${id}"`), `The page needs #${id}`);
    for (const f of ['cube-solver-engine.js', 'cube-scan-colours.js', 'cube-scanner.js']) assert.ok(page.includes(`src="${f}?v=`), f); for (const m of page.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1]);
    for (const m of page.matchAll(/on(?:click|change)="(?:if\([^)]*\) )?([a-zA-Z]+)\(/g)) assert.ok(new RegExp(`function ${m[1]}\\(`).test(page + read('cube-scanner.js') + read('theme.js')) || m[1] === 'if', `Button without a function: ${m[1]}`);
    pass('Cube solving machine: 2x2 to 5x5, Skewb, Pyraminx and Megaminx are solved and proven, wrong inputs get a reason, the camera reads all sides by itself');
} catch (err) {
    fail('Cube solving machine check', err);
}

try { // Stay in the Circle: 47 challenges, 8 maps, every one works and can be survived
    const src = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-a.js'), 'utf8'), { sandbox: sb } = makeBaseSandbox('circle'); let raf = null; sb.requestAnimationFrame = (f) => { raf = f; return 1; }; sb.cancelAnimationFrame = () => { raf = null; }; vm.runInContext(src, sb, { filename: 'arcade-extra-games-a.js' });
    const G = sb.CircleGame, S = G.state; assert.equal(G.LIST.length, 47, '47 challenges'); assert.equal(G.MAPS.length, 8); assert.equal(new Set(G.LIST.map((k) => G.CH[k].name)).size, 47, 'All challenges have their own name'); for (const k of G.LIST) assert.ok(G.CH[k].hint.length > 8 && G.CH[k].icon && G.CH[k].t >= 6);
    const fine = (a) => [a.x, a.y, a.z, a.vx, a.vy, a.vz, a.outSec].every(Number.isFinite);
    for (const type of (process.env.CIRCLE ? process.env.CIRCLE.split(',') : G.LIST)) { // a careful cubie must live through each one, in 3 of 5 tries or more
        let alive = 0; for (let n = 0; n < 5; n++) { sb.startCircleGame(); G.auto(true); G.setMap(n % 8); S().player.skill = 0.9; G.play(type); assert.equal(S().ev.type, type); let k = 0; while (S().active && S().ev.type === type && k++ < 400) { G.tick(1 / 30); if (n === 0 && k % 90 === 40) { G.show(); assert.ok(S().rivals.concat(S().player).every(fine), `${type}: numbers`); } } if (S().active) alive++; assert.ok(k < 400, `${type} must end`); } assert.ok(alive >= 3, `${G.CH[type].name} must be possible (${alive} of 5)`);
    }
    // outside the circle your hearts go down, inside they come back, and then you are out
    sb.startCircleGame(); G.auto(false); G.play('COINS'); let s = S(); s.powers.length = 0; for (const r of s.rivals) { r.x = 500; r.y = 480; } s.player.x = 500; s.player.y = 60; G.tick(0.05); assert.ok(s.player.outSec > 0); s.player.x = 500; s.player.y = 560; const was = s.player.outSec; for (let i = 0; i < 20; i++) G.tick(0.05); assert.ok(s.player.outSec < was || s.player.outSec === 0); for (let i = 0; i < 60 && S().active; i++) { s.player.x = 500; s.player.y = 60; G.tick(0.05); } assert.equal(S().active, false, 'Two seconds outside: you are out'); assert.ok(S().place > 1);
    // pushing works, jumping works, and you win when everybody else is out
    sb.startCircleGame(); G.play('COINS'); s = S(); const r0 = s.rivals[0]; for (const r of s.rivals) { r.x = 640; r.y = 640; } r0.x = s.player.x + 24; r0.y = s.player.y; Object.assign(s.player, { fx: 1, fy: 0, pushCd: 0 }); r0.vx = 0; G.push(); assert.ok(r0.vx > 5, 'PUSH pushes'); G.jump(); G.tick(0.03); assert.ok(s.player.z > 0, 'JUMP jumps');
    for (const r of s.rivals) r.alive = false; s.player.x = s.circle.x; s.player.y = s.circle.y; const before = S().score; G.tick(0.03); assert.equal(S().ev.type, 'WIN'); assert.ok(S().score >= before + 150); for (let i = 0; i < 120; i++) { s.player.outSec = 0; G.tick(0.05); if (S().ev.type === 'CALM') break; } assert.equal(S().round, 2); assert.equal(S().rivals.filter((r) => r.alive).length, 11);
    // all 47 come before one comes again, and the state for friends online is small plain data
    sb.startCircleGame(); const seen = new Set(); for (let i = 0; i < 47; i++) { for (const a of S().rivals.concat(S().player)) { a.outSec = 0; a.shield = 9; } seen.add(G.play().type); } assert.equal(seen.size, 47, 'No challenge comes two times');
    pass('Stay in the Circle: 47 different challenges on 8 maps, each one can be survived; hearts, push, jump, winning and the next round work');
} catch (err) {
    fail('Stay in the Circle', err);
}

try { // 📚 the story books of CubeCraft are comics, and you turn a page with a swipe
    let clock = 0; const store = new Map(), all = [];
    class El { constructor(tag) { this.tagName = tag; this.kids = []; this.on = {}; this.style = { setProperty() {} }; this.clientWidth = 600; this.scrollTop = 0; this.cls = new Set(); this.classList = { add: (c) => this.cls.add(c) }; this.attr = {}; all.push(this); }
        set className(v) { this.cls = new Set(v.split(' ')); } get className() { return [...this.cls].join(' '); } append(...k) { this.kids.push(...k); } replaceChildren(...k) { this.kids = k; } setAttribute(k, v) { this.attr[k] = v; } addEventListener(t, f) { (this.on[t] ??= []).push(f); } fire(t, ev = {}) { for (const f of this.on[t] || []) f({ target: this, preventDefault() {}, stopPropagation() {}, type: t, ...ev }); }
        showModal() { this.open = true; } close() { this.open = false; this.fire('close'); } setPointerCapture() {} getBoundingClientRect() { return { left: 0, width: 600 }; } closest(s) { return s === 'button' ? (this.tagName === 'button' ? this : null) : null; } find(c) { if (this.cls.has(c)) return this; for (const k of this.kids) { const f = k instanceof El && k.find(c); if (f) return f; } return null; } get words() { return (this.textContent || '') + this.kids.map((k) => (k instanceof El ? k.words : '')).join(' '); } }
    const win = { document: { createElement: (t) => new El(t), head: new El('head'), body: new El('body'), activeElement: null }, localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, performance: { now: () => (clock += 40) }, requestAnimationFrame: (f) => f(), fetch: async (u) => ({ ok: true, text: async () => fs.readFileSync(path.join(ROOT, u.split('?')[0]), 'utf8') }) }; win.window = win;
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'cubecraft-books.js'), 'utf8'), win); const B = win.CubeCraftBooks, st = () => B._state(); assert.equal(B.BOOKS.length, 9); const SHORT = new Set(['puff', 'bees', 'mud', 'stump', 'space']), SAME = new Set(); let panels = 0, bubbles = 0;
    let notes = 0; const prints = new Set(), CRY = await import('node:crypto');
    for (const b of B.BOOKS) {
        const raw = fs.readFileSync(path.join(ROOT, 'media/books', `${b.id}.txt`), 'utf8'), list = B._parse(raw), used = new Set(); assert.ok(list.length >= 100 && list.length <= 145, `${b.id}: ${list.length} pages`); assert.equal(list[0].kind, 'cover'); assert.equal(list[list.length - 1].kind, 'end'); assert.ok(list.filter((p) => p.kind === 'chapter').length >= (SHORT.has(b.id) ? 5 : 8)); assert.ok(!list.some((p) => p.kind === 'text' || p.kind === 'picture'), 'Every page is a comic page');
        for (const p of list) if (p.kind === 'comic') { assert.ok(p.panels.length <= 2); for (const q of p.panels) {
            panels++; const file = fs.readFileSync(path.join(ROOT, 'media/books', `${b.id}-${q.pic}.webp`)); assert.ok(file.length > 3000 && file.length < 110000, `${q.pic}: ${file.length}`); if (!SAME.has(b.id)) { assert.ok(!used.has(q.pic), `${b.id}-${q.pic} is there twice`); used.add(q.pic); const print = CRY.createHash('md5').update(file).digest('hex'); assert.ok(!prints.has(print), `${b.id}-${q.pic} is a copy`); prints.add(print); }
            assert.ok(q.words.length && q.words.length < 4 && q.words.every((w) => w.text && w.text.length < 120 && !/[|~^%]/.test(w.text)), q.pic); for (const w of q.words) { if (w.who !== undefined) { bubbles++; assert.ok(w.who < q.heads.length, `${q.pic}: who is person ${w.who}?`); } if (w.t === 'box') { notes++; assert.ok(w.text.length < 18, `The narrator talks too much: ${w.text}`); } }
        } } assert.ok(fs.existsSync(path.join(ROOT, 'media/books', `${b.id}-${b.cover}.webp`)));
    }
    assert.ok(panels >= 820 && bubbles >= 1400 && notes <= 40, `${panels} panels, ${bubbles} bubbles, ${notes} notes`);
    // the bubbles: inside the picture, next to the speaker, never on a face or on another bubble; thoughts are clouds
    { const heads = [[150, 230], [420, 260]], items = [{ w: 210, h: 62, head: heads[0], off: true }, { w: 190, h: 62, head: heads[1], off: true }, { w: 150, h: 44, head: null }], g = B._place(560, 420, items, heads); assert.equal(g.bad, 0); g.spots.forEach((s, i) => { assert.ok(s.x >= 0 && s.y >= 0 && s.x + s.w <= 560 && s.y + s.h <= 420); if (s.head) { const far = Math.hypot(Math.max(s.x - s.head[0], 0, s.head[0] - s.x - s.w), Math.max(s.y - s.head[1], 0, s.head[1] - s.y - s.h)); assert.ok(far > 20 && far < 130, `Bubble ${i} is ${far} away from its speaker`); } });
        const t = B._tail({ x: 10, y: 10, w: 100, h: 40, head: [60, 200] }, 560); assert.ok(t[1][1] > 120 && t[1][1] < 190 && Math.abs(t[1][0] - 60) < 9, 'The tail points at the mouth'); assert.ok(B._tail({ x: 440, y: 90, w: 100, h: 40, head: null }, 560)[1][0] > 560, 'Somebody outside'); const c = B._cloud({ x: 50, y: 50, w: 200, h: 80 }); assert.ok(c.length >= 8 && c.every(([x, y, r]) => x > 40 && x < 260 && y > 40 && y < 140 && r > 8), 'A cloud'); }
    { const w = B._parse('= A | B\n> a~1 | Hi | 1! STOP | *BOOM*\n> b | 0? hm\n\n> c | x\n%a~1 - 0.5,0.4\n@p\nHe said "boo" to me. "Go!" he said.\nTHE END'); assert.equal(w.filter((p) => p.kind === 'comic').length, 2); const q = w[1].panels[0]; assert.equal(q.pic, 'a_1'); assert.equal(q.words.map((x) => x.t).join(), 'box,shout,bang'); assert.equal(q.heads[1][1], 0.4); assert.equal(B._parse('> a | -! BOO | 0: 1 | 0: 2 | 0: 3\n').filter((p) => p.kind === 'comic')[0].panels.length, 2, 'Many words: two pictures'); assert.equal(B._parse('> a | -! BOO')[0].panels[0].words[0].who, -1); assert.equal(w.find((p) => p.kind === 'text').words.map((x) => x.t).join(), 'box,say,box'); }
    B.open(); const dlg = win.document.body.kids[0]; assert.ok(B.isOpen() && dlg.words.includes('Grunk the Mighty') && dlg.words.includes('Start to read')); await B._read('grunk'); const n = st().count; assert.equal(st().at, 0); assert.equal(B._turn(-1), false, 'Nothing before the first page');
    // swipe left = next, swipe right = back, a short pull = the page falls back
    const stage = () => dlg.find('cb-stage'), swipe = (from, to, slow) => { stage().fire('pointerdown', { pointerId: 1, clientX: from, clientY: 200 }); for (let k = 1; k <= 4; k++) stage().fire('pointermove', { pointerId: 1, clientX: from + (to - from) * k / 4, clientY: 203 }); if (slow) clock += 900; stage().fire('pointerup', { pointerId: 1, clientX: to, clientY: 203 }); };
    swipe(500, 120, true); assert.equal(st().at, 1); swipe(500, 440, false); assert.equal(st().at, 2, 'A quick flick'); swipe(500, 430, true); assert.equal(st().at, 2, 'It falls back'); swipe(100, 520, true); assert.equal(st().at, 1); stage().fire('pointerdown', { pointerId: 2, clientX: 560, clientY: 9 }); stage().fire('pointerup', { pointerId: 2, clientX: 560, clientY: 9 }); assert.equal(st().at, 2, 'A tap at the side'); dlg.fire('keydown', { key: 'ArrowRight' }); assert.equal(st().at, 3); dlg.fire('keydown', { key: 'ArrowLeft' }); assert.equal(st().at, 2);
    while (st().at < n - 1) { const was = st().at; assert.equal(B._turn(1), true); assert.equal(st().at, was + 1); assert.equal(st().busy, false); } assert.ok(dlg.words.includes('The End')); assert.equal(B._turn(1), false); B._turn(-1);
    // the place is saved; Escape goes back to the shelf first
    dlg.fire('cancel'); assert.ok(B.isOpen() && dlg.words.includes(`Go on at page ${n - 1}`)); await B._read('grunk'); assert.equal(st().at, n - 2); B.close(); assert.equal(B.isOpen(), false); store.set('cube_craft_books', '{"fizz":99999}'); B.open(); await B._read('fizz'); assert.equal(st().at, st().count - 1); win.fetch = async () => ({ ok: false }); await B._read('elo'); assert.ok(dlg.words.includes('Check the internet')); B.close();
    // in the game: the button, the bookshelf, and the world waits
    const page = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'), k = fs.readFileSync(path.join(ROOT, 'arcade-extra-games-k.js'), 'utf8'); assert.ok(page.includes('onclick="CubeCraftBooks.open()"') && /<script src="cubecraft-books\.js\?v=\d+">/.test(page)); assert.ok(k.includes('hit.hit.id === 127 && global.CubeCraftBooks')); assert.ok(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes("'./cubecraft-books.js'"));
    const { run, sandbox, CC } = bootCraft(); CC.makeWorld('Read', 'survival', 'peaceful'); run("mode = 'survival'; paused = false; active = true"); let opened = 0; sandbox.CubeCraftBooks = { open: () => { opened++; return true; }, isOpen: () => opened > 0 }; run('keys.KeyW = true; openStoryBooks()'); assert.equal(opened, 1); assert.equal(run('keys.KeyW'), false); const z = run('player.x + player.z + player.y'); run('keys.KeyW = true; for (let i = 0; i < 20; i++) update(0.05)'); assert.equal(run('player.x + player.z + player.y'), z, 'The world waits while you read'); run('keys.KeyW = false');
    pass(`CubeCraft books: nine stories as comics with ${bubbles} word bubbles and ${panels} panels; bubbles stand next to the speaker, thoughts are clouds; swipe, buttons and keys turn the pages, and your place is saved`);
} catch (err) {
    fail('CubeCraft books', err);
}

try { // 🪓 Timber Chop race: a host and two guests chop the same tree for 30 seconds; the most wood wins, a branch makes you dizzy
    const phones = [], roster = ['Ana', 'Ben', 'Coco'].map((name, slot) => ({ slot, name })), coins = [0, 0, 0], tick = { t: 1000 };
    for (let i = 0; i < 3; i++) {
        const { sandbox: sb, getEl } = makeBaseSandbox('karate'), cv = getEl('canvas-karate'); cv.width = 720; cv.height = 480; let raf = null, ad = null, again = 0;
        sb.performance = { now: () => tick.t }; sb.requestAnimationFrame = (f) => { raf = f; return 1; }; sb.cancelAnimationFrame = () => { raf = null; }; sb.addArcadeCoins = (n) => { coins[i] += n; return n; };
        sb.CubeJoin = { registerOnline2P: (id, x) => { if (id === 'karate') ad = x; }, pushNow() {}, rematch: () => { again++; } }; const box = vm.createContext(sb);
        for (const f of ['arcade-extra-games-a.js', 'arcade-extra-games-f.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { filename: f });
        const G = sb.ExtraArcadeGames.registry.karate; phones.push({ ad, G, S: () => G._test.state(), frame: () => { const f = raf; raf = null; if (f) f(tick.t); }, again: () => again });
    }
    const [host, ben, coco] = phones; assert.ok(host.ad.allowMultiCount && !host.ad.allowLocal2P);
    const begin = (id) => phones.forEach((p, slot) => p.ad.onStartMatch({ role: slot ? 'guest' : 'host', mySlot: slot, matchId: id, roster })), sync = (gone) => { phones.slice(1).forEach((p, i) => { if (p !== gone) host.ad.applyGuestInput(JSON.parse(JSON.stringify(p.ad.packGuestInput())), i + 1); }); const s = JSON.parse(JSON.stringify(host.ad.packHostState())); phones.slice(1).forEach((p) => p !== gone && p.ad.applyHostState(s)); };
    const run = (seconds, every, gone) => { for (let k = 0; k < seconds * 20; k++) { tick.t += 50; phones.forEach((p, i) => { if (p === gone) return; if (every[i] && k % every[i] === 0) p.G._test.chop(-(p.S().logs[0] || p.S().logs[1] || 1)); p.frame(); }); if (k % 5 === 0) sync(gone); } sync(gone); };
    begin('m1'); assert.equal(host.S().logs.join(), ben.S().logs.join(), 'Everybody gets the same tree'); assert.equal(host.S().logs.join(), coco.S().logs.join()); run(3.8, [2, 2, 2]); assert.equal(host.S().score, 0, 'Nobody can start too early'); host.G.togglePause(); assert.equal(host.G.isPaused(), false, 'A race cannot be paused');
    run(15, [8, 4, 16]); assert.ok(ben.S().score > host.S().score && host.S().score > coco.S().score && coco.S().score > 5, phones.map((p) => p.S().score).join()); assert.equal(coco.S().race.list.map((x) => x.n > 0).join(), 'true,true,true', 'Everybody sees the wood of the others');
    { const l = ben.S().logs, to = l.find((b) => b) || 1; for (let k = 0; k < 12 && !ben.S().dizzy; k++) ben.G._test.chop(to); } const was = ben.S().score; assert.equal(ben.S().dizzy, 3, 'A branch on the head: dizzy for 3 seconds'); for (let q = 0; q < 28; q++) { run(0.1, [0, 0, 0]); ben.G._test.chop(1); ben.G._test.chop(-1); } assert.equal(ben.S().score, was, 'Dizzy: you cannot do anything'); assert.equal(host.S().race.list[1].dead, true, 'Your friends see it'); run(0.3, [0, 0, 0]); assert.equal(ben.S().dizzy, 0); ben.G._test.chop(-(ben.S().logs[0] || ben.S().logs[1] || 1)); assert.equal(ben.S().score, was + 1, 'After 3 seconds you go on'); run(0.3, [0, 0, 0]); assert.equal(host.S().race.list[1].dead, false); assert.equal(host.S().race.over, false);
    run(12.3, [8, 0, 16]); const end = host.S().score; run(1, [1, 0, 1]); assert.ok(host.S().race.over && host.S().score <= end, 'After 30 seconds nobody can chop'); { const n = phones.map((p) => p.S().score), top = n.indexOf(Math.max(...n)); for (const p of phones) assert.equal(p.S().race.win.join(), String(top), 'The most wood wins, a bonk does not end your race'); assert.ok(was > 0 && coins.every((c, i) => c === (i === top ? 25 : 0)), coins.join()); }
    host.G.start(); assert.equal(host.again(), 0, 'No new race by accident'); run(2, [0, 0, 0]); host.G.start(); assert.equal(host.again(), 1);
    begin('m2'); run(4.1, [0, 0, 0]); run(32, [0, 0, 0]); assert.ok(phones.every((p) => p.S().race.over && !p.S().race.win.length), 'No wood at all: the tree wins');
    begin('m3'); run(4.05, [0, 0, 0]); run(30.5, [8, 8, 0]); assert.equal(ben.S().race.win.join(), '0,1', 'The same wood is a tie');
    begin('m4'); run(4.05, [0, 0, 0]); run(10, [8, 4, 8]); run(29, [8, 4, 8], ben); assert.equal(host.S().race.win.join(), '0,2', 'A friend who left does not stop the race');
    for (const p of phones) p.ad.onStopMatch(); host.ad.onSolo(); assert.ok(host.S().active && !host.S().race); for (let k = 0; k < 60 && !host.S().dizzy; k++) host.G._test.chop(1); assert.ok(host.S().active && host.S().dizzy === 3, 'Alone a branch makes you dizzy too, the game goes on'); host.G.togglePause(); assert.equal(host.G.isPaused(), true); host.G.togglePause(); for (let k = 0; k < 200; k++) { tick.t += 50; host.frame(); } assert.equal(host.S().active, false, 'Alone the fury bar still runs out');
    pass('Timber Chop race with Host / Join: 2 to 4 friends, the same tree, 30 seconds; the most wood wins; a branch on the head: dizzy for 3 seconds, alone too');
} catch (err) {
    fail('Timber Chop race', err);
}

try { // 🤳 Face Scan with the face network: the owner gets in, a stranger does not, and the old accounts work too
    const pics = { a: 0, a2: 0.24, b: 1.4, c: 2.9, a3: 0.3 }, vec = (k) => Array.from({ length: 128 }, (_, i) => 0.1 * Math.sin(i * 1.7 + (k > 1 ? k * i : 0)) + (k < 1 && k > 0 ? k / Math.sqrt(128) * (i % 2 ? 1 : -1) : 0)); let faces = 1, big = 200, broken = false, loads = 0;
    const boot = (net = true) => {
        const { sandbox: sb } = makeBaseSandbox(null); const canvas = () => { const c = { width: 1, height: 1, toDataURL: () => 'data:image/jpeg;base64,AAAA', getContext: () => ({ save() {}, restore() {}, translate() {}, scale() {}, fillRect() {}, putImageData() {}, drawImage(s) { c.who = s.who; }, getImageData: (x, y, w, h) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < d.length; i++) d[i] = i % 4 === 3 ? 255 : 90 + ((i >> 2) * 37 % 97); return { data: d }; } }) }; return c; };
        const create = sb.document.createElement; sb.document.createElement = (t) => t === 'canvas' ? canvas() : create.call(sb.document, t); sb.setTimeout = (f) => { queueMicrotask(f); return 1; };
        sb.Image = class { set src(v) { this.who = /BBBB/.test(v) ? 'a' : 'none'; this.width = this.height = this.naturalWidth = this.naturalHeight = 128; queueMicrotask(() => this.onload()); } };
        const one = { loadFromUri: async (u) => { loads++; assert.ok(fs.existsSync(path.join(ROOT, u, 'face-api.js'))); if (broken) throw new Error('offline'); } };
        if (net) sb.faceapi = { tf: { setBackend: async (b) => b === 'cpu', ready: async () => {} }, nets: { tinyFaceDetector: one, faceLandmark68TinyNet: one, faceRecognitionNet: one }, TinyFaceDetectorOptions: class {}, detectAllFaces: (c) => ({ withFaceLandmarks: () => ({ withFaceDescriptors: async () => pics[c.who] === undefined ? [] : Array.from({ length: faces }, () => ({ detection: { score: 0.9, box: { width: big, height: big } }, descriptor: vec(pics[c.who]) })) }) }) };
        const box = vm.createContext(sb); for (const f of net ? ['arcade-face-net.js', 'arcade-accounts.js'] : ['arcade-accounts.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { filename: f }); return sb;
    };
    const sb = boot(), CA = sb.CubeAccounts, cam = (who) => ({ who, videoWidth: 480, videoHeight: 480 }), hints = []; const saved = await CA.enrollVideoFaceAsync(cam('a'), true, null, (d, n) => hints.push(d + '/' + n)); assert.ok(saved.ok, saved.error); assert.equal(hints.join(), '1/5,2/5,3/5,4/5,5/5');
    const sig = JSON.parse(CA.sanitizeFaceSignature(saved.signature)); assert.equal(sig.net.length, 128, 'The 128 numbers are saved with the account'); assert.equal(sig.v, 4); assert.ok(saved.signature.length < 4096); assert.equal(JSON.parse(CA.sanitizeFaceSignature({ ...sig, net: [1, 2] })).net, undefined); assert.equal(JSON.parse(CA.sanitizeFaceSignature({ ...sig, net: sig.net.map(() => 'x') })).net, undefined);
    const D = sb.CubeFaceNet.distance; assert.ok(D(vec(0), vec(0.24)) < 0.3 && D(vec(0), vec(1.4)) > 0.7); const check = (who) => CA.verifyLiveVideoFace(cam(who), saved.signature, '', true);
    let r = await check('a2'); assert.ok(r.matched && r.score >= 0.68 && r.percent > 85, JSON.stringify(r)); for (const s of ['b', 'c']) { r = await check(s); assert.ok(r.ok && !r.matched && r.score < 0.6 && r.percent < 60, `A stranger stays out: ${JSON.stringify(r)}`); }
    r = await check('wall'); assert.ok(!r.ok && /no face/.test(r.error)); faces = 2; r = await check('a'); assert.ok(!r.ok && /two faces/.test(r.error)); assert.equal((await CA.enrollVideoFaceAsync(cam('a'), true)).ok, false, 'Two people cannot save one face'); faces = 1; big = 40; r = await check('a'); assert.ok(!r.ok && /closer/.test(r.error)); big = 200; assert.equal((await CA.enrollVideoFaceAsync(cam('wall'), true)).ok, false);
    // which account is it? An account from before has only its picture; that is enough
    const other = await CA.enrollVideoFaceAsync(cam('b'), true), old = { id: 'old', name: 'Old', faceSignature: '', facePhoto: 'data:image/jpeg;base64,BBBB' }, list = [{ id: 'bea', name: 'Bea', faceSignature: other.signature, facePhoto: '' }, old]; r = await CA.identifyLiveVideoFace(cam('a2'), list, true); assert.equal(r.account.id, 'old'); r = await CA.identifyLiveVideoFace(cam('b'), list, true); assert.equal(r.account.id, 'bea'); r = await CA.identifyLiveVideoFace(cam('c'), list, true); assert.equal(r.account, null);
    r = await CA.identifyLiveVideoFace(cam('a2'), [old, { id: 'twin', name: 'Twin', faceSignature: saved.signature }], true); assert.ok(r.ambiguous && !r.account, 'Two accounts with the same face: ask for the name'); assert.equal(loads, 3, 'The models load only once');
    // without the network the old patterns still work
    broken = true; const off = boot().CubeAccounts, plainFace = await off.enrollVideoFaceAsync(cam('a'), true); assert.ok(plainFace.ok && !JSON.parse(plainFace.signature).net); assert.ok((await off.verifyLiveVideoFace(cam('a'), plainFace.signature, '', true)).matched); assert.ok((await boot(false).CubeAccounts.enrollVideoFaceAsync(cam('a'), true)).ok);
    for (const p of ['games.html', 'rocket-vault.html']) { const h = fs.readFileSync(path.join(ROOT, p), 'utf8'); assert.ok(h.includes('arcade-face-net.js?v=') && h.includes('enrollVideoFaceAsync(') && h.includes('CubeFaceNet.load()'), p); }
    for (const m of ['tiny_face_detector', 'face_landmark_68_tiny', 'face_recognition']) { const list2 = JSON.parse(fs.readFileSync(path.join(ROOT, 'vendor/face', `${m}_model-weights_manifest.json`), 'utf8')); for (const g of list2) for (const f of g.paths) assert.ok(fs.statSync(path.join(ROOT, 'vendor/face', f)).size > 50000, f); } assert.ok(fs.existsSync(path.join(ROOT, 'vendor/face/LICENSE')));
    pass('Face Scan: a face network finds the owner, keeps strangers out, gives clear hints, and reads the saved picture of old accounts');
} catch (err) {
    fail('Face Scan network', err);
}

try { // 🐝 bees, hives, wild animals and CubeCraft's own creatures
    const { run, sandbox, CC } = bootCraft(); CC.makeWorld('Bees', 'survival', 'normal'); run("mode = 'survival'; paused = false; active = true; isNight = false"); const count = (t) => run(`mobs.filter((m) => m.type === '${t}').length`), KINDS = run('Object.keys(WILD)');
    assert.equal(KINDS.length, 15); assert.equal(run('BLOCKS.findIndex((b, i) => (i === 195 ? b !== undefined : i > 0 && (!b || b.id !== i)))'), -1, 'Every block stands at its own number, and the invisible wall 195 has no picture'); assert.equal(run('ITEMS.b_196.blockId'), 196); assert.equal(run('ITEMS.b_198.name'), 'Bee Nest'); assert.ok(!run('Boolean(ITEMS.b_195)')); assert.equal(count('bee'), 3, 'Three bees live at the hive'); assert.ok(run('Boolean(mobs.find((m) => m.type === "bee").hive)')); assert.equal(run('mobs.filter((m) => WILD[m.type] && m.type !== "bee").length'), 4);
    const kit = run('AnimalKit'); for (const t of KINDS) { const S = kit.SPECIES[t]; assert.ok(S && run(`Boolean(ITEMS.egg_${t} && ANIMAL_META.${t})`), t); for (let l = 0; l < S.breeds; l++) { const b = kit.build(t, l); assert.ok(b.verts > 300 && b.verts < 12000, `${t} ${l}: ${b.verts} corners`); assert.ok(new Float32Array(b.data).slice(0, 3).every(Number.isFinite)); } }
    // a bee brings pollen home; three loads fill the hive
    run('mobs = []; player.x += 0'); const X = run('Math.floor(player.x) + 5'), Z = run('Math.floor(player.z)'), HY = run(`Math.floor(world.groundHeight(${X} + 0.5, ${Z} + 0.5))`); run(`world.set(${X}, ${HY}, ${Z}, 196); hiveHoney = Object.create(null); mobs.push(wildAt('bee', ${X} + 3, ${HY}, ${Z} + 2, { hive: { x: ${X}, y: ${HY}, z: ${Z} } }))`);
    for (let k = 0; k < 3; k++) { run('mobs[0].pollen = true'); for (let i = 0; i < 200 && run('mobs[0].pollen'); i++) run('updateWild(mobs[0], 0.05, DIFFICULTIES.normal)'); assert.equal(run('mobs[0].pollen'), false, 'The bee came home'); } assert.equal(run(`world.get(${X}, ${HY}, ${Z})`), 197, 'The hive is full');
    assert.ok(run('mobs[0].hopY') > 0.2, 'It flies'); run('mobs[0].pollen = false; mobs[0].flowerT = 0.1; updateWild(mobs[0], 0.2, DIFFICULTIES.normal)'); assert.ok(run('mobs[0].pollen'), 'A flower gives pollen');
    // honey: the bees get angry and sting once; a torch keeps them calm
    const have = () => run('inv.honey_jar || 0'), before = have(); run(`useHive({ x: ${X}, y: ${HY}, z: ${Z} })`); assert.equal(run(`world.get(${X}, ${HY}, ${Z})`), 196); assert.equal(have(), before + 2); assert.ok(run('mobs[0].madT') > 0, 'Angry bee');
    run('godMode = false; hearts = 10; mobs[0].x = player.x + 0.3; mobs[0].z = player.z; mobs[0].y = player.y; updateWild(mobs[0], 0.05, DIFFICULTIES.normal)'); assert.ok(run('hearts') < 10 && run('mobs[0].tired') > 0 && run('mobs[0].madT') <= 0, 'One sting, then it is tired'); run(`mobs[0].tired = 0; world.set(${X}, ${HY}, ${Z}, 197); world.set(${X} + 1, ${HY}, ${Z} + 1, 30); useHive({ x: ${X}, y: ${HY}, z: ${Z} })`); assert.ok(!(run('mobs[0].madT') > 0), 'Smoke keeps the bees calm');
    // friends, presents and the trampoline
    run("mobs = [wildAt('fox', player.x + 2, player.y, player.z)]; addItem('apple', 3)"); assert.equal(run("touchWild(mobs[0], 'apple', ITEMS.apple)"), true); assert.ok(run('mobs[0].friend')); assert.equal(run("touchWild(mobs[0], '', null)"), true, 'You pat a friend'); run("mobs = [wildAt('mooshroom', player.x + 2, player.y, player.z)]; inv.mushroom_stew = 0; touchWild(mobs[0], '', null); touchWild(mobs[0], '', null)"); assert.equal(run('inv.mushroom_stew'), 1, 'One bowl of stew, then a pause'); run("mobs = [wildAt('allay', player.x + 2, player.y, player.z, { friend: true })]; touchWild(mobs[0], '', null)"); assert.ok(run('mobs[0].gemT') > 50); run("mobs = [wildAt('axolotl', player.x + 2, player.y, player.z, { friend: true })]; hearts = 5; touchWild(mobs[0], '', null)"); assert.equal(run('hearts'), 7, 'The axolotl heals');
    // only animals of the real game; eggs of the old made-up ones still work
    for (const old of ['deer', 'puffling', 'gem_snail', 'lantern_moth', 'stumper', 'mudgrump']) { assert.ok(!KINDS.includes(old) && !kit.SPECIES[old], old); const now = run(`currentItemId('egg_${old}')`); assert.ok(run(`Boolean(ITEMS['${now}'] && ITEMS['${now}'].spawnMob)`), `${old} -> ${now}`); }
    // the legs of every animal touch its body: no leg hangs in the air
    for (const t of ['fox', 'rabbit', 'cat', 'frog', 'turtle', 'goat', 'bear', 'llama', 'axolotl', 'armadillo']) { const b = kit.build(t, 0), f = new Float32Array(b.data), u = new Uint8Array(b.data); for (let leg = 2; leg < 6; leg++) { let hip = 0; for (let v = 0; v < b.verts; v++) if (u[v * 32 + 28] === 0 && u[v * 32 + 29] === leg && u[v * 32 + 30] < 128) hip++; assert.ok(hip > 20, `${t}: leg ${leg} grows out of the body`); } void f; }
    // every animal lives in its own land, with the coat of that land; nests hang on trees
    { const LANDS = ['forest', 'plains', 'desert', 'snow', 'cherry', 'jungle', 'badlands', 'taiga', 'swamp', 'mushroom', 'ocean']; for (const t of [...KINDS, 'pig', 'cow', 'sheep', 'chicken', 'wolf', 'horse']) assert.ok(run(`HOMES.${t}.length > 0 && HOMES.${t}.every((l) => ${JSON.stringify(LANDS)}.includes(l))`), t); for (const l of LANDS) assert.ok(run(`Object.keys(HOMES).some((t) => t !== 'slime' && livesAt(t, '${l}'))`), l);
        assert.equal(run("coatAt('bear', 'snow') % 2"), 1, 'A white bear in the snow'); assert.equal(run("coatAt('bear', 'jungle') % 2"), 0, 'A panda in the jungle'); assert.equal(run("wildName({ type: 'bear', colorVariant: 0 })"), 'Panda'); assert.equal(run("wildName({ type: 'bear', colorVariant: 1 })"), 'Polar Bear'); assert.ok(run("!livesAt('parrot', 'snow') && !livesAt('cow', 'desert') && livesAt('bear', 'snow')"));
        run(`world.set(${X}, ${HY}, ${Z}, 0)`); run("mobs = []; spawnMobsAround(player.x, player.z)"); assert.ok(run("mobs.every((m) => !HOMES[m.type] || livesAt(m.type, landAt(m.x, m.z)))"), 'Everybody at home'); const hv = JSON.parse(run("JSON.stringify(mobs.find((m) => m.type === 'bee').hive)")); assert.equal(run(`world.get(${hv.x}, ${hv.y}, ${hv.z})`), 198, 'A wild nest'); assert.ok(run(`FOUR_WAYS.some((w) => LOG_BLOCK_IDS.has(world.get(${hv.x} - w.x, ${hv.y}, ${hv.z} - w.z)))`), 'It hangs on a trunk'); assert.ok(run(`[1, 2, 3].some((k) => LEAF_BLOCK_IDS.has(world.get(${hv.x}, ${hv.y} + k, ${hv.z})))`), 'Under the leaves'); assert.equal(run(`world.get(${hv.x}, ${hv.y} - 1, ${hv.z})`), 0);
        run('mobs = mobs.filter((m) => m.type === "bee").slice(0, 1); mobs[0].lookT = 99'); for (let k = 0; k < 3; k++) { run('mobs[0].pollen = true'); for (let i = 0; i < 400 && run('mobs[0].pollen'); i++) run('updateWild(mobs[0], 0.05, DIFFICULTIES.normal)'); } assert.equal(run(`world.get(${hv.x}, ${hv.y}, ${hv.z})`), 199, 'Bees fill the nest'); run(`useHive({ x: ${hv.x}, y: ${hv.y}, z: ${hv.z} })`); assert.equal(run(`world.get(${hv.x}, ${hv.y}, ${hv.z})`), 198);
        // walk to other lands: new animals, all at home; the old ones go, a friend stays
        const spots = JSON.parse(run("(() => { const out = {}; for (let x = -400; x <= 400; x += 20) for (let z = -400; z <= 400; z += 20) { const l = landAt(x, z); if (l !== 'ocean' && !out[l] && [[-30, 0], [30, 0], [0, 30], [0, -30]].every(([a, b]) => landAt(x + a, z + b) === l)) out[l] = [x + 0.5, z + 0.5]; } return JSON.stringify(out); })()")), was = JSON.parse(run('JSON.stringify([player.x, player.y, player.z])')); assert.ok(Object.keys(spots).length >= 2, Object.keys(spots).join()); run("mobs = [wildAt('fox', player.x + 2, player.y, player.z, { roams: true, friend: true }), wildAt('llama', player.x + 3, player.y, player.z, { roams: true })]");
        for (const l of Object.keys(spots).slice(0, 3)) { run(`player.x = ${spots[l][0]}; player.z = ${spots[l][1]}; player.y = world.groundHeight(player.x, player.z); for (let i = 0; i < 12; i++) updateRoamers(3)`); const list = JSON.parse(run('JSON.stringify(mobs.filter((m) => m.roams && !m.friend).map((m) => [m.type, landAt(m.x, m.z), livesAt(m.type, landAt(m.x, m.z)), m.y, m.colorVariant]))')); assert.ok(list.length >= 1 && list.length <= 14, `${l}: ${list.length}`); assert.ok(list.every((q) => q[2] && Number.isFinite(q[3])), `${l}: ${JSON.stringify(list)}`); } assert.equal(run("mobs.filter((m) => m.friend).length"), 1, 'Your friend stays'); run(`player.x = ${was[0]}; player.y = ${was[1]}; player.z = ${was[2]}; mobs = []`); }
    // you punch one bee: all bees around you sting, more than once; bees far away do nothing
    run("mobs = [0, 1, 2, 3, 4].map((i) => wildAt('bee', player.x + (i === 4 ? 40 : 3 + i * 3), player.y, player.z + 1)); mobs[2].tired = 20; hearts = 10; godMode = false; mode = 'survival'"); assert.equal(run("touchWild(mobs[0], '', null)"), false, 'The punch counts'); assert.equal(run('mobs.map((m) => m.swarm ? 1 : 0).join("")'), '11110', 'All four near bees are angry, also the tired one');
    { const stung = run("(() => { const n = [0, 0, 0, 0, 0]; for (let i = 0; i < 260; i++) { hearts = 10; mobs.forEach((m, k) => { m.biteCd = Math.max(0, (m.biteCd || 0) - 0.05); const b = m.biteCd; updateWild(m, 0.05, DIFFICULTIES.normal); if (m.biteCd > b) n[k]++; }); } return n; })()"); for (let k = 0; k < 4; k++) assert.ok(stung[k] >= 2, `Bee ${k} stings again and again (${stung})`); assert.equal(stung[4], 0); run('for (let i = 0; i < 80; i++) mobs.forEach((m) => updateWild(m, 0.05, DIFFICULTIES.normal))'); assert.ok(run('mobs.every((m) => !m.swarm)'), 'Later they are calm again'); }
    run("mobs = [wildAt('slime', player.x, player.y, player.z)]; player.vy = -4; player.y += 0.6; updateWild(mobs[0], 0.01, DIFFICULTIES.normal)"); assert.ok(run('player.vy') > 10 && run('player.softUntil > elapsed')); assert.equal(run("isHostileMob({ type: 'slime' })"), true); assert.equal(run("isHostileMob({ type: 'bee' })"), false);
    // everybody walks and flies for a while without an error, by day and at night
    run("mobs = Object.keys(WILD).map((t, i) => wildAt(t, player.x + 4 + (i % 5), player.y, player.z + 3 + Math.floor(i / 5)))"); for (const night of [false, true]) { run(`isNight = ${night}`); for (let i = 0; i < 120; i++) run('for (const m of mobs) updateWild(m, 0.05, DIFFICULTIES.normal)'); } assert.ok(run('mobs.every((m) => [m.x, m.y, m.z, m.yaw, m.hopY].every(Number.isFinite))')); assert.ok(run("RECIPES.some((r) => r.id === 'bee_hive')"));
    pass('CubeCraft bees and creatures: bees fill the hive with honey, real animals like the llama, the axolotl and the mooshroom live in the world, friends follow you, every animal lives in its own land, and nests hang on trees');
} catch (err) {
    fail('CubeCraft bees and creatures', err);
}

try { // 🏠 game mode opens with a home screen: every game has a picture, and there is a search field
    { const play = fs.readFileSync(path.join(ROOT, 'play.html'), 'utf8'); assert.ok(play.includes('grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);') && play.includes('repeat(6, minmax(0, 1fr))') && !/repeat\(6, 1fr\)/.test(play), 'play.html: the columns may not grow, or the 3D cube moves to the right'); }
    const page = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'), code = fs.readFileSync(path.join(ROOT, 'game-home.js'), 'utf8');
    class El { constructor(tag, text = '') { this.tagName = tag.toUpperCase(); this.kids = []; this.attr = {}; this.style = {}; this.text = text; this.cls = new Set(); this.parent = null; const c = this.cls; this.classList = { add: (x) => c.add(x), remove: (x) => c.delete(x), contains: (x) => c.has(x) }; }
        set className(v) { this.cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach((x) => this.cls.add(x)); } get className() { return [...this.cls].join(' '); }
        get textContent() { return this.text + this.kids.map((k) => k.textContent).join(''); } set textContent(v) { this.text = String(v); this.kids = []; } get firstChild() { return this.text ? { textContent: this.text } : this.kids[0] || null; }
        append(...k) { for (const x of k) { x.parent = x.parentNode = this; this.kids.push(x); } } remove() { if (this.parent) this.parent.kids = this.parent.kids.filter((x) => x !== this); } setAttribute(k, v) { this.attr[k] = String(v); } getAttribute(k) { return k in this.attr ? this.attr[k] : null; } hasAttribute(k) { return k in this.attr; }
        all(out = []) { for (const k of this.kids) { out.push(k); k.all(out); } return out; } contains(x) { return x === this || this.all().includes(x); } fits(s) { return s.startsWith('.') ? s.slice(1).split('.').every((c) => this.cls.has(c)) : s.startsWith('[') ? s.slice(1, -1) in this.attr : this.tagName === s.toUpperCase(); }
        querySelectorAll(s) { return this.all().filter((k) => k.fits(s)); } querySelector(s) { return this.querySelectorAll(s)[0] || null; } focus() { doc.activeElement = this; } blur() {} }
    const attrs = (e, s) => { for (const m of s.matchAll(/([\w-]+)="([^"]*)"/g)) m[1] === 'class' ? e.className = m[2] : e.setAttribute(m[1], m[2]); return e; }, clean = (s) => s.replace(/&amp;/g, '&');
    const from = page.indexOf('id="games-picker-dialog"'), picker = page.slice(from, page.indexOf('</dialog>', from)), sections = picker.split(/<div(?: class="games-picker-section")?>\s*(?=<h3)/).slice(1).map((s) => { const sec = new El('div'); sec.className = 'games-picker-section'; const h = new El('h3', clean(s.match(/<h3 class="games-picker-cat-title"[^>]*>([^<]*)/)[1])); h.className = 'games-picker-cat-title'; sec.append(h); for (const m of s.matchAll(/<button type="button" class="games-picker-item"([^>]*)>([\s\S]*?)<\/button>/g)) { const b = attrs(new El('button'), m[1]); b.className = 'games-picker-item'; for (const q of m[2].matchAll(/<span([^>]*)>([^<]*)<\/span>/g)) b.append(attrs(new El('span', clean(q[2])), q[1])); sec.append(b); } return sec; });
    const home = new El('section'), body = new El('body'), runner = new El('div'); runner.className = 'game-panel active'; body.append(home, runner); body.className = 'at-game-home'; const on = {}, went = [], paused = []; let played = [{ id: 'pvz' }], liked = ['golf'];
    const doc = { readyState: 'complete', body, head: new El('head'), activeElement: null, createElement: (t) => new El(t), getElementById: (id) => id === 'game-home' ? home : home.all().find((e) => e.id === id) || null, querySelector: () => null, querySelectorAll: (s) => s === '#games-picker-dialog .games-picker-cat-title' ? sections.map((x) => x.kids[0]) : s === '.game-panel.active' ? [runner].filter((r) => r.cls.has('active')) : [] };
    const past = [{ state: null }], win = { document: doc, location: { pathname: '/games.html', search: '' }, scrollY: 0, scrollTo() {}, addEventListener: (n, f) => { on[n] = f; }, CubeLikesHistory: { getLikedIds: () => liked, getHistory: () => played }, pauseAllActiveGames: (x) => paused.push(x), history: { get state() { return past.at(-1).state; }, pushState: (state, _, url) => past.push({ state, url }), replaceState: (state, _, url) => { past[past.length - 1] = { state, url }; }, back() { past.pop(); on.popstate({ state: past.at(-1).state }); } }, setTimeout: (f) => { f(); return 1; }, clearTimeout() {}, URLSearchParams, console };
    win.switchGame = (id) => { win.GameHome.leave(id); went.push(id); }; const books = []; { const B = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'cubecraft-books.js'), 'utf8'), Object.assign(B, { window: B, document: {} })); win.CubeCraftBooks = { BOOKS: B.CubeCraftBooks.BOOKS, open: (id) => books.push(id || 'all') }; } win.window = win; const box = vm.createContext(win); vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-mega-200-catalog.js'), 'utf8'), box); vm.runInContext(code, box);
    const G = win.GameHome, list = G.list(), shown = () => home.all().filter((e) => e.attr['data-home-game']).map((e) => e.attr['data-home-game']);
    // every game that has a tab, and every game of the catalog, is there: with a name, an icon and a picture
    const tabs = [...page.slice(page.indexOf('id="arcade-game-tabs"'), page.indexOf('game-tabs-quick-actions', page.indexOf('id="arcade-game-tabs"'))).matchAll(/switchGame\('([^']+)'\)/g)].map((m) => m[1]); for (const id of [...tabs, ...win.MEGA_200_GAMES.map((g) => g.id)]) assert.ok(list.some((g) => g.id === id), `${id} is on the home screen`);
    assert.ok(list.length >= 199 && new Set(list.map((g) => g.id)).size === list.length); for (const g of list) { assert.ok(g.name.length > 1 && !/^\W/.test(g.name) && g.icon && g.title, `${g.id}: ${g.icon} ${g.name}`); assert.equal(g.pic, true, 'Every game has a real picture: ' + g.id); if (g.pic && g.id !== 'cinema') { const f = path.join(ROOT, 'media/games', g.id + '.webp'); assert.ok(fs.existsSync(f) && fs.statSync(f).size > 900 && fs.statSync(f).size < 40000, `picture of ${g.id}`); } }
    assert.ok(G.isHome() && !runner.cls.has('active'), 'Game mode starts at home, not in Cube Runner'); assert.equal(new Set(shown()).size, list.length, 'All games are on the screen'); assert.equal(shown()[0], 'pvz', 'What you played last comes first');
    // the story books: a button beside the search field, four covers, and the search finds them
    const covers = () => home.all().filter((e) => e.attr['data-home-book']).map((e) => e.attr['data-home-book']); assert.equal(covers().join(), 'puff,bees,mud,stump,space,grunk,fizz,elo,crooks'); home.querySelector('.gh-books').onclick(); home.all().find((e) => e.attr['data-home-book'] === 'elo').onclick(); assert.equal(books.join(), 'all,elo'); assert.ok(page.includes('id="btn-game-books"'));
    { const f = doc.getElementById('game-home-search'); for (const [q, n] of [['books', 9], ['funny stories', 9], ['grunk', 9], ['golf', 0], ['boo', 9]]) { f.value = q; f.oninput(); assert.equal(covers().length, n, q); } f.value = ''; f.oninput(); }
    // the search field starts empty: a login name that the browser writes in is wiped, typed words stay
    { const f = doc.getElementById('game-home-search'), auto = { type: 'input' }; assert.equal(f.value || '', ''); doc.activeElement = null; f.value = 'somebody'; f.oninput(auto); assert.equal(f.value, '', 'No login name in the search field'); assert.equal(new Set(shown()).size, list.length, 'All games stay'); f.value = 'somebody'; f.onchange(); assert.equal(f.value, ''); f.value = 'somebody'; on.pageshow({}); assert.equal(f.value, ''); f.value = 'somebody'; f.focus(); f.onfocus(); assert.equal(f.value, '');
        f.value = 'golf'; f.oninput(auto); assert.equal(shown()[0], 'golf'); doc.activeElement = null; f.onchange(); assert.equal(f.value, 'golf', 'Typed words stay'); f.value = ''; f.oninput(); assert.ok(f.parent.parent.tagName === 'FORM' && f.name === 'game-search');
        // the reason: a password field outside a form makes the browser look for a name field anywhere on the page
        const plain = page.replace(/<script[\s\S]*?<\/script>/g, ''); let form = null, n = 0; for (const m of plain.matchAll(/<(\/?)form\b|<input\b[^>]*type="password"[^>]*>/g)) { if (m[0].startsWith('<input')) { n++; assert.ok(form, 'A password field must be inside a form: ' + m[0].slice(0, 60)); } else form = m[1] ? null : m[0]; } assert.ok(n >= 6); }
    // search: name, part of a name, other words, spelling mistakes, nothing
    const first = (q) => (G.search(q)[0] || {}).id; assert.equal(first('cubecraft'), 'cubecraft'); assert.equal(first('Minecraft'), 'cubecraft'); assert.equal(first('plants'), 'pvz'); assert.equal(first('plants vs zom'), 'pvz'); assert.equal(first('subway'), 'runner'); assert.equal(first('cube craft'), 'cubecraft'); assert.equal(first('cubecarft'), 'cubecraft'); assert.equal(first('tetriss'), 'tetris'); assert.equal(first('SUDOKU'), 'sudoku'); assert.equal(G.search('qqqzzzxx').length, 0); assert.equal(G.search('').length, list.length);
    const field = doc.getElementById('game-home-search'); field.value = 'golf'; field.oninput(); assert.equal(shown()[0], 'golf'); assert.ok(shown().length < 15); field.value = 'qqqzzzxx'; field.oninput(); assert.ok(home.textContent.includes('No game found')); field.value = ''; field.oninput(); assert.equal(new Set(shown()).size, list.length);
    for (const c of home.querySelectorAll('.gh-chip')) { c.onclick(); assert.equal(c.attr['aria-pressed'], 'true'); if (!['new', 'liked'].includes(c.attr['data-group'])) assert.ok(shown().length >= 5, c.textContent); if (c.attr['data-group'] === 'liked') assert.equal(shown().join(), 'golf'); } home.querySelectorAll('.gh-chip')[0].onclick();
    // a press opens the game; the back button and the home button lead back
    home.all().find((e) => e.attr['data-home-game'] === 'golf').onclick(); assert.equal(went.at(-1), 'golf'); assert.ok(!G.isHome()); assert.equal(past.at(-1).url, '?game=golf'); win.switchGame('snake'); assert.equal(past.length, 2); assert.equal(past.at(-1).url, '?game=snake');
    G.show(); assert.ok(G.isHome() && paused.includes('game-home') && past.length === 1); field.value = 'cubecraft'; field.onkeydown({ key: 'Enter', preventDefault() {} }); assert.equal(went.at(-1), 'cubecraft'); win.history.back(); assert.ok(G.isHome(), 'The back button leads home');
    let stopped = 0; doc.activeElement = null; on.keydown({ target: body, key: 'g', stopImmediatePropagation: () => stopped++ }); assert.equal(stopped, 1, 'Keys do not start a sleeping game'); assert.equal(doc.activeElement, field, 'Typing goes to the search field'); on.keydown({ target: new El('input'), key: 'g', stopImmediatePropagation: () => stopped++ }); assert.equal(stopped, 1, 'Other text fields work');
    assert.ok(/<body>\s*<script>if \(!\/\[\?&\]game=/.test(page) && page.includes('id="btn-game-home"') && fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes("'./game-home.js'"));
    { // the map of the packs: every game is where the map says, so a game that you open early loads the right file
        const P = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'game-packs.js'), 'utf8'), P); const own = {}; for (const f of fs.readdirSync(ROOT).filter((n) => /^arcade-extra-games-[a-y]\.js$/.test(n))) { const t = fs.readFileSync(path.join(ROOT, f), 'utf8'); for (const m of t.matchAll(/(?:registerGame\(|\bID\s*=\s*)['"](\w+)['"]/g)) own[m[1]] = f; }
        assert.deepEqual(Object.fromEntries(Object.entries(P.GamePacks.packOf).sort()), Object.fromEntries(Object.entries(own).sort()), 'game-packs.js knows every game'); const page = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'), list = page.match(/GAME_PACK_FILES = \[([\s\S]*?)\]/)[1]; for (const f of [...Object.values(own), 'arcade-mega-200-art.js', 'arcade-mega-200-engines-a.js', 'arcade-mega-200-engines-b.js']) assert.ok(list.includes(`'${f}?v=`), f + ' is in the list of packs'); assert.ok(list.indexOf('200-art') < list.indexOf('engines-b'));
    }
    pass(`Game mode opens with a home screen: ${list.length} games with pictures, a search field that forgives spelling mistakes, groups, and a way back`);
} catch (err) {
    fail('Game mode home screen', err);
}

// A page for the 3D games (arcade-mini3d.js): elements that keep their listeners and a strict 3D card that takes only real numbers
function mini3dPage(files, store = {}) {
    const els = {}, docL = {}, gone = { bad: [], draws: 0 }, el = (id) => ({ id, L: {}, style: {}, dataset: {}, width: 780, height: 480, innerHTML: '', textContent: '', className: '', classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, addEventListener(t, f) { (this.L[t] = this.L[t] || []).push(f); }, setAttribute() {}, appendChild() {}, focus() {}, setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 780, height: 480 }), fire(t, e) { for (const f of this.L[t] || []) f({ preventDefault() {}, target: this, pointerId: 1, ...e }); } });
    const ok = (v, m) => { if (!v && !gone.bad.includes(m)) gone.bad.push(m); }, real = (l, m) => ok([...l].every(Number.isFinite), m); let buf = null;
    const gl = new Proxy({ getShaderParameter: () => true, getProgramParameter: () => true, getUniformLocation: (p, n) => n, getAttribLocation: (p, n) => ['aPos', 'aNor', 'aCol'].indexOf(n), createShader: () => ({}), createProgram: () => ({}), createBuffer: () => ({}), bindBuffer(t, b) { buf = b; }, bufferData(t, d) { real(d, 'a mesh with wrong numbers'); ok(d.length % 10 === 0 || d.length === 9, 'mesh size'); buf.n = d.length / 10; }, drawArrays(m, f, n) { gone.draws++; ok(n > 0 && n % 3 === 0, 'only whole triangles'); }, uniformMatrix4fv(l, x, d) { ok(d.length === 16, 'matrix size'); real(d, 'matrix ' + l); }, uniform1f: (l, ...v) => real(v, l), uniform2f: (l, ...v) => real(v, l), uniform3f: (l, ...v) => real(v, l), uniform4f: (l, ...v) => real(v, l) }, { get: (t, k) => (k in t ? t[k] : /^[A-Z_0-9]+$/.test(String(k)) ? 1 : () => {}) });
    const w = { console, Math, JSON, Object, Array, Number, String, Boolean, Date, Set, Map, Promise, Float32Array, Error, RegExp, Infinity, NaN, isNaN, parseInt, parseFloat, performance: { now: () => 0 }, setTimeout: () => 1, clearTimeout() {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {}, addEventListener() {}, devicePixelRatio: 1, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); }, removeItem(k) { delete store[k]; } }, document: { readyState: 'complete', head: null, body: el('body'), getElementById: (id) => { if (!els[id]) { els[id] = el(id); if (id.startsWith('canvas-')) els[id].getContext = () => gl; } return els[id]; }, createElement: (t) => el(t), addEventListener(t, f) { (docL[t] = docL[t] || []).push(f); } } };
    const reg = {}; w.coins = []; w.wallet = 0; w.getArcadeCoins = () => w.wallet; w.spendArcadeCoins = (n) => { if (w.wallet < n) return false; w.wallet -= n; return true; };
    w.ExtraArcadeGames = { pauseAll() {}, helpers: { safeSfx() {}, safeAudio() {}, safeConfetti() {}, safeCoins(n) { w.coins.push(n); return n; }, saveBestScore(k, v) { store[k] = String(Math.max(Number(store[k] || 0), Math.floor(v))); return Number(store[k]); }, readBestScore: (k) => Number(store[k] || 0), setElText(id, t) { w.document.getElementById(id).textContent = String(t); }, isPanelActive: () => true, isTypingTarget: () => false, registerGame(id, a) { reg[id] = a; } } };
    w.window = w; w.globalThis = w; vm.createContext(w); for (const f of ['arcade-mini3d.js', ...files]) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), w, { filename: f });
    return { w, els, store, gone, reg, key(k, up) { for (const f of docL[up ? 'keyup' : 'keydown'] || []) f({ key: k, code: k, target: {}, preventDefault() {} }); } };
}
const dice = (n) => () => { n = (Math.imul(n, 1103515245) + 12345) >>> 0; return n / 4294967296; };
try { // Cube a Garden (arcade-extra-games-u.js)
    const p = mini3dPage(['arcade-extra-games-u.js']), C = p.w.CubeGarden, T = C._test, rnd = dice(7), t0 = 1.8e12; let now = t0;
    // The first garden: 100 garden coins, 16 beds, nothing for free
    let S = C.fresh(now); assert.equal(S.gc, 100); assert.equal(S.size, 4); assert.equal(C.act(S, 0).no, 'seed', 'No seed, no plant');
    // The way of a plant: buy, plant, water, wait, pick, sell
    assert.equal(C.buySeed(S, 'radish', now, 3), 3); assert.equal(S.gc, 70); assert.equal(C.act(S, 0, rnd).did, 'plant'); assert.equal(S.seeds.radish, 2); assert.equal(C.act(S, 0, rnd).no, 'wait'); assert.equal(C.act(S, 0, rnd, 'can').did, 'tool'); assert.equal(C.act(S, 0, rnd, 'can').no, 'there', 'Water once is enough for a minute'); assert.equal(S.tools.can, 9); assert.equal(C.act(S, 1, rnd, 'can').no, 'empty'); const wait = C.waits(S, 0); assert.equal(S.bag.length, 0, 'A small plant cannot be picked');
    let t = 0; while (!C.ripe(S.beds[0]) && t < 200) { now += 1000; t++; C.grow(S, now, () => 0.9); } assert.ok(t >= 38 && t <= 54 && t <= wait + 1, `A watered radish (${t}, said ${wait})`); const got = C.act(S, 0, rnd); assert.equal(got.did, 'pick'); assert.ok(!S.beds[0] && S.bag.length === 1); const v = S.bag[0].v; assert.equal(C.sell(S), v); assert.equal(S.gc, 70 + v); assert.equal(S.total, v); assert.equal(C.sell(S), 0, 'Sold is sold');
    for (const k of C.KINDS) { // every plant: price, look, harvests, and always worth more than its seed
        const [nm, icon, price, secs, worth, times, chance, most] = C.CROPS[k], q = C.fresh(now); q.seeds[k] = 1; q.pick = k; assert.ok(nm && icon && secs > 0 && chance > 0 && most > 0 && worth * times * 0.75 > price * 1.1, `${k} must be worth more than its seed`); C.act(q, 2, () => 0); let n = 0; for (let i = 0; i < 40 && q.beds[2]; i++) { q.t = now; q.beds[2].g = secs; if (C.act(q, 2, () => 0).did === 'pick') n++; } assert.equal(n, times, `${k} gives ${times} harvests`); assert.ok(C.sell(q) >= price); }
    // Every plant needs more than a minute, even in the rain, and a better plant needs longer
    C.KINDS.forEach((k, i) => { assert.ok(C.CROPS[k][3] / 1.25 > 60, `${k} must need more than a minute`); if (i) assert.ok(C.CROPS[k][3] > C.CROPS[C.KINDS[i - 1]][3] && C.CROPS[k][2] > C.CROPS[C.KINDS[i - 1]][2], `${k} is better and must need longer`); });
    // The tool shop: every tool comes to the shop, costs what it says, works, and is used up
    for (const k of C.TOOLKINDS) { assert.ok(Array.from({ length: 300 }, (_, i) => C.inShop(k, 5000 + i)).some(Boolean), `${k} must come to the shop`); let at = now; while (!C.inShop(k, C.slotOf(at))) at += 300000; const q = C.fresh(at); q.tools = {}; q.gc = C.TOOLS[k][2]; assert.equal(C.buySeed(q, k, at, 1), 1); assert.equal(q.gc, 0); assert.equal(q.tools[k], C.TOOLS[k][3]); assert.equal(C.buySeed(q, k, at, 1), 0, 'No coins, no tool');
        const grown = (use) => { const z = C.fresh(at); z.beds[2] = { k: 'cuberry', g: 0, wet: 0, luck: 0, s: 1, m: [], left: 1, big: 0 }; z.tools = { [k]: 1 }; if (use) { const r = C.act(z, 2, rnd, k); assert.equal(r.did, 'tool'); assert.ok(!z.tools[k], 'used up'); assert.equal(C.act(z, 2, rnd, k).no, 'tool'); const back = C.clean(JSON.stringify({ ...z, grid: C.GRID }), at); assert.deepEqual([back.spr.length, back.beds[2].luck, back.beds[2].wet], [z.spr.length, z.beds[2].luck, z.beds[2].wet], 'A tool in use is saved'); } C.grow(z, at + 60000, () => 0.9); return z.beds[2].g; }; const plus = grown(true) - grown(false); assert.ok(Math.abs(plus - { can: 30, sparkle: 120, spray: 30, clover: 0, big: 60, mega: 90 }[k]) < 0.01, `${k}: ${plus}`); }
    { const z = C.fresh(now); z.size = 8; const four = [1, 2, 3, 7].map((q) => q * (C.GRID + 1)); four[1] = C.GRID + 2; for (const i of four) z.beds[i] = { k: 'cuberry', g: 0, wet: 0, luck: 0, s: 1, m: [], left: 1, big: 0 }; z.spr = [{ i: four[0], k: 'spray', left: 300 }]; C.grow(z, now + 100000, () => 0.9); assert.deepEqual(four.map((i) => z.beds[i].g), [150, 150, 100, 100], 'A little sprinkler reaches its neighbours only'); C.grow(z, now + 400000, () => 0.9); assert.equal(z.spr.length, 0, 'After 5 minutes a sprinkler is empty'); z.beds[1] = { k: 'radish', g: 0, wet: 0, luck: 1, s: 1, m: [], left: 1, big: 0 }; C.grow(z, now + 600000, () => 0.3); assert.ok(z.beds[1].m.includes('gold'), 'Lucky Dust'); assert.equal(C.clean('{"gc":5}', now).tools.can, 10, 'An old garden gets a watering can'); }
    // Beds outside the garden do nothing; more land for garden coins only
    assert.equal(C.act(S, 4), null); assert.equal(C.act(S, 4 * C.GRID), null); assert.equal(C.act(S, -1), null); S.gc = 999; assert.equal(C.buyLand(S), false); S.gc = 1000; assert.equal(C.buyLand(S), true, 'The first step costs 1000 garden coins'); assert.equal(S.size + ',' + S.gc, '5,0');
    { let last = 0; for (let n = 5; n <= 16; n++) { assert.ok(C.LAND[n] >= last * 2 && C.LAND[n] >= 1000, 'Every step costs more'); last = C.LAND[n]; } S.gc = 1e9; let sum = 0; while (C.buyLand(S)) { sum++; assert.equal(C.act(S, (S.size - 1) * (C.GRID + 1), rnd, 'cuberry').no, 'seed', 'The new corner bed can be used'); } assert.equal(S.size + ',' + sum, '16,11'); assert.equal(C.buyLand(S), false, '16 x 16 is the biggest'); }
    // A garden that was saved with at most 8 beds in a row keeps every plant in its place
    { const o = C.clean(JSON.stringify({ t: now, gc: 5, size: 8, own: { land: 1 }, beds: { 0: { k: 'corn', g: 5, big: 1 }, 1: { of: 0 }, 8: { of: 0 }, 9: { of: 0 }, 63: { k: 'radish', g: 3 }, 26: { k: 'melon', g: 1 } }, spr: [{ i: 26, k: 'spray', left: 50 }] }), now), G = C.GRID; assert.equal(Object.entries(o.beds).map(([i, q]) => `${i}:${q.k || q.of}`).sort().join(), [`0:corn`, `1:0`, `${G}:0`, `${G + 1}:0`, `${7 * G + 7}:radish`, `${3 * G + 2}:melon`].sort().join()); assert.equal(o.beds[0].big, 1); assert.equal(o.spr[0].i, 3 * G + 2); const again = C.clean(JSON.stringify({ ...o, grid: G }), now); assert.equal(JSON.stringify(again.beds), JSON.stringify(o.beds), 'and stays there'); o.size = 12; assert.equal(C.clean(JSON.stringify({ ...o, grid: G }), now).size, 12, 'The Huge Garden never makes a garden smaller'); }
    // The shop: always some radishes, new seeds every 5 minutes, never more than there are
    for (let i = 0; i < 300; i++) { const at = t0 + i * 300000; assert.ok(C.inShop('radish', C.slotOf(at)) >= 5 && C.inShop('carrot', C.slotOf(at)) >= 1); } for (const k of C.KINDS) assert.ok(Array.from({ length: 300 }, (_, i) => C.inShop(k, 5000 + i)).some(Boolean), `${k} must come to the shop`);
    S = C.fresh(now); S.gc = 1e6; const all = C.left(S, 'radish', now); assert.equal(C.buySeed(S, 'radish', now, 999), all); assert.equal(C.buySeed(S, 'radish', now, 1), 0, 'Sold out'); assert.ok(C.left(S, 'radish', now + 300000) >= 5, 'New seeds after 5 minutes'); C.grow(S, now + 300000, rnd); assert.ok(C.buySeed(S, 'radish', now + 300000, 1) === 1);
    // Four equal plants melt into a giant one: one pick, worth 8, and all four beds are free again. The shovel takes it whole too
    for (const how of ['pick', 'dig']) { S = C.fresh(now); for (const i of [0, 1, C.GRID, C.GRID + 1]) S.beds[i] = { k: 'carrot', g: 999, wet: 0, s: 1, m: [], left: 1, big: 0 }; C.grow(S, now + 100, () => 0.9); assert.ok(S.beds[0].big === 1 && S.beds[C.GRID + 1].of === 0); const back = C.clean(JSON.stringify({ ...S, grid: C.GRID }), now + 200); assert.equal(back.beds[C.GRID + 1].of, 0, 'A giant lives on in the save'); if (how === 'pick') { const r = C.act(S, C.GRID + 1, rnd); assert.equal(r.v, 44 * 8); } else assert.ok(C.dig(S, 1)); assert.equal(Object.keys(S.beds).length, 0); }
    // Special plants, golden gloves; there are no customers
    S = C.fresh(now); assert.equal(C.priceOf(S, { k: 'carrot', s: 1, m: ['gold', 'frost'], big: 0 }), 44 * 30); S.own.gloves = 1; assert.equal(C.paid(S, 100), 150); assert.ok(!('orders' in S) && !C.deliver, 'You sell at the shop only');
    // Away: the plants grow for at most 8 hours; a clock that goes back does no harm; nobody is ever stuck
    S = C.fresh(now); S.beds[0] = { k: 'nova', g: 0, wet: 0, s: 1, m: [], left: 6, big: 0 }; C.grow(S, now + 200000, rnd); assert.ok(Math.abs(S.beds[0].g - 200) < 1); C.grow(S, now - 5e6, rnd); assert.ok(Math.abs(S.beds[0].g - 200) < 1); C.grow(S, now + 9e9, rnd); assert.ok(C.ripe(S.beds[0])); S = C.fresh(now); S.gc = 3; C.grow(S, now + 100, rnd); assert.equal(S.gc, 23);
    // Broken saves never break the game
    for (const bad of ['', 'x', '[]', 'null', '7', '{"gc":"a","size":99,"beds":{"0":{"k":"zzz"},"1":{"of":0},"70":{"k":"corn"},"3":{"k":"corn","g":"q","m":"no","left":99}},"bag":[{"k":"corn","v":-5},null],"orders":[{}],"seeds":{"radish":-4},"own":7}']) { const o = C.clean(bad, now); for (let i = 1; i < 40; i++) C.grow(o, now + i * 700, rnd); assert.ok(Number.isFinite(o.gc) && o.gc >= 0 && o.size >= 4 && o.size <= 16 && !o.bag.some((q) => !(q.v > 0)), bad); }
    // Everything special costs arcade coins, 100000 or more. First tap asks, second tap pays, and arcade coins are never given by the garden
    for (const [k, q] of Object.entries(C.SPECIAL)) assert.ok(q[2] >= 100000, `${k} must cost 100000 or more`);
    p.reg.cubegarden.start(); assert.ok(p.reg.cubegarden.isActive() && !/Seed Shop<|visitor/i.test(p.els['cubegarden-ui'].innerHTML), 'You start in your garden, no shop is open');
    // Walking: with keys and by tapping. The fence stops you, the gates let you out. Buying and selling work only at the right shop
    const walk = (n) => { for (let i = 0; i < n; i++) T.step(0.05); }, far = (x, z) => Math.hypot(T.me.x - x, T.me.z - z), ui = () => p.els['cubegarden-ui'].innerHTML; { const z0 = T.me.z; p.key('w'); walk(20); p.key('w', true); assert.ok(z0 - T.me.z > 3, 'W walks to the shops'); const x0 = T.me.x; walk(5); assert.equal(T.me.x, x0); p.key('d'); walk(200); p.key('d', true); assert.ok(Math.abs(T.me.x) < 4.05, 'The fence stops you'); }
    T.order('shop'); assert.ok(!/cg-card/.test(ui()), 'A shop opens only when you are there'); T.order('buy:radish'); assert.ok(!T.S.seeds.radish && T.S.gc === 100, 'You cannot buy from far away'); T.S.bag = [{ k: 'radish', v: 9, m: [] }]; T.order('sell'); assert.equal(T.S.gc, 100, 'You can sell only at the sell shop');
    const shopAt = -(4 * 1.55 / 2 + 0.95 + 5.2); T.hop('garden'); T.goTo(0, shopAt + 1.4, { shop: 'bag' }); walk(160); assert.ok(far(0, shopAt + 1.4) < 0.3 && T.at() === 'bag' && /Sell all/.test(ui()), 'You can walk to the sell shop'); T.order('sell'); assert.equal(T.S.gc, 109); T.order('buy:radish'); assert.ok(!T.S.seeds.radish); p.key('Escape'); T.goTo(-4.6, shopAt + 1.4, { shop: 'shop' }); walk(80); assert.ok(T.at() === 'shop' && /Seed Shop/.test(ui())); T.order('buy5:radish'); assert.equal(T.S.seeds.radish, 5); p.key('a'); walk(20); p.key('a', true); assert.ok(!/cg-card/.test(ui()), 'Walking away closes the shop'); T.hop('tools'); T.S.gc += 40; p.key('e'); p.key('e', true); assert.ok(/Tool Shop/.test(ui())); T.order('buy:can'); assert.equal(T.S.tools.can, 20); T.S.gc = 100; T.S.tools = {}; T.S.pick = 'radish';
    // Into the garden and plant while you walk; every bed can be reached
    T.hop('garden'); walk(1); for (let i = 0; i < 16; i++) { const b = Math.floor(i / 4) * C.GRID + i % 4; T.hop(['garden', 'bag', 'tools'][i % 3]); T.goTo((i % 4 - 1.5) * 1.55, (Math.floor(i / 4) - 1.5) * 1.55, { i: b }); T.S.seeds.radish = 1; delete T.S.beds[b]; walk(200); assert.ok(T.S.beds[b], `Bed ${b} can be reached`); } T.S.beds = {}; T.S.seeds = { radish: 9 }; T.hop('garden'); p.key('e'); p.key('w'); walk(26); p.key('w', true); p.key('e', true); assert.equal(Object.keys(T.S.beds).length, 4, 'Hold E and walk: a whole row is planted'); { const y = T.me.y; p.key(' '); walk(4); assert.ok(T.me.y > y + 0.3, 'Jump'); walk(30); assert.equal(T.me.y, 0); }
    // You can never leave the place or get stuck, whatever you press
    for (const size of [4, 8, 16]) { T.S.size = size; T.hop('garden'); const R = dice(size), K = ['w', 'a', 's', 'd', ' ', 'q']; for (let i = 0; i < 500; i++) { const k = K[Math.floor(R() * 6)]; p.key(k); walk(6); p.key(k, true); assert.ok(Number.isFinite(T.me.x + T.me.z) && Math.abs(T.me.x) < size * 0.775 + 9.5 && Math.abs(T.me.z) < size * 0.775 + 9.5, 'inside the place'); } T.goTo(0, -(size * 1.55 / 2 + 5.2), null); } T.S.size = 4; T.S.gc = 1200; p.key('Escape'); T.order('grow'); assert.ok(/5 × 5 beds/.test(ui()) && /1,000/.test(ui())); T.order('land'); assert.equal(T.S.size + ',' + T.S.gc, '5,200', 'Bigger garden, bought anywhere'); assert.ok(/2,500/.test(ui()), 'The next step costs more'); T.order('close'); T.S.size = 4; T.S.beds = {}; T.S.seeds = {}; T.S.bag = []; T.S.gc = 100; T.hop('garden');
    T.order('special'); T.order('own:robot'); assert.ok(!T.S.own.robot, 'Without coins nothing is bought'); p.w.wallet = 400000; T.order('own:robot'); assert.equal(p.w.wallet, 400000, 'The first tap only asks'); T.order('own:robot'); assert.equal(p.w.wallet, 250000); assert.equal(T.S.own.robot, 1); T.order('own:robot'); assert.equal(p.w.wallet, 250000, 'Nothing is paid twice'); T.order('own:tree'); T.order('own:tree'); assert.equal(p.w.wallet, 150000); assert.ok(JSON.parse(p.store.cube_garden_save).own.robot, 'Bought things are saved at once');
    // The page: taps, keys, all weathers, all plants, big garden: only real numbers go to the 3D card
    T.order('close'); T.hop('shop'); T.order('buy:radish'); T.hop('garden'); const cv = p.els['canvas-cubegarden'], beds = () => Object.keys(T.S.beds).length; T.draw(); cv.fire('pointerdown', { clientX: 390, clientY: 200 }); cv.fire('pointerup', {}); walk(60); assert.equal(beds(), 1, 'A tap on a bed: you walk there and plant'); cv.fire('pointerdown', { pointerType: 'touch', clientX: 100, clientY: 400 }); cv.fire('pointermove', { clientX: 100, clientY: 330 }); { const z = T.me.z; walk(8); assert.ok(T.me.z < z - 0.8, 'The thumb stick walks'); } cv.fire('pointerup', { clientX: 100, clientY: 330 }); { const z = T.me.z; walk(8); assert.equal(T.me.z, z, 'Thumb up: you stop'); } for (const k of ['b', 'Escape', '1', 'x', 'x']) p.key(k);
    Object.assign(T.S, { size: 16, tree: 240, magic: 0 }); for (const k of Object.keys(C.SPECIAL)) T.S.own[k] = 1; C.KINDS.forEach((k, i) => { for (const [j, g] of [[0, 0], [1, 0.5], [2, 9]]) T.S.beds[Math.floor((i * 3 + j) / 8) * C.GRID + (i * 3 + j) % 8] = { k, g: C.CROPS[k][3] * g, wet: j, s: 1, m: j ? [Object.keys(C.MARKS)[i % 5]] : [], left: 1, big: 0 }; }); T.S.spr = [{ i: 0, k: 'spray', left: 99 }, { i: 20, k: 'big', left: 99 }, { i: 40, k: 'mega', left: 99 }]; T.S.bag = [{ k: 'corn', v: 90, m: [] }]; T.hop('bag'); for (const w of ['sun', 'rain', 'night', 'frost', 'rainbow']) { for (let i = 0; i < 8; i++) T.step(0.05); T.sky(w); T.draw(); } for (const c of ['go:shop', 'shop', 'grow', 'go:tools', 'tools', 'special', 'close', 'go:bag', 'bag', 'sell', 'magic', 'shovel', 'go:garden']) T.order(c); T.golden(); assert.deepEqual(p.gone.bad, []); assert.ok(p.gone.draws > 120, `${p.gone.draws} pictures`); assert.equal(p.w.coins.length, 0, 'Garden coins and arcade coins stay apart'); assert.ok(T.S.gc > 2500);
    // Pause, stop, come back: the same garden
    p.reg.cubegarden.togglePause(); assert.ok(p.reg.cubegarden.isPaused()); p.reg.cubegarden.togglePause(); const coins = T.S.gc; p.reg.cubegarden.stop(); assert.ok(!p.reg.cubegarden.isActive()); p.reg.cubegarden.reloadBest(); assert.equal(T.S.gc, coins); assert.equal(T.S.size, 16); p.store.cube_garden_save = ''; p.reg.cubegarden.reloadBest(); assert.equal(T.S.gc, 100, 'Another player has another garden');
    // The account takes the garden that was played last and keeps everything that was bought
    const acc = fs.readFileSync(path.join(ROOT, 'arcade-accounts.js'), 'utf8'); assert.ok(acc.includes("cube_garden_save: ''") && acc.includes("cube_cubegarden_best: '0'")); const m = acc.match(/k === 'cube_garden_save'\) \{[^\n]*\n([\s\S]*?)\n            \} else if/)[1], merge = new Function('a', 'b', `const l = { k: a }, c = { k: b }, merged = {}, k = 'k'; ${m} return merged.k;`), A = JSON.stringify({ t: 5, gc: 1, own: { tree: 1 } }), B = JSON.stringify({ t: 9, gc: 2, own: { robot: 1 } }); assert.deepEqual(JSON.parse(merge(A, B)), { t: 9, gc: 2, own: { tree: 1, robot: 1 } }); assert.equal(merge(A, ''), A); assert.equal(merge('', B), B); assert.equal(merge('', ''), ''); assert.equal(merge('x', B), B);
    const html = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'); for (const id of ['panel-cubegarden', 'cubegarden-stage', 'canvas-cubegarden', 'cubegarden-ui', 'cubegarden-status', 'cubegarden-best', 'btn-cubegarden-pause', 'btn-cubegarden-start']) assert.equal(html.split(`id="${id}"`).length, 2, id); assert.ok(html.indexOf('arcade-mini3d.js') < html.indexOf('arcade-extra-games-u.js') && sw.includes('./arcade-mini3d.js') && sw.includes('./arcade-extra-games-u.js'));
    pass('Cube a Garden: 100 garden coins at the start, 12 plants that need more than a minute, walking, a garden that grows to 16 x 16 for garden coins, seed, tool and sell shop, 6 tools, weather, giants, away time, broken saves, special things from 100000 arcade coins, taps, keys, account rule');
} catch (err) {
    fail('Cube a Garden check', err);
}

try { // Cube Ninja in the rocket vault (vault-ninja-art.js + rocket-vault.html)
    const html = fs.readFileSync(path.join(ROOT, 'rocket-vault.html'), 'utf8'), art = fs.readFileSync(path.join(ROOT, 'vault-ninja-art.js'), 'utf8'), between = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); assert.ok(i > 0 && j > i, `${a} is missing`); return html.slice(i, j); };
    assert.ok(html.indexOf('vault-ninja-art.js?v=') < html.indexOf('const arenaCanvas =') && fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes('./vault-ninja-art.js'));
    const bad = [], calls = { n: 0 }, ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient/.test(k) ? (...a) => { if (a.some((v) => !Number.isFinite(v))) bad.push(`${k} ${a}`); return { addColorStop() {} }; } : (...a) => { calls.n++; if (a.some((v) => typeof v === 'number' && !Number.isFinite(v))) bad.push(`${k} ${a}`); }), set: (t, k, v) => { t[k] = v; return true; } });
    const canvas = () => ({ width: 980, height: 440, getContext: () => ctx, addEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 980, height: 440 }) }), arena = canvas(), coins = [], store = {}, W = { Math, console, setTimeout() {}, requestAnimationFrame() {}, localStorage: { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } } }; W.window = W; W.addEventListener = () => {};
    W.document = { getElementById: (id) => (id === 'cosmic-arena-canvas' ? arena : null), createElement: canvas, querySelector: () => null, addEventListener() {}, body: { classList: { contains: () => false } } }; vm.createContext(W); vm.runInContext(art, W);
    vm.runInContext(`let partyMode = false, warpDrive = false, bgCtx = null, bgCanvas = null, stars = []; const VAULT_BEST_KEY = 'best'; const addCoins = (n) => globalThis.coins.push(n), playSpaceTone = () => {}, showVaultToast = () => {}, appendTerminalLine = () => {}, syncWalletUI = () => {};\n` + between('        const arenaCanvas =', '        // 3.5 SHARED PLAYER') + between('        let vaultLastFrame', "        // Register Offline App") + `\nspawnHyperCube(0); globalThis.N = { start: startCubeNinja, frame: animateVault, slice: sliceItemAt, press: pressHyperCube, get items() { return launchedItems; }, get halves() { return slicedHalves; }, get on() { return ninjaActive; }, get score() { return ninjaScore; }, get lives() { return ninjaLives; }, get slow() { return ninjaSlow; }, get party() { return ninjaParty; }, set party(v) { ninjaParty = v; }, get drops() { return ninjaDroppedCount; }, get sliced() { return ninjaSlicedTotal; }, wave: spawnFruitNinjaWave };`, Object.assign(W, { coins }));
    const N = W.N, A = W.NinjaArt; let now = 100; const run = (n) => { for (let i = 0; i < n; i++) N.frame(now += 16.7); };
    // Every puzzle can be cut in every direction: two halves, and no piece of a half on the wrong side
    for (const kind of Object.keys(A.KINDS)) for (let k = 0; k < 40; k++) { const b = A.body(kind), a = k * 0.31, h = A.cut(b, a, 0.05); assert.equal(h.length, 2); for (const q of h) { assert.ok(q.solid.filter((f) => f.inside).length === 1, `${kind}: you must see the inside`); for (const f of q.solid) for (const p of f.poly) { const y = -Math.sin(a) * (b.m[0] * p[0] + b.m[1] * p[1] + b.m[2] * p[2]) + Math.cos(a) * (b.m[3] * p[0] + b.m[4] * p[1] + b.m[5] * p[2]); assert.ok((y - 0.05) * q.dir > -1e-6, `${kind}: a piece is on the wrong side`); } } }
    run(3); N.start(); const t0 = now; N.frame(now + 5); N.frame(now + 9); assert.ok(N.on); // a fast screen does not make the game faster
    let cut = 0; const seen = new Set(); for (let k = 0; k < 9000 && N.on; k++) { run(1); for (const i of N.items.slice()) if (!i.sliced && i.kind === 'cube' && i.y < 260) { seen.add(i.look); const s = N.score; N.slice(i, k * 0.7); cut++; if (i.look === 'gold') assert.ok(N.score - s >= 60); if (i.look === 'ice') assert.ok(N.slow > 200); if (i.look === 'party') assert.ok(N.party > 300); } } assert.ok(N.on && N.sliced === cut && cut > 90, `Everything cut, still in the game: ${cut}`); assert.ok(N.drops === 0 && seen.size >= 9, [...seen].join());
    N.party = 9999; const before = N.drops; run(900); assert.equal(N.drops, before, 'At a party a drop is free'); assert.ok(N.items.every((i) => i.kind === 'cube' || !i.party)); N.party = 0; run(3000); assert.ok(!N.on, 'Without cutting the game ends'); assert.ok(N.drops > 4 && Number(store.best) > 900 && coins.length); N.start(); for (let k = 0; k < 3; k++) N.slice({ kind: 'bomb', x: 300, y: 200, r: 26, vx: 0, vy: 0 }, 0); assert.ok(!N.on && N.lives === 0); run(30); assert.deepEqual(bad.slice(0, 3), []); assert.ok(calls.n > 50000 && t0);
    pass(`Cube Ninja: ${Object.keys(A.KINDS).length} real 3D puzzles, clean cuts in every direction, gold, ice and party cubes, bombs, the same speed on every screen`);
} catch (err) {
    fail('Cube Ninja', err);
}

try { // Gobblox Escape (arcade-extra-games-v.js)
    const p = mini3dPage(['arcade-extra-games-v.js']), O = p.w.CubeGobblox, T = O._test, { cellOf, at } = O, STEP = 1 / 60, walk = (S, s, i = {}) => { for (let k = 0; k < s * 60; k++) O.step(S, STEP, i); };
    // 400 mazes: all different, every corner can be reached, three keys far apart, a way to the gate, no dead ends
    const seen = new Set(); for (let n = 0; n < 400; n++) { const S = O.make(n * 7919 + 1, 1 + n % 12, n % 3), f = O.field(S, ...S.start); seen.add(S.g.join('')); assert.ok(S.open.every(([x, y]) => f[y * S.n + x] >= 0), `Maze ${n} has a closed corner`); assert.equal(S.keys.length, 3); assert.equal(S.stars.length, 12); assert.equal(S.g[S.n + S.gate[0]], 0); assert.ok(S.open.every(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !S.g[(y + b) * S.n + x + a]).length > 1), `Maze ${n} has a dead end`); assert.ok(S.keys.every((k, i) => S.keys.every((q, j) => i === j || Math.hypot(k.x - q.x, k.z - q.z) > 5))); } assert.ok(seen.size > 398, 'The maze is new every time');
    // A bot walks to the keys and the gate. Alone it always wins; on Easy it wins nearly always with Gobblox behind it
    const play = (S) => { let to = '', f = null; for (let k = 0; k < 60 * 240 && !S.done && !S.over; k++) { const q = S.p, i = cellOf(q.x), j = cellOf(q.z), key = S.keys.find((o) => !o.got), goal = key ? [cellOf(key.x), cellOf(key.z)] : [S.gate[0], 1]; if (to !== goal.join()) { to = goal.join(); f = O.field(S, ...goal); } let b = [i, j], v = 1e9; if (j === 0) b = [i, 0]; else if (i === goal[0] && j === goal[1]) b = key ? b : [i, 0]; else for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = f[(j + c) * S.n + i + a]; if (e >= 0 && e < v) { v = e; b = [i + a, j + c]; } } const x = at(b[0]) - q.x, z = at(b[1]) - q.z, l = Math.hypot(x, z) || 1; O.step(S, STEP, { x: x / l, z: z / l }); S.fx.length = 0; for (const m of S.mobs) assert.ok(m.up || !O.wallAt(S, cellOf(m.x), cellOf(m.z)), 'Gobblox walks through a wall'); } return S; };
    for (let n = 0; n < 9; n++) { const S = O.make(n * 31 + 5, 1 + n, n % 3); S.mobs = []; assert.ok(play(S).done, `Maze ${n} must be possible`); assert.ok(S.points >= 600); } let won = 0; for (let n = 0; n < 12; n++) won += play(O.make(n * 77 + 3, 1 + n % 6, 0)).done; assert.ok(won >= 10, `Easy must be easy: ${won} of 12`);
    // The gadgets. Speed coil: faster, but it gets empty
    const hall = () => { for (let s = 1; ; s++) { const S = O.make(s, 5, 1); for (const [x, y] of S.open) if (y > 1 && [1, 2, 3, 4, 5].every((k) => x + k < S.n - 1 && !S.g[y * S.n + x + k]) && S.g[(y - 1) * S.n + x] && S.g[y * S.n + x - 1]) { S.mobs = []; S.keys.forEach((k) => { k.x = k.z = -99; }); S.stars = []; Object.assign(S.p, { x: at(x), z: at(y), tool: 9 }); S.wallAt = [x, y]; return S; } } };
    let S = hall(), x0 = S.p.x; walk(S, 1, { x: 1 }); const slow = S.p.x - x0; S = hall(); S.p.tool = 0; walk(S, 1, { x: 1 }); assert.ok(S.p.x - x0 > slow * 1.6, 'The speed coil is fast'); S.p.run = 0.01; walk(S, 0.2, { x: -1 }); assert.ok(S.p.tired && S.p.run < 0.1); walk(S, 4); assert.ok(!S.p.tired && S.p.run > 0.4);
    // Jump coil: only with it you get on top of a wall
    S = hall(); walk(S, 0.05, { jump: true }); let high = 0; for (let k = 0; k < 90; k++) { walk(S, STEP, { z: -1 }); high = Math.max(high, S.p.y); } assert.ok(high < 1.4 && S.p.y === 0, 'A normal jump is low'); S = hall(); S.p.tool = 1; walk(S, STEP, { z: -1, jump: true }); walk(S, 1, { z: -1 }); assert.ok(Math.abs(S.p.y - O.HIGH) < 0.01 || S.p.z < at(S.wallAt[1] - 1), 'The jump coil lands on the wall');
    // Portals: two on walls, not on the floor, and you come out of the other one
    S = hall(); S.p.tool = 2; assert.match(O.use(S, 0, 1.4), /side of a wall/); assert.equal(O.use(S, 0, 0), ''); assert.match(O.use(S, 0, 0), /other portal/); assert.equal(O.use(S, -Math.PI / 2, 0), ''); const [A, B] = S.portals; assert.ok(A && B && A.nz === 1 && B.nx === -1); walk(S, 0.6, { z: -1 }); assert.ok(S.fx.includes('warp') && Math.hypot(S.p.x - B.x, S.p.z - B.z) < 3.5, 'Through the portal'); assert.equal(O.under(S, S.p.x, S.p.z), 0);
    // Balloon: very high, you see the whole maze, then you fall and are dizzy; three in a maze
    S = hall(); S.p.tool = 3; O.use(S, 0, 0); high = 0; for (let k = 0; k < 420; k++) { walk(S, STEP); high = Math.max(high, S.p.y); } assert.ok(high > 24 && high < 28, `So high: ${high}`); assert.ok(S.seen.every(Boolean)); let dizzy = 0; for (let k = 0; k < 300; k++) { walk(S, STEP, { x: 1 }); if (S.p.dizzy > 0) dizzy++; } assert.ok(dizzy > 50 && dizzy < 70, `One second dizzy: ${dizzy}`); assert.equal(S.balloons, 2); for (let k = 0; k < 2; k++) { O.use(S, 0, 0); O.use(S, 0, 0); } assert.match(O.use(S, 0, 0), /No more balloons/);
    // The cube gun: 15 hits, never through a wall, not faster than its reload; then the monster is gone and you can go out
    S = hall(); S.p.tool = 4; S.safe = 99; { const m = { x: S.p.x + 8, y: 0, z: S.p.z, k: 0, yaw: 0, hunt: 0, goal: null, gulp: 0, wait: 99, up: false, hop: 0, step: 0, hp: O.LIFE, hurt: 0 }; S.mobs = [m]; assert.equal(O.LIFE, 15); assert.equal(O.GUN, 1000); for (let k = 0; k < 14; k++) { O.use(S, -Math.PI / 2, 0.02); O.use(S, -Math.PI / 2, 0.02); assert.equal(m.hp, 14 - k, 'One hit for one shot'); walk(S, 0.35); m.wait = 99; } assert.equal(S.mobs.length, 1); O.use(S, Math.PI / 2, 0); assert.equal(m.hp, 1, 'A shot at a wall hits nobody'); walk(S, 0.35); O.use(S, -Math.PI / 2, 0.02); assert.equal(S.mobs.length, 0, 'The 15th hit ends it'); assert.ok(S.fx.includes('dead')); walk(S, 1); }
    // Nobody stays on the walls for ever: he climbs up. Then: gulp, one heart less, the keys stay
    S = O.make(9, 2, 1); { const [x, y] = [S.start[0], S.n - 1]; Object.assign(S.p, { x: at(x), y: O.HIGH, z: at(y) - 1, peak: O.HIGH }); S.mobs[0].x = at(S.start[0]); S.mobs[0].z = at(S.start[1]); S.got = 2; walk(S, 4.5); assert.equal(S.hearts, 3); assert.ok(!S.mobs[0].up); walk(S, 6); assert.ok(S.fx.includes('climb')); assert.equal(S.hearts, 2); assert.equal(S.got, 2); assert.equal(S.p.y, 0); assert.ok(S.safe > 0 || S.hearts === 2); S.hearts = 1; for (let k = 0; k < 9 && !S.over; k++) { S.safe = 0; Object.assign(S.mobs[0], { x: S.p.x, z: S.p.z, y: 0, wait: 0, up: false }); walk(S, 0.1); } assert.ok(S.over); }
    // The page: three ways to play, gadgets with the keys, pause, win with coins, lose and try again, all five looks painted
    const ui = p.els['gobblox-ui']; assert.match(ui.innerHTML, /Gobblox Escape/); assert.equal(ui.innerHTML.split('data-g="mode:').length, 4); p.reg.gobblox.start(); assert.ok(p.reg.gobblox.isActive() && T.level === 1); p.key('3'); assert.equal(T.S.p.tool, 2); p.key('4'); p.key('f'); T.tick(0.05); assert.equal(T.S.balloons, 2); assert.match(ui.innerHTML, /<em>2<\/em>/); p.key('f'); p.key('p'); assert.ok(p.reg.gobblox.isPaused()); assert.match(ui.innerHTML, /GO ON/); p.key('p'); assert.ok(!p.reg.gobblox.isPaused());
    const goOut = () => { const s = T.S; s.mobs = []; s.got = 3; s.p.fly = 0; Object.assign(s.p, { x: at(s.gate[0]), y: 0, z: 1.6, vy: 0 }); T.tick(0.05); }; for (let n = 0; n < 5; n++) { T.draw(); T.S.portals = [{ x: 3, z: 4.5, nx: 1, nz: 0 }, { x: 3, z: 7.5, nx: 1, nz: 0 }]; for (let k = 0; k < 4; k++) { T.order(`tool:${k}`); T.tick(0.05); T.draw(); } goOut(); assert.equal(T.end, 'win'); assert.match(ui.innerHTML, /You are out/); T.draw(); T.order('next'); assert.equal(T.level, n + 2); } assert.equal(p.w.coins.length, 5); assert.equal(p.w.coins[0], 45); assert.equal(p.store.cube_gobblox_normal_best, '6'); assert.ok(Number(p.store.cube_gobblox_best) >= 1500); assert.deepEqual(p.gone.bad, []);
    // The gun costs 1000 coins, asks first, and stays yours
    p.w.wallet = 999; T.order('tool:4'); assert.ok(T.S.p.tool !== 4 && p.w.wallet === 999, 'Not enough coins'); p.w.wallet = 1500; p.key('5'); assert.ok(p.w.wallet === 1500 && T.S.p.tool !== 4, 'It asks first'); p.key('5'); assert.equal(p.w.wallet, 500); assert.equal(T.S.p.tool, 4); assert.equal(p.store.cube_gobblox_gun_best, '1'); T.order('tool:0'); p.key('5'); assert.ok(p.w.wallet === 500 && T.S.p.tool === 4, 'You pay once'); T.tick(0.05); p.key('f'); T.draw(); T.tick(0.05); T.draw(); assert.match(ui.innerHTML, /gb-foe/); assert.deepEqual(p.gone.bad, []);
    T.S.hearts = 1; T.S.safe = 0; Object.assign(T.S.mobs[0] || {}, { x: T.S.p.x, z: T.S.p.z, wait: 0 }); T.tick(0.05); assert.equal(T.end, 'lost'); assert.match(ui.innerHTML, /BURP/); assert.equal(p.w.coins.length, 5); T.order('again'); assert.equal(T.level, 6); p.reg.gobblox.stop(); assert.ok(!p.reg.gobblox.isActive()); assert.match(ui.innerHTML, /Normal • level 6/); T.draw();
    const html = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'); for (const id of ['panel-gobblox', 'gobblox-stage', 'canvas-gobblox', 'gobblox-ui', 'gobblox-status', 'gobblox-best', 'btn-gobblox-pause', 'btn-gobblox-start']) assert.equal(html.split(`id="${id}"`).length, 2, id); assert.ok(html.indexOf('arcade-mini3d.js') < html.indexOf('arcade-extra-games-v.js') && fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes('./arcade-extra-games-v.js'));
    pass('Gobblox Escape: 400 new mazes all possible, 4 gadgets and a gun for 1000 coins (15 hits), a monster that climbs, coins, 5 looks painted');
} catch (err) {
    fail('Gobblox Escape', err);
}

try { // Bonk the Dummy (arcade-extra-games-x.js)
    const p = mini3dPage(['arcade-extra-games-x.js']), C = p.w.BonkDummy, T = C._test, K = C.KINDS; assert.equal(K.length, 17); assert.ok(K.every((k) => C.GADGETS[k].length === 6)); assert.equal(K.filter((k) => !C.GADGETS[k][2]).join(), 'poke,pillow,balloon,pie');
    K.forEach((k, i) => { if (i > 4) assert.ok(C.GADGETS[k][2] > C.GADGETS[K[i - 1]][2] && C.GADGETS[k][3] > C.GADGETS[K[i - 1]][3], `${k}: a better gadget costs more and does more`); });
    // The bar: nothing can empty it in less than 90 seconds, not even everything at once; a new dummy has more cotton
    for (const lv of [1, 5, 40]) { const R = C.newRound(lv); let s = 0; while (R.hp > 0 && s < 999) { for (let i = 0; i < 20; i++) { C.wait(R, 0.05); for (const k of K) C.knock(R, k, 1e6); } s++; } assert.ok(s >= 90 && s < 100, `Dummy ${lv}: ${s} s with endless power`); assert.ok(C.full(lv + 1) > C.full(lv)); }
    { const R = C.newRound(9); R.purse = 1e9; const d = [1, 2, 3, 4, 5].map(() => C.knock(R, 'pie', 100).d); assert.ok(d[1] === 100 && d[4] < d[2] && d[2] < d[0], 'The same gadget again is boring'); assert.equal(C.knock(R, 'pillow', 100).d, 100); }
    // The dummy stands, flies, stays in one piece and in the room, and stands up again
    { const D = C.doll(), run = (n, f) => { for (let i = 0; i < n; i++) C.swing(D, f); }, safe = (m) => { for (const k of C.POINTS) { const q = D.p[k]; assert.ok(Number.isFinite(q.x + q.y + q.z) && Math.abs(q.x) <= C.ROOM.x && q.y >= 0 && q.y <= C.ROOM.y && q.z >= C.ROOM.z0 && q.z <= C.ROOM.z1, `${m}: ${k} left the room`); } const h = D.p.head, c = D.p.chest; assert.ok(Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z) < 1.1, `${m}: in one piece`); }; run(600); assert.ok(D.p.head.y > 1.3 && Math.abs(D.p.head.x) < 0.2, 'It stands'); const roll = dice(5); for (let i = 0; i < 80; i++) { D.limp = 1; C.shove(D, roll() * 60 - 30, roll() * 40 - 10, roll() * 40 - 20); for (let j = 0; j < 12; j++) { run(2); safe(`shove ${i}`); } } D.limp = 0; run(900); assert.ok(D.p.head.y > 1.25 && D.p.foL.y < 0.3 && Math.abs(D.p.hip.x) < 0.4, `It stands up again (${D.p.head.y})`); }
    // The page: free gadgets, buying with two taps, no coins no gadget, saved
    const ui = p.els['bonkdummy-ui'], run = (s) => { for (let i = 0; i < s * 20; i++) T.tick(0.05); }; assert.match(ui.innerHTML, /PLAY/); T.order('pie'); assert.equal(T.R.hp, T.R.most, 'Nothing happens before the start'); p.reg.bonkdummy.start(); assert.ok(p.reg.bonkdummy.isActive()); T.order('glove'); T.order('glove'); assert.ok(!T.mine().has('glove'), 'Without coins nothing is bought'); p.w.wallet = 700; T.order('glove'); assert.equal(p.w.wallet, 700, 'The first tap only asks'); T.order('glove'); assert.equal(p.w.wallet, 200); assert.ok(T.mine().has('glove')); assert.equal(p.store.cube_bonk_own, 'glove'); run(3);
    // Every gadget reaches the dummy, is painted, and is over after a few seconds
    p.store.cube_bonk_own = K.slice(4).join(); p.reg.bonkdummy.reloadBest(); assert.equal(T.mine().size, 17);
    for (const k of K.slice(1)) { T.idle(); T.R = C.newRound(30); T.R.purse = 1e9; run(0.5); for (const q of K) T.cool[q] = 0; let gone = 0; for (let n = 0; n < 4 && !gone; n++) { T.cool[k] = 0; assert.ok(T.fire(k), `${k} works`); if (!n) assert.ok(!T.fire(k), `${k} needs a pause`); for (let i = 0; i < 100; i++) { T.tick(0.05); if (i % 6 === 0) T.draw(); } gone = T.R.most - T.R.hp; } assert.ok(gone >= C.GADGETS[k][3] * 0.3, `${k} must reach the dummy (${gone})`); assert.ok(!T.field, `${k} is over`); assert.ok(T.D.p.head.y > 0 && Number.isFinite(T.D.p.head.x)); }
    assert.deepEqual(p.gone.bad, []); assert.ok(p.gone.draws > 3000);
    // Fingers: a tap pokes, a drag lifts it
    T.idle(); T.R = C.newRound(3); run(1); T.draw(); const cv = p.els['canvas-bonkdummy'], c = { clientX: 390, clientY: 270 }; let hit = null; for (let y = 200; y < 420 && !hit; y += 10) { cv.fire('pointerdown', { clientX: 390, clientY: y }); if (T.R.hp < T.R.most) hit = y; else cv.fire('pointerup', { clientX: 390, clientY: y }); } assert.ok(hit, 'A tap pokes it'); cv.fire('pointermove', { clientX: 390, clientY: 60 }); run(1); assert.ok(T.D.p.chest.y > 1.5, 'You can lift it'); cv.fire('pointerup', c); run(5); assert.ok(T.D.p.chest.y < 1.5, 'It comes down');
    // Out of cotton: coins once, then the next dummy with more cotton
    T.idle(); T.R = C.newRound(3); T.R.hp = 5; T.R.purse = 99; for (let n = 0; n < 6 && !T.finish; n++) { T.cool.pie = 0; T.fire('pie'); run(1); } assert.ok(T.finish > 0); assert.equal(p.w.coins.join(), '76'); run(4); assert.equal(T.R.level, 4); assert.equal(T.R.hp, T.R.most); assert.equal(p.store.cube_bonk_level_best, '4'); assert.equal(p.store.cube_bonkdummy_best, '3'); T.draw();
    // A real child with only the free gadgets: long, but it ends
    T.idle(); T.R = C.newRound(1); let s = 0; while (!T.finish && s < 900) { for (const k of ['pillow', 'pie', 'balloon']) T.fire(k); run(1); s++; } assert.ok(s > 90 && s < 600, `The first dummy with free gadgets: ${s} s`);
    p.key('2'); p.key(' '); p.key('p'); assert.ok(p.reg.bonkdummy.isPaused()); const h = T.R.hp; T.order('pie'); assert.equal(T.R.hp, h); p.reg.bonkdummy.togglePause(); p.reg.bonkdummy.stop(); assert.ok(!p.reg.bonkdummy.isActive()); const html = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'); for (const id of ['panel-bonkdummy', 'bonkdummy-stage', 'canvas-bonkdummy', 'bonkdummy-ui', 'bonkdummy-status', 'bonkdummy-best', 'btn-bonkdummy-pause', 'btn-bonkdummy-start']) assert.equal(html.split(`id="${id}"`).length, 2, id); assert.ok(html.indexOf('arcade-mini3d.js') < html.indexOf('arcade-extra-games-x.js') && fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes('./arcade-extra-games-x.js'));
    pass(`Bonk the Dummy: 17 gadgets all reach the toy, at least 90 seconds a dummy (free gadgets: ${s} s), buying, saving, dragging, all pictures`);
} catch (err) {
    console.error(err); fail('Bonk the Dummy check: ' + err.message);
}

try { // Cube Smash Fest (arcade-extra-games-y.js): block physics, 60 levels, a robot wins every one
    const p = mini3dPage(['arcade-extra-games-y.js']), C = p.w.SmashFest, T = C._test; assert.equal(C.COUNT, 60); assert.equal(C.BALLS.length, 60); const need = [];
    for (let n = 0; n < 60; n++) {
        const W = C.open(n), all = W.bodies.filter((b) => b.piece), F = W.bodies.filter((b) => b.kind === 'floor' && !b.guard); assert.equal(new Set(all.map((b) => b.uid)).size, W.total); assert.ok(W.total >= 6 && W.total <= 40, `Level ${n + 1}: ${W.total} pieces`);
        // Nobody shoots: every tower stands, also on the platforms that move
        for (const b of all) b.sleep = false; for (let i = 0; i < 100; i++) C.step(W); assert.equal(W.lost, 0, `Level ${n + 1} (${W.L.name}) must stand by itself`); assert.ok(!W.events.length, `Level ${n + 1}: nothing breaks by itself`); assert.ok(all.every((b) => F.some((f) => b.p[1] > f.p[1])), `Level ${n + 1}: all pieces stay up`);
        let r = null; for (let seed = 1; seed < 7; seed++) { r = C.robot(n, C.BALLS[n], seed); if (!r.left) break; } assert.equal(r.left, 0, `Level ${n + 1} (${W.L.name}) must be possible with ${C.BALLS[n]} balls`); need.push(r.used);
    }
    { const key = (n) => { const L = C.build(n); return JSON.stringify([L.list, L.floors]); }; assert.equal(new Set(Array.from({ length: 60 }, (_, n) => key(n))).size, 60, 'All levels are different'); }
    // The page: a tap shoots, a level is won, stars, coins once, the next level; closed levels stay closed
    const ui = p.els['smashfest-ui'], cv = p.els['canvas-smashfest'], run = (s) => { for (let i = 0; i < s * 30; i++) T.tick(1 / 30); }; assert.match(ui.innerHTML, /PLAY/); assert.equal(T.fire(0, 1, 0), false, 'No shot before the start'); p.reg.smashfest.start(); assert.ok(p.reg.smashfest.isActive() && T.cur === 0); T.draw();
    const b0 = T.balls; cv.fire('pointerdown', { clientX: 390, clientY: 230 }); T.draw(); cv.fire('pointermove', { clientX: 390, clientY: 215 }); assert.equal(T.balls, b0, 'Aiming costs nothing'); cv.fire('pointerup', { clientX: 390, clientY: 215 }); assert.equal(T.balls, b0 - 1); run(2); assert.ok(C.left(T.W) < T.W.total, 'The shot hits the pyramid'); const clear = () => { for (const b of T.W.bodies) if (b.piece) { b.p[1] = -3; b.sleep = false; } run(1.5); };
    clear(); assert.equal(T.state, 'won'); assert.equal(p.w.coins.join(), '15'); assert.equal(p.store.cube_smashfest_level_best, '2'); assert.equal(p.store.cube_smashfest_stars[0], '3'); assert.equal(T.bag.bomb, 2, 'Three stars give a gift'); T.order('to:7'); assert.equal(T.cur, 0, 'A closed level stays closed'); T.order('next'); assert.equal(T.cur, 1); T.order('to:0'); clear(); assert.equal(p.w.coins.join(), '15,3', 'The big reward comes once');
    // Out of balls: lost, one more ball on the next try; bomb, triple and mega balls cost no ball
    T.order('to:1'); T.balls = 1; assert.ok(T.fire(9, 3, 0)); run(9); assert.equal(T.state, 'lost'); T.order('again'); assert.equal(T.state + ',' + T.balls, `play,${C.BALLS[1] + 1}`); const n0 = T.balls; T.order('bomb'); assert.equal(T.power, 'bomb'); run(0.5); assert.ok(T.fire(0, 0.8, 0)); run(2); assert.equal(T.balls, n0); assert.equal(T.bag.bomb, 1 + (p.store.cube_smashfest_stars[0] === '3' ? 1 : 0)); T.order('triple'); assert.ok(T.fire(0, 0.8, 0)); assert.equal(T.W.bodies.filter((b) => b.kind === 'small').length, 3); run(1); T.meter = 3; T.order('mega'); assert.equal(T.power, '', 'MEGA must be full first'); T.meter = 25; T.order('mega'); assert.equal(T.power, 'mega'); assert.ok(T.fire(0, 0.8, 0)); assert.equal(T.balls, n0); run(1);
    // Every level is painted with real numbers, before and after a shot
    p.store.cube_smashfest_level_best = '60'; for (let n = 0; n < 60; n++) { T.load(n); T.draw(); T.balls = 5; T.fire(0, 0.9, 0); run(0.7); T.draw(); } assert.deepEqual(p.gone.bad, []); assert.ok(p.gone.draws > 1500); T.load(59); clear(); assert.equal(T.state, 'won'); assert.match(ui.innerHTML, /You smashed them all/); T.order('next'); assert.match(ui.innerHTML, /Choose a level/); T.order('close');
    T.load(3); p.key('ArrowLeft'); T.draw(); const k0 = T.balls; p.key(' '); assert.equal(T.balls, k0 - 1, 'Space shoots'); p.key('p'); assert.ok(p.reg.smashfest.isPaused()); p.reg.smashfest.togglePause(); p.reg.smashfest.stop(); assert.ok(!p.reg.smashfest.isActive());
    const html = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'); for (const id of ['panel-smashfest', 'smashfest-stage', 'canvas-smashfest', 'smashfest-ui', 'smashfest-status', 'smashfest-best', 'btn-smashfest-pause', 'btn-smashfest-start']) assert.equal(html.split(`id="${id}"`).length, 2, id); assert.ok(html.indexOf('arcade-mini3d.js') < html.indexOf('arcade-extra-games-y.js') && fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes('./arcade-extra-games-y.js')); assert.ok(!fs.readFileSync(path.join(ROOT, 'arcade-extra-games-e.js'), 'utf8').includes("'smashfest'"), 'The old flat game is gone');
    pass(`Cube Smash Fest: 60 levels stand by themselves, a robot clears every level (${Math.min(...need)} to ${Math.max(...need)} balls), stars, gifts, bomb, triple and mega balls, all pictures`);
} catch (err) {
    console.error(err); fail('Cube Smash Fest check: ' + err.message);
}

try { // Cube Obby (arcade-extra-games-w.js): 88 stages, a bot must finish every one; then the page
    const p = mini3dPage(['arcade-extra-games-w.js']), O = p.w.CubeObby, T = O._test; assert.equal(O.COUNT, 88); assert.equal(new Set(O.LIST.map((l) => l.k)).size, Object.keys(O.KINDS).length, 'Every obstacle is used'); assert.ok(Object.keys(O.KINDS).length >= 70);
    for (let n = 0; n < 88; n++) { const S = O.stageAt(n); if (n) { const q = O.stageAt(n - 1).end; assert.ok(Math.abs(q.x - S.start.x) + Math.abs(q.y - S.start.y) < 1e-9 && Math.abs(q.z - 2 - S.start.z) < 1e-9, 'The end of a stage is the start of the next one'); assert.ok(S.k !== O.stageAt(n - 1).k, 'Two stages in a row are different'); } }
    { const old = new Set(O.LIST.slice(0, 40).map((l) => l.k)); assert.ok(O.LIST.slice(40).every((l) => !old.has(l.k)) && new Set(O.LIST.slice(40).map((l) => l.k)).size === 48, 'The 48 newer stages are all new'); }
    // Standing still at a start is safe, for a whole minute, in every stage; walking off the edge is a fall
    for (let n = 0; n < 88; n++) { const S = O.stageAt(n), a = O.spawn(S); for (let t = 0; t < 60; t += O.STEP) O.step(S, a, t, O.STEP, 0, 0, false, true); assert.ok(!a.dead && !a.done && Math.abs(a.y - S.start.y) < 0.01, `Stage ${n + 1}: the checkpoint is safe`); for (let t = 0; t < 12 && !a.dead; t += O.STEP) O.step(S, a, t, O.STEP, 1, 0, false, true); assert.match(a.dead, /fell/, `Stage ${n + 1}`); }
    // Rocks and other balls stay near the way of their stage (once the boulders rolled high up in the sky, and nobody saw them)
    for (let n = 0; n < 88; n++) { const S = O.stageAt(n); for (const e of S.ents.filter((q) => q.k === 'ball')) { let close = 1e9; for (let t = 0; t < 12; t += 0.05) { const q = e.pos(t); for (const w of S.way) close = Math.min(close, Math.hypot(q[0] - w.x, q[1] - w.y - 0.5, q[2] - w.z)); } assert.ok(close < 3.2, `Stage ${n + 1} (${S.name}): the ball comes to the way (${close.toFixed(1)})`); } }
    // The page: start, walk, jump, fall, come back, next stage, coins only once, map, skip
    const run = (s) => { for (let i = 0; i < s * 20; i++) T.tick(0.05); }, S0 = O.stageAt(0), ui = p.els['obby-ui']; p.reg.obby.start(); assert.ok(p.reg.obby.isActive() && T.cur === 0); p.key('w'); run(0.4); assert.ok(T.p.z < S0.start.z - 1.2, 'W walks forward'); p.key('w', true); run(0.5); const y = T.p.y; p.key(' '); run(0.15); assert.ok(T.p.y > y + 0.6, 'Space jumps'); p.key(' ', true); run(1);
    p.key('d'); run(3); p.key('d', true); run(2); assert.ok(T.falls >= 1); assert.ok(Math.hypot(T.p.x - S0.start.x, T.p.z - S0.start.z) < 3 && T.cur === 0, 'Back at the checkpoint');
    const goal = () => { const S = O.stageAt(T.cur); Object.assign(T.p, { x: S.end.x, y: S.end.y + 0.2, z: S.end.z - 2, vx: 0, vy: 0, vz: 0, on: -1, dead: '', zip: -1 }); run(0.3); }; goal(); assert.equal(T.cur, 1); assert.equal(p.w.coins.join(), '20'); assert.equal(p.store.cube_obby_stage_best, '2'); T.order('to:0'); assert.equal(T.cur, 0); goal(); assert.equal(p.w.coins.join(), '20,3', 'A stage pays only once'); T.order('to:7'); assert.equal(T.cur, 1, 'A closed stage stays closed');
    p.w.wallet = 4000; T.order('skip'); T.order('skip'); assert.equal(T.cur, 1); p.w.wallet = 12000; T.order('skip'); assert.equal(p.w.wallet, 12000, 'The first tap only asks'); T.order('skip'); assert.equal(T.cur + ',' + p.w.wallet, '2,7000'); T.order('map'); assert.match(ui.innerHTML, /Choose a stage/); const z = T.p.z; p.key('w'); run(1); assert.equal(T.p.z, z, 'The map stops the game'); p.key('w', true); T.order('close');
    // Every stage is painted with real numbers; the last stage ends the obby
    p.store.cube_obby_win_best = '1'; p.store.cube_obby_stage_best = '40'; assert.equal(T.reached(), 41, 'Who finished the first 40 stages goes on at 41'); p.store.cube_obby_win_best = '2'; p.store.cube_obby_stage_best = '64'; assert.equal(T.reached(), 65, 'Who finished the first 64 stages goes on at 65'); delete p.store.cube_obby_win_best; p.store.cube_obby_stage_best = '88'; for (let n = 0; n < 88; n++) { T.enter(n, true); for (const w of O.stageAt(n).way.filter((_, i) => i % 3 === 0)) { Object.assign(T.p, { x: w.x, y: w.y, z: w.z }); run(0.1); T.draw(); } } assert.deepEqual(p.gone.bad, []); assert.ok(p.gone.draws > 4000); T.enter(87, true); goal(); assert.ok(T.won && !p.reg.obby.isActive() && /You finished all 88/.test(ui.innerHTML)); assert.ok(p.w.coins.includes(1000)); p.reg.obby.start(); assert.equal(T.cur, 0, 'After the end: from the start'); T.enter(87, true); goal(); assert.equal(p.w.coins.filter((c) => c === 1000).length, 1, 'The big prize only once');
    p.reg.obby.start(); p.reg.obby.togglePause(); assert.ok(p.reg.obby.isPaused()); p.reg.obby.togglePause(); p.reg.obby.stop(); assert.ok(!p.reg.obby.isActive()); const html = fs.readFileSync(path.join(ROOT, 'games.html'), 'utf8'); for (const id of ['panel-obby', 'obby-view', 'canvas-obby', 'obby-ui', 'obby-status', 'obby-best', 'btn-obby-pause', 'btn-obby-start']) assert.equal(html.split(`id="${id}"`).length, 2, id); assert.ok(html.indexOf('arcade-mini3d.js') < html.indexOf('arcade-extra-games-w.js') && fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').includes('./arcade-extra-games-w.js'));
    pass('Cube Obby: 88 different stages with 70 obstacles, safe checkpoints, map, skip, coins only once, all pictures');
} catch (err) {
    fail('Cube Obby', err);
}

try { // Cube Obby, the bot, part 1 of 4: every stage must be possible
    const O = mini3dPage(['arcade-extra-games-w.js']).w.CubeObby; for (let n = 0; n < 88; n += 4) { const S = O.stageAt(n), r = O.solve(S, n * 1.7); assert.ok(r.time > 2 && r.time < 45, `Stage ${n + 1} (${S.name}) must be possible: ${JSON.stringify(r)}`); }
    pass('Cube Obby bot: finishes 22 of the 88 stages (part 1 of 4)');
} catch (err) {
    fail('Cube Obby bot 1', err);
}

try { // Cube Obby, the bot, part 2 of 4: every stage must be possible
    const O = mini3dPage(['arcade-extra-games-w.js']).w.CubeObby; for (let n = 1; n < 88; n += 4) { const S = O.stageAt(n), r = O.solve(S, n * 1.7); assert.ok(r.time > 2 && r.time < 45, `Stage ${n + 1} (${S.name}) must be possible: ${JSON.stringify(r)}`); }
    pass('Cube Obby bot: finishes 22 of the 88 stages (part 2 of 4)');
} catch (err) {
    fail('Cube Obby bot 2', err);
}

try { // Cube Obby, the bot, part 3 of 4: every stage must be possible
    const O = mini3dPage(['arcade-extra-games-w.js']).w.CubeObby; for (let n = 2; n < 88; n += 4) { const S = O.stageAt(n), r = O.solve(S, n * 1.7); assert.ok(r.time > 2 && r.time < 45, `Stage ${n + 1} (${S.name}) must be possible: ${JSON.stringify(r)}`); }
    pass('Cube Obby bot: finishes 22 of the 88 stages (part 3 of 4)');
} catch (err) {
    fail('Cube Obby bot 3', err);
}

try { // Cube Obby, the bot, part 4 of 4: every stage must be possible
    const O = mini3dPage(['arcade-extra-games-w.js']).w.CubeObby; for (let n = 3; n < 88; n += 4) { const S = O.stageAt(n), r = O.solve(S, n * 1.7); assert.ok(r.time > 2 && r.time < 45, `Stage ${n + 1} (${S.name}) must be possible: ${JSON.stringify(r)}`); }
    pass('Cube Obby bot: finishes 22 of the 88 stages (part 4 of 4)');
} catch (err) {
    fail('Cube Obby bot 4', err);
}

try { // Floor Is Lava Room: you can steer while you jump, in every direction, with keys and with two fingers, and a room can be finished
    const { sandbox: sb, getEl } = makeBaseSandbox('floorislava'); let raf = null, now = 1000; const on = {}, win = {}, cv = getEl('canvas-floorislava'); cv.width = 780; cv.height = 480; cv.getContext = () => createMockCtx(); cv.addEventListener = (t, f) => { (on[t] ||= []).push(f); }; cv.getBoundingClientRect = () => ({ left: 0, top: 0, width: 780, height: 480 }); sb.window.addEventListener = sb.addEventListener = (t, f) => { (win[t] ||= []).push(f); };
    sb.performance = { now: () => now }; sb.requestAnimationFrame = (f) => { raf = f; return 1; }; sb.cancelAnimationFrame = () => { raf = null; }; const old = sb.document.getElementById; sb.document.getElementById = (id) => { const e = old(id); if (id === 'panel-floorislava' && e) e.classList.add('active'); return e; };
    sb.ExtraArcadeGames.helpers.getCanvasPoint = (_, e) => ({ x: e.clientX, y: e.clientY });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'arcade-extra-games-m.js'), 'utf8'), sb); const st = () => sb.__getLavaRoomState(), run = (s) => { for (let i = 0; i < s * 60; i++) { now += 1000 / 60; const f = raf; raf = null; if (f) f(now); } }, key = (code, up) => { for (const f of win[up ? 'keyup' : 'keydown'] || []) f({ code, key: code, target: {}, repeat: false, preventDefault() {} }); }, touch = (t, id, x, y) => { for (const f of on['pointer' + t] || []) f({ type: 'pointer' + t, pointerId: id, clientX: x, clientY: y, preventDefault() {} }); };
    const reg = sb.ExtraArcadeGames.registry.floorislava; reg.start(); run(0.2); assert.ok(st().active);
    const DIR = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, sets = [['ArrowRight'], ['ArrowLeft'], ['ArrowUp'], ['ArrowDown'], ['ArrowRight', 'ArrowUp'], ['ArrowRight', 'ArrowDown'], ['ArrowLeft', 'ArrowUp'], ['ArrowLeft', 'ArrowDown']];
    for (const set of sets) for (const late of [false, true]) { reg.start(); st().put(110, 240, 24); run(0.1); const a = { ...st().p }; if (!late) set.forEach((k) => key(k)); key('Space'); run(0.05); if (late) set.forEach((k) => key(k)); run(0.35); const b = st().p, d = set.reduce((q, k) => [q[0] + DIR[k][0], q[1] + DIR[k][1]], [0, 0]); assert.ok(b.z > 45, 'in the air'); for (const [q, w, n] of [[b.x - a.x, d[0], 'x'], [b.y - a.y, d[1], 'y']]) { if (w) assert.ok(q * w > 35, `${set} ${late}: ${n} ${q.toFixed(0)}`); else assert.ok(Math.abs(q) < 3); } key('Space', true); set.forEach((k) => key(k, true)); }
    // one finger runs, the second finger jumps, and the first one goes on steering in the air
    reg.start(); run(0.1); touch('down', 1, 200, 300); touch('move', 1, 260, 300); touch('down', 2, 500, 200); touch('up', 2, 500, 200); run(0.3); { const { p, drag } = st(); assert.ok(p.z > 45 && p.x > 150 && drag && drag.id === 1, `two fingers: ${p.x.toFixed(0)} ${p.z.toFixed(0)}`); const y = p.y; touch('move', 1, 260, 380); run(0.15); assert.ok(st().p.y > y + 12, 'turn in the air'); } touch('up', 1, 0, 0);
    reg.start(); run(0.1); touch('down', 1, 200, 300); touch('up', 1, 200, 300); run(0.1); assert.ok(st().p.z > 30, 'a tap jumps'); run(1); touch('down', 3, 714, 418); run(0.1); assert.ok(st().p.z > 30 && !st().drag, 'the JUMP button'); touch('up', 3, 714, 418);
    // a simple bot gets all keys and leaves two rooms: jump when the next piece of furniture is near
    reg.start(); run(0.1); const held = new Set(), set = (k, v) => { if (v && !held.has(k)) { held.add(k); key(k); } else if (!v && held.has(k)) { held.delete(k); key(k, true); } }; let lost = 0;
    const NEXT = { 0: [1, 2], 1: [0, 2, 3, 4], 2: [0, 1, 3, 5], 3: [1, 2, 4, 5], 4: [3, 5, 6, 1], 5: [3, 4, 6, 2], 6: [4, 5] }; const wayTo = (F, from, to) => { const seen = { [from]: null }, q = [from]; while (q.length) { const c = q.shift(); if (c === to) { let k = to; while (seen[k] !== from && seen[k] !== null) k = seen[k]; return k; } for (const n of NEXT[c]) if (!(n in seen)) { seen[n] = c; q.push(n); } } return to; };
    let from = 0, aim = 0; for (let i = 0; i < 60 * 100 && st().room < 3 && st().active; i++) { const S = st(), F = S.furniture, p = S.p, here = F.findIndex((f) => Math.abs(p.x - f.x) <= f.w / 2 + 8 && Math.abs(p.y - f.y) <= f.d / 2 + 8); if (here >= 0 && p.z <= F[here].h + 1) { from = here; const k = S.keyItems.find((q) => !q.got), goal = k ? F.indexOf(k.f) : 6; aim = goal === here ? here : wayTo(F, here, goal); }
        const T = F[aim], dx = T.x - p.x, dy = T.y - p.y, L = Math.hypot(dx, dy), G = F[from], ex = G.w / 2 - Math.abs(p.x - G.x), ey = G.d / 2 - Math.abs(p.y - G.y); set('ArrowRight', dx > 10); set('ArrowLeft', dx < -10); set('ArrowDown', dy > 10); set('ArrowUp', dy < -10); if (aim !== from && here === from && p.z <= G.h + 1 && Math.min(ex + 8, ey + 8) < 16) { key('Space'); key('Space', true); } lost = Math.max(lost, 3 - S.lives); run(1 / 60); }
    assert.ok(st().room >= 2, `The room can be finished (room ${st().room}, keys ${st().keysGot}/${st().keysNeed}, lives ${st().lives})`); reg.stop();
    pass(`Floor Is Lava Room: steering in the air in 8 directions, by keys, by two fingers and with the JUMP button; a bot leaves the room (room ${st().room})`);
} catch (err) {
    fail('Floor Is Lava Room', err);
}

try { // Games in 3D (arcade-block3d.js): every scene paints with real numbers, a tap on the floor goes to the right place
    const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8'), html = read('games.html'), GAMES = { d: ['jetski'], e: ['sumo'], f: ['dodgeball', 'tennis', 'boxing', 'skate', 'bmx', 'surf'], g: ['gladiator', 'brawler', 'mech'], m: ['trainescape', 'floorislava'], s: ['railswitch', 'polarity', 'orbitsling', 'alchemylab'], i: ['gravity', 'stackjump', 'snakeio', 'draw', 'claw'], l: ['coverrun'], p: ['stuff'], h: ['battleship', 'memory', 'mahjong'], c: ['squidfinal', 'mingle', 'pentathlon', 'ddakji', 'dalgona', 'glassbridge'] }, MOVING = ['pentathlon', 'ddakji', 'glassbridge', 'mech', 'trainescape', 'coverrun', 'stuff', 'polarity', 'orbitsling', 'alchemylab', 'gravity', 'stackjump', 'draw', 'claw'];
    assert.ok(/arcade-block3d\.js\?v=\d+/.test(html) && html.indexOf('arcade-block3d.js') < html.indexOf('arcade-extra-games-d.js'), 'The 3D part loads before the games'); assert.ok(read('sw.js').includes("'./arcade-block3d.js'"));
    for (const [file, ids] of Object.entries(GAMES)) for (const id of ids) {
        const { sandbox: sb, getEl } = makeBaseSandbox(id); let raf = null, now = 1000, depth = 0, count = 0; const on = {}, win = {}, size = new RegExp(`id="canvas-${id}"[^>]*width="(\\d+)" height="(\\d+)"`).exec(html), grad = { addColorStop() {} };
        const make = () => { const T = { globalAlpha: 1, createLinearGradient: () => grad, createRadialGradient: () => grad, measureText: (t) => ({ width: String(t).length * 7 }), setLineDash() {}, save() { depth++; keep.push(T.globalAlpha); }, restore() { depth--; assert.ok(depth >= 0, 'restore without save'); T.globalAlpha = keep.pop(); } }, keep = []; return new Proxy(T, { get: (t, k) => (k in t ? t[k] : (...a) => { count++; for (const v of a) if (typeof v === 'number') assert.ok(Number.isFinite(v), `${id}: ${String(k)} with a wrong number`); }), set(t, k, v) { if (k === 'fillStyle' || k === 'strokeStyle') assert.ok(v === grad || (typeof v === 'string' && !/undefined|NaN/.test(v)), `${id}: colour ${v}`); if (k === 'globalAlpha' || k === 'lineWidth') assert.ok(Number.isFinite(v), `${id}: ${k}`); t[k] = v; return true; } }); };
        const cv = getEl('canvas-' + id), main = make(); cv.width = +size[1]; cv.height = +size[2]; cv.getContext = () => main; cv.addEventListener = (t, f) => { (on[t] ||= []).push(f); }; sb.addEventListener = (t, f) => { (win[t] ||= []).push(f); };
        sb.document.getElementById = (k) => { const e = getEl(k); e.dataset ||= {}; return e; };
        const old = sb.document.createElement; sb.document.createElement = (t) => { const e = old(t); if (t === 'canvas') { const c = make(); e.getContext = () => c; } return e; }; sb.requestAnimationFrame = (f) => { raf = f; return 1; }; sb.cancelAnimationFrame = () => { raf = null; }; sb.performance = { now: () => now }; sb.setTimeout = () => 0; let seed = 7; const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }; sb.Math = M;
        sb.Cube3D = new Proxy({ isEnabled: () => true }, { get: (t, k) => (k in t ? t[k] : () => ({})) }); let B = null; vm.runInContext(read('arcade-block3d.js'), sb); const real = sb.Block3D; sb.Block3D = (...a) => { const made = real(...a); if (a[0] === main) B = made; return made; }; vm.runInContext(read(`arcade-extra-games-${file}.js`), sb, { filename: `arcade-extra-games-${file}.js` });
        const reg = sb.ExtraArcadeGames.registry[id]; assert.ok(reg && B, id); const W = cv.width, H = cv.height; if (!MOVING.includes(id)) for (const [x, y] of [[W * 0.3, H * 0.4], [W * 0.5, H * 0.6], [W * 0.7, H * 0.7]]) { const p = B.spot(x, y, 0), g = B.ground(p); assert.ok(Math.hypot(g.x - x, g.y - y) < 0.01, `${id}: tap`); if (!['skate', 'bmx', 'surf', 'boxing'].includes(id)) assert.ok(p.x > 0 && p.x < W && p.y > 0 && p.y < H, `${id}: the field is in the picture`); }
        if (reg.renderIdle) reg.renderIdle(); assert.equal(depth, 0, `${id}: start picture`); const KEYS = [['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD'], ['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS'], [' ', 'Space'], ['Shift', 'ShiftLeft']], fire = (list, e) => (list || []).forEach((f) => f({ preventDefault() {}, pointerId: 1, button: 0, buttons: 1, pointerType: 'mouse', ...e }));
        reg.start(); let rounds = 0; for (let i = 0; i < 210; i++) { now += 33; if (!raf) { reg.start(); rounds++; } const f = raf; raf = null; if (f) f(now); assert.equal(depth, 0, `${id}: save and restore`); assert.equal(main.globalAlpha, 1, `${id}: clear picture`); if (i % 9 === 0) { const k = KEYS[Math.floor(M.random() * 6)]; fire(win.keydown, { key: k[0], code: k[1] }); } if (i % 9 === 6) for (const k of KEYS) fire(win.keyup, { key: k[0], code: k[1] }); if (i % 50 === 20) fire(on.pointerdown, { x: M.random() * W, y: M.random() * H }); if (i % 50 === 24) fire(on.pointermove, { x: M.random() * W, y: M.random() * H }); if (i % 50 === 30) { fire(on.pointerup, { x: 300, y: 200 }); fire(win.pointerup, { x: 300, y: 200 }); } }
        assert.ok(count > 30000 && rounds < 20, `${id}: ${count} ${rounds}`); reg.stop();
    }
    pass('Games in 3D: 33 games paint every frame with real numbers, taps go to the right place');
} catch (err) {
    fail('Games in 3D', err);
}

// 5. Optional live HTTP server check (used by ./sync.sh preview)
if (httpCheckUrl) {
    console.log(`\n[5/5] Verifying live HTTP preview at ${httpCheckUrl}...`);
    try {
        const res = await fetch(httpCheckUrl);
        assert.equal(res.status, 200, `Expected HTTP 200, got ${res.status}`);
        const body = await res.text();
        assert.ok(body.includes('<!DOCTYPE html>') || body.includes('<html'), 'Response does not look like HTML');
        pass(`Live HTTP preview responded 200 OK (${body.length.toLocaleString()} bytes)`);
    } catch (err) {
        fail(`Live HTTP preview check (${httpCheckUrl})`, err);
    }
} else {
    console.log('\n[5/5] Skipping live HTTP check (pass --http-check=URL or run ./sync.sh preview)');
}

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
process.exit(failed === 0 ? 0 : 1);
