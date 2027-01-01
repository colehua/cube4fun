// =============================================================================
// 💬 CUBE CHAT: a small chat for the games that friends play together (Hide & Seek, Stay in the Circle)
//   A button on the game opens the list. What you write goes along with the normal game messages of host and guests.
//   Bad words, links, e-mails and long numbers become ####. Everything is shown as plain text, never as HTML.
// =============================================================================
(function (global) {
    'use strict';
    const MOST = 80, KEEP = 40, FRESH = 20000, doc = global.document;
    const now = () => Date.now(), signs = (s) => Array.from(s);

    // ---- The word filter. The lists are packed, so that nobody reads them here. "all" also counts inside a longer word, "own" only as a whole word
    const open = (s) => { try { return decodeURIComponent(escape(global.atob(s))).split('').reverse().join('').split(' ').filter(Boolean); } catch (_) { return []; } };
    const ALL = open('aWF0bmVoIG9kbGlkIGFuaWdhdiBzaW5lcCBib2p3b2xiIHJla25hdyBmcmVodG9tIHNzYWtjYWogc3NhYm11ZCBkcmF0ZXIgbnJvcCB5c3N1cCB0dWxzIGVyb2h3IGRyYXRzYWIgZWxvaGVzcmEgZWxvaHNzYSB0b2dnYWYgYWdnaW4gcmVnZ2luIHRudWMgaGN0aWIgdGlocyBrY3Vm'), OWN = new Set(open('c25hZnlsbm8gbm1hZCBwYXJjIHRvaHQgZmxpbSBpYXRuZWgga25hdyB5bm5hcnQgZWtpayBrbmloYyBjaXBzIG5vb2Mgb21vaCBlZGljaXVzIG1zYWdybyBzdW5hIGxhbmEgeW5yb2ggZGVrYW4gc2VkdW4gZWR1biBoY3RiIHRocyBvZnRnIGZ0dyB1ZnRzIGtmIGN1ZiBrY2Yga3VmIHRhd3Qga2NpcnAgZGVzc2lwIHNzaXAgbXVjIHNlb2ggZW9oIHNnYWYgZ2FmIHN5ayByZWx0aWggc2l6YW4gaXphbiBkZXBhciB0c2lwYXIgZXBhciBnbml0eGVzIHl4ZXMgeGVzIHNib29iIGJvb2Igc3RpdCB0aXQgZGFlaGtjaWQgc2tjaWQga2NpZCBza2NvYyBrY29jIGVzcmEgc2Vzc2Egc3Nh'));
    const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '€': 'e' };
    const bare = (w) => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[0134578@$!€]/g, (c) => LEET[c] || c).replace(/[^a-z]/g, '');
    const squeeze = (w) => w.replace(/(.)\1+/g, '$1');
    const bad = (w) => { const a = bare(w), b = squeeze(a); return a.length > 1 && (OWN.has(a) || OWN.has(b) || ALL.some((q) => a.includes(q) || b.includes(squeeze(q)))); };
    const hash = (s) => '#'.repeat(Math.max(1, Math.min(12, signs(s).length)));
    function clean(raw) {
        let t = signs(String(raw === undefined || raw === null ? '' : raw).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, MOST).join('');
        t = t.replace(/[^\s@]+\s?(@|\(at\))\s?[^\s@]+\.[a-z]{2,}/gi, hash).replace(/(https?:\/\/|www\.)\S+/gi, hash).replace(/\b[\w-]+(\.[\w-]+)*\.(com|net|org|ca|io|gg|tv|me|co|xyz|app|dev|info|link|ly)\b\S*/gi, hash);
        t = t.replace(/\+?\d(?:[\s().-]{0,2}\d){6,}/g, hash); // a phone number
        t = t.replace(/(?:^|\s)((?:[a-z0-9@$!]\s){2,}[a-z0-9@$!])(?=\s|$)/gi, (m) => (bad(m.replace(/\s/g, '')) ? ' ' + hash(m.trim()) : m)); // w o r d s with gaps
        return t.split(' ').map((w) => (bad(w) ? hash(w) : w)).join(' ').trim();
    }

    // ---- What a robot answers
    const SAY = {
        hi: ['hi!! 👋', 'hey 😄', 'hello hello', 'yo!'], where: ['not telling 🙊', 'behind you 👻', 'hehe guess', 'somewhere 😎'], gg: ['gg! 🏆', 'good game!', 'gg wp'], ready: ['ready! 🔥', 'lets gooo', 'born ready 😎'], noob: ['be nice 😅', 'hey! 😤', 'we will see 😏'],
        why: ['idk 🤔', 'good question', 'because cubes 🧊'], laugh: ['hahaha', '😂😂', 'lol'], yes: ['yesss', 'ok! 👍', 'cool'], name: ['I am a cube 🧊', 'just a cubie 😄'], bye: ['bye bye 👋', 'see you!'], any: ['lol', 'haha', 'nice!', 'ok 👍', 'wow', '😂', 'this is fun', 'I love cubes 🧊', 'hmm 🤔']
    };
    const HEAR = [[/\b(hi+|hello|hey+|yo|hallo|sup)\b/i, 'hi'], [/\bwhere|hide|hiding|spot\b/i, 'where'], [/\b(gg|good game|wp)\b/i, 'gg'], [/\b(ready|start|go+|lets)\b/i, 'ready'], [/\b(noob|bad|ez|easy|slow|lose)\b/i, 'noob'], [/\b(lol|haha\w*|lmao)\b|😂|🤣/i, 'laugh'], [/\b(who|name)\b/i, 'name'], [/\b(bye|cya)\b/i, 'bye'], [/\b(why|how|what)\b|\?/i, 'why'], [/\b(ok|yes|cool|nice|fun)\b/i, 'yes']];
    const answer = (text, dice = Math.random) => { const h = HEAR.find((q) => q[0].test(text)), l = SAY[h ? h[1] : 'any']; return l[Math.floor(dice() * l.length)]; };

    const CSS = `.cc-chat{position:absolute;left:8px;top:8px;z-index:8;font-family:'Outfit',system-ui,sans-serif;font-size:14px;color:#fff;pointer-events:none;max-width:calc(100% - 16px)}.cc-chat *{box-sizing:border-box}.cc-chat[hidden]{display:none!important}
.cc-chat button{font-family:inherit;cursor:pointer;touch-action:manipulation}.cc-open{pointer-events:auto;position:relative;width:38px;height:38px;border-radius:50%;border:2px solid rgba(255,255,255,.75);background:rgba(12,18,34,.72);color:#fff;font-size:18px;line-height:1;display:grid;place-items:center;padding:0}.cc-open:active{transform:scale(.93)}
.cc-open i{position:absolute;right:-5px;top:-5px;min-width:18px;height:18px;border-radius:9px;background:#ef4444;font:800 11px/18px 'Outfit',sans-serif;padding:0 4px;text-align:center}.cc-open i[hidden]{display:none}
.cc-peek{margin-top:5px;max-width:min(270px,62cqw,62vw);display:flex;flex-direction:column;gap:3px;align-items:flex-start}.cc-peek>span{background:rgba(12,18,34,.62);border-radius:9px;padding:2px 8px;overflow-wrap:anywhere;animation:cc-in .18s}@keyframes cc-in{from{opacity:0;transform:translateX(-8px)}}
.cc-win{pointer-events:auto;width:min(310px,calc(100cqw - 16px),calc(100vw - 16px));background:rgba(12,18,34,.86);border:1.5px solid rgba(255,255,255,.28);border-radius:12px;padding:7px;display:flex;flex-direction:column;gap:6px;box-shadow:0 8px 22px rgba(0,0,0,.4)}.cc-win[hidden],.cc-peek[hidden]{display:none!important}
.cc-head{display:flex;align-items:center;gap:6px;font-weight:800}.cc-head small{font-weight:600;opacity:.75;font-size:10.5px;line-height:1.15;flex:1}.cc-x{width:26px;height:26px;border-radius:50%;border:0;background:#d9483b;color:#fff;font-weight:800;padding:0;flex:none}
.cc-list{height:clamp(64px,24cqh,170px);min-height:64px;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;display:flex;flex-direction:column;gap:2px;line-height:1.28;user-select:text;-webkit-user-select:text}.cc-list p{margin:0;overflow-wrap:anywhere}.cc-list p.sys{opacity:.72;font-style:italic}.cc-list b{cursor:pointer}
.cc-quick{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}.cc-quick::-webkit-scrollbar{display:none}.cc-quick button{flex:none;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;padding:3px 9px;font-size:12.5px;font-weight:700}
.cc-tips{display:contents}.cc-quick button.cc-tip{background:#d97706;border-color:#fde68a}
.cc-row{display:flex;gap:5px}.cc-row input{flex:1;min-width:0;border-radius:9px;border:1.5px solid #60a5fa;background:#fff;color:#0f172a;font:600 16px 'Outfit',system-ui,sans-serif;padding:5px 9px;color-scheme:only light}.cc-row button{border:0;border-radius:9px;background:#2563eb;color:#fff;font-weight:800;padding:0 12px;font-size:16px}`;
    let styled = false;
    // o: box (the picture of the game), quick [texts], me() -> my place, nameOf(place), colourOf(place), sent(text) -> called when I send, live() -> the key / opens the chat, top (px)
    function mount(o) {
        if (!doc || !o.box) return null; if (!styled && doc.head) { const s = doc.createElement('style'); s.textContent = CSS; doc.head.appendChild(s); styled = true; }
        const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }, put = (p, ...l) => { for (const e of l) if (p.appendChild) p.appendChild(e); return p; };
        const root = el('div', 'cc-chat'), knob = el('button', 'cc-open', '💬'), dot = el('i', '', '0'), peek = el('div', 'cc-peek'), win = el('div', 'cc-win'), head = el('div', 'cc-head'), x = el('button', 'cc-x', '✕'), list = el('div', 'cc-list'), quick = el('div', 'cc-quick'), tips = el('div', 'cc-tips'), row = el('div', 'cc-row'), input = el('input'), go = el('button', '', '➤');
        for (const b of [knob, x, go]) b.type = 'button'; knob.setAttribute('aria-label', 'Chat'); knob.title = 'Chat ( / )'; x.setAttribute('aria-label', 'Close the chat'); go.setAttribute('aria-label', 'Send'); dot.hidden = true; win.hidden = true; root.hidden = true; if (o.top) root.style.top = `${o.top}px`; if (o.left) root.style.left = `${o.left}px`;
        input.type = 'text'; input.maxLength = MOST; input.placeholder = 'Say something…'; input.autocomplete = 'off'; input.setAttribute('aria-label', 'Your message'); input.setAttribute('enterkeyhint', 'send'); list.setAttribute('role', 'log'); list.setAttribute('aria-live', 'polite');
        put(knob, dot); put(quick, tips); put(head, el('span', '', '💬 Chat'), el('small', '', 'Be kind. Never tell your real name, address or number.'), x); put(row, input, go); for (const t of o.quick || ['hi! 👋', 'ready!', 'gg 🏆', '😂', 'wow!', 'wait for me!', 'good job 👏']) { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => send(t)); put(quick, b); } put(win, head, list, quick, row); put(root, knob, peek, win); put(o.box, root);
        const C = { root, input, log: [], mine: [], relay: [], seen: Object.create(null), seenHost: 0, mute: new Set(), isOpen: false, waiting: 0, sentAt: [], lastId: 0, bubbles: Object.create(null) };
        const line = (m) => { const p = el('p', m.sys ? 'sys' : ''); if (m.sys) { p.textContent = m.text; return p; } const b = el('b', '', `${m.name}: `); b.style.color = m.colour || '#7dd3fc'; if (m.place !== o.me()) { b.title = 'Tap a name to mute or hear it again'; b.addEventListener('click', () => { const off = !C.mute.has(m.place); if (off) C.mute.add(m.place); else C.mute.delete(m.place); add({ sys: true, text: off ? `🔇 You do not see messages from ${m.name} now. Tap the name again to hear ${m.name}.` : `🔊 You see messages from ${m.name} again.` }); }); } put(p, b, el('span', '', m.text)); return p; };
        function add(m) {
            m.at = now(); C.log.push(m); if (C.log.length > KEEP) { C.log.shift(); if (list.firstChild) list.removeChild(list.firstChild); } put(list, line(m)); list.scrollTop = 1e6; if (!m.sys) C.bubbles[m.place] = { text: m.text, at: m.at };
            if (!C.isOpen) { if (!m.sys) { C.waiting++; dot.textContent = String(Math.min(99, C.waiting)); dot.hidden = false; } const s = line(m), w = el('span'); while (s.firstChild) w.appendChild(s.firstChild); put(peek, w); while (peek.children && peek.children.length > 3) peek.removeChild(peek.firstChild); if (global.setTimeout) global.setTimeout(() => { if (w.parentNode === peek) peek.removeChild(w); }, 5200); }
        }
        // a message of somebody: cleaned again here, because it comes from another computer
        C.hear = (place, text) => { const t = clean(text); if (!t || C.mute.has(place)) return false; add({ place, name: o.nameOf(place), colour: o.colourOf(place), text: t }); return true; };
        C.note = (text) => add({ sys: true, text });
        function send(raw) {
            const t = clean(raw); if (!t) return false; const n = now(); C.sentAt = C.sentAt.filter((q) => n - q < 20000); if (C.sentAt.length > 7 || n - (C.sentAt[C.sentAt.length - 1] || 0) < 500) { C.note('🐢 Slow down a little!'); return false; }
            C.sentAt.push(n); C.lastId = Math.max(C.lastId + 1, n); C.mine.push([C.lastId, t]); if (C.mine.length > 4) C.mine.shift(); share(C.lastId, o.me(), t); add({ place: o.me(), name: o.nameOf(o.me()), colour: o.colourOf(o.me()), text: t }); if (o.sent) o.sent(t); return true;
        }
        const share = (id, place, t) => { C.relay.push([Math.max(id, C.relay.length ? C.relay[C.relay.length - 1][0] + 1 : 0), place, t]); if (C.relay.length > 6) C.relay.shift(); };
        C.send = send; C.say = (place, text) => { const t = clean(text); share(now(), place, t); return C.hear(place, t); }; // a robot of the host talks
        // ---- along with the messages of the game: a guest sends its last lines, the host sends the lines of everybody
        C.pack = () => C.mine.filter((m) => now() - m[0] < FRESH);
        C.packAll = () => C.relay.filter((m) => now() - m[0] < FRESH);
        const rows = (l, n) => (Array.isArray(l) ? l.slice(-6).filter((m) => Array.isArray(m) && Number.isFinite(m[0]) && typeof m[n] === 'string') : []);
        C.fromGuest = (place, l) => { for (const m of rows(l, 1)) if (m[0] > (C.seen[place] || 0)) { C.seen[place] = m[0]; const t = clean(m[1]); if (t) { share(now(), place, t); C.hear(place, t); } } };
        C.fromHost = (l) => { for (const m of rows(l, 2)) if (m[0] > C.seenHost) { C.seenHost = m[0]; if (m[1] !== o.me()) C.hear(Number(m[1]) || 0, m[2]); } };
        C.bubble = (place) => { const b = C.bubbles[place]; return b && now() - b.at < 5500 && !C.mute.has(place) ? b.text : ''; };
        // buttons of the game itself in front of the quick words: [text, what to do] (without "what to do" the text is sent)
        let tipKey = ''; C.tips = (l) => { const k = l.map((q) => q[0]).join('|'); if (k === tipKey) return; tipKey = k; while (tips.firstChild) tips.removeChild(tips.firstChild); for (const [text, go2] of l) { const b = el('button', 'cc-tip', text); b.type = 'button'; b.addEventListener('click', () => (go2 ? go2() : send(text))); put(tips, b); } };
        C.open = (focus) => { C.isOpen = true; C.waiting = 0; dot.hidden = true; win.hidden = false; peek.hidden = true; knob.hidden = true; list.scrollTop = 1e6; if (focus !== false && input.focus) input.focus(); if (o.opened) o.opened(true); };
        C.close = () => { C.isOpen = false; win.hidden = true; peek.hidden = false; while (peek.firstChild) peek.removeChild(peek.firstChild); knob.hidden = false; if (input.blur) input.blur(); if (o.opened) o.opened(false); };
        C.show = (on) => { root.hidden = !on; if (!on && C.isOpen) C.close(); };
        C.reset = () => { C.log = []; C.relay = []; C.mine = []; C.seen = Object.create(null); C.seenHost = 0; C.bubbles = Object.create(null); C.waiting = 0; dot.hidden = true; while (list.firstChild) list.removeChild(list.firstChild); while (peek.firstChild) peek.removeChild(peek.firstChild); };
        const press = () => { if (send(input.value)) input.value = ''; else if (!clean(input.value)) input.value = ''; };
        knob.addEventListener('click', () => C.open(true)); x.addEventListener('click', () => C.close()); go.addEventListener('click', () => { press(); if (input.focus) input.focus(); });
        input.addEventListener('keydown', (e) => { if (e.stopPropagation) e.stopPropagation(); if (e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); if (input.value.trim()) press(); else C.close(); } if (e.key === 'Escape') { e.preventDefault(); C.close(); } });
        for (const t of ['keyup', 'keypress']) input.addEventListener(t, (e) => { if (e.stopPropagation) e.stopPropagation(); }); for (const t of ['pointerdown', 'pointermove', 'wheel', 'touchstart', 'touchmove']) root.addEventListener(t, (e) => { if (e.stopPropagation) e.stopPropagation(); }, { passive: true });
        doc.addEventListener('keydown', (e) => { if (e.key !== '/' || root.hidden || C.isOpen || (o.live && !o.live()) || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return; e.preventDefault(); C.open(true); });
        return C;
    }
    global.CubeChat = { mount, clean, answer, MOST };
})(typeof window !== 'undefined' ? window : globalThis);
