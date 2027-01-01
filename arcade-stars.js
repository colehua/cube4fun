// ⭐ Three stars for every single game: play 2 minutes, play 10 minutes, and the third one: beat your best (or play 30 minutes).
// Games where you simply play have no best to train for: there the third star is for 30 minutes alone.
// Every star can be reached in every game, and each one pays a few coins. The home screen shows them on the pictures.
// Everything lies in one saved list (cube_game_stars): game = seconds played, game:b = own best beaten, game:p = stars paid.
(function (global) {
    'use strict';
    const doc = global.document, KEY = 'cube_game_stars', PAY = [100, 250, 500], IDLE = 45000, { floor, max, min } = Math;
    const NEED = [120, 600, 1800];
    const PLAIN = new Set('cubecraft cubegarden tycoon jumper mygame bestdrawing beatmaker hideseek cinema'.split(' ')); // you just play (or watch): nothing to beat
    const BEST = { // what is the best of this game? All others count points
        runner: 'Run farther than ever', racer: 'Drive farther than ever', hopper: 'Hop farther than ever', jump: 'Jump higher than ever', snake: 'Grow a longer snake than ever', pong: 'Play a longer rally than ever', simon: 'Reach a new best round', reflex: 'Be faster than ever',
        pairs: 'Find all pairs with fewer moves than ever', pizza: 'Serve more pizzas than ever', pvz: 'Win a new level', obby: 'Reach a new stage', bonkdummy: 'Beat a new dummy', mazeescape: 'Escape more often than ever', battle: 'Win a battle', clicker: 'Make more cubes than ever',
    };
    const GOALS = {}, goals = (id) => (GOALS[id] ||= (() => { const verb = id === 'cinema' ? 'Watch' : 'Play', time = (m) => `${verb} for ${m} minutes`; return [{ icon: '👋', text: time(2), need: NEED[0] }, { icon: '🔥', text: time(10), need: NEED[1] }, PLAIN.has(id) ? { icon: '⏰', text: time(30), need: NEED[2] } : { icon: '🏆', text: `${BEST[id] || 'Beat your best score'}, or play for 30 minutes`, need: NEED[2] }]; })());
    const PRIZES = [[10, 1000], [25, 5000], [50, 20000], [100, 100000], [200, 1000000], [400, 10000000]];
    let raw = null, list = {}, now = '', last = 0, seen = null, tickAt = 0, look = 0, wait = 0, job = 0; // wait: played seconds that are not saved yet
    const int = (v, most = 1e9) => { const n = floor(Number(v)); return n > 0 ? min(n, most) : 0; }, big = (n) => Number(n).toLocaleString('en-US');
    const store = () => { try { return global.localStorage || null; } catch (_) { return null; } };
    const read = () => { let t = null; try { t = store().getItem(KEY); } catch (_) {} if (t !== raw) { raw = t; list = {}; try { const o = JSON.parse(t); if (o && typeof o === 'object' && !Array.isArray(o)) list = o; } catch (_) {} } return list; }; // the saved list is always the truth: another account brings another list
    const write = () => { raw = JSON.stringify(list); try { store().setItem(KEY, raw); } catch (_) {} };
    const flush = () => { const n = floor(wait); if (!now || n < 1) return; wait -= n; read()[now] = int(list[now]) + n; write(); };

    function of(id) { const data = read(), sec = int(data[id]) + (id === now ? floor(wait) : 0), beat = int(data[`${id}:b`]), on = [sec >= NEED[0], sec >= NEED[1], beat > 0 || sec >= NEED[2]]; return { on, n: on.filter(Boolean).length, sec, beat, paid: int(data[`${id}:p`], 3) }; }
    const games = () => (global.GameHome && global.GameHome.list ? global.GameHome.list() : []);
    const total = () => games().reduce((a, g) => a + of(g.id).n, 0), most = () => games().length * 3, next = (n) => PRIZES.concat([[most(), 100000000]]).find((p) => p[0] > n) || null;
    const say = (text, icon) => { try { if (typeof global.showToast === 'function') global.showToast(text, icon); } catch (_) {} };
    const coins = (n, why) => { try { if (typeof global.addArcadeCoins === 'function') global.addArcadeCoins(n, why, { exact: true, silentToast: true }); } catch (_) {} };
    const nameOf = (id) => { const g = games().find((q) => q.id === id); return g ? g.name : 'this game'; };

    function pay(id) { // new stars of one game: coins, a message, and maybe a prize for many stars
        flush(); const s = of(id); if (s.n <= s.paid) return false; let sum = 0; for (let i = s.paid; i < s.n; i++) sum += PAY[i]; list[`${id}:p`] = s.n; write(); coins(sum, 'Game star');
        say(`${'⭐'.repeat(s.n)} ${nameOf(id)}: star ${s.n} of 3! +${big(sum)} coins`, '⭐'); try { if (typeof global.playSfx === 'function') global.playSfx('power'); } catch (_) {}
        const all = total(), old = int(read()['*:p']); for (const [n, c] of PRIZES.concat([[most(), 100000000]])) if (n > old && n <= all) { list['*:p'] = n; write(); coins(c, `${n} stars`); say(`🎁 ${big(n)} stars! You get ${big(c)} coins`, '🎁'); } show(); return true;
    }
    const beaten = (id) => { read()[`${id}:b`] = int(list[`${id}:b`]) + 1; write(); };

    // ---- which game is open, and is somebody really playing?
    function active() { if (!doc || !doc.body || doc.body.classList.contains('at-game-home')) return ''; const p = doc.querySelector('.game-panel.active'), id = p && p.id ? p.id.replace(/^panel-/, '') : ''; if (id !== 'mega200') return id; const m = global.MegaArcade200, g = m && m.current ? m.current() : null; return g ? g.id : ''; }
    const LESS = /pairs|_ms$|fast/i, WATCH = /best|level|stage|record|fast/i, NOT = /^cube_(arcade|cinema|game_stars|total|hide_|battle_guns|records)/;
    function numbers() { // all saved best numbers
        const out = new Map(), s = store(); if (!s) return out; const put = (k, v, d) => { if (v === null || v === undefined || v === '') return; if (typeof v === 'object') { if (d < 2) for (const q of Object.keys(v).slice(0, 400)) put(`${k}/${q}`, v[q], d + 1); return; } const moves = /\((\d+)m\)$/.exec(v), n = moves ? Number(moves[1]) : Number(v); if (Number.isFinite(n)) out.set(k, n); }; // pairs: 01:23 (18m) = 18 moves
        for (let i = 0; i < s.length; i++) { const k = s.key(i); if (!k || !WATCH.test(k) || NOT.test(k)) continue; let v = s.getItem(k); if (typeof v === 'string' && v.length < 30000 && /^[{[]/.test(v)) { try { v = JSON.parse(v); } catch (_) { continue; } } put(k, v, 0); } return out;
    }
    function compare(id) { // did a best number of this game get better?
        const n = numbers(), old = seen; seen = n; if (!old) return false; let better = 0, moved = 0; for (const [k, v] of n) { const first = id === 'battle' && k === 'cube_battle_best', o = first ? old.get(k) || 0 : old.get(k); if (o === undefined || o === v) continue; moved++; if (!(o > 0) && !first) continue; const mega = /mega200_bests\/(.+)$/.exec(k); if (mega && mega[1].split(':')[0] !== id) continue; if (LESS.test(k) ? v > 0 && v < o : v > o) better++; } return better > 0 && moved < 5; // many numbers at once: that was the account, not the player
    }
    function tick(t = Date.now()) { // once in a second
        const id = active(), d = min(2, max(0, (t - tickAt) / 1000)); tickAt = t; if (id !== now) { if (now) { if (!PLAIN.has(now) && compare(now)) beaten(now); pay(now); flush(); } now = id; wait = 0; seen = id ? numbers() : null; look = 0; last = id ? t : 0; show(); }
        if (!id) return; if (id === 'cinema') { const film = doc.getElementById('cube-comedy-video'); if (film && !film.paused && !film.ended) last = t; } // somebody who watches a film touches nothing
        if ((doc.visibilityState && doc.visibilityState === 'hidden') || t - last > IDLE) { flush(); return; } wait += d; if (++look % 4 === 0 && !PLAIN.has(id) && compare(id)) beaten(id); const s = of(id); if (s.n > s.paid) pay(id); else if (look % 15 === 0) { flush(); show(); }
    }
    const busy = () => { last = Date.now(); };

    // ---- what you see
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const CSS = `
#btn-game-stars { flex: 0 0 auto; min-height: 38px; padding: 0 12px; border-radius: 11px; border: 0; background: #1e293b; box-shadow: inset 0 0 0 1.5px rgba(250, 204, 21, 0.6); color: #fde68a; font: 700 0.95rem 'DynaPuff', cursive; letter-spacing: 1px; cursor: pointer; white-space: nowrap; }
#btn-game-stars i, .gh-stars i { font-style: normal; color: rgba(148, 163, 184, 0.55); }
.gh-stars { position: absolute; z-index: 2; right: 7px; bottom: 7px; padding: 2px 7px; border-radius: 999px; background: rgba(15, 23, 42, 0.84); color: #facc15; font-size: 0.78rem; line-height: 1.3; letter-spacing: 1px; }
#stars-dialog { width: min(440px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); overflow: auto; box-sizing: border-box; border: 0; border-radius: 24px; padding: 20px; background: linear-gradient(170deg, #312e81, #0f172a 70%); color: #f8fafc; font-family: 'DynaPuff', cursive; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.6), inset 0 0 0 2px rgba(250, 204, 21, 0.5); }
#stars-dialog::backdrop { background: rgba(2, 6, 23, 0.72); }
#stars-dialog h2 { margin: 0 44px 12px 0; font-size: 1.25rem; line-height: 1.25; overflow-wrap: anywhere; }
.st-goal { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 4px 10px; align-items: center; margin: 10px 0; padding: 10px 12px; border-radius: 16px; background: rgba(255, 255, 255, 0.08); }
.st-goal b { grid-row: 1 / span 2; font-size: 1.7rem; font-weight: 400; text-align: center; filter: grayscale(1); opacity: 0.55; } .st-goal.on { background: rgba(250, 204, 21, 0.18); } .st-goal.on b { filter: none; opacity: 1; }
.st-goal span { font-size: 0.95rem; line-height: 1.25; } .st-goal em { font-style: normal; font-size: 0.85rem; color: #fde68a; } .st-goal em:last-child:not(:nth-child(3)) { grid-column: 2 / -1; opacity: 0.8; }
.st-bar { grid-column: 2 / 4; height: 9px; border-radius: 9px; background: rgba(255, 255, 255, 0.16); overflow: hidden; } .st-bar u { display: block; height: 100%; border-radius: 9px; background: linear-gradient(90deg, #f59e0b, #fde047); }
.st-all { margin-top: 14px; font-size: 0.95rem; line-height: 1.4; } .st-all .st-bar { margin-top: 8px; }
#stars-dialog .st-x { position: absolute; top: 12px; right: 12px; width: 44px; height: 44px; border: 0; border-radius: 50%; background: rgba(255, 255, 255, 0.16); color: #fff; font-size: 1.1rem; cursor: pointer; }`;
    const row = (n) => { const f = doc.createDocumentFragment(); f.append('★'.repeat(n)); if (n < 3) f.append(el('i', '', '★'.repeat(3 - n))); return f; };
    const badge = (id) => { const n = of(id).n, s = el('span', 'gh-stars'); s.append(row(n)); return s; };
    function show() { const b = doc && doc.getElementById('btn-game-stars'); if (!b) return; const n = now ? of(now).n : 0; b.textContent = ''; b.append(row(n)); b.setAttribute('aria-label', `${n} of 3 stars in this game. Show the goals`); const d = doc.getElementById('stars-dialog'); if (d && d.open) fill(d); }
    const bar = (k) => { const b = el('div', 'st-bar'), u = el('u'); u.style.width = `${floor(max(0, min(1, k)) * 100)}%`; b.append(u); return b; };
    const minutes = (s) => (s < 60 ? `${s} s` : `${floor(s / 60)} min`);
    function fill(d) {
        d.textContent = ''; const x = el('button', 'st-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = () => d.close(); d.append(x);
        if (now) { const s = of(now); d.append(el('h2', '', `⭐ ${nameOf(now)}`)); goals(now).forEach((g, i) => { const r = el('div', `st-goal${s.on[i] ? ' on' : ''}`); r.append(el('b', '', s.on[i] ? '⭐' : g.icon), el('span', '', g.text), el('em', '', s.on[i] ? 'Done!' : `+${PAY[i]} coins`)); r.append(bar(s.on[i] ? 1 : s.sec / g.need)); if (!s.on[i]) r.append(el('em', '', `${minutes(s.sec)} of ${minutes(g.need)}`)); d.append(r); }); } else d.append(el('h2', '', '⭐ Three stars in every game'));
        const n = total(), p = next(n), a = el('div', 'st-all', `All games: ${big(n)} of ${big(most())} stars. ${p ? `The next prize is at ${big(p[0])} stars: ${big(p[1])} coins!` : 'You have them ALL! 👑'}`); if (p) a.append(bar(n / p[0])); d.append(a);
    }
    function open() { if (active() !== now) tick(); let d = doc.getElementById('stars-dialog'); if (!d) { d = el('dialog'); d.id = 'stars-dialog'; d.setAttribute('aria-label', 'Stars'); d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); doc.body.append(d); } try { global.pauseAllActiveGames('stars'); } catch (_) {} fill(d); if (!d.open && d.showModal) d.showModal(); }
    function start() {
        const css = el('style'); css.textContent = CSS; doc.head.append(css); const books = doc.getElementById('btn-game-books'); if (books && !doc.getElementById('btn-game-stars')) { const b = el('button'); b.type = 'button'; b.id = 'btn-game-stars'; b.title = 'Three stars in every game'; b.onclick = open; books.after(b); } show();
        for (const t of ['pointerdown', 'pointermove', 'keydown', 'touchstart']) global.addEventListener(t, busy, { passive: true, capture: true }); tickAt = Date.now(); job = setInterval(() => tick(), 1000); doc.addEventListener('visibilitychange', () => { if (doc.visibilityState === 'hidden') flush(); });
    }
    global.CubeStars = { of, total, most, next, badge, open, goals, plain: PLAIN, prizes: PRIZES, _start: start, _tick: tick, _busy: busy, _stop: () => clearInterval(job), _now: () => now };
    if (!doc) return; if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})(typeof window !== 'undefined' ? window : globalThis);
