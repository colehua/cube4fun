// 📚 The books: ten comics full of word bubbles, and the reader for the giant library (book-library.js, loaded when somebody opens the books). Swipe to turn a page, or use the buttons and the arrow keys.
// The words are in media/books/<book>.txt: "= title | subtitle", "# chapter", "@picture", and one page per line ("/" = new paragraph).
// Every page is a comic page with one or two pictures. The bubbles are inside the picture, next to the one who speaks; thoughts are clouds.
// A real comic page has lines "> picture | words | 2: person 2 says it | 1! shouts it | 0? thinks it | *BOOM!*", one line per panel, an empty line between two pages.
// "-: words" = somebody who is not in the picture.
// "%picture 0.5,0.6 ..." tells where the heads of person 0, 1, 2 ... are, so that a bubble points to the mouth of its speaker
(function (global) {
    'use strict';
    const doc = global.document, KEY = 'cube_craft_books', V = 8;
    const BOOKS = [
        { id: 'puff', title: 'Captain Puff', about: 'The softest hero in the world. His super power: you can bounce on him.', color: '#be123c', cover: 'friend' },
        { id: 'bees', title: 'The Bee Team', about: 'Who stole the honey? And who is snoring?', color: '#b45309', cover: 'hive' },
        { id: 'mud', title: 'Mudgrump and the Big Wash', about: 'The dirtiest hero of all time against far too much soap.', color: '#5b3a1e', cover: 'party' },
        { id: 'stump', title: 'Stumper Wants to Be Tall', about: 'Stilts, a bucket and two rockets. What can go wrong?', color: '#3f6212', cover: 'rocket' },
        { id: 'space', title: 'The Donut from Space', about: 'Officer Dot and Bob meet Zorp. Somebody eats his spaceship.', color: '#86198f', cover: 'land' },
        { id: 'grunk', title: 'Grunk the Mighty', about: 'A small piglin becomes a mighty monster, and then he becomes nice.', color: '#7f1d1d', cover: 'throne' },
        { id: 'fizz', title: 'Fizz Does Not Go Boom', about: 'A creeper is afraid of loud noises.', color: '#166534', cover: 'fizz' },
        { id: 'elo', title: 'The Enderman Who Said Hello', about: 'Three worlds, one friend, and one block of grass.', color: '#4c1d95', cover: 'hello' },
        { id: 'crooks', title: 'The Great Cube-a-Verse Mystery', about: 'Six sneaky crooks, one stolen crown, and too many donuts.', color: '#1e3a8a', cover: 'hide' },
        { id: 'turbo', title: 'Turbo the Turtle', about: 'The slowest racer in the world. He has a frog, a rocket and four short legs.', color: '#0f766e', cover: 'finish' }
    ];
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const texts = {}; // the pages of the books that are loaded
    let dlg = null, stage = null, bar = null, count = null, head = null, book = null, pages = [], at = 0, busy = false, drag = null, back = null;
    let lib = null, coming = null; // the giant library
    // The files of the library come only when somebody opens the books (window.BOOK_FILES in the page)
    function bring() {
        if (lib) return Promise.resolve(lib); if (coming) return coming; const files = global.BOOK_FILES || []; if (!files.length || !doc.head || !doc.head.appendChild) return Promise.resolve(null);
        const one = (src) => new Promise((ok, no) => { if (/mini3d/.test(src) && global.Mini3D) { ok(); return; } const e = doc.createElement('script'); e.src = src; e.async = false; e.onload = () => ok(); e.onerror = () => { e.remove(); no(new Error(src)); }; doc.head.appendChild(e); });
        return (coming = Promise.all(files.map(one)).then(() => (lib = global.BookLibrary || null)).catch(() => { coming = null; return null; }));
    }

    function words(line) { // the words of one comic panel
        const said = line.match(/^(\d+|-)([:!?])\s*(.+)$/); if (said) return { t: said[2] === '!' ? 'shout' : said[2] === '?' ? 'think' : 'say', who: said[1] === '-' ? -1 : Number(said[1]), text: said[3] };
        const bang = line.match(/^\*(.+)\*$/); return bang ? { t: 'bang', text: bang[1] } : { t: 'box', text: line };
    }
    function portions(all) { // at most three bubbles and not too many letters in one picture; the rest goes into the next picture
        const out = [[]]; let size = 0; for (const w of all) { const now = out[out.length - 1], n = w.text.length + 14; if (now.length && (now.length > 2 || size + n > 150)) { out.push([w]); size = n; } else { now.push(w); size += n; } }
        return out;
    }
    function split(part) { // "Hello," said Fizz. -> a bubble and a box
        const out = [];
        for (const bit of part.split(/("[^"]+")/)) { const s = bit.trim(); if (!/[a-z0-9]/i.test(s)) { if (out.length && /^[.!?]+$/.test(s)) out[out.length - 1].text += s; continue; }
            const before = out[out.length - 1]; if (before && before.t === 'box' && (before.open || (s[0] === '"' && !/[.!?,:;]$/.test(before.text)))) { before.text += (/^[.,!?;:]/.test(s) ? '' : ' ') + s; before.open = s[0] === '"'; continue; } // a quoted word inside a sentence
            if (s[0] === '"') { const text = s.slice(1, -1).trim(), loud = /[A-Z]{3}/.test(text) && !/[a-z]{2}/.test(text); out.push({ t: loud || /!!|[A-Z]{4,}!/.test(text) ? 'shout' : 'say', text: text.replace(/,$/, '') }); } else out.push({ t: 'box', text: s.replace(/^[,.;]\s*/, '') }); }
        return out;
    }
    function parse(raw) { // the text file -> a list of pages
        const list = [], heads = {}; let title = '', last = '', panels = null;
        for (const line of String(raw).split(/\r?\n/).map((l) => l.trim())) {
            if (line[0] === '>') { const [pic, ...rest] = line.slice(1).split(' | ').map((s) => s.trim()); if (!panels) list.push({ kind: 'comic', panels: panels = [] }); for (const part of portions(rest.filter(Boolean).map(words))) { if (panels.length > 1) list.push({ kind: 'comic', panels: panels = [] }); panels.push({ pic: pic.replace('~', '_'), words: part }); } continue; }
            panels = null; if (!line) continue;
            if (line[0] === '%') { const [name, ...at2] = line.slice(1).split(/\s+/); heads[name.replace('~', '_')] = at2.map((s) => s === '-' ? null : s.split(',').map(Number)); }
            else if (line[0] === '=') { const [a, b] = line.slice(1).split('|').map((s) => s.trim()); title = a; list.push({ kind: 'cover', title: a, sub: b || '' }); }
            else if (line[0] === '#') list.push({ kind: 'chapter', title: line.slice(1).trim() });
            else if (line[0] === '@') { last = line.slice(1).trim(); list.push({ kind: 'picture', name: last }); }
            else if (line === 'THE END') list.push({ kind: 'end', title });
            else { const parts = line.split('/').map((s) => s.trim()).filter(Boolean); list.push({ kind: 'text', pic: last, parts, words: parts.flatMap(split) }); }
        }
        for (const p of list) if (p.panels) for (const q of p.panels) q.heads = heads[q.pic] || [];
        if (list.length && list[list.length - 1].kind !== 'end') list.push({ kind: 'end', title });
        return list;
    }
    function load(id) {
        if (texts[id]) return Promise.resolve(texts[id]);
        return global.fetch(`media/books/${id}.txt?v=${V}`).then((r) => { if (!r.ok) throw new Error('no book'); return r.text(); }).then((raw) => (texts[id] = parse(raw)));
    }
    const places = () => { try { const p = JSON.parse(global.localStorage.getItem(KEY) || '{}'); return p && typeof p === 'object' ? p : {}; } catch (_) { return {}; } };
    const keep = () => { try { const p = places(); p[book.id] = at; global.localStorage.setItem(KEY, JSON.stringify(p)); } catch (_) { /* no storage */ } };
    const picture = (id, name, alt) => { const i = el('img'); i.src = `media/books/${id}-${name}.webp?v=${V}`; i.alt = alt || ''; i.draggable = false; i.decoding = 'async'; return i; };

    const CSS = `
#cubecraft-books-dialog { inline-size: min(960px, 100vw); max-inline-size: 100vw; block-size: min(760px, 100dvh); max-block-size: 100dvh; margin: auto; padding: 0; border: 3px solid #92400e; border-radius: 18px; background: linear-gradient(180deg, #3b2414, #1c110a); color: #fef3c7; overflow: hidden; font-family: 'Outfit', sans-serif; }
#cubecraft-books-dialog[open] { display: grid; grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr); }
#cubecraft-books-dialog::backdrop { background: rgba(0, 0, 0, 0.72); }
.cb-head, .cb-foot { display: flex; align-items: center; gap: 10px; padding: 8px 12px; }
.cb-head h1 { flex: 1; margin: 0; font: 800 clamp(0.86rem, 3.9vw, 1.15rem) / 1.15 'DynaPuff', cursive; color: #fde68a; -webkit-text-stroke: 0; text-shadow: none; text-align: start; min-inline-size: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; text-wrap: balance; }
.cb-btn { min-block-size: 46px; min-inline-size: 46px; padding: 6px 14px; border-radius: 12px; border: 2px solid #f59e0b; background: #78350f; color: #fff7ed; font: 800 1rem 'Outfit', sans-serif; cursor: pointer; }
.cb-btn:disabled { opacity: 0.35; cursor: default; }
.cb-foot input { flex: 1; min-inline-size: 0; accent-color: #f59e0b; min-block-size: 40px; }
.cb-count { font-weight: 800; min-inline-size: 78px; text-align: center; }
.cb-shelf { overflow: auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 16px; padding: 16px; align-content: start; }
.cb-book { display: flex; flex-direction: column; gap: 6px; padding: 0 0 12px; border: 0; border-radius: 6px 14px 14px 6px; border-inline-start: 12px solid rgba(0, 0, 0, 0.35); background: var(--c); color: #fff; cursor: pointer; text-align: center; box-shadow: 0 10px 22px rgba(0, 0, 0, 0.5); overflow: hidden; font-family: inherit; }
.cb-book:hover, .cb-book:focus-visible { transform: translateY(-4px); outline: 3px solid #fde047; }
.cb-book img { inline-size: 100%; aspect-ratio: 1.6; object-fit: cover; display: block; }
.cb-book strong { font: 800 1.1rem 'DynaPuff', cursive; color: #fde68a; padding: 4px 8px 0; }
.cb-book span { font-size: 0.92rem; padding: 0 10px; }
.cb-book em { font-style: normal; font-weight: 800; font-size: 0.85rem; color: #bbf7d0; }
.cb-stage { position: relative; perspective: 1800px; touch-action: none; margin: 0 10px; overflow: hidden; cursor: grab; user-select: none; -webkit-user-select: none; }
.cb-page { position: absolute; inset: 0; background: linear-gradient(90deg, #d9c7a0 0, #f7ecd2 26px, #fbf3df 60%, #f3e6c8 100%); color: #3b2414; border-radius: 6px 14px 14px 6px; transform-origin: left center; backface-visibility: hidden; -webkit-backface-visibility: hidden; display: flex; flex-direction: column; align-items: center; justify-content: safe center; padding: clamp(16px, 4vw, 44px) clamp(22px, 6vw, 70px); overflow: hidden auto; box-shadow: 0 0 24px rgba(0, 0, 0, 0.4); }
.cb-page.cb-turning { z-index: 2; will-change: transform; }
.cb-page.cb-wait { visibility: hidden; }
.cb-page p { inline-size: 100%; max-inline-size: 34em; margin: 0 0 0.7em; font: 500 clamp(1.15rem, 3.1vmin + 0.35rem, 1.75rem) / 1.5 Georgia, 'Times New Roman', serif; color: #3b2414; }
.cb-page.cb-comic { background: #fff; padding: 8px; gap: 10px; container-type: size; }
.cb-panel { --f: 16px; position: relative; flex: none; aspect-ratio: 4 / 3; inline-size: min(100cqw, calc((100cqh - 10px * (var(--n) - 1)) / var(--n) * 4 / 3)); border: 4px solid #111; border-radius: 4px; overflow: hidden; background: #ffe9a8; box-sizing: border-box; }
.cb-panel > img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; pointer-events: none; }
.cb-panel > svg { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
.cb-w { position: absolute; z-index: 1; inset-block-start: 6px; inset-inline-start: 6px; inline-size: max-content; max-inline-size: 46%; box-sizing: border-box; overflow-wrap: break-word; text-wrap: balance; font: 600 calc(var(--f) * var(--k, 1)) / 1.16 'DynaPuff', 'Outfit', sans-serif; color: #111; opacity: 0; } .cb-set .cb-w { opacity: 1; } .cb-first { --k: var(--lead, 1.14); }
.cb-num { position: absolute; z-index: 3; box-sizing: border-box; inline-size: var(--d); block-size: var(--d); display: grid; place-items: center; border: 2px solid #111; border-radius: 50%; background: #1d4ed8; color: #fff; font: 800 calc(var(--d) * 0.64) / 1 'Outfit', sans-serif; pointer-events: none; } .cb-one { background: #dc2626; }
.cb-hop .cb-w, .cb-hop .cb-num { animation: cb-hop 0.5s calc(var(--o, 0) * 0.6s + 0.1s) ease-in-out; } @keyframes cb-hop { 45% { scale: 1.12; } } @media (prefers-reduced-motion: reduce) { .cb-hop .cb-w, .cb-hop .cb-num { animation: none; } }
.cb-box { background: #fff3a6; border: 2.5px solid #111; padding: 2px 8px; font-size: calc(var(--f) * 0.82 * var(--k, 1)); }
.cb-say, .cb-shout, .cb-think { background: #fff; border: 3px solid #111; border-radius: calc(var(--f) * 1.15); padding: 0.32em 0.72em; text-align: center; }
.cb-shout { border-width: 4.5px; border-radius: 9px 24px 11px 22px; font-weight: 800; }
.cb-think { background: none; border-color: transparent; padding: 0.95em 1.25em; font-style: italic; } /* the cloud is drawn behind the words */
.cb-panel > svg.cb-clouds { z-index: 0; }
.cb-bang { font-size: calc(var(--f) * 1.6); font-weight: 800; line-height: 1; color: #ffe600; -webkit-text-stroke: 5px #b91c1c; paint-order: stroke fill; rotate: -5deg; padding: 2px 8px; max-inline-size: 62%; text-align: center; } .cb-bang:nth-of-type(even) { rotate: 4deg; -webkit-text-stroke-color: #1d4ed8; }
@media (min-width: 700px) and (max-height: 620px) { .cb-page.cb-comic { flex-direction: row; justify-content: center; } .cb-panel { inline-size: min(calc((100cqw - 10px * (var(--n) - 1)) / var(--n)), calc(100cqh * 4 / 3)); } }
.cb-page h2 { margin: 0 0 0.4em; font: 800 clamp(1.5rem, 6vmin, 2.9rem) 'DynaPuff', cursive; color: #7c2d12; text-align: center; text-shadow: none; }
.cb-page.cb-picture { padding: 10px; background: #2a1a10; }
.cb-page.cb-picture img { max-inline-size: 100%; max-block-size: 100%; inline-size: 100%; block-size: 100%; object-fit: contain; border-radius: 10px; pointer-events: none; }
.cb-page.cb-cover, .cb-page.cb-end { background: var(--c); color: #fff; }
.cb-page.cb-cover h2, .cb-page.cb-end h2 { color: #fde68a; } .cb-page.cb-cover p, .cb-page.cb-end p { color: #fff; text-align: center; }
.cb-page.cb-cover img { max-inline-size: min(100%, 560px); max-block-size: 48%; border-radius: 12px; margin-block-end: 16px; border: 4px solid #fbbf24; pointer-events: none; }
.cb-page.cb-chapter h2::after { content: '❖'; display: block; font-size: 0.6em; color: #b45309; margin-block-start: 0.6em; }
@media (max-width: 520px) { .cb-foot .cb-btn, .cb-head .cb-btn { padding: 6px 10px; } .cb-count { min-inline-size: 62px; font-size: 0.9rem; } }
`;
    function build() {
        if (dlg) return;
        const style = el('style'); style.textContent = CSS; doc.head.append(style);
        dlg = el('dialog'); dlg.id = 'cubecraft-books-dialog'; dlg.setAttribute('aria-labelledby', 'cb-title'); doc.body.append(dlg);
        for (const type of ['keydown', 'keyup']) dlg.addEventListener(type, (ev) => { ev.stopPropagation(); if (type === 'keydown') key(ev); });
        dlg.addEventListener('cancel', (ev) => { if (book) { ev.preventDefault(); shelf(); } }); // Escape: first back to the shelf
        dlg.addEventListener('close', () => { drag = null; if (lib && lib.shown) lib.shown(null, tools); if (back && back.focus) try { back.focus({ preventScroll: true }); } catch (_) { /* gone */ } });
    }
    const button = (text, label, fn) => { const b = el('button', 'cb-btn', text); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; b.addEventListener('click', fn); return b; };
    function top(title, ...left) {
        head = el('div', 'cb-head'); const h = el('h1', '', title); h.id = 'cb-title';
        head.append(...left, h, button('✕', 'Close the books', close)); return head;
    }
    function shelf() {
        book = null; busy = false; drag = null; drop(); if (lib && lib.shown) lib.shown(null, tools); if (lib && lib.home) { lib.home(tools); return; }
        if ((global.BOOK_FILES || []).length) { const wait = el('div', 'cb-shelf', '📚 The library opens...'); dlg.replaceChildren(top('📚 The Giant Library'), wait); bring().then((l) => { if (!book && dlg.open && wait.parentNode) { if (l) l.home(tools); else small(); } }); return; }
        small();
    }
    function small() { // the ten comics alone: the library did not come
        const was = places(), box = el('div', 'cb-shelf');
        for (const b of BOOKS) {
            const c = el('button', 'cb-book'); c.type = 'button'; c.style.setProperty('--c', b.color); c.append(picture(b.id, b.cover), el('strong', '', b.title), el('span', '', b.about), el('em', '', was[b.id] > 0 ? `📖 Go on at page ${was[b.id] + 1}` : '✨ Start to read')); c.addEventListener('click', () => read(b.id)); box.append(c);
        }
        dlg.replaceChildren(top('📚 Story Books'), box);
    }
    function read(id) {
        drop(); book = BOOKS.find((b) => b.id === id) || (lib && lib.book(id)); if (!book) { shelf(); return Promise.resolve(); } const mine = book;
        const note = el('div', 'cb-shelf', '📖 The book opens...'); dlg.replaceChildren(top(book.title, button('📚', 'All books', shelf)), note);
        return (book.lib ? Promise.resolve().then(() => lib.pages(book)) : load(id)).then((list) => {
            if (book !== mine) return;
            pages = list; at = Math.max(0, Math.min(pages.length - 1, Math.floor(Number(places()[id])) || 0)); busy = false;
            stage = el('div', 'cb-stage'); stage.setAttribute('aria-live', 'polite');
            const foot = el('div', 'cb-foot'); bar = el('input'); bar.type = 'range'; bar.min = '1'; bar.max = String(pages.length); bar.step = '1'; bar.setAttribute('aria-label', 'Page'); bar.addEventListener('input', () => { if (!busy) go(Number(bar.value) - 1); });
            count = el('div', 'cb-count'); foot.append(button('◀', 'Page before', () => turn(-1)), bar, count, button('▶', 'Next page', () => turn(1)));
            stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, up);
            dlg.replaceChildren(top(book.title, button('📚', 'All books', shelf)), stage, foot); go(at);
        }).catch(() => { if (book === mine) note.textContent = '📡 The book did not open. Check the internet, go back to the shelf, and try again.'; });
    }
    // Where do the bubbles go? Everything is inside the picture, next to the head of the speaker, no bubble covers a face, and what one reads first stands first:
    // the next bubble is always lower, or in the same row further right. Every bubble has its number, and the first one is the biggest.
    // items = [{ w, h, head: [x, y] or null, off, bang }] in pixels of the panel, heads = all heads. Gives [{ x, y }] and how bad it is (0 = perfect)
    const LEAD = 1.14, badge = (f) => Math.round(Math.max(18, f * 1.32)), edge = (f) => Math.round(badge(f) * 0.44); // the number stands on the corner of its bubble
    const before = (ax, ay, aw, ah, bx, by, bh) => { const low = by - ay; if (low >= ah * 0.62) return 0; if (bx >= ax + aw * 0.72 && low >= -Math.min(ah, bh) * 0.3) return low < 0 ? -low * 7 : 0; return 520 + (ah * 0.62 - low) * 4; }; // 0 = everybody reads a before b
    const late = (a, b) => before(a.x, a.y, a.w, a.h, b.x, b.y, b.h);
    const lap = (ax, ay, aw, ah, bx, by, bw, bh, m) => { const p = Math.min(ax + aw, bx + bw) - Math.max(ax, bx) + m; if (p <= 0) return 0; const q = Math.min(ay + ah, by + bh) - Math.max(ay, by) + m; return q > 0 ? p * q : 0; }; // how much two boxes lie on each other
    function through(x, y, dx, dy, bx, by, bw, bh) { // which part of the line from x, y goes through a box?
        let a = 0, b = 1; for (let k = 0; k < 2; k++) { const d = k ? dy : dx, lo = k ? by - y : bx - x, hi = lo + (k ? bh : bw); if (Math.abs(d) < 1e-6) { if (lo > 0 || hi < 0) return 0; continue; } let u = lo / d, v = hi / d; if (u > v) { const t = u; u = v; v = t; } if (u > a) a = u; if (v < b) b = v; if (a >= b) return 0; } return b - a;
    }
    function place(W, H, items, heads) {
        const pad = 6, R = W * 0.075, n = items.length, side = (px, py, qx, qy, x, y) => (qx - px) * (y - py) - (qy - py) * (x - px); let xs = [], ys = [];
        const cost = (i, x, y, most) => { // most = a better place is known already: stop early
            const s = items[i], w = s.w, h = s.h, mx = x + w / 2, my = y + h / 2, a = s.head; let c = 0; for (const f of heads) c += lap(x, y, w, h, f[0] - R, f[1] - R, 2 * R, 2 * R, 0) * 0.9; if (c > most) return c;
            if (a) { const dx = Math.max(x - a[0], 0, a[0] - x - w), dy = Math.max(y - a[1], 0, a[1] - y - h), d = Math.sqrt(dx * dx + dy * dy); c += Math.abs(d - R * 1.25) * 3.4 + (y > a[1] ? 120 : 0); for (const f of heads) if (f !== a) { const ex = Math.max(x - f[0], 0, f[0] - x - w), ey = Math.max(y - f[1], 0, f[1] - y - h), e = Math.sqrt(ex * ex + ey * ey); if (e < d) c += 150 + (d - e) * 3; } }
            else if (s.off) c += Math.min(x, W - x - w) * 4 + y; else if (s.note) c += x * 3 + y * 4; else c += y * 0.8 + Math.abs(mx - W / 2) * 0.25; if (c > most) return c;
            for (let j = 0; j < n; j++) {
                if (j === i || xs[j] === undefined) continue; const o = items[j], X = xs[j], Y = ys[j], b = o.head, nx = X + o.w / 2, ny = Y + o.h / 2; c += lap(x, y, w, h, X, Y, o.w, o.h, 5) * 6;
                if (!s.bang && !o.bang) c += j < i ? before(X, Y, o.w, o.h, x, y, h) : before(x, y, w, h, X, Y, o.h); else { const dy = j < i ? my - ny : ny - my; if (dy < 4) c += Math.min(160, 60 + 4 - dy); } if (c > most) return c;
                if (a) c += through(mx, my, a[0] - mx, a[1] - my, X, Y, o.w, o.h) * 2000; if (b) c += through(nx, ny, b[0] - nx, b[1] - ny, x, y, w, h) * 2000;
                if (a && b && a !== b && side(mx, my, a[0], a[1], nx, ny) * side(mx, my, a[0], a[1], b[0], b[1]) < 0 && side(nx, ny, b[0], b[1], mx, my) * side(nx, ny, b[0], b[1], a[0], a[1]) < 0) c += 240; // two tails that cross
            } return c;
        };
        const best = (i) => { // first a coarse grid, then twice finer around the best place
            const t = items[i], ex = Math.max(pad, W - t.w - pad), ey = Math.max(pad, H - t.h - pad); let bx = pad, by = pad, low = Infinity; const look = (x, y) => { x = Math.max(pad, Math.min(ex, x)); y = Math.max(pad, Math.min(ey, y)); const c = cost(i, x, y, low); if (c < low) { low = c; bx = x; by = y; } };
            if (xs[i] !== undefined) look(xs[i], ys[i]); const nx = Math.max(1, Math.round((ex - pad) / (W / 11))), ny = Math.max(1, Math.round((ey - pad) / (W / 13))); for (let a = 0; a <= nx; a++) for (let b = 0; b <= ny; b++) look(pad + (ex - pad) * a / nx, pad + (ey - pad) * b / ny);
            for (const step of [W / 26, W / 60]) { const x = bx, y = by; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (a || b) look(x + a * step, y + b * step); } xs[i] = bx; ys[i] = by; return low;
        };
        // three ways to begin: one bubble after the other, the last one first, and all of them like steps from the top to the bottom. The best way wins
        let good = null; for (let way = 0; way < (n < 2 ? 1 : 3); way++) {
            xs = []; ys = []; if (way === 0) for (let i = 0; i < n; i++) best(i); else if (way === 1) for (let i = n - 1; i >= 0; i--) best(i); else { let y = pad; items.forEach((t, i) => { xs[i] = Math.max(pad, Math.min(Math.max(pad, W - t.w - pad), t.head ? t.head[0] - t.w / 2 : pad)); ys[i] = Math.max(pad, Math.min(H - t.h - pad, y)); y += t.h * 0.8; }); }
            let sum = 0, was = Infinity; for (let k = 0; k < 4; k++) { sum = 0; for (let i = 0; i < n; i++) sum += best(i); if (sum > was - 1) break; was = sum; } if (!good || sum < good.sum) good = { xs, ys, sum }; if (sum < 130 * n) break; // this is fine already
        }
        const spots = items.map((t, i) => ({ ...t, x: good.xs[i], y: good.ys[i] })); let bad = 0; spots.forEach((s, i) => { for (let j = 0; j < i; j++) { bad += lap(s.x, s.y, s.w, s.h, spots[j].x, spots[j].y, spots[j].w, spots[j].h, 0); if (!s.bang && !spots[j].bang && late(spots[j], s) > 300) bad += 40; } for (const f of heads) bad += lap(s.x, s.y, s.w, s.h, f[0] - R * 0.7, f[1] - R * 0.7, 1.4 * R, 1.4 * R, 0); if (s.w > W - pad || s.h > H - pad) bad += 1e4; });
        return { spots, bad, sum: good.sum };
    }
    // The tail of a bubble: from its edge to just before the mouth. Gives the three corners, or null when the bubble touches the head
    function tail(s, W) {
        const cx = s.x + s.w / 2, cy = s.y + s.h / 2, off = !s.head, to = off ? [cx < W / 2 ? -14 : W + 14, cy + s.h * 0.2] : s.head, dx = to[0] - cx, dy = to[1] - cy, L = Math.hypot(dx, dy) || 1;
        const side = Math.abs(dx) * s.h > Math.abs(dy) * s.w, w = Math.min(11, (side ? s.h : s.w) * 0.22), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
        const bx = side ? (dx > 0 ? s.x + s.w - 4 : s.x + 4) : clamp(cx + dx * 0.55, s.x + w + 12, s.x + s.w - w - 12), by = side ? clamp(cy + dy * 0.55, s.y + w + 6, s.y + s.h - w - 6) : (dy > 0 ? s.y + s.h - 4 : s.y + 4);
        const d = Math.hypot(to[0] - bx, to[1] - by), stop = off ? 0 : W * 0.055, k = Math.max(0, d - stop) / (d || 1); if (d - stop < 8) return null; const tip = [bx + (to[0] - bx) * k, by + (to[1] - by) * k];
        return side ? [[bx, by - w], tip, [bx, by + w]] : [[bx - w, by], tip, [bx + w, by]];
    }
    function cloud(s) { // the round puffs of a thinking cloud around the words, as [x, y, radius]
        const rx = s.w / 2 - s.h * 0.13, ry = s.h * 0.33, n = Math.max(8, Math.min(16, Math.round((s.w + s.h) / (s.h * 0.36)))), out = [];
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + 0.3, c = Math.cos(a), d = Math.sin(a); out.push([s.x + s.w / 2 + Math.sign(c) * Math.pow(Math.abs(c), 0.7) * rx, s.y + s.h / 2 + Math.sign(d) * Math.pow(Math.abs(d), 0.8) * ry, s.h * (i % 2 ? 0.17 : 0.215)]); } return out;
    }
    function order(box, from = 0, all = 0) { // gives every bubble of a picture its number; from = how many were read before on this page, all = bubbles on the page. Sounds have no number
        const list = box.items.filter((t) => !t.bang), many = Math.max(all, list.length) > 1; list.forEach((t, i) => { t.no = many ? from + i + 1 : 0; t.lead = list.length > 1 && i === 0; if (t.lead) t.e.classList.add('cb-first'); }); box.told = true; return from + list.length;
    }
    function panel(q) { // one picture of the comic with its words
        const box = el('div', 'cb-panel'), art = q.pic ? picture(book.id, q.pic, `Picture from the story ${book.title}`) : null; box.items = []; box.heads = (q.heads || []).filter(Boolean); if (art) box.append(art); let side = 0;
        for (const w of q.words) { const e = el('div', `cb-w cb-${w.t}`, w.text), talk = /say|shout|think/.test(w.t); box.items.push({ e, head: (talk && q.heads && q.heads[w.who]) || null, off: talk, note: w.t === 'box', think: w.t === 'think', bang: w.t === 'bang' }); if (talk && !q.heads) e.className += side++ % 2 ? ' cb-r' : ' cb-l'; box.append(e); }
        return box;
    }
    function tails(page) { // puts the bubbles in their places. Works only when the page is on the screen
        if (page && page.fromLib) { lib.ready(page, tools); return; } if (!page || !doc.createElementNS) return;
        for (const box of page.children || []) bubbles(box);
    }
    function bubbles(box) {
        const NS = 'http://www.w3.org/2000/svg', make = (n, o) => { const e = doc.createElementNS(NS, n); for (const k of Object.keys(o)) e.setAttribute(k, o[k]); return e; };
        {
            if (!box.items || !box.items.length || !box.clientWidth) return; for (const t of box.items) if (t.bang === undefined) t.bang = /cb-bang/.test(t.e.className); if (!box.told) order(box); const W = box.clientWidth, H = box.clientHeight, heads = box.heads.map((h) => [h[0] * W, h[1] * H]); let done = null;
            for (const [f, lead] of [[1, LEAD], [1, 1.05], [0.92, LEAD], [0.92, 1.05], [0.84, 1.05], [0.76, 1.05], [0.68, 1.05]]) { // smaller letters only when there is no room
                const px = Math.max(10.5, Math.min(23, W / 27) * f), e = (t) => (t.no ? edge(px) : 0); box.style.setProperty('--f', `${px.toFixed(1)}px`); box.style.setProperty('--lead', String(lead));
                const got = place(W, H, box.items.map((t) => ({ w: t.e.offsetWidth + 2 + e(t), h: t.e.offsetHeight + 2 + e(t), head: t.head ? heads[box.heads.indexOf(t.head)] : null, off: t.off, note: t.note, bang: t.bang })), heads); if (!done || got.bad < done.bad) done = { ...got, f, lead }; if (got.bad < 1) break; if (!box.items.some((t) => t.lead) && lead === LEAD && f < 1) continue;
            }
            const size = Math.max(10.5, Math.min(23, W / 27) * done.f), out = edge(size); box.style.setProperty('--f', `${size.toFixed(1)}px`); box.style.setProperty('--lead', String(done.lead)); box.style.setProperty('--d', `${badge(size)}px`); for (const old of box.nums || []) old.remove(); box.nums = []; if (box.svg) box.svg.remove(); if (box.sky) box.sky.remove(); const sky = make('svg', { class: 'cb-clouds', width: W, height: H, viewBox: `0 0 ${W} ${H}` }), svg = make('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` });
            done.spots.forEach((at2, i) => { const t = box.items[i], q = t.no ? out : 0, s = { ...at2, x: at2.x + q, y: at2.y + q, w: at2.w - q, h: at2.h - q }; if (t.no) { const num = el('b', `cb-num${t.no === 1 ? ' cb-one' : ''}`, String(t.no)); num.setAttribute('aria-hidden', 'true'); num.style.left = `${at2.x.toFixed(1)}px`; num.style.top = `${at2.y.toFixed(1)}px`; for (const e of [num, t.e]) e.style.setProperty('--o', String(t.no - 1)); box.nums.push(num); } t.e.style.left = `${s.x.toFixed(1)}px`; t.e.style.top = `${s.y.toFixed(1)}px`; if (t.think) { const puffs = cloud(s); for (const more of [2.6, 0]) { for (const [x, y, r2] of puffs) sky.appendChild(make('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: (r2 + more).toFixed(1), fill: more ? '#111' : '#fff' })); if (!more) sky.appendChild(make('ellipse', { cx: s.x + s.w / 2, cy: s.y + s.h / 2, rx: s.w * 0.42, ry: s.h * 0.4, fill: '#fff' })); } } if (!t.off) return; const c = tail(s, W); if (!c) return;
                if (t.think) for (const [u, r2] of [[0.12, 8], [0.55, 5.5], [1, 3.4]]) svg.appendChild(make('circle', { cx: (c[0][0] + c[2][0]) / 2 + (c[1][0] - (c[0][0] + c[2][0]) / 2) * u, cy: (c[0][1] + c[2][1]) / 2 + (c[1][1] - (c[0][1] + c[2][1]) / 2) * u, r: r2 * Math.max(0.7, Math.min(1.5, W / 480)), fill: '#fff', stroke: '#111', 'stroke-width': 2.5 }));
                else svg.appendChild(make('path', { d: `M${c.map((v) => v.map((n) => n.toFixed(1)).join(' ')).join('L')}`, fill: '#fff', stroke: '#111', 'stroke-width': 3, 'stroke-linejoin': 'round' })); });
            box.append(sky, svg, ...box.nums); box.svg = svg; box.sky = sky; box.classList.add('cb-set'); // the bubbles have no line where the tail begins: the tail is drawn on top
        }
    }
    function sheet(i) { // one page of the book
        const p = pages[i]; if (p.lib) { const had = kept.get(i); if (had) return had; const e = lib.sheet(p, i, tools); e.fromLib = true; kept.set(i, e); return e; }
        const box = el('div', `cb-page cb-${p.kind}`); box.style.setProperty('--c', book.color);
        if (p.kind === 'cover') box.append(picture(book.id, book.cover), el('h2', '', p.title), el('p', '', p.sub), el('p', '', '👆 Swipe to turn the page'));
        else if (p.kind === 'chapter') box.append(el('h2', '', p.title));
        else if (p.kind === 'picture') box.append(picture(book.id, p.name, `Picture from the story ${book.title}`));
        else if (p.kind === 'end') { box.append(el('h2', '', 'The End'), el('p', '', '🎉 You read the whole book!'), button('📚 Choose the next book', 'All books', shelf)); }
        else { box.style.setProperty('--n', String(p.panels.length)); const all = p.panels.reduce((n, q) => n + q.words.filter((w) => w.t !== 'bang').length, 0); let read = 0; for (const q of p.panels) { const b = panel(q); read = order(b, read, all); box.append(b); } }
        return box;
    }
    const hop = (page) => { if (!page.classList || !page.classList.remove) return; page.classList.remove('cb-hop'); void page.offsetWidth; page.classList.add('cb-hop'); }; // the bubbles hop in the order in which one reads them
    function go(i) {
        at = Math.max(0, Math.min(pages.length - 1, i)); const now = sheet(at); if (now.fromLib) flat(now); stage.replaceChildren(now); tails(now); hop(now); if (now.fromLib) after(now); count.textContent = `${at + 1} / ${pages.length}`; bar.style.visibility = book.way ? 'hidden' : ''; bar.value = String(at + 1); keep();
        for (const n of [1, 2]) { const p = pages[at + n]; if (p && p.kind === 'picture') picture(book.id, p.name); else if (p && p.panels) for (const q of p.panels) picture(book.id, q.pic); } // load the next picture early
    }
    // library: throw away the pages that are far, and paint the next one while nobody waits for it
    const kept = new Map(); let soon = 0;
    const flat = (e) => { e.classList.remove('cb-turning', 'cb-wait'); e.style.transform = e.style.filter = ''; };
    function drop(from = -9, to = -9) { for (const [k, e] of kept) if (k < from || k > to) { kept.delete(k); if (e.end) e.end(); } global.clearTimeout && global.clearTimeout(soon); }
    function after(now) {
        if (now.next) drop(at, at); else drop(at - 1, at + 1); const mine = book, i = at + 1; if (lib.shown) lib.shown(now, tools); if (now.next) return;
        soon = global.setTimeout(() => { if (book !== mine || busy || drag || at !== i - 1 || !pages[i] || kept.has(i)) return; const e = sheet(i); e.classList.add('cb-wait'); stage.append(e); tails(e); }, 260);
    }
    // A turn: the page swings around the back of the book. how far = 0 (flat) to 1 (turned)
    function lift(dir) {
        const here = kept.get(at), own = here && here.next ? here.next(dir) : at + dir; if (own === null || own === undefined || own < 0 || own >= pages.length || own === at) { if (here && here.nudge && dir > 0) here.nudge(); return null; } const to = own;
        const moving = sheet(dir > 0 ? at : to), under = sheet(dir > 0 ? to : at); if (moving.fromLib) flat(moving); if (under.fromLib) flat(under); moving.classList.add('cb-turning'); stage.replaceChildren(under, moving); if (lib && lib.shown && moving.fromLib) lib.shown(null, tools); tails(under); tails(moving);
        return { dir, to, moving, far: 0, here };
    }
    const bend = (t, far) => { t.far = far; const open = t.dir > 0 ? far : 1 - far; t.moving.style.transform = `rotateY(${(-open * 178).toFixed(1)}deg)`; t.moving.style.filter = `brightness(${(1 - 0.35 * Math.sin(Math.min(1, open) * Math.PI)).toFixed(2)})`; };
    function finish(t, done) {
        busy = true; const calm = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches, from = t.far, to = done ? 1 : 0, ms = calm ? 1 : 90 + 330 * Math.abs(to - from), mine = book, t0 = global.performance.now();
        const step = () => { if (book !== mine || !stage) { busy = false; return; } const u = Math.min(1, (global.performance.now() - t0) / ms), e = u * u * (3 - 2 * u); bend(t, from + (to - from) * e); if (u < 1) global.requestAnimationFrame(step); else { busy = false; if (done && t.here && t.here.left) t.here.left(t.dir); go(done ? t.to : at); } };
        step();
    }
    function turn(dir) { if (busy || drag || !book || !pages.length) return false; const t = lift(dir); if (!t) return false; bend(t, 0); finish(t, true); return true; }
    function down(ev) { if (busy || drag || (ev.target.closest && (ev.target.closest('button') || (book && book.lib && ev.target.closest('.cl-play, input, textarea, a'))))) return; drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: null, at: global.performance.now(), box: ev.target.closest ? ev.target.closest('.cb-page') : null, top: 0 }; drag.top = drag.box ? drag.box.scrollTop : 0; try { stage.setPointerCapture(ev.pointerId); } catch (_) { /* a test or an old browser */ } }
    function move(ev) {
        if (!drag || ev.pointerId !== drag.id) return; const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y, wide = stage.clientWidth || 600;
        if (!drag.t) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { if (drag.box) drag.box.scrollTop = drag.top - dy; return; } if (Math.abs(dx) < 10) return; drag.t = lift(dx < 0 ? 1 : -1); if (!drag.t) { drag = null; return; } }
        bend(drag.t, Math.max(0, Math.min(1, -dx * drag.t.dir / (wide * 0.75))));
    }
    function up(ev) {
        if (!drag || ev.pointerId !== drag.id) return; const d = drag, dx = ev.clientX - d.x; drag = null;
        if (d.t) { const fast = Math.abs(dx) > 34 && -dx * d.t.dir > 0 && global.performance.now() - d.at < 350; finish(d.t, ev.type !== 'pointercancel' && (fast || d.t.far > 0.3)); return; }
        if (ev.type === 'pointerup' && Math.abs(dx) < 8 && Math.abs(ev.clientY - d.y) < 8) { const r = stage.getBoundingClientRect(), x = (ev.clientX - r.left) / (r.width || 1); if (x > 0.72) turn(1); else if (x < 0.28) turn(-1); } // a tap at the side
    }
    function key(ev) {
        if (!book || (ev.target && (ev.target.type === 'range' || ev.target.tagName === 'INPUT'))) return; const e = kept.get(at); if (e && e.keys && !ev.ctrlKey && !ev.metaKey && !ev.altKey && e.keys(ev)) { ev.preventDefault(); return; }
        if (ev.key === 'ArrowRight' || ev.key === 'PageDown') { ev.preventDefault(); turn(1); } else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') { ev.preventDefault(); turn(-1); }
    }
    if (global.addEventListener) global.addEventListener('resize', () => { if (book && stage && !busy && !drag) for (const e of [...stage.children]) tails(e); if (!book && lib && lib.resize && dlg && dlg.open) lib.resize(tools); });
    const tools = { el, button, top, picture, places, bubbles, read, shelf, turn, BOOKS, get dlg() { return dlg; }, get book() { return book; }, get at() { return at; }, get busy() { return busy || Boolean(drag); }, go: (i) => { if (!busy) go(i); } };
    function open(id) { build(); back = doc.activeElement; if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); } if (id && BOOKS.some((b) => b.id === id)) { bring(); read(id); } else if (id && (global.BOOK_FILES || []).length) { shelf(); bring().then((l) => { if (l && !book && l.book(id)) read(id); }); } else shelf(); return true; }
    function find(words) { open(); return bring().then((l) => { if (!l || !l.look || book) return false; l.look(words); shelf(); return true; }); }
    function close() { if (lib && lib.shown) lib.shown(null, tools); drop(); if (dlg && dlg.open) dlg.close(); book = null; }
    global.CubeCraftBooks = { open, find, close, isOpen: () => Boolean(dlg && dlg.open), BOOKS, _parse: parse, _place: place, _late: late, _order: order, _edge: edge, _lead: LEAD, _tail: tail, _cloud: cloud, _state: () => ({ at, count: pages.length, busy, book: book && book.id }), _turn: turn, _read: read, _down: down, _move: move, _up: up, _bring: bring, _tools: () => tools, _kept: () => kept };
})(typeof window !== 'undefined' ? window : globalThis);
