// 🏠 The home screen of game mode: all games with a picture, like apps on a phone, with a search field on top.
// The list comes from the game picker and the game catalog in the page, so a new game shows up here by itself.
(function (global) {
    'use strict';
    const doc = global.document, V = '2', NEWER = { hideseek: 3, cubecraft: 3, hopper: 3, holeio: 4, circle: 3, obby: 3 }; // NEWER: pictures that changed after the others
    for (const k of 'breaker snake flappy space pong catch bubble dodge balloon tetris crush jump golf mine connect4 checkers pipes blocks wordle sudoku nonogram tower suika colorsort rhythm asteroids pacmaze plinko dragon pinball knife miner angry jetpack fruit billiards climb laser whip brawl vampire sub baseball ski f1 darts karate curling sniper zombie heli wizard pirate ninja bomber turret alien burger piano bossrush marbles shadowmaze mintdetective untangle volleyball boomerang beatmaker clicker sushi lemonade farm'.split(' ')) NEWER[k] = 3; // the games in real 3D: a picture from the real game
    for (const k of 'orbit_strike police_pursuit ninja_wall samurai_dash planet_orbit mars_lander geo_wave warp_tube code_bot laser_mirror haunt_freeze sand_fall fossil_brush sub_sonar constellation tether_smash lights_out color_flood slide_15 knight_tour math_blitz odd_cube stroop_clash pattern_recall binary_vault highlow_vault blackjack_21 pyramid_13 card_war yahtzee_rush reversi_ai ttt_4x4 f1_lights spotlight_step whale_splash ski_jump firewall_sort wave_tuner reactor_cool origami_fold penalty_keeper orbit_deflect vault_lockpick hammer_bell qix_slicer paint_turf gravity_water circuit_logic frog_tongue gear_works domino_chain unicycle_wire tramp_flip flock_herd paper_toss balloon_keep penguin_dive rope_swinger chameleon draw_ramp airport traffic_cop scoop_tower elevator_boss'.split(' ')) NEWER['m_' + k] = 3; // the games of the catalog in real 3D
    for (const k of 'ski_jump domino_chain whale_splash qix_slicer paint_turf fossil_brush haunt_freeze planet_orbit penalty_keeper tether_smash police_pursuit ninja_wall wave_tuner reactor_cool orbit_deflect unicycle_wire mars_lander geo_wave warp_tube firewall_sort card_war blackjack_21 pyramid_13 yahtzee_rush slide_15 color_flood math_blitz odd_cube stroop_clash pattern_recall binary_vault highlow_vault f1_lights'.split(' ')) NEWER['m_' + k] = 4; // games with new rules
    for (const k of '2048 pairs whack simon reflex blitz'.split(' ')) NEWER[k] = 3; // the button games in 3D
    const pictureOf = (id) => `media/games/${id}.webp?v=${NEWER[id] || V}`;
    const START_LIST = ['cubecraft', 'pvz', 'battle', 'holeio', 'slither', 'runner', 'cinema', 'obby', 'circle', 'crush', 'hopper', 'rope', 'golf', 'parking', 'mazeescape', 'suika', 'tetris', 'racer'];
    const CHIPS = [ // short names for the groups; the words are looked for in the group titles
        ['all', '🎮 All', null], ['stars', '⭐ Stars', null], ['action', '💥 Action', /smash|boss|action|shooter/i], ['sports', '🏆 Sports', /sport|racing|aim/i], ['puzzle', '🧩 Puzzle', /puzzle|brain|board|speedcubing/i],
        ['adventure', '💎 Adventure & Party', /adventure|treasure|viral|party/i], ['squid', '🦑 Squid Game', /squid/i], ['cards', '🃏 Cards', /cards/i], ['new', '✨ New', null], ['liked', '❤️ Liked', null]
    ];
    const MEANS = { minecraft: 'cubecraft', 'plants vs zombies': 'pvz', 'candy crush': 'crush', 'crossy road': 'hopper', 'subway surfers': 'runner', 'angry birds': 'angry', youtube: 'cinema', video: 'cinema' }; // other names that children type
    const EMOJI = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\uFE0F\u200D\u20E3]|[\u{1F3FB}-\u{1F3FF}])+)\s*/u;
    const plain = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const CSS = `
#game-home { font-family: 'DynaPuff', cursive; color: #f8fafc; }
.gh-top { position: sticky; top: 0; z-index: 30; margin: 0 -4px 10px; padding: 10px 4px 8px; background: linear-gradient(180deg, #0b1020 82%, rgba(11, 16, 32, 0)); }
.gh-search { display: flex; align-items: center; gap: 10px; padding: 0 16px; min-height: 54px; border-radius: 999px; background: #f8fafc; box-shadow: 0 6px 22px rgba(2, 6, 23, 0.55), inset 0 0 0 3px rgba(56, 189, 248, 0.65); }
.gh-line { display: flex; align-items: center; gap: 10px; } .gh-line .gh-search { flex: 1; min-width: 0; }
.gh-books, #btn-game-books { flex: 0 0 auto; border: 0; background: linear-gradient(180deg, #fb923c, #c2410c); color: #fff; font: 700 1.05rem 'DynaPuff', cursive; cursor: pointer; white-space: nowrap; }
.gh-books { min-height: 54px; padding: 0 18px; border-radius: 18px; box-shadow: 0 6px 18px rgba(194, 65, 12, 0.5), inset 0 0 0 2px rgba(255, 255, 255, 0.35); }
#btn-game-books { min-height: 38px; padding: 0 14px; border-radius: 11px; font-size: 0.92rem; }
.gh-inbooks { display: block; margin: 14px auto; min-height: 48px; padding: 8px 20px; border-radius: 14px; white-space: normal; }
.gh-books:focus-visible, #btn-game-books:focus-visible { outline: 4px solid #facc15; outline-offset: 2px; }
.gh-row .gh-book { flex-basis: clamp(168px, 23vw, 230px); }
.gh-search:focus-within { box-shadow: 0 6px 22px rgba(2, 6, 23, 0.55), inset 0 0 0 4px #facc15; }
.gh-search span { font-size: 1.35rem; }
.gh-search input { user-select: text; -webkit-user-select: text; flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: #0f172a; font: 600 1.1rem 'DynaPuff', cursive; padding: 12px 0; appearance: none; }
.gh-form { display: contents; }
.gh-search input::placeholder { color: #64748b; }
.gh-search input::-webkit-search-cancel-button { display: none; }
.gh-clear { border: 0; width: 38px; height: 38px; border-radius: 50%; background: #e2e8f0; color: #0f172a; font-size: 1rem; cursor: pointer; }
.gh-chips { display: flex; gap: 8px; overflow-x: auto; padding: 10px 2px 4px; scrollbar-width: none; }
.gh-chips::-webkit-scrollbar, .gh-row::-webkit-scrollbar { display: none; }
.gh-chip { flex: 0 0 auto; min-height: 42px; padding: 0 16px; border-radius: 999px; border: 1.5px solid rgba(148, 163, 184, 0.45); background: #1e293b; color: #f1f5f9; font: 600 0.95rem 'DynaPuff', cursive; cursor: pointer; }
.gh-chip[aria-pressed="true"] { background: #facc15; border-color: #facc15; color: #1c1917; }
.gh-h { margin: 18px 2px 10px; font-size: 1.22rem; font-weight: 700; display: flex; align-items: baseline; gap: 8px; }
.gh-h small { font-size: 0.8rem; font-weight: 500; color: #94a3b8; }
.gh-row { display: flex; gap: 14px; overflow-x: auto; padding: 4px 2px 10px; scroll-snap-type: x proximity; scrollbar-width: none; }
.gh-row .gh-app { flex: 0 0 clamp(150px, 21vw, 212px); scroll-snap-align: start; }
.gh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(clamp(96px, 27vw, 150px), 1fr)); gap: 16px 14px; }
.gh-app { position: relative; display: block; min-width: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: center; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.gh-pic { position: relative; display: grid; place-items: center; aspect-ratio: 1; border-radius: 24%; overflow: hidden; box-shadow: 0 6px 16px rgba(2, 6, 23, 0.55); transition: transform 0.16s ease, box-shadow 0.16s ease; }
.gh-row .gh-pic { aspect-ratio: 4 / 3; border-radius: 18px; }
.gh-pic b { font-size: clamp(2.2rem, 8vw, 3.4rem); font-weight: 400; line-height: 1; filter: drop-shadow(0 3px 5px rgba(0, 0, 0, 0.45)); }
.gh-icon b { font-size: clamp(3rem, 12vw, 4.8rem); }
.gh-pic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.gh-pic::after { content: ''; position: absolute; inset: 0; border-radius: inherit; box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.22), inset 0 14px 18px -12px rgba(255, 255, 255, 0.4); pointer-events: none; }
.gh-app:hover .gh-pic { transform: translateY(-4px) scale(1.03); box-shadow: 0 12px 24px rgba(56, 189, 248, 0.38); }
.gh-app:active .gh-pic { transform: scale(0.94); }
.gh-app:focus-visible { outline: none; } .gh-app:focus-visible .gh-pic { outline: 4px solid #facc15; outline-offset: 2px; }
.gh-name { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 8px; font-size: 0.9rem; font-weight: 600; line-height: 1.2; overflow-wrap: anywhere; }
.gh-tag { position: absolute; z-index: 2; top: 7px; right: 7px; padding: 3px 8px; border-radius: 999px; background: #ef4444; color: #fff; font-size: 0.68rem; font-weight: 700; box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4); }
.gh-tag.heart { right: auto; left: 7px; background: rgba(15, 23, 42, 0.8); padding: 3px 6px; }
.gh-tag.rank { top: auto; right: auto; left: 7px; bottom: 7px; background: rgba(15, 23, 42, 0.84); font-size: 0.8rem; }
.gh-none { padding: 44px 16px; text-align: center; font-size: 1.1rem; } .gh-none b { display: block; font-size: 3rem; }
#btn-game-home { flex: 0 0 auto; min-height: 38px; padding: 0 14px; border-radius: 11px; border: 0; background: #facc15; color: #1c1917; font: 700 0.92rem 'DynaPuff', cursive; cursor: pointer; white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .gh-pic { transition: none; } }
@media (max-width: 560px) { .gh-grid { gap: 14px 10px; } .gh-name { font-size: 0.8rem; } #btn-game-home, #btn-game-books { padding: 0 11px; } .gh-books { padding: 0 13px; font-size: 0.95rem; } .gh-search { padding: 0 12px; } }
`;
    let games = null, group = 'all', words = '', homeY = 0, root = null, timer = 0;
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const isNew = (d, t, days) => { const at = Date.parse(`${d}T${t || '00:00:00'}Z`); return at > 0 && Date.now() - at < (Number(days) || 4) * 864e5; };

    function collect() {
        const list = [], seen = new Set();
        const add = (id, label, title, more, fresh, color) => {
            if (!id || seen.has(id)) return; seen.add(id);
            const m = String(label).trim().match(EMOJI), name = String(label).trim().replace(EMOJI, '') || id;
            list.push({ id, pic: true, icon: m ? m[1] : '🎮', name, title, fresh, color, key: plain(name), hay: plain(`${name} ${id} ${title} ${more}`) });
        };
        for (const head of doc.querySelectorAll('#games-picker-dialog .games-picker-cat-title')) {
            const sec = head.parentNode;
            const title = String(head.firstChild ? head.firstChild.textContent : head.textContent).replace(/\s*\([^)]*\)?\s*$/, '').trim();
            for (const b of sec.querySelectorAll('.games-picker-item')) {
                const id = b.getAttribute('data-game-id') || (String(b.getAttribute('onclick')).match(/pickGameFromDialog\('([^']+)'\)/) || [])[1], s = b.querySelector('span'), n = b.querySelector('[data-added-date]') || (b.hasAttribute('data-added-date') ? b : null);
                add(id, s ? s.textContent : b.textContent, title, b.getAttribute('data-game-search') || '', n ? isNew(n.getAttribute('data-added-date'), n.getAttribute('data-added-time'), n.getAttribute('data-new-days')) : false);
            }
        }
        const cats = {}; for (const c of global.MEGA_200_CATEGORIES || []) cats[c.id] = c.title;
        for (const g of global.MEGA_200_GAMES || []) add(g.id, `${g.icon || ''} ${g.name}`, cats[g.cat] || '🎮 More games', g.desc || '', false, g.accent);
        return list;
    }
    const all = () => games || (games = collect());
    const lib = () => global.CubeLikesHistory || {};
    const likedIds = () => { try { return lib().getLikedIds() || []; } catch (_) { return []; } };
    const playedIds = () => { try { return (lib().getHistory() || []).map((h) => h.id); } catch (_) { return []; } };
    const byId = (ids) => ids.map((id) => all().find((g) => g.id === id)).filter(Boolean);

    // ---- 🔥 the popular games: the ones that people open and play the most
    // One opening counts 1, and every two minutes of play count 1 more. All devices add to the same numbers.
    // Only the game and a number leave this device: no name, no words, nothing about you.
    const KEEP = 'cube4fun_game_counts_v1', PAUSE = { open: 3e5, play: 12e4 }, MOST_A_DAY = 400, ROW = 18, tally = { all: {}, mine: {}, last: {}, at: 0, day: 0, today: 0, past: false }; // all = everybody, mine = not sent yet
    const number = (v, most) => { const n = Math.floor(Number(v)); return n > 0 ? Math.min(n, most) : 0; }; // a broken number is a zero
    const isGame = (id) => all().some((g) => g.id === id), total = (id) => number(tally.all[id], 1e9) + number(tally.mine[id], 1e5);
    const store = () => { try { return global.localStorage || null; } catch (_) { return null; } };
    const keep = () => { try { store().setItem(KEEP, JSON.stringify(tally)); } catch (_) {} };
    function remember() { // what this device knew the last time
        let old = null; try { old = JSON.parse(store().getItem(KEEP)); } catch (_) {} if (!old || typeof old !== 'object') return;
        for (const part of ['all', 'mine', 'last']) if (old[part] && typeof old[part] === 'object') for (const id of Object.keys(old[part])) { const n = number(old[part][id], part === 'last' ? Date.now() : 1e9); if (n) tally[part][id] = n; }
        for (const k of ['at', 'day', 'today']) tally[k] = number(old[k], Date.now()); tally.past = old.past === true;
    }
    const online = () => { // the preview on a computer and test robots add nothing to the numbers of the people
        const at = global.location || {}, app = global.Capacitor && typeof global.Capacitor.isNativePlatform === 'function' && global.Capacitor.isNativePlatform(); if (app || typeof global.fetch !== 'function' || (global.navigator && (global.navigator.webdriver || global.navigator.onLine === false))) return ''; // the app for phones sends nothing
        const home = at.protocol === 'https:' && !/^(localhost$|127\.|10\.|192\.168\.|\[)/.test(at.hostname || ''); return home ? 'all' : 'read';
    };
    const DATA = () => `projects/${encodeURIComponent((global.CUBE_FIREBASE_CONFIG || {}).projectId || 'cube4fun-eefe2')}/databases/(default)/documents`, CLOUD = 'https://firestore.googleapis.com/v1/';
    const popular = () => { // most counts first; games without a number stand behind them in the order of the start list
        const place = (id) => { const i = START_LIST.indexOf(id); return i < 0 ? 999 : i; };
        return all().map((g, i) => [total(g.id), place(g.id), i, g]).filter((x) => x[0] > 0 || x[1] < 999).sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]).slice(0, ROW).map((x) => x[3]);
    };
    let sending = false, sendJob = 0;
    function tick(id, kind) { // kind: open or play
        if (!PAUSE[kind] || !isGame(id)) return false; const now = Date.now(), key = `${kind} ${id}`, day = Math.floor(now / 864e5);
        for (const k of Object.keys(tally.last)) if (!(now - tally.last[k] < 3e5 && now >= tally.last[k])) delete tally.last[k];
        if (tally.last[key] && now - tally.last[key] < PAUSE[kind]) return false; if (tally.day !== day) { tally.day = day; tally.today = 0; } if (tally.today >= MOST_A_DAY) return false; // nobody can push a game up alone
        tally.last[key] = now; tally.today++; tally.mine[id] = number(tally.mine[id], 1e5) + 1; keep(); if (!sendJob) sendJob = setTimeout(send, 15000); return true;
    }
    function send() { // the server adds up, so the numbers of all devices fit together. What does not get there stays here for the next time
        clearTimeout(sendJob); sendJob = 0; const ids = Object.keys(tally.mine).filter((id) => isGame(id) && number(tally.mine[id], 1e5)); if (sending || !ids.length || online() !== 'all') return Promise.resolve(false);
        const out = ids.map((id) => number(tally.mine[id], 500)); sending = true; tally.mine = {}; keep();
        return global.fetch(`${CLOUD}${DATA()}:commit`, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes: [{ transform: { document: `${DATA()}/arcade_rooms/game_counts`, fieldTransforms: ids.map((id, i) => ({ fieldPath: `n.\`${id}\``, increment: { integerValue: String(out[i]) } })) } }] }) })
            .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
            .then((d) => { const now = (((d || {}).writeResults || [])[0] || {}).transformResults || []; ids.forEach((id, i) => { const v = now[i] || {}; tally.all[id] = number(v.integerValue === undefined ? v.doubleValue : v.integerValue, 1e9) || number(tally.all[id], 1e9) + out[i]; }); keep(); return true; })
            .catch(() => { ids.forEach((id, i) => { tally.mine[id] = number(tally.mine[id], 1e5) + out[i]; }); keep(); return false; }).then((ok) => { sending = false; return ok; });
    }
    function learn() { // the numbers of everybody, not more often than every five minutes
        const now = Date.now(); if (!online() || (now >= tally.at && now - tally.at < 3e5)) return Promise.resolve(false);
        return global.fetch(`${CLOUD}${DATA()}/arcade_rooms/game_counts`, { cache: 'no-store' }).then((r) => (r.ok ? r.json() : r.status === 404 ? {} : Promise.reject(new Error(String(r.status)))))
            .then((d) => { const f = ((((d || {}).fields || {}).n || {}).mapValue || {}).fields || {}, next = {}; for (const id of Object.keys(f)) { const v = f[id] || {}, n = number(v.integerValue === undefined ? v.doubleValue : v.integerValue, 1e9); if (n && isGame(id)) next[id] = n; } tally.all = next; tally.at = Date.now(); keep(); freshPopular(); return true; }).catch(() => false);
    }
    function startCounting() {
        remember(); if (!tally.past) { tally.past = true; try { for (const h of lib().getHistory() || []) if (isGame(h.id)) tally.mine[h.id] = number(tally.mine[h.id], 1e5) + number(h.plays, 25); } catch (_) {} keep(); } // the games that were played here before count, too
        if (doc.addEventListener) { doc.addEventListener('play', (e) => { if (e.target && e.target.id === 'cube-comedy-video') tick('cinema', 'play'); }, true); doc.addEventListener('visibilitychange', () => { if (doc.visibilityState === 'hidden') send(); }); }
        setTimeout(() => { send().then(learn); }, 1500);
    }

    // ---- search: every word must fit; when nothing fits, small spelling mistakes are allowed
    const near = (a, b) => { // number of typing mistakes between two words
        if (Math.abs(a.length - b.length) > 2) return 9; let row = Array.from({ length: b.length + 1 }, (_, i) => i);
        for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length];
    };
    function search(text) {
        const q = plain(text), parts = q.split(' ').filter(Boolean); if (!parts.length) return String(text || '').trim() ? [] : all().slice(); const hot = new Set(popular().map((g) => g.id));
        const score = (g) => { const k = ` ${g.key}`; const other = q.length > 3 && Object.keys(MEANS).some((m) => MEANS[m] === g.id && m.startsWith(q)); return (other ? 90 : 0) + (g.key === q ? 100 : 0) + (g.key.startsWith(q) ? 50 : 0) + parts.reduce((s, w) => s + (k.includes(` ${w}`) ? 20 : k.includes(w) ? 9 : 0), 0) + (hot.has(g.id) ? 2 : 0); };
        let hit = all().filter((g) => { const tight = g.hay.replace(/ /g, ''); return parts.every((w) => g.hay.includes(w)) || (q.length > 3 && Object.keys(MEANS).some((m) => MEANS[m] === g.id && m.startsWith(q))) || (q.length > 3 && tight.includes(q.replace(/ /g, ''))); });
        if (!hit.length) hit = all().filter((g) => { const W = g.hay.split(' '); return parts.every((w) => w.length > 2 && W.some((x) => near(w, x) <= (w.length > 5 ? 2 : 1))); });
        return hit.map((g, i) => [score(g), i, g]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((x) => x[2]);
    }

    // ---- drawing
    const short = (n) => (n < 1000 ? String(n) : `${(n < 1e6 ? n / 1e3 : n / 1e6).toFixed(1).replace('.0', '')}${n < 1e6 ? 'K' : 'M'}`);
    function app(g, liked, rank) {
        const b = el('button', 'gh-app'); b.type = 'button'; b.setAttribute('data-home-game', g.id); b.setAttribute('aria-label', `Play ${g.name}`); b.onclick = () => open(g.id);
        const p = el('span', 'gh-pic'), hue = [...g.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7); p.style.background = `linear-gradient(145deg, hsl(${hue} 82% 58%), hsl(${(hue + 48) % 360} 78% 34%))`;
        p.append(el('b', '', g.icon)); if (g.pic) { const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.onerror = () => img.remove(); img.src = g.id === 'cinema' ? 'cube-fun17-temple-run-poster.jpg' : pictureOf(g.id); p.append(img); } else p.classList.add('gh-icon');
        if (g.fresh) p.append(el('span', 'gh-tag', 'NEW')); if (liked) p.append(el('span', 'gh-tag heart', '❤️')); if (rank !== undefined && total(g.id)) p.append(el('span', 'gh-tag rank', `${['🥇', '🥈', '🥉'][rank] || '▶'} ${short(total(g.id))}`));
        const S = global.CubeStars; if (S) { const n = S.of(g.id).n; p.append(S.badge(g.id)); if (n) b.setAttribute('aria-label', `Play ${g.name}, ${n} of 3 stars`); }
        b.append(p, el('span', 'gh-name', g.name)); return b;
    }
    function part(box, title, list, row, note, ranks) {
        if (!list.length) return; const liked = new Set(likedIds()), h = el('h2', 'gh-h', title); if (note) h.append(el('small', '', note));
        const g = el('div', row ? 'gh-row' : 'gh-grid'); list.forEach((x, i) => g.append(app(x, liked.has(x.id), ranks ? i : undefined))); if (ranks) g.setAttribute('data-popular', ''); box.append(h, g);
    }
    const popularRow = (box) => part(box, '🔥 Popular', popular(), true, 'people open and play these the most', true);
    function freshPopular() { // new numbers came: only this row changes, and only if you are not looking through it
        const row = root && isHome() && root.querySelector('[data-popular]'); if (!row || row.scrollLeft > 8 || row.contains(doc.activeElement)) return; const liked = new Set(likedIds()); row.textContent = ''; popular().forEach((g, i) => row.append(app(g, liked.has(g.id), i)));
    }
    // ---- the story books: a button beside the search field and a shelf with the four covers
    const library = () => global.CubeCraftBooks || null;
    const isBookWord = (t) => plain(t).split(' ').some((w) => w.length > 2 && ['books', 'story', 'stories', 'storybooks', 'reading', 'library'].some((b) => b.startsWith(w))) || (plain(t).length > 3 && library() && library().BOOKS.some((b) => plain(b.title).includes(plain(t))));
    function shelf(box) {
        if (!library()) return; const h = el('h2', 'gh-h', '📚 The giant library'); h.append(el('small', '', 'more than 2,000 books')); const row = el('div', 'gh-row');
        { const b = el('button', 'gh-app gh-book gh-library'); b.type = 'button'; b.setAttribute('data-home-library', ''); b.setAttribute('aria-label', 'Open the giant library with more than 2,000 books'); b.onclick = () => library().open(); const p = el('span', 'gh-pic'), img = el('img'); p.style.background = 'linear-gradient(160deg, #7c2d12, #f59e0b)'; img.alt = ''; img.decoding = 'async'; img.onerror = () => img.remove(); img.src = 'media/books/library.webp?v=1'; p.append(el('b', '', '📚'), img); b.append(p, el('span', 'gh-name', 'All 2,000 books')); row.append(b); }
        for (const s of library().BOOKS) {
            const b = el('button', 'gh-app gh-book'); b.type = 'button'; b.setAttribute('data-home-book', s.id); b.setAttribute('aria-label', `Read the book ${s.title}`); b.onclick = () => library().open(s.id);
            const p = el('span', 'gh-pic'), img = el('img'); p.style.background = s.color; img.alt = ''; img.decoding = 'async'; img.onerror = () => img.remove(); img.src = `media/books/${s.id}-${s.cover}.webp?v=1`; p.append(el('b', '', '📖'), img); b.append(p, el('span', 'gh-name', s.title)); row.append(b);
        }
        box.append(h, row);
    }
    const count = (n) => `${n} ${n === 1 ? 'game' : 'games'}`;
    function inBooks(box) { // the same words, but in the library
        const t = words.trim(); if (!library() || !library().find || t.length < 3) return; const b = el('button', 'gh-books gh-inbooks', `📚 Look for “${t}” in 2,000 books`); b.type = 'button'; b.onclick = () => library().find(t); box.append(b);
    }
    function draw() {
        const box = root && root.querySelector('.gh-body'); if (!box) return; box.textContent = '';
        for (const c of root.querySelectorAll('.gh-chip')) c.setAttribute('aria-pressed', String(!words && c.getAttribute('data-group') === group));
        root.querySelector('.gh-clear').hidden = !words;
        const nothing = (icon, text) => { const n = el('div', 'gh-none'); n.append(el('b', '', icon), el('span', '', text)); box.append(n); };
        if (words) { const hit = search(words), read = isBookWord(words); if (read) shelf(box); if (read && !hit.length) { inBooks(box); return; } if (hit.length) part(box, `🔍 “${words}”`, hit, false, count(hit.length)); else { nothing('🧐', `No game found for “${words}”. Try another word!`); popularRow(box); } inBooks(box); return; }
        if (group === 'liked') { const l = byId(likedIds()); if (l.length) part(box, '❤️ Your liked games', l, false, count(l.length)); else nothing('🤍', 'Press the heart in a game and you will find it here.'); return; }
        if (group === 'stars' && global.CubeStars) { // the games that miss one or two stars come first
            const S = global.CubeStars, n = S.total(), p = S.next(n), L = all().map((g) => [g, S.of(g.id).n]), some = (f) => L.filter((x) => f(x[1])).map((x) => x[0]), h = el('h2', 'gh-h', `⭐ ${n} of ${S.most()} stars`); h.append(el('small', '', p ? `next prize at ${p[0].toLocaleString('en-US')} stars: ${p[1].toLocaleString('en-US')} coins` : 'you have them all! 👑')); box.append(h);
            part(box, '✨ Almost there', some((k) => k > 0 && k < 3), false, 'one or two stars are missing'); part(box, '👑 All three stars', some((k) => k === 3), true); part(box, '🌱 No star yet', some((k) => !k), false, 'play 2 minutes and the first star is yours'); return;
        }
        if (group === 'new') { const l = all().filter((g) => g.fresh); if (l.length) part(box, '✨ New games', l, false, count(l.length)); else nothing('🛠️', 'New games are being built. Look here again soon!'); return; }
        const chip = CHIPS.find((c) => c[0] === group);
        if (chip && chip[2]) { const l = all().filter((g) => chip[2].test(g.title)); part(box, chip[1], l, false, count(l.length)); return; }
        shelf(box); part(box, '▶️ Keep playing', byId(playedIds()).slice(0, 12), true); popularRow(box); part(box, '❤️ Liked', byId(likedIds()).slice(0, 18), true);
        const titles = [...new Set(all().map((g) => g.title))]; for (const t of titles) { const l = all().filter((g) => g.title === t); part(box, t, l, false, count(l.length)); }
    }
    function build() {
        root = doc.getElementById('game-home'); if (!root) return false; root.textContent = '';
        const top = el('div', 'gh-top'), s = el('label', 'gh-search'), input = el('input'), x = el('button', 'gh-clear', '✕'), chips = el('div', 'gh-chips');
        input.type = 'search'; input.id = 'game-home-search'; input.placeholder = `Search ${all().length} games…`; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Search all games'); input.setAttribute('enterkeyhint', 'search');
        // the browser may write a saved login name in here: words that come while nobody is in the field are wiped
        const wipe = () => { if (doc.activeElement === input || words) return; if (input.value) input.value = ''; };
        input.name = 'game-search'; input.setAttribute('autocorrect', 'off'); input.setAttribute('data-1p-ignore', ''); input.setAttribute('data-lpignore', 'true'); input.onchange = wipe; input.onfocus = () => { if (!words && input.value) input.value = ''; }; for (const ms of [0, 300, 1000, 2500, 5000]) setTimeout(wipe, ms);
        input.oninput = (e) => { if (e && doc.activeElement !== input) { wipe(); return; } words = input.value.trim(); clearTimeout(timer); timer = setTimeout(() => { draw(); if (global.scrollY > 200) global.scrollTo(0, 0); }, 90); };
        input.onkeydown = (e) => { if (e.key === 'Enter') { words = input.value.trim(); const hit = words && search(words)[0]; if (hit) { e.preventDefault(); open(hit.id); } } else if (e.key === 'Escape' && input.value) { e.preventDefault(); clear(); } };
        const clear = () => { input.value = ''; words = ''; draw(); input.focus(); };
        x.type = 'button'; x.setAttribute('aria-label', 'Clear the search'); x.onclick = clear; s.append(el('span', '', '🔍'), input, x);
        for (const [id, name] of CHIPS) { const c = el('button', 'gh-chip', name); c.type = 'button'; c.setAttribute('data-group', id); c.onclick = () => { group = id; words = ''; input.value = ''; draw(); global.scrollTo(0, 0); }; chips.append(c); }
        const line = el('div', 'gh-line'), books = el('button', 'gh-books', '📚 Books'); books.type = 'button'; books.id = 'btn-home-books'; books.setAttribute('aria-label', 'Open the story books'); books.onclick = () => { if (library()) library().open(); }; const form = el('form', 'gh-form'); form.setAttribute('role', 'search'); form.setAttribute('autocomplete', 'off'); form.onsubmit = (e) => e.preventDefault(); form.append(s); line.append(form, books); top.append(line, chips); root.append(top, el('div', 'gh-body')); draw(); return true;
    }

    // ---- going in and out. The back button of the browser or the phone leads back to this screen
    const isHome = () => Boolean(doc.body && doc.body.classList.contains('at-game-home'));
    const note = (state, how) => { try { global.history[how](state, '', state.game ? `?game=${encodeURIComponent(state.game)}` : global.location.pathname); } catch (_) {} };
    function leave(id) { // switchGame calls this for every game that opens
        tick(id || 'runner', 'open');
        if (!isHome()) { const st = global.history && global.history.state; if (st && st.game && id && st.game !== id) note({ game: id, fromHome: st.fromHome }, 'replaceState'); return; }
        homeY = global.scrollY || 0; doc.body.classList.remove('at-game-home'); note({ game: id || 'runner', fromHome: true }, 'pushState'); try { global.scrollTo(0, 0); } catch (_) {}
    }
    function open(id) { if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur(); if (typeof global.switchGame === 'function') global.switchGame(id); else wish = id; } // very early taps wait for the page
    let wish = ''; doc.addEventListener && doc.addEventListener('DOMContentLoaded', () => { if (wish) { const id = wish; wish = ''; global.switchGame(id); } });
    function show(fromBack) {
        if (isHome()) return; try { global.pauseAllActiveGames('game-home'); } catch (_) {}
        const vid = doc.getElementById('cube-comedy-video'); if (vid && !vid.paused) vid.pause();
        for (const p of doc.querySelectorAll('.game-panel.active')) p.classList.remove('active');
        doc.body.classList.add('at-game-home'); draw(); send().then(learn); if (!fromBack) { const st = global.history && global.history.state; if (st && st.fromHome) global.history.back(); else note({ home: true }, 'pushState'); } try { global.scrollTo(0, homeY); } catch (_) {}
    }
    let started = false;
    function start() {
        if (started) return; started = true;
        const css = el('style'); css.textContent = CSS; doc.head.append(css); startCounting();
        if (!build()) { doc.body.classList.remove('at-game-home'); return; }
        if (isHome()) for (const p of doc.querySelectorAll('.game-panel.active')) p.classList.remove('active');
        global.addEventListener('popstate', (e) => { const id = (e.state && e.state.game) || new URLSearchParams(global.location.search).get('game'); if (id) { if (isHome()) { homeY = global.scrollY || 0; doc.body.classList.remove('at-game-home'); } global.switchGame(id); } else show(true); });
        // on this screen the keys belong to the search field and the buttons, not to a sleeping game
        global.addEventListener('keydown', (e) => { const t = e.target, s = doc.getElementById('game-home-search'); if (!isHome() || !(t === doc.body || root.contains(t)) || doc.querySelector('dialog[open]')) return; if (t !== s) e.stopImmediatePropagation(); if (t === doc.body && s && e.key && e.key.length === 1 && /[\p{L}\p{N}]/u.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) s.focus(); }, true);
        global.addEventListener('pageshow', () => { const f = doc.getElementById('game-home-search'); if (f && !words) f.value = ''; if (isHome()) draw(); });
    }
    global.GameHome = { picture: pictureOf, show: () => show(false), leave, search, list: all, isHome, draw, count: tick, popular: () => popular().map((g) => ({ id: g.id, count: total(g.id) })), _start: start, _send: send, _learn: learn };
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, { once: true }); else start();
})(typeof window !== 'undefined' ? window : globalThis);
