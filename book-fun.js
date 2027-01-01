// =============================================================================
// 🧩 BOOK FUN: all the books of the giant library that are not a story: puzzles, collections, jokes, flip books, songs, choose your way ...
//   A shelf makes its books from numbers: the same book always looks the same, and no two books are alike.
//   Every puzzle has exactly one right answer (or can always be solved). The tests prove it for all books.
// =============================================================================
(function (global) {
    'use strict';
    const doc = global.document, { floor, min, max, abs, round, ceil, PI, sin, cos, hypot } = Math, U = () => global.BookStories.util, Art = () => global.BookArt;
    const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }, pick = (r, l) => l[floor(r() * l.length)], int = (r, a, b) => a + floor(r() * (b - a + 1)), shuffle = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, some = (r, l, n) => shuffle(r, l).slice(0, n), words = (s) => s.trim().split(/\s+/), range = (n) => Array.from({ length: n }, (_, i) => i), Cap = (s) => s.replace(/^[a-z]/, (c) => c.toUpperCase()), an = (w) => (/^(?:[aeio]|u(?!ni|fo))/i.test(w) ? 'an ' : 'a ') + w;
    // ---------- Names of the stickers ----------
    const CALL = { toycar: 'car', icecream: 'ice cream', bluebird: 'blue bird', bigegg: 'giant egg', friedegg: 'fried egg', wholepizza: 'pizza', hotdog: 'hot dog', toiletpaper: 'toilet paper', airballoon: 'hot-air balloon', minicube: 'small cube', mixedcube: 'mixed-up cube', raincloud: 'rain cloud', fullmoon: 'full moon', openchest: 'treasure chest', chest: 'treasure chest', moneybag: 'money bag', fryingpan: 'pan', lampthing: 'lamp', magiclamp: 'magic lamp', polarbear: 'polar bear', longneck: 'long-necked dino', dino: 'dinosaur', triceratops: 'horned dino', duckling: 'rubber duck', bolt: 'lightning', tentt: 'tent', bigcake: 'birthday cake', robotvac: 'robot vacuum', waterbucket: 'bucket of water', whiteflag: 'white flag', rowboat: 'rowboat', football: 'soccer ball', kid: 'boy', tv: 'TV', ufo: 'UFO', mic: 'microphone', lightbulb: 'light bulb', cuby: 'cube friend', mini: 'mini cube', bigcube: 'giant cube', devilkin: 'little devil', planet: 'planet', drop: 'drop of water' };
    const call = (k) => CALL[k] || k, many = (k) => { const w = call(k); return /^(fish|sheep|moose|deer|squid|toilet paper|lightning|popcorn|bread|cheese|soap|noodles|fries|pancakes|grapes|milk|jam|honey|sushi|corn|chocolate|scissors|glasses)$/.test(w) ? w : /(s|x|ch|sh)$/.test(w) ? w + 'es' : /[^aeou]y$/.test(w) ? w.replace(/y$/, 'ies') : /^(mouse)$/.test(w) ? 'mice' : /^(wolf)$/.test(w) ? 'wolves' : /^(tomato|potato)$/.test(w) ? w + 'es' : /(man)$/.test(w) ? w.replace(/man$/, 'men') : w === 'drop of water' ? 'drops of water' : w === 'bucket of water' ? 'buckets of water' : w + 's'; };
    // ---------- Themes: every book of a puzzle shelf has another one ----------
    const T = (id, name, colours, set, st) => ({ id, name, colours, set, st: words(st) });
    const THEMES = [
        T('pirate', 'Pirate', ['#1e3a8a', '#f59e0b'], 'shipdeck', 'parrot openchest coin map boat sword crab octopus gem key bottle flag shark crown cannon lantern'),
        T('space', 'Space', ['#312e81', '#a5b4fc'], 'moon', 'rocket ufo alien star planet moon earth meteor telescope robot sun helicopter magnet gear battery bolt'),
        T('jungle', 'Jungle', ['#14532d', '#a3e635'], 'jungle', 'monkey tiger parrot banana snake elephant frog coconut leaf butterfly gorilla leopard chameleon pineapple crocodile sloth'),
        T('candy', 'Candy', ['#be185d', '#fbcfe8'], 'candyland', 'donut cookie cupcake icecream lollipop candy chocolate bigcake cherry strawberry popcorn cocoa honey jam milk cake'),
        T('ocean', 'Ocean', ['#075985', '#67e8f9'], 'underwater', 'fish shark whale dolphin octopus crab starfish jellyfish seahorse lobster turtle shell submarine boat squid seal'),
        T('farm', 'Farm', ['#854d0e', '#fde68a'], 'farm', 'cow pig sheep horse chicken goat duck rooster carrot corn egg bucket pumpkin apple mouse sunflower'),
        T('castle', 'Castle', ['#6b21a8', '#fde047'], 'castle', 'crown sword shield castle dragon key horse candle bell owl torch trophy ring frog unicorn flag'),
        T('dino', 'Dinosaur', ['#3f6212', '#fdba74'], 'jungle', 'dino longneck triceratops bigegg bone volcano leaf shell turtle lizard crocodile meteor fire flower snail feather'),
        T('winter', 'Winter', ['#0369a1', '#e0f2fe'], 'snow', 'snowman penguin polarbear seal igloo snowflake sled sock boot cocoa rabbit deer star candle bell gift'),
        T('robot', 'Robot', ['#334155', '#22d3ee'], 'factory', 'robot gear battery screw wrench hammer lightbulb magnet computer phone tv radio bolt camera robotvac joystick'),
        T('toy', 'Toy Box', ['#7c3aed', '#fcd34d'], 'toyroom', 'teddy ball kite minicube duckling toycar train drum balloon robot rocket dino skateboard joystick football gift'),
        T('kitchen', 'Kitchen', ['#c2410c', '#fed7aa'], 'kitchen', 'pizza burger taco cheese egg tomato teapot spoon fork toaster bread pancakes sandwich noodles soup pickle'),
        T('music', 'Music', ['#a21caf', '#fbcfe8'], 'stage', 'guitar drum trumpet mic radio bell rooster bluebird cat dog frog phone star balloon teddy popcorn'),
        T('garden', 'Garden', ['#15803d', '#f9a8d4'], 'garden', 'flower sunflower bee butterfly ladybug snail worm ant mushroom apple carrot tomato leaf bucket shovel caterpillar'),
        T('night', 'Midnight', ['#1e1b4b', '#fde68a'], 'haunted', 'moon star owl bat ghost candle lantern spider pumpkin cat skeleton key mirror clock mummy web'),
        T('circus', 'Circus', ['#b91c1c', '#fef08a'], 'circus', 'elephant lion seal monkey ball balloon popcorn trumpet bicycle ticket horse bear tentt cupcake drum star'),
        T('desert', 'Desert', ['#a16207', '#fef3c7'], 'desert', 'camel cactus snake lizard sun magiclamp mummy coin bottle hourglass bone map scooter umbrella tentt gem'),
        T('monster', 'Monster', ['#581c87', '#86efac'], 'darkforest', 'monster ghost yeti troll alien zombie dragon skeleton cauldron potion bat spider sock bone mushroom teddy'),
        T('school', 'School', ['#1d4ed8', '#fde047'], 'classroom', 'pencil book scissors backpack clock bell apple computer ball lightbulb brush letter bus owl sandwich earth'),
        T('city', 'City', ['#475569', '#fca5a5'], 'city', 'bus toycar bicycle scooter house plane helicopter train phone umbrella hotdog dog cat camera sign burger'),
        T('bird', 'Bird', ['#0e7490', '#fde68a'], 'sky', 'owl duck penguin parrot eagle flamingo seagull chicken rooster ostrich crow bluebird feather egg nest cloud'),
        T('fruit', 'Fruit', ['#dc2626', '#bef264'], 'garden', 'apple banana pear lemon orange strawberry cherry grapes watermelon pineapple coconut worm bee leaf ant monkey'),
        T('sport', 'Sports', ['#166534', '#fef9c3'], 'stadium', 'football basketball ball medal trophy skateboard bicycle shoe sock bottle flag clock scooter sled kangaroo rabbit'),
        T('treasure', 'Treasure', ['#78350f', '#fde047'], 'cave', 'coin gem ring crown key openchest map moneybag trophy medal shell magnifier torch lantern shovel sword'),
        T('magic', 'Magic', ['#6d28d9', '#fbcfe8'], 'castlehall', 'wand potion cauldron magiclamp star broom book owl cat frog candle mirror moon unicorn toad fire'),
        T('camp', 'Camping', ['#166534', '#fdba74'], 'forest', 'tentt fire lantern backpack bear squirrel owl fox hedgehog mushroom map guitar sausage boot moon raccoon'),
        T('rainbow', 'Rainbow', ['#db2777', '#93c5fd'], 'clouds', 'rainbow cloud raincloud sun unicorn umbrella balloon kite butterfly star flower lollipop icecream airballoon candy gem'),
        T('cube', 'Cube', ['#0f172a', '#facc15'], 'cubeworld', 'cube minicube mixedcube cuby trophy medal clock gift ball rocket robot star coin crown lightbulb backpack'),
        T('bath', 'Bubble Bath', ['#0891b2', '#ecfeff'], 'bathroom', 'duckling soap toothbrush toiletpaper boat sock bucket fish mirror bottle frog submarine shell octopus drop ball'),
        T('breakfast', 'Breakfast', ['#b45309', '#fef9c3'], 'kitchen', 'egg friedegg bread toaster milk jam honey pancakes juice banana cheese spoon rooster sun cocoa apple')
    ];
    // families for "which one does not belong here". no: families in which some of these could be, too
    const FAMILY = [['fruit', 'apple banana pear lemon orange strawberry cherry grapes watermelon pineapple', 'food'], ['vegetables', 'carrot broccoli potato onion corn', 'food'], ['sweet things', 'donut cookie cupcake icecream lollipop candy chocolate', 'food'], ['things that drive or fly', 'toycar bus train rocket plane helicopter', 'go'], ['tools', 'hammer wrench shovel pickaxe scissors', 'tool'], ['things that make music', 'guitar drum trumpet bell radio', 'music'], ['things in the sky', 'sun moon star cloud rainbow planet', 'sky'], ['sea animals', 'fish shark whale dolphin octopus jellyfish seahorse', 'animal'], ['farm animals', 'cow pig sheep horse goat', 'animal'], ['wild animals', 'lion tiger elephant giraffe zebra hippo rhino', 'animal'], ['insects', 'bee ladybug butterfly ant', 'animal'], ['buildings', 'house castle tower lighthouse igloo windmill', 'house'], ['things to wear', 'sock shoe boot crown', 'wear'], ['treasure', 'coin gem ring moneybag', 'treasure'], ['toys', 'teddy kite balloon duckling football', 'toy'], ['things to write or read', 'pencil book letter', 'write']].map(([name, l, group]) => ({ name, l: words(l), group }));
    const ROUND = new Set(words('ball orange coin planet moon fullmoon earth sun cookie football basketball lollipop medal clock wholepizza bubble cherry donut star snowflake gear pizza web compass drop meteor flower sunflower snowball cube minicube mixedcube gem hourglass battery bolt candle egg bigegg'));
    // ---------- Small helpers for the pages that one can play ----------
    const h = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; };
    const copy = (c, cls) => { const e = h('canvas', cls || 'cl-st'); e.width = c.width; e.height = c.height; const x = e.getContext && e.getContext('2d'); if (x) x.drawImage(c, 0, 0); return e; }, stick = (name, px = 96, o) => copy(Art().sticker(name, px, o)), btn = (cls, label, fn) => { const b = h('button', cls); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', (e) => fn(e, b)); return b; };
    const PLAY = {}, SHELVES = []; // PLAY: kinds of pages that one can play { make(r, level, theme) -> data, check(data) -> true or what is wrong, mount(box, data, api) }
    const shelf = (o) => { SHELVES.push(o); };
    const chosen = (box, options, right, api, o = {}) => { // one row of answers: exactly one is right
        const row = h('div', `cl-row ${o.cls || ''}`), list = options.map((e, i) => { const b = btn('cl-opt', o.label ? o.label(i) : `Answer ${i + 1}`, () => { if (api.over()) return; if (i === right) { b.classList.add('cl-good'); api.win(o.say); } else { b.classList.add('cl-bad'); b.disabled = true; api.wrong(o.no && o.no(i)); } }); b.append(e); row.append(b); return b; }); box.append(row); api.hint(() => { const left = list.map((b, i) => i).filter((i) => i !== right && !list[i].disabled); if (left.length > 1) { list[left[0]].disabled = true; list[left[0]].classList.add('cl-bad'); } else list[right].classList.add('cl-glow'); }); return list;
    };
    const board = (box, cls) => { const b = h('div', `cl-board cl-play ${cls || ''}`); box.append(b); return b; };
    const pad = (box, wide, high, cls) => { const c = h('canvas', `cl-canvas cl-play ${cls || ''}`); c.width = wide; c.height = high; c.style.aspectRatio = `${wide} / ${high}`; c.tabIndex = 0; box.append(c); const at = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / (r.width || 1) * wide, (e.clientY - r.top) / (r.height || 1) * high]; }; return { c, x: c.getContext('2d'), at }; };
    // ---------- Mazes: from the friend to the thing it wants. A perfect maze: there is exactly one way ----------
    const MASKS = { square: () => true, circle: (x, y) => x * x + y * y < 1.02, heart: (x, y) => { const v = -y * 1.15 + 0.12, u = x * 1.12; return Math.pow(u * u + v * v - 0.62, 3) - u * u * v * v * v < 0.02; }, diamond: (x, y) => abs(x) + abs(y) < 1.12, cross: (x, y) => abs(x) < 0.42 || abs(y) < 0.42, ring: (x, y) => { const d = hypot(x, y); return d < 1.03 && d > 0.3; }, house: (x, y) => (y > -0.25 ? abs(x) < 0.86 : abs(x) < (y + 1.08) * 1.25), stairs: (x, y) => y > x * 0.95 - 0.62, egg: (x, y) => { const w = 0.72 + y * 0.16; return (x * x) / (w * w) + y * y < 1.02; }, cat: (x, y) => (y > -0.55 && x * x * 0.95 + (y - 0.1) * (y - 0.1) * 1.25 < 0.98) || (y <= -0.35 && abs(abs(x) - 0.62) < (y + 1.06) * 0.55) };
    const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    PLAY.maze = {
        make(r, level, th) {
            const n = 7 + floor(level * 0.95), kind = pick(r, Object.keys(MASKS)), f = MASKS[kind], id = (x, y) => y * n + x; let inside = range(n * n).map((i) => f(((i % n) + 0.5) / n * 2 - 1, (floor(i / n) + 0.5) / n * 2 - 1));
            const flood = (from, ok) => { const seen = new Map([[from, -1]]), q = [from]; for (let k = 0; k < q.length; k++) { const c = q[k], x = c % n, y = floor(c / n); DIRS.forEach(([a, b], d) => { const u = x + a, v = y + b, e = id(u, v); if (u < 0 || v < 0 || u >= n || v >= n || !inside[e] || seen.has(e) || (ok && !ok(c, d))) return; seen.set(e, c); q.push(e); }); } return { seen, last: q[q.length - 1] }; };
            let big = null; for (let i = 0; i < n * n; i++) if (inside[i] && !(big && big.seen.has(i))) { const g = flood(i); if (!big || g.seen.size > big.seen.size) big = g; } inside = inside.map((_, i) => big.seen.has(i)); // one piece only
            const open = new Array(n * n).fill(0), seen = new Set(), first = inside.indexOf(true), stack = [first]; seen.add(first); while (stack.length) { const c = stack[stack.length - 1 - (r() < 0.08 ? floor(r() * stack.length) : 0)], x = c % n, y = floor(c / n), go = DIRS.map((d, k) => [x + d[0], y + d[1], k]).filter(([u, v]) => u >= 0 && v >= 0 && u < n && v < n && inside[id(u, v)] && !seen.has(id(u, v))); if (!go.length) { stack.splice(stack.indexOf(c), 1); continue; } const [u, v, k] = pick(r, go), e = id(u, v); open[c] |= 1 << k; open[e] |= 1 << ((k + 2) % 4); seen.add(e); stack.push(e); }
            const can = (c, d) => open[c] >> d & 1, a = flood(first, can).last, g = flood(a, can), b = g.last, way = []; for (let c = b; c !== -1; c = g.seen.get(c)) way.unshift(c); const [hero, goal, ...rest] = some(r, th.st, 5), extra = level > 4 ? some(r, inside.map((v, i) => (v && i !== a && i !== b ? i : -1)).filter((i) => i >= 0), level > 7 ? 3 : 2) : [];
            return { n, inside, open, from: a, to: b, way, hero, goal, extra, gift: rest[0], kind };
        },
        check(d) { const can = (c, k) => d.open[c] >> k & 1, step = [1, d.n, -1, -d.n], seen = new Set([d.from]), q = [d.from]; let walls = 0; for (let k = 0; k < q.length; k++) for (let i = 0; i < 4; i++) if (can(q[k], i)) { walls++; const e = q[k] + step[i]; if (!d.inside[e]) return 'way out of the maze'; if (!seen.has(e)) { seen.add(e); q.push(e); } } const all = d.inside.filter(Boolean).length; return seen.size !== all ? 'not everything can be reached' : walls / 2 !== all - 1 ? 'more than one way' : d.from === d.to || d.way.length < d.n ? 'too short ' + d.way.length : d.extra.every((e) => seen.has(e)) || 'gift not reachable'; },
        mount(box, d, api) {
            api.text(d.extra.length ? `Help the ${call(d.hero)} to the ${call(d.goal)}. First collect ${d.extra.length} × ${call(d.gift)}!` : `Help the ${call(d.hero)} to find the ${call(d.goal)}!`);
            const S = 640, { c, x, at } = pad(box, S, S), q = S / (d.n + 0.6), o = q * 0.3, mid = (i) => [o + (i % d.n + 0.5) * q, o + (floor(i / d.n) + 0.5) * q]; let me = d.from, trail = [d.from], got = new Set(), tip = 0; const st = { a: Art().sticker(d.hero, 96), b: Art().sticker(d.goal, 96), g: Art().sticker(d.gift || d.goal, 72) };
            const draw = () => {
                x.clearRect(0, 0, S, S); x.lineCap = 'round'; x.lineJoin = 'round'; d.inside.forEach((v, i) => { if (!v) return; const [a, b] = mid(i); x.fillStyle = (i % d.n + floor(i / d.n)) % 2 ? '#fffdf5' : '#fdf3d8'; x.fillRect(a - q / 2 - 0.5, b - q / 2 - 0.5, q + 1, q + 1); });
                const line = (l, col, w, dash) => { x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); l.forEach((i, k) => { const [a, b] = mid(i); if (k) x.lineTo(a, b); else x.moveTo(a, b); }); x.stroke(); x.setLineDash([]); }; if (trail.length > 1) line(trail, api.colour, q * 0.24); if (tip) { const l = pathTo(me, d.to); line(l.slice(0, 3 + tip * 4), '#f59e0b', q * 0.12, [q * 0.12, q * 0.24]); }
                x.strokeStyle = '#3b2414'; x.lineWidth = max(3, q * 0.11); x.beginPath(); d.inside.forEach((v, i) => { if (!v) return; const [a, b] = mid(i), e = q / 2; if (!(d.open[i] & 1)) { x.moveTo(a + e, b - e); x.lineTo(a + e, b + e); } if (!(d.open[i] & 2)) { x.moveTo(a - e, b + e); x.lineTo(a + e, b + e); } if (!(d.open[i] & 4) && !d.inside[i - 1]) { x.moveTo(a - e, b - e); x.lineTo(a - e, b + e); } if (!(d.open[i] & 4) && i % d.n === 0) { x.moveTo(a - e, b - e); x.lineTo(a - e, b + e); } if (!(d.open[i] & 8) && (i < d.n || !d.inside[i - d.n])) { x.moveTo(a - e, b - e); x.lineTo(a + e, b - e); } }); x.stroke();
                const put = (s, i, k) => { const [a, b] = mid(i), w = q * k; x.drawImage(s, a - w / 2, b - w / 2, w, w); }; put(st.b, d.to, 0.98); d.extra.forEach((i) => { if (!got.has(i)) put(st.g, i, 0.7); }); put(st.a, me, 1.02);
            };
            const pathTo = (a, b) => { const from = new Map([[a, -1]]), l = [a], step = [1, d.n, -1, -d.n]; for (let k = 0; k < l.length; k++) { if (l[k] === b) break; for (let i = 0; i < 4; i++) if (d.open[l[k]] >> i & 1) { const e = l[k] + step[i]; if (!from.has(e)) { from.set(e, l[k]); l.push(e); } } } const out = []; if (!from.has(b)) return [a]; for (let e = b; e !== -1; e = from.get(e)) out.unshift(e); return out; };
            const go = (to) => { for (const e of pathTo(me, to).slice(1)) { const k = trail.lastIndexOf(e); if (k >= 0 && k === trail.length - 2) trail.pop(); else trail.push(e); me = e; if (d.extra.includes(e) && !got.has(e)) { got.add(e); api.ping(); } if (me === d.to && got.size === d.extra.length) { tip = 0; draw(); api.win(`${Cap(call(d.hero))} found the way!`); return; } } tip = 0; draw(); };
            let hold = false; const drag = (e) => { const [a, b] = at(e), u = floor((a - o) / q), v = floor((b - o) / q), i = v * d.n + u; if (u < 0 || v < 0 || u >= d.n || v >= d.n || !d.inside[i] || i === me) return; if (pathTo(me, i).length <= 7) go(i); }; c.addEventListener('pointerdown', (e) => { if (api.over()) return; hold = true; try { c.setPointerCapture(e.pointerId); } catch (_) { /* old */ } drag(e); }); c.addEventListener('pointermove', (e) => { if (hold && !api.over()) drag(e); }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { hold = false; });
            c.addEventListener('keydown', (e) => { const k = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3 }[e.key]; if (k === undefined || api.over()) return; e.preventDefault(); e.stopPropagation(); if (d.open[me] >> k & 1) go(me + [1, d.n, -1, -d.n][k]); }); api.hint(() => { tip++; draw(); }); draw(); api.test = { go, draw, solve: () => { for (const e of d.extra) go(e); go(d.to); } };
        }
    };
    // ---------- A picture full of stickers: used by "find it", "how many" and "spot the difference" ----------
    function scatter(r, names, cols, rows, o = {}) { // every sticker in its own field, a bit moved, turned and bigger or smaller
        const cells = shuffle(r, range(cols * rows)).slice(0, names.length); return names.map((name, i) => { const c = cells[i]; return { name, x: (c % cols + 0.5 + (r() - 0.5) * 0.34) / cols, y: (floor(c / cols) + 0.5 + (r() - 0.5) * 0.3) / rows, s: (o.big || 0.96) * (0.84 + r() * 0.36) / cols, a: (r() - 0.5) * (o.turn === undefined ? 0.7 : o.turn), flip: r() < 0.5, c }; });
    }
    function paper(x, W, H, th, r) { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#fffbeb'); g.addColorStop(1, th.colours[1]); x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalAlpha = 0.16; x.fillStyle = th.colours[0]; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(r() * W, r() * H, 6 + r() * 26, 0, 7); x.fill(); } x.globalAlpha = 1; }
    const place1 = (x, W, H, p, px = 128) => { const w = p.s * W; x.save(); x.translate(p.x * W, p.y * H); x.rotate(p.a); x.scale(p.flip ? -1 : 1, 1); x.drawImage(Art().sticker(p.name, px), -w / 2, -w / 2, w, w); x.restore(); }, ring1 = (x, W, H, p, col = '#dc2626') => { x.strokeStyle = '#fff'; x.lineWidth = W * 0.014; x.beginPath(); x.arc(p.x * W, p.y * H, p.s * W * 0.56, 0, 7); x.stroke(); x.strokeStyle = col; x.lineWidth = W * 0.008; x.stroke(); };
    const others = (r, th, no, n) => { const l = th.st.filter((s) => !no.includes(s)), more = shuffle(r, THEMES.flatMap((t) => t.st)).filter((s) => !no.includes(s) && !l.includes(s)); return [...new Set([...shuffle(r, l), ...more])].slice(0, n); };
    // ---------- Find it! ----------
    PLAY.find = {
        make(r, level, th) { const k = 2 + floor(level / 2.5), cols = 5 + floor(level * 0.45), rows = 4 + floor(level * 0.4), want = some(r, th.st, k), n = floor(cols * rows * 0.86), decoy = others(r, th, want, 9 + level), names = [...want, ...range(n - k).map(() => pick(r, decoy))]; return { want, cols, rows, items: scatter(r, shuffle(r, names), cols, rows, { big: 1.12 }) }; },
        check(d) { for (const w of d.want) if (d.items.filter((p) => p.name === w).length !== 1) return w + ' is not there exactly one time'; return new Set(d.items.map((p) => p.c)).size === d.items.length || 'two in one field'; },
        mount(box, d, api) {
            api.text('Find these things in the picture!'); const row = h('div', 'cl-want'), left = new Set(d.want), tags = d.want.map((w) => { const e = h('span', 'cl-tag'); e.append(stick(w, 64), h('b', '', call(w))); row.append(e); return e; }); box.append(row);
            const W = 800, H = round(800 * d.rows / d.cols), { c, x, at } = pad(box, W, H), items = d.items, order = [...items].sort((a, b) => (d.want.includes(a.name) ? 1 : 0) - (d.want.includes(b.name) ? 1 : 0)), done = []; const draw = () => { paper(x, W, H, api.theme, rng(5)); for (const p of order) place1(x, W, H, p); for (const p of done) ring1(x, W, H, p); }; draw();
            const hit = (px, py) => { if (api.over()) return; const p = order.filter((q) => left.has(q.name)).find((q) => hypot(q.x * W - px, q.y * H - py) < q.s * W * 0.55); if (!p) { api.wrong('Look again!'); return; } left.delete(p.name); done.push(p); tags[d.want.indexOf(p.name)].classList.add('cl-good'); draw(); api.ping(); if (!left.size) api.win('You have found everything!'); }; c.addEventListener('pointerdown', (e) => hit(...at(e))); api.hint(() => { const p = order.find((q) => left.has(q.name)); if (p) { x.strokeStyle = '#f59e0b'; x.lineWidth = 9; x.beginPath(); x.arc(p.x * W + 26, p.y * H - 16, p.s * W * 1.25, 0, 7); x.stroke(); } }); api.test = { solve: () => { for (const w of d.want) { const p = items.find((q) => q.name === w); hit(p.x * W, p.y * H); } } };
        }
    };
    // ---------- How many? ----------
    PLAY.count = {
        make(r, level, th) { const kinds = 1 + min(3, floor((level + 2) / 3)), names = some(r, th.st, kinds), many0 = int(r, 3 + level, 6 + level * 2), rest = names.slice(1).map(() => int(r, 2 + floor(level / 2), 5 + level)), all = [...Array(many0).fill(names[0]), ...names.slice(1).flatMap((n, i) => Array(rest[i]).fill(n))], cols = max(4, ceil(Math.sqrt(all.length * 1.5))), rows = max(3, ceil(all.length / cols)), near = shuffle(r, [-3, -2, -1, 1, 2, 3, 4].filter((q) => many0 + q > 0)).slice(0, 3).map((q) => many0 + q), options = shuffle(r, [many0, ...near]); return { what: names[0], n: many0, cols, rows, items: scatter(r, shuffle(r, all), cols, rows), options, right: options.indexOf(many0) }; },
        check(d) { return d.items.filter((p) => p.name === d.what).length !== d.n ? 'wrong number' : new Set(d.options).size !== 4 ? 'two answers are the same' : d.options[d.right] === d.n && d.options.filter((q) => q === d.n).length === 1 || 'answer'; },
        mount(box, d, api) { const t = api.text(`How many ${many(d.what)} are there?`); t.prepend(stick(d.what, 64, undefined)); const W = 800, H = round(800 * d.rows / d.cols), { c, x, at } = pad(box, W, H), mark = new Set(); const draw = () => { paper(x, W, H, api.theme, rng(5)); d.items.forEach((p, i) => { place1(x, W, H, p); if (mark.has(i)) { x.fillStyle = 'rgba(22,163,74,.85)'; x.beginPath(); x.arc(p.x * W, p.y * H, 17, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText([...mark].indexOf(i) + 1, p.x * W, p.y * H + 1); } }); }; draw(); c.addEventListener('pointerdown', (e) => { const [a, b] = at(e); let win = -1, low = 1e9; d.items.forEach((p, i) => { const q = hypot(p.x * W - a, p.y * H - b); if (q < low) { low = q; win = i; } }); if (low > W / d.cols * 0.6) return; if (mark.has(win)) mark.delete(win); else mark.add(win); draw(); }); const l = chosen(box, d.options.map((n) => h('b', '', String(n))), d.right, api, { say: `Yes! ${d.n} ${d.n === 1 ? call(d.what) : many(d.what)}!`, cls: 'cl-nums', label: (i) => String(d.options[i]) }); api.test = { solve: () => l[d.right].click() }; }
    };
    // ---------- Which one does not belong here? ----------
    PLAY.odd = {
        make(r, level, th) {
            if (r() < 0.5) { const f = pick(r, FAMILY), g = pick(r, FAMILY.filter((q) => q.group !== f.group)), n = min(f.l.length, 3 + floor(level / 2.6)), l = some(r, f.l, n), odd = pick(r, g.l), at = int(r, 0, n); l.splice(at, 0, odd); return { how: 'think', cells: l.map((name) => ({ name })), right: at, why: `All the others are ${f.name}.`, cols: ceil(Math.sqrt(l.length)) }; }
            const cols = 3 + floor(level / 2.4), n = cols * cols, how = pick(r, ['other', 'turn', 'mirror', 'small']), pool = how === 'turn' || how === 'mirror' ? th.st.filter((s) => !ROUND.has(s)) : th.st, name = pick(r, pool), at = int(r, 0, n - 1), change = how === 'other' ? { name: pick(r, th.st.filter((s) => s !== name)) } : how === 'turn' ? { a: 180 } : how === 'mirror' ? { flip: true } : { s: 0.66 }; return { how, cells: range(n).map((i) => (i === at ? { name, ...change } : { name })), right: at, cols, why: how === 'other' ? `It is ${an(call(change.name))}!` : how === 'turn' ? 'It stands on its head!' : how === 'mirror' ? 'It looks the other way!' : 'It is smaller!' };
        },
        check(d) { const key = (c) => [c.name, c.a || 0, c.flip || false, c.s || 1].join(), k = d.cells.map(key); if (d.how !== 'think') return k.filter((q) => q === k[d.right]).length === 1 && new Set(k).size === 2 || 'not exactly one is different'; const fam = FAMILY.filter((f) => d.cells.filter((_, i) => i !== d.right).every((c) => f.l.includes(c.name))); return fam.length !== 1 ? 'family ' + fam.length : fam[0].l.includes(d.cells[d.right].name) ? 'the odd one belongs, too' : new Set(d.cells.map((c) => c.name)).size === d.cells.length || 'two are the same'; },
        mount(box, d, api) { api.text(d.how === 'think' ? 'Which one does not belong here?' : 'One of them is different. Which one?'); const g = board(box, 'cl-grid'); g.style.setProperty('--cols', d.cols); g.style.setProperty('--rows', ceil(d.cells.length / d.cols)); const l = d.cells.map((c, i) => { const s = stick(c.name, 96), b = btn('cl-cell', `Picture ${i + 1}`, () => { if (api.over()) return; if (i === d.right) { b.classList.add('cl-good'); api.win(d.why); } else { b.classList.add('cl-bad'); api.wrong(); } }); s.style.transform = `rotate(${c.a || 0}deg) scale(${(c.flip ? -1 : 1) * (c.s || 1)}, ${c.s || 1})`; b.append(s); g.append(b); return b; }); api.hint(() => { const w = l.map((_, i) => i).filter((i) => i !== d.right && !l[i].disabled); w.slice(0, ceil(w.length / 2)).forEach((i) => { l[i].disabled = true; l[i].classList.add('cl-off'); }); if (w.length < 2) l[d.right].classList.add('cl-glow'); }); api.test = { solve: () => l[d.right].click() }; }
    };
    // ---------- What comes next? ----------
    const PATTERNS = ['AB', 'AAB', 'ABB', 'ABC', 'AABB', 'ABAC', 'ABCB', 'AABC', 'ABCD', 'ABBC', 'ABCCB', 'AABBC', 'ABACAD'];
    PLAY.next = {
        make(r, level, th) {
            const mode = level < 2 ? 'row' : pick(r, ['row', 'row', 'turn', 'grow', 'many']), pool = th.st.filter((s) => !ROUND.has(s)), key = (c) => [c.name, c.a || 0, c.s || 1, c.n || 1].join(); let row, right, wrong;
            if (mode === 'row') { const p = PATTERNS[min(PATTERNS.length - 1, int(r, floor(level / 1.6), floor(level / 1.6) + 5))], st = some(r, th.st, 4), n = max(p.length * 2 + int(r, 0, p.length - 1), 5), at = (i) => ({ name: st[p.charCodeAt(i % p.length) - 65] }); row = range(n).map(at); right = at(n); wrong = st.map((name) => ({ name })).filter((c) => c.name !== right.name).slice(0, 3); }
            else if (mode === 'turn') { const name = pick(r, pool), step = pick(r, [90, 270, 180]), a = pick(r, [0, 90]), at = (i) => ({ name, a: (a + i * step) % 360 }); row = range(5).map(at); right = at(5); wrong = [0, 90, 180, 270].map((q) => ({ name, a: q })).filter((c) => c.a !== right.a); }
            else if (mode === 'grow') { const name = pick(r, th.st), S = [0.4, 0.6, 0.8, 1], down = r() < 0.5, l = down ? [...S].reverse() : S, at = (i) => ({ name, s: l[i % 4] }); const n = int(r, 6, 7); row = range(n).map(at); right = at(n); wrong = S.map((s) => ({ name, s })).filter((c) => c.s !== right.s); }
            else { const name = pick(r, th.st), a = int(r, 1, 2), d = int(r, 1, 2), at = (i) => ({ name, n: a + i * d }); row = range(3).map(at); right = at(3); wrong = [right.n - 1, right.n + 1, right.n + 2].map((n) => ({ name, n })); }
            const options = shuffle(r, [right, ...wrong]); return { mode, row, options, right: options.findIndex((c) => key(c) === key(right)) };
        },
        check(d) { const key = (c) => [c.name, c.a || 0, c.s || 1, c.n || 1].join(), k = d.options.map(key); if (new Set(k).size !== k.length || k.length < 3) return 'two answers are the same'; if (d.mode !== 'row') return true; const l = d.row.map(key), goes = new Set(); for (let p = 1; p <= floor(l.length / 2); p++) if (l.every((c, i) => i < p || c === l[i - p])) goes.add(l[l.length - p]); return goes.size === 1 && goes.has(k[d.right]) || 'more than one pattern fits ' + goes.size; },
        mount(box, d, api) { api.text('What comes next?'); const one = (c) => { const e = h('span', 'cl-one'); for (let i = 0; i < (c.n || 1); i++) { const s = stick(c.name, 96); s.style.transform = `rotate(${c.a || 0}deg) scale(${c.s || 1})`; e.append(s); } if (c.n) e.classList.add('cl-few'); return e; }, row = h('div', 'cl-line'); for (const c of d.row) row.append(one(c)); row.append(h('b', 'cl-ask', '?')); box.append(row); const l = chosen(box, d.options.map(one), d.right, api, { say: 'That is right!' }); api.test = { solve: () => l[d.right].click() }; }
    };
    // ---------- Shadows ----------
    const OUTLINES = words('elephant giraffe camel duck owl penguin snail cat rabbit bat crab octopus shark turtle snake butterfly flamingo dino longneck cow ant spider kangaroo guitar trumpet teapot rocket plane helicopter umbrella key hammer scissors sword bicycle boat castle house tree cactus crown bell bottle candle spoon fork boot sock teddy icecream lollipop mushroom carrot pear bananas pineapple banana cherry grapes sunflower leaf airballoon kite rocket robot ghost skeleton snowman wrench shovel magnifier wand anvil train toycar bus windmill lighthouse tentt trophy ladder chair broom magiclamp skateboard scooter megaphone cannon hourglass lantern'.replace(/ (bananas|anvil|chair|megaphone|tree)\b/g, ''));
    PLAY.shadow = {
        make(r, level) { const n = 3 + floor(level / 3), l = some(r, [...new Set(OUTLINES)], n), right = int(r, 0, n - 1), back = r() < 0.4; return { l, right, back }; }, check(d) { return new Set(d.l).size === d.l.length && Boolean(d.l[d.right]) || 'two are the same'; },
        mount(box, d, api) { const dark = (name) => { const c = stick(name, 128), x = c.getContext('2d'); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#1e1b2e'; x.fillRect(0, 0, 128, 128); return c; }; api.text(d.back ? 'Whose shadow is this?' : 'Which shadow belongs to it?'); const big = h('div', 'cl-big'); big.append(d.back ? dark(d.l[d.right]) : stick(d.l[d.right], 128)); box.append(big); const l = chosen(box, d.l.map((n) => (d.back ? stick(n, 128) : dark(n))), d.right, api, { say: `It is the ${call(d.l[d.right])}!` }); api.test = { solve: () => l[d.right].click() }; }
    };
    // ---------- Pairs ----------
    PLAY.memory = {
        make(r, level, th) { const n = min(12, 4 + level), l = [...others(r, th, [], n)]; return { cards: shuffle(r, [...l, ...l]), cols: n < 5 ? 4 : n < 7 ? 4 : n < 9 ? 4 : n < 11 ? 5 : 6 }; }, check(d) { return d.cards.every((c) => d.cards.filter((q) => q === c).length === 2) || 'not all are pairs'; },
        mount(box, d, api) { const t = api.text('Turn over two cards. Find all the pairs!'); const g = board(box, 'cl-grid cl-cards'); g.style.setProperty('--cols', d.cols); g.style.setProperty('--rows', ceil(d.cards.length / d.cols)); let up = [], left = d.cards.length / 2, wait = 0, tries = 0; const show = (i, on) => { l[i].classList.toggle('cl-up', on); l[i].setAttribute('aria-label', on ? call(d.cards[i]) : `Card ${i + 1}`); }, l = d.cards.map((c, i) => { const b = btn('cl-card', `Card ${i + 1}`, () => { if (api.over() || wait || up.includes(i) || b.classList.contains('cl-good')) return; show(i, true); up.push(i); if (up.length < 2) return; tries++; const [a, e] = up; if (d.cards[a] === d.cards[e]) { l[a].classList.add('cl-good'); l[e].classList.add('cl-good'); up = []; api.ping(); if (!--left) api.win(`All the pairs in ${tries} tries!`); } else { wait = 1; global.setTimeout(() => { show(a, false); show(e, false); up = []; wait = 0; }, 900); } }); const f = h('span', 'cl-face'); f.append(stick(c, 96)); b.append(f, h('span', 'cl-back', '?')); g.append(b); return b; }); api.hint(() => { if (wait) return; wait = 1; const w = l.map((_, i) => i).filter((i) => !l[i].classList.contains('cl-good') && !up.includes(i)); w.forEach((i) => show(i, true)); global.setTimeout(() => { w.forEach((i) => show(i, false)); wait = 0; }, 1300); }); api.test = { solve: () => { const seen = {}; d.cards.forEach((c, i) => { if (seen[c] !== undefined) { l[seen[c]].click(); l[i].click(); } else seen[c] = i; }); } }; return t; }
    };
    // ---------- Spot the difference ----------
    PLAY.spot = {
        make(r, level, th) {
            const cols = 4 + floor(level / 3), rows = 3 + floor(level / 4), n = floor(cols * rows * 0.86), items = scatter(r, range(n).map(() => pick(r, th.st)), cols, rows, { big: 1.02, turn: 0.5 }), k = 3 + floor(level / 3), diff = some(r, range(n), k).map((i) => { const p = items[i], how = pick(r, ROUND.has(p.name) ? ['gone', 'other', 'small'] : ['gone', 'other', 'small', 'turn']); return { i, how, name: how === 'other' ? pick(r, th.st.filter((s) => s !== p.name)) : undefined }; }); return { cols, rows, items, diff };
        },
        check(d) { const l = d.diff.map((q) => q.i); if (new Set(l).size !== l.length) return 'the same place two times'; for (const q of d.diff) { if (q.how === 'other' && q.name === d.items[q.i].name) return 'no difference'; if (q.how === 'turn' && ROUND.has(d.items[q.i].name)) return 'cannot be seen'; } return d.diff.length >= 3; },
        mount(box, d, api) {
            const t = api.text(`Find ${d.diff.length} differences!`), W = 640, H = round(W * d.rows / d.cols), two = h('div', 'cl-two'); box.append(two); const A = pad(two, W, H), B = pad(two, W, H), done = new Set(), other = d.items.map((p, i) => { const q = d.diff.find((e) => e.i === i); if (!q) return p; return q.how === 'gone' ? null : q.how === 'other' ? { ...p, name: q.name } : q.how === 'small' ? { ...p, s: p.s * 0.58 } : { ...p, a: p.a + PI }; });
            const draw = () => { for (const [P, l] of [[A, d.items], [B, other]]) { paper(P.x, W, H, api.theme, rng(5)); for (const p of l) if (p) place1(P.x, W, H, p); for (const i of done) ring1(P.x, W, H, d.items[i]); } }; draw();
            const hit = (px, py) => { if (api.over()) return; const q = d.diff.find((e) => !done.has(e.i) && hypot(d.items[e.i].x * W - px, d.items[e.i].y * H - py) < d.items[e.i].s * W * 0.62); if (!q) { api.wrong('Here is no difference.'); return; } done.add(q.i); draw(); api.ping(); t.textContent = `Find ${d.diff.length} differences! ${done.size} found`; if (done.size === d.diff.length) api.win('You have found all of them!'); }; for (const P of [A, B]) P.c.addEventListener('pointerdown', (e) => hit(...P.at(e))); api.hint(() => { const q = d.diff.find((e) => !done.has(e.i)); if (!q) return; const p = d.items[q.i]; for (const P of [A, B]) { P.x.strokeStyle = '#f59e0b'; P.x.lineWidth = 8; P.x.beginPath(); P.x.arc(p.x * W + 18, p.y * H - 12, p.s * W * 1.1, 0, 7); P.x.stroke(); } }); api.test = { solve: () => { for (const q of d.diff) hit(d.items[q.i].x * W, d.items[q.i].y * H); } };
        }
    };
    // ---------- Sums with pictures: every line brings only one new thing ----------
    PLAY.sums = {
        make(r, level, th) {
            const k = level < 3 ? 2 : level < 7 ? 3 : 4, st = some(r, th.st, k), top = 5 + level * 2, v = st.map(() => int(r, 1, top)), rows = []; const line = (a, op, b, n) => rows.push({ a, op, b, n }); line(0, '+', 0, v[0] * 2);
            for (let i = 1; i < k; i++) { const j = int(r, 0, i - 1), minus = level > 3 && r() < 0.35; if (minus && v[i] > v[j]) line(i, '−', j, v[i] - v[j]); else if (level > 7 && r() < 0.4) line(j, '×', i, v[i] * v[j]); else line(j, '+', i, v[i] + v[j]); }
            const a = k - 1, b = int(r, 0, k - 2), ask = { a, op: '+', b }, n = v[a] + v[b], options = shuffle(r, [n, ...some(r, [-3, -2, -1, 1, 2, 3, 4].map((q) => n + q).filter((q) => q > 0), 3)]); return { st, rows, ask, n, options, right: options.indexOf(n), top };
        },
        check(d) { const k = d.st.length, cal = (a, op, b) => (op === '+' ? a + b : op === '−' ? a - b : a * b), got = new Set(); const go = (i, v) => { if (i === k) { got.add(v[d.ask.a] + v[d.ask.b]); return; } for (let q = 1; q <= 40; q++) { const w = [...v, q]; if (d.rows.every((e) => max(e.a, e.b) !== i || cal(w[e.a], e.op, w[e.b]) === e.n)) go(i + 1, w); } }; go(0, []); return got.size === 1 && got.has(d.n) && d.options[d.right] === d.n && new Set(d.options).size === 4 || 'answers ' + [...got].slice(0, 4); },
        mount(box, d, api) { api.text('Every picture is a number. What is the last answer?'); const s = (i) => stick(d.st[i], 80), l = h('div', 'cl-sums'); for (const e of [...d.rows, { ...d.ask, n: '?' }]) { const q = h('div', 'cl-sum'); q.append(s(e.a), h('b', '', e.op), s(e.b), h('b', '', '='), h('b', e.n === '?' ? 'cl-ask' : '', String(e.n))); l.append(q); } box.append(l); const o = chosen(box, d.options.map((n) => h('b', '', String(n))), d.right, api, { say: 'Right! You are good at math!', cls: 'cl-nums', label: (i) => String(d.options[i]) }); api.test = { solve: () => o[d.right].click() }; }
    };
    // ---------- Secret writing ----------
    const WHO = words('cat dog frog pig cow owl bear fox duck mouse king pirate robot ghost dragon wizard teacher monster baby alien'), WHERE = ['under the bed', 'in the soup', 'behind the door', 'on the roof', 'in the sock', 'under the cake', 'in the fridge', 'behind the moon', 'in the bathtub', 'under the hat', 'in the piano', 'on the bus', 'in the tree', 'under the stairs', 'in the big pot'], WHAT = words('key map gem cake cookie crown sock spoon hat egg cheese bone ring book lamp pizza');
    const oneOf = (r, l) => { const w = pick(r, l); return `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`; }; // a cat, an owl
    const MESSAGES = [(r) => `the ${pick(r, WHAT)} is ${pick(r, WHERE)}`, (r) => `the ${pick(r, WHO)} ate the ${pick(r, WHAT)}`, (r) => `meet me ${pick(r, WHERE)}`, (r) => `do not wake the ${pick(r, WHO)}`, (r) => `the ${pick(r, WHO)} is ${oneOf(r, WHO)}`, (r) => `never tickle ${oneOf(r, WHO)}`, (r) => `the ${pick(r, WHO)} can dance`, (r) => `bring the ${pick(r, WHAT)} at midnight`, (r) => `${oneOf(r, WHO)} lives ${pick(r, WHERE)}`, (r) => `the ${pick(r, WHO)} wears ${oneOf(r, WHAT)}`, (r) => `hide the ${pick(r, WHAT)} from the ${pick(r, WHO)}`, (r) => `the ${pick(r, WHO)} says hello`];
    PLAY.code = {
        make(r, level, th) { const how = pick(r, level < 2 ? ['pictures', 'numbers'] : ['pictures', 'numbers', 'shift', 'mirror', 'second']), text = pick(r, MESSAGES)(r).toUpperCase(), used = [...new Set(text.replace(/[^A-Z]/g, ''))].sort(), pics = some(r, [...new Set(THEMES.flatMap((t) => t.st))], used.length), shift = int(r, 1, 3), table = Object.fromEntries(used.map((c, i) => [c, how === 'numbers' ? String(c.charCodeAt(0) - 64) : how === 'shift' ? String.fromCharCode((c.charCodeAt(0) - 65 + shift) % 26 + 65) : how === 'pictures' ? pics[i] : c])); let shown = text.split(' ').map((w) => [...w].map((c) => table[c])); if (how === 'mirror') shown = text.split(' ').map((w) => [...w].reverse()); if (how === 'second') shown = text.split(' ').map((w) => [...w].flatMap((c) => [c, pick(r, [...'QXZJKVW'])])); const open = level < 3 ? some(r, used, 3) : level < 6 ? some(r, used, 1) : []; return { how, text, table, shown, shift, used, open }; },
        check(d) { if (new Set(Object.values(d.table)).size !== d.used.length) return 'two letters look the same'; const back = d.how === 'mirror' ? d.shown.map((w) => [...w].reverse().join('')).join(' ') : d.how === 'second' ? d.shown.map((w) => w.filter((_, i) => i % 2 === 0).join('')).join(' ') : d.shown.map((w) => w.map((c) => d.used.find((k) => d.table[k] === c)).join('')).join(' '); return back === d.text || 'cannot be read ' + back; },
        mount(box, d, api) {
            const HOW = { pictures: 'Every picture is a letter. The table helps you.', numbers: 'Every number is a letter: 1 = A, 2 = B, 3 = C ...', shift: `Every letter has moved: go ${d.shift} back in the alphabet!`, mirror: 'Every word is written backwards!', second: 'Read only every second letter: the first, the third ...' }; api.text(HOW[d.how]); const letters = [...d.text.replace(/ /g, '')], sign = (c) => (d.how === 'pictures' ? stick(c, 56) : h('b', '', c));
            box.style.setProperty('--n', String(max(...d.shown.map((w) => w.length)))); box.style.setProperty('--m', String(d.shown.length)); const line = h('div', 'cl-code'); for (const w of d.shown) { const e = h('span', 'cl-word'); for (const c of w) { const q = h('i', d.how === 'pictures' ? 'cl-sign' : ''); q.append(sign(c)); e.append(q); } line.append(e); } box.append(line); if (d.how === 'pictures') { const t = h('div', 'cl-table'); for (const c of d.used) { const q = h('span', 'cl-tag'); q.append(stick(d.table[c], 56), h('b', '', c)); t.append(q); } box.append(t); }
            const out = h('div', 'cl-code cl-out'), cells = []; for (const w of d.text.split(' ')) { const e = h('span', 'cl-word'); for (const c of w) { const q = h('i', 'cl-gap', d.open.includes(c) ? c : ''); cells.push({ q, c, done: d.open.includes(c) }); e.append(q); } out.append(e); } box.append(out); const keys = h('div', 'cl-keys cl-play'); box.append(keys);
            const now = () => { const n = cells.findIndex((c) => !c.done); cells.forEach((c, i) => c.q.classList.toggle('cl-now', i === n)); return cells[n]; }, press = (c) => { if (api.over()) return; const n = now(); if (!n) return; if (n.c !== c) { api.wrong(); return; } n.done = true; n.q.textContent = c; if (!now()) api.win(Cap(d.text.toLowerCase()) + '!'); }; for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { const b = btn('cl-key', c, () => press(c)); b.textContent = c; keys.append(b); } box.tabIndex = -1; api.keys((e) => { const c = e.key.toUpperCase(); if (/^[A-Z]$/.test(c)) { press(c); return true; } return false; }); api.hint(() => { const n = now(); if (n) press(n.c); }); now(); api.test = { solve: () => { for (const c of letters) { const n = now(); if (n) press(n.c); } } };
        }
    };
    // ---------- Word search ----------
    const RUDE = /ASS(?!E)|SEX|TIT|CUM|FUC|FUK|FAG|NIG|SHIT|PISS|SLUT|DICK|DIK|COCK|POOP|KKK|NAZI|HURE|MERDE|PUTA|DIE|KILL|DEAD/; // no bad words by accident
    const plain = (s) => call(s).toUpperCase().replace(/[^A-Z]/g, '');
    PLAY.words = {
        make(r, level, th) {
            const n = 7 + floor(level / 2), want = 4 + floor(level / 2), ways = level < 3 ? [[1, 0], [0, 1]] : level < 7 ? [[1, 0], [0, 1], [1, 1]] : [[1, 0], [0, 1], [1, 1], [1, -1]], all = shuffle(r, th.st.concat(others(r, th, [], 40))).filter((s, i, l) => { const w = plain(s); return w.length > 2 && w.length <= n && call(s).length <= n + 1 && l.findIndex((q) => plain(q) === w) === i; });
            for (let guard = 0; guard < 60; guard++) {
                const g = new Array(n * n).fill(''), l = []; for (const s of guard ? shuffle(r, all) : all) { if (l.length === want) break; const w = plain(s); if (l.some((q) => q.w.includes(w) || w.includes(q.w))) continue; for (let t = 0; t < 60; t++) { const [dx, dy] = pick(r, ways), x = int(r, 0, n - 1), y = int(r, 0, n - 1), ex = x + dx * (w.length - 1), ey = y + dy * (w.length - 1); if (ex < 0 || ey < 0 || ex >= n || ey >= n) continue; const at = [...w].map((_, i) => (y + dy * i) * n + x + dx * i); if (!at.every((c, i) => !g[c] || g[c] === w[i])) continue; at.forEach((c, i) => { g[c] = w[i]; }); l.push({ s, w, at }); break; } }
                if (l.length < want) continue; const grid = g.map((c) => c || pick(r, [...'ABCDEFGHIKLMNOPRSTUW'])), d = { n, grid, list: l }; if (PLAY.words.check(d) === true) return d;
            } throw new Error('no word search');
        },
        check(d) { const { n, grid } = d; for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (let i = 0; i < n * n; i++) { let q = ''; for (let k = 0; k < n; k++) { const u = i % n + a * k, v = floor(i / n) + b * k; if (u < 0 || v < 0 || u >= n || v >= n) break; q += grid[v * n + u]; } if (RUDE.test(q) || RUDE.test([...q].reverse().join(''))) return 'rude'; } for (const { w, at } of d.list) { if (at.map((c) => grid[c]).join('') !== w) return w + ' is not there'; let k = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { if (!a && !b) continue; let ok = true; for (let i = 0; i < w.length && ok; i++) { const u = x + a * i, v = y + b * i; ok = u >= 0 && v >= 0 && u < n && v < n && grid[v * n + u] === w[i]; } if (ok) k++; } if (k !== ([...w].reverse().join('') === w ? 2 : 1)) return `${w} is there ${k} times`; } return true; },
        mount(box, d, api) {
            api.text('Find the words! Draw a line over the letters.'); const list = h('div', 'cl-want'), tags = d.list.map(({ s, w }) => { const e = h('span', 'cl-tag'); e.append(stick(s, 56), h('b', '', w)); list.append(e); return e; }); box.append(list); const S = 640, q = S / d.n, { c, x, at } = pad(box, S, S), done = new Set(); let from = -1, to = -1; const COL = ['#fca5a5', '#fdba74', '#fde047', '#86efac', '#67e8f9', '#a5b4fc', '#f0abfc', '#f9a8d4', '#d9f99d'], mid = (i) => [(i % d.n + 0.5) * q, (floor(i / d.n) + 0.5) * q];
            const bar = (a, b, col) => { const [x0, y0] = mid(a), [x1, y1] = mid(b); x.strokeStyle = col; x.lineCap = 'round'; x.lineWidth = q * 0.78; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 + 0.01, y1); x.stroke(); }, draw = () => { x.fillStyle = '#fffdf5'; x.fillRect(0, 0, S, S); d.list.forEach((w, i) => { if (done.has(i)) bar(w.at[0], w.at[w.at.length - 1], COL[i % COL.length]); }); if (from >= 0) bar(from, to, 'rgba(251,191,36,.6)'); x.fillStyle = '#1c1917'; x.font = `800 ${round(q * 0.62)}px 'Outfit', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; d.grid.forEach((l, i) => { const [a, b] = mid(i); x.fillText(l, a, b + q * 0.04); }); };
            const cell = (e) => { const [a, b] = at(e), u = max(0, min(d.n - 1, floor(a / q))), v = max(0, min(d.n - 1, floor(b / q))); return v * d.n + u; }, snap = (a, b) => { const dx = b % d.n - a % d.n, dy = floor(b / d.n) - floor(a / d.n), g = max(abs(dx), abs(dy)); if (!g) return a; const ang = round(Math.atan2(dy, dx) / (PI / 4)) * PI / 4, sx = round(cos(ang)), sy = round(sin(ang)); let k = g; while (k > 0) { const u = a % d.n + sx * k, v = floor(a / d.n) + sy * k; if (u >= 0 && v >= 0 && u < d.n && v < d.n) return v * d.n + u; k--; } return a; };
            const end = (a, b) => { const i = d.list.findIndex((w, k) => !done.has(k) && ((w.at[0] === a && w.at[w.at.length - 1] === b) || (w.at[0] === b && w.at[w.at.length - 1] === a))); if (i >= 0) { done.add(i); tags[i].classList.add('cl-good'); api.ping(); if (done.size === d.list.length) api.win('You have found all the words!'); } draw(); };
            c.addEventListener('pointerdown', (e) => { if (api.over()) return; from = to = cell(e); try { c.setPointerCapture(e.pointerId); } catch (_) { /* old */ } draw(); }); c.addEventListener('pointermove', (e) => { if (from < 0) return; to = snap(from, cell(e)); draw(); }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { if (from < 0) return; const a = from, b = to; from = -1; end(a, b); }); api.hint(() => { const w = d.list.find((_, i) => !done.has(i)); if (w) { draw(); const [a, b] = mid(w.at[0]); x.strokeStyle = '#f59e0b'; x.lineWidth = 6; x.beginPath(); x.arc(a, b, q * 0.46, 0, 7); x.stroke(); } }); draw(); api.test = { solve: () => { for (const w of d.list) end(w.at[0], w.at[w.at.length - 1]); } };
        }
    };
    // ---------- Who did it? Clues, until only one is left ----------
    const FOLK = words('cat dog bear fox pig cow owl frog mouse rabbit penguin monkey lion tiger koala panda sheep goat duck elephant'), LOOKS = { hat: ['', 'top', 'cowboy', 'party', 'chef', 'crown', 'pirate', 'wizard', 'beanie'], wear: ['', 'glasses', 'scarf', 'cape'], item: ['', 'umbrella', 'balloon', 'book', 'flower', 'broom', 'guitar', 'magnifier'] }, SAYS = { hat: { '': 'a hat', top: 'a top hat', cowboy: 'a cowboy hat', party: 'a party hat', chef: 'a chef\'s hat', crown: 'a crown', pirate: 'a pirate hat', wizard: 'a wizard hat', beanie: 'a woolly hat' }, wear: { glasses: 'glasses', scarf: 'a scarf', cape: 'a cape' }, item: { umbrella: 'an umbrella', balloon: 'a balloon', book: 'a book', flower: 'a flower', broom: 'a broom', guitar: 'a guitar', magnifier: 'a magnifying glass' } };
    const CRIME = ['ate the birthday cake', 'took the last cookie', 'let the bathtub overflow', 'painted the cow green', 'put salt in the tea', 'hid all the left socks', 'rang the bell at midnight', 'drew a moustache on the king', 'borrowed the moon', 'sat on the pizza', 'tickled the statue', 'swapped all the door signs', 'put jam in the shoes', 'woke the dragon', 'ate the middle of the bread', 'tied the shoelaces together', 'sang in the library', 'filled the pool with pudding', 'stole the show', 'turned all the pictures upside down'];
    PLAY.who = {
        make(r, level, th) {
            const n = 3 + floor(level / 2.6), kinds = some(r, FOLK, n), he = kinds.map((kind) => ({ kind, hat: pick(r, LOOKS.hat), wear: pick(r, LOOKS.wear), item: pick(r, LOOKS.item) })), thief = int(r, 0, n - 1), t = he[thief], facts = [];
            for (const part of ['hat', 'wear', 'item']) { const verb = part === 'item' ? 'holds' : 'wears', v = t[part]; if (v) { facts.push({ text: `The one who did it ${verb} ${SAYS[part][v]}.`, ok: (p) => p[part] === v }); } else facts.push({ text: part === 'item' ? 'The one who did it has empty hands.' : part === 'hat' ? 'The one who did it wears no hat.' : 'The one who did it wears no glasses, no scarf and no cape.', ok: (p) => !p[part] }); for (const o of LOOKS[part]) if (o && o !== v && he.some((p) => p[part] === o)) facts.push({ text: `The one who did it does not ${part === 'item' ? 'hold' : 'wear'} ${SAYS[part][o]}.`, ok: (p) => p[part] !== o }); }
            for (const k of kinds) if (k !== t.kind) facts.push({ text: `It was not the ${call(k)}.`, ok: (p) => p.kind !== k, soft: true }); if (thief !== 0 && thief !== n - 1) facts.push({ text: 'The one who did it does not stand at the edge.', ok: (p) => he.indexOf(p) !== 0 && he.indexOf(p) !== n - 1 }); else facts.push({ text: 'The one who did it stands at the edge.', ok: (p) => he.indexOf(p) === 0 || he.indexOf(p) === n - 1 });
            let left = he, clues = []; for (const f of [...shuffle(r, facts.filter((q) => !q.soft)), ...shuffle(r, facts.filter((q) => q.soft))]) { if (left.length === 1) break; const next = left.filter(f.ok); if (next.length < left.length) { left = next; clues.push(f); } } for (const f of [...clues]) { const rest = clues.filter((q) => q !== f); if (rest.length && he.filter((p) => rest.every((q) => q.ok(p))).length === 1) clues = rest; }
            return { he, thief, clues: shuffle(r, clues.map((f) => f.text)), test: clues.map((f) => he.map((p) => f.ok(p))), crime: pick(r, CRIME), set: th.set };
        },
        check(d) { const fit = d.he.map((_, i) => i).filter((i) => d.test.every((t) => t[i])); return fit.length === 1 && fit[0] === d.thief && d.clues.length > 0 || 'fits ' + fit.length; },
        mount(box, d, api) { api.text(`Somebody ${d.crime}! Who was it?`); const { c, x, at } = pad(box, 760, 430), s = { set: d.set, air: 0.04, seed: 3, who: d.he.map((p, i) => ({ id: 's' + i, kind: p.kind, pose: p.item ? 'hold' : 'stand', face: 'blank', hat: p.hat || undefined, item: p.item || undefined, wear: p.wear ? { [p.wear]: true } : undefined, at: `${((i - (d.he.length - 1) / 2) * 1.35).toFixed(2)},0,0` })), things: [], fx: [] }, shot = Art().show(c, s), out = new Set(); if (shot.end) shot.end(); const base = copy(c), heads = shot.heads.map((p, i) => (p ? [p[0] * 760, p[1] * 430] : [(i + 0.5) * 760 / d.he.length, 200])); const draw = () => { x.drawImage(base, 0, 0); for (const i of out) { const [a, b] = heads[i]; x.strokeStyle = '#dc2626'; x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(a - 34, b - 34); x.lineTo(a + 34, b + 76); x.moveTo(a + 34, b - 34); x.lineTo(a - 34, b + 76); x.stroke(); } };
            const l = h('ul', 'cl-clues'); for (const t of d.clues) l.append(h('li', '', '🔎 ' + t)); box.append(l); const row = h('div', 'cl-row cl-names'), b = d.he.map((p, i) => { const e = btn('cl-opt', `It was the ${call(p.kind)}`, () => { if (api.over()) return; if (i === d.thief) { e.classList.add('cl-good'); api.win(`Yes, it was the ${call(p.kind)}!`); } else { out.add(i); draw(); e.disabled = true; api.wrong(`The ${call(p.kind)} did not do it.`); } }); e.textContent = Cap(call(p.kind)); row.append(e); return e; }); box.append(row); c.addEventListener('pointerdown', (e) => { if (api.over()) return; const [a] = at(e); let w = 0; heads.forEach((p, i) => { if (abs(p[0] - a) < abs(heads[w][0] - a)) w = i; }); if (out.has(w)) out.delete(w); else out.add(w); draw(); }); api.hint(() => { const w = d.he.map((_, i) => i).find((i) => i !== d.thief && !out.has(i)); if (w !== undefined) { out.add(w); draw(); } }); api.test = { solve: () => b[d.thief].click() }; }
    };
    // ---------- Little sudoku with pictures ----------
    const boxOf = (n) => (n === 4 ? [2, 2] : [3, 2]), fits = (g, n, i, v) => { const [bw, bh] = boxOf(n), x = i % n, y = floor(i / n), bx = x - x % bw, by = y - y % bh; for (let k = 0; k < n; k++) if (g[y * n + k] === v || g[k * n + x] === v || g[(by + floor(k / bw)) * n + bx + k % bw] === v) return false; return true; };
    const solutions = (g, n, limit = 2) => { let count = 0; const go = () => { let best = -1, opts = null; for (let i = 0; i < n * n; i++) if (!g[i]) { const o = range(n).map((v) => v + 1).filter((v) => fits(g, n, i, v)); if (!opts || o.length < opts.length) { best = i; opts = o; if (!o.length) return; } } if (best < 0) { count++; return; } for (const v of opts) { g[best] = v; go(); g[best] = 0; if (count >= limit) return; } }; go(); return count; };
    PLAY.sudoku = {
        make(r, level, th) { const n = level < 4 ? 4 : 6, g = new Array(n * n).fill(0), fill = (i) => { if (i === n * n) return true; for (const v of shuffle(r, range(n).map((k) => k + 1))) if (fits(g, n, i, v)) { g[i] = v; if (fill(i + 1)) return true; g[i] = 0; } return false; }; fill(0); const full = [...g], keep = n === 4 ? 9 - level : 24 - (level - 4) * 2; let left = n * n; for (const i of shuffle(r, range(n * n))) { if (left <= keep) break; const v = g[i]; g[i] = 0; if (solutions([...g], n) !== 1) g[i] = v; else left--; } return { n, full, start: g, st: some(r, th.st, n) }; },
        check(d) { const k = solutions([...d.start], d.n); return k !== 1 ? k + ' solutions' : d.start.every((v, i) => !v || v === d.full[i]) && d.start.some((v) => !v) || 'wrong start'; },
        mount(box, d, api) { const [bw, bh] = boxOf(d.n); api.text(`Every row, every column and every box has each picture exactly once.`); const g = board(box, 'cl-grid cl-sudoku'); g.style.setProperty('--cols', d.n); g.style.setProperty('--rows', d.n); const now = [...d.start]; let hand = 0; const put = (i, v) => { now[i] = v; cells[i].replaceChildren(...(v ? [stick(d.st[v - 1], 72)] : [])); cells[i].classList.remove('cl-bad'); }, cells = d.start.map((v, i) => { const b = btn(`cl-cell${v ? ' cl-fix' : ''}${floor((i % d.n) / bw) % 2 ^ floor(floor(i / d.n) / bh) % 2 ? ' cl-dark' : ''}`, `Row ${floor(i / d.n) + 1}, column ${i % d.n + 1}`, () => { if (api.over() || d.start[i]) return; if (!hand) { api.wrong('First choose a picture below.'); return; } put(i, now[i] === hand ? 0 : hand); if (now.every(Boolean)) { const bad = now.map((q, k) => (q === d.full[k] ? -1 : k)).filter((k) => k >= 0); if (!bad.length) api.win('The sudoku is right!'); else { bad.forEach((k) => cells[k].classList.add('cl-bad')); api.wrong('Something is not right yet.'); } } }); if (v) b.append(stick(d.st[v - 1], 72)); g.append(b); return b; }); const row = h('div', 'cl-row cl-play'), tools = d.st.map((s, k) => { const b = btn('cl-opt cl-small', call(s), () => { hand = k + 1; tools.forEach((q, j) => q.classList.toggle('cl-glow', j === k)); }); b.append(stick(s, 72)); row.append(b); return b; }); box.append(row); api.hint(() => { const i = shuffle(rng(now.filter(Boolean).length + 3), range(d.n * d.n)).find((k) => now[k] !== d.full[k]); if (i !== undefined) { put(i, d.full[i]); cells[i].classList.add('cl-glow'); if (now.every((q, k) => q === d.full[k])) api.win('We solved it together!'); } }); api.test = { solve: () => { d.full.forEach((v, i) => { if (d.start[i]) return; tools[v - 1].click(); cells[i].click(); }); } }; }
    };
    // ---------- The other half ----------
    PLAY.mirror = {
        make(r, level, th) { const n = 6 + 2 * floor(level / 3), half = n / 2, cols = 1 + min(3, floor(level / 3) + 1), g = new Array(n * half).fill(0); for (let y = 0; y < n; y++) for (let x = 0; x < half; x++) { const near = (x + 0.5) / half; if (r() < 0.32 + near * 0.3) g[y * half + x] = int(r, 1, cols); } if (!g.some(Boolean)) g[half] = 1; return { n, half, cols, left: g }; }, check(d) { return d.left.length === d.n * d.half && d.left.some(Boolean) || 'empty'; },
        mount(box, d, api) { api.text('Paint the other half, like in a mirror!'); const COL = ['#fffdf5', api.theme.colours[0], '#f59e0b', '#16a34a', '#e11d48'], g = board(box, 'cl-grid cl-mirror'); g.style.setProperty('--cols', d.n); g.style.setProperty('--rows', d.n); const now = new Array(d.n * d.half).fill(0), want = (i) => { const y = floor(i / d.half), x = i % d.half; return d.left[y * d.half + d.half - 1 - x]; }, mine = []; let hand = 1; for (let y = 0; y < d.n; y++) for (let x = 0; x < d.n; x++) { if (x < d.half) { const e = h('i', 'cl-cell cl-fix'); e.style.background = COL[d.left[y * d.half + x]]; g.append(e); continue; } const i = y * d.half + x - d.half, b = btn('cl-cell', `Row ${y + 1}, field ${x + 1}`, () => { if (api.over()) return; now[i] = now[i] === hand ? 0 : hand; b.style.background = COL[now[i]]; b.classList.remove('cl-glow'); if (now.every((v, k) => v === want(k))) api.win('A perfect mirror picture!'); }); b.style.background = COL[0]; mine[i] = b; g.append(b); } const row = h('div', 'cl-row cl-play'), tools = range(d.cols).map((k) => { const b = btn('cl-opt cl-small cl-paint', `Colour ${k + 1}`, () => { hand = k + 1; tools.forEach((q, j) => q.classList.toggle('cl-glow', j === k)); }); b.style.background = COL[k + 1]; row.append(b); return b; }); tools[0].classList.add('cl-glow'); if (d.cols > 1) box.append(row); api.hint(() => { const i = now.findIndex((v, k) => v !== want(k)); if (i >= 0) { now[i] = want(i); mine[i].style.background = COL[now[i]]; mine[i].classList.add('cl-glow'); if (now.every((v, k) => v === want(k))) api.win('We solved it together!'); } }); api.test = { solve: () => { for (let i = 0; i < now.length; i++) if (want(i)) { hand = want(i); mine[i].click(); } } }; }
    };
    // ---------- Turn the pipes ----------
    PLAY.pipes = {
        make(r, level) { const n = 4 + floor(level / 2.5), open = new Array(n * n).fill(0), seen = new Set([0]), list = [0]; while (list.length) { const c = list[r() < 0.6 ? list.length - 1 : floor(r() * list.length)], x = c % n, y = floor(c / n), go = DIRS.map(([a, b], k) => [x + a, y + b, k]).filter(([u, v]) => u >= 0 && v >= 0 && u < n && v < n && !seen.has(v * n + u)); if (!go.length) { list.splice(list.indexOf(c), 1); continue; } const [u, v, k] = pick(r, go), e = v * n + u; open[c] |= 1 << k; open[e] |= 1 << ((k + 2) % 4); seen.add(e); list.push(e); } const turn = (m, t) => { let q = m; for (let i = 0; i < t; i++) q = ((q << 1) | (q >> 3)) & 15; return q; }; const start = open.map((m) => turn(m, int(r, 0, 3))); if (start.every((m, i) => m === open[i])) start[0] = turn(start[0], 1); return { n, open, start }; },
        check(d) { const step = [1, d.n, -1, -d.n], seen = new Set([0]), q = [0]; for (let k = 0; k < q.length; k++) for (let i = 0; i < 4; i++) if (d.open[q[k]] >> i & 1) { const e = q[k] + step[i]; if (!(d.open[e] >> ((i + 2) % 4) & 1)) return 'open end'; if (!seen.has(e)) { seen.add(e); q.push(e); } } const same = d.start.every((m, i) => { let t = d.open[i]; for (let k = 0; k < 4; k++) { if (t === m) return true; t = ((t << 1) | (t >> 3)) & 15; } return false; }); return seen.size === d.n * d.n && same || 'cannot be solved'; },
        mount(box, d, api) { api.text('Tap the pipes to turn them. The water must reach every pipe!'); const g = board(box, 'cl-grid cl-pipes'); g.style.setProperty('--cols', d.n); g.style.setProperty('--rows', d.n); const now = [...d.start], turns = now.map(() => 0), step = [1, d.n, -1, -d.n]; const wet = () => { const seen = new Set([0]), q = [0]; let leak = false; for (let k = 0; k < q.length; k++) for (let i = 0; i < 4; i++) if (now[q[k]] >> i & 1) { const c = q[k], x = c % d.n, e = c + step[i], ok = !(i === 0 && x === d.n - 1) && !(i === 2 && x === 0) && e >= 0 && e < d.n * d.n && now[e] >> ((i + 2) % 4) & 1; if (!ok) leak = true; else if (!seen.has(e)) { seen.add(e); q.push(e); } } l.forEach((b, i) => b.classList.toggle('cl-wet', seen.has(i))); return seen.size === d.n * d.n && !leak; };
            const pipe = (m, src) => { const c = h('canvas'); c.width = c.height = 80; const x = c.getContext('2d'); if (!x) return c; for (const [w, col] of [[30, '#334155'], [20, 'currentColor']]) { x.strokeStyle = col === 'currentColor' ? '#94a3b8' : col; x.lineWidth = w; x.lineCap = 'butt'; x.beginPath(); DIRS.forEach(([a, b], i) => { if (m >> i & 1) { x.moveTo(40, 40); x.lineTo(40 + a * 42, 40 + b * 42); } }); x.stroke(); x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(40, 40, w * 0.62, 0, 7); x.fill(); } if (src) { x.fillStyle = '#0ea5e9'; x.beginPath(); x.arc(40, 40, 22, 0, 7); x.fill(); } return c; };
            const l = d.start.map((m, i) => { const b = btn('cl-cell', `Pipe ${i + 1}`, () => { if (api.over()) return; now[i] = ((now[i] << 1) | (now[i] >> 3)) & 15; turns[i]++; b.firstChild.style.transform = `rotate(${turns[i] * 90}deg)`; if (wet()) api.win('The water flows everywhere!'); }); b.append(pipe(m, i === 0)); g.append(b); return b; }); wet(); const right = (i) => { let k = 0; while (now[i] !== d.open[i] && k++ < 4) l[i].click(); }; api.hint(() => { const i = now.findIndex((m, k) => m !== d.open[k]); if (i >= 0) { right(i); l[i].classList.add('cl-glow'); } }); api.test = { solve: () => { for (let i = 0; i < now.length; i++) right(i); } }; }
    };
    // ---------- Lights out ----------
    PLAY.lights = {
        make(r, level, th) { const n = level < 4 ? 3 : level < 8 ? 4 : 5, on = new Array(n * n).fill(false), press = (i) => { for (const [a, b] of [[0, 0], ...DIRS]) { const x = i % n + a, y = floor(i / n) + b; if (x >= 0 && y >= 0 && x < n && y < n) on[y * n + x] = !on[y * n + x]; } }, way = some(r, range(n * n), min(n * n, 2 + level)); way.forEach(press); if (!on.some(Boolean)) { press(way[0]); way.shift(); } return { n, on, way, s: pick(r, ['star', 'sun', 'lightbulb', 'moon', 'flower']) }; },
        check(d) { const on = [...d.on]; for (const i of d.way) for (const [a, b] of [[0, 0], ...DIRS]) { const x = i % d.n + a, y = floor(i / d.n) + b; if (x >= 0 && y >= 0 && x < d.n && y < d.n) on[y * d.n + x] = !on[y * d.n + x]; } return on.every((v) => !v) && d.on.some(Boolean) || 'cannot be solved'; },
        mount(box, d, api) { api.text('Switch all the lights off! One tap also changes the neighbours.'); const g = board(box, 'cl-grid cl-lights'); g.style.setProperty('--cols', d.n); g.style.setProperty('--rows', d.n); const on = [...d.on]; let way = new Set(d.way); const show = () => l.forEach((b, i) => { b.classList.toggle('cl-on', on[i]); b.setAttribute('aria-pressed', String(on[i])); }), l = on.map((_, i) => { const b = btn('cl-cell', `Light ${i + 1}`, () => { if (api.over()) return; if (way.has(i)) way.delete(i); else way.add(i); b.classList.remove('cl-glow'); for (const [a, c] of [[0, 0], ...DIRS]) { const x = i % d.n + a, y = floor(i / d.n) + c; if (x >= 0 && y >= 0 && x < d.n && y < d.n) on[y * d.n + x] = !on[y * d.n + x]; } show(); if (on.every((v) => !v)) api.win('Good night! All the lights are off.'); }); b.append(stick(d.s, 72)); g.append(b); return b; }); show(); api.hint(() => { const i = [...way][0]; if (i !== undefined) l[i].classList.add('cl-glow'); }); api.test = { solve: () => { for (const i of [...way]) l[i].click(); } }; }
    };
    // ---------- Pictures for the puzzles: two friends in their place ----------
    const isKind = (k) => { const K = Art()._in.names(); return Boolean(K.KINDS[k]) && !K.SHAPES[k]; }, POSE = words('cheer wave jump dance sit hips point walk run hug laugh show think up'), GOOD = words('happy laugh grin wow love cool wink silly proud');
    const sceneOf = (r, th, o = {}) => { const live = th.st.filter(isKind), who = some(r, live.length > 1 ? live : words('cat dog frog pig bear owl fox mouse'), o.n || 2), at = who.length === 1 ? ['c'] : who.length === 2 ? ['l', 'r'] : ['l', 'c', 'r'], thing = pick(r, th.st.filter((s) => !isKind(s))); return { set: th.set, seed: floor(r() * 1e6), air: 0.04, who: who.map((kind, i) => { const pose = pick(r, POSE); return { id: 'p' + i, kind, pose: pose === 'laugh' ? 'giggle' : pose, face: pick(r, GOOD), at: at[i] }; }), things: thing && who.length < 3 ? [{ name: thing, at: 'c', size: 1.1 }] : [], fx: r() < 0.3 ? [{ name: pick(r, ['stars', 'hearts', 'confetti', 'notes', 'sparkle']), on: 'p0' }] : [] }; };
    const photo = (scene, w, hh) => { const c = h('canvas'); c.width = w; c.height = hh; const s = Art().show(c, scene); if (s.end) s.end(); return c; };
    // ---------- Colour by numbers: the thing appears ----------
    function pixels(name, n, k) { // the sticker in big squares with few colours: { cells: 0 = empty, 1.. = colour, col: [[r, g, b]] }
        const c = Art().sticker(name, 96), x = c.getContext && c.getContext('2d'), img = x && x.getImageData ? x.getImageData(0, 0, 96, 96).data : null, cells = new Array(n * n).fill(0), list = []; if (!img) return { cells, col: [] };
        for (let y = 0; y < n; y++) for (let u = 0; u < n; u++) { let a = 0, R = 0, G = 0, B = 0, m = 0; for (let j = floor(y * 96 / n); j < floor((y + 1) * 96 / n); j++) for (let i = floor(u * 96 / n); i < floor((u + 1) * 96 / n); i++) { const p = (j * 96 + i) * 4, v = img[p + 3] / 255; m++; a += v; R += img[p] * v; G += img[p + 1] * v; B += img[p + 2] * v; } if (a / m > 0.42) list.push({ i: y * n + u, c: [R / a, G / a, B / a] }); }
        if (!list.length) return { cells, col: [] }; const far = (a, b) => (a[0] - b[0]) ** 2 * 0.8 + (a[1] - b[1]) ** 2 * 1.2 + (a[2] - b[2]) ** 2 * 0.7, col = [list[floor(list.length / 2)].c]; while (col.length < k) { let best = null, low = -1; for (const q of list) { const d = min(...col.map((c1) => far(q.c, c1))); if (d > low) { low = d; best = q.c; } } if (low < 700) break; col.push(best); }
        for (let g = 0; g < 6; g++) { const sum = col.map(() => [0, 0, 0, 0]); for (const q of list) { let w = 0; col.forEach((c1, i) => { if (far(q.c, c1) < far(q.c, col[w])) w = i; }); q.k = w; for (let i = 0; i < 3; i++) sum[w][i] += q.c[i]; sum[w][3]++; } sum.forEach((s, i) => { if (s[3]) col[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }); }
        const used = [...new Set(list.map((q) => q.k))].sort((a, b) => col[b][0] + col[b][1] + col[b][2] - col[a][0] - col[a][1] - col[a][2]); for (const q of list) cells[q.i] = used.indexOf(q.k) + 1; return { cells, col: used.map((k1) => col[k1]) };
    }
    PLAY.pixel = {
        make(r, level, th) { return { name: pick(r, th.st), n: 12 + 2 * floor(level / 2), k: 4 + floor(level / 3) }; }, check(d) { return d.n >= 12 && Boolean(d.name); },
        mount(box, d, api) {
            api.text('Colour by numbers: choose a colour, then tap the squares with its number!'); const { cells, col } = pixels(d.name, d.n, d.k), S = 640, q = S / d.n, { c, x, at } = pad(box, S, S), done = new Set(), css = (v) => `rgb(${v.map((t) => round(t)).join()})`; let hand = 0, open = true;
            const draw = () => { x.fillStyle = '#fffdf5'; x.fillRect(0, 0, S, S); x.font = `700 ${round(q * 0.5)}px 'Outfit', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; cells.forEach((v, i) => { if (!v) return; const a = (i % d.n) * q, b = floor(i / d.n) * q; if (done.has(i)) { x.fillStyle = css(col[v - 1]); x.fillRect(a, b, q + 0.6, q + 0.6); } else { x.fillStyle = v === hand + 1 ? '#fde68a' : '#f5f5f4'; x.fillRect(a, b, q, q); x.strokeStyle = '#a8a29e'; x.lineWidth = 1; x.strokeRect(a, b, q, q); x.fillStyle = '#292524'; x.fillText(v, a + q / 2, b + q * 0.54); } }); };
            const fill = (i) => { if (!open || api.over() || !cells[i] || done.has(i)) return; if (cells[i] !== hand + 1) { api.wrong(`This square needs number ${cells[i]}.`); return; } const l = [i]; done.add(i); for (let k = 0; k < l.length; k++) { const e = l[k], u = e % d.n; for (const w of [u < d.n - 1 ? e + 1 : -1, u ? e - 1 : -1, e + d.n, e - d.n]) if (w >= 0 && w < cells.length && cells[w] === hand + 1 && !done.has(w)) { done.add(w); l.push(w); } } draw(); const left = cells.filter((v, j) => v === hand + 1 && !done.has(j)).length; if (!left) { tools[hand].classList.add('cl-good'); api.ping(); const next = col.findIndex((_, j) => cells.some((v, m) => v === j + 1 && !done.has(m))); if (next < 0) { open = false; x.fillStyle = '#fffdf5'; x.fillRect(0, 0, S, S); x.drawImage(Art().sticker(d.name, 256), 0, 0, S, S); api.win(`It is ${an(call(d.name))}!`); } else choose(next); } };
            const choose = (k) => { hand = k; tools.forEach((b, j) => b.classList.toggle('cl-glow', j === k)); draw(); }, row = h('div', 'cl-row cl-play'), tools = col.map((v, k) => { const b = btn('cl-opt cl-small cl-paint', `Colour ${k + 1}`, () => choose(k)); b.style.background = css(v); b.style.color = v[0] + v[1] + v[2] > 420 ? '#111' : '#fff'; b.textContent = k + 1; row.append(b); return b; }); box.append(row); const hit = (e) => { const [a, b] = at(e); fill(max(0, min(d.n - 1, floor(b / q))) * d.n + max(0, min(d.n - 1, floor(a / q)))); }; let hold = false; c.addEventListener('pointerdown', (e) => { hold = true; hit(e); }); c.addEventListener('pointermove', (e) => { if (!hold) return; const [a, b] = at(e), i = max(0, min(d.n - 1, floor(b / q))) * d.n + max(0, min(d.n - 1, floor(a / q))); if (cells[i] === hand + 1) fill(i); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(t, () => { hold = false; });
            if (col.length) choose(0); else api.win(); api.hint(() => { const i = cells.findIndex((v, j) => v === hand + 1 && !done.has(j)); if (i >= 0) fill(i); }); api.test = { solve: () => { for (let g = 0; g < 400 && open && cells.some((v, i) => v && !done.has(i)); g++) fill(cells.findIndex((v, j) => v === hand + 1 && !done.has(j))); }, cells, col };
        }
    };
    // ---------- From dot to dot ----------
    function outline(name, n) { // the edge of the sticker as n points (corners first), 0..1
        const N = 128, c = Art().sticker(name, N), x = c.getContext && c.getContext('2d'), img = x && x.getImageData ? x.getImageData(0, 0, N, N).data : null; let P = []; if (img) {
            const on = (u, v) => u >= 0 && v >= 0 && u < N && v < N && img[(v * N + u) * 4 + 3] > 110, seen = new Uint8Array(N * N); let best = null; for (let i = 0; i < N * N; i++) { if (seen[i] || !on(i % N, floor(i / N))) continue; const l = [i]; seen[i] = 1; for (let k = 0; k < l.length; k++) { const u = l[k] % N, v = floor(l[k] / N); for (const [a, b] of DIRS) if (on(u + a, v + b) && !seen[(v + b) * N + u + a]) { seen[(v + b) * N + u + a] = 1; l.push((v + b) * N + u + a); } } if (!best || l.length > best.length) best = l; }
            if (best && best.length > 200) { const has = new Set(best), is = (u, v) => u >= 0 && v >= 0 && u < N && v < N && has.has(v * N + u), s = best.reduce((a, b) => min(a, b)), start = [s % N, floor(s / N)], R = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; let [u, v] = start, dir = 6; for (let g = 0; g < 4000; g++) { let k = 0; for (; k < 8; k++) { const e = (dir + 5 + k) % 8; if (is(u + R[e][0], v + R[e][1])) { u += R[e][0]; v += R[e][1]; dir = e; break; } } P.push([u / N, v / N]); if (k === 8 || (u === start[0] && v === start[1])) break; } }
        } if (P.length < 30) P = range(90).map((i) => [0.5 + cos(i / 90 * 2 * PI) * 0.4 * (i % 18 < 9 ? 1 : 0.7), 0.5 + sin(i / 90 * 2 * PI) * 0.4 * (i % 18 < 9 ? 1 : 0.7)]);
        const thin = (l, e) => { if (l.length < 3) return l; const [a, b] = [l[0], l[l.length - 1]], len = hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let k = 0, d = 0; l.forEach((p, i) => { const q = len < 1e-6 ? hypot(p[0] - a[0], p[1] - a[1]) : abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len; if (q > d) { d = q; k = i; } }); return d <= e ? [a, b] : [...thin(l.slice(0, k + 1), e).slice(0, -1), ...thin(l.slice(k), e)]; }, half = floor(P.length / 2); let out = P, lo = 0.001, hi = 0.2;
        for (let g = 0; g < 14; g++) { const e = (lo + hi) / 2, t = [...thin(P.slice(0, half + 1), e).slice(0, -1), ...thin(P.slice(half), e).slice(0, -1)]; if (t.length > n) lo = e; else { hi = e; out = t; } } if (out.length < 5) out = range(12).map((i) => P[floor(i * P.length / 12)]); const near = []; for (const p of out) if (near.every((q) => hypot(p[0] - q[0], p[1] - q[1]) > 0.035)) near.push(p); return near;
    }
    PLAY.dots = {
        make(r, level) { return { name: pick(r, OUTLINES), n: 11 + level * 3 }; }, check(d) { return d.n > 9 && Boolean(d.name); },
        mount(box, d, api) { api.text('Tap the dots in the right order: 1, 2, 3 ... What is it?'); const S = 640, P = outline(d.name, d.n), m = 46, { c, x, at } = pad(box, S, S), pos = P.map(([a, b]) => [m + a * (S - 2 * m), m + b * (S - 2 * m)]); let k = 0; const draw = (end) => { x.fillStyle = '#fffdf5'; x.fillRect(0, 0, S, S); if (end) x.drawImage(Art().sticker(d.name, 256), m, m, S - 2 * m, S - 2 * m); x.strokeStyle = api.theme.colours[0]; x.lineWidth = end ? 5 : 7; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); pos.slice(0, k).forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); if (end) x.closePath(); x.stroke(); if (end) return; x.font = "800 22px 'Outfit', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; pos.forEach(([a, b], i) => { x.fillStyle = i < k ? api.theme.colours[0] : i === k ? '#ea580c' : '#1c1917'; x.beginPath(); x.arc(a, b, i === k ? 10 : 7, 0, 7); x.fill(); const q = hypot(a - S / 2, b - S / 2) || 1, u = a + (a - S / 2) / q * 23, v = b + (b - S / 2) / q * 23; x.fillText(i + 1, max(16, min(S - 16, u)), max(14, min(S - 14, v))); }); }; draw();
            const tap = (a, b) => { if (api.over()) return; let w = -1, low = 60; pos.forEach((p, i) => { const q = hypot(p[0] - a, p[1] - b) + (i === k ? -16 : 0); if (i >= k && q < low) { low = q; w = i; } }); if (w < 0) return; if (w !== k) { api.wrong(`Look for number ${k + 1}.`); return; } k++; if (k === pos.length) { draw(true); api.win(`It is ${an(call(d.name))}!`); } else draw(); }; let hold = false; c.addEventListener('pointerdown', (e) => { hold = true; tap(...at(e)); }); c.addEventListener('pointermove', (e) => { if (!hold || api.over()) return; const [a, b] = at(e), p = pos[k]; if (p && hypot(p[0] - a, p[1] - b) < 24) tap(a, b); }); for (const t of ['pointerup', 'pointercancel']) c.addEventListener(t, () => { hold = false; }); api.hint(() => { if (pos[k]) tap(...pos[k]); }); api.test = { solve: () => { while (!api.over() && k < pos.length) tap(...pos[k]); }, pos }; }
    };
    // ---------- Sliding pictures and mixed-up pictures ----------
    const solvable = (o, n) => { let inv = 0; const l = o.filter((v) => v !== n * n - 1); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (l[i] > l[j]) inv++; const gap = floor(o.indexOf(n * n - 1) / n); return n % 2 ? inv % 2 === 0 : (inv + gap) % 2 === 1; };
    const tiles = (pic, cols, rows) => range(cols * rows).map((i) => { const c = h('canvas'), w = pic.width / cols, q = pic.height / rows; c.width = round(w); c.height = round(q); const x = c.getContext('2d'); if (x) x.drawImage(pic, (i % cols) * w, floor(i / cols) * q, w, q, 0, 0, c.width, c.height); return c; });
    PLAY.slide = {
        make(r, level, th) { const n = level < 6 ? 3 : 4, o = range(n * n); let gap = n * n - 1, last = -1; for (let k = 0; k < 12 + level * 9 || o.every((v, i) => v === i); k++) { const go = [gap % n ? gap - 1 : -1, gap % n < n - 1 ? gap + 1 : -1, gap - n, gap + n].filter((e) => e >= 0 && e < n * n && e !== last), e = pick(r, go); [o[gap], o[e]] = [o[e], o[gap]]; last = gap; gap = e; } return { n, order: o, scene: sceneOf(r, th) }; }, check(d) { return solvable(d.order, d.n) && !d.order.every((v, i) => v === i) || 'cannot be solved'; },
        mount(box, d, api) { api.text('Move the pieces into the empty space, until the picture is right!'); const n = d.n, pic = photo(d.scene, 480, 480), T1 = tiles(pic, n, n), g = board(box, 'cl-grid cl-slide'); g.style.setProperty('--cols', n); g.style.setProperty('--rows', n); const o = [...d.order]; let moves = 0; const show = () => { g.replaceChildren(...o.map((v, i) => { if (v === n * n - 1 && !api.over()) return h('i', 'cl-cell cl-hole'); const b = btn('cl-cell', `Piece ${v + 1}`, () => tap(i)); b.append(T1[v]); const k = h('small', '', String(v + 1)); b.append(k); return b; })); }, tap = (i) => { if (api.over()) return; const e = o.indexOf(n * n - 1), same = floor(i / n) === floor(e / n), col = i % n === e % n; if (i === e || (!same && !col)) { api.wrong('Tap a piece in the row or column of the empty space.'); return; } const step = same ? (i > e ? 1 : -1) : (i > e ? n : -n); for (let k = e; k !== i; k += step) [o[k], o[k + step]] = [o[k + step], o[k]]; moves++; if (o.every((v, k) => v === k)) { api.win(`Done in ${moves} moves!`); } show(); }; show(); const small = copy(pic, 'cl-model'); box.append(small); api.hint(() => small.classList.toggle('cl-large')); api.test = { solve: () => { for (let i = 0; i < o.length; i++) o[i] = i; [o[n * n - 1], o[n * n - 2]] = [o[n * n - 2], o[n * n - 1]]; tap(n * n - 1); }, o, tap }; }
    };
    PLAY.mixed = {
        make(r, level, th) { const how = r() < 0.55 ? 'swap' : 'turn', cols = how === 'turn' ? 3 + floor(level / 4) : 3 + floor(level / 3), rows = how === 'turn' ? cols : 2 + floor(level / 3), n = cols * rows; let order = range(n), turn = range(n).map(() => 0); if (how === 'swap') while (order.filter((v, i) => v === i).length > n / 4) order = shuffle(r, order); else while (turn.filter((t) => !t).length > n / 4) turn = turn.map(() => int(r, 0, 3)); return { how, cols, rows, order, turn, scene: sceneOf(r, th, { n: int(r, 2, 3) }) }; }, check(d) { return new Set(d.order).size === d.cols * d.rows && (d.how === 'swap' ? d.order.some((v, i) => v !== i) : d.turn.some(Boolean)) || 'nothing to do'; },
        mount(box, d, api) { const turnIt = d.how === 'turn', W = turnIt ? 480 : d.cols * 150, H = turnIt ? 480 : d.rows * 150; api.text(turnIt ? 'Tap the pieces to turn them, until the picture is right!' : 'Tap two pieces to swap them, until the picture is right!'); const T1 = tiles(photo(d.scene, W, H), d.cols, d.rows), g = board(box, 'cl-grid cl-slide'); g.style.setProperty('--cols', d.cols); g.style.setProperty('--rows', d.rows); const o = [...d.order], t = [...d.turn]; let first = -1; const ok = () => o.every((v, i) => v === i) && t.every((v) => v % 4 === 0), l = o.map((v, i) => { const b = btn('cl-cell', `Piece ${i + 1}`, () => { if (api.over()) return; if (turnIt) { t[i]++; b.firstChild.style.transform = `rotate(${t[i] * 90}deg)`; if (ok()) api.win('The picture is right again!'); return; } if (first < 0) { first = i; b.classList.add('cl-glow'); return; } l[first].classList.remove('cl-glow'); if (first !== i) { [o[first], o[i]] = [o[i], o[first]]; put(first); put(i); if (ok()) api.win('The picture is right again!'); } first = -1; }); g.append(b); return b; }), put = (i) => { const c = T1[o[i]]; c.style.transform = `rotate(${t[i] * 90}deg)`; l[i].replaceChildren(c); }; o.forEach((_, i) => { const c = T1[o[i]]; c.style.transform = `rotate(${t[i] * 90}deg)`; l[i].append(c); }); const fix = () => { if (turnIt) { const i = t.findIndex((v) => v % 4); while (i >= 0 && t[i] % 4) l[i].click(); return i; } const i = o.findIndex((v, k) => v !== k); if (i < 0) return i; if (first >= 0) l[first].click(); const j = o.indexOf(i); l[i].click(); l[j].click(); return i; }; api.hint(fix); api.test = { solve: () => { for (let k = 0; k < 99 && !ok(); k++) fix(); } }; }
    };
    // ---------- The shelves with puzzles ----------
    const big = (s) => s.replace(/(^|[\s-])([a-z])/g, (_, a, c) => a + c.toUpperCase()), themeOf = (id) => THEMES.find((t) => t.id === id);
    // the cover of a puzzle book: two friends of the theme and one of its things
    const coverOf = (th, seed, extra) => { const r = rng(hash(`${th.id}/${seed}`)), s = sceneOf(r, th, { n: 2 }); return { ...s, shot: 'mid', air: 0.05, ...extra }; };
    // a book of puzzles: 100 pages to solve, from easy to hard. kinds = one kind or many
    const puzzlePages = (id, th, kindOf, tale) => [{ t: 'cover' }, ...range(100).map((no) => ({ t: 'play', no, level: min(9, floor(no / 10)), kind: kindOf(no), theme: th, tale: tale ? tale(no) : undefined })), { t: 'end' }];
    const KINDS1 = [
        ['maze', '🌀', 'Maze Books', 'Find the way through 100 mazes. The walls get longer and longer.', ['#0f766e', '#fde047'], ['The {N} Maze Book', 'Lost With a {x}', 'Which Way, Little {x}?', 'A {x} in the Maze', '100 Ways to the {y}']],
        ['find', '🔍', 'Search and Find', 'A crowded picture on every page. Can you see it?', ['#b45309', '#a7f3d0'], ['Where Is the {x}?', 'The Big {N} Search', 'Has Anybody Seen My {x}?', 'Find It, If You Can: {N}', 'One {x} Too Few']],
        ['count', '🔢', 'Counting Books', 'How many are there? Do not count anything twice!', ['#1d4ed8', '#fca5a5'], ['How Many {xs}?', 'Count the {xs}!', 'One {x}, Two {xs}, Many {xs}', 'The {N} Counting Book', 'Too Many {xs}!']],
        ['odd', '🤨', 'The Odd One Out', 'One of them does not belong here. Which one?', ['#7c2d12', '#93c5fd'], ['What Is That {x} Doing Here?', 'The Odd {x}', 'Not You, {x}!', 'One of These {xs} Is Strange', 'The {N} Odd One Out']],
        ['next', '➡️', 'What Comes Next?', 'Every row has a secret rule. Find it!', ['#6d28d9', '#bef264'], ['After the {x} Comes ...', 'The {N} Pattern Book', '{x}, {y}, {x} and Then?', 'What Comes After the {x}?', 'The Secret Rule of the {xs}']],
        ['shadow', '🌑', 'Shadow Books', 'Somebody has painted everything black. Who is who?', ['#1f2937', '#fcd34d'], ['Whose Shadow Is That, {x}?', 'The {N} Shadow Book', 'The {x} in the Dark', 'Black as a {x} at Night', 'Is This Shadow a {x}?']],
        ['memory', '🃏', 'Find the Pairs', 'Turn the cards and remember them.', ['#9d174d', '#a5f3fc'], ['Two {xs} Are Better Than One', 'The {N} Memory Book', 'Where Was the Other {x}?', 'A Pair of {xs}', 'Remember the {x}!']],
        ['spot', '👀', 'Spot the Difference', 'Two pictures, nearly the same. Nearly!', ['#166534', '#f9a8d4'], ['The {x} That Was Not There', 'The Same, but Not: {N}', 'Somebody Moved the {x}', '{N} Twins With Mistakes', 'Look Twice at the {x}!']],
        ['sums', '➕', 'Picture Math', 'A donut plus a donut is ten. How much is one?', ['#be123c', '#fde68a'], ['{x} Plus {x} Is ...', 'The {N} Number Book', 'How Much Is a {x}?', 'The {x} Costs Three {ys}', 'Math With {xs}']],
        ['code', '🕵️', 'Secret Codes', 'Read what nobody should be able to read.', ['#334155', '#86efac'], ['The Secret of the {x}', 'The {N} Code Book', 'Top Secret: {x}!', 'The {x} Writes a Letter', 'Read This and Eat the {x}']],
        ['words', '🔤', 'Word Search', 'The words hide between the letters.', ['#0369a1', '#fdba74'], ['The Word {x} Is Hiding', 'The {N} Word Search', 'Letters, Letters and a {x}', 'Find the {x} Between the Letters', '{N} Words in Hiding']],
        ['who', '🔎', 'Who Did It?', 'Read the clues, look at everybody, and say who it was.', ['#44403c', '#fca5a5'], ['The Case of the {x}', 'Who Tickled the {x}?', 'The {N} Detective Book', 'A {x} as a Witness', 'The Clue Was a {x}']],
        ['sudoku', '🔲', 'Picture Sudoku', 'Every picture exactly once in every row, column and box.', ['#4338ca', '#fef08a'], ['The {N} Sudoku Book', 'One {x} in Every Row', 'Sudoku With a {x}', 'No Two {xs} Together', 'The {x} Belongs in the Corner']],
        ['mirror', '🪞', 'Mirror Pictures', 'Paint the other half so that both sides are the same.', ['#0e7490', '#fbcfe8'], ['The {N} Mirror Book', 'Half a {x}', 'The {x} Looks in the Mirror', 'Left and Right With {xs}', 'Where Is the Other Half of the {x}?']],
        ['pipes', '🚿', 'Water Pipes', 'Turn the pipes until the water flows everywhere.', ['#0c4a6e', '#67e8f9'], ['Water for the {x}!', 'The {N} Pipe Book', 'The {x} Needs a Shower', 'Drip, Drop, {x}', 'Who Turned Off the {x}?']],
        ['lights', '💡', 'Lights Out', 'One tap changes five lights. Make it dark!', ['#312e81', '#fde047'], ['Good Night, {x}!', 'The {N} Lights Book', 'Lights Out for the {x}', 'The {x} Cannot Sleep', 'Who Left the {x} On?']],
        ['pixel', '🎨', 'Colour by Numbers', 'Colour the squares and see what appears.', ['#c026d3', '#fef9c3'], ['The {N} Colour Book', 'Paint Me a {x}', 'A {x} Made of Squares', 'Colours for the {x}', 'The {x} by Numbers']],
        ['dots', '✏️', 'From Dot to Dot', 'One, two, three ... and there it is!', ['#15803d', '#fef3c7'], ['The {N} Dot Book', '99 Dots and a {x}', 'From Dot to {x}', 'It Could Be a {x}', 'Dots, Lines and a {x}']],
        ['slide', '🧩', 'Sliding Pictures', 'Push the pieces until the picture is right.', ['#a21caf', '#bbf7d0'], ['The {N} Slide Puzzle Book', 'Push the {x}!', 'The {x} Has Come Apart', 'One Hole and a {x}', 'Move Over, {x}!']],
        ['mixed', '🔀', 'Mixed-Up Pictures', 'Somebody has cut the pictures. Put them together again!', ['#9a3412', '#bae6fd'], ['The {N} Jigsaw Book', 'A {x} in Pieces', 'Where Does This {x} Go?', 'The {x} Upside Down', 'Who Cut the {x}?']]
    ];
    // which theme and which words a book of a shelf gets: every book another theme
    const nameBook = (tpl, th, r) => { const l = shuffle(r, th.st), a = l[0], b = l[1]; return big(tpl.replace(/\{N\}/g, th.name).replace(/\{(xs|ys|x|y)\}/g, (_, k) => (k[1] ? many(k[0] === 'x' ? a : b) : call(k[0] === 'x' ? a : b)))).replace(/\b(The|A|An|And|Of|In|To|With|For|At|As|On)\b/g, (w, _, at, all) => (at && !/^[?!.]|^$/.test(all.slice(at + w.length)) && !/[:.!?] $/.test(all.slice(0, at)) ? w.toLowerCase() : w)).replace(/\b([Aa]) (?=[AEIO]|U(?!ni)|Hour)/g, '$1n '); };
    // the titles of a shelf, all different: a title that is there already is drawn again
    const uniq = (id, count, f) => { let l = null; return (i) => { if (!l) { l = []; const seen = new Set(); for (let k = 0; k < count; k++) { let t = '', g = 0; do t = f(k, rng(hash(`${id}#${k}#${g}`))); while (seen.has(t.toLowerCase()) && ++g < 99); seen.add(t.toLowerCase()); l.push(t); } } return l[i]; }; };
    KINDS1.forEach(([kind, icon, name, about, colours, titles], k) => { const th0 = (i) => THEMES[(i * 7 + k * 11) % THEMES.length], names = uniq(kind, THEMES.length, (i, r) => nameBook(titles[i % titles.length], th0(i), r)); shelf({ id: `p-${kind}`, type: 'puzzle', icon, name, about, colours, count: THEMES.length, keys: 'puzzle puzzles brain', make(i) { const th = th0(i); return { title: names(i), sub: `100 ${name.toLowerCase().replace(/ books?$/, '')} pages: ${th.name}`, cover: coverOf(th, kind), theme: th, count: 100, pages: () => puzzlePages(this.id, th, () => kind) }; } }); });
    // 20 books with all kinds of puzzles in one theme
    const ALLKINDS = KINDS1.map((k) => k[0]), deal = (seed) => { const r = rng(hash(seed)), out = []; while (out.length < 100) { const l = shuffle(r, ALLKINDS); if (out.length && l[0] === out[out.length - 1]) l.push(l.shift()); out.push(...l); } return out.slice(0, 100); };
    shelf({ id: 'p-big', type: 'puzzle', icon: '🎒', name: 'Big Mixed Puzzle Books', about: 'Twenty different kinds of puzzles in one book. Never the same on the next page.', colours: ['#b91c1c', '#fde047'], count: 30, keys: 'puzzle puzzles brain mixed', make(i) { const th = THEMES[i], k = deal(`big${i}`); return { title: `The Big ${th.name} Puzzle Book`, sub: `100 puzzles of 20 kinds: ${th.name}`, cover: coverOf(th, 'big', { shot: 'wide' }), theme: th, count: 100, pages: () => puzzlePages(this.id, th, (no) => k[no]) }; } });
    // escape books: 100 doors, and behind every door a room with a funny inhabitant
    const HOUSES = [['castle', 'the Crooked Castle', 'castlehall'], ['space', 'the Lost Space Station', 'spaceship'], ['pirate', 'the Pirate Ship', 'shipdeck'], ['night', 'the Haunted Hotel', 'hauntedhouse'], ['jungle', 'the Jungle Temple', 'jungle'], ['candy', 'the Candy Factory', 'candyland'], ['ocean', 'the Sunken City', 'underwater'], ['school', 'the School at Night', 'classroom'], ['robot', 'the Robot Factory', 'factory'], ['desert', 'the Pyramid', 'pyramids'], ['winter', 'the Ice Palace', 'icecave'], ['circus', 'the Upside-Down Circus', 'circus'], ['toy', 'the Giant Toy Box', 'toyroom'], ['kitchen', 'the Giant\'s Kitchen', 'kitchen'], ['treasure', 'the Dragon Cave', 'crystalcave'], ['magic', 'the Wizard\'s Tower', 'castlehall'], ['farm', 'the Endless Barn', 'farm'], ['city', 'the Museum of Doors', 'museum'], ['garden', 'the Giant Garden', 'garden'], ['cube', 'the Cube Maze', 'cubeworld']];
    const ROOMS = 'a room full of left socks/a room where it rains upwards/a library with only one book in it/a kitchen that smells of toast/a room with a very long table and one tiny chair/a hallway full of clocks, and all of them are wrong/a bathroom with a crocodile in the tub/a room full of balloons/a basement with a hundred jam jars/a room with a sleeping dragon in it (shhh!)/a room where everything is upside down/a tiny room for a tiny king/a hall with a red carpet and muddy footprints on it/a room full of echo, echo, echo/a room with a piano that plays by itself/a room full of umbrellas/a greenhouse with singing carrots/a room with a trampoline as a floor/a closet with another closet in it/a room full of mirrors, and in one of them somebody waves/a cheese room, and a mouse with a crown/a room with a hole in the floor and a sign: do not look/a bedroom with nine beds, and somebody snores in every one/a room full of sand and one sandcastle/a workshop with a half-finished robot/a room that is painted blue, even the apple/a room full of letters to nobody/a movie theatre where a hen eats all the popcorn/a room with a bell that nobody should ring/a room with a very polite ghost/a room full of doors, and only one of them is real/a freezer with a penguin who feels cold/a room with a big red button and no explanation/a gym for snails/a room where everybody whispers/a room full of pillows/a room full of keys, and none of them fits/a waiting room with a skeleton who has waited too long/a laundry room, and a sock monster/a room with a giant spoon/a room full of shoes, and all of them dance/a hair salon for lions/a room with a swimming pool full of soup/a room in which it is always Tuesday/a post office for bats/a room with a very small elephant/a room full of paintings, and they all look at you/a shop that sells only holes/a room with a moon in a cage/a tea party for monsters/a room full of string/a room full of maps of other rooms/a museum of lost buttons/a room with a goat who eats the wallpaper/a room where the light giggles/a room with one single, proud potato/a garage with a flying carpet and no gas/a room full of bubbles/a room full of snow and a beach chair/a room that is only a cupboard, really'.split('/');
    const LOCKS = ['The door has no key. It has this puzzle.', 'The next door opens only for clever people.', 'On the door is a sign: solve me!', 'The door says: password, please. Or this puzzle.', 'The lock blinks and shows you this.', 'A voice says: first the puzzle, then the door!', 'The door is locked. Look, there is something on it!', 'The door handle giggles. What a puzzle!'];
    shelf({ id: 'p-escape', type: 'puzzle', icon: '🚪', name: 'Escape Books', about: 'A hundred doors, a hundred rooms, a hundred puzzles. Can you get out?', colours: ['#292524', '#f59e0b'], count: 20, keys: 'puzzle escape room doors', make(i) { const [id, name, set] = HOUSES[i], th = themeOf(id), r = rng(hash(`escape${i}`)), k = deal(`escape${i}`), rooms = shuffle(r, ROOMS).concat(shuffle(r, ROOMS)), locks = range(100).map(() => pick(r, LOCKS)); return { title: `Escape From ${big(name).replace(/^The/, 'the').replace(/\b(Of|At)\b/g, (w) => w.toLowerCase())}`, sub: '100 doors with 100 puzzles, and only one way out', cover: { ...coverOf(th, 'escape'), set, things: [{ name: 'door', at: 'c', size: 1.3 }] }, theme: th, count: 100, pages: () => puzzlePages(this.id, th, (no) => k[no], (no) => `Door ${no + 1}. Behind it is ${rooms[no]}. ${no === 99 ? 'You can see the sun already! This is the last door.' : locks[no]}`) }; } });
    // the golden book: at the very bottom of the library
    shelf({ id: 'golden', type: 'puzzle', secret: true, icon: '👑', name: 'The Golden Book', about: 'Only for true book friends.', colours: ['#b45309', '#fde047'], count: 1, keys: 'secret', make(i) { const th = themeOf('treasure'), k = deal('golden'); return { title: 'The Golden Book of the Hardest Puzzles', sub: '100 pages for real masters', cover: { set: 'cave', seed: 5, air: 0.05, who: [{ id: 'a', kind: 'dragon', pose: 'cheer', face: 'happy', at: 'l' }, { id: 'b', kind: 'owl', pose: 'hips', face: 'proud', hat: 'crown', at: 'r' }], things: [{ name: 'openchest', at: 'c', size: 1.3 }], fx: [{ name: 'sparkle', on: 'a' }] }, theme: th, count: 100, pages: () => puzzlePages(this.id, th, (no) => k[no]).map((p) => (p.t === 'play' ? { ...p, level: 9 } : p)) }; } });
    // ---------- Collections: 100 monsters, 100 robots ... The text always talks about what one sees in the picture ----------
    const lines = (s) => s.trim().split('\n').map((l) => l.trim()).filter(Boolean), slash = (s) => s.split('/').map((t) => t.trim()).filter(Boolean), table = (s) => Object.fromEntries(lines(s).map((l) => { const i = l.indexOf(':'); return [l.slice(0, i).trim(), slash(l.slice(i + 1))]; }));
    // what somebody does with the thing in the hand
    const HABIT = table(`
teapot: It pours tea into boots and calls it soup./It drinks its tea cold, with a spoonful of sand.
umbrella: It opens the umbrella indoors and waits for the rain./It is afraid of single drops. Real rain is no problem.
sock: It collects left socks. Now you know where they are./It wears this sock on its nose when it is cold.
broom: It sweeps the dust from one corner to the other, and back./It says the broom is its horse. The broom says nothing.
pizza: It eats only the crust of the pizza and gives the middle away./It uses the last slice of pizza as a bookmark.
book: It reads the last page first and is then sad for the whole book./It reads aloud, and it reads everything wrong.
balloon: It holds a balloon very tightly, because it once forgot to./It talks to its balloon. It is a good listener.
guitar: It plays the guitar at four o'clock in the morning. One string, one note./It knows one song, and the song has one word.
clock: It winds up its clock every hour and is still always late./It has a clock that runs backwards, so it gets younger.
lantern: It is afraid of the dark and carries its own light./It shines the light into every cupboard and says sorry.
key: It has a key but no door. It is still looking./It locks the door from the outside and then knocks.
spoon: It eats soup with this spoon. For a big pot it needs three days./It looks into the spoon and laughs at the face in it.
toothbrush: It brushes its only tooth for two hours./It brushes everybody's teeth. Also those of the statue.
phone: It calls itself, and the line is always busy./It holds the phone upside down and shouts.
bell: It rings the bell and hides. Everybody knows who it was./It rings the bell when it has a good idea. It is very quiet here.
flower: It smells the flower and sneezes so loudly that the windows shake./It gives the same flower to everybody and then takes it back.
cake: It has a birthday every day. That makes it 14,000 years old./It never shares its cake. Well, sometimes. Well, always.
bone: It buries bones and forgets where. So there are holes everywhere./It thinks the bone is a telephone, and somebody answered once.
map: It holds the map upside down and always finds the way home./It has drawn the map itself. There is only one house on it.
trumpet: It plays the trumpet when somebody sleeps. And when nobody sleeps./It has a frog in the trumpet. The frog likes it there.
drum: It drums until the neighbours drum back./It drums when it is hungry, and it is always hungry.
candle: It carries a candle through the rain and wonders every time./It makes a wish, blows out the candle, and lights it again.
camera: It takes photos of its own feet. It has 9,000 of them./It says "cheese" and then forgets to press the button.
scissors: It cuts out paper stars and hangs them on everything./It cuts everybody's hair. Nobody asked for it.
gift: It gives everybody a present: a box with a smaller box in it./It carries a gift and has forgotten for whom.
icecream: It lets its ice cream melt and says it is soup./It gives its ice cream a name, and then it cannot eat it.
carrot: It thinks a carrot is a microphone. The songs are orange, too./It paints its carrots green, so that nobody takes them.
banana: It peels the banana, throws the banana away and eats the peel./It keeps a banana behind its ear, for later.
pillow: It carries a pillow, because you never know./It has a pillow fight every evening and always loses.
soap: It holds the soap far away. One of them is afraid of the other./It built a car out of soap. It was fast, but only downhill.
duckling: It talks to its rubber duck about the weather./It asks the rubber duck before it decides anything.
teddy: It cannot sleep without its teddy. Please do not tell anybody./Its teddy has its own chair, its own plate and its own opinion.
hammer: It repairs everything. After that it is really broken./It hammers a nail into the soup, for the taste.
letter: It writes letters to itself and is very happy when they come./It licks the stamps, because they taste of strawberry.
cheese: It holds its nose, but the cheese is its best friend./It looks through the holes in the cheese and says it is a telescope.
cactus: It hugs its cactus every morning. Every morning it says ow./It waters the cactus with its tears. Then both feel better.
shovel: It digs a hole, looks into it, is satisfied, and closes it again./It is digging for the bottom. So far: no bottom.
magnifier: It looks at ants, and the ants look back./It searches for clues, although nothing has happened.
telescope: It looks through the wrong end and thinks we are all tiny./It looks at the moon and waves. It is still waiting.
crown: It found a crown and now wants to be called Your Majesty./It polishes the crown with butter. It slips a lot.
sword: It fights against curtains. The curtains are winning./It uses the sword only for butter and bread.
wand: It does magic. So far all it can make is a smell./It waved the wand once, and since then its left foot is a singer.
trophy: It won a trophy for coming last with a smile./It bought the trophy itself. Shhh!
brush: It paints everything blue. If something is blue, it paints it bluer./It painted a door on the wall and has been knocking since Monday.
egg: It sits on the egg from time to time and hums./It is waiting for the egg to say something.
bread: It feeds the ducks. Then it eats the bread itself./It uses bread as a pillow and wakes up hungry.
donut: It looks at the world through the hole of the donut./It eats around the hole and keeps the hole.
cookie: It leaves crumbs, so that it finds the way back./It counts the chocolate chips and never gets past three.
lollipop: It licks its lollipop once a day. It is saving it./It stirs its tea with a lollipop.
bucket: It carries a bucket with nothing in it and is very careful./It wears the bucket as a hat on Sundays.
rope: It has tied a knot in the rope so that it does not forget something. But what?/It pulls the rope. Somebody pulls back.
mirror: It says hello to the mirror and thinks it has a friend./It practises scary faces and then frightens itself.
feather: It tickles everybody and laughs the loudest itself./It writes poems with the feather. They all end with "burp."
apple: It wants to throw the apple to somebody, but nobody ever stands still./It polishes one apple a day and eats none.
suitcase: It is always ready to travel and never does./Its suitcase is full of snow. Please do not open it.
skateboard: It carries its skateboard, because the skateboard is tired./It is the fastest in town. Stopping comes later.
snowball: It keeps a snowball in its pocket for summer./It has been looking for somebody to play with since winter.
potion: It drinks the green juice and gets hiccups in three colours./It stirs, smells, stirs again, and faints a little.
mic: It announces everything that it does. "Now I am scratching my nose!"/It sings so high that only bats clap.
`);
    const HABITS = Object.keys(HABIT);
    // the mood: the face in the picture, how one walks through the world, a word for the name
    const MOOD = { happy: ['Cheerful', 'cheer jump wave2 dance'], laugh: ['Giggling', 'giggle cheer'], sad: ['Weepy', 'stand sit'], angry: ['Grumpy', 'stomp hips'], evil: ['Sneaky', 'tiptoe sneak'], sleep: ['Sleepy', 'sit stand'], wow: ['Surprised', 'stand jump'], shy: ['Shy', 'stand tiptoe'], proud: ['Proud', 'hips'], yum: ['Hungry', 'stand walk'], silly: ['Silly', 'dance flip jump'], hmm: ['Doubtful', 'think stand'], scared: ['Careful', 'scared tiptoe'], cool: ['Cool', 'hips walk'], bored: ['Bored', 'sit stand'], dizzy: ['Wobbly', 'dance stand'], love: ['Lovely', 'wave cheer'], strong: ['Strong', 'hips stomp'], smug: ['Clever', 'hips stand'], wink: ['Winking', 'wave point'] }, MOODS = Object.keys(MOOD);
    // somebody with a thing in the hand can only stand in a pose in which one sees it
    const HOLD = words('hold hold show point'), BIG1 = new Set(words('pillow umbrella suitcase guitar broom cactus drum skateboard')), holds = (r, item) => (BIG1.has(item) ? pick(r, ['stand', 'hold', 'walk', 'sit']) : pick(r, HOLD)), COLOURS = words('#e2574c #f28c28 #f2c230 #84cc16 #22a06b #14b8a6 #38bdf8 #4f6bed #8b5cf6 #d946ef #f472b6 #a3734a #64748b #c4b5a0 #be123c #0f766e'), colourName = { '#e2574c': 'red', '#f28c28': 'orange', '#f2c230': 'yellow', '#84cc16': 'light green', '#22a06b': 'green', '#14b8a6': 'turquoise', '#38bdf8': 'light blue', '#4f6bed': 'blue', '#8b5cf6': 'purple', '#d946ef': 'violet', '#f472b6': 'pink', '#a3734a': 'brown', '#64748b': 'grey', '#c4b5a0': 'sand-coloured', '#be123c': 'dark red', '#0f766e': 'sea green' };
    const HATS1 = words('cap crown pirate knight space wizard witch cowboy chef police fire party top beanie santa straw safari detective bow flower propeller viking headband turban sailor bucket leaf headlamp nurse');
    // draws without repeating until the list is empty
    const bag = (r, l) => { let q = []; return () => { if (!q.length) q = shuffle(r, l); return q.pop(); }; };
    // an album: 20 books with 100 pages. entry(r, k, i, tools) makes one page
    function album(o) {
        const theme = o.books.length; shelf({ id: o.id, type: 'show', icon: o.icon, name: o.name, about: o.about, colours: o.colours, count: theme, keys: o.keys || 'collection 100', make(i) {
            const list = () => { const r = rng(hash(`${o.id}#${i}`)), b = o.books[i], ctx = o.start(r, b, i), used = new Set(), out = []; for (let k = 0; k < 100; k++) { let p, g = 0; do p = o.entry(r, k, ctx, b); while (used.has(p.title) && ++g < 60); used.add(p.title); out.push({ t: 'card', no: k + 1, ...p }); } return out; };
            const b = o.books[i], first = o.cover ? o.cover(b, i) : null; return { title: b.title, sub: b.sub || o.sub, get cover() { return first || { ...list()[i % 20].scene, air: 0.05 }; }, pages: () => [{ t: 'cover' }, ...list(), { t: 'end' }] };
        } });
    }
    const books = (text) => lines(text).map((l) => { const [title, set, spots, more] = l.split('|').map((s) => s.trim()); return { title, sets: words(set), spots: slash(spots || ''), more: slash(more || '') }; });
    const scoreOf = (r, face, o) => Object.entries(o).map(([k, f]) => [k, max(1, min(10, round(f(face) + (r() - 0.5) * 5)))]), says = (id, text, shout) => [{ who: id, text, shout }];

    // ----- 100 monsters
    const MON1 = words('Grum Snor Blub Wob Zop Flum Krag Mup Glib Brum Quib Fizz Plop Gnar Mogg Tuff Wuzz Yib Drib Hob Schnu Bub Karr Lum Nog'), MON2 = words('ble fel ba bo zi ga lo mu do li ra gle'), MON3 = words('wock ton zilla snout paw nik bert ina puff tooth mop kins ster rump fuzz horn bella'), FEARS = slash('soap/butterflies/small children/the number seven/warm milk/its own feet/Mondays/a clean room/kittens/the word "please"/balloons that go pop/vegetables/its grandmother/hairdressers/loud yawning/the bathroom scales/dolls with big eyes/cold spoons/a kiss on the cheek/lullabies/the vacuum cleaner/its own shadow/tickling/good weather/open umbrellas/the sound "psst"/wet grass/a comma/peas/being hugged by surprise'), EATS = slash('old socks with jam/clouds, but only grey ones/buttons in sauce/burnt toast/wet newspapers/shoelaces like spaghetti/the letters X and Y/homework/moonlight with salt/other people\'s birthday wishes/soup from a boot/candle ends/dust with sugar/pencils, like carrots/the crusts that you leave/cold porridge/umbrella handles/crumbs from under the sofa/leaves with ketchup/one pea a day/everything that is blue/secrets/the last piece of cake/its own words/noise/sandwiches without bread/echoes/rubber bands/yesterday\'s dreams/holes from cheese'), CRIES = slash('GRRR. Excuse me./BOO! Did I do that right?/Has anybody seen my tooth?/I am NOT under your bed./Roar! Sorry, wrong door./Do not look, my hair is wet./Is it dark already?/I can hear you smiling./Hungry! No, thirsty!/Who turned on the light?/WAAAH! And how are you?/I was here first./Bless you!/Shhh, I am scary./One more hour, please./My mom says I am handsome./I only bite apples./Run! Or stay. As you like./I have practised this all day!/Do you have a bandage?/Nobody is afraid of me today./Boo. There. Done./Can I come out now?/I like your socks!');
    album({ id: 'c-monster', icon: '👹', name: '100 Monsters', about: 'Who lives under the bed, behind the fridge and in the third drawer?', sub: 'With pictures, food and fears of every single one', colours: ['#581c87', '#a3e635'], keys: 'collection 100 monsters monster scary', books: books(`
100 Monsters From the Bathroom | bathroom | under the bathtub/behind the shower curtain/in the toilet paper roll/between the towels/in the laundry basket/on top of the mirror/in the drain/inside the shampoo bottle
100 Monsters From Under the Bed | bedroom | under the bed, on the left/under the bed, on the right/inside the mattress/behind the curtain/in the lowest drawer/in the third slipper/between the pillows/on top of the closet
100 Kitchen Monsters | kitchen restaurant | behind the fridge/in the butter dish/under the sink/in the oven, on low heat/between the plates/in the spoon drawer/inside a jam jar/behind the spices
100 Monsters Who Go to School | classroom library | in the back row/under the teacher's desk/in the chalk box/inside the school bell/behind the map/in your pencil case/in the lost-and-found box/on page 13
100 Monsters From the Deep Sea | underwater sea | in a shell with three rooms/behind the big coral/in a sunken bathtub/under a sleeping whale/in an old boot/where it is darkest/in a bubble/next to the plug of the sea
100 Monsters From Outer Space | alienland moon mars space | in a crater with a view/behind the moon/in a broken rocket/on the dark side/under a flat stone/in a hole in space/on the smallest planet/three stars to the left
100 Garden Monsters | garden meadow | in the compost/under the biggest pumpkin/in the garden hose/behind the shed/in a flower pot/up in the apple tree/in the molehill/between the tomatoes
100 Castle Monsters | castlehall dungeon castle | in the lowest dungeon/in a suit of armour/behind the throne/in the well/at the end of the secret stairs/in the royal bathtub/on the tower without stairs/under the drawbridge
100 Snow Monsters | snow icecave | in an igloo without a door/under two metres of snow/in the freezer/behind the frozen waterfall/in a warm sock/on top of the ice/in a snowball/at the North Pole, second street
100 City Monsters | city street | in the traffic light, on yellow/under the bus stop/in the elevator between two floors/in a mailbox/on the roof of the bakery/in the parking garage, level minus nine/behind the garbage cans/in the revolving door
100 Library Monsters | library museum | behind the thick books/between A and B/under the carpet/in a book that nobody borrows/in the quiet corner/on the ladder/inside the globe/in the box of library cards
100 Farm Monsters | farm | in the haystack/under the chicken coop/in the milk can/behind the tractor/in the scarecrow's left sleeve/in the pig's bath/at the end of the field/in the oldest boot
100 Desert Monsters | desert pyramids | under the third dune/in a hollow cactus/in the last pyramid/behind a mirage/in an empty bottle/where the camel sleeps/in the shade of a stone/in a sand castle
100 Jungle Monsters | jungle waterfall | behind the waterfall/in a coconut/on a very long vine/under a wet leaf/in the crocodile's cave/up where the monkeys sleep/in a hollow tree/between two bananas
100 Candy Monsters | candyland | in a lollipop forest/under the chocolate river/in a gingerbread house/inside a gumball/behind the sugar hill/in the last candy of the bag/in a cloud of cotton candy/in a hollow tooth
100 Monsters Who Love Music | stage | inside the big drum/behind the curtain/in the trumpet/under the stage/on the highest note/in the loudspeaker/in the piano, left side/in the second row
100 Station Monsters | station train | on platform nine/in the lost suitcase/under the seat/in the tunnel/behind the timetable/in the snack cart/on the roof of the train/in the waiting room since 1911
100 Forest Monsters | forest darkforest | behind the seventh tree/under the biggest mushroom/in a hollow log/in the owl's old nest/where two paths meet/in the blackberry bush/under a heap of leaves/in the fog
100 Monsters Who Are Afraid | haunted hauntedhouse graveyard | in a cupboard, with the door shut/under a blanket/behind a bigger monster/in a very small box/in the only lit room/in the corner/behind the clock/where nobody can see it
100 Monsters From the Toy Box | toyroom | at the very bottom of the toy box/in the doll's bed/in the toy train/behind the building blocks/in the robot's tummy/under the puzzle/in the jack-in-the-box/in the teddy's pocket`),
        start: (r) => ({ thing: bag(r, HABITS), mood: bag(r, MOODS), eat: bag(r, EATS), fear: bag(r, FEARS), cry: bag(r, CRIES), kind: bag(r, words('monster monster monster yeti troll alien devilkin monster zombie ghost monster mummy skeleton')), col: bag(r, COLOURS) }),
        entry(r, k, c, b) { const face = c.mood(), item = c.thing(), kind = c.kind(), col = c.col(), hat = r() < 0.4 ? pick(r, HATS1) : undefined, name = pick(r, MON1) + pick(r, MON2) + pick(r, MON3), big1 = r(), spot = pick(r, b.spots); return { title: `${name} the ${MOOD[face][0]}`, scene: { set: pick(r, b.sets), seed: floor(r() * 1e6), who: [{ id: 'a', kind, c: col, pose: holds(r, item), face, item, hat, size: 0.8 + big1 * 0.7, at: 'c' }], things: [], fx: [] }, said: r() < 0.6 ? says('a', c.cry()) : [], text: pick(r, HABIT[item]), facts: [['Lives', spot], ['Eats', c.eat()], ['Is afraid of', c.fear()], ['How big', big1 < 0.2 ? 'as big as a shoe' : big1 < 0.45 ? 'as big as a dog' : big1 < 0.75 ? 'as big as a closet' : 'as big as a garage']], stars: scoreOf(r, face, { Scary: (f) => (/angry|evil|strong/.test(f) ? 8 : /shy|scared|love|sleep/.test(f) ? 2 : 5), Smelly: () => 5, Clever: (f) => (/smug|hmm/.test(f) ? 9 : 5), Cuddly: (f) => (/shy|love|sleep|sad/.test(f) ? 9 : 4) }) }; } });

    // ----- 100 robots
    const JOBS = table(`
broom: Sweep-O-Mat|It sweeps the floor.|It does not stop at the walls.
teapot: Tea-Tron|It makes tea at any time of the day.|It makes tea at any time of the night, too.
hammer: Bang-Bot|It hangs up pictures.|It hangs up everything. Also the neighbour's hat.
toothbrush: Brushinator|It brushes your teeth while you sleep.|It counts them aloud.
book: Read-O-Tron|It reads bedtime stories aloud.|It falls asleep before you do.
umbrella: Rain-Stopper|It holds the umbrella over your head.|It follows you into the shower.
scissors: Snip-Bot|It cuts hair in ten seconds.|It only knows one haircut: diagonal.
bucket: Drip-Catcher|It catches drops under a leaking roof.|It makes the hole bigger so that it has more to do.
shovel: Dig-O-Mat|It digs holes for trees.|It digs so well that nobody can find it anymore.
magnifier: Finder 7|It finds everything that you have lost.|It loses itself about twice a day.
camera: Click-Bot|It takes a photo when you smile.|It tells very bad jokes until you do.
clock: Tick-Tock-Tron|It wakes you up on time.|It wakes you up on time on Sundays, too.
guitar: Rock-Bot|It plays your favourite song.|It plays it eighty times.
trumpet: Toot-Tron|It announces visitors.|It announces flies as well.
gift: Wrap-O-Mat|It wraps up presents.|It has wrapped up the cat twice.
pizza: Pizza-Bot|It bakes a pizza in one minute.|It puts everything on it that is lying around.
sock: Sock Sorter|It finds the second sock.|It then eats the first one.
soap: Scrub-Bot|It washes everything.|The butter has never been so clean.
brush: Paint-O-Tron|It paints the walls.|It cannot see windows.
flower: Bloom-Bot|It gives flowers to sad people.|It makes people sad first, so that it can help.
letter: Post-O-Mat|It brings letters.|It reads them aloud in the street.
phone: Call-Bot|It answers the phone for you.|It says "beep" and hangs up.
balloon: Party-Tron|It blows up balloons.|It cannot stop. Please stand back.
ball: Goal-Bot|It plays soccer with you.|It has scored 900 goals. Eight of them in the right net.
spoon: Stir-O-Mat|It stirs the soup.|It stirs so fast that the soup leaves the pot.
key: Lock-Bot|It locks every door.|It has forgotten that you are still inside.
candle: Glow-Tron|It makes a cozy light.|It sings a birthday song every time.
magnet: Pull-Bot|It collects old nails.|It also collects cars.
feather: Tickle-Tron|It cheers you up.|It does not know the word "enough."
map: Way-Finder|It always knows the way.|It always knows a longer one.
bread: Toast-O-Mat|It makes toast and throws it to you.|It throws very well. Duck!
carrot: Chop-Bot|It cuts vegetables into stars.|The stars are everywhere.
pencil: Homework-Bot|It does your homework.|All the answers are "potato."
medal: Praise-Bot|It gives you a medal for everything.|You breathed? Bravo! Medal!
mic: Karaoke-Tron|It sings with you.|It sings when you are not there, too.
bell: Dinner-Bot|It rings when the food is ready.|It is a little early. Usually by two days.
wrench: Fix-It 9|It repairs other robots.|There is always one screw left over.
telescope: Star-Watcher|It watches the sky all night.|It saw a lamp and called it a planet.
bottle: Drink-Bot|It brings you water when you are thirsty.|It pours it over your head to save time.
pillow: Nap-Tron|It shakes up your pillow.|Then it lies down on it itself.
lollipop: Sweet-Bot|It hands out candy to good children.|It also believes that horses are good children.
shell: Aqua-Bot|It polishes shells until they shine.|It says goodnight to every single one. There are 412.
whiteflag: Peace-Bot|It ends every quarrel.|It begins new ones, so that it does not get bored.
trophy: Winner 3000|It wins every game against you.|Then it does a victory dance. It is long.
rope: Pull-O-Mat|It pulls cars out of the mud.|It pulls them in first.
net: Butterfly-Bot|It catches butterflies and lets them go again.|It once caught the mail carrier.
suitcase: Carry-Bot|It carries your luggage.|To another town, unfortunately.
donut: Snack-Tron|It brings you a snack at ten o'clock.|There is one bite missing. Always.
egg: Breakfast-Bot|It boils eggs for exactly four minutes.|It holds its breath for all four minutes.
wand: Magic-Bot|It does magic tricks.|The rabbit has complained.
`), ROBTYPE = slash('Mini/Super/Turbo/Mega/Junior/Deluxe/Old/New/Secret/Golden/Double/Pocket/Royal/Wild/Silent/Loud'), OILS = slash('strawberry oil/old machine oil/oil with whipped cream/one drop of lemon oil/warm oil with honey/cold coffee/bicycle grease on toast/peppermint oil/olive oil, two olives/battery juice'), BEEPS = slash('BEEP! At your service!/Error 404: joke not found./I am 98% sure./Please do not press the red button./BZZT. I meant to do that./Loading ... loading .../May I hug you? It takes 4 minutes./Task done! What was the task?/I dream of very small screws./My left arm is on vacation./Update finished. I am the same./Calculating ... the answer is 7./I love my job. I love your job, too./Screw loose. Mood good./Who oiled the cat?');
    album({ id: 'c-robot', icon: '🤖', name: '100 Robots', about: 'What every robot can do. And what it does as well.', sub: 'What it can do, what goes wrong, and what oil it likes', colours: ['#334155', '#22d3ee'], keys: 'collection 100 robots robot machine', books: books(`
100 Robots for the House | livingroom kitchen | |clean
100 Kitchen Robots | kitchen restaurant | | cook
100 Robots for the Garden | garden meadow | | grow
100 School Robots | classroom library | | learn
100 Pirate Robots | shipdeck island | | sail
100 Space Robots | spaceship moon mars | | fly
100 Robots for Lazy Days | bedroom livingroom | | rest
100 Party Robots | stage livingroom | | dance
100 Farm Robots | farm | | work
100 Robots From Grandpa's Shed | lab factory | | rust
100 City Robots | city street | | hurry
100 Robots in the Snow | snow village | | freeze
100 Underwater Robots | underwater | | swim
100 Circus Robots | circus | | juggle
100 Robots for Kings and Queens | castlehall castle | | bow
100 Very Old Robots | museum library | | squeak
100 Robots for the Beach | beach island | | sunbathe
100 Robots Who Want to Be Animals | jungle forest | | growl
100 Sports Robots | stadium racetrack | | win
100 Robots of the Future | factory lab | | think`),
        cover: (b, i) => ({ set: b.sets[0], seed: 40 + i, who: [{ id: 'a', kind: 'robot', pose: pick(rng(i + 5), words('cheer hips wave dance')), face: 'happy', c: COLOURS[i % COLOURS.length], at: 'l', hat: HATS1[(i * 5) % HATS1.length] }, { id: 'b', kind: 'robot', pose: 'stand', face: 'wow', c: COLOURS[(i * 3 + 7) % COLOURS.length], at: 'r', size: 0.75 }], things: [], fx: [] }),
        start: (r) => ({ job: bag(r, Object.keys(JOBS)), mood: bag(r, words('happy laugh proud hmm cool dizzy smug wow silly sleep love angry')), beep: bag(r, BEEPS), oil: bag(r, OILS), col: bag(r, COLOURS), type: bag(r, ROBTYPE) }),
        entry(r, k, c, b) { const item = c.job(), [name, does, wrong] = JOBS[item][0].split('|'), face = c.mood(), size = 0.7 + r() * 0.75, no = pick(r, ['', ' 2', ' 5', ' 12', ' 100', ' 3000', ' X', ' Plus', ' Max', ' 0.5']); return { title: `${c.type()} ${name}${/\d/.test(name) ? '' : no}`, scene: { set: pick(r, b.sets), seed: floor(r() * 1e6), who: [{ id: 'a', kind: 'robot', c: c.col(), pose: holds(r, item), face, item, hat: r() < 0.35 ? pick(r, HATS1) : undefined, size, at: 'c' }], things: [], fx: r() < 0.18 ? [{ name: pick(r, ['sparkle', 'smoke', 'bolt', 'steam'].filter((f) => f !== 'bolt')), on: 'a' }] : [] }, said: r() < 0.55 ? says('a', c.beep()) : [], text: `${does} ${wrong}`, facts: [['Drinks', c.oil()], ['Weighs', size < 0.9 ? 'as much as a cat' : size < 1.2 ? 'as much as a piano' : 'as much as a bus'], ['On vacation it likes to', b.more[0] || 'rest'], ['Built in', String(1890 + floor(r() * 160))]], stars: scoreOf(r, face, { Useful: () => 6, Loud: (f) => (f === 'sleep' ? 2 : 6), Clever: (f) => (/smug|hmm|cool/.test(f) ? 9 : 5), Danger: (f) => (f === 'angry' || f === 'dizzy' ? 8 : 4) }) }; } });
    // ----- things on top of each other: every one is measured, so nothing hangs in the air
    const sizes = new Map(), boxOf3 = (name) => { if (!sizes.has(name)) sizes.set(name, Art()._in.bounds(Art()._in.sticker(name).data, 0)); return sizes.get(name); };
    // list = [name | [name, colour]], wide = how wide, flat = how high one thing may be. Gives { things, top }
    function pile(list, x, y, z, wide, flat, r) { const things = []; let h = y; for (const e of list) {
            const [name, c, w = 1, n = 1] = Array.isArray(e) ? e : [e], b = boxOf3(name), s = min(wide * w / n * (n > 1 ? 1.25 : 1) / max(0.05, b[3] - b[0], b[5] - b[2]), flat * w / max(0.05, b[4] - b[1])), step = wide * 0.8 / n;
            for (let i = 0; i < n; i++) things.push({ name, c, size: s, at: `${(x - (b[0] + b[3]) / 2 * s + (i - (n - 1) / 2) * step + (r ? (r() - 0.5) * 0.06 : 0)).toFixed(3)},${(h - b[1] * s).toFixed(3)},${(z - (b[2] + b[5]) / 2 * s + (n > 1 ? (i % 2 ? 0.12 : -0.05) : 0)).toFixed(3)}`, dir: r && r() < 0.5 ? '<' : undefined }); h += (b[4] - b[1]) * s * (n > 1 ? 0.86 : 0.9);
        } return { things, top: h }; }
    const and = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`);

    // ----- 100 planets
    const PL1 = words('Zu Bla Tro Klo Xa Mu Glo Pli Vo Ne Quo Sni Ra Bo Fi Ju Kra Lu O Wi'), PL2 = words('bb nt rp lg st mb zz rn ld ff kk pp'), PL3 = words('o us ia ax on ulon ara ix eon ino ula or'), AIR = table(`
rain: It rains warm soup every afternoon. Everybody has a spoon in their pocket.|soup rain/It rains upwards. The clouds are under the feet.|rain, but upwards/It rains lemonade on Fridays and socks on Sundays.|lemonade, later socks
snowing: It snows sugar. The people have white shoes and bad teeth.|sugar snow/It snows all year, but the snow is warm. They build beds out of it.|warm snow/Every snowflake can say one word. A snowstorm is very loud.|talking snow
leaves: Letters fall from the sky. Now and then a whole word.|falling letters/Leaves fall here all day, and nobody has ever seen a tree.|leaves without trees
stardust: Glitter falls out of the sky. The vacuum cleaners have given up.|glitter/Every evening stars fall into the grass and are swept up in the morning.|falling stars
fog: The fog is so thick that you can sit down on it.|thick fog, good for sitting/The fog tastes of vanilla. That is why it is gone by noon.|vanilla fog
petals: Flowers grow on the clouds, and the petals fall down.|a shower of petals/The wind smells of roses and always blows from behind.|rose wind
none: The sky is quiet. A cloud came by once, and they still talk about it.|nothing at all/There are three suns, and all of them want to set first.|three suns/The weather is announced by a hen. She is always right.|as the hen says/It is always half past five here, and nobody minds.|evening, all day long/The sky is painted new every morning. Do not touch it before ten!|fresh paint
`), PEOPLE = slash('have two mouths: one for talking and one for eating/walk backwards, so that they see where they have been/sleep standing, like brooms/change their colour when somebody tells a fib/say goodbye when they come and hello when they go/weigh nothing on Mondays/have their noses on the backs of their heads, and never smell what they cook/grow younger every birthday/live in houses without doors, and so they are always at home/pay with buttons/count only up to three: one, two, many/greet each other by sneezing/have feet as big as sleds/hold a meeting about everything, even about meetings/laugh before the joke/are asleep in the morning and in bed at night/wear their hats on their knees/can only whisper, except when it is a secret/eat dessert first and never get to the soup/give every stone a name/speak in rhymes, and nobody can find a rhyme for orange/never lose a sock, because they do not wear any/are made of rubber and never use the stairs/plant spoons and harvest forks/play chess with real horses/have a school in which the children teach/clap when the sun goes down/argue about whether we exist/keep clouds as pets/collect echoes in jam jars'), DAYS = slash('two hours long, with a lunch break/a year long. Birthdays are every day/as long as a yawn/always too short/38 hours long, 30 of them for sleeping/different every time/cut in half: one half is always missing/exactly as long as here, only sideways'), SMELLS = slash('pancakes/wet dog/new books/peppermint/old cheese/rain on a warm road/strawberries/burnt toast/soap/nothing. That is the strange thing/cinnamon/gasoline and roses/grandma\'s cupboard/popcorn/a lion\'s armpit/oranges');
    const WORLDS1 = { alienland: 'purple grass', moon: 'grey dust', mars: 'red sand', candyland: 'sugar', icecave: 'ice', lava: 'hot stones', jungle: 'giant plants', desert: 'yellow sand', crystalcave: 'crystals', clouds: 'clouds', underwater: 'water, only water', meadow: 'soft grass', cubeworld: 'cubes', snow: 'snow' };
    album({ id: 'c-planet', icon: '🪐', name: '100 Planets', about: 'Far, far away, and all of them a little bit mad.', sub: 'Who lives there, what the weather is like, and how it smells', colours: ['#1e1b4b', '#f0abfc'], keys: 'collection 100 planets planet space stars aliens', books: books(`
100 Planets Nobody Has Ever Seen | alienland moon mars candyland icecave clouds
100 Sweet Planets | candyland clouds meadow
100 Icy Planets | icecave snow
100 Hot Planets | lava desert mars
100 Wet Planets | underwater jungle clouds
100 Planets for a Vacation | meadow underwater clouds candyland
100 Planets Behind the Moon | moon alienland crystalcave
100 Square Planets | cubeworld
100 Planets With Bad Weather | alienland jungle snow mars
100 Tiny Planets | moon meadow candyland cubeworld
100 Planets Full of Plants | jungle meadow alienland
100 Sparkling Planets | crystalcave icecave clouds
100 Planets Where Nobody Is in a Hurry | meadow desert snow
100 Planets With Strange Neighbours | alienland mars lava candyland
100 Planets for Robots | cubeworld moon crystalcave
100 Dark Planets | crystalcave moon lava
100 Planets Made of Dust | moon mars desert
100 Planets That Smell Funny | jungle alienland underwater
100 Soft Planets | clouds snow candyland
100 Planets at the End of the Sky | alienland clouds icecave moon`),
        start: (r) => ({ air: bag(r, Object.entries(AIR).flatMap(([k, l]) => l.map((t) => [k, ...t.split('|')]))), who: bag(r, PEOPLE), day: bag(r, DAYS), smell: bag(r, SMELLS), mood: bag(r, words('happy laugh wow silly hmm cool love proud sleep yum wink dizzy')), kind: bag(r, words('alien alien alien monster robot octopus frog snail cuby ghost owl slime'.replace(' slime', ''))), col: bag(r, COLOURS) }),
        entry(r, k, c, b) { const [air, sky, short] = c.air(), set = pick(r, b.sets), wet = set === 'underwater', wx = wet ? undefined : { rain: 'rain', snowing: 'snowing', leaves: 'leaves', stardust: 'stardust', fog: 'fog', petals: 'petals' }[air], kind = c.kind(), col = c.col(), face = c.mood(), n = 1 + floor(r() * 3), name = big(pick(r, PL1) + pick(r, PL2) + pick(r, PL3)); return { title: `Planet ${name}`, scene: { set, seed: floor(r() * 1e6), weather: wx, time: r() < 0.2 ? 'evening' : undefined, who: range(n).map((i) => ({ id: 'p' + i, kind, c: col, pose: pick(r, words(MOOD[face][1])), face, at: n === 1 ? 'c' : ['l', 'r', 'cb'][i] === 'cb' ? 'b' : ['l', 'r'][i], size: 1 - i * 0.16 })), things: [], fx: [] }, text: `${sky} The people of ${name} ${c.who()}.`, facts: [['Ground', WORLDS1[set]], ['Weather', wet ? 'wet' : short], ['A day is', c.day()], ['It smells of', c.smell()], ['Moons', pick(r, ['none', 'one', 'two', 'seven', 'one and a half', 'one, but it is on vacation', '31'])]], stars: scoreOf(r, face, { Nice: (f) => (/love|happy|laugh/.test(f) ? 8 : 5), Strange: () => 7, Loud: (f) => (f === 'sleep' ? 1 : 5), Far: () => 9 }) }; } });

    // ----- 100 sandwiches: a pile that one can really see
    const LAYERS = { cheese: 'cheese', tomato: 'tomato', pickle: 'pickle', friedegg: 'fried egg', bacon: 'bacon', sausage: 'sausage', strawberry: 'a strawberry', banana: 'banana', cookie: 'a cookie', donut: 'a donut', pancakes: 'pancakes', mushroom: 'a mushroom', broccoli: 'broccoli', chili: 'a very hot chili', orange: 'orange', cherry: 'cherries', chocolate: 'chocolate', corn: 'corn', onion: 'onion', carrot: 'carrot', lemon: 'lemon', grapes: 'grapes', cupcake: 'a cupcake', potato: 'a potato', honey: 'a jar of honey', sushi: 'sushi', pizza: 'a slice of pizza', sock: 'a sock', duckling: 'a rubber duck', book: 'a book', soap: 'a piece of soap', pineapple: 'a pineapple', watermelon: 'a watermelon', icecream: 'ice cream', lollipop: 'a lollipop', meatball: 'a meatball', apple: 'an apple', egg: 'an egg', crown: 'a crown', snowball: 'a snowball', key: 'the key that Dad is looking for' }, ODD1 = new Set(words('sock duckling book soap crown snowball key')), SAND1 = slash('Tower/Mountain/Surprise/Special/Dream/Wobbler/Double-Decker/Monster/Classic/Disaster/Miracle/Midnight Snack/Champion/Whisperer/Problem'), SAND2 = slash('The Sleepy/The Royal/The Wobbly/The Secret/The Crunchy/The Slippery/The Terrible/The Golden/The Flying/The Forbidden/The Polite/The Endless/The Lazy/The Dangerous/The Lost/The Famous/The Shy/The Loud'), EATHOW = slash('Eat it from the bottom, then it does not fall down./You need both hands and a friend./Close your eyes and think of toast./Best eaten standing on one leg./Take a very big bite. Bigger!/Only with a bib. Or in the bathtub./Jump on it first, then it fits into your mouth./Eat it quickly, before it looks back./Cut it into a hundred pieces and eat ninety-nine./Better give it to a hippo./Hold your nose and say thank you./Share it with somebody you do not like./Wait until nobody is looking./You eat it with a ladder./Say goodbye to it first.'), TASTE = slash('like a vacation by the sea/like Monday/like a birthday/like your feet in summer/surprisingly good/surprisingly bad/like a hug/like a wet dog/of everything at once/like the end of a quarrel/like a school trip/of nothing, but loudly/like more/like the inside of a hat/like a very small thunderstorm'), COOKS1 = words('pig bear cat dog mouse monkey raccoon hippo tiger penguin goat koala frog hamster');
    album({ id: 'c-sandwich', icon: '🥪', name: '100 Sandwiches', about: 'Nobody has ever eaten all of them. Nobody should.', sub: 'What is in it, how it tastes, and how to eat it', colours: ['#c2410c', '#fef08a'], keys: 'collection 100 sandwiches sandwich food recipe', books: books(`
100 Sandwiches You Should Never Make | kitchen
100 Sandwiches for Bears | forest campfire
100 Midnight Sandwiches | kitchen bedroom | | night
100 Pirate Sandwiches | shipdeck island
100 Royal Sandwiches | castlehall
100 School Sandwiches | classroom playground
100 Sweet Sandwiches | candyland
100 Sandwiches With One Mistake | kitchen restaurant
100 Sandwiches From Far Away | desert jungle
100 Snow Sandwiches | snow
100 Sandwiches for Giants | meadow village
100 Beach Sandwiches | beach
100 Farm Sandwiches | farm
100 Haunted Sandwiches | haunted
100 Sandwiches in Space | spaceship moon
100 Circus Sandwiches | circus
100 Train Sandwiches | station
100 Garden Sandwiches | garden
100 Sandwiches for the Soccer Game | stadium
100 Sandwiches Grandpa Invented | livingroom lab`.replace('forest campfire', 'forest')),
        start: (r) => ({ how: bag(r, EATHOW), taste: bag(r, TASTE), cook: bag(r, COOKS1.filter((k) => k !== 'hippo').concat('hippo')), a: bag(r, SAND1), b: bag(r, SAND2), odd: bag(r, [...ODD1]), good: bag(r, Object.keys(LAYERS).filter((k) => !ODD1.has(k))) }),
        entry(r, k, c, b) { const n = 2 + floor(r() * 4), l = range(n).map(() => c.good()), strange = r() < 0.4; if (strange) l[floor(r() * n)] = c.odd(); const p = pile([['dish', undefined, 1.35], ['slice', undefined, 1.12], ...l.map((s) => [s, undefined, 1, /^(pancakes|book|watermelon|pineapple|crown|soap)$/.test(s) ? 2 : 3]), ['slice', undefined, 1.12]], 0, 0, 0, 1.25, n > 4 ? 0.3 : 0.38, r), cook = c.cook(), face = strange ? pick(r, words('wow hmm sick shock')) : pick(r, words('yum happy love wow')); return { title: r() < 0.5 ? `${c.b()} ${c.a()}` : `${big(call(l[0]))} ${c.a()}`, scene: { set: pick(r, b.sets), time: b.more[0], seed: floor(r() * 1e6), who: [{ id: 'a', kind: cook, pose: pick(r, words('stand hips think show2 cheer'.replace(' show2', ''))), face, hat: r() < 0.6 ? 'chef' : undefined, at: r() < 0.5 ? 'l' : 'r' }], things: p.things, fx: [] }, text: `Between two slices of bread: ${and(l.map((s) => LAYERS[s]))}. ${c.how()}`, facts: [['It tastes', c.taste()], ['Invented by', `${an(call(cook))} ${pick(r, ['on a Tuesday', 'by accident', 'in the dark', 'at half past three', 'after a bet', 'in a great hurry', 'during a nap'])}`]], stars: [['Tasty', strange ? int(r, 1, 4) : int(r, 4, 10)], ['High', min(10, n * 2)], ['Messy', int(r, 3, 10)]] }; } });
    // ----- 100 inventions: two things that nobody has ever put together
    const PART = { toaster: ['toaster', 'makes toast'], bicycle: ['bicycle', 'drives as fast as you pedal'], umbrella: ['umbrella', 'keeps you dry'], bathtub: ['bathtub', 'gives you a warm bath'], rocket: ['rocket', 'flies to the moon'], teapot: ['teapot', 'pours hot tea'], clock: ['clock', 'tells you the time'], trumpet: ['trumpet', 'plays a loud song'], fan: ['fan', 'blows fresh air into your face'], tv: ['television', 'shows cartoons'], skateboard: ['skateboard', 'rolls down every hill'], toilet: ['toilet', 'flushes'], bucket: ['bucket', 'catches drops'], lamp: ['lamp', 'makes light'], camera: ['camera', 'takes a photo'], phone: ['telephone', 'calls your grandma'], guitar: ['guitar', 'plays a slow song'], drum: ['drum', 'goes boom'], shoe: ['shoe', 'walks all by itself'], boot: ['boot', 'jumps into puddles'], balloon: ['balloon', 'lifts you up'], broom: ['broom', 'sweeps the floor'], hammer: ['hammer', 'cracks nuts'], magnet: ['magnet', 'pulls spoons out of the drawer'], lightbulb: ['light bulb', 'has a good idea every morning'], radio: ['radio', 'tells you the weather'], computer: ['computer', 'answers every question with "maybe"'], fryingpan: ['frying pan', 'fries an egg'], pot: ['pot', 'cooks soup'], propeller: ['propeller', 'goes brrr'], ladder: ['ladder', 'goes up and down'], pillow: ['pillow', 'puts you to sleep'], sled: ['sledge', 'slides on snow'], scooter: ['scooter', 'overtakes snails'], windmill: ['windmill', 'grinds flour'], trampoline: ['trampoline', 'throws you up to the second floor'], cannon: ['cannon', 'shoots confetti'], robotvac: ['robot vacuum', 'eats dust'], bell: ['bell', 'rings when somebody lies'], mirror: ['mirror', 'says that you look great'], cauldron: ['cauldron', 'bubbles'], telescope: ['telescope', 'looks into yesterday'], suitcase: ['suitcase', 'packs itself'], teddy: ['teddy', 'gives you a hug'], fridge: ['fridge', 'keeps your socks cool'], piano: ['piano', 'plays by itself'], chair: ['chair', 'follows you'], cactus: ['cactus', 'tells you when to get up'] }, NOITEM = new Set(words('propeller')), INV = Object.keys(PART).filter((k) => !NOITEM.has(k)), BUT = slash('It only works on Tuesdays./It works very well, but backwards./Please do not use it near cows./It smells of burnt hair, but nobody knows why./You must hold on tight./It needs 900 batteries. They are not included./So far it has worked once./The neighbours have moved away./It is a little loud. It can be heard in the next country./Nobody asked for it. Everybody wants one./It worked in the dream./It has already escaped twice./The inventor is still up there./Stand back. Further. A little further./It says "ouch" when you switch it on./It eats one glove a day./It does everything at the same time./It cannot be switched off. We have tried./The cat has taken it./It works, but only when nobody is looking.'), INVENTOR = [['owl', { glasses: true }], ['mouse', { goggles: true }], ['raccoon', { goggles: true }], ['man', { glasses: true }], ['woman', { goggles: true }], ['frog', { glasses: true }], ['beaver', { goggles: true }], ['hamster', { glasses: true }], ['monkey', { goggles: true }], ['grandpa', { glasses: true }], ['grandma', { glasses: true }], ['penguin', { goggles: true }]], INAMES = words('Boltini Knickknack Sparkle Tinker Wobbleton Gearwheel Screwdriver Ampere Fizzbang Nutmeg Clatter Dingaling Brainstorm Overheat Shortcircuit Cogsworthy Flickerman Bangerton Kaboom Nickelby');
    album({ id: 'c-invent', icon: '💡', name: '100 Inventions', about: 'Two good things. Together they are, well, new.', sub: 'What it is made of, what it does, and why nobody buys it', colours: ['#0369a1', '#fde047'], keys: 'collection 100 inventions invention machine', books: books(`
100 Inventions Nobody Needs | lab
100 Inventions for the Kitchen | kitchen
100 Inventions for the Bathroom | bathroom
100 Inventions for Lazy People | livingroom
100 Inventions for School | classroom
100 Inventions That Nearly Worked | lab factory
100 Inventions for the Garden | garden
100 Inventions for Pirates | shipdeck
100 Inventions for Astronauts | spaceship moon
100 Inventions for Cold Days | snow
100 Inventions for Hot Days | beach desert
100 Loud Inventions | stage factory
100 Inventions Made in a Shed | farm
100 Inventions for Knights | castlehall
100 Inventions for the Way to Work | street city
100 Inventions by a Very Tired Professor | bedroom lab
100 Inventions for Birthdays | livingroom stage
100 Forbidden Inventions | dungeon lab
100 Inventions for Animals | meadow farm forest
100 Inventions of the Year 3000 | factory spaceship`),
        start: (r) => ({ a: bag(r, INV), b: bag(r, INV), but: bag(r, BUT), who: bag(r, INVENTOR), name: bag(r, INAMES) }),
        entry(r, k, c, b) { let a = c.a(), d = c.b(); while (d === a) d = c.b(); const A1 = PART[a], B1 = PART[d], p = pile([a], 0, 0, 0, 1.25, 1.05, null), q = pile([d], 0, p.top, 0, 0.95, 0.85, null), [kind, wear] = c.who(), face = pick(r, words('proud happy wow dizzy shock love hmm')), name = c.name(); return { title: `The ${big(A1[0])}-${big(B1[0])}`, scene: { set: pick(r, b.sets), seed: floor(r() * 1e6), who: [{ id: 'a', kind, wear, pose: pick(r, words('hips cheer think point scared jump')), face, at: r() < 0.5 ? 'l' : 'r' }], things: [...p.things, ...q.things], fx: r() < 0.5 ? [{ name: pick(r, ['smoke', 'sparkle', 'steam', 'stars']), on: a }] : [] }, text: `Below it ${A1[1]}. Above it ${B1[1]}. ${c.but()}`, facts: [['Invented by', `Professor ${name}, ${an(call(kind))}`], ['Price', pick(r, ['three buttons', 'one cow', 'nothing. Please take it!', 'all your pocket money', '999 coins and a cookie', 'a smile'])], ['Sold so far', pick(r, ['none', 'one (to the inventor)', 'two, and both came back', 'none, but one was stolen', '1,000. In a parallel world', 'one, by mistake'])]], stars: [['Useful', int(r, 1, 7)], ['Loud', int(r, 2, 10)], ['Danger', /smoke/.test(face) ? 9 : int(r, 2, 10)]] }; } });

    // ----- 100 cakes
    const TOPS = { strawberry: 'strawberries', cherry: 'cherries', candle: 'a candle', banana: 'a banana', chocolate: 'chocolate', cookie: 'a cookie', donut: 'a donut', lemon: 'a lemon', orange: 'an orange', lollipop: 'a lollipop', pineapple: 'a pineapple', star: 'a star', flower: 'a flower', candy: 'a candy', icecream: 'ice cream', cupcake: 'a second, smaller cake', duckling: 'a rubber duck', snowball: 'a snowball', gem: 'a real gem', coin: 'a gold coin', shell: 'a shell', mushroom: 'a mushroom', carrot: 'a carrot', cheese: 'cheese', pickle: 'a pickle', teddy: 'a teddy', cactus: 'a cactus (careful!)', trophy: 'a trophy', key: 'a key', sock: 'a sock (washed)', lightbulb: 'a light bulb', ball: 'a ball', rocket: 'a rocket', crown: 'a crown', bell: 'a bell', minicube: 'a cube' }, CAKE1 = ['cake', 'bigcake', 'cupcake', 'pancakes'], INSIDE = slash('vanilla cream/chocolate, and then more chocolate/a letter from Grandma/warm jam/one single pea/a surprise that hums/air, but very good air/marzipan/strawberry foam/caramel that makes long strings/a smaller cake, and in it an even smaller one/raspberries/honey from very lazy bees/nuts and a nutcracker/popcorn/lemon cream that makes your ears wiggle/nothing. It is a hat./a sleeping mouse. Please cut carefully./mint and moonlight/pudding in three colours'), FORWHO = slash('for people who never have a birthday/for the first day of summer vacation/for a hundred guests, or for one bear/for the day after your birthday/for everybody who has lost a tooth/for bad days/for very good friends/for burglars, so that they stay for coffee/for the neighbours, because of the noise/for kings without a kingdom/for the winner. And for the loser: two pieces/for rainy Sundays/for grandmas who know better/for people who are afraid of the dentist/for two/for the moon, when it is full/for when somebody comes home/for Mondays/for you/for nobody, and so we eat it ourselves');
    album({ id: 'c-cake', icon: '🎂', name: '100 Cakes', about: 'Do not read this book when you are hungry.', sub: 'What is on it, what is in it, and who gets a piece', colours: ['#be185d', '#fde68a'], keys: 'collection 100 cakes cake birthday food', books: books(`
100 Birthday Cakes | kitchen livingroom
100 Cakes for Kings | castlehall
100 Cakes That Nearly Fall Over | kitchen
100 Cakes From Candyland | candyland
100 Cakes for Monsters | haunted dungeon
100 Cakes for a Picnic | meadow garden
100 Winter Cakes | snow village
100 Cakes for Pirates | shipdeck beach
100 Cakes in the Night | bedroom
100 Cakes From Grandma's Kitchen | kitchen
100 Cakes for Animals | farm forest
100 Cakes for the School Party | classroom playground
100 Space Cakes | spaceship moon
100 Cakes for Weddings | garden stage
100 Cakes Under Water | underwater
100 Circus Cakes | circus
100 Cakes for Robots | factory lab
100 Cakes From the Jungle | jungle
100 Cakes for Champions | stadium
100 Cakes From Far, Far Away | desert clouds`),
        start: (r) => ({ top: bag(r, Object.keys(TOPS)), inside: bag(r, INSIDE), who: bag(r, FORWHO), guest: bag(r, words('mouse bear cat dog pig rabbit kid girl boy monkey fox owl penguin grandma grandpa robot alien monster koala panda')) }),
        entry(r, k, c, b) { const base = pick(r, CAKE1), n = 1 + floor(r() * 3), tops = [...new Set(range(n).map(() => c.top()))], plate = pile([['dish']], 0, 0, 0, 1.9, 0.3, null), tiers = 1 + floor(r() * 2.6), tier = range(tiers).map((i) => ['bigcake', undefined, 1 - i * 0.24]), low = pile(base === 'bigcake' || base === 'cake' ? tier : [[base, undefined, 1]], 0, plate.top * 0.8, 0, 1.35, 0.8, null), t = tops.flatMap((s, i) => pile([s], tops.length === 1 ? 0 : (i - (tops.length - 1) / 2) * 0.42, low.top * 0.985, 0, 0.42, 0.55, null).things), guest = c.guest(); return { title: `The ${big(call(tops[0]))} ${pick(r, ['Cake', 'Tower', 'Dream', 'Gateau', 'Surprise', 'Mountain', 'Wonder', 'Festival'])}`, scene: { set: pick(r, b.sets), seed: floor(r() * 1e6), who: [{ id: 'a', kind: guest, pose: pick(r, words('cheer hips jump beg think')), face: pick(r, words('yum love happy wow')), at: r() < 0.5 ? 'l' : 'r', hat: r() < 0.5 ? 'party' : undefined }], things: [...plate.things, ...low.things, ...t], fx: r() < 0.25 ? [{ name: 'hearts', on: 'a' }] : [] }, text: `On top: ${and(tops.map((s) => TOPS[s]))}. Inside: ${c.inside()}`.replace(/([^.!?])$/, '$1.'), facts: [['Made', c.who()], ['Bake it for', pick(r, ['one hour', 'nine minutes', 'three days, on low heat', 'as long as a song', 'until it says ping', '45 minutes. Do not peep!'])]], stars: [['Sweet', int(r, 4, 10)], ['High', min(10, tiers * 3 + n)], ['Wobbly', int(r, 1, 10)]] }; } });

    // ----- 100 pets that look for a home
    const PET1 = words('Sir Lady Captain Little Professor Mister Miss Uncle Princess Doctor Baron Old'), PET2 = words('Fluffington Wigglebottom Pudding Noodle Biscuit Pickles Bubbles Waffles Muffin Sniffles Buttons Sprout Peanut Tofu Dumpling Marbles Zoomy Pancake Whiskers Snoozle Pebbles Radish Gherkin Truffle Bongo Kiwi Ravioli Mustard Fuzzball Tickles Cuddles Jellybean Turnip Crumbs Popcorn Sneezy Wobbles Cocoa Pepper Snorkel'), PETKIND = words('cat dog rabbit hamster mouse parrot turtle frog snail hedgehog goat pig duck penguin owl fox koala panda sloth monkey seal skunk raccoon squirrel lizard chameleon snake camel llama bat chicken crocodile hippo elephant giraffe octopus crab dragon unicorn dino'), CAN = slash('can count to three and is very proud of it/can sleep with one eye open, and with the other one, too/can open every door except the right one/can say "good morning," but only in the evening/can walk backwards out of trouble/can hold its breath until dinner/can smell a sausage through nine walls/can wait. Not well, but it can/can sing the high note that breaks the glasses/can look so sad that you give it everything/can find every lost sock/can stand on its head, and then it cannot get up/can dance, but only on Fridays/can fetch the newspaper and has already read it/can snore in two voices/can roll over seventeen times without a break/can hide behind a flower pot. You can see it, but you must not say so/can clap, but nobody has taught it to stop/can wink with both eyes at the same time/can warm up a cold bed in one minute/can guard the fridge/can beat you at cards/can make a sandwich, but only for itself/can carry a cup without spilling. The cup is empty'), ONLYIF = slash('a house with a sofa. The whole sofa/a garden with a puddle/somebody who gets up early/somebody who never gets up early/a family that shares its ice cream/a bathtub of its own/a window with a view of the bakery/three children and no vacuum cleaner/somebody who laughs about bad jokes/a friend with warm hands/a person who can be trained/a big bed. You may sleep on the edge/a quiet street and a loud family/a roof to sit on and look at the moon/somebody who tells it a story every evening/a carpet that may be eaten/a cook. A good one/a second pet, but a smaller one/nothing. It would even take you'), FAV = slash('butter/your left slipper/cold noodles/apples, but only from the neighbour/fish sticks, without sticks/grass/the letter P/your sandwich/peas, one by one/everything that falls on the floor/cheese rind/carrots and compliments/yesterday\'s soup/flowers from the best vase/ice cubes/hugs/cornflakes without milk/milk without cornflakes');
    album({ id: 'c-pet', icon: '🐾', name: '100 Pets', about: 'All of them are looking for a home. Do you still have room?', sub: 'What it can do, what it eats, and which home it wants', colours: ['#a16207', '#86efac'], keys: 'collection 100 pets pet animals animal', books: books(`
100 Pets Looking for a Home | livingroom
100 Pets for a Small Apartment | bedroom kitchen
100 Pets for a Big Garden | garden meadow
100 Farm Pets | farm
100 Pets for Pirates | shipdeck island
100 Pets for Princesses | castlehall
100 Pets for the Seaside | beach
100 Pets That Go to School | classroom
100 Pets in Hats | street shop
100 Pets for Cold Feet | snow
100 Jungle Pets | jungle
100 Circus Pets | circus
100 Pets for Astronauts | spaceship
100 Pets With Bad Manners | restaurant kitchen
100 Pets for Grandma | livingroom garden
100 Pets for Very Brave People | haunted cave
100 Pets for Musicians | stage
100 Forest Pets | forest
100 Pets for Sporty People | stadium playground
100 Pets for People Who Like to Sleep | bedroom`),
        start: (r, b) => ({ kind: bag(r, PETKIND.filter((k) => k !== 'elephant' || !/Small/.test(b.title))), can: bag(r, CAN), only: bag(r, ONLYIF), fav: bag(r, FAV), mood: bag(r, words('happy laugh sad sleep shy proud silly love wink cool hmm yum smug wow')), hats: /Hats/.test(b.title) ? 1 : 0.35 }),
        entry(r, k, c, b) { const kind = c.kind(), face = c.mood(), name = `${pick(r, PET1)} ${pick(r, PET2)}`; return { title: name, scene: { set: pick(r, b.sets), seed: floor(r() * 1e6), who: [{ id: 'a', kind, pose: pick(r, words(MOOD[face][1])), face, hat: r() < c.hats ? pick(r, HATS1) : undefined, wear: r() < 0.22 ? { [pick(r, ['scarf', 'glasses', 'cape', 'tie'])]: true } : undefined, at: 'c', size: 0.85 + r() * 0.4 }], things: [], fx: r() < 0.12 ? [{ name: 'hearts', on: 'a' }] : [] }, text: `${name} is ${an(call(kind))} and ${c.can()}.`, facts: [['Age', `${int(r, 1, 14)} ${pick(r, ['years', 'years and a half', 'years, but it says two'])}`], ['Loves', c.fav()], ['Looks for', c.only()]], stars: scoreOf(r, face, { Cuddly: (f) => (/love|sleep|shy|sad/.test(f) ? 9 : 6), Obedient: (f) => (/smug|silly|cool/.test(f) ? 2 : 5), Hungry: (f) => (f === 'yum' ? 10 : 6), Clever: () => 6 }) }; } });
    // ----- 100 superheroes
    const HERO1 = words('Captain Super Mega Doctor Turbo Ultra Lady Mister Miss Professor Wonder Major Iron Flash Night Count Agent Commander Mighty Baron'), POWER = table(`
cucumber: can stay cool in every situation, even in a sauna/pickle
sneeze: sneezes so hard that burglars fly out of the window/feather
butter: slips through every keyhole/key
yawn: makes a whole army fall asleep with one yawn/pillow
sock: throws socks that nobody can stand/sock
tickle: tickles villains until they give everything back/feather
noodle: ties up thieves with one very long noodle/noodles
bubble: catches everybody in a giant soap bubble/soap
echo: shouts so loudly that the echo comes back tomorrow/mic
umbrella: flies when the wind is good/umbrella
sponge: drinks up a whole flood and then burps/bucket
map: always knows the shortest way, and a longer one with ice cream/map
pancake: throws pancakes that land in everybody's face/pancakes
button: can sew on a button at the speed of light/scissors
lamp: glows in the dark and is therefore easy to find/lantern
banana: lets villains slip on banana peels/banana
cheese: smells so strong that no door stays shut/cheese
clock: can stop time, but only during recess/clock
trumpet: blows the clouds away with one note/trumpet
hug: hugs everybody who is angry, and it helps/teddy
magnet: pulls the teeth out of sharks. They grow back/magnet
broom: sweeps up villains and puts them in front of the door/broom
rope: has never missed with the rope. Once, maybe/rope
donut: rolls faster than a car/donut
plumber: repairs dripping taps in one second/wrench
painter: paints an open door on the wall, and it works/brush
chili: breathes fire after lunch/chili
ice: freezes puddles, soup and bad moods/icecream
whisper: hears a cookie break in the next town/cookie
mirror: shows villains how silly they look/mirror
book: knows everything, but has to look it up first/book
drum: makes the ground shake when dancing/drum
duck: is followed by ducks everywhere/duckling
egg: throws raw eggs exactly into the hat/egg
paper: folds a boat, a plane or a house out of paper/letter
star: carries a small star for dark nights/star
snow: makes a snowball fight in July/snowball
carrot: sees around corners, thanks to all the carrots/carrot
balloon: can blow up a balloon as big as a bus/balloon
spoon: bends spoons with the power of thought. Now nobody can eat soup/spoon
`), WEAK = slash('wet socks/bedtime/the smell of peppermint/stairs/ladders/the word "homework"/being tickled/small dogs/rain on the glasses/a full tummy/long lines/pigeons/a loose shoelace/its own cape in the door/math/warm milk with skin/mom calling/elevators/hiccups/Mondays/hats that are too big/clapping at the wrong time/cotton candy/mirrors/soft pillows'), SAVED = slash('a cat from a tree. The cat had wanted to be there/the whole town, by mistake/a birthday/the last bus/a grandmother from a boring party/the soup/the soccer game, in the 89th minute/a mouse from a cheese shop/a king from the hiccups/seven sausages/a snail from the road. It took all day/the moon. At least it says so/a sandcastle from the sea/a wedding, with glue/the school trip/a bee from a lemonade bottle/the neighbour\'s Wi-Fi/an elephant from a trampoline/nobody yet, but it will/the mayor\'s pants/a goldfish from boredom/the weekend');
    const HNAME = { sneeze: 'Sneeze', noodle: 'Noodle' };
    album({ id: 'c-hero', icon: '🦸', name: '100 Superheroes', about: 'Strange powers, small weaknesses and very big capes.', sub: 'Powers, weak points, and what they have saved', colours: ['#b91c1c', '#60a5fa'], keys: 'collection 100 superheroes hero heroes', books: books(`
100 Superheroes Nobody Knows | city
100 Kitchen Heroes | kitchen restaurant
100 School Heroes | classroom playground
100 Heroes of the Night | street haunted | | night
100 Animal Heroes | forest meadow
100 Heroes of the Seven Seas | beach shipdeck
100 Heroes of Winter | snow
100 Space Heroes | space spaceship moon
100 Farm Heroes | farm
100 Heroes for Small Problems | livingroom bathroom
100 Heroes of Yesterday | museum village
100 Heroes of Tomorrow | factory lab
100 Jungle Heroes | jungle
100 Heroes on Vacation | island beach
100 Heroes Who Are a Little Late | station street
100 Desert Heroes | desert
100 Heroes of the Circus | circus
100 Heroes in Their Underpants | bedroom city
100 Castle Heroes | castle castlehall
100 Heroes on the Roof | city sky`),
        start: (r) => ({ p: bag(r, Object.keys(POWER)), weak: bag(r, WEAK), saved: bag(r, SAVED), kind: bag(r, words('cat dog mouse bear frog cow pig penguin kid girl boy man woman grandma grandpa monkey owl rabbit fox turtle hamster robot sloth hedgehog duck koala tiger elephant raccoon snail')), col: bag(r, COLOURS), a: bag(r, HERO1) }),
        entry(r, k, c, b) { const key = c.p(), row = POWER[key], item = row[row.length - 1], does = row.slice(0, -1).join('/'), kind = c.kind(), col = c.col(), name = `${c.a()} ${big(key)}`, face = pick(r, words('proud cool happy strong wink smug laugh')); return { title: name, scene: { set: pick(r, b.sets), time: b.more[0], seed: floor(r() * 1e6), shot: r() < 0.4 ? 'low' : undefined, who: [{ id: 'a', kind, pose: r() < 0.25 ? 'hips' : holds(r, item), face, item, wear: { cape: col, mask: true }, at: 'c' }], things: [], fx: r() < 0.3 ? [{ name: pick(r, ['stars', 'speed', 'sparkle']), on: 'a' }] : [] }, text: `${name} ${does}.`, facts: [['Really', `${an(call(kind))} from next door`], ['Weak point', c.weak()], ['Has saved', c.saved()], ['Cape', colourName[col]]], stars: scoreOf(r, face, { Strong: (f) => (f === 'strong' ? 10 : 6), Fast: () => 6, Brave: (f) => (f === 'proud' ? 9 : 6), Clever: (f) => (f === 'smug' ? 9 : 5) }) }; } });

    // ----- 100 ghosts
    const GH1 = slash('Broken Cookie/Left Slipper/Cold Soup/Squeaky Stair/Lost Homework/Empty Fridge/Third Floor/Dripping Tap/Old Piano/Forgotten Umbrella/Burnt Toast/Missing Button/Long Hallway/Slow Clock/Dusty Lamp/Rusty Key/Single Sock/Last Cookie/Open Window/Silent Bell/Wrong Door/Yellow Wallpaper/Crooked Picture/Tuesday/Wet Towel/Snoring King/Seventh Cupboard/Loose Carpet/Bent Spoon/Quiet Library/Cold Bath/Torn Ticket/Little Teapot/Locked Basement/Half Pizza/Foggy Morning/Green Curtain/Melted Candle/Sleepy Owl/Lonely Glove/Wobbly Chair/Unposted Letter/Thin Wall/Boring Speech/Blue Bottle/Old Elevator/Lost Ball/Warm Milk/Secret Drawer/Hollow Tree'), GH2 = slash('Whispering/Giggling/Polite/Sneezing/Hungry/Dancing/Singing/Tired/Invisible/Curious/Clumsy/Friendly/Forgetful/Late/Shy/Noisy/Dusty/Noble/Bored/Tidy/Flying/Snoring/Lost/Cold/Nosy/Slow'), HAUNT = slash('It rattles its chains, but quietly, because of the neighbours./It goes through every wall, except the one with the poster./It appears at midnight and apologizes for the late hour./It says "boo" and then "bless you."/It moves the furniture by exactly one centimetre./It switches the light on and off until somebody claps./It is afraid of people and hides from us./It reads over your shoulder and turns the page too early./It hides the key and then helps you look for it./It opens the door, although it can walk through it./It wails beautifully. On Sundays it has a choir./It blows out candles and then feels sorry./It has been looking for its glasses for 300 years./It counts sheep, but it cannot sleep, because it is a ghost./It makes the stairs creak, and it does it well./It leaves wet footprints and has no feet./It eats the jam and says that it was the cat./It only haunts by appointment./It sighs behind the curtain until you ask what is wrong./It wears a new sheet every Friday./It writes "BOO" on the mirror, with a mistake in it./It tells ghost stories and frightens itself./It floats, but not very high. It is afraid of heights./It knocks three times. Nobody knows why three./It turns the pictures around so that they can sleep./It warms its hands at your tea.'), SINCE = slash('1066, or 1067/last Thursday/the invention of the spoon/its granny was a ghost, too/the great flood in the bathroom/a very long time. It has stopped counting/1888, in the evening/the day the cake fell down/it missed the last bus/the king forgot to say goodnight');
    album({ id: 'c-ghost', icon: '👻', name: '100 Ghosts', about: 'They are more afraid of you than you of them.', sub: 'Where they haunt, since when, and how loud', colours: ['#312e81', '#c7d2fe'], keys: 'collection 100 ghosts ghost spooky', books: books(`
100 Ghosts of the Old Castle | castlehall dungeon
100 Ghosts of the Haunted House | hauntedhouse
100 Bathroom Ghosts | bathroom
100 Ghosts at School | classroom
100 Ghosts of the Library | library
100 Kitchen Ghosts | kitchen
100 Ghosts of the Museum | museum
100 Ghosts on Board | shipdeck
100 Forest Ghosts | darkforest
100 Ghosts of the Theatre | stage
100 Ghosts of the Last Train | train station
100 Ghosts of the Lighthouse | island beach
100 Snow Ghosts | snow icecave
100 Desert Ghosts | desert pyramids
100 Ghosts of the Supermarket | shop
100 Ghosts Who Are Still Learning | bedroom hauntedhouse
100 Ghosts of the Circus | circus
100 Ghosts of the Village | village street
100 Ghosts of the Deep Cave | cave crystalcave
100 Ghosts With Hats | graveyard haunted`),
        start: (r, b) => ({ of: bag(r, GH1), adj: bag(r, GH2), does: bag(r, HAUNT), since: bag(r, SINCE), mood: bag(r, words('happy laugh sad sleep shy proud silly wow scared evil hmm yum dizzy cool')), item: bag(r, words('candle lantern key book teapot umbrella bell sock mirror clock letter cookie teddy spoon toothbrush pillow broom crown guitar').filter((k) => HABIT[k] || k === 'spoon')), hats: /Hats/.test(b.title) ? 1 : 0.3, col: bag(r, words('#ffffff #e0e7ff #dbeafe #dcfce7 #fce7f3 #fef9c3 #ede9fe #cffafe')) }),
        entry(r, k, c, b) { const face = c.mood(), item = r() < 0.6 ? c.item() : undefined, name = r() < 0.6 ? `The Ghost of the ${c.of()}` : `The ${c.adj()} Ghost of the ${c.of()}`, n = r() < 0.16 ? 2 : 1; return { title: name, scene: { set: pick(r, b.sets), time: r() < 0.6 ? 'night' : 'evening', seed: floor(r() * 1e6), who: range(n).map((i) => ({ id: 'g' + i, kind: 'ghost', c: c.col(), pose: item && !i ? holds(r, item) : pick(r, words('fly cheer wave scared think')), face, item: i ? undefined : item, hat: r() < c.hats ? pick(r, HATS1) : undefined, at: n === 1 ? 'c' : ['l', 'r'][i], size: i ? 0.65 : 0.85 + r() * 0.35 })), things: [], fx: [] }, said: r() < 0.45 ? says('g0', pick(r, ['Boo!', 'Boo. Please.', 'BOOOO!', 'Woo-hoo-hoo!', 'Boo? Was that good?', 'Excuse me, where is the door?', 'I am a bed sheet. Honest!', 'Whooooo ... am I?', 'Moo! No. Boo!']), r() < 0.4) : [], text: item && r() < 0.5 ? pick(r, HABIT[item]) : c.does(), facts: [['A ghost since', c.since()], ['Comes at', pick(r, ['midnight', 'five past midnight. It is often late', 'half past three', 'teatime', 'every full hour', 'noon. It is afraid of the dark'])], ['Goes away when', pick(r, ['you sing', 'you say please', 'the rooster crows', 'you give it a blanket', 'you laugh', 'the light goes on', 'you yawn', 'nobody is at home', 'you tell it a joke'])]], stars: scoreOf(r, face, { Scary: (f) => (f === 'evil' ? 9 : /shy|scared|sleep/.test(f) ? 1 : 4), Loud: () => 5, Friendly: (f) => (/happy|laugh|shy/.test(f) ? 9 : 5), See_through: () => 8 }).map(([k1, n1]) => [k1.replace('_', '-'), n1]) }; } });

    // ----- 100 dragons
    const BREATH = { fire: ['fire', 'breathes real fire. Please keep your marshmallows ready'], bubbles: ['soap bubbles', 'breathes soap bubbles. After the fight everybody is clean'], confetti: ['confetti', 'breathes confetti and is invited to every party'], notes: ['music', 'breathes music. On bad days it is a trumpet'], hearts: ['little hearts', 'breathes hearts. Knights do not know where to look'], steam: ['steam', 'breathes steam and irons shirts with it'], ice: ['ice', 'breathes ice. In summer it has many friends'], smoke: ['smoke', 'breathes only smoke. It is still practising'], stars: ['stars', 'breathes stars, and they stay on the ceiling'], sparkle: ['glitter', 'breathes glitter. You will find it for years'], flies: ['bad air', 'has very bad breath. Please brush, dragon'], coins: ['gold coins', 'breathes gold coins. Everybody wants to be attacked'], petals: ['flowers', 'breathes flowers and has hay fever'] }, DR1 = words('Smogg Igni Fizz Draco Ember Scorch Puff Krazz Zor Vol Fafn Glim Tarr Moss Rubb Skal Bronz Thorn Zephy Burr'), DR2 = words('ax or ella ino us wing claw tooth tail drake ina oth ibald scale snout horn heart belly eye toe'), GUARD = slash('a chest full of buttons/the last piece of cake/a princess who does not want to be saved/a hot-water bottle/three eggs and a spoon/a library/nothing. It just likes to sit there/its grandmother\'s teapot/a lemonade spring/a mountain of socks/the secret recipe for pancakes/a parking lot/all lost umbrellas/a golden toilet/its own tail/the neighbour\'s hedge/a comic collection/a piano that nobody can play/an ice cream truck/a pile of homework');
    BREATH.fire[1] = 'breathes real fire. Very useful for toast';
    const DNAMES = DR1.filter((n) => n !== 'Smogg' && n !== 'Draco' && n !== 'Fafn').concat(words('Smoul Drag Flam Quill'));
    album({ id: 'c-dragon', icon: '🐉', name: '100 Dragons', about: 'What comes out when they cough? Not always fire.', sub: 'What they breathe, what they guard, and how tame they are', colours: ['#166534', '#f97316'], keys: 'collection 100 dragons dragon', books: books(`
100 Dragons of the High Mountains | mountain cliff
100 Castle Dragons | castle castlehall
100 Cave Dragons | cave crystalcave
100 Dragons for Beginners | meadow village
100 Ice Dragons | snow icecave
100 Dragons of the Hot South | lava desert
100 Water Dragons | underwater river
100 Garden Dragons | garden
100 Dragons Who Go to School | classroom
100 House Dragons | livingroom kitchen
100 Forest Dragons | forest darkforest
100 Cloud Dragons | clouds sky
100 Dragons on Vacation | beach island
100 City Dragons | city street
100 Dragons With Bad Breath | village dungeon
100 Very Small Dragons | meadow toyroom
100 Dragons From Candyland | candyland
100 Dragons Behind the Moon | moon alienland
100 Dragons of the Jungle | jungle waterfall
100 Dragons Who Love Knights | castle stadium`),
        start: (r) => ({ br: bag(r, Object.keys(BREATH)), guard: bag(r, GUARD), col: bag(r, COLOURS), mood: bag(r, words('happy laugh proud angry evil silly love wow sleep shy cool yum smug')) }),
        entry(r, k, c, b) { const br = c.br(), face = c.mood(), col = c.col(), name = pick(r, DNAMES) + pick(r, DR2), small = /Small/.test(b.title), size = small ? 0.55 + r() * 0.25 : 0.8 + r() * 0.75; return { title: `${name} the ${MOOD[face][0]}`, scene: { set: pick(r, b.sets), seed: floor(r() * 1e6), weather: br === 'petals' ? 'petals' : undefined, who: [{ id: 'a', kind: 'dragon', c: col, pose: pick(r, words(MOOD[face][1])), face, size, at: 'c', dir: br === 'fire' ? '>' : undefined, hat: r() < 0.2 ? pick(r, HATS1) : undefined }], things: [], fx: br === 'petals' ? [] : br === 'fire' ? [{ name: br, at: [1.05 * size, 0.42 * size, 0.3] }] : [{ name: br, on: 'a' }] }, text: `${name} ${BREATH[br][1]}.`, facts: [['Breathes', BREATH[br][0]], ['Colour', colourName[col]], ['Guards', c.guard()], ['Wings', pick(r, ['two', 'two, both left', 'two, but it prefers to walk', 'very small ones', 'yes, and it is proud of them'])]], stars: scoreOf(r, face, { Wild: (f) => (/angry|evil/.test(f) ? 9 : 4), Clever: (f) => (f === 'smug' ? 9 : 6), Hot: () => (/fire|steam/.test(br) ? 9 : br === 'ice' ? 1 : 4), Tame: (f) => (/love|shy|happy|sleep/.test(f) ? 9 : 4) }) }; } });
    // ---------- Jokes: question | answer. The picture shows who is in the joke ----------
    const JOKES = {
        animals: `
Why does the cow wear a bell?|Because her horns do not work.
What does a cat say after a big meal?|I feel purr-fect.
Why do bees hum?|Because they have forgotten the words.
What is black and white and goes round and round?|A penguin in a washing machine.
Why did the snail paint an S on its car?|So that everybody says: look at that S-car go!
Which animal is always late?|The slow-th.
What do you call a sleeping bull?|A bulldozer.
Why can elephants not use computers?|They are afraid of the mouse.
Where do sheep get their hair cut?|At the baa-baa shop.
What do you get when a chicken lays an egg on a roof?|An egg roll.
Why did the duck get detention?|It kept quacking jokes.
What does a frog order in a restaurant?|French flies.
Why are fish so clever?|They are always in schools.
How does a hedgehog hug?|Very, very carefully.
What do you call a pig who does karate?|A pork chop.
What is a cat's favourite colour?|Purr-ple.
Why did the owl say "tweet, tweet"?|It did not give a hoot.
What time is it when an elephant sits on your fence?|Time for a new fence.
Why does a giraffe have a long neck?|Because its feet smell.
What do you give a sick bird?|Tweet-ment.
Why did the crab never share its toys?|It was a little shellfish.
What do you call a bear with no teeth?|A gummy bear.
Why was the rabbit so happy?|Somebody bunny loved him.
How do you stop a bull from charging?|You take away its phone charger.
What goes tick-tock, woof-woof?|A watchdog.
Why do hens never pay in restaurants?|They only have a small bill.
What is worse than finding a worm in your apple?|Finding half a worm.
Why did the monkey like the banana?|Because it had appeal.
What is a horse's favourite sport?|Stable tennis.
Two ants stand in front of an elephant. What does one say?|"Shall we fight?" "No," says the other, "it is all alone."
What did the dog say when it sat on sandpaper?|Rough! Rough!
Which bird works on a building site?|The crane.
What does a parrot with an umbrella say?|Polly wants to be dry.
Why do cows never have money?|The farmer milks them dry.
What do you call an owl that does magic tricks?|Hoo-dini.
What does a mouse do in the evening?|It squeaks to its friends.
Why did the turtle cross the road?|To get to the shell station.
What do you call a crocodile in a vest?|An investi-gator.
How do you know that there is an elephant in the fridge?|There are footprints in the butter.
Why does the flamingo stand on one leg?|If it lifted that one too, it would fall over.
What is the kangaroo's favourite drink?|Anything with hops in it. Juice, for example!
Why did the seal go to the dentist?|One of its seals was loose.
What did the caterpillar say to the leaf?|You are what I eat.
What is small, red and whispers?|A hoarse radish. And a very quiet ladybug.
Why do penguins not fly?|The tickets are too expensive.
What did the shark say after eating a clown fish?|This tastes a little funny.
Why are leopards so bad at hiding?|They are always spotted.
What do you call a lazy baby kangaroo?|A pouch potato.
What does the spider do on the computer?|It makes a web page.
Which snake is good at math?|The adder.`,
        school: `
Teacher: Where is your homework?|It is at home. That is why it is called homework.
Why did the pencil go to bed?|It was worn down to a point.
Why was the math book so sad?|It had too many problems.
What is the longest word?|Smiles. There is a mile between the first and the last letter.
Why did the teacher wear sunglasses?|Because her class was so bright.
What did zero say to eight?|Nice belt!
Teacher: Name five animals from Africa.|Four lions and a zebra.
Why is six afraid of seven?|Because seven eight nine.
What flies around school at night?|The alpha-bat.
Teacher: You missed school yesterday.|Not very much, to be honest.
Why did the clock go to the principal?|It was tocking too much.
What is a snake's favourite subject?|Hiss-tory.
Teacher: How do you spell "mouse"?|M, O, U, S. "And what is at the end of it?" A tail!
Why did the boy take a ladder to school?|He wanted to go to high school.
What did the paper say to the pencil?|Write on!
Why do magicians do well at school?|They are good at trick questions.
Which school does an ice cream man go to?|Sundae school.
Teacher: I hope I did not see you copying.|I hope so, too!
Who is the king of all school supplies?|The ruler.
Why did the student eat his homework?|The teacher said that it was a piece of cake.
What is the difference between a teacher and a train?|One says: spit out that gum. The other says: chew, chew!
Why do teachers have to be good swimmers?|They test the water before they jump into a subject.
Teacher: Why are you doing your math on the floor?|You said I should do it without tables.
What did one book say to the other?|Can I check you out?
Why was the broom late for school?|It over-swept.
What food do math teachers eat?|Square meals. And pi.
Teacher: What is H2O?|H, I, J, K, L, M, N, O! H to O!
How do bees get to school?|On the school buzz.
Why was the globe so dizzy?|All day long it was going round and round.
What object is always sharp in class, but never clever?|A pair of scissors.
Teacher: If I had six oranges in one hand and seven in the other, what would I have?|Very big hands!
Why did the computer go to the nurse?|It had a virus.
Why did the music teacher need a ladder?|To reach the high notes.
What did the glue say in class?|I am stuck.
Teacher: Can you say something in the past?|You already have.
Why did the triangle feel sorry for the circle?|Because it was pointless.
What does a book do in winter?|It puts on a jacket.
Why was the clock in the cafeteria always slow?|It always went back four seconds.
Teacher: Why is your homework in your dad's handwriting?|I borrowed his pen.
Why did the phone feel lonely?|Nobody ever called it back.`,
        food: `
What do you call cheese that is not yours?|Nacho cheese.
Why did the banana go to the doctor?|It was not peeling well.
What is orange and sounds like a parrot?|A carrot.
Why did the tomato turn red?|It saw the salad dressing.
What do you give a sick lemon?|Lemon-aid.
Why did the cookie go to the nurse?|It felt crumbly.
What kind of nuts always have a cold?|Cashews!
Why do we never tell secrets in a corn field?|There are too many ears.
What does a nosy pepper do?|It gets jalapeno business.
What did the egg say to the frying pan?|You crack me up.
Why did the melon jump into the lake?|It wanted to be a watermelon.
What is a scarecrow's favourite fruit?|Straw-berries.
How do you repair a broken tomato?|With tomato paste.
Why did the donut go to the dentist?|It needed a filling.
What is yellow and dangerous?|A shark in custard.
What do you call a sad strawberry?|A blue-berry.
Why was the soup so expensive?|There were carrots in it. Twenty-four of them.
What do you get when you cross a snowman and a baker?|Frosty the dough-man.
Waiter, there is a fly in my soup!|Do not worry, the spider on the bread will get it.
Waiter, what is this fly doing in my soup?|It looks like swimming.
Waiter, my plate is wet!|That is the soup, sir.
Waiter, will my pizza be long?|No, sir, it will be round.
What do elves make sandwiches with?|Shortbread.
Why did the potato win the race?|It was a baked one, fresh from the oven: too hot to stop.
What does a cloud eat for breakfast?|Fog-flakes.
Why should you never tell a joke to an egg?|It might crack up.
What is the best thing to put into a pie?|Your teeth.
What did one plate say to the other?|Dinner is on me.
Why did the orange stop in the middle of the hill?|It ran out of juice.
What kind of key opens a banana?|A mon-key.
What is green and sings?|Parsley with a microphone.
Which cheese is made backwards?|Edam. Read it from the right!
Why do mushrooms get invited to every party?|They are fun-guys.
What did the baby corn ask?|Where is pop corn?
Why did the grape stop in the road?|It ran out of juice, too.
What do you call a fake noodle?|An im-pasta.
Which vegetable needs a plumber?|The leek.
What did the butter say to the bread?|I am on a roll.
Why was the cucumber angry?|It was in a pickle.
What is a pretzel's favourite dance?|The twist.
Doctor, I have a strawberry growing out of my head!|I will give you some cream for it.
What does bread do on vacation?|It loafs around.
What kind of room can you eat?|A mush-room.
Why does the chocolate never win at hide and seek?|It always melts under pressure.
How do you make a milk shake?|You frighten the cow.`,
        monsters: `
What does a ghost eat for dessert?|I scream.
Why did the skeleton not go to the party?|It had no body to go with.
What is a vampire's favourite fruit?|A neck-tarine.
Why are ghosts bad liars?|You can see right through them.
What do you do with a green monster?|You wait until it is ripe.
Which room does a ghost not need?|A living room.
Why did the monster eat the lamp?|It wanted a light meal.
What is the monster's favourite game?|Swallow the leader.
How do you make a skeleton laugh?|You tickle its funny bone.
What does a ghost wear when it rains?|Boo-ts.
Why do witches ride on brooms?|The cords of vacuum cleaners are too short.
What do you call a witch at the beach?|A sand-witch.
How do monsters like their eggs?|Terri-fried.
Why did the zombie stay at home?|He felt rotten.
What did the mother ghost say to the baby ghost?|Do not spook until you are spooken to.
Why do dragons sleep in the daytime?|So that they can fight knights.
What do you get when you cross a monster with a parrot?|I do not know. But when it speaks, you listen!
What is a mummy's favourite music?|Wrap.
Why did the mummy have no friends?|It was too wrapped up in itself.
Where do baby ghosts go during the day?|To the day-scare centre.
What do you say to a monster with two heads?|Bye-bye!
Why was the monster never hungry?|It was always goblin.
What does a polite monster say?|Pleased to eat you.
Why did the yeti go to school?|It wanted to be a cool student.
How does a ghost unlock a door?|With a spoo-key.
What is a ghost's favourite ride?|The roller-ghoster.
Why did the cyclops close his school?|He only had one pupil.
Which monster is the best dancer?|The boogie man.
What does a skeleton order in a restaurant?|Spare ribs.
Why does nobody dance with the vampire?|He is a pain in the neck.
What is green and goes up and down in the dark?|A frog in an elevator without a light.
How do you greet a monster with three heads?|Hello, hello, hello!
What did the skeleton say to the puppy?|Hands off, I need that bone!
What kind of dog does a vampire have?|A bloodhound. But it is very sweet.
Why do ghosts love elevators?|They lift their spirits.
What do you call two witches who live together?|Broom mates.
Why did the troll put his bed in the fireplace?|He wanted to sleep like a log.
What do little monsters read before they sleep?|Boo-ks.
What happens when a ghost gets lost in the fog?|It is mist.
Which ghost stands in the soccer net?|The ghoul-keeper.`,
        space: `
How does an astronaut cut his hair?|Eclipse it.
Why did the sun go to school?|To get brighter.
How do you organize a party in space?|You planet.
What do you do when you see a green man?|You cross the road.
Why did the robot go on vacation?|It had to recharge its batteries.
What is an astronaut's favourite key?|The space bar.
Why was the robot so angry?|People kept pushing its buttons.
What does an alien put on its bread?|Space jam.
Where do astronauts park?|At the parking meteor.
Why did the moon not finish its dinner?|It was full.
What kind of music do planets sing?|Nep-tunes.
What does a robot call its parents?|Mom and data.
How does the man in the moon hold up his pants?|With an asteroid belt.
Why did the alien throw salt into the sky?|It wanted to season the Milky Way.
What do robots eat between meals?|Micro chips.
What do you call a tick on the moon?|A luna-tick.
Which planet is like a circus?|Saturn. It has three rings.
Why does nobody like the restaurant on the moon?|There is no atmosphere.
What is the fastest thing in the world?|Milk. It is pasteurized before you see it.
Why did the rocket lose its job?|It got fired.
How does a robot drink its tea?|With one bolt of sugar.
Why was the computer cold?|It had left its windows open.
What did the big star say to the little star?|You are too young to go out at night.
What is soft and sweet and comes from Mars?|A martian-mallow.
How do aliens keep their pants up?|They do not wear any.
Why did the robot cross the road?|It was programmed by the chicken.
What time do astronauts eat?|At launch time.
Why do robots make bad soccer players?|They kick up sparks.
What did the alien say to the garden?|Take me to your weeder.
Why did the comet go to the hairdresser?|Its tail was too long.
How many ears does an astronaut have?|Three: a left ear, a right ear and a final front-ear.
What do you call a robot that always takes the long way?|A ro-bit late.
How do you put a baby alien to sleep?|You rocket.
Why did the satellite get invited everywhere?|It always came around.
What sits in space and quacks?|An astro-duck.`,
        pirates: `
How much does it cost a pirate to have his ears pierced?|A buck an ear.
Why does it take pirates so long to learn the alphabet?|They get stuck at C.
Where does the pirate captain buy his hook?|In the second-hand shop.
What is a pirate's favourite letter?|You think it is R, but it is the C!
Why are pirates called pirates?|Because they arrrr.
Why did the pirate bury an egg?|Because eggs marks the spot.
What lies at the bottom of the sea and shivers?|A nervous wreck.
Why could the pirate not play cards?|He was standing on the deck.
What did the ocean say to the pirate?|Nothing. It just waved.
How do sailors say hello?|They make waves.
Which vegetable is not allowed on board?|The leek.
Why did the sailor bring soap?|In case he was washed up on an island.
What did the pirate say on his eightieth birthday?|Aye, matey.
How do you know that you are a pirate?|You just arrr.
What do you call a pirate with two eyes, two hands and two legs?|A beginner.
Why was the pirate such a good boxer?|He had a mean left hook.
What has eight arms and eight clocks?|An octopus that is never late.
What is a pirate's favourite food?|Fish and ships.
Why did the ship blush?|It saw the ocean's bottom.
What do you get when you throw a million books into the sea?|A title wave.
Why did the parrot sit on the captain's shoulder?|His head was already taken by the hat.
How does a crab call its friends?|On its shell phone.
What is the pirate's favourite subject?|Arrrt.
Why did the fish not want to play tennis?|It was afraid of the net.
What do sea monsters eat for lunch?|Potato ships.
How do you make an octopus laugh?|With ten tickles. Eight would do.
What did the sea say to the beach?|Nothing. They have been waving for years.
Why did the pirate take cough syrup?|He had a cold in his treasure chest.
Where do fish keep their money?|In the river bank.
Why are pirates bad singers?|They always hit the high Cs and sink.`,
        knights: `
Why was the knight always tired?|He worked the night shift.
What do you call a knight who is afraid to fight?|Sir Render.
How do you find a princess?|You follow the foot prince.
Why did the king go to the dentist?|To get his teeth crowned.
Where was the king crowned?|On the head.
What do you call a mosquito in a tin suit?|A bite in shining armour.
Why did the knight need an umbrella?|It was raining cats, dogs and arrows, and he was afraid of rust.
What did the dragon say when he saw a knight in armour?|Oh no, not canned food again!
Why did the queen draw straight lines?|Because she was the ruler.
What do you call a knight who always gets lost?|Sir Wander-a-lot.
Why did the knight carry a can opener?|He wanted to change into his pyjamas.
Why did the prince bring a ladder to the ball?|He had heard that it was for high society.
What do you get when you cross a dragon with a snowman?|A puddle.
Which king loved fractions?|Henry the One-Eighth.
Who invented the round table?|Sir Cumference.
Why did the dragon spit out the clown?|He tasted funny.
How does a dragon say goodnight?|With a warm "good knight."
Why do knights like to camp?|They love a good knight under the stars.
Why did the horse stop at the castle gate?|It wanted to say neigh to the king.
What does the king drink when he is cold?|Royal-tea.
How does the wizard know what time it is?|He wears a witch-watch.
Why was the sword so good at jokes?|It always had a point.
What is the difference between a throne and a chair?|About ten metres of red carpet.
Why did the dragon become a cook?|He could grill anything with a sneeze.
Where do knights learn to fight?|In knight school. In the evening, of course.
What did the shield say to the sword?|I am always covering for you.
Why did the jester bring a ladder?|To tell jokes on a higher level.
What do you call a dragon at the North Pole?|A very good heater.
Why was the princess so bad at soccer?|She always ran away from the ball.
Which shoes does the frog prince wear?|Open-toad sandals.`,
        cubes: `
Why did the cube go to school?|To get a little sharper at the corners.
What did the red side say to the blue side?|We are always just around the corner from each other.
Why is a cube never lost?|It always knows which side it is on.
What does a cube say after a party?|I am completely mixed up.
Why did the cube win the race?|It was the best at every turn.
What is a cube's favourite dance?|The twist.
Why do cubes make good friends?|They stand by you on all six sides.
What did the 2x2 say to the 7x7?|Wow! What do you eat for breakfast?
Why did the cube see a doctor?|It had a bad corner cut.
How do cubes say goodbye?|See you around the corner!
Why was the cube so calm?|It takes one turn at a time.
What do you call a cube that loses its stickers?|A sticky situation.
Why do cubers love the merry-go-round?|They never miss a turn.
Which music do cubes like?|Block music.
What does a cube eat?|Square meals.
Why did the pyramid feel left out at the cube party?|It was one side short. Two, actually.
What do you call a frozen cube?|An ice cube.
Why did the timer cry?|Everybody always told it to stop.
How does a cube travel?|Around the block.
Why was the cube bad at secrets?|It always turned to somebody.
What did the white cross say to the yellow one?|We are opposites. That is why we never meet.
Why did the cube blush?|Somebody saw its core.
What is worse than a mixed-up cube?|A cube with one twisted corner.
Why did the cube go to bed early?|It had a long day with many turns.
What do you get when you cross a cube and a cow?|Milk in cartons.
How many cubers does it take to change a light bulb?|One. But they want to do it in under ten seconds.
What did the cube say to the ball?|You have no sides. How do you make decisions?
Why did the robot give the cube back?|It had solved it four times while you were asking.
Why did the chicken carry a cube across the road?|To solve it on the other side.
What does a cube wish for on its birthday?|That everything falls into place.`,
        weather: `
What does a cloud wear under its raincoat?|Thunderwear.
What falls in winter, but never gets hurt?|Snow.
What did the tree do when the bank closed?|It started a new branch.
Why did the leaf go to the doctor?|It was feeling green.
How does the ocean say goodbye?|It waves.
What did one volcano say to the other?|I lava you.
What do snowmen eat for breakfast?|Snowflakes.
Why did the flower ride a bicycle?|Its petals were worn out.
Can bees fly in the rain?|Not without their yellow jackets.
What goes up when the rain comes down?|An umbrella.
What do you call a snowman with a sunburn?|A puddle.
How do you know that trees are friendly?|They wave at everybody.
Why do birds fly south?|It is too far to walk.
What did the mountain say to the valley?|Is it me, or are you a bit low today?
What did the big flower say to the little flower?|Hi, bud!
Which side of a tree has the most leaves?|The outside.
What is a tornado's favourite game?|Spin the bottle. And the house.
What is brown and sticky?|A stick.
Why was the snowman looking in the carrot box?|He was picking his nose.
What does the sun drink out of?|Sunglasses.
How do hurricanes see?|With one eye.
What did the thunder say to the lightning?|You go first, I am always late.
What do you call a dinosaur in the rain?|Wet.
Why did the gardener plant a light bulb?|He wanted to grow a power plant.
What does a tree drink?|Root beer.
What season is it when you are on a trampoline?|Spring time!
What did the ground say to the earthquake?|You crack me up.
What do clouds do when they become rich?|They make it rain.
Why did the wind win every game?|It was a breeze.
Why did the mushroom live in a small house?|It did not need mush room.`,
        doctor: `
Doctor, Doctor, I feel like a pair of curtains!|Pull yourself together.
Doctor, Doctor, nobody notices me!|Next, please!
Doctor, Doctor, I think I am a spoon!|Sit there and do not stir.
Doctor, Doctor, I have swallowed a clock!|No cause for alarm.
Doctor, Doctor, I feel like a sheep!|That is baaaad.
Doctor, Doctor, I think I am a bridge!|What has come over you? Two cars, a truck and a bus.
Doctor, Doctor, I see everything double!|"Please sit down on the chair." "Which one?"
Doctor, Doctor, I feel like a ball!|Then bounce over to the front of the line.
Doctor, Doctor, I have a carrot in my ear!|You are not eating properly.
Doctor, Doctor, I think I am a dog!|"How long have you felt like that?" "Since I was a puppy!"
Doctor, Doctor, I keep losing my memory!|"Since when?" "Since when what?"
Doctor, Doctor, I cannot sleep!|Lie on the edge of the bed. You will soon drop off.
Doctor, Doctor, I think I am a bell!|Take these pills. If they do not help, give me a ring.
Doctor, Doctor, I feel like a deck of cards!|I will deal with you later.
Doctor, Doctor, I have become invisible!|I am sorry, I cannot see you now.
Doctor, Doctor, my little brother has eaten my pencil!|Then use a pen until I come.
Doctor, Doctor, I think I am a moth!|"Then you need a different doctor." "I know, but your light was on."
Doctor, Doctor, I feel like an apple!|Come here, I will not bite you.
Doctor, Doctor, I have broken my arm in two places!|Then do not go to those places again.
Doctor, Doctor, I snore so loudly that I wake myself up!|Then sleep in the next room.
Doctor, Doctor, I feel like a race horse!|Take one of these every four laps.
Doctor, Doctor, how do I stop my nose from running?|Put out your foot and trip it up.
Doctor, Doctor, everybody thinks that I tell fibs!|I do not believe it.
Doctor, Doctor, I feel like a garbage can!|Please do not talk trash.
Doctor, Doctor, I have only 59 seconds!|Wait a minute, please.
Doctor, Doctor, I think I am a hen!|"Since when?" "For two years." "Why did you not come earlier?" "We needed the eggs."
Doctor, Doctor, my snoring makes the windows shake!|"Take this." "What is it?" "A pillow for your neighbour."
Doctor, Doctor, I dream of a soccer game every night!|"Take this tonight." "Can I start tomorrow? Tonight is the final!"
Doctor, Doctor, I feel like a burger!|Me too. Let us have lunch.
Doctor, Doctor, I think I need glasses!|You certainly do. This is a bakery.`,
        knock: `
Knock, knock! Who is there? Lettuce. Lettuce who?|Lettuce in, it is cold out here!
Knock, knock! Who is there? Boo. Boo who?|Do not cry, it is only a joke!
Knock, knock! Who is there? Cows go. Cows go who?|No, cows go moo!
Knock, knock! Who is there? Olive. Olive who?|Olive you, too!
Knock, knock! Who is there? Tank. Tank who?|You are welcome!
Knock, knock! Who is there? Justin. Justin who?|Justin time for dinner!
Knock, knock! Who is there? Ice cream. Ice cream who?|Ice cream every time I see a spider!
Knock, knock! Who is there? Orange. Orange who?|Orange you going to open the door?
Knock, knock! Who is there? A broken pencil. A broken pencil who?|Never mind, it is pointless.
Knock, knock! Who is there? Harry. Harry who?|Harry up, it is raining!
Knock, knock! Who is there? Wooden shoe. Wooden shoe who?|Wooden shoe like to hear another joke?
Knock, knock! Who is there? Atch. Atch who?|Bless you!
Knock, knock! Who is there? Canoe. Canoe who?|Canoe come out and play?
Knock, knock! Who is there? Owls say. Owls say who?|Yes, they do!
Knock, knock! Who is there? Nana. Nana who?|Nana your business!
Knock, knock! Who is there? Police. Police who?|Police open the door!
Knock, knock! Who is there? Butter. Butter who?|Butter bring an umbrella, it looks like rain!
Knock, knock! Who is there? Spell. Spell who?|W, H, O!
Knock, knock! Who is there? Cash. Cash who?|No thanks, I like peanuts better.
Knock, knock! Who is there? Turnip. Turnip who?|Turnip the music, I love this song!
Knock, knock! Who is there? Dishes. Dishes who?|Dishes the last knock-knock joke. Nearly.
Knock, knock! Who is there? Figs. Figs who?|Figs the bell, it is broken!
Knock, knock! Who is there? Honey bee. Honey bee who?|Honey bee a dear and get me some juice!
Knock, knock! Who is there? Iva. Iva who?|Iva sore hand from knocking!
Knock, knock! Who is there? Annie. Annie who?|Annie thing you can do, I can do better!
Knock, knock! Who is there? Snow. Snow who?|Snow use. I have forgotten my key.
Knock, knock! Who is there? Luke. Luke who?|Luke through the keyhole and you will see!
Knock, knock! Who is there? Hatch. Hatch who?|Bless you. And again!
Knock, knock! Who is there? Weirdo. Weirdo who?|Weirdo you think you are going?
Knock, knock! Who is there? Cargo. Cargo who?|No, car go beep, beep!`,
        silly: `
What is always in front of you, but you cannot see it?|The future.
What gets wetter the more it dries?|A towel.
What has hands, but cannot clap?|A clock.
What do you call a dinosaur with a big vocabulary?|A thesaurus.
Why did the bicycle fall over?|It was two-tired.
What do you call a boomerang that does not come back?|A stick.
Why can your nose not be twelve inches long?|Then it would be a foot.
What did one wall say to the other?|I will meet you at the corner.
Why did the golfer wear two pairs of pants?|In case he got a hole in one.
What did the traffic light say to the car?|Do not look, I am changing!
Why did the man run around his bed?|He wanted to catch up on his sleep.
What is the best time to go to the dentist?|Tooth-hurty.
Why did the phone wear glasses?|It had lost its contacts.
What do you call a man with a rubber toe?|Roberto.
Why did the picture go to jail?|It was framed.
What has four wheels and flies?|A garbage truck.
What did the left eye say to the right eye?|Between you and me, something smells.
Why was the belt arrested?|It held up a pair of pants.
What did the hat say to the scarf?|You hang around, I will go on ahead.
Why did the toilet paper roll down the hill?|It wanted to get to the bottom.
What did one elevator say to the other?|I think I am coming down with something.
What kind of shoes do spies wear?|Sneakers.
Why are teddy bears never hungry?|They are always stuffed.
Why did the scarecrow win a prize?|He was outstanding in his field.
What do you call a train that sneezes?|Achoo-choo train.
What did the bathtub say to the toilet?|You look a little flushed.
Why did the baker stop making donuts?|He was tired of the hole business.
Why did the boy throw the clock out of the window?|He wanted to see time fly.
What do lawyers wear to work?|Law-suits.
Why did the invisible man say no to the job?|He could not see himself doing it.
What do you call a fairy who never washes?|Nothing. You hold your nose and wave.
What did the mirror say to the dresser?|I see your drawers.
What is big, red and eats rocks?|A big red rock eater.
How do you make seven even?|You take away the S.
What did the digital clock say to grandpa's clock?|Look, grandpa, no hands!
Why was the baby strawberry crying?|Its mom was in a jam.
What do you call somebody without a nose and without a body?|Nobody nose.
Why did the ladder leave home?|It wanted to step out.
What is a tree's least favourite month?|Sep-timber.
Why did the balloon burst?|It saw a lollipop.`
    };
    // the people and things in the words of a joke: they come into the picture
    const LOOKUP = (() => { let l = null; const more = { cows: 'cow', cats: 'cat', bees: 'bee', ghosts: 'ghost', pirates: 'pirate', pirate: 'pirate', captain: 'pirate', knight: 'knight', knights: 'knight', king: 'king', queen: 'queen', princess: 'queen', prince: 'king', wizard: 'wizard', witch: 'witch', witches: 'witch', astronaut: 'astronaut', astronauts: 'astronaut', dentist: 'doctor', doctor: 'doctor', teacher: 'teacher', waiter: 'cook', baker: 'cook', dinosaur: 'dino', vampire: 'bat', dracula: 'bat', hen: 'chicken', hens: 'chicken', elephants: 'elephant', dragons: 'dragon', mummy: 'mummy', cube: 'cuby', cubes: 'cuby', cubers: 'kid', robots: 'robot', aliens: 'alien', skeleton: 'skeleton', zombie: 'zombie', snowmen: 'snowman', snowman: 'snowman', fish: 'fish', penguins: 'penguin', birds: 'bluebird', bird: 'bluebird', leopards: 'leopard', horse: 'horse', boy: 'boy', man: 'man', gardener: 'man', banana: 'banana', tomato: 'tomato', carrot: 'carrot', carrots: 'carrot', egg: 'egg', donut: 'donut', cookie: 'cookie', orange: 'orange', potato: 'potato', cloud: 'cloud', clouds: 'cloud', sun: 'sun', moon: 'moon', star: 'star', clock: 'clock', pencil: 'pencil', book: 'book', bell: 'bell', computer: 'computer', umbrella: 'umbrella', crab: 'crab', octopus: 'octopus', parrot: 'parrot', seal: 'seal', turtle: 'turtle', frog: 'frog', troll: 'troll', yeti: 'yeti', monster: 'monster', monsters: 'monster', strawberry: 'strawberry', melon: 'watermelon', bicycle: 'bicycle', balloon: 'balloon', phone: 'phone', scissors: 'scissors', lemon: 'lemon', cheese: 'cheese', pizza: 'pizza', soup: 'soup', bread: 'bread', mushroom: 'mushroom', mushrooms: 'mushroom', flower: 'flower', tree: 'leaf', trees: 'leaf', leaf: 'leaf', rocket: 'rocket', satellite: 'telescope', comet: 'meteor', planets: 'planet', planet: 'planet', sword: 'sword', shield: 'shield', broom: 'broom', timer: 'clock', milk: 'milk', chocolate: 'chocolate', corn: 'corn', apple: 'apple', key: 'key', mirror: 'mirror', hat: 'beanie', shark: 'shark', skeletons: 'skeleton', scarecrow: 'scarecrow', volcano: 'volcano', stick: 'broom', train: 'train', ship: 'boat', sailor: 'pirate', robot: 'robot', alien: 'alien', ghost: 'ghost', caterpillar: 'caterpillar', cucumber: 'pickle', plate: 'cookie', ball: 'ball', triangle: 'pizza', trumpet: 'trumpet' }; return (text) => { const w = text.toLowerCase().replace(/'s\b/g, '').replace(/[^a-z' ]/g, ' ').split(/\s+/), K = Art()._in.names(); l = l || Object.assign(Object.fromEntries(Object.keys(K.KINDS).map((k) => [k, k])), more); const out = []; for (const q of w) { const k = l[q] || l[q.replace(/s$/, '')]; if (k && !out.includes(k)) out.push(k); } return out; }; })();
    // people who are an animal or a person with the right clothes
    const DRESSED = { pirate: { kind: 'dog', hat: 'pirate' }, knight: { kind: 'boy', hat: 'knight', item: 'sword' }, king: { kind: 'man', hat: 'crown' }, queen: { kind: 'woman', hat: 'crown' }, wizard: { kind: 'grandpa', hat: 'wizard' }, witch: { kind: 'woman', hat: 'witch', item: 'broom' }, astronaut: { kind: 'kid', hat: 'space' }, doctor: { kind: 'owl', wear: { glasses: true } }, teacher: { kind: 'woman', wear: { glasses: true }, item: 'book' }, cook: { kind: 'pig', hat: 'chef' }, beanie: { kind: 'mouse', hat: 'top' } };
    const SETOF = { animals: words('meadow farm forest garden'), school: ['classroom'], food: words('kitchen restaurant shop'), monsters: words('haunted graveyard hauntedhouse dungeon'), space: words('space moon spaceship alienland'), pirates: words('shipdeck beach island'), knights: words('castle castlehall'), cubes: ['cubeworld', 'stage'], weather: words('meadow snow forest beach'), doctor: ['hospital'], knock: words('street village'), silly: words('livingroom street stage bathroom') };
    // the picture of a joke: who is in it, asking; after the answer somebody laughs
    function jokeScene(r, theme, text, done) { const K = Art()._in.names(), l = LOOKUP(text), who = [], things = []; for (const k of l) { if (who.length === 2) break; const d = DRESSED[k]; if (d) who.push({ ...d }); else if (K.KINDS[k]) who.push({ kind: k }); else if (things.length < 1) things.push({ name: k, at: 'c', size: 1.4 }); } if (theme === 'doctor' && !who.some((p) => p.kind === 'owl')) who.unshift({ ...DRESSED.doctor }); if (!who.length) who.push({ kind: pick(r, words('owl monkey parrot cat dog fox koala penguin raccoon')) }); if (who.length < 2) who.push({ kind: pick(r, words('mouse frog duck hamster rabbit pig dog cat').filter((k) => k !== who[0].kind)), friend: true }); return { set: pick(r, SETOF[theme]), seed: floor(r() * 1e6), who: who.slice(0, 2).map(({ friend, ...p }, i) => ({ id: 'p' + i, ...p, at: ['l', 'r'][i], pose: done ? pick(r, ['giggle', 'jump', 'cheer', 'giggle']) : p.item ? 'hold' : i ? 'think' : pick(r, ['stand', 'wave2', 'hips']), face: done ? 'laugh' : i ? 'hmm' : pick(r, ['happy', 'grin', 'smug']) })), things, fx: done && r() < 0.5 ? [{ name: pick(r, ['stars', 'confetti', 'notes']), on: 'p0' }] : [] }; }
    const JOKELIST = Object.entries(JOKES).flatMap(([theme, s]) => lines(s).map((l) => { const i = l.indexOf('|'); return { theme, q: l.slice(0, i), a: l.slice(i + 1) }; }));
    // which jokes stand in which book: all of its own theme, and then those that stand in the fewest books so far
    const decks = {}; function deckOf(list, themes, name) { if (decks[name]) return decks[name]; const used = new Map(); return (decks[name] = themes.map((theme, i) => { const r = rng(hash(`${name}~${i}`)), own = shuffle(r, list.filter((j) => j.theme === theme)).slice(0, 60), rest = shuffle(r, list.filter((j) => !own.includes(j) && (themes.includes(j.theme) || true))).sort((a, b) => (used.get(a) || 0) - (used.get(b) || 0) || (themes.indexOf(a.theme) <= i ? 0 : 1) - (themes.indexOf(b.theme) <= i ? 0 : 1)).slice(0, 100 - own.length), all = [...own.slice(0, 12), ...shuffle(r, [...own.slice(12), ...rest])]; for (const j of all) used.set(j, (used.get(j) || 0) + 1); return all; })); }
    const JB = [['animals', 'Moo, Baa, Ha Ha Ha!', 'The jokes of the animals'], ['school', 'Jokes for the Back Row', 'Not for teachers. Or only for teachers.'], ['food', 'The Laughing Sandwich', 'Jokes that taste good'], ['monsters', 'Boo! Got You!', 'Jokes from the dark, for laughing in the light'], ['space', 'Jokes From the Moon', 'So good that nobody can hear you laugh'], ['pirates', 'Arrr, That Is Funny!', 'The jokes of the captain'], ['knights', 'Sir Laughalot', 'Jokes with armour on'], ['cubes', 'Funny on All Six Sides', 'Cube jokes and other corners'], ['weather', 'It Is Raining Jokes', 'Sunny, cloudy and very silly'], ['doctor', 'Doctor, Doctor, Ha Ha Ha!', 'Laughing is healthy'], ['knock', 'Knock, Knock! Who Is There?', 'The door that never stops laughing'], ['silly', 'The Silliest Book in the World', 'Please do not read it in church']];
    shelf({ id: 'j-joke', type: 'fun', icon: '😂', name: 'Joke Books', about: 'A question, a little thinking, and then the answer. Careful: tummy ache!', colours: ['#ca8a04', '#f43f5e'], count: JB.length, keys: 'joke jokes funny laugh', make(i) { const [theme, title, sub] = JB[i]; const list = () => { const r = rng(hash(`joke${i}`)); return deckOf(JOKELIST, JB.map((q) => q[0]), 'joke')[i].map((j, k) => { const s = floor(r() * 1e9), text = j.q + ' ' + j.a; return { t: 'ask', head: `Joke ${k + 1}`, q: j.q, a: j.a, label: pick(r, ['🤔 I give up!', '😂 Tell me!', '🥁 And now?', '👀 The answer!']), scene: jokeScene(rng(s), j.theme, j.q, false), after: jokeScene(rng(s), j.theme, j.q + (/^Knock/.test(j.q) ? '' : ''), true), text0: text }; }); }; const c = list; return { title, sub, get cover() { return { ...c()[0].after, air: 0.05 }; }, pages: () => [{ t: 'cover' }, ...c(), { t: 'end' }] }; } });
    // ---------- Riddles: who am I? Three clues, and the picture comes with the answer. name: clue / clue / clue / clue ----------
    const CLUES = table(`
cat: I sleep sixteen hours a day./I always land on my feet./I have whiskers, but no beard./I sing at night, and nobody likes it.
dog: I bring you a stick, and you throw it away again./My tail tells you how I feel./I bark, but only out of love./Cats run away from me. Some cats.
bear: I sleep through the whole winter./I love honey, but the bees do not love me./I am big and brown and good at climbing./There is a small one of me in many beds.
polarbear: I live where everything is white./I swim in ice water without a coat./I am white, but my skin is black./I have never met a penguin. We live at opposite ends.
panda: I am black and white, but I am not a zebra./I eat bamboo all day long./I have dark rings around my eyes, although I sleep well./I live in China.
koala: I live in a tree and eat only its leaves./I look like a bear, but I am not one./I sleep even longer than a cat./I live in Australia.
rabbit: I have long ears and a short tail./I hop through the meadow./Magicians pull me out of a hat./I like carrots. At least that is what people say.
fox: I have a red coat and a bushy tail./In stories I am always clever./I live in a den./The goose should not trust me.
wolf: I howl at the moon./In stories I am always the bad one./The dog is my relative./I live in a pack.
pig: I love a bath, but in mud./My tail is curly./I say oink./People put their money into me.
cow: I give milk, but no chocolate milk./I have four parts in my stomach./I say moo./I am at work all day, and I only chew.
sheep: You wear my coat in winter./You count me when you cannot sleep./I say baa./I go to the hairdresser once a year.
goat: I have a beard, but no razor./I climb on rocks and eat everything./I say meh./My baby is called a kid.
horse: I wear iron shoes./I can sleep standing up./I say neigh./A knight sits on me.
unicorn: I look like a horse, but I am not one./I have something on my forehead./Nobody has ever caught me, because I live in stories./I like rainbows.
zebra: I look like a horse in pyjamas./My stripes are different from everybody else's./I live in Africa./I am black and white.
giraffe: I look down on everybody./I can clean my ears with my tongue./My neck is longer than you are./I eat the leaves that nobody else can reach.
elephant: My nose is an arm./I never forget./My ears are as big as sails./I am the heaviest animal on land.
rhino: I have a horn on my nose./My skin looks like armour./I am very heavy and very fast./I do not see well, but that is your problem.
lion: They call me the king of the animals./I have a big mane./I roar so loudly that you hear it for miles./I sleep all day, and she goes hunting.
tiger: I am the biggest cat./I wear stripes./I like to swim, although I am a cat./I live in Asia.
leopard: I have many spots and cannot wash them off./I carry my dinner up into a tree./I am a cat, but do not stroke me./I am a master of hiding.
monkey: I swing through the trees./I like bananas./I have hands at the ends of my legs./I look a bit like your uncle.
gorilla: I drum on my own chest./I am very strong and very gentle./I build a new bed of leaves every evening./I am the biggest ape.
sloth: I hang upside down and like it./I am so slow that plants grow on me./I climb down once a week./Hurry? What is that?
mouse: I am small and like cheese. Or so they say./The cat is interested in me./There is one beside the computer./I live in a hole in the wall.
hamster: I run in a wheel and never arrive./I carry my lunch in my cheeks./I wake up when you go to bed./I live in a house of straw in your room.
squirrel: I bury nuts and forget where./My tail is my blanket./I jump from tree to tree./In autumn I have no time.
hedgehog: I have thousands of needles, but I cannot sew./When I am afraid, I become a ball./I sleep all winter under leaves./Hug me carefully.
raccoon: I wear a mask, but I am no robber. Well, sometimes./I wash my hands and open your garbage./I come at night./My tail has rings.
skunk: Nobody likes to come too near me./I am black and white and you smell me before you see me./I lift my tail as a warning./I need no perfume.
beaver: I cut down trees without an axe./I build dams./My teeth are orange./My tail is flat, like a paddle.
kangaroo: I carry my child in a pocket./I cannot walk backwards./I jump instead of running./I live in Australia.
deer: I wear a tree on my head, but it has no leaves./I am very shy./I lose my crown every winter./I live in the forest.
camel: I carry a mountain on my back./I can go without water for a long time./I walk through the desert./People call me a ship, but I cannot swim well.
bat: I hang upside down and sleep all day./I see with my ears./I can fly, but I am not a bird./I come out in the evening.
seal: I clap with my flippers./I am fast in water and slow on land./I balance balls in the circus of old stories./I bark, but I am not a dog.
frog: First I had a tail, then I got legs./I catch my food with my tongue./I say ribbit./In a fairy tale somebody should kiss me.
turtle: I carry my house with me./I am slow, but I get very old./In a story I win against a hare./I pull my head in when I have had enough.
crocodile: I have many teeth and nobody brushes them./I look like a log in the water./A small bird cleans my mouth./I am older than you think: we knew the dinosaurs.
snake: I have no legs, and still I am fast./I change my skin like a shirt./My tongue has two ends./I say sss.
chameleon: I am green. No, brown. No, yellow./My eyes look in two directions./My tongue is longer than I am./You have probably not seen me.
dino: I lived a long, long time ago./My arms are much too short./You find my bones in the museum./My name means terrible lizard.
dragon: I breathe fire, but I do not smoke./I guard treasure./Knights are afraid of me, and I am afraid of rust./I live in stories.
penguin: I am a bird, but I cannot fly./I wear a black suit every day./I slide on my tummy./I keep the egg on my feet.
owl: I can turn my head nearly all the way around./I am awake when you sleep./They say I am very wise./I say hoo-hoo.
duck: Water runs off my back./I say quack./My feet are paddles./There is a yellow one of me in the bathtub.
chicken: I give you your breakfast./I have wings and still take the stairs./I scratch in the sand./My child knocked its way out.
rooster: I am the alarm clock of the farm./I wear a red comb, but I do not comb my hair./I shout at the sun./I stand on the church tower and turn with the wind.
eagle: I see a mouse from very high up./I build my nest on a rock./I am the king of the air./I am on many coins.
parrot: I say what you say./I am as colourful as a paint box./I sit on the captain's shoulder./I can say hello, but I do not have a phone.
flamingo: I stand on one leg./I am pink because of my food./My knees seem to bend the wrong way./I look like a feather boa with a beak.
ostrich: I am the biggest bird, but I cannot fly./I run faster than you ride your bicycle./My egg makes breakfast for ten./No, I do not put my head in the sand.
shark: My teeth grow back all the time./You see my fin first./I have been in the sea longer than there have been trees./Most of us do nothing to you.
whale: I am the biggest animal that has ever lived./I live in the sea, but I am not a fish./I sing songs that go through a whole ocean./I have a fountain on my head.
dolphin: I sleep with one half of my brain./I jump out of the water for fun./I whistle, and everybody has a name./I live in the sea, but I need air.
octopus: I have eight arms and three hearts./I hide behind a cloud of ink./I can squeeze through a tiny hole./I can hold eight ice creams.
jellyfish: I have no brain, no heart and no bones./I am nearly all water./I float like an umbrella./Do not touch me, it burns.
crab: I walk sideways./I have a pair of scissors on each side./I carry my skeleton outside./You meet me on the beach.
starfish: I have five arms and no head./If I lose an arm, a new one grows./I look like something from the sky, but I live in the sea./I walk on thousands of tiny feet.
seahorse: You cannot ride on me./In my family the father has the babies./I hold on tight with my tail./I swim standing up.
snail: I carry my house and never pay rent./I leave a silver road behind me./My eyes are on sticks./You are always faster than me.
bee: I dance to show my sisters the way./I make something sweet./I wear yellow and black./I sting only once.
ant: I carry things that are much heavier than me./I live in a big family with a queen./I walk in a line./I love your picnic.
ladybug: I carry my dots on my back./I bring luck./I am red and very small./I eat the gardener's enemies.
butterfly: I was once a worm that ate too much./I taste with my feet./I fly from flower to flower./You feel me in your tummy when you are in love.
caterpillar: I eat and eat, and then I sleep./One day I will be able to fly./I have many feet and no shoes./I am green and sit on the cabbage.
spider: I build a net, but I do not catch fish./I have eight legs./I hang on a thread./Many people scream, and I am more afraid than they are.
worm: I live under the ground./The rain brings me out./Both my ends look the same./The bird gets up early because of me.
apple: One a day keeps the doctor away./I fell on a clever man's head./I grow on a tree and I am red or green./A worm sometimes lives in me.
banana: I am yellow and bent./You take off my coat before you eat me./You slip on my peel./I grow in a bunch and point upwards.
strawberry: I wear my seeds outside./I am red and grow near the ground./I like whipped cream./I taste of summer.
lemon: I am yellow and I make you pull a face./I am sour, but sugar makes me nice./People put me into tea./I am a fruit that nobody eats like an apple.
orange: My name is also my colour./I come in slices already./You drink me for breakfast./No word rhymes with me.
cherry: I have a stone in my heart./I often hang around with a twin./You wear me over your ear./I sit on top of the cake.
grapes: We always hang together./When we get old, we become raisins./The fox said that we were sour./We are green or purple, and round.
watermelon: I am green outside and red inside./I am nearly all water./You spit out my black seeds./I am too big for one person in summer.
pineapple: I wear a crown, but I am no king./I am prickly outside and sweet inside./Some people put me on pizza. Then they argue./I come from warm countries.
coconut: I am hard and hairy, and there is water in me./I fall from a palm tree./You need a hammer to open me./I float across the sea to a new beach.
carrot: I am orange and live under the ground./Snowmen wear me in the middle of the face./I am said to be good for the eyes./Horses love me.
tomato: I am a fruit, but nobody puts me into a fruit salad./I am red and juicy./I become ketchup when I grow up./You find me on a pizza.
potato: I become fries, chips or soup./I have eyes, but I cannot see./You dig me out of the ground./I wear a brown jacket.
corn: I have ears, but I cannot hear./When I get hot, I pop./I am yellow and I wear green leaves./I grow higher than you in the field.
onion: Whoever undresses me must cry./I have many skins and no heart./I am in nearly every soup./You smell me on the next day.
mushroom: I wear a hat, but I have no head./I grow in the forest after the rain./Some of us you must never eat./A gnome lives in me, but only in stories.
pumpkin: I grin on Halloween./I am orange and very heavy./I once became a coach for a princess./You make soup of me.
egg: I have no door, and still somebody comes out of me./You must break me before you can use me./I am white or brown and not quite round./I come from a hen.
cheese: The mouse wants me./I have holes, but nothing falls out./I am made of milk./You say my name when somebody takes a photo.
pizza: I am round, I come in a square box, and you eat me in triangles./I come from Italy./You can order me by phone./I am best when I am hot.
icecream: I am cold and I run away when it is hot./I live in a cone./You must be faster than the sun./I come in many colours.
lollipop: I am sweet and I have only one leg./You lick me until only the stick is left./I am round and colourful./The dentist does not like me.
donut: The best thing in my middle is missing./I am round and sweet./I sometimes wear sprinkles./You can look through me.
cookie: I live in a jar./Somebody always takes the last one of us./I like to swim in milk./I leave crumbs.
popcorn: I was hard and small, and then I went bang./You eat me in the dark./I jump out of the pot./I am white, light and salty or sweet.
honey: It took a thousand flowers to make me./I am sweet, golden and sticky./Bears dream of me./I never go bad, not even after a thousand years.
umbrella: I open when it rains./I have a roof, but no walls./I turn inside out when the wind is strong./You always forget me on the bus.
clock: I have hands, but I cannot hold anything./I say the same word all day long./I run, but I never leave my place./I tell you that you are late.
key: I am small, but I can open a big house./You always look for me in the last pocket./I have teeth, but I never bite./I turn around, and then it goes click.
candle: The longer I live, the shorter I get./You blow me out once a year, and wish for something./I cry hot tears./I was there before the lamp.
book: I have a spine, but no bones./I have many leaves, but I am not a tree./I tell you a story without a word./You are holding me right now.
pencil: I am long at first and get shorter every day./I walk over the paper and leave a line./My best friend erases everything that I say./I wear wood outside and I am black inside.
scissors: I have two eyes and two long legs./I open my mouth and bite paper./I beat paper, but I lose against stone./Never run with me.
mirror: You see somebody in me who looks like you./When you lift your right hand, I lift the left one./I show you everything, but I say nothing./If you break me, that is said to be bad luck.
broom: A witch rides on me./I stand in the corner until there is dust./I have hair, but no head./I dance with the dirt.
bell: I have a tongue, but I cannot speak./I ring when school is over. Finally!/You hit me and I sing./I hang in a tower.
balloon: I am light and I am afraid of needles./I fly away when you let go of me./I am full of nothing./You blow, and I get fatter.
ball: I am round and everybody kicks me./I jump, but I have no legs./Twenty-two people run after me./I like to land in the neighbour's garden.
kite: I dance on the wind./You hold me by a string./I need wind, but no fuel./I like to land in trees.
guitar: I have a neck, but no head./I have six strings and a hole in my tummy./You stroke me and I sing./Around the campfire I am important.
drum: You hit me and I do not cry./I am round and hollow./The louder I am, the faster the neighbours come./I go boom.
trumpet: You blow me and buzz your lips./I am made of brass and I shine./I have three buttons and can play every note./The king comes when I sound.
piano: I have keys, but no lock./I am black and white and not a zebra./I need three strong people when you move house./You play me with ten fingers.
camera: I say click and keep the moment./You must smile at me./I have one eye./I never forget a face.
telescope: I bring the moon into your room./You look into me with one eye./The captain uses me./Through the wrong end everything is tiny.
magnet: I am attractive, at least for iron./I have two poles, but no polar bear./I hold your drawings on the fridge./I pull without touching.
hammer: I have a head, but no face./Nails do not like me./I am heavy and I hit./Watch out for your thumb.
ladder: I have many steps and go nowhere./You climb on me to pick cherries./Some people do not walk under me./I lean against the wall.
bridge: I stand on both sides at once./You walk over me and I do not complain./A troll lives under me in stories./Without me your feet would get wet.
bed: I have four legs, but I cannot walk./I have a head and a foot./You know me best with your eyes closed./In the morning you do not want to leave me.
chair: I have four legs and a back, but no head./Everybody sits on me./There is a game with me and music./I stand at the table and never eat.
toothbrush: You meet me twice a day. At least you should./I work in the dark, behind the lips./I wear paste on my head./My enemy is called sugar.
soap: The more I work, the smaller I get./I am slippery, please do not drop me./I make bubbles./Mud is afraid of me.
sock: I have a twin and lose him in the washing machine./I smell in the evening./Your foot lives in me./I sometimes have a hole for the big toe.
boot: I have a tongue, but I cannot taste./I like puddles./A cat once wore a pair of me./I go with you when it is wet.
backpack: I carry your books and your squashed banana./You have me behind you./I ride on your back./I go to school, but I never learn anything.
bicycle: I have two wheels and I fall over when I stand still./You are my motor./I ring when somebody is in the way./My tires eat air.
train: I run on two lines and never leave them./I love tunnels./I am very long and I take many people with me./I say choo-choo in books.
bus: Everybody may ride in me, not only one family./I stop where people wait./I am always late when you are early./I am big and often yellow or red.
boat: I swim without arms./I have a sail and love the wind./I am in the water, but I do not want water in me./You can fold a small one out of paper.
rocket: I count backwards before I start./I fly to the moon./I have fire under my feet./I need no road at all.
plane: I have wings, but I am not a bird./I carry people through the clouds./I sleep in a big hall./In me you get tomato juice.
submarine: I dive, but I am not a fish./I look around with a long tube./I like it under water./My windows are round.
helicopter: I can stand still in the air./My hair turns on my head./I help on mountains./I do not need a long road to start.
house: I have a hat, but no head./I have a door for a mouth and windows for eyes./You live in me./I stay at home when you go out.
castle: I have towers and a big door./A king lives in me./There is water around me./Children build me out of sand.
lighthouse: I wink at ships all night./I stand by the sea and I never get wet feet. Nearly never./I am tall and often striped./I say: do not come here!
tentt: I am a house in a bag./I have a zipper for a door./You hear every drop in me./You take me on vacation.
igloo: I am a house of cold blocks, and it is warm in me./In spring I am gone./I am round and white./I have no heating and I do not want one.
volcano: I am a mountain with a tummy ache./I sleep for a hundred years, and then I spit./There is a hole in my head./I smoke, but I have no cigar.
sun: I get up every morning and nobody wakes me./Do not look me in the face./When I laugh, you take your jacket off./I am a star, but you only see me in the daytime.
moon: I change my shape every night./I shine, but I have no light of my own./Twelve people have walked on me./I look like a banana, and later like a cheese.
star: I am huge, but I look tiny./I shine at night./You may wish for something when one of us falls./There is one on top of the Christmas tree.
cloud: I cry without eyes and fly without wings./I look like a sheep, or like a ship./I hide the sun./I am soft, but you cannot sleep on me.
rainbow: I come when sun and rain meet./I have seven colours and no weight./They say there is gold at my end./You can never touch me.
snowman: I have a carrot in my face./I love winter and I am afraid of spring./I stand in the garden all day in the cold./I have no feet, because I am staying.
snowflake: I am different from all my sisters./I fall without hurting myself./I melt in your hand./I have six arms.
snowball: I am round and cold and I fly./I never come alone./I leave a wet spot on your jacket./In spring I go to pieces.
ghost: I walk through walls./I say boo./I look like a bed sheet with eyes./I do not exist. Or do I?
skeleton: I am in you right now./I have more than two hundred parts./I never get fat./I wear your skin like a coat.
robot: I do what you tell me./I eat electricity./I say beep./I never get tired, only empty.
pirate_ship:
crown: Kings wear me./I am made of gold and I am heavy./I sit on the highest place./The dentist makes one, too.
sword: A knight never goes without me./I am long and sharp./I live in a sheath./One of us sat in a stone.
shield: I take the blows for somebody./I am carried on the arm./I have a coat of arms on my front./My friend is the sword.
map: I have rivers without water and cities without houses./You can fold me, but never the right way./X marks the spot on me./I show you where you are, if you know where you are.
coin: I have a head and a tail, but no body./You throw me up when you cannot decide./I am round and live in a purse./I am worth more than my weight.
gift: You do not know what is in me./I wear a bow./You tear my clothes and are happy./I like to lie under a tree.
magnifier: I make small things big./A detective never goes without me./I have one glass eye and a handle./Ants look like monsters through me.
hourglass: I tell the time without hands./You turn me on my head and I start again./Sand runs through my waist./I have no tick and no tock.
feather: I am so light that a breath carries me away./A bird loses me./Long ago people wrote with me./I fall very slowly.
lantern: I carry a light in my tummy./You take me along in the dark./Children carry me in parades./I am older than the flashlight in your phone.
cactus: I stand in the desert and need no hug./I drink once and that is enough for months./I have a green tummy and many needles./I flower, although I look grumpy.
leaf: I am green in summer and red in autumn./I hang on a tree until I let go./I sail down without a motor./You collect me and press me in a book.
shell: You hear the sea in me./Somebody once lived in me./You find me on the beach./A crab would like to move in.
nest: I am a house of twigs./I have no roof./My people have feathers./In spring there are eggs in me.
windmill: I have four arms and I wave all day./I need wind to work./I make flour./A knight once thought that I was a giant.
trophy: The winner lifts me up./I have two ears, but I hear nothing./I stand on the shelf and collect dust and glory./You can only win me.
cube: I have six colours and I hate order. No, love it!/You turn me until your fingers hurt./I have fifty-four coloured stickers./When I am finished, you mix me up again.
teapot: I am short and stout./I have a handle and a spout./I whistle when it is hot, or my friend the kettle does./I pour out my heart to you.
spoon: I am a small bowl with a long handle./You see yourself in me upside down./I bring the soup to you./I live in the drawer between fork and knife.
pillow: You tell me your dreams./I am soft and I live in your bed./I have fights sometimes, but nobody gets hurt./I know the back of your head best.
teddy: I am a bear that nobody is afraid of./I never say anything, but I know all your secrets./I sleep in your arm./I have button eyes.
phone: I ring, and you talk to me although you mean somebody else./I live in your pocket./I need to be charged every night./Long ago I hung on the wall and had a cable.
computer: I have a mouse, but no cheese./I have windows, but no doors./I know a lot, but I understand little./I have keys, but no lock.
toilet: Everybody visits me, and nobody talks about it./Even the king comes to me alone./I drink water all day./Please close my lid.
bathtub: I am full when you come and empty when you go./There is a rubber duck in me./You get out of me cleaner than you got in./I have feet in old houses.
trampoline: You come to me to go up./I throw everybody out and nobody is angry./I stand in the garden and wait for feet./You are nearly a bird on me.
scarecrow: I stand in a field and scare nobody. Well, birds./I am full of straw./I wear an old hat./I have open arms, but I hug nobody.
`); delete CLUES.pirate_ship; CLUES.feather[0] = 'I am so light that a breath carries me away.'; CLUES.volcano[3] = 'I smoke, but nobody tells me to stop.';
    const RB = [['Who Am I?', 'Three clues, and you know it', () => true], ['The Animal Riddle Book', '100 riddles with paws, wings and fins', (k) => isKind(k)], ['Riddles for Clever Heads', 'Do not look at the answer too early!', () => true], ['The Owl Asks, You Answer', 'Riddles for a long evening', () => true], ['What Is That?', '100 things that hide behind words', (k) => !isKind(k)], ['Riddles on the Train', 'Until you arrive', () => true], ['The Pirate Riddle Book', 'Answer, or walk the plank!', () => true], ['The Sphinx Has a Cold', '100 riddles from the desert', () => true], ['Guess Again!', 'Riddles with a surprise at the end', () => true], ['The Midnight Riddles', 'To read under the blanket', () => true]];
    const ASKER = ['owl', 'fox', 'turtle', 'owl', 'raccoon', 'mouse', 'parrot', 'cat', 'monkey', 'bat'], RSET = ['meadow', 'forest', 'library', 'livingroom', 'toyroom', 'train', 'shipdeck', 'pyramids', 'stage', 'bedroom'];
    shelf({ id: 'j-riddle', type: 'fun', icon: '❓', name: 'Riddle Books', about: 'Who am I? What am I? The picture shows it only when you have guessed.', colours: ['#4338ca', '#a7f3d0'], count: RB.length, keys: 'riddle riddles guess', make(i) { const [title, sub, ok] = RB[i], who = { id: 'a', kind: ASKER[i], at: 'l', hat: i === 6 ? 'pirate' : i === 7 ? 'pharaoh' : undefined, wear: i % 3 === 0 ? { glasses: true } : undefined }, cover = { set: RSET[i], seed: i, air: 0.05, who: [{ ...who, pose: 'think', face: 'smug' }, { id: 'b', kind: ['mouse', 'pig', 'rabbit', 'frog', 'dog'][i % 5], pose: 'think', face: 'hmm', at: 'r' }], things: [], fx: [{ name: 'question', on: 'b' }] }; return { title, sub, cover, pages: () => { const r = rng(hash(`riddle${i}`)), keys = shuffle(r, Object.keys(CLUES).filter(ok)), more = shuffle(r, Object.keys(CLUES).filter((k) => !keys.includes(k))), l = [...keys, ...more, ...keys].slice(0, 100); return [{ t: 'cover' }, ...l.map((k, n) => { const c = shuffle(r, CLUES[k]).slice(0, 3), s = floor(r() * 1e6), K = isKind(k), kind2 = k === 'dragon' || k === 'whale' ? 'c' : 'c'; return { t: 'ask', head: `Riddle ${n + 1}`, q: c.join(' ') + ' Who am I?', a: `I am ${/^(grapes|fries|noodles|scissors|pancakes)$/.test(k) ? 'the ' + call(k) : k === 'honey' || k === 'corn' || k === 'popcorn' || k === 'cheese' || k === 'soap' ? call(k) : k === 'sun' || k === 'moon' ? 'the ' + k : k === 'skeleton' ? 'your skeleton' : an(call(k))}!`, label: '👀 Show me!', scene: { set: RSET[i], seed: s, who: [{ ...who, at: 'c', pose: pick(r, ['think', 'hips', 'stand', 'shrug']), face: pick(r, ['smug', 'wink', 'hmm', 'grin']) }], things: [], fx: [{ name: 'question', on: 'a' }] }, after: K ? { set: RSET[i], seed: s, who: [{ ...who, pose: 'cheer', face: 'happy' }, { id: 'z', kind: k, at: 'r', pose: 'wave2', face: 'happy' }], things: [], fx: [{ name: 'stars', on: 'z' }] } : { set: RSET[i], seed: s, who: [{ ...who, pose: 'cheer', face: 'happy' }], things: [pile([[k]], 1.1, 0, 0.2, 1.5, 1.5, null).things[0]], fx: [] }, kind2 }; }), { t: 'end' }]; } }; } });
    // ---------- A picture from a line of the scene language of the stories: "~garden Y:hug.happy@l dragon:sit@r". Y = a child ----------
    const view = (line, r, set) => { const y = pick(r, words('boy girl sister brother')), s = floor(r() * 1e6); const wear = [], t = line.replace(/\bY:/g, y + ':').replace(/&(\w+) ?/g, (_, w) => { wear.push(w); return ''; }), q = global.BookStories.parse(t, {}, set || 'meadow', s, Art().known).scene; if (wear.length) q.who[0].wear = Object.fromEntries(wear.map((w) => [w, true])); return q; };
    const rows = (s) => lines(s).map((l) => l.split('|').map((t) => t.trim()));
    // ---------- Would you rather? words | picture | what happens then ----------
    const RATHER = {
        pet: `
have a dragon as a pet | ~garden Y:hug.happy@l dragon:sit.happy@r | It warms your soup. It also warms the curtains.
have a penguin as a pet | ~kitchen Y:point.laugh@l penguin:wave.happy@r | It moves into the fridge and eats the fish sticks.
have an elephant as a pet | ~garden Y:cheer.happy@l elephant:stand.happy@r*1.35 | It never forgets your birthday. Then it sits on your cake.
have a tiny dinosaur as a pet | ~bedroom Y:point.love@l dino:jump.happy@r*0.55 | It bites only homework. You are its hero.
have a crocodile as a pet | ~bathroom Y:think.scared@l crocodile:grin.happy@r | It brushes its teeth with you. That takes three hours.
have an octopus as a pet | ~livingroom Y:hug.laugh@l octopus:hug.love@r | It gives you eight hugs at the same time.
have a sloth as a pet | ~livingroom Y:shrug.bored@l sloth:lie.sleep@r | You throw the ball on Monday. It brings it back on Friday.
have a lion as a pet | ~garden Y:stand.proud@l lion:sit.proud@r | Nobody ever steals your sandwich again.
have a skunk as a pet | ~street Y:stand.sick@l skunk:cheer.happy@r | You always get a whole row on the bus.
have a parrot that repeats everything | ~livingroom Y:cry.shock@l parrot:stand.open@r | It tells your mom who ate the cookies. In your voice!
have ten hamsters as pets | ~bedroom Y:cheer.happy@l hamster:run.happy@r mouse:run.happy@rf*0.9 | The next morning there are forty.
have a ghost as a pet | ~hauntedhouse Y:wave.happy@l ghost:fly.happy@r | You save a lot of money on food. But it takes your sheets.
have a giraffe as a pet | ~garden Y:up.happy@l giraffe:stand.happy@r*1.3 | It wakes you through the window. You live on the second floor.
have a kangaroo as a pet | ~meadow Y:jump.happy@l kangaroo:jump.happy@r | You put your school things into its pocket. It hops away with them.
have a hedgehog as a pet | ~garden Y:reach.happy@l hedgehog:stand.love@r | It loves balloons. The balloons do not love it.
have a snail as big as a dog | ~meadow Y:walk.happy@l snail:stand.happy@r*1.25 | You take it for a walk. You are back in two weeks.
have a yeti as a pet | ~snow Y:hug.happy@l yeti:hug.love@r*1.2 | It is the best blanket in the world. It snores.
have a unicorn as a pet | ~meadow Y:cheer.love@l unicorn:stand.happy@r | It burps glitter. Your dad finds it in his coffee.
have a monkey as a pet | ~kitchen Y:cry.shock@l monkey:hold.laugh+banana@r | There are no more bananas. There is no more order, either.
have a cow as a pet | ~livingroom Y:hold.happy+milk@l cow:stand.happy@r | Fresh milk every morning! She also likes the sofa.
have a shark in the bathtub | ~bathroom Y:stand.scared@l bathtub@r shark:grin.happy@rb | You never have to take a bath again.
have an owl as a pet | ~bedroom !night Y:lie.sleep@l owl:read.happy+book@r | It reads stories to you all night. All night!
have a raccoon as a pet | ~kitchen Y:shrug.shock@l raccoon:hold.smug+cookie@r | It wears a mask, but you know who it was.
have a panda as a pet | ~garden Y:hug.love@l panda:sit.happy@r | It eats the garden, then the hedge, then the broom.`,
        power: `
be able to fly, but only as high as a chair | ~livingroom Y:fly.happy@l chair@r | You vacuum the whole house without touching the floor.
be invisible, but only when nobody looks | ~classroom Y:shrug.silly@c | It works every time! Nobody has ever seen it.
be as strong as a gorilla | ~stadium Y:cheer.strong@l gorilla:cheer.strong@r | You open every jam jar in the street. People line up.
be able to talk with animals | ~forest Y:talk.happy@l squirrel:stand.open@r | Squirrels talk about nuts. Only about nuts. For hours.
be able to breathe under water | ~underwater Y:swim.happy@l fish:swim.wow@r | The fish ask you to be their goalie.
run as fast as a race car | ~street Y:run.happy@c *speed@c | You are at school before you have woken up.
jump over houses | ~village Y:jump.happy@c | Up is great. We should have talked about down.
make yourself as small as a mouse | ~kitchen Y:wave.happy@l*0.5 mouse:wave2.wow@r | You ride home on a cookie. The cat is looking at you.
make yourself as big as a giant | ~village Y:cheer.laugh@c*2 | You can pick apples and airplanes. Your pants stay small.
stop time for ten seconds | ~classroom Y:hold.smug+clock@c | You win every egg race. And nobody knows why.
make it snow at any time | ~garden !snowing Y:cheer.happy@l snowman:wave.happy@r | School is closed. In July!
shoot lemonade out of your finger | ~beach Y:point.happy@l kid:hold.yum+juice@r | You have a different flavour in every finger.
fall asleep anywhere | ~station Y:sleep@c *zzz@c | You wake up in Italy. The pizza is good.
find everything that is lost | ~livingroom Y:hold.proud+sock@l | You find 900 socks, eleven keys and a grandfather.
turn everything into chocolate | ~livingroom Y:hold.wow+chocolate@l sofa@r | The sofa is delicious. Do not sit there in summer.
glow in the dark | ~bedroom !night Y:stand.proud@c *rays@c | You never need a flashlight again. But you always lose at hide and seek.
speak all languages, but with a duck voice | ~station Y:talk.happy@l duck:cheer.love@r | Everybody understands you. The ducks cry with joy.
be in two places at once | ~classroom boy:sit.bored@l boy:cheer.happy@r | One of you does the homework. You argue about which one.
sing so loudly that glasses jump | ~stage Y:sing.open@c *notes@c | They hear you in the next country. They ask for a slower song.
make everybody laugh with one word | ~stage Y:wave.happy@l man:giggle.laugh@r | The word is "wibble." Now you know it, too.
see through walls | ~street Y:hold.wow+telescope@c | You see: other walls. And one man in a bathtub. Sorry!
walk up walls like a spider | ~city Y:climb.happy@l spider:cheer.happy@r | You eat lunch on the ceiling. The soup does not.
throw a ball around the world | ~stadium Y:throw.strong@c ball@r | It comes back on Thursday and hits you on the head.
make plants grow in a second | ~garden Y:cheer.wow@l sunflower@r*2.4 | You wanted a tulip. Now you live in a jungle.`,
        live: `
live in a tree house | ~forest Y:wave.happy@l hut@r | The birds wake you softly. The woodpecker does not.
live in a submarine | ~underwater Y:wave.happy@l submarine@r*2 | Fish look in through every window. Even in the bathroom.
live in a castle with a ghost | ~castlehall Y:wave.happy@l ghost:fly.laugh@r | He does the night shift. You do the day shift.
live in a house made of candy | ~candyland Y:hold.yum+lollipop@c | On Tuesday you ate the door. Now it is a bit cold.
live on the moon | ~moon Y:jump.happy^space@c | You can jump six times as high. The pizza delivery never comes.
live in an igloo | ~snow Y:wave.happy@l igloo@r | Your ice cream never melts. Your toast does not get warm, either.
live in a lighthouse | ~beach Y:wave.happy@l lighthouse@r*2.4 | You can never sleep with the light off again.
live on a pirate ship | ~shipdeck Y:stand.proud^pirate@l parrot:stand.happy@r | Every day a new beach. Every day the same soup.
live in a toy shop | ~toyroom Y:cheer.wow@c teddy@r | At night the teddies want to play, too.
live in a library | ~library Y:read.happy+book@c | You know everything now. But only quietly.
live in a train | ~train Y:wave2.happy@c | Every morning there is another town in front of the window.
live on a cloud | ~clouds Y:lie.happy@c | It is very soft. Please do not jump!
live in a cave with a bear | ~cave Y:sit.happy@l bear:lie.sleep@r | It sleeps from November to March. You must be quiet.
live at the bottom of the sea | ~underwater Y:sit.happy@l crab:wave.happy@r | You never need a shower. Your cornflakes float away.
live next to a volcano | ~lava Y:stand.scared@l volcano@rr*1.2 | You never need a heater. But where are your eyebrows?
live in a museum | ~museum Y:tiptoe.happy@l dino:stand.happy@r | The skeleton of the dinosaur is a very quiet neighbour.
live in a circus | ~circus Y:balance.happy@l seal:cheer.happy@r | You brush your teeth on a rope. An elephant passes you the towel.
live on a tiny island | ~island Y:sit.happy@l coconut@r | It is quiet. The coconut is a good friend.
live in the jungle | ~jungle Y:swing.happy@l monkey:wave.laugh@r | The monkeys borrow everything. They call it borrowing.
live in a spaceship | ~spaceship Y:fly.happy@c | Your bed is on the ceiling. So is your breakfast.
live in a supermarket | ~shop Y:cheer.happy@l trolley@r | You eat all the free cheese. They know your name now.
live in a soccer stadium | ~stadium Y:kick.happy@l football@r | 60,000 people clap when you come out of the bathroom.
live on a farm | ~farm Y:wave.happy@l rooster:sing.open@r | The rooster has no idea of weekends.
live in a windmill | ~meadow Y:wave.happy@l windmill@r*2.4 | Your bed goes round and round. You get used to it by Friday.`,
        eat: `
eat only pizza for a year | ~restaurant Y:hold.yum+pizza@c wholepizza@r | In June you dream of a carrot.
eat only ice cream for a year | ~beach Y:hold.yum+icecream@c | In winter your teeth write a letter to the king.
eat only pancakes for a year | ~kitchen Y:hold.yum+pancakes@c | You become round and flat and very happy.
eat soup with a fork for a year | ~kitchen Y:hold.sad+fork@c | Lunch is over at eleven o'clock in the evening.
eat only burgers for a year | ~restaurant Y:hold.yum+burger@c | The burger man sends you a birthday card.
eat only bananas for a year | ~jungle Y:hold.happy+banana@l monkey:stand.mad@r | A monkey asks where they have all gone.
eat only chocolate for a year | ~candyland Y:hold.yum+chocolate@c | Your dentist buys a boat. He names it after you.
eat what a robot cooks | ~kitchen Y:sit.think@l robot:show.happy+gear@r | Today: fried screws with battery sauce. Crunchy!
eat breakfast three times a day | ~kitchen Y:hold.happy+egg@c | It is always morning somewhere.
eat only watermelon for a year | ~garden Y:hold.yum+watermelon@c | You visit the toilet more often than your friends.
eat the smelliest cheese in the world every day | ~kitchen Y:hold.sick+cheese@l mouse:cheer.love@r | Forty mice think that you are their king.
eat only carrots for a year | ~garden Y:hold.happy+carrot@l rabbit:hug.love@r | You see in the dark. You see rabbits. Everywhere.
eat only popcorn for a year | ~stage Y:hold.yum+popcorn@c | Your tummy sounds like a movie theatre.
eat a sandwich made by a monkey | ~jungle Y:think.hmm@l monkey:show.proud+sandwich@r | Banana, bread, banana, leaf, banana. Not bad!
eat birthday cake every day | ~livingroom Y:hold.happy+cake@c | You are 365 years old now. Congratulations!
eat only sushi for a year | ~restaurant Y:hold.yum+sushi@c | The goldfish does not look at you anymore.
drink only cocoa for a year | ~snow Y:hold.love+cocoa@c | You have a brown moustache. It suits you.
eat a chili every morning | ~kitchen Y:hold.shock+chili@c *steam@c | You are wide awake. You can also light candles.
eat only noodles for a year | ~kitchen Y:hold.yum+noodles@c | You can tie your shoelaces with your lunch.
eat an egg as big as your head | ~farm Y:show.wow+bigegg@l ostrich:stand.mad@r | You need a hammer, a spoon and two weeks.
eat only food that is green | ~garden Y:hold.yum+pickle@l frog:stand.wink@r | Your tongue is green. A frog winks at you.
eat with your feet for a week | ~meadow Y:sit.laugh@c spoon@r | Peas are hard. Peas are very hard.
eat only broccoli for a year | ~garden Y:hold.sad+broccoli@c | You look like a small tree. But a healthy one!
eat only donuts for a year | ~street Y:hold.yum+donut@c | You save the holes in a jar for bad times.`,
        odd: `
sneeze confetti | ~street Y:cheer.wow@c *confetti@c | Everybody thinks that it is your birthday. You get presents.
burp soap bubbles | ~meadow Y:stand.wow@c *bubbles@c | Finally somebody claps when you burp.
have a nose as long as an elephant's | ~meadow Y:point.laugh@l elephant:up.happy@r | You smell the soup before it is cooked.
have feet as big as a duck's | ~river Y:walk.happy@l duck:walk.happy@r | You are the fastest in the pool, and the slowest on the stairs.
laugh like a goat | ~farm Y:giggle.laugh@l goat:cheer.laugh@r | The goats think that you are very funny. You do not know why.
have hiccups for a week | ~classroom Y:jump.shock@c | You jump over the wall by accident. Three times.
have a tail that wags | ~meadow Y:jump.happy@l dog:jump.happy@r | You can never hide that you are happy.
cry lemonade | ~kitchen Y:cry@l kid:hold.happy+cocoa@r | Your friends tell you only sad stories now.
have an extra pair of arms | ~toyroom Y:cheer.wow@l octopus:cheer.happy@r | You can eat, write, scratch and wave. All at once!
have hair of spaghetti | ~kitchen Y:shrug.silly@c noodles@0,1.52,0*1.5 | When you are hungry, you just look up.
have a long white beard | ~street Y:stand.shock@l grandpa:giggle.laugh@r | People stand up for you on the bus.
have ears like a rabbit | ~forest Y:stand.happy@l rabbit:point.laugh@r | You hear a cookie break three streets away.
wear a diving mask for a year | ~street &mask Y:stand.silly@c | Onions cannot hurt you anymore!
wear a cactus as a hat | ~desert Y:balance.scared@c cactus@0,1.62,0 | Nobody pats you on the head anymore. Very good.
smell of strawberry all day long | ~garden Y:stand.happy@l bee:fly.love@r strawberry@c | Forty bees go to school with you.
have feet that dance on their own | ~stage Y:dance.wow@c *notes@c | You wanted to go to bed. Your feet had other plans.
talk backwards on Mondays | ~classroom Y:talk.dizzy@l owl:think.hmm@r | "!uoy sdnatsrednu ydoboN" That means: Nobody understands you!
have a rain cloud that follows you | ~street Y:stand.sad@c raincloud@up | Your umbrella is your best friend. So are the flowers.
have a shadow that does what it likes | ~street !evening Y:stand.shock@c | It waves to people you do not know.
have knees that squeak | ~hauntedhouse Y:tiptoe.shock@l mouse:cheer.love@r | A mouse answers. You have a long talk.
have hair that changes its colour every hour | ~street Y:stand.laugh@c rainbow@rb*1.4 | At four o'clock it is green with dots. Take a photo!
grow a flower on your head | ~garden Y:stand.happy^flower@c | Please water it. Your brother does it with a bucket.
have a voice as deep as a giant's | ~mountain Y:talk.open@l giant:stand.wow@r*1.3 | You order an apple juice, and the windows shake.
have shoes that say "moo" | ~street Y:walk.laugh@l cow:look.wow@r | Every cow in the country says hello.`,
        job: `
be the captain of a pirate ship | ~shipdeck Y:hips.proud^pirate@c | You say "Arrr," and everybody nods. What a job!
be an astronaut | ~space Y:fly.happy^space@c | You see the whole Earth. You left the light on at home.
be a chocolate taster | ~factory Y:hold.yum+chocolate@c | Your first day is wonderful. On your tenth day you have a tummy ache.
be a lion tamer | ~circus Y:point.scared@l lion:sit.smug@r | He says "sit." You sit.
be a clown | ~circus Y:balance.laugh^party@c | A cake flies towards your face. It is your lunch break.
be the king for one day | ~castlehall Y:sit.smug^crown@c | Your first law: no more Mondays. Your last one, too.
be a firefighter | ~city Y:hold.proud^fire+bucket@c | You save a cat. The cat wanted to stay there.
be a wizard | ~castlehall Y:hold.wow^wizard+wand@l frog:stand.mad@r | The frog was a plate. The plate is not amused.
be a detective | ~street Y:hold.hmm^detective+magnifier@c | It was the gardener. It was not a crime. He planted a rose.
be a chef | ~kitchen Y:hold.proud^chef+pot@c | Your soup gets three stars. One of them fell in.
teach penguins to fly | ~snow Y:up.happy@l penguin:cheer.happy@r | They are very good at taking off. For half a second.
be a knight | ~castle Y:hold.brave^knight+sword@c | You cannot scratch your back until Sunday.
dig up dinosaurs | ~desert Y:hold.happy+bone@l shovel@r | You find a bone. The neighbour's dog wants it back.
be an inventor | ~lab Y:hold.wow+lightbulb@c | You invent a machine that finds its own mistakes. It is busy.
test beds | ~bedroom Y:sleep@c *zzz@c | You are so good at it that nobody can wake you up.
be a soccer star | ~stadium Y:kick.happy@l football@r | You score! In your own net, but beautifully.
drive a train | ~station Y:wave.proud@l train@r*2 | Choo-choo! You are allowed to say it all day long.
be an animal doctor for dragons | ~castle Y:hold.happy+bandage@l dragon:cry.sad@r | Please say "aaah." But look away from me!
teach monkeys to read | ~classroom Y:show.happy+book@l monkey:stand.silly@r | They read the word "banana" very well. Only that one.
be a rock star | ~stage Y:hold.cool+guitar@c *notes@c | Ten thousand people scream. You only wanted to ask where the toilet is.
build snowmen all day | ~snow Y:cheer.happy@l snowman:stand.happy@r | In spring you are on vacation.
look for treasure | ~cave Y:cheer.wow@l openchest@r | You find three coins and a sandwich from the year 1702.
be the mayor of a town of cats | ~village Y:wave.happy@l cat:stand.smug@r | They vote for a nap. You win with a cushion.
hunt ghosts | ~hauntedhouse Y:hold.scared+lantern@l ghost:fly.laugh@r | You found one! Now it hunts you.`,
        ride: `
ride to school on an elephant | ~street Y:stand.happy@l elephant:walk.happy@r*1.3 | It parks on the teacher's car.
fly to school in a rocket | ~street Y:wave.happy^space@l rocket@r*2.4 | You are there in one second. Stopping takes longer.
go to school in a hot-air balloon | ~sky Y:wave.happy@l airballoon@r*2 | The wind decides. Today you go to school in Norway.
be shot to school out of a cannon | ~circus Y:fly.wow@r cannon@l*1.4 | You are on time. You are also in the wrong class.
go to school by sled in summer | ~meadow Y:sit.sad@c sled@r | It takes a while. The ants are pulling as fast as they can.
ride to school on a giant snail | ~meadow Y:wave.happy@l snail:walk.happy@r*1.5 | You leave in September and arrive for the summer vacation.
fly to school on a broom | ~haunted Y:hold.happy^witch+broom@c | It is great fun. Only the bees get into your teeth.
ride to school on a unicorn | ~meadow Y:cheer.love@l unicorn:walk.happy@r | Everybody wants to be your friend. Even the teacher.
be taken to school by a UFO | ~street Y:wave.happy@l ufo@r*2 | They bring you back at two. They have some questions about lunch.
go to school in a boat | ~river Y:sit.happy@l rowboat@r | There is no river. You row very bravely.
ride to school on a dinosaur | ~jungle Y:cheer.happy@l longneck:walk.happy@r*1.3 | It eats the hedge of every house on the way.
ride to school on an ostrich | ~desert Y:run.happy@l ostrich:run.happy@r | It is fast, but it stops at every shiny stone.
go to school on a skateboard with a sail | ~street Y:ride.happy@skateboard skateboard@c | It works very well until the wind turns around.
go to school in a shopping cart | ~shop Y:cheer.laugh@l trolley@r | One wheel wants to go left. You go left.
walk to school backwards | ~street Y:walk.silly@c< | You see where you come from. That is also important.
swing to school from tree to tree | ~jungle Y:cheer.happy@l monkey:jump.happy@r | The trees stop at the parking lot.
go to school in a submarine | ~harbour Y:wave.happy@l submarine@r*1.8 | The school pond is very small. But deep enough!
go to school on the back of a turtle | ~beach Y:sit.happy@l turtle:walk.happy@r*1.3 | You have time to do your homework. All of it.
go to school in a bus full of monkeys | ~street Y:cheer.laugh@l monkey:jump.laugh@r gorilla:cheer.laugh@rr bus@b*2 | Nobody sits. Everybody drives.
ride to school on a kangaroo | ~desert Y:jump.wow@l kangaroo:jump.happy@r | You drank milk for breakfast. Now it is a milkshake.
go to school with a jetpack | ~sky Y:fly.happy@c *smoke@c | Your hair is at school one minute later.
roll to school in a giant ball | ~meadow Y:run.dizzy@c ball@r*2 | You roll past the school. Twice.
be carried to school by a robot | ~city Y:wave.happy@l robot:walk.happy@r*1.3 | It says "beep" at every crosswalk. Loudly.
go to school by helicopter | ~sky Y:wave.happy@l helicopter@r*2 | All the leaves in the schoolyard say thank you.`,
        meet: `
spend a day with a giant | ~mountain Y:wave.happy@l giant:wave.happy@r*1.4 | He carries you in his pocket. There is an old toffee in it.
spend a day with a witch | ~darkforest Y:stand.think@l woman:stir.happy^witch@r cauldron@c | You get soup. Now you can croak very well.
spend a day with an alien | ~alienland Y:wave.happy@l alien:wave.happy@r | It thinks that your shoes are the boss.
spend a day with a mummy | ~pyramids Y:wave.happy@l mummy:hug.happy@r | You pull on one end of it. It needs two hours to roll itself up again.
spend a day with a snowman | ~snow Y:hug.happy@l snowman:hug.happy@r | You both have cold hands and a warm heart.
spend a day with a skeleton | ~graveyard Y:giggle.laugh@l skeleton:dance.happy@r | You play the xylophone on his ribs. He is ticklish.
spend a day with a robot | ~factory Y:dance.happy@l robot:dance.happy@r | It laughs at your joke. Four hours later.
spend a day with a pirate parrot | ~shipdeck Y:giggle.shock@l parrot:talk.open^pirate@r | Now you know eleven new words. Do not say them at home.
spend a day with grandpa when he was a boy | ~village grandpa:point.laugh@r boy:stand.wow@l | He is much naughtier than you are!
spend a day with a zombie who eats only salad | ~garden Y:stand.happy@l zombie:hold.yum+broccoli@r | He says "braaaains" and means the cauliflower.
spend a day with a troll | ~forest Y:sit.happy@l troll:sit.happy@r | He lives under a bridge and has a very nice carpet.
spend a day with a baby | ~bedroom Y:stand.sick@l baby:giggle.laugh@r | It laughs, it cries, it smells. In this order.
spend a day with a wizard | ~castlehall Y:cheer.wow@l grandpa:hold.happy^wizard+wand@r | You wanted a dog. You have a talking table now.
spend a day with a talking cube | ~cubeworld Y:talk.happy@l cuby:jump.happy@r | It turns every question round and round.
spend a day with a sleepy bear | ~forest Y:sit.bored@l bear:sleep@r *zzz@bear | You count to four thousand. Then it turns over.
spend a day with a queen who cheats at cards | ~castlehall Y:point.mad@l woman:sit.smug^crown@r | You say so. Now you clean the crown.
spend a day with a monster that is afraid of the dark | ~bedroom !night Y:hug.happy@l monster:hug.scared@r | It looks under YOUR bed. It is safe now.
spend a day with three hundred frogs | ~river Y:cry.shock@l frog:sing.open@r toad:sing.open@rf | They sing all night. Always the same word.
spend a day with a detective dog | ~street Y:hold.hmm+magnifier@l dog:look.hmm^detective@r | He finds the sausage thief. It was him all along.
spend a day with a very slow superhero | ~city Y:stand.bored@l sloth:walk.proud@r | The cat has already come down from the tree by itself.
spend a day with a yeti who is cold | ~snow Y:hold.happy+cocoa@l yeti:stand.cold@r | You knit him a scarf. It has to be nine metres long.
spend a day with a dragon who has a cold | ~castle Y:hide.scared@l dragon:stand.sick@r *smoke@dragon | He says "Aaa ... aaa ...". You run!
spend a day with a camel who knows the way | ~desert Y:walk.sad@l camel:walk.proud@r | It does not know the way.
spend a day with your best friend and no grown-ups | ~playground boy:cheer.happy@l girl:cheer.happy@r | You eat cereal for dinner. It was the best day ever.`,
        find: `
find a treasure map in your cereal | ~kitchen Y:hold.wow+map@c | The X is under your own bed. There is only a sock.
find a magic lamp | ~desert Y:hold.wow+magiclamp@c | You have three wishes. The first one was "Huh?".
find a door to another world | ~forest Y:look.wow@l portal@r | The other you wants to come here. For the pancakes.
find a dinosaur egg | ~jungle Y:hug.love@l bigegg@r*2 | It says "Mama" to you. It is already bigger than you.
find a robot that does your homework | ~bedroom Y:lie.happy@l robot:hold.happy+pencil@r | It writes "beep" under every question. You get a D.
find a wand that works only once | ~forest Y:hold.think+wand@c | You keep it for later. You sit on it on Tuesday.
find a coin that always comes back | ~street Y:hold.happy+coin@c | You buy everything in the shop, one after another.
find a clock that can turn time back | ~museum Y:hold.wow+clock@c | You eat the same ice cream nine times.
find a cookie as big as a car | ~candyland Y:cheer.yum@l cookie@r*3 | You invite the whole street. And the ants invite themselves.
find a pencil that draws real things | ~bedroom Y:hold.wow+pencil@c | Your drawing of a dog has five legs. It is very fast.
find a letter in a bottle | ~beach Y:hold.happy+bottle@c | It says: "Please send this bottle back."
find a ghost in your closet | ~bedroom Y:jump.shock@l ghost:wave.happy@r | It only wants to borrow your warm jacket.
find a secret room in your house | ~hauntedhouse Y:hold.wow+lantern@c door@r | It is full of all the things that your mom has tidied up.
find shoes that can run on their own | ~street Y:run.shock@l shoe@r*1.6 | They win the race. You come second, in socks.
find a telescope that shows tomorrow | ~mountain Y:hold.wow+telescope@c | You see yourself. You are looking for the telescope.
find an umbrella that can fly | ~sky Y:stand.wow+umbrella@c | It goes where it wants. It wants to go to England.
find a pot of gold at the end of the rainbow | ~meadow Y:cheer.wow@l pot@r*1.5 rainbow@b*3 | A very small man wants to see your ticket.
find a hat with a rabbit in it | ~stage Y:show.wow@l rabbit:wave.happy^top@r | The rabbit says that you are in its house.
find a key for every door | ~castle Y:hold.happy+key@c | You open everything. You also open the lion's cage.
find a book that writes itself | ~library Y:read.shock+book@c | It writes: "You are reading this in your pyjamas."
find a cube that solves itself | ~cubeworld Y:point.wow@l cube@r*2 | It does it in one second. Then it wants you to mix it again.
find a bag that is never empty | ~street Y:show.wow+backpack@c | Whatever you take out, there is another sandwich.
find a baby alien in the garden | ~garden Y:hug.happy@l alien:hug.love@r*0.6 | Its parents phone. They will be here in 300 years.
find a snow globe with a real little town in it | ~bedroom Y:look.wow@c globe@r | You shake it once. Somebody very small shouts "Hey!".`,
        must: `
dance whenever you hear music | ~street Y:dance.silly@c *notes@c | The ice cream truck comes around the corner. Oh no.
wear wet socks for a whole day | ~street Y:walk.sad+sock@c *puddle@c | Squelch, squelch, squelch. Even the frogs feel sorry.
sing instead of talking for a week | ~classroom Y:sing.open@c *notes@c | "May I go to the toilet? La la la!"
walk backwards for a week | ~street Y:walk.dizzy@l< man:jump.shock@r | You meet many new people. With your back.
hug a cactus | ~desert Y:hug.scared@l cactus@r*2 | The cactus was very happy. It was its first hug.
shout everything for one day | ~library Y:talk.open@l owl:stand.shock@r | "THANK YOU, I AM ONLY LOOKING!"
hop everywhere like a frog | ~meadow Y:jump.happy@l frog:jump.happy@r | A frog asks you to marry it. You hop away.
clean the whole school with a toothbrush | ~classroom Y:hold.sad+toothbrush@c | You are finished in the year 2094. It shines!
sit beside a skunk on a long trip | ~train Y:sit.sick@l skunk:sit.happy@r | It is really very nice. You just talk through a scarf.
sleep standing up like a horse | ~farm Y:stand.sleep@l horse:stand.sleep@r | You get a carrot in the morning.
count all the stars | ~meadow !night Y:point.sleep@c | One, two, three, four ... was that one already?
wash a giant's feet | ~river Y:hold.sick+soap@l giant:sit.happy@r*1.4 | Between the toes you find a bicycle.
tell a joke every hour, also at night | ~bedroom !night Y:talk.happy@l brother:sleep@r | At four o'clock nobody laughs anymore. Only you.
write everything with your foot | ~classroom Y:sit.think@l pencil@r | Your foot writes better than your brother's hand.
wear a pan on your head for a week | ~kitchen Y:stand.silly^pan@c | It hails. You are the only one who laughs.
say "quack" after every sentence | ~street Y:talk.silly@l duck:cheer.love@r | A duck follows you home. Quack.
take a bath in strawberry jam | ~bathroom Y:stand.yum@l bathtub@r jam@c | The wasps have told their friends about you.
be tickled by ten monkeys | ~jungle Y:giggle.laugh@c monkey:tickle.laugh@l gorilla:tickle.laugh@r | You laugh so much that you win a prize.
stand on one leg as long as a flamingo | ~river Y:balance.sweat@l flamingo:balance.cool@r | The flamingo is asleep. You are not.
brush a crocodile's teeth | ~river Y:hold.scared+toothbrush@l crocodile:open@r | It says "aaah." You count your fingers.
comb a lion | ~desert Y:hold.scared+brush@l lion:sit.happy@r | He wants curls. He gets curls!
play hide and seek with an elephant | ~forest Y:look.laugh@l elephant:hide.shy@r | It stands behind a very thin tree. You say "Hmm, where is it?"
wait until a snail has crossed the road | ~street Y:sit.bored@l snail:walk.proud@r | It is nearly there. It has forgotten its hat.
keep a secret from a very curious parrot | ~livingroom Y:hush.shy@l parrot:talk.hmm@r | "Secret! Secret! Under the bed!" Oh, thank you very much.`
    };
    // which options meet: every book takes every option at most once, and nobody meets the same partner twice in all books
    const RATHERS = (() => { let l = null; return () => { if (l) return l; const O = Object.fromEntries(Object.entries(RATHER).map(([k, s]) => [k, rows(s)])), keys = Object.keys(O), books = []; for (let b = 0; b < 12; b++) { const r = rng(4711 + b * 97), all = []; for (const k of keys) { const n = O[k].length, turn = (b % (n - 1)) + 1, seq = range(n), ring = [0, ...range(n - 1).map((i) => 1 + (i + turn) % (n - 1))]; void seq; for (let i = 0; i < 10; i++) all.push([O[k][ring[i]], O[k][ring[n - 1 - i]], k]); } books.push(shuffle(r, all).map(([a, c, k]) => (r() < 0.5 ? [a, c, k] : [c, a, k]))); } return (l = books); }; })();
    const RB2 = [['Would You Rather?', 'Two doors. You can only take one!'], ['This or That?', 'The book for people who cannot decide'], ['Dragon or Octopus?', '100 hard questions for your next pet'], ['Oh No, Not That One!', 'Choose, and see what happens'], ['The Big Book of Choices', 'Think well. Or do not think at all.'], ['Left or Right?', 'One picture makes you laugh. The other one, too.'], ['Hmm, Let Me Think!', '100 questions for a long trip'], ['Pizza or Pancakes?', 'Life is full of hard choices'], ['Both, Please!', 'No. You must choose one!'], ['Moon or Volcano?', 'Where will you live tomorrow?'], ['Which One Are You?', 'Ask your friends. Then laugh at them.'], ['The Last Question', 'It has 100 of them']];
    const SHOW = {};
    shelf({ id: 'j-rather', type: 'fun', icon: '🤷', name: 'Would You Rather?', about: 'Tap one of two pictures and see what happens to you.', colours: ['#0f766e', '#fda4af'], count: RB2.length, keys: 'would you rather choose choice question', make(i) { const [title, sub] = RB2[i], opt = ([w, p, then], s) => ({ words: Cap(w), scene: view(p.replace(/~harbour/, '~shipdeck').replace(/\.sweat\b/g, '.scared').replace(/\.brave\b/g, '.proud').replace(/\.cold\b/g, '.scared').replace(/:talk\b/g, ':stand').replace(/:swing\b/g, ':cheer').replace(/:reach\b/g, ':point').replace(/:grin\b/g, ':stand').replace(/:open@/g, ':stand.open@').replace(/:stir\b/g, ':stand').replace(/:hush\b/g, ':stand').replace(/:cry@/g, ':cry.cry@').replace(/:sleep@/g, ':lie.sleep@').replace(/\^witch@r cauldron@c/, '^witch@r cauldron@c'), rng(s)), then }); return { title, sub, get cover() { const q = RATHERS()[i][0]; return { ...opt(q[0], 7 + i).scene, air: 0.05 }; }, pages: () => [{ t: 'cover' }, ...RATHERS()[i].map(([a, c], k) => ({ t: 'pair', no: k + 1, a1: opt(a, hash(`rather${i}/${k}a`)).scene, b1: opt(c, hash(`rather${i}/${k}b`)).scene, lines: [Cap(a[0]), Cap(c[0])], then: [a[2], c[2]] })), { t: 'end' }] }; } });
    // two pictures: tap one, and the book tells you what happens
    SHOW.pair = (page, p, api) => {
        const box = api.inside('cl-pair'), note = api.el('p', 'cl-a cl-then', ''), two = api.el('div', 'cl-both'); note.setAttribute('role', 'status'); box.append(api.el('h3', '', 'Would you rather ...'), two, note);
        [p.a1, p.b1].forEach((scene, i) => { const b = api.button('cl-choice', '', p.lines[i], () => { const c = [...two.children].filter((e) => e.cl0); c.forEach((e, k) => { e.classList.toggle('cl-good', k === i); e.classList.toggle('cl-off', k !== i); e.setAttribute('aria-pressed', String(k === i)); }); note.textContent = p.then[i]; api.sfx('coin'); }), v = api.pic(scene, [], ''); b.cl0 = true; b.setAttribute('aria-pressed', 'false'); b.append(v, api.el('strong', '', p.lines[i])); if (i) two.append(api.el('b', 'cl-or', 'or')); two.append(b); });
    };
    // ---------- Somebody for a story of ten lines: A and B in a line of the scene language become animals ----------
    const CROWD = words('cat dog bear polarbear panda koala rabbit fox wolf pig cow sheep goat horse zebra giraffe elephant rhino hippo lion tiger monkey gorilla sloth mouse hamster squirrel hedgehog raccoon skunk beaver kangaroo moose camel llama seal walrus frog turtle crocodile chameleon penguin owl duck chicken rooster parrot flamingo ostrich seagull crab octopus snail');
    const FOLKS = { jungle: words('monkey gorilla tiger parrot sloth frog crocodile elephant snake leopard chameleon toad'), monster: words('monster ghost troll yeti skeleton mummy zombie bat devilkin spider alien snowman'), castle: words('dragon unicorn horse frog owl mouse cat pig rooster goat dog bull'), snow: words('penguin polarbear seal walrus moose yeti snowman rabbit owl fox wolf deer'), sea: words('octopus crab shark whale dolphin seal turtle fish lobster squid starfish seahorse'), cube: words('cuby mini bigcube robot kid cat owl penguin mouse alien monkey bear') };
    const cast2 = (line, a, b) => line.replace(/@A\b/g, '@' + a).replace(/@B\b/g, '@' + b).replace(/\bA:/g, a + ':').replace(/\bB:/g, b + ':');
    const Title = (s) => s.replace(/(^|[ -])([a-z])/g, (m, p, c) => p + c.toUpperCase());
    // {A} = Cow, {a} = the cow, {B} {b} the other one
    const named = (s, a, b) => s.replace(/\{A\}/g, Title(call(a))).replace(/\{B\}/g, Title(call(b))).replace(/(^|[.!?"] |^")\{a\}/g, (m, p) => p + 'The ' + call(a)).replace(/(^|[.!?"] |^")\{b\}/g, (m, p) => p + 'The ' + call(b)).replace(/\{a\}/g, 'the ' + call(a)).replace(/\{b\}/g, 'the ' + call(b)).replace(/\{x\}/g, call(a));
    // ---------- The silly newspaper: headline | news | picture ----------
    const NEWS = `
{A} Wins the Chess Championship | All the others had fallen asleep. "I only ate the horse," says {a}. | A:cheer.proud@l trophy@r*1.4
{A} Stuck in Washing Machine | The fire fighters came with a spoon and a lot of patience. Now {a} is very clean. | ~bathroom A:stand.dizzy@c *bubbles@A
{A} Is the New Mayor | The first law: a nap for everybody after lunch. {b} voted twice. | ~city A:hips.proud^top@l B:cheer.happy@r
Thief Steals 400 Left Socks | The police are looking for somebody with many left feet. {a} says: "It was not me." | ~street A:hold.shy+sock@c
{A} Lands on the Moon by Mistake | "I only wanted to go to the bakery," says {a}. The rolls are cold now. | ~moon A:stand.shock^space@l rocket@r*1.8
World's Longest Sneeze | {a} sneezed for eleven minutes. Three hats and a small tree are still missing. | A:stand.sick@l B:fall.wow@r *wind
{A} Marries {B} | "We met in a puddle," they say. The cake fell into it, too. | A:stand.love^top@l B:stand.love^flower@r *hearts@A
Town Without Cheese | {a} has eaten the last piece. {b} cannot stop crying. | A:hold.yum+cheese@l B:cry.cry@r
{A} Opens Restaurant for Ants | The tables are very small. The line is very long. | ~restaurant A:hold.proud^chef+pot@l ant:stand.happy@r*0.8
World Record in Standing Still | {a} has not moved for nine days. {b} thinks that it is a statue. | ~stadium A:stand.blank@l B:hips.hmm@r
Road Closed Because of a Nap | {a} is lying in the middle and snoring. The cars are waiting politely. | ~street A:lie.sleep@c *zzz@A
{A} Finds Treasure in the Soup | It was a button. Now {a} is rich, but only in buttons. | ~kitchen A:hold.wow+spoon@l pot@r*1.3
{A} Paints the Whole Town Blue | Nobody had asked for it. Now {b} is blue, too. | ~city A:hold.happy+brush@l B:stand.shock@r
{B} Eats the Ball in the Final | The game ended 0 to 0. {a} wants to play it again, but with a stone. | ~stadium A:stomp.mad@l B:stand.yum@r
{A} Takes the Train | In the evening it brought the train back. | ~station A:wave.happy@l train@r*2
{A} Learns to Fly | The flight lasted two seconds. The landing took a little longer. | ~sky A:fly.wow@c
Cake as High as a House | {a} baked it. {b} jumped into it. Nobody is angry. | ~village A:cheer.proud^chef@l bigcake@c*1.7 B:cheer.yum@r
Locked in the Library Overnight | "It was great," says {a}. "I only ate one book." | ~library A:read.happy+book@c
{A} Teaches Gymnastics | {b} has been in a knot since Tuesday. | ~meadow A:balance.happy@l B:lie.dizzy@r
Rain of Meatballs Expected | {a} has been standing outside with a fork since the morning. | ~street A:hold.yum+fork@c raincloud@A
{A} and {B} Swap Their Voices | One squeaks now, and the other one roars. Neither is happy with it. | A:stand.shock@l B:stand.open@r
First Hotel for Tired Boots | {a} is the boss. One night with polish costs two buttons. | ~village A:hips.happy@l boot@r*1.6
Too Loud for the Opera | When {a} sang, the windows flew out. Then the audience flew out. | ~stage A:sing.open@c *notes@A
{A} Swims Across the Bathtub | It took four hours. There was no water in it. | ~bathroom A:cheer.proud@l bathtub@r
Burglar Falls Asleep at Work | {a} woke him at seven o'clock with cocoa and two policemen. | ~livingroom raccoon:lie.sleep@l A:hold.happy+cocoa@r
Waiting for the Bus Since 1987 | {a} does not give up. The bus stop stands in the middle of the forest. | ~forest A:sit.bored@l sign@r
Snowman Goes on Vacation to the Desert | {a} sends us a photo. You can see a hat and a carrot. | ~desert A:stand.shock@l carrot@r hourglass@rr
{A} Invents Round Dice | "They roll much better," says {a}. They are still rolling. | ~lab A:hold.proud+ball@c
{A} Eats Homework and Becomes a Professor | "It must have been very good homework," says the school. | ~classroom &glasses A:hold.smug+book@c
{A} Visits Glass Shop | Nothing was broken. Then {b} came in and said "Boo!" | ~shop A:tiptoe.shy@l B:stand.laugh@r
{A} Wants to Be a Cloud | It has been lying in the sky for a week to practise. | ~clouds A:lie.happy@c
Town Clock Runs Backwards | {a} has had breakfast three times and is two days younger now. | ~village A:hold.wow+clock@c
Free Hugs in the Park | The line goes twice around the pond. {b} has already come nine times. | ~meadow A:hug.happy@l B:hug.love@r
The Volcano Only Had a Cold | {a} brought it a bandage and some tea. Now it is quiet again. | ~mountain A:hold.proud+bandage@ll volcano@r*0.8
{A} Reads Stories to the Fish | The fish say that the stories were a little dry. | ~river A:read.happy+book@c
Mountain Climbed, Reason Forgotten | "There was something I wanted up here," says {a}. {b} is still waiting for the milk. | ~mountain A:hips.hmm@l B:shrug.bored@r
{A} Has Swallowed the School Bell | Whenever it has hiccups, recess begins. The children hope that the hiccups never stop. | ~classroom A:stand.sick@l kid:cheer.happy@r
{A} Dances for Three Days | The music had stopped on the first day. | ~stage A:dance.happy@c
Invisible Man Is Missing | Nobody has ever seen him. {a} is looking for him with a magnifying glass. | ~street A:hold.hmm^detective+magnifier@c
Fresh Air in Bottles | {a} sells it on the beach. The best kind tastes of Tuesday. | ~beach A:hold.smug+bottle@l stall@r
{A} Drives Through Town Backwards | "I saw everything," says {a}, "but always too late." | ~street A:ride.wow@toycar toycar@c*1.7
King Loses His Crown at Cards | {a} wears it now and wants to be called "Your Fluffiness." | ~castlehall A:hips.proud^crown@l man:cry.cry@r
The Smallest Concert in the World | {a} played for one single flea. The flea wants its money back. | ~stage A:hold.happy+guitar@c
Tunnel Ends in the Wrong Kitchen | {a} wanted to dig to the beach. "But the soup here is good," it says. | ~kitchen A:hold.wow^hard+shovel@l B:jump.shock@r
As Heavy as 900 Pancakes | That is what {a} weighs. The pancakes for the test are gone. | ~kitchen A:stand.yum@l pancakes@r*1.6
The Biggest Pumpkin of the Year | {a} has moved into it. The door faces south. | ~garden A:point.proud@l pumpkin@r*2.4
Statue Moves at Last | Its nose had been itching for 200 years. {a} saw it and fell over. | ~museum A:lie.shock@c
{A} Calls the Police Because of a Shadow | It was its own. Both have said sorry. | ~street !evening A:hold.scared+phone@c
{A} Wins the Race by Accident | It only wanted to catch the ice cream truck. | ~stadium A:run.happy@l B:run.mad@ll
Somebody Has Nibbled at the Moon | {a} has crumbs around the mouth and says nothing. | ~meadow !night A:hips.whistle@c moon@2.1,2.3,-1.5*1.5
Airport for Paper Planes Is Open | First flight: three metres. Only a flowerpot was hurt. | ~meadow A:cheer.happy@l plane@r
{A} Writes a Book Without Letters | The experts call it "a very quiet book." | ~library A:show.proud+book@c
Soap Bubble Carries {A} Away | It was last seen above the sea. It was waving. | ~sky A:float.wow@c *bubbles@A
{A} Is Afraid of {B}, and {B} Is Afraid of {A} | They have been running around the same tree since Monday. | ~forest A:run.scared@l B:run.scared@r
New Law: Everybody Must Hop on Fridays | {a} is very happy. {b} would like to stay in bed. | ~village A:jump.happy@l B:lie.bored@r
{A} Stops the Traffic for a Snail | 300 cars, four hours, one very proud snail. | ~street A:up.proud@l snail:walk.proud@r
Soup Made From a Boot | "It needs a little salt," says {b}. | ~kitchen A:hold.happy^chef+boot@l B:stand.sick@r
{A} Paints Its Own Portrait | It looks exactly like a potato. {a} is very pleased with it. | ~museum A:hold.happy+brush@l potato@r*1.8
Hiccups Shake the Whole Town | {a} is sorry. But all the crooked pictures hang straight now. | ~village A:jump.shock@c *crack@A
{A} Answers the King's Telephone | It has ordered four horses and invited a duke for dinner. | ~castlehall A:hold.smug+phone@c
Weekend Missed | {a} went to bed on Friday. "Is it Saturday already?" No, it was Wednesday. | ~bedroom A:lie.sleep@c *zzz@A
Ghost Moves Out Because the House Is Haunted | {a} lives there and sings at night. | ~hauntedhouse ghost:run.scared@l A:sing.open@r
Boat Made of Toast | It floats as long as nobody is hungry. {b} is hungry. | ~beach A:cheer.proud@l bread@c*1.5 B:stand.yum@r
{A} Looked for Its Glasses for Two Years | They were on its nose. {b} did not want to say it. | ~livingroom &glasses A:hips.hmm@l B:hips.whistle@r
{A} Grows a Money Tree | So far there is one coin on it, and the coin is a button. | ~garden A:hold.happy+coin@c
Strongest Animal in the World Found | {a} lifted {b}. Then {b} lifted {a}. The jury went home. | ~circus A:cheer.strong@l B:cheer.strong@r
Birthday Party Forgotten by Everybody | Only {a} remembered, and ate for forty. | ~livingroom A:hold.happy^party+cake@c *confetti@A
Traffic Light Falls in Love | It has been red since Monday. {a} brings it flowers. | ~street A:hold.love+flower@c
{A} Travels Around the World in a Bathtub | It came as far as the bathroom door. "The world is smaller than I thought." | ~bathroom A:cheer.proud@l bathtub@r
{A} Adopts Seven Alarm Clocks | They all want breakfast at six. | ~bedroom A:cry.shock@l clock@r*1.6
Longest Line of the Year | {a} stood in it for five hours. At the front there was only a mirror. | ~shop A:stand.bored@l mirror@r*2
{A} Repairs the Town Tower With Chewing Gum | It leans now, but it tastes of mint. | ~city A:hips.proud^hard@l tower@r*2
{A} Finds a Secret Door in the Fridge | Behind it there is another fridge. The research goes on. | ~kitchen A:hold.wow+lantern@l fridge@r
{A} Is Allergic to Mondays | The doctor says: from Tuesday on it gets better. | ~hospital A:stand.sick@l owl:hips.hmm@r
Museum Shows the Oldest Sandwich in the World | {a} asked whether it was still free. | ~museum A:stand.yum@l sandwich@r*2
{A} Trains for the World Championship in Napping | Yesterday it broke its own record. Nobody dared to clap. | ~stadium A:lie.sleep@c *zzz@A
{A} Asks the River for Directions | The river said: "Always downhill." | ~river A:hips.hmm@c
Two Hundred Umbrellas in the Air | {a} had said: "Everybody jump!" There was a lot of wind. | ~sky A:stand.wow+umbrella@c
{A} Reads the Weather From Its Toes | Tomorrow: ticklish, later cold. | ~meadow A:sit.happy@c
{A} Has Been Counting Sheep for a Year | The sheep are tired now. {a} is not. | ~farm A:hips.wow@l sheep:lie.sleep@r
Painter Forgets the Picture | {a} sold an empty frame. The buyer calls it "very deep." | ~museum A:hold.smug+mirror@c
{A} Wants to Have Its Shadow Washed | "It has become quite dark," says {a}. | ~street !evening A:hips.hmm@c
{A} Learns to Whistle and Cannot Stop | Six dogs, two taxis and a train have come. | ~station A:hips.whistle@l dog:run.happy@r *notes@A
Trampoline Test Goes Well | {a} has been in the air since eleven o'clock. | ~garden A:jump.shock@trampoline trampoline@c
{A} Marries Its Pillow | "It always listens to me." The pillow said nothing. | ~bedroom A:hug.love+pillow@c *hearts@A
{A} Has Invented the Square Wheel | It is not fast, but it never rolls away. | ~factory A:hips.proud@l crate@r
Lost Ship Found in the Bathtub | {a} had looked for it in all seven seas. | ~bathroom A:jump.happy@l boat@r*1.8
{A} Opens a School for Late Risers | Lessons begin at noon. So far nobody has come. | ~classroom A:shrug.happy@l bell@r*1.6
Fire Fighters Rescue {A} From a Cake | It did not want to be rescued. | ~livingroom A:stand.mad@l bigcake@r*1.4
{A} Hands In a Lost Wallet | In it were eleven crumbs and a photo of a cheese. | ~street A:hold.proud+moneybag@c
{A} Has Written the Shortest Letter in the World | It says: "?" The answer was even shorter. | ~livingroom A:hold.happy+letter@c
Everybody Wants the New Hat | {a} wore a pan by mistake. Now it is the fashion. | ~city A:hips.cool^pan@l B:hips.cool^pan@r
{A} Swims in the Wrong Direction and Wins | Nobody had ever been there before. | ~beach A:cheer.happy@l medal@r*2
Chess Player Loses Against a Banana | {a} says: "It did not move at all. That made me nervous." | ~library A:cry.sad@l banana@r*2
{A} Wants More Holes in the Cheese | "They are the best part and have no calories." | ~kitchen A:hold.happy+cheese@c
Moon Gets a Mailbox | {a} threw in the first postcard and is waiting for an answer. | ~moon A:hold.happy^space+letter@c
{A} Builds the Highest House of Cards | Then somebody said "Good evening." | ~livingroom A:cry.shock@l B:wave.shy@r
Wind Steals the Laundry | {a} was taking a nap in the pants. It is fine, and now it is over the sea. | ~sky A:fly.shock@c *wind
Whole Town Laughs at One Joke | It was about {a}. {a} laughed last, but longest. | ~village A:giggle.laugh@l B:giggle.laugh@r
{A} Sits Down on a Hedgehog | Both said "Ouch." Now they are neighbours. | ~garden A:jump.shock@l hedgehog:hips.mad@r
{A} Is Driving the Smallest Train in the World | It has room for one pea. The pea has a season ticket. | ~toyroom A:sit.proud@l train@r*0.7
{A} Has Learned the Phone Book by Heart | "The ending is a little weak," it says. | ~library A:read.bored+book@c`;
    const ADS = slash(`Swap: a piano for peace and quiet./Found: one glove. It says that it is lonely./For sale: a ladder. The lower half only./Wanted: somebody who finds my glasses. I cannot read the answers./For sale: a parachute, used once, never opened./Lost: my patience, near the ticket office./Free: a tuba. Please come at night. Please come soon./Wanted: a second twin./For sale: a boomerang. I have sold it four times./Lost: a chameleon. Or perhaps not./For sale: a bed. It snores./Wanted: a cat that is afraid of mice. We have the mice./Found: a hole. The owner can bring something to put in it./For sale: half a joke. The end costs extra./Lost: a goldfish. It cannot have gone far./Wanted: a drummer who whispers./For sale: homework, nearly right./Swap: an umbrella for the sun./Found: a key. Now we need the house./Lost: a snail. It ran away on Monday. We can still see it./For sale: a magic hat. The rabbit wants to stay in it./Wanted: a very small elephant for a very small apartment./Free: 40 hamsters. Yesterday there were 20./For sale: a mirror. It looks a little like me./Wanted: somebody to count my sheep. I keep falling asleep./Lost: a joke. It was so funny!/For sale: a used balloon. Some air is missing./Found: a sandwich. It was good./Wanted: a teacher for my parrot. It knows only bad words./Swap: my brother for a bicycle. It may be a small one./For sale: a clock that is right twice a day./Lost: a left shoe. The right one is running around in circles./Wanted: a dragon with good manners, for barbecues./For sale: snow. Please pick it up before spring./Found: a wig. It bit me. It was a guinea pig./Free: good advice. Do not lick the ice./For sale: an invisible car. I forgot where I parked it./Wanted: friends for my cactus./Lost: my place in this book./For sale: a trampoline. We have hit the ceiling./Wanted: a quiet rooster./For sale: an echo, echo, echo./Found: a tail. Is it yours? Please look behind you./Swap: a cold for a warm one.`);
    const PAPERS = [['The Daily Quack', 'All the news that the ducks have found', CROWD, 'meadow street village'], ['The Jungle Journal', 'News from tree to tree', FOLKS.jungle, 'jungle river waterfall'], ['The Monster Mirror', 'The newspaper that comes at midnight', FOLKS.monster, 'haunted darkforest street'], ['The Castle Courier', 'News for kings, knights and mice', FOLKS.castle, 'castle castlehall village'], ['The Snow Herald', 'Cold news, hot off the press', FOLKS.snow, 'snow icecave village'], ['The Morning Yawn', 'The newspaper for late risers', CROWD, 'street city livingroom'], ['The Cube Chronicle', 'Six sides every day', FOLKS.cube, 'cubeworld city street'], ['The Farm Gazette', 'Fresh from the field', words('cow pig sheep goat horse chicken rooster duck dog cat mouse bull'), 'farm garden village'], ['The Desert Post', 'Dry news from the sand', words('camel snake lizard ostrich lion mummy elephant giraffe zebra cat monkey rhino'), 'desert pyramids street'], ['The Last Page', 'Only the silly things, nothing else', CROWD, 'village playground stage']];
    shelf({ id: 'j-news', type: 'fun', icon: '📰', name: 'Silly Newspapers', about: 'News that nobody needs, but everybody wants to read.', colours: ['#374151', '#fcd34d'], count: PAPERS.length, keys: 'news newspaper silly', make(i) { const [title, sub, folk, sets] = PAPERS[i], all = () => { const r = rng(hash(`news${i}`)), T = rows(NEWS), ad = bag(r, ADS), who = bag(r, folk), set = bag(r, words(sets)), was = new Map(), list = shuffle(r, T).slice(0, 100); return list.map(([h1, text, pic1], k) => { let a = who(); while (was.get(h1) === a) a = who(); was.set(h1, a); let b = who(); while (b === a) b = who(); return { t: 'words', cls: 'cl-news', title: named(h1, a, b), scene: view(cast2(pic1, a, b), rng(hash(`news${i}/${k}`)), set()), lines: [named(text, a, b), `Small ad: ${ad()}`] }; }); }; return { title, sub, get cover() { return { ...all()[0].scene, air: 0.05 }; }, pages: () => [{ t: 'cover' }, ...all(), { t: 'end' }] }; } });

    // ---------- Crazy recipes ----------
    const COOKPART = slash(`two spoons of moonlight/one very clean sock/300 grams of patience/a pinch of glitter/half a shoelace/the laugh of a duck/one small secret/seven raindrops/a slice of fog/a cup of cold wind/three yawns/one blue button/a handful of Sunday/the smell of a new book/four hiccups/one letter Q/a litre of giggles/the last bite of a cookie/two fresh ideas/a bit of sand from yesterday/one whisper/a spoonful of thunder/the hat of a mushroom/nine freckles/one good excuse/a quarter of an echo/five whole bubbles/the tail of a kite/a splash of courage/one very old joke/some fluff from under the bed/a bag of footsteps/ten blinks/the shadow of a carrot/a drop of sunset/one hop/a bunch of funny noises/two left spoons/three cold sneezes/a little bit of everything`);
    const COOKSTEP = slash(`Stir until it says sorry./Turn off the light, so that the soup can sleep./Whisper something nice into the pot./Let it stand. If it sits down, that is fine, too./Cook it for ten minutes, or until you see smoke./Mix everything, but not in this order./Beat it at cards. Then beat it with a whisk./Put a lid on it, before it gets away./Taste it. Run once around the house. Taste it again./Add salt until somebody screams./Bake it until it is as brown as a bear./Cut it into pieces and count them. One is always missing./Wait until it hiccups. Then it is ready./Shake it well. Then say sorry for it./Do not look at it for five minutes. It is shy./Pour it from one pot into another until you are bored./Throw it at the ceiling. If it stays up, eat something else./Cool it with a joke./Put a flag in it./Blow on it. It likes that./Ask your grandma what went wrong./Roll it out until it reaches the neighbours./Sing to it, or it will not rise./Warm it up under your arm./Peel it. If it has no peel, peel something else./Turn it over when it snores./Hide it from your brother./Dance around the pot three times. It helps nobody, but it is fun./Pinch it. If it says "ow," wait a little./Wash your hands. Wash them again. What was that?/Put it on a plate and look proud./Open the window. Quickly!/Comb it carefully./Add water, and then take the water out again./Fold it twice and mail it to yourself./Leave it alone. You would like that, too.`);
    const FEEDS = slash(`one giant or forty mice/four people, or one dad/nobody who has tasted it before/a soccer team, but only the goalie likes it/you and your worst enemy/six witches/one birthday/two weeks/a very brave uncle/three bears, and they are too polite to complain/a school class. They will never forget it/one dragon as a snack/seven dwarfs. Not for Snow White/eight, if you eat with your eyes/everybody who runs slowly/half an elephant/a king without taste/ten ants for a year/your teacher/a small island`);
    const JUDGE = slash(`"I have eaten worse. But not often."/"It winked at me."/"More, please! For my neighbour."/"My spoon is gone."/"A little too alive."/"I can fly now. Is that normal?"/"Tastes of Tuesday."/"Delicious! What was it?"/"I laughed. Then I cried. Then I had some more."/"Good for the skin. I washed with it."/"My tongue has moved out."/"I would like to marry this dish."/"The plate was very good."/"Five stars. I can see them now."/"My dog has buried it."/"Crunchy, although it is a soup."/"It is looking at me again."/"Finally something with a beard."/"I am green now. It suits me."/"We have used the rest to repair the roof."`);
    const COOKDISH = words('Soup Pie Stew Salad Pudding Smoothie Pancakes Sandwich Sauce Cake Noodles Jelly Toast Dumplings Porridge Curry Goulash Pizza'), COOKBASE = words('banana tomato cheese potato onion carrot corn mushroom pumpkin chili pickle egg strawberry lemon pineapple coconut apple pear cherry watermelon broccoli bone boot sock cactus flower leaf shell snowball star feather soap pencil button').filter((k) => k !== 'button'), COOKTASTE = slash('Wild/Singing/Angry/Sleepy/Royal/Secret/Exploding/Shy/Invisible/Midnight/Upside-Down/Double/Grandma\'s/Lazy/Flying/Haunted/Blue/Emergency/Dancing/Whispering/Hairy/Polite/Forbidden/Lost/Laughing/Warm Cold/Muddy/Golden/Five-Minute/Never-Ending/Sneezing/Tiny/Loud/Rainy-Day/Best Ever/Second-Best/Left-Handed/Wobbly');
    const COOKS = [['The Dragon Cooks', 'Hot recipes from a hot kitchen', 'dragon', 'chef', 'castlehall kitchen'], ['What the Witch Likes to Eat', 'Boil, bubble, burp', 'woman', 'witch', 'darkforest haunted'], ['The Pirate\'s Cookbook', '100 dishes without a plate', 'dog', 'pirate', 'shipdeck island'], ['Cooking for Monsters', 'They are not fussy', 'monster', 'chef', 'dungeon kitchen'], ['The Penguin\'s Cold Kitchen', '100 dishes that nobody warms up', 'penguin', 'chef', 'snow icecave'], ['Grandma\'s Secret Recipes', 'Please do not tell her that you have this book', 'grandma', '', 'kitchen livingroom'], ['Robot Food', 'Now with 20 percent more screws', 'robot', 'chef', 'factory lab'], ['The Pig Is the Chef', 'Mud is a vegetable', 'pig', 'chef', 'farm garden'], ['Space Snacks', 'Hold on to your dinner!', 'alien', 'chef', 'spaceship moon'], ['The Worst Cookbook in the World', 'You have been warned', 'bear', 'chef', 'kitchen restaurant']];
    shelf({ id: 'j-cook', type: 'fun', icon: '🍲', name: 'Crazy Cookbooks', about: 'Please do not cook any of this. Really, do not.', colours: ['#b45309', '#fecaca'], count: COOKS.length, keys: 'recipe recipes cook cookbook food', make(i) { const [title, sub, kind, hat, sets] = COOKS[i], all = () => { const r = rng(hash(`cook${i}`)), base = bag(r, COOKBASE), dish = bag(r, COOKDISH), taste = bag(r, COOKTASTE), part = bag(r, COOKPART), step = bag(r, COOKSTEP), feeds = bag(r, FEEDS), judge = bag(r, JUDGE), set = bag(r, words(sets)), seen = new Set(), out = []; for (let k = 0; out.length < 100 && k < 400; k++) { const b = base(), t = `${taste()} ${Title(call(b))} ${dish()}`; if (seen.has(t)) continue; seen.add(t); const n = int(r, 2, 3), l = [`${int(r, 2, 9)} ${{ corn: 'corn cobs', cheese: 'pieces of cheese', broccoli: 'heads of broccoli', soap: 'bars of soap' }[b] || many(b)}`, ...range(n).map(part)], how = [step(), step(), step()]; out.push({ t: 'words', cls: 'cl-cook', title: t, scene: { set: set(), seed: floor(r() * 1e6), who: [{ id: 'a', kind, hat: hat || undefined, pose: k % 3 ? holds(r, b) : pick(r, ['stand', 'hips', 'think', 'cheer']), face: pick(r, words('happy yum proud hmm laugh wink smug wow')), item: k % 3 ? b : undefined, at: 'l' }], things: [pile([[k % 2 ? 'pot' : 'cauldron']], 1.25, 0, 0.1, 1.5, 1.4, null).things[0]], fx: [] }, lines: [`You need: ${and(l)}.`, `How to do it: ${how.join(' ')}`, `Enough for: ${feeds()}.`, `Somebody says: ${judge()}`] }); } return out; }; return { title, sub, get cover() { return { ...all()[1].scene, air: 0.05 }; }, pages: () => [{ t: 'cover' }, ...all(), { t: 'end' }] }; } });

    // ---------- Tongue twisters ----------
    const TWIST = table(`
B: big brave brown busy bald/bear beaver bee bat bull boy butterfly/bake build buy borrow bring bounce brush/blue bananas,broken bells,big balloons,burnt bread,black boots,bouncing balls,brown bottles,bright books
C: clever cold curious crazy careful/cat cow crab camel crocodile crow/carry cook count catch cut collect/crunchy carrots,crooked candles,creamy cakes,colourful cubes,cold corn,copper coins,crumbly cookies,clean crowns
D: dizzy daring dirty dreamy/dog duck dragon dolphin deer/draw drop drag dip decorate/dozens of donuts,dusty drums,dented drums,delicious donuts,dripping donuts
F: funny fat fast friendly fluffy/frog fox fish flamingo fly/fry find fetch fold feed/fresh flowers,fine feathers,fancy flags,five forks,flying flags,frozen flowers,free fish
G: greedy giggling grumpy green gentle/goat ghost giraffe gorilla grandma/grab grow give gather glue/golden grapes,giant gifts,green guitars,glowing gems,good grapes,greasy gears
H: happy hungry hopping huge hairy/hamster hippo horse hedgehog/hide hold hang heat hug/heavy hammers,hot hot dogs,huge hourglasses,hollow houses,horrible honey,hard helicopters
L: lazy lucky little loud lonely/lion llama lizard ladybug lobster leopard/lick lift love lose lend/long ladders,lovely lemons,large lollipops,leaking lanterns,lost letters,lumpy lemons,light leaves
M: merry mad mighty muddy modern/monkey mouse monster moose mummy/mix make move munch mend/many mushrooms,magic mirrors,massive medals,missing maps,mouldy mushrooms,mini magnets
P: pretty pink proud polite plump/pig penguin parrot panda/paint pack pick peel push polish/purple pineapples,perfect pancakes,plump pumpkins,pretty pencils,pale pickles,popping popcorn,prickly pears,pink pizzas
R: red rude rapid rainy royal/rabbit rat raccoon robot rooster rhino/roll repair race read rescue/round radios,rusty rings,red rockets,rubber rings,ripped ropes,rolling rockets
S: six silly slippery sleepy sneaky/snake seal snail spider squirrel skunk sloth seagull/sell sew send slice steal stack/salty sausages,soft socks,sour strawberries,silver swords,sticky stars,sharp scissors,small suitcases,striped submarines,stinky socks
SH: shy shiny short shocked/sheep shark/shake share show shave shine/shiny shoes,sharp shells,short shovels,shiny shields,shabby shoes
T: ten tiny tired tall tough/tiger turtle toad troll/tickle take taste throw tie test/two tasty tacos,tin trumpets,tender tomatoes,toy trains,torn tickets,tall towers,twenty trophies,thin toothbrushes
W: wild wet wise wobbly worried/wolf whale walrus worm/wash wear wave want wrap/wonderful windmills,wet watermelons,wooden wands,wide wrenches,worn wrenches,white windmills
O: odd old orange only/owl octopus ostrich otter/open order offer own/old onions,oval oranges,orange oranges,other onions,open onions
K: kind keen kissing/kangaroo koala king/keep kick kiss/kitchen keys,kingly keys,kilos of keys,colourful kites,kinky kites`);
    TWIST.K[0] = 'kind keen kicking'; TWIST.K[1] = 'kangaroo koala'; TWIST.K[3] = 'kitchen keys,kingly keys,kilos of keys,colourful kites,crooked kites'; TWIST.O[0] = 'odd old orange'; const WORDPIC = { bananas: 'banana', bells: 'bell', balloons: 'balloon', bread: 'bread', boots: 'boot', balls: 'ball', bottles: 'bottle', books: 'book', carrots: 'carrot', candles: 'candle', cakes: 'cake', cubes: 'cube', corn: 'corn', coins: 'coin', cookies: 'cookie', crowns: 'crown', donuts: 'donut', drums: 'drum', flowers: 'flower', feathers: 'feather', footballs: 'football', forks: 'fork', flags: 'flag', fish: 'fish', grapes: 'grapes', gifts: 'gift', guitars: 'guitar', gems: 'gem', gears: 'gear', hammers: 'hammer', dogs: 'hotdog', hourglasses: 'hourglass', houses: 'house', honey: 'honey', helicopters: 'helicopter', ladders: 'ladder', lemons: 'lemon', lollipops: 'lollipop', lanterns: 'lantern', letters: 'letter', leaves: 'leaf', mushrooms: 'mushroom', mirrors: 'mirror', medals: 'medal', maps: 'map', magnets: 'magnet', pineapples: 'pineapple', pancakes: 'pancakes', pumpkins: 'pumpkin', pencils: 'pencil', pickles: 'pickle', popcorn: 'popcorn', pears: 'pear', pizzas: 'pizza', radios: 'radio', rings: 'ring', rockets: 'rocket', ropes: 'rope', sausages: 'sausage', socks: 'sock', strawberries: 'strawberry', swords: 'sword', stars: 'star', scissors: 'scissors', suitcases: 'suitcase', submarines: 'submarine', shoes: 'shoe', shells: 'shell', shovels: 'shovel', shields: 'shield', tacos: 'taco', trumpets: 'trumpet', tomatoes: 'tomato', trains: 'train', tickets: 'ticket', towers: 'tower', trophies: 'trophy', toothbrushes: 'toothbrush', windmills: 'windmill', watermelons: 'watermelon', wands: 'wand', wrenches: 'wrench', onions: 'onion', oranges: 'orange', keys: 'key', kites: 'kite' };
    const TB = [['Six Silly Snakes', 'Say it three times. Quickly!'], ['Twist Your Tongue', '100 sentences that trip you up'], ['Peter\'s Purple Pineapples', 'Hard to say, easy to laugh at'], ['The Knot in the Tongue', 'Please untie it after reading'], ['Bouncing Brown Bears', 'Read it aloud, or it does not count'], ['Fifty Funny Frogs', 'And fifty more of them'], ['Mumble Bumble', 'For mouths that need some exercise'], ['Blah, Blib, Blub', 'The book that turns your tongue around']];
    shelf({ id: 'j-twist', type: 'fun', icon: '👅', name: 'Tongue Twisters', about: 'Say it three times without a mistake. The clock is running!', colours: ['#be123c', '#bae6fd'], count: TB.length, keys: 'tongue twister twisters words', make(i) { const [title, sub] = TB[i], all = () => { const r = rng(hash(`twist${i}`)), L = Object.keys(TWIST), M = Object.fromEntries(L.map((k) => { const [a, n, v, o] = TWIST[k]; return [k, [bag(r, words(a)), bag(r, words(n)), bag(r, words(v)), bag(r, o.split(','))]]; })), order = bag(r, L), seen = new Set(), out = []; while (out.length < 100) { const k = order(), [a, n, v, o] = M[k], kind = n(), noun = many(kind), ad = a(), verb = v(), obj = o(), first = `${Cap(ad)} ${noun} ${verb} ${obj}`; if (seen.has(first)) continue; seen.add(first); const lv = floor(out.length / 34), ad2 = a(), lines2 = lv === 0 ? [first + '.'] : lv === 1 ? [`${first},`, `but ${ad2 === ad ? 'other' : ad2} ${noun} ${v()} ${o()}.`] : [`If ${first.toLowerCase()},`, `where are the ${obj.replace(/^(dozens of|kilos of|many|two|five|twenty) /, '')} that the ${ad} ${noun} ${verb}?`], item = WORDPIC[obj.split(' ').pop()]; const s = floor(r() * 1e6), e = Math.round(r()); out.push({ t: 'twist', no: out.length + 1, lines: lines2, scene: { set: pick(r, words('meadow street village garden stage beach forest kitchen farm')), seed: s, who: range(3).map((q) => ({ id: 'p' + q, kind, pose: q === e ? holds(rng(s), item === 'fish' ? 'fork' : item) : pick(r, words('stand cheer wave2 hips')), face: pick(r, words('happy laugh silly grin smug')), item: q === e && item && item !== 'fish' && Art().known.item(item) ? item : undefined, at: ['l', 'c', 'r'][q], size: 0.9 })), things: [], fx: [] } }); } return out; }; return { title, sub, get cover() { return { ...all()[0].scene, air: 0.05 }; }, pages: () => [{ t: 'cover' }, ...all(), { t: 'end' }] }; } });
    SHOW.twist = (page, p, api) => { // a clock: say it three times
        const box = api.inside('cl-story cl-joke'); let t0 = 0, best = 0; box.append(api.el('h3', '', `Tongue twister ${p.no}`), api.el('p', 'cl-top cl-q', p.lines.join(' ')), api.pic(p.scene, [], '')); const low = api.el('div', 'cl-low cl-reveal'), note = api.el('p', '', 'Say it three times. How fast are you?'), b = api.button('cb-btn', '⏱️ Start', 'Start the clock', () => { const now = global.performance.now(); if (!t0) { t0 = now; b.textContent = '✋ Done!'; note.textContent = 'Go! Three times!'; api.sfx('ui'); page.beat = () => { note.textContent = `${((global.performance.now() - t0) / 1000).toFixed(1)} seconds`; }; api.shown(page); } else { const s = (now - t0) / 1000; t0 = 0; page.beat = null; best = best ? min(best, s) : s; b.textContent = '⏱️ Again'; note.textContent = s < 1.5 ? 'That was too fast. Did you really say it?' : `${s.toFixed(1)} seconds! ${best < s ? `Your best: ${best.toFixed(1)}` : s < 8 ? 'What a fast tongue!' : 'Good. Now without a mistake!'}`; api.sfx('coin'); } }); note.setAttribute('role', 'status'); low.append(b, note); box.append(low);
    };
    // ---------- Poems: two lines that begin | two lines that end. The animal {x} has one syllable, then the lines dance ----------
    const SHORTY = words('cat dog bear fox wolf pig cow bull sheep goat horse mouse rat sloth skunk moose bat seal frog toad snake owl duck crow shark whale squid crab snail bee ant worm ghost troll');
    const START = rows(`
The {x} put on a wedding dress/and caused a truly dreadful mess. | ~livingroom X:stand.shock^flower@c
A {x} once tried to bake a cake./It used a brick. A small mistake! | ~kitchen X:hold.hmm^chef+cake@c
The {x} went out to buy some bread/and bought a big black hat instead. | ~street X:hold.happy^top@c
A {x} sat down upon a chair./It broke. It sat down on the air. | ~livingroom X:sit.shock@l chair@r
The {x} jumped on a trampoline/and saw the King, and saw the Queen. | ~garden X:jump.wow@trampoline trampoline@c
A {x} that had a little cold/sneezed so that all the houses rolled. | ~village X:stand.sick@c *wind
The {x} was swimming in the soup./The noodles made a double loop. | ~kitchen X:cheer.yum@l noodles@r*2
A {x} was reading upside down/the longest book in all the town. | ~library X:read.happy+book@c
The {x} had lost its other shoe/and looked for it till half past two. | ~bedroom X:hold.sad+shoe@c
A {x} that lived beside the sea/invited twenty crabs to tea. | ~beach X:hold.happy+teapot@l crab:cheer.happy@r
The {x} got up at half past ten,/said "Far too early!", slept again. | ~bedroom X:lie.sleep@c *zzz@X
A {x} was painting all day long/a portrait, but the nose was wrong. | ~garden X:hold.hmm+brush@c
The {x} bought a balloon in red/and flew across the garden shed. | ~sky X:float.wow+balloon@c
A {x} had learned to play the drum/with both its ears and with its thumb. | ~stage X:hold.happy+drum@c
The {x} was standing on one leg/and balancing a boiled egg. | ~meadow X:balance.happy@l egg@r*1.6
A {x} that wanted to be tall/climbed up on top of a big ball. | ~circus X:balance.scared@ball ball@c*1.7
The {x}'s tooth hurt. Oh, what a shame!/It could not even say its name. | ~livingroom X:cry.cry@c
A {x} put salt into its tea/and said: "This tastes just like the sea!" | ~kitchen X:hold.yum+teapot@c
A {x} once wrote a letter to/the moon: "Good night! How do you do?" | ~meadow !night X:hold.happy+letter@l moon@r*2
A {x} had fleas. It taught them all/to dance the tango in the hall. | ~castlehall X:dance.happy@c *notes@X
The {x} sat down to write a song./It had one word and was too long. | ~meadow X:hold.hmm+pencil@c *notes@X
A {x} was scared of its own feet./They followed it along the street. | ~street X:run.scared@c
The {x} ate cheese before it slept/and dreamed of mice who sang and leapt. | ~bedroom X:hold.yum+cheese@l mouse:dance.happy@r
A {x} with glasses on its nose/read every book, and then its toes. | ~library &glasses X:look.happy@c
The {x} went skiing down the stairs/on two old, rather wobbly chairs. | ~hauntedhouse X:cheer.wow@l chair@r
A {x} stood waiting for the bus/and made a most tremendous fuss. | ~street X:stomp.mad@c
The {x} gave everyone a treat:/an ice cream for each of its feet. | ~beach X:hold.happy+icecream@c
A {x} that could not find its bed/slept in the kitchen sink instead. | ~kitchen X:lie.sleep@c *zzz@X
The {x} was king for just one day/and sent all Mondays far away. | ~castlehall X:hips.proud^crown@c
A {x} had wished for wings to fly./It got a very nice new tie. | ~meadow &tie X:stand.sad@c
The {x} took a long bath in jam./It said: "How sticky now I am!" | ~bathroom X:cheer.yum@l jam@r*2
A {x} was dancing in the rain./It slipped, got up and danced again. | ~street !rain X:dance.happy@c
The {x} got up before the sun/and ate up every breakfast bun. | ~kitchen X:hold.yum+pancakes@c
A {x} found out that it could whistle./It sat, so happy, on a thistle. | ~meadow X:sit.whistle@c *notes@X
The {x} went for a little walk/and asked each stone to have a talk. | ~mountain X:walk.happy@l rock@r
The {x} had bought a telescope/and saw the moon wash with some soap. | ~meadow !night X:hold.wow+telescope@l moon@r*2
A {x} forgot its own birthday/and sent the birthday cake away. | ~livingroom X:hold.shock+cake@c
The {x} was driving in a car./With no wheels on, you don't get far. | ~street X:ride.proud@toycar toycar@c*1.8
A {x} had hiccups, what a night!/It jumped and switched on every light. | ~bedroom !night X:jump.shock@l lamp@r
The {x} once knitted such a hat/that twenty mice could live in that. | ~snow X:stand.proud^beanie@c
A {x} had built a house of cheese./The mice said "Thank you!" and "More, please!" | ~meadow X:hips.proud@l cheese@c*2 mouse:cheer.love@r
The {x} sang loudly in the night./It gave the neighbours quite a fright. | ~village !night X:sing.open@c *notes@X
A {x} that travelled round the world/came back with all its hair quite curled. | ~station X:walk.happy+suitcase@c
The {x} had never seen the snow./It asked the snowman: "Where's your toe?" | ~snow X:hips.hmm@l snowman:stand.happy@r
A {x} was digging for some gold/and found a sandwich, blue and old. | ~desert X:hold.sick+sandwich@c *hole@X
The {x} put on both boots all wrong/and walked in circles all day long. | ~village X:walk.dizzy@l boot@r*1.4
A {x} fell in a paint pot, splash!/It sold itself as art, for cash. | ~museum X:stand.proud@l bucket@r*1.5 rainbow@b*1.2
The {x} had bought a magic wand/and turned the carpet to a pond. | ~livingroom X:hold.wow+wand@c *puddle@X
A {x} was late. It ran, it ran,/and even passed the mailman's van. | ~street X:run.happy@c *speed@X
The {x} sat underneath a tree/and waited for a cup of tea. | ~forest X:sit.happy@c
A {x} that wanted to catch flies/had honey on its nose and eyes. | ~meadow X:hold.yum+honey@c *flies@X
The {x} had made a paper boat/and sailed it in its winter coat. | ~river X:hold.happy+boat@c
A {x} once slept inside a shoe./The shoe was small. The {x} was, too. | ~bedroom X:lie.sleep@l*0.6 shoe@r*2.6
The {x} had stolen all the pears/and put them underneath the stairs. | ~garden X:hold.smug+pear@c
A {x} met an astronaut one day/and asked him for the Milky Way. | ~moon X:hips.hmm@l kid:wave.happy^space@r
A {x} had wheels and thought: "How quick!"/It rolled downhill and then was sick. | ~street X:ride.dizzy@skateboard skateboard@c
The {x} was playing hide and seek/and hid so well, it took a week. | ~forest X:hide.smug@l pine@r
A {x} had made a little hole/inside its pocket, for a mole. | ~meadow X:shrug.silly@c *hole@X
The {x} blew bubbles with its gum./It flew away. Now that looks fun! | ~sky X:fly.wow@c *boom@r
A {x} that wore a pirate hat/was seasick on the garden mat. | ~garden X:stand.sick^pirate@c
The {x} had bought a pair of skates/and slid through forty dinner plates. | ~kitchen X:slip.shock@c
A {x} was polishing the moon./"I'll need," it said, "a longer broom." | ~meadow !night X:hold.hmm+broom@l moon@r*2
The {x} had told a joke so good/that all the trees laughed in the wood. | ~forest X:giggle.laugh@c
A {x} wrote "Closed" upon its door/and slept from ten till half past four. | ~village X:lie.sleep@l door@r
The {x} was playing chess with bees./They won. They always won with ease. | ~garden X:sit.hmm@l bee:cheer.happy@r
A {x} once swallowed a small bell./Now everyone can find it well. | ~street X:walk.shy@l bell@r*1.6
The {x} had put its hat on ice./"A nice cool head," it said, "feels nice." | ~icecave X:hips.cool^top@c
A {x} was learning how to hop./It started well, but could not stop. | ~meadow X:jump.shock@c
The {x} sold air in plastic bags,/with little ribbons, bows and tags. | ~beach X:hold.smug+gift@c
A {x} was asked: "What's two and two?"/It said: "It depends. What would you do?" | ~classroom X:shrug.silly@l owl:hips.hmm@r
The {x} had brushed its teeth with glue./It smiled all day. What could it do? | ~bathroom X:hold.grin+toothbrush@c
A {x} was carrying a door,/but had no house. What was it for? | ~street X:stand.happy@l door@r
The {x} was knocking on a tree./The tree said: "There is only me." | ~forest X:stand.hmm@l tree@r
A {x} had lost its shadow. Then/it bought another, in size ten. | ~street !evening X:hold.happy+coin@c
The {x} was fishing in a hat./It caught a sock, and that was that. | ~river X:hold.blank+sock@c
A {x} was driving to the moon./The bus was full. It left at noon. | ~moon X:cheer.happy@l bus@r*1.6
The {x} had bought a grand piano/and pushed it up a small volcano. | ~mountain X:push.sad@l piano@r
A {x} was talking to a wall./The wall was not surprised at all. | ~dungeon X:stand.open@c
The {x} made soup without a pot./The floor was wet. The soup was hot. | ~kitchen X:shrug.shy+spoon@c *puddle@X
A {x} wore rubber boots in bed,/in case of puddles, so it said. | ~bedroom X:lie.happy@l boot@r*1.3
The {x} played soccer with a pea./It scored a goal, and lost its key. | ~stadium X:kick.happy@c
A {x} grew carrots in its ear/and had fresh salad all the year. | ~garden X:hold.happy+carrot@c
The {x} was juggling with three eggs./Two landed somewhere on its legs. | ~kitchen X:up.shock@l friedegg@r*1.6
A {x} once dressed up as a chair./It worked. Then someone sat down there. | ~livingroom X:sit.shock@l man:stand.laugh@r
The {x} was late for its own wedding./It got all tangled in the bedding. | ~bedroom X:run.shock^top@c
A {x} was sending smoke signs: "Hey!/Please bring me something sweet today!" | ~mountain X:wave.happy@l campfire@r *smoke@r
The {x} found a trombone and blew./A sandwich and a sock flew, too. | ~stage X:hold.wow+trumpet@l sock@r*1.4
A {x} was counting all its spots./It got to seven. Then to lots. | ~meadow X:hips.dizzy@c
The {x} was painting stripes on eggs./It painted some on both its legs. | ~farm X:hold.happy+brush@l egg@r*1.8
A {x} once got a parking fine/for standing on a yellow line. | ~street X:hold.mad+letter@c
The {x} was sure that it could sing./The mirror cracked. So did the king. | ~castlehall X:sing.proud@l man:cry.shock^crown@r
A {x} tried yoga on a mat/and had to stay a week like that. | ~livingroom X:balance.scared@c
The {x} was in a pillow fight./The feathers flew the whole long night. | ~bedroom X:cheer.laugh+pillow@c feather@r*1.6
A {x} was sitting on the sun,/just for a moment, just for fun. | ~sky X:sit.shock@sun sun@c*2
The {x} had built a boat of cheese./It sailed for one day on the seas. | ~beach X:hips.proud@l cheese@r*2
A {x} was teaching stones to roll./They did it well. They reached the goal. | ~mountain X:cheer.proud@l rock@r
The {x} bought roses for its aunt./She ate them, thorns and all. (You can't.) | ~garden X:hold.happy+flower@l goat:stand.yum@r
A {x} was hanging upside down/and said: "Who turned the world around?" | ~jungle X:flip.wow@c
The {x} had opened up a shop/for single socks. It could not stop. | ~shop X:hold.proud+sock@c
A {x} was hiccuping in rhyme:/"Hic-hop, tick-tock, it's supper time!" | ~kitchen X:hips.shock@l clock@r*1.6
The {x} had found a talking pear./It said: "Please leave me over there." | ~garden X:jump.shock@l pear@r*2
A {x} was waiting for its toast./It jumped. The toast jumped higher. Almost. | ~kitchen X:jump.wow@l toaster@r*1.7
The {x} was dreaming it could bake./It woke up, and it was a cake. | ~bedroom X:sit.shock@l cake@r*1.8`);
    const FINISH = rows(`
Its friends all laughed and clapped a lot./It took a bow, right on the spot.
So if you see it, say hello,/and give it cake before you go.
And when the evening bell went "dong",/it sang a rather silly song.
Its mother said: "What have you done?"/It said: "I only had some fun."
And ever since, on every day,/it does it in the same old way.
"That's nice," it said, "but now I think/I need a nap and then a drink."
A crow looked down and shook its head/and said: "I should have stayed in bed."
Then it went home at half past three/and climbed, quite tired, up a tree.
The mailman saw it, dropped the mail/and ran back home, a little pale.
The king himself came to the spot/and asked: "Is this a sport or not?"
"Again!" cried all the girls and boys/and made a quite enormous noise.
And that is why, from spring to spring,/it never does another thing.
It wrote it down, and that is how/you come to read about it now.
The newspaper was there by two/and wrote: "It's strange, but it is true."
Then someone shouted: "Time to eat!"/and it was quickest on its feet.
Its grandma said: "When I was small,/we did such things against a wall."
It's Tuesday now. It's still not done./On Wednesday it will be more fun.
The cat next door just raised one brow/and said a long and quiet "Meow."
"Is that allowed?" a beetle cried./"Of course," it said, and looked with pride.
And if it has not stopped since then,/it's doing it right now, again.
It bowed, it waved, it blew a kiss/and said: "There's nothing quite like this!"
A doctor came and said: "Well, well!/You need some ice cream, I can tell."
The teacher said: "That's wrong, my dear,/but please do it again next year."
The moon looked down and had to grin./A star fell off. It hurt its chin.
Now do not try this on your own./Invite some friends. Or use the phone.
It sneezed three times and said: "Oh dear,/I think the end of this is near."
It bought a ticket to the coast/and ate a little buttered toast.
The birds sang loudly "Tra-la-la."/Its uncle clapped and said "Hurrah!"
"The world is round," it said, "and so/I'll come back here, if I just go."
And you? What would you do instead?/Think well, and tell me. Then: to bed!
It got a medal made of tin/and wears it proudly on its chin.
The end was sticky, short and sweet./It had to wash its hands and feet.
A snail had seen it all and said:/"That was too fast," and went to bed.
So never, ever, nevermore/leave socks and butter on the floor.
It shrugged and said: "I don't know why./Some days are odd. I still say hi."
The mayor gave a lengthy speech./It used the time to eat a peach.
Its brother said: "That's nothing new./I did it, too, but I did two."
They built a statue, made of clay./It fell down on the seventh day.
It laughed so hard, it lost its hat./The wind has got it. That was that.
"Tomorrow," it said, "I will rest."/But then it did it in a vest.
It woke up in the afternoon./It was a dream. It ended soon.
A spider wrote it on the wall./The rain came by and washed it all.`).map((r) => r[0].split('/'));
    const PB = [['The Cow in the Wedding Dress', '100 poems that nobody has to learn'], ['Moon Soup', 'Poems to read under the blanket'], ['The Sloth Who Was Late', 'Rhymes with fur, fins and feathers'], ['Quack, Said the Poet', '100 poems with a nose']];
    shelf({ id: 'j-poem', type: 'fun', icon: '🪶', name: 'Funny Poems', about: 'Four lines, one animal and a lot of nonsense.', colours: ['#7e22ce', '#fef08a'], count: PB.length, keys: 'poem poems rhyme rhymes', make(i) { const [title, sub] = PB[i], all = () => { const r = rng(hash(`poem${i}`)), was = new Map(), list = shuffle(r, START).slice(0, 101), end = bag(r, FINISH), who = bag(r, SHORTY); return list.map(([two, pic1], k) => { let x = who(), e = end(); const old = was.get(two); while (old && (old[0] === x || old[1] === e)) { x = who(); e = end(); } was.set(two, [x, e]); const fix = (s) => s.replace(/\bA \{x\}/g, Cap(an(call(x)))).replace(/\{x\}/g, call(x)); return { t: 'words', cls: 'cl-poem', title: `Poem ${k + 1}: The ${Title(call(x))}`, scene: view(pic1.replace(/@X\b/g, '@' + x).replace(/\bX:/g, x + ':'), rng(hash(`poem${i}/${k}`)), 'meadow'), lines: [...two.split('/').map(fix), ...e] }; }); }; return { title, sub, get cover() { return { ...all()[0].scene, air: 0.05 }; }, pages: () => [{ t: 'cover' }, ...all(), { t: 'end' }] }; } });

    // ---------- 100 excuses, 100 rules, 100 thoughts of a cat ... text | picture. {A} = a penguin (any animal) ----------
    const LISTS = [
        ['100 Excuses for Lost Homework', 'Please use every one only once', 'street classroom garden', `
{A} has eaten it. With ketchup. | A:hold.yum+pencil@c
{A} has made a boat out of it and sailed away. | ~river A:cheer.happy@l boat@r*1.6
{A} is still reading it and laughs at every line. | A:read.laugh+book@c
{A} needed a blanket. Now it is asleep, and I am not allowed to wake it. | A:lie.sleep@c *zzz@A
{A} has swapped it for two bananas. The bananas were good. | A:hold.happy+banana@c
{A} sneezed on it. Now it is in the next town. | A:stand.sick@c *wind
{A} is sitting on it and will not get up. | A:sit.smug@c
{A} has buried it in the garden, next to a bone. | ~garden A:hold.happy+shovel@c *hole@A
{A} has cut it into very pretty stars. | A:hold.proud+scissors@l star@r*1.4
{A} has taken it to the moon. It wants to publish it there. | ~moon A:wave.happy^space@c
{A} has turned it into a song. It is about fractions. | ~stage A:sing.open@c *notes@A
{A} has locked it in a treasure chest and swallowed the key. | A:shrug.shy@l openchest@r
{A} has spilled cocoa on it. The cocoa got a better mark. | A:hold.shock+cocoa@c
{A} has sent it to its grandma by mail. She is very proud. | A:hold.happy+letter@c
{A} has tied it to a balloon. Look, up there! | ~sky A:hold.wow+balloon@c
{A} needed it to light the campfire. It was very warm homework. | ~forest A:sit.happy@l fire@r
{A} thinks that it is a love letter and will not give it back. | A:hold.love+letter@c *hearts@A
{A} has corrected it. Now everything is wrong. | A:hold.proud+pencil@c
{A} has sold it to the museum. It hangs between two kings. | ~museum A:hips.proud^crown@c
{A} has made confetti out of it. It was a good party. | A:cheer.happy^party@c *confetti@A
{A} has washed it. It is very clean and very empty now. | ~bathroom A:hold.happy+soap@c *bubbles@A
{A} has hidden it so well that it cannot find it itself. | A:hold.hmm+lantern@c
{A} is using it as a map and is in Australia by now. | ~desert A:hold.hmm+map@c
{A} has packed it in its suitcase and gone on vacation. | ~station A:walk.happy+suitcase@c
{A} waved a wand. The homework is a frog now. Here you are! | A:hold.wow+wand@l frog:stand.mad@r
{A} has baked it into a cake. Would you like a piece? | ~kitchen A:hold.proud^chef+cake@c
{A} plays it on the guitar. It is a hit. | ~stage A:hold.cool+guitar@c
{A} has put it on the fridge because it is so beautiful. | ~kitchen A:point.proud@l fridge@r
{A} has painted it blue. All of it. | A:hold.happy+brush@c
{A} has called it "boring." Since then it does not talk to me. | A:hips.bored@c
{A} has taken a photo of it and lost the photo. | A:hold.shock+camera@c
{A} has thrown it into the volcano, to be on the safe side. | ~lava A:hips.proud@l volcano@rr
{A} has built a nest out of it. There are eggs in it now. | A:stand.love@l nest@r*2
{A} is a detective and needs it as evidence. | A:hold.hmm^detective+magnifier@c
{A} has blown it out like a candle. Do not ask me how. | A:hold.shock+candle@c
{A} has shown it to its lawyer. | ~city &tie A:hold.smug+letter@c
{A} has dressed a snowman with it. | ~snow A:cheer.happy@l snowman:stand.happy@r
{A} rolled over it with a scooter. Four times. | ~street A:ride.happy@scooter scooter@c
{A} says that it was for the day after tomorrow. | A:shrug.silly@c
{A} has swallowed it because spies were coming. | A:stand.cool@c
{A} has taught it to fly. We are both very proud. | ~sky A:cheer.happy@l plane@r
{A} has given it a name, and now it is part of the family. | ~livingroom A:hug.love@l teddy@r
{A} has stuck it to the ceiling. I can see it, but I cannot reach it. | ~livingroom A:up.sad@c
{A} has put it into the bathtub, and it has shrunk. | ~bathroom A:shrug.shock@l bathtub@r
{A} has used it as a tent. Nobody was in it when it rained. | ~forest A:stand.sad@l tentt@r*1.5
{A} has planted it. In spring we will have a homework tree. | ~garden A:hold.happy+bucket@c
{A} has fallen in love with my pencil. They have run away together. | A:hold.love+pencil@c
{A} has put it into a bottle and thrown it into the sea. | ~beach A:hold.happy+bottle@c
{A} thought that it was a hat. It looked very good. | A:hips.cool^top@c
{A} says that YOU have it. Please look in your bag. | ~classroom A:point.smug@c`],
        ['100 Rules for Young Pirates', 'Learn them by heart, or walk the plank', 'shipdeck beach island', `
Never bite a shark. It is better at it than you. | A:stand.scared^pirate@l shark:stand.grin@r
A pirate brushes his teeth. Both of them. | A:hold.happy^pirate+toothbrush@c
Say "Arrr" and not "Hello." Say "Arrr" and not "Goodbye," either. | A:stand.open^pirate@l B:wave.happy^pirate@r
X marks the spot. If there is no X, make one. | A:hold.hmm^pirate+map@c
The parrot is always right. Ask the parrot. | parrot:hips.smug@r A:stand.hmm^pirate@l
Do not dig a hole in the ship. | A:hold.shock^pirate+shovel@c *hole@A
Share your treasure. Say "one for you, two for me." | A:cheer.happy^pirate@l openchest@r
Do not sing after midnight. The whales will sing along. | ~shipdeck !night A:sing.open^pirate@c *notes@A
A wooden box is a treasure chest when you pull a serious face. | A:hips.proud^pirate@l chest@r
If the waves make you sick, look at the sky. Do not look at the soup. | A:stand.sick^pirate@c
Never fight on an empty stomach. Never fight on a full one. Best of all: eat. | A:hold.yum^pirate+meatball@c
The captain sleeps in the bed. All the others sleep in the captain's socks. | A:lie.sleep^pirate@c *zzz@A
Do not trust an island that breathes. | ~island A:stand.scared^pirate@c
Black flag: "We are dangerous." White flag: "We have run out of cake." | A:hold.sad^pirate+whiteflag@c
Never lend your sword to the cook. It smells of onions afterwards. | A:hold.sick^pirate+sword@c
If you find a message in a bottle, answer it. That is polite. | ~beach A:read.happy^pirate+book@l bottle@r*1.5
Look through the thin end of the telescope. No, the other one. | A:hold.shock^pirate+telescope@c
Do not count coins aloud. | A:hold.shy^pirate+coin@c
A hammock has two sides. The other one is the floor. | A:lie.dizzy^pirate@c *stars@A
Never throw the anchor without a rope. | A:look.shock^pirate@l anchor@r
Clean the deck on Monday. On Tuesday look at it proudly. | A:hold.happy^pirate+broom@c
Being afraid is allowed. Being afraid of seagulls is normal. | A:run.scared^pirate@l seagull:fly.mad@r
Rubber ducks may come on board. They are good in a fight. | A:hold.proud^pirate+duckling@c
Whoever asks "Are we there yet?" has to steer. | A:hips.bored^pirate@l B:point.happy^pirate@r
Knots are important. Knots in shoelaces are not. | A:fall.shock^pirate@c
Do not paint your nose red. It confuses the other ships. | A:hold.silly^pirate+brush@c
Fire the cannon only when nobody is asleep in it. | A:stand.shock^pirate@l cannon@r
Laugh loudly. Then nobody hears your tummy. | A:hips.laugh^pirate@c
Never swap your boat for a boot. Read the contract twice. | A:hold.sad^pirate+boot@c
Fog is the best time for hide and seek. | A:hide.happy^pirate@c !fog
An octopus wins every time you shake hands. | A:stand.happy^pirate@l octopus:cheer.happy@r
Old pirates tell long stories. Bring something to eat. | grandpa:stand.open^pirate@r A:hold.yum^pirate+popcorn@l
Treasure is heavy. Friends can carry. | A:cheer.happy^pirate@l openchest@c B:cheer.happy^pirate@r
If the sea is too big, begin with a puddle. | A:jump.happy^pirate@c *puddle@A
Do not wear your hat in a storm. Hold it. | A:up.shock^pirate@c !storm
The best pirate is the one who goes home for dinner. | A:walk.happy^pirate@c
You cannot play cards here. The captain is standing on the deck. | A:sit.hmm^pirate@l B:stand.smug^pirate@r
Always leave the last cookie. Always watch who takes it. | A:hold.yum^pirate+cookie@c
Never shake hands with a crab. It does not let go. | A:jump.shock^pirate@l crab:stand.mad@r
Tell the moon "Good night." It steers with you. | !night A:wave.happy^pirate@l moon@r*2`],
        ['100 Things a Cat Thinks', 'She will never tell you', 'livingroom kitchen garden', `
I am not on the table. The table is under me. | cat:sit.smug@c
I was here first. I am always here first. | cat:hips.proud@c
That glass wanted to fly. I only helped it. | cat:stand.smug@l bottle@r*1.5
The box is mine. You may keep the thing that was in it. | cat:sit.happy@l crate@r
You may pet me. Three times. That was four. | cat:stand.mad@r Y:stand.shock@l
I sleep eighteen hours a day. Somebody has to do it. | cat:lie.sleep@c *zzz@cat
A closed door is an insult. | cat:cry.mad@l door@r
Now it is open. I do not want to go through it anymore. | cat:hips.bored@l door@r
The dog brings the stick back. Every time. Poor dog. | cat:hips.smug@r dog:run.happy@l
My bowl is half empty. So I am starving. | cat:cry.cry@l bowl@r*1.3
At four in the morning everybody should be awake. | !night cat:sing.open@c
I run through the house at night. Do not ask me why. I do not know. | !night cat:run.wow@c *speed@cat
Your keyboard is warm. So I am working now. | cat:sit.proud@l computer@r
I saw a bird. I made that sound. It was embarrassing. | cat:stand.shy@l bluebird:fly.laugh@r
I bring you a mouse, and you scream. You are welcome. | cat:hips.proud@l mouse:wave.happy@r
The red dot will be mine one day. | cat:run.mad@c
Water is for drinking. Not for bathing. Remember that. | ~bathroom cat:run.shock@l bathtub@r
I am not fat. I am full of plans. | cat:sit.smug@c
Your black pants need some white hair. There you go. | cat:hug.love@r Y:stand.sad@l
Everybody loves me. That is not surprising. | cat:hips.cool@c
I do not come when you call me. I come when the can opens. | cat:run.love@l fish:stand.shock@r
The plant looked at me first. | cat:hips.mad@l cactus@r
I hide so well that only my tail can be seen. | cat:hide.smug@c
Today I love you. We will see about tomorrow. | cat:hug.love@r Y:hug.happy@l
I am looking at the wall. The wall knows why. | cat:stand.blank@c
A sofa is a tree for indoors. | cat:hips.proud@l sofa@r
I can hear a can of tuna two houses away. | cat:stand.wow@c *exclaim@cat
If I sit on your newspaper, you have read enough. | cat:sit.smug@r Y:sit.sad@l
The vacuum cleaner and I are at war. | cat:fight.mad@l robotvac@r*1.6
Sorry is a word for dogs. | cat:hips.smug@l dog:cry.cry@r
I fit in there. I also fit in there. I am a liquid. | cat:cheer.wow@l pot@r*1.6
Monday is just like Sunday. You do it wrong. | cat:lie.happy@c
I licked it. So it belongs to me. | cat:stand.yum@l icecream@r*1.5
Your lap is reserved. By me. For life. | cat:sit.love@r Y:sit.happy@l
I did not fall. I was testing the floor. | cat:fall.cool@c
The Christmas tree is for me, isn't it? | cat:jump.wow@l xmas@r
I washed my left paw. That is enough for today. | cat:hips.happy@c
Every cat needs two breakfasts. Three are better. | cat:hold.yum+sushi@c
The cat in the mirror copies everything I do. How rude. | cat:stand.hmm@l mirror@r*2
I am the king of the house. You are the one who opens the cans. | cat:hips.proud^crown@c`],
        ['100 Signs That Your Teacher Is a Robot', 'Look closely. Do not make a sound.', 'classroom', `
She knows everything. Even what you wanted to say. | robot:point.smug@r Y:sit.shock@l
At recess he does not eat an apple. He eats a battery. | robot:hold.yum+battery@c
When she laughs, a printer starts somewhere. | robot:hips.laugh@c
He has written "beep" under your story. That was praise. | robot:show.happy+book@r Y:hips.hmm@l
Her hair is always the same. Exactly the same. It is painted on. | robot:hips.cool@c
In the rain he squeaks a little. | ~street !rain robot:walk.sad@c
She says "Please wait" and then does not move for ten minutes. | robot:stand.blank@c
He never forgets a birthday. He also knows the weather on that day. | robot:hold.happy+cake@c
At three o'clock she plugs herself in. | robot:lie.sleep@c *zzz@robot
He counts the class. With a red light. | robot:point.mad@r Y:up.shock@l
She can write on the board with both hands. And with the third one. | robot:up.proud@l board@r
He says "Error" when somebody asks "Why?" three times. | robot:stand.dizzy@r Y:hips.smug@l *huh@robot
Magnets stick to her. There is a shopping list on her back. | robot:stand.shock@l magnet@r*1.4
He has never yawned. You have never seen his mom. | robot:hips.blank@c
When you tap on her head, it goes "bong." | robot:stand.mad@r Y:jump.shock@l
He runs the 100 metres in one second. In a suit. | ~stadium robot:run.proud@c *speed@robot
She finds chewing gum with radar. | robot:point.wow@r Y:hide.shy@l
He dances like a robot. That is not an accident. | ~stage robot:dance.happy@c *notes@robot
In her desk there is an oil can instead of a lunch box. | robot:hold.yum+bottle@c
He repeats every sentence. He repeats every sentence. | robot:stand.open@c
She says "Good morning" at the same second every day. | robot:wave.happy@l clock@r*1.6
He can sharpen pencils in his ear. | robot:hold.proud+pencil@c
In the class photo he blinks. In green. | robot:hold.happy+camera@c
She loves the photocopier. It is her cousin. | robot:hug.love@l computer@r *hearts@robot
He drinks tea with a screw in it. Stirred twice, to the right. | robot:hold.happy+teapot@c
Once her arm fell off. She said: "That happens to everybody." | robot:hold.shy+wrench@c
He needs no key. The door opens because it is afraid. | robot:walk.mad@l door@r
She knows the number of all the steps in the school. And of all the peas in the cafeteria. | robot:hips.proud@c
He sings very well, but always the same ringtone. | robot:sing.open@c *notes@robot
In the summer she stands in a closet. | robot:lie.blank@l closet@r
He smiles exactly four seconds. Then his face takes a break. | robot:hips.happy@c
She speaks 40 languages. With you she speaks slowly. | robot:stand.open@r Y:stand.hmm@l
His shadow has an antenna. | ~street !evening robot:stand.shy@c
She says "Not enough memory" when you ask for less homework. | robot:shrug.smug@r Y:beg.sad@l
He irons his shirt with his hand. While he is wearing it. | robot:hips.cool@c *steam@robot
She catches the ball without looking. She has never missed one. | ~stadium robot:up.cool@l ball@r
He is afraid of only one thing: a glass of water. | robot:run.scared@l bucket@r*1.4
Her favourite animal is the toaster. | robot:hug.love@l toaster@r*1.6
He says "Goodbye, unit 14". Your name is Tim. | robot:wave.happy@r Y:wave.hmm@l
She is really very nice. Perhaps all robots are. | robot:hug.happy@r Y:hug.happy@l *hearts@robot`],
        ['100 Presents That Nobody Wants', 'But the ribbon is pretty', 'livingroom bedroom garden', `
One sock. The other one comes next year. | A:hold.blank+sock@c
A cactus to cuddle. | A:hold.shock+cactus@c
A bucket full of air. Please bring back the bucket. | A:hold.hmm+bucket@c
A drum, for your neighbour's baby. | baby:cheer.laugh@l drum@c A:cry.shock@r
A puzzle with 5,000 pieces. All of them are blue. | A:sit.sad@l moneybag@r
A cheese from the year 1950. | A:hold.sick+cheese@c *flies@A
A left shoe in a very nice box. | A:hold.hmm+shoe@c
A clock that says "too late" every hour. | A:hold.mad+clock@c
A skunk with a bow. | A:run.scared@l skunk:wave.love@r
An umbrella with holes, for people who like to be wet. | !rain A:stand.sad+umbrella@c
A toothbrush that has already been used. Only a little. | A:hold.sick+toothbrush@c
A book with the title "How to Unwrap a Present." | A:read.bored+book@c
A bone. The dog says thank you. | A:hold.blank+bone@l dog:cheer.love@r
A very long speech by your uncle. | man:stand.open@r A:lie.sleep@l
A melted snowman, in a bucket. | A:cry.cry@l bucket@r*1.4
A trumpet, at six in the morning. | A:hold.shock+trumpet@c *notes@A
A bar of soap that smells of fish. | A:hold.sick+soap@c
A brick. "For your collection!" You do not have a collection. | A:shrug.hmm@l brick@r
A balloon that somebody has already popped. | A:cry.sad@c
A bill for the last present. | A:hold.shock+letter@c
A parrot that only says "What else?" | A:hips.mad@l parrot:stand.open@r
A flower. It bites. | A:hold.shock+flower@c
Socks made of spaghetti. | A:hips.silly@l noodles@r*1.4
A box, and in it a box, and in it a box, and in it: nothing. | A:shrug.sad@l gift@r*1.6
A magnet for people without a fridge. | A:hold.hmm+magnet@c
A ladder. You live in a basement. | A:hips.hmm@l ladder@r
A photo of the present that you wanted. | A:hold.sad+photo@c
A hammer, wrapped in very thin paper. "Guess!" | A:hold.bored+hammer@c
A candle for a cake that somebody else has eaten. | A:hold.sad+candle@c
An egg. Something is knocking inside. | A:hold.scared+egg@c
A fan for the winter. | ~snow A:stand.scared@l fan@r*1.6
Soup in a sieve. | ~kitchen A:hold.shock+spoon@l pot@r
A key. "The car comes when you are 40." | A:hold.sad+key@c
A map of your own bedroom. | A:hold.bored+map@c
A pillow filled with alarm clocks. | A:stand.shock+pillow@c
An onion, wrapped in lots of paper. You cry at the end. | A:hold.cry+onion@c
A ticket for a train that left yesterday. | ~station A:hold.sad+ticket@c
A very small elephant. It looks a lot like a mouse. | A:hips.hmm@l mouse:up.happy@r
A garden gnome that looks at you at night. | !night A:stand.scared@l snowman:stand.smug@r
Homework for the summer. With a bow! | A:cry.cry@l book@r*1.4`],
        ['100 Good Reasons to Stay in Bed', 'Read them slowly. You have time.', 'bedroom', `
The bed would be sad without me. | A:lie.love@c
My pillow and I are in the middle of an important talk. | A:hug.happy+pillow@c
Outside there are Mondays. | A:hide.scared@c
Somebody has to guard the blanket. | A:sit.proud@c
My left foot is still asleep. I will not wake it. | A:lie.happy@c
The floor is cold. It said so itself. | A:sit.scared@c
I have not finished my dream. I want to know who wins. | A:lie.sleep@c *zzz@A
Statistics say: in bed nobody falls over. | A:lie.smug@c
The sun has not got up, either. | !night A:lie.sleep@l moon@r*2
A teddy is lying on my arm. I cannot move. | A:lie.happy@l teddy@r
I am a caterpillar. Please come back in spring. | caterpillar:lie.sleep@c
My slippers have run away together. | A:shrug.shock@l shoe@r*1.4
It is raining. At least somewhere. | !rain A:lie.happy@c
The early bird catches the worm. I do not like worms. | A:hips.sick@l worm:wave.happy@r
I am practising for the sleeping championship. | A:lie.proud@c *zzz@A
Under the bed there is a monster. It has only just fallen asleep. | A:sit.shy@l monster:lie.sleep@r
I am charging. I am at eleven percent. | robot:lie.sleep@c *zzz@robot
If I stay here, I cannot forget anything on the way to school. | A:lie.happy@c
My alarm clock was rude. We are not talking. | A:hips.mad@l clock@r*1.5
The blanket has eaten my pants. | A:shrug.shy@c
I am inventing something. Do not disturb. It is a kind of snoring. | A:lie.hmm@c *idea@A
Bears do it for five months, and nobody complains. | bear:lie.sleep@c *zzz@bear
Yesterday I got up. You saw what happened. | A:hips.sad@c
The bed is a ship and I am the captain. The sea is stormy. | A:hold.proud^pirate+telescope@c
I am hiding from breakfast. It is porridge. | A:hide.sick@c
I have to count the ceilings. One. Let me check again. One. | A:lie.bored@c
My dream has a second part. It starts in five minutes. | A:lie.wow@c *stars@A
Somebody has to test how long you can stay in bed. | A:lie.smug+clock@c
I am in love with my blanket. We need more time together. | A:lie.love@c *hearts@A
The dog is lying on my feet. It is his decision. | A:sit.happy@l dog:lie.sleep@r
In bed every hat fits. | A:lie.happy^top@c
I am a snail. This is my house. | snail:lie.happy@c
I would love to get up. But my hair says no. | A:sit.shock@c
Today is National Pillow Day. I have just invented it. | A:cheer.proud^party@c
I once knew somebody who got up. Terrible story. | A:sit.scared@l B:sit.wow@r
A book is lying here. It wants to be read. By me. In bed. | A:read.happy+book@c
It is Saturday. If it is not Saturday, it should be. | A:lie.smug@c
This penguin is looking for a job. It may go to school for me today. | penguin:hold.proud+backpack@r A:lie.happy@l
If you stay in bed, you save shoes. | A:lie.proud@l shoe@r*1.4
Only five more minutes. I said that in 1998. | grandpa:lie.happy@c`],
        ['What Dogs Think', '', 'livingroom street meadow', `
You are back! You were away for FIVE minutes! | dog:jump.love@r Y:hug.happy@l
Ball? Ball! BALL! Ball? | dog:jump.wow@l ball@r*1.4
I have eaten your shoe. It tasted of you. | dog:stand.yum@l shoe@r*1.4
The mail carrier comes every day. I bark, and the mail carrier goes away. It works every time! | dog:run.mad@l man:run.scared@r
Everything that falls on the floor belongs to me. | ~kitchen dog:stand.love@l sausage@r*1.5
I heard something. It was me. | dog:stand.shock@c
A walk? Did somebody say WALK? | dog:cheer.wow@c *exclaim@dog
This tree has mail for me. I will answer at once. | dog:hips.happy@l tree@r
I have dug a hole. I do not know why. It is a very good hole. | ~garden dog:hips.proud@c *hole@dog
My tail is behind me. I will get it! | dog:run.dizzy@c *stars@dog
I am not allowed on the sofa. When you are here. | dog:lie.smug@l sofa@r
Bath? I have an appointment somewhere else. | ~bathroom dog:run.scared@l bathtub@r
The cat next door is a very small, very bad dog. | dog:hips.mad@l cat:hips.smug@r
You throw the stick away, and I bring it back. Please look after it better. | dog:hips.hmm@r Y:cheer.laugh@l
Everybody is my friend. You too! And you! | dog:hug.love@r A:hug.happy@l
I love you more than sausages. Nearly. | dog:stand.love@l sausage@r*1.5
Thunder is the sky barking. | !storm dog:hide.scared@c
I sat down. Where is my treat? | dog:sit.happy@l cookie@r*1.5
I can say "please" with my eyes. | dog:beg.please@c
You smell like another dog. Explain that. | dog:hips.mad@r Y:shrug.shy@l
I run in my sleep. I always win. | dog:lie.sleep@c *zzz@dog
A puddle is a bath that is fun. | dog:jump.laugh@c *puddle@dog
The vacuum cleaner has eaten my hair. It wants to become me. | dog:hide.scared@l robotvac@r*1.6
Today was the best day of my life. Like yesterday. | dog:lie.happy@c *hearts@dog`],
        ['Rules for Young Ghosts', '', 'hauntedhouse haunted graveyard', `
Say "Boo", not "Moo." Moo is somebody else. | ghost:stand.shy@l cow:stand.shock@r
Do not go through a wall when you are holding soup. | ghost:hold.shock+soup@c *splash@ghost
Never haunt on a school day. You need your sleep. | ghost:lie.sleep@c *zzz@ghost
Wash your sheet once a week. Otherwise you are a grey ghost. | ~bathroom ghost:hold.happy+soap@c
Rattling chains are loud. Think of the neighbours: put socks on the chains. | ghost:hold.happy+sock@c
If somebody screams, scream back. That is polite. | ghost:cheer.open@l Y:cheer.shock@r
Knock before you come through the door. | ghost:stand.shy@l door@r
Do not be afraid of the dark. YOU are the dark. | ghost:hide.scared@c
All the old castles are taken. Try a new apartment. | ghost:hips.hmm@c
A flying candlestick is good. A flying piano needs practice. | ghost:up.proud@l piano@r
Ghosts have no feet. So they never have to tie their shoes. | ghost:fly.happy@c
Never frighten grandma. She frightens back. | grandma:hips.mad@r ghost:fly.scared@l
Come at midnight. Not at five past. | ghost:hold.proud+clock@c
If they laugh at you, you are doing it right, but in the wrong job. | ghost:shrug.silly@l Y:giggle.laugh@r
Do not tickle people while they sleep. Well, once. | ghost:tickle.laugh@r Y:lie.laugh@l
A cat can see you. Always. Say hello. | cat:hips.blank@r ghost:wave.shy@l
Do not eat ice cream. Everybody can see it in your tummy. | ghost:hold.yum+icecream@c
Write messages on mirrors. Check the spelling. | ghost:point.proud@l mirror@r*2
Hide the left sock. Every time. Nobody knows that it is us. | ghost:hold.smug+sock@c
When the sun rises, you go home. Without "just five more minutes." | ghost:fly.sad@c
Never lend anybody your sheet. | ghost:hips.mad@l Y:beg.happy@r
You are 400 years old. Stop acting like a ghost of 200. | ghost:hold.happy^party+cake@c
At a costume party you do not need a costume. | ghost:dance.happy@l Y:dance.happy^witch@r
The best ghost makes people laugh on the way out. | ghost:wave.happy@l Y:wave.laugh@r *hearts@ghost`],
        ['Why the School Bus Was Late', '', 'street', `
{A} was sitting on the steering wheel. | A:sit.smug@l bus@r*1.6
The bus had to sneeze. | man:shrug.shy@l bus@r*1.6 *smoke@r
{A} wanted to pay with a fish. | A:hips.mad@l fish:stand.shock@r
We had to stop for a snail. It did not stop for us. | snail:walk.proud@l bus@r*1.6
The driver was driving in his sleep. In his bed. | man:lie.sleep@l bus@r*1.6
{A} pressed every button, and the last one was "submarine." | ~underwater A:stand.shock@l bus@r*1.6
The wheels went round and round. In the song it was faster. | man:sing.open@l bus@r*1.6 *notes@man
The road was gone. {A} had rolled it up. | A:shrug.happy@c
{A} had taken the wrong bus: ours. | A:wave.shy@l bus@r*1.6
We were not late. The school started too early. | man:shrug.hmm@l clock@r*2`]
    ];
    const LB = [['What Cats Think', 'And dogs. And what your teacher hides.', [[2, 'What cats think'], [6, 'What dogs think'], [3, 'Your teacher is a robot']]], ['Rules for Pirates and Ghosts', 'With a list of very bad presents', [[1, 'Rules for young pirates'], [7, 'Rules for young ghosts'], [4, 'Presents that nobody wants']]], ['Excuses, Excuses!', 'For lost homework, late buses and warm beds', [[0, 'Excuses for lost homework'], [8, 'Why the bus was late'], [5, 'Reasons to stay in bed']]]];
    shelf({ id: 'j-list', type: 'fun', icon: '💯', name: 'Secret Lists', about: 'Excuses, rules, secret thoughts and bad presents.', colours: ['#0e7490', '#fdba74'], count: LB.length, keys: 'excuses rules reasons presents cat dog robot pirate ghost', make(i) { const [title, sub, parts] = LB[i], all = () => { const r = rng(hash(`list${i}`)), who = bag(r, CROWD), out = []; for (const [n, name] of parts) { const [, , sets, text] = LISTS[n], set = bag(r, words(sets)); shuffle(r, rows(text)).forEach(([t, p], k) => { let a = who(), b = who(); while (a === b) b = who(); out.push({ t: 'words', cls: 'cl-list', title: `${name}: ${k + 1}`, scene: view(cast2(p, a, b), rng(hash(`list${i}/${n}/${k}`)), set()), lines: [t.replace(/\{A\}/g, Cap(an(call(a))))] }); }); } return out; }; return { title, sub, get cover() { return { ...all()[0].scene, air: 0.05 }; }, pages: () => [{ t: 'cover' }, ...all(), { t: 'end' }] }; } });
    // ---------- Flip books: 100 pictures that become a little film. A line: how long | picture | who moves how | a loud word ----------
    // a move: id:x,y>x,y  and then ~height of a jump  @turns  *size>size  %wobble  + faster and faster  - slower and slower  ^ stretched  _ squashed
    const FLIPS = [
        ['The Banana Peel', 'One peel, many legs', `
9 | ~street monkey:hold.yum+banana@c | monkey:-4.6,0>0.4,0%0.05
5 | ~street monkey:hold.happy banana | monkey:0.4,0>0.6,0 banana:0.8,1>1.4,0~0.5@1*0.8
7 | ~street monkey:walk.whistle banana | monkey:0.6,0>4.8,0%0.05 banana:1.4,0>1.4,0*0.8
8 | ~street pig:walk.proud banana | pig:-4.6,0>1.2,0%0.05 banana:1.4,0>1.4,0*0.8
7 | ~street pig:fall.shock banana *speed@pig | pig:1.2,0.2>4.9,2~2@2 banana:1.4,0>0.6,0~1*0.8 | WHOOPS!
8 | ~street dog:run.happy banana | dog:-4.6,0>0.4,0%0.08 banana:0.6,0>0.6,0*0.8
7 | ~street dog:fall.wow banana | dog:0.4,0.2>4.9,3~1.6@3 banana:0.6,0>1.8,0~1.6*0.8 | WHOOSH!
10 | ~street elephant:walk.happy banana | elephant:-5,0>1.5,0%0.05 banana:1.8,0>1.8,0*0.8
5 | ~street elephant:fall.shock banana | elephant:1.5,0.2>1.2,2.6@0.3- banana:1.8,0>-1,0~2*0.8 | OH NO!
4 | ~street elephant:sit.dizzy banana *crack@elephant *stars@elephant | elephant:1.2,2.6>1.2,0+ banana:-1,0>-1,0~0.6*0.8 | BOOM!
9 | ~street monkey:hips.laugh elephant:sit.mad banana | monkey:-4.6,0>-2.6,0 elephant:1.2,0>1.2,0 banana:-1,0>-1,0*0.8
6 | ~street monkey:run.shock elephant:stomp.mad banana | monkey:-2.6,0>-1.1,0 elephant:1.2,0>0.9,0%0.1 banana:-1,0>-1,0*0.8
8 | ~street monkey:fall.shock elephant:cheer.laugh banana | monkey:-1.1,0.2>4.9,3~1.4@3 elephant:1.2,0>1.2,0 banana:-1,0>-1,0~1*0.8 | YOUR OWN PEEL!`],
        ['The Great Race', 'Snail against rabbit', `
9 | ~stadium rabbit:hips.smug snail:stand.happy | rabbit:-3,0>-3,0 snail:-3.4,0>-3.4,0
4 | ~stadium rabbit:up.wow snail:cheer.wow | rabbit:-3,0>-3,0~0.6 snail:-3.4,0>-3.4,0 | READY, SET ...
7 | ~stadium rabbit:run.happy snail:walk.happy *speed@rabbit | rabbit:-3,0>4.8,0+%0.1 snail:-3.4,0>-3.1,0 | GO!
12 | ~stadium snail:walk.proud | snail:-3.1,0>-1.4,0%0.03
9 | ~meadow rabbit:sit.yum tree:stand@far | rabbit:0,0>0,0
9 | ~meadow rabbit:lie.sleep *zzz@rabbit | rabbit:0,0>0,0
14 | ~meadow rabbit:lie.sleep snail:walk.happy | rabbit:0,0>0,0 snail:-4.4,0>4.4,0%0.04 | tiptoe ...
6 | ~meadow rabbit:sit.shock *exclaim@rabbit | rabbit:0,0>0,0~0.6
6 | ~meadow rabbit:run.scared *speed@rabbit | rabbit:0,0>4.8,0+%0.1
10 | ~stadium rabbit:run.scared snail:walk.happy flag | flag:3.2,0>3.2,0*2 rabbit:-4.8,0>2,0%0.1 snail:1.8,0>3.1,0
14 | ~stadium rabbit:cry.cry snail:cheer.proud trophy confetti | trophy:3,0>3,0*1.4 rabbit:-1.5,0>-1.5,0 snail:1.2,0>1.2,0~0.5 | WINNER!`],
        ['The Little Rocket', 'A trip to the moon and back', `
8 | ~meadow mouse:walk.proud rocket | rocket:1,0>1,0*1.6 mouse:-4.4,0>-0.8,0
6 | ~meadow mouse:wave.happy rocket | rocket:1,0>1,0*1.6 mouse:-0.8,0>1,0.4~1.4*1>0.4 | 3 ... 2 ... 1 ...
9 | ~meadow rocket *smoke@rocket | rocket:1,0>1,5.4*1.6+%0.05 | WHOOOSH!
9 | ~clouds rocket bluebird:fly.shock | rocket:0,-2.4>0,5.4*1.6 bluebird:-2.4,2>-3.6,2.4@1
9 | ~space rocket star | rocket:-4.6,0.4>4.8,3~0.8@0.12*1.2 star:2.6,3.2>2.6,3.2*1.6%0.1
9 | ~moon rocket | rocket:0,5.4>0,0*1.6-%0.05
8 | ~moon rocket mouse:jump.wow^space | rocket:1.6,0>1.6,0*1.6 mouse:1.6,0>-1.2,0~1.8 | ONE SMALL STEP
9 | ~moon rocket mouse:wave.happy^space alien:wave.happy | rocket:1.6,0>1.6,0*1.6 mouse:-1.2,0>-1.2,0~0.6 alien:-4.6,0>-3,0
9 | ~moon rocket mouse:dance.happy^space alien:dance.happy cheese | rocket:2.6,0>2.6,0*1.6 mouse:-1.2,0>-0.2,0%0.1 alien:-3,0>-2.2,0%0.1 cheese:1.2,0>1.2,0*1.4 | CHEESE!
7 | ~moon rocket alien:wave.sad *smoke@rocket | rocket:2.6,0>2.6,5.4*1.6+ alien:-2.2,0>-2.2,0
8 | ~meadow rocket | rocket:0.4,5.4>0.4,0*1.6-%0.05
9 | ~meadow rocket mouse:cheer.laugh^space cheese | rocket:0.4,0>0.4,0*1.6 mouse:-2,0>-2,0~0.7 cheese:-3.4,0>-3.4,0*1.4 | HOME!`],
        ['The Trampoline', 'Higher. Higher! Too high!', `
7 | ~garden mouse:walk.happy trampoline@c | mouse:-4.6,0>-1.6,0%0.05
8 | ~garden mouse:jump.happy trampoline@c | mouse:-1.6,0>0,0.6~1.4 | HOP!
8 | ~garden mouse:jump.laugh trampoline@c | mouse:0,0.6>0,0.6~1.6 | BOING!
8 | ~garden mouse:jump.wow trampoline@c | mouse:0,0.6>0,0.6~2.6@1 | BOOOING!
8 | ~garden mouse:jump.happy trampoline@c elephant:walk.happy | mouse:0,0.6>0,0.6~1 elephant:5,0>2.6,0
7 | ~garden mouse:stand.shock trampoline@c elephant:jump.happy | mouse:0,0.6>0,0.6 elephant:2.6,0>0.4,1.6~3
5 | ~garden mouse:fly.shock trampoline@c elephant:jump.laugh | mouse:0,0.6>-0.6,5.6- elephant:0.4,1.6>0.4,0.6+ | BOOOOOOING!
8 | ~clouds mouse:fly.shock crow:fly.wow | mouse:0,-1.4>0,5.4@2 crow:2.4,2>3.4,2.6
9 | ~moon mouse:fall.dizzy | mouse:-3,5.4>0,0~0.6@1
9 | ~moon mouse:jump.happy trampoline@r | mouse:0,0>1.55,0.6~1.6 | Oh! Another one!
8 | ~clouds mouse:glide.cool crow:fly.shock | mouse:0,5.4>0,-1.4 crow:2.4,2>1.4,2.6
7 | ~garden elephant:look.hmm trampoline@c mouse:fall.happy | elephant:2.6,0>2.6,0 mouse:0,5.4>0,0.6+
8 | ~garden elephant:cheer.laugh trampoline@c mouse:star.proud | elephant:2.6,0>2.6,0~0.4 mouse:0,0.6>0,0.6~0.8 | AGAIN!`],
        ['The Egg', 'Something is knocking in there', `
8 | ~meadow bigegg | bigegg:0,0>0,0*1.6
8 | ~meadow bigegg | bigegg:0,0>0,0*1.6%0.12 | knock, knock
8 | ~meadow bigegg | bigegg:0,0>0,0*1.6~0.5 | KNOCK!
7 | ~meadow chicken:look.hmm bigegg | chicken:4.8,0>2,0 bigegg:0,0>0,0*1.6
5 | ~meadow chicken:jump.shock bigegg *crack@bigegg | chicken:2,0>2.6,0~0.7 bigegg:0,0>0,0*1.6%0.2 | CRACK!
8 | ~meadow chicken:hips.shock dragon:cheer.happy *stars@dragon | chicken:2.6,0>2.6,0 dragon:0,0>0,0*0.4>0.55 | Mama?
8 | ~meadow chicken:shrug.shock dragon:run.love | chicken:2.6,0>2.6,0 dragon:0,0>1.7,0*0.55
8 | ~meadow chicken:hug.love dragon:hug.love *hearts@chicken | chicken:2.6,0>2.6,0 dragon:1.7,0>1.7,0*0.55
8 | ~farm chicken:walk.proud dragon:walk.happy | chicken:-4.6,0>1.4,0%0.05 dragon:-6,0>-0.4,0*0.6>0.9%0.05
8 | ~farm chicken:hips.proud dragon:stand.sick | chicken:2,0>2,0 dragon:-0.6,0>-0.6,0*1>1.2%0.05 | Aaa ... aaa ...
6 | ~farm chicken:jump.shock dragon:stand.open fire | chicken:2.8,0>3.4,0~1.4 dragon:-1,0>-1,0*1.2 fire:0.6,0.4>2,0.6*0.8>1.6 | ACHOO!
9 | ~farm chicken:hips.mad dragon:shrug.shy popcorn | chicken:3,0>3,0 dragon:-1,0>-1,0*1.3 popcorn:1.2,0>1.2,0*1.6 | The corn is popcorn now
9 | ~farm chicken:sit.happy dragon:hug.love *hearts@dragon | chicken:-0.2,2.4>-0.2,2.4%0.03 dragon:-0.2,0>-0.2,0*1.4 | the biggest chick in the world`],
        ['The UFO and the Cow', 'They only wanted some milk', `
8 | ~meadow !night cow:stand.happy | cow:0,0>0,0
9 | ~meadow !night cow:look.hmm ufo | cow:0,0>0,0 ufo:-5,3.4>0,3.4-*1.5%0.05
8 | ~meadow !night cow:stand.shock ufo *rays@cow | cow:0,0>0,1.2*1 ufo:0,3.4>0,3.4*1.5%0.05 | ZOOOP!
7 | ~meadow !night cow:float.shock ufo *rays@cow | cow:0,1.2>0,3.2*1>0.3@1 ufo:0,3.4>0,3.4*1.5%0.05 | MOO?
6 | ~meadow !night ufo | ufo:0,3.4>5,4.4+*1.5
9 | ~space ufo star | ufo:-4.6,1>4.6,2.6~0.6*1.4%0.05 star:2,3.4>2,3.4*1.4
10 | ~spaceship alien:hold.hmm+bucket cow:hips.smug | alien:-1.6,0>-1.6,0 cow:1.6,0>1.6,0
10 | ~spaceship alien:hold.yum+milk cow:stand.proud | alien:-1.6,0>-1.6,0~0.5 cow:1.6,0>1.6,0 | YUM!
8 | ~spaceship alien:dance.happy cow:dance.happy *notes@cow | alien:-1.6,0>-0.8,0%0.1 cow:1.6,0>1,0%0.1 | PARTY!
9 | ~meadow !morning ufo cow:float.happy^party | ufo:0,3.4>0,3.4*1.5%0.05 cow:0,3>0,0*0.3>1
8 | ~meadow !morning ufo cow:wave.happy^party | ufo:0,3.4>5,4.4+*1.5 cow:0,0>0,0
8 | ~meadow !morning cow:stand.cool^party pig:hips.shock | cow:0,0>0,0 pig:3,0>3,0 | You will not believe me ...`],
        ['The Snowman in Spring', 'He has a plan', `
8 | ~snow snowman:stand.happy | snowman:0,0>0,0
8 | ~snow snowman:stand.hmm sun | snowman:0,0>0,0 sun:-3,5.4>-2.4,3.4-*1.4
9 | ~meadow snowman:stand.scared sun *sweat@snowman | snowman:0,0>0,0*1>0.7 sun:-2.4,3.4>-2.4,3.4*1.4>1.9 | drip ...
9 | ~meadow snowman:cry.cry sun *sweat@snowman | snowman:0,0>0,0*0.7>0.4 sun:-2.4,3.4>-2.4,3.4*1.9 | drip, drop ...
6 | ~meadow beanie carrot sun *puddle@c | carrot:0.4,0>0.4,0*0.8 sun:-2.4,3.4>-2.4,3.4*1.9
8 | ~meadow drop:cheer.happy sun *steam@drop | drop:0,0>0,3.4*0.8 sun:-2.4,3.4>-2.4,3.4*1.9 | Up I go!
9 | ~sky raincloud:hug.happy drop:glide.happy | drop:0,-1>0,1.8*0.8>0.4 raincloud:0,2.6>0,2.6*1.6
9 | ~mountain raincloud | raincloud:-4.8,3>0,3-*2
9 | ~mountain !snowing raincloud | raincloud:0,3>4.8,3+*2
9 | ~snow !snowing rabbit:push.happy snowball | rabbit:-4.4,0>-1.4,0%0.05 snowball:-3,0>0.3,0@2*1>3
8 | ~snow rabbit:cheer.happy snowman:stand.wow | rabbit:-2.2,0>-2.2,0~0.5 snowman:0.4,0>0.4,0*0.6>1 | Me again!
8 | ~snow rabbit:hug.love snowman:stand.cool *hearts@rabbit | rabbit:-0.9,0>-0.9,0 snowman:0.4,0>0.4,0`],
        ['The Seed', 'It wants to go up', `
7 | ~garden girl:hold.happy+shovel | girl:-1.8,0>-1.8,0%0.03
7 | ~garden girl:hold.happy+bucket *puddle@c | girl:-1.8,0>-1.8,0 | grow, please!
8 | ~garden girl:sit.bored | girl:-1.8,0>-1.8,0 | ... and wait ...
8 | ~garden girl:look.wow sunflower | girl:-1.8,0>-1.8,0 sunflower:0,-0.4>0,0*0.05>0.7
8 | ~garden girl:cheer.wow sunflower | girl:-1.8,0>-1.8,0~0.4 sunflower:0,0>0,0*0.7>2%0.04
8 | ~garden girl:jump.shock sunflower | girl:-1.8,0>-1.8,0~0.5 sunflower:0,0>0,0*2>5%0.03 | STOP! STOP!
9 | ~garden girl:climb.happy sunflower | girl:-0.3,0>-0.3,4.8 sunflower:0.1,0>0.1,0*5
9 | ~clouds girl:climb.wow sunflower | girl:-0.4,-1.4>-0.4,1.6 sunflower:0,-4>0,-4*8
9 | ~clouds giant:look.wow girl:wave.happy | giant:2,0>2,0*1.4 girl:-4.6,0>-1.6,0
9 | ~clouds giant:hold.happy+flower girl:hold.happy+cookie *hearts@giant | giant:2,0>2,0*1.4 girl:-1.6,0>-1.6,0 | a flower for a cookie
9 | ~sky girl:up.happy+umbrella | girl:0,5.2>0,-1.6%0.1
9 | ~garden girl:hold.proud+cookie cookie | girl:-1.4,0>-1.4,0 cookie:1.4,0>1.4,0*3 | a very big cookie!`],
        ['The Sneeze', 'Please hold on to your hat', `
8 | ~village bear:stand.hmm feather | bear:-2.6,0>-2.6,0 feather:4,4>-1.9,1.5~0.4@2*1.4
8 | ~village bear:stand.sick feather | bear:-2.6,0>-2.6,0*1>1.15 feather:-1.9,1.5>-2,1.5%0.2*1.4 | Aaa ...
8 | ~village bear:up.shock cat:look.hmm hen:stand | bear:-2.6,0>-2.6,0*1.15>1.4 cat:1.6,0>1.6,0 | aaaaaa ...
6 | ~village bear:stand.open cat:fly.shock *wind | bear:-2.6,0>-2.9,0*1.4>1 cat:1.6,0.3>5,3+@2 | AAACHOOO!
7 | ~farm pig:fly.shock bucket sheep:fly.wow *wind | pig:-4.8,1>4.8,3@2 bucket:-4.6,0.4>4.8,2~1@3 sheep:-5.6,2.4>4,0.8@1
7 | ~beach crab:fly.shock umbrella boat *wind | crab:-4.8,0.6>4.8,2.4@2 umbrella:-4.6,2.4>4.8,3.4@3*1.4 boat:-5.4,0.4>4.6,1.2~1@1*1.6
7 | ~desert camel:fly.dizzy cactus:fly.shock *wind | camel:-4.8,1>4.8,2.6@1 cactus:-5.8,2.4>4,1@2
8 | ~snow penguin:look.shock cat:fall.dizzy pig:fall.dizzy sheep:fall.dizzy | penguin:-2.6,0>-2.6,0 cat:-0.6,5>-0.6,0+ pig:1,6>1,0+ sheep:2.6,7>2.6,0+ | PLOP! PLOP! PLOP!
8 | ~snow penguin:hips.hmm cat:sit.dizzy pig:sit.dizzy sheep:sit.dizzy | penguin:-2.6,0>-2.6,0 cat:-0.6,0>-0.6,0 pig:1,0>1,0 sheep:2.6,0>2.6,0
8 | ~snow penguin:stand.sick feather cat:hide.scared | penguin:-1.6,0>-1.6,0 feather:4,4>-0.9,1.4@2*1.4 cat:2,0>2.6,0 | Oh no ... aaa ...
7 | ~snow penguin:stand.open cat:fly.shock *wind | penguin:-2.4,0>-2.7,0 cat:1.8,0.3>5,3.4+@2 | ACHOOO!
9 | ~village bear:hold.love+cookie cat:fall.mad | bear:-2.6,0>-2.6,0 cat:1.6,5>1.6,0+ | Oh! There you are.`],
        ['The Long Slide', 'A penguin that cannot stop', `
8 | ~snow penguin:walk.happy | penguin:-4.6,0>-1,0%0.05
6 | ~snow penguin:slip.shock | penguin:-1,0>0.4,0~0.6@0.2
8 | ~snow penguin:swim.wow *speed@penguin | penguin:-4.8,-0.3>4.8,-0.3+ | WHEEE!
9 | ~snow penguin:swim.happy igloo@c | penguin:-4.8,-0.3>4.8,0~3.6@-1 | HOP!
9 | ~snow penguin:swim.wow seal:sit.happy | penguin:-4.8,-0.3>0.4,-0.3 seal:1.4,0>1.4,0
8 | ~snow penguin:ride.shock seal:swim.shock | penguin:1.2,0.6>4.8,0.6+ seal:1.4,-0.3>5,-0.3+ | EXCUSE ME!
9 | ~snow walrus:lie.sleep penguin:swim.shock seal:swim.shock | walrus:1.4,0>1.4,0 penguin:-4.8,0.6>0.4,0.6 seal:-4.8,-0.3>0.2,-0.3
8 | ~snow walrus:swim.shock penguin:cheer.laugh seal:swim.wow | walrus:0.4,-0.3>5.6,-0.3+ penguin:0,1.2>5,1.2+ seal:-1.4,-0.3>3.6,-0.3+ | ALL ABOARD!
9 | ~cliff walrus:fly.shock penguin:fly.laugh seal:fly.wow | walrus:-4,2>2.6,-0.6~2@1 penguin:-5,3>1.4,0~2@1 seal:-5.6,2.4>0,-0.6~2@1 | THE END OF THE ICE!
8 | ~sea walrus:fall.shock penguin:fall.happy seal:fall.wow | walrus:1.6,5>1.6,0+ penguin:0,6>0,0+ seal:-1.6,5.4>-1.6,0+
8 | ~sea *splash@c walrus:float.dizzy seal:float.laugh | walrus:1.6,-0.2>1.6,-0.2%0.1 seal:-1.6,-0.2>-1.6,-0.2%0.1 | SPLASH!
10 | ~snow walrus:sit.happy penguin:up.happy seal:cheer.happy sled | walrus:1.8,0>1.8,0 penguin:0,0>0,0~0.6 seal:-1.8,0>-1.8,0 sled:3.4,0>3.4,0*1.4 | Again! With a sled!`],
        ['The Magic Hat', 'There is something in it. And something else', `
8 | ~stage grandpa:wave.happy^wizard | grandpa:-4.6,0>-1.8,0
8 | ~stage grandpa:show.proud^wizard bucket | grandpa:-1.8,0>-1.8,0 bucket:0.8,0>0.8,0*1.6 | a normal bucket ...
6 | ~stage grandpa:hold.happy^wizard+wand bucket *sparkle@bucket | grandpa:-1.8,0>-1.8,0 bucket:0.8,0>0.8,0*1.6%0.1 | HOCUS POCUS!
8 | ~stage grandpa:cheer.happy^wizard bucket rabbit:jump.happy | grandpa:-1.8,0>-1.8,0 bucket:0.8,0>0.8,0*1.6 rabbit:0.8,0.6>2.6,0~2*0.3>1
8 | ~stage grandpa:cheer.wow^wizard bucket elephant:jump.wow rabbit:hips.shock | grandpa:-1.8,0>-1.8,0 rabbit:3.8,0>3.8,0 bucket:0.8,0>0.8,0*1.6 elephant:0.8,0.6>2.4,0~2.4*0.1>1.1 | OOPS!
8 | ~stage grandpa:stand.shock^wizard bucket toycar elephant:sit.dizzy | grandpa:-1.8,0>-1.8,0 elephant:3,0>3,0 bucket:0.8,0>0.8,0*1.6 toycar:0.8,0.6>-3.6,0~2.6*0.2>1.6@1
8 | ~stage grandpa:beg.scared^wizard bucket whale:fly.wow | grandpa:-1.8,0>-1.8,0 bucket:0.8,0>0.8,0*1.6%0.1 whale:0.8,0.6>1.4,2.4~1.6*0.1>1.7 | STOP!
8 | ~stage grandpa:push.shock^wizard bucket hand:stand octopus:cheer.laugh | grandpa:-1.8,0>-1.8,0 bucket:0.8,0>0.8,0*1.6 octopus:0.8,0.9>2.8,0~2*0.2>1.2 | AND ONE MORE!
8 | ~stage grandpa:up.mad^wizard bucket rabbit:run.shock elephant:run.shock | grandpa:-1.8,0>-1.8,0 bucket:0.8,0>0.8,0*1.6%0.1 rabbit:4,0>0.8,0.8~1.6*1>0.2 elephant:5,0>0.8,0.8~2.4*1>0.1 | EVERYBODY BACK IN!
7 | ~stage grandpa:push.sad^wizard bucket | grandpa:0.2,0.2>0.2,0.2 bucket:0.8,0>0.8,0*1.6%0.12
6 | ~stage bucket grandpa:fly.shock^wizard | bucket:0.8,0>0.8,0*1.6 grandpa:0.2,0.6>0.8,0.8~1*1>0.1 | NOT ME!
8 | ~stage bucket | bucket:0.8,0>0.8,0*1.6%0.06 | hello?
9 | ~stage rabbit:hips.proud^wizard bucket confetti | rabbit:-1.4,0>-1.4,0 bucket:0.8,0>0.8,0*1.6 | TA-DAA!`],
        ['The Bouncing Ball', 'Where does it go?', `
8 | ~street boy:kick.happy ball | boy:-2.6,0>-2.6,0 ball:-1.6,0>4.8,2~2@2 | KICK!
9 | ~village ball man:jump.shock^top | man:0.6,0>0.6,0 ball:-4.8,3>4.8,2~1@3
9 | ~river ball frog:jump.wow | ball:-4.8,1>4.8,1~2.6@3 frog:0.4,0>1.4,0~0.8
9 | ~farm ball cow:kick.happy | ball:-4.8,3>1.6,0+@2 cow:2.4,0>2.4,0
7 | ~farm ball cow:kick.laugh | ball:1.6,0>-4.8,3~1.4@-2 cow:2.4,0>2.4,0 | MOO!
9 | ~desert ball camel:look.hmm | ball:4.8,3>-4.8,3~-2.8@-3 camel:-0.6,0>-0.6,0
9 | ~underwater ball fish:swim.wow | ball:3,5>-3,1@-2 fish:3.6,1.6>-1.8,1.2
8 | ~underwater ball shark:swim.grin | ball:-3,1>-1,3@1 shark:-5.4,1.6>-1.6,2.4 | SNAP!
8 | ~sea ball shark:jump.shock | ball:-1,0>2,5.4@2 shark:-1.4,-0.8>-1.4,-0.8~1.6 | PFFFT!
8 | ~space ball ufo | ball:-4.6,0>0.4,2@2 ufo:4.8,2.4>1.2,2.4-*1.3
8 | ~space ball ufo | ball:0.4,2>-4.8,3@-3 ufo:1.2,2.4>1.8,2.4*1.3%0.1 | BONK!
8 | ~street boy:shrug.sad ball | boy:-2.6,0>-2.6,0 ball:2.8,5.4>-2.6,1.7+@-1
8 | ~street boy:hold.dizzy+ball *stars@boy | boy:-2.6,0>-2.6,0 | BOP! There it is.`],
        ['The Big Fish', 'There is always a bigger one', `
9 | ~underwater worm:swim.happy | worm:-4.4,1.6>1,1.6%0.06
9 | ~underwater worm:swim.shock fish:swim.grin | worm:0,1.6>4.8,1.6+ fish:-4.8,1.4>3,1.4+ | YUM!
9 | ~underwater fish:swim.shock squid:swim.grin | fish:-1,1.4>4.8,1.8+ squid:-5,1.2>2.6,1.4+*1.2
9 | ~underwater squid:swim.shock shark:swim.grin | squid:-1,1.4>5,1.8+*1.2 shark:-5.4,1>2,1.4+*1.4
9 | ~underwater shark:swim.shock whale:swim.grin | shark:-1.4,1>5.6,1.6+*1.4 whale:-6.4,0.4>0.4,1+*2.2
9 | ~underwater worm:swim.shock fish:swim.shock squid:swim.shock shark:swim.shock | worm:-1,2>5,2%0.1 fish:-2.6,1.4>4,1.4%0.1 squid:-4.4,2>2.8,2%0.1 shark:-6.8,1>0.4,1*1.3 | HELP!
9 | ~underwater worm:hips.mad whale:swim.grin | worm:1.8,1.4>1.8,1.4 whale:-6.4,0.4>-2.2,0.6-*2.2 | STOP!
9 | ~underwater worm:stand.open whale:swim.shock | worm:1.8,1.4>1.8,1.4*1>1.4 whale:-2.2,0.6>-2.2,0.6*2.2%0.05 | BOO!!!
9 | ~underwater worm:cheer.laugh whale:swim.scared | worm:1.8,1.4>1.8,1.4 whale:-2.2,0.6>-7,0.4+*2.2
9 | ~underwater worm:star.proud^crown fish:cheer.happy squid:cheer.happy shark:cheer.happy | worm:0,2.4>0,2.4~0.3 fish:-2.6,0.6>-2.6,0.6 squid:2.4,0.6>2.4,0.6 shark:0,0>0,0*1.2 | THE KING OF THE SEA!`],
        ['The Ghost Who Wants to Scare', 'It is harder than you think', `
8 | ~bedroom !night boy:sit.happy ghost:fly.evil | boy:1.6,0>1.6,0 ghost:-4.8,0.4>-1.4,0.4%0.1
7 | ~bedroom !night boy:sit.bored ghost:cheer.open | boy:1.6,0>1.6,0 ghost:-1.4,0.4>-1.4,0.4*1>1.3 | BOO!
8 | ~bedroom !night boy:giggle.laugh ghost:shrug.sad | boy:1.6,0>1.6,0 ghost:-1.4,0.4>-1.4,0
8 | ~hauntedhouse ghost:look.hmm mirror | ghost:-1.4,0>-1.4,0 mirror:1.4,0>1.4,0*2.4 | practise, practise
7 | ~hauntedhouse ghost:cheer.evil mirror | ghost:-1.4,0>-1.4,0*1>1.4 mirror:1.4,0>1.4,0*2.4%0.1 | BOOO!
8 | ~hauntedhouse ghost:run.scared mirror | ghost:-1.4,0>-4.9,0.6+ mirror:1.4,0>1.4,0*2.4 | Help, a ghost!
8 | ~bedroom !night boy:lie.sleep ghost:tiptoe.evil+trumpet | boy:1.6,0>1.6,0 ghost:-4.8,0>-0.6,0
7 | ~bedroom !night boy:sit.hmm ghost:hold.open+trumpet *notes@ghost | boy:1.6,0>1.6,0 ghost:-0.6,0>-0.6,0*1>1.2 | TOOOT!
8 | ~bedroom !night boy:dance.happy ghost:hold.shock+trumpet *notes@ghost | boy:1.6,0>1.2,0%0.1 ghost:-0.6,0>-0.8,0 | Nice song!
8 | ~bedroom !night boy:hide.smug ghost:cry.cry | boy:1.8,0>1.8,0 ghost:-0.8,0>-0.8,0
6 | ~bedroom !night boy:jump.open ghost:fly.shock | boy:1.8,0>0.6,0~1 ghost:-0.8,0>-1.6,2~1 | BOO!
8 | ~bedroom !night boy:wave.laugh ghost:hide.shy | boy:0.6,0>0.6,0 ghost:-1.6,2>-2.4,0
9 | ~bedroom !night boy:hug.happy ghost:hug.love *hearts@boy | boy:0.6,0>0.6,0 ghost:-0.7,0>-0.7,0 | Teach me!`],
        ['The Tower of Cubes', 'One more. Just one more', `
7 | ~cubeworld cat:look.happy cube | cat:-2.6,0>-2.6,0 cube:0.8,5.4>0.8,0+*1.1 | PLOP
7 | ~cubeworld cat:look.wow cube mixedcube | cat:-2.6,0>-2.6,0 cube:0.8,0>0.8,0*1.1 mixedcube:0.8,5.4>0.8,0.85+*1.1 | PLOP
7 | ~cubeworld cat:cheer.happy cube mixedcube gift | cat:-2.6,0>-2.6,0 cube:0.8,0>0.8,0*1.1 mixedcube:0.8,0.85>0.8,0.85*1.1 gift:0.8,5.4>0.8,1.7+*1.2 | PLOP
7 | ~cubeworld cat:hips.hmm cube mixedcube gift tv | cat:-2.6,0>-2.6,0 cube:0.8,0>0.8,0*1.1%0.02 mixedcube:0.8,0.85>0.8,0.85*1.1%0.03 gift:0.8,1.7>0.8,1.7*1.2%0.04 tv:0.8,5.4>0.8,2.4+*1.2 | PLOP
9 | ~cubeworld cat:climb.happy cube mixedcube gift tv | cat:0.1,0>0.4,3.2 cube:0.8,0>0.8,0*1.1%0.03 mixedcube:0.8,0.85>0.8,0.85*1.1%0.05 gift:0.8,1.7>0.8,1.7*1.2%0.07 tv:0.8,2.4>0.8,2.4*1.2%0.09
8 | ~cubeworld cat:balance.scared cube mixedcube gift tv | cat:0.8,3.2>0.8,3.2%0.14 cube:0.8,0>0.8,0*1.1%0.04 mixedcube:0.8,0.85>0.8,0.85*1.1%0.07 gift:0.8,1.7>0.8,1.7*1.2%0.1 tv:0.8,2.4>0.8,2.4*1.2%0.12 | wobble, wobble
7 | ~cubeworld bee:fly.happy cat:balance.shock cube mixedcube gift tv | bee:5,4.4>1.4,4.3- cat:0.8,3.2>0.8,3.2%0.1 cube:0.8,0>0.8,0*1.1 mixedcube:0.8,0.85>0.8,0.85*1.1%0.05 gift:0.8,1.7>0.8,1.7*1.2%0.08 tv:0.8,2.4>0.8,2.4*1.2%0.1 | Do NOT sit down!
8 | ~cubeworld bee:sit.happy cat:fall.shock cube mixedcube gift tv | bee:1.4,4.3>1.6,4.6 cat:0.8,3.2>-2.4,0~1@-2 cube:0.8,0>-1,0@-1*1.1 mixedcube:0.8,0.85>2.6,0~0.6@2*1.1 gift:0.8,1.7>0.4,0~1@1*1.2 tv:0.8,2.4>3.8,0~1@2*1.2 | CRASH!
8 | ~cubeworld bee:cheer.shock cat:sit.dizzy cube mixedcube gift tv *stars@cat | bee:1.6,3.6>1.6,3 cat:-2.4,0>-2.4,0 cube:-1,0>-1,0*1.1 mixedcube:2.6,0>2.6,0*1.1 gift:0.4,0>0.4,0*1.2 tv:3.8,0>3.8,0*1.2 | Sorry.
9 | ~cubeworld bee:sit.proud^crown cat:cheer.laugh cube mixedcube gift tv | bee:0.4,0.9>0.4,0.9 cat:-2.4,0>-2.4,0~0.4 cube:-1,0>-1,0*1.1 mixedcube:2.6,0>2.6,0*1.1 gift:0.4,0>0.4,0*1.2 tv:3.8,0>3.8,0*1.2 | The queen of the mess!`],
        ['The Robot Band', 'One screw is loose', `
8 | ~stage robot:walk.happy | robot:-4.8,0>-2.4,0%0.05
8 | ~stage robot:hold.happy+drum *notes@robot | robot:-2.4,0>-2.4,0~0.2 | BUM BUM
8 | ~stage robot:hold.happy+drum mini:hold.happy+trumpet | robot:-2.4,0>-2.4,0~0.2 mini:4.8,0>2.4,0 | TA-RA-RA!
8 | ~stage robot:hold.happy+drum mini:hold.happy+trumpet cuby:hold.cool+guitar *notes@cuby | robot:-2.4,0>-2.4,0~0.2 mini:2.4,0>2.4,0~0.3 cuby:0,5>0,0- | STRUM!
9 | ~stage robot:dance.happy mini:dance.happy cuby:dance.happy *notes@cuby | robot:-2.4,0>-2.4,0%0.15 mini:2.4,0>2.4,0%0.15 cuby:0,0>0,0%0.15
7 | ~stage robot:look.hmm screw cuby:dance.happy | robot:-2.4,0>-2.4,0 screw:-2.4,1.4>-1,0~0.8@3 cuby:0,0>0,0%0.1 | ping
7 | ~stage robot:slip.shock cuby:slip.wow screw | robot:-2.4,0>-0.6,0~0.6@1 screw:-1,0>3.6,0@2 cuby:0,0>1,0~1@1 | WHOA!
7 | ~stage robot:fall.dizzy cuby:fall.dizzy mini:fall.shock drum trumpet guitar | robot:-0.6,2>-2.8,0+ cuby:1,3>0.4,0+ mini:2.4,2>2.8,0+ drum:-1.6,3>-1.4,0@2+*1.2 trumpet:1.8,3>1.6,0@3+*1.2 guitar:0,4>4,0@2+*1.2 | CRASH! BANG! CLONG!
8 | ~stage robot:hips.shy cuby:hips.shy mini:hips.shy | robot:-2.4,0>-2.4,0 cuby:0,0>0,0 mini:2.4,0>2.4,0 | ...
9 | ~stage pig:cheer.laugh dog:cheer.laugh owl:cheer.laugh confetti *confetti | pig:-2.4,0>-2.4,0~0.6 dog:0,0>0,0~0.8 owl:2.4,0>2.4,0~0.5 | BRAVO! ENCORE!
9 | ~stage robot:star.proud cuby:star.proud mini:star.proud *confetti | robot:-2.4,0>-2.4,0~0.5 cuby:0,0>0,0~0.7 mini:2.4,0>2.4,0~0.5 | It was music!`],
        ['Too Many Balloons', 'One is nice. Ten are a ride', `
8 | ~meadow dog:hold.happy+balloon | dog:0,0>0,0~0.3
8 | ~meadow dog:hold.happy+balloon balloon | dog:0,0>0,0~0.6 balloon:-3.6,0>-0.8,1.4*1.2 | one more ...
8 | ~meadow dog:up.wow+balloon airballoon | dog:0,0>0,1.2%0.05 airballoon:3.6,0>0.3,2.4*0.7 | and one more ...
8 | ~meadow dog:float.shock+balloon | dog:0,1.2>0,5.4+ | OH!
9 | ~sky dog:float.scared+balloon bluebird:fly.hmm | dog:0,-1>0,1.6 bluebird:4.8,2.4>1.8,2.4
7 | ~sky dog:beg.scared+balloon bluebird:fly.evil | dog:0,1.6>0,1.6%0.05 bluebird:1.8,2.4>0.9,2.6 | No. No! NO!
5 | ~sky dog:fall.shock bluebird:cheer.laugh *boom@bluebird | dog:0,1.6>0,-1.6+ bluebird:0.9,2.6>1.6,3 | BANG!
8 | ~clouds dog:fall.scared | dog:0,5.4>0,-1.6@1
8 | ~farm sheep:sit.happy dog:fall.shock | sheep:0,0>0,0 dog:0,5.6>0,1.5+
7 | ~farm sheep:sit.shock dog:sit.happy | sheep:0,0>0,0^ dog:0,1.5>0,1.5~0.8 | PLOP!
9 | ~farm sheep:hips.mad dog:hug.love *hearts@dog | sheep:0.4,0>0.4,0 dog:-1,0>-1,0 | so soft ...
8 | ~farm sheep:hold.happy+balloon dog:run.scared | sheep:0.4,0>0.4,0~0.3 dog:-1,0>-4.9,0+ | Oh, a balloon!`],
        ['The Cake Runs Away', 'It does not want to be eaten', `
8 | ~kitchen pig:hold.happy^chef+spoon bigcake:stand.sleep | pig:-2.4,0>-2.4,0 bigcake:0.8,0>0.8,0*0.8
7 | ~kitchen pig:hold.yum^chef+fork bigcake:stand.shock *exclaim@bigcake | pig:-2.4,0>-1.6,0 bigcake:0.8,0>0.8,0*0.8~0.3 | YUM!
7 | ~kitchen pig:run.shock^chef bigcake:run.scared | pig:-1.6,0>2.4,0%0.08 bigcake:0.8,0>4.9,0+*0.8%0.08 | STOP!
9 | ~street bigcake:run.happy pig:run.mad^chef dog:look.wow | bigcake:-4.8,0>4.8,0*0.8%0.08 pig:-6.8,0>3,0%0.08 dog:0.6,0>0.6,0
9 | ~street bigcake:run.happy pig:run.mad^chef dog:run.yum | bigcake:-3.4,0>4.8,0*0.8%0.08 pig:-5,0>2.6,0%0.08 dog:-6.6,0>1,0%0.08
9 | ~river bigcake:jump.happy | bigcake:-4.8,0>4.8,0~2.8*0.8@1 | HOP!
8 | ~river pig:jump.shock^chef dog:jump.shock | pig:-4.8,0>0.2,-1~2 dog:-5.8,0>-1.2,-1~2 | SPLASH!
8 | ~forest bigcake:lie.happy bear:look.hmm | bigcake:0,0>0,0*0.8 bear:4.8,0>2,0 | Phew ...
7 | ~forest bigcake:stand.scared bear:stand.yum | bigcake:0,0>-0.8,0*0.8 bear:2,0>1.4,0 | Hello, dinner!
8 | ~forest bigcake:cry.cry bear:shrug.shock | bigcake:-0.8,0>-0.8,0*0.8 bear:1.4,0>1.4,0
8 | ~forest bigcake:hug.love bear:hug.love *hearts@bear | bigcake:-0.6,0>-0.6,0*0.8 bear:0.9,0>0.9,0
9 | ~forest bigcake:dance.happy bear:dance.happy^party pig:dance.happy dog:dance.happy | bigcake:-0.9,0>-0.9,0*0.8%0.12 bear:1,0>1,0%0.12 pig:-2.8,0>-2.8,0%0.12 dog:2.9,0>2.9,0%0.12 | Friends are better than forks!`],
        ['The Cannon', 'A clown flies around the world', `
8 | ~circus man:wave.happy^party cannon | man:-4.6,0>-0.4,0 cannon:1,0>1,0*1.6
7 | ~circus man:jump.happy^party cannon | man:-0.4,0>1.6,0.8~1.6*1>0.3 cannon:1,0>1,0*1.6
6 | ~circus cannon | cannon:1,0>1,0*1.6%0.05 | 3 ... 2 ... 1 ...
6 | ~circus man:fly.shock^party cannon *smoke@cannon | man:1.8,1>-4.9,5@-1- cannon:1,0>1.4,0*1.6 | BOOOM!
8 | ~city man:fly.wow^party | man:-4.8,1>4.8,2~0.8@1
8 | ~desert man:fly.happy^party camel:look.shock | man:-4.8,2>4.8,2~0.5 camel:0,0>0,0 | Hello!
8 | ~snow man:fly.scared^party polarbear:wave.happy | man:-4.8,2>4.8,1.8~0.5@1 polarbear:0.6,0>0.6,0~0.4
8 | ~underwater man:swim.shock^party octopus:cheer.wow | man:-4.8,3>4.8,3~-2.2 octopus:0,0>0,0 | blub
8 | ~jungle man:glide.wow^party monkey:jump.laugh | man:-4.8,1.7>4.8,2~0.6 monkey:-1,0>-1,0~1.2
8 | ~space man:fly.dizzy^party ufo | man:-4.8,1>4.8,1.8@2 ufo:2.4,3>3,3.2*1.2
8 | ~circus man:fall.shock^party trampoline@c | man:-3,5.4>0,0.6~0.4@1
6 | ~circus man:jump.wow^party trampoline@c cannon | man:0,0.6>1.8,1.2~2.4*1>0.3 cannon:2.6,0>2.6,0*1.6 | BOING!
9 | ~circus cannon elephant:hips.smug | cannon:2.6,0>2.6,0*1.6%0.05 elephant:-1.4,0>-1.4,0 | Again? 3 ... 2 ...`],
        ['The Cat, the Mouse and the Tree', 'Round and round', `
8 | ~forest cat:sneak.evil mouse:sit.yum tree@c | cat:-4.6,0>-2.8,0 mouse:2,0>2,0
5 | ~forest cat:jump.evil mouse:jump.shock tree@c *exclaim@mouse | cat:-2.8,0>-1.2,0~0.8 mouse:2,0>2.4,0~0.6 | !
9 | ~forest cat:run.mad mouse:run.scared tree@c | cat:-1.2,0>4.9,0+%0.08 mouse:2.4,0>6,0+%0.08
9 | ~forest cat:run.mad mouse:run.scared tree@c | cat:-6.6,0>4.6,0%0.08 mouse:-4.8,0>6,0%0.08 | ROUND ONE
9 | ~forest cat:run.dizzy mouse:run.happy tree@c | cat:-8,0>3,0%0.12 mouse:-4.8,0>6,0%0.08 | ROUND TWO
9 | ~forest cat:sit.dizzy mouse:run.laugh tree@c *stars@cat | cat:-1.8,0>-1.8,0 mouse:-4.8,0>2,0%0.08
8 | ~forest cat:sit.dizzy mouse:hips.hmm tree@c | cat:-1.8,0>-1.8,0 mouse:2,0>1.6,0 | Are you all right?
8 | ~forest cat:cry.cry mouse:hold.happy+cheese tree@c | cat:-1.8,0>-1.8,0 mouse:1.6,0>-0.4,0
8 | ~forest cat:sit.yum mouse:sit.yum tree@c cheese | cat:-1.8,0>-1.8,0 mouse:1.4,0>1.4,0 cheese:-0.2,0>-0.2,0*1.4>0.8 | NOM NOM
8 | ~forest cat:hold.smug+magnifier mouse:sneak.evil+rope tree@c | cat:-1.8,0>-1.8,0 mouse:1.4,0>2.4,0
9 | ~forest cat:run.scared mouse:run.evil tree@c | cat:-4.8,0>6,0%0.08 mouse:-6.6,0>4.6,0%0.08 | NOW I CHASE YOU!
9 | ~forest cat:run.laugh mouse:run.laugh dog:run.laugh tree@c | cat:-4.8,0>5,0%0.08 mouse:-6.2,0>3.6,0%0.08 dog:-8,0>2,0%0.08 | ME TOO!`]
    ];
    // one story of 100 frames: which part of it is on at frame k, and where everybody is
    const flips = new Map(); function flipOf(i) {
        if (flips.has(i)) return flips.get(i); const [title, sub, text] = FLIPS[i], known = Art().known, names = Art()._in.names(), raw = rows(text).map(([n, pic1, moves = '', word = '']) => ({ n: +n, pic1, moves, word })), sum = raw.reduce((q, s) => q + s.n, 0); let at = 0;
        const parts = raw.map((s, k) => {
            const from = at / sum * 100; at += s.n; const mv = new Map(); for (const m of words(s.moves || '-')) { const q = /^([a-z]+):(-?[\d.]+),(-?[\d.]+)>(-?[\d.]+),(-?[\d.]+)(.*)$/.exec(m); if (!q) { if (m !== '-' && m) throw new Error('Move? ' + m + ' in ' + title); continue; } const o = { x: +q[2], y: +q[3], X: +q[4], Y: +q[5], up: 0, turn: 0, k: 1, K: 1, wob: 0, ease: 0 }; q[6].replace(/([~@%])(-?[\d.]+)|\*([\d.]+)(?:>([\d.]+))?|([+\-^_])/g, (_, a, v, k0, k1, e) => { if (a === '~') o.up = +v; if (a === '@') o.turn = +v; if (a === '%') o.wob = +v; if (k0) { o.k = +k0; o.K = +(k1 || k0); } if (e === '+') o.ease = 1; if (e === '-') o.ease = -1; return ''; }); mv.set(q[1], o); }
            const list = words(s.pic1).filter((w) => /^[~!*/]/.test(w) || known.kind(w.split(/[:@^*]/)[0]) || known.item(w.split(/[:@^*]/)[0]) || known.thing(w.split(/[:@^*]/)[0])), scene = view(list.join(' '), rng(hash(title + k)), 'meadow'); scene.look = 0; scene.shot = undefined; void names;
            return { from, to: at / sum * 100, word: s.word, scene, mv };
        });
        const out = { title, sub, parts, at: (t) => { let k = parts.findIndex((s) => t < s.to - 1e-6); if (k < 0) k = parts.length - 1; const s = parts[k]; return [k, max(0, min(1, (t - s.from) / (s.to - s.from)))]; } }; flips.set(i, out); return out;
    }
    const SWAY = 9; function flipScene(f, k, u) { // the picture of part k; u() = 0..1 how far it is
        const s = f.parts[k], motion = (id, t) => { const o = s.mv.get(id); if (!o) return undefined; const q = u(t), e = o.ease > 0 ? q * q : o.ease < 0 ? 1 - (1 - q) * (1 - q) : q, w = o.wob ? sin((q * 14 + k) * SWAY / 4) : 0; return { x: o.x + (o.X - o.x) * e, y: o.y + (o.Y - o.y) * e + 4 * o.up * q * (1 - q) + (o.wob ? abs(w) * o.wob : 0), k: o.k + (o.K - o.k) * q, roll: o.turn * PI * 2 * q + w * o.wob * 0.7 }; }; motion.of = (id) => s.mv.has(id); return { ...s.scene, motion, box: [-3.9, -0.15, -0.4, 3.9, 4.1, 0.6], air: 0.02, t: 0.001 };
    }
    shelf({ id: 'l-flip', type: 'live', icon: '🎞️', name: 'Flip Books', about: 'Flip the 100 pages quickly, and the pictures become a film!', colours: ['#0369a1', '#fde047'], count: FLIPS.length, keys: 'flip film cartoon move', make(i) { const [title, sub] = FLIPS[i]; return { title, sub, get cover() { const f = flipOf(i), k = min(f.parts.length - 1, 1 + i % 4); return { ...flipScene(f, k, () => 0.55), t: 0.5 }; }, flip: i, pages: () => [{ t: 'cover' }, ...range(100).map((k) => ({ t: 'flip', k, i })), { t: 'end' }] }; } });
    // a page is one picture of the film. The button lets the pages fly
    SHOW.flip = (page, p, api) => {
        const f = flipOf(p.i), box = api.inside('cl-film'), [k0, u0] = f.at(p.k); let k = k0, u = u0, runs = false, t0 = 0, from = p.k, pic1 = null; const hold = api.el('div', 'cl-screen'), word = api.el('p', 'cl-word', ''), row = api.el('div', 'cl-foot'), bar = api.el('input'), num = api.el('span', 'cl-note', `Picture ${p.k + 1} of 100`);
        const make = () => { const s = flipScene(f, k, () => u); if (pic1) { if (pic1.shot) pic1.shot.end(); pic1.scene = s; pic1.done = ''; if (api.shown0) api.paint(pic1); } else { pic1 = api.pic(s, [], ''); hold.append(pic1, word); } word.textContent = f.parts[k].word; word.hidden = !f.parts[k].word; };
        const go = (t) => { const [a, b] = f.at(min(99.99, t)); u = b; if (a !== k) { k = a; make(); } bar.value = String(floor(min(99, t)) + 1); num.textContent = `Picture ${bar.value} of 100`; if (pic1.shot) pic1.shot.tick(t / 12 + 0.01); };
        const b = api.button('cb-btn cl-go', '▶️ Flip!', 'Let the pages fly', () => { if (runs) { stop(); return; } runs = true; from = +bar.value >= 100 ? 0 : +bar.value - 1; t0 = 0; b.textContent = '⏸ Stop'; page.beat = (now) => { if (!t0) t0 = now; const t = from + (now - t0) * 11; go(t); if (t >= 100) { stop(); b.textContent = '🔁 Again!'; api.setDone(); } }; api.sfx('ui'); api.shown(page); });
        const stop = () => { runs = false; page.beat = null; b.textContent = '▶️ Flip!'; }; bar.type = 'range'; bar.min = '1'; bar.max = '100'; bar.value = String(p.k + 1); bar.className = 'cl-play'; bar.setAttribute('aria-label', 'Picture'); bar.addEventListener('input', () => { if (runs) stop(); go(+bar.value - 1); });
        make(); row.append(b, bar, num); box.append(hold, row); page.classList.add('cb-live'); page.flip = { go, get k() { return k; }, get runs() { return runs; } }; page.seen = () => { api.shown0 = true; };
    };
    // ---------- One sound machine for the living books (the switch "Sound FX" of the page turns it off, too) ----------
    let AC = null; const ears = () => { try { const C = global.AudioContext || global.webkitAudioContext; if (!AC && C) AC = new C(); if (AC && AC.state === 'suspended') AC.resume(); } catch (_) { AC = null; } return AC; };
    const SCALE = [0, 2, 4, 5, 7, 9, 11], hz = (n) => 261.63 * 2 ** ((SCALE[((n - 1) % 7 + 7) % 7] + 12 * floor((n - 1) / 7)) / 12); // 1 = C, 5 = G, 8 = high C, -2 = low G
    const VOICES = { // overtones [times, loud], attack, how long it rings, wave
        piano: [[[1, 0.6], [2, 0.22], [3, 0.09], [4, 0.04]], 0.004, 1.1, 'sine'], box: [[[1, 0.5], [3, 0.16], [5.4, 0.07]], 0.002, 1.5, 'sine'], xylo: [[[1, 0.75], [3.93, 0.2]], 0.002, 0.42, 'sine'], flute: [[[1, 0.55], [2, 0.08]], 0.05, 0.36, 'sine', 5], robot: [[[1, 0.2]], 0.004, 0.24, 'square'], bell: [[[1, 0.4], [2.01, 0.24], [2.99, 0.13], [4.1, 0.08]], 0.003, 1.9, 'sine'], guitar: [[[1, 0.34], [2, 0.13]], 0.003, 0.9, 'triangle'], kazoo: [[[1, 0.13], [1.01, 0.1]], 0.03, 0.3, 'sawtooth', 6]
    };
    function sing(a, f, at, len, voice = 'piano', loud = 0.5) { // one note
        const [parts, soft, ring, wave, shake] = VOICES[voice], end = at + max(len * 0.92, 0.08) + ring * 0.5, out = a.createGain(); out.gain.setValueAtTime(0.0001, at); out.gain.exponentialRampToValueAtTime(loud, at + soft); if (shake) out.gain.setValueAtTime(loud, at + max(soft + 0.01, len * 0.8)); out.gain.exponentialRampToValueAtTime(0.0001, end); out.connect(a.destination);
        for (const [k, v] of parts) { const o = a.createOscillator(), g = a.createGain(); o.type = wave; o.frequency.value = f * k; g.gain.value = v; if (shake) { const l = a.createOscillator(), d = a.createGain(); l.frequency.value = shake; d.gain.value = f * 0.008; l.connect(d); d.connect(o.frequency); l.start(at); l.stop(end); } o.connect(g); g.connect(out); o.start(at); o.stop(end + 0.02); }
        return out;
    }
    let hiss = null; const fuzz = (a) => { if (hiss && hiss.rate === a.sampleRate) return hiss.b; const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); let x = 7; for (let i = 0; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823 - 1; } hiss = { rate: a.sampleRate, b }; return b; };
    // ---------- Songs. 1 = C, 2 = D ... _ = low, ' = high; - = one beat longer, . = half a beat longer, "," = half as long; | = a new part ----------
    const SONGS = `
Twinkle, Twinkle, Little Star | 1 1 5 5 6 6 5- 4 4 3 3 2 2 1- | 5 5 4 4 3 3 2- 5 5 4 4 3 3 2- | 1 1 5 5 6 6 5- 4 4 3 3 2 2 1-
Hot Cross Buns | 3 2 1- 3 2 1- | 1, 1, 1, 1, 2, 2, 2, 2, 3 2 1-
Mary Had a Little Lamb | 3 2 1 2 3 3 3- 2 2 2- 3 5 5- | 3 2 1 2 3 3 3 3 2 2 3 2 1---
Rain, Rain, Go Away | 5- 3- 5 5 3- | 5 5 3 6 5 5 3-
Are You Sleeping, Brother John? | 1 2 3 1 1 2 3 1 3 4 5- 3 4 5- | 5, 6, 5, 4, 3 1 5, 6, 5, 4, 3 1 1 5_ 1- 1 5_ 1-
Three Blind Mice | 3-- 2-- 1----- 3-- 2-- 1----- | 5-- 4- 4 3----- 5-- 4- 4 3-----
Ode to Joy | 3 3 4 5 5 4 3 2 1 1 2 3 3. 2, 2- | 3 3 4 5 5 4 3 2 1 1 2 3 2. 1, 1-
Lightly Row | 5 3 3- 4 2 2- 1 2 3 4 5 5 5- | 5 3 3- 4 2 2- 1 3 5 5 1---
All My Little Ducklings | 1 2 3 4 5- 5- 6 6 6 6 5--- 6 6 6 6 5--- | 4 4 4 4 3- 3- 5 5 5 5 1---
London Bridge | 5. 6, 5 4 3 4 5- 2 3 4- 3 4 5- | 5. 6, 5 4 3 4 5- 2- 5- 3 1--
Old MacDonald | 1 1 1 5_ 6_ 6_ 5_- 3 3 2 2 1-- | 5_ 1 1 1 5_ 6_ 6_ 5_- 3 3 2 2 1--
Go Tell Aunt Rhody | 3- 3 2 1- 1- 2- 2- 4 3 2 1 | 5- 5 4 3- 3- 2 1 2 3 1---
By the Light of the Moon | 1 1 1 2 3- 2- 1 3 2 2 1--- | 2 2 2 2 6_- 6_- 2 1 7_ 6_ 5_---
Row, Row, Row Your Boat | 1-- 1-- 1- 2 3-- 3- 2 3- 4 5----- | 1' 1' 1' 5 5 5 3 3 3 1 1 1 5- 4 3- 2 1-----
Baa, Baa, Black Sheep | 1 1 5 5 6, 7, 1', 6, 5- | 4 4 3 3 2 2 1-
Itsy Bitsy Spider | 5_ 1- 1 1- 2 3-- 3- 3 2- 1 2- 3 1----- | 3-- 3- 4 5---- 5 4- 3 4- 5 3-----
On the Bridge of Avignon | 1 1 1- 2 2 2- 3 4 5 1 7_ 1 2 5_ | 1 1 1- 2 2 2- 3 4 5 1 2 7_ 1-
Cuckoo in the Forest | 5- 3 5- 3 2 1 2 1-- | 2 2 3 4- 2 3 3 4 5- 3
This Old Man | 5 3 5- 5 3 5- 6 5 4 3 2 3 4- | 3, 4, 5 1, 1, 1 1, 2, 3, 4, 5- 5 2 2, 4, 3 2 1-
Yankee Doodle | 1 1 2 3 1 3 2- 1 1 2 3 1- 7_- | 1 1 2 3 4 3 2 1 7_ 5_ 6_ 7_ 1- 1-
Skip to My Lou | 3 3 1 1 3, 3, 3 5- 2 2 7_ 7_ 2, 2, 2 4- | 3 3 1 1 3, 3, 3 5- 2, 3, 4 3 2 1- 1-
The Farmer in the Dell | 5_ 1- 1 1- 1 1---- 2 3- 3 3- 3 3---- | 5-- 5- 6 5- 3 1- 2 3- 3 2- 2 1----
Jingle Bells | 3 3 3- 3 3 3- 3 5 1. 2, 3--- | 4 4 4. 4, 4 3 3 3, 3, 3 2 2 3 2- 5- | 3 3 3- 3 3 3- 3 5 1. 2, 3--- | 4 4 4. 4, 4 3 3 3, 3, 5 5 4 2 1---
Oh, When the Saints | 1 3 4 5--- 1 3 4 5--- | 1 3 4 5- 3- 1- 3- 2--- | 3 3 2 1-- 1 3- 5 5 4--- | 3 4 5- 3- 1- 2- 1---
Happy Birthday | 5_, 5_, 6_ 5_ 1 7_- 5_, 5_, 6_ 5_ 2 1- | 5_, 5_, 5 3 1 7_ 6_ 4, 4, 3 1 2 1-
Skylark (Alouette) | 1. 2, 3 3 2, 1, 2, 3, 1 5_ | 1. 2, 3 3 2, 1, 2, 3, 1-
Ring a Ring o' Roses | 5- 5 3- 6 5-- 3- 4 5- 5 3- 6 5-- 3-- | 5-- 3-- 5-- 3- 3 5-- 5-- 1----
The Dog Called Bingo | 5_ 1 1 5_ 5_ 6_ 6_ 5_ 5_ 1 1 2 2 3- 1- | 3- 3- 4 4 4- 2- 2- 3 3 3- | 1- 1- 2 2 2 1 7_ 5_ 6_ 7_ 1- 1-
Pop Goes the Weasel | 1- 1 2- 2 3 5 3 1- 5_ 1- 1 2- 2 3-- 1- 5_ | 1- 1 2- 2 3 5 3 1-- 6-- 2- 4 3-- 1--
Oh! Susanna | 1, 2, 3 5 5. 6, 5 3 1. 2, 3 3 2 1 2--- | 1, 2, 3 5 5. 6, 5 3 1. 2, 3 3 2 2 1---
Camptown Races | 5 5 3 5 6 5 3- 3 2-- 3 2-- | 5 5 3 5 6 5 3- 2 3, 2, 1---
Michael, Row the Boat Ashore | 1 3 5-- 3, 5, 6- 5- 3 5 6- 5--- | 3 5-- 3, 4, 3- 2- 1 2 3- 2- 1---
She'll Be Coming Round the Mountain | 5_, 6_, 1 1 1 1 6_ 5_ 3_ 5_ 1--- | 1, 2, 3 3 3 3 5 3 2 1 2---
Oh My Darling, Clementine | 1, 1, 1 5_ 3, 3, 3 1 1, 3, 5 5 4, 3, 2- | 2, 3, 4 4 3, 2, 3 1 1, 3, 2 5_ 7_, 2, 1-
My Bonnie | 5_ 3. 2, 1 2 1 6_ 5_- 3_--- | 5_ 3. 2, 1 1 7_ 1 2----
Lavender's Blue | 1 5 5 5. 4, 3 2 1- 1 6 6 6-- | 1 5 5 5. 4, 3 2 1 4 3 2 1--
Auld Lang Syne | 5_ 1. 1, 1 3 2. 1, 2 3 1. 1, 3 5 6--- | 6 5. 3, 3 1 2. 1, 2 3 1. 6_, 6_ 5_ 1---
Amazing Grace | 5_ 1- 3, 1, 3- 2 1- 6_ 5_- | 5_ 1- 3, 1, 3- 2 5----
O Christmas Tree | 5_ 1, 1, 1 2 3, 3, 3. | 3, 2, 3, 4 7_ 2 1-
We Wish You a Merry Christmas | 5_ 1 1, 2, 1, 7_, 6_ 6_ 6_ 2 2, 3, 2, 1, 7_ 5_ 5_ | 3 3, 4, 3, 2, 1 6_ 5_, 5_, 6_ 2 7_ 1-
Good King Wenceslas | 1 1 1 2 1 1 5_- 6_ 5_ 6_ 7_ 1- 1- | 5 4 3 2 3 2 1- 6_ 5_ 6_ 7_ 1- 1-
Deck the Halls | 5. 4, 3 2 1 2 3 1 2, 3, 4, 2, 3. 2, 1 7_ 1- | 5. 4, 3 2 1 2 3 1 6, 6, 6, 6, 5. 4, 3 2 1-
Silent Night | 5-- 6 5- 3----- 5-- 6 5- 3----- | 2'--- 2'- 7----- 1'--- 1'- 5-----
Joy to the World | 1'- 7. 6, 5-- 4 3- 2- 1-- | 5 6-- 6 7-- 7 1'---
Lullaby (Brahms) | 3, 3, 5. 3, 3 5- 3, 5, 1' 7. 6, 6 5 | 2, 3, 4 2 2, 3, 4- 2, 4, 7, 6, 5 7 1'--
Minuet in G | 5- 1 2 3 4 5- 1- 1- 6- 4 5 6 7 1'- 1- 1- | 4- 5 4 3 2 3- 4 3 2 1 7_- 1 2 3 1 2-----
A Little Night Music (Mozart) | 1- 5_ 1- 5_ 1 5_ 1 3 5-- | 4- 2 4- 2 4 2 7_ 2 5_--
Morning Mood (Grieg) | 5 3 2 1 2 3 5 3 2 1 2, 3, 2, 3, | 5 3 5 6 3 6 5 3 2 1--
Swan Lake (Tchaikovsky) | 3--- 6_ 7_ 1 2 3-- 1 3-- 1 | 3-- 6_ 1 6_ 4_ 1 6_---
The New World (Dvorak) | 3. 5, 5- 3. 2, 1- 2 3 5 3 2--- | 3. 5, 5- 3. 2, 1- 2 3 2. 1, 1---
The Can-Can (Offenbach) | 1- 2, 4, 3, 2, 5 5 5, 6, 3, 4, 2 2 | 2, 4, 3, 2, 1, 1', 7, 6, 5, 4, 3, 2, 1-`;
    const tune = (s) => words(s).map((w) => { const m = /^([1-7])([_']?)([-.,]*)$/.exec(w); if (!m) throw new Error('Note? ' + w); let l = 1; for (const c of m[3]) { if (c === '-') l += 1; if (c === '.') l += 0.5; if (c === ',') l = 0.5; } return [+m[1] + (m[2] === '_' ? -7 : m[2] === "'" ? 7 : 0), l]; });
    // own melodies: a small song from rules. The first note of a bar belongs to the chord, the others walk; the song comes home to C
    function ownTune(r, level) {
        const three = r() < 0.35, R4 = [[1, 1, 1, 1], [1.5, 0.5, 1, 1], [1, 1, 2], [2, 2], [0.5, 0.5, 1, 1, 1], [1, 0.5, 0.5, 1, 1], [1, 1, 0.5, 0.5, 1], [3, 1]], R3 = [[1, 1, 1], [2, 1], [1, 0.5, 0.5, 1], [1.5, 0.5, 1], [0.5, 0.5, 1, 1]], RY = three ? R3 : R4.slice(0, 4 + min(4, level)), WAY = pick(r, [[1, 4, 5, 1], [1, 6, 4, 5], [1, 5, 1, 5], [1, 4, 1, 5], [1, 2, 5, 1], [1, 5, 6, 4]]), chord = (c) => [c, c + 2, c + 4].flatMap((n) => [n - 7, n, n + 7]).filter((n) => n >= -2 && n <= 9);
        let last = pick(r, [1, 3, 5]); const bar = (c, ry, mask) => ry.map((l, i) => { const C = chord(c); let n; if (i === 0 || (mask && mask[i] === 0)) { n = C.slice().sort((a, b) => abs(a - last) - abs(b - last) || a - b)[r() < 0.7 ? 0 : 1]; } else { const step = mask ? mask[i] : pick(r, [-1, 1, 1, -1, 2, -2, 0]); n = last + step; } n = max(-2, min(9, n)); if (n === last && i > 0 && r() < 0.5) n = n > 5 ? n - 1 : n + 1; last = n; return [n, l]; });
        const ry = [pick(r, RY), pick(r, RY)], A = () => [bar(WAY[0], ry[0]), bar(WAY[1], ry[1]), bar(WAY[2], ry[0])], a = A(), end = (n) => [[n, three ? 3 : 4]], s2 = last; void s2; const close = bar(5, ry[1]), B = [bar(4, pick(r, RY)), bar(1, ry[0]), bar(4, ry[1]), bar(5, pick(r, RY))]; const part1 = [...a.flat(), ...end(5)], part2 = [...a.slice(0, 2).flat(), ...close, ...end(1)];
        return level < 3 ? part2 : level < 6 ? [...part1, ...part2] : [...part1, ...B.flat(), ...part2];
    }
    const SINGER = words('bluebird frog cat dog pig owl penguin duck rooster bear mouse elephant monkey robot octopus lion cow sheep hamster parrot seal koala fox crab'), SONGWORD = slash('Waltz/March/Lullaby/Boogie/Polka/Song/Serenade/Jump/Blues/Hop/Parade/Dance/Hum/Yodel/Rag/Shuffle'), SONGHOW = slash('Wet/Sleepy/Happy/Hungry/Tiny/Dizzy/Lazy/Proud/Snowy/Bouncing/Green/Lost/Royal/Shy/Rusty/Silly/Lonely/Brave/Sticky/Wobbly/Polite/Muddy/Giggling/Moonlit/Barefoot');
    const SB = [['Songs That Everybody Knows', 'Learn them part by part, then play the whole song', 'piano', 'stage'], ['The Walrus Waltz', '100 new songs for the piano', 'piano', 'stage'], ['The Music Box', '100 quiet songs for tired ears', 'box', 'bedroom'], ['Bones and Bars', '100 songs for the xylophone', 'xylo', 'graveyard'], ['The Flute in the Forest', '100 songs that birds like, too', 'flute', 'forest'], ['Beep Bop Boop', '100 songs for robots with rhythm', 'robot', 'factory'], ['The Guitar at the Campfire', '100 songs with marshmallows', 'guitar', 'beach'], ['The Kazoo Orchestra', '100 songs that annoy your neighbours', 'kazoo', 'street']];
    const songs = SONGS.trim().split('\n').map((l) => { const [name, ...p] = l.split('|').map((t) => t.trim()); return { name, parts: p }; });
    shelf({ id: 'l-song', type: 'live', icon: '🎹', name: 'Songs to Play', about: 'The keys light up. Press them, and you can play the song!', colours: ['#6d28d9', '#fda4af'], count: SB.length, keys: 'song songs music piano play instrument', make(i) { const [title, sub, voice, set] = SB[i], singer = (r, k) => ({ set, seed: k, who: [{ id: 'a', kind: SINGER[(k * 7 + i * 5) % SINGER.length], pose: r() < 0.5 ? 'sing' : 'dance', face: 'open', at: 'c' }], things: [], fx: [{ name: 'notes', on: 'a' }] }); return { title, sub, count: 100, cover: { ...singer(rng(i), 3 + i * 11), air: 0.05 }, pages: () => { const out = [], r = rng(hash(`song${i}`)); if (!i) for (const s of songs) { if (s.parts.length > 1) s.parts.forEach((p, k) => out.push({ name: `${s.name} (part ${k + 1})`, notes: tune(p) })); out.push({ name: s.name, notes: tune(s.parts.join(' ')) }); } else { const who = bag(r, SINGER), how = bag(r, SONGHOW), word = bag(r, SONGWORD), seen = new Set(); while (out.length < 100) { const name = `${word()} of the ${how()} ${Title(call(who()))}`; if (seen.has(name)) continue; seen.add(name); out.push({ name, notes: ownTune(r, floor(out.length / 11)) }); } } if (!i) this.n0 = out.length; return [{ t: 'cover' }, ...out.map((s, k) => ({ t: 'song', no: k, title: s.name, notes: s.notes, voice, scene: singer(rng(k + i * 100), k) })), { t: 'end' }]; } }; } });
    const TONES = ['#e5484d', '#f2902e', '#eec31d', '#7cc243', '#2ea47a', '#3b82d6', '#a259d9'], LETTER = 'CDEFGAB';
    SHOW.song = (page, p, api) => {
        const box = api.inside('cl-songpage'), N = p.notes, lo = min(1, ...N.map((n) => n[0])), hi = max(8, ...N.map((n) => n[0])), row = api.el('div', 'cl-line cl-tune'), keys = api.el('div', 'cl-piano cl-play'), foot = api.el('div', 'cl-foot'), note = api.el('p', 'cl-note', api.isDone() ? '✅ You have played this song before.' : 'Press the key that shines!'); note.setAttribute('role', 'status'); let at = 0, timer = 0, slow = 1; const K = new Map(), beat = 0.42;
        const dots = N.map(([n, l]) => { const d = api.el('i', 'cl-dot', LETTER[((n - 1) % 7 + 7) % 7]); d.style.setProperty('--n', TONES[((n - 1) % 7 + 7) % 7]); d.style.setProperty('--l', String(l)); row.append(d); return d; });
        const mark = () => { dots.forEach((d, i) => { d.classList.toggle('cl-was', i < at); d.classList.toggle('cl-now', i === at); }); for (const [n, b] of K) b.classList.toggle('cl-shine', at < N.length && N[at][0] === n); const d = dots[min(at, N.length - 1)]; if (d && row.scrollTo && d.offsetLeft !== undefined) row.scrollTo({ left: max(0, d.offsetLeft - row.clientWidth / 2), behavior: api.calm() ? 'auto' : 'smooth' }); };
        const light = (n) => { const b = K.get(n); if (!b) return; b.classList.add('cl-hit'); global.setTimeout(() => b.classList.remove('cl-hit'), 160); }, play = (n, l = 1) => { const a = ears(); light(n); if (a) try { sing(a, hz(n), a.currentTime + 0.005, l * beat, p.voice); } catch (_) { /* no sound */ } };
        const press = (n) => { if (timer) halt(); play(n, at < N.length && N[at][0] === n ? N[at][1] : 1); if (at < N.length && N[at][0] === n) { at++; mark(); if (at === N.length) { note.textContent = '🎉 Bravo! You have played the whole song!'; note.className = 'cl-note cl-yes'; api.setDone(); page.solved = true; again.textContent = '🔁 Again'; } } };
        for (let n = lo; n <= hi; n++) { const l = LETTER[((n - 1) % 7 + 7) % 7], b = api.button('cl-pkey', '', `${l}${n < 1 ? ' low' : n > 7 ? ' high' : ''}`, () => {}); b.append(api.el('b', '', l)); b.style.setProperty('--n', TONES[((n - 1) % 7 + 7) % 7]); b.addEventListener('pointerdown', (e) => { if (e.preventDefault) e.preventDefault(); press(n); }); b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(n); } }); b.press = () => press(n); if (!N.some((q) => q[0] === n)) b.classList.add('cl-spare'); K.set(n, b); keys.append(b); } if (hi - lo > 8) keys.classList.add('cl-many'); // on a narrow phone only the keys of this song stay
        const halt = () => { global.clearTimeout(timer); timer = 0; listen.textContent = '👂 Listen'; }, listen = api.button('cb-btn', '👂 Listen', 'Listen to the song', () => { if (timer) { halt(); return; } listen.textContent = '⏸ Stop'; let i = 0; const next = () => { if (i >= N.length) { halt(); mark(); return; } const [n, l] = N[i]; play(n, l); dots.forEach((d, k) => d.classList.toggle('cl-now', k === i)); const d = dots[i]; if (row.scrollTo && d.offsetLeft !== undefined) row.scrollTo({ left: max(0, d.offsetLeft - row.clientWidth / 2) }); i++; timer = global.setTimeout(next, l * beat * 1000 * slow); }; next(); }), again = api.button('cb-btn', '⏮ From the start', 'Start the song again', () => { halt(); at = 0; note.textContent = 'Press the key that shines!'; note.className = 'cl-note'; again.textContent = '⏮ From the start'; mark(); }), speed = api.button('cb-btn', '🐇', 'Slow or fast', () => { slow = slow === 1 ? 1.6 : 1; speed.textContent = slow === 1 ? '🐇' : '🐢'; });
        foot.append(listen, speed, note, again); box.append(api.el('h3', '', `${p.no + 1}. ${p.title}`), api.pic(p.scene, [], ''), row, keys, foot); page.classList.add('cb-live'); mark(); page.stop = () => halt(); page.keys = (ev) => { const n = '1234567890'.indexOf(ev.key), l = 'cdefgab'.indexOf(String(ev.key).toLowerCase()); if (n >= 0 && lo + n <= hi) { press(lo + n); return true; } if (l >= 0 && !ev.ctrlKey && !ev.metaKey) { press(l + 1); return true; } return false; }; page.song = { press, K, get at() { return at; } };
    };

    // ---------- Noises: every noise is made of tones (t) and hissing (n): [kind, wave or filter, way of the pitch [[time, Hz]…], way of the loudness [[time, 0..1]…], extra] ----------
    const T1 = (wave, f, v, o = {}) => ['t', wave, f, v, o], N1 = (filter, f, v, q = 1) => ['n', filter, f, v, { q }], many1 = (k, gap, make) => range(k).flatMap((i) => make(i * gap, i)), hit = (at, len, v = 0.8) => [[at, 0], [at + 0.006, v], [at + len, 0]];
    const NOISES = {
        burp: ['big burp', 'burps', [T1('sawtooth', [[0, 95], [0.15, 120], [0.7, 62]], [[0, 0], [0.04, 0.8], [0.5, 0.7], [0.75, 0]], { fm: [31, 40], low: 700 })]],
        boing: ['boing', 'goes boing', [T1('sine', [[0, 130], [0.06, 520], [0.9, 150]], [[0, 0], [0.01, 0.9], [0.9, 0]], { fm: [13, 70] })]],
        pop: ['pop', 'goes pop', [T1('sine', [[0, 320], [0.06, 1100]], [[0, 0], [0.004, 1], [0.08, 0]]), N1('highpass', [[0, 1800]], hit(0, 0.04, 0.5))]],
        hiccup: ['hiccup', 'has hiccups', [T1('triangle', [[0, 260], [0.1, 760]], [[0, 0], [0.03, 0.8], [0.13, 0]], { low: 1800 }), N1('bandpass', [[0.13, 900]], hit(0.13, 0.1, 0.35), 2)]],
        sneeze: ['sneeze', 'sneezes', [N1('bandpass', [[0, 500], [0.6, 1500]], [[0, 0], [0.5, 0.18], [0.62, 0]], 1.5), N1('bandpass', [[0.7, 3400], [1.2, 900]], [[0.68, 0], [0.71, 1], [1.2, 0]], 0.8), T1('sawtooth', [[0.7, 330], [1.05, 150]], [[0.69, 0], [0.72, 0.4], [1.05, 0]], { low: 1200 })]],
        snore: ['snore', 'snores', [T1('sawtooth', [[0, 52], [0.9, 78]], [[0, 0], [0.2, 0.55], [0.95, 0]], { fm: [24, 16], low: 420 }), N1('bandpass', [[0, 420], [0.9, 640]], [[0, 0], [0.5, 0.35], [0.95, 0]], 3), T1('sine', [[1.2, 900], [1.8, 480]], [[1.15, 0], [1.3, 0.22], [1.85, 0]])]],
        yawn: ['yawn', 'yawns', [T1('triangle', [[0, 180], [0.5, 420], [1.6, 130]], [[0, 0], [0.4, 0.5], [1.7, 0]], { fm: [5, 6], low: 900 }), N1('bandpass', [[0, 700], [1.6, 400]], [[0, 0], [0.5, 0.2], [1.7, 0]], 1)]],
        laugh: ['laugh', 'laughs', many1(6, 0.17, (t, i) => [T1('sawtooth', [[t, 300 - i * 18], [t + 0.12, 220 - i * 12]], [[t, 0], [t + 0.02, 0.6], [t + 0.13, 0]], { band: [900, 2] })])],
        giggle: ['giggle', 'giggles', many1(9, 0.1, (t, i) => [T1('triangle', [[t, 720 + (i % 3) * 90], [t + 0.07, 560]], hit(t, 0.08, 0.5), { low: 2600 })])],
        kiss: ['kiss', 'gives a kiss', [T1('sine', [[0, 700], [0.09, 2600]], [[0, 0], [0.05, 0.4], [0.1, 0]]), N1('highpass', [[0.09, 2600]], hit(0.09, 0.05, 0.7))]],
        whistle: ['whistle', 'whistles', [T1('sine', [[0, 900], [0.25, 2100], [0.35, 2100]], [[0, 0], [0.05, 0.5], [0.36, 0]]), T1('sine', [[0.45, 1500], [0.6, 2100], [1, 820]], [[0.44, 0], [0.5, 0.5], [1.05, 0]])]],
        slide: ['slide whistle', 'plays the slide whistle', [T1('sine', [[0, 420], [0.7, 1800], [1.4, 380]], [[0, 0], [0.05, 0.55], [1.3, 0.5], [1.45, 0]], { fm: [6, 12] })]],
        chirp: ['chirp', 'chirps', many1(4, 0.16, (t, i) => [T1('sine', [[t, 2600 + i * 200], [t + 0.05, 4200], [t + 0.1, 3000]], hit(t, 0.11, 0.4))])],
        quack: ['quack', 'quacks', many1(2, 0.28, (t) => [T1('sawtooth', [[t, 330], [t + 0.18, 230]], [[t, 0], [t + 0.02, 0.7], [t + 0.2, 0]], { band: [1200, 4] })])],
        moo: ['moo', 'says moo', [T1('sawtooth', [[0, 150], [0.3, 175], [1.4, 118]], [[0, 0], [0.15, 0.7], [1.1, 0.6], [1.5, 0]], { low: 620, fm: [5, 3] })]],
        meow: ['meow', 'meows', [T1('sawtooth', [[0, 520], [0.25, 880], [0.8, 420]], [[0, 0], [0.08, 0.5], [0.6, 0.45], [0.85, 0]], { band: [1500, 2.5], fm: [6, 9] })]],
        woof: ['woof', 'barks', many1(2, 0.32, (t) => [T1('sawtooth', [[t, 230], [t + 0.05, 330], [t + 0.17, 140]], [[t, 0], [t + 0.02, 0.8], [t + 0.18, 0]], { low: 1300 }), N1('bandpass', [[t, 900]], hit(t, 0.12, 0.35), 1)])],
        baa: ['baa', 'says baa', [T1('sawtooth', [[0, 320], [0.9, 270]], [[0, 0], [0.06, 0.6], [0.8, 0.5], [0.95, 0]], { fm: [11, 26], band: [1100, 1.6] })]],
        neigh: ['neigh', 'neighs', [T1('sawtooth', [[0, 1100], [0.3, 1300], [1.3, 380]], [[0, 0], [0.08, 0.5], [1, 0.45], [1.35, 0]], { fm: [15, 90], band: [1500, 1.5] })]],
        oink: ['oink', 'oinks', many1(2, 0.34, (t) => [T1('sawtooth', [[t, 160], [t + 0.1, 420], [t + 0.2, 180]], [[t, 0], [t + 0.03, 0.6], [t + 0.22, 0]], { fm: [55, 60], band: [900, 2] })])],
        crow: ['cock-a-doodle-doo', 'crows', [T1('sawtooth', [[0, 520], [0.12, 700]], hit(0, 0.14, 0.55), { band: [1700, 2] }), T1('sawtooth', [[0.18, 760], [0.3, 720]], hit(0.18, 0.13, 0.55), { band: [1700, 2] }), T1('sawtooth', [[0.36, 900], [0.6, 980], [1.4, 520]], [[0.35, 0], [0.4, 0.6], [1.1, 0.5], [1.45, 0]], { band: [1700, 2], fm: [8, 14] })]],
        ribbit: ['ribbit', 'says ribbit', many1(2, 0.24, (t, i) => [T1('sawtooth', [[t, 120 + i * 60], [t + 0.14, 170 + i * 80]], [[t, 0], [t + 0.03, 0.7], [t + 0.17, 0]], { fm: [38, 70], low: 1400 })])],
        roar: ['roar', 'roars', [T1('sawtooth', [[0, 70], [0.3, 110], [1.5, 46]], [[0, 0], [0.12, 0.9], [1, 0.7], [1.6, 0]], { fm: [27, 26], low: 900 }), N1('bandpass', [[0, 380], [1.4, 220]], [[0, 0], [0.15, 0.6], [1.6, 0]], 0.8)]],
        buzz: ['buzz', 'buzzes', [T1('sawtooth', [[0, 190], [0.5, 230], [1, 170], [1.6, 240]], [[0, 0], [0.1, 0.35], [1.4, 0.35], [1.7, 0]], { fm: [21, 14], low: 2600 })]],
        cricket: ['chirr', 'plays the violin with its legs', many1(3, 0.42, (t) => many1(6, 0.045, (u) => [T1('sine', [[t + u, 4300]], hit(t + u, 0.03, 0.4))]))],
        trumpet: ['trumpeting', 'trumpets', [T1('sawtooth', [[0, 260], [0.2, 520], [0.8, 610], [1.1, 420]], [[0, 0], [0.05, 0.6], [0.9, 0.6], [1.15, 0]], { fm: [23, 34], band: [1300, 1.2] })]],
        hoo: ['hoo-hoo', 'says hoo-hoo', many1(2, 0.5, (t, i) => [T1('sine', [[t, 390], [t + 0.06, 420], [t + (i ? 0.7 : 0.3), 360]], [[t, 0], [t + 0.05, 0.6], [t + (i ? 0.75 : 0.32), 0]], { fm: [5, 5] })])],
        hiss: ['hiss', 'hisses', [N1('highpass', [[0, 3600], [1.2, 5200]], [[0, 0], [0.1, 0.5], [0.9, 0.4], [1.3, 0]], 0.8)]],
        woo: ['woo-hoo', 'howls through the hall', [T1('sine', [[0, 300], [0.6, 700], [1.8, 260]], [[0, 0], [0.4, 0.5], [1.9, 0]], { fm: [5.5, 22] }), T1('sine', [[0.1, 306], [0.7, 708], [1.8, 266]], [[0, 0], [0.5, 0.3], [1.9, 0]], { fm: [4.5, 20] })]],
        beep: ['beep boop', 'says beep boop', [[0, 880], [0.14, 660], [0.28, 1180], [0.42, 440], [0.6, 990]].map(([t, f]) => T1('square', [[t, f]], hit(t, 0.12, 0.28)))],
        laser: ['laser', 'fires a laser', many1(3, 0.22, (t) => [T1('sawtooth', [[t, 2200], [t + 0.17, 160]], hit(t, 0.19, 0.4), { low: 3800 })])],
        siren: ['siren', 'sounds like a fire truck', [T1('triangle', [[0, 440], [0.45, 440], [0.46, 590], [0.95, 590], [0.96, 440], [1.4, 440], [1.41, 590], [1.9, 590]], [[0, 0], [0.04, 0.55], [1.85, 0.55], [1.95, 0]])]],
        honk: ['honk', 'honks', many1(2, 0.34, (t) => [T1('sawtooth', [[t, 349]], [[t, 0], [t + 0.02, 0.35], [t + 0.22, 0.35], [t + 0.26, 0]], { low: 1600 }), T1('sawtooth', [[t, 440]], [[t, 0], [t + 0.02, 0.35], [t + 0.22, 0.35], [t + 0.26, 0]], { low: 1600 })])],
        dingdong: ['ding-dong', 'rings the bell', [T1('sine', [[0, 659]], [[0, 0], [0.005, 0.6], [1, 0]]), T1('sine', [[0, 1318]], [[0, 0], [0.005, 0.2], [0.6, 0]]), T1('sine', [[0.5, 523]], [[0.5, 0], [0.505, 0.6], [1.8, 0]]), T1('sine', [[0.5, 1046]], [[0.5, 0], [0.505, 0.2], [1.2, 0]])]],
        tick: ['tick-tock', 'ticks', many1(6, 0.32, (t, i) => [T1('triangle', [[t, i % 2 ? 1300 : 1900]], hit(t, 0.03, 0.7))])],
        drum: ['drum roll', 'drums', [...many1(14, 0.06, (t, i) => [N1('bandpass', [[t, 1500]], hit(t, 0.05, 0.2 + i * 0.03), 0.8)]), T1('sine', [[0.9, 190], [1.05, 70]], hit(0.9, 0.35, 1)), N1('highpass', [[0.9, 4000]], hit(0.9, 0.7, 0.5))]],
        thunder: ['thunder', 'thunders', [N1('lowpass', [[0, 900], [0.3, 260], [2, 90]], [[0, 0], [0.03, 1], [0.4, 0.55], [0.6, 0.8], [2.1, 0]], 0.7)]],
        wind: ['wind', 'lets the wind blow', [N1('bandpass', [[0, 300], [0.7, 900], [1.3, 420], [2, 700]], [[0, 0], [0.6, 0.6], [1.3, 0.35], [1.7, 0.5], [2.1, 0]], 3)]],
        drip: ['drip', 'drips', many1(3, 0.45, (t, i) => [T1('sine', [[t, 700 + i * 60], [t + 0.05, 1500 + i * 90]], hit(t, 0.09, 0.6))])],
        splash: ['splash', 'jumps into the water', [N1('bandpass', [[0, 1400], [0.6, 500]], [[0, 0], [0.02, 0.9], [0.7, 0]], 0.7), ...many1(5, 0.12, (t, i) => [T1('sine', [[0.4 + t, 500 + i * 120], [0.46 + t, 1100 + i * 130]], hit(0.4 + t, 0.08, 0.3))])]],
        bubbles: ['blub, blub', 'makes bubbles', many1(8, 0.13, (t, i) => [T1('sine', [[t, 260 + (i * 97) % 200], [t + 0.09, 640 + (i * 71) % 300]], hit(t, 0.1, 0.5))])],
        zip: ['zip', 'closes a zipper', [T1('sawtooth', [[0, 240], [0.28, 1500]], [[0, 0], [0.02, 0.3], [0.27, 0.3], [0.3, 0]], { fm: [70, 200] }), N1('highpass', [[0, 2400]], [[0, 0], [0.02, 0.25], [0.3, 0]])]],
        creak: ['creak', 'opens an old door', [T1('sawtooth', [[0, 90], [0.5, 160], [0.9, 110], [1.5, 240]], [[0, 0], [0.1, 0.4], [1.3, 0.4], [1.55, 0]], { fm: [17, 60], band: [1900, 6] })]],
        train: ['choo-choo', 'puffs like a steam engine', [...many1(8, 0.2, (t, i) => [N1('bandpass', [[t, i % 2 ? 900 : 1300]], hit(t, 0.13, 0.6), 0.8)]), T1('square', [[0.4, 523]], [[0.4, 0], [0.45, 0.14], [1.1, 0.14], [1.2, 0]], { low: 1800 }), T1('square', [[0.4, 659]], [[0.4, 0], [0.45, 0.14], [1.1, 0.14], [1.2, 0]], { low: 1800 })]],
        engine: ['vroom', 'starts the engine', [T1('sawtooth', [[0, 45], [0.4, 60], [0.9, 150], [1.1, 90], [1.8, 230]], [[0, 0], [0.1, 0.6], [1.7, 0.6], [1.9, 0]], { low: 900, fm: [33, 10] })]],
        rocket: ['rocket start', 'starts the rocket', [N1('lowpass', [[0, 120], [1.6, 1900]], [[0, 0], [0.8, 0.7], [1.5, 1], [2.1, 0]], 0.9), T1('sine', [[0.6, 80], [2, 420]], [[0.6, 0], [1.2, 0.3], [2.1, 0]])]],
        ufo: ['wee-oo-wee', 'lands with a UFO', [T1('sine', [[0, 500], [1.8, 700]], [[0, 0], [0.2, 0.5], [1.6, 0.5], [1.9, 0]], { fm: [7, 160] })]],
        coin: ['cling', 'finds a coin', [T1('square', [[0, 988], [0.08, 988], [0.081, 1319]], [[0, 0], [0.005, 0.28], [0.1, 0.25], [0.6, 0]])]],
        powerup: ['ta-ta-taaa', 'has won', [523, 659, 784, 1047].map((f, i) => T1('square', [[i * 0.1, f]], [[i * 0.1, 0], [i * 0.1 + 0.005, 0.24], [i * 0.1 + (i === 3 ? 0.6 : 0.1), 0]]))],
        fail: ['wah, wah, waaah', 'has lost', [349, 330, 311, 294].map((f, i) => T1('sawtooth', [[i * 0.36, f], [i * 0.36 + (i === 3 ? 0.9 : 0.3), f * 0.96]], [[i * 0.36, 0], [i * 0.36 + 0.03, 0.4], [i * 0.36 + (i === 3 ? 0.95 : 0.3), 0]], { band: [900, 1.5], fm: [6, i === 3 ? 14 : 4] }))],
        type: ['clack, clack, ding', 'writes a letter', [...many1(8, 0.11, (t, i) => [N1('bandpass', [[t, 2200 + (i * 331) % 900]], hit(t, 0.03, 0.8), 3)]), T1('sine', [[1, 2100]], hit(1, 0.5, 0.35))]],
        camera: ['click', 'takes a photo', [N1('highpass', [[0, 3000]], hit(0, 0.03, 0.8)), N1('bandpass', [[0.08, 1800]], hit(0.08, 0.05, 0.6), 2), T1('sine', [[0.2, 900], [0.7, 5200]], [[0.2, 0], [0.3, 0.05], [0.8, 0]])]],
        phone: ['ring, ring', 'telephones', many1(2, 0.8, (t) => many1(10, 0.045, (u, i) => [T1('sine', [[t + u, i % 2 ? 1250 : 1000]], hit(t + u, 0.045, 0.45))]))],
        tummy: ['rumble', 'is hungry', [T1('sine', [[0, 70], [0.4, 120], [0.8, 60], [1.4, 105]], [[0, 0], [0.2, 0.8], [1.2, 0.6], [1.5, 0]], { fm: [19, 38] }), N1('lowpass', [[0, 240]], [[0, 0], [0.3, 0.5], [1.5, 0]])]],
        crunch: ['crunch', 'eats popcorn', many1(5, 0.22, (t) => [N1('bandpass', [[t, 1900], [t + 0.1, 1100]], hit(t, 0.12, 0.8), 0.9)])],
        slurp: ['slurp', 'drinks through a straw', [N1('bandpass', [[0, 500], [0.8, 2400]], [[0, 0], [0.1, 0.5], [0.8, 0.6], [0.9, 0]], 5), T1('sawtooth', [[0, 120], [0.8, 360]], [[0, 0], [0.2, 0.2], [0.85, 0]], { fm: [41, 60], low: 1200 })]],
        squeak: ['squeak', 'has squeaky shoes', many1(3, 0.4, (t) => [T1('sine', [[t, 1300], [t + 0.07, 2300], [t + 0.16, 1700]], hit(t, 0.17, 0.4))])],
        toot: ['toot', 'sat on a whoopee cushion', [T1('sawtooth', [[0, 82], [0.3, 104], [0.8, 58]], [[0, 0], [0.02, 0.7], [0.6, 0.55], [0.85, 0]], { fm: [43, 36], low: 520 })]],
        raspberry: ['prrrt', 'sticks out its tongue', [T1('square', [[0, 60], [0.8, 48]], [[0, 0], [0.03, 0.5], [0.7, 0.45], [0.85, 0]], { fm: [27, 22], low: 800 }), N1('bandpass', [[0, 700]], [[0, 0], [0.05, 0.3], [0.8, 0]], 1)]],
        clap: ['applause', 'claps', many1(16, 0.075, (t, i) => [N1('bandpass', [[t + (i % 3) * 0.013, 1300 + (i * 211) % 700]], hit(t + (i % 3) * 0.013, 0.05, 0.55), 1.2)])],
        glass: ['clink', 'drops a glass', [1700, 2350, 3100, 4100, 5200].map((f, i) => T1('sine', [[i * 0.035, f]], hit(i * 0.035, 0.5 - i * 0.05, 0.22))).concat([N1('highpass', [[0, 5200]], hit(0, 0.25, 0.5))])]
    };
    const HOWS = [['tiny', 'A tiny', 1.75, 0.8, ''], ['small', 'A small', 1.3, 0.9, ''], ['big', 'A big', 0.72, 1.15, ''], ['giant', 'A giant', 0.5, 1.45, ''], ['cave', 'In a cave, a', 1, 1, 'echo'], ['under water', 'Under water, a', 0.85, 1.2, 'water'], ['on the phone', 'On the phone, a', 1.1, 1, 'phone'], ['three', 'Three times: a', 1, 1, 'three'], ['quick', 'A hurried', 1.12, 0.55, ''], ['slow', 'A very slow', 0.85, 2, '']];
    // makes the noise: pitch k, length l, place. Works also in a machine that only counts (tests)
    function noise(a, id, k = 1, l = 1, where = '', at = a.currentTime + 0.02, end = a.destination) {
        const parts = NOISES[id][2], out = a.createGain(); out.gain.value = 0.62; let last = out, long = 0; if (where === 'water') { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480; f.Q.value = 4; last.connect(f); last = f; out.gain.value = 1.1; } if (where === 'phone') { const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 2.4; last.connect(f); last = f; out.gain.value = 1.1; } last.connect(end); if (where === 'echo') { let q = 0.42; for (const d of [0.24, 0.48, 0.74, 1.02]) { const w = a.createDelay(2), g = a.createGain(); w.delayTime.value = d; g.gain.value = q; q *= 0.6; last.connect(w); w.connect(g); g.connect(end); } }
        const once = (t0) => { for (const [kind, type, f, v, o] of parts) { const stop = t0 + v[v.length - 1][0] * l + 0.05, start = t0 + v[0][0] * l; long = max(long, stop - at); const g = a.createGain(); g.gain.setValueAtTime(0, max(0, start - 0.001)); for (const [t, x] of v) g.gain.linearRampToValueAtTime(x, t0 + t * l + 0.001); const way = (p, m = 1) => { p.setValueAtTime(max(20, f[0][1] * k * m), max(0, start - 0.001)); for (const [t, x] of f) p.linearRampToValueAtTime(max(20, x * k * m), t0 + t * l + 0.001); }; let tail = g;
            if (kind === 't') { const s = a.createOscillator(); s.type = type; way(s.frequency); if (o.fm) { const m = a.createOscillator(), d = a.createGain(); m.frequency.value = o.fm[0] * (l > 1.2 ? 0.8 : 1); d.gain.value = o.fm[1] * k; m.connect(d); d.connect(s.frequency); m.start(start); m.stop(stop); } s.connect(g); if (o.low) { const q = a.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = o.low * max(0.8, k); g.connect(q); tail = q; } if (o.band) { const q = a.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = o.band[0] * max(0.7, k); q.Q.value = o.band[1]; g.connect(q); tail = a.createGain(); tail.gain.value = 1.8; q.connect(tail); } s.start(start); s.stop(stop); }
            else { const s = a.createBufferSource(), q = a.createBiquadFilter(); s.buffer = fuzz(a); s.loop = true; q.type = type; q.Q.value = o.q || 1; way(q.frequency); s.connect(q); q.connect(g); s.start(start); s.stop(stop); } tail.connect(out); } };
        once(at); if (where === 'three') { const one1 = long + 0.12; once(at + one1); once(at + 2 * one1); } return long;
    }
    const NOISER = { moo: 'cow', meow: 'cat', woof: 'dog', baa: 'sheep', neigh: 'horse', oink: 'pig', crow: 'rooster', ribbit: 'frog', roar: 'lion', buzz: 'bee', cricket: 'ant', trumpet: 'elephant', hoo: 'owl', hiss: 'snake', woo: 'ghost', quack: 'duck', chirp: 'bluebird' }, NOISEITEM = { siren: 'toycar', honk: 'toycar', tick: 'clock', zip: 'backpack', toot: 'pillow', drum: 'drum', thunder: 'raincloud', drip: 'drop', coin: 'coin', powerup: 'trophy', type: 'computer', squeak: 'shoe', glass: 'bottle', creak: 'door', train: 'train', engine: 'toycar', rocket: 'rocket', ufo: 'ufo', bubbles: 'soap', splash: 'bathtub', beep: 'battery', laser: 'robot' };
    // what the noise maker does while you look: [pose, face, thing in the hand, effect]
    const NOISELOOK = { burp: ['stand', 'open'], boing: ['jump', 'wow'], pop: ['cheer', 'wow'], hiccup: ['jump', 'shock'], sneeze: ['bow', 'open'], snore: ['lie', 'sleep'], yawn: ['stand', 'yawn'], laugh: ['giggle', 'laugh'], giggle: ['giggle', 'grin'], kiss: ['stand', 'whistle', '', 'hearts'], whistle: ['walk', 'whistle'], slide: ['hold', 'happy', 'whistle'], buzz: ['fly', 'grin'], cricket: ['dance', 'happy'], trumpet: ['up', 'open'], laser: ['point', 'proud'], siren: ['run', 'open'], honk: ['push', 'grin'], dingdong: ['up', 'happy', 'bell'], tick: ['think', 'hmm'], drum: ['dance', 'laugh'], thunder: ['up', 'evil'], wind: ['stand', 'whistle', '', 'wind'], drip: ['stand', 'sad', '', 'sweat'], splash: ['jump', 'laugh'], bubbles: ['stand', 'whistle', '', 'bubbles'], zip: ['sit', 'proud'], creak: ['push', 'scared'], train: ['run', 'open'], engine: ['push', 'strong'], rocket: ['point', 'wow'], ufo: ['wave', 'wow'], coin: ['cheer', 'wow'], powerup: ['cheer', 'laugh'], fail: ['hug', 'cry'], type: ['point', 'think'], camera: ['hold', 'grin', 'camera'], phone: ['hold', 'open', 'phone'], tummy: ['hug', 'sad'], crunch: ['eat', 'yum', 'popcorn'], slurp: ['hold', 'whistle', 'juice'], squeak: ['tiptoe', 'shy'], toot: ['sit', 'shock'], raspberry: ['hips', 'silly'], clap: ['beg', 'laugh'], glass: ['scared', 'shock'] };
    const NB = [['The Big Book of Burps', '100 noises for a boring afternoon', 'livingroom street'], ['Press Me!', 'One red button on every page', 'toyroom factory'], ['What Was That?', '100 noises from the basement', 'dungeon hauntedhouse'], ['The Noisy Zoo', 'Louder than any alarm clock', 'jungle farm'], ['Do Not Read in Bed', 'This book wakes everybody', 'bedroom kitchen']];
    shelf({ id: 'l-noise', type: 'live', icon: '🔊', name: 'Noise Books', about: 'Press the red button. Then say: "It was not me!"', colours: ['#b91c1c', '#fcd34d'], count: NB.length, keys: 'noise sound burp button loud', make(i) { const [title, sub, sets] = NB[i], ids = Object.keys(NOISES), all = () => { const r = rng(hash(`noise${i}`)), out = [], set = bag(r, words(sets)), how = bag(r, HOWS), who = bag(r, CROWD), seen = new Set(), order = bag(r, ids); while (out.length < 100) { const id = order(), h1 = how(), key = id + h1[0]; if (seen.has(key)) continue; seen.add(key); const k = NOISER[id] || who(), it = NOISEITEM[id], lk = NOISELOOK[id] || ['stand', 'open'], [name, does] = NOISES[id], size = h1[2] > 1.5 ? 0.55 : h1[2] > 1.2 ? 0.8 : h1[2] < 0.6 ? 1.5 : h1[2] < 0.8 ? 1.25 : 1; out.push({ t: 'noise', no: out.length + 1, id, how: h1.slice(2), title: `${h1[1]} ${name}`, text: `${Cap(an(call(k)))} ${does}.`, scene: { set: h1[4] === 'water' ? 'underwater' : h1[4] === 'echo' ? 'cave' : set(), seed: floor(r() * 1e6), who: [{ id: 'a', kind: k, pose: lk[0], face: lk[1], size, at: it ? 'l' : 'c', ...(lk[2] ? { item: lk[2] } : h1[4] === 'phone' ? { item: 'phone', pose: 'hold' } : {}), ...(id === 'siren' ? { hat: 'fire' } : {}) }], things: it ? [{ name: it, at: 'r', size: 1.5 }] : [], fx: lk[3] ? [{ name: lk[3], on: 'a' }] : [] } }); } return out; }; return { title, sub, cover: { set: words(sets)[0], seed: i, air: 0.05, who: [{ id: 'a', kind: ['pig', 'robot', 'ghost', 'lion', 'rooster'][i], pose: 'cheer', face: 'open', at: 'c' }], things: [], fx: [{ name: ['stars', 'huh', 'exclaim', 'notes', 'zzz'][i], on: 'a' }] }, pages: () => [{ t: 'cover' }, ...all(), { t: 'end' }] }; } });
    SHOW.noise = (page, p, api) => {
        const box = api.inside('cl-story cl-noise'), v = api.pic(p.scene, [], ''), [k, l, where] = p.how, low = api.el('div', 'cl-low cl-press'); let back = 0; const loud = { ...p.scene, shot: 'close', who: p.scene.who.map((a) => ({ ...a, pose: a.pose === 'stand' ? 'sing' : a.pose })), fx: [...p.scene.fx, { name: 'notes', on: 'a' }] };
        const look = (s) => { v.scene = s; v.done = ''; api.paint(v); }, make = (q) => { const a = ears(); let ms = 700; if (a) try { ms = noise(a, p.id, k * (q < 1 ? 0.75 : q > 1 ? 1.35 : 1), l / q, where) * 1000; } catch (_) { /* no sound */ } look(loud); global.clearTimeout(back); back = global.setTimeout(() => { if (page.parentNode) look(p.scene); }, min(2600, ms + 120)); };
        const red = api.button('cl-red', 'PRESS!', `Press for the noise: ${p.title}`, () => make(1)); low.append(api.button('cb-btn', '🐢', 'Slowly', () => make(0.6)), red, api.button('cb-btn', '🐇', 'Quickly', () => make(1.7))); box.append(api.el('h3', '', `${p.no}. ${p.title}`), api.el('p', 'cl-top cl-q', p.text), v, low); page.classList.add('cb-live'); page.stop = () => global.clearTimeout(back); page.press = red;
    };

    // ---------- Dances ----------
    const MOVESTEP = { wave: 'wave with one hand', cheer: 'both arms up!', jump: 'jump!', hips: 'hands on your hips', stomp: 'stomp your feet', shrug: 'shrug your shoulders', point: 'point to the side', up: 'one arm up', bow: 'bow down', balance: 'stand on one leg', kick: 'kick!', tiptoe: 'on tiptoe', star: 'make a star', climb: 'climb a ladder', run: 'run on the spot', walk: 'march', sneak: 'sneak along', think: 'scratch your chin', hug: 'hug yourself', sit: 'sit down', dance: 'wiggle!', beg: 'show your paws', scared: 'shake with fear', carry: 'carry a cake', pull: 'pull a rope', push: 'push a wall', throw: 'throw a ball', conduct: 'conduct the band' }; delete MOVESTEP.conduct;
    const DANCEWORD = slash('Wobble/Twist/Shuffle/Hop/Boogie/Waddle/Swing/Shake/Polka/Stomp/Wiggle/Bounce/Slide/Tango/Rumba/Jig/Flip/Jive/Zigzag/Mambo'), DANCEHOW = slash('Spaghetti/Banana/Moon/Jelly/Noodle/Thunder/Pancake/Sleepy/Rubber/Popcorn/Ketchup/Lightning/Pumpkin/Pickle/Rainbow/Wellington/Snowball/Cactus/Bubble/Carrot/Midnight/Toothbrush/Hiccup/Sock');
    const DB = [['Dance Like a Penguin', '100 dances for two left feet', 'snow stage', 'penguin'], ['The Robot Disco', '100 dances with new batteries', 'factory stage', 'robot'], ['The Kitchen Dance', '100 dances while the noodles cook', 'kitchen livingroom', 'pig'], ['Monster Ball', '100 dances for midnight', 'castlehall haunted', 'monster'], ['The Jungle Beat', '100 dances from tree to tree', 'jungle beach', 'monkey']];
    shelf({ id: 'l-dance', type: 'live', icon: '💃', name: 'Dance Books', about: 'Press play, stand up and dance along!', colours: ['#c026d3', '#a7f3d0'], count: DB.length, keys: 'dance dances music move', make(i) { const [title, sub, sets, star] = DB[i], keys = Object.keys(MOVESTEP), all = () => { const r = rng(hash(`dance${i}`)), out = [], seen = new Set(), who = bag(r, i === 3 ? FOLKS.monster.filter((k) => k !== 'snowman') : i === 4 ? FOLKS.jungle.filter((k) => k !== 'snake') : CROWD.filter((k) => !/snail|crab|octopus/.test(k))), set = bag(r, words(sets)), step = bag(r, keys); while (out.length < 100) { const name = `The ${pick(r, DANCEHOW)} ${pick(r, DANCEWORD)}`; if (seen.has(name)) continue; seen.add(name); const n = out.length < 20 ? 2 : out.length < 60 ? 4 : 6, moves = []; while (moves.length < n) { const m = step(); if (!moves.includes(m)) moves.push(m); } const a = out.length % 3 ? who() : star, crew = r() < 0.4 ? [a, who(), who()] : [a]; out.push({ t: 'dance', no: out.length + 1, title: name, moves, seed: floor(r() * 1e6), speed: 100 + floor(r() * 5) * 10, set: set(), crew: [...new Set(crew)] }); } return out; }; return { title, sub, cover: { set: words(sets)[1], seed: i, air: 0.05, who: [{ id: 'a', kind: star, pose: 'dance', face: 'laugh', at: 'c' }], things: [], fx: [{ name: 'notes', on: 'a' }] }, pages: () => [{ t: 'cover' }, ...all(), { t: 'end' }] }; } });
    const danceScene = (p, k) => ({ set: p.set, seed: p.seed, who: p.crew.map((kind, i) => ({ id: 'd' + i, kind, pose: k < 0 ? 'dance' : p.moves[k], face: ['laugh', 'happy', 'grin'][i], at: p.crew.length === 1 ? 'c' : ['c', 'l', 'r'][i], dir: k >= 0 && k % 2 ? '<' : undefined })), things: [], fx: k < 0 ? [{ name: 'notes', on: 'd0' }] : [], shot: 'mid', box: [-2.5, -0.1, -0.4, 2.5, 2.7, 0.4] });
    SHOW.dance = (page, p, api) => {
        const box = api.inside('cl-dancepage'), v = api.pic(danceScene(p, -1), [], ''), list = api.el('ol', 'cl-steps'), foot = api.el('div', 'cl-foot'), chips = p.moves.map((m) => { const e = api.el('li', '', MOVESTEP[m]); list.append(e); return e; }), note = api.el('p', 'cl-note', 'Stand up. Ready?'); note.setAttribute('role', 'status'); let on = false, timer = 0, count = 0; const r0 = rng(p.seed), mel = range(8).map(() => pick(r0, [1, 3, 5, 6, 8, 5, 3, 2])), low = pick(r0, [[1, 1, 4, 5], [1, 6, 4, 5], [1, 4, 1, 5], [1, 5, 6, 4]]), voice = pick(r0, ['piano', 'xylo', 'robot', 'guitar', 'box']);
        const beat = () => { if (!on) return; const s = 60 / p.speed, a = ears(), k = floor(count / 2) % p.moves.length; if (a) try { const t = a.currentTime + 0.03; sing(a, hz(low[floor(count / 8) % 4]) / 2, t, s * 0.8, 'guitar', 0.5); if (count % 2) noise2(a, t, 0.05, 5000, 0.16); else thump(a, t); noise2(a, t + s / 2, 0.03, 8000, 0.08); sing(a, hz(mel[count % 8] + (count % 16 > 7 ? 2 : 0)), t, s * 0.5, voice, 0.26); if (count % 4 === 3) sing(a, hz(mel[(count + 3) % 8]), t + s / 2, s * 0.4, voice, 0.2); } catch (_) { /* no sound */ } if (count % 2 === 0) { chips.forEach((e, i) => e.classList.toggle('cl-now', i === k)); v.scene = danceScene(p, k); v.done = ''; api.paint(v); note.textContent = `${k + 1} of ${p.moves.length}: ${MOVESTEP[p.moves[k]]}`; if (floor(count / 2) === p.moves.length * 2) { api.setDone(); note.textContent = '🎉 You can do it! Go on!'; } } count++; timer = global.setTimeout(beat, s * 1000); };
        const stop = () => { on = false; global.clearTimeout(timer); b.textContent = '▶️ Music!'; }, b = api.button('cb-btn cl-go', '▶️ Music!', 'Start the dance', () => { if (on) { stop(); note.textContent = 'Phew!'; return; } on = true; count = 0; b.textContent = '⏸ Stop'; beat(); }); foot.append(b, note); box.append(api.el('h3', '', `${p.no}. ${p.title}`), v, list, foot); page.classList.add('cb-live'); page.stop = () => { on = false; global.clearTimeout(timer); }; page.dance = { b, get on() { return on; } };
    };
    const noise2 = (a, t, l, f, v) => { const s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); s.buffer = fuzz(a); q.type = 'highpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + l); s.connect(q); q.connect(g); g.connect(a.destination); s.start(t); s.stop(t + l + 0.02); }, thump = (a, t) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.18); };
    // ---------- Colouring books: free, or by numbers. Every page is a line drawing of a 3D scene ----------
    const DOING = { wave: 'waves', cheer: 'cheers', jump: 'jumps', dance: 'dances', sit: 'sits down', run: 'runs', stand: 'stands still', hips: 'looks proud', star: 'makes a star', hug: 'gives a hug', bow: 'bows', point: 'shows you something', giggle: 'giggles', show: 'acts in a play', balance: 'stands on one leg', kick: 'kicks', up: 'looks up', walk: 'goes for a walk', stomp: 'stomps', shrug: 'has no idea', tiptoe: 'tiptoes', flip: 'does a somersault', swim: 'swims', fly: 'flies', glide: 'glides', lie: 'lies down', read: 'reads', beg: 'begs' };
    // title, sub | paper kinds | who | poses | hats | things for the hand | things on the ground
    const PAINTS = `
Cats, Dogs and Their Humans / A furry book with 100 pictures | room street garden hills | cat dog cat dog hamster boy girl rabbit parrot | wave sit jump dance cheer hips run hug giggle | cap bow none none | ball:a_ball fish! bone:a_bone sock:a_sock | teddy ball bowl
On the Farm / Mud included | hills garden snow | cow pig sheep horse chicken rooster duck goat bull | wave cheer jump sit dance hips run walk stomp | straw none none cowboy | egg:an_egg corn:a_corn_cob apple:an_apple milk:the_milk carrot:a_carrot | pumpkin bucket sunflower
Jungle Party / All the wild animals want colours | jungle hills | lion tiger monkey elephant parrot giraffe zebra leopard gorilla sloth crocodile | dance cheer jump wave hips star stomp kick | party crown none none leaf | banana:a_banana pineapple:a_pineapple coconut:a_coconut drum:a_drum | watermelon flower
Under the Sea / Do not forget to breathe | reef sea | fish shark whale dolphin octopus crab turtle seahorse squid lobster starfish | swim wave cheer dance glide giggle | crown pirate none none party | book:a_book key:a_key gem:a_gem umbrella:an_umbrella | chest shell anchor
Dinosaurs in Every Colour / Nobody knows their real colours. So choose! | hills jungle desert snow | dino longneck triceratops dino lizard dragon | stomp wave cheer run jump dance hips sit | none none cap party viking | bone:a_bone egg:an_egg icecream:an_ice_cream flower:a_flower | bigegg volcano
Space Colours / 100 pictures from very far away | space clouds | alien robot astronaut cat dog monkey boy girl mini | wave cheer jump star dance float hips point | space space space none | flag:a_flag star:a_star cheese:cheese telescope:a_telescope wrench:a_wrench | ufo rocket battery
Robots Need Paint / Their old one is rusty | stage street room space | robot robot mini robot cuby dog cat | wave dance stomp hips balance cheer show walk | propeller phones none none hard | wrench:a_wrench battery:a_battery lightbulb:a_light_bulb gear:a_gear oil! | gear battery screw
Friendly Monsters / They only look dangerous | night castle room hills | monster yeti ghost troll zombie mummy skeleton monster devilkin | wave dance cheer hug giggle shrug sit hips | party top none none bow | donut:a_donut teddy:a_teddy pumpkin:a_pumpkin candle:a_candle toothbrush:a_toothbrush | pumpkin bone cauldron
Knights and Dragons / The dragon is bigger. The knight is louder | castle hills night | dragon boy girl horse pig dragon fox mouse | hips cheer wave jump bow show stomp dance | knight crown knight knight none | sword:a_sword shield:a_shield flag:a_flag key:a_key coin:a_coin | shield chest sword
Pirates / Colour the treasure before somebody finds it | sea hills jungle | parrot monkey cat dog crab octopus pig penguin bear | cheer hips wave dance jump show balance | pirate pirate pirate | map:a_map coin:a_coin telescope:a_telescope sword:a_sword hammer:a_hammer | chest barrel anchor
Everything Is Sweet / Please do not lick the pages | candy room | donut cupcake icecream lollipop cookie bigcake candy chocolate pancakes bear | wave dance cheer jump hips giggle star | crown party none none bow | spoon:a_spoon milk:some_milk cherry:a_cherry balloon:a_balloon | cupcake donut candy
Snow and Ice / A book for cold fingers | snow | penguin polarbear seal walrus yeti snowman deer fox rabbit moose | slide wave cheer jump dance sit run hug | beanie santa beanie none | snowball:a_snowball cocoa:some_cocoa carrot:a_carrot gift:a_gift | sled gift snowball
At the Circus / Come in, come in! | circus stage | elephant lion seal monkey bear horse man dog tiger poodle | balance star dance jump bow show cheer flip | party top party none | ball:a_ball balloon:a_balloon trumpet:a_trumpet ring:a_ring | drum ball
The Cube Friends / Six colours are not enough | stage street hills castle room | cuby mini bigcube cuby mini cuby | wave cheer jump dance star hips run show | crown cap none none headband | minicube:a_small_cube trophy:a_trophy clock:a_clock medal:a_medal | mixedcube cube trophy
What I Want to Be / 100 jobs for animals | street room garden stage | dog cat bear pig cow frog owl elephant rabbit koala mouse | hips wave show point cheer stand | chef police fire cowboy detective hard sailor nurse | hammer:a_hammer magnifier:a_magnifying_glass fryingpan:a_pan camera:a_camera brush:a_brush broom:a_broom | toolbox bucket
The Animal Band / Very colourful music | stage hills circus | frog cat pig owl monkey bear mouse crab lion | show dance cheer sing stomp hips | top phones none cool party | trumpet:a_trumpet guitar:a_guitar drum:a_drum mic:a_microphone bell:a_bell | drum radio
Small and Busy / Bees, snails and their neighbours | garden hills | bee ladybug butterfly snail caterpillar spider worm ant frog fly hedgehog | wave cheer dance fly sit walk giggle jump | flower leaf none none top | flower:a_flower honey:honey leaf:a_leaf strawberry:a_strawberry | mushroom flower strawberry
Once Upon a Time / 100 pictures from fairy tales | castle clouds night | unicorn dragon girl boy grandpa frog fox pig mouse giant witch | wave bow dance hug cheer show sit point | crown wizard witch crown none | wand:a_wand rose! magiclamp:a_magic_lamp apple:an_apple crown:a_crown | cauldron chest gift
Happy Birthday! / Every page is a party | room garden circus candy | rabbit bear cat elephant duck panda koala penguin pig hippo | cheer dance jump wave hug giggle star | party party party | cake:a_piece_of_cake balloon:a_balloon gift:a_present candle:a_candle lollipop:a_lollipop | bigcake gift balloon
Animals and Sport / Who wins the golden pencil? | street hills snow circus | kangaroo fox frog hippo penguin turtle ostrich hamster rhino zebra | run jump kick star flip balance cheer stomp | headband cap headband none | football:a_soccer_ball basketball:a_basketball medal:a_medal trophy:a_trophy bottle:a_bottle | ball trophy skateboard`.trim().split('\n').map((l) => { const [head, papers, who, poses, hats, hand, floor1] = l.split('|').map((t) => t.trim()), [title, sub] = slash(head); return { title, sub, papers: words(papers), who: words(who), poses: words(poses), hats: words(hats), hand: words(hand).filter((w) => w.includes(':')).map((w) => { const [a, b] = w.split(':'); return [a, b.replace(/_/g, ' ')]; }), floor1: words(floor1) }; });
    const PLACEWORD = { hills: 'in the hills', sea: 'by the sea', night: 'at night', room: 'at home', space: 'on a small moon', reef: 'under water', snow: 'in the snow', castle: 'at the castle', street: 'in the street', desert: 'in the desert', circus: 'at the circus', candy: 'in Candy Land', jungle: 'in the jungle', clouds: 'above the clouds', garden: 'in the garden', stage: 'on the stage' };
    const ART = () => Art().known; function paintPages(i) { // 100 different pictures
        const B = PAINTS[i], r = rng(hash(`paint${i}`)), K = ART(), who = bag(r, B.who.filter((k) => K.kind(k))), pose = bag(r, B.poses.filter((k) => K.pose(k))), hat = bag(r, B.hats.map((k) => (k !== 'none' && K.hat(k) ? k : ''))), hand = bag(r, B.hand.filter(([k]) => K.item(k))), paper = bag(r, B.papers), low = bag(r, B.floor1.filter((k) => K.item(k))), out = [], seen = new Set();
        while (out.length < 100) {
            const n = out.length, two1 = n % 3 === 2, a = who(), it = r() < 0.5 ? hand() : null, p1 = it ? pick(r, ['hold', 'show', 'hold', 'stand']) : pose(), h1 = hat(), pp = paper(), swim = pp === 'reef'; let b = null; if (two1) { b = who(); for (let q = 0; b === a && q < 9; q++) b = who(); if (b === a) b = null; } const key = [a, p1, it && it[0], h1, b, pp].join(); if (seen.has(key)) continue; seen.add(key);
            const na = call(a), title = `${Cap(an(na))}${it ? ` with ${it[1]}` : b ? ` and ${an(call(b))}` : ` ${DOING[p1] || 'waves'}`} ${PLACEWORD[pp]}`, big1 = b ? 1.42 : 1.95, L = { id: 'a', kind: a, pose: swim && !it ? 'swim' : p1, face: pick(r, ['happy', 'laugh', 'happy', 'proud']), size: big1, at: b ? '-1.35,0,0.2' : it ? '-0.2,0,0.2' : '0,0,0.2', ...(it ? { item: it[0] } : {}), ...(h1 ? { hat: h1 } : {}) }, R = b ? { id: 'b', kind: b, pose: swim ? 'swim' : pose(), face: 'happy', size: big1, at: '1.35,0,0.2' } : null, t1 = b || r() < 0.35 ? null : low();
            out.push({ t: 'paint', no: n, title, numbers: i % 2 === 1, scene: { set: 'meadow', paper: pp, seed: n + i * 100, who: R ? [L, R] : [L], things: t1 ? [{ name: t1, at: r() < 0.5 ? '-2.05,0,1' : '2.05,0,1', size: 1.05 }] : [], fx: [] } });
        } return out;
    }
    shelf({ id: 'l-paint', type: 'live', icon: '🎨', name: 'Colouring Books', about: 'Tap a colour, tap the picture. Free or by numbers!', colours: ['#db2777', '#fef08a'], count: PAINTS.length, keys: 'paint colour color colouring coloring draw numbers', make(i) { const B = PAINTS[i]; return { title: B.title, sub: `${B.sub}${i % 2 ? ' (paint by numbers)' : ''}`, count: 100, get cover() { const p = paintPages(i)[i % 7 + 2].scene; return { ...p, air: 0.02 }; }, pages: () => [{ t: 'cover' }, ...paintPages(i), { t: 'end' }] }; } });
    // the saved pictures: one letter for each part. Only the last 80 pictures
    const PAINTKEY = 'cube_books_paint', PENS = ['#e5383b', '#ff7b1c', '#ffc42e', '#fff07a', '#9be15d', '#3aa655', '#1f6f4a', '#3cc8c8', '#8fd3fe', '#2f7de1', '#27378c', '#8e4ec6', '#ff7ac8', '#ffc9de', '#a5673f', '#f5c9a0', '#9aa3af', '#30343f'], PENNAMES = slash('red/orange/yellow/light yellow/light green/green/dark green/turquoise/light blue/blue/dark blue/purple/pink/light pink/brown/skin/grey/black');
    const savedAll = () => { try { const o = JSON.parse(global.localStorage.getItem(PAINTKEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; } }, savePaint = (key, text) => { try { const o = savedAll(); delete o[key]; if (/[^.]/.test(text)) o[key] = text; const k = Object.keys(o); while (k.length > 80) delete o[k.shift()]; global.localStorage.setItem(PAINTKEY, JSON.stringify(o)); } catch (_) { /* no storage */ } };
    const hexRgb = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255), near = (a, b) => hypot3(a[0] - b[0], a[1] - b[1], a[2] - b[2]), hypot3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c), isWhite = (c) => min(...c) > 0.9;
    // by numbers: the colours of the picture, at most 12; every part gets the number of its colour, and a place for the number
    function numbersOf(L) {
        const list = [], of = L.groups.map(() => 0); L.groups.map((g, k) => [g, k]).filter(([g]) => !g.ink && !isWhite(g.c)).sort((a, b) => b[0].n - a[0].n).forEach(([g, k]) => { let j = list.findIndex((c) => near(c, g.c) < 0.17); if (j < 0) { if (list.length < 12) { list.push(g.c); j = list.length - 1; } else j = list.map((c, q) => [near(c, g.c), q]).sort((a, b) => a[0] - b[0])[0][1]; } of[k] = j + 1; });
        const { w, h: H, ids } = L, D = new Uint16Array(w * H), best = L.groups.map(() => [0, 0, 0]); for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < w; x++, o++) { const a = ids[o]; if (!x || !y || x === w - 1 || y === H - 1 || ids[o - 1] !== a || ids[o - w] !== a || ids[o + 1] !== a || ids[o + w] !== a) D[o] = 0; else D[o] = min(D[o - 1] + 3, D[o - w] + 3, D[o - w - 1] + 4, D[o - w + 1] + 4); } for (let y = H - 2, o = w * (H - 1) - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, o--) { if (!D[o]) continue; const d = min(D[o], D[o + 1] + 3, D[o + w] + 3, D[o + w + 1] + 4, D[o + w - 1] + 4); D[o] = d; const b = best[ids[o]]; if (d > b[2]) { b[0] = x; b[1] = y; b[2] = d; } } return { list, of, spots: best.map((b) => [b[0], b[1], b[2] / 3]) };
    }
    const nearestPart = (L, x, y, ok, far = 26) => { // the part under the finger, or the nearest one that can be painted
        x = floor(x); y = floor(y); const at = (a, b) => (a >= 0 && b >= 0 && a < L.w && b < L.h ? L.ids[b * L.w + a] : -1), first = at(x, y); if (first >= 0 && ok(first)) return first; for (let r = 2; r <= far; r += 2) for (let k = 0; k < 16; k++) { const a = at(round(x + cos(k * PI / 8) * r), round(y + sin(k * PI / 8) * r)); if (a >= 0 && ok(a)) return a; } return -1;
    };
    SHOW.paint = (page, p, api) => {
        const box = api.inside('cl-paintpage'), room = api.el('div', 'cl-box'), W = 640, H = 480, { c, x, at } = pad(room, W, H, 'cl-paper'), pens = api.el('div', 'cl-pens cl-play'), foot = api.el('div', 'cl-foot'), note = api.el('p', 'cl-note', ''), key = `${api.t.book.id}/${api.at}`; note.setAttribute('role', 'status'); c.setAttribute('aria-label', `Picture to colour: ${p.title}`);
        let L = null, N = null, C = [], pen = 0, img = null, todo = [], undo = [], done = false; const colours = () => (p.numbers ? N.list.map((q) => q) : PENS.map(hexRgb)), ok = (k) => !L.groups[k].ink && (!p.numbers || N.of[k] > 0), full = () => todo.filter((k) => C[k] >= 0).length, right = () => todo.filter((k) => C[k] === N.of[k] - 1).length;
        const draw = () => {
            if (!x || !L) return; const cs = colours(); if (!img) img = x.createImageData(W, H); Art().colourIn(L, L.groups.map((g, k) => (C[k] >= 0 ? cs[C[k]] : p.numbers && ok(k) && N.of[k] - 1 === pen ? [0.86, 0.9, 0.98] : null)), img.data); x.putImageData(img, 0, 0);
            if (p.numbers) { x.textAlign = 'center'; x.textBaseline = 'middle'; for (const k of todo) { if (C[k] === N.of[k] - 1) continue; const [a, b, r] = N.spots[k], f = max(13, min(26, r * 1.25)); x.font = `700 ${round(f)}px system-ui, sans-serif`; x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,0.9)'; x.strokeText(String(N.of[k]), a, b); x.fillStyle = '#334155'; x.fillText(String(N.of[k]), a, b + 1); } }
        };
        const say = () => { if (p.numbers) { const n = right(); note.textContent = n >= todo.length ? '🎉 Finished! What a picture!' : `${n} of ${todo.length} parts are right`; } else { const n = full(); note.textContent = n >= todo.length ? '🎉 Every part has a colour!' : `${n} of ${todo.length} parts have a colour`; } const all = p.numbers ? right() >= todo.length : full() >= todo.length * 0.85; if (all && !done) { done = true; note.className = 'cl-note cl-yes'; api.setDone(); page.solved = true; api.sfx('upgrade'); } else if (!all) { done = false; note.className = 'cl-note'; } bs.forEach((b, i) => { b.classList.toggle('cl-on', i === pen); if (p.numbers) b.classList.toggle('cl-was', todo.every((k) => N.of[k] - 1 !== i || C[k] === i)); }); };
        const keep = () => savePaint(key, L.groups.map((_, k) => (C[k] >= 0 ? String.fromCharCode(97 + C[k]) : '.')).join('').replace(/\.+$/, '')), bs = [];
        const fill = (k, v) => { if (k < 0 || C[k] === v) return false; undo.push([k, C[k]]); if (undo.length > 200) undo.shift(); C[k] = v; draw(); say(); keep(); return true; }, tap = (e) => { if (!L) return; const [a, b] = at(e), mine = (k) => ok(k) && p.numbers && N.of[k] - 1 === pen && C[k] !== pen; let k = -1; if (p.numbers) { k = nearestPart(L, a, b, mine, 22); if (k < 0) k = nearestPart(L, a, b, ok); if (k >= 0 && N.of[k] - 1 !== pen) { if (C[k] === N.of[k] - 1) return; note.textContent = `Here is number ${N.of[k]}!`; api.sfx('hit'); return; } } else k = nearestPart(L, a, b, ok); if (k >= 0 && fill(k, pen)) api.sfx('coin'); };
        const load = () => {
            if (L) return; L = Art().lines(p.scene, W, H); if (p.numbers) N = numbersOf(L); todo = L.groups.map((g, k) => k).filter((k) => ok(k) && !(p.numbers === false && false)); C = L.groups.map(() => -1); const old = savedAll()[key]; if (typeof old === 'string') [...old].forEach((q, k) => { const v = q.charCodeAt(0) - 97; if (k < C.length && ok(k) && v >= 0 && v < colours().length) C[k] = v; });
            colours().forEach((q, i) => { const b = api.button('cl-pen', p.numbers ? String(i + 1) : '', p.numbers ? `Colour number ${i + 1}` : `Colour: ${PENNAMES[i]}`, () => { pen = i; if (p.numbers) draw(); say(); }); b.style.setProperty('--n', `rgb(${q.map((v) => round(v * 255)).join()})`); if (p.numbers) b.classList.add(q[0] * 0.3 + q[1] * 0.6 + q[2] * 0.1 > 0.55 ? 'cl-light' : 'cl-darkpen'); pens.append(b); bs.push(b); });
            if (!p.numbers) { const b = api.button('cl-pen cl-rubber', '🧽', 'Eraser', () => { pen = -1; say(); }); pens.append(b); } draw(); say(); if (done) note.className = 'cl-note cl-yes';
        };
        c.addEventListener('pointerdown', (e) => { if (e.preventDefault) e.preventDefault(); tap(e); }); if (!p.numbers) c.addEventListener('pointermove', (e) => { if (e.buttons) tap(e); });
        foot.append(api.button('cb-btn', '↩️', 'Undo', () => { const u = undo.pop(); if (u) { C[u[0]] = u[1]; draw(); say(); keep(); } })); if (!p.numbers) foot.append(api.button('cb-btn', '✨', 'Magic: paint the rest', () => { if (!L) return; const cs = colours(); let n = 0; for (const k of todo) if (C[k] < 0 && !isWhite(L.groups[k].c)) { const v = cs.map((q, i) => [near(q, L.groups[k].c), i]).sort((a, b) => a[0] - b[0])[0][1]; undo.push([k, -1]); C[k] = v; n++; } if (n) { draw(); say(); keep(); api.sfx('coin'); } })); else foot.append(api.button('cb-btn', '🔎', 'Show me a part of this colour', () => { const k = todo.find((q) => N.of[q] - 1 === pen && C[q] !== pen); if (k === undefined) { const next = todo.find((q) => C[q] !== N.of[q] - 1); if (next !== undefined) { pen = N.of[next] - 1; draw(); say(); } return; } const [a, b, r] = N.spots[k]; draw(); if (x) { x.strokeStyle = '#ef4444'; x.lineWidth = 5; x.beginPath(); x.arc(a, b, max(18, r + 8), 0, 7); x.stroke(); } }));
        let sure = 0; const wipe = api.button('cb-btn', '🗑️', 'Make the page white again', () => { if (!sure) { sure = global.setTimeout(() => { sure = 0; wipe.textContent = '🗑️'; }, 2500); wipe.textContent = '❓'; return; } global.clearTimeout(sure); sure = 0; wipe.textContent = '🗑️'; undo = []; C = C.map(() => -1); draw(); say(); keep(); }); foot.append(wipe, note); box.append(api.el('h3', '', `${p.no + 1}. ${p.title}`), room, pens, foot); api.fit(room); page.classList.add('cb-live'); page.fits = load; page.paint = { load, get L() { return L; }, get N() { return N; }, get C() { return C; }, fill, tap, set pen(v) { pen = v; }, get pen() { return pen; }, ok };
    };
    // ---------- Eye tricks: what you see is not what is there. Every page can prove it ----------
    const TW = 640, TH = 420, LN = (x, a, b, c, d, w, col, dash) => { x.strokeStyle = col; x.lineWidth = w; x.setLineDash(dash || []); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); x.setLineDash([]); }, DS = (x, a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, max(0, r), 0, PI * 2); x.fill(); }, RG = (x, a, b, r, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(a, b, max(0, r), 0, PI * 2); x.stroke(); };
    const PL = (x, P, col, edge, w = 2) => { x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); if (col) { x.fillStyle = col; x.fill(); } if (edge) { x.strokeStyle = edge; x.lineWidth = w; x.lineJoin = 'round'; x.stroke(); } }, TX = (x, s, a, b, px, col = '#1f2937', al = 'center') => { x.font = `700 ${px}px system-ui, sans-serif`; x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, a, b); }, SEE = (x, a, f) => { x.save(); x.globalAlpha *= max(0, min(1, a)); f(); x.restore(); }, mixC = (a, b, t) => a.map((v, i) => round(v + (b[i] - v) * t)), css3 = (c, a = 1) => `rgba(${c.map(round).join()},${a})`;
    const TPAIR = [['#e4572e', '#17768a'], ['#7b2cbf', '#e09f1f'], ['#1b6ca8', '#d1495b'], ['#2d6a4f', '#e07a5f'], ['#b5179e', '#3a86c8'], ['#9c2c2c', '#33658a'], ['#386641', '#bc4749'], ['#5f0f40', '#0f7c90']], BACK = ['#fffaf0', '#f4fbff', '#fff5f7', '#f6fff5', '#fbf8ff'], sameOr = (r, base, chance = 0.3) => { const q = r(); return q > chance ? base : q > chance / 2 ? base * 1.15 : base / 1.15; }, whichIs = (a, b) => (abs(a - b) < 0.01 ? 2 : a > b ? 0 : 1), DASH = '#dc2626';
    const TRICKS = {
        arrows: { n: ['The Two Arrows', 'Long, Longer, Longest', 'Arrow Trouble'], make: (r) => { const A = 210 + floor(r() * 60), fin = pick(r, ['arrow', 'arrow', 'ball', 'box']); return { A, B: sameOr(r, A), fin, flip: r() < 0.5, c: pick(r, TPAIR) }; }, ask: (d) => ({ q: 'Which black line is longer?', o: ['The upper one', 'The lower one', 'Both the same'], a: whichIs(d.A, d.B), why: whichIs(d.A, d.B) === 2 ? 'Both lines are the same! The ends make one look longer.' : 'This time they are really different. The ends wanted to hide it!' }), draw(x, d, t) { [[d.A, 135, d.flip], [d.B, 285, !d.flip]].forEach(([L, y, out], k) => { const a = 320 - L / 2, b = 320 + L / 2, c = d.c[k]; LN(x, a, y, b, y, 7, '#111827'); SEE(x, 1 - t * 0.85, () => { for (const [p, s] of [[a, -1], [b, 1]]) { const q = out ? s : -s; if (d.fin === 'arrow') { LN(x, p, y, p + q * 42, y - 40, 7, c); LN(x, p, y, p + q * 42, y + 40, 7, c); } else if (d.fin === 'ball') RG(x, p + q * 30, y, 30, 6, c); else { x.strokeStyle = c; x.lineWidth = 6; x.strokeRect(min(p, p + q * 46), y - 26, 46, 52); } } }); if (t) for (const p of [a, b]) LN(x, p, 60, p, 60 + 300 * t, 3, k ? DASH : '#2563eb', [9, 7]); }); } },
        rings: { n: ['Planets and Moons', 'The Ring of Giants', 'Big Neighbours'], make: (r) => { const A = 34 + floor(r() * 10); return { A, B: sameOr(r, A, 0.26), c: pick(r, TPAIR), m: pick(r, ['#8d99ae', '#a3b18a', '#cdb4db', '#90a4ae']), flip: r() < 0.5 }; }, ask: (d) => ({ q: 'Which ball in the middle is bigger?', o: ['The left one', 'The right one', 'Both the same'], a: whichIs(d.A, d.B), why: whichIs(d.A, d.B) === 2 ? 'They are the same! Giant neighbours make a ball look small.' : 'Here they are really different. Did the neighbours fool you?' }), draw(x, d, t) { [[185, d.A, !d.flip], [470, d.B, d.flip]].forEach(([cx, R, big1]) => { SEE(x, 1 - t * 0.8, () => { const n = big1 ? 6 : 9, q = big1 ? 118 : 66, k = big1 ? 48 : 13; for (let i = 0; i < n; i++) DS(x, cx + sin(i / n * PI * 2) * q, 210 - cos(i / n * PI * 2) * q, k, d.m); }); DS(x, cx, 210, R, d.c[0]); }); if (t) for (const s of [-1, 1]) { LN(x, 60, 210 + s * d.A, 60 + 520 * t, 210 + s * d.A, 3, DASH, [9, 7]); } } },
        rails: { n: ['On the Rails', 'Two Logs on the Track', 'Mind the Train'], make: (r) => { const A = 84 + floor(r() * 26); return { A, B: sameOr(r, A), c: pick(r, TPAIR)[0], y: 118 + floor(r() * 24) }; }, ask: (d) => ({ q: 'Two logs lie on the rails. Which one is longer?', o: ['The far one', 'The near one', 'Both the same'], a: whichIs(d.A, d.B), why: whichIs(d.A, d.B) === 2 ? 'Same length! Your brain thinks: what is far away must be big.' : 'Really different this time. Well measured!' }), draw(x, d, t) { SEE(x, 1 - t * 0.7, () => { x.fillStyle = '#cfe8c2'; x.fillRect(0, 60, TW, 360); x.fillStyle = '#bfe3f7'; x.fillRect(0, 0, TW, 60); for (let i = 0; i < 13; i++) { const q = i / 12, y = 66 + 350 * q * q, w = 16 + 190 * q * q; x.fillStyle = '#8a5a33'; x.fillRect(320 - w * 1.18, y, w * 2.36, 3 + 13 * q); } LN(x, 304, 60, 128, 420, 9, '#5b6470'); LN(x, 336, 60, 512, 420, 9, '#5b6470'); }); for (const [L, y] of [[d.A, d.y], [d.B, 330]]) { x.fillStyle = d.c; x.fillRect(320 - L / 2, y - 10, L, 20); } if (t) for (const s of [-1, 1]) LN(x, 320 + s * d.A / 2, d.y - 24, 320 + s * d.A / 2, d.y - 24 + (330 - d.y + 60) * t, 3, DASH, [9, 7]); } },
        cafe: { n: ['The Crooked Wall', 'Who Built This?', 'The Wobbly Tiles'], make: (r) => ({ s: 40 + floor(r() * 3) * 6, c: pick(r, [['#1f2937', '#ffffff'], ['#5b2333', '#fdf0d5'], ['#0b3c5d', '#e8f1f2'], ['#274029', '#f2f5de']]), k: r() < 0.5 ? 0.25 : 0.35, w: pick(r, [0, 1]) }), ask: () => ({ q: 'Are the grey lines between the tiles straight?', o: ['No, they are crooked', 'Yes, they are straight'], a: 1, why: 'Every line is perfectly straight! Only the tiles are shifted.' }), draw(x, d, t) { const n = Math.ceil(TH / d.s) + 1; for (let j = 0; j < n; j++) { const y = j * d.s, o = [0, 1, 2, 1][(j + d.w) % 4] * d.k * d.s; SEE(x, 1 - t * 0.82, () => { for (let i = -2; i < TW / d.s + 2; i++) { x.fillStyle = d.c[(i & 1) ? 0 : 1]; x.fillRect(i * d.s + o, y, d.s + 0.5, d.s); } }); LN(x, 0, y, TW, y, 3.4, t ? css3(mixC([140, 145, 150], [220, 38, 38], t)) : '#8c9196'); } } },
        bend: { n: ['The Star Burst', 'Two Lines in the Sun', 'Too Many Rays'], make: (r) => ({ b: r() < 0.68 ? 0 : 15, g: 60 + floor(r() * 24), n: 34 + floor(r() * 3) * 6, c: pick(r, TPAIR), up: r() < 0.5 }), ask: (d) => ({ q: 'Are the two thick lines straight or bent?', o: ['Straight', 'Bent'], a: d.b ? 1 : 0, why: d.b ? 'They are really bent! The rays make bent lines look straight.' : 'Perfectly straight! The rays seem to push them apart.' }), draw(x, d, t) { x.save(); if (d.up) { x.translate(320, 210); x.rotate(PI / 2); x.translate(-320, -210); } SEE(x, 1 - t * 0.85, () => { for (let i = 0; i < d.n; i++) { const a = i / d.n * PI; LN(x, 320 - cos(a) * 420, 210 - sin(a) * 420, 320 + cos(a) * 420, 210 + sin(a) * 420, 2, d.c[1]); } }); for (const s of [-1, 1]) { x.strokeStyle = d.c[0]; x.lineWidth = 7; x.beginPath(); const y = 210 + s * d.g; x.moveTo(110, y + s * d.b * 0.5); x.quadraticCurveTo(320, y - s * d.b * 1.5, 530, y + s * d.b * 0.5); x.stroke(); if (t) LN(x, 110, y + s * 14, 110 + 420 * t, y + s * 14, 3, '#111827', [9, 7]); } x.restore(); } },
        hatch: { n: ['The Hairy Lines', 'Seven Crooked Poles', 'The Fishbone Forest'], make: (r) => ({ n: 6 + floor(r() * 2), a: pick(r, [0.6, 0.78, -0.7, PI / 2 + 0.6]), h: 0.42 + r() * 0.12, c: pick(r, TPAIR) }), ask: () => ({ q: 'Do the long lines keep the same distance everywhere?', o: ['No, they lean', 'Yes, everywhere'], a: 1, why: 'They run side by side like rails. The little hairs tilt them in your head.' }), draw(x, d, t) { x.save(); x.translate(320, 210); x.rotate(d.a); const g = 74; for (let i = 0; i < d.n; i++) { const p = (i - (d.n - 1) / 2) * g, s = i % 2 ? 1 : -1; LN(x, p, -250, p, 250, 6, d.c[0]); SEE(x, 1 - t * 0.92, () => { for (let k = -9; k <= 9; k++) { const y = k * 26; LN(x, p - sin(d.h) * 27 * s, y - cos(d.h) * 27, p + sin(d.h) * 27 * s, y + cos(d.h) * 27, 4, d.c[0]); } }); } if (t) for (const y of [-120, 0, 120]) LN(x, -(d.n - 1) / 2 * g, y, (-(d.n - 1) / 2 + (d.n - 1) * t) * g, y, 3, DASH, [9, 7]); x.restore(); } },
        grid: { n: ['The Haunted Crossings', 'Grey Ghost Dots', 'The City at Night'], make: (r) => ({ s: 62 + floor(r() * 3) * 6, g: 12 + floor(r() * 3) * 2, c: pick(r, ['#111827', '#1e1b4b', '#3b0a45', '#052e16', '#450a0a']) }), ask: () => ({ q: 'Grey dots shine at the white crossings. How many are really there?', o: ['None', 'About ten', 'More than twenty'], a: 0, why: 'None! Look straight at one crossing: it is white. The others only shine in the corner of your eye.' }), draw(x, d, t) { const p = d.s + d.g; x.fillStyle = '#ffffff'; x.fillRect(0, 0, TW, TH); for (let a = 0; a * p < TW; a++) for (let b = 0; b * p < TH; b++) { x.fillStyle = d.c; x.globalAlpha = 1 - t * 0.8; x.fillRect(a * p + d.g, b * p + d.g, d.s, d.s); } x.globalAlpha = 1; if (t) for (let a = 1; a < TW / p; a++) for (let b = 1; b < TH / p; b++) RG(x, a * p + d.g / 2, b * p + d.g / 2, d.g * 0.9, 2.5 * t, DASH); } },
        sparkle: { n: ['The Sparkling Net', 'Count the Black Dots', 'Lamps That Go Out'], make: (r) => ({ s: 50 + floor(r() * 3) * 7, c: pick(r, ['#0b0f19', '#14213d', '#2b061e', '#081c15']), m: pick(r, ['#808791', '#8a8595', '#7d8f86']) }), ask: () => ({ q: 'How many of the white dots are black?', o: ['Not a single one', 'Seven', 'They jump about, I cannot count them!'], a: 0, why: 'All dots are white! The black ones only live in your eye. So the third answer feels right, too.' }), draw(x, d, t) { x.fillStyle = css3(mixC([11, 15, 25], [255, 255, 255], t * 0.7)); x.fillRect(0, 0, TW, TH); if (!t) { x.fillStyle = d.c; x.fillRect(0, 0, TW, TH); } for (let a = d.s / 2; a < TW; a += d.s) LN(x, a, 0, a, TH, 8, d.m); for (let b = d.s / 2; b < TH; b += d.s) LN(x, 0, b, TW, b, 8, d.m); for (let a = d.s / 2; a < TW; a += d.s) for (let b = d.s / 2; b < TH; b += d.s) { DS(x, a, b, 6.4, '#ffffff'); if (t) RG(x, a, b, 9, 2 * t, DASH); } } },
        ghost: { n: ['The Shape That Is Not There', 'Hungry Discs', 'Nobody Has Drawn Me'], make: (r) => ({ n: 3 + floor(r() * 3), a: r() < 0.5 ? 0 : PI, c: pick(r, TPAIR)[0], R: 128 + floor(r() * 20) }), ask: (d) => ({ q: 'You see a white shape. Which one?', o: ['A triangle', 'A square', 'A pentagon'], a: d.n - 3, why: 'Nobody has drawn it! There are only discs with a bite. Your brain adds the edges.' }), draw(x, d, t) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, TW, TH); const P = range(d.n).map((i) => { const a = d.a + (d.n === 4 ? PI / 4 : 0) + i / d.n * PI * 2; return [320 + sin(a) * d.R, (d.n === 3 ? 235 - (d.a ? 60 : 0) : 212) - cos(a) * d.R]; }); P.forEach(([a, b], i) => { const p = P[(i + 1) % d.n], q = P[(i + d.n - 1) % d.n], a0 = Math.atan2(p[1] - b, p[0] - a), a1 = Math.atan2(q[1] - b, q[0] - a), s = t * PI * 0.9; x.fillStyle = d.c; x.beginPath(); x.moveTo(a, b); const e = Math.atan2(sin(a1 - a0), cos(a1 - a0)); if (e > 0) x.arc(a, b, 46, a0 + e + s, a0 + s + PI * 2); else x.arc(a, b, 46, a0 + s, a0 + e + s + PI * 2); x.closePath(); x.fill(); }); } },
        grey: { n: ['Dark or Light?', 'The Square in the Shade', 'Two Little Windows'], make: (r) => { const g = 118 + floor(r() * 24), same = r() < 0.72, hue = pick(r, [[1, 1, 1], [1, 0.9, 0.75], [0.8, 0.95, 1.1], [1.1, 0.85, 0.9]]); return { g, h: same ? g : g + pick(r, [-24, 24]), hue, flip: r() < 0.5, s: 84 + floor(r() * 20) }; }, ask: (d) => ({ q: 'Which small square is darker?', o: ['The left one', 'The right one', 'Both the same'], a: d.g === d.h ? 2 : d.g < d.h ? 0 : 1, why: d.g === d.h ? 'Exactly the same colour! A light wall makes a square look dark.' : 'Really different this time. You have sharp eyes!' }), draw(x, d, t) { const C = (v) => css3(d.hue.map((k) => max(0, min(255, v * k)))), g = x.createLinearGradient(0, 0, TW, 0); g.addColorStop(0, C(d.flip ? 36 : 226)); g.addColorStop(0.42, C(d.flip ? 48 : 216)); g.addColorStop(0.58, C(d.flip ? 216 : 48)); g.addColorStop(1, C(d.flip ? 226 : 36)); x.fillStyle = g; x.fillRect(0, 0, TW, TH); const s = d.s; x.fillStyle = C(d.g); x.fillRect(160 - s / 2, 210 - s / 2, s, s); x.fillStyle = C(d.h); x.fillRect(480 - s / 2, 210 - s / 2, s, s); if (t) { x.fillStyle = C(d.g); x.fillRect(160, 180, 160 * t, 60); x.fillStyle = C(d.h); x.fillRect(480 - 160 * t, 180, 160 * t, 60); } } },
        shadow: { n: ['The Chessboard in the Sun', 'A and B', 'The Long Shadow'], make: (r) => ({ L: 205 + floor(r() * 25), k: 0.58 + r() * 0.06, hue: pick(r, [[1, 1, 1], [1, 0.93, 0.82], [0.88, 0.97, 1.05]]), c: pick(r, ['#5aa469', '#d1495b', '#3a86c8', '#e09f1f', '#8e6bbf']) }), ask: () => ({ q: 'Look at the squares A and B. Which one is darker?', o: ['A is darker', 'B is darker', 'Both the same'], a: 2, why: 'A and B have exactly the same colour! Your brain takes the shadow away without asking you.' }), draw(x, d, t) { const D = d.L * d.k, ux = 58, uy = 25, vx = -58, vy = 25, ox = 320, oy = 92, P = (i, j) => [ox + i * ux + j * vx, oy + i * uy + j * vy], C = (v) => css3(d.hue.map((k) => max(0, min(255, v * k)))); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const lit = (i + j) % 2 === 0 ? d.L : D, q = j - i, s = q >= -1.5 + 0.0 && q <= 0.5 && i + j > 1 ? 1 : 0, edge = !s && (q === 1 || q === -2) && i + j > 1 ? 0.25 : s, v = lit * (1 - edge * (1 - d.k)); PL(x, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], C(v)); } const sideA = [P(0, 5), P(5, 5), P(5, 5).map((v, k) => v + (k ? 26 : 0)), P(0, 5).map((v, k) => v + (k ? 26 : 0))], sideB = [P(5, 0), P(5, 5), P(5, 5).map((v, k) => v + (k ? 26 : 0)), P(5, 0).map((v, k) => v + (k ? 26 : 0))]; PL(x, sideA, C(D * 0.75)); PL(x, sideB, C(D * 0.6)); const [cx, cy] = P(0.9, 0.9); SEE(x, 1 - t * 0.6, () => { const g = x.createLinearGradient(cx - 52, 0, cx + 52, 0); g.addColorStop(0, d.c); g.addColorStop(0.65, d.c); g.addColorStop(1, '#1f2937'); x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, 52, 21, 0, 0, PI * 2); x.fill(); x.fillRect(cx - 52, cy - 108, 104, 108); x.fillStyle = d.c; x.beginPath(); x.ellipse(cx, cy - 108, 52, 21, 0, 0, PI * 2); x.fill(); SEE(x, 0.35, () => { x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(cx, cy - 108, 52, 21, 0, 0, PI * 2); x.fill(); }); }); const a = P(4.5, 1.5), b = P(2.5, 2.5); if (t) { x.fillStyle = C(D); x.beginPath(); const w = 13; x.moveTo(a[0], a[1] - w); x.lineTo(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - w); x.lineTo(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + w); x.lineTo(a[0], a[1] + w); x.closePath(); x.fill(); } TX(x, 'A', a[0] + (t ? 22 : 0), a[1], 21, '#111827'); TX(x, 'B', b[0] - (t ? 22 : 0), b[1], 21, '#111827'); } },
        necker: { n: ['The Jumping Cube', 'Front or Back?', 'Two Cubes in One'], make: (r) => ({ c: pick(r, TPAIR), s: 150 + floor(r() * 20), dx: pick(r, [-1, 1]) * (70 + floor(r() * 20)), dy: -(56 + floor(r() * 20)) }), ask: () => ({ q: 'Which corner is nearer to you: the one with dot 1 or the one with dot 2?', o: ['Dot 1', 'Dot 2'], a: -1, why: 'Both answers are right! Look longer, and the cube jumps. It cannot decide.' }), draw(x, d, t, time) { const a = 320 - d.s / 2 - d.dx / 2, b = 210 - d.s / 2 - d.dy / 2, F = [[a, b], [a + d.s, b], [a + d.s, b + d.s], [a, b + d.s]], B = F.map(([p, q]) => [p + d.dx, q + d.dy]), ph = t ? floor(time / 1.4) % 2 : 0; if (t) { const [N, O] = ph ? [B, F] : [F, B], c = d.c[ph]; SEE(x, t, () => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; PL(x, [N[i], N[j], O[j], O[i]], '#e5e7eb', null); } PL(x, N, c, null); }); } for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; LN(x, ...F[i], ...F[j], 5, '#111827'); LN(x, ...B[i], ...B[j], 5, '#111827'); LN(x, ...F[i], ...B[i], 5, '#111827'); } const p1 = F[d.dx > 0 ? 3 : 2], p2 = B[d.dx > 0 ? 1 : 0]; DS(x, ...p1, 17, d.c[0]); TX(x, '1', p1[0], p1[1] + 1, 19, '#ffffff'); DS(x, ...p2, 17, d.c[1]); TX(x, '2', p2[0], p2[1] + 1, 19, '#ffffff'); } },
        spiral: { n: ['Down the Drain', 'The Whirl', 'The Endless Snail Shell'], make: (r) => ({ real: r() < 0.3, a: 0.28 + r() * 0.08, s: r() < 0.5 ? 1 : -1, g: pick(r, ['#8b9099', '#9a8f86', '#86958d', '#938aa0']) }), ask: (d) => ({ q: 'Is this one long spiral, or are these rings?', o: ['A spiral', 'Rings'], a: d.real ? 0 : 1, why: d.real ? 'A real spiral this time! The red finger ends further out than it began.' : 'Only rings! Follow the red finger: it comes back to where it began.' }), draw(x, d, t) { x.fillStyle = d.g; x.fillRect(0, 0, TW, TH); const put1 = (R, a, k) => { x.save(); x.translate(320 + cos(a) * R, 210 + sin(a) * R); x.rotate(a + d.a * d.s); x.strokeStyle = k % 2 ? '#ffffff' : '#111827'; x.lineWidth = 3; x.strokeRect(-7, -7, 14, 14); x.restore(); }; SEE(x, 1 - t * 0.45, () => { if (!d.real) for (let j = 0; j < 6; j++) { const R = 46 + j * 30, n = round(R * 0.29) * 2; for (let i = 0; i < n; i++) put1(R, i / n * PI * 2, i); } else { let a = 0; for (let i = 0; i < 420; i++) { const R = 40 + a / (PI * 2) * 30 * 1; if (R > 200) break; put1(R, a * d.s, i); a += 21.7 / R; } } }); if (t) { x.strokeStyle = '#ef4444'; x.lineWidth = 6; x.beginPath(); for (let i = 0; i <= 90 * t; i++) { const a = i / 90 * PI * 2, R = d.real ? 40 + (a + PI * 4) / (PI * 2) * 30 : 106; if (i) x.lineTo(320 + cos(a * d.s) * R, 210 + sin(a * d.s) * R); else x.moveTo(320 + cos(a * d.s) * R, 210 + sin(a * d.s) * R); } x.stroke(); } } },
        chaser: { n: ['The Green Racer', 'Do Not Blink', 'The Dot That Nobody Painted'], live: true, make: (r) => ({ c: pick(r, [[222, 120, 222], [120, 190, 235], [235, 190, 90]]), n: 11 + floor(r() * 3), v: 6 + floor(r() * 3) }), ask: (d) => ({ q: 'Press Start. Look ONLY at the little cross for 20 seconds. Which new dot runs around?', o: [], why: `There is no ${d.c[0] > 200 && d.c[2] > 200 ? 'green' : d.c[2] > 200 ? 'orange' : 'blue'} dot! Only holes. Your tired eye fills the hole with the opposite colour.` }), draw(x, d, t, time) { x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, TW, TH); const k = time ? floor(time * d.v) % d.n : -1; for (let i = 0; i < d.n; i++) { if (i === k) { if (t) RG(x, 320 + sin(i / d.n * PI * 2) * 145, 210 - cos(i / d.n * PI * 2) * 145, 30, 3, '#ef4444'); continue; } const a = i / d.n * PI * 2, cx = 320 + sin(a) * 145, cy = 210 - cos(a) * 145, g = x.createRadialGradient(cx, cy, 3, cx, cy, 34); g.addColorStop(0, css3(d.c, 0.95)); g.addColorStop(0.45, css3(d.c, 0.6)); g.addColorStop(1, css3(d.c, 0)); x.fillStyle = g; x.fillRect(cx - 34, cy - 34, 68, 68); } LN(x, 310, 210, 330, 210, 3, '#111827'); LN(x, 320, 200, 320, 220, 3, '#111827'); } },
        after: { n: ['The Magic White Page', 'The Colour in Your Head', '20 Seconds'], live: true, wait: 20, make: (r) => { const [s, c, w] = pick(r, [['heart', [225, 40, 60], 'red'], ['star', [245, 200, 30], 'yellow'], ['heart', [50, 160, 70], 'green'], ['cube', [225, 40, 60], 'red'], ['drop', [40, 110, 225], 'blue'], ['star', [235, 120, 30], 'orange'], ['cube', [40, 110, 225], 'blue'], ['drop', [50, 160, 70], 'green']]); return { s, c, w }; }, ask: (d) => ({ q: `Press Start and look at the black dot for 20 seconds. Then the page goes white: blink! Which colour has the ${d.s === 'drop' ? 'drop' : d.s} now?`, o: [Cap(d.w), 'It stays the same', 'Black'], a: 0, why: `Your eyes got tired of one colour and see the opposite: ${d.w}. The page is still white!` }), draw(x, d, t, time, on) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, TW, TH); if (on !== 'white') { const c = css3(d.c.map((v) => 255 - v)); if (d.s === 'heart') { x.fillStyle = c; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * PI * 2, px = 320 + 9.2 * 16 * sin(a) ** 3, py = 200 - 9.2 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.fill(); } if (d.s === 'star') PL(x, range(10).map((i) => { const a = i / 10 * PI * 2, q = i % 2 ? 70 : 165; return [320 + sin(a) * q, 218 - cos(a) * q]; }), c); if (d.s === 'drop') { x.fillStyle = c; x.beginPath(); x.moveTo(320, 40); x.bezierCurveTo(360, 140, 440, 190, 440, 262); x.arc(320, 262, 120, 0, PI); x.bezierCurveTo(200, 190, 280, 140, 320, 40); x.fill(); } if (d.s === 'cube') for (let i = 0; i < 9; i++) { x.fillStyle = c; x.fillRect(185 + (i % 3) * 94, 75 + floor(i / 3) * 94, 84, 84); } } DS(x, 320, 210, 6, '#000000'); } },
        hat: { n: ['The Magician’s Hat', 'As Tall as Wide?', 'A Hat for a Giraffe'], make: (r) => { const A = 230 + floor(r() * 40); return { A, B: sameOr(r, A, 0.3), c: pick(r, TPAIR) }; }, ask: (d) => ({ q: 'Is this hat taller or wider (at the brim)?', o: ['Taller', 'Wider', 'Both the same'], a: whichIs(d.A, d.B), why: whichIs(d.A, d.B) === 2 ? 'As tall as it is wide! Upright things always look longer.' : 'Really different. The red ruler never lies!' }), draw(x, d, t) { const y = 385, w = d.B, H = d.A, c = d.c[1]; x.fillStyle = c; x.beginPath(); x.ellipse(320, y - 16, w / 2, 16, 0, 0, PI * 2); x.fill(); PL(x, [[320 - w * 0.29, y - 18], [320 - w * 0.33, y - H + 12], [320 + w * 0.33, y - H + 12], [320 + w * 0.29, y - 18]], c); x.fillStyle = css3([255, 255, 255], 0.16); x.beginPath(); x.ellipse(320, y - H + 12, w * 0.33, 12, 0, 0, PI * 2); x.fill(); x.fillStyle = d.c[0]; PL(x, [[320 - w * 0.294, y - 26], [320 - w * 0.302, y - 60], [320 + w * 0.302, y - 60], [320 + w * 0.294, y - 26]], d.c[0]); if (t) { const a = -t * PI / 2, px = 320 - w / 2, q = [px + (t > 0.5 ? 0 : 0), y + 14]; LN(x, q[0], q[1] - 14 * t, q[0] + cos(a) * w, q[1] - 14 * t + sin(a) * w, 8, DASH); LN(x, 320 - w / 2 - 30, y - H, 320 + w / 2, y - H, 2, '#111827', [7, 6]); LN(x, 320 - w / 2 - 30, y, 320 + w / 2, y, 2, '#111827', [7, 6]); } } },
        wheels: { n: ['The Restless Wheels', 'Who Turned This On?', 'The Clockwork'], make: (r) => ({ n: 18 + floor(r() * 3) * 2, c: pick(r, [['#f7d423', '#3a5fcd'], ['#a8dd5a', '#7d3fc4'], ['#ffb84d', '#2f8f6b'], ['#ff9fb2', '#2b59c3']]), k: r() < 0.5 ? 1 : -1 }), ask: () => ({ q: 'Look around on this page. Do the wheels really turn?', o: ['Yes, they turn!', 'No, it is only a picture'], a: 1, why: 'It is a still picture! Look straight at one middle: that wheel stops at once.' }), draw(x, d, t) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, TW, TH); const at = [[112, 108], [320, 108], [528, 108], [112, 316], [320, 316], [528, 316]]; at.forEach(([a, b], w) => { SEE(x, t && w !== 4 ? 1 - t * 0.88 : 1, () => { for (let k = 0; k < 4; k++) { const R1 = 102 * 0.72 ** k, R0 = 102 * 0.72 ** (k + 1), s = (w % 2 ? 1 : -1) * d.k * (k % 2 ? -1 : 1); for (let i = 0; i < d.n; i++) { let q = i / d.n * PI * 2 + k * 0.1; for (const [c, f] of [['#0b0b0b', 0.17], [d.c[1], 0.33], ['#ffffff', 0.17], [d.c[0], 0.33]]) { const e = q + f / d.n * PI * 2; x.fillStyle = c; x.beginPath(); x.arc(a, b, R1, q * s, e * s, s < 0); x.arc(a, b, R0, e * s, q * s, s > 0); x.closePath(); x.fill(); q = e; } } } DS(x, a, b, 102 * 0.72 ** 4, '#111827'); DS(x, a, b, 5, '#ffffff'); }); }); if (t) RG(x, 320, 316, 34, 5 * t, DASH); } },
        tribar: { n: ['The Crazy Triangle', 'Three Beams', 'The Carpenter Cries'], make: (r) => ({ real: r() < 0.38, n: 2.2 + r() * 1.4, c: pick(r, [['#f6b93b', '#e55039', '#3c6382'], ['#78e08f', '#38ada9', '#0a3d62'], ['#f8a5c2', '#c44569', '#574b90'], ['#ffe29a', '#d9a441', '#8a5a33']]), a: pick(r, [0, 0, PI]) }), ask: (d) => ({ q: 'Could somebody build this triangle from three beams?', o: ['Yes, easily', 'No, never'], a: d.real ? 0 : 1, why: d.real ? 'Yes! This one is a normal frame. Not every page wants to fool you.' : 'Impossible! Cover any corner with your hand, and it looks fine. All three together cannot be.' }), draw(x, d, t) { const n = d.n, H = (n + 5) * 0.866, s = 330 / H, k = (u, v) => [u + v / 2, -v * 0.866], cen = k(n / 3, n / 3), pt1 = ([s1, , s3]) => { const [a, b] = k(s3, s1), p = (a - cen[0]) * s, q = (b - cen[1]) * s, C = cos(d.a), S = sin(d.a); return [320 + p * C - q * S, 222 + (d.a ? -24 : 0) + p * S + q * C]; }, A = [[0, n, 0], [0, -1, n + 1], [n + 3, -1, -2], [n + 3, -2, -1], [-1, -2, n + 3], [-1, n + 1, 0]], rot = (q, i) => (i ? rot([q[2], q[0], q[1]], i - 1) : q); if (!d.real) for (let i = 0; i < 3; i++) PL(x, A.map((q) => pt1(rot(q, i))), d.c[i], '#1f2937', 3); else { const O = (e) => [[-e, n + 2 * e, -e], [-e, -e, n + 2 * e], [n + 2 * e, -e, -e]], I1 = O(0), O1 = O(1.6); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; PL(x, [I1[i], I1[j], O1[j], O1[i]].map(pt1), d.c[i], '#1f2937', 3); } } if (t && !d.real) { const q = pt1([n + 1.2, -0.9, -0.3]); RG(x, q[0], q[1], 26 + 34 * t, 6, DASH); } } },
        crate: { n: ['The Impossible Box', 'A Crate for Ghosts', 'Who Nailed This?'], make: (r) => ({ real: r() < 0.38, c: pick(r, [['#e0a458', '#8a5a33'], ['#8ecae6', '#1d5c7a'], ['#b7e4a0', '#3f7d3a'], ['#f4a7b9', '#9a3b55']]), dx: pick(r, [-1, 1]) * (92 + floor(r() * 20)), dy: -(74 + floor(r() * 14)), s: 178 + floor(r() * 18) }), ask: (d) => ({ q: 'Could somebody build this box?', o: ['Yes, it is a normal box', 'No, something is wrong'], a: d.real ? 0 : 1, why: d.real ? 'A normal box! Well checked.' : 'Look at the red ring: a beam from the back runs in front of a beam from the front!' }), draw(x, d, t) { const w = 22, a = 320 - d.s / 2 - d.dx / 2, b = 210 - d.s / 2 - d.dy / 2, F = [[a, b], [a + d.s, b], [a + d.s, b + d.s], [a, b + d.s]], B = F.map(([p, q]) => [p + d.dx, q + d.dy]), beam = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / L * w / 2, ny = (q[0] - p[0]) / L * w / 2, ex = (q[0] - p[0]) / L * w / 2, ey = (q[1] - p[1]) / L * w / 2; PL(x, [[p[0] + nx - ex, p[1] + ny - ey], [q[0] + nx + ex, q[1] + ny + ey], [q[0] - nx + ex, q[1] - ny + ey], [p[0] - nx - ex, p[1] - ny - ey]], d.c[0], d.c[1], 3); }; for (let i = 0; i < 4; i++) beam(B[i], B[(i + 1) % 4]); for (let i = 0; i < 4; i++) beam(F[i], B[i]); for (let i = 0; i < 4; i++) beam(F[i], F[(i + 1) % 4]); const v = d.dx > 0 ? 3 : 2, u = d.dx > 0 ? 0 : 1; if (!d.real) { beam(B[u], [B[u][0], B[v][1] - w * 0.9]); beam(B[(u + 1) % 4 === 1 ? 0 : 0], B[1]); } const p = [B[u][0], F[0][1]]; if (t && !d.real) RG(x, p[0], p[1], 20 + 26 * t, 6, DASH); } },
        faces: { n: ['The Talking Vase', 'Who Looks at Whom?', 'Two Pictures in One'], make: (r) => ({ c: pick(r, [['#1f2937', '#ffffff'], ['#5b2a86', '#fde68a'], ['#7f1d1d', '#fff1e6'], ['#134e4a', '#ecfccb'], ['#1e3a8a', '#ffe4e6']]), k: 0.9 + r() * 0.2 }), ask: () => ({ q: 'What do you see first?', o: ['A vase', 'Two faces'], a: -1, why: 'Both are there! But you can never see both at the same moment.' }), draw(x, d, t) { x.fillStyle = d.c[0]; x.fillRect(0, 0, TW, TH); const P = [[0.02, 150], [0.07, 146], [0.11, 118], [0.2, 100], [0.3, 101], [0.36, 112], [0.4, 106], [0.47, 72], [0.515, 58], [0.54, 72], [0.55, 88], [0.58, 74], [0.605, 76], [0.625, 86], [0.645, 77], [0.67, 78], [0.7, 96], [0.74, 82], [0.785, 78], [0.83, 104], [0.88, 122], [0.94, 134], [0.98, 158]], pts = (s) => P.map(([y, q]) => [320 + s * q * d.k, y * TH]); const go = (L) => { for (let i = 1; i < L.length - 1; i++) x.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2); x.lineTo(...L[L.length - 1]); }, A = pts(-1), B = pts(1).reverse(); x.fillStyle = d.c[1]; x.beginPath(); x.moveTo(...A[0]); go(A); x.lineTo(...B[0]); go(B); x.closePath(); x.fill(); if (t) SEE(x, t, () => { for (const s of [-1, 1]) { const ex = 320 + s * 150 * d.k; x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(ex, 160, 17, 11, 0, 0, PI * 2); x.fill(); DS(x, ex - s * 6, 160, 7, '#111827'); LN(x, ex - s * 24, 138, ex + s * 18, 134, 5, d.c[1]); } for (const [q, c] of [[-52, '#ef4444'], [0, '#f59e0b'], [52, '#ec4899']]) { LN(x, 320 + q * 0.7, 60, 320 + q, 26, 4, '#16a34a'); for (let i = 0; i < 6; i++) DS(x, 320 + q + sin(i) * 9, 24 + cos(i) * 9, 6.5, c); DS(x, 320 + q, 24, 5, '#fff7c2'); } }); } },
        breath: { n: ['The Breathing Square', 'Bigger, Smaller, Bigger', 'A Window with a Heartbeat'], live: true, make: (r) => ({ c: pick(r, TPAIR), s: 128 + floor(r() * 14), v: 0.9 + r() * 0.3 }), ask: () => ({ q: 'Press Start. Does the square grow and shrink?', o: ['Yes, it breathes', 'No, it only turns around'], a: 1, why: 'It only turns! The four covers hide its corners, so it seems to breathe.' }), draw(x, d, t, time) { const a = time * d.v, R = d.s * 1.18; PL(x, range(4).map((i) => [320 + cos(a + i * PI / 2) * R, 210 + sin(a + i * PI / 2) * R]), d.c[0]); SEE(x, 1 - t * 0.85, () => { for (const [p, q] of SQUARE4) { x.fillStyle = d.c[1]; x.fillRect(320 + p * d.s * 0.5 + (p < 0 ? -190 : 0) + p * 12, 210 + q * d.s * 0.5 + (q < 0 ? -150 : 0) + q * 12, 190, 150); } }); } },
        feet: { n: ['The Walking Bricks', 'Left, Right, Left, Right', 'Tiptoe Race'], live: true, make: (r) => ({ w: 22 + floor(r() * 3) * 2, c: pick(r, [['#ffe94a', '#16207a'], ['#fff3a0', '#3b0764'], ['#d9f99d', '#14342b']]), v: 34 + floor(r() * 12) }), ask: () => ({ q: 'Press Start. Do both bricks move at the same speed?', o: ['No, they walk like two feet', 'Yes, always together'], a: 1, why: 'Always together! On the stripes, a light brick is hard to see on white and a dark one on black.' }), draw(x, d, t, time) { x.fillStyle = '#bdbdbd'; x.fillRect(0, 0, TW, TH); SEE(x, 1 - t, () => { for (let i = 0; i * d.w < TW; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#000000'; x.fillRect(i * d.w, 0, d.w, TH); } }); const L = d.w * 4, span = TW - L - 40, q = (time * d.v) % (span * 2), p = 20 + (q < span ? q : span * 2 - q); d.c.forEach((c, i) => { x.fillStyle = c; x.fillRect(p, 120 + i * 130, L, 44); }); } },
        pogg: { n: ['Behind the Wall', 'Where Does It Come Out?', 'The Hidden Path'], make: (r) => ({ m: 0.52 + r() * 0.26, w: 96 + floor(r() * 30), k: floor(r() * 3), g: 32 + floor(r() * 8), c: pick(r, ['#6b7f99', '#8a7a66', '#5f8a72', '#8a6a8f']), up: r() < 0.5 ? 1 : -1 }), ask: (d) => ({ q: 'The black line goes behind the wall. Where does it come out?', o: ['Line A', 'Line B', 'Line C'], a: d.k, why: `Line ${'ABC'[d.k]}! With a glass wall you can see it.` }), draw(x, d, t) { const Y = (a) => 210 - (a - 320) * d.m * d.up; LN(x, 60, Y(60), 320 - d.w / 2, Y(320 - d.w / 2), 6, '#111827'); range(3).forEach((i) => { const o = (i - d.k) * d.g, e = 520; LN(x, 320 + d.w / 2, Y(320 + d.w / 2) + o, e, Y(e) + o, 6, ['#dc2626', '#2563eb', '#16a34a'][i]); TX(x, 'ABC'[i], e + 22, Y(e) + o, 24, ['#dc2626', '#2563eb', '#16a34a'][i]); }); SEE(x, 1 - t * 0.75, () => { x.fillStyle = d.c; x.fillRect(320 - d.w / 2, 0, d.w, TH); }); if (t) LN(x, 320 - d.w / 2, Y(320 - d.w / 2), 320 - d.w / 2 + d.w * t, Y(320 - d.w / 2 + d.w * t), 5, '#111827', [9, 7]); } },
        jastrow: { n: ['Two Bananas', 'The Longer Sausage', 'Rails for a Toy Train'], make: (r) => { const A = 0.5 + r() * 0.05, q = r(); return { A, B: q < 0.7 ? A : q < 0.85 ? A * 1.13 : A / 1.13, c: pick(r, TPAIR) }; }, ask: (d) => ({ q: 'Which piece is longer?', o: ['The upper one', 'The lower one', 'Both the same'], a: whichIs(d.A, d.B), why: whichIs(d.A, d.B) === 2 ? 'Exactly the same! Put one on the other, and they fit.' : 'Really different this time. Good eye!' }), draw(x, d, t) { const arc1 = (cy, a, c, al) => { SEE(x, al, () => { x.fillStyle = c; x.beginPath(); x.arc(300, cy, 400, -PI / 2 - a, -PI / 2 + a); x.arc(300, cy, 305, -PI / 2 + a, -PI / 2 - a, true); x.closePath(); x.fill(); x.strokeStyle = '#1f2937'; x.lineWidth = 3; x.stroke(); }); }; arc1(462, d.A, d.c[0], 1); arc1(462 + 150 * (1 - t), d.B, d.c[1], t ? 1 - 0.4 * t : 1); } },
        tunnel: { n: ['The Growing Family', 'Giants in the Corridor', 'The Long Hallway'], make: (r) => { const s = 104, k = r() < 0.7 ? -1 : floor(r() * 3); return { s, k, who: pick(r, ['robot', 'cat', 'penguin', 'alien', 'ghost', 'pig', 'snowman', 'frog', 'monster', 'owl']), c: pick(r, [['#d9c7a8', '#b79f78'], ['#bcd0e0', '#8ba7bf'], ['#cfd9bd', '#a2b386'], ['#e0c1cb', '#bd93a2']]) }; }, ask: (d) => ({ q: `Three ${many(d.who)} stand in a corridor. Which one is the biggest on the paper?`, o: ['The front one', 'The middle one', 'The back one', 'All the same'], a: d.k < 0 ? 3 : d.k, why: d.k < 0 ? 'All the same! Your brain thinks: far away and still so big? A giant!' : 'This one is really bigger. The frames show it.' }), draw(x, d, t) { x.fillStyle = d.c[0]; x.fillRect(0, 0, TW, TH); const V = [452, 128], C = [[0, 0], [TW, 0], [TW, TH], [0, TH]], q = (p, k) => [p[0] + (V[0] - p[0]) * k, p[1] + (V[1] - p[1]) * k]; SEE(x, 1 - t * 0.55, () => { PL(x, [C[2], C[3], q(C[3], 0.86), q(C[2], 0.86)], d.c[1]); PL(x, [C[0], C[3], q(C[3], 0.86), q(C[0], 0.86)], css3([255, 255, 255], 0.22)); for (const k of [0.16, 0.36, 0.52, 0.65, 0.75, 0.82]) PL(x, C.map((p) => q(p, k)), null, css3([60, 50, 40], 0.5), 2.5); for (const p of [...C, [160, TH], [320, TH], [480, TH], [0, 140], [0, 280]]) LN(x, ...p, ...q(p, 0.86), 2.5, css3([60, 50, 40], 0.5)); PL(x, C.map((p) => q(p, 0.86)), '#3f3a36'); }); [[92, 338], [250, 256], [372, 192]].forEach(([a, b], i) => { const s = d.s * (i === d.k ? 1.18 : 1); x.drawImage(Art().sticker(d.who, 160), a - s / 2, b - s / 2, s, s); if (t) SEE(x, t, () => { x.strokeStyle = DASH; x.lineWidth = 4; x.strokeRect(a - d.s / 2, b - d.s / 2, d.s, d.s); }); }); } },
        white: { n: ['Behind Bars', 'Zebra Greys', 'The Striped Sweater'], make: (r) => ({ h: 24 + floor(r() * 2) * 4, g: 120 + floor(r() * 16), flip: r() < 0.5, up: r() < 0.5 }), ask: () => ({ q: 'There are grey pieces on the left and on the right. Which are darker?', o: ['The left ones', 'The right ones', 'Both the same'], a: 2, why: 'The same grey! Only the stripes around them are different.' }), draw(x, d, t) { x.save(); if (d.up) { x.translate(320, 210); x.rotate(PI / 2); x.scale(1, 1.5); x.translate(-320, -210); } const n = 13; for (let i = -4; i < n + 4; i++) { const y = 210 + (i - n / 2) * d.h, dark = (i & 1) === 0; x.fillStyle = css3(mixC(dark ? [12, 12, 12] : [255, 255, 255], [225, 222, 215], t * 0.9)); x.fillRect(-60, y, TW + 120, d.h + 0.5); if (i > 1 && i < n - 2) { x.fillStyle = css3([d.g, d.g, d.g]); if (dark !== d.flip) x.fillRect(170, y, 105, d.h + 0.5); else x.fillRect(365, y, 105, d.h + 0.5); } } if (t) { x.fillStyle = css3([d.g, d.g, d.g]); x.fillRect(222, 198, 196 * t, 24); } x.restore(); } },
        pillow: { n: ['The Puffy Chessboard', 'A Cushion of Squares', 'Who Is Under There?'], make: (r) => ({ c: pick(r, [['#1f2937', '#ffffff'], ['#7c2d12', '#ffedd5'], ['#1e3a8a', '#e0f2fe'], ['#14532d', '#ecfccb']]), s: 42 }), ask: () => ({ q: 'Is this board flat, or does it bulge?', o: ['It bulges like a pillow', 'It is flat, with straight lines'], a: 1, why: 'All lines are straight! The tiny squares bend them in your head.' }), draw(x, d, t) { const s = d.s, nx = 15, ny = 9, ox = 320 - nx * s / 2, oy = 210 - ny * s / 2, mx = (nx - 1) / 2, my = (ny - 1) / 2, k = s * 0.24, g = s * 0.06; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const dark = (i + j) % 2, X = ox + i * s, Y = oy + j * s, dx = i - mx, dy = j - my; x.fillStyle = d.c[dark ? 0 : 1]; x.fillRect(X, Y, s + 0.5, s + 0.5); if (Math.hypot(dx, dy * 1.3) > 5.4 || (!dx && !dy)) continue; SEE(x, 1 - t, () => { x.fillStyle = d.c[dark ? 1 : 0]; const C = { tl: [X + g, Y + g], tr: [X + s - g - k, Y + g], bl: [X + g, Y + s - g - k], br: [X + s - g - k, Y + s - g - k] }, pick2 = dx === 0 ? (dy < 0 ? ['bl', 'br'] : ['tl', 'tr']) : dy === 0 ? (dx < 0 ? ['tr', 'br'] : ['tl', 'bl']) : dx * dy > 0 ? ['tr', 'bl'] : ['tl', 'br']; for (const q of pick2) x.fillRect(C[q][0], C[q][1], k, k); }); } if (t) { for (const j of [2, 7]) LN(x, ox, oy + j * s, ox + nx * s * t, oy + j * s, 4, DASH); } } },
        tower: { n: ['The Leaning Twins', 'Hold the Tower!', 'Who Leans More?'], make: (r) => ({ a: 0.09 + r() * 0.05, s: r() < 0.5 ? 1 : -1, c: pick(r, [['#e9d8b4', '#b79b6b'], ['#d6dbe3', '#8e9bb0'], ['#f0c9b8', '#b57d66'], ['#cfe0c8', '#86a67b']]) }), ask: () => ({ q: 'Two towers. Which one leans more?', o: ['The left one', 'The right one', 'Both the same'], a: 2, why: 'It is the same picture, two times! Real towers would come together at the top. These do not.' }), draw(x, d, t) { x.fillStyle = '#cfeafb'; x.fillRect(0, 0, TW, TH); const one1 = (ox, al) => SEE(x, al, () => { x.save(); x.translate(ox, 410); x.transform(1, 0, d.s * d.a * 1.6, 1, 0, 0); const W = (k) => 92 - 50 * k, Y = (k) => -385 * k; PL(x, [[-W(0), 0], [W(0), 0], [W(1), Y(1)], [-W(1), Y(1)]], d.c[0], d.c[1], 3); for (let i = 0; i < 9; i++) { const k = 1 - (1 - i / 9) ** 0.86, k2 = 1 - (1 - (i + 1) / 9) ** 0.86; LN(x, -W(k), Y(k), W(k), Y(k), 5, d.c[1]); for (let j = 0; j < 5; j++) { const p = (j - 2) / 2.7 * W(k), w = W(k) * 0.12; x.fillStyle = css3([60, 50, 45], 0.75); x.beginPath(); x.arc(p, Y(k + (k2 - k) * 0.6), w, PI, 0); x.lineTo(p + w, Y(k + (k2 - k) * 0.12)); x.lineTo(p - w, Y(k + (k2 - k) * 0.12)); x.closePath(); x.fill(); } } PL(x, [[-W(1) - 6, Y(1)], [W(1) + 6, Y(1)], [W(1) + 6, Y(1) - 14], [-W(1) - 6, Y(1) - 14]], d.c[1]); x.restore(); }); x.save(); x.beginPath(); x.rect(0, 0, 316 + 324 * t, TH); x.clip(); one1(170, 1); x.restore(); x.save(); x.beginPath(); x.rect(324 * (1 - t), 0, TW, TH); x.clip(); one1(490 - 320 * t, t ? 1 - 0.45 * t : 1); x.restore(); if (!t) { x.fillStyle = '#ffffff'; x.fillRect(316, 0, 8, TH); } } },
        table: { n: ['Two Tables', 'The Carpenter’s Trick', 'Room for Six?'], make: (r) => ({ c: pick(r, TPAIR), L: 205 + floor(r() * 12), S: 104 + floor(r() * 8), a: -1.08 - r() * 0.06 }), ask: () => ({ q: 'Which table top is longer?', o: ['The left one', 'The right one', 'Both the same'], a: 2, why: 'The two table tops are exactly the same shape! The red one turns and fits.' }), draw(x, d, t) { const rot = 1.24, a = d.a, b = a + 1.2, V = (o, q) => { const c = cos(q), s = sin(q); return (k) => [o[0] + (d.L * cos(a) * k[0] + d.S * cos(b) * k[1]) * c - (d.L * sin(a) * k[0] + d.S * sin(b) * k[1]) * s, o[1] + (d.L * cos(a) * k[0] + d.S * cos(b) * k[1]) * s + (d.L * sin(a) * k[0] + d.S * sin(b) * k[1]) * c]; }, U = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], top = (o, q) => U.map(V(o, q)), draw1 = (o, q, c) => { const P = top(o, q), low = [...P].sort((p, z) => z[1] - p[1]).slice(0, 3), edge = [...P].sort((p, z) => p[0] - z[0]); void edge; for (const [p, z] of low) { x.fillStyle = '#7c5a3a'; x.fillRect(p - 6 + (p < o[0] ? 6 : -6), z, 12, 92); } PL(x, P.map(([p, z]) => [p, z + 12]), '#5b4029'); PL(x, P, c, '#3b2a1a', 3); }; const A = [178, 170], B = [462, 178]; draw1(A, 0, d.c[0]); draw1(B, rot, d.c[1]); if (t) SEE(x, 0.75, () => PL(x, top([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t], rot * t), '#ef4444', '#7f1d1d', 3)); } },
        confetti: { n: ['The Coloured Balls', 'Candy Behind Stripes', 'The Paint Shop'], make: (r) => ({ n: 4 + floor(r() * 3), ball: pick(r, [[232, 200, 158], [200, 190, 175], [215, 205, 150]]), s: pick(r, [[[228, 40, 60], [40, 170, 80], [60, 80, 220]], [[240, 60, 160], [70, 180, 60], [90, 60, 200]]]), k: floor(r() * 3) }), ask: () => ({ q: 'How many different colours do the balls have?', o: ['Three', 'Two', 'One: all are the same'], a: 2, why: 'All balls have the same colour! Only the stripes in front of them are different.' }), draw(x, d, t) { const h = 7, n = Math.ceil(TH / h), cols = d.n > 4 ? 3 : 2, at = range(d.n).map((i) => (cols === 2 ? [205 + (i % 2) * 230, 115 + floor(i / 2) * 190] : [130 + (i % 3) * 190 + (d.n === 5 && i > 2 ? 95 : 0), 115 + floor(i / 3) * 190])); for (let i = 0; i < n; i++) { x.fillStyle = css3(d.s[i % 3]); x.fillRect(0, i * h, TW, h + 0.3); } at.forEach(([a, b], q) => { const k = (q + d.k) % 3, R = 74; for (let i = floor((b - R) / h); i <= (b + R) / h; i++) { const y = i * h, inside1 = (yy) => Math.sqrt(max(0, R * R - (yy - b) ** 2)), w = min(inside1(y), inside1(y + h)); if (w < 1) continue; const front = ((i % 3) + 3) % 3 === k; if (front) { SEE(x, t, () => { x.fillStyle = css3(d.ball); x.fillRect(a - w, y, w * 2, h + 0.3); }); continue; } x.fillStyle = css3(d.ball); x.fillRect(a - w, y, w * 2, h + 0.3); } }); } },
        stroop: { n: ['Say the Colour!', 'The Tongue Knot', 'Do Not Read!'], timer: true, make: (r) => { const C = [['RED', '#dc2626'], ['BLUE', '#2563eb'], ['GREEN', '#16a34a'], ['YELLOW', '#e0a800'], ['PINK', '#ec4899'], ['BROWN', '#7c4a21']], L = []; for (let i = 0; i < 12; i++) { let a, b, g = 0; do { a = pick(r, C); b = pick(r, C); } while ((a === b || (L[i - 1] && L[i - 1][1] === b[1])) && g++ < 40); L.push([a[0], b[1], a[1]]); } return { L }; }, ask: () => ({ q: 'Say the COLOUR of every word aloud, as fast as you can. Do not read the word!', o: [], why: 'Now the easy one: word and colour fit. Much faster, right? Your brain reads faster than it sees colours.' }), draw(x, d, t) { x.fillStyle = '#ffffff'; x.fillRect(0, 0, TW, TH); d.L.forEach(([w, c, own], i) => TX(x, w, 116 + (i % 3) * 204, 62 + floor(i / 3) * 98, 40, t > 0.5 ? own : c)); } },
        blind: { n: ['The Vanishing Ghost', 'The Hole in Your Eye', 'Now You See Me'], make: (r) => ({ who: pick(r, ['ghost', 'mouse', 'bee', 'star', 'cookie', 'rocket', 'crown', 'frog', 'apple', 'duck']), c: pick(r, BACK) }), ask: (d) => ({ q: `Close your LEFT eye. Look at the cross with your right eye. Now come slowly nearer to the page. What happens to the ${call(d.who)}?`, o: [], why: 'Suddenly it is gone! Every eye has a blind spot, where the nerve to the brain begins. The brain paints the hole with the background.' }), draw(x, d, t) { x.fillStyle = d.c; x.fillRect(0, 0, TW, TH); LN(x, 84, 210, 128, 210, 8, '#111827'); LN(x, 106, 188, 106, 232, 8, '#111827'); x.drawImage(Art().sticker(d.who, 160), 480, 162, 96, 96); if (t) RG(x, 528, 210, 40 + 34 * t, 5, DASH); } },
        twice: { n: ['Read This Aloud', 'The Eagle Eye Test', 'Something Is Wrong'], make: (r) => { const s = pick(r, TWICE); return { l: s.split('/').map((q) => q.trim()), c: pick(r, TPAIR) }; }, ask: () => ({ q: 'Read the sign aloud, quickly. Do you see the mistake?', o: ['Yes, I have found it', 'No, it is all right'], a: 0, why: 'One word is there two times! The brain skips what it does not expect.' }), draw(x, d, t) { PL(x, [[320, 18], [606, 400], [34, 400]], '#ffffff', d.c[0], 10); const n = d.l.length; let old = '', oy = 0, ox = 0; d.l.forEach((l, i) => { const y = 150 + i * (n > 4 ? 52 : 62), px = 34; x.font = `700 ${px}px system-ui, sans-serif`; const W = x.measureText(l).width, w = l.split(' '), first = w[0], last = w[w.length - 1]; if (t && old && old.toLowerCase() === first.toLowerCase()) { SEE(x, t * 0.55, () => { x.fillStyle = '#facc15'; const a = x.measureText(first).width, b = x.measureText(old).width; x.fillRect(320 - W / 2 - 5, y - 22, a + 10, 44); x.fillRect(ox - b - 5, oy - 22, b + 10, 44); }); } TX(x, l, 320, y, px); old = last; oy = y; ox = 320 + W / 2; }); } }
    }, SQUARE4 = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    // the line break hides the double word
    const TWICE = ['A bird/in the/the hand', 'Once/in a/a lifetime', 'My dog/ate the/the homework', 'Do not/feed the/the monkeys', 'The cat/sat on/on the/red mat', 'Beware/of the/the sleeping/dragon', 'I love/you to/to the moon/and back', 'Paris/in the/the spring', 'Please/close the/the door', 'Where/is the/the last/piece of cake', 'Nobody/reads this/this sign', 'Cubes/are a/a lot of/fun', 'Who/let the/the dogs/out', 'Run/if you/you hear/the bell', 'Fresh/eggs for/for sale/today', 'Wash/your hands/hands after/the mud', 'The pirates/of the/the seven/seas', 'Bananas/are not/not square', 'Lost:/one very/very small/elephant', 'No ball/games in/in the/library', 'Keep/off the/the grass', 'Attention/a robot/robot is/cleaning', 'Snow/on the/the mountain', 'Time/for a/a second/breakfast', 'Watch/the step/step over/there', 'We are/open from/from nine/to five', 'Grandma/bakes the/the best/cookies', 'This way/to the/the zoo', 'Look/both ways/ways before/you cross', 'It is/raining cats/cats and/dogs'];
    const TB2 = [['Do Not Trust Your Eyes', '100 pictures that lie', 'owl'], ['Is It Really There?', '100 more reasons to doubt', 'ghost'], ['The Magician’s Eye', 'Even wizards fall for these', 'rabbit'], ['Longer, Darker, Rounder', 'Measure everything', 'mouse'], ['Your Brain Is Joking', 'And it does not even say sorry', 'monkey']];
    shelf({ id: 'l-trick', type: 'live', icon: '👀', name: 'Eye Tricks', about: 'You will see things that are not there. Every page can prove it!', colours: ['#312e81', '#fde047'], count: TB2.length, keys: 'eye illusion optical trick brain magic', make(i) { const [title, sub, star] = TB2[i], all = () => { const r = rng(hash(`trick${i}`)), kinds = Object.keys(TRICKS), kind = bag(r, kinds), out = [], seen = new Set(); let last1 = ''; while (out.length < 100) { const k = kind(); if (k === last1) continue; const K = TRICKS[k], d = K.make(r), key = k + JSON.stringify(d); if (seen.has(key)) continue; seen.add(key); last1 = k; const a = K.ask(d); out.push({ t: 'trick', no: out.length + 1, kind: k, d, title: pick(r, K.n), q: a.q, o: a.o, right: a.a, why: a.why }); } return out; }; return { title, sub, count: 100, cover: { set: 'stage', seed: i + 5, air: 0.05, who: [{ id: 'a', kind: star, pose: 'hold', face: 'hmm', item: 'magnifier', at: 'c' }], things: [], fx: [{ name: 'question', on: 'a' }] }, pages: () => [{ t: 'cover' }, ...all(), { t: 'end' }] }; } });
    SHOW.trick = (page, p, api) => {
        const K = TRICKS[p.kind], d = p.d, box = api.inside('cl-trickpage'), room = api.el('div', 'cl-box'), { c, x } = pad(room, TW, TH, 'cl-trick1'), row = api.el('div', 'cl-choose cl-play'), foot = api.el('div', 'cl-foot'), note = api.el('p', 'cl-note', ''); note.setAttribute('role', 'status'); c.setAttribute('aria-label', `Eye trick: ${p.title}`); let t = 0, clock1 = 0, t0 = 0, mode = '', show1 = false, begun = 0, watch = 0;
        const draw = () => { if (!x) return; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, TW, TH); x.fillStyle = BACK[p.no % BACK.length]; x.fillRect(0, 0, TW, TH); K.draw(x, d, t, clock1, mode); }, end1 = () => { if (!K.live && !(p.kind === 'necker' && t)) page.beat = null; };
        const beat = (now) => { if (!t0) t0 = now; const dt = min(0.1, now - (begun || now)); begun = now; if (K.live && mode !== 'off') clock1 += dt; if (p.kind === 'necker' && t) clock1 += dt; if (show1 && t < 1) t = min(1, t + dt / 0.9); if (K.wait && mode === 'look') { const left = K.wait - floor(now - watch); note.textContent = left > 0 ? `Look at the dot: ${left} …` : 'NOW BLINK!'; if (left <= 0) mode = 'white'; } draw(); if (show1 && t >= 1) end1(); };
        const run = () => { begun = 0; page.beat = beat; api.shown(page); }, tell = (s, ok) => { note.textContent = s; note.className = `cl-note ${ok ? 'cl-yes' : ''}`; }, prove = () => { if (show1) return; show1 = true; if (mode === 'off') mode = ''; if (K.wait) mode = ''; if (api.calm() && !K.live) { t = 1; draw(); } else run(); api.setDone(); page.solved = true; tell(p.why, true); see.hidden = true; if (start) start.hidden = Boolean(K.wait); }, see = api.button('cb-btn cl-go', '🔍 Prove it!', 'Show me the truth', () => { prove(); api.sfx('coin'); }); let start = null;
        const bs = p.o.map((o, i) => { const b = api.button('cl-opt', o, o, () => { if (show1) return; bs.forEach((q) => { q.disabled = true; }); b.classList.add(p.right < 0 || p.right === i ? 'cl-right' : 'cl-wrong'); if (p.right >= 0) bs[p.right].classList.add('cl-right'); api.sfx(p.right < 0 || p.right === i ? 'upgrade' : 'hit'); prove(); }); row.append(b); return b; });
        if (K.live) { mode = 'off'; start = api.button('cb-btn cl-go', '▶️ Start', 'Start', () => { mode = K.wait ? 'look' : ''; watch = global.performance.now() / 1000; run(); if (K.wait) start.hidden = true; else start.textContent = '▶️ Again'; }); foot.append(start); }
        if (K.timer) { const w = api.button('cb-btn cl-go', '⏱️ Start', 'Start the clock', () => { if (watch) { const s = (global.performance.now() - watch) / 1000; watch = 0; w.textContent = '⏱️ Again'; tell(`${s.toFixed(1)} seconds${show1 ? ' for the easy one' : ''}!`); } else { watch = global.performance.now(); w.textContent = '⏹ Done!'; tell('Go!'); } }); foot.append(w); }
        foot.append(see, note); box.append(api.el('h3', '', `${p.no}. ${p.title}`), api.el('p', 'cl-ask1', p.q), room); if (bs.length) box.append(row); box.append(foot); draw(); api.fit(room); page.classList.add('cb-live'); page.proof = (v, sec = 2) => { t = v; clock1 = sec; if (v) { show1 = true; if (mode === 'off') mode = ''; } draw(); }; page.trick = { bs, see, start, get mode() { return mode; }, get t() { return t; } }; page.stop = () => { page.beat = null; };
    };
    // ---------- Cube patterns: found and proven by a small cube simulator. name:moves ----------
    const CUBEBOOKS = [
        `Four Paper Zebras:S2|Four Tiny Open Books:D2|Four Upside-Down Garden Fences:M|Four Midnight Candy Sticks:M2 E2|Four Invisible Garden Fences:D U|Two Forgotten Bee Tummies:M2 F2|Two Lazy Fans:D2 M2|Six Fancy Kisses:M2 E2 S2|Four Dizzy Bee Tummies:U2 M2 D2|Four Sticky Tornadoes:U2 M2 S2|Four Curious Cactus Plants:M2 E2 F2|Two Dancing Dots:M E2 M'|Two Wobbly Crosswalks:M E2 M|Four Muddy Bee Tummies:M2 E S2|Two Snoring Fans:M2 B2 E2|Four Flying Snowflakes:M E2 M S2|Four Flying Park Benches:M E2 M' S2|Four Lost Dots:U2 M2 S2 U2|Four Lost Letter H’s:U2 M2 S2 D2|Six Invisible Dartboards:M E M' E'|Four Mysterious Sunny Rooms:M E2 M' E2|Four Magic Bridges:M E2 M E2|Four Dancing Pinstripe Suits:U2 M2 E S2|Four Brave Barcodes:M2 E S2 U2|Four Dizzy Bow Ties:U2 M2 D2 S2|Six Golden Candy Sticks:M U2 M2 D2|Four Paper Flags:D2 L2 E2 R2|Four Noisy Tornadoes:D2 S M2 S'|Four Lost Half Pizzas:D2 M E2 M|Four Happy Palm Trees:U2 M2 D2 B2|Two Upside-Down Buttons:U2 M2 U2 S2|Four Giant Donuts:U2 M2 S2 U|Four Rusty Dartboards:U M2 S2 U2|Four Forgotten Fans:U2 M2 S2 D|Four Dancing Victory Signs:U M2 S2 U|Four Wobbly Letter Y’s:U M2 S2 D2|Four Wild Thumbs:U M2 S2 D'|Four Lazy Garden Fences:M2 U D M2|Four Golden Pinstripe Suits:D U M2 U2|Four Wild Buttons:M E M2 E'|Four Mysterious Garden Fences:M E M2 E|Four Curious Ladders:U2 M2 U' D'|Two Grumpy Funnels:S2 U2 M2 S2|Six Polite Goalposts:D2 S M2 S' U2|Four Giant Crosswalks:M2 E2 F2 M2 F2|Four Frozen Sideways Birds:U M2 E S2 U2|Four Crispy Barcodes:M R2 E2 R' L'|Four Paper Dots:D2 S M2 S' D2|Four Speedy Sandwiches:D U M2 E S2|Four Snoring Arrowheads:M2 E S2 D U|Four Magic Garden Fences:D2 M2 E S2 U2|Four Lazy Funnels:D2 L2 E2 L2 S2|Four Sleepy Goldfish:M E2 M B2 E2|Four Giant Bee Tummies:M U2 S2 U2 S2|Four Moonlit Flags:R2 S2 R2 S2 D'|Four Giant Toast Bites:U M2 U2 M2 U|Four Giant Fans:D U M2 E M2|Four Speedy House Keys:M2 S2 D M2 S2|Four Moonlit Goldfish:M2 E2 F2 M2 E2|Two Snoring Zebras:M2 E2 F2 M2 B2|Two Paper Donuts:U2 M2 S2 U2 S2|Two Neon Ladders:U2 M2 S2 D2 S2|Two Electric Pinstripe Suits:D2 S M2 S U2|Four Giant Portholes:D U2 M E2 M'|Four Muddy Railways:D2 M2 U D M2|Four Rubber Zebras:D2 M2 E S2 D U|Four Fancy Rugby Fields:U2 M2 S2 U2 M2 S2|Four Royal Barcodes:U2 L2 D2 U2 L2 D2|Four Snoring Crosses:D2 M2 S2 U2 M2 S2|Four Wobbly Combs:U L2 S2 L2 S2 U'|Four Royal Sandwiches:U2 M2 E S2 D U2|Four Mysterious Drones:U2 M2 U2 S E2 S|Four Glass Soccer Fields:U2 M2 U2 F2 E2 B2|Four Grumpy Flags:D2 L R S2 L' R'|Four Stormy Railways:M U D S2 U' D'|Four Wild Sandwiches:M2 F2 U2 M2 S2 D2|Four Grumpy Palm Trees:M2 D2 R2 E2 S2 L2|Four Invisible Pickaxes:S2 U F2 M2 F2 U|Four Forgotten Hearts:U L2 S2 L2 U S2|Four Flying Trophies:M2 E2 F2 U2 S2 D2|Four Happy Sideways Birds:U2 M2 D2 S2 R2 S2|Four Shy Matchsticks:M2 F' L2 E2 L2 F|Four Pirate Hungry Mouths:M2 F' D2 M2 D2 F|Four Mysterious Crab Claws:D' R2 S2 R2 D S2|Four Brave Door Handles:D2 U' M2 U2 M2 U|Four Hungry Bee Tummies:D2 L2 D2 U2 L2 D2|Four Invisible Sofas:M2 F2 E M2 E F2|Two Glass Garden Fences:D U M2 D U M2|Two Brave Fried Eggs:U2 M2 U2 L2 S2 R2|Two Noisy Fried Eggs:U2 M2 D2 L2 S2 R2|Two Upside-Down Donuts:U2 M2 D2 S M2 S'|Two Dancing Pinstripe Suits:M2 F2 E' M2 E' B2|Two Silly Sunny Rooms:U2 M2 U2 L2 S2 L2|Four Royal Garden Fences:U M2 D U M2 D|Four Invisible Magnets:M2 U S2 M2 U S2|Four Giant Railways:D L2 D2 U2 L2 D2|Four Happy Bee Tummies:D' R2 E2 L2 D2 E2|Four Snoring Toothpastes:D' L2 U2 D2 L2 U|Four Wobbly Crosswalks:E M2 F2 E2 M2 B2|Four Royal Crosswalks:D2 L2 U2 D2 L2 U`,
        `Four Famous Sashes:U D L' R' U D L' R' U D L' R'|Four Speedy Antennas:U2 M2 D2 F2 E2 U B2 M2 B2 U B2 M2|Four Hungry Shields:M2 E2 F2 M2 E2 R B2 E2 B2 R B2 E2|Four Secret Hammers:U2 M2 U2 F2 E2 D F2 M2 F2 D F2 M2|Four Sleepy Crosses:M L E2 R L E2 R' U2 L2 R2 U2 L2|Four Glass Sashes:U D L R U D L R U D L R|Four Hungry Lightning Bolts:S2 U D L' R' U D L' R' U D L' R'|Four Electric Castles:U2 M2 U2 L2 E2 R2 E2 F D2 M2 D2 M2 F'|Four Rusty Cupcakes:M E2 M' U2 S2 M2 B D2 M2 D2 B D2 M2|Four Happy Half Moons:M E2 M' F2 E2 M2 U B2 M2 B2 U B2 M2|Four Rubber Staircases:S2 U D L R U D L R U D L R|Two Grumpy Falling Stars:D2 U' D L R U D L R U D L R|Two Giant Slides:D2 U' D L' R' U D L' R' U D L' R'|Four Neon Letter S’s:M2 E2 U D L' R' U D L' R' U D L' R'|The Anaconda:L U B' U' R L' B R' F B' D R D' F'|The Python:F2 R' B' U R' L F' L F' B D' R B L2|Four Paper Lightning Bolts:M2 E2 U D L R U D L R U D L R|Four Hungry Zigzags:U2 M2 D' U R L D U R L D U R L|Four Famous Lightning Bolts:U2 M2 D' U F B D U F B D U F B|Four Polite Lightning Bolts:U2 M2 D' U R' L' D U R' L' D U R' L'|Four Sneezing Lightning Bolts:U2 M2 D' U F' B' D U F' B' D U F' B'|Four Moonlit Windmills:M2 E S2 U F B' R2 D2 R2 F' B D2 R2 D|Four Polite Hungry Mouths:S2 U L2 S2 L2 S2 U L R D2 U2 L R D2|Four Shy Bananas:U L2 S2 L2 U L2 S2 F L2 E2 L2 F L2 E2|Two Sleepy Zebras:M2 E2 U D F B U D F B U D F B|Two Jumping Dragon Tails:M2 E2 U D F' B' U D F' B' U D F' B'|Two Paper Portholes:U2 M2 U' D L R U D L R U D L R|Two Rubber Sashes:U2 M2 U' D L' R' U D L' R' U D L' R'|Two Bouncing Zigzags:U2 M2 U' D F' B' U D F' B' U D F' B'|Two Curious Seesaws:U D L' R' U D L' R' U D S2 R L S2|The Cube in the Cube:F L F U' R U F2 L2 U' L' B D' B' L2 U|Four Muddy Kayaks:M2 E2 S2 U D L' R' U D L' R' U D L' R'|Four Grumpy Zeppelins:M2 E D M2 S2 D M2 F2 U M2 B2 F2 U M2 B2|Four Moonlit Ski Runs:M2 E U S2 M2 U S2 L2 D S2 R2 L2 D S2 R2|Four Stormy Zigzags:U2 M2 D2 L R F B L R F B L R F B|Four Forgotten Staircases:U2 M2 D2 L R F' B' L R F' B' L R F' B'|Four Speedy Kayaks:U D L R U D L R U D L R' S2 R2 E2|Four Pirate Seesaws:U D L R U D L R U D L R' E2 R2 E2|Four Moonlit Zigzags:M E2 M' L R F B L R F B L R F B|Four Neon Worms:M E2 M' L R F' B' L R F' B' L R F' B'|Four Polite Zeppelins:M2 E2 S2 U D L R U D L R U D L R|Four Speedy Dragon Tails:M E2 M U D L R U D L R U D L R|Four Stormy Sashes:U D L R U D L R U D L R' S2 L2 S2|Four Wooden Submarines:U D L R U D L R U D L R' E2 L2 S2|Four Giant Turned T’s:U2 M2 U2 M2 L2 E2 L2 E2 F B2 D2 F2 B2 D2 F|Four Secret Letter S’s:S2 U D L' R' U D L' R' U D S2 R L S2|Four Curious Worms:S2 F B L' R' F B L' R' F B S2 R L S2|Four Fancy Toadstools:U L2 S2 L2 U L2 S2 B2 D2 L' R U2 F2 L R|Four Rusty Airplanes:U2 M2 D2 M2 L R2 F2 L2 R2 F2 L F2 M2 B2 M2|Four Muddy Worms:S2 F L2 E2 L2 F L2 E2 D L2 S2 L2 D L2 S2|Four Magic Worms:M E2 M U D L' R' U D L' R' U D L' R'|Two Happy Bee Tummies:M E2 M' U D F B U D F B U D F B|Two Brave Falling Stars:M E2 M U D F B U D F B U D F B|Two Giant Ski Runs:U2 M2 U2 L R F B L R F B L R F B|Two Singing Seesaws:U2 M2 U2 L R F' B' L R F' B' L R F' B'|Two Wobbly Buttons:U D L R U D L R U D L R' E2 R2 S2|Two Secret Worms:M E2 M' U D L R U D L R U D L R|Two Paper Candy Sticks:M E2 M' U D L' R' U D L' R' U D L' R'|Two Hungry Snakes:M E2 M' U D F' B' U D F' B' U D F' B'|Two Royal Falling Stars:M E2 M L R F B L R F B L R F B|Two Speedy Sashes:M E2 M U D F' B' U D F' B' U D F' B'|Two Tiny Slides:M E2 M L R F' B' L R F' B' L R F' B'|Two Wobbly Seesaws:U D L R U D L R U D L R' E2 L2 E2|Two Secret Lightning Bolts:U D L' R' U D L' R' U D E2 R' L E2 R2|Four Sleepy Staircases:M E2 M E2 U D F' B' U D F' B' U D F' B'|Four Crispy Letter S’s:M E2 M' S2 U D F' B' U D F' B' U D F' B'|Six Secret Crosses:R2 L' D F2 R' D' R' L U' D R D B2 R' U D2|Six Hungry Broken Cookies:F D F' D2 L' B' U L D R U L' F' U L U2|Six Fancy Ducks:L' B' D U R U' R' D2 R2 D L D' L' R' F U|Six Invisible Hot-Air Balloons:U2 L U2 S2 U2 L U2 S2 U2 F U2 M2 U2 F U2 M2|Six Rubber Hooks:B' U' B' L' D B U D2 B U L D' L' U' L2 D|Four Stormy Staircases:M E2 M' S2 U D F B U D F B U D F B|Four Secret Ski Runs:M E2 M S2 U D F B U D F B U D F B|Four Famous Boomerangs:F2 R' B' U R' L F' L F' B D' R B S2 L2 S2|Six Crispy Wings:F U2 L F L' B L U B' R' L' U R' D' F' B R2|The Cube in the Cube in the Cube:U' L' U' F' R2 B' R F U B2 U B' L U' F U R F'|Six Giant Camels:M E M' E' D L B' L' U D' B U' F B' R U R' F'|Four Forgotten Broken Cookies:U2 M2 U2 M2 D2 R' U' F R' L D' L D' U B' R U L2|Four Giant Strawberries:U2 M2 D2 L D2 S2 D2 L D2 S2 B2 R2 D' U L2 F2 D U|Four Dizzy Smiles:U2 M2 D2 F D2 M2 D2 F D2 M2 L2 B2 D' U F2 R2 D U|Four Grumpy Strawberries:M E2 M' L D2 S2 D2 L D2 S2 B2 R2 D' U L2 F2 D U|Four Sneezing Antennas:M E2 M' F D2 M2 D2 F D2 M2 L2 B2 D' U F2 R2 D U|Four Secret Half Moons:M2 E2 S2 U L2 S2 L2 U L2 S2 B2 D2 L' R U2 F2 L R|Four Dancing Hot-Air Balloons:M E2 M U F2 M2 F2 U F2 M2 L2 D2 F' B U2 R2 F B|Four Happy Antennas:M E2 M L F2 E2 F2 L F2 E2 D2 R2 F' B L2 U2 F B|Six Wooden Triangles:M E M' E' F D F L' U L F2 D2 L' D' B R' B' D2 L|Six Snoring Antennas:M2 E2 S2 U2 L U2 S2 U2 L U2 S2 U2 F U2 M2 U2 F U2 M2|Four Brave Hot-Air Balloons:U2 L S2 D2 U2 L S2 D2 L F B' D2 L2 D2 F' B L2 D2 L|Four Frozen Croissants:S2 U D F' B' U D F' B' U D F' U2 M2 U2 B U2 M2 U2|Four Glass Hammers:U2 M2 D2 M2 U L2 S2 L2 U L2 S2 B2 D2 L' R U2 F2 L R|Four Dizzy Pickaxes:U2 M2 D2 M2 F L2 E2 L2 F L2 E2 U2 B2 L' R F2 D2 L R|Four Magic Horseshoes:M E2 M' E2 U L2 S2 L2 U L2 S2 B2 D2 L' R U2 F2 L R|Four Mysterious Pickaxes:M E2 M S2 U L2 S2 L2 U L2 S2 B2 D2 L' R U2 F2 L R|The Superflip: Every Edge Upside Down:U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2|Six Magic Bow Ties:M E M' E' B2 F' L D2 B' L' B' F R' L B L U2 B' R L2|Six Royal Sausage Dogs:M E M' E' F R F' R2 D' B' L D R U L D' F' L D L2|The Gift Box:U B2 R2 B2 L2 F2 R2 D' F2 L2 B F' L F2 D U' R2 F' L' R'|Four Invisible Road Forks:U L2 S2 L2 S2 U' F2 L' B' D L' R F' R F' B U' L B R2|Four Flying Boomerangs:U2 M2 U2 F2 R' B' U R' L F' L F' B D' R B L2 U2 M2 U2|Four Giant Hooks:U2 M2 D2 M2 U2 B' D' L B' F U' F U' D R' B D M2 B2 M2`,
        `Two Dizzy Windows:U2 M2 U2|Two Forgotten Windows:D2 L2 S2 L2|Two Curious Fried Eggs:M E2 M' U2|Two Dancing Sunny Rooms:D2 L2 E2 S2 L2|Two Wild Sunny Rooms:E2 R2 U2 S2 D2|Two Neon Donuts:U L2 S2 L2 U|Two Neon Sunny Rooms:M2 D2 S M2 S'|Two Famous Sunny Rooms:D' R2 S2 R2 D|Two Noisy Camera Lenses:U D M2 U' D'|Two Stormy Windows:D2 S M2 S D2|Two Happy Exclamation Marks:S2 U M2 U2 M2 U|Two Wild Islands:D2 U L2 S2 L2 U|Two Hungry Fried Eggs:U L2 S2 L2 U E2|Two Polite Chessboards:D U M2 E S2 U2|Four Golden Kisses:U2 M2 U2 L2 E2 L2 S2|Four Forgotten Matchsticks:M2 E2 F M2 F2 M2 F|Four Dizzy Candles:D' R2 S2 R2 D R2 L2|Two Singing Windows:U2 M2 U2 L2 E2 S2 R2|Two Dizzy Thumbs:U2 M2 U' M2 U2 M2 U|Two Shy Sunny Rooms:M2 F' D2 M2 D2 F M2|Two Snoring Fried Eggs:D2 L2 S2 L2 F2 E2 F2|Two Sleepy Lighthouses:M2 E2 F' L2 E2 L2 F|Two Tiny Thumbs:M2 F' L2 E2 L2 F E2|Four Happy Exclamation Marks:U M2 U2 M2 U' M2 U2 S2|The Falling Blocks:L R F B U' D' L' R'|Four Noisy Crosses:U L2 R2 S2 U L2 R2 S2|Four Midnight Strawberries:U L2 S2 L2 U L2 S2 L2|Four Bouncing Cupcakes:U2 L U2 S2 U2 L U2 S2|Four Shy Lighthouses:D2 U' M2 E U2 M2 E U|Four Lost Propellers:U2 L S2 D2 U2 L S2 D2|Four Speedy Portholes:U M2 D E U M2 D E|Four Electric Camera Lenses:U2 M2 S2 U S M2 S U2|Two Mysterious Chimneys:M E2 M' L E2 L2 E2 L|Two Curious Camera Lenses:M2 F2 B U2 M2 U2 B M2|Two Neon Lighthouses:U M2 U2 M2 U E M2 E'|Two Lost Donuts:U2 M2 D' F2 M2 F2 D M2|Two Flying Sunny Rooms:U2 M2 U' F2 M2 F2 U M2|Two Sneezing Camera Lenses:D' R2 S2 R2 D R2 E2 R2|Four Sticky Strawberries:U2 M2 D2 M2 F L2 E2 L2 F|Four Singing Strawberries:U2 M2 U2 L F2 E2 F2 L M2|Four Giant Crosses:M E2 M D M2 D U M2 D|Four Royal Cupcakes:D2 L2 E2 R2 D M2 D2 M2 D|Four Curious Mushrooms:U2 M2 F U2 M2 U2 F U2 E2|Four Bouncing Exclamation Marks:S2 U S2 U2 S2 U E S2 E'|Two Muddy Portholes:U2 M2 F2 D2 S U2 F2 D2 S|Four Wild Crossed Swords:U2 M2 U2 L E2 R L E2 R|Four Midnight Windmills:U2 M2 U2 B E2 B F E2 B|Four Wild Windmills:M E2 M' D M2 D U M2 D|Two Lazy Fried Eggs:U2 M2 L U2 S2 U2 L U2 S2|Two Rubber Lighthouses:U2 M2 U2 S2 L E2 L2 E2 L|Two Lazy Portholes:U2 M2 R D2 S2 D2 R D2 E2|Two Invisible Picnic Blankets:U2 M2 D2 S2 L E2 L2 E2 L|Two Muddy Dartboards:U2 M2 S2 U2 L E2 L2 E2 L|Two Famous Matchsticks:D2 U L2 S2 L2 U L2 E2 R2|Two Forgotten Exclamation Marks:U M2 U2 M2 U L2 E2 L2 S2|Two Noisy Picnic Blankets:S2 U M2 U2 M2 U L2 E2 R2|Two Secret Matchsticks:M2 F' D2 M2 D2 F D2 S2 D2|Four Forgotten Snowflakes:M L E2 R L E2 R' E2 L2 E2|Four Sneezing Hot-Air Balloons:M2 E2 U F2 M2 F2 U F2 E2 B2|Four Golden Hearts:S2 U2 S2 F U2 M2 U2 F U2 M2|Four Hungry Buttons:U2 M2 D2 M2 B M2 B F M2 B|Four Dizzy Dots:M E2 M S2 U M2 D U M2 D|Two Silly Chimneys:S2 U2 M2 U2 M2 L E2 L2 E2 L|Two Forgotten Candles:S2 U2 M2 D2 M2 L E2 L2 E2 L|Two Rusty Chimneys:S2 F M2 F2 M2 F L2 S2 L2 E2|Two Bouncing Candles:S2 U M2 U2 M2 U L2 E2 R2 E2|Two Shy Portholes:D2 L2 E2 S2 L2 D M2 D2 M2 D|Six Tiny Crosses:U F B' L2 U2 L2 F' B U2 L2 U|Four Brave Hearts:U2 L U2 S2 U2 L U2 S' E2 S M2|Four Muddy Windmills:U2 M2 U2 E S2 U M2 D U M2 D|Four Wooden Sunny Rooms:U2 M2 D2 F E2 B F E2 B E2 S2|Four Mysterious Crossed Swords:U2 M2 D2 L S2 R L S2 R' S2 L2|Four Hungry Donuts:S2 U F2 M2 F2 M2 U' S E2 S E2|Two Stormy Donuts:M E2 M' L2 F L2 E2 L2 F L2 E2|Two Muddy Camera Lenses:M E2 M' D2 L U2 S2 U2 L U2 S2|Two Lost Dartboards:U2 M2 S2 U2 L E2 M' L2 E2 M' L|Two Royal Thumbs:U M2 U2 M2 U R L S2 R L S2|Two Shy Candles:U2 M2 U2 F M2 F2 M2 F L2 S2 R2|Two Speedy Thumbs:U2 M2 D2 L2 S2 R2 F M2 F2 M2 F|Two Invisible Lighthouses:U2 M2 U2 L2 S2 R2 F M2 F2 M2 F|Two Upside-Down Portholes:U2 M2 U2 E M2 E' L E2 L2 E2 L|Four Brave Treasure Marks:S2 U L2 S2 L2 S2 U L2 D2 U2 L2 D2|Two Wobbly Camera Lenses:D2 L2 E2 S2 L2 D M2 E' D2 M2 E' D|Two Glass Islands:M E2 M' L2 E2 F L2 E2 L2 F L2 E2|Two Royal Buttons:M E2 M' F2 E2 R F2 E2 F2 R F2 E2|Four Dancing Daisies:M U2 M2 S2 U2 L E2 R M' L E2 R M'|Four Wobbly Windmills:U L2 S2 L2 U L2 S2 D S2 R2 L2 D S2 R2|Two Dizzy Lighthouses:U D L' R' U D L' R' U D F2 R' L' F2|Two Pirate Sunny Rooms:S2 F B L' R' F B L' R' F B E2 R L E2|Two Electric Thumbs:S2 F B L' R' F B L' R' F B D2 R' L' D2|Two Tiny Islands:M E2 M' E2 U D L R U D L R U D L R|Two Muddy Donuts:U2 M2 U2 S2 L R F' B' L R F' B' L R F' B'|Two Royal Fried Eggs:M2 E2 U D L' R' U D L' R' U D F2 R' L' F2|Two Sneezing Treasure Marks:U2 M2 U' D L' R' U D L' R' U D F2 R' L' F2|Two Shy Thumbs:U2 M2 U2 L R D' U' L R D' U' L R F2 U' D' F2|Two Paper Lighthouses:U2 M2 D2 F B L' R' F B L' R' F B D2 R' L' D2|Two Forgotten Picnic Blankets:M E2 M' L R F' B' L R F' B' L R U2 B' F' U2|Four Lazy Plus Signs:U2 M2 D2 M2 L D2 S2 D2 L D2 S2 R S2 U2 D2 R S2 U2|Four Happy Propellers:U2 M2 D2 M2 L F2 E2 F2 L F2 E2 R E2 B2 F2 R E2 B2|Four Muddy Crosses:M E2 M S2 L D2 S2 D2 L D2 S2 R S2 U2 D2 R S2 U2`,
        `Four Bouncing Garden Fences:D U2|Two Shy Doors:M E2 M U2|Two Lost Candy Sticks:U2 M2 D2 R2|Two Silly Zebras:S2 M2 D2 M2|Two Forgotten Barcodes:U2 M2 D2 M2|Two Invisible Half Pizzas:D' L2 S2 L2 S2|Two Forgotten Half Pizzas:M2 S' F2 E2 S'|Two Glass Sandwiches:E2 R2 S E2 S|Two Singing Half Pizzas:D2 M2 D M2 D2|Two Sneezing Crosswalks:M E2 M' L2 E2 S2|Two Lost Doors:D2 L2 E2 S2 R2 S2|Two Bouncing Zebras:M2 E2 F2 S E2 S'|Two Giant Ladders:E2 R' S2 R2 S2 R|Two Giant Bee Tummies:M2 D2 F2 E2 B2 M2|Two Frozen Open Books:U2 S2 U' S2 U' D'|Six Shy Garden Fences:D U L2 D2 U2 L2 D2|Four Midnight Bee Tummies:U2 M2 U2 L2 E2 R2 S2|Four Singing Zebras:U2 M2 D2 L2 E2 S2 L2|Four Rubber Arrowheads:M2 D2 S2 R2 E2 S2 R2|Four Polite Arrowheads:U2 S2 U M' S2 M' U2|Four Royal Ladders:U2 L2 D2 U2 L2 D' U2|Four Sticky Crosswalks:U2 M2 U2 B F M2 F2|Four Upside-Down Railways:M2 E M2 L2 E2 S2 L2|Two Fancy Toothpastes:M2 E2 U M2 U2 M2 U|Two Sleepy Garden Fences:D2 M2 D M2 D2 M2 D|Two Famous Ladders:U2 M2 D' M2 D2 M2 D|Four Jumping Sideways Birds:M2 F2 U2 S2 U2 R2 E2 L2|Six Grumpy Railways:M U2 S2 D2 F2 E2 M2 F2|Four Electric Garden Fences:U2 M2 U' S2 U D S2 U|Four Frozen Bee Tummies:U2 S2 U F2 E2 M2 F2 M2|Two Pirate Crosswalks:M E2 M L E2 L2 E2 L|Two Stormy Bee Tummies:D2 L U2 S2 U2 L U2 S2|Two Speedy Ladders:U2 M2 D2 F L2 E2 L2 F|Two Golden Ladders:U M2 U2 M2 U E M2 E|Two Pirate Barcodes:D' M2 D2 M2 D E' M2 E'|Two Invisible Barcodes:U2 M2 D2 L E2 L2 E2 L|Two Secret Flags:U2 M2 S2 U S M2 S' U2|Two Brave Ladders:U M2 U2 M2 U L2 E2 R2|Two Flying Toothpastes:D' M2 D2 M2 D R2 E2 L2|Four Invisible Crosswalks:M L2 E2 L2 S2 D2 M2 S2 D2|Four Sticky Ladders:M R2 E2 L' E2 R L E2 R|Four Sleepy Pinstripe Suits:U2 M2 D2 L E2 R L E2 R|Four Curious Pinstripe Suits:U M2 D U M2 D L2 E2 R2|Four Tiny Barcodes:U2 M2 D2 R S2 R L S2 R|Four Forgotten Zebras:U2 M2 D2 R E2 R L E2 R|Four Hungry Barcodes:U2 M2 U2 L2 S2 E2 L' S2 L2|Four Royal Toothpastes:D2 M2 F2 E2 F2 D S2 M2 D2|Four Fancy Crosswalks:D2 M2 F2 E2 F2 U S2 M2 U2|Four Electric Toothpastes:D2 M2 D R2 S2 E2 R2 S2 E'|Four Bouncing Bee Tummies:U2 S2 U F2 M2 E2 F2 M2 E2|Four Electric Railways:D2 M2 U L2 S2 E2 L2 S2 E|Two Sleepy Barcodes:U2 M2 D2 M2 L E2 L2 E2 L|Two Jumping Ladders:U M2 U2 M2 U L2 E2 R2 E2|Two Dancing Zebras:D2 U M2 U2 M2 U L2 E2 R2|Four Giant Ladders:U2 M2 S2 U L2 E2 L2 D2 S2 U2|Four Sneezing Candy Sticks:U2 M2 U2 M2 B' L2 F2 B2 L2 F|Four Lazy Railways:D M2 D2 U L2 S2 E2 L2 S2 E|Four Midnight Garden Fences:U2 M2 U2 M2 B' D2 F2 B2 D2 F|Two Mysterious Bee Tummies:U2 L U2 S2 U2 L U2 S' E2 S|Six Magic Doors:U B2 D2 L B' L' U' L' B D2 B2|Four Grumpy Pinstripe Suits:U M2 D U M2 D' R2 U2 D2 R2 U2|Four Mysterious Pinstripe Suits:U2 L2 D2 U2 L2 D' M2 U D M2 U|Four Grumpy Toothpastes:U L2 S2 L2 S2 U L2 D2 U2 L2 D2|Two Neon Candy Sticks:U2 M2 D2 L2 F L2 E2 L2 F L2 E2|Four Paper Garden Fences:U M2 E S2 U M2 E S2 U M2 E S2|Four Neon Railways:M2 E S2 U M2 E S2 U M2 E S2 U|Two Fancy Crosswalks:U2 L2 D2 U2 L2 F D2 M2 D2 F D2 M2|Two Sneezing Pinstripe Suits:U2 M2 D2 L2 E2 F L2 E2 L2 F L2 E2|Two Brave Toothpastes:M E2 M' E2 L2 E2 U R2 S2 R2 U R2 S2|Four Rusty Barcodes:M2 U S2 M2 U S2 L2 D S2 R2 L2 D S2 R2|Four Famous Bee Tummies:E2 M D U R' L' D U R' L' D U R' L'|Two Lost Snakes:U D L R U D L R U D L R' S2 L2 E2|Two Muddy Sashes:S2 U D F' B' U D F' B' U D E2 B F E2|Two Invisible Snakes:S2 U D F' B' U D F' B' U D M2 B F M2|Four Sleepy Crosswalks:M U L2 S2 L2 U L2 S2 F L2 E2 L2 F L2 E2|Four Electric Crosswalks:M D2 U2 L R F B L R F B L R F B|Four Snoring Crosswalks:M L2 E2 L' R F B L R F B L R F B|Four Midnight Zebras:M U2 S2 U' D R L U D R L U D R L|Four Wobbly Candy Sticks:M L R D' U' L R D' U' L R M2 U D M2|Four Grumpy Zebras:U2 M2 U2 L2 E2 S2 L2 E2 S2 D R2 S2 R2 S2 D'|Two Shy Slides:M E2 M' E2 U D L' R' U D L' R' U D L' R'|Two Shy Falling Stars:U2 M2 D2 M2 L R F' B' L R F' B' L R F' B'|Two Sleepy Falling Stars:M E2 M E2 U D L R U D L R U D L R|Two Rusty Slides:M E2 M E2 U D L' R' U D L' R' U D L' R'|Two Forgotten Ski Runs:M E2 M S2 U D L R U D L R U D L R|Two Secret Ladders:M E2 M' S2 U D L' R' U D L' R' U D L' R'|Two Dizzy Dragon Tails:U2 M2 U2 S2 L R F B L R F B L R F B|Two Electric Falling Stars:M2 E2 U D L' R' U D L' R' U D E2 R L E2|Four Neon Ladders:M U2 M2 U2 L R F B L R F B L R F B|Two Invisible Seesaws:S2 F L2 E2 L2 F L2 E2 U2 B2 L' R F2 D2 L R|Four Happy Lightning Bolts:S2 U D L' R' U D L' R' U D L' E2 L R E2 L|Two Lost Sashes:R L U2 R' L' U' D F B U D F B U D F B|Two Shy Ski Runs:R L U2 R' L' U' D F' B' U D F' B' U D F' B'|Two Brave Dragon Tails:U2 M2 U' L2 S2 L2 U L2 S2 B2 D2 L' R U2 F2 L R|Two Sneezing Sashes:M2 E2 U L2 S2 L2 U L2 S2 B2 D2 L' R U2 F2 L R|Two Glass Snakes:S2 R L U2 R' L' U' D F B U D F B U D F B|Two Secret Slides:S2 R L F2 R' L' F' B D U F B D U F B D U|Two Wobbly Rolling Hills:S2 R L U2 R' L' U' D F' B' U D F' B' U D F' B'|Four Muddy Staircases:U2 M2 U2 F B D' U' F B D' U' F B D' S2 D U S2 D|Four Dizzy Worms:M E2 M' U D L' R' U D L' R' U D L' E2 L R E2 L`,
        `Two Noisy Funnels:D2 L2 S2 R2|Two Flying Ice Cream Cones:D2 E' M2 E'|Two Royal Funnels:D2 S M2 S|Two Dancing Funnels:M E2 M' F2|Two Frozen Fans:E M2 D U|Two Forgotten Letter Y’s:M E2 M F2|Two Snoring Funnels:D2 L2 S2 R2 S2|Two Stormy Tornadoes:D2 L2 E2 R2 S2|Two Wobbly Cactus Plants:D2 L2 E2 S2 R2|Two Wild Funnels:M2 F2 U2 S2 U2|Two Magic Ice Cream Cones:U2 M2 D2 R2 S2|Two Grumpy Forks:M2 D2 F2 E2 B2|Four Sneezing Park Benches:D2 U' M2 D U M2 D|Four Curious Puzzle Pieces:U D2 L2 U2 D2 L2 U|Four Upside-Down Fans:D2 R L S2 R L S2|Four Golden Forks:U2 M2 U2 E S2 E R2|Four Electric Fans:D2 L2 E2 L2 S E2 S'|Four Singing Puzzle Pieces:D2 U L2 S2 L2 U S2|Four Rubber Robots:D2 M2 U L2 S2 L2 U|Four Upside-Down Road Forks:M2 F2 B U2 M2 U2 B|Four Invisible Dancing Men:M2 F2 B R2 E2 R2 B|Four Dancing Bunny Ears:S2 U F2 M2 F2 U E2|Four Wild Letter C’s:S2 F L2 E2 L2 F E2|Four Moonlit Dancing Men:U M2 E U2 M2 E U|Four Upside-Down Forks:M2 E2 F2 S E2 S M2|Four Royal Bridges:U L2 R2 D' U L2 R2 D'|Four Muddy Scarecrows:M2 E2 S2 U M2 U2 M2 U|Four Bouncing Traffic Signs:D' M2 D2 M2 D' M2 D2 S2|Four Midnight Little Goalkeepers:U M2 U2 M2 U' M2 D2 S2|Four Wild Antennas:D' M2 D2 M2 D' M2 U2 S2|Four Silly Smiles:U L2 S2 L2 U L2 E2 L2|Four Royal Magnets:U2 M2 U2 L F2 E2 F2 L|Four Jumping Hammers:U2 M2 U2 F L2 E2 L2 F|Four Muddy Horseshoes:D' M2 D2 M2 D' M2 U2 M2|Four Tiny Toast Bites:U M2 U2 M2 U' M2 U2 M2|Four Dizzy Water Taps:U M2 U2 M2 U' M2 D2 M2|Six Neon Rugby Fields:U2 M2 U2 L2 S2 L2 F2 E2 F2|Six Curious Pickaxes:F2 R2 U2 F' B D2 L2 F B|Six Stormy Soccer Fields:M E2 M U M2 D U M2 D|Four Famous Airplanes:M2 E2 F M2 S' F2 M2 S' F|Four Golden Horseshoes:S2 D2 F U2 M2 U2 F U2 M2|Four Upside-Down Letter E’s:S2 U M2 U2 M2 U E M2 E'|Four Crispy Airplanes:S2 U M2 U2 M2 U E M2 E|Four Dancing Crab Claws:M E2 M' S2 L E2 L2 E2 L|Four Golden Antennas:U2 L U2 S2 U2 L U2 E2 M2|Four Sleepy Park Benches:U M2 D U M2 D' M2 U2 M2|Four Electric Horseshoes:S2 U L2 S2 L2 U L2 E2 R2|Four Tiny Pickaxes:S2 F L2 E2 L2 F L2 S2 L2|Four Tiny Horseshoes:U L2 S2 L2 U L2 S2 E2 R2|Four Rusty Horseshoes:U2 M2 R D2 S2 D2 R D2 S2|Four Famous Toadstools:U2 M2 F D2 M2 D2 F D2 M2|Four Bouncing Letter E’s:U2 S2 U D2 M2 D' M2 E M2|Four Singing Bunny Ears:U2 M2 L U2 S2 U2 L U2 E2|Four Rusty Pickaxes:S2 U2 L U2 S2 U2 L U2 S2|Four Tiny Cat Ears:U2 M2 U2 F L2 E2 L2 F S2|Four Jumping Little Goalkeepers:S2 U S2 U2 S2 U E S2 E|Four Electric Letter H’s:S2 U S2 D U S2 D' S2 U2|Four Muddy Bridges:S2 U S2 D U S2 D S2 E2|Four Royal Door Handles:M E2 M D F2 M2 F2 M2 U'|Four Lazy Soccer Fields:U L2 S2 L2 S2 U M2 U2 M2|Four Royal Rugby Fields:U2 M2 D2 R' D2 L2 R2 D2 L|Four Forgotten Half Moons:D' M2 E' D2 M2 E' D' M2 U2 S2|Four Famous Slingshots:U2 M2 S2 L U2 S2 U2 L U2 S2|Four Dancing Cat Ears:U2 M2 D2 L F2 E2 F2 L F2 B2|Four Neon Cat Ears:U L2 S2 L2 U L2 S2 E2 L2 S2|Four Glass Traffic Signs:D2 L2 E2 L2 S2 D M2 D2 M2 D|Four Dancing Slingshots:S2 U2 M2 F U2 M2 U2 F U2 M2|Four Hungry Crab Claws:U L2 S2 L2 S2 U' L2 S2 L2 S2|Four Lazy Toadstools:U2 M2 R D2 S2 D2 R D2 E2 M2|Four Famous Magnets:U2 M2 F D2 M2 D2 F D2 E2 S2|Four Golden Park Benches:U L2 S2 L2 S2 U' M E2 M E2|Four Noisy Water Taps:M L D2 S2 D2 S2 L E2 L2 E2|Four Dizzy Magnets:U2 S2 U' S2 U' F2 M2 F2 M2 U'|Six Stormy Half Moons:U2 M2 S2 B2 L2 U' D R2 F2 U D|Six Singing Rugby Fields:U2 M2 D2 F M2 B S' F M2 B S'|Four Famous Hammers:U2 L U2 S2 U2 L U2 S' E2 S' M2|Four Hungry Pickaxes:U2 M2 D2 L F2 E2 F2 L F2 B2 M2|Four Silly Letter C’s:S2 U2 M2 S2 L U2 S2 U2 L U2 S2|Four Electric Traffic Signs:S2 U2 S2 M2 B D2 M2 D2 B D2 M2|Four Bouncing Water Taps:U2 M2 U2 M2 F B2 L2 F2 B2 L2 F|Four Famous Door Handles:U D2 L2 U2 D2 L2 U L2 S2 L2 S2|Four Dancing Water Taps:U2 M2 U' D2 L2 U2 D2 L2 U' M2 U2|Four Midnight Letter V’s:U2 L U2 S2 U2 L U2 S' E2 S' E2|Four Magic Croissants:U2 L2 D2 U2 L' D2 S2 D2 L D2 S2|Four Jumping Bridges:U2 M2 S2 D2 M2 L S2 R L S2 R|Four Paper Letter H’s:M E2 M' L2 S2 L' F2 E2 F2 E2 L'|Four Singing Airplanes:U D2 L2 U2 D2 L2 U L2 E2 R2 E2|Four Bouncing Half Moons:D' R2 S2 R2 S2 D F2 M2 F2 M2 D'|Four Flying Croissants:D' M' E2 M' E2 D R2 S2 R2 S2 D'|Four Midnight Rugby Fields:S2 D F B' L2 U2 L2 F' B U2 L2 U|Four Dancing Park Benches:U2 M2 D2 M2 F D2 M2 D2 M2 F E2 F2|Four Fancy Airplanes:M2 E S2 U L2 S2 L2 S2 U M2 U2 M2|Four Noisy Rugby Fields:U2 M2 D2 S M2 S' L S2 R L S2 R|Four Stormy Soccer Fields:U2 M2 D2 M2 F2 E2 F' D2 M2 D2 M2 F'|Four Silly Goalposts:U2 M2 U2 L2 S2 R2 F M2 B F M2 B|Four Silly Turned T’s:M R U2 S2 U2 S2 R' E' R2 S2 E2 R2 S2 E'|Four Fancy Door Handles:M E L2 S2 E2 L2 S2 E L D2 S2 D2 S2 L'|Four Jumping Puzzle Pieces:S2 U D2 L2 U2 D2 L2 U E L2 S2 E2 L2 S2 E|Four Curious Broken Cookies:F2 R' B' U R' L F' L F' B D' R B E2 R2 E2|Four Stormy Boomerangs:U2 M2 D2 M2 F2 U' B' L U' D F' D F' B R' U B D2`
    ].map((b) => b.split('|').map((q) => q.split(':').length > 2 ? [q.slice(0, q.lastIndexOf(':')), q.slice(q.lastIndexOf(':') + 1).split(' ')] : [q.split(':')[0], q.split(':')[1].split(' ')]));
    // ---------- Books with cube patterns: a cube that turns, move by move ----------
    const TURNS6 = { U: [1, 1, -1], D: [1, -1, 1], R: [0, 1, -1], L: [0, -1, 1], F: [2, 1, -1], B: [2, -1, 1], M: [0, 0, 1], E: [1, 0, 1], S: [2, 0, -1] }, SIDECOL = ['#f8f9fa', '#1fa34a', '#e03131', '#1c6fe0', '#ff8c1a', '#ffd43b'], SIDEOF = [[1, 1], [2, 1], [0, 1], [2, -1], [0, -1], [1, -1]]; // U F R B L D
    const MOVETEXT = { U: 'the top layer', D: 'the bottom layer', R: 'the right side', L: 'the left side', F: 'the front', B: 'the back', M: 'the middle slice, like the left side', E: 'the belt in the middle, like the bottom', S: 'the slice behind the front, like the front' }, moveWords = (m) => `${m} = turn ${MOVETEXT[m[0]]} ${m[1] === '2' ? 'half way round' : m[1] === "'" ? 'backwards by a quarter' : 'clockwise by a quarter'}`;
    const quarter = (v, ax, q) => { let [x, y, z] = v; for (let k = 0; k < ((q % 4) + 4) % 4; k++) { if (ax === 0) [y, z] = [-z, y]; if (ax === 1) [z, x] = [-x, z]; if (ax === 2) [x, y] = [-y, x]; } return [x, y, z]; };
    // 26 pieces; m = the three axes of a piece after all turns
    const freshCube = () => { const o = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) o.push({ h: [x, y, z], X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] }); return o; }, whereIs = (c) => [0, 1, 2].map((k) => c.X[k] * c.h[0] + c.Y[k] * c.h[1] + c.Z[k] * c.h[2]), turnCube = (C, m) => { const [ax, l, s] = TURNS6[m[0]], q = (m[1] === '2' ? 2 : m[1] === "'" ? -1 : 1) * s; for (const c of C) if (whereIs(c)[ax] === l) { c.X = quarter(c.X, ax, q); c.Y = quarter(c.Y, ax, q); c.Z = quarter(c.Z, ax, q); } return C; }, undoMove = (m) => (m[1] === '2' ? m : m[1] === "'" ? m[0] : m + "'");
    // the colours of the 54 stickers, side by side: U F R B L D, each from the back left to the front right (as you see it on the unfolded cube)
    const stickersOf = (C) => { const S = new Array(54).fill(0); for (const c of C) { const p = whereIs(c); SIDEOF.forEach(([ax, s], k) => { if (c.h[ax] !== s) return; const n = [c.X, c.Y, c.Z][ax].map((v) => v * s), f = SIDEOF.findIndex(([a, q]) => n[a] === q), [x, y, z] = p, [r, q] = f === 0 ? [z + 1, x + 1] : f === 5 ? [1 - z, x + 1] : f === 1 ? [1 - y, x + 1] : f === 3 ? [1 - y, 1 - x] : f === 2 ? [1 - y, 1 - z] : [1 - y, z + 1]; S[f * 9 + r * 3 + q] = k; }); } return S; };
    const drawNet = (x, S, u) => { const at = [[3, 0], [3, 3], [6, 3], [9, 3], [0, 3], [3, 6]]; at.forEach(([a, b], f) => { for (let i = 0; i < 9; i++) { x.fillStyle = '#16181d'; x.fillRect((a + i % 3) * u, (b + floor(i / 3)) * u, u, u); x.fillStyle = SIDECOL[S[f * 9 + i]]; x.fillRect((a + i % 3) * u + u * 0.07, (b + floor(i / 3)) * u + u * 0.07, u * 0.86, u * 0.86); } }); };
    const CB2 = [['100 Patterns for Beginners', 'Six moves are enough', 'cat'], ['The Master of Patterns', '12 moves or more. Take a deep breath!', 'owl'], ['Dots, Crosses and Chessboards', '100 cubes full of windows', 'ladybug'], ['Stripes, Snakes and Lightning', '100 patterns in pyjamas', 'zebra'], ['Letters, Hammers and Bunny Ears', '100 patterns that look like something', 'rabbit']];
    shelf({ id: 'l-cube', type: 'live', icon: '🧊', name: 'Cube Patterns', about: 'Take your cube! Every page shows a pattern, move by move', colours: ['#0f766e', '#fbbf24'], count: CB2.length, keys: 'cube pattern rubik moves algorithm speed', make(i) { const [title, sub, star] = CB2[i], R0 = rng(31 + i), sets = bag(R0, words('stage livingroom meadow space beach clouds snow library garden toyroom')); return { title, sub, count: 100, cover: { set: 'cubeworld', seed: i + 3, air: 0.05, who: [{ id: 'a', kind: star, pose: 'hold', face: 'proud', item: 'mixedcube', at: 'c' }], things: [{ name: 'mixedcube', at: 'r', size: 1.6 }], fx: [{ name: 'sparkle', on: 'a' }] }, pages: () => [{ t: 'cover' }, { t: 'words', title: 'How to read the moves', scene: { set: 'classroom', seed: 4, who: [{ id: 'a', kind: star, pose: 'show', face: 'happy', item: 'mixedcube', at: 'c' }], things: [], fx: [] }, lines: ['Hold a solved cube: white on top, green in front.', 'U top, D bottom, L left, R right, F front, B back: turn this side clockwise.', "With a little mark, like U', turn it backwards. With a 2, like U2, turn it two times.", 'M, E and S are the slices in the middle.', 'Press ▶ on the pages, and the cube shows you every move.'] }, ...CUBEBOOKS[i].map(([name, moves], k) => ({ t: 'pattern', no: k + 1, title: name, moves, set: sets() })), { t: 'end' }] }; } });
    SHOW.pattern = (page, p, api) => {
        const N = p.moves.length, box = api.inside('cl-cubepage'), u = 0.58, C = freshCube(), goal = p.moves.reduce(turnCube, freshCube()); let at = 0, ang = 0, turning = null, plays = false, yaw = -0.62, pit = 0.5, hold = null, spin = 0, old = 0;
        const matrix = (id) => { const c = C[id], cy = cos(yaw), sy = sin(yaw), cp = cos(pit), sp = sin(pit), side = turning && whereIs(c)[turning.ax] === turning.l ? ang : 0, ca = cos(side), sa = sin(side), ax = turning ? turning.ax : 0, spinV = ([x, y, z]) => (!side ? [x, y, z] : ax === 0 ? [x, y * ca - z * sa, y * sa + z * ca] : ax === 1 ? [x * ca + z * sa, y, z * ca - x * sa] : [x * ca - y * sa, x * sa + y * ca, z]), view = ([x, y, z]) => { const a = x * cy + z * sy, b = z * cy - x * sy; return [a, y * cp - b * sp, y * sp + b * cp]; }, m = [c.X, c.Y, c.Z].map((v) => view(spinV(v))); return new Float32Array([...m[0], 0, ...m[1], 0, ...m[2], 0, 0, 1.12, 0, 1]); };
        const build1 = (c) => (b) => { const [x, y, z] = c.h.map((v) => v * u), k = u * 0.97; b.box(x, y, z, k, k, k, '#16181d', { cut: 0.045 }); SIDEOF.forEach(([ax, s], f) => { if (c.h[ax] !== s) return; const q = [x, y, z], w = [u * 0.84, u * 0.84, u * 0.84]; q[ax] += s * u * 0.485; w[ax] = 0.03; b.box(...q, ...w, SIDECOL[f], { cut: 0.02, glow: 0.22 }); }); };
        const scene = { set: p.set, seed: p.no, who: [], things: [], fx: [], box: [-1.75, -0.35, -0.8, 1.75, 2.6, 0.8], air: 0.02, own: C.map((c, i) => ({ id: i, build: build1(c) })), motion: Object.assign((id) => (typeof id === 'number' ? { m: matrix(id) } : undefined), { of: () => false }) };
        const v = api.pic(scene, [], ''), net = api.el('canvas', 'cl-net'), chips = api.el('div', 'cl-moves cl-play'), foot = api.el('div', 'cl-foot'), note = api.el('p', 'cl-note', ''); v.classList.add('cl-play', 'cl-turn'); note.setAttribute('role', 'status'); net.width = 240; net.height = 180; net.setAttribute('role', 'img'); net.setAttribute('aria-label', 'The finished pattern, unfolded'); const nx = net.getContext && net.getContext('2d'); if (nx) drawNet(nx, stickersOf(goal), 20);
        const cs = p.moves.map((m, i) => { const b = api.button('cl-chip', m, moveWords(m), () => go(i + 1)); chips.append(b); return b; }), say = () => { cs.forEach((b, i) => { b.classList.toggle('cl-was', i < at); b.classList.toggle('cl-now', i === at && !turning); }); note.textContent = at >= N ? '🎉 Finished! Turn the cube with your finger.' : `Next: ${moveWords(p.moves[at])}`; note.className = at >= N ? 'cl-note cl-yes' : 'cl-note'; };
        const paint1 = () => { if (v.shot) v.shot.tick(0.01); }, live = () => { old = 0; page.beat = beat; api.shown(page); };
        const beat = (now) => { const dt = old ? min(0.08, now - old) : 0.016; old = now; if (turning) { const e = turning.to - ang, st = dt * 6.2 * Math.sign(turning.to); ang = abs(e) <= abs(st) ? turning.to : ang + st; if (ang === turning.to) { turnCube(C, turning.m); turning = null; ang = 0; at += done1; if (at >= N) { api.setDone(); page.solved = true; plays = false; run.textContent = '▶️ Play'; api.sfx('upgrade'); spin = api.calm() ? 0 : 3.4; } say(); if (plays && at < N) step(1); } } else if (spin > 0) { spin -= dt; yaw += dt * 1.85; } else page.beat = null; };
        let done1 = 1; const step = (d) => { if (turning || (d > 0 ? at >= N : at <= 0)) return; const m = d > 0 ? p.moves[at] : undoMove(p.moves[at - 1]), [ax, l, s] = TURNS6[m[0]], q = (m[1] === '2' ? 2 : m[1] === "'" ? -1 : 1) * s; done1 = d; turning = { m, ax, l, to: q * PI / 2 }; ang = 0; spin = 0; api.sfx('ui'); say(); live(); };
        const go = (n) => { if (turning) return; n = max(0, min(N, n)); plays = false; run.textContent = '▶️ Play'; while (at < n) { turnCube(C, p.moves[at]); at++; } while (at > n) { at--; turnCube(C, undoMove(p.moves[at])); } if (at >= N) { api.setDone(); page.solved = true; } say(); paint1(); };
        const run = api.button('cb-btn cl-go', '▶️ Play', 'Show all moves', () => { if (plays) { plays = false; run.textContent = '▶️ Play'; return; } if (at >= N) go(0); plays = true; run.textContent = '⏸ Stop'; step(1); });
        v.addEventListener('pointerdown', (e) => { hold = [e.clientX, e.clientY]; spin = 0; if (v.setPointerCapture && e.pointerId !== undefined) try { v.setPointerCapture(e.pointerId); } catch (_) { /* no matter */ } }); v.addEventListener('pointermove', (e) => { if (!hold) return; yaw += (e.clientX - hold[0]) * 0.011; pit = max(-1.45, min(1.45, pit + (e.clientY - hold[1]) * 0.011)); hold = [e.clientX, e.clientY]; if (!page.beat) paint1(); }); for (const k of ['pointerup', 'pointercancel']) v.addEventListener(k, () => { hold = null; });
        foot.append(api.button('cb-btn', '⏮', 'Back to the solved cube', () => go(0)), api.button('cb-btn', '◀ Move', 'One move back', () => { plays = false; run.textContent = '▶️ Play'; step(-1); }), run, api.button('cb-btn', 'Move ▶', 'One move forward', () => { plays = false; run.textContent = '▶️ Play'; step(1); })); const pair1 = api.el('div', 'cl-withnet'); pair1.append(v, net); box.append(api.el('h3', '', `${p.no}. ${p.title}`), pair1, chips, note, foot); page.classList.add('cb-live'); say(); page.stop = () => { page.beat = null; plays = false; }; page.cube = { C, goal, go, step, get at() { return at; }, stickers: () => stickersOf(C), get turning() { return turning; } };
    };
    // ---------- Number magic 1: "I know your number!" Every trick is a row of steps with a function, so that a robot can prove it ----------
    const digitsOf = (n) => String(n).split('').map(Number), backwards = (n, k) => +String(n).padStart(k || 0, '0').split('').reverse().join(''), addUp = (l) => l.reduce((a, b) => a + b, 0), MONTHS = words('January February March April May June July August September October November December');
    const HOARD = 'cookie,cookies,cookie,f|gold coin,gold coins,coin,t|frog,frogs,frog,l|balloon,balloons,balloon,t|egg,eggs,egg,f|star,stars,star,t|penguin,penguins,penguin,l|toy car,toy cars,toycar,t|strawberry,strawberries,strawberry,f|duck,ducks,duck,l|pumpkin,pumpkins,pumpkin,f|sock,socks,sock,t|key,keys,key,t|gem,gems,gem,t|mushroom,mushrooms,mushroom,f|banana,bananas,banana,f|robot,robots,robot,l|donut,donuts,donut,f|crab,crabs,crab,l|candy,candies,candy,f|shell,shells,shell,t|snowball,snowballs,snowball,t|bee,bees,bee,l|teddy,teddies,teddy,t|pizza,pizzas,wholepizza,f|dragon,dragons,dragon,l|monster,monsters,monster,l|apple,apples,apple,f|cat,cats,cat,l|snail,snails,snail,l|taco,tacos,taco,f|rocket,rockets,rocket,t|ghost,ghosts,ghost,l|cupcake,cupcakes,cupcake,f|book,books,book,t|monkey,monkeys,monkey,l|carrot,carrots,carrot,f|ball,balls,ball,t|alien,aliens,alien,l|cherry,cherries,cherry,f|feather,feathers,feather,t|octopus,octopuses,octopus,l|lollipop,lollipops,lollipop,f|bell,bells,bell,t|hamster,hamsters,hamster,l|pancake,pancakes,pancakes,f|medal,medals,medal,t|pirate,pirates,man:pirate,l|muffin,muffins,cupcake,f|flower,flowers,flower,t'.split('|').map((q) => q.split(','));
    const TALE = {
        l: { d: ['Every ONE brings a friend.', 'A magic mirror makes a twin for every ONE.', 'Every ONE phones another ONE, and it comes.'], t: ['Every ONE brings two friends.', 'Every ONE comes back with two cousins.'], p: ['NUM more MANY arrive on a bus.', 'NUM MANY jump out of a cake.', 'NUM more MANY want to play, too.', 'NUM MANY come down the chimney.'], m: ['NUM MANY go home to sleep.', 'NUM MANY hide under your bed. Do not count them.', 'NUM MANY fly to the moon.'], h: ['Half of the MANY fall asleep. Count only the others.', 'Half of the MANY go to the beach.'], q: ['The MANY make three equal teams. Look only at one team.', 'Only every third ONE stays.'], f: ['As many MANY as at the start say goodbye.', 'Send away as many MANY as you thought of at the start.'] },
        f: { d: ['A magic oven makes two times as many MANY.', 'Your grandma sees your MANY and gives you the same number again.'], t: ['A magic oven makes three times as many MANY.', 'A wizard says: three times as many MANY!'], p: ['Grandma gives you NUM more MANY.', 'You find NUM more MANY in the fridge.', 'NUM MANY fall from the sky.'], m: ['A hungry dog eats NUM MANY.', 'You give NUM MANY to your teacher.', 'A dragon steals NUM MANY.'], h: ['Give half of your MANY to your best friend.', 'A monster eats half of the MANY.'], q: ['Make three equal heaps of MANY. Keep only one heap.', 'Two friends come. Share: everybody gets the same.'], f: ['Now eat as many MANY as you had at the start.', 'Give away as many MANY as you thought of at the start.'] },
        t: { d: ['A magic box makes two times as many MANY.', 'Your best friend gives you as many MANY as you have.'], t: ['A magic box makes three times as many MANY.', 'A fairy says: three times as many MANY!'], p: ['You find NUM more MANY under the sofa.', 'A parcel comes with NUM more MANY.', 'You win NUM more MANY.'], m: ['You lose NUM MANY on the way to school.', 'A cheeky bird steals NUM MANY.', 'NUM MANY roll into a hole.'], h: ['Give half of your MANY to a friend.', 'Half of the MANY fall into the lake.'], q: ['Make three equal heaps of MANY. Keep only one heap.', 'Two of three MANY are only a dream. Keep every third one.'], f: ['Put as many MANY back as you had at the start.', 'Give away as many MANY as you thought of at the start.'] },
    }, OPS = { d: ['× 2', (v) => v * 2], t: ['× 3', (v) => v * 3], h: ['÷ 2', (v) => v / 2], q: ['÷ 3', (v) => v / 3] };
    // a story trick: state = bags * a + b; at the end no bag is left
    function storyTrick(r, long) { for (;;) { let a = 1, b = 0; const ops = [], n = long ? int(r, 6, 8) : int(r, 4, 6); for (let k = 0; k < n; k++) { const can = [], last = ops.length ? ops[ops.length - 1][0] : '-'; if (a < 5 && !'dh'.includes(last)) can.push('d', 'd'); if (a && a < 3 && !'tq'.includes(last)) can.push('t'); if (!'pm'.includes(last)) can.push('p', 'p'); if (b + a > 4 && !'pm'.includes(last)) can.push('m'); if (a % 2 === 0 && b % 2 === 0 && a + b > 2 && last !== 'd') can.push('h', 'h', 'h'); if (a % 3 === 0 && b % 3 === 0 && last !== 't') can.push('q', 'q', 'q'); if (a && last !== 'f' && k > 1) can.push('f'); if (!can.length) break; const o = pick(r, can); if (o === 'd') { a *= 2; b *= 2; } else if (o === 't') { a *= 3; b *= 3; } else if (o === 'h') { a /= 2; b /= 2; } else if (o === 'q') { a /= 3; b /= 3; } else if (o === 'f') a -= 1; if (o === 'p') { const z = int(r, 2, 12); b += z; ops.push(['p', z, a, b]); } else if (o === 'm') { const z = int(r, 2, min(12, b + a - 1)); b -= z; ops.push(['m', z, a, b]); } else ops.push([o, 0, a, b]); if (!a) break; } if (a || b < 1 || b > 30 || ops.length < 4 || !ops.some((o) => 'dt'.includes(o[0])) || !ops.some((o) => 'hq'.includes(o[0])) || ops.some((o) => o[3] < 0 && o[2] + o[3] < 0)) continue; return ops; } }
    const bags = (a, b) => `${a ? '🎒'.repeat(a) : ''}${a && b ? (b < 0 ? ' − ' : ' + ') : ''}${b || !a ? abs(b) : ''}`;
    const LETTERS = [[words('ant bear cat duck elephant fox goat horse monkey owl penguin rabbit'), 'an animal'], [words('apple banana cake donut egg fries grapes hotdog lemon mushroom onion pizza'), 'something to eat'], [words('alien bat crab dragon eagle frog ghost hippo lobster mouse panda raccoon'), 'a creature']], NICENAME = { hotdog: 'hot dog', polarbear: 'polar bear', wholepizza: 'pizza', toycar: 'car', airballoon: 'air balloon', friedegg: 'fried egg', magiclamp: 'magic lamp', plane: 'airplane', bigegg: 'giant egg', bluebird: 'bluebird' }, wordOf = (s) => NICENAME[s] || s.replace(/^.*:/, '');
    const TWOS = [['your age', 'the coins in your money box (less than 100)', (a, b) => `You are ${a} years old, and you have ${b} coins in your money box!`], ['the number of your house (less than 100)', 'your age', (a, b) => `You live at number ${a}, and you are ${b} years old!`], ['the age of your teacher (just guess it)', 'the number of children in your class', (a, b) => `You think that your teacher is ${a}, and there are ${b} children in your class!`], ['your lucky number from 1 to 99', 'the number of your pets', (a, b) => `Your lucky number is ${a}, and you have ${b === 1 ? 'one pet' : `${b} pets`}!`], ['the age of your mother or father', 'your own age', (a, b) => `One of your parents is ${a}, and you are ${b} years old!`], ['how many teeth you have (count them with your tongue)', 'how many cookies you can eat', (a, b) => `You have ${a} teeth and room for ${b === 1 ? 'one cookie' : `${b} cookies`}!`], ['how many books you have in your room (less than 100)', 'your shoe size', (a, b) => `There are ${a} books in your room, and your shoe size is ${b}!`], ['any number from 1 to 99', 'how many monsters live under your bed', (a, b) => `Your number is ${a}, and ${b === 1 ? 'one monster lives' : `${b} monsters live`} under your bed!`]];
    const THREES = [['the first die', 'the second die', 'the third die', 'Roll three dice, but do not show me!', 1, 6, (a, b, c) => `Your dice show ${a}, ${b} and ${c}!`], ['your favourite digit', 'the number of your brothers and sisters', 'the number of your pets', 'You need three small numbers, all less than 10.', 0, 9, (a, b, c) => `Your favourite digit is ${a}, you have ${b === 1 ? 'one brother or sister' : `${b} brothers and sisters`} and ${c === 1 ? 'one pet' : `${c} pets`}!`], ['your first digit', 'your second digit', 'your third digit', 'Think of three digits for a secret door code, like 4-0-7.', 0, 9, (a, b, c) => `The door opens with ${a} - ${b} - ${c}!`], ['the scoops of ice cream', 'the scoops of your friend', 'the scoops of your teacher', 'You all eat ice cream, from 0 to 9 scoops.', 0, 9, (a, b, c) => `You eat ${a}, your friend ${b} and your teacher ${c}!`], ['the hour when you get up', 'the number of your lamps', 'the number of spoons in your cocoa', 'Think of your morning. All numbers are less than 10.', 0, 9, (a, b, c) => `You get up at ${a}, have ${b === 1 ? 'one lamp' : `${b} lamps`} and take ${c === 1 ? 'one spoon' : `${c} spoons`}!`]];
    const HUNDRED = [[2, 50], [4, 25], [5, 20], [10, 10], [20, 5], [25, 4], [50, 2]], SMALLNUM = words('no one two three four five six seven eight nine ten');
    // every kind: make(r, k) -> { title, first, start(r) = a secret state, steps: [[text, sum, f(value, state)]], end: value | null, last: text(value, state) , read(value) for the typed ones, why }
    const MAGIC1 = {
        story: (r, k) => { const q = HOARD[k % HOARD.length], T = TALE[q[3]], ops = storyTrick(r, k > 24), end = ops[ops.length - 1][3], seen = {}, say = (o, n) => { const l = T[o]; seen[o] = seen[o] === undefined ? int(r, 0, l.length - 1) : (seen[o] + 1) % l.length; return l[seen[o]].replace(/ONE/g, q[0]).replace(/MANY/g, q[1]).replace(/NUM/g, n); }; return { title: `${pick(r, words('Magic Dizzy Secret Lucky Flying Crazy Golden Sleepy Hungry Giant Tiny Lost Dancing Cheeky'))} ${q[1].replace(/(^| )[a-z]/g, (c) => c.toUpperCase())}`, first: `Think of a number from 1 to 20. That is how many ${q[1]} you have.`, start: (r2) => int(r2, 1, 20), steps: ops.map(([o, n]) => [say(o, n), o === 'p' ? `+ ${n}` : o === 'm' ? `− ${n}` : o === 'f' ? '− your number' : OPS[o][0], o === 'p' ? (v) => v + n : o === 'm' ? (v) => v - n : o === 'f' ? (v, s) => v - s : OPS[o][1]]), end, last: `Now you have exactly ${end} ${end === 1 ? q[0] : q[1]}!`, sticker: q[2], why: ['A bag stands for your number, whatever it is:', ...ops.map(([o, n, a, b]) => `${o === 'p' ? `+ ${n}` : o === 'm' ? `− ${n}` : o === 'f' ? '− 🎒' : OPS[o][0]}  →  ${bags(a, b)}`), 'At the end no bag is left. So it works with every number!'] }; },
        nine: (r, k) => { const z = 1 + k % 8, [list, what] = LETTERS[k % 3], w = list[8 - z]; return { title: `The Secret Letter ${k + 1}`, first: 'Think of a number from 2 to 10.', start: (r2) => int(r2, 2, 10), steps: [['Multiply it by 9.', '× 9', (v) => v * 9], ['Add the digits of the result (like 45: 4 + 5).', 'add digits', (v) => addUp(digitsOf(v))], [`Take away ${z}.`, `− ${z}`, (v) => v - z], ['Count in the alphabet: 1 = A, 2 = B, 3 = C and so on. You get a letter.', '1 = A', (v) => v], [`Look for ${what} with this letter, and think of it hard!`, 'A B C', (v) => v]], pictures: list, end: 9 - z, last: `I see … a ${wordOf(w).toUpperCase()}!`.replace(/a ([AEIO])/, 'an $1'), sticker: w, why: ['9, 18, 27, 36, 45 … The digits of all these numbers make 9 together!', `So everybody has 9, and after "take away ${z}" everybody has ${9 - z}. That is the letter ${'ABCDEFGHI'[8 - z]}.`, `And in my list only one name begins with ${'ABCDEFGHI'[8 - z]}: ${wordOf(w)}.`] }; },
        turn: (r, k) => { const T = [[1089, 'The Number 1089', []], [1000, 'One Thousand', [['Take away 89.', '− 89', (v) => v - 89]]], [18, 'The Lucky Eighteen', [['Add the digits of the result.', 'add digits', (v) => addUp(digitsOf(v))]]], [121, 'The Mirror Number', [['Divide by 9.', '÷ 9', (v) => v / 9]]], [99, 'Ninety-Nine', [['Divide by 11.', '÷ 11', (v) => v / 11]]], [33, 'The Same Digit Twice', [['Divide by 33.', '÷ 33', (v) => v / 33]]], [1100, 'Eleven Hundred', [['Add 11.', '+ 11', (v) => v + 11]]], [363, 'The Number That Reads Both Ways', [['Divide by 3.', '÷ 3', (v) => v / 3]]]][k % 8]; return { title: T[1], first: 'Write down a number with three digits. The first digit must be at least 2 more than the last one, like 742.', start: (r2) => { for (;;) { const n = int(r2, 201, 999), [a, , c] = digitsOf(n); if (a - c > 1) return n; } }, steps: [['Write it backwards below. Take the small number away from the big one.', '742 − 247', (v) => v - backwards(v, 3)], ['Write the result backwards, too. Now ADD both numbers.', '495 + 594', (v) => v + backwards(v, 3)], ...T[2]], end: T[0], last: `Your result is ${T[0]}!`, sticker: 'magiclamp', why: ['After "take away" there is always a 9 in the middle, and the first and the last digit make 9 together: 198, 297, 396, 495, 594, 693, 792 or 891.', 'Turn such a number around and add: 198 + 891 = 1089, 297 + 792 = 1089, 396 + 693 = 1089 … Always 1089!'] }; },
        same: (r, k) => { const [end, t, f, name] = [[37, '', null, 'Three Equal Digits'], [40, 'Add 3.', (v) => v + 3, 'The Round Number'], [7, 'Take away 30.', (v) => v - 30, 'The Seven in the Hat'], [100, 'Add 63.', (v) => v + 63, 'One Hundred Rabbits']][k % 4]; return { title: name, first: 'Write the same digit three times, like 444. (Not 000!)', start: (r2) => int(r2, 1, 9) * 111, steps: [['Add the three digits (4 + 4 + 4), and remember the sum. Then divide your big number by this sum.', '444 ÷ 12', (v) => v / addUp(digitsOf(v))], ...(f ? [[t, t.replace(/^Add /, '+ ').replace(/^Take away /, '− ').replace('.', ''), f]] : [])], end, last: `You have ${end}!`, sticker: 'gem', why: ['444 is 4 × 111, and the sum 4 + 4 + 4 is 4 × 3.', 'The 4 falls out, and 111 ÷ 3 = 37 stays. It is the same with every digit.'] }; },
        three: (r, k) => { const big1 = k % 2 === 1, z = [0, 0, 2, 22][k % 4], end = (big1 ? 222 : 22) - z; return { title: ['Three Small Digits', 'Six Long Numbers', 'The Number Factory', 'Two Hundred Eggs'][k % 4], first: `Think of three different digits, but no 0. (Like ${big1 ? '1, 2 and 5' : '1, 3 and 4'}.)`, start: (r2) => shuffle(r2, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3), steps: [[big1 ? 'Build all six numbers with these three digits (125, 152, 215, 251, 512, 521). Add them all.' : 'Build all six numbers with two of them (13, 14, 31, 34, 41, 43). Add them all.', 'add six', (v, s) => { let n = 0; for (const a of s) for (const b of s) if (a !== b) { if (!big1) n += a * 10 + b; else for (const c of s) if (c !== a && c !== b) n += a * 100 + b * 10 + c; } return n; }], ['Divide the result by the sum of your three digits.', '÷ sum', (v, s) => v / addUp(s)], ...(z ? [[`Take away ${z}.`, `− ${z}`, (v) => v - z]] : [])], end, last: `I hear a number … it is ${end}!`, sticker: 'magiclamp', why: big1 ? ['Every digit stands two times in front, two times in the middle and two times at the end.', 'So all six numbers together are 222 times the sum of your digits. Divide by the sum, and 222 stays.'] : ['Every digit stands two times in front (worth 20) and two times at the end (worth 2).', 'So all six numbers together are 22 times the sum of your digits. Divide by the sum, and 22 stays.'] }; },
        pair: (r, k) => { const plus = k % 2 === 1, z = [0, 0, 5, 4][k % 4], end = (plus ? 11 : 9) - z; return { title: ['The Turned Number', 'The Soccer Team', 'Four in the Hat', 'The Lucky Seven'][k % 4], first: 'Think of a number with two different digits, like 72.', start: (r2) => { for (;;) { const n = int(r2, 12, 98); if (n % 10 !== floor(n / 10) && n % 10) return n; } }, steps: [plus ? ['Turn the digits around (72 → 27), and ADD both numbers.', '72 + 27', (v) => v + backwards(v, 2)] : ['Turn the digits around (72 → 27). Take the small number away from the big one.', '72 − 27', (v) => abs(v - backwards(v, 2))], [plus ? 'Divide by the sum of your two digits (7 + 2).' : 'Divide by the difference of your two digits (7 − 2).', plus ? '÷ 9' : '÷ 5', (v, s) => v / (plus ? addUp(digitsOf(s)) : abs(floor(s / 10) - s % 10))], ...(z ? [[`Take away ${z}.`, `− ${z}`, (v) => v - z]] : [])], end, last: plus && !z ? 'You have 11, a whole soccer team!' : `You have ${end}!`, sticker: plus && !z ? 'football' : 'star', why: plus ? ['72 = 7 × 10 + 2, and 27 = 2 × 10 + 7. Together that is 7 × 11 + 2 × 11.', 'So the sum is always 11 times the sum of the digits.'] : ['72 = 7 × 10 + 2, and 27 = 2 × 10 + 7. The difference is 7 × 9 − 2 × 9.', 'So it is always 9 times the difference of the digits.'] }; },
        twin: (r, k) => { const two = k % 2 === 1, all = shuffle(r, two ? [3, 7, 13, 37] : [7, 11, 13]), keep = k % 3 === 2 ? 0 : all.pop(), q = all.map((n) => [`Divide by ${n}.`, `÷ ${n}`, (v) => v / n]); const own = [`Divide by the number with ${two ? 'two' : 'three'} digits that you thought of.`, '÷ your number', (v, s) => v / s]; return { title: ['The Number with an Echo', 'Three in a Row', 'Back to the Start', 'Hello, Hello, Hello', 'The Echo in the Cave', 'The Way Home'][k % 6], first: two ? 'Think of a number with two digits, like 58. (Take a calculator!)' : 'Think of a number with three digits, like 583. (Take a calculator!)', start: (r2) => (two ? int(r2, 10, 99) : int(r2, 100, 999)), steps: [[two ? 'Write it three times in a row: 585858.' : 'Write it two times in a row: 583583.', two ? '585858' : '583583', (v) => v * (two ? 10101 : 1001)], ...q, ...(keep ? [own] : [])], end: keep || null, last: keep ? `Now you have ${keep}!` : 'You are back at your own number!', same: !keep, sticker: 'magiclamp', why: two ? ['Writing a number like 58 three times in a row is the same as × 10101.', '10101 = 3 × 7 × 13 × 37. So you only take away again what the echo has brought.'] : ['Writing a number like 583 two times in a row is the same as × 1001.', '1001 = 7 × 11 × 13. So you only take away again what the echo has brought.'] }; },
        around: (r, k) => { const m = 1 + k % 3; return { title: ['The Two Neighbours', 'Neighbours of the Neighbours', 'Three Doors Away'][k % 3], first: `Think of a number from ${m + 1} to 12.`, start: (r2) => int(r2, m + 1, 12), steps: [['Multiply your number by itself (5 × 5), and remember the result.', '5 × 5', (v) => v * v], [`Take the two numbers that are ${m} away from yours (from 5: ${5 - m} and ${5 + m}), and multiply them.`, `${5 - m} × ${5 + m}`, (v, s) => (s - m) * (s + m)], ['Take the small result away from the big one.', '−', (v, s) => s * s - v]], end: m * m, last: `The difference is ${m * m}!`, sticker: 'star', why: [`Make a square of dots, 5 × 5. Take ${m === 1 ? 'one row' : `${m} rows`} away and put ${m === 1 ? 'it' : 'them'} at the side.`, `Now it is ${5 - m} × ${5 + m}, but ${m * m === 1 ? 'one dot has' : `${m * m} dots have`} no place. It is always ${m * m}, however big the square is.`] }; },
        row: (r, k) => { const n = [3, 5, 7][k % 3], e = (n - 1) / 2, c = [0, 6, 0, 5][k % 4]; return { title: ['Three Ducks in a Row', 'Five Ducks in a Row', 'Seven Ducks in a Row', 'Three Frogs in a Row', 'Five Frogs in a Row'][k % 5], first: `Think of ${SMALLNUM[n]} numbers that follow each other, like ${[4, 5, 6, 7, 8, 9, 10].slice(0, n).join(', ')}.`, start: (r2) => int(r2, 1, 20), steps: [['Add them all.', 'add', (v) => n * v + n * e], [`Divide by ${n}.`, `÷ ${n}`, (v) => v / n], ['Take away the smallest of your numbers.', '− smallest', (v, s) => v - s], ...(c ? [[`Add ${c}.`, `+ ${c}`, (v) => v + c]] : [])], end: e + c, last: `You have ${e + c} now!`, sticker: 'duck', why: [`The sum of ${n} numbers in a row is always ${n} times the number in the middle.`, `The one in the middle is ${e} more than the smallest. So ${e} stays${c ? `, and ${c} more make ${e + c}` : ''}.`] }; },
        next: (r, k) => { const c = 2 * int(r, 1, 12) + 1; return { title: ['The Next Door', 'The Big Brother Number', 'One Step Further', 'The Number Ladder'][k % 4], first: 'Think of any number.', start: (r2) => int(r2, 1, 50), steps: [['Add the next number (if you have 7, add 8).', '+ next', (v) => v + v + 1], [`Add ${c}.`, `+ ${c}`, (v) => v + c], ['Take half of it.', '÷ 2', (v) => v / 2], ['Take away the number that you thought of.', '− your number', (v, s) => v - s]], end: (c + 1) / 2, last: `I can see it in your eyes: ${(c + 1) / 2}!`, sticker: 'ladder', why: ['Your number and the next number are two bags and 1.', `Add ${c}: two bags and ${c + 1}. Half of it: one bag and ${(c + 1) / 2}. Take the bag away, and ${(c + 1) / 2} stays.`] }; },
        // ----- the player types the result, and the magician knows everything -----
        two: (r, k) => { const [A, B, f] = TWOS[k % TWOS.length], [p1, q1] = pick(r, HUNDRED), c = int(r, 2, 9); return { title: ['Your Age and Your Coins', 'Your House', 'The Teacher Trick', 'Pets and Luck', 'The Family Trick', 'Teeth and Cookies', 'Books and Shoes', 'The Monster Counter'][k % 8], first: `Think of ${A}. Take a calculator, and type the number.`, start: (r2) => [int(r2, 1, 99), int(r2, 0, 99)], value: (s) => s[0], steps: [[`Multiply it by ${p1}.`, `× ${p1}`, (v) => v * p1], [`Add ${c}.`, `+ ${c}`, (v) => v + c], [`Multiply it by ${q1}.`, `× ${q1}`, (v) => v * q1], [`Now add ${B}.`, '+ second secret', (v, s) => v + s[1]]], read: (v) => { const n = v - c * q1; return n < 100 || n > 9999 ? null : f(floor(n / 100), n % 100); }, last: (s) => f(...s), why: [`× ${p1} and × ${q1} together are × 100. So your first number moves two places to the left, and there is room for the second one.`, `Only ${c * q1} is too much (that is ${c} × ${q1}). I take it away in my head and read: first number, second number!`] }; },
        birth: (r, k) => { const A = int(r, 2, 9), B = int(r, 2, 9), [p1, q1, t1] = [[5, 4, 5], [2, 5, 10], [4, 5, 5], [10, 2, 5], [5, 2, 10], [2, 10, 5]][k % 6], off = (A * q1 + B) * t1; return { title: ['The Birthday Machine', 'When Is the Party?', 'The Cake Calendar', 'The Birthday Detective', 'A Present in Time', 'The Candle Question'][k % 6], first: 'Take the month of your birthday as a number (January = 1, December = 12). Take a calculator.', start: (r2) => [int(r2, 1, 12), int(r2, 1, 28)], value: (s) => s[0], steps: [[`Multiply it by ${p1}.`, `× ${p1}`, (v) => v * p1], [`Add ${A}.`, `+ ${A}`, (v) => v + A], [`Multiply it by ${q1}.`, `× ${q1}`, (v) => v * q1], [`Add ${B}.`, `+ ${B}`, (v) => v + B], [`Multiply it by ${t1}.`, `× ${t1}`, (v) => v * t1], ['Now add the day of your birthday (1 to 31).', '+ day', (v, s) => v + s[1]]], read: (v) => { const n = v - off, m = floor(n / 100), d = n % 100; return n < 101 || m > 12 || d < 1 || d > 31 ? null : `Your birthday is on ${d} ${MONTHS[m - 1]}! 🎂`; }, last: ([m, d]) => `Your birthday is on ${d} ${MONTHS[m - 1]}! 🎂`, why: [`${p1} × ${q1} × ${t1} = 100. So the month moves two places to the left, and the day fits behind it.`, `The two numbers that you add on the way make ${off} too much. I take ${off} away in my head. That is all!`] }; },
        trio: (r, k) => { const [A, B, C, f0, lo, hi, f] = THREES[k % THREES.length], c = int(r, 2, 9); return { title: ['Three Secret Dice', 'Digits, Brothers, Pets', 'The Door Code', 'The Ice Cream Oracle', 'Your Morning'][k % 5], first: f0, start: (r2) => [int(r2, lo, hi), int(r2, lo, hi), int(r2, lo, hi)], value: (s) => s[0], steps: [[`Begin with ${A}. Multiply it by 2.`, '× 2', (v) => v * 2], [`Add ${c}.`, `+ ${c}`, (v) => v + c], ['Multiply it by 5.', '× 5', (v) => v * 5], [`Add ${B}.`, '+ second', (v, s) => v + s[1]], ['Multiply it by 10.', '× 10', (v) => v * 10], [`Add ${C}.`, '+ third', (v, s) => v + s[2]]], read: (v) => { const n = v - c * 50, d = [floor(n / 100), floor(n / 10) % 10, n % 10]; return n < 0 || n > 999 || d.some((q) => q < lo || q > hi) ? null : f(...d); }, last: (s) => f(...s), why: ['The first number is taken × 2 × 5 × 10 = × 100, the second one × 10, the third one stays.', `So they stand side by side. I only take away ${c * 50}, and I can read them.`] }; },
        domino: (r, k) => { const c = int(r, 2, 9), D = k % 2; return { title: ['The Domino Whisperer', 'Two Dice in the Dark', 'The Domino in the Pocket', 'The Dice Under the Cup'][k % 4], first: D ? 'Roll two dice, and hide them well!' : 'Take a domino, and hide it well! (Or draw one.)', start: (r2) => [int(r2, D, 6), int(r2, D, 6)], value: (s) => s[0], steps: [[`Take ${D ? 'one of the dice' : 'one half'}. Multiply the number by 5.`, '× 5', (v) => v * 5], [`Add ${c}.`, `+ ${c}`, (v) => v + c], ['Multiply it by 2.', '× 2', (v) => v * 2], [`Add the number of ${D ? 'the other dice' : 'the other half'}.`, '+ other', (v, s) => v + s[1]]], read: (v) => { const n = v - 2 * c, a = floor(n / 10), b = n % 10; return n < 0 || a > 6 || b > 6 || a < D || b < D ? null : `You have ${a} and ${b}!`; }, last: ([a, b]) => `You have ${a} and ${b}!`, why: ['× 5 and × 2 together are × 10. So the first number stands in front of the second one.', `Only ${2 * c} is too much. Take it away: from ${30 + 2 * c + 4} to 34, that is 3 and 4!`] }; },
        nines: (r, k) => ({ title: ['Odd or Even, I Know It', 'The Broken Calculator'][k % 2], first: 'Think of a number from 1 to 50.', start: (r2) => int(r2, 1, 50), steps: [['Multiply it by 3.', '× 3', (v) => v * 3], ['If the result is an odd number, add 1. If it is even, do nothing.', 'odd? + 1', (v) => v + v % 2], ['Take half of it.', '÷ 2', (v) => v / 2], ['Multiply it by 3 again.', '× 3', (v) => v * 3]], read: (v) => (v < 1 || (v % 9 && v % 9 !== 6) || v > 231 ? null : `You thought of ${2 * floor(v / 9) + (v % 9 ? 1 : 0)}!`), last: (s) => `You thought of ${s}!`, why: ['I see how many times 9 fits into your result, and take that times 2.', 'If something is left over, your number was odd: I add 1. Example: 42 = 4 × 9 + 6, so it is 4 × 2 + 1 = 9.'] }),
    };
    // ---------- Number magic 2: the magician on the page, and the mind reader ----------
    const MAGES = ['rabbit:wizard', 'owl:wizard', 'cat:party', 'fox:wizard', 'penguin:wizard', 'girl:witch', 'frog:crown', 'bear:wizard', 'boy:wizard', 'monkey:turban', 'raccoon:wizard', 'grandpa:wizard', 'alien:party', 'robot:wizard', 'mouse:witch'], MAGICSETS = words('stage circus castlehall library toyroom classroom livingroom cave'), stickOf = (s, px) => { const [n, hat] = s.split(':'); return stick(n, px, hat ? { hat } : undefined); };
    function magicFrame(page, p, api) {
        const box = api.inside('cl-magicpage'), [kind, hat] = MAGES[p.no % MAGES.length].split(':'), scene = p.duel ? (pose, face, fx = []) => ({ set: p.set, seed: p.no, air: 0.02, who: [{ id: 'm', kind: p.duel, pose: pose === 'cheer' ? 'jump' : 'think', face: pose === 'cheer' ? 'laugh' : 'smug', at: 'l', hat: 'headband' }, { id: 'n', kind: 'robot', pose: 'hold', face: pose === 'cheer' ? 'shock' : 'proud', item: 'computer', at: 'r' }], things: [], fx: fx.map((name) => ({ name, on: 'm' })) }) : (pose, face, fx = [], things = []) => ({ set: p.set, seed: p.no, air: 0.02, shot: 'close', who: [{ id: 'm', kind, pose, face, hat, item: 'wand', at: 'c', wear: { cape: true } }], things, fx: fx.map((name) => ({ name, on: 'm' })) }), v = api.pic(scene('show', 'smug', ['sparkle']), [], ''), desk = api.el('div', 'cl-desk'), say = api.el('p', 'cl-speech'), room = api.el('div', 'cl-box cl-play'), foot = api.el('div', 'cl-foot'), note = api.el('p', 'cl-note', '');
        note.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite'); desk.append(say, room); box.append(api.el('h3', '', `${p.no}. ${p.title}`), v, desk, foot); page.classList.add('cb-live'); let keys = null; page.keys = (ev) => Boolean(keys && keys(ev));
        const M = { box, v, say, room, foot, note, tell(s) { say.textContent = s; }, mood(...a) { v.scene = scene(...a); v.done = ''; api.paint(v); }, clear() { keys = null; room.replaceChildren(); }, on(f) { keys = f; },
            win() { page.solved = true; api.setDone(); if (M.how) M.how.hidden = false; }, done(text, sticker) { M.win(); api.sfx('upgrade'); M.clear(); M.tell(text); say.classList.add('cl-tada'); M.mood('cheer', 'laugh', ['confetti']); if (sticker) { const b = api.el('div', 'cl-big'); b.append(typeof sticker === 'string' ? stickOf(sticker, 220) : sticker); room.append(b); } }, calm() { say.classList.remove('cl-tada'); },
            list(lines, cls) { const l = api.el('ul', `cl-clues ${cls || ''}`); for (const t of lines) l.append(api.el('li', '', t)); room.append(l); return l; }, row(cls) { const e = api.el('div', `cl-row ${cls || ''}`); room.append(e); return e; },
            // number keys: ok(n) returns a text when the number cannot be right
            pad(len, label, ok) { let t = ''; const w = api.el('div', 'cl-padnum'), o = api.el('output', 'cl-shown1', '…'), hit = (k) => { if (k === 'ok') { if (!t) return; const s = ok(+t, t); if (s) { M.tell(s); t = ''; o.textContent = '…'; api.sfx('hit'); } return; } t = k === 'del' ? t.slice(0, -1) : (t + k).slice(0, len); o.textContent = t || '…'; api.sfx('ui'); }; o.setAttribute('aria-label', label); w.append(o); for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok']) { const b = api.button(`cl-key ${k === 'ok' ? 'cl-okkey' : ''}`, k === 'del' ? '⌫' : k === 'ok' ? '✔' : k, k === 'del' ? 'Delete' : k === 'ok' ? 'Ready' : k, () => hit(k)); w.append(b); } room.append(w); keys = (ev) => { if (/^[0-9]$/.test(ev.key)) hit(ev.key); else if (ev.key === 'Backspace') hit('del'); else if (ev.key === 'Enter') hit('ok'); else return false; return true; }; return { hit, type(n) { for (const c of String(n)) hit(c); hit('ok'); } }; } };
        foot.append(note); return M;
    }
    const runSteps = (d, s) => { let v = d.value ? d.value(s) : s; return d.steps.map(([, , f]) => { v = f(v, s); return v; }); };
    SHOW.steps = (page, p, api) => {
        const d = p.d, M = magicFrame(page, p, api), N = d.steps.length; let at = -1, over = false;
        const next = api.button('cb-btn cl-go', 'Next ▶', 'Next step', () => go(at + 1)), back = api.button('cb-btn', '◀', 'One step back', () => go(at - 1)), how = api.button('cb-btn', '🤔 How?', 'How does it work?', () => { M.clear(); M.calm(); M.tell('The secret of this trick'); M.list(d.why, 'cl-why'); how.hidden = true; look.hidden = false; }), look = api.button('cb-btn', '🔎 Example', 'Count it with an example', () => example()), again = api.button('cb-btn', '↺ Again', 'Once more', () => go(-1));
        let ex = null; const example = (s) => { if (s === undefined) { const r = rng(floor(p.no * 77 + (ex === null ? 0 : 1 + hash(String(ex)) % 999))); ex = d.start(r); } else ex = s; M.clear(); M.calm(); M.tell(`Example: ${Array.isArray(ex) ? ex.join(' and ') : ex}`); const vals = runSteps(d, ex), l = M.list(d.steps.map(([, sum], i) => `${sum}  →  ${vals[i]}`), 'cl-why'); if (d.end === null || d.read) l.append(api.el('li', 'cl-yes', d.read ? d.read(vals[N - 1]) : d.last)); const row = M.row(); if (typeof ex === 'number' && ex <= 50) { if (ex > 2) row.append(api.button('cl-opt', '−', 'Smaller number', () => example(ex - 1))); if (ex < (d.top || 10)) row.append(api.button('cl-opt', '+', 'Bigger number', () => example(ex + 1))); } else row.append(api.button('cl-opt', '🎲', 'Another example', () => example())); how.hidden = false; };
        const finish = (text) => { over = true; M.done(text, d.sticker || 'magiclamp'); next.hidden = back.hidden = true; how.hidden = again.hidden = false; look.hidden = false; M.note.textContent = ''; };
        const go = (n) => { at = max(-1, min(N, n)); over = false; M.clear(); M.calm(); next.hidden = false; back.hidden = at < 0; how.hidden = look.hidden = again.hidden = true; M.note.textContent = at < 0 ? 'Do not say anything aloud!' : at < N ? `Step ${at + 1} of ${N}` : ''; if (at < 0) { M.tell(d.first); const b = api.el('div', 'cl-big'); b.append(stickOf(d.sticker || 'magiclamp', 200)); if (!d.pictures) M.room.append(b); if (page.solved) M.mood('show', 'smug', ['sparkle']); } else if (at < N) { M.tell(d.steps[at][0]); if (d.pictures && at === N - 1) { const g = M.row('cl-pics'); for (const w of d.pictures) { const f = api.el('figure'); f.append(stick(w, 96), api.el('figcaption', '', wordOf(w))); g.append(f); } } else M.room.append(api.el('strong', 'cl-sumbig', d.steps[at][1])); } else if (d.read) { next.hidden = true; M.tell('Type your result, and I will tell you everything!'); page.typed = M.pad(6, 'Your result', (v) => { const t = d.read(v); if (!t) return 'Hmm, this cannot be right. Please count once more!'; finish(t); return ''; }); } else { M.tell('Think of your result … I can hear it …'); finish(d.last); } if (at >= 0) api.sfx('ui'); };
        M.foot.prepend(back, again); M.foot.append(how, look, next); go(-1); page.steps = { go, next, how, look, get at() { return at; }, get over() { return over; }, say: M.say };
    };
    // ----- the mind reader -----
    const SPELL = ['cat bear snake monkey penguin elephant crocodile', 'egg cake pizza cookie popcorn broccoli chocolate', 'key drum clock guitar balloon umbrella telescope', 'bus boat train rocket bicycle plane submarine helicopter', 'bee frog panda rabbit dolphin flamingo butterfly', 'owl lion tiger spider giraffe kangaroo chameleon', 'pig deer horse turtle raccoon squirrel jellyfish', 'jam corn lemon banana sausage sandwich pineapple', 'gem bell crown candle trumpet scissors hourglass'].map(words), lettersOf = (s) => wordOf(s).replace(/[^a-z]/g, '').length;
    const GUESS = [words('cat dog bear rabbit fox pig cow horse lion tiger monkey elephant penguin owl duck frog turtle crocodile fish shark whale octopus crab bee snail butterfly dragon unicorn'), words('apple banana pear lemon orange strawberry cherry grapes watermelon pineapple carrot broccoli tomato corn egg cheese pizza burger hotdog taco fries donut cookie cake icecream lollipop popcorn sushi'), words('key clock umbrella guitar drum trumpet balloon kite ball teddy camera telescope hammer scissors candle book lightbulb bell crown sword shield map rope backpack boot sock hourglass magnet'), words('toycar bus train boat rocket ufo plane helicopter submarine bicycle skateboard sled house castle tower lighthouse volcano igloo tentt windmill star moon sun planet cloud snowflake flower cactus')];
    const ONES = words('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'), TENS = words('- - twenty thirty forty fifty sixty seventy eighty ninety'), sayNum = (n) => (n < 20 ? ONES[n] : TENS[floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '')), chainOf = (n) => { const o = [n]; while (o[o.length - 1] !== 4) o.push(sayNum(o[o.length - 1]).replace('-', '').length); return o; };
    const kaprekar = (n, k) => { const o = [], end = k === 3 ? 495 : 6174; let v = n; for (let i = 0; i < 9 && v !== end; i++) { const s = String(v).padStart(k, '0').split('').sort(), lo = +s.join(''), hi = +s.reverse().join(''); v = hi - lo; o.push([hi, lo, v]); if (!v) break; } return o; }, hail = (n) => { const o = [n]; while (o[o.length - 1] !== 1) { const v = o[o.length - 1]; o.push(v % 2 ? v * 3 + 1 : v / 2); } return o; };
    const monthGrid = (y, m) => { const first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); return { first, n }; }, MARK = { nine: [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], plus: [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]], down: [[0, -1], [0, 0], [0, 1]], five: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0]], cross: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] }, MARKNAME = { nine: 'nine days in a square', plus: 'five days like a plus sign', down: 'three days below each other', five: 'five days side by side', cross: 'five days like an X' };
    const MAGIC4 = [8, 11, 14, 1, 13, 2, 7, 12, 3, 16, 9, 6, 10, 5, 4, 15], magicSquare = (n, turn) => { let q = MAGIC4.map((v) => (v > 12 ? n - 34 + v : v)); if (turn & 4) q = q.map((_, i) => q[floor(i / 4) * 4 + 3 - i % 4]); for (let k = 0; k < (turn & 3); k++) q = q.map((_, i) => q[(3 - i % 4) * 4 + floor(i / 4)]); return q; }, LINES4 = { Rows: [0, 1, 2, 3].map((a) => [0, 1, 2, 3].map((b) => a * 4 + b)), Columns: [0, 1, 2, 3].map((a) => [0, 1, 2, 3].map((b) => b * 4 + a)), Diagonals: [[0, 5, 10, 15], [3, 6, 9, 12]], Quarters: [[0, 1, 4, 5], [2, 3, 6, 7], [8, 9, 12, 13], [10, 11, 14, 15]], Corners: [[0, 3, 12, 15]], Middle: [[5, 6, 9, 10]] };
    const picCell = (api, w, label, fn) => { const b = api.button('cl-pick', '', label, fn); b.append(stick(w, 84)); return b; };
    // every kind: make(r, k) -> data, play(d, M, api, page) builds the desk, prove(d, r) = a robot tries it: true when the magician is right
    const MIND = {
        cards: { n: ['Five Magic Cards', 'The Animal in Your Head', 'The Snack in Your Head', 'The Birthday Cards', 'Six Magic Cards', 'The Thing in Your Head', 'The Dream Journey', 'Four Quick Cards'], make(r, k) { const m = k % 8, pic1 = [1, 2, 5, 6, 7].includes(m), n = m === 4 ? 63 : m === 7 ? 15 : pic1 ? 28 : 31, list = pic1 ? shuffle(r, GUESS[{ 1: 0, 2: 1, 5: 2, 6: 3, 7: 0 }[m]]).slice(0, n) : range(n).map((i) => i + 1), bits = m === 4 ? 6 : m === 7 ? 4 : 5, code = pic1 ? shuffle(r, range(2 ** bits - 1).map((i) => i + 1)).slice(0, n) : list; return { list, bits, code, pic1, what: m === 3 ? 'the day of your birthday (1 to 31)' : pic1 ? 'one of these pictures' : `a number from 1 to ${n}`, order: range(bits).map((b) => shuffle(r, range(n).filter((i) => code[i] >> b & 1))), day: m === 3 }; }, read: (d, yes) => { const c = addUp(yes.map((y, b) => (y ? 2 ** b : 0))), i = d.code.indexOf(c); return i < 0 ? null : i; }, prove(d) { return d.list.every((_, i) => MIND.cards.read(d, d.order.map((o) => o.includes(i))) === i); },
            play(d, M, api, page) { let yes = []; const show = (i) => (d.pic1 ? picCell(api, d.list[i], wordOf(d.list[i]), () => {}) : api.el('b', 'cl-numcell', String(d.list[i]))), ask = () => { M.clear(); const b = yes.length; if (b >= d.bits) { const i = MIND.cards.read(d, yes); if (i === null) { M.tell('Hey, are you kidding me? This cannot be. Let us try again!'); const w = M.row(); w.append(api.button('cl-opt', '↺ Again', 'Again', begin)); return; } M.done(d.pic1 ? `You think of … the ${wordOf(d.list[i]).toUpperCase()}!` : d.day ? `You were born on day ${d.list[i]}!` : `You think of … ${d.list[i]}!`, d.pic1 ? d.list[i] : api.el('strong', 'cl-sumbig', String(d.list[i]))); return; } M.tell(`Card ${b + 1} of ${d.bits}. Can you see ${d.pic1 ? 'your picture' : 'your number'} here?`); const g = api.el('div', `cl-deck1 ${d.pic1 ? '' : 'cl-numdeck'}`); for (const i of d.order[b]) g.append(show(i)); M.room.append(g); const w = M.row(); w.append(api.button('cl-opt cl-yesbtn', '👍 Yes', 'Yes, it is here', () => { yes.push(true); api.sfx('ui'); ask(); }), api.button('cl-opt cl-nobtn', '👎 No', 'No, it is not here', () => { yes.push(false); api.sfx('ui'); ask(); })); }, begin = () => { yes = []; M.clear(); M.calm(); M.tell(`Think of ${d.what}. Then look at my cards.`); if (d.pic1) { const g = api.el('div', 'cl-deck1'); d.list.forEach((_, i) => g.append(show(i))); M.room.append(g); } const w = M.row(); w.append(api.button('cl-opt', '✔ I have one', 'Ready', ask)); }; begin(); page.robot = (r) => { const i = int(r, 0, d.list.length - 1); ask(); for (let b = 0; b < d.bits; b++) { yes.push(d.order[b].includes(i)); ask(); } return M.say.textContent.toLowerCase().includes(String(d.pic1 ? wordOf(d.list[i]) : d.list[i])); }; }, why: (d) => ['Every thing has its own secret pattern of yes and no.', `With ${d.bits} questions there are ${2 ** d.bits} patterns, so everyone gets a different one. ${d.pic1 ? '' : 'Add the smallest numbers of all YES cards: that is your number!'}`] },
        rows: { n: ['Where Is Your Picture?', 'Two Questions', 'The Farm Oracle', 'The Fridge Oracle', 'The Attic Oracle', 'The Big Search'], make(r, k) { const n = [4, 3, 4, 5, 4, 5][k % 6], g = shuffle(r, GUESS[k % 4]).slice(0, n * n), deal2 = range(n).map((c) => shuffle(r, range(n)).map((row) => [row, c])), order = shuffle(r, range(n)); return { n, g, two: order.map((c) => deal2[c]) }; }, read: (d, a, b) => { const [row, col] = d.two[b].find(([q]) => q === a); return d.g[row * d.n + col]; }, prove(d) { return range(d.n * d.n).every((i) => { const a = floor(i / d.n), c = i % d.n, b = d.two.findIndex((l) => l.some(([x, y]) => x === a && y === c)); return MIND.rows.read(d, a, b) === d.g[i]; }); },
            play(d, M, api, page) { let a = -1; const grid1 = (cell, tap) => { const g = api.el('div', 'cl-rows'); for (let y = 0; y < d.n; y++) { const b = api.button('cl-rowbtn', '', `Row ${y + 1}`, () => tap(y)); b.append(api.el('b', '', String(y + 1))); for (let x = 0; x < d.n; x++) b.append(stick(cell(y, x), 84)); g.append(b); } M.room.append(g); }, two = (y) => { a = y; api.sfx('ui'); M.clear(); M.tell('Shuffle, shuffle … In which row is it NOW? Tap the row.'); grid1((q, x) => { const [row, col] = d.two[q][x]; return d.g[row * d.n + col]; }, (q) => { const w = MIND.rows.read(d, a, q); M.done(`It is the ${wordOf(w).toUpperCase()}!`, w); }); }, begin = () => { M.clear(); M.calm(); M.tell('Think of one picture. In which row is it? Tap the row.'); grid1((y, x) => d.g[y * d.n + x], two); }; begin(); page.robot = (r) => { const i = int(r, 0, d.n * d.n - 1), q = floor(i / d.n); two(q); M.done(MIND.rows.read(d, q, d.two.findIndex((l) => l.some(([x, y]) => x === q && y === i % d.n))), null); return M.say.textContent === d.g[i]; }; }, why: () => ['When I deal again, every old row becomes a column!', 'Each new row has only ONE picture of your first row. So two answers are enough.'] },
        piles: { n: ['The 21 Picture Trick', 'The 15 Picture Trick', 'The 27 Picture Trick', 'Three Piles', 'The Middle of the Deck'], make(r, k) { const n = [21, 15, 27, 21, 15][k % 5]; return { n, deck: shuffle(r, GUESS[k % 4]).slice(0, n) }; }, turn: (deck, c) => { const q = [0, 1, 2].map((j) => deck.filter((_, i) => i % 3 === j)), o = [0, 1, 2].filter((j) => j !== c); return [...q[o[0]], ...q[c], ...q[o[1]]]; }, prove(d) { return d.deck.every((w) => { let q = d.deck; for (let k = 0; k < 3; k++) q = MIND.piles.turn(q, q.indexOf(w) % 3); return q[(d.n - 1) / 2] === w; }); },
            play(d, M, api, page) { let q = d.deck, k = 0; const tap = (c) => { q = MIND.piles.turn(q, c); k++; api.sfx('ui'); if (k >= 3) { const w = q[(d.n - 1) / 2]; M.done(`Your picture is the ${wordOf(w).toUpperCase()}!`, w); return; } show(); }, show = () => { M.clear(); M.tell(['Think of one picture. In which pile is it? Tap the pile.', 'I collect the pictures and deal again. In which pile is it now?', 'The last time: which pile?'][k]); const g = api.el('div', 'cl-piles'); for (let c = 0; c < 3; c++) { const b = api.button('cl-pile', '', `Pile ${c + 1}`, () => tap(c)); q.forEach((w, i) => { if (i % 3 === c) b.append(stick(w, 72)); }); g.append(b); } M.room.append(g); }; show(); page.robot = (r) => { const w = pick(r, d.deck); for (let i = 0; i < 3; i++) tap(q.indexOf(w) % 3); return M.say.textContent.includes(wordOf(w).toUpperCase()); }; page.replay = () => { q = d.deck; k = 0; M.calm(); show(); }; }, why: () => ['I always put your pile in the middle, between the two others.', 'So your picture comes nearer to the middle every time. After three times it is exactly the one in the middle!'] },
        taps: { n: ['The Magic Clock', 'The Tapping Wand', 'Stop at Twenty', 'The Ring of Numbers', 'Tick, Tock, Stop!', 'The Wand Knows'], make(r, k) { const n = [12, 10, 12, 8, 12, 9][k % 6], T = n + int(r, 5, 9); return { n, T, first: range(T - n - 1).map(() => int(r, 1, n)) }; }, at: (d, t) => (t < d.T - d.n ? d.first[t - 1] : d.T - t), prove(d) { return range(d.n).every((i) => MIND.taps.at(d, d.T - (i + 1)) === i + 1); },
            play(d, M, api, page) { let t = 0; const cells = [], g = api.el('div', 'cl-ring'), w = api.el('div', 'cl-row'); M.clear(); M.tell(`Think of a number from 1 to ${d.n}. Count on in your head from your number: one more for every tap. Say STOP at ${d.T}!`); for (let i = 1; i <= d.n; i++) { const e = api.el('b', 'cl-ringnum', String(i)), a = i / d.n * PI * 2 - PI / 2; e.style.setProperty('--x', cos(a).toFixed(3)); e.style.setProperty('--y', sin(a).toFixed(3)); g.append(e); cells.push(e); } M.room.append(g, w); const tap = () => { if (t >= d.T - 1) return; t++; const v = MIND.taps.at(d, t); cells.forEach((e, i) => e.classList.toggle('cl-hit', i === v - 1)); api.sfx('ui'); M.note.textContent = t < 3 ? `Your number was 7? Then this tap is ${7 + t}.` : 'Count silently …'; }, stop = () => { if (!t || page.solved && !w.children.length) return; const v = MIND.taps.at(d, t); if (t < d.T - d.n) { M.tell(`So early? You must count up to ${d.T}. Go on!`); return; } M.done(`You are at ${d.T}, and I point at … ${v}! That is your number!`, api.el('strong', 'cl-sumbig', String(v))); M.note.textContent = ''; }; w.append(api.button('cl-opt', '🪄 Tap!', 'The next tap', tap), api.button('cl-opt cl-yesbtn', '✋ STOP!', 'Stop', stop)); page.robot = (r) => { const s = int(r, 1, d.n); for (let q = s; q < d.T; q++) tap(); stop(); return M.say.textContent.includes(`… ${s}!`); }; }, why: (d) => [`The first ${d.T - d.n - 1} taps are nonsense. But tap number ${d.T - d.n} is on ${d.n}, the next one on ${d.n - 1}, then ${d.n - 2} and so on.`, `If you begin at 5, you need ${d.T - 5} taps up to ${d.T}, and tap ${d.T - 5} is exactly on the 5!`] },
        spell: { n: ['Spell It in Your Head', 'The Letters of the Zoo', 'The Hungry Spelling', 'The Spelling Workshop', 'The Spelling Garage', 'The Little Ones', 'The Wild Ones', 'The Farm Spelling', 'The Kitchen Spelling'], make(r, k) { const l = shuffle(r, SPELL[k % SPELL.length]); return { l, first: [pick(r, l), pick(r, l)] }; }, at: (d, t) => (t < 3 ? d.first[t - 1] : d.l.find((w) => lettersOf(w) === t)), prove(d) { return new Set(d.l.map(lettersOf)).size === d.l.length && d.l.every((w) => MIND.spell.at(d, lettersOf(w)) === w); },
            play(d, M, api, page) { let t = 0; const cells = new Map(), g = api.el('div', 'cl-row cl-pics'), w = api.el('div', 'cl-row'), top1 = max(...d.l.map(lettersOf)); M.clear(); M.tell('Think of one picture. Spell its name in your head: one letter for every tap. Say STOP at the last letter!'); for (const s of d.l) { const f = api.el('figure'); f.append(stick(s, 96), api.el('figcaption', '', wordOf(s))); g.append(f); cells.set(s, f); } M.room.append(g, w); const tap = () => { if (t >= top1) return; t++; const s = MIND.spell.at(d, t); for (const [k, f] of cells) f.classList.toggle('cl-hit', k === s); api.sfx('ui'); M.note.textContent = `Tap ${t}`; }, stop = () => { if (t < 3) { M.tell('So early? Every name here has three letters or more!'); return; } const s = MIND.spell.at(d, t); M.done(`You spelled the ${wordOf(s).toUpperCase()}!`, s); M.note.textContent = ''; }; w.append(api.button('cl-opt', '🪄 Tap!', 'The next tap', tap), api.button('cl-opt cl-yesbtn', '✋ STOP!', 'Stop', stop)); page.robot = (r) => { const s = pick(r, d.l); for (let i = 0; i < lettersOf(s); i++) tap(); stop(); return M.say.textContent.includes(wordOf(s).toUpperCase()); }; }, why: () => ['Every name has a different number of letters: 3, 4, 5, 6, 7 …', 'The first two taps go anywhere. Tap 3 goes to the name with 3 letters, tap 4 to the one with 4 letters, and so on.'] },
        choice: { n: ['The Sealed Envelope', 'You Choose, I Know', 'The Number Garden', 'Four Free Choices', 'The Impossible Sum', 'Cross Them Out'], make(r, k) { const n = [4, 4, 5, 4, 5, 3][k % 6], a = shuffle(r, range(12)).slice(0, n), b = shuffle(r, range(9).map((i) => i * 3 + 1)).slice(0, n); return { n, a, b, sum: addUp(a) + addUp(b) }; }, prove(d, r) { return range(12).every(() => addUp(shuffle(r, range(d.n)).map((c, y) => d.a[y] + d.b[c])) === d.sum); },
            play(d, M, api, page) { let got = []; const cells = [], show = () => { M.clear(); M.calm(); got = []; cells.length = 0; M.tell(`I have put a number into this envelope 📩. Now choose ${SMALLNUM[d.n]} numbers, as you like!`); const g = api.el('div', 'cl-sumgrid'); g.style.setProperty('--n', d.n); for (let y = 0; y < d.n; y++) for (let x = 0; x < d.n; x++) { const b = api.button('cl-cell', String(d.a[y] + d.b[x]), `Number ${d.a[y] + d.b[x]}`, () => tap(y, x)); cells.push(b); g.append(b); } M.room.append(g); }, tap = (y, x) => { if (got.some((q) => q[0] === y || q[1] === x)) return; got.push([y, x]); api.sfx('ui'); cells.forEach((c, i) => { const a = floor(i / d.n), b = i % d.n; if (a === y && b === x) c.classList.add('cl-good'); else if (a === y || b === x) { if (!c.classList.contains('cl-good')) c.classList.add('cl-off'); c.disabled = true; } }); if (got.length < d.n) { M.tell(`The others in this row and column are gone. Choose again (${d.n - got.length} more)!`); return; } const l = got.map(([a, b]) => d.a[a] + d.b[b]); M.done(`You: ${l.join(' + ')} = ${addUp(l)}. My envelope: ${d.sum}!`, api.el('strong', 'cl-sumbig', `📩 ${d.sum}`)); }; show(); page.robot = (r) => { shuffle(r, range(d.n)).forEach((x, y) => tap(y, x)); return M.say.textContent.includes(`= ${d.sum}. My envelope: ${d.sum}!`); }; page.replay = show; }, why: (d) => ['Every number in the table is the sum of two secret numbers: one for its row and one for its column.', `You take every row once and every column once. So all secret numbers come together: always ${d.sum}!`] },
    };
    // ---------- Number magic 3: more mind reading ----------
    const pipsOf = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
    Object.assign(MIND, {
        dice: { n: ['The Dice Tower', 'What the Dice Hide', 'Three Dice High', 'The Leaning Dice', 'Five Floors of Dice', 'X-Ray Eyes'], make(r, k) { const n = [2, 3, 3, 4, 5, 2][k % 6], dice = range(n).map(() => { const top = int(r, 1, 6), side = pick(r, [1, 2, 3, 4, 5, 6].filter((v) => v !== top && v !== 7 - top)), rest = [1, 2, 3, 4, 5, 6].filter((v) => ![top, 7 - top, side, 7 - side].includes(v)); return { top, left: side, right: pick(r, rest) }; }); return { n, dice }; }, sum: (d) => 7 * d.n - d.dice[0].top, prove(d) { return d.dice.every((q) => new Set([q.top, 7 - q.top, q.left, 7 - q.left, q.right, 7 - q.right]).size === 6) && MIND.dice.sum(d) === addUp(d.dice.map((q, i) => (i ? q.top : 0) + 7 - q.top)); }, // dice[0] is the highest
            play(d, M, api, page) { M.clear(); M.tell(`Many sides of this tower are hidden: the bottom of every die, and the top of all dice but the highest. How much is on all hidden sides together?`); const { c, x } = pad(M.room, 420, 460), S = d.n > 3 ? 62 : 84; c.classList.remove('cl-play'); const face = (P, n, col) => { x.fillStyle = col; x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); x.strokeStyle = '#64748b'; x.lineWidth = 2; x.stroke(); x.fillStyle = n === 1 ? '#dc2626' : '#1e293b'; const [o, u, , v] = P; for (const [i, j] of pipsOf[n]) { const s = 0.5 + i * 0.27, t = 0.5 + j * 0.27; x.beginPath(); x.ellipse(o[0] + (u[0] - o[0]) * s + (v[0] - o[0]) * t, o[1] + (u[1] - o[1]) * s + (v[1] - o[1]) * t, S * 0.095, S * 0.08, 0, 0, PI * 2); x.fill(); } };
                const draw = (open) => { x.fillStyle = '#ecfeff'; x.fillRect(0, 0, 420, 460); const step = S * (open ? 1.5 : 1.02), H = step * (d.n - 1) + S * 2, y0 = (460 - H) / 2 + S * 0.5; for (let i = d.n - 1; i >= 0; i--) { const q = d.dice[i], cx = 170, y = y0 + i * step, w = S * 0.9, hh = S * 0.46; face([[cx, y - hh], [cx + w, y], [cx, y + hh], [cx - w, y]], q.top, '#ffffff'); face([[cx - w, y], [cx, y + hh], [cx, y + hh + S], [cx - w, y + S]], q.left, '#e2e8f0'); face([[cx, y + hh], [cx + w, y], [cx + w, y + S], [cx, y + hh + S]], q.right, '#cbd5e1'); if (open) { x.fillStyle = '#b91c1c'; x.font = `800 ${S * 0.3}px Outfit, sans-serif`; x.textAlign = 'left'; x.fillText(`${i ? `top ${q.top}, ` : ''}bottom ${7 - q.top}`, cx + w + 10, y + S * 0.6); } } }; draw(false); const w = M.row(), ask = api.button('cl-opt cl-yesbtn', '🎩 Tell me!', 'Ask the magician', () => { M.tell(`${MIND.dice.sum(d)}! I did not even count.`); M.mood('point', 'proud', ['sparkle']); ask.remove(); w.append(api.button('cl-opt', '🔎 Lift the dice', 'Look under the dice', () => { draw(true); M.win(); api.sfx('upgrade'); M.tell(`${d.dice.map((q, i) => (i ? `${q.top} + ${7 - q.top}` : `${7 - q.top}`)).join(' + ')} = ${MIND.dice.sum(d)}. Try it with real dice!`); })); }); w.append(ask); page.open = () => draw(true); page.robot = () => { ask.fire ? ask.fire('click') : ask.click(); return M.say.textContent.startsWith(`${MIND.dice.sum(d)}!`); }; }, why: (d) => ['Two opposite sides of a die always make 7.', `${d.n} dice: ${d.n} × 7 = ${7 * d.n}. Only the top number is not hidden. Take it away: ${7 * d.n} − top!`] },
        month: { n: ['Nine Days at Once', 'The Plus in the Calendar', 'Three Days Down', 'Five Days Side by Side', 'The X in the Calendar', 'The Fast Calendar'], make(r, k) { const y = int(r, 2027, 2033), m = int(r, 0, 11); return { y, m, ...monthGrid(y, m), shape: ['nine', 'plus', 'down', 'five', 'cross', 'nine'][k % 6] }; }, days(d, mid) { const at = d.first + mid - 1, col = at % 7, o = []; for (const [a, b] of MARK[d.shape]) { const v = mid + a + b * 7; if (col + a < 0 || col + a > 6 || v < 1 || v > d.n) return null; o.push(v); } return o; }, prove(d) { let ok = 0; for (let i = 1; i <= d.n; i++) { const l = MIND.month.days(d, i); if (l) { ok++; if (addUp(l) !== i * l.length) return false; } } return ok > 4; },
            play(d, M, api, page) { const cells = [null], g = api.el('div', 'cl-month'); M.clear(); M.tell(`Tap a day. I take ${MARKNAME[d.shape]} with your day in the middle, and I know the sum at once!`); g.append(api.el('strong', 'cl-monthname', `${MONTHS[d.m]} ${d.y}`)); for (const w of words('Mo Tu We Th Fr Sa Su')) g.append(api.el('i', '', w)); for (let i = 0; i < d.first; i++) g.append(api.el('span')); const res = api.el('p', 'cl-note', ''), tap = (i) => { const l = MIND.month.days(d, i); cells.forEach((c, k) => c && c.classList.toggle('cl-good', Boolean(l && l.includes(k)))); if (!l) { M.tell('This day is too close to the edge. Take another one!'); return false; } M.tell(`${i * l.length}! Count it: ${l.join(' + ')}.`); res.textContent = ''; M.win(); api.sfx('coin'); return true; }; for (let i = 1; i <= d.n; i++) { const b = api.button('cl-day', String(i), `${i} ${MONTHS[d.m]}`, () => tap(i)); cells.push(b); g.append(b); } M.room.append(g, res); page.robot = (r) => { const l = range(d.n).map((i) => i + 1).filter((i) => MIND.month.days(d, i)), i = pick(r, l); return tap(i) && M.say.textContent.startsWith(`${i * MARK[d.shape].length}!`); }; }, why: (d) => ['Left and right of the middle: one less and one more. Above and below: 7 less and 7 more. Together nothing is left!', `So the sum is always ${MARK[d.shape].length} × the middle day.`] },
        square: { n: ['Your Own Magic Square', 'The Square of Kings', 'The Sixteen Rooms', 'The Square That Knows', 'The Window of Numbers', 'All Ways Are Equal'], make(r, k) { return { turn: k % 8, n0: int(r, 35, 60) }; }, prove(d) { for (let n = 34; n < 100; n++) { const q = magicSquare(n, d.turn); if (Object.values(LINES4).some((l) => l.some((w) => addUp(w.map((i) => q[i])) !== n)) || new Set(q).size !== 16) return false; } return true; },
            play(d, M, api, page) { let n = d.n0; const pick1 = () => { M.clear(); M.calm(); M.tell('Choose a number from 34 to 99. I build a magic square for it!'); const o = api.el('output', 'cl-shown1', String(n)), set = (v) => { n = max(34, min(99, v)); o.textContent = String(n); }, w = M.row(); w.append(api.button('cl-opt', '−10', '10 less', () => set(n - 10)), api.button('cl-opt', '−1', '1 less', () => set(n - 1)), o, api.button('cl-opt', '+1', '1 more', () => set(n + 1)), api.button('cl-opt', '+10', '10 more', () => set(n + 10))); const w2 = M.row(); w2.append(api.button('cl-opt cl-yesbtn', '🪄 Magic!', 'Build the square', make1)); }, make1 = () => { const q = magicSquare(n, d.turn), cells = []; M.clear(); M.tell(`Your number is ${n}. Every way in my square makes ${n}!`); const g = api.el('div', 'cl-sumgrid'); g.style.setProperty('--n', 4); for (const v of q) { const b = api.el('b', 'cl-cell', String(v)); cells.push(b); g.append(b); } M.room.append(g); const w = M.row('cl-small2'); for (const [name, l] of Object.entries(LINES4)) { let i = -1; w.append(api.button('cl-opt', name, name, () => { i = (i + 1) % l.length; cells.forEach((c, k) => c.classList.toggle('cl-good', l[i].includes(k))); M.tell(`${l[i].map((k) => q[k]).join(' + ')} = ${addUp(l[i].map((k) => q[k]))}`); api.sfx('coin'); })); } w.append(api.button('cl-opt', '↺', 'Another number', pick1)); M.win(); api.sfx('upgrade'); M.mood('cheer', 'proud', ['sparkle']); }; pick1(); page.robot = () => { make1(); return M.say.textContent.includes(String(n)); }; page.replay = pick1; }, why: () => ['Twelve rooms always have the numbers 1 to 12. Only four rooms change: your number − 21, − 20, − 19 and − 18.', 'Every row, column, diagonal and quarter has exactly ONE of these four rooms. So all sums grow together with your number.'] },
        symbols: { n: ['The Hundred Pictures', 'The Picture in the Smoke', 'I See It in Your Eyes', 'The Table of Dreams', 'The Magic Wallpaper', 'The Same Dream Again'], make(r, k) { return { st: shuffle(r, GUESS[k % 4]).slice(0, 10), seed: int(r, 1, 99999) }; }, table(d, round1) { const r = rng(d.seed + round1 * 77), s = d.st[(round1 * 3) % 10], t = range(100).map((i) => (i % 9 === 0 && i < 82 ? s : pick(r, d.st))); return { t, s }; }, prove(d) { return range(6).every((q) => { const { t, s } = MIND.symbols.table(d, q); return range(90).every((i) => { const n = i + 10; return t[n - addUp(digitsOf(n))] === s; }) && new Set(t).size > 6; }); },
            play(d, M, api, page) { let q = 0; const show = () => { const { t, s } = MIND.symbols.table(d, q); M.clear(); M.calm(); M.tell('Think of a number from 10 to 99. Take away both digits (52 − 5 − 2 = 45). Find the picture beside your result, and think of it!'); const { c, x } = pad(M.room, 720, 720); c.classList.remove('cl-play'); if (x) { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 720, 720); const im = new Map(d.st.map((w) => [w, Art().sticker(w, 56)])); t.forEach((w, i) => { const a = i % 10 * 72, b = floor(i / 10) * 72; x.fillStyle = (i + floor(i / 10)) % 2 ? '#fef3c7' : '#ffffff'; x.fillRect(a, b, 72, 72); x.drawImage(im.get(w), a + 20, b + 14, 50, 50); x.fillStyle = '#7c2d12'; x.font = '800 21px Outfit, sans-serif'; x.textAlign = 'left'; x.fillText(String(i), a + 4, b + 21); }); } const w = M.row(); w.append(api.button('cl-opt cl-yesbtn', '🔮 Read my mind!', 'Read my mind', () => { M.done(`I see … the ${wordOf(s).toUpperCase()}!`, s); q++; })); }; show(); page.robot = (r) => { const n = int(r, 10, 99), { t } = MIND.symbols.table(d, q), w = t[n - addUp(digitsOf(n))]; M.done(`I see … the ${wordOf(MIND.symbols.table(d, q).s).toUpperCase()}!`, null); return M.say.textContent.includes(wordOf(w).toUpperCase()); }; page.replay = show; }, why: () => ['A number minus its own digits is always in the 9 times table: 9, 18, 27, 36, 45, 54, 63, 72 or 81.', 'And beside all these numbers there is the same picture! For every new try I take a new picture, so nobody sees it.'] },
        missing: { n: ['The Lost Digit', 'The Digit Thief', 'The Swallowed Number', 'The Hole in the Number', 'Where Is My Digit?', 'The Digit Detective'], make(r, k) { return { len: 3 + k % 4 }; }, read: (s) => 9 - addUp(digitsOf(s)) % 9, prove(d, r) { return range(40).every(() => { const l = range(d.len).map((i) => int(r, i ? 0 : 1, 9)), a = +l.join(''), b = +shuffle(r, l).join(''), v = digitsOf(abs(a - b)); if (a === b) return true; const can = v.map((_, i) => i).filter((i) => v[i]), i = pick(r, can), rest = v.filter((_, j) => j !== i); return !rest.length || MIND.missing.read(+rest.join('')) === v[i]; }); },
            play(d, M, api, page) { const lines = [`Write a number with ${SMALLNUM[d.len]} digits. Do not show it to me!`, 'Write the same digits in another order. Take the small number away from the big one.', 'Cross out ONE digit of the result. (But not a 0!)', 'Type all the OTHER digits of the result.']; let i = 0; const show = () => { M.clear(); M.calm(); M.tell(lines[i]); if (i < 3) { M.room.append(api.el('strong', 'cl-sumbig', ['✏️ 5 2 8 1', '8 2 1 5 → −', '2 ❌ 3 4'][i])); M.row().append(api.button('cl-opt cl-yesbtn', 'Next ▶', 'Next step', () => { i++; show(); })); } else page.typed = M.pad(6, 'The other digits', (v, t) => { M.done(`You crossed out the ${9 - addUp(t.split('').map(Number)) % 9}!`, api.el('strong', 'cl-sumbig', String(9 - addUp(t.split('').map(Number)) % 9))); return ''; }); }; show(); page.robot = (r) => { const l = range(d.len).map((q) => int(r, q ? 0 : 1, 9)), a = +l.join(''), b = +shuffle(r, l).join(''), v = digitsOf(abs(a - b)); if (v.length < 2) return true; const q = pick(r, v.map((_, j) => j).filter((j) => v[j])); i = 3; show(); page.typed.type(v.filter((_, j) => j !== q).join('')); return M.say.textContent.includes(`the ${v[q]}!`); }; page.replay = () => { i = 0; show(); }; }, why: () => ['Two numbers with the same digits: their difference is always in the 9 times table.', 'All digits of such a number make 9, 18 or 27 together. So I add what I hear and find out what is missing up to the next 9!'] },
        hands: { n: ['Which Hand Is Odd?', 'Left or Right?', 'The Coins in Your Hands', 'The Secret of the Fists', 'Fist to Fist'], make(r, k) { const [a, b] = [[2, 3], [4, 7], [6, 5], [8, 3]][k % 4]; return { a, b }; }, read: (d, odd) => (odd ? 'right' : 'left'), prove(d) { for (let l = 1; l < 20; l++) for (let q = 1; q < 20; q++) if (l % 2 !== q % 2) { if (MIND.hands.read(d, (l * d.a + q * d.b) % 2 === 1) !== (q % 2 ? 'right' : 'left')) return false; } return true; },
            play(d, M, api, page) { const lines = ['Take an ODD number of coins in one hand and an EVEN number in the other hand. (Like 3 and 4.)', `Take the coins in your LEFT hand times ${d.a}.`, `Take the coins in your RIGHT hand times ${d.b}.`, 'Add both results. Is the sum odd or even?']; let i = 0; const answer = (odd) => { const q = MIND.hands.read(d, odd); M.done(`The odd number is in your ${q.toUpperCase()} hand!`, api.el('strong', 'cl-sumbig', q === 'left' ? '👈' : '👉')); }, show = () => { M.clear(); M.calm(); M.tell(lines[i]); M.room.append(api.el('strong', 'cl-sumbig', ['✊ ✊', `👈 × ${d.a}`, `👉 × ${d.b}`, '👈 + 👉'][i])); const w = M.row(); if (i < 3) w.append(api.button('cl-opt cl-yesbtn', 'Next ▶', 'Next step', () => { i++; show(); })); else w.append(api.button('cl-opt', 'Odd (1, 3, 5 …)', 'Odd', () => answer(true)), api.button('cl-opt', 'Even (2, 4, 6 …)', 'Even', () => answer(false))); }; show(); page.robot = (r) => { const l = int(r, 1, 9), q = l + 1 + 2 * int(r, 0, 3); answer((l * d.a + q * d.b) % 2 === 1); return M.say.textContent.includes(q % 2 ? 'RIGHT' : 'LEFT'); }; page.replay = () => { i = 0; show(); }; }, why: (d) => [`Any number times ${d.a} is even. So the left hand never makes the sum odd.`, `Times ${d.b}, an odd number stays odd. So an odd sum means: the odd coins are in the right hand!`] },
        five: { n: ['The Prediction', 'I Know the Sum Before You', 'Five Numbers, One Envelope', 'The Letter from Tomorrow', 'Faster Than Your Pencil'], make(r, k) { return { len: 2 + k % 3 }; }, prove(d) { const N = 10 ** d.len - 1; for (let a = 10 ** (d.len - 1); a <= N; a += 7) for (const b of [N, 10 ** (d.len - 1), floor(N / 3)]) if (a + b + (N - b) + b + (N - b) !== a + 2 * N) return false; return true; },
            play(d, M, api, page) { const N = 10 ** d.len - 1; let l = [], env = 0; const show = () => { M.clear(); M.calm(); if (l.length === 5) { const s = addUp(l); M.done(`The sum is ${s}. Open the envelope: ${env}!`, api.el('strong', 'cl-sumbig', `📩 ${env}`)); M.list([`${l.join(' + ')} = ${s}`]); return; } M.tell(l.length ? `${l.length === 1 ? `I write something and put it into the envelope 📩. ` : ''}Now you: another number with ${SMALLNUM[d.len]} digits!` : `Type a number with ${SMALLNUM[d.len]} digits. We will add five numbers together!`); if (l.length) M.list(l.map((v, i) => `${i === 2 || i === 4 ? '🎩' : '🙂'} ${v}`), 'cl-sumlist'); page.typed = M.pad(d.len, 'Your number', (v, t) => { if (t.length < d.len) return `Please take a number with ${SMALLNUM[d.len]} digits!`; if (!l.length) env = v + 2 * N; l.push(v); if (l.length > 1) l.push(N - v); api.sfx('coin'); show(); return ''; }); }; show(); page.robot = (r) => { for (let i = 0; i < 3; i++) page.typed.type(int(r, 10 ** (d.len - 1), N)); return M.say.textContent.includes(`The sum is ${env}. Open the envelope: ${env}!`); }; page.replay = () => { l = []; show(); }; }, why: (d) => { const N = 10 ** d.len - 1; return [`My number and your number always make ${N} together. Look: if you say ${floor(N / 3) - 1}, I say ${N - floor(N / 3) + 1}.`, `So I add two times ${N} to your first number, and I know the sum before you have even thought of the other numbers!`]; } },
        four: { n: ['All Ways Lead to Four', 'The Number That Loves Itself', 'The Letter Slide', 'The Magic Four'], make(r, k) { return { n0: int(r, 11, 99), k }; }, prove() { return range(100).every((i) => { const c = chainOf(i); return c[c.length - 1] === 4 && c.length < 9; }) && 'four'.length === 4; },
            play(d, M, api, page) { let n = d.n0; const show = () => { const c = chainOf(n); M.clear(); M.tell('Write any number as a word. Count its letters: that is your new number. Go on and on. You ALWAYS end at 4!'); const o = api.el('output', 'cl-shown1', String(n)), set = (v) => { n = max(0, min(99, v)); api.sfx('ui'); show(); }, w = M.row(); w.append(api.button('cl-opt', '−1', 'One less', () => set(n - 1)), o, api.button('cl-opt', '+1', 'One more', () => set(n + 1)), api.button('cl-opt', '🎲', 'Any number', () => set(floor(Math.random() * 100)))); M.list(c.map((v, i) => (i < c.length - 1 ? `${v} = ${sayNum(v)}: ${c[i + 1]} letters` : '4 = four: 4 letters. The end!')), 'cl-why'); M.win(); }; show(); page.robot = () => { n = 77; show(); return M.room.textContent !== null; }; }, why: () => ['Long words have fewer letters than their number says, so you slide down: seventeen (9), nine (4).', 'Only one number has exactly as many letters as it says: four. There you cannot go on!'] },
        kapre: { n: ['The Black Hole 6174', 'The Black Hole 495', 'The Number That Eats All Numbers', 'The Little Black Hole'], make(r, k) { const len = k % 2 ? 3 : 4; for (;;) { const v = int(r, 10 ** (len - 1), 10 ** len - 1); if (new Set(String(v)).size > 1) return { len, v }; } }, prove() { for (const [k, end, most] of [[3, 495, 6], [4, 6174, 7]]) for (let v = 1; v < 10 ** k; v++) { if (new Set(String(v).padStart(k, '0')).size < 2 || v === end) continue; const o = kaprekar(v, k); if (!o.length || o[o.length - 1][2] !== end || o.length > most) return false; } return true; },
            play(d, M, api, page) { let v = d.v; const end = d.len === 3 ? 495 : 6174, show = () => { M.clear(); M.calm(); const l = kaprekar(v, d.len); M.tell(`Start: ${v}. Sort the digits: the biggest number minus the smallest number, again and again. After ${SMALLNUM[max(1, l.length)]} ${l.length < 2 ? 'time' : 'times'} it falls into the black hole ${end}!`); M.list(l.map(([a, b, c]) => `${a} − ${String(b).padStart(d.len, '0')} = ${c}`), 'cl-why'); const w = M.row(); w.append(api.button('cl-opt', '✏️ My number', 'Type your own number', () => { M.clear(); M.tell(`Type a number with ${SMALLNUM[d.len]} digits. They must not all be the same!`); page.typed = M.pad(d.len, 'Your number', (n, t) => { if (t.length < d.len || new Set(t).size < 2) return `I need ${SMALLNUM[d.len]} digits, and not all the same!`; v = n; show(); return ''; }); })); M.win(); }; show(); page.robot = (r) => { v = MIND.kapre.make(r, d.len === 3 ? 1 : 0).v; show(); return true; }; }, why: (d) => [`${d.len === 3 ? '954 − 459 = 495' : '7641 − 1467 = 6174'}: this number comes back to itself. That is why nobody gets out.`, `A computer can try them all: every number needs at most ${d.len === 3 ? 'six' : 'seven'} steps.`] },
        hail: { n: ['The Hailstone Numbers', 'Up and Down to One', 'The Bouncing Number', 'The Riddle Nobody Has Solved'], make(r) { return { n0: int(r, 3, 60) }; }, prove() { return range(98).every((i) => hail(i + 1).length < 120); },
            play(d, M, api, page) { let n = d.n0; const show = () => { const c = hail(n); M.clear(); M.tell('Even number? Take half. Odd number? Times 3 plus 1. The number jumps up and down like a hailstone, and at last it falls to 1!'); const { c: cv, x } = pad(M.room, 640, 300); cv.classList.remove('cl-play'); if (x) { x.fillStyle = '#e0f2fe'; x.fillRect(0, 0, 640, 300); const top1 = max(...c), sx = 600 / max(1, c.length - 1), Y = (v) => 270 - v / top1 * 235; x.strokeStyle = '#0369a1'; x.lineWidth = 3; x.beginPath(); c.forEach((v, i) => (i ? x.lineTo(20 + i * sx, Y(v)) : x.moveTo(20, Y(v)))); x.stroke(); c.forEach((v, i) => { x.fillStyle = v % 2 ? '#dc2626' : '#0369a1'; x.beginPath(); x.arc(20 + i * sx, Y(v), c.length > 40 ? 3 : 6, 0, PI * 2); x.fill(); }); } const w = M.row(), o = api.el('output', 'cl-shown1', String(n)), set = (v) => { n = max(2, min(98, v)); api.sfx('ui'); show(); }; w.append(api.button('cl-opt', '−1', 'One less', () => set(n - 1)), o, api.button('cl-opt', '+1', 'One more', () => set(n + 1)), api.button('cl-opt', '🎲', 'Any number', () => set(2 + floor(Math.random() * 97)))); M.list([c.length > 16 ? `${c.slice(0, 9).join(', ')} … ${c.slice(-5).join(', ')}` : c.join(', '), `${c.length - 1} jumps. The highest point: ${max(...c)}.`]); M.win(); }; show(); page.robot = () => { n = 27; show(); return true; }; }, why: () => ['Nobody knows why! Computers have tried very, very many numbers, and all of them fell to 1.', 'But is there a number somewhere that jumps forever? Perhaps YOU will find the answer one day.'] },
        coins: { n: ['Heads or Tails?', 'The Hand on the Coin', 'I Heard It Turn', 'The Coin Listener'], make(r, k) { return { n: 4 + k % 4 }; }, read: (d, h0, flips, h1) => ((h0 + flips - h1) % 2 + 2) % 2 === 1, prove(d, r) { return range(60).every(() => { const c = range(d.n).map(() => r() < 0.5), h0 = c.filter(Boolean).length, f = int(r, 0, 9); for (let i = 0; i < f; i++) { const q = int(r, 0, d.n - 1); c[q] = !c[q]; } const q = int(r, 0, d.n - 1); return MIND.coins.read(d, h0, f, c.filter((v, i) => v && i !== q).length) === c[q]; }); },
            play(d, M, api, page) { let h0 = 0, f = 0; const nums = (n, fn) => { const w = M.row(); for (let i = 0; i <= n; i++) w.append(api.button('cl-opt', String(i), String(i), () => fn(i))); }, last = (h1) => { const up = MIND.coins.read(d, h0, f, h1); M.done(`Under your hand: ${up ? 'HEADS' : 'TAILS'}!`, api.el('strong', 'cl-sumbig', up ? '👑' : '🔢')); }, hide = () => { M.clear(); M.tell('Cover ONE coin with your hand. How many of the others show heads?'); nums(d.n - 1, last); }, flip = () => { M.clear(); M.tell('I turn around. Now turn coins over, one at a time, any coin, as often as you like. Tap FLIP for every turn!'); const o = api.el('output', 'cl-shown1', '0'), w = M.row(); w.append(api.button('cl-opt cl-yesbtn', '🔄 FLIP', 'One flip', () => { f++; o.textContent = String(f); api.sfx('coin'); }), o, api.button('cl-opt', 'Finished ▶', 'Finished', hide)); }, begin = () => { f = 0; M.clear(); M.calm(); M.tell(`Take ${SMALLNUM[d.n]} real coins and throw them on the table. How many show heads?`); nums(d.n, (i) => { h0 = i; flip(); }); }; begin(); page.robot = (r) => { const c = range(d.n).map(() => r() < 0.5); h0 = c.filter(Boolean).length; f = int(r, 1, 9); for (let i = 0; i < f; i++) { const q = int(r, 0, d.n - 1); c[q] = !c[q]; } const q = int(r, 0, d.n - 1); last(c.filter((v, i) => v && i !== q).length); return M.say.textContent.includes(c[q] ? 'HEADS' : 'TAILS'); }; page.replay = begin; }, why: () => ['Every flip changes the number of heads by one: even becomes odd, odd becomes even.', 'So I only remember "even" or "odd" and change it at every flip. If the coins that I see do not fit, the hidden one is heads!'] },
        weekday: { n: ['The Day You Were Born', 'The Calendar in the Head', 'Monday’s Child', 'The Weekday Machine'], make(r, k) { return { y: int(r, 2010, 2020), m: int(r, 1, 12), d: int(r, 1, 28), k }; }, day: (y, m, d) => words('Sunday Monday Tuesday Wednesday Thursday Friday Saturday')[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], prove() { return range(80).every((i) => { const y = 1950 + i, l = [[4, 4], [6, 6], [8, 8], [10, 10], [12, 12], [5, 9], [9, 5], [7, 11], [11, 7]].map(([a, b]) => MIND.weekday.day(y, a, b)); return new Set(l).size === 1; }); },
            play(d, M, api, page) { let { y, m, d: q } = d; const len = () => new Date(Date.UTC(y, m, 0)).getUTCDate(), show = () => { M.clear(); M.calm(); M.tell('Set the day when you were born. I tell you the day of the week!'); for (const [name, get, set] of [['Day', () => q, (s) => { q = (q - 1 + s + len()) % len() + 1; }], ['Month', () => MONTHS[m - 1], (s) => { m = (m + 11 + s) % 12 + 1; q = min(q, len()); }], ['Year', () => y, (s) => { y = max(1930, min(2030, y + s)); q = min(q, len()); }]]) { const w = M.row(), o = api.el('output', 'cl-shown1', String(get())), hit = (s) => { set(s); api.sfx('ui'); show(); }; w.append(api.button('cl-opt', '−', `${name} back`, () => hit(-1)), o, api.button('cl-opt', '+', `${name} on`, () => hit(1))); } M.row().append(api.button('cl-opt cl-yesbtn', '🔮 Which day?', 'Tell me the day', tell1)); }, tell1 = () => { M.done(`${q} ${MONTHS[m - 1]} ${y}: that was a ${MIND.weekday.day(y, m, q).toUpperCase()}!`, 'cake'); }; show(); page.robot = () => { tell1(); return M.say.textContent.includes(MIND.weekday.day(y, m, q).toUpperCase()); }; page.replay = show; }, why: (d) => [`In every year these days are the same weekday: 4 April, 6 June, 8 August, 10 October and 12 December. In 2027 they are all a ${MIND.weekday.day(2027, 4, 4)}!`, 'And 9 May, 5 September, 11 July and 7 November, too. From there I only count a few days on.'] },
    });
    SHOW.mind = (page, p, api) => {
        const K = MIND[p.kind], M = magicFrame(page, p, api), how = api.button('cb-btn', '🤔 How?', 'How does it work?', () => { M.clear(); M.calm(); M.tell('The secret of this trick'); M.list(K.why(p.d), 'cl-why'); }), again = api.button('cb-btn', '↺ Again', 'Once more', () => { if (page.replay) page.replay(); else begin(); if (page.solved) M.mood('show', 'smug', ['sparkle']); });
        const begin = () => { M.clear(); M.calm(); K.play(p.d, M, api, page); }; M.how = how; how.hidden = true; M.foot.prepend(again); M.foot.append(how); begin();
    };
    // ---------- Number magic 4: faster than a calculator ----------
    const two2 = (n) => String(n).padStart(2, '0'), QUICK = [
        ['Times 11', ['23 × 11: pull the digits apart and write their sum between them: 2 (2 + 3) 3 = 253.', 'Is the sum bigger than 9? Carry one: 75 × 11 = 7 (12) 5 = 825.'], (r, l) => { for (;;) { const n = int(r, 12, 98), s = addUp(digitsOf(n)); if (l ? s > 9 : s < 10 && n % 10) return [`${n} × 11`, n * 11]; } }],
        ['Squares with a Five', ['35 × 35: take 3 times the next number, 3 × 4 = 12.', 'Then write 25 behind it: 1225. It always works!'], (r, l) => { const n = 10 * int(r, l > 1 ? 9 : 1, l > 1 ? 15 : 9) + 5; return [`${n} × ${n}`, n * n]; }],
        ['The Nine Trick', ['47 × 9: take 47 × 10 = 470.', 'Then take the number away once: 470 − 47 = 423.'], (r, l) => { const n = int(r, l ? 23 : 12, l > 1 ? 99 : l ? 60 : 25); return [`${n} × 9`, n * 9]; }],
        ['Half Is Faster', ['86 × 5: take half of it, 43. Then times 10: 430.', 'With odd numbers, too: half of 37 is 18.5, so 37 × 5 = 185.'], (r, l) => { const n = l ? int(r, 21, l > 1 ? 199 : 99) : 2 * int(r, 6, 49); return [`${n} × 5`, n * 5]; }],
        ['Quarters and Dollars', ['48 × 25: take a quarter of it, 12.', 'Then times 100: 1200. Because 25 is a quarter of 100!'], (r, l) => { const n = 4 * int(r, 2, l > 1 ? 49 : l ? 25 : 11); return [`${n} × 25`, n * 25]; }],
        ['Almost One Hundred', ['37 × 99: take 37 × 100 = 3700.', 'Then take the number away once: 3700 − 37 = 3663.'], (r, l) => { const n = int(r, l ? 12 : 3, l > 1 ? 98 : l ? 50 : 20); return [`${n} × 99`, n * 99]; }],
        ['The Echo Number', ['47 × 101 = 4747. Just say the number two times!', 'And 47 × 1001 = 47047.'], (r, l) => { const n = int(r, 12, 98), k = l > 1 ? 1001 : 101; return [`${n} × ${k}`, n * k]; }],
        ['Adding 99', ['356 + 99: add 100, that is 456. Then take 1 away: 455.', 'With 98 you take 2 away, with 97 you take 3 away.'], (r, l) => { const n = int(r, 120, 880), k = l ? pick(r, [99, 98, 97, 199, 198]) : 99; return [`${n} + ${k}`, n + k]; }],
        ['Taking Away 99', ['523 − 99: take away 100, that is 423. You took 1 too much, so give it back: 424.'], (r, l) => { const n = int(r, 220, 980), k = l ? pick(r, [99, 98, 97, 199, 198]) : 99; return [`${n} − ${k}`, n - k]; }],
        ['Near One Hundred', ['97 × 94: how much is missing up to 100? 3 and 6.', '100 − 3 − 6 = 91, and 3 × 6 = 18. Write both: 9118!'], (r, l) => { for (;;) { const a = int(r, 1, l ? 12 : 5), b = int(r, 1, l ? 12 : 5); if (a * b < 100) return [`${100 - a} × ${100 - b}`, (100 - a) * (100 - b)]; } }],
        ['Above One Hundred', ['103 × 106: add the little one to the other number: 103 + 6 = 109.', 'Then 3 × 6 = 18. Write both: 10918!'], (r, l) => { for (;;) { const a = int(r, 1, l ? 12 : 6), b = int(r, 1, l ? 12 : 6); if (a * b < 100) return [`${100 + a} × ${100 + b}`, (100 + a) * (100 + b)]; } }],
        ['Teens Times Teens', ['13 × 14: 13 + 4 = 17, that is 170.', 'And 3 × 4 = 12. Together 182!'], (r, l) => { const a = int(r, 11, l ? 19 : 15), b = int(r, 11, l ? 19 : 15); return [`${a} × ${b}`, a * b]; }],
        ['Around the Middle', ['19 × 21: the middle is 20, and 20 × 20 = 400. Both are 1 away: 400 − 1 = 399.', '18 × 22 are 2 away: 400 − 2 × 2 = 396.'], (r, l) => { const m = 10 * int(r, l ? 3 : 1, l ? 9 : 4), d = int(r, 1, l > 1 ? 7 : l ? 4 : 2); return [`${m - d} × ${m + d}`, m * m - d * d]; }],
        ['Double and Half', ['16 × 35 is hard. But half of 16 and double of 35 is easy: 8 × 70 = 560!'], (r, l) => { const a = 2 * int(r, 3, l ? 24 : 9), b = 5 * (2 * int(r, 1, l > 1 ? 12 : 5) + 1); return [`${a} × ${b}`, a * b]; }],
        ['Double, Double', ['37 × 4: double it (74) and double it again: 148.', 'Times 8? Double it three times!'], (r, l) => { const n = int(r, l ? 27 : 13, l ? 98 : 40), k = l > 1 ? 8 : 4; return [`${n} × ${k}`, n * k]; }],
        ['Ten and a Half', ['46 × 15: take 460. Then take half of it, 230.', 'Together: 690.'], (r, l) => { const n = l ? int(r, 21, l > 1 ? 99 : 60) : 2 * int(r, 4, 20); return [`${n} × 15`, n * 15]; }],
        ['The Dozen', ['34 × 12: take 34 × 10 = 340 and 34 × 2 = 68.', 'Together: 408.'], (r, l) => { const n = int(r, l ? 23 : 11, l > 1 ? 99 : l ? 55 : 24); return [`${n} × 12`, n * 12]; }],
        ['Everybody from 1 to 100', ['1 + 2 + 3 + … + 10: the first and the last make 11. The second and the second-last make 11, too!', 'There are 5 such pairs: 5 × 11 = 55.'], (r, l) => { const n = 2 * int(r, 4, l > 1 ? 50 : l ? 25 : 10); return [`1 + 2 + 3 + … + ${n}`, n * (n + 1) / 2]; }],
        ['The Odd Family', ['1 + 3 + 5 + 7 are 4 odd numbers, and the sum is 4 × 4 = 16.', 'Count how many there are, and multiply that by itself. (Half of the last number + 1!)'], (r, l) => { const n = int(r, 5, l > 1 ? 30 : l ? 15 : 10); return [`1 + 3 + 5 + … + ${2 * n - 1}`, n * n]; }],
        ['Ten in a Row', ['Add ten numbers in a row, like 14 + 15 + … + 23.', 'Take the fifth one (18) and write a 5 behind it: 185. Done!'], (r, l) => { const n = int(r, l ? 12 : 2, l > 1 ? 190 : l ? 80 : 20); return [`${n} + ${n + 1} + … + ${n + 9}`, 10 * n + 45]; }],
        ['The Rabbit Numbers', ['3, 5, 8, 13 … every number is the sum of the two before. Add ten of them?', 'The answer is always 11 × the seventh number! (Here: 11 × 55 = 605.)'], (r, l) => { const q = [int(r, 1, l ? 9 : 4), int(r, 1, l ? 9 : 5)]; while (q.length < 10) q.push(q[q.length - 1] + q[q.length - 2]); return [`${q.slice(0, 7).join(' + ')} + … (ten numbers)`, addUp(q)]; }],
        ['The Three Test', ['Which number can be divided by 3? Add its digits!', '471: 4 + 7 + 1 = 12. 12 is in the 3 times table, so 471 is good.'], (r, l) => { const m = l > 1 ? 9 : 3, f = () => int(r, 100, l ? 9999 : 999), a = m * int(r, floor(100 / m) + 1, floor((l ? 9999 : 999) / m)), o = new Set(); while (o.size < 3) { const n = f(); if (n % m) o.add(n); } return [`Which number can be divided by ${m}?`, a, [...o]]; }],
        ['The Eleven Test', ['Which number can be divided by 11? Plus the first digit, minus the second, plus the third: 0 or 11 is good.', '583: 5 − 8 + 3 = 0. Yes, 583 = 11 × 53!'], (r) => { const a = 11 * int(r, 10, 90), o = new Set(); while (o.size < 3) { const n = int(r, 110, 990); if (n % 11) o.add(n); } return ['Which number can be divided by 11?', a, [...o]]; }],
        ['Percent Upside Down', ['8 % of 25: turn it around! 25 % of 8 is a quarter of 8, that is 2.', '% are like that: you may always change the two numbers.'], (r, l) => { const [b, f] = pick(r, [[50, 2], [25, 4], [10, 10], [20, 5]]), a = f * int(r, 1, l ? 22 : 8); return [`${a} % of ${b}`, a * b / 100]; }],
        ['Triple Digits', ['37 × 3 = 111. That is all you need!', '37 × 12 = 37 × 3 × 4 = 111 × 4 = 444.'], (r, l) => { const k = int(r, 1, l ? 9 : 6); return l > 1 ? [`${k * 111} ÷ 37`, 3 * k] : [`37 × ${3 * k}`, 111 * k, shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((q) => q !== k)).slice(0, 3).map((q) => q * 111)]; }],
        ['The Number Without an Eight', ['12345679 × 9 = 111111111. (Look, there is no 8 in it!)', 'So × 27, that is 3 × 9, makes 333333333.'], (r) => { const k = int(r, 1, 9); return [`12345679 × ${9 * k}`, 111111111 * k, shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((q) => q !== k)).slice(0, 3).map((q) => q * 111111111)]; }],
        ['The Round Dance', ['142857 × 2 = 285714 and × 3 = 428571: always the same digits, always in the same circle!', 'So look only at the last digit: 7 × 3 = 21, it ends with 1.'], (r) => { const k = int(r, 2, 6); return [`142857 × ${k}`, 142857 * k, shuffle(r, [1, 2, 3, 4, 5, 6].filter((q) => q !== k)).slice(0, 3).map((q) => 142857 * q)]; }],
        ['The Mountain of Ones', ['11 × 11 = 121 and 111 × 111 = 12321.', 'Count the ones. The answer climbs up to this number and down again!'], (r) => { const k = int(r, 2, 8), T = (q) => (10 ** q - 1) / 9; return [`${T(k)} × ${T(k)}`, T(k) ** 2, shuffle(r, [2, 3, 4, 5, 6, 7, 8].filter((q) => q !== k)).slice(0, 3).map((q) => T(q) ** 2)]; }],
        ['Neighbour Squares', ['26 × 26 − 25 × 25 = ? Just add the two numbers: 26 + 25 = 51!', 'Because one row and one column more is all that is new.'], (r, l) => { const n = int(r, l ? 12 : 4, l > 1 ? 99 : l ? 50 : 15); return [`${n + 1} × ${n + 1} − ${n} × ${n}`, 2 * n + 1]; }],
        ['Divide by Five', ['230 ÷ 5: double it (460), then take the last 0 away: 46.'], (r, l) => { const n = int(r, l ? 23 : 11, l > 1 ? 199 : l ? 99 : 40); return [`${5 * n} ÷ 5`, n]; }],
        ['Nineteen and Twenty-One', ['14 × 19: take 14 × 20 = 280, minus 14 = 266.', '14 × 21: take 280 plus 14 = 294.'], (r, l) => { const n = int(r, l ? 12 : 3, l > 1 ? 45 : l ? 25 : 12), k = pick(r, l > 1 ? [19, 21, 29, 31] : [19, 21]); return [`${n} × ${k}`, n * k]; }],
        ['The Ten Friends', ['34 × 36: the tens are the same, and 4 + 6 = 10. So take 3 × 4 = 12 and 4 × 6 = 24: 1224!'], (r) => { const t = int(r, 1, 9), a = int(r, 1, 9); return [`${10 * t + a} × ${10 * t + 10 - a}`, (10 * t + a) * (10 * t + 10 - a)]; }],
        ['Tens First', ['47 + 38: begin on the left! 40 + 30 = 70, and 7 + 8 = 15. Together 85.', 'You can say the first digit before the others have found a pencil.'], (r, l) => { const a = int(r, l > 1 ? 123 : 25, l > 1 ? 680 : 78), b = int(r, l > 1 ? 118 : 16, l > 1 ? 290 : l ? 88 : 21); return [`${a} + ${b}`, a + b]; }],
        ['The Last Digit', ['2 × 2 × 2 × 2 …: the last digit goes 2, 4, 8, 6 and again 2, 4, 8, 6. A circle of four!', 'So ten times 2 ends like two times 2: with a 4.'], (r, l) => { const b = pick(r, l ? [2, 3, 7, 8] : [2, 3]), n = int(r, 5, l > 1 ? 40 : 14), a = [1, b, b * b, b * b * b][n % 4] % 10; let v = a; if (n % 4 === 0) v = b ** 4 % 10; return [`${b} × ${b} × ${b} × … (${n} times): the last digit?`, v, shuffle(r, [1, 2, 3, 4, 6, 7, 8, 9].filter((q) => q !== v)).slice(0, 3)]; }],
        ['Up to One Thousand', ['1000 − 386: fill every digit up to 9, and the last one up to 10: 6, 1, 4. So 614!'], (r, l) => { const k = l > 1 ? 10000 : 1000; for (;;) { const n = int(r, k / 10 + 1, k - 101); if (n % 10) return [`${k} − ${n}`, k - n]; } }],
        ['Four Times Quarter', ['700 ÷ 25: how many quarters are in 7 dollars? 4 in every dollar, so 7 × 4 = 28.'], (r, l) => { const n = int(r, l ? 9 : 2, l > 1 ? 99 : l ? 40 : 12); return [`${n * 25} ÷ 25`, n]; }],
        ['Seven, Eleven, Thirteen', ['7 × 11 × 13 = 1001. So a number like 583 × 7 × 11 × 13 is just an echo: 583583.'], (r) => { const n = int(r, 101, 989); return [`${n} × 7 × 11 × 13`, n * 1001]; }],
    ];
    const wrongOnes = (r, a) => { const o = new Set(), k = a < 20 ? [1, 2, 3, 4] : a < 100 ? [1, 2, 9, 10, 11] : a < 1000 ? [1, 10, 11, 20, 90, 100] : [10, 90, 100, 110, 1000]; let g = 0; while (o.size < 3) { const v = a + pick(r, k) * (r() < 0.5 ? -1 : 1) * (++g > 40 ? g : 1); if (v > 0 && v !== a) o.add(v); } return [...o]; };
    const quickPage = (r, i) => { const q = i % QUICK.length, l = floor(i / QUICK.length), [name, rule, f] = QUICK[q], list = [], seen = new Set(); for (let g = 0; list.length < 6; g++) { const [ask, a, o] = f(r, l); if (seen.has(ask + a) && g < 200) continue; seen.add(ask + a); const all = shuffle(r, [a, ...(o || wrongOnes(r, a))]); list.push({ ask, o: all, right: all.indexOf(a) }); } return { title: name + ['', ': Faster!', ': For Champions'][l], rule, list }; };
    SHOW.race = (page, p, api) => {
        const M = magicFrame(page, p, api), N = p.list.length; let at = -1, t0 = 0, late = 0, best = 0; const fmt = (s) => s.toFixed(1);
        const begin = () => { at = -1; M.clear(); M.calm(); M.tell(p.rule[0]); M.list(p.rule.slice(1), 'cl-why'); M.row().append(api.button('cl-opt cl-yesbtn', '🏁 Start the race!', 'Start', () => { at = 0; late = 0; t0 = global.performance.now(); ask(); })); M.note.textContent = best ? `Your best time: ${fmt(best)} seconds` : 'Read the shortcut. Then race against the robot with the calculator!'; }, ask = () => { const q = p.list[at]; M.clear(); M.calm(); M.tell(`${q.ask}${/\?$/.test(q.ask) ? '' : ' = ?'}`); const w = M.row('cl-nums'); q.o.forEach((o, i) => { const b = api.button('cl-opt', o.toLocaleString ? String(o) : `${o}`, String(o), () => tap(i, b)); w.append(b); }); M.note.textContent = `Question ${at + 1} of ${N}`; }, tap = (i, b) => { const q = p.list[at]; if (!q) return; if (i !== q.right) { late += 3; if (b) { b.classList.add('cl-bad'); b.disabled = true; } api.sfx('hit'); M.note.textContent = 'No! 3 seconds more. Use the shortcut!'; return; } api.sfx('coin'); at++; if (at < N) { ask(); return; } const s = (global.performance.now() - t0) / 1000 + late, fast = s < N * 6; best = best ? min(best, s) : s; M.done(fast ? `All ${SMALLNUM[N]} in ${fmt(s)} seconds! The robot is still typing!` : `All ${SMALLNUM[N]} right in ${fmt(s)} seconds! Can you be faster?`, fast ? 'trophy' : 'medal'); const w = M.row(); w.append(api.button('cl-opt', '↺ Again', 'Once more', () => { M.mood('show', 'smug', []); begin(); })); M.note.textContent = `Your best time: ${fmt(best)} seconds`; };
        begin(); page.race = { start() { at = 0; late = 0; t0 = global.performance.now(); ask(); }, tap, get at() { return at; }, M };
    };
    const MAGICMIX = [[['story', 36], ['nine', 8], ['turn', 8], ['same', 4], ['three', 4], ['pair', 4], ['twin', 6], ['around', 3], ['row', 4], ['next', 3], ['two', 8], ['birth', 4], ['trio', 4], ['domino', 3], ['nines', 1]], [['cards', 8], ['rows', 6], ['piles', 5], ['taps', 6], ['spell', 9], ['choice', 6], ['dice', 6], ['month', 6], ['square', 6], ['symbols', 6], ['missing', 6], ['hands', 5], ['five', 5], ['four', 4], ['kapre', 4], ['hail', 4], ['coins', 4], ['weekday', 4]]], MB2 = [['I Know Your Number!', '100 tricks that always work', 'rabbit'], ['The Mind Reader', 'Think of something. I know it already!', 'owl'], ['Faster Than a Calculator', '100 shortcuts for your head', 'fox']];
    const magicPages = (i) => { const r = rng(501 + i), sets = bag(r, MAGICSETS); if (i === 2) return range(100).map((k) => ({ t: 'race', no: k + 1, set: sets(), duel: pick(r, words('rabbit fox cat girl boy mouse squirrel monkey')), ...quickPage(r, k) })); const l = MAGICMIX[i].flatMap(([kind, n]) => range(n).map((k) => [kind, k])), first = l.shift(), deck = [first, ...shuffle(r, l)]; let old = ''; for (let k = 1; k < deck.length; k++) { if (deck[k][0] === old && i) { const j = deck.findIndex((q, z) => z > k && q[0] !== old); if (j > 0) [deck[k], deck[j]] = [deck[j], deck[k]]; } old = deck[k][0]; } const seen = new Map(); return deck.map(([kind], k) => { const c = seen.get(kind) || 0; seen.set(kind, c + 1); const r2 = rng(hash(`${i}/${kind}/${c}`)); if (!i) { const d = MAGIC1[kind](r2, c); return { t: 'steps', kind, no: k + 1, title: d.title, d, set: sets() }; } return { t: 'mind', kind, no: k + 1, title: MIND[kind].n[c % MIND[kind].n.length], d: MIND[kind].make(r2, c), set: sets() }; }); };
    shelf({ id: 'l-magic', type: 'live', icon: '🎩', name: 'Number Magic', about: 'Tricks for your friends. A robot has proven that they always work', colours: ['#581c87', '#fbbf24'], count: MB2.length, keys: 'magic trick number math maths mind reader calculator wizard', make(i) { const [title, sub, star] = MB2[i]; return { title, sub, count: 100, cover: { set: 'stage', seed: i + 5, air: 0.05, who: [{ id: 'a', kind: star, pose: 'show', face: 'smug', hat: 'wizard', wear: { cape: true }, item: 'wand', at: 'c' }], things: [{ name: ['magiclamp', 'cauldron', 'computer'][i], at: 'r', size: 1.3 }], fx: [{ name: 'sparkle', on: 'a' }, { name: 'stars', on: 'a' }] }, pages: () => [{ t: 'cover' }, { t: 'words', title: ['How to be a magician', 'The rules of mind reading', 'The rules of the race'][i], scene: { set: 'stage', seed: 8 + i, who: [{ id: 'a', kind: star, pose: 'bow', face: 'happy', hat: 'wizard', wear: { cape: true }, at: 'c' }], things: [], fx: [{ name: 'sparkle', on: 'a' }] }, lines: [['First let the book do the trick with YOU.', 'Then press "🤔 How?" and learn the secret.', 'Now you are the magician: do it with your friends, your parents and your teacher!', 'A good magician never tells the secret.'], ['Think of something, and say nothing. The book will find it out!', 'Then press "🤔 How?": every trick has a reason.', 'You can do most of them with paper, coins, dice or a calendar, too.'], ['Every page shows a shortcut. Learn it, and start the race.', 'A wrong answer costs 3 seconds.', 'Be faster than somebody with a calculator!']][i] }, ...magicPages(i), { t: 'end' }] }; } });
    // ===== The books where YOU choose the way. A scene = a place with 2 or 3 ways out. Every way has its own page with a picture.
    // First line of a scene: picture | words | who: speech. A way: > label | picture | words | what it does
    // what it does: +1 on, +2 a short cut, -1 back, !2 you get thing 2 (and go on), ?3 only with thing 3, =5 the end number 5
    // Y = you, Q = somebody who lives there ({a} {the} {The} {A} = his name in the words)
    const WAYGEN = `
Y:stop.shock@l Q:sit.cry@r *tears@Q | {A} sits on the path and cries. | Q: I have lost my left sock!
> Help to look for it | Y:look.think@l Q:point.laugh@r sock@c | It was on the other foot the whole time. You both laugh for a long time. | +1
> Give away your own sock | Y:hold.happy+sock@l Q:hug.love@r | {The} is so happy that you get {i1} for it. | !1
> Say "I have no time" | Y:walk.smug@l Q:stomp.angry@r puddle@c | {The} cries a whole lake. You have to swim back. | -1

Y:stand.think@l sign@c*1.4 | A sign says: DO NOT READ THIS SIGN. | Y? Oh no. Too late.
> Say sorry to the sign | Y:bow.shy@l sign@r*1.4 | The sign is not used to nice people. It turns around and shows you a shortcut. | +2
> Read the other side | Y:look.shock@l sign@r*1.4 | The other side says: YOU NEVER LISTEN, DO YOU? You walk on, a little bit red in the face. | +1

Y:stand.hmm@l Q:stand.proud@r^top | {A} stands in your way. | Q: You may only pass if you make me laugh!
> Tell your best joke | Y:talk.grin@l Q:fall.laugh@r | "What is brown and sticky? A stick!" {The} rolls over the floor and lets you pass. | +1
> Make a funny face | Y:jump.silly@l Q:fall.laugh@r *stars@Q | {The} laughs so much that a thing falls out of the hat: {i2}! | !2
> Say "Please" | Y:bow.please@l Q:shrug.bored@r^top | "Please is not funny," says {the}. But then it has to sneeze, and you run past. | +1

Y:balance.scared@c bridge@c river@b | A very old bridge. It goes crick. It goes crack.
> Walk very slowly | Y:tiptoe.scared@c bridge@c | Crick. Crack. Crick. You are on the other side. Then the bridge falls down, very politely. | +1
> Run as fast as you can | Y:run.shock@r bridge@c *dust@Y | You are so fast that you forget to stop. You have saved a lot of time! | +2
> Swim | Y:swim.cold@c fish@r | The water carries you back to where you were. A fish waves good-bye. | -1

Y:stand.scared@l box@c*1.3 | There is a box on the floor. The box says: "Hello."
> Say hello, too | Y:wave.happy@l mouse:wave.happy@r box@c*1.3 | A mouse looks out. It was bored in there. It gives you {i3} because you are so friendly. | !3
> Open the box | Y:open.shock@l box@c*1.3 *confetti@c | It is full of confetti. You will find confetti in your ears for three weeks. | +1
> Walk around the box | Y:tiptoe.shy@l box@r*1.3 | "Good-bye," says the box. It sounds a little sad. | +1

Y:look.think@l door@c door@r | Two doors. One is red and one is blue. Something behind them is snoring.
> Take the red door | Y:tiptoe.scared@l lion:lie.sleep@r *zzz@lion | A lion is asleep on the carpet. You tiptoe past him and hold your nose, so that you do not sneeze. | +1
> Take the blue door | Y:stand.laugh@l grandpa:sit.sleep@r *zzz@grandpa | Only a grandpa. He snores so loudly that his breath blows you a good bit forward. | +2

Y:hungry.sad@l cart@r burger@r*.8 | Your tummy makes a noise like a bear. Over there is a food cart!
> Buy a burger | Y:eat.yum+burger@l Q:wave.happy@r^chef cart@rb | Yum! Now you are strong again. | +1
> Ask for something for the trip | Y:hold.happy+sandwich@l Q:wave.happy@r^chef cart@rb | {The} packs a bag for you. In the bag you also find {i4}. | !4
> Be strong and walk on | Y:walk.sad@c *stars@Y | You are so hungry that you walk in a circle. | -1

Y:stand.hmm@l Q:think.smug@r book@c | {A} looks up from a big book. | Q: Three questions! Only three!
> Ask "Really?" | Y:talk.shock@l Q:laugh@r | "Yes! That was one," says {the}. "Two more." You say: "Is that fair?" "No. That was two." | +1
> Ask for the best way | Y:point.happy@l Q:point.proud@r map@c | At last somebody asks a good question! {The} draws the way on your hand. | +2

Y:run.scared@l bee@r bee@ru bee@lu honey@c | You have stepped on a pot of honey. The bees are not amused.
> Give the honey back | Y:hold.sorry+honey@l bee:fly.happy@r | The bees say "Bzzz," and that means "Thank you, and wash your feet." | +1
> Run! | Y:run.shock@r bee@l bee@lu *speed@Y | You have never been so fast in your life. Shortcut! | +2
> Dance like a bee | Y:dance.silly@l bee:dance.happy@r | In bee language you just said: "Your queen smells like cheese." Oops. They chase you back. | -1

Y:stand.shock@l Q:stand.happy@r mirror@r | {A} looks exactly like you. Well, nearly. | Q: Finally! Now I can go home, and YOU stay here!
> Say "No, thank you" | Y:hips.angry@l Q:shrug.sad@r | "It was worth a try," says {the}. | +1
> Swap hats and run | Y:run.laugh@l^party Q:stand.dizzy@r^top | Now {the} has no idea who is who. | +1

Y:stand.think@l coin@c*1.5 well@r | An old well. On the edge lies a coin.
> Throw the coin in and make a wish | Y:throw.happy+coin@l well@r *sparkle@well | You wish for a shortcut. The well says: "Left, then right, then left again." | +2
> Keep the coin | Y:hold.smug+coin@l well@r | "Cheapskate!" calls the well. | +1
> Call into the well | Y:shout@l well@r | "HELLO!" you call. "WHAT DO YOU WANT?" the well calls back. You run away. | -1

Y:stand.scared@l spider:sit.happy@r web@r | A big spider sits in the middle of the way and knits. | spider: Do you like it? It is a hat for your foot.
> Put on the foot-hat | Y:stand.grin@l^party spider:cheer.happy@r | It is warm and it has eight pompoms. The spider is so proud that it gives you {i1}. | !1
> Say "It is called a sock" | Y:talk.smug@l spider:think.shock@r | "A sock?" The spider has to sit down. This changes everything. | +1

Y:stand.hmm@l Q:stand.cool@r^police | {A} holds up a hand. | Q: Stop! You were too slow. Here you must run!
> Run on the spot | Y:run.silly@l Q:stand.happy@r^police | "Very good," says {the}. "You may go on. I mean: run on." | +1
> Show a very fast dance | Y:dance.happy@l Q:dance.laugh@r^police *notes@r | In the end you both dance, and nobody remembers the rules. | +1
> Be slow on purpose | Y:sneak.smug@l snail:walk.proud@r | A snail overtakes you. That hurts. You get a ticket and must go back. | -1

Y:stand.shock@l boulder@r*1.3 | A big round rock rolls towards you!
> Jump to the side | Y:jump.shock@l ball@r*2 *dust@r | It was only a big ball. But a very fast one. | +1
> Stand on it and walk | Y:balance.grin@c ball@c*2 | You can do this! It rolls you a long way forward. | +2

Y:look.hmm@l Q:hide.shy@r bush@r | The bush is talking. | Q? If I do not move, nobody sees me.
> Say "I can see you" | Y:point.laugh@l Q:stand.shy@r | {The} comes out and sighs. "I am very bad at this. Take {i2}. I do not need it anymore." | !2
> Play along | Y:think.smug@l Q:hide.proud@r bush@r | "What a lovely bush," you say loudly. The bush giggles. | +1

Y:stand.sad@c rain@c | It rains. It does not rain water. It rains spaghetti.
> Open your mouth | Y:eat.yum@c noodles@l noodles@r | The best rain of your life. You need a little nap afterwards. | +1
> Build a spaghetti rope | Y:climb.happy@c noodles@r | You climb over a wall with it. Your teacher would be proud, or very confused. | +2
> Look for a roof | Y:run.scared@l house@r | You find a roof. It is the roof you passed an hour ago. | -1

Y:stand.think@l Q:sit.bored@r | {A} sits beside a chess board and waits. | Q: My friend went for a cup of tea. In the year 1802.
> Play one game | Y:sit.think@l Q:sit.happy@r | You win with a move that is called "The Hungry Horse." The prize is {i3}. | !3
> Bring tea | Y:hold.happy+cocoa@l Q:cheer.love@r | {The} drinks the tea and shows you the way. "Next time with milk, please." | +1

Y:stand.shock@l teapot:stand.proud@r | A teapot blocks the road. | teapot: I am short, I am round, and I do not move!
> Ask what is wrong | Y:sit.sad@l teapot:sit.cry@r | Nobody has ever let it finish its song. You listen to all nine verses. Then it lets you pass. | +1
> Put it on your head | Y:walk.silly@c^top teapot@c*.5 | People take you for a king. They all step aside for you! | +2

Y:stand.scared@l !night | It gets dark. Very dark. Something breathes.
> Say "Who is there?" | Y:stand.scared@l Q:stand.scared@r !night | "Me," says {the}. "Who is there?" "Me." "Oh good. I was afraid it was somebody." | +1
> Breathe louder | Y:roar.brave@l Q:run.shock@r !night | Now the other one is afraid and runs. You follow the noise and find the way. | +1
> Sing a song | Y:sing.happy@l owl:sing.happy@r !night *notes@Y | Three owls join in. They fly in front of you and show you a shortcut. | +2

Y:stand.happy@l trampoline@r | Somebody has left a trampoline here. How nice!
> Jump! | Y:jump.laugh@c trampoline@c | Boing! You fly over two hedges and a surprised cow. | +2
> Jump very, very high | Y:jump.shock@c trampoline@c bird@r cloud@lu | A bird says: "Wrong way, this is up." You come down at an earlier place. | -1
> Take only a small jump | Y:jump.happy@l trampoline@c | Boing. That was nice, and your shoes are still on. | +1

Y:stand.hmm@l Q:stand.evil@r^pirate | {A} blows itself up like a balloon. | Q: Your money or your socks!
> Give the socks | Y:hold.sick+sock@l Q:faint.sick@r | {The} smells at them once and falls over. You walk past. | +1
> Ask "Why socks?" | Y:shrug.hmm@l Q:sit.sad@r^pirate | "I have cold feet," says {the}. You tell it how to knit. It gives you {i4}. | !4
> Shout "Police!" | Y:shout@l Q:run.scared@r | {The} runs away. You do, too, just to be on the safe side. In the other direction. | -1

Y:stand.think@l ladder@c | A ladder goes up. A hole goes down.
> Climb up | Y:climb.happy@c ladder@c | From the top you see everything. Now you know the best way! | +2
> Climb down | Y:climb.scared@c ladder@c mole:wave.happy@r | A mole lives there. "Watch the carpet," it says, and leads you through its living room. | +1

Y:stand.shock@l Q:carry.proud+bigcake@r | {A} carries a cake that is higher than a house. | Q: Do not. Say. Anything!
> Hold the door open | Y:push.happy@l door@c Q:carry.happy+cake@r | You get the cherry as a thank-you. And there is a thing under the cherry: {i1}. | !1
> Say "Watch out!" | Y:point.shock@l Q:fall.shock@r cake@c *splash@c | It is raining cake. You eat your way out. It takes an hour. | -1
> Do not say anything | Y:stand.silent@l Q:carry.proud+cake@r | Your face is purple, but you have not said a word. "Thank you," says {the}. | +1

Y:stand.happy@l boat@r river@b | A little boat with a sign: FIRST ROW, THEN THINK.
> Row | Y:sit.happy@c boat@c river@b | You row and row, and then you think: "Nice!" You have come a long way. | +2
> Think first | Y:think.smug@l boat@r | You think for so long that the boat leaves without you. You take the path. | +1
`;
    const WAYGEN2 = `
Y:stand.shock@l phone@c*1.3 | A telephone rings in the middle of nowhere.
> Pick it up | Y:stand.hmm@l phone@c*1.3 | "Is that the pizza shop?" "No." "Oh. Then turn left at the big stone." Click. It was a good tip! | +2
> Let it ring | Y:walk.scared@l phone@r | It rings. And rings. It starts to follow you. You walk faster and faster. | +1

Y:stand.think@l Q:stand.proud@r^top box@c | {A} holds three cups. | Q: Under which cup is the ball? Left, middle or right?
> Left | Y:point.hmm@l Q:laugh@r^top frog:sit.happy@c | There is a frog under it. "Nearly," says {the}. The frog hops ahead and shows you the way. | +1
> Middle | Y:cheer.happy@l Q:stand.shock@r^top ball@c | Right! {The} has never lost before, and gives you {i2}. | !2
> Right | Y:point.sad@l Q:laugh@r^top | Nothing is under it. Not even the table. You have to start again. | -1

Y:stand.scared@l egg@c*1.8 | A big egg lies here. It goes: knock, knock.
> Knock back | Y:stand.happy@l chicken:cheer.happy@r egg@c | Crack! A very tired chicken climbs out. "At last! Somebody knows how to behave. Come with me!" | +2
> Keep it warm | Y:sit.love@c egg@r*1.4 | You sit on it for a whole hour. Then it says: "I am a stone, but thank you." | +1

Y:stand.hmm@l Q:read.smug@r+book | {A} reads the newspaper upside down. | Q: The world is full of people who stand on their heads!
> Turn the paper around | Y:point.grin@l Q:stand.shock@r+book | "Oh! Now everybody is normal. How boring." But {the} shows you the way as a thank-you. | +1
> Stand on your head | Y:tip.silly@l Q:clap.happy@r | Now you see it, too: an arrow on the ceiling! Shortcut! | +2

Y:run.scared@l sheep:run.happy@r sheep:run.happy@ru sheep:run.happy@lu | Forty sheep come around the corner, and they are late for something.
> Run with them | Y:run.laugh@c sheep:run.happy@l sheep:run.happy@r | Nobody knows where you all are going. But you are going there very fast! | +2
> Count them | Y:stand.sleep@l sheep:jump.happy@r *zzz@Y | One, two, three, fo ... You sleep like a stone until the next morning. | -1
> Shout "Baa!" | Y:shout.silly@l sheep:stand.shock@r | The sheep stop. "Did it say a bad word?" You sneak past. | +1

Y:stand.think@l Q:stand.sad@r^chef pot@c | {A} looks into a pot. | Q: The soup does not want to be eaten!
> Talk to the soup | Y:talk.happy@l pot@c Q:stand.shock@r^chef | The soup only wanted somebody to say please. You get a bowl, and {i3} on top. | !3
> Taste it | Y:eat.sick@l pot@c Q:stand.scared@r^chef | You should not have done that. You see blue elephants, and they show you the wrong way. | -1
> Give it a bath | Y:hold.silly@l bathtub@r | The soup is happy, and it waves at you. You walk on and think about your life. | +1

Y:stand.shock@c wall@b | You stand in front of a wall. Somebody has written on it: OTHER SIDE.
> Look for a hole | Y:look.hmm@l mouse:wave.happy@r | A mouse holds open a tiny door. You breathe in for a very long time and squeeze through. | +1
> Write "No, YOU are the other side" | Y:write.smug@l | The wall thinks about it. While it thinks, you climb over it. | +1
> Climb | Y:climb.happy@c *stars@Y | From the top you can see a slide on the other side. Whee! | +2

Y:stand.hmm@l Q:stand.proud@r shop@r | A shop that sells only left shoes. | Q: Right shoes are next door. Next door is in another country.
> Buy one | Y:hop.silly@l+boot Q:wave.happy@r | You hop on with one new shoe. It is surprisingly fast. | +1
> Ask if they have something else | Y:talk.happy@l Q:hold.happy@r | {The} looks left and right, and then pulls {i4} out from under the table. "Psst! Never from me." | !4

Y:stand.scared@l crocodile:open.sad@r river@b | A crocodile opens its mouth. | crocodile: Aaaah? Do you see anything? It hurts at the back.
> Look into the mouth | Y:look.brave@l crocodile:open.happy@r | A fish bone! You pull it out. The crocodile carries you across the river for free. | +2
> Say "Brush your teeth" | Y:point.smug@l crocodile:sit.shy@r | It goes red, and nobody has ever seen that on a crocodile. It lets you pass. | +1
> Run away | Y:run.shock@l crocodile:cry.sad@r | You run back a long way. Behind you somebody calls: "But I asked so nicely!" | -1

Y:stand.hmm@l ghost:float.shy@r | A ghost stands in the corner and looks at the floor. | ghost: Boo. Sorry. Was that too loud?
> Be very scared | Y:jump.scared@l ghost:cheer.happy@r | "WAAAH!" you shout. The ghost is so happy that it cries a little. It gives you {i1}. | !1
> Show it how to do it | Y:roar.evil@l ghost:float.scared@r | You do it a bit too well. The ghost runs through the wall. There is a hole now, and you follow. | +1

Y:stand.happy@l balloon@c balloon@r balloon@lu | Ninety-nine balloons are tied to a fence.
> Hold on to all of them | Y:fly.laugh@lu balloon@c balloon@r cloud@ru | You fly! Then a bird with a pointed beak comes to say hello. The trip was short, but high and far. | +2
> Hold on to one | Y:jump.happy@l balloon@c | It lifts exactly one of your feet. You look very elegant. | +1
> Pop one | Y:stand.shock@l *boom@c | BANG! Somebody was asleep behind the fence. You run back and hide. | -1

Y:stand.shock@l Q:stand.angry@r^halo | {A} wears a very shiny ring on its head. | Q: I am the tidy one here. WHO left these footprints?
> Say "It was me" | Y:stand.shy@l Q:stand.smile@r^halo | "At last an honest person!" You may walk on. On tiptoe. | +1
> Clean them up, walking backwards | Y:walk.silly@l broom@r | You sweep and sweep, and at the end you are exactly where you started. | -1
> Point at a fly | Y:point.grin@l fly:fly.shock@r Q:look.angry@r^halo | "It has no feet," says {the}. "It has six," you say. While {the} counts them, you are gone. | +1

Y:stand.think@l clock@r*1.6 | A big clock. It shows half past banana.
> Wait until it is cake o'clock | Y:sit.happy@l cake@c clock@r | Ding dong! There really is cake. | +1
> Turn the hands back | Y:push.smug@l clock@r*1.6 *wind@c | Oh no, now it is this morning again. You have to do everything once more. | -1
> Turn the hands forward | Y:push.grin@l clock@r*1.6 *sparkle@c | Whoosh! Suddenly you are already much further. | +2

Y:stand.hmm@l Q:hide.scared@r | {A} is hiding behind you. | Q: Shh! I am playing hide and seek. Since Tuesday.
> Ask who is seeking | Y:think.hmm@l Q:think.shock@r | "Oh," says {the}. "OH." Nobody is seeking. You are both very quiet for a while. Then it shows you the way. | +1
> Count to ten and find it | Y:point.laugh@l Q:cheer.happy@r | "FOUND!" {The} jumps with joy and gives you {i2}. | !2

Y:stand.shock@l Q:fly.happy@ru+letter | {A} falls out of the sky and lands on a letter for you.
> Open the letter | Y:read.happy@l+letter Q:stand.happy@r | It says: "Dear you, take the small path behind the tree. Greetings, you from tomorrow." | +2
> Send it back | Y:throw.smug@l+letter | You get it again three minutes later. It now has a stamp: VERY FUNNY. | +1

Y:stand.scared@l bat:fly.happy@r bat:fly.happy@lu !night | A hundred bats fly out of a hole. One of them stops. | bat: Excuse me, which way is up?
> Show it | Y:point.happy@l bat:fly.love@r !night | "Thank you! It makes things so much easier." The bats carry you over the next hill. | +2
> Say "It depends" | Y:shrug.smug@l bat:think.hmm@r !night | The bat thinks so hard that it falls asleep. Upside down, or not? You will never know. | +1

Y:stand.hmm@l statue:stand.proud@r | A statue of a very important person with a pigeon on its head.
> Greet the statue | Y:bow.happy@l statue:stand.shock@r | It nods. It should not do that! But its finger now points to a secret door. | +2
> Greet the pigeon | Y:wave.happy@l bluebird:sing.happy@r | "You are the first one who ever saw ME," says the bird. It gives you {i3} out of its nest. | !3

Y:stand.hungry@l table@r cake@c | A table full of cake. A note: NOT FOR YOU. YES, I MEAN YOU.
> Eat nothing | Y:walk.sad@l cake@r | You are so strong! Behind the table stands a small sign: "For heroes: this way." | +2
> Eat one tiny bit | Y:eat.yum@l cake@c | The cake says "Ouch!" You both are very sorry. You run away. | +1
> Eat everything | Y:lie.sick@c *stars@Y | You roll like a ball. Sadly the road goes down, back to where you came from. | -1

Y:stand.happy@l Q:dance.happy@r^party *notes@c | Here is a party! Nobody knows for whom. | Q: Do you know for whom?
> Say "For me!" | Y:cheer.happy@l^party Q:cheer.happy@r^party bigcake@c | They carry you on their shoulders, quite a long way. When you get down, you are nearly there. | +2
> Dance | Y:dance.laugh@l^party Q:dance.laugh@r^party *notes@c | You win the prize for the strangest dance: {i4}! | !4
> Tell them to be quiet | Y:hips.angry@l Q:stand.sad@r^party | It was for you, as you now learn. Oops. You go back and bring a flower. | -1

Y:stand.shock@l rowboat@c river@b | The path ends. Now there is only water, and a duck with a cap. | duck: All tickets, please!
> Say that you have no ticket | Y:shrug.shy@l duck:hips.smug@r^cap | "Then you have to sing," says the duck. You sing. "Stop, stop! You may go for free." | +1
> Draw a ticket | Y:hold.grin@l+ticket duck:stand.happy@r^cap rowboat@c | "What a beautiful ticket! FIRST class!" You get a cushion and the fast boat. | +2

Y:stand.think@l mushroom@c mushroom@r*1.6 | Two mushrooms. One says "Bigger," the other one says "Smaller."
> Bite into "Bigger" | Y:stand.shock@c*2 mushroom@r | You are as tall as a tree! With three steps you are far ahead. Then it stops. | +2
> Bite into "Smaller" | Y:run.scared@c*.5 ant:stand.happy@r | You are as small as an ant. An ant takes your hand and shows you the ant road. | +1
> Eat neither | Y:walk.smug@l mushroom@r | "Boring!" call both mushrooms. But your mother would be proud. | +1

Y:stand.scared@l cactus:stand.happy@r | A cactus opens its arms. | cactus: I am having a bad day. May I have a hug?
> Hug it | Y:hug.scared@l cactus:hug.love@r | Ouch. Ouch. Ouch. But it was the best day of its life. It gives you {i1}. | !1
> Blow a kiss | Y:wave.love@l cactus:stand.shy@r | That works, too, and it is much less prickly. | +1

Y:look.hmm@l Q:sit.think@r tv@c | {A} sits in front of a television without a picture. | Q: Shh! It is getting exciting!
> Watch, too | Y:sit.bored@l Q:sit.shock@r tv@c | After two hours you understand the story. It was about patience. You have lost some time. | -1
> Look behind the television | Y:look.shock@l mouse:wave.shy@r tv@c | The plug is in the hand of a mouse. She puts a finger on her lips and shows you a tunnel. | +2

Y:stand.happy@l goat:stand.smug@r sign@c | A goat has eaten the road sign. Now it knows the way, and you do not.
> Be nice to the goat | Y:hold.happy@l+carrot goat:eat.yum@r | For a carrot it tells you everything. With its mouth full. You understand about half. | +1
> Follow the goat | Y:walk.hmm@l goat:walk.proud@r | It climbs up a wall that no person could climb. Well. You did it! Shortcut! | +2
> Argue with the goat | Y:talk.angry@l goat:push.angry@r | You cannot win against a goat. It pushes you back the whole way. | -1
`;
    // The books. scenes: 1 = the start, 2 to 7 = on the way, 8 to 10 = the last room. ends: 1 to 4 = the great ones, 5 to 10 = the funny ones
    const WAYBOOKS = [
    { title: 'The Pyramid of a Hundred Doors', sub: 'Only one way leads to the Golden Cube', kind: 'boy', hat: 'straw', who: 'camel cat snake ant bat mouse', sets: 'desert pyramids dungeon cave', things: 'rope a rope|torch a torch|key a golden key|cookie a very old cookie', colours: ['#b45309', '#fde68a'],
      you: 'You are Milo. You have a hat, a map that you hold upside down, and a big dream: the Golden Cube of the Pharaoh!', scenes: `
~desert Y:stand.happy@l^straw pyramids@b camel:stand.smug@r | There it is: the pyramid of a hundred doors. A camel looks at you. | camel: Ninety-nine are wrong. Have fun!
> Take the big front door | ~pyramids Y:push.proud@l^straw door@r | It opens with a creak. A voice says: "Wipe your feet, please." | +1
> Look for a back door | ~desert Y:look.grin@l^straw door@r | It is behind a bush. A note says: FOR CLEVER PEOPLE. You grow a little. | +2
> Ask the camel | ~desert Y:talk.hmm@l^straw camel:stand.proud@r | It wants something for its answer, and you give it your apple. Then it says: "Try the front door." | +1

~pyramids mummy:stand.sad@r Y:stand.shock@l^straw | A mummy stands in the corridor and holds the end of its own bandage. | mummy: I have come undone!
> Wrap it up again | Y:pull.happy@l^straw mummy:stand.love@r | You do a pretty bow on top. "I look like a present!" It gives you its torch. | !2
> Pull | Y:pull.shock@l^straw mummy:run.scared@r | It turns and turns, and in the end there is nobody left. Only a voice: "Very funny." | =5
> Walk past politely | Y:bow.shy@l^straw mummy:wave.sad@r | "Nobody ever has time for a mummy," it sighs. | +1

~dungeon Y:stand.scared@l^straw !night | It is so dark that you cannot see your own nose.
> Light the torch | Y:hold.happy+torch@l^straw door@r | Now you see eleven traps and one good way. Lucky you! | ?2 +2
> Feel your way along the wall | Y:push.scared@l^straw cat:stand.angry@r | The wall is soft. The wall has whiskers. "Do you mind?" says a cat. | +1
> Close your eyes, it makes no difference | Y:walk.smug@l^straw | You walk right into the pharaoh's wardrobe. | =6

~pyramids Y:balance.shock@l^straw hole@c | A deep hole. Far down somebody is playing the trumpet.
> Use the rope | Y:swing.happy@c+rope^straw hole@b | Wheee! You swing to the other side and land on your feet. Nobody saw it. What a pity! | ?1 +2
> Jump | Y:jump.shock@c^straw hole@b | You nearly made it. Nearly. The trumpet player is very pleased to have company. | =7
> Walk around the edge | Y:tiptoe.scared@l^straw hole@c | It takes long, but you are still in one piece. | +1

~pyramids Y:stand.think@l^straw cat:sit.smug@r | A stone cat with a lion's body looks down at you. | cat: What has four legs in the morning and none in the evening?
> "A chair in a fireplace!" | Y:talk.proud@l^straw cat:stand.shock@r | The cat has asked this for 4,000 years. Nobody ever said THAT. It gives you its golden key. | !3
> "You, when you lie on them!" | Y:point.grin@l^straw cat:think.hmm@r | It looks down at its legs. "Hm. Good enough." | +1
> "I do not know" | Y:shrug.sad@l^straw cat:sit.smug@r | "Me neither," says the cat. "I had hoped that you would tell me. Try again later." | -1

~dungeon Y:stand.shock@l^straw snake:stand.proud@c snake:stand.happy@r | A room full of snakes. They stand in two rows. | snake: And now all together! Left, right, hisss!
> Join the dance | Y:dance.laugh@l^straw snake:dance.happy@r *notes@c | You have arms! For snakes that is a sensation. You become the star of the show. | =8
> Clap and go on | Y:clap.happy@l^straw snake:bow.happy@r | They bow. It looks very funny without a waist. | +1
> Give them the old cookie | Y:hold.happy+cookie@l^straw snake:eat.yum@r | They have never had a cookie. They lay a red carpet to the next door for you. | ?4 +2

~pyramids chest@c Y:look.hmm@l^straw ant:carry.proud@r | The treasure room! But the chest is full of sand. | ant: We have taken everything to a safe place. Coin by coin. It took 300 years.
> Ask where it is now | Y:talk.shock@l^straw ant:point.proud@r | "Under your bed at home." "WHAT?" "Just a joke. Go straight on." | +1
> Help the ants to carry | Y:carry.sick+coin@l^straw ant:carry.happy@r coin@c | You carry for one day. You get an ant medal and lose some time. | -1
> Dig in the sand | Y:dig.happy@l^straw chest@c | You find a rope, two sandwiches from the year 1200 and a key. You keep the rope. | !1

~pyramids Y:stand.shock@l^straw door@r*1.5 | The last door. It is made of gold and has a keyhole as big as your head.
> Use the golden key | Y:cheer.happy@l^straw+key door@r*1.5 *sparkle@door | Click! Light comes out of the gap. It is warm and smells of popcorn ... | ?3 =1
> Knock | Y:stand.happy@l^straw door@r*1.5 | "It is open!" somebody calls. All those years, and nobody had ever knocked! | =2
> Push with all your power | Y:push.angry@l^straw door@r*1.5 | PULL, says a tiny sign. You see it a week later. | =9

~pyramids Y:stand.happy@l^straw cube@c*1.5 | The Golden Cube! It floats in the middle of the room. Around it there are 500 little holes in the walls.
> Take it very, very slowly | Y:hold.happy+cube@l^straw | You hold your breath for three minutes. Nothing happens. The holes were only for the fresh air! | =1
> Solve it first | Y:think.proud@l^straw cube@c*1.5 *sparkle@cube | One more turn ... and click! The whole pyramid begins to shine. | =3
> Put a cookie in its place | Y:hold.smug+cookie@l^straw cube@c | You take the cube and leave the cookie. The pyramid does not see any difference. It is a very old cookie. | ?4 =4

~pyramids mummy:sit.proud@r^pharaoh Y:stand.shock@l^straw | On a golden throne sits the Pharaoh, and he is bored. | mummy: At last a visitor! Can you play cards?
> Play cards with him | Y:sit.happy@l^straw mummy:sit.laugh@r^pharaoh | He has not laughed since the invention of the wheel. In the end he gives you his cube. | =2
> Ask for the Golden Cube | Y:talk.shy@l^straw mummy:think.hmm@r^pharaoh | "That thing? I never could solve it. Take it, and show me how!" | =3
> Sit down on the throne | Y:sit.smug@r^straw mummy:stand.happy@l^pharaoh | "Thank you!" calls the Pharaoh, and runs out into the sun. Now it is your job. | =10
`, ends: `
The Golden Cube | ~desert Y:cheer.proud+cube@c^straw camel:clap.happy@r *sparkle@c | You come out with the Golden Cube. The camel puts on sunglasses. "Not bad," it says, "for somebody with a map like that."
Popcorn With the Pharaoh | ~pyramids Y:sit.laugh+popcorn@l^straw mummy:sit.laugh@r^pharaoh | It is the Pharaoh's movie theatre! Every evening he watches the stars through a hole in the roof. From today on there is a second chair.
The Shining Pyramid | ~desert !night Y:stand.wow@l^straw pyramids@r *stars@c | The pyramid shines over the whole desert like a lamp. People come from far away. And the camel sells lemonade.
The Cookie Trick | ~desert Y:run.laugh+cube@c^straw camel:run.laugh@r | You have the cube, and the cookie guards the pyramid. It is very good at its job. Nobody has ever dared to eat it.
Nothing but Bandage | ~pyramids Y:stand.silly@c^straw toiletpaper@r | You have 300 metres of bandage, and no mummy. You go home and never have to buy toilet paper again.
Lost in the Wardrobe | ~pyramids Y:stand.silly@c^pharaoh | You are in the Pharaoh's wardrobe, between 900 white skirts. You look very good in them. Nobody ever finds you, and you do not mind.
The Trumpet Duo | ~dungeon Y:hold.happy+trumpet@l^straw mouse:hold.happy+trumpet@r *notes@c | Down there lives a mouse with two trumpets. Now you are a band. Your first song is called "Somebody Get Us Out of Here."
The Star of the Snakes | ~dungeon Y:dance.proud@c^party snake:dance.happy@l snake:dance.happy@r | Two shows every day, three on Sundays. The snakes clap by hissing. You learn to like it.
Push or Pull | ~pyramids Y:lie.sleep@c^straw door@r sign@l | A week of pushing makes you very tired, but also very strong. You win the next arm-wrestling match at school.
Pharaoh for a Day | ~pyramids Y:sit.proud@c^pharaoh cat:bow.happy@r | Everybody brings you grapes, and nobody lets you go out to play. On Monday you look for somebody who wants the job.` },
    { title: 'The Toy Shop at Midnight', sub: 'Get back to shelf seven before the shop opens!', kind: 'bear', hat: 'bow', who: 'robot rabbit monkey duck penguin mouse', sets: 'toyroom shop factory toyroom', things: 'key a wind-up key|spoon a spoon|battery a battery|flag a little flag', colours: ['#be185d', '#fbcfe8'],
      you: 'You are Button, a teddy bear. At midnight you fell from your shelf. At eight o\'clock a girl will come to buy you. So hurry up!', scenes: `
~toyroom !night Y:sit.dizzy@c^bow clock@r | Plop! You sit on the floor. Your shelf is very, very high up. The clock strikes twelve, and all the toys wake up.
> Walk to the big stairs | Y:walk.happy@l^bow ladder@r | The first step is as tall as you. But a bear does not give up! | +1
> Call the toy train | Y:wave.happy@l^bow train@r | "Shelf seven? That is not on my way, but I am bored." All aboard! | +2
> Ask the robot | Y:talk.hmm@l^bow robot:think@r | "Shelf-seven-is-up," it says. That is true, but it does not help very much. | +1

~toyroom !night robot:stand.sad@r Y:stand.hmm@l^bow | A robot stands still in the middle of a step. | robot: My ... battery ... is ... empty ...
> Give it the battery | Y:hold.happy+battery@l^bow robot:cheer.happy@r *sparkle@r | It jumps up, puts you on its shoulders and runs up three shelves! | ?3 +2
> Push it | Y:push.angry@l^bow robot:fall.dizzy@r | It falls on top of you. You lie there until the morning. | =5
> Hang a sign on it: BACK SOON | Y:hold.happy@l^bow sign@c robot:stand@r | That is the least you can do. You walk on. | +1

~shop !night duck:stand.proud@r^sailor duck:stand.proud@ru^sailor Y:stand.shock@l^bow | The rubber ducks have built a pirate ship out of a shoe box. | duck: Halt! Quack! Who are you?
> Say "A bear of the sea" | Y:salute.proud@l^bow duck:cheer.happy@r^sailor | You become Captain Button. The ducks will never let you go again. | =6
> Wave the little flag | Y:hold.happy+flag@l^bow duck:cheer.happy@r^sailor | "The flag! The flag!" They salute and sail you to the next shelf. | ?4 +2
> Say "Nobody" | Y:tiptoe.shy@l^bow duck:think.hmm@r^sailor | "Nobody may pass!" calls the duck. "Exactly," you say, and you pass. | +1

~toyroom !night Y:stand.scared@l^bow rabbit:stand.evil@r | The wind-up rabbits beat their drums, and they march right at you. They cannot stop.
> Pull out a wind-up key | Y:pull.brave+key@l^bow rabbit:stand.happy@r | One after another they stop. "Thank you! We have been marching since Easter." You may keep the key. | !1
> March with them | Y:walk.silly@l^bow rabbit:walk.happy@r drum@c | Left, right, left, right. They march up a ramp. How practical! | +2
> Hide in the drum | Y:hide.scared@c^bow drum@c*1.5 rabbit:stand.grin@r | Boom. Boom. Boom. You should not have done that. Your ears ring until Friday. | -1

~shop !night Y:stand.think@l^bow doll:stand.smug@r | The Princess Doll has a tea party. There is no tea. | sister: You are late, and you have no hat!
> Put a cup on your head | Y:stand.silly@l^top sister:clap.happy@r | "How modern!" Soon everybody wears a cup. You get the tiny silver spoon. | !2
> Sit down and say nothing | Y:sit.bored@l^bow sister:talk.happy@r | The party lasts four hours, and nobody says one true word. You have lost a lot of time. | -1
> Pour tea that is not there | Y:hold.proud+teapot@l^bow sister:sit.love@r | "Two sugars?" "Please!" Afterwards she shows you her private elevator. | +2

~toyroom !night Y:look.shock@l^bow mouse:stand.evil@r | A real mouse! It is not a toy, and it bites. | mouse: Mmm. You are full of soft cotton, right? I need a bed.
> Give it a doll's cushion | Y:hold.happy+pillow@l^bow mouse:sleep.happy@r | The mouse falls asleep at once. You cover it with a handkerchief and tiptoe away. | +1
> Show your teeth | Y:roar.angry@l^bow mouse:laugh@r | You have no teeth. You are a teddy bear. The mouse laughs, and you both become friends. | +1
> Offer your tummy | Y:lie.happy@c^bow mouse:sleep.love@c | You are the best bed in the world. Sadly the mouse has eleven brothers and sisters. | =7

~factory !night Y:stand.shock@l^bow robot:stand@r gift@c | The packing machine! It packs everything that comes too near.
> Jam it with the spoon | Y:push.brave+spoon@l^bow robot:stand.dizzy@r | Crrrk. It stops and hiccups. On the other side there is an elevator to shelf six. | ?2 +2
> Run through | Y:run.scared@c^bow gift@r | Nearly! You now wear a very pretty ribbon, but you are through. | +1
> Stand still and look expensive | Y:stand.proud@c^bow gift@r | You are packed, stamped and sent to Greenland. | =8

~toyroom !morning Y:climb.scared@c^bow ladder@c clock@r | It is five to eight! Shelf seven is right above you, but the ladder ends one step too early.
> Wind up the jumping frog | Y:jump.happy@c^bow frog:jump.laugh@b | Crrk, crrk, crrk. BOING! It is a landing with ten points out of ten. | ?1 =1
> Call for help | Y:shout@c^bow robot:push.happy@b rabbit:push.happy@lb | All the toys that you met tonight come and build a tower. At the very top: you! | =2
> Jump | Y:jump.brave@c^bow ladder@c | You miss the shelf, and land in a shopping bag. | =9

~shop !morning girl:stand.happy@r Y:sit.happy@l^bow door@b | The door opens. The girl is here! But you are sitting on the wrong shelf, between the toasters.
> Wave the little flag | Y:hold.happy+flag@l^bow girl:stand.shock@r | She rubs her eyes. Did that bear just ...? She runs to you. | ?4 =1
> Look at her very, very lovingly | Y:sit.love@l^bow girl:hug.love@r | It works. It always works. | =3
> Hide behind a toaster | Y:hide.shy@l^bow toaster@c girl:look.sad@r | You are too shy. She walks past. But then it smells of toast ... | =10

~toyroom !morning Y:sit.proud@c^bow rabbit:sit.happy@r | You did it! You sit on shelf seven, with one minute to go. Next to you sits an old rabbit with one ear. | rabbit: Nobody has ever bought me.
> Sit very close to him | Y:sit.love@c^bow rabbit:sit.love@r | When the girl takes you, she cannot take you without him. Your arms are somehow tied together. | =4
> Make him pretty | Y:hold.happy@c^bow rabbit:stand.happy@r^bow | You give him your bow. Now there are two bears with a bow. Well, nearly. | =4
> Smile at the door | Y:sit.happy@c^bow girl:run.happy@r | The door goes "ding." Here she comes, and she looks only at you. | =3
`, ends: `
Ten Points for the Landing | ~bedroom Y:sit.happy@c^bow girl:sleep.happy@r | The girl takes you home. At night you tell her about the wind-up frog. She thinks that she is dreaming.
The Toy Tower | ~toyroom girl:stand.shock@l Y:sit.proud@c^bow robot:stand.grin@r | The girl finds you on top of a tower of toys. "I will take them all," she says. Her grandmother needs to sit down.
Love at First Sight | ~street girl:hug.love@c Y:sit.love@c^bow | You go home in her arms, not in a bag. Bears notice such things.
Two Are Better Than One | ~bedroom girl:sleep.happy@c Y:sit.love@l^bow rabbit:sit.love@r | "Mom, they are holding hands!" So you both go home. The old rabbit snores a little, but nobody minds.
Bear Under Robot | ~toyroom Y:lie.dizzy@c^bow robot:lie.happy@c | You are sold together, as a "modern work of art," to a museum. You have a room of your own.
Captain Button | ~shipdeck Y:stand.proud@c^pirate duck:stand.proud@r^sailor duck:stand.proud@l^sailor | You sail the seven shelves and find the legendary Lost Sock. The girl buys a pirate ship and gets a captain for free.
Twelve Mice and a Bear | ~toyroom Y:lie.happy@c^bow mouse:sleep.happy@l mouse:sleep.happy@r *zzz@c | It is warm, it is soft, and nobody has ever needed you so much. Who wants a shelf?
Greetings From Greenland | ~snow Y:stand.happy@c^beanie polarbear:hug.love@r | You live with a real polar bear now. He thinks that you are his little brother.
The Wrong Bag | ~kitchen Y:sit.silly@c^bow grandma:stand.shock@r | You wake up between two leeks and a loaf of bread. Grandma wanted onions. She keeps you anyway.
The Toast Bear | ~shop Y:sit.happy@c^bow toaster@r | You have learned to work all the toasters. You are now the head of the kitchen department.` },
    { title: 'Lost on Planet Jelly', sub: 'Three parts are missing, and everything wobbles', kind: 'girl', hat: 'space', who: 'alien octopus snail jellyfish robot caterpillar', sets: 'alienland cave lab alienland', things: 'wrench a wrench|magnet a magnet|lantern a lantern|jam a pot of jam', colours: ['#7c3aed', '#a7f3d0'],
      you: 'You are Nova. Your rocket has landed on its nose. To fly home you need fuel, a new engine screw, and somebody who knows which way is up.', scenes: `
~alienland Y:stand.shock@l^space rocket@r | BUMP! Your rocket sticks in a green hill. The hill says "Ouch." Everything here is made of jelly.
> Say sorry to the hill | Y:bow.shy@l^space hill@r | "No problem," says the hill. "Just scratch me there ... a bit more left ... aah." It rolls you down on the right side. | +2
> Look at the rocket | Y:look.sad@l^space rocket@r | A screw is gone, the tank is empty, and somebody has licked the window. | +1
> Taste the ground | Y:eat.yum@c^space | Raspberry! You should not eat the ground. You eat a little more. | +1

~alienland alien:stand.hmm@r alien:stand.hmm@ru Y:stand.hmm@l^space | Two aliens argue about which one of them is upside down. | alien: You there! Tell HIM that he is wrong!
> "You are both right" | Y:talk.happy@l^space alien:hug.love@r alien:hug.love@ru | They hug so hard that they stick together. They give you their wrench. They cannot hold it anymore. | !1
> "You are both wrong" | Y:talk.smug@l^space alien:think.shock@r alien:think.shock@ru | They are still thinking about it today, and so are you. You are now the third one. | =5
> Walk past on your hands | Y:tip.silly@c^space alien:stand.shock@r | "THAT is how you stand!" they call. You walk on very proudly. | +1

~cave Y:stand.scared@l^space !night | A dark cave. It goes: glop ... glop ... glop.
> Light the lantern | Y:hold.happy+lantern@l^space snail:stand.grin@r | It is a very shy snail with a very big nose. It shows you the way out at the back. | ?3 +2
> Glop back | Y:talk.silly@l^space snail:cheer.happy@r | "Glop?" "Glop!" You have just become engaged to a snail. | =6
> Hold on to the wall | Y:tiptoe.scared@l^space | The wall is sticky, and you lose a glove. But you come out on the other side. | +1

~lab robot:stand.sad@r Y:stand.think@l^space | A little robot stands on its head in a jelly lake. | robot: Help! My-magnet-pulls-me-down!
> Take the magnet off | Y:pull.happy@l^space robot:cheer.happy@r | Plop! "Thank-you! Please-keep-it. Please. Keep. It." | !2
> Turn it around | Y:push.happy@l^space robot:jump.shock@r | Now the magnet pulls upwards. Good-bye, little robot! You quickly hold on to its leg and fly along. | +2
> Ask whether it can swim | Y:talk.hmm@l^space robot:stand.bored@r | "I-am-a-toaster," says the robot. You did not see that coming. | +1

~alienland Y:stand.shock@l^space octopus:stand.proud@r | A purple king with eight arms shakes your hand. All the hands at once. | octopus: Welcome, new cook! What is there for lunch?
> Give him the jam | Y:hold.happy+jam@l^space octopus:eat.yum@r | On a planet of jelly nobody had ever thought of jam. He orders his soldiers to carry you wherever you like. | ?4 +2
> Cook something | Y:hold.hmm+pot@l^space octopus:cheer.love@r | Jelly soup with jelly and a side of jelly. He loves it. You will have to cook tomorrow as well. And on Sunday. | =7
> "I am not the cook!" | Y:talk.shy@l^space octopus:think.hmm@r | "That is what the last one said, too," the king sighs. He lets you go. | +1

~alienland Y:jump.scared@c^space jellyfish:fly.happy@r | The ground here is so soft that you jump higher with every step. And higher. And higher!
> Lie down flat | Y:lie.scared@c^space jellyfish:fly.laugh@r | It stops wobbling. Then you crawl. It takes an hour, and the jellyfish laugh at you. | -1
> Hold on to a jellyfish | Y:fly.happy@l^space jellyfish:fly.happy@c | "Sky taxi," it says. "That makes one song, please." You sing, and it flies faster so that it is over soon. | +2
> Jump as high as you can | Y:fly.shock@c^space moon@ru | Hello, moon! Nobody has ever been here without a rocket. It is beautiful, and it is quiet. Very quiet. | =8

~cave caterpillar:sit.hmm@r Y:stand.happy@l^space pot@c | A fat caterpillar stirs in a pot. | caterpillar: Fuel, jam or soup? I always forget which one it was.
> Ask for the jam | Y:hold.happy+jam@l^space caterpillar:wave.happy@r | "One big pot. Do not put it into a rocket, that would be a mess!" | !4
> Smell it | Y:look.sick@l^space caterpillar:think@r pot@c | It is fuel. It is soup, too. You sneeze for half an hour, but in the right direction. | +1
> Ask for a light | Y:hold.happy+lantern@l^space caterpillar:sit.happy@r | "Take my lantern. I only need it in winter, when I am a butterfly." | !3

~alienland Y:look.happy@l^space rocket@r | There is your rocket again! But the screw is still missing, and the engine coughs.
> Use the wrench and a hard candy | Y:push.happy+wrench@l^space rocket@r *sparkle@rocket | A hard candy makes a wonderful screw. Crrk, crrk. Done! It even smells of lemon. | ?1 =1
> Fill the tank with jelly | Y:pour.hmm@l^space rocket@r | Glop, glop, glop. The engine burps. Then it roars! Or does it giggle? | =2
> Press the red button | Y:point.grin@l^space rocket@r | You should have read the label: DO NOT PRESS, IT TICKLES. | =9

~lab Y:stand.think@l^space alien:stand.proud@r^top ufo@b | An alien with a very tall hat sells used spaceships. | alien: This one belonged to a grandmother. She flew only on Sundays!
> Swap your helmet for it | Y:stand.happy@l alien:stand.proud@r^space ufo@b | You have a flying saucer, and he has the most beautiful hat of his life. | =3
> Pick up the lost screw with the magnet | Y:hold.proud+magnet@l^space alien:stand.shock@r^top | Clack! The screw was under his hat the whole time. "How did THAT get there?" | ?2 =1
> Ask whether you may drive first | Y:sit.happy@c^space ufo@c alien:stand.scared@r^top | You drive once around the planet, and then once more. He stops counting after the ninth round. | =10

~alienland alien:stand.happy@r alien:cheer.happy@ru Y:stand.love@l^space | The aliens have made a party for you. There is jelly. | alien: Stay a little, Nova!
> Stay a little | Y:dance.happy@l^party alien:dance.happy@r *notes@c | You teach them Ring Around the Rosie. They are VERY good at the falling down part. | =4
> Ask them to push your rocket | Y:point.happy@l^space alien:push.happy@r rocket@rb | All together now: one, two, GLOP! The jelly ground throws you right up into the sky. | =2
> Give everybody jam | Y:hold.happy+jam@l^space alien:cheer.love@r | It is the most important day in the history of the planet. They build a statue. It wobbles. | ?4 =4
`, ends: `
Home With a Lemon Screw | ~space rocket@c Y:wave.happy@l^space planet@r | You fly home. It smells of lemon the whole way. Your mother asks why you are sticky.
The Rocket That Giggles | ~space rocket@c star@r star@l Y:fly.laugh@lb^space | With jelly in the tank a rocket flies in big, soft jumps. Boing! Past the moon. Boing! Past the sun. Boing! Home.
Grandmother's Flying Saucer | ~street ufo@c Y:sit.proud@c^cap grandma:stand.shock@r | You park in front of your house. On the back is a sticker: I BRAKE FOR COMETS.
Guest Star on Planet Jelly | ~alienland statue@c Y:stand.proud@l^space alien:cheer.happy@r | You go home after the party. But once a year they pick you up again. Your best friend may come along.
The Third One | ~alienland Y:think.hmm@c^space alien:think.hmm@r alien:think.hmm@l | "So, who is upside down?" You still do not know. But you have two new friends, and a lot of time.
The Snail Wedding | ~cave Y:stand.shock@l^flower snail:stand.love@r^flower bigcake@c | The snail is very polite and very slow. Before it has said "I do", you are home and grown up.
The King's Cook | ~castlehall Y:stand.proud@l^chef octopus:eat.love@r | On Monday jelly, on Tuesday jelly, on Wednesday surprise jelly. The surprise is that it is jelly.
Girl on the Moon | ~moon Y:sit.happy@c^space planet@r *stars@c | You have a whole moon to yourself. On Thursdays a jellyfish comes with the newspaper.
It Tickles | ~alienland rocket:laugh@c Y:fall.laugh@r^space | The rocket laughs and cannot stop. You laugh, too. You laugh all the way home, over and over.
One Hundred Rounds | ~space ufo@c Y:sit.cool@c^goggles alien:cheer.happy@rb | You win the Great Jelly Race, and the year after as well. Nobody has ever seen a driver like you. Nobody has ever seen a driver here at all.` },
    { title: 'First Day at Ghost School', sub: 'Find classroom thirteen before the bell rings', kind: 'ghost', hat: 'bow', who: 'skeleton bat owl spider cat zombie', sets: 'hauntedhouse library classroom graveyard', things: 'bell a bell|book a book of spooks|feather a feather|candle a candle', colours: ['#4338ca', '#e0e7ff'],
      you: 'You are Boo-Boo, the smallest ghost in the whole school. Today is your first day. And you are already late!', scenes: `
~hauntedhouse !night Y:float.scared@l^bow door@r skeleton:stand.bored@rb | The school gate. An old skeleton guards it. | skeleton: Classroom 13? That one is not there on Mondays.
> Say that today is Tuesday | Y:talk.hmm@l^bow skeleton:think.shock@r | He counts on his fingers. Then he counts on his ribs. "So it is! Up the stairs, little one." | +1
> Fly through the wall | Y:float.proud@c^bow | It is your very first wall. It tickles! On the other side is the first floor. | +2
> Cry a little | Y:float.cry@l^bow skeleton:hug.happy@r | "There, there." He gives you his own little bell. "Ring it when you are lost." | !1

~hauntedhouse !night Y:float.shock@l^bow skeleton:stand.laugh@r | A skeleton without a head comes down the stairs. | skeleton: Have you seen my head? It was here a minute ago.
> Point under his arm | Y:point.happy@l^bow skeleton:stand.happy@r ball@rb | "There it is! Always in the last place you look." You have a new friend with a good head. Sometimes. | +1
> Play soccer with it | Y:kick.laugh@l^bow ball@c skeleton:run.angry@r | It is the best ball ever, and it laughs when it flies! You forget the time. | =5
> Ring the bell | Y:hold.happy+bell@l^bow skeleton:stand.happy@r | The head calls "I'm coming!" and jumps to its place. As a thank-you he carries you up two floors. | ?1 +2

~library !night owl:sit.angry@r^top Y:float.shy@l^bow book@c | The library. The librarian is an owl, and she hears everything. | owl: Shhh! You are breathing too loudly!
> "I do not breathe at all" | Y:float.proud@l^bow owl:sit.shock@r^top | She thinks. "A good student at last!" She gives you the big book of spooks. | !2
> Breathe out | Y:float.scared@l^bow owl:sit.angry@r^top book@c *wind@c | All the pages turn at once. You have to put them in order again. Number 1 to 999. | -1
> Read over her shoulder | Y:read.happy@l^bow owl:read.happy@r^top | It is a story about a child in the daylight. So spooky! You read until the last page. | =6

~classroom !night zombie:stand.proud@r^cap Y:float.shock@l^bow | Two big ghosts and a zombie block the way. | zombie: First show us how you spook, baby!
> Open the book of spooks | Y:read.proud+book@l^bow zombie:faint.shock@r^cap | You read page one. The zombie faints. You should have read page one more quietly. | ?2 +2
> Tickle them with a feather | Y:hold.grin+feather@l^bow zombie:fall.laugh@r^cap | They roll over the floor. "Stop! You are in our gang!" | ?3 +2
> Say "Boo" very quietly | Y:float.shy@l^bow zombie:stand.love@r^cap | "Ooooh, how sweet!" It is the worst thing that can happen to a ghost. But they let you through. | +1

~hauntedhouse !night Y:float.sad@l^bow mirror@c | A mirror. You cannot see yourself in it. Nobody told you that this would happen!
> Wave | Y:wave.happy@l^bow ghost:wave.happy@r | Somebody waves back! It is a mirror ghost. He has never had a friend on this side. | =7
> Put a hat on | Y:float.grin@l^top mirror@c | Now you see a flying hat. That is much better. And so elegant! | +1
> Look behind the mirror | Y:look.happy@l^bow mirror@c candle@r | You find a secret room with a candle. It burns blue, and it never gets smaller. | !4

~graveyard !night cat:sit.proud@r Y:float.scared@l^bow | The schoolyard. A black cat sits on the wall. | cat: I have nine lives, and today I am bored in all of them.
> Play tag | Y:float.laugh@c^bow cat:run.laugh@r | You cannot catch her, and she cannot catch you, because her paw goes through you. It is a very long game. | -1
> Pet her | Y:hug.love@l^bow cat:lie.love@r | She purrs. Then she pulls a feather out from behind her ear. "For you. It was a cheeky bird." | !3
> Ask the way | Y:talk.happy@l^bow cat:point.smug@r | "Straight on, through the third stone, then left. Say hello to Uncle Otto." You do. He waves. | +1

~hauntedhouse !night Y:stand.shock@l^bow pot@c grandma:stand.grin@r^witch | The school kitchen. Today there is green soup. It looks at you.
> Eat it | Y:eat.yum@l^bow pot@c grandma:clap.happy@r^witch | It falls right through you and onto the floor. "Never mind," says the cook. "Everybody has that on the first day." | +1
> Add a little more salt | Y:hold.grin@l^bow pot@c grandma:stand.shock@r^witch *boom@c | BOOM! Now you are green. Green ghosts go to another school. | =8
> Ask what is in it | Y:talk.hmm@l^bow grandma:think.hmm@r^witch | "Love," says the cook. "And frogs." You are suddenly in a great hurry. | +2

~classroom !night Y:float.happy@l^bow door@r | Classroom thirteen! But the door is made of silver, and ghosts cannot go through silver.
> Ring the little bell | Y:hold.happy+bell@l^bow door@r | "Somebody is at the door!" calls a friendly voice. So simple. So polite. | ?1 =1
> Light the blue candle | Y:hold.happy+candle@l^bow door@r *sparkle@door | In the blue light the silver door becomes as thin as paper. You float in like a star. | ?4 =3
> Wait until somebody comes out | Y:sit.bored@l^bow door@r clock@b | You wait. In the evening they all come out. You have missed the whole first day. | =9

~classroom !night owl:stand.angry@r^top Y:float.shy@l^bow | The bell rings, and you fly in at the last moment. Everybody stares at you. | owl: And who are YOU?
> Say "Boo-Boo" with a small voice | Y:float.shy@l^bow owl:stand.love@r^top | "Boo-Boo! What a wonderful, spooky name! Twice as spooky as Boo!" | =1
> Say it with the loudest voice in the world | Y:roar.brave@l^bow owl:faint.shock@r^top *wind@c | The windows fly open. The lamps go out. Then everybody claps, and claps, and claps. | =2
> Turn around and fly away | Y:float.scared@r^bow door@r | You fly and fly until you are at home in bed. But your mother is not angry. She laughs. | =10

~classroom !night Y:float.happy@c^bow zombie:sit.happy@r skeleton:sit.happy@l | There is only one free chair: between the zombie and the skeleton. | skeleton: Here! Sit with us! I have kept my head free for you!
> Sit down | Y:sit.happy@c^bow zombie:hug.happy@r skeleton:hug.happy@l | You fall through the chair. Everybody laughs, and you laugh, too. It is a good school. | =4
> Read them something from the book | Y:read.proud+book@c^bow zombie:sit.love@r skeleton:sit.love@l | The best spooky story, and you do all the voices. The teacher forgets the lesson. | ?2 =2
> Bring out the feather | Y:hold.grin+feather@c^bow zombie:fall.laugh@r skeleton:fall.laugh@l | It becomes the funniest first lesson of the year. The skeleton has to look for his ribs afterwards. | ?3 =4
`, ends: `
The Most Polite Ghost | ~classroom !night owl:stand.happy@r^top Y:float.proud@l^bow medal@c | You get a little star for knocking. No ghost has ever had one before. They always come through the wall.
The Loudest Boo in the World | ~hauntedhouse !night Y:float.proud@c^bow skeleton:cheer.happy@l zombie:cheer.happy@r | People hear it three towns away. They say "What was that?" You say: "That was ME."
The Blue Star | ~classroom !night Y:float.proud@c^bow *stars@c owl:clap.happy@r^top | You float in with a blue light all around you. From today on they call you "the Blue Star," and the smallest ghost feels very big.
Three Friends on a Chair | ~graveyard !night Y:sit.happy@c^bow zombie:sit.happy@r skeleton:sit.happy@l moon@b | A ghost, a zombie, and a skeleton, and one sandwich. Nobody can eat it. But sharing it is so nice.
The Great Head Match | ~graveyard !night Y:kick.happy@l^bow skeleton:cheer.happy@r ball@c | You win 3 to 2. The ball cheers for both teams. School? Oh. Right. Tomorrow!
The Child in the Daylight | ~library !night Y:read.scared+book@c^bow owl:read.scared@r^top | You and the owl read every spooky story about daylight. You have to sleep with the light OFF tonight.
The Friend in the Mirror | ~hauntedhouse !night Y:dance.happy@l^bow ghost:dance.happy@r^bow mirror@c | You dance, and he dances. He always knows exactly what you will do next. That is what friends are for.
The Green Ghost | ~factory Y:float.proud@c^hard frog:cheer.happy@r | At the school for green ghosts you learn to be a traffic light. You are the very best at "Go."
One Day Late | ~hauntedhouse !morning Y:sleep.happy@c^bow clock@r | You will go tomorrow. And tomorrow you will be the first one at the door. With a cushion and a sandwich.
Home in Bed | ~bedroom !night Y:lie.happy@c^bow ghost:hug.love@r^flower | "On my first day I flew away, too," says your mother. "Three times!" Tomorrow you will try it again, together.` },
    { title: 'The King\'s Pizza', sub: 'It must get there while it is hot!', kind: 'penguin', hat: 'cap', who: 'pig fox cow goose hedgehog raccoon', sets: 'street forest mountain castle', things: 'bell a bicycle bell|blanket a warm blanket|cheese a piece of cheese|umbrella an umbrella', colours: ['#dc2626', '#fef3c7'],
      you: 'You are Flip, the fastest pizza penguin in the land. King Bruno has ordered a number 7 with extra cheese. You have one hour!', scenes: `
~street Y:hold.proud+pizza@l^cap house@r | The pizza is hot, your cap sits well, and the king is hungry. Here we go!
> Take the scooter | Y:ride.happy@c^cap scooter@c | Brrrm! It is not the fastest one, but it has flames painted on it. | +2
> Walk | Y:walk.happy@c+pizza^cap | Penguins do not really walk. They wobble. But you wobble with style. | +1
> Slide on your belly | Y:slide.happy@c^cap *speed@c | The pizza sits on your back, and you whizz down the hill. Whee! | +2

~street pig:stand.angry@r^police Y:stand.shock@l+pizza^cap | A policeman stops you. He sniffs. | pig: Driving with the smell of pizza! That is not allowed when I am hungry!
> Give him the piece of cheese | Y:hold.happy+cheese@l^cap pig:eat.love@r^police | He cries a little, because it is so good. Then he drives in front of you with the siren on. | ?3 +2
> Show him the address | Y:point.proud@l^cap pig:salute.scared@r^police | "For the KING?!" He salutes so hard that his cap falls off. | +1
> Let him have one slice | Y:hold.shy+slice@l^cap pig:eat.yum@r^police | One slice. And then one more. And then only the box is left. | =5

~forest fox:stand.smug@r^racer Y:stand.angry@l+pizza^cap | The fox from "Fast Fox Pizza" jumps out of a bush! | fox: My pizza will be there first, birdy!
> Ring the bicycle bell | Y:hold.happy+bell@l^cap fox:fall.shock@r^racer | DING! He gets such a fright that he falls into his own pizza. Number 12, with a lot of sauce. | ?1 +2
> Race him | Y:run.happy@l^cap fox:run.angry@r^racer | You race until you have both forgotten where you wanted to go. But what a race! | =6
> Say "After you!" | Y:bow.smug@l^cap fox:run.proud@r^racer | He runs off, proud as a peacock. He runs in the wrong direction. | +1

~mountain !snowing Y:stand.cold@l+pizza^cap pizza@c | It snows! You like that. The pizza does not.
> Wrap it in the blanket | Y:hold.love+blanket@l^cap pizza@c | Now it is as warm as in bed. You sing it a little song. | ?2 +2
> Build an igloo around it | Y:push.happy@l^cap igloo@c | A lovely igloo! Three rooms and a balcony. You move in. | =7
> Run faster | Y:run.cold@c+pizza^cap *snow@c | Brr. You run so fast that the snow does not hit you. | +1

~mountain cow:stand.bored@r bell@c Y:stand.hmm@l+pizza^cap | A cow stands on the mountain road and chews. She has time. She has a lot of time.
> Talk about the weather | Y:talk.happy@l^cap cow:talk.happy@r | That was a mistake. She knows a lot about the weather. You lose half an hour. | -1
> Milk her | Y:hold.shy+milk@l^cap cow:stand.love@r | "At last somebody asks!" She gives you milk, and it becomes cheese while you run down the mountain. | !3
> Crawl between her legs | Y:crawl.shy@c^cap cow:stand.shock@c | It tickles her. She laughs for the first time since 2019. | +1

~street goose:stand.angry@r^nurse Y:stand.hmm@l+pizza^cap | Somebody has lost a lot of things on the road. A goose pushes a full cart. | goose: I am moving house! Hold this for a moment!
> Hold it | Y:hold.hmm+blanket@l^cap goose:run.happy@r^nurse | "Keep it, I have nine of them!" And she is gone. What a nice blanket! | !2
> Help to push | Y:push.sick@l^cap cart@c goose:sit.happy@r^nurse | Her new house is on top of a very high hill. Of course it is. | -1
> Ask what she does not need anymore | Y:talk.happy@l^cap goose:hold.happy@r^nurse | "This umbrella! It only works when it does not rain." | !4

~forest !rain Y:stand.scared@l+pizza^cap hedgehog:stand.sad@r | It is pouring rain. A hedgehog sits in a puddle with his suitcase. | hedgehog: My house has floated away.
> Open the umbrella for both of you | Y:hold.happy+umbrella@l^cap hedgehog:stand.love@r | He knows a tunnel under the whole forest. "I dug it myself. I was very bored." | ?4 +2
> Put him on top of the pizza | Y:hold.happy+pizza@l^cap hedgehog:sit.happy@c | He keeps it dry, and he only eats one olive. | +1
> Take him home with you | Y:hug.love@l^cap hedgehog:hug.love@r | You bring him home and make tea, and then you play one game, and one more, and one more. | =8

~castle Y:stand.proud@l+pizza^cap door@r knight:stand.angry@rb | The castle! But the drawbridge is up. Two minutes to go!
> Ring the bell | Y:hold.happy+bell@l^cap door@r | DING DING! "PIZZA!" shouts somebody inside, and the bridge comes down in one second. | ?1 =1
> Throw the pizza over the wall | Y:throw.brave+pizza@l^cap wall@r | It flies like a saucer, turning beautifully, higher and higher ... | =2
> Swim through the moat | Y:swim.happy@c^cap fish@r | You are a penguin! You had nearly forgotten that. The pizza swims next to you. | =9

~castlehall lion:sit.sad@r^crown Y:bow.happy@l+pizza^cap | King Bruno sits on his throne. His tummy makes a noise like thunder. | lion: Is it still hot?
> Take it out of the blanket | Y:hold.proud+pizza@l^cap lion:cheer.love@r^crown *steam@c | It steams! It is as hot as in the first minute. The whole court claps. | ?2 =1
> Say "Nearly" | Y:hold.shy+pizza@l^cap lion:roar.brave@r^crown *fire@c | The king breathes in and roars once over the pizza. Now it is hot. And a little black. | =3
> Say "Hot is out of fashion" | Y:talk.smug@l+pizza^cap lion:think.hmm@r^crown | "Oh?" says the king. "Really?" The next day the whole land eats cold pizza, and you are the minister of fashion. | =10

~castlehall lion:eat.yum@r^crown Y:stand.happy@l^cap | The king has eaten. He wipes his mouth. | lion: Wonderful! What do you wish for, little penguin?
> A new scooter | Y:cheer.happy@l^cap scooter@c | You get one of gold. It is beautiful, and it is so heavy that it does not move. | =3
> That he eats with you next time | Y:talk.shy@l^cap lion:stand.love@r^crown | The king is quiet for a while. Nobody had ever asked him that. | =4
> Fifty cents, please | Y:hold.proud@l^cap lion:laugh@r^crown | "And the tip?" He gives you a castle. A small one. With a garden. | =2
`, ends: `
Still Hot! | ~castlehall Y:stand.proud@c^crown lion:clap.happy@r^crown | You become the Royal Pizza Penguin. Your cap now has a tiny golden crown on it.
The Flying Pizza | ~castle lion:jump.happy@c^crown pizza@lu Y:cheer.happy@l^cap | It lands right on the king's plate. "Again!" he shouts. Since that day the bridge stays up at lunch time.
The Roar Makes It Crispy | ~castlehall lion:stand.proud@r^chef Y:stand.happy@l^cap pizza@c | The king has found his true talent. On weekends he now works in the pizza shop. As the oven.
Pizza for Two | ~castlehall lion:sit.happy@r^crown Y:sit.happy@l^cap table@c pizza@c | Every Friday you both eat together. He tells you about dragons. You tell him about traffic. He thinks yours is more exciting.
Officer Pig Is Full | ~street pig:sleep.happy@r^police Y:stand.sad@l^cap box@c | You write on the bill: "Eaten by the police." The king laughs so much that he forgets his hunger.
The Endless Race | ~beach fox:lie.happy@r^racer Y:lie.happy@l^cap pizza@c | In the evening you arrive at the sea. You share two cold pizzas. From now on you are called "Flip and Fox."
The Igloo on the Mountain | ~snow igloo@c Y:sit.happy@l^cap penguin:sit.love@r | There is a balcony, a view, and frozen pizza for the whole winter. Your family comes to visit, and stays.
Tea With a Hedgehog | ~livingroom hedgehog:sit.happy@r Y:sit.happy@l^cap teapot@c | The king waits. But some things are more important. In the end he comes himself, and brings cookies.
The Floating Pizza | ~river Y:swim.laugh@c^cap fish:swim.yum@r fish:swim.yum@l | The fish order three more. You open the first pizza boat in the world. It also delivers under water.
The Minister of Fashion | ~castlehall Y:stand.smug@c^top lion:stand.proud@r^party | You now decide what is modern. This week it is flat feet.` },
    { title: 'Detective Whiskers and the Missing Crown', sub: 'Everybody is a suspect, even the goldfish', kind: 'cat', hat: 'detective', who: 'dog parrot pig mouse duck goat', sets: 'street castlehall kitchen library', things: 'magnifier a magnifying glass|fish a fish|whistle a police whistle|photo a photo', colours: ['#334155', '#fcd34d'],
      you: 'You are Whiskers, the best detective in town. (You are the only one.) The Queen\'s crown is gone, and the royal party begins tonight!', scenes: `
~castlehall lioness:stand.sad@r Y:stand.proud@l^detective table@c | The Queen wrings her hands. | sister: It was here on the cushion! Now there is only a crumb!
> Look at the crumb | Y:look.hmm@l^detective cookie@c | Chocolate. With a hint of banana. Your nose never lies. You have a clue! | +2
> Ask who was in the room | Y:talk.hmm@l^detective sister:think@r | "The cook, the gardener, the parrot and a big bag that walked." "A bag that WALKED?" | +1
> Take a nap first | Y:sleep.happy@c^detective *zzz@Y | You are a cat. After four hours you wake up, and you have a wonderful idea: to start working. | -1

~kitchen pig:stand.scared@r^chef Y:stand.hmm@l^detective pot@c | The cook hides something behind his back. | pig: It is nothing! It is absolutely nothing!
> Look through the magnifying glass | Y:look.smug+magnifier@l^detective pig:stand.shy@r^chef | A love letter to the gardener. You promise to say nothing. He gives you a tip: "Look in the library!" | ?1 +2
> Ask for lunch | Y:eat.love+fish@l^detective pig:wave.happy@r^chef | Fish! You ask no more questions. You save a second one for later. | !2
> Arrest him | Y:point.angry@l^detective pig:cry.sad@r^chef | He did not do it. Now nobody cooks, and the party is over before it begins. | =5

~library parrot:stand.smug@r book@c Y:stand.think@l^detective | The parrot sits on the top shelf. He sees everything, and he repeats everything. | parrot: Psst! Hide it well! Psst! Hide it well!
> Ask who said that | Y:talk.hmm@l^detective parrot:stand.proud@r | "Ask who said that!" says the parrot. "TELL me!" "Tell me!" It goes on like this until the evening. | =6
> Show him the photo | Y:hold.happy+photo@l^detective parrot:stand.shock@r | "HIM! HIM!" he screams, and points at the man with the bag. That was quick! | ?4 +2
> Borrow a magnifying glass | Y:hold.proud+magnifier@l^detective book@r | It lies between two books about glass. Now you can see your own nose very, very big. | !1

~garden goat:stand.happy@r^straw flower@c Y:stand.hmm@l^detective | The gardener is a goat, and he has eaten most of the garden. | goat: Footprints? Yes! Delicious!
> Ask what they looked like | Y:talk.hmm@l^detective goat:think@r^straw | "Small, with four toes. And one had a hole in the sock." A hole in the sock! | +1
> Check his stomach with an X-ray | Y:push.proud@l^detective goat:stand.scared@r^straw | There is a lot in there: two boots, a clock, a bicycle. But no crown. You stay until you have written it all down. | -1
> Take a photo of the footprints | Y:hold.happy+camera@l^detective foot@c | Click! Evidence. You look very professional. | !4

~street dog:stand.angry@r^police Y:stand.smug@l^detective | Inspector Bruno, the dog. You do not like each other. That is a tradition. | dog: This is MY case, furball!
> Blow the police whistle | Y:hold.happy+whistle@l^detective dog:sit.shock@r^police | He sits down at once. He cannot help it. You walk past very slowly. | ?3 +2
> Work together | Y:hips.shy@l^detective dog:think.happy@r^police | A cat and a dog! It is the talk of the town. You solve everything except this case. | =7
> Throw a stick | Y:throw.grin@l^detective+stick dog:run.happy@r^police | Oh, it works every time. | +1

~street mouse:stand.scared@r Y:stand.evil@l^detective hole@c | A mouse! She knows everything in this town, and she is afraid of you. | mouse: I have a family! Forty-two of them!
> Promise not to eat her | Y:bow.happy@l^detective mouse:stand.happy@r | "Word of honour?" "Word of a cat." She laughs for a long time, and then she gives you a police whistle. "Found it!" | !3
> Give her the fish | Y:hold.happy+fish@l^detective mouse:cheer.love@r | For a fish that big she tells you ALL the secrets. Most of them are about cheese. One is about a secret door! | ?2 +2
> Look at her without a word | Y:stand.evil@l^detective mouse:talk.scared@r | "All right, all right! The bag went to the harbour, no, to the tower, no, back to the castle!" | +1

~livingroom fish:stand.bored@r goldfishbowl@r Y:look.love@l^detective | The royal goldfish. She was in the room when it happened! She is a witness. | fish: Blub.
> Learn goldfish language | Y:read.think+book@l^detective fish:talk.happy@r | It takes four years. Then you can ask. "I forgot," says the fish. | =8
> Look where she looks | Y:look.hmm@l^detective fish:look.happy@r | She looks at the curtain. The curtain has feet! No. It is only Grandpa King. He says: "Shh!" and winks. | +1
> Lick your lips | Y:stand.yum@l^detective fish:point.scared@r | She points with both fins. You did not even know that fish can do that. | +2

~castlehall !night Y:sneak.smug@l^detective bag@c monkey:hide.scared@r | The party begins. In the corner stands a big bag. It has feet, and a hole in the left sock.
> Blow the whistle | Y:hold.proud+whistle@l^detective monkey:jump.shock@r | PHEEEP! The bag jumps up, and out rolls the crown, and out rolls a very small monkey. | ?3 =1
> Put a banana in front of it | Y:hold.grin+banana@l^detective monkey:eat.yum@r | A tiny hand comes out. Then a second one. Then a whole family. | =2
> Say "What a lovely bag!" | Y:talk.smug@l^detective monkey:stand.shy@r | "Thank you," says the bag. And then: "Oh no." | =1

~tower !night Y:stand.shock@l^detective baby:sit.happy@r^crown | In the tower room somebody small sits on the floor, with the crown on his head and chocolate all around his mouth.
> Take a close look | Y:look.proud+magnifier@l^detective baby:laugh@r^crown | Chocolate fingers, banana crumbs, a tiny tooth mark on the gold. The Prince! He is one year old. | ?1 =3
> Play crown-throwing with him | Y:sit.laugh@l^detective baby:cheer.happy@r | After three hours he falls asleep, and you can carry everything downstairs. | =3
> Ask for a confession | Y:talk.hmm@l^detective baby:stand.proud@r^crown | "Gaga," says the suspect. You write: "He admits everything." | =9

~castlehall !night Y:stand.proud@l^detective grandpa:stand.shy@r sister:stand.shock@rb | Everybody is here. Every detective dreams of this moment. | Y: The thief is ... in this room!
> Show them the photo | Y:hold.proud+photo@l^detective grandpa:stand.shy@r | The sock with the hole! Everybody looks at the feet of Grandpa King. "I only wanted to polish it! As a surprise!" | ?4 =4
> Turn off the light | Y:stand.grin@l^detective !dark | Click. Dark. Clink. Light. The crown lies on the cushion again. Nobody knows who it was. But you do. | =4
> Point at Inspector Bruno | Y:point.evil@l^detective dog:stand.shock@r^police | It was not him. But it felt SO good. | =10
`, ends: `
The Bag With the Feet | ~castlehall monkey:sit.shy@r Y:stand.proud@l^detective crown@c | The little monkey only wanted to look like a queen for one day. The Queen laughs, and lends him her second-best crown.
A Whole Family of Monkeys | ~castlehall monkey:dance.happy@r^party monkey:dance.happy@rb^party Y:dance.happy@l^detective | They had come because of the party, and they did not have an invitation. Now they are the band.
The Smallest Thief in the World | ~bedroom !night baby:sleep.love@c^crown Y:sit.love@l^detective | You write in your notebook: "Case closed. The thief sleeps." You sleep, too, because you are a cat.
Grandpa's Surprise | ~castlehall grandpa:stand.proud@r sister:hug.love@c Y:stand.cool@l^detective | The crown shines as it has not shone for a hundred years. Grandpa King mends his sock. And you get a medal made of fish.
The Party Without a Cook | ~kitchen Y:stand.scared@l^chef *smoke@c *fire@r | So you have to cook. There is toast. There was toast. Now there are fire fighters.
The Echo | ~library parrot:talk.happy@r Y:talk.dizzy@l^detective | "I give up!" "I give up!" "No, I give up!" "No, I give up!" Somewhere a thief is eating cake.
Whiskers and Bruno | ~street dog:stand.proud@r^police Y:stand.proud@l^detective | You open an office together. On the door it says CAT & DOG. In the evening you fight about who may sit on the chair.
Blub | ~sea Y:swim.happy@c^detective fish:swim.happy@r | You speak perfect goldfish now. You know all the jokes. The best one goes: "Blub."
He Admits Everything | ~jail baby:sit.laugh@c Y:sit.bored@l^detective | The Queen was not amused about the handcuffs. You now have to babysit. Every day. He calls you "Kitty."
It Felt So Good | ~street dog:run.angry@r^police Y:run.laugh@l^detective | Inspector Bruno chases you through the whole town. It is the nicest evening for both of you in a long time.` },
    { title: 'The Dinosaur Taxi', sub: 'You are the driver. Your taxi has teeth.', kind: 'kid', hat: 'cap', who: 'triceratops frog lizard turtle mouse bird', sets: 'jungle forest river volcano', things: 'whistle a whistle|rope a rope|melon a big melon|umbrella an umbrella', colours: ['#15803d', '#fed7aa'],
      you: 'You are Kim, and this is Rexi, your taxi. She has two seats, two tiny arms, and no brakes. Today you have to drive Grandma Mammoth to her birthday party!', scenes: `
~jungle dino:stand.happy@r Y:stand.happy@l^cap | "Taxi!" somebody calls. Rexi jumps for joy. The earth shakes. | dino: Roooar? (That means: Left or right?)
> Left, through the trees | Y:ride.happy@l^cap dino:run.happy@c palm@r | Rexi does not go around the trees. She goes through them. That IS quicker. | +2
> Right, along the river | Y:ride.happy@l^cap dino:walk.happy@c | It is a lovely way with a lot of flowers. Rexi sniffs at every single one. | +1
> Straight on! | Y:ride.shock@l^cap dino:run.laugh@c | Straight on is a pond. Well, it WAS a pond. | +1

~jungle dino:sit.sad@r Y:stand.hmm@l^cap | Rexi sits down and does not want to go on. The tank is empty. That means: the tummy.
> Give her the big melon | Y:hold.happy+melon@l^cap dino:eat.love@r | Crunch. One bite. Now she runs like three taxis! | ?3 +2
> Look for leaves | Y:hold.hmm@l^cap+leaf dino:stand.sick@r | She eats meat, and melons, and shoes. Leaves are for the others. She looks at your shoes. | +1
> Let her sleep a little | Y:sit.happy@l^cap dino:sleep.happy@r *zzz@dino | She snores so loudly that a hill slides down. When she wakes up, it is another century. | =5

~river Y:stand.scared@l^cap dino:stand.scared@r river@b | A wide river. Rexi is afraid of water. You did not know that.
> Blow the whistle | Y:hold.happy+whistle@l^cap longneck:stand.happy@c | A long-neck puts up its head. "Bridge? With pleasure!" You drive over its back and down its tail. | ?1 +2
> Put the umbrella over her | Y:hold.happy+umbrella@l^cap dino:walk.happy@c | From below it is wet, and from above it is dry. She thinks that this is fair. | ?4 +2
> Teach her to swim | Y:swim.happy@l^cap dino:swim.laugh@c | She loves it! She loves it so much that she never comes out again. | =6

~forest triceratops:stand.angry@r^police Y:sit.shy@l^cap dino:stand.shy@lb | The traffic police: a dinosaur with three horns. | triceratops: No lights, no brakes, no licence plate!
> Sing Happy Birthday for Grandma | Y:sing.happy@l^cap triceratops:sing.love@r^police | The policeman joins in. He has a beautiful deep voice. He had been looking for a choir for years. | +1
> Say that she bites | Y:point.scared@l^cap dino:open.happy@c triceratops:run.scared@r^police | Rexi opens her mouth, only to yawn. He is gone before she has finished. | +2
> Pay the fine | Y:hold.sad+coin@l^cap triceratops:think.hmm@r^police | It costs forty stones. You have to go back and find some. | -1

~jungle turtle:stand.sad@r Y:stand.happy@l^cap dino:stand.happy@lb | A turtle waves at the edge of the road. | turtle: To the sea, please. I left home when I was young. I am 190 now.
> Take him with you | Y:ride.happy@l^cap turtle:sit.laugh@c dino:run.happy@b | "Wheee! Is THIS what fast is?" He cries with happiness. He gives you his old rope. | !2
> Say that the taxi is full | Y:shrug.shy@l^cap turtle:stand.sad@r | "Never mind. Maybe next century." You feel bad for the whole day. | +1
> Drive him to the sea at once | Y:ride.happy@l^cap turtle:cheer.happy@r | The sea is in the other direction. But have you ever seen a turtle that happy? | =7

~volcano Y:stand.shock@l^cap dino:stand.shock@lb volcano@r | The volcano hiccups. That is never a good sign.
> Throw the melon in | Y:throw.brave+melon@l^cap volcano@r | Gulp. The volcano burps, says "Excuse me" and is quiet. It was only hungry. | ?3 +2
> Hold its breath for it | Y:stand.silly@l^cap volcano@r | You hold your breath, and the volcano joins in. The hiccups are gone! Yours have begun. | +1
> Wait and see what happens | Y:sit.happy@l^cap volcano@r *fire@r | Boom! You and Rexi fly in a beautiful arc over the whole land. | =8

~forest lizard:stand.happy@r shop@r Y:stand.happy@l^cap | A lizard sells things that fell off other taxis. | lizard: Everything must go! Even me, in an hour!
> The whistle | Y:hold.happy+whistle@l^cap lizard:wave.happy@r | Pheep! Rexi lifts her ears. Does she have ears? Well, she lifts something. | !1
> The melon | Y:hold.happy+watermelon@l^cap lizard:wave.happy@r | It is bigger than you are. "Do not let the taxi see it!" says the lizard. Too late. | !3
> The umbrella | Y:hold.happy+umbrella@l^cap lizard:wave.happy@r | It has a hole. "So that you can see the sun!" says the lizard. | !4

~snow elephant:stand.happy@r^beanie Y:wave.happy@l^cap dino:stand.cold@lb | Grandma Mammoth is waiting with seven bags and a cake. | elephant: Good day, young man! Or are you a young woman? I do not have my glasses.
> Pull her up with the rope | Y:pull.sick+rope@l^cap elephant:lifted.laugh@c dino:stand.shock@b | Heave! And heave! Rexi becomes a little shorter, but it works. | ?2 =1
> Let HER drive | Y:sit.scared@c^cap elephant:ride.happy@r^racer | "I have not done that for 60 years," she says, and steps on the tail. Full speed! | =2
> Say that you do not take mammoths | Y:shrug.smug@l^cap elephant:stand.angry@r^beanie | That was a very, very big mistake. About five tons big. | =9

~meadow elephant:stand.shock@r^beanie dino:eat.shy@c Y:stand.shock@l^cap | The party! Everybody is here. And Rexi has just eaten the cake. All of it.
> Put the candles on the melon | Y:hold.proud+watermelon@l^cap elephant:cheer.love@r^party | Ninety candles on a melon! "I am allergic to cake anyway," whispers Grandma. | ?3 =3
> Say "It was the turtle" | Y:point.shy@l^cap turtle:stand.shock@r | Nobody believes you. The turtle has been eating the same leaf since yesterday. | =10
> Sing so loudly that nobody notices | Y:sing.happy@l^cap elephant:sing.happy@r^party dino:sing.happy@c | Everybody sings, and Rexi sings the loudest. Her breath smells of strawberries. | =4

~meadow elephant:stand.love@r^party Y:stand.shy@l^cap dino:stand.happy@lb | Grandma Mammoth wants to say something, and it gets quiet. | elephant: That was the best taxi ride of my life. What do I owe you?
> Nothing, it is your birthday | Y:hug.love@l^cap elephant:hug.love@r^party | Now she cries. When a mammoth cries, you need an umbrella. | =3
> A ride on your back | Y:ride.laugh@c^cap elephant:run.laugh@c^party dino:run.happy@l | So you ride on Grandma, and Rexi runs next to you. She has a break at last. | =4
> Two melons for the taxi | Y:point.happy@l^cap dino:cheer.love@c | Rexi licks you from bottom to top. It takes one second. You need a bath. | =1
`, ends: `
Five Stars for Rexi | ~jungle dino:stand.proud@c^crown Y:stand.proud@l^cap *stars@c | Grandma tells everybody about it. From now on the whole jungle stands in line for your taxi.
The Fastest Grandma | ~racetrack elephant:ride.happy@c^racer Y:sit.shock@l^cap flag@r | She wins the Stone Age Cup. Twice. You sit in the back and hold your hat. And your breakfast.
The Melon With 90 Candles | ~meadow elephant:sit.happy@r^party Y:sit.happy@l^cap watermelon@c | She blows. All the candles go out. So do all the lamps, and two people lose their hats.
Party Until Morning | ~meadow !morning dino:dance.happy@c^party elephant:dance.happy@r^party Y:dance.happy@l^cap | You drive everybody home, one after the other. It is a very long night, and nobody wants it to end.
The Taxi in the Museum | ~museum Y:stand.shock@l^cap dino:stand.happy@r | You have slept for 66 million years. In the museum they look for a guide who really knows about it.
The Swimming Taxi | ~sea dino:swim.happy@c Y:sit.cool@c^sailor | From today you are a water taxi. You only need a new sign and a very, very big towel.
The Sea at Last | ~beach !evening turtle:stand.love@c Y:sit.happy@l^cap dino:sit.happy@r | You sit in the sand next to each other. "So big," says the turtle. Grandma waits a little. She would understand.
Airmail | ~clouds dino:fly.laugh@c Y:fly.laugh@l^cap | You land exactly on the birthday cake. Right on time! But not very tidy.
Five Tons | ~meadow Y:walk.sad@c^cap elephant:sit.smug@r^beanie dino:stand.sad@l | Now YOU carry HER. It is uphill. She eats the cake while you do it.
The Turtle's Revenge | ~jungle turtle:stand.smug@r Y:run.scared@l^cap | He is not fast, but he never gives up. In forty years he will catch you.` },
    { title: 'Hamster in the Secret Lab', sub: 'Doctor Oops has pressed the wrong button again', kind: 'hamster', hat: 'goggles', who: 'rat rabbit monkey frog fly parrot', sets: 'lab factory spaceship lab', things: 'magnet a magnet|cheese a piece of cheese|battery a battery|mirror a mirror', colours: ['#0369a1', '#d9f99d'],
      you: 'You are Nut, a hamster. An hour ago you could only eat and run in a wheel. Then there was a flash, and now you can think. Your first thought is: GET OUT OF HERE!', scenes: `
~lab Y:stand.shock@l^goggles cage@c grandpa:sleep.happy@r^wizard | Doctor Oops sleeps on his keyboard. The door of your cage is open.
> Tiptoe past him | Y:tiptoe.scared@l^goggles grandpa:sleep.happy@r | He mumbles: "More ... cheese ... in the ... rocket ..." You do not want to know. | +1
> Read his notes | Y:read.think+book@l^goggles grandpa:sleep.happy@r | "Number 12: a hamster that thinks. Number 13: a door that bites." Good to know about the door! | +2
> Press a button, too | Y:push.grin@l^goggles *bolt@c | Whoops. Now the lamp can think as well. "Turn me off, I want to sleep," it says. | +1

~lab door:open.evil@r Y:stand.scared@l^goggles | Number 13: the door that bites. It licks its lips. | door: Come in, come in, little snack!
> Feed it the cheese | Y:throw.happy+cheese@l^goggles door:eat.love@r | It chews with its eyes closed. You walk through its open mouth. It smells of old socks. | ?2 +2
> Hold up the mirror | Y:hold.brave+mirror@l^goggles door:faint.scared@r | "AAAH! Is THAT what I look like?" It hides behind itself. | ?4 +2
> Tickle it at the keyhole | Y:hold.silly@l^goggles door:laugh@r | It laughs, and while it laughs it is open. But you have to be quick! | +1

~lab rat:stand.evil@r^top Y:stand.hmm@l^goggles | A rat in a white coat. He has been able to think for three weeks, and it has not been good for him. | rat: Join me, and we will rule the world! Or at least the kitchen!
> Join him | Y:stand.evil@l^goggles rat:laugh.evil@r^top | Mwahaha! You practise the laugh for weeks. The world has to wait. | =5
> Ask who washes the dishes | Y:talk.smug@l^goggles rat:think.shock@r^top | He had not thought about that. If you rule the world, you have to wash ALL the dishes. He gives up. | +1
> Swap a battery for your silence | Y:hold.happy+battery@l^goggles rat:stand.shy@r^top | "Here. But you have never seen me!" You have never seen him. Who? | !3

~factory robot:stand.angry@r Y:stand.scared@l^goggles | The cleaning robot. It has found hair on the floor. Yours. | robot: Dirt-detected!
> Pull it away with the magnet | Y:pull.happy+magnet@l^goggles robot:stand.shock@r | Clonk. It hangs on the wall like a picture. "This-is-not-in-my-program," it says. | ?1 +2
> Jump on top | Y:ride.happy@c^goggles robot:stand.angry@c | You ride on it through the whole house. It looks for the dirt everywhere. Except above. | +2
> Run into the dust bag | Y:hide.shock@c^goggles | It is warm and soft in here. There are also 14 buttons, a raisin, and a friendly beetle. | =6

~lab frog:stand.proud@r^crown Y:stand.hmm@l^goggles | A frog with a cable on his head. | frog: I can tell the future! You will say "Really?"
> "Really?" | Y:talk.shock@l^goggles frog:stand.smug@r^crown | "See!" For one fly he tells you the code of the last door. It is 1, 2, 3, 4. Doctor Oops is not good at codes. | +2
> Say something else | Y:think.smug@l^goggles frog:stand.shock@r^crown | "Pancake," you say. The frog has never been so wrong. He has to lie down. | +1
> Ask what you will be | Y:sit.love@l^goggles frog:think.happy@r^crown | "I see ... a big stage ... a lot of light ... and a very small piano ..." | =7

~spaceship Y:stand.shock@l^goggles rocket@r monkey:stand.happy@rb^space | There is a rocket in the basement! A monkey in a space suit checks his list. | monkey: Good that you are here, partner! Lift-off in 3, 2 ...
> Jump out at the last moment | Y:jump.scared@l^goggles rocket@r *smoke@r | Phew! You are singed a little. From the smoke falls a magnet. You keep it. | !1
> "One more second, please!" | Y:shout@l^goggles monkey:think.hmm@r^space | "How many is that?" He has to look it up. You close the door from the outside. | +1
> Stay seated | Y:sit.brave@c^space rocket@c | 1. 0. Hamster in space! Nobody asked you whether you get travel-sick. | =8

~lab fly:fly.happy@c^wizard Y:stand.think@l^goggles table@r cheese@r | The professor's breakfast still stands on the table. A very big fly sits next to it. | fly: Bzz! Take what you want! He never notices. He once ate a sponge.
> Take the cheese | Y:hold.love+cheese@l^goggles fly:wave.happy@r | You do not eat it. You do NOT eat it. It is very hard for a hamster. | !2
> Take the little mirror | Y:hold.hmm+mirror@l^goggles fly:wave.happy@r | You see yourself for the first time. "Hello, good-looking!" | !4
> Eat the sponge | Y:eat.sick@l^goggles fly:laugh@r | It tastes like breakfast at Doctor Oops's. You hiccup soap bubbles for a while. They carry you a bit ahead! | +2

~factory Y:stand.think@l^goggles door@r*1.4 | The last door is made of steel. Next to it is a keypad, and the light is off.
> Put in the battery and type 1, 2, 3, 4 | Y:push.proud+battery@l^goggles door@r*1.4 *sparkle@door | Beep, beep, beep, beep. "Welcome, Doctor Oops!" says the door. You nod like a professor. | ?3 =1
> Run in a wheel until there is power | Y:run.happy@c^goggles wheel@c *bolt@c | That is the ONE thing that you have practised all your life. The whole town gets light! | =2
> Knock in hamster code | Y:hold.hmm@l^goggles door@r*1.4 | Knock, knock, nibble. The door does not speak Hamster. But somebody else does. | =4

~lab grandpa:stand.shock@r^wizard Y:stand.shock@l^goggles | Doctor Oops stands in front of you in his slippers. | grandpa: My hamster! You are standing on two legs! Can you ... understand me?
> Nod | Y:stand.happy@l^goggles grandpa:cheer.love@r^wizard | He cries, and laughs, and dances, and slips on a banana. "We must tell everybody! No. Nobody! No. Tea first!" | =3
> Show him your plan for a better world | Y:hold.proud+map@l^goggles grandpa:read.shock@r^wizard | It has 40 pages. 38 of them are about seeds. But the other two are brilliant. | =3
> Press the button on his watch | Y:push.grin@l^goggles *bolt@c grandpa:stand.dizzy@r^wizard | Flash! Now he looks at you with big round eyes and wrinkles his nose. Oh dear. | =9

~garden Y:stand.love@c^goggles sun@ru tree@r | Fresh air! Grass! The sky is much bigger than they said. Behind you the door is still open.
> Call the others to come out, too | Y:shout.happy@l^goggles rabbit:run.happy@r frog:jump.happy@rb rat:run.shy@lb | The frog had known it. The rat carries a tiny suitcase. Even the door hops out on one hinge. | =4
> Run and run and run | Y:run.happy@c^goggles *speed@c | Without a wheel! You really get somewhere when you run! Why did nobody ever tell you? | =1
> Go back and get the cheese | Y:think.yum@l^goggles door@r | You can think about everything, except when there is cheese. | =10
`, ends: `
Nut the Professor | ~classroom Y:stand.proud@l^wizard mouse:sit.happy@r rabbit:sit.happy@rb | You now teach at the school in the meadow. Subjects: thinking, running, and how to hide things in your cheeks.
Hamster Power | ~city !night Y:run.proud@c^goggles wheel@c *stars@c | The whole town now gets its light from you. You have a contract, two weeks' vacation, and a golden wheel.
Doctor Oops and Doctor Nut | ~lab grandpa:stand.happy@r^wizard Y:stand.happy@l^wizard | You share the lab. He has the ideas. You say "No." Since then nothing has exploded. Nearly nothing.
Everybody Out! | ~meadow frog:dance.happy@r^party rat:dance.happy@rb^party rabbit:dance.happy@lb^party Y:dance.happy@l^goggles | You build a little town in the garden. The biting door is the town gate. It is a very, very safe town.
Mwahaha | ~kitchen rat:laugh.evil@r^crown Y:laugh.evil@l^crown | You rule the kitchen until half past four. Then grandma comes home with the broom.
The Beetle in the Dust Bag | ~cave beetle:sit.happy@r Y:sit.happy@l^goggles | You have a raisin and 14 buttons. You play checkers. It is much nicer here than it sounds.
The Smallest Pianist in the World | ~stage Y:sit.proud@c^top piano@c *notes@c | The frog was right. You play with all four paws, and people cry. After the show there are sunflower seeds.
Hamster in Space | ~space rocket@c Y:float.happy@l^space monkey:float.happy@r^space | Without gravity the seeds fly into your mouth by themselves. You do not want to go back. Ever.
Oops | ~lab cage@c grandpa:run.silly@r Y:stand.shock@l^wizard | Now he runs in the wheel. You feed him twice a day, and you look for the button that makes everything right again.
Cheese | ~lab Y:sleep.love@c^goggles cheese@c | It was worth it. You will run away tomorrow. Or is there cheese tomorrow, too?` },
    { title: 'The Candy Volcano', sub: 'It will erupt at noon, and nobody has a spoon', kind: 'mouse', hat: 'sailor', who: 'bee bear ant pig parrot snail', sets: 'candyland beach candyland volcano', things: 'spoon a big spoon|gum a chewing gum|straw a long straw|candle a candle', colours: ['#db2777', '#fef08a'],
      you: 'You are Mimi, a mouse with a very sweet tooth. On Sugar Island the Candy Volcano is bubbling. If nobody puts the cork back in, the whole island will stick together!', scenes: `
~beach Y:stand.happy@l^sailor parrot:stand.shock@r candy@c | Your boat lands on the beach. The sand is sugar, and the waves are lemonade. | parrot: Attention! Attention! The volcano goes off at noon!
> Ask for the shortest way | Y:talk.happy@l^sailor parrot:point.proud@r | "Over the Pudding Hills, past the Gummy Bears, and do not lick anything!" | +1
> Lick everything first | Y:eat.love@l^sailor lollipop@r | It is delicious. Everything is. It costs you one hour and two teeth. | +1
> Follow the hot chocolate river | Y:run.happy@l^sailor river@b | It comes straight from the volcano. What a clever mouse you are! | +2

~candyland bear:stand.proud@r bear:stand.proud@ru Y:stand.hmm@l^sailor | The Gummy Bears guard the road. They are see-through, but they do not know it. | bear: Nobody can see us! Nobody may pass!
> Say that you cannot see them | Y:talk.grin@l^sailor bear:laugh@r bear:laugh@ru | They giggle. They are so happy that they forget to guard. One of them gives you its chewing gum. | !2
> Jump on their tummies | Y:jump.laugh@c^sailor bear:lie.laugh@c | Boing! Boing! Boing! They are the best trampolines on the island. You fly far over the road. | +2
> Nibble an ear | Y:eat.shy@l^sailor bear:stand.shock@r | You did WHAT? You must stay until it has grown again. That takes a summer. | =5

~candyland Y:stand.scared@l^sailor river@b bridge@r | The river of hot chocolate. The bridge is made of wafers, and it is soggy.
> Patch it with chewing gum | Y:push.proud@l^sailor+bubblegum bridge@r | It holds! It stretches a bit, and you bounce right across. | ?2 +2
> Drink the river with a straw | Y:eat.love@l^sailor river@b | It is a very long straw, and a very long river, and you are a very small mouse. But what a way to go! | ?3 =6
> Hop over the marshmallows | Y:jump.happy@c^sailor river@b | Hop, hop, squish, hop. You have sweet feet now. Forty ants follow you. | +1

~candyland bee:stand.proud@r^crown Y:bow.shy@l^sailor honey@c | The Queen Bee sits on a honey pot. | bee: We have NOTHING to do with all this candy. Ours is nature!
> Praise her honey | Y:eat.love@l^sailor bee:cheer.happy@r^crown | "You may take the royal spoon." It is as long as you are, and it shines. | !1
> Say that candy is better | Y:talk.smug@l^sailor bee:stomp.angry@r^crown | Oh no. Oh no, no, no. Run, little mouse! Back to the beach! | -1
> Ask for a flight | Y:fly.happy@c^sailor bee:fly.proud@lu bee:fly.proud@ru | Six bees pick you up. "Do not wriggle!" They take you over the Pudding Hills. | +2

~candyland pig:sleep.happy@r Y:stand.hmm@l^sailor cake@c | A pig lies in the middle of the cake road. It has eaten a tunnel, and now it is stuck in it.
> Push from behind | Y:push.sick@l^sailor pig:lie.laugh@c | One, two, three, PLOP! The pig flies out like a cork. Like a cork! You have an idea. | +2
> Wait until it is thin again | Y:sit.bored@l^sailor pig:sleep.happy@r clock@c | You wait and wait. It dreams of cake, and it gets fatter in its sleep. | =7
> Eat your own tunnel | Y:eat.yum@c^sailor cake@r | You are smaller, so yours is quicker. Afterwards you are not smaller anymore. | +1

~volcano snail:stand.cool@r^racer Y:stand.hmm@l^sailor candle@c | It gets dark and hot. A snail with a helmet waits at a crossing. | snail: Need a guide? I know every drop here.
> Hire the snail | Y:walk.bored@l^sailor snail:walk.proud@r^racer | He is a very good guide. He is also a snail. You lose a lot of time. | -1
> Ask only for a light | Y:hold.happy+candle@l^sailor snail:wave.happy@r^racer | "Here, a birthday candle. Number 8. Give it back when you turn 9." | !4
> Ask how he got here | Y:talk.hmm@l^sailor snail:point.happy@r^racer | "On the slide!" What slide? Oh! THAT slide! It leads straight into the mountain. | +2

~candyland ant:carry.proud+candy@r ant:carry.proud+lollipop@rb Y:stand.think@l^sailor | The ants clear up the island. They have been doing it for a hundred years. | ant: Grab something, and do not stand around!
> Take the long straw | Y:hold.happy@l^sailor+straw ant:salute@r | "That goes to the top, to the cork workers!" So there ARE cork workers! | !3
> Tell them about the volcano | Y:talk.shock@l^sailor ant:run.shock@r ant:run.shock@rb | "ALL HANDS!" A hundred thousand ants pick you up and run. It tickles. | +2
> Sit down on a candy | Y:sit.happy@c^sailor candy@c ant:carry.angry@b | You are carried into the store and put on a shelf, between R and S. | =8

~volcano Y:stand.shock@l^sailor cork@r volcano@b | The top! It bubbles and hisses. Next to the hole lies a cork as big as a house.
> Lift it with the spoon | Y:push.brave+spoon@l^sailor cork@r | A spoon is a lever, if you believe in it. The cork rolls ... and rolls ... and fits! | ?1 =1
> Glue the hole with chewing gum | Y:push.happy+bubblegum@l^sailor volcano@r | It blows a bubble. The biggest bubble in the world. And you hang on it! | ?2 =2
> Shout "STOP!" | Y:shout.angry@l^sailor volcano@r | The volcano stops. Nobody had ever said that to it. It is a bit hurt. | =3

~volcano Y:stand.scared@l^sailor volcano@r *smoke@r clock@c | Five minutes to noon! It gurgles like a very big tummy.
> Let the air out with the straw | Y:push.proud+straw@l^sailor volcano@r | Pffffffffffff. It is the longest, the sweetest, the funniest noise you have ever heard. | ?3 =3
> Put the candle on top | Y:hold.happy+candle@l^sailor volcano@r | A candle on a mountain of candy! It looks like ... yes! Everybody begins to sing. | ?4 =4
> Open your mouth very wide | Y:open.brave@c^sailor volcano@r | You are ready. Is Sugar Island ready? BOOM! | =9

~volcano dragon:sit.sad@r Y:stand.shock@l^sailor volcano@b | Inside the volcano sits a little pink dragon with a red nose. | dragon: I am so sorry ... I have a cold ... aah ... aaah ...
> Hold its nose | Y:hold.brave@l^sailor dragon:stand.shock@r | Aaah ... gulp. "Oh. It is gone! Thank you!" The volcano is as quiet as a cup of milk. | =1
> Give it honey | Y:hold.love@l^sailor+honey dragon:eat.love@r | It licks the whole spoon clean. Honey always helps. The Queen Bee was right, but do not tell her. | ?1 =4
> Say "Bless you!" | Y:talk.happy@l^sailor dragon:stand.shock@r *wind@c | ACHOOOO! You were too early. Now you fly. | =10
`, ends: `
The Cork Mouse | ~candyland Y:stand.proud@c^crown ant:cheer.happy@r bear:cheer.happy@l medal@c | The island is saved! The cork gets a sign: DO NOT PULL. You may come and eat here for free for life.
The Biggest Bubble in the World | ~clouds Y:fly.laugh@c^sailor balloon@c bird@r | You float over the sea, all the way home. Plop! You land in your own bed. Your hair will never be the same.
A Very Polite Volcano | ~volcano volcano@r Y:sit.happy@l^sailor bee:sit.happy@c | It only goes off on Sundays now, at four, for ten minutes, and only with vanilla. People bring bowls.
The Birthday of the Island | ~candyland !evening bear:sing.happy@r^party pig:sing.happy@rb^party Y:sing.happy@l^sailor *confetti@c | Nobody knew when the island had its birthday. Now they know. It is always when you come.
The Ear | ~candyland bear:sit.smug@r Y:stand.sad@l^sailor | The ear grows back. Strawberry, not raspberry as before. He likes it better. You may go now.
The Mouse Who Drank the River | ~beach Y:lie.happy@c^sailor *stars@Y | You are as round as a ball. They roll you to the boat. Three days later you say: "Burp." It is heard on the mainland.
The Pig in the Cake | ~candyland pig:eat.laugh@r cake@c Y:eat.laugh@l^sailor | In the end you just bring a second fork. It is a very nice tunnel. It even has a window now.
Between R and S | ~shop Y:sit.silly@c^sailor candy@l lollipop@r | "M as in Mouse would be one shelf higher," you say. The ants are ashamed. From then on YOU do the sorting.
Open Wide! | ~candyland Y:lie.love@c^sailor icecream@r | Everything that the volcano threw out has landed in your mouth. The island is clean. You need a dentist, though.
Bless You! | ~clouds Y:fly.shock@c^sailor dragon:fly.sick@r | You fly higher than any mouse before. From above the island looks like a cupcake. You write a book about it.` },
    { title: 'The Wizard\'s Worst Student', sub: 'One spell, three hours, and a goose that was a teacher', kind: 'sister', hat: 'wizard', who: 'goose owl toad cat dragon raven', sets: 'library castle forest lab', things: 'wand a wand|broom a broom|potion a blue potion|feather a phoenix feather', colours: ['#6d28d9', '#fde68a'],
      you: 'You are Zilla, and you have turned your teacher into a goose. By midnight you must find the spell that turns her back. She is very, very angry. She says "Honk."', scenes: `
~classroom goose:stand.angry@r^wizard Y:stand.shy@l^wizard | The goose wears your teacher's glasses. She bites your sleeve and pulls. | goose: HONK!
> Say sorry | Y:bow.shy@l^wizard goose:stand.bored@r^wizard | She writes with her beak on the board: SPELL BOOK. BASEMENT. NOW. And behind it three exclamation marks. | +2
> Try to turn her back at once | Y:cast.scared@l^wizard goose:stand.shock@r^party *sparkle@c | Zap! Now she is a goose with a party hat. That is not better. | +1
> Run to the library | Y:run.scared@l^wizard goose:run.angry@r | You run, she waddles behind you. It sounds like a very angry shoe. | +1

~library owl:sit.proud@r Y:look.hmm@l^wizard book@c | The library is full of books, and the books are full of themselves. | book: Read me! No, me! I have pictures!
> Take the loudest one | Y:read.shock+book@l^wizard book@r | It is called "I, Me and Myself," and it has 900 pages. You cannot put it down. It will not let you. | =5
> Take the quietest one | Y:read.happy+book@l^wizard owl:clap.happy@r | It blushes. "Me? Really?" On page one there is a map of the basement. | +2
> Ask the owl | Y:talk.happy@l^wizard owl:think.smug@r | "Who?" says the owl. "You!" "Who?" It takes a while, but then she lends you her broom. | !2

~castle frog:stand.sad@r^crown Y:stand.hmm@l^wizard | A frog with a crown sits on the stairs. | frog: I was a prince! Kiss me!
> Kiss him | Y:hug.sick@l^wizard frog:stand.shock@r^crown | Plop! Now there are two frogs. "Oh," says the prince. "So it goes in THAT direction." | =6
> Give him your hand | Y:hold.happy@l^wizard frog:stand.love@r^crown | "You are the first one who asked nicely." He knows a secret staircase. | +2
> Ask who did that | Y:talk.hmm@l^wizard frog:stand.angry@r^crown | "A student! With a pointed hat! On a Monday!" You take off your hat and look innocent. | +1

~lab Y:stand.think@l^wizard pot@c potion@r | The potion room. It bubbles. A label says BLUE, but the potion is red.
> Take the blue one | Y:hold.happy+potion@l^wizard pot@c | The label says: FOR EMERGENCIES, OR IF YOU WANT TO BE BLUE. Good to have. | !3
> Mix them | Y:hold.grin@l^wizard pot@c *boom@c | Boom. Your hair is now a small forest. A bird moves in at once. | +1
> Put the spoon back where it was | Y:hold.proud+spoon@l^wizard pot@c broom@r | The room is so surprised that it opens a door for you. Nobody had ever tidied up here. | +2

~forest dragon:stand.proud@r Y:stand.scared@l^wizard | The school dragon is asleep on the one book that you need. One of its eyes opens. | dragon: Mmh? Is it Thursday?
> Say "Yes, and it is bath day" | Y:talk.smug@l^wizard dragon:run.scared@r | You have never seen a dragon run so fast. It leaves behind a warm spot, and a piece of the map. | +2
> Tickle it with the feather | Y:hold.happy+feather@l^wizard dragon:laugh@r | It rolls over and laughs small, round clouds of smoke. The way is free. | ?4 +2
> Lie down next to it | Y:sleep.happy@l^wizard dragon:sleep.happy@r *zzz@c | It is warm. It is cozy. It is suddenly next Thursday. | =7

~castle !night broom:stand.angry@r Y:stand.scared@l^wizard | A broom stands in the corridor and taps its foot. | broom: You left me out in the rain!
> Say sorry, and dry it | Y:hold.love+blanket@l^wizard broom:stand.love@r | "Hmpf," says the broom. And then, very quietly: "Get on." | !2
> Order it to fly | Y:point.angry@l^wizard broom:stand.smug@r | It flies. But without you. You have to walk, and it waits at every corner and grins. | +1
> Ride it at once | Y:fly.shock@c^wizard broom@b | It throws you off over the pond. The teacher sees everything. Honk, honk, honk! She is laughing! | -1

~forest !night raven:sit.smug@r Y:stand.hmm@l^wizard tree@r | A raven with a golden ring. | raven: I have a wand here. It was lying around in the third drawer of a locked cupboard.
> Swap it for something shiny | Y:hold.happy+wand@l^wizard raven:stand.love@r+coin | He takes your button and is the happiest raven in the world. | !1
> Ask for a feather | Y:hold.happy+feather@l^wizard raven:stand.proud@r | "Not one of mine! Take this one, it is from the phoenix. He loses them all the time." | !4
> Call the school guard | Y:shout@l^wizard raven:fly.laugh@ru | The guard is the raven's uncle. Now you have two ravens against you, and no wand. | -1

~library !night Y:stand.shock@l^wizard book@c*1.6 | The spell book! It lies on a golden table. It is open at the right page. That is TOO easy.
> Read the spell with the wand in your hand | Y:cast.proud+wand@l^wizard goose:stand.happy@r *sparkle@c | "Honkus ... ponkus ... backus!" The light is so bright that the candles go to sleep. | ?1 =1
> Turn the page first | Y:read.hmm@l^wizard book@c*1.6 | On the back it says: "Only works backwards. Haha." You read it backwards. | =2
> Read it without your glasses | Y:read.scared@l^wizard book@c*1.6 | Was that "goose" or "moose"? | =8

~castle !night goose:stand.sad@c clock@r Y:stand.scared@l^wizard | The clock begins to strike twelve. ONE. TWO. THREE. The goose looks at you with big eyes.
> Fly to the tower and stop the clock | Y:fly.brave+broom@c^wizard clock@r | You sit down on the big hand. It is now one minute to twelve. Forever, if you want. | ?2 =3
> Give her the blue potion | Y:hold.hmm+potion@l^wizard goose:drink@r | Gulp, gulp. She turns blue. Then she turns around. Then she turns back! | ?3 =1
> Hug her | Y:hug.love@l^wizard goose:hug.love@r | TEN. ELEVEN. "I am so sorry," you say into her feathers. TWELVE. And then somebody hugs you back. With arms. | =4

~classroom !night wizard:stand.proud@r Y:stand.shock@l^wizard goose:stand.angry@c | The principal himself! He strokes his beard. | grandpa: So. A goose. Who was THAT?
> "It was me" | Y:talk.brave@l^wizard grandpa:laugh@r^wizard | "In my first year I turned my teacher into a lamp," he says. "You have talent, child!" | =2
> "Who was what?" | Y:whistle@l^wizard goose:honk.angry@c grandpa:think.hmm@r^wizard | "HONK!" says the goose, and points at you with her wing, her beak, and both feet. | =9
> "She has always been a goose" | Y:talk.smug@l^wizard goose:stand.shock@c grandpa:think.shock@r^wizard | He puts on his glasses. "Really? All these years?" The goose gives up. | =10
`, ends: `
Nearly Right | ~classroom woman:stand.hmm@r^wizard Y:stand.happy@l^wizard feather@c | Your teacher is back! Only her feet are still a bit ... webbed. She thinks that is very practical in the rain.
The Most Gifted Student of the Century | ~castlehall Y:stand.proud@c^wizard grandpa:clap.happy@r^wizard *stars@c | You get your own tower, and a sign on the door: PLEASE KNOCK, OR YOU MIGHT BECOME A GOOSE.
One Minute to Twelve | ~castle !night clock@c Y:sit.happy@c^wizard goose:sit.happy@r | You have all the time in the world. You read the spell in peace, twice. Then you let the clock go on. DONG.
The Strongest Magic | ~classroom woman:hug.love@r^wizard Y:hug.love@l^wizard | It was not the book. It was not the wand. "I give you an A," says your teacher, and her nose is running. "And extra homework."
I, Me and Myself | ~library book:talk.proud@c Y:sit.bored@l^wizard | Chapter 41: "My Most Beautiful Comma." Somewhere outside a goose calls. But you are not allowed to go until you have clapped.
Two Frogs | ~river frog:sit.happy@r^crown frog:sit.happy@l^wizard | It is not so bad. You swim, you sing, you eat ... well. You learn to keep your eyes closed when you eat.
Thursday | ~forest dragon:sleep.happy@r Y:sleep.happy@l^wizard goose:sleep.happy@c | The goose has curled up between you. You have slept through the exam. So has the teacher.
Or Was It "Moose"? | ~classroom moose:stand.angry@r^wizard Y:stand.shy@l^wizard | She does not fit through the door anymore. The lessons are in the garden now. All the children love it.
Honk! | ~bathroom Y:clean.sad@l^wizard goose:sit.smug@r | You have to clean the whole castle with a toothbrush. The goose comes along, and she checks everything. Honk!
A Very Good Goose | ~classroom goose:stand.proud@r^wizard Y:sit.bored@l^wizard | She keeps on teaching as a goose. The lessons are shorter, and there is more swimming. Nobody ever complains.` },
    { title: 'The Time Machine in the Bathtub', sub: 'Do not pull out the plug!', kind: 'brother', hat: 'goggles', who: 'dog hedgehog pig snail monkey duck', sets: 'bathroom castle jungle city', things: 'duckling a rubber duck|soap a piece of soap|towel a towel|clock a pocket watch', colours: ['#0e7490', '#fbcfe8'],
      you: 'You are Theo. You only wanted to take a bath. But somebody has built a time machine into the tub, and it was your sister. Now find the way back to Saturday evening!', scenes: `
~bathroom bathtub@c Y:sit.shock@c^goggles duckling@r | The water turns. The duck turns. Everything turns! A hand on the tap points to THEN, NOW and WHEN.
> Turn it to THEN | Y:push.scared@l^goggles bathtub@c *sparkle@c | Gurgle, gurgle, plop! It smells of horses and old cheese. You are in the Middle Ages. In your swimming trunks. | +1
> Turn it to WHEN | Y:push.hmm@l^goggles bathtub@c *sparkle@c | WHEN what? The tub has no idea either, and it throws you far ahead. | +2
> Turn on the hot water | Y:sit.happy@c^goggles bathtub@c *steam@c | If you must travel through time, at least you can be warm. | +1

~castle knight:stand.angry@r Y:stand.shy@l^goggles bathtub@c | You land in the middle of a knight's hall. Everybody stares at the foam. | knight: A wizard! Or a fish! Which one?
> Give him the soap | Y:hold.happy+soap@l^goggles knight:stand.love@r | He has never washed before. He did not know that he was blond! He pushes your tub for three miles. | ?2 +2
> "A fish" | Y:talk.silly@l^goggles knight:think@r | They put you into the moat. It is cold, but the other fish are nice. | =5
> "A wizard" | Y:cast.proud@l^goggles *splash@c knight:bow.scared@r | You blow a soap bubble. They all kneel down. You get away very elegantly. | +1

~jungle dino:sleep.happy@r Y:stand.scared@l^goggles bathtub@c | 66 million years too early. Something very big is asleep on your plug.
> Squeak with the rubber duck | Y:hold.grin+duckling@l^goggles dino:stand.scared@r | SQUEAK! It has never heard anything so terrible. It runs away and is the first dinosaur that flies. | ?1 +2
> Pull the plug out from under it | Y:pull.shock@l^goggles dino:wake.hmm@r | The water runs out. The time, too. Oh dear. You should have read the title of this book. | =6
> Sing it a lullaby | Y:sing.shy@l^goggles dino:sleep.love@r *notes@c | It rolls over and hugs you. After two hours it lets you go. | +1

~city robot:stand.proud@r Y:stand.wow@l^goggles ufo@ru | The year 3000! The cars fly, the dogs fly, and nobody has to go to bed. | robot: Water-is-only-in-the-museum-now. Is-that-REAL-foam?
> Sell the foam | Y:hold.smug@l^goggles robot:cheer.love@r coin@c | You become rich in one afternoon. Rich, and dry. And without foam the machine does not run. | =7
> Give it a towel | Y:hold.happy+towel@l^goggles robot:hug.love@r | It rusts with joy. It repairs the steering of your tub, and now it goes where you want. | ?3 +2
> Ask for the time | Y:hold.happy+clock@l^goggles robot:wave.happy@r | It gives you a watch that shows all the times at once. It is a little heavy. | !4

~street horse:stand.shock@r grandma:stand.shock@rb^cowboy Y:stand.shy@l^goggles bathtub@c | The Wild West. A bathtub in the middle of the street is something new here. | grandma: Hands up, clean stranger!
> Put your hands up | Y:cheer.shy@l^goggles grandma:stand.laugh@r^cowboy | Your trunks slide. The whole town laughs for the first time in years. You get a towel. | !3
> Offer a bath for a coin | Y:hold.proud+coin@l^goggles horse:sit.happy@c | The whole town stands in line, and the horses are first. You get a big piece of soap, and it is time to go. | !2
> Ride away in the tub | Y:ride.cool@c^cowboy bathtub@c | A bathtub has four feet, after all. Nobody had ever asked it to run. Yee-haw! | +2

~bathroom baby:sit.happy@r Y:stand.shock@l^goggles bathtub@c duckling@c | You are at home! But in the tub sits a baby with your nose. Oh. That is YOU.
> Give yourself the rubber duck | Y:hold.love@l^goggles baby:cheer.love@r | So THAT is where you got it! But then ... who bought it? You must sit down for a while. | -1
> Take the rubber duck with you | Y:hold.shy+duckling@l^goggles baby:cry.sad@r | So THAT is why you cried the whole night in the year 2018. Sorry, little Theo. | !1
> Tell yourself the lottery numbers | Y:talk.grin@l^goggles baby:think.hmm@r | "Gaga," says little Theo. He forgets them at once. You should have known that. | +1

~clouds clock@c clock@r clock@l Y:float.wow@c^goggles bathtub@b | You are between the times. Here are all the lost hours, and all the socks. | duck: Visitors? We are closed on Saturdays!
> Ask for Saturday | Y:talk.happy@l^goggles duck:think.hmm@r^cap | "Saturday? Second door, behind the Fridays. Watch out for the Monday, it bites!" | +2
> Take a few hours with you | Y:carry.happy+clock@l^goggles duck:stand.angry@r^cap | They weigh more than you think. You have to go back and declare them. | -1
> Look for your other sock | Y:look.happy@l^goggles sock@r sock@c | There it is! There they ALL are! You stay until you have found every pair. | =8

~bathroom Y:sit.scared@c^goggles bathtub@c !night | The tub sputters. You are close to home, you can smell dinner! But what time is it outside?
> Look at the watch | Y:look.proud+clock@c^goggles bathtub@c | Saturday, 18:59 and 50 seconds. Now! You turn the tap. | ?4 =1
> Listen | Y:sit.hmm@c^goggles bathtub@c | You hear your sister sing. She only sings when nobody is at home. So it is NOW! | =1
> Just get out | Y:climb.brave@c^goggles bathtub@b | You put one foot out. It is still Thursday. The other foot is in next week. | =9

~bathroom girl:stand.shock@r^goggles Y:stand.angry@l^goggles bathtub@c | Your sister stands there with a screwdriver. | girl: You are back! How was it? Where did you go? Did it pull to the left?
> Tell her everything | Y:talk.happy@l^goggles girl:sit.wow@r^goggles | She writes it all down. Then she says: "And now together?" She has already packed sandwiches. | =2
> Throw the wet towel at her | Y:throw.grin+towel@l^goggles girl:stand.laugh@r | Splat! The biggest water fight of all times begins. And you know what ALL TIMES means. | ?3 =3
> Say that the water was a bit cold | Y:shrug.cool@l^goggles girl:stand.hmm@r^goggles | "Nothing special," you say. At night she sneaks to the tub with a thermometer. | =10

~bathroom Y:stand.hmm@l^goggles Y:stand.hmm@r^goggles bathtub@c | There is already somebody in the bathroom. It is you, from ten minutes ago! | Y: Do not get in there!
> Warn yourself again, louder | Y:shout@l^goggles bathtub@c | "DO NOT GET IN!" But you never listen to anybody. Not even to yourself. | =4
> Hand yourself the soap | Y:hold.cool+soap@l^goggles bathtub@c | "You will need it," you say in a deep voice. You have always wanted to do that. | ?2 =4
> Hide behind the curtain | Y:hide.laugh@l^goggles bathtub@c | You watch yourself sing in the tub. It is terrible. Then gurgle, plop, and he is gone. The bathroom is yours. | =1
`, ends: `
Saturday, Seven O'Clock | ~kitchen Y:sit.happy@c^goggles mother:stand.hmm@r noodles@c | "That was a long bath," says Mom. "And why do you smell like a horse?" You say nothing. You eat seven plates of noodles.
The Bathtub Crew | ~clouds girl:sit.happy@r^goggles Y:sit.happy@l^goggles bathtub@c *stars@c | Every Saturday you travel somewhere else. Your parents think that you are very clean children.
The Water Fight of All Times | ~castle knight:run.laugh@r dino:run.laugh@rb Y:throw.laugh@l^goggles *splash@c | The knights join in. The dinosaur, too. The floor of the bathroom will never be the same.
Two Theos | ~bedroom !night Y:sit.happy@l^goggles Y:sit.happy@r^goggles | One goes to school, the other one sleeps in. You take turns. Only at the dentist you both forget who you are.
Sir Fish | ~river Y:swim.cool@c^knight fish:swim.happy@r | You are the first fish in the world with a coat of arms. It shows a bathtub on a blue field.
Plop | ~jungle Y:sit.sad@l^goggles bathtub@c dino:hug.love@r | The water is gone. But it rains a lot here. In a week or two the tub is full again. Until then the dinosaur reads to you. It cannot read.
The Foam King | ~city Y:sit.smug@c^crown robot:bow.happy@r | You live in a tower of gold in the year 3000, and you have everything except a bath. On Saturday evenings you get homesick.
Every Single Pair | ~clouds Y:sit.proud@c^goggles sock@l sock@r sock@b duck:cheer.happy@rb^cap | 9,412 pairs! The duck makes you Lord of the Socks. You send them home, one by one. That is why they sometimes turn up again.
One Foot in Next Week | ~street Y:stand.silly@c^goggles | Your left shoe is always a week ahead. It already knows what will be in the test. But it does not tell you.
The Secret | ~bathroom !night girl:stand.scared@c^goggles bathtub@c Y:sleep.smug@lb | At breakfast she looks tired and smells like a horse. She says nothing. You say nothing. You both grin into your milk.` },
    { title: 'The World Inside the Cube', sub: 'Six sides, and only one way out', kind: 'cuby', hat: 'cap', who: 'robot fox bear owl rabbit ladybug', sets: 'cubeworld crystalcave snow lava', things: 'screw a screw|gem a white stone|lantern a lantern|magnet a magnet', colours: ['#1d4ed8', '#fbbf24'],
      you: 'You are Cubie. You have fallen into a giant cube! Every side is its own land: white, red, blue, orange, green and yellow. And every few minutes the whole world turns.', scenes: `
~cubeworld Y:stand.shock@l^cap robot:stand.happy@r | CLACK! The floor turns a quarter, and now it is a wall. A little robot holds on to a pole. | robot: First time here? Always hold on to something!
> Hold on to the robot | Y:hug.scared@l^cap robot:stand.shock@r | "Not-to-ME!" Clack! You both roll into the next land. It was the right one. | +2
> Count the seconds between the turns | Y:think.proud@l^cap clock@r | Every 42 seconds. Now you know when to jump. You are good at this! | +1
> Run to the nearest corner | Y:run.happy@l^cap cube@r | The corners do not wobble so much. Whoever lives here knows that. Now you know it, too. | +1

~snow bear:stand.sad@r Y:stand.cold@l^cap | The white side. Everything here is white. | bear: I have lost my white dog, in the white snow, with the white ball!
> Call "Sausage!" | Y:shout@l^cap polarbear:run.happy@r | The snow opens two black eyes. WOOF! The bear gives you a white stone. It is warm. | !2
> Look for him | Y:look.hmm@l^cap bear:look.hmm@r | You are looking for a white dog in white snow. Soon they will be looking for you, too. | =5
> Draw a black dot on his nose | Y:paint.smug@l^cap bear:think.shock@r | "And how do I do that BEFORE I have found him?" You go on before he thinks any further. | +1

~lava Y:run.scared@c^cap *fire@r fox:stand.smug@r | The red side. The floor is so hot that you must hop. | fox: Would you like shoes? Ice shoes! They melt a little.
> Buy them | Y:hop.happy@l^cap fox:wave.happy@r | They melt after exactly 200 steps. It is exactly 200 steps to the other side. What an honest fox! | +2
> Hop | Y:jump.shock@c^cap *fire@c | Ouch, hop, ouch, hop. You invent a new dance. It gets quite popular. | =6
> Wait for the next turn | Y:think.smug@l^cap clock@r | Clack! The hot floor is now the ceiling. You walk on the cool wall and whistle. | +1

~river frog:stand.proud@r^sailor Y:stand.wow@l^cap boat@c | The blue side. Here the water flows uphill every 42 seconds. | frog: Hop in! We sail to the edge, and then it gets exciting!
> Sail over the edge | Y:sit.shock@c^cap boat@c *splash@c | Clack! For one moment you fly. Then you float on the next side. Best ride ever! | +2
> Fish for something useful | Y:hold.happy+magnet@l^cap frog:clap.happy@r | No fish bites. But a magnet does! What does a magnet do in the water? It attracts you. | !4
> Ask whether he ever comes back | Y:talk.hmm@l^cap frog:think.shock@r^sailor | "Back? Is there a BACK?" You have given him something to think about. | +1

~forest owl:sit.bored@r Y:stand.hmm@l^cap | The green side. An owl sits on a branch that points down. Or up. | owl: I am the only one here who is right side up!
> Hang upside down, too | Y:tip.happy@l^cap owl:sit.shock@r | From here you see it at once: the trees form an arrow! She had never told anybody. | +2
> Say that she is upside down | Y:point.smug@l^cap owl:stand.angry@r | Clack. Now she is not. But YOU are, and you fall a long way. | -1
> Ask for a light | Y:hold.happy+lantern@l^cap owl:wave.happy@r | "Take my lantern. I can see in the dark. I only have it because it looks cozy." | !3

~cubeworld rabbit:run.scared@r^detective Y:stand.hmm@l^cap | The orange side. A rabbit digs holes, but the holes wander at each turn. | rabbit: I had a home here! Or there! Or there!
> Help him with the white stone | Y:hold.proud+gem@l^cap rabbit:hug.love@r | You lay it in front of his hole as a sign. "Now I will always find it!" He shows you a tunnel right through the cube. | ?2 +2
> Dig with him | Y:dig.happy@l^cap rabbit:dig.happy@r | You find a screw. It is as big as your arm. What does it hold together? You had better not ask. | !1
> Crawl into the nearest hole | Y:crawl.shock@c^cap hole@c | Clack! The hole moves. You do not. You are in the wall now. | =7

~factory ladybug:stand.angry@r^hard Y:stand.shock@l^cap gear@c | Right in the middle of the cube! Big gears turn. A ladybug with a helmet shouts. | ladybug: WHO has let you in? This is where we make the CLACK!
> Ask whether you may do the next clack | Y:push.happy@l^cap ladybug:stand.proud@r^hard | You pull the lever. CLACK! The best noise in the world. And it throws you exactly where you wanted to go. | +2
> Hold the gear with the magnet | Y:hold.brave+magnet@l^cap gear@c ladybug:stand.shock@r | It stops. Silence. For the first time in a thousand years. Everybody can have a cup of tea. | ?4 +2
> Throw a wrench in | Y:throw.evil+wrench@l^cap gear@c *boom@c | Clack, click, clunk. Oh. Now it turns all the time. In all directions. | =8

~crystalcave !dark Y:stand.scared@l^cap door@r cube@c*1.4 | The yellow side, the last one. It is dark. Something in the middle has the shape of a keyhole.
> Light the lantern | Y:hold.proud+lantern@l^cap door@r *sparkle@c | The walls are mirrors! A thousand Cubies hold a thousand lanterns. And one of them stands in the open door. | ?3 =1
> Turn the screw into the hole | Y:push.proud+screw@l^cap door@r | It fits. Of course it fits. Crrrk ... and the cube opens like a flower. | ?1 =2
> Feel your way | Y:push.scared@l^cap door@r | Cold. Cold. Warm! Somebody else's hand. "Oh, hello," says somebody. "Are you lost, too?" | =4

~cubeworld Y:stand.think@l^cap cube@c*1.6 king:stand.hmm@r^crown | In the throne room sits the King of the Cube, in front of a tiny mixed cube. | bear: It is mixed up! That is why my land is, too. Can YOU do it?
> Solve it | Y:hold.proud+mixedcube@l^cap bear:stand.wow@r^crown | Right, up, left, down ... click. The whole world goes clack, clack, clack, and every land is where it belongs. | =3
> Show him how to do the first side | Y:point.happy@l^cap bear:think.happy@r^crown | "White cross first," you say. He tries. He gets it! He does not want to stop anymore. | =4
> Peel the stickers off | Y:hold.grin@l^cap bear:stand.shock@r^crown | Everybody has done that once. But not with a cube in which somebody lives! | =9

~cubeworld Y:jump.brave@c^cap sun@ru clock@l | The edge of the world! Far away you see your own room. In ten seconds comes the next clack.
> Jump with the clack | Y:fly.happy@c^cap *speed@c | Three, two, one, CLACK! You fly out as if from a slingshot. | =2
> Shout for somebody to solve the cube | Y:shout@l^cap hand@r | A giant hand comes. It turns, and turns, and it is YOUR hand! | =3
> Look down once more | Y:look.love@l^cap robot:wave.happy@b | They all stand there and wave. You have been here for one day, and you know everybody by name. | =10
`, ends: `
A Thousand Cubies | ~bedroom Y:stand.proud@c^cap cube@r lantern@l | You step out of the mirror into your room. In the mirror somebody winks at you. You do not wink. Strange.
Open Like a Flower | ~meadow cube@c*1.8 Y:cheer.happy@l^cap rabbit:run.happy@r | The sun shines into the cube for the first time. The bear finds his dog at once. In the sun everybody has a shadow!
Solved! | ~cubeworld bear:clap.happy@r^crown Y:stand.proud@l^crown *confetti@c | It took you 42 seconds. In here they will tell each other about it for 1,000 years. On your shelf stands a cube that hums softly.
The Cube School | ~classroom Y:stand.proud@l^cap bear:sit.happy@r robot:sit.happy@rb fox:sit.happy@c | You come back every weekend and teach them how the cube works. The owl already does it upside down.
Two in the Snow | ~snow bear:sit.happy@r Y:sit.happy@l^beanie igloo@c | You have not found the dog, and nobody has found you. But you have built a beautiful igloo. At night it barks.
The Lava Hop | ~stage Y:dance.cool@c^cap fox:dance.cool@r *notes@c | Ouch, hop, ouch, hop! The whole cube dances it. You win three golden ice shoes. They melt a little.
The Cubie in the Wall | ~cubeworld wall@c Y:stand.silly@c^cap ladybug:sit.happy@r | It is not uncomfortable. Every 42 seconds you have a new view. People hang their hats on you.
In All Directions | ~space cube@c*1.8 Y:float.dizzy@c^cap robot:float.dizzy@r | The world turns and turns. Breakfast is on the ceiling, and dinner is next door. After a week you call it "normal."
Without Stickers | ~cubeworld Y:stand.shy@l^cap bear:stand.sad@r^crown cube@c | Now every side is black. Nobody knows where he lives. You have to paint everything again, and you learn: never do that.
One More Day | ~cubeworld !evening Y:sit.love@c^cap robot:sit.love@r rabbit:sit.love@l owl:sit.love@rb | Your bed can wait. You sit at the edge of the world and swing your feet. Every 42 seconds somebody says: "Hold on!"` }
    ];
    // ----- from the texts to a book: 25 scenes in 9 rows, every way has an own page, 10 ends. The pages are mixed, as in every book of this kind: "go on at page 47"
    const WAYDO = { talk: 'stand', shout: 'up', clap: 'cheer', salute: 'point', laugh: 'giggle', roar: 'up', hop: 'jump', crawl: 'sneak', slide: 'lie', sleep: 'lie', pour: 'hold', write: 'point', paint: 'point', cast: 'point', drink: 'eat', swing: 'climb', open: 'stand', whistle: 'stand', tip: 'flip', cook: 'hold', clean: 'push', honk: 'stand', wake: 'sit', smile: 'stand', love: 'stand', hungry: 'stand', wow: 'stand' },
        WAYFACE = { brave: 'proud', cold: 'scared', sweat: 'scared', hungry: 'sad', tired: 'sleep', silent: 'hmm', smile: 'happy', sorry: 'shy', wow: 'wow', blank: 'hmm' }, WAYID = (t) => t.toLowerCase();
    const wayRows = (text) => text.trim().split(/\n\s*\n/).map((q) => { const l = q.split('\n'), h = l[0].split(' | '); return { pic: h[0].trim(), text: (h[1] || '').trim(), say: (h[2] || '').trim(), ways: l.slice(1).map((w) => { const p = w.replace(/^>\s*/, '').split(' | '); return { label: p[0].trim(), pic: p[1].trim(), text: p[2].trim(), does: p[3].trim() }; }) }; });
    const WAYALL = (() => { let l = null; return () => l || (l = [...wayRows(WAYGEN), ...wayRows(WAYGEN2)]); })(), WAYDECK = (() => { let l = null; return () => l || (l = shuffle(rng(90210), range(WAYALL().length))); })();
    const WAYKIND = { knight: ['man', 'knight'], king: ['man', 'crown'], wizard: ['grandpa', 'wizard'], mother: ['woman'], lioness: ['lion', 'crown'], doll: ['girl', 'bow'], bird: ['bluebird'], statue: ['trophy'] }, WAYTHING = { box: 'crate', shop: 'cart', wheel: 'gear*1.9', wall: 'hedge*1.3', boulder: 'rock*1.4', hill: 'rock*2.2', statue: 'trophy*1.9', foot: 'shoe', goldfishbowl: 'fishbowl', hand: 'hand*2.4', bag: 'sack', bird: 'bluebird' }, WAYITEM = { bubblegum: 'gum', melon: 'watermelon', fish: 'herring' }, WAYSPOT = { l: '-1.6,0,0.4', r: '1.6,0,0.4', c: '0,0,0.8', b: '0,0,-1.5' };
    // the picture words: Y = you, Q = who lives there; words that the picture pencil does not know get a neighbour
    const wayPic = (pic, hero, who, set) => {
        let t = pic.replace(/\bY:/g, `${hero.kind}:`).replace(/\bQ\b/g, who || 'cat'), place = (/~(\w+)/.exec(t) || [])[1] || set; t = t.replace(/~\w+/g, '');
        if (/\briver@/.test(t) && place !== 'candyland') place = 'river'; if (/\bpyramids@/.test(t)) place = 'pyramids'; if (place === 'volcano') place = /\bvolcano@/.test(t) ? (hero.kind === 'mouse' ? 'candyland' : 'mountain') : 'lava'; if (place === 'tower') place = 'castlehall';
        return `~${place} ` + t.trim().split(/\s+/).map((w) => {
            if (/^(river|pyramids)@/.test(w)) return place === 'candyland' ? '*mud@0,0,-1.5' : ''; if (/^rain@/.test(w)) return '!rain'; if (w === '*snow@c') return '!snowing'; w = w.replace(/^\*bolt\b/, '*lightning'); const g = /^(hole|puddle)@(\w+)/.exec(w); if (g) return `*${g[1]}@${WAYSPOT[g[2]] || WAYSPOT.c}`; if (w[0] === '*') { const q = /^\*(\w+)@([lrcb])$/.exec(w); return q ? `*${q[1]}@${WAYSPOT[q[2]]}` : w; }
            const th = /^([a-z]+)@(\w+)(.*)$/.exec(w); if (th) return WAYTHING[th[1]] ? `${WAYTHING[th[1]].split('*')[0]}@${th[2]}${th[3] || (WAYTHING[th[1]].includes('*') ? '*' + WAYTHING[th[1]].split('*')[1] : '')}` : w;
            const m = /^([a-z]+):([a-z0-9]+)(?:\.([a-z]+))?(.*)$/i.exec(w); if (!m) return w; let [, k, pose, face, rest] = m; const other = WAYKIND[k]; if (other) { k = other[0]; if (other[1] && !/\^/.test(rest)) rest += `^${other[1]}`; if (k === 'trophy') rest += '*1.7'; }
            if (pose === 'laugh' && !face) face = 'laugh'; if (pose === 'sleep' && !face) face = 'sleep'; if (pose === 'shout' || pose === 'roar' || (pose === 'open' && !face)) face = 'open'; if (pose === 'whistle') face = 'whistle'; if (pose === 'salute' && !face) face = 'proud'; if (pose === 'love' && !face) face = 'love'; rest = rest.replace(/\+(bubblegum|melon|fish)\b/, (_, q) => `+${WAYITEM[q]}`);
            pose = WAYDO[pose] || pose; face = WAYFACE[face] || face; if (k === hero.kind && !/\^/.test(rest)) rest += `^${hero.hat}`; return `${k}:${pose}${face ? '.' + face : ''}${rest}`;
        }).filter(Boolean).join(' ');
    };
    const WAYNAME = { sister: 'girl', brother: 'boy', lioness: 'lion' }, wayWords = (t, who, things) => { const n = WAYNAME[who] || who, a = /^[aeiou]/.test(n) ? 'an' : 'a'; return t.replace(/\{a\}/g, `${a} ${n}`).replace(/\{A\}/g, `${Cap(a)} ${n}`).replace(/\{the\}/g, `the ${n}`).replace(/\{The\}/g, `The ${n}`).replace(/\{i(\d)\}/g, (_, k) => things[k - 1][1]); };
    // the first good order of every book (the search needs up to a second, so it was done before)
    const WAYSEED = [4, 58, 1, 310, 1, 41, 74, 1, 1040, 1, 4, 10];
    function wayBook(no) {
        if (wayBook.old && wayBook.old.no === no) return wayBook.old; const B = WAYBOOKS[no], own = wayRows(B.scenes), things = B.things.split('|').map((t) => { const k = t.indexOf(' '), n = t.slice(0, k); return [WAYITEM[n] || n, t.slice(k + 1)]; }), who = words(B.who), sets = words(B.sets), all = WAYALL(), deck = WAYDECK(), n = all.length;
        const ends = B.ends.trim().split('\n').map((l) => { const p = l.split(' | '); return { name: p[0].trim(), pic: p[1].trim(), text: p[2].trim() }; }), general = range(15).map((k) => all[deck[(no * 15 + k) % n]]); const gives = (l, k) => l.some((q) => q.ways.some((w) => w.does.includes(`!${k}`))); for (let k = 1; k < 5; k++) if (!gives([...own, ...general], k)) general[k + 8] = all[deck.find((i) => gives([all[i]], k) && !general.includes(all[i]))];
        for (let seed = WAYSEED[no] || 1; ; seed++) {
            if (seed > 90000) throw new Error(`way book ${no}: no good order`); const r = rng(hash(`way${no}/${seed}`)), mid = shuffle(r, own.slice(1, 7)), g = shuffle(r, general), rowsOf = [[own[0]]]; for (let k = 0; k < 7; k++) rowsOf.push(shuffle(r, k < 6 ? [mid[k], g[k * 2], g[k * 2 + 1]] : [g[12], g[13], g[14]])); rowsOf.push(own.slice(7));
            const nodes = []; rowsOf.forEach((l, row) => l.forEach((s) => nodes.push({ row, s, own: own.includes(s), set: (/~(\w+)/.exec(s.pic) || [])[1] || sets[min(3, floor(row / 2.3))], who: who[(nodes.length * 5 + no) % who.length] }))); const rowAt = (k) => nodes.map((q, i) => i).filter((i) => nodes[i].row === k), last = rowsOf.length - 1, pool = {};
            // where a way leads to: every place of a row gets somebody who comes
            const to = (row) => { const key = row, l = pool[key] && pool[key].length ? pool[key] : (pool[key] = shuffle(r, rowAt(row))); return l.pop(); };
            const ways = []; nodes.forEach((q, i) => { q.ways = q.s.ways.map((w) => { const need = /\?(\d)/.exec(w.does), gift = /!(\d)/.exec(w.does), end = /=(\d+)/.exec(w.does), step = /\+2/.test(w.does) && q.row ? 2 : /-1/.test(w.does) ? -1 : 1, o = { i: ways.length, from: i, w, need: need ? +need[1] : 0, gift: gift ? +gift[1] : 0, end: end ? +end[1] : 0, to: -1 }; if (!o.end) o.to = to(max(0, min(last, q.row + step))); ways.push(o); return o; }); });
            // the proof: walk through everything with every bag
            const seen = new Set(['0/0']), line = [[0, 0]], ended = new Set(), used = new Set(), back = new Map(), good = new Set(); while (line.length) { const [i, bag] = line.pop(); for (const o of nodes[i].ways) { if (o.need && !(bag >> o.need & 1)) continue; used.add(o.i); if (o.end) { ended.add(o.end); if (o.end < 5) good.add(`${i}/${bag}`); continue; } const b2 = o.gift ? bag | 1 << o.gift : bag, k = `${o.to}/${b2}`; if (!back.has(k)) back.set(k, []); back.get(k).push(`${i}/${bag}`); if (!seen.has(k)) { seen.add(k); line.push([o.to, b2]); } } }
            if (used.size < ways.length || ended.size < ends.length) continue; const ok = [...good]; while (ok.length) for (const p of back.get(ok.pop()) || []) if (!good.has(p)) { good.add(p); ok.push(p); } if (good.size < seen.size) continue;
            // the pages: cover, start, then scenes and ways mixed, the ends, the list of the ends
            const r2 = rng(hash(`waypages${no}`)), mix = shuffle(r2, [...nodes.map((_, i) => ['n', i]), ...ways.map((_, i) => ['w', i]), ...ends.map((_, i) => ['e', i])]), first = 2, at = { n: [], w: [], e: [] }; mix.forEach(([k, i], p) => { at[k][i] = p + first; }); const total = mix.length + 3, hero = { kind: B.kind, hat: B.hat };
            const scene = (pic, q, s) => global.BookStories.parse(wayPic(pic, hero, q.who, q.set), {}, q.set, s, Art().known).scene, say = (t, q) => { if (!t) return null; const m = /^([A-Za-z]+)([:!?]) ?(.*)$/.exec(t); if (!m) return null; const id = m[1] === 'Y' ? hero.kind : m[1] === 'Q' ? q.who : m[1], rest = wayWords(m[3], q.who, things); return { who: id, text: rest, shout: m[2] === '!', think: m[2] === '?' }; };
            const pages = [{ t: 'cover' }, { t: 'waystart', book: no, to: at.n[0], name: B.title, text: B.you, get scene() { return scene(own[0].pic, nodes[0], 3); } }, ...mix.map(([k, i]) => {
                if (k === 'n') { const q = nodes[i]; return { t: 'way', book: no, text: wayWords(q.s.text, q.who, things), ways: q.ways.map((o) => ({ label: wayWords(o.w.label, q.who, things), page: at.w[o.i], need: o.need })), get scene() { return scene(q.s.pic, q, i + 11); }, get said() { const a = say(q.s.say, q); return a ? [a] : []; } }; }
                if (k === 'w') { const o = ways[i], q = nodes[o.from]; return { t: 'wayres', book: no, text: wayWords(o.w.text, q.who, things), page: o.end ? at.e[o.end - 1] : at.n[o.to], gift: o.gift, used: o.need, get scene() { return scene(o.w.pic, q, i + 101); } }; }
                return { t: 'wayend', book: no, no: i + 1, name: ends[i].name, text: ends[i].text, great: i < 4, start: at.n[0], list: total - 1, get scene() { return scene(ends[i].pic, { who: who[0], set: sets[3] }, i + 301); } };
            }), { t: 'waylist', book: no, names: ends.map((e) => e.name), pages: at.e, start: 1 }];
            return (wayBook.old = { no, B, nodes, ways, ends, pages, things, at, seed, states: seen.size });
        }
    }
    // what you carry and where you were: saved for every book
    const WAYKEY = 'cube_books_way', wayAll = () => { try { return JSON.parse(global.localStorage.getItem(WAYKEY)) || {}; } catch (_) { return {}; } }, wayOf = (id) => { const s = wayAll()[id] || {}; return { bag: s.bag | 0, trail: Array.isArray(s.trail) ? s.trail : [], ends: Array.isArray(s.ends) ? s.ends : [] }; }, waySave = (id, s) => { try { const o = wayAll(); o[id] = { bag: s.bag, trail: s.trail.slice(-60), ends: s.ends }; global.localStorage.setItem(WAYKEY, JSON.stringify(o)); } catch (_) { /* no room */ } };
    // the bag as it was on this page: on the way back the last entry of the trail knows it
    const bagOn = (api) => { const s = wayOf(api.t.book.id), l = s.trail[s.trail.length - 1]; return l && l[0] === api.at ? l[1] : s.bag; };
    const wayGo = (page, api, to, change) => { if (page.chosen || api.t.busy) return; const id = api.t.book.id, s = wayOf(id); s.bag = bagOn(api); const l = s.trail[s.trail.length - 1]; if (l && l[0] === api.at) s.trail.pop(); s.trail.push([api.at, s.bag]); if (change) change(s); waySave(id, s); page.chosen = to; api.sfx('page'); if (!api.t.turn(1)) page.chosen = 0; },
        wayJump = (page, api, change) => { if (page.chosen || api.t.busy) return; const id = api.t.book.id, s = wayOf(id), to = change(s); if (to === null || to === undefined) return; waySave(id, s); page.chosen = to; api.sfx('page'); if (!api.t.turn(1)) page.chosen = 0; },
        wayBack = (api) => { const l = wayOf(api.t.book.id).trail; for (let i = l.length - 1; i >= 0; i--) if (l[i][0] !== api.at) return l[i][0]; return 1; };
    const wayPage = (page, api, back = true) => {
        page.chosen = 0; page.buttons = []; page.next = (dir) => (dir > 0 ? page.chosen || null : back ? wayBack(api) : 1); page.nudge = () => { const r = page.row; if (!r) return; r.classList.remove('cl-nudge'); void r.offsetWidth; r.classList.add('cl-nudge'); };
        if (back) page.left = (dir) => { if (dir > 0) return; const id = api.t.book.id, s = wayOf(id); while (s.trail.length && s.trail[s.trail.length - 1][0] === api.at) s.trail.pop(); waySave(id, s); };
        page.keys = (ev) => { const b = page.buttons['123'.indexOf(ev.key)]; if (!b || !/^[123]$/.test(ev.key)) return false; b.click(); return true; };
    };
    const wayBag = (api, B, s) => { const d = api.el('div', 'cl-bag'), l = B.things; d.append(api.el('b', '', '🎒')); let n = 0; l.forEach(([name, text], k) => { if (!(s.bag >> (k + 1) & 1)) return; n++; const e = api.el('span', 'cl-have'); e.append(stick(name, 46, { title: text }), api.el('small', '', text)); d.append(e); }); if (!n) d.append(api.el('small', '', 'Your bag is empty.')); return d; };
    const wayRow = (page, api, ...l) => { const r = page.row = api.el('div', 'cl-ways'); page.buttons = l.filter(Boolean); r.append(...page.buttons); return r; };
    SHOW.waystart = (page, p, api) => {
        const B = wayBook(p.book), id = api.t.book.id, s = wayOf(id), box = api.inside('cl-way cl-waystart'), v = api.pic(p.scene, [], ''), low = api.el('div', 'cl-low'); wayPage(page, api, false); page.next = (dir) => (dir > 0 ? page.chosen || null : 0); const last = s.trail[s.trail.length - 1], old = last && last[0] > 1;
        low.append(api.el('p', '', p.text), api.el('p', 'cl-rule', `In this book YOU choose what happens. Tap what you want to do. There are ${B.ends.length} different endings, and you have found ${s.ends.length} of them.`));
        low.append(wayRow(page, api, old && api.button('cl-waybtn', '▶️ Go on where you were', 'Go on where you were', () => wayJump(page, api, (q) => { const l = q.trail[q.trail.length - 1]; return l && l[0]; })), api.button('cl-waybtn', old ? '🔄 Start a new trip' : '🧭 Start the trip', 'Start the trip', () => wayJump(page, api, (q) => { q.trail = []; q.bag = 0; return p.to; })))); box.append(api.el('h3', '', p.name), v, low);
    };
    SHOW.way = (page, p, api) => {
        const B = wayBook(p.book), bag = bagOn(api), box = api.inside('cl-way'), v = api.pic(p.scene, p.said || [], ''), low = api.el('div', 'cl-low'); wayPage(page, api);
        const l = p.ways.map((w) => { const has = !w.need || bag >> w.need & 1, what = w.need ? B.things[w.need - 1][1] : '', b = api.button(`cl-waybtn${has ? '' : ' cl-locked'}`, '', has ? w.label : `${w.label}: you need ${what}`, () => { if (has) { wayGo(page, api, w.page); return; } b.classList.remove('cl-no'); void b.offsetWidth; b.classList.add('cl-no'); api.sfx('no'); }); b.append(api.el('strong', '', has ? w.label : `🔒 ${w.label}`), api.el('small', '', has ? `page ${w.page + 1}` : `you need ${what}`)); b.locked = !has; return b; });
        low.append(api.el('p', '', p.text), wayRow(page, api, ...l), wayBag(api, B, { bag })); box.append(v, low);
    };
    SHOW.wayres = (page, p, api) => {
        const B = wayBook(p.book), bag = bagOn(api), box = api.inside('cl-way cl-wayres'), v = api.pic(p.scene, [], ''), low = api.el('div', 'cl-low'); wayPage(page, api); low.append(api.el('p', '', p.text)); if (p.gift && !(bag >> p.gift & 1)) { const g = api.el('p', 'cl-gift'); g.append(stick(B.things[p.gift - 1][0], 54, {}), api.el('b', '', `You have ${B.things[p.gift - 1][1]} now!`)); low.append(g); }
        const b = api.button('cl-waybtn', '', 'Go on', () => wayGo(page, api, p.page, (q) => { if (p.gift) q.bag |= 1 << p.gift; })); b.append(api.el('strong', '', '▶️ Go on'), api.el('small', '', `page ${p.page + 1}`)); low.append(wayRow(page, api, b)); box.append(v, low);
    };
    SHOW.wayend = (page, p, api) => {
        const id = api.t.book.id, B = wayBook(p.book), box = api.inside('cl-way cl-wayend'), v = api.pic(p.scene, [], ''), low = api.el('div', 'cl-low'), count = api.el('p', 'cl-rule', 'THE END.'); wayPage(page, api);
        page.seen = () => { const s = wayOf(id), isNew = !s.ends.includes(p.no); if (isNew) { s.ends.push(p.no); waySave(id, s); api.sfx(p.great ? 'win' : 'coin'); if (s.ends.length === B.ends.length) api.setDone(); } count.textContent = `THE END. ${isNew ? 'You found a new end!' : 'You know this end already.'} ${s.ends.length} of ${B.ends.length} endings found.`; };
        low.append(api.el('p', '', p.text), count, wayRow(page, api, api.button('cl-waybtn', '↩️ Back to the last choice', 'Back to the last choice', () => wayJump(page, api, (q) => { let l = q.trail.pop(); while (l && (l[0] === api.at || B.pages[l[0]].t !== 'way')) l = q.trail.pop(); if (!l) return null; q.bag = l[1]; return l[0]; })), api.button('cl-waybtn', '🔄 Start again', 'Start again', () => wayJump(page, api, (q) => { q.trail = []; q.bag = 0; return p.start; })), api.button('cl-waybtn', '📜 All endings', 'All endings', () => wayJump(page, api, () => p.list)))); box.append(api.el('h3', '', `${p.great ? '🏆' : '😂'} ${p.name}`), v, low);
    };
    SHOW.waylist = (page, p, api) => {
        const s = wayOf(api.t.book.id), box = api.inside('cl-way cl-waylist'), l = api.el('ol', 'cl-endlist'); wayPage(page, api, false); p.names.forEach((n, i) => { const has = s.ends.includes(i + 1); l.append(api.el('li', has ? 'cl-have' : '', `${i < 4 ? '🏆' : '😂'} ${has ? n : '? ? ?'}`)); });
        box.append(api.el('h3', '', `The endings of this book: ${s.ends.length} of ${p.names.length}`), l, wayRow(page, api, api.button('cl-waybtn', '🧭 To the start', 'To the start', () => wayJump(page, api, () => p.start))));
    };
    shelf({ id: 'w-way', type: 'way', icon: '🧭', name: 'You Choose the Way', about: 'You decide what happens! Every book has 10 different endings.', colours: ['#1d4ed8', '#fcd34d'], count: WAYBOOKS.length, keys: 'choose your way adventure decide ends path', make(i) { const B = WAYBOOKS[i]; return { title: B.title, sub: B.sub, way: true, colours: B.colours, get cover() { const k = wayBook(i), c = k.pages[1].scene; return { ...c, air: 0.1 }; }, pages: () => wayBook(i).pages.map((p) => (Object.defineProperties({}, Object.getOwnPropertyDescriptors(p)))) }; } });
    global.BookFun = { PLAY, SHOW, SHELVES, _view: view, _numbersOf: numbersOf, _cube: { fresh: freshCube, turn: turnCube, undo: undoMove, stickers: stickersOf }, TRICKS, _flip: { of: flipOf, scene: flipScene }, _sound: { noise, NOISES, HOWS, sing, hz, VOICES, songs, tune, ownTune, ears: (a) => { AC = a; } }, THEMES, FAMILY, ROUND, OUTLINES, call, many, _way: { book: wayBook, books: WAYBOOKS, of: wayOf, all: WAYALL, key: WAYKEY, pic: wayPic, map: (a, b) => [WAYDO[a] || a, WAYFACE[b] || b] }, _magic: { MAGIC1, MIND, QUICK }, util: { rng, hash, pick, int, shuffle, some, range } };
})(typeof window !== "undefined" ? window : globalThis);
