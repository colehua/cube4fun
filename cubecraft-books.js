// 📚 The story books of CubeCraft: four books of about 100 pages. Swipe to turn a page, or use the buttons and the arrow keys.
// The words are in media/books/<book>.txt: "= title | subtitle", "# chapter", "@picture", and one page per line ("/" = new paragraph).
// Every page is a comic page: what people say goes into word bubbles, the rest into yellow boxes, next to a picture.
// A real comic page has lines "> picture | words | 2: person 2 says it | 1! shouts it | 0? thinks it | *BOOM!*", one line per panel, an empty line between two pages.
// "%picture 0.5,0.6 ..." tells where the heads of person 0, 1, 2 ... are, so that a bubble points to the mouth of its speaker
(function (global) {
    'use strict';
    const doc = global.document, KEY = 'cube_craft_books', V = 2, PW = 640, PH = 480;
    const BOOKS = [
        { id: 'grunk', title: 'Grunk the Mighty', about: 'A small piglin becomes a mighty monster, and then he becomes nice.', color: '#7f1d1d', cover: 'throne' },
        { id: 'fizz', title: 'Fizz Does Not Go Boom', about: 'A creeper is afraid of loud noises.', color: '#166534', cover: 'fizz' },
        { id: 'elo', title: 'The Enderman Who Said Hello', about: 'Three worlds, one friend, and one block of grass.', color: '#4c1d95', cover: 'hello' },
        { id: 'crooks', title: 'The Great Cube-a-Verse Mystery', about: 'A comic! Six sneaky crooks, one stolen crown, and too many donuts.', color: '#1e3a8a', cover: 'hide' }
    ];
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const texts = {}; // the pages of the books that are loaded
    let dlg = null, stage = null, bar = null, count = null, head = null, book = null, pages = [], at = 0, busy = false, drag = null, back = null;

    function words(line) { // the words of one comic panel
        const said = line.match(/^(\d+)([:!?])\s*(.+)$/); if (said) return { t: said[2] === '!' ? 'shout' : said[2] === '?' ? 'think' : 'say', who: Number(said[1]), text: said[3] };
        const bang = line.match(/^\*(.+)\*$/); return bang ? { t: 'bang', text: bang[1] } : { t: 'box', text: line };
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
            if (line[0] === '>') { const [pic, ...rest] = line.slice(1).split(' | ').map((s) => s.trim()); if (!panels) list.push({ kind: 'comic', panels: panels = [] }); panels.push({ pic: pic.replace('~', '_'), words: rest.filter(Boolean).map(words) }); continue; }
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
#cubecraft-books-dialog[open] { display: grid; grid-template-rows: auto minmax(0, 1fr) auto; }
#cubecraft-books-dialog::backdrop { background: rgba(0, 0, 0, 0.72); }
.cb-head, .cb-foot { display: flex; align-items: center; gap: 10px; padding: 8px 12px; }
.cb-head h1 { flex: 1; margin: 0; font: 800 1.15rem 'DynaPuff', cursive; color: #fde68a; -webkit-text-stroke: 0; text-shadow: none; text-align: start; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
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
.cb-page p { inline-size: 100%; max-inline-size: 34em; margin: 0 0 0.7em; font: 500 clamp(1.15rem, 3.1vmin + 0.35rem, 1.75rem) / 1.5 Georgia, 'Times New Roman', serif; color: #3b2414; }
.cb-page.cb-comic, .cb-page.cb-text { background: #fff; padding: 10px; gap: 10px; justify-content: flex-start; align-items: stretch; }
.cb-panel { position: relative; flex: 1 1 0; min-block-size: min-content; inline-size: 100%; max-inline-size: 700px; margin-inline: auto; display: flex; flex-direction: column; border: 4px solid #111; border-radius: 4px; overflow: hidden; background: #ffe9a8; box-sizing: border-box; }
.cb-panel > img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; object-position: center bottom; pointer-events: none; }
.cb-panel > svg { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; pointer-events: none; }
.cb-words { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 8px clamp(96px, 17vh, 150px); font: 600 clamp(0.95rem, 1.6vmin + 0.55rem, 1.25rem) / 1.25 'DynaPuff', 'Outfit', sans-serif; color: #111; }
.cb-words > * { max-inline-size: 88%; box-sizing: border-box; overflow-wrap: anywhere; }
.cb-box { align-self: flex-start; background: #fff3a6; border: 2.5px solid #111; padding: 4px 10px; box-shadow: 3px 3px 0 rgba(0, 0, 0, 0.35); }
.cb-say, .cb-shout, .cb-think { background: #fff; border: 3px solid #111; border-radius: 22px; padding: 6px 14px; text-align: center; }
.cb-shout { background: #fffbe0; border-width: 5px; border-radius: 10px 26px 12px 24px; font-weight: 800; }
.cb-think { border-style: dashed; border-radius: 30px; font-style: italic; }
.cb-l { align-self: flex-start; } .cb-r { align-self: flex-end; }
.cb-bang { font-size: 1.75em; font-weight: 800; line-height: 1.05; color: #ffe600; -webkit-text-stroke: 6px #b91c1c; paint-order: stroke fill; transform: rotate(-5deg); padding: 2px 10px; } .cb-bang:nth-child(even) { transform: rotate(4deg); -webkit-text-stroke-color: #1d4ed8; }
.cb-page.cb-text .cb-panel > img { position: static; flex: 1 1 34%; min-block-size: 34%; object-position: center; border-block-start: 4px solid #111; }
.cb-page.cb-text .cb-words { padding: 10px 10px 16px; } .cb-page.cb-text .cb-say, .cb-page.cb-text .cb-shout { position: relative; } .cb-page.cb-text :is(.cb-say, .cb-shout)::after { content: ''; position: absolute; inset-block-start: calc(100% - 2px); inset-inline-start: 26px; border: 9px solid transparent; border-block-start-color: #111; border-inline-start-color: #111; } .cb-page.cb-text .cb-r::after { inset-inline: auto 26px; border-inline-start-color: transparent; border-inline-end-color: #111; }
@media (min-width: 700px) and (max-height: 520px) { .cb-page.cb-comic { flex-direction: row; } .cb-words { padding-block-end: 80px; } .cb-page.cb-text .cb-panel { flex-direction: row; max-inline-size: none; } .cb-page.cb-text .cb-words { flex: 1 1 55%; } }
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
        dlg.addEventListener('close', () => { drag = null; if (back && back.focus) try { back.focus({ preventScroll: true }); } catch (_) { /* gone */ } });
    }
    const button = (text, label, fn) => { const b = el('button', 'cb-btn', text); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; b.addEventListener('click', fn); return b; };
    function top(title, ...left) {
        head = el('div', 'cb-head'); const h = el('h1', '', title); h.id = 'cb-title';
        head.append(...left, h, button('✕', 'Close the books', close)); return head;
    }
    function shelf() {
        book = null; busy = false; drag = null; const was = places(), box = el('div', 'cb-shelf');
        for (const b of BOOKS) {
            const c = el('button', 'cb-book'); c.type = 'button'; c.style.setProperty('--c', b.color); c.append(picture(b.id, b.cover), el('strong', '', b.title), el('span', '', b.about), el('em', '', was[b.id] > 0 ? `📖 Go on at page ${was[b.id] + 1}` : '✨ Start to read')); c.addEventListener('click', () => read(b.id)); box.append(c);
        }
        dlg.replaceChildren(top('📚 CubeCraft Books'), box);
    }
    function read(id) {
        book = BOOKS.find((b) => b.id === id); const mine = book;
        const note = el('div', 'cb-shelf', '📖 The book opens...'); dlg.replaceChildren(top(book.title, button('📚', 'All books', shelf)), note);
        return load(id).then((list) => {
            if (book !== mine) return;
            pages = list; at = Math.max(0, Math.min(pages.length - 1, Math.floor(Number(places()[id])) || 0)); busy = false;
            stage = el('div', 'cb-stage'); stage.setAttribute('aria-live', 'polite');
            const foot = el('div', 'cb-foot'); bar = el('input'); bar.type = 'range'; bar.min = '1'; bar.max = String(pages.length); bar.step = '1'; bar.setAttribute('aria-label', 'Page'); bar.addEventListener('input', () => { if (!busy) go(Number(bar.value) - 1); });
            count = el('div', 'cb-count'); foot.append(button('◀', 'Page before', () => turn(-1)), bar, count, button('▶', 'Next page', () => turn(1)));
            stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, up);
            dlg.replaceChildren(top(book.title, button('📚', 'All books', shelf)), stage, foot); go(at);
        }).catch(() => { if (book === mine) note.textContent = '📡 The book did not open. Check the internet, go back to the shelf, and try again.'; });
    }
    function panel(q) { // one picture of the comic with its words
        const box = el('div', 'cb-panel'), list = el('div', 'cb-words'), art = q.pic ? picture(book.id, q.pic, `Picture from the story ${book.title}`) : null; let side = 0; box.tails = [];
        for (const w of q.words) {
            const e = el('div', `cb-${w.t}`, w.text), head2 = q.heads && w.who !== undefined ? q.heads[w.who] : null;
            if (head2) { if (head2[0] < 0.4) e.className += ' cb-l'; else if (head2[0] > 0.6) e.className += ' cb-r'; box.tails.push({ e, x: head2[0], y: head2[1], think: w.t === 'think' }); } else if (w.t === 'say' || w.t === 'shout') e.className += side++ % 2 ? ' cb-r' : ' cb-l';
            list.append(e);
        }
        if (q.heads) { if (art) box.append(art); box.append(list); } else { box.append(list); if (art) box.append(art); }
        return box;
    }
    // The tails of the bubbles: from the bubble to the head of the speaker. Works only when the page is on the screen
    function tails(page) {
        if (!page || !doc.createElementNS) return;
        for (const box of page.children || []) {
            if (!box.tails || !box.tails.length || !box.clientWidth) continue; const W = box.clientWidth, H = box.clientHeight, k = Math.max(W / PW, H / PH), NS = 'http://www.w3.org/2000/svg', svg = doc.createElementNS(NS, 'svg'); let any = false;
            for (const t of box.tails) {
                const x = (W - PW * k) / 2 + t.x * PW * k, y = H - PH * k + t.y * PH * k, L = t.e.offsetLeft, R = L + t.e.offsetWidth, low = t.e.offsetTop + t.e.offsetHeight - 6, from = Math.max(L + 22, Math.min(R - 22, x)); if (!(y > low + 16) || x < -20 || x > W + 20) continue; any = true;
                const far = Math.min(1, Math.max(0.35, (y - low - 26 * k) / (y - low))), tx = from + (x - from) * far, ty = low + (y - low) * far;
                if (t.think) for (const [u, r] of [[0.3, 7], [0.65, 5], [1, 3]]) { const c = doc.createElementNS(NS, 'circle'); for (const [n, v] of [['cx', from + (tx - from) * u], ['cy', low + 6 + (ty - low - 6) * u], ['r', r], ['fill', '#fff'], ['stroke', '#111'], ['stroke-width', 2.5]]) c.setAttribute(n, v); svg.appendChild(c); }
                else { const p = doc.createElementNS(NS, 'path'); for (const [n, v] of [['d', `M${from - 10} ${low}L${tx.toFixed(1)} ${ty.toFixed(1)}L${from + 10} ${low}Z`], ['fill', '#fff'], ['stroke', '#111'], ['stroke-width', 3], ['stroke-linejoin', 'round']]) p.setAttribute(n, v); svg.appendChild(p); }
            }
            if (box.svg) box.svg.remove(); box.svg = null; if (any) { box.insertBefore(svg, box.children[1] || null); box.svg = svg; }
        }
    }
    function sheet(i) { // one page of the book
        const p = pages[i], box = el('div', `cb-page cb-${p.kind}`); box.style.setProperty('--c', book.color);
        if (p.kind === 'cover') box.append(picture(book.id, book.cover), el('h2', '', p.title), el('p', '', p.sub), el('p', '', '👆 Swipe to turn the page'));
        else if (p.kind === 'chapter') box.append(el('h2', '', p.title));
        else if (p.kind === 'picture') box.append(picture(book.id, p.name, `Picture from the story ${book.title}`));
        else if (p.kind === 'end') { box.append(el('h2', '', 'The End'), el('p', '', '🎉 You read the whole book!'), button('📚 Choose the next book', 'All books', shelf)); }
        else for (const q of p.panels || [p]) box.append(panel(q));
        return box;
    }
    function go(i) {
        at = Math.max(0, Math.min(pages.length - 1, i)); const now = sheet(at); stage.replaceChildren(now); tails(now); count.textContent = `${at + 1} / ${pages.length}`; bar.value = String(at + 1); keep();
        for (const n of [1, 2]) { const p = pages[at + n]; if (p && p.kind === 'picture') picture(book.id, p.name); else if (p && p.panels) for (const q of p.panels) picture(book.id, q.pic); } // load the next picture early
    }
    // A turn: the page swings around the back of the book. how far = 0 (flat) to 1 (turned)
    function lift(dir) {
        const to = at + dir; if (to < 0 || to >= pages.length) return null;
        const moving = sheet(dir > 0 ? at : to), under = sheet(dir > 0 ? to : at); moving.classList.add('cb-turning'); stage.replaceChildren(under, moving); tails(under); tails(moving);
        return { dir, to, moving, far: 0 };
    }
    const bend = (t, far) => { t.far = far; const open = t.dir > 0 ? far : 1 - far; t.moving.style.transform = `rotateY(${(-open * 178).toFixed(1)}deg)`; t.moving.style.filter = `brightness(${(1 - 0.35 * Math.sin(Math.min(1, open) * Math.PI)).toFixed(2)})`; };
    function finish(t, done) {
        busy = true; const calm = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches, from = t.far, to = done ? 1 : 0, ms = calm ? 1 : 90 + 330 * Math.abs(to - from), mine = book, t0 = global.performance.now();
        const step = () => { if (book !== mine || !stage) { busy = false; return; } const u = Math.min(1, (global.performance.now() - t0) / ms), e = u * u * (3 - 2 * u); bend(t, from + (to - from) * e); if (u < 1) global.requestAnimationFrame(step); else { busy = false; go(done ? t.to : at); } };
        step();
    }
    function turn(dir) { if (busy || drag || !book || !pages.length) return false; const t = lift(dir); if (!t) return false; bend(t, 0); finish(t, true); return true; }
    function down(ev) { if (busy || drag || (ev.target.closest && ev.target.closest('button'))) return; drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: null, at: global.performance.now(), box: ev.target.closest ? ev.target.closest('.cb-page') : null, top: 0 }; drag.top = drag.box ? drag.box.scrollTop : 0; try { stage.setPointerCapture(ev.pointerId); } catch (_) { /* a test or an old browser */ } }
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
        if (!book || (ev.target && ev.target.type === 'range')) return;
        if (ev.key === 'ArrowRight' || ev.key === 'PageDown') { ev.preventDefault(); turn(1); } else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') { ev.preventDefault(); turn(-1); }
    }
    if (global.addEventListener) global.addEventListener('resize', () => { if (book && stage && !busy && !drag) tails(stage.children[0]); });
    function open(id) { build(); back = doc.activeElement; if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); } if (id && BOOKS.some((b) => b.id === id)) read(id); else shelf(); return true; }
    function close() { if (dlg && dlg.open) dlg.close(); book = null; }
    global.CubeCraftBooks = { open, close, isOpen: () => Boolean(dlg && dlg.open), BOOKS, _parse: parse, _state: () => ({ at, count: pages.length, busy, book: book && book.id }), _turn: turn, _read: read, _down: down, _move: move, _up: up };
})(typeof window !== 'undefined' ? window : globalThis);
