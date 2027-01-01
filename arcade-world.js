/* All players of the world together: the total of all coins with its giant goal, and the world records (the best time of Cube Obby).
   It is loaded after arcade-accounts.js. Nothing is written from localhost, from a test or without internet. */
(function (global) {
    'use strict';
    const GOAL = '9'.repeat(56), PRIZE = 1e15, PAID = 'cube_total_prize_best', SEEN = 'cube_total_prize_seen', WAIT = 'cube_records_wait', BOX = 'arcade_rooms/record_'; // the records lie beside the rooms of Host / Join
    const LIMITS = { obby: [360000, 864000000] }; // no runner is faster than 6 minutes: smaller numbers are not real
    const group = (d) => d.replace(/\B(?=(\d{3})+(?!\d))/g, ','), byId = (id) => document.getElementById(id), Coins = () => global.CubeCoins, now = () => Date.now();
    const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (_) {} return null; };
    const open = (s) => { try { const o = JSON.parse(s || 'null'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; } };
    const big = (a, b) => (a.length === b.length ? a >= b : a.length > b.length); // two amounts as texts of digits: a >= b
    const real = () => { try { return !/^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname) && !(global.navigator && navigator.webdriver); } catch (_) { return false; } }; // only the true website writes into the cloud

    // ---------- The cloud: one small document for every record ----------
    const project = () => (global.CUBE_FIREBASE_CONFIG && global.CUBE_FIREBASE_CONFIG.projectId) || 'cube4fun-eefe2';
    const url = (id, q = '') => `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(project())}/databases/(default)/documents/${BOX}${encodeURIComponent(id)}${q}`;
    const ask = (u, o = {}) => fetch(u, { cache: 'no-store', ...(typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? { signal: AbortSignal.timeout(9000) } : {}), ...o });
    const num = (f) => Number(f && (f.integerValue || f.doubleValue)) || 0, clean = (s) => String(s || '').replace(/[\u0000-\u001f<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
    async function read(id) { // { ok, doc, stamp }; doc = null: there is none
        const r = await ask(url(id)); if (r.status === 404) return { ok: true, doc: null, stamp: '' }; if (!r.ok) return { ok: false }; const d = await r.json(); return { ok: true, doc: (d && d.fields) || {}, stamp: String((d && d.updateTime) || '') };
    }
    async function write(id, fields, stamp) { // only when nobody else was faster with writing
        const names = Object.keys(fields), q = `?${names.map((n) => `updateMask.fieldPaths=${n}`).join('&')}&${stamp ? `currentDocument.updateTime=${encodeURIComponent(stamp)}` : 'currentDocument.exists=false'}`;
        const body = { fields: Object.fromEntries(names.map((n) => [n, typeof fields[n] === 'number' ? { integerValue: String(Math.round(fields[n])) } : { stringValue: String(fields[n]) }])) };
        return ask(url(id, q), { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    }

    // ---------- World records: the smallest time wins ----------
    const known = {}; // id -> { ms, name, at, seen }
    const valid = (id, ms) => { const l = LIMITS[id]; return Boolean(l) && Number.isFinite(ms) && ms >= l[0] && ms <= l[1]; };
    const parse = (id, f) => { const ms = num(f && f.ms); return valid(id, ms) ? { ms, name: clean(f.name && f.name.stringValue) || 'A player', at: num(f.at) } : null; };
    async function best(id, force) { // the record of the world, or null
        const k = known[id]; if (k && !force && now() - k.seen < 300000) return k.best;
        try { const r = await read(id); if (!r.ok) return k ? k.best : null; known[id] = { best: parse(id, r.doc), seen: now() }; later(id); return known[id].best; } catch (_) { return k ? k.best : null; }
    }
    async function offer(id, ms, name) { // a new time: is it the best of the world? { mine, best, offline }
        ms = Math.round(ms); if (!valid(id, ms)) return { mine: false, best: known[id] ? known[id].best : null }; const row = { ms, name: clean(name) || 'A player', at: now() };
        if (!real()) return { mine: false, best: known[id] ? known[id].best : null, offline: true };
        try {
            for (let i = 0; i < 4; i++) {
                const r = await read(id); if (!r.ok) break; const old = parse(id, r.doc); known[id] = { best: old, seen: now() }; if (old && old.ms <= ms) { drop(id); return { mine: false, best: old }; }
                const w = await write(id, row, r.stamp); if (w.ok) { known[id] = { best: row, seen: now() }; drop(id); return { mine: true, best: row }; } if (w.status === 403 || w.status === 401) break;
            }
        } catch (_) {}
        const q = open(keep(WAIT)); if (!q[id] || q[id].ms > ms) { q[id] = { ms, name: row.name }; keep(WAIT, JSON.stringify(q)); } return { mine: false, best: known[id] ? known[id].best : null, offline: true }; // no internet: it is sent the next time
    }
    const drop = (id) => { const q = open(keep(WAIT)); if (q[id]) { delete q[id]; keep(WAIT, JSON.stringify(q)); } };
    let sending = false; function later(id) { const q = open(keep(WAIT))[id]; if (!q || sending || !real()) return; sending = true; offer(id, Number(q.ms), q.name).finally(() => { sending = false; }); }

    // ---------- The giant goal ----------
    const paid = () => Number(keep(PAID)) >= 1;
    function pay() { // once for every player
        if (paid() || typeof global.addArcadeCoins !== 'function') return false; keep(PAID, '1'); global.addArcadeCoins(PRIZE, '🌍 All players together', { exact: true });
        try { if (global.CubeAccounts && global.CubeAccounts.saveActiveProgress) global.CubeAccounts.saveActiveProgress(); } catch (_) {} if (typeof global.showToast === 'function') global.showToast(`🎉 All players together reached the giant goal! You get ${group(String(PRIZE))} coins!`, '🌍'); return true;
    }
    async function prize() { // did the world reach the goal while I was away? Asked at most two times a day
        if (paid() || now() - (Number(keep(SEEN)) || 0) < 43200000) return false; try { const r = await read('total'); if (!r.ok) return false; keep(SEEN, String(now())); if (r.doc && num(r.doc.at) > 0) return pay(); } catch (_) {} return false;
    }
    async function total(force) {
        const A = global.CubeAccounts; if (!A || typeof A.totalCoins !== 'function') return null; const t = await A.totalCoins({ force: Boolean(force) }); t.reached = big(t.total, GOAL);
        if (t.reached && !t.offline) { if (real()) { try { const r = await read('total'); if (r.ok && !r.doc) await write('total', { at: now(), players: t.players }, ''); } catch (_) {} } pay(); } return t;
    }

    // ---------- The card "Total coins" ----------
    const CSS = `.btn-total-coins{background:linear-gradient(135deg,#15803d 0%,#0e7490 100%);color:#fff;border:1.5px solid #86efac;font-family:'DynaPuff',cursive}
.total-dialog{max-width:640px}.total-dialog .games-picker-body{text-align:center;color:#e2e8f0}.tc-number{font-family:'DynaPuff',cursive;font-weight:700;color:#fde047;text-shadow:0 2px 0 #713f12,0 0 18px rgba(250,204,21,.35);line-height:1.2;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;margin:4px 0;font-size:clamp(1.05em,var(--tc,2.4em),2.6em)}.tc-words{font-weight:700;color:#fef9c3}.tc-small{font-size:.86em;color:#cbd5e1;margin:4px 0 10px}
.tc-goal{background:rgba(15,23,42,.72);border:2px solid #facc15;border-radius:16px;padding:10px 12px;margin:8px 0 10px}.tc-goal h3{margin:0 0 4px;color:#fde047;font-size:1.05em}.tc-goal p{margin:6px 0}.tc-goal strong{color:#86efac}.tc-nines{font-size:.84em;font-weight:700;color:#fef3c7;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
.tc-coins{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:3px;max-width:430px;margin:8px auto}.tc-coins i{aspect-ratio:1;border-radius:50%;border:2px solid #475569;background:#1e293b}.tc-coins i.on{border-color:#fef08a;background:radial-gradient(circle at 34% 28%,#fff7c2 0 12%,#fde047 30%,#ca8a04 100%);box-shadow:0 1px 4px rgba(0,0,0,.5)}.tc-coins i.new{animation:tc-pop .5s both}@keyframes tc-pop{from{transform:scale(0) rotate(-90deg)}60%{transform:scale(1.25)}to{transform:none}}@media(prefers-reduced-motion:reduce){.tc-coins i.new{animation:none}}`;
    let dlg = null, run = 0, last = null;
    function build() {
        if (dlg) return dlg; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); dlg = document.createElement('dialog'); dlg.id = 'total-coins-dialog'; dlg.className = 'games-picker-dialog coin-wallet-dialog total-dialog'; dlg.setAttribute('closedby', 'any'); dlg.setAttribute('aria-labelledby', 'total-coins-title');
        dlg.innerHTML = `<div class="games-picker-head"><h2 id="total-coins-title">🌍 Total coins of all players</h2><button type="button" id="tc-close" class="deck-pause-btn" aria-label="Close total coins">✕ Close</button></div><div class="games-picker-body"><div id="tc-number" class="tc-number" role="status">...</div><div id="tc-words" class="tc-words"></div><div id="tc-small" class="tc-small"></div><div class="tc-goal"><h3>🎯 The giant goal</h3><div class="tc-nines">${group(GOAL).replace(/,/g, ',<wbr>')}</div><div id="tc-coins" class="tc-coins" role="img"></div><p id="tc-far"></p><p>When all players together have that many coins, then <strong>EVERYONE gets ${group(String(PRIZE))} coins!</strong> 🎁</p></div><button type="button" id="tc-again" class="cinema-btn primary">🔄 Count again</button></div>`;
        document.body.appendChild(dlg); byId('tc-coins').innerHTML = Array.from({ length: GOAL.length }, () => '<i></i>').join(''); byId('tc-close').addEventListener('click', close); byId('tc-again').addEventListener('click', () => count(true)); dlg.addEventListener('close', () => { run++; }); return dlg;
    }
    const text = (id, s) => { const e = byId(id); if (e) e.textContent = s; };
    function number(d) { const e = byId('tc-number'); if (!e) return; const t = d.length > 150 ? `${group(d.slice(0, 60))} ... (${group(String(d.length))} digits)` : group(d); e.style.setProperty('--tc', `${t.length < 17 ? 2.6 : t.length < 24 ? 1.9 : t.length < 48 ? 1.5 : 1.15}em`); e.textContent = t; }
    function gold(n) { const box = byId('tc-coins'); if (!box) return; Array.from(box.children || []).forEach((c, i) => { c.className = i < n ? 'on new' : ''; c.style.animationDelay = `${i * 0.03}s`; }); box.setAttribute('aria-label', `${n} of ${GOAL.length} digits`); }
    function show(t) {
        const d = t.total, n = Math.min(GOAL.length, d.length), C = Coins(), mine = ++run; text('tc-words', d.length > 12 && C ? `That is ${C.show(d)} coins!` : ''); gold(t.reached ? GOAL.length : n);
        text('tc-small', `${group(String(t.players))} player${t.players === 1 ? '' : 's'} together${t.offline ? ' • no internet: only the players that this device knows' : ' • counted right now'}`);
        text('tc-far', t.reached ? '🎉 THE GIANT GOAL IS REACHED! Everyone gets the prize!' : `The total has ${n} of ${GOAL.length} digits. Every golden coin is one digit, and one digit more means 10 times as many coins!`);
        const still = typeof BigInt !== 'function' || d.length > 150 || (global.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || typeof requestAnimationFrame !== 'function'; if (still) { number(d); return; }
        const all = BigInt(d), from = performance.now(); const step = (at) => { if (mine !== run) return; const u = Math.min(1, Math.max(0, (at - from) / 1300)), k = 1 - (1 - u) ** 4; number(u < 1 ? (all * BigInt(Math.round(k * 1e6)) / BigInt(1e6)).toString() : d); if (u < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); // the number runs up
    }
    async function count(force) { const b = byId('tc-again'); if (b) b.disabled = true; if (!last) text('tc-number', '...'); text('tc-small', '⏳ Counting the coins of all players...'); let t = null; try { t = await total(force); } catch (_) {} if (b) b.disabled = false; if (!t) { text('tc-small', 'The coins could not be counted. Please try again.'); return null; } last = t; show(t); return t; }
    function openTotal() { build(); if (typeof dlg.showModal === 'function') { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', ''); try { if (typeof global.playSfx === 'function') global.playSfx('coin'); } catch (_) {} return count(false); }
    function close() { if (!dlg) return; if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open'); run++; }

    global.CubeWorld = { best, offer, known: (id) => (known[id] ? known[id].best : null), total, openTotal, closeTotal: close, prize, GOAL, PRIZE, LIMITS, _in: { group, big, clean, parse, real, pay, paid, read, write } };
    if (typeof document !== 'undefined' && typeof setTimeout === 'function') setTimeout(() => { prize(); }, 15000); // quietly, long after the page is ready
})(typeof window !== 'undefined' ? window : globalThis);
