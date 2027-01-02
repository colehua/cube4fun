// 📦 The code of the games comes in packs. The home screen shows first; then the packs load one after another in the background.
// When a player opens a game whose pack is not here yet, that pack loads at once. Nothing is left out, only the order is better.
(function (global) {
    'use strict';
    const doc = global.document, X = 'arcade-extra-games-';
    const WHERE = { // which game lives in which pack
        a: 'circle slither redlight tank td soccer', b: 'hockey pinball bowling knife miner clicker', c: 'dalgona marbles glassbridge squidfinal mingle pentathlon ddakji',
        d: 'suika parking rhythm asteroids holeio digdug pacmaze volleyball plinko jetski colorsort dragon', e: 'brawl vampire angry jetpack fruit billiards sub climb laser sumo whip',
        f: 'baseball boxing skate ski surf tennis bmx f1 darts karate curling dodgeball', g: 'mech sniper zombie heli wizard pirate ninja bomber turret brawler gladiator alien',
        h: 'mine connect4 battleship checkers memory pipes blocks wordle mahjong sudoku nonogram tower', i: 'burger sushi lemonade farm claw gravity snakeio piano rope stackjump draw bossrush',
        j: 'mazeescape', k: 'cubecraft', l: 'coverrun', m: 'trainescape floorislava siegecatapult ufoabduct pirateship snowboard', n: 'battle', o: 'logbalance', p: 'stuff', q: 'bestdrawing', r: 'mygame',
        s: 'polarity shadowmaze beatmaker orbitsling railswitch alchemylab', t: 'mintdetective untangle boomerang', u: 'cubegarden', v: 'gobblox', w: 'obby', x: 'bonkdummy', y: 'smashfest', z: 'hideseek', za: 'tycoon', zb: 'jumper'
    };
    const NEEDS_3D = 'uvwxyz', ALSO = { circle: 'arcade-chat.js', hideseek: 'arcade-chat.js', tycoon: ['arcade-chat.js', 'book-art.js'], jumper: 'book-art.js' }, packOf = {}; for (const k of Object.keys(WHERE)) for (const id of WHERE[k].split(' ')) packOf[id] = `${X}${k}.js`;
    // Real 3D pictures of the flat games: a game opens without waiting, and its 3D picture comes a moment later (m to r: the catalog games m_…)
    const LOOK = { a: 'breaker snake flappy space pong catch bubble dodge balloon tetris crush jump golf', b: 'mine connect4 checkers pipes blocks wordle sudoku nonogram tower', c: 'suika colorsort rhythm asteroids pacmaze plinko dragon pinball knife miner', d: 'angry jetpack fruit billiards climb laser whip brawl vampire sub', e: 'baseball ski f1 darts karate curling', f: 'sniper zombie heli wizard pirate ninja bomber turret alien', g: 'burger piano bossrush marbles shadowmaze mintdetective untangle', h: '2048 pairs whack simon reflex blitz', i: 'volleyball boomerang beatmaker clicker sushi lemonade farm', m: 'orbit_strike samurai_dash code_bot laser_mirror sand_fall sub_sonar constellation', n: 'lights_out knight_tour math_blitz odd_cube stroop_clash pattern_recall binary_vault highlow_vault reversi_ai ttt_4x4 f1_lights', o: 'spotlight_step origami_fold vault_lockpick hammer_bell gravity_water circuit_logic frog_tongue', p: 'gear_works tramp_flip flock_herd paper_toss balloon_keep penguin_dive rope_swinger chameleon draw_ramp airport traffic_cop scoop_tower elevator_boss', q: 'ski_jump domino_chain whale_splash qix_slicer paint_turf fossil_brush haunt_freeze planet_orbit penalty_keeper tether_smash', r: 'police_pursuit ninja_wall wave_tuner reactor_cool orbit_deflect unicycle_wire mars_lander geo_wave warp_tube firewall_sort card_war blackjack_21 pyramid_13 yahtzee_rush slide_15 color_flood' }, lookOf = {}; for (const k of Object.keys(LOOK)) for (const id of LOOK[k].split(' ')) lookOf[(k > 'l' ? 'm_' : '') + id] = `arcade-look3d-${k}.js`;
    const files = () => global.GAME_PACK_FILES || [], base = (f) => f.split('?')[0], state = {}; // state: file -> promise, then .ok = true
    const isMega = (id) => /^m_/.test(id) || id === 'mega200' || (Array.isArray(global.MEGA_200_GAMES) && global.MEGA_200_GAMES.some((g) => g && g.id === id));
    function needs(id) { // the files that a game needs, in the right order
        const list = [`${X}a.js`], own = packOf[id];
        if (isMega(String(id))) list.push('arcade-mega-200-art.js', 'arcade-mega-200-engines-a.js', 'arcade-mega-200-engines-c.js', 'arcade-mega-200-engines-d.js', 'arcade-mega-200-engines-b.js'); else if (!own) return []; else { if (NEEDS_3D.includes(own.slice(X.length, X.length + 1))) list.push('arcade-mini3d.js'); if (ALSO[id]) list.push(...[].concat(ALSO[id])); if (own !== list[0]) list.push(own); }
        return list.filter((f) => files().some((q) => base(q) === f));
    }
    const soon = (id) => (lookOf[id] && !has(lookOf[id]) ? loadAll(['arcade-mini3d.js', 'book-art.js', 'arcade-look3d.js', 'arcade-look3d-kit.js', ...(/^m_/.test(id) ? ['arcade-look3d-m.js', ...(/-r\.js$/.test(lookOf[id]) ? ['arcade-look3d-n.js'] : [])] : []), lookOf[id]].filter((f) => files().some((q) => base(q) === f))).then(() => true, () => false) : Promise.resolve(Boolean(lookOf[id])));
    const has = (f) => Boolean(state[f] && state[f].ok), ready = (id) => needs(id).every(has);
    function load(f) {
        if (state[f]) return state[f].p; const s = state[f] = { ok: false }, src = files().find((q) => base(q) === f);
        return (s.p = new Promise((done, bad) => { const e = doc.createElement('script'); e.src = src; e.async = false; e.onload = () => { s.ok = true; try { after(f); } catch (_) {} done(); }; e.onerror = () => { delete state[f]; e.remove(); bad(new Error(f)); }; doc.head.appendChild(e); }));
    }
    async function loadAll(list) { for (const f of list) await load(f); }
    function after(f) { // buttons and lists that look at the games
        if (f === `${X}a.js` && global.CubeLikesHistory && !after.done) { after.done = true; global.CubeLikesHistory.initGamesPage(); }
        if (global.CubeProgress && typeof global.CubeProgress.mountRestartButtons === 'function') global.CubeProgress.mountRestartButtons();
    }
    // ---- a small sign while a game comes
    let sign = null, turn = 0;
    function show(text, again) {
        if (!sign) { sign = doc.createElement('div'); sign.id = 'game-pack-wait'; sign.setAttribute('role', 'status'); sign.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(8,15,35,.72)'; doc.body.appendChild(sign); }
        sign.textContent = ''; const b = doc.createElement('button'); b.type = 'button'; b.textContent = text; b.style.cssText = "font:700 1.25rem 'DynaPuff',system-ui,sans-serif;color:#fff;background:#1d4ed8;border:3px solid #dbeafe;border-radius:18px;padding:18px 28px;box-shadow:0 10px 30px rgba(0,0,0,.5)"; b.onclick = again || (() => { turn++; sign.hidden = true; sign.style.display = 'none'; }); sign.appendChild(b); sign.hidden = false; sign.style.display = 'grid';
    }
    const hide = () => { if (sign) { sign.hidden = true; sign.style.display = 'none'; } };
    function open(id, go) { // go: opens the game when its code is here
        const my = ++turn, timer = setTimeout(() => { if (my === turn) show('🎮 The game is coming…'); }, 120);
        return loadAll(needs(id)).then(() => { clearTimeout(timer); if (my !== turn) return; hide(); go(id); }, () => { clearTimeout(timer); if (my === turn) show('📡 No internet? Tap here to try again', () => open(id, go)); });
    }
    // ---- in the background, one pack at a time, with a rest between them, so the page stays quick
    const atHome = () => Boolean(doc.body && doc.body.classList && doc.body.classList.contains('at-game-home')), nap = (ms) => new Promise((f) => setTimeout(f, ms));
    const rest = () => (atHome() ? Promise.resolve() : nap(3000)).then(() => new Promise((f) => { if (typeof global.requestIdleCallback === 'function') global.requestIdleCallback(() => f(), { timeout: 1500 }); else setTimeout(f, 60); })); // somebody plays: load slowly, so the game does not shake
    async function background() {
        const wish = (() => { try { return new URLSearchParams(global.location.search).get('game') || ''; } catch (_) { return ''; } })();
        try { await loadAll([`${X}a.js`, ...needs(wish)]); } catch (_) {}
        for (let round = 0; round < 3; round++) { let left = 0; for (const f of files().map(base)) if (!has(f)) { await rest(); try { await load(f); } catch (_) { left++; } } if (!left) break; await nap(4000); }
    }
    global.GamePacks = { ready, needs, soon, lookOf, open, load, background, packOf, isOpen: () => Boolean(sign && !sign.hidden) };
})(typeof window !== 'undefined' ? window : globalThis);
