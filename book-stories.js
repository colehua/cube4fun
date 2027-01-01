// =============================================================================
// 📚 BOOK STORIES: the story part of the giant library.
//   A book = a world (pirates, space, a game ...), a plot from the first page to the last, a cast, and eight or nine small adventures on the way.
//   Every page is one line: the picture first, then the words. "H:run.happy+map F:stand boat@r *splash@H | H: Wait! | F? Oh no. | They ran away."
// =============================================================================
(function (global) {
    'use strict';
    const { floor, min, max, abs } = Math, seeded = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const hashOf = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }, pick = (r, l) => l[floor(r() * l.length)], shuffle = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, words = (s) => s.trim().split(/\s+/);
    // ---------- Names and nouns ----------
    const HE = words('Hugo Max Leo Finn Bruno Otto Pip Tom Gus Rocco Milo Felix Oscar Benny Theo Sam Nico Archie Ollie Ziggy Barney Monty Rufus Casper Igor Waldo Ferdinand Humphrey Bartholomew Napoleon Winston Boris Chester Dexter Elmo Fergus Gilbert Horace Iggy Jasper Kasimir Lenny Mortimer Norbert Percy Quentin Ralph Sherman Toby Ulrich Victor Wilbur Yorick Zack Alfie Basil Clyde Duke Ernie Fritz'), SHE = words('Mia Luna Rosie Ella Nora Ida Frida Wanda Bella Lola Tilly Poppy Daisy Hazel Olive Ruby Stella Penny Greta Matilda Josephine Cleo Dot Gigi Mabel Pearl Trudy Zelda Agatha Henrietta Betsy Carla Dolores Edna Flora Gertrude Hilda Ivy Juno Kiki Lulu Maude Nelly Odette Petunia Queenie Roxy Sadie Tess Ursula Violet Willa Yara Zoe Amber Bibi Coco Dora Effie Fern');
    const NOUN = { polarbear: 'polar bear', longneck: 'long-necked dinosaur', triceratops: 'three-horned dinosaur', dino: 'dinosaur', bigcube: 'giant cube', cuby: 'cube', mini: 'mini cube', devilkin: 'little devil', kid: 'boy', sister: 'girl', brother: 'boy', bluebird: 'bluebird', giant: 'giant', hotdog: 'hot dog', icecream: 'ice cream', lightbulb: 'light bulb', raincloud: 'rain cloud', bigcake: 'birthday cake', mixedcube: 'mixed-up cube', minicube: 'tiny cube', openchest: 'treasure chest', chest: 'treasure chest', moneybag: 'bag of money', bigegg: 'giant egg', magiclamp: 'magic lamp', lampthing: 'lamp', wholepizza: 'pizza', friedegg: 'fried egg', toycar: 'car', airballoon: 'hot-air balloon', toiletpaper: 'toilet paper', rowboat: 'rowboat', football: 'soccer ball', fullmoon: 'moon', whiteflag: 'white flag', robotvac: 'robot vacuum cleaner', fryingpan: 'frying pan', waterbucket: 'bucket of water', duckling: 'rubber duck', tentt: 'tent', snowball: 'snowball' }, noun = (k) => NOUN[k] || k;
    const an = (w) => (/^(?:[aeio]|u(?!ni|fo))/i.test(w) ? 'an ' : 'a ') + w, Cap = (s) => s.replace(/^[a-z]/, (c) => c.toUpperCase());
    // ---------- Places: what kind of place it is, and its funny names ----------
    const SETS = {}, PLACE_NAMES = {}; const places = (text) => text.trim().split('\n').forEach((l) => { const [id, tags, names] = l.split(';').map((s) => s.trim()); SETS[id] = words(tags); PLACE_NAMES[id] = names.split(',').map((s) => s.trim()); });
    // ---------- Adventures and plots ----------
    const EPISODES = [], PLOTS = [], WORLDS = [];
    // "= id ; title ; tags" and then one line for each page. Tag "L=girl,boy": this adventure needs such a person
    const episodes = (text, own) => { let e = null; for (const raw of text.split('\n')) { const l = raw.trim(); if (!l) continue; if (l[0] === '=') { const [id, title, tags] = l.slice(1).split(';').map((s) => s.trim()); const t = words(tags || 'any'), who = t.filter((q) => q.includes('=')); e = { id, title, tags: t.filter((q) => !q.includes('=')), lines: [], own }; if (who.length) e.cast = Object.fromEntries(who.map((q) => { const [k, l] = q.split('='); return [k, l.split(',')]; })); EPISODES.push(e); } else e.lines.push(l); } };
    // "= id ; title / title ; words" , "intro:" "links:" "end:"
    const plots = (text) => { let p = null, part = null; for (const raw of text.split('\n')) { const l = raw.trim(); if (!l) continue; if (l[0] === '=') { const [id, titles, o] = l.slice(1).split(';').map((s) => s.trim()); p = { id, titles: titles.split(' / ').map((s) => s.trim()), intro: [], links: [], end: [] }; for (const w of words(o || '')) { const [k, v] = w.split('='); if (k) p[k] = v === undefined ? true : v; } PLOTS.push(p); part = null; } else if (/^(intro|links|end):$/.test(l)) part = l.slice(0, -1); else p[part].push(l); } };
    const world = (id, o) => { WORLDS.push({ id, ...o }); };
    // ---------- One line -> a picture and its words ----------
    // "H:run.happy+map^cap@r*1.5<" : who, how, the face, in the hand, the hat, where, how big, looks to. After the name in any order
    const word = (w) => {
        const m = /^([HFVLMNT]|[a-z0-9]+)/.exec(w); if (!m) return null; const o = { id: m[1] }; let s = w.slice(m[1].length), q;
        while (s) { if ((q = /^:([a-z0-9]+)(?:\.([a-z]+))?/.exec(s))) { o.pose = q[1]; o.face = q[2]; } else if ((q = /^:?\.([a-z]+)/.exec(s))) o.face = q[1]; else if ((q = /^\+([A-Za-z]+)/.exec(s))) o.item = q[1]; else if ((q = /^\^([a-z]+)/.exec(s))) o.hat = q[1]; else if ((q = /^@(-?[\d.]+(?:,-?[\d.]+){0,2}|[A-Za-z]+)/.exec(s))) o.at = q[1]; else if ((q = /^\*([\d.]+)/.exec(s))) o.size = +q[1]; else if ((q = /^([<>^])$/.exec(s))) o.dir = q[1]; else return null; s = s.slice(q[0].length); }
        if (o.pose === 'laugh') { o.pose = 'giggle'; o.face = o.face || 'laugh'; } if (o.pose === 'proud') { o.pose = 'hips'; o.face = o.face || 'proud'; } if (o.pose === 'duck') o.pose = 'hide'; if (o.pose === 'write') { o.pose = 'read'; o.item = o.item || 'book'; } if (o.pose === 'wave' && o.item) o.pose = 'up'; return o;
    };
    // a line with all names filled in -> { scene, words: [{ who, text, shout, think }], sound }
    // The camera of a picture that says nothing about it: a new chapter begins wide, two calm friends may come close, and now and then from below, from above or from the side
    const LOWPOSE = /^(lie|fly|float|swim|fall|climb|slip|faint|star|glide|hide|dig|sit|seat|sneak|tiptoe|ride|eat|read|show|hold|carry|throw|kick)$/, FLOOR = /^(hole|puddle|mud|splash|crack|web|spot|ice|coins)$/;
    function lens(s, first) {
        if (s.shot) return; const r = seeded(s.seed * 7919 + 13), a = s.who, x = r(), y = r(), calm = a.length && a.length < 3 && !s.things.length && !s.fx.some((f) => f.at || FLOOR.test(f.name)) && a.every((p) => !p.item && !LOWPOSE.test(p.pose) && (!p.at || /^(l|r|c|ll|rr)$/.test(p.at)));
        if (first) s.shot = 'wide'; else if (calm && x < 0.4) s.shot = 'close'; else if (y < 0.12 && !s.fx.some((f) => FLOOR.test(f.name))) s.shot = 'low'; else if (y < 0.2 && a.length > 1) s.shot = 'top'; else if (y < 0.3 && a.length > 1) s.shot = 'side';
    }
    function parse(line, cast, set, seed, art, first) {
        const known = art || (global.BookArt && global.BookArt.known), parts = line.split(' | '), s = { set, who: [], things: [], fx: [], seed }, out = { scene: s, words: [], sound: '' };
        for (const w of words(parts[0])) {
            if (w === '-') continue; if (w[0] === '~') { if (w[1]) s.set = w.slice(1); continue; } if (w[0] === '/') { s.shot = w.slice(1); continue; }
            if (w[0] === '!') { const k = w.slice(1); if (/^(night|evening|morning|dark)$/.test(k)) s.time = k; else { s.weather = k; if (k === 'storm') s.time = s.time || 'storm'; } continue; }
            if (w[0] === '*') { const [k, on] = w.slice(1).split('@'); const at = on && /^-?[\d.]+(,|$)/.test(on) ? on.split(',').map(Number) : null; s.fx.push(at ? { name: k, at } : { name: k, on: on === 'T' ? cast.T.shape : on }); continue; }
            const m = word(w); if (!m) throw new Error('Picture word? ' + w + ' in ' + line); let { id, pose, face, item, hat, at, size, dir } = m; if (at === 'T') at = cast.T.shape;
            const c = cast[id], thing = id === 'T' || (!c && !(pose || face) && known && known.item(id)) || (!c && known && known.thing(id) && !known.kind(id));
            if (thing) { const t = id === 'T' ? cast.T : { shape: id }; s.things.push({ name: t.shape, at, dir, c: t.c, size: (size ? +size : 1) * (t.size || 1) }); continue; }
            const a = { id, kind: c ? c.kind : id, pose: pose || 'stand', face, at, dir }; if (c) { if (c.hat) a.hat = c.hat; if (c.hatColour) a.hatColour = c.hatColour; if (c.wear) a.wear = c.wear; if (c.c) a.c = c.c; if (c.size) a.size = c.size; if (c.look) a.look = c.look; } if (hat) { if (known && known.hat && !known.hat(hat) && known.wear(hat)) a.wear = { ...a.wear, [hat]: true }; else a.hat = hat; } if (size) a.size = (a.size || 1) * +size; if (item) { if (item === 'T') { a.item = cast.T.shape; a.itemColour = cast.T.c; } else a.item = item; } s.who.push(a);
        }
        for (const p of parts.slice(1)) {
            const t = p.trim(); if (!t) continue; const q = /^\*(.+)\*$/.exec(t); if (q) { out.sound = q[1]; continue; } const m = /^([HFVLMN]|-|[a-z]+)([:!?]) (.*)$/.exec(t);
            if (m && (m[1] === '-' || s.who.some((a) => a.id === m[1]) || cast[m[1]])) out.words.push({ who: m[1] === '-' ? '' : m[1], text: m[3], shout: m[2] === '!', think: m[2] === '?', out: m[1] === '-' }); else out.words.push({ who: null, text: t });
        }
        lens(s, first); for (const a of s.who) if (!a.face) { const w = out.words.find((q) => q.who === a.id); a.face = w ? (w.think ? 'think' : w.shout ? 'wow' : 'open') : undefined; if (!a.face) delete a.face; }
        return out;
    }
    // ---------- Filling in names: {H} {h} {H:he} {T} {place} ... and [this|that] ----------
    function fill(text, cast, r) {
        let s = text; for (let guard = 0; guard < 4 && /\[[^\]]*\|/.test(s); guard++) s = s.replace(/\[([^\[\]]*\|[^\[\]]*)\]/g, (_, l) => pick(r, l.split('|')));
        for (let guard = 0; guard < 3 && s.includes('{'); guard++) s = s.replace(/\{([A-Za-z]+)(?::([A-Za-z]+))?\}/g, (_, k, form) => {
            const c = cast[k]; if (form) { const he = !c || c.he, f = form.toLowerCase(), v = { he: he ? 'he' : 'she', him: he ? 'him' : 'her', his: he ? 'his' : 'her', himself: he ? 'himself' : 'herself', a: an(c ? c.noun || noun(c.kind) : '') }[f] || form; return form[0] === form[0].toUpperCase() ? Cap(v) : v; }
            if (/^[HFVLMN]$/.test(k) && c) return c.name; if (/^[hfvlmn]$/.test(k)) { const d = cast[k.toUpperCase()]; if (d) return d.noun || noun(d.kind); } if (k === 'T') return cast.T.noun; if (k === 'aT') return an(cast.T.noun); const v = cast[k]; if (typeof v === 'function') return v(); if (v !== undefined) return String(v); throw new Error('No word for {' + k + '} in: ' + text);
        });
        const cut = s.indexOf(' | '); if (cut < 0) return s; // the words: no space before a comma, a sentence starts with a big letter
        return s.slice(0, cut) + s.slice(cut).replace(/ ([,.!?])(?=[\s,.!?]|$)/g, (m, c, at, all) => (all.slice(at + 1, at + 4) === '...' ? m : c)).replace(/( \| (?:(?:[HFVLMN]|-|[a-z]+)[:!?] )?|(?<!\.\.)[.!?] )(the |an? )/g, (m, a, b) => a + Cap(b));
    }
    // ---------- A whole book ----------
    const has = (t, set) => (t[0] === '~' ? t.slice(1) === set : t === set || (SETS[set] || []).includes(t)), fits = (e, set) => !e.tags.some((t) => t[0] === '-' && has(t.slice(1), set)) && e.tags.some((t) => t === 'any' || has(t, set)); // "-deep": not in such a place
    const person = (r, look, used, o = {}) => { const [k, hat, col] = look.split('+'), dice = r() < 0.5, he = o.he === undefined ? dice : o.he, list = (he ? HE : SHE).filter((n) => !used.has(n)), name = o.name || pick(r, list); used.add(name); const p = { kind: k, name, he, noun: noun(k), ...o }; if (hat) { if (/^(cape|scarf|glasses|patch|mask|goggles|belt|backpack|tie)$/.test(hat)) p.wear = { [hat]: true }; else p.hat = hat; } if (col && !p.hatColour) p.hatColour = col; return p; };
    // which adventures a book of a world gets: every book its own, and two books of the same shelf share only a few
    const decks = new Map();
    function deckOf(w, count) {
        if (decks.has(w.id)) return decks.get(w.id); const r = seeded(hashOf(w.id) + 5), sets = words(w.sets), ok = (e) => !(w.not && words(w.not).includes(e.id)) && sets.some((s) => fits(e, s)), own = EPISODES.filter((e) => e.own === w.id), all = EPISODES.filter((e) => !e.own && ok(e)), books = [], used = new Map(); const n = 9;
        for (let b = 0; b < count; b++) { const mine = own.length ? shuffle(r, own).sort((p, q) => (used.get(p) || 0) - (used.get(q) || 0)).slice(0, min(own.length, w.ownPer || 4)) : [], rest = shuffle(r, all).sort((p, q) => (used.get(p) || 0) - (used.get(q) || 0)).slice(0, n + 2 - mine.length); const list = shuffle(r, [...mine, ...rest]); list.forEach((e) => used.set(e, (used.get(e) || 0) + 1)); books.push(list); }
        const p = shuffle(r, PLOTS.filter((q) => !(w.noPlots && words(w.noPlots).includes(q.id)))), o = { books, plots: Array.from({ length: count }, (_, i) => p[i % p.length]) }; decks.set(w.id, o); return o;
    }
    // every book of the library has its own title (a test proves it for all 1,000)
    const big = (t) => t.replace(/(^|[\s-])([a-z])/g, (_, a, c) => a + c.toUpperCase()), SALT = 10, NEXT = new Set(words('robots0 rescue4 farm16 ninja9 detective7 heroes1 aliens1 toys7 aliens16 inventors16')); // these ten would be a second time the same title: they take the next one
    function titleOf(w, i, plot, cast, r) {
        const c = { ...cast, T: { ...cast.T, noun: big(cast.T.noun) }, W: big(w.word || 'funny') }; return Cap(fill(plot.titles[(hashOf(`${w.id}~${i}~${SALT}`) + (NEXT.has(w.id + i) ? 1 : 0)) % plot.titles.length], c, r));
    }
    const COUNT = 20;
    function story(w, i, light, own) { // light: only the cover (title and heroes), without the pages
        const seed = hashOf(w.id + '#' + i), r = seeded(seed), deck = deckOf(w, COUNT), plot = deck.plots[i], used = new Set(), looks = shuffle(r, words(w.cast)), sets = words(w.sets), locals = shuffle(r, words(w.locals)); let li = 0;
        const T0 = pick(r, w.things.split(',')).trim().split(':'), [tShape, tC] = T0[0].split('#'), cast = { H: person(r, looks[0], used), F: person(r, looks[1 % looks.length], used), V: person(r, plot.v && plot.v !== '*' ? pick(r, plot.v.split(',')) : w.villain && r() < 0.65 ? pick(r, words(w.villain)) : looks[2 % looks.length], used, plot.Vis ? { he: plot.Vis === 'he' } : {}), T: { shape: tShape, noun: T0[1] || noun(tShape), c: tC ? '#' + tC : undefined, size: T0[2] ? +T0[2] : undefined } };
        if (own) own(cast, used, plot); // a book with your own heroes
        const say = (l) => { const q = shuffle(r, l); let k = 0; return () => q[k++ % q.length]; }, gag = pick(r, GAGS); cast.wow = say(w.wow.split('/').map((s) => s.trim())); cast.food = pick(r, w.food.split(',')).trim(); cast.town = pick(r, w.towns.split(',')).trim(); cast.gag = say(gag.lines); cast.boss = w.boss || 'the mayor'; cast.job = w.job || 'hero'; cast.fact = gag.fact; cast.n = () => 3 + floor(r() * 90); cast.crowd = w.crowd || 'people';
        const local = () => { const k = locals[li++ % locals.length], L = person(r, k, used); return L; }; cast.L = local(); cast.M = local();
        const out = [], put = (l, set, title) => out.push({ line: fill(l, cast, r), set, title, L: cast.L, M: cast.M }), nameOf = (set) => { const l = PLACE_NAMES[set]; return l ? pick(r, l) : 'that place'; };
        cast.place = cast.home = cast.next = w.homeName || cast.town; const title = titleOf(w, i, plot, cast, r), sub = `${/^[aeio]/i.test(w.word || '') ? 'An' : 'A'} ${w.word || 'funny'} story with ${cast.H.name} and ${cast.F.name}`, home = plot.home || w.home || sets[0]; if (light) return { title, sub, cast, world: w, seed, home, plot: plot.id };
        const order = [], left = [...deck.books[i]]; let last = ''; while (left.length && order.length < 9) { const e = left.shift(), can = sets.filter((s) => fits(e, s) && s !== last), set = can.length ? pick(r, can) : sets.find((s) => fits(e, s)) || sets[0]; order.push([e, set, nameOf(set)]); last = set; }
        cast.next = order[0][2]; plot.intro.forEach((l, k) => put(l, home, k === 0 ? (plot.first || 'How it all began') : ''));
        const need = 100 - 3 - plot.intro.length - plot.end.length; let have = 0, c = 0; for (const [e, set, name] of order) { if (have >= need && c >= 7) break; cast.place = name; cast.L = local(); cast.M = local(); if (e.cast) for (const [k, v] of Object.entries(e.cast)) cast[k] = person(r, pick(r, v), used); const nx = order[c + 1]; cast.next = nx ? nx[2] : cast.town; e.lines.forEach((l, k) => { put(l, set, k === 0 ? e.title : ''); have++; }); const lk = plot.links[c % plot.links.length]; if (lk && (nx || c < 8)) { put(lk, set); have++; } c++; }
        cast.place = cast.town; plot.end.forEach((l, k) => put(l, plot.endHome || home, k === 0 ? (plot.last || 'The big finish') : ''));
        let n = 0; for (const p of out) if (p.title) p.chapter = ++n; return { title, sub, cast, pages: out, plot: plot.id, world: w, seed, home, episodes: order.slice(0, c).map((q) => q[0].id) };
    }
    const GAGS = []; const gags = (text) => text.trim().split('\n').forEach((l) => { const [fact, lines] = l.split(';'); GAGS.push({ fact: fact.trim(), lines: lines.split('/').map((s) => s.trim()) }); });
    const S = global.BookStories = { places, episodes, plots, world, gags, parse, fill, story, WORLDS, EPISODES, PLOTS, SETS, PLACE_NAMES, COUNT, _deck: deckOf, util: { seeded, hashOf, pick, shuffle, noun, an, Cap, HE, SHE, person, words } };
    // ---------- Places: id ; what kind of place ; names ----------
    places(`
meadow ; out green ; the Meadow of a Thousand Daisies, Tickle Meadow, the Very Green Meadow, Butterfly Field, the Meadow of Naps
forest ; out green wood ; the Whispering Forest, the Forest of Wrong Turns, Acorn Forest, the Forest Where Owls Snore, Giggle Woods
darkforest ; out dark wood ; the Dark and Dusty Forest, the Forest of a Hundred Eyes, Shiver Woods, the Forest That Hums, Boo Forest
jungle ; out green wood hot ; the Jolly Jungle, the Jungle of Loud Birds, Banana Jungle, the Jungle With No Paths, Tangle Jungle
beach ; out water hot ; Flip-Flop Beach, the Beach of Lost Socks, Seashell Bay, the Beach of Big Waves, Sunburn Beach
sea ; sea water ; the Wobbly Sea, the Sea of Surprises, the Very Wet Sea, the Sea of Seven Splashes, the Salty Middle of Nowhere
underwater ; deep water ; the Bubble Garden, the Bottom of the Sea, Coral Town, the Valley of Slow Fish, the Seaweed Woods
river ; out water green river ; the Zigzag River, Hiccup River, the River of Cold Toes, the Lazy River, Splash Creek
waterfall ; out water green river ; Thunder Falls, the Falls of Wet Hats, the Roaring Waterfall, Sparkle Falls
desert ; out dry hot ; the Desert of Too Much Sand, Thirsty Desert, the Sandy Nowhere, the Desert of Hot Feet, Sneeze Dunes
pyramids ; out dry hot ; the Pointy Pyramids, the Valley of the Kings, the Pyramid of Old Jokes, the Sleepy Pyramids
snow ; out cold ; the Land of Cold Noses, Snowflake Valley, the White Hills, the Snow That Never Melts, Shiver Valley
icecave ; in dark cold cave ; the Blue Ice Cave, the Cave of Frozen Hiccups, Icicle Hall, the Fridge of the World
mountain ; out high ; Mount Maybe, Grumble Mountain, the Mountain of Short Breath, Wobble Peak, Mount Almost
cliff ; out high ; the Edge of the World, Dizzy Cliff, the Cliff of No Railings, Look-Down Point
cave ; in dark cave ; the Cave of Echoes, the Yawning Cave, Drip-Drop Cave, the Cave of Old Socks, the Black Cave
crystalcave ; in dark cave ; the Crystal Cave, the Cave of Purple Light, Glitter Cave, the Shiny Underground
lava ; hot fire ; the Land of Hot Feet, Lava Lake, the Bubbling Volcano, the Kitchen of the Earth
space ; space ; the Middle of Space, the Milky Corner, the Starry Nowhere, Asteroid Alley
moon ; moon ; the Moon, the Quiet Side of the Moon, Crater Town, the Cheesy Hills of the Moon
mars ; dry moon ; Mars, the Red Planet, the Rusty Hills, Dust Planet
alienland ; moon alien ; Planet Blob, Planet Zoing, Planet Wobble, the Planet of Bouncing Trees
spaceship ; in ride ; the Star Bus, the Spaceship Marmalade, the Rocket Room, the Good Ship Wobble
clouds ; high ; Cloud Town, the Fluffy Kingdom, the Land Above the Rain, Cotton Hill
castlehall ; in town castle ; the Throne Room, the Hall of Long Carpets, the Great Hall, the Hall of Echoing Burps
dungeon ; in dark cave ; the Not So Nice Dungeon, the Dungeon of Dripping Taps, the Cellar of Secrets, the Deep Dungeon
castle ; out green town castle ; Castle Crumble, Castle Cold-Toes, the Castle of a Hundred Doors, Marmalade Castle
village ; out green town ; the Village of Crooked Chimneys, Little Mumbling, the Village of Left-Handed Bakers, Button Village
city ; out town ; Big City, the City of Tall Hats, Honk City, the City That Never Naps
street ; out town ; Pickle Street, the Street of Funny Doors, Marmalade Road, Slipper Street
bedroom ; in home ; the Bedroom of a Thousand Toys, the Messy Bedroom, the Quiet Bedroom, the Bedroom With the Big Bed
livingroom ; in home ; the Room With the Green Sofa, a Very Cozy Room, the Room of Lost Remote Controls, the Living Room
kitchen ; in home food ; the Kitchen of Good Smells, the Kitchen of Doom, the Sticky Kitchen, the Midnight Kitchen
bathroom ; in home ; the Bathroom of a Hundred Bubbles, the Steamy Bathroom, the Room With the Rubber Duck
classroom ; in town school ; the School of Odd Lessons, Room Number Nine, the Classroom of Whispers, the Loud School
library ; in town ; the Library of Lost Books, the Library Where Nobody Whispers, the Tallest Library, the Dusty Library
museum ; in town ; the Museum of Strange Things, the Museum of Old Spoons, the Museum of Mistakes, the Great Museum
hospital ; in town ; the Hospital for Hiccups, the Bandage House, the Clinic of Doctor Achoo
shop ; in town food ; the Shop That Sells Everything, the Upside-Down Shop, the Corner Shop, the Shop of a Thousand Jars
restaurant ; in town food ; the Hungry Hat, the Restaurant of Hot Soup, the Golden Fork, the Spoon and Spider
farm ; out green ; Muddy Boots Farm, the Farm of Singing Cows, Haystack Farm, the Farm Behind the Hill
circus ; in show ; the Smallest Circus in the World, Circus Wobbelini, the Circus of Falling Things, the Red Tent
stadium ; out town show ; the Stadium of Loud Cheers, the Big Green Stadium, the Field of Champions
racetrack ; out town ; the Track of Screaming Tires, Speedy Corner, the Race Track of Whoosh
train ; in ride ; the Slow Express, the Night Train, the Train to Somewhere, the Train With No Brakes
station ; out town ; the Station of Late Trains, Platform Nine and a Bit, Suitcase Station
shipdeck ; out water ride ; the Good Ship Pancake, the Ship Called Maybe, the Leaky Lady, the Merry Mermaid
island ; out water hot ; Coconut Island, the Island of Two Palms, the Island That Is Not on the Map, Wobble Island
haunted ; in dark spooky ; the Creaky House, the House of Cold Spots, the Room Where Nobody Lives, the Boo House
hauntedhouse ; out dark spooky ; the House on Shiver Hill, the Crooked House, the House With One Light
graveyard ; out dark spooky ; the Foggy Graveyard, the Garden of Old Stones, the Quiet Place Behind the Church
lab ; in lab ; the Secret Lab, the Lab of Green Smoke, the Lab of Professor Oops, the Room of Bubbling Glasses
toyroom ; in home ; the Toy Room, the Land Under the Sofa, the Kingdom of Building Blocks, the Toy Box World
candyland ; out green food ; Candy Land, the Hills of Pink Sugar, the Sticky Kingdom, Lollipop Woods
playground ; out green town ; the Playground of Champions, the Park With the Long Slide, the Squeaky Swings
garden ; out green ; the Garden of Giant Carrots, the Garden Behind the Garden, Grandma's Garden, the Vegetable Kingdom
stage ; in show ; the Big Stage, the Theatre of Falling Curtains, the Stage of Wobbly Knees
cubeworld ; out green wood ; the Blocky Hills, the Square Forest, the Land of Cubes, the Plains of Square Grass
redcaves ; dark hot fire ; the Lava Realm, the Red Caves, the Hot Place Below, the Land of Fire Blocks
road ; out town ; the Road of a Thousand Honks, the Long Grey Road, the Busy Road
sky ; high ; the Big Blue Sky, the Sky Above Everything, the Place Where Birds Rest
platforms ; out high ; the Floating Steps, the Jumping Sky, the Land of Moving Floors, the Purple Platforms
factory ; in town factory ; the Clanking Factory, the Factory of Ten Thousand Cubes, the Factory of Mistakes
circle ; out show circle ; the Great Circle, the Arena of Tiny Steps, the Round Place
jail ; in dark cave ; the Jail With the Broken Lock, the Quiet Jail, Cell Number One
fort ; in home ; the Giant Pillow Fort, the Castle of Cushions, the Pillow Palace
`);
    // ---------- What makes the friend special, and what the friend says again and again ----------
    gags(`
is always hungry, even in the middle of lunch. ; Is it time for a snack? / I can hear my tummy. It says "soup." / If we get lost, can we get lost near a bakery? / I ate the map. It was cheese flavour. / One small sandwich, and I am brave again. / Do brave people get dessert? / I smell pancakes. Or feet.
counts everything, and always gets it wrong. ; I counted our legs. We have eleven. / That was step number five million and two. / There are three ways: left, right and seven. / I counted the clouds. All of them are there. / One, two, four ... we are almost there! / That makes two and a half ideas. / I counted to ten. It took nine.
is afraid of nothing. Only of spoons. ; Did you hear that? It sounded like a spoon! / I am not scared. My knees are just dancing. / Is there a spoon in this place? Tell me the truth. / I will go first. After you. / Lions? Fine. Spoons? No thank you. / I only closed my eyes to rest them. / That shadow has the shape of a spoon!
knows everything, but nothing is right. ; Did you know? The moon is made on Tuesdays. / I read that fish wear socks in winter. / Everybody knows that stones are just very old bread. / North is always where my nose is. / Trees can walk. They are just polite. / Did you know? Snails were once very fast. Then they got tired. / I am sure. I am always sure.
sings when it is quiet. ; La la la, we are not lost, la la laaa! / I wrote a new song. It is called "Ouch, My Foot." / Every walk needs music! / That echo sings better than me. / I will sing now. Hold on to your ears. / Was that a wolf? No, that was me. / I have a song about soup. It has forty verses.
collects stones and gives them names. ; This is Peter. Peter is a stone. / Wait! I have to show Peter the view. / I found Peter a brother! / My pockets are heavy, but my heart is happy. / Peter thinks we should turn left. / Peter says he is tired of walking. / Shh! The stones are sleeping.
writes everything down in a small red notebook. ; Note 12: my feet are wet. / Note 27: do not poke sleeping things. / Note 31: it was a very bad idea. / Note 40: we are heroes. Also hungry. / Note 52: next time, bring a boat. / Note 63: that was not a pillow. / Note 77: ask more questions first.
falls asleep at the wrong moment. ; Zzz ... what? I was awake! / I only slept on the inside. / Wake me up when it gets easy. / I dreamed that we had already won. / Five more minutes. Or hours. / Standing is just lying down with more work. / I can sleep and walk. Look! Ouch.
has a plan for everything. The plan is always to run. ; I have a plan. We run! / Plan A: run. Plan B: run faster. / Now we use plan C. Plan C is: aaaah! / My plan has only one page. It says "run." / Good news! My plan works. My legs do not. / Do not worry. I have a plan. Where is the door? / A good plan needs good shoes.
wants to be famous. ; One day they will build a statue of me. A big one. / Did somebody take a picture? / I need a braver hat for this. / Tell them I was very brave. Leave out the part with the bush. / My fans would love this. Both of them. / Look at my good side! It is this one. No, this one. / I practise my signature every day.
talks to animals. They do not always answer. ; That ant told me a secret. It was "help." / I asked a bird for directions. It said "tweet." That means left. / The worm says hello. / I speak fluent duck. Quack. I just ordered a table. / Never argue with a goose. / The fly says we are going the wrong way. / I asked the snail. We must wait for the answer.
is very, very polite. ; Good morning, tree. Excuse me, bush. / Thank you, stairs. / Would you please stop chasing us? Thank you! / I said sorry to the door. It started it. / After you! No, after you! / I sent the storm a letter. It was a friendly letter. / May I scream now? Thank you. AAAH!
`);
    // ---------- Small adventures, part 1: "= id ; title ; where", then one line for each page ----------
    episodes(`
= bridge ; The Grumpy Bridge ; river
H:walk F:walk bridge@b | {H} and {F} came to {place}. There was only one bridge.
H:stand.shock F L:stop.angry bridge@b | L! Stop! This is my bridge! Nobody walks on it for free!
H:shrug.sad L:hips.proud F | H: But we have no money. | L: I do not want money. I want a joke. A good one!
H:up.happy L:stand.bored F | H: Why did the banana see a doctor? It was not peeling well! | L: Hmm. I know that one.
F:show.grin L:hips.bored H | F: What is brown and sticky? A stick! | L: My grandma tells that one. My grandma is a stick.
H:think F:think L:look.bored | H? My head is out of jokes. | F? My head is empty, too. It echoes.
F:slip.shock H:stand.shock L *mud@F | Then {F} took one step back, stepped on something wet, and ... | *WHOOPS!*
F:sit.dizzy H:giggle L:giggle.laugh *splash@F *stars@F | F: Is there a fish in my ear? | L! HA HA HA! The best joke of the year!
H:walk F:walk L:wave.laugh bridge@b | L: Come back soon! And please fall down again! | {F} was very wet and a little bit famous.
= guard ; The Guard Who Never Slept ; in town castle dark
L:lie.sleep H:sneak F:tiptoe !night | A guard lay in the middle of the way. The whole room shook when {L:he} snored. | *ZZZZZZ ...*
H:stop F:tiptoe.scared L:lie.sleep@rr !night | H: Shhh. Be quiet like a feather. | F: I am a feather. I am a very nervous feather.
F:eat+cookie H:stand.shock L:lie.sleep@rr !night | F: This cookie is a loud cookie. | *CRUNCH!*
H:scared F:hide L:sit.sleep@rr !night | The guard sat up. {L:His} eyes were still closed. Everybody stopped breathing.
F:stand.strong H:beg.please L:sit.sleep@rr !night | F? Do not sneeze. Do not sneeze. Do not ... | H? Please do not.
F:slip.open H:hide L:jump.shock@rr *huh@L !night | F! ACHOOOOO! | L! Who is there? Halt! Stop! Good morning!
L:sit.sad H:stand F:stand.hmm !night | L: Oh, visitors. I am so tired. I have not slept for six years. | H: But you were just sleeping!
L:beg.shy H:hug F !night | L: That was only practice. Nobody ever says good night to me. | H: Good night, {L}. Sleep well.
L:lie.happy H:tiptoe F:walk.proud *hearts@L !night | {L} smiled and slept at once, this time for real. And {F} said thank you to the cookie.
= echo ; The Echo With Bad Manners ; high cave
H:wave2.open F:stand | H! HELLOOO! | {H} wanted to hear the echo of {place}.
H:listen F:listen | -: Sorry, nobody is home! | F: That is a strange echo.
H:wave2.open F:shrug | H! I SAID HELLO! | -: And I said nobody is home!
F:up.open H:think | F! WHO ARE YOU? | -: Who are you? No, wait. I asked first!
H:hips.angry F:giggle | H! AN ECHO MUST SAY THE SAME WORDS! | -: Boring! I did that for a hundred years!
F:sing H:listen.happy | F! LA LA LAAA! | -: Too high! Try again, with more tummy!
L:wave.shy@r H:stand.shock F:stand.wow@ll rock@rr | Then {L} the {l} came out from behind a rock. | L: Hello. I am the echo. It is my job.
L:sit.sad H:hug F:stand | L: The real echo went on vacation. It sends me postcards. I read every one two times.
H:wave F:wave L:up.happy | H! GOODBYE, ECHO! | L! GOODBYE ... BYE ... BYE ... Was that better?
= magicword ; The Door That Wanted a Word ; in town castle cave home spooky
door@c H:push@l F:look@r | The way ended at a door. {H} pushed. {F} pulled. The door did not move.
door@c H:stand.shock@l F:hide.shock@r | -: Say the magic word! | H! The door can talk!
H:up@l door@c F:stand@r | H! Abracadabra! | F! Hocus pocus! | -: No. And no.
F:dance.open@r door@c H:think@l | F! Open, sesame! Open, potato! Open, big old cheese! | -: Now I am hungry. But no.
H:kick.angry@l door@c F:stand.shock@r *stars@H | H! OPEN! OUCH! | -: That was my knee, thank you very much.
H:sit.sad@l door@c F:sit.sad@r !evening | They tried for one hour. They tried words with seven letters. They tried words with none.
H:beg.please@l door@c F:stand@r | H: Oh, come on. Would you please open? | -: There it is! PLEASE! Was that so hard?
door@c H:walk.happy@l F:walk.wow@r *sparkle@door | The door opened slowly, with a nice loud creak. | -: And what do we say now?
H:wave F:bow.happy door@b | H: Thank you! | F: Thank you, dear door! | -: You are welcome! Finally, somebody nice!
= turtles ; Stones That Swim ; water river -deep
H:point F:stand rock@rr rock@b | H: Look, there are stones in the water. We can jump across!
H:jump@c turtle:swim@l turtle:swim@r F:stand.happy@ll | {H} jumped on the first stone. The stone said "Good morning."
H:balance.shock@c F:stand.wow@l | H! The stone is warm! And it has eyes!
turtle:stand.bored@r H:stand.shock F | turtle: Of course I am warm. I am a turtle. And you have cold feet.
F:beg.please turtle:hips.smug H | F: Can we please walk over you? | turtle: Only if somebody scratches my back. I cannot reach it.
H:tickle@l turtle:lie.happy@c F:tickle@r *hearts@turtle | They scratched and scratched. | turtle: A little more to the left. Aaah. No, the other left.
turtle:swim@ll turtle:swim@l turtle:swim@r turtle:swim@rr | Then all her cousins came, too. All forty of them. All with itchy backs.
H:sit.dizzy F:sit.dizzy !evening | F: My fingers are asleep. | H: Lucky fingers.
H:wave@l F:wave@r turtle:wave.happy@c !evening | But the turtles carried them across like kings. Very slow kings. | F: {gag}
= honey ; Stuck! ; out food in
F:stand.yum+honey H:stand | F: Look, a pot of honey, and nobody is near it! | H: Do not touch it!
F:stand.shock+honey H:hips | F: I did not touch it. I only hugged it a little.
F:pull H:pull | {F} was stuck to the pot. {H} pulled {F:him}. Now {H} was stuck to {F}.
L:walk.happy H:stand.shock F:stand.shock | L: What a funny dance! May I join in? | H! No! Do not touch us!
L:hug F:stand.shock H:stand.sad *hearts@L | Too late. {L} the {l} loved to hug everybody.
M:push L:stand.shock F:stand.shock H:stand.dizzy | {M} the {m} wanted to help, and then {M} was stuck, too. Now they had eight legs and no plan.
H:walk.strong F:walk.strong L:walk.laugh M:walk.sad | H: Left foot! Right foot! No, the other right foot! | They walked like a dizzy spider.
H:slip.shock F:slip.shock L:slip.laugh *splash@F !rain | Then it began to rain. The honey became soft, and everybody fell into a different puddle.
F:giggle H:stand.happy L:wave | L: Same time tomorrow? | F: My ear still tastes good.
= sneeze ; The Biggest Sneeze ; any
L:stand.strong H:stand F:stand | L: Please ... do not ... move. I think I have to ... I have to ...
L:stand.shock H:scared F:scared | L: Ah ... ah ... aaah ... | F! Hold on to something! | H! Hold on to me!
L:stand.bored H:stand.hmm F:stand.hmm | L: No. It is gone. I am so sorry. This has been going on since Monday.
F:up.happy *idea@F L H | F: I know what helps! Look into the light! | H: Or think of something with feathers!
F:tickle+feather L:stand.wow H:stand | {F} found a feather and tickled {L} under the nose, very carefully.
L:stand.shock *exclaim@L H:hide F:hide | L! AH ... AAAH ... AAAAAAH ...
L:bow.open H:fall.shock@r F:fall.shock@rr *wind | L! ACHOOOOOO! | {H} flew left. {F} flew right. One of {H}'s shoes is still flying today.
H:sit.dizzy F:sit.dizzy *stars@H *stars@F | H: Are you all right? | F: I can see my house from here. And I am looking at the ground.
L:dance.laugh H:stand.happy F:giggle | L: Thank you! I can smell flowers again! | And then {F}'s nose began to tickle ...
= smileshop ; Pay With a Smile ; town food in
sign@r H:look F:look.yum L:stand | A sign said: BUY ALL YOU WANT. NO MONEY! {F} read it three times.
F:carry+cake L:stand.happy H:stand | F: This cake, please! What does it cost? | L: One smile.
F:stand.grin L:look.bored H:stand | L: No, that one is broken. It only moves the teeth. A real one, please!
H:stand.sad L:shrug F:sit.sad | It is hard to smile when somebody waits for it. {H} tried until {H:his} ears hurt.
F:up.silly H:think L:look | F: I think of puppies. I think of pudding. I think of puppies in a pudding!
H:slip.shock L:stand.shock F:stand.wow+cake *poof@H | Then {H} leaned on a shelf. The shelf was full of flour. | *PUFF!*
H:stand.blank F:giggle.laugh L:giggle.laugh | H: Not one word. | F! You look like my grandma! With a beard!
H:laugh.laugh F:cheer.laugh L:cheer.happy *hearts@L | Now all three laughed until they had to hold on to each other. | L: Paid! Paid for the whole year!
H:walk.happy F:walk.yum+cake L:wave | So they got the cake for nothing. | F: The best things cost one smile. And a little bit of flour.
= wrongmap ; The Map Says Left ; out
F:read+map H:stand | F: The map says left. Then left. Then left again. | H: Are you sure?
H:walk F:walk+map | They walked left. They passed a tree with a face like a tired uncle.
H:walk F:walk+map !evening | They walked left again. They passed a tree with a face like a tired uncle.
H:stop.hmm F:stand+map tree@rr | H: This tree again! | F: No, no. This is his brother.
H:look *question@H F:think | Then they found footprints. | F: Somebody was here before us! Two people! And one of them walks like you!
L:stand.smug H:shrug F:stand.shock | L: Good evening. You have walked past me four times. I made tea the third time. | H: Oh.
L:show F:stand.shy+map H:hips | L: You hold the map upside down. This here is not the sea. This is a coffee stain.
F:stand.proud+map H:stand.bored L | F: I knew that. I wanted to test you both. You did very well.
H:walk F:walk.happy L:wave | They went right. After one minute they were there. | F: {gag}
= snailrace ; The Fastest Snail in the World ; out town
snail:hips.proud H:stand F:stand.smug | snail: I am the fastest animal in {place}. Who wants a race? | F! Ha! Me!
F:ride.strong snail:stand.cool L:up.open+flag | L! On your mark ... get set ... GO! | *BANG!*
F:run.laugh snail:walk.happy *dust@F | {F} ran like the wind. The snail said goodbye to a flower.
F:lie.happy !evening snail:walk@rr | F: I have so much time. I can sleep a little. | This is how races are lost.
F:jump.shock H:point | H! {F}! The snail! It is almost there! | F! WHAT?
F:run.strong snail:walk.happy@rr *speed@F | {F} ran and ran. The snail was one step from the end. One very small step.
snail:cheer.laugh F:slip.shock@l L:wave+flag *confetti | L! The snail wins! By one eye! | snail: My left eye. It is my faster one.
F:sit.sad snail:hug.happy H:stand | F: How did you do it? | snail: I started yesterday.
F:laugh.laugh H:laugh.laugh snail:proud.proud | F: That is cheating! | snail: That is planning. | And {F} wrote it down for next time.
= hats ; A Hat for Every Head ; town in show
L:hips.happy H F | L: Welcome to my hat shop! Nobody leaves without a hat. Nobody.
H:stand.hmm^bucket F:giggle L:show | L: This one is very modern! | H: It smells like fish. | L: Yes! Very modern!
F:hips.proud^pirate H:stand^chef L:stand | F: I look dangerous! | H: I look like soup.
F:stand.shock^propeller H:look^wizard L:cheer | F! Why is it turning? Why is it turning faster? | L: That is the special offer!
F:fly.shock^propeller@up H:up.shock L:up.wow | F! HELP! It has no brakes! | *BRRRRR!*
H:jump.strong L:stand.shock F:float.scared^propeller@ru | {H} jumped up and held on to {F}'s foot. Now both of them were flying.
H:fall F:fall^propeller L:hide *poof@F | Then the battery was empty. | *BOOM!*
H:sit.dizzy^flower F:sit.dizzy^crown L:cheer.laugh | They landed in a mountain of hats. | L: Wonderful! You found your size!
H:walk^cap F:walk.proud^crown L:wave | They paid with one button and a promise. {F} wore the crown until bedtime.
= tent ; Room for One More ; out
tentt@b H:stand F:stand !storm *lightning | It began to rain. Big drops, fat drops, drops like soup bowls. | *RUMBLE!*
H:sit F:sit !night | {H} and {F} sat in their little tent. It was warm and dry. There was room for exactly two.
L:beg.please H:sit F:sit tentt@b !storm | L: Excuse me. My umbrella blew away. Is there room for one more? | H: Well ... come in!
L:sit.happy M:beg.please H:sit.hmm F:sit !storm | M: Hello! I am wet to the bone! Room for one more? | F: If you do not breathe.
elephant:beg.shy H:sit.shock F:sit.shock tentt@b !storm | Then the ground shook. | elephant: Hello. I am quite small for my age.
H:hug.dizzy F:hug.dizzy elephant:sit.happy L:sit.dizzy !night | It was very tight now. {H} had a foot in {H:his} ear and did not know whose it was.
fly:beg.please H:stand.strong F:stand.strong !night | fly: Bzzz. Room for one more? | F! NO! | H: Oh, let it in. A fly is so small.
H:fall.shock F:fall.shock elephant:fall.shock *boom | The fly sat down. The tent said a word that tents should not say. | *CRAAACK!*
H:sit.laugh F:sit.laugh L:sit.laugh elephant:sit.shy !morning | But the rain had stopped long ago. Nobody had noticed. | elephant: Same place next week?
= molecafe ; The Restaurant Under the Ground ; out green
H:walk F:walk | F: It is so nice and flat here. | That was the last thing {F} said before the hole.
H:fall.shock F:fall.shock *hole@H | *AAAAH!* | They fell for so long that {F} had time for two thoughts.
~cave H:sit.dizzy F:sit.dizzy L:bow.happy^chef | L: Table for two? Welcome! Nobody comes through the door. Everybody falls in.
~cave L:show^chef+soup H:sit.hmm F:sit.yum | L: Today we have mud soup. We also have soup with mud.
~cave F:sit.hmm+spoon H:sit.sick L:stand.shy^chef | F: Hmm. It tastes like my garden. | H: It looks like my garden.
~cave H:sit.happy L:beg.please^chef | L: Is it bad? Tell me the truth! I have had only two guests this year. One was a stone.
~cave F:up.happy *idea@F L:stand.wow^chef H | F: It needs something yellow! Do you have {food}? | L: What is {food}?
~cave F:stand.yum+pot L:cheer^chef H:eat+spoon *hearts@L | They cooked together. The new soup was so good that even the walls smelled it.
H:jump.laugh F:jump.laugh L:wave^chef | L: And this is the way out! | It was a very strong spring under the chairs. | *BOING!*
= balloons ; Too Many Balloons ; out town show
L:hold.happy+balloon H F:stand.wow | L: Balloons! Red ones, blue ones, round ones! Who wants one?
F:hold.happy+balloon H L:hold+balloon | F: One is nice. Two are nicer. Give me ... all of them!
F:float.wow+balloon@up H:up.shock L:stand.shock | {F}'s feet left the ground. First a little. Then a lot. | F: This was not on the price tag!
H:run.shock F:float.scared+balloon@ru | H! Let go! | F! I cannot let go! I paid for them!
F:float.scared+balloon@c bluebird:fly.hmm@r | A bird came by. | bluebird: Do you have a ticket for this height?
F:float.please+balloon@l bluebird:fly.smug@r | F: Could you please pop one? Just one! | bluebird: I am very good at that. I never stop at one.
F:fall.shock@c bluebird:fly.laugh@ru *poof | *POP! POP! POPPOPPOP!*
F:fall.shock@up H:stand.strong@c L:hide | H! I have you! I have you! | {H} did not have {F:him}.
H:lie.dizzy F:sit.happy@H L:stand.shy+balloon | F: That was a very soft landing. | H: Mmmpf. | L: Would you like one more? For the way home?
`);
    episodes(`
= teaparty ; The Very Polite Monster ; any
monster:stand.evil*1.3@rr H:scared F:hide | A big shadow fell on them. It had teeth. It had many teeth. | *GRRRR ...*
monster:bow.happy*1.3@rr H:stand.shock F:hide.shock | monster: Good afternoon. Do you take milk or lemon in your tea?
table@c H:sit.hmm@l monster:sit.happy*1.2@r F:hide@ll | monster: I was afraid you would not come. I have baked since Thursday.
F:beg.shy H:stand monster:stand.happy*1.2+cake | F: Are you going to eat us? | monster: Oh no! You have shoes on. That is bad for the tummy.
monster:show.sad*1.2 H:listen F:listen | monster: Everybody runs away when I say hello. Then I must eat ten cakes alone.
F:eat.yum+cake monster:stand.happy*1.2 H:stand.happy | F: These are the best cakes of my life! | monster: Take another one! Take the plate!
monster:cry.cry*1.2 H:hug F:stand | monster: You ... you said thank you. Nobody has ever said thank you. | H: There, there.
H:up F:up monster:up.happy*1.2 | H: We must go on. But we will tell everybody about your cakes!
H:walk.happy F:walk.yum+cake monster:wave.love*1.2 | After that day, the monster needed a bigger table. | monster: Bring your friends! With shoes, please!
= mirror ; The Mirror That Would Not Listen ; in home castle spooky show
H:stand.happy F:look door@b | On the wall hung an old mirror. {H} looked into it.
H:wave@l H:hips.bored@r F:stand.shock@ll | H: Look, I am waving! But my mirror does not wave back! | F: Maybe it is broken.
H:up.shock@l H:dance.silly@r | {H} stood still. The mirror {H} danced.
H:stop.angry@l H:stop.angry@r F@ll | H! Stop that! | It said the same thing at the same time. At last! | F: {gag}
H:stand.hmm@l H:eat.yum+apple@r | But then the mirror {H} took a bite of an apple. {H} did not have an apple.
H:beg.please@l H:show.smug+apple@r | H: That is not fair. I am hungry, too!
H:hold.wow+apple@l H:stand.happy@r *sparkle@H | A hand came out of the glass and gave {H:him} the other half. It was cold and sweet.
F:wave.wow H:stand.happy | F: Can mine give me a pizza? | But {F}'s mirror picture was asleep.
H:walk.happy@l F:walk@ll H:wave.happy@r | H: Bye, me! | Sometimes, when {H} looks into a mirror, it winks a bit too early.
= baby ; The Loudest Baby ; any
baby:cry.cry H:stand.shock F:stand.shock *tears@baby | In the middle of {place} sat a baby and cried. | *WAAAAAH!*
L:beg.sick baby:cry.cry H F | L: It has been crying since breakfast. Yesterday's breakfast. Please help me.
H:dance.silly baby:cry.cry F:stand.shock | {H} danced the chicken dance. | *WAAAAAH!* | F: I think it hates chickens.
F:sing baby:cry.cry H:listen.sick | {F} sang a lullaby. | F! SLEEP, LITTLE BABY! | The baby cried louder, to be polite.
H:show+teddy baby:throw.angry F:stand.shock | H: Look, a teddy! | The baby threw the teddy. The baby had a very good arm.
F:slip.shock baby:stand.wow H *splash@F | {F} ran after the teddy, stepped on a wet sponge, turned two times, and sat down in the baby bath. | *SPLASH!*
baby:laugh.laugh F:sit.dizzy^bucket H:stand.wow *bubbles@F | The baby stopped. It looked. And then: | baby! HEE HEE HEE!
H:point F:stand.sad^bucket L:beg.please baby:cheer | L: It laughs! Do that again! Please! | F: Again?
F:slip.shock^bucket baby:giggle.laugh L:cheer H:cheer *splash@F | {F} did it eleven times. | F: The things I do for art.
baby:lie.sleep L:hug.love F:sit.dizzy H:up | At last the baby slept. | L: You are a hero. | F: I am a sponge.
= hiccup ; Hic! ; any
H:stand.shock F:stand | H: I think we should be very quiet now. Oh! | *HIC!*
H:stand.sad F:think | H: Oh no. I have the ... HIC! ... the hiccups! | F: Hold your breath!
H:stand.sick F:look | {H} held {H:his} breath. {H} turned red. {H} turned blue. | *HIC!* | And then {H} hiccupped out of both ears.
F:jump.evil H:stand.bored | F! BOO! Did I scare you? | H: No. Hic.
L:stand.happy+juice H F | L: You must drink water while you stand on your head. My aunt does that every day.
H:flip.sick L:stand.shock F:stand.shock *splash@H | H! Glub! HIC! Glub! | Now {H} had hiccups and a wet nose.
H:sit.sad F:sit.sad L:shrug | F: {gag} | H: That does not help. HIC!
M:run.shock H:stand.shock F:stand | M! Run! There is a wasp on your hat! A wasp as big as a shoe! | H! WHERE? WHERE?
H:cheer.laugh M:stand.smug F:stand | M: There is no wasp. | H: You ... wait. It is gone! My hiccups are gone! Thank you!
F:stand.shock H:stand.shock M:run.smug | F: That is wonderful! HIC! | H: Oh no.
= paint ; The Bucket of Nothing ; any
F:show.wow+bucket H:look | The bucket said: INVISIBLE PAINT. CAREFUL. | F: It is empty! | H: Or it is full.
F:hold.happy+brush H:stand | F: I will paint this stone. See? Now it is ... where is it?
H:slip.shock F:giggle *stars@H | {H} found the stone. With {H:his} toe. | H! OUCH!
F:stand.shock bucket@l H:stand.shock | F: Oh. I dropped the brush on my shoes. Where are my feet?
H:stand.shock F:hide.hmm *poof@F | Then {F} sat down in the paint. | -: {H}? Can you still see me?
H:look.shock L:stand.hmm | H: {F} is here. I promise. Say something! | -: Boo.
L:run.scared H:shrug | L! A talking nothing! HELP! | H: That is my friend. {F:He} is still here. You just cannot see {F:him}.
H:stand.laugh F:stand.sad^bucket !rain | Then it rained, and the paint washed off. | F: I was the best at hide and seek for one hour. And nobody saw it.
H:walk F:walk.happy *sparkle@F | Only one spot on {F}'s back is still missing today. | F: It is the spot that always itches.
= queue ; The Line to Nowhere ; town out
L:stand M:stand cow:stand pig:stand | There was a very long line in {place}. Everybody waited quietly.
H:stand F:stand.happy pig:stand L:stand | F: A line! Something good is at the front! Let us stand here, too!
H:stand.bored F:stand.yum pig:stand | H: What are we waiting for? | pig: No idea. But the line is long. So it must be great.
H:sit.sleep F:stand cow:stand | They stood there for one hour. The line went two steps. Everybody clapped.
F:stand.angry M:stand.shy H | F! Hey! No pushing in! | M: I only wanted to ask what this is.
H:walk F:walk L:stand cow:stand | At last {H} went to the front to look. It was a long way.
H:stand.shock L:stand.happy@r | H: You are the first one! What are you waiting for? | L: Me? I only tied my shoe. When I turned around, all of you were there.
H:up.laugh F:laugh.laugh L:laugh.laugh cow:laugh.laugh | First nobody spoke. Then a cow began to laugh, and then the whole line.
L:dance F:dance.laugh cow:dance pig:dance | Since then they meet every week in {place}. They stand in a line, for nothing. It is the best line in the world.
= backwards ; The Bus That Drove Backwards ; town out
bus@c H:wave@l F:wave@ll | A bus came. {H} waved. It stopped, but the wrong way round.
L:wave.happy bus@b H F | L: Get in, get in! I have never had an accident! I have always looked at them from behind!
~train H:seat@c F:seat.shock@r L:seat.happy^cap@l | H: Why do you drive backwards? | L: So I can see who waves goodbye.
~train F:scared H:scared L:laugh.laugh^cap *speed@F | *HONK! HONK!* | F: {gag}
~train H:seat.sick F:seat.dizzy L:sing^cap | L: On my bus the end comes first! We have already been there, and now we are going to where we were!
~train H:think F:think.dizzy L:stand^cap | F? If I sleep now, will I wake up yesterday?
~train L:stand.shy^cap H:stand F:stand | L: To tell the truth, I do not know how to turn the bus around. Nobody showed me.
bus@b H:point L:stand.wow^cap F:cheer | H: You turn the big round thing. Like this. | L! THAT is what it is for?
bus@b L:cheer.happy^cap H:wave F:wave *hearts@L | {L} drove forwards for the first time in {L:his} life, and it was wonderful. Only the brakes were still a surprise. | *CRASH!*
= trade ; The Button That Became a Boat ; out town
H:show+coin F:stand | All they had was one shiny button. {F} rubbed it until it looked like money.
H:show L:stand.wow+apple F | L: A button! I have had no button since spring! I give you this apple for it!
F:stand.sad+apple M:beg.yum H | M: I have not eaten since breakfast. Take my umbrella for the apple! | F: It is not even raining.
H:hold+umbrella F !rain | One minute later it rained. | H: You were saying?
sheep:beg.sick H:stand+umbrella F !rain | sheep: Look at my wool! Give me the umbrella, and I give you my drum!
F:dance.laugh+drum H:listen.sick | {F} played the drum. | *BOOM! BOOM! BADABOOM!* | H: I miss the button.
L:stand.shock H F:stand.proud+drum | L! That drum is just what my band needs! Take my old boat for it!
rowboat@c H:cheer@l F:shrug@r | H! A boat! From one button! | F: And where is the water?
rowboat@c H:push.strong@l F:push.strong@r L:wave.laugh@rr | Then they had to carry it. | L: Bring it back, if you want your button back!
= ants ; Please Wait for the Ants ; out
ant:walk ant:walk ant:walk H:stand@ll | A line of ants crossed the way. One ant, two ants, three ants ...
ant:stop.angry^police H:stand.shock F:stand.shock | ant! STOP! Nobody steps over my people! Wait until all of us are on the other side!
H:sit.bored F:sit.bored ant:walk | H: How many of you are there? | ant: Not many. Only two million.
F:sit.dizzy H:sit.sleep | F: Seven hundred and one, seven hundred and two, seven hundred and ... Oh no. One went back. It forgot its hat.
H:beg ant:hips.proud^police F | H: Is there a faster way? | ant: We are the faster way. The snails have not even started.
F:up.happy *idea@F ant:stand.hmm^police H | F: We could build a bridge over the road! A bridge for ants!
H:carry+book F:carry ant:up.wow | They laid down two books and a long stick. | ant! Company, eyes up! Bridge! Forward!
ant:dance.laugh ant:dance.laugh ant:dance.laugh H:stand.happy *notes@H | The ants were so happy that all of them walked over it again and again. For fun.
ant:show.proud^police H:bow F:bow | ant: You are now honorary ants. If you need a crumb, call us. | F: That is the nicest thing an ant has ever said to me.
= gum ; The Giant Gum Bubble ; any
L:show+candy F:stand.yum H | L: This is not normal chewing gum. Chew it only a little! | F: Yes, yes. *chew chew*
F:stand.sick H:look | F: Mmm. Tastes like strawberry and thunder.
F:stand.wow ball@F*2 H:stand.wow | {F} blew a bubble. It was as big as an apple. Then as big as a head. Then as big as a bed.
F:float.shock@up H:run.shock L:shrug | The bubble lifted {F} from the ground. | L: I said only a little!
H:up.open F:float.shock@ru | H! Breathe out! | F! Mmmf mmmf! | H! What? | F! MMMF!
bee:fly.happy@l F:float.scared@r | A bee came near. It loved strawberry. | F? Nice bee. Good bee. Please, bee.
*boom F:fall.shock H:hide.shock L:hide.shock | *POP!*
H:stand.hmm F:stand.hmm L:stand.hmm cow:stand.hmm@rr | Everything was pink. {H} was pink. {L} was pink. A cow far away was pink, and very surprised.
F:walk.happy H:walk.sad | F: Now we smell good. | H: Now we stick. | F: {gag}
= bedtime ; The Sleeping Contest ; any
owl:hips.proud H:stand F:stand.happy | owl: I am the champion of staying awake. Who sleeps first, loses!
F:sit.strong owl:sit.proud H !night | F: I am ready. I am not even a little tired. | *YAAAWN!*
owl:sit.smug F:sit.strong H:stand !night | owl: I will tell you a story. Once there was a sheep. Then there was a second sheep.
owl:sit.happy F:sit.bored !night | owl: Then there was a third sheep. It was very soft. It was very warm ...
F:sit.sick H:tickle !night | H: {F}! Your eyes! | F: They are open on the inside.
F:up.smug owl:sit.hmm !night | F: Now I will tell you a story. Once there was a pillow. It waited all day for a head.
F:sit.smug owl:sit.sleep !night | F: The pillow said: Come here, little owl. Good little owl ... | *Zzzzz ...*
H:cheer F:cheer.laugh owl:lie.sleep !night | H: You won! | F: Shhh! Do not wake the champion!
F:lie.sleep owl:lie.sleep H:stand.happy !night | Then {F} lay down next to the owl and slept until noon. | H: I think that is a draw.
= statue ; The Statue Moved! ; out town castle museum in
L:hips.blank@r F:look H:stand | In the middle stood a statue of {L:a}. Very old. Very still.
F:stand.shock H:stand L:up.blank@r | F: {H}! It has moved! Its arm was down before! | H: You are tired.
H:look.hmm F:look.hmm L:hips.blank@r | They both looked at it for five minutes. Nothing happened. A bird sat down on its nose.
H:walk F:walk L:dance.silly@r | They turned around and walked away. Behind them something went *tap tap tap*.
H:stand.shock^ F:stand.shock L:kick.blank@r | They turned around fast. | F! AHA! Its leg! Look at its leg!
H:up L:stand.shy@r F:stand.smug | H: Hello? We know that you are alive. | L: ... No, I am not.
L:sit.sad H F | L: All right. I am the night watchman. I broke the real statue, so I stand here. Since May.
F:show *idea@F L:stand.wow H | F: Then make a sign! LIVING STATUE. PLEASE CLAP!
L:dance.laugh H:cheer F:cheer *hearts@L | Now people come from far away to see the statue that dances. | L: My nose still itches. But now I may scratch it!
= redbutton ; Do Not Press This Button ; any
button@c H:look@l F:look@r | On the ground was a big red button. The sign said: DO NOT PRESS.
F:beg.please@r button@c H:stop@l | F: Only once? | H: No. | F: Only with one finger? | H: No.
F:sit.sad@r button@c H:sit.strong@l | F? It is so round. It is so red. It looks at me.
F:think@r button@c H:think.hmm@l | H? What if it does something nice? | F? What if it makes pancakes?
H:stand.shy@l button@c F:stand.shy@r | They both put out one finger. Very slowly. | *CLICK.*
H:stand.shock@l F:stand.shock@r button@c | Nothing happened. | H: Oh. | F: Is that all?
L:run.angry H:stand.shock F:stand.shock | L! WHO PRESSED THE BUTTON? Who was it?
H:beg F:beg L:stand.happy | H: We are sorry! What does it do? | L: It is my doorbell. Nobody has pressed it for nine years! Everybody read the sign!
L:hug.love H:stand.happy F:stand.happy button@rr | {L} wrote a new sign: PLEASE PRESS. After that nobody pressed it anymore. People are strange.
= hotsoup ; Soup for the Volcano ; fire hot mountain
volcano@far H:stand.shock F:stand.shock | The ground was warm. The volcano coughed. | *BLUB!*
L:run.scared H F | L! It has a cold! When it sneezes, everything here will be black and very hot!
F:up.happy *idea@F H | F: When I have a cold, my grandma makes soup.
H:carry+pot F:carry+carrot L:carry+onion | They took the biggest pot in {place}. Forty carrots, ninety onions, one shoe (by mistake).
H:climb.sick F:climb.strong pot@r | They climbed up with the pot. It got hotter and hotter. | F: {gag}
H:throw.strong F:up.open *smoke@F !evening | H! Open wide! | They poured the soup in. All of it. | *GLUG GLUG GLUG.*
H:stand.hmm F:stand.hmm L:hide | It was quiet. Too quiet. Then came a deep, long sound: | *MMMMMH!*
H:cheer.laugh F:cheer.laugh L:cheer.happy cloud@up *hearts@L | The volcano blew a little cloud into the sky. The cloud looked like a heart.
L:hug H:stand.proud F:stand.proud | L: It ate all the soup! It even ate the pot! | F: I hope it did not eat the shoe.
= raincloud ; The Cloud That Liked {H} ; out
raincloud@H H:stand.sad F:stand.wow *puddle@H | One small cloud hung over {H}. It rained. But only on {H}.
raincloud@H H:run.angry F:run | {H} ran left. The cloud ran left. {H} ran right. The cloud was already there.
F:giggle.laugh H:hips.angry raincloud@H | F: It likes you! | H: It is watering me!
L:look H:stand.sad raincloud@H F | L: Oh, a baby cloud! It has lost its mother. Now it thinks you are its mother.
H:stand.shock raincloud@H L:shrug F:laugh.laugh | H: Do I look like a cloud? | L: Your hair does, a little.
H:up.open raincloud@H F:up.open | They called for the mother. | H! MRS. CLOUD! | F! WE HAVE YOUR RAIN!
H:stand.sad raincloud@H F:stand *sweat@H | The little cloud got smaller and smaller. It was cry-raining. | H: Now, now. Do not cry. You are a very good, very wet cloud.
cloud@up*2 H:up.wow F:up.wow !rain | Then the sky went dark. A huge, soft cloud came down and took the little one under her arm. | *Brrrummm.* | It meant thank you.
H:wave.happy F:wave rainbow@far | For the rest of the day there was a rainbow behind {H}, wherever {H:he} went. | F: Show-off.
= loveletter ; The Wrong Letter ; town out
letter@c H:look F:look | A letter lay on the ground. It smelled of roses and a little bit of cheese.
F:read+letter H:listen | F: "My dear sweet dumpling, your eyes are like two wet frogs." | H: We should not read this.
F:read.wow+letter H:listen.wow | F: "I think of you when I brush my tooth. Meet me tonight. Your big bear, T." | H: Keep reading.
H:look L:stand.sad@r F | Near the way sat {L} the {l} and sighed so loudly that the birds fell off the tree.
H:stand L:sit.sad F:stand+letter | H: Did you lose a letter? | L: I did. I wrote on it for three weeks. Now she will never know.
F:show.shy+letter L:stand.shy H | F: We did not read it. Not one word. | L: Really? | F: Really ... dumpling.
L:run.happy+letter H:run F:run !evening | They ran to the mill together. A light was on. | L? My knees are like jelly.
M:stand.love L:stand.shy+letter H:hide F:hide !night *hearts@M | M: My eyes are like what? | L: ... Wet frogs. | M: That is the most beautiful thing I have ever heard.
H:walk.happy F:walk.love !night | H: Are you crying? | F: No. I have a wet frog in my eye.
= photo ; Smile, Please! ; any
L:look+camera H:stand.happy F:stand.happy | L: Stand together! I take one photo for my wall! It will take only one second!
H:stand.sleep F:stand.grin L:look+camera | *CLICK!* | L: {H}, your eyes were closed. One more!
H:stand.grin F:stand.shock *exclaim@F bee:fly@ru L:look.angry+camera | *CLICK!* | F: There was a bee! | L: Now there is a photo of a bee. One more!
H:stand.hmm F:sneak.silly L:hips.angry+camera | *CLICK!* | L: Who made ears behind the head of {H}? | F: Nobody. They grew there.
H:stand.sick F:stand.sad L:look+camera !evening | They smiled for one hour. Now their faces hurt, and the sun went down.
M:stand.happy H:stand F:stand L:look.shock+camera !evening | *CLICK!* | L: Who is that? | M: Me? I am just walking by. I walk by in every picture.
L:sit.cry+camera H:beg F:beg !evening | L: Forty pictures! And not one is good! | H: Show us.
H:laugh.laugh F:laugh.laugh L:stand.wow !evening | They looked at all of them. And they laughed so much that {F} fell over. | F: They are terrible! They are wonderful!
H:walk F:walk L:wave.happy+camera | {L} put all forty on the wall. The one with the bee hangs in the middle.
= sockmaze ; The Maze and the Noodle ; in dark castle out green cave
H:stand F:look !evening | The way went left and right and left and in circles. | H: This is a maze. | F: This is a knot.
F:show.proud+noodles H:stand.hmm | F: I will drop a noodle behind us. Then we can find the way back! | H: That is ... very clever.
F:walk.happy+noodles H:walk | They went deep into the maze. The noodle was very long. {F} was proud of the noodle.
H:stand.shock F:stand.shock | They came to a wall. It was a dead end. | H: Good that we have the noodle. | F: Where is the noodle?
L:eat.yum+noodles@r H:stand.shock F:stand.shock | Behind them stood {L} the {l}. Something hung out of {L:his} mouth.
F:cry.cry L:stand.shy H | F! MY WAY HOME! YOU ATE MY WAY HOME! | L: It needed salt.
L:show H:stand F:stand.wow | L: Do not worry. I live here. The exit is behind this bush. It has always been behind this bush.
H:stand.blank F:stand.blank L:wave | H: We were in there for two hours. | L: I know. I heard you. You sang well.
H:walk F:walk.strong | F: Next time I will take spaghetti with garlic. Nobody eats that. | From behind came a voice: | -: I would!
`);
    episodes(`
= danceguard ; No Dance, No Way ; any
L:stop.cool H F | L: Nobody passes who cannot dance. That is the law. I made the law this morning.
F:dance.strong L:stand.bored H | {F} danced like a washing machine. | L: Was that a dance? I thought you had a wasp in your shirt.
H:balance.shock L:look.bored F | {H} turned around on one foot. Once. Then {H:he} sat down, but not on purpose. | L: Two points. Out of a hundred.
H:sit.sad F:sit.sad L:stand.cool | F: {gag} | H: We will never get past this one.
L:dance.cool H:look F:look | L: Look, it goes like THIS. Hip, hop, elbow, knee! | {L} was really, really good.
F:stand.smug H:stand L:dance.laugh *notes@L | F: And then? And then? Show us the part with the big jump! | L: With pleasure!
L:jump.laugh H:sneak F:sneak.smug | {L} jumped and turned with closed eyes. {H} and {F} went by on tiptoe.
L:stand.proud *confetti | L: And THAT is how you do it! Did you see? ... Hello? | Nobody was there.
H:stand.shy F:stand.shy L:sit.sad | But then they came back. | H: That was mean of us. It really was a great dance. Will you teach us?
H:dance.laugh F:dance.laugh L:dance.laugh *notes@L | They danced until their socks had holes. After that, {L} changed the law. Now everybody may pass. But nobody wants to leave.
= shadow ; {H}'s Lazy Shadow ; out
H:walk F:walk !evening | The sun was low. {H}'s shadow was long. {F}'s shadow was long. Everything was in order.
H:stop.shock F:walk !evening | Then {H} stopped. | H: {F}. My shadow is sitting down.
F:look H:stand.shock !evening | F: Maybe it is tired. | -: I AM tired! You run around all day! Nobody asks me!
H:hips.angry F:giggle !evening | H: You are my shadow! You must do what I do! | -: And who carries me when the way is bumpy?
H:beg F !evening | H: What do you want? | -: One day when you do what I do.
H:lie.happy F:stand.hmm !evening | So {H} lay down flat on the ground and did nothing. Like a shadow.
F:lie.happy H:lie.happy !evening | F: This is nice. | H: I can hear the grass. | -: See? That is my life. If you let me.
H:jump.laugh F:jump.laugh !morning | They got up again. {H}'s shadow jumped higher than {H}. It had slept so well.
H:wave F:walk !morning | Since then, {H} lies down in the sun for five minutes every day. For the shadow, of course.
= giantkitchen ; In the Soup of the Giant ; food home castle
giant:stand.happy*1.8@r H:hide*0.6@l F:hide*0.6@ll | A giant stood at the stove. The giant hummed. The pot was as big as a house.
H:climb*0.6 F:climb*0.6 pot@r*3 | {H} and {F} wanted to climb past the pot. Quietly. On the wet, wet edge.
H:fall.shock*0.6 F:fall.shock*0.6 *splash@H | *PLOP! PLOP!*
H:float.hmm*0.7 F:float.yum*0.7 carrot@l*1.6 potato@r*1.6 | F: Vegetable soup! | H: We are the vegetables now. | F: It needs pepper.
giant:look.wow*1.8+spoon@r H:wave2.shock*0.6@l F:wave2.shock*0.6@ll | giant: Oh! My noodles are waving at me! | H! WE ARE NOT NOODLES!
giant:stand.shy*1.8@r H:stand.sad*0.6@l F:stand.sad*0.6@ll | giant: Sorry, sorry, sorry! I do not have my glasses on. Yesterday I cooked my own slipper.
F:up.happy*0.6 giant:listen.happy*1.8@r H*0.6 | F: Was the slipper good? | giant: Better than the soup.
giant:carry.happy*1.8+cake@r H:cheer*0.6 F:cheer*0.6 | The giant dried them with a towel as big as a sail. Then there was cake.
H:walk.happy F:walk.yum giant:wave.love*1.8@far | They smelled of onion for a week. But the giant wears glasses now, and all slippers in the country are safe.
= stare ; The Staring Contest ; any
fish:stand.blank H:look.blank F | A fish looked at {H}. {H} looked at the fish. | F: Oh no. A staring contest.
H:look.blank fish:stand.blank F:stand.shock | F: Do not blink! You can do it! It has very small eyes!
H:look.sick fish:stand.blank *tears@H | One minute. Two minutes. {H}'s eyes were like two raisins.
fish:stand.blank H:look.sick F:dance.silly | {F} danced behind {H} to make the fish laugh. The fish did not laugh.
F:show.silly fish:stand.blank H:look.laugh | {F} made a face like an old potato. The fish did not laugh. But {H} did.
H:laugh.laugh F:stand.shock fish:stand.blank | H! HA HA! Oh no! I blinked! | F: The fish wins!
H:bow fish:stand.blank F | H: Good fight, fish. How do you do that? | fish: ...
L:stand.happy H F fish:stand.blank | L: Did it win again? Fish cannot blink, you know. They have no eyelids. | H: They have WHAT?
fish:stand.smug H:stand.blank F:stand.blank | The fish still looked straight ahead. But I think it smiled. A very small fish smile.
= genie ; The Lazy Genie ; any
H:show+magiclamp F:stand.happy | F: An old lamp! Rub it! Everybody knows that you must rub it! | *RUB RUB RUB*
ghost:float.sleep*1.2 H:stand.wow F:cheer *poof@ghost | ghost: Yaaawn. Three wishes. Make them small ones, please. I got up on the wrong side of the lamp.
H:up.happy ghost:float.bored*1.2 F | H: I wish for a castle! | ghost: Big or small? | H: Big!
ghost:shrug.smug*1.2 H:stand.hmm F castle@r*0.3 | *PING!* | H: That is a sandcastle. | ghost: A BIG sandcastle.
F:up.happy ghost:float.bored*1.2 H | F: I wish for a horse! A fast one! | *PING!*
F:stand.hmm@l seahorse:stand.happy*0.6@c H:giggle@ll ghost:float.smug*1.2@r | F: This is a seahorse. | ghost: You did not say where it lives. One more. Hurry, my pillow is getting cold.
H:think F:think ghost:lie.bored*1.2@r | They thought about it for a long time. Then {H} smiled.
H:show.happy ghost:float.wow*1.2 F | H: I wish you a long, long vacation. | ghost: For ... for me? In four thousand years nobody ever ...
ghost:hug.love*1.2 H:stand.happy F:stand.happy *hearts@ghost | The genie cried a bit. Then it took a towel and flew off to the sea. | F: And my horse? | H: You have one. Give it water.
= handshake ; The Secret Handshake ; any
L:sneak.smug H F | L: Psst. Do you want to be in my secret club? It is so secret that I am the only one.
L:show H:look F:look | L: You need the secret handshake. First: hand up. Hand down. Clap. Then one turn.
H:up F:up.shock L:hips | {H} did hand up, hand down, clap. {F} did hand up, clap, face down.
L:dance.silly H:balance F:slip.shock | L: Then left elbow to right knee. Then the duck. Then the shy duck. Then sniff.
H:stand.dizzy F:sit.dizzy L:show.proud | H: How long is it? | L: Eleven minutes. Fifteen with the sad part.
H:dance.dizzy F:dance.dizzy L:dance.laugh !evening | They practised until evening. | F: {gag}
H:cheer F:cheer L:stand.shy !evening | H: We did it! With the sad part! What is the secret of the club? | L: Oh. The secret is ... there is no secret yet.
H:stand.blank F:stand.blank L:shrug.shy | Nobody said a word. A leaf fell down.
H:laugh.laugh F:laugh.laugh L:laugh.love *hearts@L | F: Then THAT is the secret! | Now the club has three members. The shy duck is still the hardest part.
= foodfight ; The Great Food Fight ; food out town
L:carry+cake H F | {L} walked by with a cake, held high like a crown. Nobody knew what would happen next.
L:slip.shock H:stand.shock F | {L} stepped on a tiny ball. | *WHOOPS!* | The cake flew. It flew beautifully.
M:stand.shock L:hide.shy H F *mud@M | *SPLAT!* | It landed on {M} the {m}. {M} said nothing. That was the worst part.
M:throw.angry+tomato H:hide.shock F:stand.shock | {M} took a tomato. {M} did not throw well. | *SPLAT!* | Now {F} was red.
F:throw.strong+egg M:hide L:hide.laugh H:up.shock | F! This means NOODLES! | H: Do you mean war? | F! I MEAN NOODLES!
H:throw.laugh+tomato F:throw.laugh+banana M:throw.laugh+egg L:throw.laugh+cake *confetti | Then food was in the air everywhere. Even the birds ducked.
L:up.wow H:stand.shock F:stand.shock mouse:hips.angry^pan*1.2 | Then all of them stood still. In the door stood {boss}, with a pudding for a hat.
H:beg.shy F:beg.shy M:beg.shy | H: We ... we can explain. | It dripped. Slowly. From the nose.
M:laugh.laugh H:laugh.laugh F:laugh.laugh L:laugh.laugh | Then {boss} licked off the pudding, smiled, and threw a very good custard pie. It hit everybody. | *SPLAT!*
= tinymonster ; The Shadow on the Wall ; dark cave home spooky
H:stand.shock F:stand.shock !dark | In the dark, something big moved on the wall. It had horns. It had a tail like a whip.
F:hide H:scared !dark | F? It is a dragon. It is two dragons. It is a dragon with a dragon. | -: Hmmm ...
H:stand.strong F:hide !dark | H: Who ... who is there? | -: I AM THE TERRIBLE GRUMP! GO AWAY!
H:tiptoe F:tiptoe.scared !dark lantern@r | {H} went one step nearer. Then another one. There was a lamp on the ground.
mouse:wave2.angry H:stand.wow F:stand.wow lantern@r !night | In front of the lamp stood a mouse. It was as big as a thumb. | mouse! I SAID I AM TERRIBLE!
F:laugh.laugh mouse:sit.sad H !night | F: A mouse! Look at it! | mouse: Go on, laugh. Everybody does. When you are small, nobody listens.
H:sit.happy mouse:stand.hmm F !night | H: We listened. My legs are still shaking. You have a great voice!
mouse:up.happy F:stand.shy H !night | mouse: Really? Were you scared? | F: I saw two dragons. | mouse: TWO?
mouse:cheer.laugh*1.3 H:scared.laugh F:scared.laugh lantern@r !night | They let the mouse scare them again. And again. The third time was the best. | mouse! GRRR!
= tickets ; Tickets, Please! ; town ride castle out
L:stop.angry^police H F | L: Tickets, please! | H: We are only walking. | L: Then I need to see your walking tickets.
F:stand.shy L:look.angry^police H:shrug | F: Where can we buy walking tickets? | L: In my office. For the office you need an office ticket.
H:stand.hmm L:show.proud^police F:stand.dizzy | H: And who has office tickets? | L: Me. If you have a question ticket. You have just asked three questions.
F:sit.dizzy H:hips.angry L:hips^police | F: {gag} | L: A sitting ticket, please.
H:up.smug L:stand.hmm^police F | H: One moment. And where is YOUR ticket-asking ticket?
L:stand.shock^police H:stand.smug F:stand.wow | L: My ... my what? | It went very quiet. {L} looked into {L:his} left pocket. Then into the right one.
L:sit.sad^police H F | L: I have worked here for thirty years without a ticket. What now? Must I arrest myself?
F:show.happy+ticket L:stand.wow^police H | {F} took a leaf and wrote on it: GOOD FOR EVERYTHING, FOREVER. | F: Here. For you.
L:dance.laugh^police+ticket H:walk F:walk *hearts@L | L: For everything? Also for ... jumping? Then watch this! | *BOING! BOING!*
= umbrellas ; The Umbrella Flight ; out high
H:hold+umbrella F:stand !leaves *wind | The wind was strong today. {H} opened the umbrella. | F: Is that a good idea?
H:float.shock+umbrella@up F:up.shock *wind | *WHOOOSH!* | It was not a good idea.
H:float.shock+umbrella@up F:jump.strong *wind | F! I have your leg! | H! Now it has both of us! | *WHOOOOOSH!*
~sky H:fly.shock+umbrella@l F:fly.shock@r | They flew over {place}. They flew over trees and roofs and a very surprised goat.
~sky H:fly.happy+umbrella@l F:fly.laugh@r | F: Look, everything is so small! That dot is a cow! That dot is a cow, too! | H: Do not let go! Do not point!
~sky duck:fly.cool@r H:fly.wow+umbrella@l F:fly.wow | duck: You fly well for people without feathers. South is that way, if you want to come.
~sky H:fly.scared+umbrella@l F:fly.scared@r !storm *lightning | Then the wind turned around. Then the umbrella turned inside out. | *FLAP!*
haystack@b H:fall.shock F:fall.shock | H! I LIKED THE GROUND! | F! IT IS COMING BACK! | *PUFF!*
H:sit.dizzy F:sit.laugh haystack@b | They sat in a soft pile of hay, two hills away. | F: Again! | H: Next time we take the bus.
= boomerang ; The Hat That Came Back ; out
F:show.proud+boot H:look | F: I will throw this old hat away. It has a hole. | {F} threw it as far as {F:he} could.
F:stand.happy H:stand.shock | F: Bye, hat! | H: {F}. Behind you.
F:slip.shock^cap H:stand.wow | *WHUMP!* | The hat was back. It sat on {F}'s head.
F:throw.angry H:duck | F! Away with you! | It flew over a hill, over a cow, around a tree ...
H:slip.shock^cap F:stand.shock | ... and landed on {H}. | H: I think it likes us.
F:dig H:stand^cap | They dug a deep hole. They put the hat in it. They put a stone on it. They put {F} on the stone.
F:fall.shock@up H:stand.wow *poof@F | *WHUMP!* | F! IT IS STRONG!
L:stand.wow^cap H F | Then came {L} the {l}. The hat jumped on {L:his} head and sat still. | L: My hat! I have been looking for you for seven years!
L:walk.happy^cap H:wave F:wave.hmm | It was a perfect fit. Even the hole was in the right place. | F: I almost miss it.
= tinyking ; The King of the Molehill ; out green
mouse:hips.proud^crown H:look F:look | On a molehill stood a very small king. | mouse: KNEEL! I am King Rudolf the Enormous!
H:bow F:giggle mouse:up.angry^crown | F: Enormous? | mouse! WHO LAUGHED? I will throw you into my dungeon! ... It is a flower pot.
mouse:sit.sad^crown H:sit F:sit | mouse: It is hard to be a king down here. Everybody looks over me. Yesterday a snail walked over my flag.
H:up.happy *idea@H mouse:stand.wow^crown F | H: You need a higher place!
mouse:stand.proud^crown@F H F:stand.hmm | They put the king on {F}'s head. | mouse: Oh! OH! I can see the end of my kingdom! It is behind that bush!
F:walk.strong mouse:up.laugh^crown@F H:walk | mouse! LEFT! RIGHT! FASTER! WAVE TO THE PEOPLE! | F: Which people?
L:bow H:stand F:stand.dizzy mouse:wave.proud^crown@F | L: Good day, your majesty. My, you have grown. | mouse! DID YOU HEAR THAT?
mouse:stand.love^crown H:stand F:stand | In the evening they put him back on his hill. | mouse: It was nice up there. But here I know every stone by name.
mouse:show.proud^crown H:bow F:bow.happy | mouse: I make you Knights of the Molehill! | They got a medal. It was a ladybug, and it flew away.
= parrot ; The Parrot Who Told Everything ; any
parrot:stand.smug H F | A parrot sat down next to them. | parrot: Hello. I can keep a secret. Tell me one!
F:sneak.shy parrot:listen.happy H | F? I ate the last piece of cake. Do not tell {H}. | parrot: I am as quiet as a grave.
parrot:up.open H:stand.shock F:stand.shock | parrot! {F} ATE THE CAKE! {F} ATE THE CAKE! | F: That was no grave. That was a trumpet.
H:hips.angry F:beg.shy parrot:stand.laugh | H: You said that it was the wind! | F: The wind helped.
H:sneak.smug parrot:listen F:sit.sad | H? Then hear this. {F} is a secret agent. Number seven. Do not tell anybody.
parrot:fly.open L:stand.wow H:stand.smug F:stand.wow | parrot! {F} IS A SECRET AGENT! | L: Really? That one? With THOSE shoes?
L:bow F:hips.cool H:giggle | L: Mister agent! Please take my seat! Please take my sandwich! Please save the country!
F:eat.cool+sandwich H:stand.happy parrot:stand.hmm | F: The name is {F}. Just {F}. | parrot: I told a secret and somebody was happy? That is new.
parrot:wave H:walk F:walk.cool^detective | Since that day the parrot tells only nice secrets. Very, very loudly. | parrot! {H} HAS PRETTY EARS!
= stubborn ; The Animal That Would Not Move ; out
camel:sit.bored H:stand F:stand | In the middle of the way sat a camel. Left was a wall. Right was a wall. | H: Excuse me? | camel: No.
H:push.strong camel:sit.bored F:pull.strong | {H} pushed. {F} pulled. The camel ate a flower.
F:show.happy+carrot camel:sit.bored H | F: Look! A carrot! A fine, long carrot! | camel: I am more of a sandwich camel.
H:up.angry camel:sit.bored F:sit.sick | H! PLEASE MOVE! WE ARE IN A HURRY! | camel: That is your hobby, not mine.
H:sit.sad F:sit.sad camel:sit.smug | They sat down next to the camel. | F: What do you see from here? | camel: Now you ask the right question.
H:sit.wow F:sit.wow camel:sit.happy !evening | camel: Look. Now. | The sun went down behind {place}. Everything turned gold. Nobody spoke.
H:sit.love F:sit.love camel:sit.love !evening | H: I would have missed that. | camel: Everybody does. They all push.
camel:stand.happy H F !evening | Then the camel stood up, all by itself. | camel: Now I can go. Do you need a ride?
camel:walk.happy H:walk F:walk.happy !night | They rode through the night, slowly. It was the best part of the whole trip. | F: {gag}
= tooth ; The Wobbly Tooth ; any
L:stand.sad H F | L: My tooth is wobbly! | F: Your what? | L: My TOOTH!
F:pull.strong+rope L:stand.shock H | They tied a string to the tooth, and the string to a door. | F: On three! One, two ...
door@r L:stand.scared H:stand F:push | ... five! | {F} shut the door. | *BAM!*
door@r L:stand.wow H F:stand.shock | The door fell down. The tooth was still there. | L: That is a strong tooth.
H:show+apple L:stand.hmm F | H: Bite into this apple! | {L} bit. *CRACK!* The apple broke. | L: It is still there.
cow:pull.strong L:pull.scared H:cheer F:cheer | Then a cow pulled. Then two cows. Then the whole village. The tooth did not even say hello.
H:sit.sad F:tickle.smug+feather L:sit.hmm | F: Maybe we should just forget it. Do you know the joke about the tickling feather?
L:laugh.laugh F:laugh H:up.wow | L! HA HA HA ... Oh! | *PING!* | There it was, on the ground. It looked very small.
L:cheer.laugh H:cheer F:cheer *confetti | L: I can eat apples again! But ... oh no. The next one is wobbly, too! | F: Here we go again.
= magnet ; The Strongest Magnet ; any
F:show.happy+magnet H:stand | F: Look what I found! A magnet! It is only a small one.
F:hold.shock+magnet spoon@l fork@r H:stand.shock | *CLONK!* | A spoon flew to it. Then a fork. Then nine more spoons. | F! SPOONS!
F:run.scared+magnet H:run | {F} ran. The spoons ran, too. | *CLING CLANG CLING!*
L:stand.shock F:stand.shy+magnet H | L: My bucket! My bell! My ... my pants have an iron button! | L! HELP!
F:stand.sick+magnet bucket@l bicycle@r pot@ll H:stand.shock | Now three pots, a bicycle and a garden gate hung on {F}. It was hard to walk.
H:think *idea@H F:stand.sick | H: Turn it around! A magnet has two sides! One pulls, and the other one ...
F:show.wow+magnet H:hide L:hide *boom@F | *WHOOOSH!* | Everything flew away in all directions. It rained spoons in the next village.
L:stand.hmm^pan H:stand F:stand.shy | L: This is not my bucket. | H: This is not my hat. | In {place} everybody looked for their things until Friday.
F:walk.happy H:walk magnet@far | {F} left the magnet under a big stone. If your compass points to {place}, now you know why.
= yesno ; The Village Where Yes Means No ; town out moon
H:wave F:wave L:stand.happy | H: Good day! Are we in {place}? | L: No! | H: Oh. Sorry.
H:stand.hmm F:read+map L:stand.happy | F: But the sign says {place}. | L: No, no, no! | And {L} nodded with a big smile.
H:look M:stand.angry F | H: Do you have water? | M: Yes! | {M} shook {M:his} head, and brought no water.
F:sit.dizzy H:think *question@H | F: Yes means no? And no means yes? | H: Then what does maybe mean?
F:stand.smug L:stand.yum+cake H | F: Do you want to eat this cake all by yourself? | L: Yes! | F: THANK you! That is so kind!
F:eat.yum+cake L:stand.wow H:giggle | {F} ate and ate. | L: Is it bad? | F: Yes! Terrible! Give me no more! | L: That is the nicest thing!
H:stand.shock M:wave.happy F | M: Stay here forever and be sad with us! | H? That is an invitation. I think.
H:wave.sad F:wave.sad L:stand.love | H: We hate it here! We will never come back! | L: Aww. We will not miss you at all! | *Sniff.*
H:walk.dizzy F:walk.dizzy | H: Are you tired? | F: No. | H: Do you mean yes? | F: I mean maybe.
`);
    episodes(`
= wizard ; The Wizard Who Forgot ; any
L:stand.happy^wizard H F | L: Welcome! I am the great wizard ... the great wizard ... It begins with a letter.
L:show.proud^wizard+wand H:stand.happy F | L: Watch! I will turn this stone into gold! | *PING!* | It was a potato.
F:hold+potato L:stand.hmm^wizard H | F: That is a potato. | L: Yes, yes. A very old spell. Very ... potato.
H:beg L:stand.happy^wizard F | H: Can you help us with our trip? | L: Of course! What trip? | H: We told you one minute ago. | L: Who are you?
L:up.open^wizard+wand H:stand F:hide | L! Abracadabra! Potato! BANANA! | *POOF!*
H:stand.shock chicken:stand.shock@r L:stand.shy^wizard | Where {F} had been, there was now a chicken. It wore {F}'s face, a little. | chicken! BAWK?
H:look+book L:think^wizard chicken:hips.angry@r | They looked in the big spell book. Page 40: CHICKEN BACK. Somebody had put jam on it.
L:up.strong^wizard+wand F:stand.shock *poof@F *sparkle@F | L! Now backwards! BANANA! Potato! Abracadabra! | *POP!* | F! BAWK! I am back! Did I just lay an egg?
F:show.happy+pencil L:stand.love^wizard H | {F} wrote the wizard's name on the inside of his hat: OSCAR. | L: What a clever man, this Oscar! | F: {gag}
= potion ; Moo Said the Hero ; lab dark home castle town
F:look+potion H:stand | On a table stood a small green bottle. | F: It says "Drink me." Bottles do not lie.
F:eat+potion H:stop.shock | H! {F}, NO! | *Glug.*
F:stand.wow H:stand.shock *bubbles@F | H: Are you all right? | F! MOOOO!
F:hide.shock H:stand.shock | F? What was that? | F: Quack? Quack! Oink. Baa. MOOOO!
cow:stand.wow@r F:shrug.shy H:giggle | A cow came by. It listened for a long time. | cow: {F:He} says {F:he} has lost {F:his} Sunday hat. Very sad.
F:beg.sad cow:listen H | F: Meow. Meow meow. Cock-a-doodle! | cow: Now {F:he} is talking nonsense.
L:run.shy H F:stand.angry | L: Oh dear, oh dear. That was my farm juice! It stops when you say something very, very nice.
F:hug.shy H:stand.wow | {F} thought for a long time. Then {F:he} put {F:his} arm around {H}. | F: Woof ... woof ... you are my best friend.
H:hug.love F:hug.love cow:stand.happy@r | H: You are mine, too. | F: I can talk! | cow: What a pity. {F:His} cow was so good.
= lift ; The Button With the Question Mark ; town in castle ride
door@b H:stand F:stand | There was an elevator in the wall. It had only three buttons: UP, DOWN and a question mark.
door@b H:stop F:point.smug | H: We will press UP. | F: Of course. | {F} pressed the question mark.
H:scared F:scared !dark | The light went out. The elevator went left. | H: Elevators cannot go left! | F: This one can.
~candyland H:look.wow F:look.wow door@b | *DING!* | The door opened. Outside, everything was made of sugar. | H: Not our floor.
~underwater H:look.shock F:look.wow door@b fish:swim.happy@r | *DING!* | A fish looked in. | fish: Are you going up? No? Then I will take the next one.
~bathroom H:hide.shock F:stand.shock bathtub@r L:sit.shock@bathtub | *DING!* | L! CLOSE THE DOOR! | H! SORRY! | F: Nice duck!
~space H:look.wow F:beg.scared door@b | *DING!* | Stars. Only stars. | F: {H}? Press UP. Press DOWN. Press everything!
H:sit.dizzy F:sit.dizzy door@b | *DING!* | At last they stood where they had started. One hour later. With soap in their hair.
F:stand.smug H:walk.angry door@b | F: Again? | H: We will take the stairs. | F: The stairs have a question mark, too ...
= guarddog ; The Terrible Guard Dog ; town out home castle
dog:hips.angry@r*1.3 H:stand.shock F:hide | The sign on the gate said: BEWARE OF THE DOG. Behind the gate stood the dog. | dog! WOOF!
H:show.shy+sausage dog:stand.mad@r*1.3 F:hide | H: Nice doggy. Look, a sausage! | dog! I am at work. I do not eat at work.
F:sneak dog:stop.angry@r*1.3 | {F} tried it on tiptoe. | dog! I CAN SMELL YOUR SOCKS! ALL FOUR OF THEM!
F:throw.shock+ball dog:stand.shock@r*1.3 *exclaim@dog | {F} was so scared that {F:he} threw the only thing in {F:his} hand. It was a ball.
dog:run.laugh*1.3 ball@r H:stand.wow F:stand.wow *speed@dog | dog! BALL! BALL! BALL BALL BALL!
dog:beg.please*1.3+ball H:stand F:stand | dog: Again? Please? Nobody throws here. They only run away.
F:throw.happy dog:jump.laugh@r*1.3 ball@ru | They threw the ball one hundred times. {F}'s arm was as long as a noodle.
dog:lie.happy@r*1.3 H:sit.happy F:lie.dizzy !evening | dog: This was the best day at work. You may pass. You may always pass. | F: I cannot. My arm is asleep.
dog:wave.happy@r*1.3 H:walk F:walk | On the gate there is a new sign now: BEWARE OF THE DOG. HE WANTS TO PLAY.
= spider ; The Spider With the Knitting Needles ; dark in wood
web@b H:stand.shock F:stand.shock !night | A web hung over the whole way. It was as big as a soccer goal.
spider:hips.evil*1.4@r H:scared F:scared web@b !night | spider: Come closer, my little ones. Closer. I want to measure you.
F:scared H:stand.shock spider:stand.happy*1.4+rope@r !night | F! It wants to know if we fit in the pot! | spider: What pot? I need the length of your arms!
spider:show.proud*1.4 H:stand.hmm F:hide.hmm web@b !night | spider: Sweaters! I knit sweaters! Eight arms, and nobody to knit for. Flies never come back for the second fitting.
H:up.happy spider:tickle.happy*1.4 F:giggle !night | It measured {H}. It measured {F}. That tickled in eight places at once.
spider:stand.strong*1.4 H:sit.bored F:sit.bored !night | *CLICK CLACK CLICK CLACK* | It knitted faster than a train.
H:stand.blank*1 F:stand.wow spider:beg.please*1.4 !night | {H}'s sweater had six sleeves. {F}'s sweater had a bow and a picture of {F}. | spider: Too much?
H:hug.happy spider:cry.love*1.4 F:hips.proud *hearts@spider !night | H: It is the warmest sweater of my life. | spider: They like it! THEY LIKE IT!
H:walk.happy F:walk.happy spider:wave.happy*1.4 !morning | They put on the sweaters at once. {H} keeps sandwiches in the other four sleeves now.
= laundry ; Three White Ghosts ; dark spooky home town castle
H:tiptoe F:tiptoe !night | It was late. The moon was thin. Something white moved in the garden.
ghost:float.blank@r ghost:float.blank@rr H:scared F:scared !night | F! GHOSTS! ONE, TWO, THREE! | *Flap. Flap. Flap.*
F:beg.scared H:stop.scared ghost:float.blank@r !night | F: Dear ghosts, take {H}! {H:He} tastes better! | H: Hey!
H:look.hmm ghost:float.blank@r F:hide !night | {H} looked closer. One ghost had buttons. One ghost had a pocket.
H:stand.happy L:stand.shy@r F:stand.shock !night | L: Good evening. Do you like my laundry? It dries best at midnight. | H: It is laundry, {F}. Shirts and sheets.
F:laugh.shy L:laugh.laugh H:laugh.laugh !night | They all laughed. {F} laughed the loudest. It sounded a little bit wrong.
F:hips.proud ghost:stand.happy@r L H !night | F: And that one, with the little face? What a funny pillowcase! | L: What pillowcase?
ghost:wave.happy@r L:stand.shock H:stand.shock F:stand.shock !night | ghost: Good evening. I am just hanging around. It smells so fresh.
L:run.shock H:run.shock F:run.shock ghost:shrug@ll !night *speed@F | *AAAAAAH!* | ghost: They always run. And I have clothespins for everybody.
= dream ; Wake Up, {F}! ; any
F:fly.happy H:fly.happy ~sky | {F} could fly today. It was very easy. You only had to stop thinking about it.
~candyland F:eat.yum+lollipop H:stand^crown | {H} was king of the pudding. | H: Welcome to my land. Please do not lick the door.
~candyland cow:up.open^police F:stand.wow H:stand^crown | Then a cow with a hat came. | cow! WAKE UP! WAKE UP, {F}!
H:tickle F:lie.sleep | {F} opened one eye. | H: You slept! You talked about pudding! | F: What a dream! There was a cow with a hat!
cow:stand.happy^police@r F:sit.shock H:stand | F: ... {H}? There is a cow behind you. With a hat. | H: Of course. That is our cow.
~moon F:stand.shock H:stand.silly^propeller cow:stand^police | F? We never had a cow. | And when did we go to the moon?
H:tickle F:lie.sleep | H! WAKE UP! | {F} opened the other eye. | F: I was awake in a dream! Am I awake now? Pinch me!
F:jump.shock H:shrug | {H} pinched {F:him}. | F! OUCH! | H: Awake. | F: Good. No cow. No moon. Only you, and me, and ...
H:walk F:walk.hmm cow:sneak.smug^police@far | ... and they walked on. Behind them, very quietly, went a cow with a hat.
= parcel ; The Box That Said Tick ; any
parcel@c H:look@l F:look@r | A box lay there. It said: TICK. TICK. TICK. TICK.
parcel@c H:hide.shock@l F:hide.shock@r | F! A bomb! | H: Or a clock. | F! A CLOCK BOMB!
parcel@c L:stand.shock@r H:hide F:hide@ll | L: What is in there? | H: We do not know! It says tick! | L: Mine at home says tock.
parcel@c F:push+broom H:scared@l | {F} poked it with a very long broom. The box said: TICK. ACHOO. TICK.
H:stand.hmm@l parcel@c F:stand.hmm@r | H: Bombs do not sneeze. | F: Maybe it has a cold.
H:beg@l parcel@c F:hide.shock@r | {H} opened the box, slowly, with one eye closed.
mouse:sit.happy+clock@c H:stand.wow@l F:stand.wow@r | In it sat a mouse with an alarm clock. | mouse: Are we there? I posted myself. It is cheaper than the train.
F:laugh.laugh mouse:stand.hmm+clock H | H: Where do you want to go? | mouse: To my aunt in {next}. She has cheese on Sundays.
H:carry+parcel mouse:wave.happy F:walk | They took the box with them for a while. | mouse: This side up, please! Up! I am on my head!
= advice ; Good Advice, One Cookie ; town out
L:sit.cool table@l H F | A sign said: GOOD ADVICE. ONE COOKIE. VERY GOOD ADVICE: TWO COOKIES.
F:hold+cookie L:sit.yum H | F: Here is one cookie. How do we get to {next}? | L: *crunch* Go there.
F:hold.hmm+cookie L:sit.yum H:stand.hmm | F: And for two? | L: *crunch crunch* Go there, but with a smile.
H:hips.angry L:sit.smug F | H: That is not advice! | L: You are right. That was a sentence. Advice costs extra.
F:stand.sad H:think L:sit.happy | They had only one cookie left. | H? Good advice for a cookie. Hmm.
H:sit.cool F:stand L:stand.hmm | {H} sat down next to {L:him} and wrote a new sign: BETTER ADVICE. FREE.
L:beg.shy H:sit.cool F | L: Hm. I have a question. How do I get friends? I only ever get cookies.
H:show.happy+cookie L:stand.wow F | H: You take a cookie. You break it in two. | L: And then? | H: And then you do not eat the other half alone.
L:walk.happy H:walk F:walk.yum | {L} gave half to {F}. Then {L:he} closed the shop and walked with them for a while. | L: That was good advice!
= robothelp ; The Robot Who Took Every Word Seriously ; any
robot:bow.happy H F | robot: Hello. I am HELP-O-MAT 3. Say what you need. I do exactly what you say.
F:hold robot:stand H door@r | F: Great! Could you hold the door for me? | robot: Yes.
robot:carry+door F:stand.shock H:stand.shock | *CRACK!* | robot: I am holding the door. For how long? | F: You took it out of the wall!
H:stand robot:stand F | H: Give me a hand, please. | *CLICK.* | robot: Here. It is the left one. | H! AAH!
F:stand.sad robot:stand H | F: My stomach is so empty. I could eat a horse! | robot: Understood.
horse:run.shock robot:run.strong+spoon F:run.shock | horse! WHAT IS THAT SPOON FOR? | F! STOP! STOP! That is only something people say!
robot:sit.sad H:sit F | robot: Words are difficult. Yesterday somebody told me to hit the road. I hit it. It hurt my hand.
H:hug robot:stand.hmm F:stand.happy *hearts@robot | H: You have a big heart, robot. | robot: No. I have a small battery.
robot:walk.happy H:walk F:walk.hmm | H: Let us keep in touch! | robot: Yes. | It touched {H}'s arm. It touched {H}'s arm for three hours.
= elephanthide ; Hide and Seek With an Elephant ; out
elephant:beg.please*1.1 H F | elephant: Do you want to play hide and seek? I am very good at it!
elephant:scared.sleep*1.1 H:run F:run | elephant: ... eight, nine, ten! I am coming! | It found them both in one minute. It could smell the socks.
H:stand.sleep F:stand.sleep | Now {H} counted. Behind {H:him} a tree cracked. A bush said "ouch."
H:look F:look tree@r elephant:hide.happy*1.1@rr | Behind a very thin tree stood a very thick elephant. Left was elephant. Right was elephant. In the middle was a little tree.
F:sneak.laugh H:stop elephant:hide.happy*1.1@rr | F? Ha! That is the easiest ... | H? Shhh! Look how happy it is.
H:look.smug F:up.open elephant:hide.laugh*1.1@rr | H: Where can it be? Behind this flower? No! | F: Under this leaf? No! | *Hee hee hee*, said the tree.
H:shrug F:shrug.sad elephant:giggle.laugh*1.1@rr | H: It is no use! This elephant is a master! We give up!
elephant:jump.laugh*1.1 H:stand.wow F:stand.wow *dust@elephant | elephant! HERE I AM! Behind the TREE! You walked right past me!
elephant:dance.laugh*1.1 H:cheer F:cheer | F: Unbelievable. | elephant: I know. I made myself very small. | It talked about it for the whole day. And for the whole year.
= threedoors ; Three Doors ; in castle dark cave spooky
door@l door@c door@r H:stand@f | Three doors. The first one said WRONG. The second one said WRONG, TOO. The third one said NICE TRY.
H:think F:think door@b | F: One of the signs must lie. | H: Or all of them. | F: Or none.
door@l F:push.happy H | {F} opened the first door. | *SPLASH!*
F:stand.blank^bucket H:giggle | A bucket of water. It had waited there for years. | F: That one was wrong. The sign is honest.
door@c H:walk.strong F:stand.sad^bucket | {H} opened the second door. Behind it was a wall. The wall said: TOLD YOU.
door@r H:tiptoe F:tiptoe | Only the third one was left. They opened it together, one finger wide.
L:sit.shock@r H:stand.wow F:stand.wow | L: Oh! Visitors! How did you get here? Nobody ever takes the third door. The sign is so rude.
L:shrug.shy H F | H: Who wrote these signs? | L: Me. I wanted to be alone. For one afternoon. That was eleven years ago.
L:walk.happy H:walk F:walk^bucket | They turned the signs around. Now they say: MAYBE. MAYBE. COME IN. | L: May I keep the bucket?
= chain ; Hold My Foot! ; river high cliff out
H:look.shock F:look.shock | The bridge was gone. There was only a hole with a lot of air in it.
F:stand.happy H:stand.shock *idea@F | F: We will make a chain! You hold my feet, and I reach over! | H: You are one metre long. The hole is five.
L:stand.happy H F | L: Can I help? I am long and I have time. | F: Then we need only two more.
M:run.happy pig:run.happy L H F | M! We are here! | pig! What are we doing? | F: Holding feet!
H:lie.strong F:lie.strong L:lie.strong M:lie.strong | So they lay there: {H} held {F}, {F} held {L}, {L} held {M}, {M} held a pig. | *CREEEAK.*
bee:fly.happy H:stand.shock F:stand.shock | It worked! Then a fly sat down on the nose of the pig. | pig? Do not laugh. Do not ...
pig:laugh.laugh *boom H:fall.shock F:fall.shock L:fall.shock | pig! HEE HEE! IT TICKLES! | *THUMP!* | Everybody was at the bottom of the hole.
H:sit.wow F:sit.wow L:sit.happy | H: Wait. The hole is only as deep as my knees! | L: Oh yes. I forgot to say that.
H:walk F:walk L:walk M:walk | They got up and walked across. Nobody ever spoke of it again. | pig: I still have a tickle.
= painting ; The Picture That Sneezed ; in castle museum town spooky
L:stand.blank@r H:look F:look | On the wall hung a picture of an old {l}. The eyes looked at {F}. When {F} walked, the eyes walked, too.
F:sneak H L:stand.blank@r | F: It is looking at me. | H: Good pictures always do that. | F: Do they also wink?
F:up.silly H:giggle L:stand.angry@r | {F} stuck out {F:his} tongue. The picture stuck out its tongue, too.
F:stand.shock L:stand.sick@r H *dust@L | It was dusty here. The picture made a strange face. Ah ... aah ...
L:bow.open@r F:slip.shock H:stand.shock *wind | L! ACHOOO! | *BANG!* | The frame fell down from the wall.
L:sit.shy H:stand F:stand | Behind it was a hole, and in the hole sat {L} the {l}. | L: Good day. Would you hang me up again, please?
H:hips L:sit.sad F | H: What are you doing in there? | L: The old picture was so boring that nobody came. Now that I am in it, they line up!
F:stand.happy L:stand.wow *idea@F H | F: Then do it right! Wink more! Eat a cookie! Change your hat at noon!
L:wave.cool^top@r H:cheer F:cheer *sparkle@L | Now it is the most famous picture in the country. On Mondays it is closed. Then the picture goes shopping.
= goose ; Say the Password ; out town farm
duck:hips.angry^police H F | A goose stood in front of the gate. | duck! HONK! Password!
F:stand.smug duck:stand.bored^police H | F: Bread? | duck: No. But go on.
H:think duck:stand^police F | H: Swan lake? Goose bumps? Feather bed? | duck! HONK! No, no, and that one is an insult.
F:sit.sad duck:hips.proud^police H | F: {gag} | duck: That is not even a word.
H:up.angry duck:stand.wow^police F | H! Oh, what a HONKING silly gate! | It was quiet. The goose tilted its head.
duck:bow^police H:stand.shock F | duck: Correct. The password is HONK. I say it all day long. Nobody listens.
H:walk F:walk.laugh duck:stand^police | They walked through. | F! HONK! HONK HONK! | duck! HONK! | H: Stop it.
L:run.sad duck:hips^police H F | L: Wait! What is the password? | F: The goose will tell you. | duck! HONK!
L:sit.dizzy duck:hips.angry^police H:wave F:wave !evening | When the sun went down, {L} still sat there. | L: Goose fat? Goose march? Mother Goose? | duck! HONK!
= underbed ; The Monster Under the Bed ; home
~bedroom bed@c L:sit.shock@bed H:stand@l F:stand@r !night | L: There is something under my bed! It is breathing! It started on Tuesday!
~bedroom H:look F:hide bed@b !night | {H} bent down and looked. Two yellow eyes looked back.
~bedroom monster:hide.scared H:stand.shock bed@b !night | monster: Is it gone? | H: Is what gone? | monster: The thing on top of the bed! It is breathing!
~bedroom monster:beg.scared H:stand.hmm F !night | monster: It has five fingers on each hand! And it snores like a saw!
~bedroom bed@c L:sit.angry@bed monster:hide.shock@r H@l !night | L! I do not snore! | monster! IT SPEAKS! IT SPEAKS!
~bedroom L:look.scared monster:look.scared H:stand.happy F !night | H: {L}, this is a monster. Monster, this is {L}. You are both afraid of each other.
~bedroom L:show.shy+teddy monster:stand.wow H !night | L: Do ... do you want to hold my teddy? | monster: Does it bite?
~bedroom monster:hug.happy+teddy L:stand.happy H:up *hearts@monster !night | Now they share the bed. On Mondays {L} sleeps on top. On Tuesdays the monster does.
~bedroom bed@c monster:sit.sleep@bed H:tiptoe@l F:tiptoe@r !night | F: And who snores? | They listened. | *ZZZZ ... PFFF ... ZZZZ* | H: Both of them.
= tickleplant ; The Plant That Loved to Tickle ; out green wood garden
sunflower@r H:walk F:walk | F: What a nice flower! It is moving! | H: It is the wind. | There was no wind.
F:giggle.laugh sunflower@r H:stand.hmm | F! Hee hee! Stop it, {H}! | H: I did not do anything.
F:laugh.laugh H:laugh.laugh sunflower@l sunflower@r | Then a leaf went under {H}'s arm. And one under {F}'s foot. | H! HA HA! STOP! HOO HOO!
H:lie.laugh F:lie.laugh sunflower@b | They rolled on the ground. They could not get up. They could not even be angry.
L:stand.shock@l H:lie.laugh F:lie.laugh | L! Do not laugh! It tickles you as long as you laugh! | H! HA HA! THAT IS NOT ... HOO ... EASY!
H:stand.sick F:stand.sick sunflower@r | H? Think of something sad. Cold porridge. | F? Wet socks. Wet socks on a Monday.
H:stand.blank F:stand.blank sunflower@r*0.7 | The flower stopped. It let its head hang down. It looked very, very lonely.
F:tickle.happy sunflower@c H:stand.happy | F: Wait. Nobody ever tickles YOU, right? | {F} tickled the flower under a leaf. | *Pfff ... hee hee hee!*
H:walk.happy F:walk L:wave sunflower@far | They tickled it for five minutes. It lost two leaves from laughing. | L: Tomorrow it is my turn again.
`);
    episodes(`
= spacetoilet ; The Toilet Among the Stars ; space moon
H:stand.sad F:stand | H: {F}? I have to go. | F: Where? | H: You know. GO.
F:show.proud toilet@r H:stand.shock | F: Here is the space toilet. It has nineteen buttons and no picture.
H:sit.scared@toilet toilet@c F:up^headlamp@l | H: Which one is the right one? | F: Not the red one. I think.
H:float.shock@up toilet@c F:stand.shock@l *wind | *WHOOSH!* | It was the red one.
H:float.scared@l F:float.shock@r toiletpaper@up | Now everything floated: {H}, {F}, and forty metres of paper. | H! CATCH THE END!
alien:float.wow@r H:float.shy toiletpaper@up F:float | An alien looked through the window. | alien: What a beautiful flag! Is this the flag of your people?
H:float.shy F:float.smug alien:bow@r | F: Yes. It is our holy white flag. | alien: Our flag is brown. Let us be friends.
H:stand.happy F:stand alien:up.happy+toiletpaper@r | They gave the aliens two rolls as a present. | alien: We will hang it over the palace!
H:stand.happy F:stand.happy | F: And now you have to go? | H: Not anymore. | F: {gag}
= lowgravity ; The Ball That Did Not Come Back ; moon
F:hold.happy+ball H:stand | F: Let us play ball! | H: Here? On this small planet?
F:throw.strong H:up.wow ball@up | {F} threw the ball. It went up. It went up a bit more.
F:look.hmm H:look.hmm | They waited. | H: It will come down. Everything comes down. | F: Any minute now.
F:sit.bored H:sit.bored | They waited until they knew every star by name. | F: That one is Peter.
L:run.angry+ball H:stand.shock F:stand.shock | L! WHO THREW THIS? It flew around the whole planet and hit me from behind!
F:stand.wow H:cheer L:stand.angry | F! I threw it around a PLANET? | H! WORLD RECORD!
L:stand.hmm+ball H F | L: Hm. Around the planet, you say? With one throw? ... Let me try.
L:throw.strong H:hide F:hide ball@up | {L} threw it. Then all three of them turned around, very fast, and held up their hands.
L:slip.laugh H:laugh.laugh F:laugh.laugh *stars@L | *BONK!* | L: Again! | They invented Planet Ball that day. You are always your own goalkeeper.
= translator ; The Alien Language Lesson ; moon space
alien:up.open H:stand.shock F:stand.shock | alien! BLORK! | H: Hello. | alien! BLORK BLORK!
F:show.smug H:stand | F: I have a book: ALIEN IN THREE DAYS. "Blork" means ... "Your shoes are on fire."
H:jump.shock F:look | H! MY SHOES? | They were not. | F: Oh. Wrong page.
F:up.open alien:listen.hmm H | F! Zibbel zabbel quom! | F: That means: we come in peace.
alien:laugh.laugh F:stand.hmm H | The alien fell over laughing. It called its friends.
alien:stand.happy alien:stand.laugh F:up.shy H | F! ZIBBEL ZABBEL QUOM! | All of them laughed until their antennas had knots.
H:stand.smug alien:stand.happy F:stand.shock | alien: We speak your language, you know. You just told us: "My nose is a wet potato."
F:sit.shy alien:hug H:laugh | alien: Please teach us more! In our language nobody is funny.
alien:wave.laugh H:wave F:wave.proud | When they flew away, a hundred aliens stood there and called: | alien! MY NOSE IS A WET POTATO! | It was very moving.
= shootingstar ; The Taxi With a Tail ; space sky high
star:stand.cool*1.3 H:stand.wow F:stand.wow | star: Taxi? I am the fastest thing around here. I am so fast that I have a tail.
star:stand.strong*1.3 H:ride.shock F:ride.scared *speed@star | *ZOOOOM!* | F! WHERE ARE THE SEAT BELTS? | star: The what?
H:ride.wow star:stand.cool*1.3 F:ride.scared | star: On the left you see Saturn. On the right you saw Saturn. | H: So fast!
F:ride.sick star:stand.hmm*1.3 H | F: {gag} | star: Not on the seats, please!
star:stand.shock*1.3 H:up.wow F:hide *exclaim@star | star: Oh! Down there somebody is making a wish! I have to stop. That is the law.
~garden L:stand.sad@l !night star:stand.happy@up | L? I wish that somebody would play with me.
star:look.happy*1.3@r H:stand F:stand.happy L:stand.wow ~garden !night | star: That one is easy. I have two passengers. | So they all played hide and seek until the moon got tired.
H:ride star:stand.cool*1.3 F:ride.happy | star: Wishes are my favourite stops. Nobody ever wishes for more traffic lights.
H:wave F:wave.dizzy star:stand.wink*1.3@ru | star: Never mind. The wish has already paid. | *ZOOOOM!* | F: I left my tummy on Saturn.
= boathole ; The Boat With the Hole ; water -deep -station -spaceship -train
rowboat@c H:sit@rowboat F:sit@-0.7,0.35,0.1 *splash@F | F: {H}? Why are my feet wet? | H: Because your feet are in the water. | F: Why is the water in the boat?
H:look.shock F:stand.shock *exclaim@H | H! A HOLE! | F! BIG? | H! ROUND!
F:sit.strong H:stand.wow | {F} sat down on it. | F: So. Problem solved. | H: And if you must stand up? | F: Never again.
F:sit.shock fish:swim.happy@b H | F: {H}. Something is tickling me. From below. | It was a fish. It knocked.
F:jump.shock H:throw.strong+bucket *splash@F | F! IT BIT ME! | The water came back in. They threw it out with a bucket, with a boot, with a teapot.
L:float.cool@r H:hold+bucket F:hold+teapot | L: Good day! Do you know that there is a plug lying next to the hole? With a chain?
H:stand.blank F:stand.blank | H: A plug. | F: This is not a boat, {H}. This is a BATHTUB.
bathtub@c H:sit.happy@bathtub F:stand.happy@r *bubbles@H | That explained the soap. And the duck. And why the oars had a sponge at the end.
bathtub@c H:sit.cool@bathtub F:sing@r L:wave@rr | They crossed {place} in a warm bath. | F! LA LA LAAA! | L: Now I have seen everything.
= fishing ; What Hangs on the Hook? ; water river -deep
H:hold+rod F:sit | {H} wanted to catch a fish for dinner. | F: Shhh. Fish can hear you think.
H:pull.strong+rod F:cheer boot@r | H! I have something! It is heavy! | It was a boot.
H:pull.strong+rod F:stand.hmm teapot@r | H! Now! A big one! | It was a teapot. There was still tea in it. It was cold.
H:pull.strong+rod F:pull.strong bicycle@r | H! This one is fighting! | It was a bicycle. The bell still worked. | *RING RING!*
L:stand.angry@r H:stand.shock+rod F | A head came out of the water. | L! Hello? Who is taking all my things?
H:stand.shy L:hips.angry F | H: Oh. Do you live there? | L: This is my living room! You took my left boot, my tea and my bike! While I was drinking the tea!
F:beg.shy H:show.shy+teapot L:stand.hmm | They gave everything back. They even put new tea into the pot.
L:stand.happy H F | L: Do you want to come down for dinner? There is no fish. Fish are my neighbours.
H:stand.happy F:stand.yum L:show+cake@r | They had seaweed cake with waves on top. | F: {gag}
= whalebelly ; Dinner for a Whale ; water deep
whale:swim.happy*1.7@r H:stand.shock F:stand.shock | A whale opened its mouth to yawn. That was bad timing. | *SLURP!*
~cave H:sit.shock F:sit.shock !dark | It was dark. It was wet. It smelled of a thousand fish birthdays. | F: Are we dead? | H: No. Lunch.
~cave L:sit.happy lantern@r H:stand.wow F:stand.wow | A light went on. | L: Oh, visitors! Shoes off, please. I have just wiped the tongue.
~cave L:show.proud H F bed@b | L: I have lived here for two years. Warm, quiet, a new sea view each day when he yawns.
~cave H:up.open F:up.open L:stand | H: But we have to go on! How do we get out? | L: Up through the hole. Or ... the other way. | F: UP. We will take UP.
~cave F:tickle.smug+feather H:tickle.happy L:stand.shock | They tickled the whale in the throat. | L! WAIT, my vase!
whale:up.laugh*1.7@l H:fly.shock@r F:fly.shock@ru *splash@whale | *PFFFFFFT!* | They flew out on a fountain. The view was very good up there.
whale:stand.shy*1.7@l H:float F:float.hmm | whale: I am sorry! I only yawned! You never know who is in the way.
H:wave F:wave whale:wave.happy*1.7@l | Since then the whale always puts a flipper in front of its mouth. | F: I will miss {L}. The tongue was very clean.
= pearl ; The Oyster Who Wanted to Be Left Alone ; deep
shell@c*3 H:swim.wow F:swim.wow | On the ground lay a huge shell. Something shone inside. | F: A pearl!
shell@c*3 F:up.happy H | F: Knock knock! Is anybody in there? | -: No. Go away.
shell@c*3 F:pull.strong H:pull.strong | They pulled. The shell went *CLACK!* | F! MY NOSE!
shell@c*3 F:stand.sad H:beg.please | H: Why are you so angry? | -: Because everybody wants my pearl. Nobody ever wants to know how I am.
H:sit.happy shell@c*3 F:sit | H: How are you? | It was very quiet. Then the shell opened, just as wide as a finger.
shell@c*3 H:listen F:listen !evening | -: Well. My back hurts. My brother never writes. And this pearl started as a grain of sand in my shoe.
H:listen F:sit.sleep shell@c*3 | It talked for four hours. {H} listened to all of it. {F} listened with closed eyes.
shell@c*3 H:hold.wow F:stand.wow *sparkle@H | -: You are good listeners. Here, take it. It only itches me. | H: The pearl? | -: No. The sock behind it.
H:hold.smug+sock F:stand.hmm shell@c*3 | It was one old sock. But it glowed in the dark! | F: {gag}
= octodrum ; One Octopus, Eight Jobs ; deep water
octopus:stand.sick H:stand F:stand | octopus: Good day! Hold on, please! Yes! No! Left! More salt! Sorry, I have eight jobs.
octopus:up.sick+teapot H:stand.wow F:stand.wow | With arm one it cooked. With arm two it painted. With arm three it called its mother.
octopus:stand.shock H F:stand.hmm *huh@octopus | Then it got mixed up. It painted the soup. It cooked the telephone.
octopus:cry H:hug F:stand | octopus: I cannot do it anymore! And tonight the band needs a drummer! | H: What do YOU want to do?
octopus:think H:stand F:stand | octopus? Nobody has ever asked me that. All eight arms are thinking now.
octopus:up.happy+drum H:cheer F:cheer *idea@octopus | octopus: I want ... to drum! Only drum! With everything I have!
octopus:cheer.laugh+drum H:dance.laugh F:dance.laugh *notes@octopus | *BOOM BOOM CRASH! TAP TAP BOOM!* | The whole sea shook. Even the sand danced.
crab:dance.laugh fish:dance.laugh octopus:cheer.laugh+drum H:dance | Everybody came. The crabs clapped sideways.
octopus:wave.happy H:walk F:walk.dizzy | octopus: And the soup, the painting and the telephone? | H: They can wait. | They are still waiting. Nobody misses the soup.
= igloohotel ; The Hotel Made of Ice ; cold
igloo@b*1.6 L:bow.happy H:stand.sick F:stand.sick !snowing | L: Welcome to the Hotel Brrr! Every room has ice-cold water. Every room IS ice-cold water.
L:show.happy H:sit.sick F:stand | L: This is your bed. | H: That is a block of ice. | L: It is a double block.
H:lie.sick F:lie.sick !night | {H} lay on the ice. {F} lay on {H}. {F}'s teeth played a song. | *CLACK CLACK CLACK*
F:up.happy *idea@F H !night | F: I will make a little fire! Only a very, very little one!
fire@c F:sit.happy H:sit.happy !night | It got warm. It got nice. The bed got ... smaller.
F:sit.shock H:sit.shock *puddle@F !night | *DRIP. DRIP. DRIP.* | F: {H}? I am sitting in the bed. The bed is in my pants.
L:stand.shock H:stand.shy F:stand.shy igloo@b*1.3 !night | L! What have you done? My hotel has a hole! A round one! With sky in it!
L:look.wow H:look.wow F:look.wow igloo@b*1.3 !night | L: ... But wait. You can see the stars now. | Everybody looked up. Nobody was cold anymore.
L:cheer.happy H:stand.happy F:stand.happy !morning | L: I will call it the Star Room! It costs double! | F: And who pays for my pants?
= icerink ; Nobody Can Stop ; cold
H:walk F:run.happy | F: Look, a lake! It is all ice! | {F} ran onto the ice. That was a mistake.
F:slip.shock H:stand.shock *speed@F | F! WHERE ARE THE BRAKES?
H:slip.shock F:slip.shock | {H} wanted to catch {F}. Now two of them slid. | *WHOOOSH!*
penguin:stand.happy H:slip.shock F:slip.shock | They slid past a penguin. | penguin: Good morning! | They slid past it again. | penguin: Good evening!
penguin:slip.laugh H:slip.hmm F:slip.laugh | The penguin came along. It had nothing else to do.
L:stand.shock H:slip.shock F:slip.shock penguin:slip.happy | In the middle of the lake {L} sold hot chocolate. In the middle. Of the lake. | L! NO! NO NO NO!
L:fall.shock H:fall.shock F:fall.shock cocoa@r *boom | *CRASH!* | Now there was hot chocolate everywhere. And it melted the ice a bit.
H:sit.dizzy F:sit.dizzy L:sit.hmm penguin:sit.yum | They sat in a warm, brown puddle. | F: At least we stopped. | penguin: And it tastes good.
L:cheer H:stand F:stand penguin:stand | L: You know what? I will call it the Chocolate Lake! Entry: one mug! | It was full until spring. Then it was a real lake.
= snowmanmix ; The Snowman With Questions ; cold
H:push.strong F:carry+snowball !snowing | They built a snowman. Three balls, one carrot, two stones for eyes.
snowman:stand.happy H:cheer F:cheer !snowing | F: Perfect! | snowman: Thank you. | H: You are welcome. WAIT! WHAT?
snowman:stand.hmm H:stand.shock F:stand.shock | snowman: I have questions. First: why is a vegetable in my face?
F:stand.shy snowman:stand.hmm H | F: That is your nose! | snowman: Everything smells of carrot. Is that normal?
snowman:look.sad H:stand F | snowman: Second: where are my legs? | F: We were in a hurry.
snowman:stand.wow H:shrug F | snowman: Third: what is this "summer" that everybody talks about? Is it nice? | It got very quiet.
H:sit.sad F:sit.sad snowman:stand.happy | H: Summer is ... very warm. | snowman: Then I will go swimming! | F? I cannot tell him.
L:stand.happy H:stand F:stand snowman:stand | L: Come up to {place} with me. There it is always winter. My cousin lives there. He is ninety. He is also a snowman.
snowman:wave.love H:wave F:wave L:walk | snowman: Goodbye! Thank you for my face! | He writes every year. The letters are always a bit wet.
`);
    episodes(`
= postman ; The Slowest Mail Carrier in the World ; out town
turtle:walk.happy+letter H F | turtle: Letter for you! | F: For me? Who writes to me? | turtle: Somebody. In 1923.
F:read.wow+letter turtle:stand.happy H | F: "Dear reader, please bring an umbrella. It looks like rain." | H: That was one hundred years ago!
turtle:stand.proud H F | turtle: I came as fast as I could. There was a hill.
F:stand.hmm+letter H turtle:lie.happy | F: And what do you do with urgent letters? | turtle: I walk a bit faster. Then I need two days of rest.
H:up.happy *idea@H turtle:stand.hmm F | H: Would you like to have wheels? | turtle: What are wheels?
skateboard@c turtle:ride.wow@skateboard H:push.strong@l F@r | They put it on a skateboard, and {H} gave it a little push. A very little one.
skateboard@c turtle:ride.laugh@skateboard H:run.shock F:run.shock *speed@turtle | turtle! WHEEEEE! | *RRRRRR!* | The letters flew left and right into the mailboxes.
L:stand.shock+letter M:stand.wow+letter H:stand.happy | L: A letter! From my grandpa! He asks if I am born yet! | On that day everybody in {place} got mail.
turtle:stand.cool H:wave F:wave | turtle: One hundred years of work, done before lunch. What shall I do now? | F: Answer them?
= weathershop ; Fresh Weather, Cheap Weather ; town out
L:stand.happy^top H F | L: Weather! Fresh weather! Sun by the glass! Wind by the bag! Who wants some?
F:hold.happy+jam L:stand H | F: This jar is a sunny Sunday morning! | L: From June! The very best! Smell it!
H:look+potion F L:stand.shy^top | H: And what is in this grey one? | L: Oh, that. That is last November. It does not sell.
F:slip.shock L:stand.shock^top H *huh@L | {F} reached for a jar. The shelf wobbled. | L! NOT THE SHELF!
H:scared F:scared L:hide^top *boom !storm | *CLINK! CLINK! CRASH!* | Forty jars broke at once.
H:run.shock F:run.shock L:run^top !snowing *lightning *wind | It snowed. It was hot. The rain went up. A rainbow bit {F} in the leg.
F:cry.cry L:stand.wow^top H !rain | F: I am so sorry! We have ruined your weather! | L: Wait. Look at the people.
cow:dance.laugh M:dance.laugh pig:dance.laugh H:stand.wow rainbow@far !snowing | Everybody was in the street. They danced in the warm snow. They had never had so much weather.
L:cheer.love^top H F *hearts@L | L: I will sell it mixed! SURPRISE WEATHER! | F: Can I have a bag of wind? For my kite. A small one.
= painter ; The Portrait ; any
L:look.proud^beret+brush H F | L: Stop! Do not move! Such noses! I must paint you. I am a great artist. Ask my mother.
H:hips.happy F:hips.proud L:look^beret+brush | They stood still for one hour. {F}'s leg fell asleep. Then the other leg.
L:show.proud^beret H:look.shock F:look.shock | L: Finished! What do you say? | It was a potato with ears. Next to it stood a chair with a hat.
F:think H:stand.shy L:beg.happy^beret | H: It is ... very ... colourful. | F: Which one is me?
L:sit.sad^beret H F | L: You do not like it. Nobody does. My mother hung hers in the basement. For the mice.
H:look.hmm F:stand L:sit.sad^beret | {H} looked again. The potato smiled. It looked very friendly for a potato.
F:up.happy H L:stand.wow^beret *idea@F | F: You should paint potatoes! Nobody paints potatoes so well!
potato@l*1.8 potato@r*1.8 L:cheer.happy^beret H:cheer | L: Potatoes! That is it! | {L:He} painted forty potatoes that day. Each one looked like somebody that you know.
H:walk+book F:walk L:wave.love^beret | The picture of the two friends hangs in the museum now. The sign says: PRINCESS WITH CHAIR.
= crabcut ; A Haircut From a Crab ; water town deep
crab:up.happy H:stand F:stand.hmm | crab: Next, please! Wash, cut, laugh? | F: I only wanted to ask for the way ... | crab: SIT!
crab:up.strong F:sit.scared H:stand.shock | *SNIP! SNAP! SNIP!* | crab: Any vacation this year? Terrible weather, right? | F! My ear is not hair!
crab:stand.proud F:sit.shock^leaf H:giggle | crab: So! The newest style! It is called "Shipwreck."
F:cry H:stand.shy crab:stand.happy | F: I look like a broom that saw a ghost! | H: A nice broom. A clean ghost.
L:stand.wow F:hide H crab | L: Oh! Who is that? What IS that on your head? | F: Do not look at me!
L:beg.happy crab:cheer F:stand.hmm H | L: I want it, too! Exactly like that! Please! Before the others see it!
crab:up.strong L:sit.happy M:stand.wow pig:stand.wow | In the evening the line was so long that it went around the corner twice. All of them wanted a Shipwreck.
F:hips.cool^leaf H crab:wave | F: I knew at once that it was something special. | H: You cried into my sleeve.
F:walk.cool^leaf H:walk crab:wave.happy | One week later everybody had long hair again. Only {F} kept the broom. | F: Fashion is fast. I am classic.
= suitcase ; The Wrong Suitcase ; ride town
suitcase@c H:stand F:stand.happy | F: Here is our suitcase! | H: Are you sure? | F: Brown, four corners, heavy. Of course it is ours!
openchest@c F:look.shock H:look.shock | They opened it. In it were ninety-nine red noses and a trumpet.
F:dance.silly+trumpet H:stand.shock | *TOOOOOT!* | H: This is the suitcase of a clown. | F: The poor clown! He has our socks now.
L:stand.sad@r H:stand F:stand | In front of a tent stood a sad clown. He held up two wet socks. Nobody laughed.
F:run.happy+trumpet L:stand.wow H | F! Stop! We have your noses! | L: And I have your socks! Or are they cheese?
L:stand.shock H F !evening | L: The show starts in one minute! There is no time to change! | H: Then we play with everything that we have!
~stage H:dance.silly F:dance.silly+trumpet L:throw.laugh+sock | They juggled with socks. They blew bubbles with cheese. {F} fell into the trumpet.
~stage cow:cheer.laugh pig:cheer.laugh M:cheer.laugh *confetti | The people laughed so loudly that the tent moved two metres to the left.
L:wave.happy+trumpet H:walk F:walk | L: Swap again next year? | F: {gag} | Only ninety-eight noses were in the suitcase. {F} still wears the other one on Sundays.
= monsterschool ; First Day at Monster School ; dark spooky school castle
monster:up.angry ghost:float.happy skeleton:stand.happy H:stand.shock@ll | They opened the wrong door. | monster! YOU ARE LATE! Sit down! Books out! Teeth out!
H:sit.scared F:sit.scared monster:stand.angry@r | monster: Lesson one: ROARING. {F}, you first! | F: Me? Um ... meep?
monster:stand.shock@r F:sit.shy ghost:float.shock@ll | It was very quiet. The ghost dropped its pencil. | monster: That was ... so high. So thin. I have goose bumps!
monster:show.proud@r H:sit F:sit | monster: Lesson two: HIDING UNDER BEDS. Homework: do not eat the slippers.
skeleton:up.sad@l monster:hips@r H F | skeleton: My homework ate my dog. | monster: That is the third time, Klaus.
H:stand.strong monster:stand.hmm@r F:hide | monster: Lesson three: BEING SCARY. {H}, what are YOU most afraid of?
H:stand.smug monster:stand.shock@r ghost:hide.shock | H: Monday morning. Early. In the rain. And you cannot find your second shoe. | *AAAAH!* screamed the whole class.
monster:beg.happy@r H:stand F:stand | monster: Best marks! Both of you! Will you come again tomorrow? We have math. That is the really scary day.
H:walk F:walk.proud+book monster:wave@far | F: I got an A in roaring. | H: You said meep. | F: It was a very good meep.
= tugofwar ; Somebody Pulls Back ; out dark cave
rope@c H:look F:look | A rope came out of a bush. | F: Do not pull it. | H: I will only pull it a little.
H:pull.strong F:stand.hmm rope@r | {H} pulled. Something pulled back.
H:pull.strong F:pull.strong rope@r | F! PULL! | They pulled with four hands. The rope went back and forth, back and forth. | *HNNNNG!*
L:pull.strong H:pull.strong F:pull.strong | L: Can I help? | Now there were three. On the other side, it got stronger, too.
cow:pull.strong L:pull.strong H:pull.strong F:pull.strong | A cow came. A cow came on the other side, too. You could hear the moo.
F:run.strong H:pull.strong L:pull.strong | F: I will go and see who is there! You hold on! | {F} ran around the bush.
F:stand.shock@l H:pull.strong@r | F: {H}? You are here as well? | There stood {H}. And {L}. And the cow. They pulled at both ends of the same rope.
H:stand.blank L:stand.blank F:laugh.laugh | H: You mean ... we pulled against ourselves? | F: And you were very good! You lost and you won!
H:fall.laugh L:fall.laugh F:fall.laugh *dust@F | They all let go at the same time. That was funny, too. | *THUMP!*
= seed ; Do Not Water This Seed ; out green home
L:show.happy+egg H F | L: Take this seed. But hear me: never, never, NEVER give it more than one drop of water.
F:hold+bucket H:stand.shock | F: What did he say? | H! ONE DROP! | F: Oh. I heard "one pot." | *SPLASH!*
H:stand.shock F:stand.shock *crack@F | The earth moved. A little green tip came out. It looked left. It looked right. It grew.
H:run.shock F:run.shock sunflower@b*2.4 | *RUMMMMBLE!* | It was as high as a dog. As a house. As a church.
H:climb.shock F:climb.shock leaf@l*2 leaf@r*2 | It took them along. | F: This is the fastest elevator of my life!
~clouds H:stand.wow F:stand.wow leaf@b*2 | At the top were clouds and one very big cucumber. | H: All that ... for a cucumber.
~clouds F:eat.yum H:eat.yum leaf@b*2 | They were hungry, so they ate a tunnel into it. At the other end was light.
H:slip.laugh F:slip.laugh leaf@b*2 | The skin was a wonderful slide. | *WHOOOSH!* | F: Again! | H: There is no more cucumber.
L:stand.hmm H:sit.dizzy F:sit.happy | L: And? One drop? | F: Exactly one. | L: Then why is there a cucumber on my house?
= appletree ; The Tree That Threw Back ; out green
tree@b F:up.yum H:stand | F: Apples! | {F} shook the tree. | *RUSTLE!*
tree@b F:slip.shock H:stand.shock *stars@F | An apple hit {F} on the head. Then a second one. It did not fall down. It flew sideways. | F! HEY! It is aiming at me!
tree@b F:throw.angry+apple H:stop.shock | F: You want a fight? You can have a fight! | {F} threw an apple at the tree.
tree@b F:hide.shock H:hide.shock apple@l apple@r | *BONK BONK BONK BONK!* | The tree had more apples than {F}.
H:stand.strong tree@b F:hide^pan | H: STOP! Why do you do that? | -: Everybody shakes me! It is always "apples, apples"! Nobody ever brings ME anything!
F:stand.shy tree@b H:think | It was true. {F} looked at {F:his} shoes. | H: What does a tree like?
H:sit.happy tree@b F:sing | They watered it. They sang for it. {F} scratched its bark where a bird had sat for eleven years.
tree@b F:hold.yum+apple H:hold.happy+apple | -: To the left. Oh yes. There. | Then two apples fell down. Softly. Right into their hands.
H:walk+apple F:walk+apple tree@far | F: That is the friendliest tree in the world. | Far behind them somebody shook the tree. | *BONK BONK BONK!* | -! OUCH!
= invisiblemenu ; The Finest Restaurant in the World ; food town
L:bow.cool^chef H:sit F:sit table@b | L: Welcome to the finest restaurant in the world. Here is the menu. | H: It is empty. | L: It is VERY fine.
F:sit.hmm L:stand.proud^chef H | F: Then I will take ... the first one. | L: An excellent choice. The air from the mountains.
L:show.proud^chef H:sit.hmm F:sit.shock | L: Voilà! | On the plate was nothing. A lot of nothing, with a leaf next to it.
F:eat.hmm H:look L:stand.happy^chef | F: Mmm. Is there ... salt in it? | L: Aha! Here is somebody who knows what is good!
H:hips.angry L:stand.shy^chef F:eat | H: There is nothing on this plate! | The room went quiet. At all the tables people stopped chewing.
M:stand.shock pig:stand.wow H:stand.strong | pig: {H:He} is right. I have eaten nothing here for three weeks! | M: I had two portions of it!
L:cry^chef H F | L: I admit it! I cannot cook! I never could! I only have this beautiful hat!
F:show.happy+egg L:stand.wow^chef H *idea@F | F: I will show you. This is an egg. This is a pan. Now you do not run away.
L:show.love^chef+friedegg H:cheer F:cheer *hearts@L | It was a bit black and a bit round. It was the best egg in the world. | L: I made SOMETHING!
= oldstone ; Good Morning, Stone ; out dark
rock@c H:sit.happy@l F:sit@r | {H} and {F} sat down next to a big stone and ate a sandwich. | -: Is that cheese?
rock@c H:jump.shock@l F:jump.shock@r *exclaim@F | F! The stone spoke! | -: Sorry. I was asleep. What year is it?
rock@c H:stand.hmm@l F:stand.wow@r | They told the stone. | -: Oh. Then I have slept for one thousand years. Again. Did I miss something?
rock@c H:show@l F:up@r | H: Well ... there are cars. And pizza. And telephones. | -: Slowly, slowly. What is a pizza?
rock@c F:show.love@r H:stand.happy@l | F: It is round. It is warm. It has cheese that makes long strings when you pull. | The stone was quiet for a long time.
rock@c H:stand@l F:stand.wow@r | -: I am old. I saw the first fish walk on land. He looked very silly. But I have never seen a pizza.
rock@c F:run.happy+pizza@r H:cheer@l !evening | So {F} ran to the next village and came back with one. They put it on the stone. It was still warm.
rock@c*1.1 H:sit.happy@l F:sit.happy@r !evening | -: Aaaah. Now I understand people. | The cheese melted slowly into the cracks.
rock@c H:wave@l F:wave@r !night | -: Good night. Wake me up when there is something better. | F: That can take some time.
= whisper ; Pass It On! ; town out
L:sneak.scared H:listen | L? Psst! Tell everybody: a strong wind comes tonight! Close all the windows!
H:sneak F:listen | H? Psst! A strong wind comes tonight! Close all the windows! Pass it on!
F:sneak M:listen | F? Psst! A long swing comes tonight! Close all the willows! Pass it on!
M:sneak.shock pig:listen.shock | M? Psst! A king with a ring comes tonight! He loves the willows! Pass it on!
pig:sneak.shock cow:listen.shock | pig? Psst! Tonight the king will sing! Bring pillows! Pass it on!
cow:carry+pillow pig:carry+pillow M:sit.happy !night | At eight o'clock everybody sat in the square. With pillows. They looked at the stage.
~stage H:stand.shock F:stand.shock L:stand.shock | L: Where is the king? | H: What king? | F: They have all brought pillows. We must do something!
~stage F:sing.scared^crown H:sing L:sing *wind | So {F} put on a crown and sang. Then came the wind, exactly at the high note. | *WHOOOOSH!*
cow:cheer.laugh pig:cheer.laugh M:cheer.laugh *confetti *wind | It was the best concert of all time. The curtain flew away. The roof flew, too. All of them had a pillow for the landing.
= seven ; The Lost Number ; town school
L:stand.sick H F | L: Something terrible has happened! We have lost the number between six and eight!
H:think F:up.smug | F: That is easy! That is ... that is ... six and a lot? | H? I know it. It is on the tip of my tongue.
cow:cry pig:stand.sad L | cow: My calf turns six and a lot today! What shall I write on the cake? | pig: And the bus number six and a lot does not come!
H:look+magnifier F:look+magnifier | They looked for it everywhere. They found an old 3. They found half an 8. It was a 0 now.
F:point.wow H:look | F: There! On the roof! Something thin with a long nose!
crow:stand.smug@up H:up F:up L:stand.wow | On the roof sat a crow and scratched its back with a 7. | crow: What? It has the perfect shape!
H:beg crow:stand.hmm@r F:show.happy+fork | F: I will swap it for a fork! It scratches four times as fast! | crow: Four ... times ... Give it to me!
L:hold.love H:cheer F:cheer *sparkle@L | L: SEVEN! It is seven! How could we forget it! | At once the bus came. It was six and a lot minutes late.
cow:cheer bigcake@c pig:dance.laugh F:eat.yum | Now the cake had the right number. {F} ate exactly seven pieces. | F: For practice.
= mime ; The Wall That Was Not There ; town show
L:push.shock H:stand F:stand | {L} pushed against the air. {L:His} hands stopped in front of nothing.
F:look L:push H:look | F: What is he doing? | H: There must be a wall. An invisible one!
F:push.shock H:push.shock L:stand.happy | {F} felt it, too. | F: It is cold! And smooth! | H: It goes all the way up!
L:climb.strong H:stand.wow F:stand.wow | {L} climbed up the wall that was not there. Then {L:he} fell down from it. | *PUFF!*
F:pull.strong H:pull.strong L:pull.strong | Then {L} threw them a rope. There was no rope. They pulled on it until their hands hurt.
cow:walk.bored H:stand.shock F:stand.shock | A cow walked right through the wall. | cow: Moo. | F! How did she DO that?
L:bow.happy H:stand.blank F:stand.blank | {L} made a deep bow and wrote on a sign: I AM A MIME. THERE IS NO WALL.
F:laugh.laugh H:laugh.laugh L:stand.happy | H: We have pulled a rope that is not there! | F: And I have a real blister!
H:wave F:walk.shock *stars@F L:hide.shy | They waved goodbye. Then {F} ran into something. | *DONK!* | F! OUCH! | {L} shrugged. That one was real.
= mummy ; The Mummy Comes Undone ; dry dark spooky museum
mummy:walk.sad@r H:stand.shock F:hide | mummy: Ooooh ... ooooh ... | F! IT WANTS TO EAT US!
H:stand.strong mummy:stand.sad@r F:hide | mummy: Ooooh ... I am so cold! Somebody is standing on my bandage!
F:look.shy mummy:stand.hmm H | {F} looked down. | F: Oh. That is me.
F:run.shock+toiletpaper mummy:dance.dizzy@r H:stand.shock | {F} wanted to give it back, and pulled. The mummy turned. And turned. And turned. | *RRRRRR!*
mummy:hide.shock@r H:look.shy F:stand.shock+toiletpaper | F: Now I have all of it. | mummy! TURN AROUND! I am three thousand years old, and I have nothing on!
H:hold+toiletpaper mummy:hide.shy@r F:hide | H: Do not worry, we will wrap you up again! We only need to know where the top is.
H:run.strong+toiletpaper mummy:stand.dizzy@c F:run.strong@r | They ran around it, forty times to the left. {F} ran forty times to the right.
mummy:hips.wow@r H:stand.happy F:stand.happy *sparkle@mummy | F: I made a bow at the back! | mummy: A bow? ... Three thousand years without a bow! How did I live?
H:walk F:walk mummy:dance.laugh@far | The other mummies are a bit jealous now. | mummy! LOOK AT MY BOW!
= quicksand ; Do Not Move! ; dry wood
F:stand.hmm H:walk *mud@F | F: {H}? Am I getting smaller? | H! STOP! That is quicksand!
F:scared.scared*0.8 H:beg | H: Do not move! If you move, you sink! | F: What if my nose itches?
F:sit.sick*0.8 H:run | F: My nose itches. | H! NO!
H:stand.shock F:sit.shock*0.8 *mud@F | {F} scratched. Then {F:he} was in it up to the tummy.
H:slip.shock F:sit.hmm*0.8 *mud@H | {H} wanted to pull {F:him} out. One second later there were two of them. | F: Welcome.
L:stand.hmm@r H:sit.sick*0.8 F:sit.sick*0.8 | L: What are you doing in my porridge? | H: In your ... what?
L:hips.angry@r+spoon H:stand.shock F:eat.wow | L: That is my breakfast! I let it cool down here every morning! | {F} licked a finger. It needed honey.
F:eat.yum+spoon H:eat.yum+spoon L:sit.happy | They ate themselves free. It took three hours and eleven bananas.
H:walk.sick F:walk.sick L:wave | F: I am so full that I cannot walk. | H: Then roll. | They rolled to {next}. It was downhill.
`);
    // ---------- Plots: "= id ; title / title ; options", then intro, links (one after each adventure) and the end ----------
    plots(`
= stolen ; Who Took the {T} of {town}? / The Stolen {T} of {town} / {H} and the Missing {T} / The {T} Thief of {town} / Stop, {T} Thief! / {H}, {F} and the Empty Pedestal / Where Is the {T}, {F}? / The Night the {T} Was Gone ; first=The_empty_place last=Got_you!
intro:
H:stand.happy F:stand.happy T@b*1.4 *sparkle@T | Everybody in {town} was proud of one thing: {aT}. It stood in the middle, and it shone.
L:hips.proud T@r*1.4 H F | L: It is the most beautiful {T} in the world. I dust it every morning. With a feather. From a swan.
~ H:lie.sleep F:lie.sleep !night | Then came the night. It was a dark night. Somebody walked on tiptoe. | *tap ... tap ... tap*
L:cry H:stand.shock F:stand.shock | L! IT IS GONE! Our {T} is gone! | {wow}
H:look+magnifier F:look | On the ground was a footprint. Next to it was a crumb. | H: The thief eats cookies! | F: Then it cannot be a bad person.
L:beg.sad H:hips.strong F:stand.shock | L: Who can bring it back? | H: We can! | F: We can?
H:walk.strong+backpack F:walk+suitcase !morning | So {H} the {h} and {F} the {f} set off. The footprints went straight to {next}. | F: {gag}
links:
H:look+magnifier F:point | The next footprint! And another crumb, this time with chocolate. | H: On to {next}!
L:point H:listen F | L: Somebody ran past here in the night. Somebody with a big bag! The bag sparkled! | H: Which way? | L: To {next}!
H:hold+feather F:look | They found a red thread on a bush. | F: The thief has a hole in the sweater now. | H: And we have a trail.
F:show+photo H:look | F: Look, a ticket! For one person and one {T}! | H: To {next}! Quick!
H:sit F:sit fire@c !night | That night they sat by the fire. | H: Why does somebody steal something and drop so many crumbs? | F: Maybe the thief wants to be found.
L:show.happy H F | L: The one with the bag? Very polite. Asked me for a good place to hide in {next}. | H: That is the worst thief in the world!
H:look.wow F:look.wow | On a wall somebody had written with a finger: I AM SORRY. | H: Hm. Curious. More and more curious.
H:run F:run *speed@F | There! Far away somebody ran with a big bag. | H! STOP! | *Tap tap tap tap ...* | F: To {next}, of course.
H:tiptoe F:tiptoe | Now the footprints were very fresh. One was still warm. | H: Quiet now. This is the end of the trail.
end:
H:sneak F:sneak !evening | The footprints went ... home. Back to {town}. To a small house at the end of the street. | F: The thief lives HERE?
H:push.strong F:hide door@r !evening | H! Open the door! We know that you are in there! | -: ... It is open. It is always open. Nobody ever comes.
V:stand.sad T@r*1.4 H:stand.shock@l F:stand.shock@ll | There sat {V} the {v}. Next to {V:him} stood the {T}. It shone brighter than ever before.
V:cry H:stand.hmm F:stand.sad T@r | V: I did not want to keep it. I only wanted to polish it for the big party. As a surprise. But then I got scared.
H:sit V:sit.shy F:sit | H: Why did you not say anything? | V: Because nobody ever asks me anything. | {F} looked at {F:his} feet. That was true.
H:up.happy V:stand.wow F:cheer *idea@H | H: Then we are asking you now. Will you help us carry it back? All three of us together?
L:stand.wow V:stand.shy T@c*1.5 H:cheer F:cheer *sparkle@T | L: It has never been so clean! You can see your own face in it! Who did this? | H: {V} did!
V:cheer.laugh H:cheer.laugh F:eat.yum+cake L:cheer *confetti | That was a party! {V} got a medal, a new sweater, and the biggest piece of cake. | F: Any more crumbs? For the way home?
V:stand.proud+feather H:wave F:wave T@b*1.4 | Since then {V} has the most important job in {town}. And if one day a {T} is gone, everybody knows: it is only taking a bath.
= lostlittle ; Little {V} Is Gone / Looking for Little {V} in {town} / Where Is {V}, {H}? / The Longest Search in {town} / Come Home, {V}! / {V}, Where Are You? / {H} Looks Under Every Stone / {F} Calls and Calls for {V} ; first=Where_is_the_little_one? last=Found!
intro:
V:stand.happy*0.6 H F | In {town} lived a very little {v}. Everybody called it {V}. Little {V} loved three things: running, hiding, and running.
H:sit.happy F:read+book V:run.laugh*0.6@r | H: Today we look after {V}. How hard can that be? | F: I will read only this one page.
H:stand.shock F:stand.shock | H: {F}? Where is {V}? | F: Right here. Next to ... behind ... Oh.
H:look F:look bed@b | They looked under the bed. They looked in the pots. They looked in {F}'s left shoe.
L:point H:stand.shock F:stand.shock | L: The little one? It ran past here! It said: "To {next}!" and then: "Wheee!"
H:run.shock F:run.shock *dust@F | H! After it! Before the parents come home! | F: When do they come home? | H! FOR DINNER! | F: {gag}
links:
L:laugh.laugh H F | L: Little {V}? It was here. It ate my sandwich, tied my shoes together, and ran on to {next}. A lovely child.
H:hold+sock F:look | They found a tiny sock. | F: Now it has only one sock. | H: It never had more than one sock.
H:listen F:listen | From far away came a laugh: | -! HEE HEE HEE! | H! That was {V}! From {next}!
F:show.shock+letter H:look.hmm | A note hung on a tree: "Dear {H}, dear {F}, you are slow. {V}." | F: It can write? | H: It can write "slow."
L:sit.dizzy H F | L: Such a sweet little one. We played catch. I am ninety. I think that I am in the bushes now. It went to {next}.
H:sit.sad F:sit.sad !night | H: What if we never find it? | F: We will. I left a trail of cookies. | H: And who ate the trail? | F: ... Next question.
H:look.wow F:point.wow | On a cloud, on a roof, on the back of a bird: everywhere they thought that they saw little {V}. It was only a hat.
L:show+photo H:look F:look.shock | L: This one? It won first prize in our running race. Against a horse. | H: Where is it now? | L: In {next}. With the horse.
H:sit.sick F:lie.sick | They had looked everywhere. | H: We must go home and tell them. | F: You tell them. I will be the horse.
end:
H:walk.sad F:walk.sad !evening | Slowly they went back to {town}. The sun was low. The soup was cold by now.
M:stand.happy L:stand.happy H:stand.scared F:hide !evening | In front of the house stood the parents. | L: And? Was {V} good? | H: Well ... {V} was ... very ... sporty.
H:cry M:stand.hmm L:stand.hmm F:beg.cry | H: We have lost {V:him}! We looked everywhere! In the water! In the dark! Even in a sandwich!
M:listen.hmm L:listen H:stand.sad F:stand.sad | M: Shhh. Do you hear that? | *zzz ... puhhh ... zzz ... puhhh*
V:sit.sleep*0.6 H:look.shock F:look.shock bed@b | There lay little {V}, in {H}'s own backpack. Between the sandwiches. Fast asleep.
H:stand.blank F:stand.blank V:lie.sleep*0.6 | F: The whole time? | H: On my back. The whole time. | F: I said that the bag was heavy!
V:up.happy*0.6 H:sit.dizzy F:sit.dizzy | Little {V} opened one eye. | V: Again? | H! NO! | V: ... Tomorrow?
H:lie.sleep F:lie.sleep V:run.laugh*0.6 !night | {H} and {F} slept for two days. And little {V}? | -: Right here. Next to ... behind ... Oh.
= race ; The Great Race of {town} / The Craziest {W} Race of the Year / Ready, Set, {H}! / The Race Nobody in {town} Could Win / {H} Against {F} / Faster, {F}! / Last One in {town} Is a Wet Sock / {H} Takes a Shortcut ; v=* first=On_your_marks! last=The_last_metres
intro:
L:up.open+flag H:stand.happy F:stand.happy | L: Welcome to the Great Race! Once around everything, and back to {town}! The winner gets the {T}!
V:hips.smug H:stand F:stand | Next to them stood {V} the {v}. | V: You two? In THIS race? You could not catch a tree. | {wow}
H:hips.strong F:stand.shock V:stand.smug | H: We are faster than we look! | F: We look fast? | H: No. That is my point.
V:sneak.evil H:look F:look | V? I have a map with every shortcut. And oil. And glue. And a very big sign that says WRONG WAY.
L:up.open+flag H:ride.strong F:ride.strong V:ride.smug | L! READY ... SET ... | Everybody held their breath. | L! GO! | *BANG!*
V:run.smug@r H:slip.shock F:slip.shock *dust@V | {V} was away like lightning. {H} and {F} were not. Somebody had tied their shoes together. | F: {gag}
H:run.strong F:run.strong *speed@F | H: The race is long, {F}! The first stop is {next}! Run!
links:
V:sneak.evil+sign H:run@r | A sign said: TO {next} THIS WAY. It was still wet. | H: Wet paint. {V}! We go the other way! | It was the right one.
L:up H:run.strong F:run.sick | L: You are eleventh and twelfth! | F: How many are there in the race? | L: Twelve.
V:slip.shock H:run.laugh F:run.laugh *mud@V | They came around the corner. There lay {V}. {V:He} had slipped on {V:his} own oil. | H: Good morning! | V! GRRR!
H:run F:ride.sleep | F: Wake me up when we have won. | H: You cannot sleep and run! | {F} could. | *ZZZZ!*
L:up.wow H:run.strong F:run.strong | L: Seventh place! Seventh place for the two with the funny run! | On to {next}!
V:stand.shock+umbrella H:run F:run !rain | {V} had a new trick. {V:He} had bought all the umbrellas. Then the sun came out. | V: Umbrellas! Very cheap! Two for the price of one!
H:run.shock F:run.shock | They were in third place now! | F: Do not say it. If you say it, something goes wrong. | H: We are in third place! | *THUMP!*
L:show+pizza F:run.yum H:pull.strong | L: Free pizza for everybody who stops! | H: It is a trick, {F}! | F: It is a trick with CHEESE, {H}!
H:run.strong F:run.strong V:run.shock@r | Only {V} was in front of them. Only {V}, and one last hill. | F: I can see {V:his} ears! | H! RUN!
end:
V:run.smug@r H:run.strong F:run.strong *speed@F !evening | There was {town}! There was the ribbon! {V} was ten steps ahead. Then five. Then three!
V:fall.shock@r H:stop.shock F:run.shock *boom@V | Then {V}'s shoe broke. | *CRACK!* | {V:He} rolled into a ditch and held {V:his} foot. | V! OUCH!
H:stand.shock F:stand.hmm V:sit.cry@r | The ribbon was right there. Nobody was in front of them. | F: {H}? We could win. | V: Go. Go on. I would.
H:walk V:sit.wow F:think | {H} looked at the ribbon. {H} looked at {V}. Then {H:he} turned around.
H:carry.strong F:push.strong V:stand.wow@0,0.5,-0.4 | H: Hold on to us. | V: But I put glue on your chair! | F: We know. I am still wearing the chair.
H:walk.happy V:stand.shy F:walk.happy L:cheer.wow+flag *confetti | So they walked over the line, all three, at exactly the same time. | L! THREE WINNERS! That has never happened!
L:show+T V:cry.love H:stand.happy F:stand.happy | L: But there is only one {T}! | V: Give it to them. | H: Give it to {V:him}. | F: Give it to ME, and everybody is happy.
H:laugh.laugh F:laugh.laugh V:laugh.laugh T@b*1.3 | Now it stands with each of them for four months of the year. | V: Next year I will beat you. Without glue. | F: We will see. Bring pizza.
= snore ; The Giant Who Snored in {town} / The Loudest Nose in {town} / Shhh, {H}! The Giant Sleeps / How {H} Woke a Giant / A Giant in {F}'s Garden / {town} Cannot Sleep / Pssst, {F}! / The Snore Over {town} ; first=The_noise last=Good_morning!
intro:
H:sit.sick F:sit.sick !night | *ZZZZZZ ... PFFFFFF ...* | Nobody in {town} had slept for nine nights. Not even the pillows.
giant:lie.sleep*2@b H:stand.shock F:stand.shock | Behind the houses lay a giant. {wow} He slept. And how he slept! The roofs jumped up and down.
L:up.angry giant:lie.sleep*2@b H | L! WAKE UP! | They shouted. They rang all the bells. They put a cow on his tummy. The cow fell asleep, too.
V:show.smug+book L:stand.wow H F | {V} the wise {v} looked into a thick book. | V: Here it is! A giant wakes up only with the right things: a loud one, a cold one, a smelly one ...
V:read+book H:listen F:listen.yum | V: ... and one thing that he loves. But nobody knows what that is. | F: I love soup. Try soup.
H:hips.strong F:stand.sad V:stand.happy L:cheer | H: We will find the right things! | F: Why is it always us? | L: Because you are standing in the front!
links:
H:show.happy+bell F:listen | H: The loudest bell of {place}! That is number one, the loud thing. | F: I cannot hear you! | H: That is good!
H:carry+waterbucket F:run.sick | Then they got a bucket of ice water. | H: The cold one! Do not spill it! | F: Too late. I am the cold one now.
H:hold.sick+cheese F:stand.sick *smell@H | H: This cheese is three hundred years old. | F: It just said hello to me. | H: The smelly one! On to {next}!
H:listen F:listen | Even here, far away, they heard him: | *zzzz ... pfff ...* | F: He is louder on Tuesdays.
L:laugh.laugh H F | L: My aunt married a giant! They love feathers. Under the nose. | {F} found a feather. | H: Number four!
H:sit F:sit !night fire@c | F: And what if he is angry when he wakes up? | H: Then we run. | F: My favourite plan!
H:hold.happy+trumpet F:hide | H: And a trumpet! For his left ear! | *TOOOT!* | F! WARN ME!
L:show+photo H:look.wow F:look.wow | L: That giant? He was here once. He asked if somebody would sing for him. We all ran away. | H: Oh.
H:think F:think.shy | H? Nobody ever sang for him. | F? That is the thing that he loves. I am sure. I am even right this time.
end:
giant:lie.sleep*2@b H:carry+bell F:carry+cheese L:hide | They came back to {town} with all their things. The giant was still snoring. A family of birds lived in his ear now.
giant:lie.sleep*2@b H:up.strong+bell F:up *boom | First the bell. | *DONG! DONG! DONG!* | *ZZZZ ...*
giant:lie.sleep*2@b H:throw+waterbucket F:hide *splash@giant | Then the ice water, right in the face! | *SPLASH!* | *ZZZZ ... glug ... ZZZZ ...*
giant:lie.sleep*2@b F:show.sick+cheese H:tickle+feather *smell@F | Then the cheese. Then the feather. Three houses away a dog fainted. The giant rolled over. | *RUMBLE!*
H:sit.sad F:stand.shy giant:lie.sleep*2@b L:cry | L: It is no use! We will never sleep again! | {F} looked at {H}. {F:He} took a deep breath.
F:sing giant:lie.wow*2@b H:stand.wow *notes@F | And {F} sang. Not loud. Not very well. But only for him. | F! Good morning, big giant, the sun is all new ...
giant:sit.wow*2@b F:sing H:stand.wow L:hide.wow | The giant opened one eye. Then the other one. They were as blue as two ponds. | giant: Is that ... for me?
giant:sit.love*2@b H:sing F:sing L:sing | Now everybody sang. Even the ones who could not. Even the dog. | giant: I was so tired of being alone.
giant:wave.happy*2@b H:lie.sleep F:lie.sleep !night | Since then the giant has breakfast in {town} each morning. And at night they sing him a song. He still snores. But now it is THEIR snoring.
= map ; Grandma {V}'s Secret Map / The Map in the Cookie Jar of {town} / Follow the Red Line, {H}! / X Marks the Spot in {town} / The Treasure of Grandma {V} / {H}'s Map With a Cookie Stain / Dig Here, {F}! / The {W} Treasure Map ; v=grandma,owl,turtle first=The_cookie_jar last=X! Vis=she
intro:
H:look+honey F:look.yum | {H} only wanted a cookie. The jar was empty. But at the bottom was a paper, folded eight times.
H:read.wow+map F:look.wow *sparkle@H | A map! With a red line, and at the end a big red X! | F: Why is there a map in the cookie jar? | H: Why are there no cookies?
H:show+map V:stand.wink F | H: Grandma {V}! Is this yours? | V: Oh. So you have found it. It took you long enough. I put it there before you were born.
V:sit.happy H:sit.wow F:sit.wow !evening | V: I was young. I was wild. I hid my greatest treasure at the end of the world. Go and get it. My knees are on vacation.
H:cheer F:beg+backpack V:wave | H! A treasure! Gold! Diamonds! | F: Sandwiches? | V: Something much better!
H:walk.happy+map F:walk+backpack | The red line went over hills and through a coffee stain, straight to {next}. | F: {gag}
links:
H:read+map F:look | On the map were tiny letters: "Well done, my dears! Now left. No, the other left." | H: How did she know?
L:laugh.laugh H F | L: Your grandma is {V}? THE {V}? She won against me at arm wrestling! Three times! Go on to {next}, and say hello!
H:look.wow F:look.wow rock@c | On a stone was scratched: {V} WAS HERE. And under it: IT WAS COLD. | F: That is so her.
H:read+map F:sit.sad | The map said: "Eat something. You look thin." | F: I love your grandma.
L:show.shy+feather H F | L: She gave me this when I was small. "For the days when you feel little," she said. I still have it. | {H} looked at the map for a long time.
H:sit F:sit fire@c !night | H: She has seen all of this. Alone. | F: Not alone. Everybody here knows her name.
H:read.hmm+map F:look | A corner of the map was torn off. It said: "Ask somebody nice." | F: And if nobody nice is there? | H: Then be one.
H:run.happy+map F:run | H: Only one finger's width to go! | F: Whose finger? | H: Mine! | F: Good. Mine is shorter.
H:show.wow+map F:stand.wow | They stood at the end of the red line. There was the last sign: "Now turn around, and look." | F: That is the way home!
end:
H:run F:run !evening | The X was not at the end of the world. The X was in {town}. In grandma's garden! Behind the old tree! | F: We could have started here!
H:dig+shovel F:dig+shovel tree@b !evening | They dug. They dug until only {F}'s ears could be seen. | *CLONK!*
chest@c H:look.wow F:look.wow !evening | A box! Old and heavy, with a lock like a smiling mouth.
H:pull.strong F:pull.strong chest@c | They opened it. | F: And? Is it gold? Is it diamonds? | H: ... No.
H:hold.hmm+photo F:hold.hmm+jam openchest@c | In it lay a jar of buttons, a dried flower, one little shoe, and a hundred small photos.
V:stand.happy H:look.wow+photo F:look.wow | V: That is the day when I crossed {place}. That is the day when I met your grandpa. That is your first shoe, {H}.
V:hug H:hug.love F:stand.love *hearts@V | V: Gold is only heavy. But this! This is my whole life. And you have just walked through it.
V:show.wink+cookie F:eat.yum+cookie H:stand.happy | V: And now look at the back of the map. | It said: GRANDMA'S SECRET COOKIE RECIPE. | F! THE GREATEST TREASURE IN THE WORLD!
H:show+photo F:stand.happy V:stand.happy openchest@c | They made one more photo: three people, one box, eleven cookies. It lies on top now. Then they hid the map again. For later.
`);
    plots(`
= bottle ; A Letter in a Bottle for {H} / Help! Yours, {V} / The Bottle From Far Behind {town} / A Message for {F} / S.O.S. From {V} / {V} Is Somewhere / The Green Bottle and {H} / The Wet Letter of {V} ; first=The_bottle last=The_one_who_wrote
intro:
bottle@c H:look.hmm F:look.hmm | A bottle lay in front of the door in {town}. It was green, and there was a paper in it.
H:pull.strong+bottle F:pull.strong | The cork was stubborn. They pulled with two hands, with four hands, with teeth. | *POP!*
H:read.wow+letter F:listen.wow | H: "HELP! Please come quickly! It is terrible here! Yours, {V}." | F: And where is "here"?
F:look+magnifier H:show+letter | On the back was a tiny drawing: a house, a tree, and an arrow that said: BEHIND {next}. A LOT BEHIND.
F:sit.sad H:hips.strong | F: Maybe it is an old letter. | H: Maybe. But maybe {V} is looking out of the window right now.
H:walk.strong+letter F:carry+suitcase | They packed a rope, a bandage and a big sandwich for the emergency. | F: I am the emergency. | {wow}
links:
bottle@c H:run F:point.wow | Another bottle! | H: "Are you on your way? It is getting worse! {V}." | F: To {next}! Fast!
L:shrug H F | L: {V}? Yes, letters come from there every day. We thought that it was a joke. | H: Nobody ever went to look?
H:read+letter F:look.shock | H: "Day 104. The roof drips. My only friend is a spoon." | F! A SPOON? Now I am scared for real.
F:carry+bandage H:walk | F: What do you think has happened? A fire? A dragon? | H: Something bigger. You can hear it between the lines.
L:show+bottle H F | L: This one came this morning. | H: "I think that nobody will come. That is all right. Good night." | F: Oh no. We must run!
H:run.strong F:run.strong !storm | It rained. It was late. But they did not stop. | H: Hold on, {V}! We are coming!
H:sit F:sit !night *notes@F | F: I am writing a letter back: "We are near. Do not go away. {F}." | H: How will it arrive? | F: We will carry it.
L:point H:look.wow F:look.wow | L: Do you see the smoke? Behind {next}? That is the house. Nobody walks there. It is so very far.
H:walk.sick F:walk.sick | Their feet were tired. Their sandwich was a memory. But there was the tree. And there was the arrow.
end:
house@b H:run.shock F:run.shock !evening | There was the house! | H! {V}! WE ARE HERE! Where is the fire? Where is the dragon?
door@c H:push.strong F:push.strong !evening | They pushed the door open. | *BAM!* | F! HANDS UP, DRAGON!
V:stand.shock H:stand.strong F:stand.strong | In a tidy room stood {V} the {v} with a teapot. There was no fire. There was no dragon. There were three cups on the table.
V:cry.love H:stand.hmm F:stand.hmm | V: You ... you came? Somebody really came? | H: But the letter said that it is terrible here!
V:sit.shy H:sit F:sit table@b | V: It is. It is so quiet. The clock ticks. I put out a cup for visitors every day. Every evening I wash it, and nobody has used it.
F:sit.sad V:sit.sad H:hug | F: That is the most terrible thing that I have ever heard. | H: Even worse than a dragon.
F:show.shy+letter V:read.love+letter | F: Here. Mail for you. Sorry, it is a bit wet. | V: "We are near. Do not go away." | The teapot shook a little.
V:laugh.laugh H:laugh.laugh F:laugh.laugh L:stand.happy^party | That night all three cups were used. And the next day they went and got the others: everybody who had thought that it was a joke.
V:wave.happy+bottle H:wave F:wave | Bottles still come to {town}. But now they say: "Help! Too much cake! Please come quickly! {V}."
= nosun ; No Sun Over {town} / Wake Up, Sun! Says {H} / No Morning Today in {town} / {H} Looks for the Morning / The Longest Night in {town} / {F} Wakes the Sun / The Sun Has Overslept, {F}! / Dark, Darker, {town} ; first=A_very_long_night last=Good_morning,_sun!
intro:
H:stand.hmm F:sit.sleep !night | The clock said eight. The clock said nine. The clock said noon. But it was still dark in {town}.
rooster:stand.shock H F !night | rooster: I have crowed eleven times! I have crowed in three languages! The sun does not come!
L:cry H:stand.shock F:stand.shock !night | L! THE SUN IS BROKEN! | {wow}
V:stand.happy+telescope H F !night | {V} the {v} looked through a long telescope. | V: She is not broken. She is there, behind {next}. She has a blanket over her head!
V:show+clock H:hold+clock F !night | V: Somebody must wake her up. Take this alarm clock. It is the loudest one in the world. But hurry! The flowers are already yawning.
H:walk+lantern F:walk.scared+clock !night | So they went out into the longest night of all time. | F: {gag}
links:
L:beg.sick H F !night | L: Is it still Monday? | H: We think so. | L: It is the longest Monday of my life! Quick, to {next}!
owl:cheer.laugh H F !night | owl: I love it! Best party ever! Can it stay like this? | F: No! My plants are crying! | On to {next}.
H:look+clock F:stand.sleep !night | The alarm clock ticked in the bag. | F: What if it rings too early? | *RRRING!* | H! It just did! In my EAR!
sunflower@r*1.4 H:stand.sad F:stand.sad !night | The sunflowers looked at the ground. | H: Hold on. We will bring her back.
H:sit F:lie.sleep !night | F: Maybe she is sick. | H: Maybe she is tired. She has never had a day off. Not one. Not ever.
L:show.happy H:look F:look !night | L: When I was small, she came through my window every morning and tickled my nose. I never said thank you.
F:hold+letter H !night | From then on {F} wrote down what everybody said. "Thank you for the warm stone." "Thank you for the raisins." The list got long.
H:point F:look.wow !night | On the edge of the sky was a thin, golden line. | F: That is her foot! It sticks out of the blanket!
H:climb.strong F:climb.strong !night | It got warmer with each step. | H: We are nearly there. Quiet now. No, wait. Loud now!
end:
~clouds sun@r*2 H:stand.wow@l F:stand.wow@ll !morning | There she lay: round, warm, and very big. The blanket was a cloud. | *zzzz ... hisss ... zzzz*
~clouds sun@r*2 H:up.open+clock@l F:hide@ll !morning | {H} held up the clock. | *RRRRRRRRRING!* | The sun took the clock and put it under the pillow.
~clouds sun@r*2 H:beg.please@l F:stand@ll !morning | H: Dear sun, please get up! | -: Why? Nobody sees me. They only say "too hot" or "too bright." And then they put on sunglasses.
~clouds F:read.happy+letter sun@r*2 H:stand.happy@l !morning | F: That is not true! Listen! "Thank you for the warm stone. Thank you for the raisins. Thank you for my nose."
~clouds F:read.love+letter sun@r*2 H:stand.love@l !morning | {F} read for a long time. At the end it said: "Good morning, sun. We miss you. All of us." | It was very quiet.
~clouds sun@c*2.4 H:hide.laugh@l F:hide.laugh@r *rays@sun | Then the sun became redder. And then brighter. And then very, very bright! | -: Well! What are we waiting for?
rooster:cheer.laugh L:cheer V:cheer.happy H:slip.laugh sun@ru | *COCK-A-DOODLE-DOO!* | The morning came like a wave. {H} and {F} slid home on the first sunbeam.
sun@up*1.5 H:wave.happy F:wave.happy L:wave V:wave | Since that day everybody in {town} opens the window in the morning and shouts: | H! GOOD MORNING, SUN! | Sometimes she blushes. Then you see a red sky.
= nolaugh ; The King of {town} Who Could Not Laugh / Make Him Laugh, {H}! / The Saddest King of {town} / Who Can Make {V} Laugh? / A Laugh for King {V} / King {V} and the {T} / {F} Tells the King a Joke / The Grumpy Crown of {town} ; first=Rain_in_the_palace last=The_laugh Vis=he
intro:
~castlehall V:sit.sad^crown H F | King {V} the {v} sat on the throne and looked at the floor. He had not laughed for seven years. Not even a little.
~castlehall L:dance.silly V:sit.bored^crown | The best clowns came. The best jokers came. A pig on roller skates came. | V: Next, please.
~castlehall L:beg V:sit.sad^crown H:listen F:listen | L: Whoever makes the king laugh gets a wish! But whoever makes him sadder must wash all the plates! | {wow}
~castlehall H:up.happy F:shrug V:sit.bored^crown | H: We will find the funniest thing in the world and bring it here! | F: I know a joke about a cheese. | V: I know it, too.
H:walk F:walk+book | They wrote FUNNY THINGS on a book and went to {next}. All the pages were still empty. | F: {gag}
links:
F:read.happy+book H:laugh.laugh | F: Number one. I am writing it down exactly as it was. | H: Write bigger! It was funnier than that!
F:show.proud+book H | F: Number two! If he does not laugh about that, his laugh is broken. | H: Maybe that is it, {F}. Maybe it is broken.
L:laugh.laugh H F:stand.wow | L: The king? He laughed a lot when he was small! We played here in the mud. Then he got the crown, and nobody played with him anymore.
F:sit+book H:sit !night fire@c | F: Number four. Do you think that kings may laugh with their mouth open? | H: I think that nobody told them.
H:slip.shock F:look+book *stars@H | *WHOOPS!* | F: Number five! Can you do that again? I need to see the foot. | H! NO!
F:read.sad+book H:listen | F: I read it again. It is not so funny on paper. | H: You had to be there. | {F} looked up. | F: ... You had to be THERE.
L:show+crown H F | L: Once he came here secretly, without the crown. He stood behind the fence and watched how we played. Then somebody bowed, and he left.
F:write+book H:walk | F: The book is almost full. | H: Good. And I have an idea. It is big, and it is against all the rules.
H:run.happy F:run.happy+book | H: Now back to the palace! | F: With the book? | H: No, {F}. With a rope ladder.
end:
~castlehall V:sit.sad^crown H:bow F:read+book | F: "Number one: then somebody fell into ... " | The king listened politely. He did not laugh. In the kitchen they were already stacking the plates.
~castlehall H:show.smug V:stand.shock^crown F:stand.shock | H: Your majesty, a book does not work. You have to be there. | {H} opened the window. Outside hung the rope ladder.
~meadow V:stand.shy^cap H:walk F:walk | For the first time in seven years he took off the crown. He put on {F}'s old cap. Nobody bowed. Nobody even looked.
~meadow V:run.wow H:run.laugh F:run.laugh *mud@V | They showed him the mud. | V: But my shoes! | F: That is the point of mud! | *SPLAT!*
~meadow F:slip.shock V:stand.wow H:stand.shock *mud@F *stars@F | Then {F} wanted to show how you slide. {F:He} slid through the mud, through a hedge, and into a goose. | *HOOONK!*
~meadow V:stand.shy*1 F:stand.sad^leaf H duck:run.angry@r | It was very quiet. {F} had a leaf on {F:his} head and a goose on {F:his} leg. The king's mouth moved. Something came up. From very far below.
~meadow V:laugh.laugh H:laugh.laugh F:laugh.laugh *tears@V | V! HA! HA HA! HAAA HA HA HA! | It was a rusty laugh. It squeaked. But it was as big as a house, and it did not stop until evening.
~castlehall V:sit.laugh^cap H:stand.happy F:stand.dizzy L:laugh.laugh | V: And your wish? | F: Once a week you come out and play. | V: That is MY wish! | F: Then I will take a sandwich, please.
~castlehall V:wave.laugh^cap H:wave F:wave | Since then every Wednesday a sign hangs on the throne: THE KING IS IN THE MUD.
= nobody ; A Parcel for Nobody in {town} / To: Nobody, {town} / The Parcel {H} Could Not Deliver / Special Delivery, {F}! / Return to {town} / {H} Rings at Every Door / {F} and the Strange Address / The Heaviest Parcel of {town} ; first=The_strange_address last=Nobody's_house
intro:
L:run.sick^police+parcel H:stand F:stand | L: Can you help me? I am the mail carrier of {town}. I have delivered every letter for thirty years. Every letter! But not this one.
parcel@c L:stand.sad^police@r H:read@l F:look@ll | H: "To: NOBODY. Street: NOWHERE. City: NEVERLAND, BEHIND {next}." | F: Who writes such a thing?
H:hips.strong L:stand.wow^police F:stand.shock | H: Every parcel must arrive. We will do it! | L! Really? Oh, thank you! | F: Why do you always say "we"?
F:carry.sick+parcel H:walk | The parcel was big and light, and when you shook it, it went *flump*. | F: It is a pillow. Or a very small whale. | {wow}
H:walk+map F:carry+parcel | First stop: {next}. | F: {gag}
links:
L:shrug H F:carry+parcel | H: Do you know Nobody? | L: Sure! Nobody knows how to fix my roof. Nobody loves my cooking. A great guy. He lives behind {next}.
F:carry.hmm+parcel H | F: It moved! | H: Parcels do not move. | *flump* | F: This one does.
L:laugh.laugh H F:carry+parcel | L: Nobody is perfect! Nobody can fly without wings! Nobody has seen my aunt dance! | H: He must be amazing.
F:sit+parcel H:sit !night fire@c | F: Is it a bit sad to be called Nobody? | H: Why? | F: When the teacher asks: Who wants cake? Nobody answers.
H:read+letter F:look+parcel | On the bottom was something in tiny letters: "Please hurry. It is nearly too late. F.S." | H: Too late for what? To {next}!
L:point H F:carry.sick+parcel | L: Nobody lives there, at the end of the road. | F: At last! | L: I mean, there is nobody there. | F: That is what I said!
F:carry.dizzy+parcel H:pull | F: Can we open it? Only a little? | H: No. It is not for us. | F: And if nobody opens it? | H: Exactly. NOBODY opens it.
H:look.wow F:look.wow sign@c | At the side of the road stood a crooked sign: NOWHERE. 1 STEP. | They made one step.
H:walk.shy F:carry.shy+parcel | The road ended. There was no name on any map here. But there was a light.
end:
house@b H:stand.wow F:carry.wow+parcel !evening | A tiny house. The bell said: NOBODY. | F: He exists! | *RING RING!*
V:stand.shock H:show.happy F:carry.happy+parcel !evening | The door opened, just a bit. | V: There is nobody here. | H: We know! We have a parcel for you!
V:sit.shy H:sit F:sit | V: My real name is {V}. But when I was small, they always asked: "Who is that?" And they said: "Oh, nobody." So I took it as my name.
V:hold.hmm+parcel H F | V: I have never got a parcel. Who would write to nobody? | F: Open it! Open it! I have carried it for a hundred pages!
V:look.wow H:look.wow F:look.wow teddy@c *sparkle@teddy | In it lay an old, soft teddy. *Flump.* And a card: "Dear {V}, you lost him when you moved. I have never forgotten you. Your friend from the sandbox, F.S."
V:hug.love+teddy H:stand.love F:cry.love *hearts@V | V: She remembers me. All these years, she remembered ... | F: I have something in my eye. It is a very big something.
V:walk.happy+teddy H:walk F:walk !morning | {V} took the sign off the bell. Then {V:he} closed the door behind {V:him} and came with them to {town}.
L:cheer.love^police V:stand.happy+teddy H F | L! DELIVERED! | Now {V} works at the post office. If a letter has no name on it, {V} brings it. | V: Somebody always waits for it.
= egg ; The Strange Egg of {town} / What Is in {H}'s Egg? / The Egg With the Green Dots From {town} / Who Lost an Egg, {F}? / Crack! Says {H}'s Egg / {H} Sits on an Egg / The {W} Egg / {F} Has Found Something Round ; first=Not_a_stone last=Crack!
intro:
bigegg@c H:look.wow F:look.wow | {H} wanted to sit down on a stone. The stone was warm. The stone had green dots. The stone was an egg. | {wow}
bigegg@c F:listen.wow H | F: Something is knocking in there! | *tock ... tock* | H: Somebody lives in it!
L:look.shock bigegg@c H F | L: That is no hen's egg. That is no duck's egg. When it hatches, it wants its mother. Or it eats the village. I am not sure.
H:hug.strong+bigegg F:stand.shock | H: We will find its mother! | F: And if the mother is as big as a church? | H: Then she is easy to see.
F:carry.scared+bigegg H:walk V:sneak.evil@far | They wrapped it in a blanket and went to {next}. Behind a bush somebody licked {V:his} lips. It was {V} the {v}. | V? Breakfast ...
links:
H:hold+bigegg F:listen | *tock tock* | F: It knocks two times when it likes something. | H: And three times? | *tock tock tock* | F: It has to go to the toilet.
L:hips.proud H:hold+bigegg F | L: Mine? No. I would know. I have lost my keys, not my children. Try it in {next}!
V:stand.smug^chef H:hold.hmm+bigegg F | V: I am the ... mother. Yes. Give it to me. | F: You have a pan behind your back. | V: That is ... a hat.
F:sit.love+bigegg H:sit !night | F: I sing something for it every evening. Yesterday it hummed. | H: You will miss it. | F: No. Me? Never. ... A little.
V:slip.shock H:run+bigegg F:run | {V} jumped out of a bush, over a root, and into a well. | *SPLASH!* | V! I ONLY WANT TO TALK! WITH SALT!
L:look.wow H:hold+bigegg F | L: I have seen such green dots before! Long ago, and very high up, behind {next}. They had a tail.
bigegg@c H:stand.shock F:stand.shock *crack@bigegg | *CRACK.* | A crack! A very small one! | H: It is coming! We must be faster!
F:run.strong+bigegg H:run.strong | F! Hold on in there! Do not come out yet! Your mother must see it! | *tock tock!*
V:run.strong H:run.shock+bigegg F:run | Now {V} was right behind them. And the crack got bigger. And the way got steeper. And the sun went down.
end:
bigegg@c H:stand.shock F:stand.shock V:stand.evil@r | They could not go on. In front was nothing but air. Behind them stood {V}. | V: The end of the road. Give me the egg!
bigegg@c F:stop.strong H:stop.strong V:stand.shock@r | F: Never! | H: Not in a million years! | *CRACK! CRACK! CRAAACK!*
bigegg@c H:look.wow F:look.wow V:look.wow@r *rays@bigegg | The egg opened. Everybody held their breath. Even {V}. First came a nose. Then a wing. Then a very loud:
dragon:cheer.open*0.55 H:stand.love F:stand.love V:stand.shock@r | dragon! MAMA! | It was a tiny dragon. And it looked straight at {F}. | F: Oh no. Oh yes. Oh dear.
dragon:stand.happy*2.1@b dragon:hug.love*0.55 H:stand.shock V:scared@r *wind | Then the sky went dark. A really big dragon landed. | dragon: Has somebody seen my ... EGG?
dragon:cry.love*2.1@b dragon:jump.laugh*0.55 H F:stand.sad | dragon: My baby! You brought it? The whole way? Without a crack? | H: Well. Nearly without.
V:beg.scared dragon:stand.hmm*2@b F:hips | dragon: And who is that? With the pan? | V: I ... I am ... the cook. I make very good pancakes. For everybody. From now on.
dragon:fly.happy*1.8 H:ride.laugh@dragon F:sit.love | They flew home on her back. Little Dragon slept on {F}'s arm the whole way. | F: Mama. It said mama to me.
dragon:run.laugh*0.7 F:run.laugh H:laugh.laugh L:hide.shock *smoke@dragon | Every summer it visits for a week. It is bigger each time. The roof of {town} is new each time, too.
= record ; The World Record of {town} / Higher Than {town} / {H}'s Tallest Tower of Junk / Number One in {town}! / {town} and the Book of Records / {H} Wants to Be Famous! / One More on Top, {F}! / The Wobbly Tower of {town} ; first=The_letter last=Higher!
intro:
L:read.shock+letter H F | L: Listen, everybody! The Book of Records is coming to {town}! Whoever has a world record gets a page in it! Tomorrow evening!
H:think F:think L:beg | L: What are we the best at? | It was quiet. | F: We have the most holes in the street? | L: Second place.
F:up.happy L:stand.wow H *idea@F | F: Then we build something! The highest tower in the world! Out of ... out of ... everything! | {wow}
V:hips.smug^top H F | {V} the {v} from the next town laughed. | V: OUR tower is made of gold. It has an elevator. You will need a miracle, or a very long ladder.
H:walk.strong F:push+cart | H: Every place has something that nobody needs anymore. We will collect it all! First we go to {next}! | F: {gag}
links:
H:carry+suitcase F:carry+clock | From here they got a suitcase without a handle and a clock without a tick. | F: Beautiful! That is one metre!
L:show.happy+umbrella H F | L: Take my umbrella! It is only good for people without heads. | H: Perfect for the third floor!
F:carry.dizzy+tv H:carry+boot | The cart was full. On top sat a chicken that nobody had invited. | F: She is the elevator.
V:sneak.smug H:look | {V} looked over the wall. | V: Junk! It is all junk! | H: It is only junk until somebody loves it.
L:cry.happy+bell H F | L: This bell belonged to my grandpa. It does not ring anymore. But it would love to be on top once. | H: It will be on top. I promise.
F:sit H:sit fire@c !night | F: How high must it be? | H: Higher than {V}'s. | F: And how high is that? | H: Too high.
H:pull.sick F:push.sick | The cart had lost a wheel. They took the wheel for the tower and carried the cart. | F: The cart is for the tower, too, now.
L:run.happy M:run.happy H:stand.wow F | More and more people came along. Each one brought something: a spoon, a door, half a piano. | L: For the tower!
H:look.sick F:look.sick !evening | The time was nearly over. | H: It has to be enough. Home, quick! Before the book arrives!
end:
tower@b*1.5 H:up F:up L:up M:up | They built. Suitcase on door, door on bath, bath on piano. It wobbled. It squeaked. It was wonderful.
tower@b*2 V:stand.smug^top H:stand.strong F | V: Cute. Mine is one hand higher. | They measured. {V} was right. One hand. One single hand.
F:look.sad H:look.sad L:cry | L: We have nothing left. We have even used the spoons. | {F} looked at the bell in {F:his} hands.
F:climb.scared+bell tower@b*2 H:look.shock | F: There is one more thing. | And {F}, who was afraid of so many things, climbed up. Floor by floor.
F:stand.strong@0,3.4,-1.6+bell H:up.wow L:up.wow tower@b*2 !evening | {F:He} stood on the very top, on one foot, and held up the bell. Now it was one hand higher. Plus one {f}. | *...*
F:up.wow@0,3.4,-1.6+bell H:cheer L:cheer tower@b*2 *sparkle@F | Then the wind came, only a little one, and the old bell rang. For the first time in forty years. | *DONNNNG!*
V:stand.love^top H:stand.happy L:cry.love | Nobody spoke. Even {V} took off {V:his} hat. | V: Your tower is higher. Mine is only made of gold.
M:write+book H:cheer.laugh F:cheer.laugh^bow L:cheer.laugh *confetti | The Book of Records needed a new word for it. Now it says: "THE HIGHEST TOWER OF FRIENDS. {town}." Page one!
F:sit.dizzy H:stand.happy tower@b*1.4 | F: Can I come down now? | H: You ARE down. | F: Then why does everything still wobble?
`);
    plots(`
= show ; The Show Must Go On, {H}! / Tonight in {town}: {H}! / Curtain Up, {F}! / A {W} Stage Full of Trouble / The Worst Show of {town} (Was the Best) / {H} Sings, {F} Runs / Full House in {town} / {F} Has Forgotten the Words ; first=Nobody_is_here last=Curtain_up!
intro:
~stage L:up.happy^top H F | L: Tonight is the big show in {town}! All the seats are sold! Singers! Dancers! A flying cow!
~stage L:read.shock+letter H F | L: Oh no. A letter. "We are all sick. We ate the same soup. Sorry. The singers, the dancers and the cow."
~stage L:cry^top H:stand.shock F:stand.shock | L: I am finished! They will throw tomatoes! And after that chairs! | {wow}
~stage H:up.strong L:stand.wow^top F:stand.shock | H: We will find new stars for you! By this evening! | F: Where? | H: Everywhere!
~stage V:stand.smug@r L:hide.sad^top H F | V: Hahaha! | In row one sat {V} the {v}, who writes for the newspaper. {V} had never liked a show. Not one.
H:run F:run+book | They ran to {next}. {F} wrote STARS at the top of a list. The list was very empty. | F: {gag}
links:
F:write.happy+book H:look | F: Number one! That was better than any singer. I have invited everybody from here! | H: Really everybody?
L:up.happy H F:stand+book | L: I can burp the alphabet. Until K. | F: ... Written down. | On to {next}!
H:run.sick F:run.happy+book | H: We need something with music. | F: Number three can whistle with both ears.
V:sneak.smug+book H:stand F | {V} wrote something, too. | V: "They look for stars and find potatoes." Ha! That will be a good story.
L:beg.shy H F:write+book | L: I cannot do anything. But I can clap very well. | F: You are hired! Row one, next to {V}!
H:sit.sad F:sit.sad+book | F: Seven acts. Not one of them is normal. | H: Good. Normal is sold everywhere.
H:look+clock F:run.shock+book | H: Only three hours! | F: And we still need an ending! Every show needs a big ending! | To {next}!
L:dance.silly H:stand.happy F:cheer+book | L: Is it true that you are looking for people who dance badly? I am the best at that! | F: THE ENDING!
H:run.strong F:run.strong !evening | They ran back to {town}. Behind them ran everybody they had met. It was a long, strange line.
end:
~stage L:stand.scared^top H F !evening | L: Every seat is full. The curtain goes up in one minute. Tell me that you have stars. | H: We have ... something.
~stage M:sing L:hide.shock^top cow:look.hmm@ll | The first act sang. The high note hit a lamp. | *CRASH!* | Nobody clapped. Somebody already had a tomato in one hand.
~stage F:slip.shock H:stand.shock *stars@F *dust@F | {F} wanted to save the show, ran onto the stage, and got caught in the curtain. | *RRRIP! THUMP!*
~stage F:sit.shy^bucket cow:stand.hmm pig:stand.hmm | It was very quiet. {F} sat there with a bucket on {F:his} head. Then in row one something went: | *pfft.*
~stage V:laugh.laugh cow:stand.wow pig:stand.wow | It was {V}. {V:He} held {V:his} mouth shut with both hands. It did not help. | V! HA! HA HA! HAAA!
~stage cow:laugh.laugh pig:laugh.laugh M:dance.laugh H:cheer.laugh *confetti | Now everybody laughed. And everybody came on stage: the burper, the whistler, the bad dancer. It was a glorious mess.
~stage L:bow.love^top H:bow.laugh F:bow.laugh^bucket M:bow *confetti | The people stood on their chairs. They called for more eleven times. The tomatoes were eaten. With salt.
V:read.happy+book H F:stand.proud^bucket | The next day the newspaper said: "THE WORST SHOW OF MY LIFE. I HAVE BOOKED TICKETS FOR THE WHOLE YEAR. {V}." | F: The bucket is art.
= cake ; The Biggest Birthday Cake of {town} / A Cake as Big as {town} / Happy Birthday, {V}! / Eight Things for {V}'s Cake / {H} and the Cake That Nearly Wasn't / {F} Bakes Something / {H} Needs One More Egg / The {W} Cake ; home=kitchen first=An_empty_kitchen last=Happy_birthday!
intro:
~kitchen H:read+book F:look.yum | Tomorrow was {V}'s birthday. A big one! And {H} wanted to bake the biggest cake that {town} had ever seen.
~kitchen H:look.shock F:stand.shy | H: Where is the flour? Where is the sugar? Where are the eggs? | F: I had a small breakfast. | {wow}
~kitchen H:hips.angry F:beg.shy | H: You ate the whole kitchen! | F: Only the inside of it.
~kitchen F:up.strong H:stand.hmm | F: I will make it good again! We will go and get everything! The best things from all over the world!
~kitchen H:write+book F:listen.yum | H: We need flour, eggs, milk, sugar, chocolate, a secret spice, and something for the very top. By tomorrow!
H:run+backpack F:run | They set off to {next}. | H: And you will not eat ANY of it! | F: Not one crumb! {gag}
links:
F:carry.happy+moneybag H | From here they got the flour. A whole bag, white as snow. | H: One! | F: ACHOO! | H: Half.
F:carry.scared+egg H:walk L:wave | L: Take these eggs. They are fresh from this morning. Do not laugh when you carry them! | {F} walked as if on glass. | H: Two!
L:show.happy+milk H F | L: Milk from a cow who listens to music. You can taste the violins. | H: Three!
F:hold.shy+candy H:hips | H: Four, the sugar. {F}? Why is the bag so light? | F: Mmmf? | H: Open your mouth.
H:carry+chocolate F:cry.yum | H: Five, the chocolate. I will carry it. | F: May I smell it? | H: From over there.
V:walk.sad H:hide F:hide | Then came {V}! They jumped behind a bush. | V? Tomorrow is my birthday. Nobody has said a word. They must have forgotten it. | F? Oh no ...
L:show.wink+potion H F | L: The secret spice! One drop is enough. Two drops, and the cake sings. | F: And three? | L: Nobody knows.
H:show.happy+strawberry F:beg.yum | H: Number seven: for the very top. The reddest strawberry of them all. {F}, do not even look at it.
H:run.strong+backpack F:run.strong !evening | H: Now back home! We must bake all night!
end:
~kitchen H:stand.strong+spoon F:carry+bowl !night *dust@F | They mixed. They stirred. The dough was in their hair and on the ceiling. | F: I love to work!
~kitchen H:lie.sleep F:look.hmm+potion !night | {H} fell asleep over the spoon. {F} looked into the bowl. | F? One drop? Or two? Or ... whoops.
~kitchen H:stand.shock F:hide bigcake@c*1.4 !night | *BLUB! PLOP! RRRUMBLE!* | F: That was three drops. | H! IT IS COMING OUT OF THE OVEN! ON ITS OWN!
~street bigcake@c*2 H:run.shock F:run.shock !morning | The cake grew. It grew out of the window. It grew over the street. It pushed the baker's shop a little to the side.
V:stand.sad H:hide F:hide !morning | {V} sat at home and looked at the clock. No letter. No song. | V: Well. Then I will go for a walk. All alone.
V:stand.wow bigcake@c*2 L:up M:up *confetti | {V} opened the door. | *SURPRISE!* | In front of {V:him} stood a cake as big as a house. All of {town} sat on it.
bigcake@c*2 V:cry.love H:hug F:cheer *hearts@V | V: You did not forget me! | -: La la laaa! Happy birthday to you! | V: Is the cake singing? | F: That was drop number two.
bigcake@c*1.3 V:eat.yum H:eat.yum F:lie.sick L:eat.yum | They ate for nine days. On day ten {F} said a sentence that nobody had ever heard from {F:him}: | F: No, thank you.
= machine ; {town} and the Runaway Weather / Professor {V} and the Missing Screws / The Broken Weather Machine of {town} / Too Much Weather, {H}! / Professor {V} Says Oops / Snow in {F}'s Soup / The Last Screw of Professor {V} / {H} Turns the Wrong Wheel ; v=owl+glasses,raccoon+goggles,mouse+glasses,man+goggles home=lab first=Boom! last=The_last_screw
intro:
~lab V:show.proud H:stand F:stand | Professor {V} the {v} had built a machine for good weather. It had nine hundred buttons and one tap for lemonade.
~lab V:push.happy H F *sparkle@V | V: Now I press this button, and we will have a sunny Sunday! | *Brrr ... puff ... puff ... BANG!*
~lab V:fall.shock H:hide.shock F:hide.shock *boom@V | *KA-BOOOOM!*
~lab V:sit.dizzy H:stand.shock F:stand.shock !storm | It snowed in the kitchen. It hailed in the bath. And all the screws were gone. They had flown out of the window, in all directions.
~lab V:beg.shy H F | V: Without the nine golden screws the weather will stay crazy forever! I cannot go myself. A little cloud is sitting on my shoes. | {wow}
H:run+wrench F:run+umbrella !snowing | {H} took the wrench. {F} took the umbrella, the sunglasses and the snow boots. | F: You never know. First to {next}! | F: {gag}
links:
H:show.happy+screw F:cheer | H! Here it is! The first golden screw! It was in a bird's nest! | F: The bird says that we owe it an egg. Number one!
F:hold+screw H:stand.hmm !snowing | F: Number two was in my soup! | H: You did not eat soup. | F: It was somebody's soup.
L:show+screw H F | L: Is this yours? It fell on my head, and since then I can speak French. | H: Number three! Thank you! | L: De rien.
H:look.shock F:look.shock !storm *lightning | *CRASH!* | It rained upwards now. | F: I have water in my nose, from below! | H: We must be faster!
H:pull.strong+screw F:pull.strong | Number five was stuck in a tree. The tree wanted to keep it. They swapped it for {F}'s second-best hat.
penguin:stand.dizzy H:hold+screw F | penguin: Where am I? One minute ago I was at home! | H: The weather! It mixes up everything! | F: Come along, little one. And there is number six.
F:sit+screw H:sit fire@c !night | F: What if we do not find all of them? | H: Then we have summer in the left half of the bed and winter in the right half. | F: I will take the left half.
L:show.shy+screw H F | L: I made a ring out of it for my wife. | H: Oh. It is the eighth one ... | L: Take it. She says that it is ugly anyway.
H:look.sad F:look.sad !storm | They had eight screws. The ninth one was nowhere. Not in the grass, not in the sky. | H: We have to go back without it.
end:
~lab V:cheer.happy H:show.sad+screw F !storm | V: You have them! One, two, five, eight ... Where is number nine? | H: We are so sorry, Professor.
~lab V:sit.sad H:hug F:stand | V: Then it is over. Snow in June. Hail in the bath. I only wanted to give everybody a nice Sunday.
~lab F:sit.shock H:stand.hmm V:stand *exclaim@F | {F} sat down on a chair. | F! OUCH! | H: What is it? | F: Something bit me! Something small and pointed!
~lab F:show.wow+screw V:cheer.wow H:cheer.wow *sparkle@F | F: It is ... a screw. A golden one. In the back pocket of my pants. | H: Since when? | F: Well ... since the boom?
~lab V:push.strong+wrench H:push.strong F:stand.shy | They turned and they turned. | *CREAK. CRUNCH. CLICK.* | V: Now hold on to something!
~meadow V:stand.wow H:stand.wow F:stand.wow *rays@V | *Ping.* | The clouds went aside like a curtain. It smelled of grass. A butterfly sat down on {F}'s nose.
~meadow V:stand.love H:lie.happy F:lie.happy L:cheer M:dance | V: A sunny Sunday! | H: Today is Tuesday. | V: Today is Sunday. I have a button for that, too.
~meadow penguin:lie.cool@l V:laugh H F:eat+icecream | Only one thing was wrong. The penguin did not want to go home anymore. | penguin: One more lemonade, please. From the tap.
= star ; The Star That Fell on {town} / Who Fell Out of the Sky, {F}? / A Star in {H}'s Garden / Up, Up, Little Star of {town}! / {H} and the Homesick Star / {F} Carries a Star / The Star Who Missed the Sky Over {town} / Plop! Over {town} ; first=Plop! last=Up_again
intro:
H:lie.happy F:lie.happy !night | {H} and {F} lay in the grass and counted stars. | F: Two hundred and nine, two hundred and ten, two hundred and ... oh. | *PLOP!*
star:sit.dizzy*0.7@c H:run.wow@l F:run.wow@r !night *stars@star | In the garden was a hole. In the hole sat a small star and rubbed its bottom. | star: Ow. Who moved the sky?
star:cry*0.7@c H:sit F:sit !night *tears@star | star: I only wanted to look down. I leaned out too far. Now my place is empty! Everybody will see it!
H:look F:look.wow !night | They looked up. And really: between two big stars there was a little black hole. | {wow}
star:beg.sick*0.7@c H:hug.strong F !night | star: I must be back before the full moon. If not, I will become a normal stone! | H: Then we will bring you back up!
H:carry+lantern F:hold star:walk.happy*0.7@r !night | F: How do you get to the sky? | H: Up. Always up. First to {next}! | F: {gag}
links:
star:stand.happy*0.7 H F | star: Up there I know only the backs of things. From here everything has a face! | H: Come, little one. To {next}.
star:eat.yum*0.7+cookie H F | star: What is this? | F: A cookie. | star: We have only light for dinner. Light has no crumbs. I love crumbs!
star:stand.sick*0.6 H:look.shock F:look.shock | The star was not so bright anymore. | H: Are you all right? | star: A bit cold. Only a bit.
L:look.wow star:stand.shy*0.6 H F | L: You are the one that I look at when I cannot sleep! | star: Me? The small one on the left? | L: The small one on the left. Always.
star:sit.sad*0.6 H:sit F:sit !night fire@c | star: Nobody up there talks much. We are all too far apart. | F: How far? | star: If I shout "Good night," they hear it in a hundred years.
F:carry+star H:walk star:lie.sick*0.5@r | The star could not walk anymore. {F} put it into {F:his} hat and carried it. It weighed as much as a bird.
H:look.sad F:look.sad !night | The moon was almost full. | F: Two more days. | H: One and a half. Run!
L:show.happy H:up F !night | L: The highest place? Behind {next}! From there you can touch the night. My uncle did it. He has had a black finger ever since.
star:stand.sick*0.5 H:carry F !night | star: If it does not work ... it was the best trip of my life. | F: Do not talk like that. Eat your cookie.
end:
~mountain H:climb.sick F:climb.sick star:lie.sick*0.5@r !night | They stood at the very top. {H} reached up with one hand. It was still very, very far to the sky.
~mountain fullmoon@ru*1.4 H:stand.sad F:stand.sad star:sit.sick*0.5@c !night | And then the moon came up. Round and full. The star was grey now, with only one tiny spark in the middle.
~mountain F:cry star:sit.sad*0.5@c H !night | star: Do not cry. I will be a good stone. You can put me in your garden. | F: I do not want a stone! I want YOU to shine!
~mountain H:up.open F:up.open star:sit.wow*0.5@c !night | H: Wait. Listen! Everybody we met is looking up tonight! They all want to see you! | And far below, a light went on. And one more.
~mountain H:wave2 F:wave2 star:stand.wow*0.7@c !night !stardust | In every place that they had been to, somebody stood with a lamp and waved. It looked like a second sky.
~mountain star:float.happy*0.9@up H:up.wow F:up.wow !night *sparkle@star *rays@star | The star grew warm. It grew bright. Its feet left the ground. | star! THEY SEE ME! THEY ALL SEE ME!
~mountain star:fly.laugh*0.9@ru H:wave.love F:wave.cry !night | star! GOOD NIGHT! | H! GOOD NIGHT! | F! TAKE THE COOKIES WITH YOU!
~meadow H:lie.happy F:lie.happy star@ru*0.4 !night | If you look up tonight: the small one on the left, which blinks as if it were chewing. That is it.
= ghostschool ; {V}, the Ghost Who Was Afraid / How to Scare Properly, by {H} / Boo? Asks {V} / {V} Learns to Say Boo / The Friendliest Ghost in {town} / {H} Gives Ghost Lessons / Louder, {V}! / The Smallest Boo of {town} ; v=ghost first=A_very_small_boo last=The_big_BOO
intro:
V:float.shy@r H:stand F:stand !night | In {town} lived a ghost called {V}. {V} was white, could float, and was afraid of everything.
V:hide.scared@r H F !night | V: Boo? | H: Bless you. | V: No, that was ... I wanted to scare you. | F: Oh! That was nice.
V:cry@r H:sit F:sit !night | V: The ghost exam is on Friday! Whoever scares nobody must work as a bed sheet for a hundred years! | {wow}
H:up.happy V:stand.wow@r F !night | H: Then we will practise with you! Everywhere there is somebody who knows how to be scary!
F:hips.proud V:float.shy@r H !night | F: I am a very good teacher. I am scared of so many things. | V: Of what? | F: Spoons, for example. | V: Oh no. Me, too!
H:walk F:walk V:float.shy@r !night | They packed a lamp for {V}, because {V} was afraid of the dark. Then they went to {next}. | F: {gag}
links:
V:up.open@r H:stand F:write+book | V: Boo! | F: Better. Lesson one: do not say "sorry" afterwards. | V: Sorry.
V:float.scared@r cow:stand.happy H:up | V: Boo to you, cow. | cow: And a boo to you, dear. | H: Louder, {V}! | V: That WAS loud. My ears hurt.
L:show.smug V:listen.wow@r H F | L: The secret is the pause. You say nothing. You wait. And then ... | V! AAH! | L: You see?
V:float.happy@r H F:write+book | V: I made somebody jump! | H: That was a frog. | V: But it JUMPED!
V:sit.sad@r H:sit F:sit !night fire@c | V: Why must ghosts scare people at all? | F: Good question. I will write it down.
V:hug.shy@r L:stand.wow H | A lost child cried in the dark. {V} forgot that {V:he} was a ghost, took it by the hand, and floated in front with the lamp.
V:up.strong@r H:stand.wow F:stand.shock *wind | V! BOOOO! | *WHOOOSH!* | F: That was ... that was good! | V: Really? My tummy did it.
V:float.scared@r H F | V: Tomorrow is the exam. I still say "excuse me" before every boo. | H: Then say it. Just say it scary.
H:walk F:walk V:float.strong@r !night | They went home to {town}. {V} practised all the way: | V: Boo. BOO. Boo? BOOOO! Good evening. No. BOO!
end:
ghost:hips.angry@r*1.3 V:float.scared@l*0.9 H F !night | The exam! There sat the Great Grey Ghost. It was three thousand years old and had never smiled. | ghost: Next! Scare me.
V:up.shy@l ghost:hips.bored@r*1.3 !night | V: Um ... boo? | ghost: Bed sheet. | V: Wait! One more time! Please!
V:up.open@l ghost:stand.bored@r*1.3 *wind !night | V! BOOOOO! | ghost: Hm. A small wind. My grandchildren are louder. Bed sheet.
V:float.sad@l ghost:stand.bored@r*1.3 H:stand.sad F:stand.sad !night | {V} let {V:his} head hang down. {V:He} floated to the door. Then {V:he} stopped, because {V:he} saw something.
V:look.hmm@l ghost:stand.shock@r*1.3 !night | V: Excuse me. May I say something? You have your sheet on ... the wrong way round. And everybody sees your underwear.
ghost:hide.shock@r*1.3 V:stand.shock@l !night *exclaim@ghost | ghost! AAAAAAAAH! | It was the loudest scream in three thousand years. The windows broke. The moon went behind a cloud.
V:hips.proud@l ghost:stand.shy@r*1.3 H:laugh.laugh F:laugh.laugh !night | F! {V} HAS SCARED THE GREAT GREY GHOST! | ghost: ... Top marks. And now please turn around, all of you.
V:float.happy+lantern H:wave F:wave L:stand.happy !night | Today {V} works at night in {town}: {V:he} brings lost children home, with the lamp. Only sometimes, on Fridays, {V:he} says it very softly: | V: Boo.
= nofire ; {V}, the Dragon Without a Fire / The Cold Dragon of {town} / Where Is My Fire? Asks {V} / {V}, the Dragon With a Cough / Only Smoke, {V}! / {H} Helps a Cold Dragon / A Spark for {V} / Pfff! Says {V} ; v=dragon first=Pfff last=The_spark
intro:
V:stand.sad*1.4@r H:stand F:stand | Above {town} lived {V} the dragon. In winter {V:he} warmed the houses. In summer {V:he} made toast for all.
V:up.strong*1.4@r H:hold+bread F:hold+bread | V: Hold up your bread! Ready? | *PFFFF.* | A small grey cloud came out. It smelled of old socks.
V:stand.shock*1.4@r H F | V: Once more! | *Pfff ... plop.* | V: My fire! My fire is out! | {wow}
L:look+magnifier V:up.open*1.4@r H | {L} looked down {V:his} throat. | L: Not even a spark. Did you drink cold water after hot soup? | V: ... Only a little lake.
V:sit.cry*1.4@r H:hug F | V: What is a dragon without fire? A lizard! A big fat lizard with wings!
H:hips.strong F:stand.shock V:stand.wow*1.4@r | H: Somewhere there is a new fire for you! We will find it! | F: And if we burn our fingers? | H: Then it was the right one! First to {next}! | F: {gag}
links:
V:eat.sick*1.4+chili@r H F | {V} ate forty hot chilis. {V:He} turned red. {V:He} turned green. | V: Hic. | A soap bubble came out.
L:show.happy+torch V:look.hmm*1.4@r H F | L: A fire must be fed! With wood! | {V} ate a chair. | V: It tastes like a chair. Nothing else happens.
V:stand.angry*1.4@r F:dance.silly H | F: You must be angry! Then it comes on its own! Your mother wears ... pink ... wings! | V: She does. They look good on her.
V:sit.sad*1.4@r H:sit F:sit !night | Without the fire it was a cold night. They slept under one wing, all three of them. | F: Warm enough for me.
L:cheer V:stand.shy*1.4@r H F | L: A dragon! Do something with fire! | V: I can do something with smoke. | {V} made a ring, a heart, and a small duck. | L: Oooh!
V:up.strong*1.4@r H:hide F:hide *wind | V! RAAAAAH! | *PFFFT.* | F: That was warm! A bit. At my left ear.
F:run.shock V:stand.hmm*1.4@r H *smoke@V | V: I do not need it. I can live without it. I can be a ... pillow. | H: Do not give up! To {next}!
L:sit.happy V:listen*1.4@r H F | L: My grandma was a dragon doctor. She always said: "The fire does not sit in the throat. It sits a bit lower, to the left." | V: In the tummy? | L: To the left.
H:walk F:walk V:walk.sad*1.4@r !snowing | It got colder. It snowed. {V} walked slower and slower. | V: Let us go home.
end:
V:walk.sad*1.4@r H:run.shock F:run.shock !snowing !night | When they came to {town}, all the windows were dark. | H: The ovens are out! It is as cold as a fridge!
L:sit.sick M:sit.sick V:look.shock*1.4@r !night !snowing | Everybody sat together in one room. The little ones had blue noses. | L: {V}! You are back! Can you ... ? | V: No. I cannot.
V:hug.sad*1.4@c L:sit M:sit H F !night | V: But I can lie around you. Like a wall. Then at least the wind does not come in. | So {V} did that. {V:He} held them all in {V:his} arms.
V:hug.love*1.4@c M:sit.happy H:sit F:sit !night *hearts@V | M: I like you even without fire. | And there, a bit lower, to the left, something went: | *click.*
V:stand.wow*1.4@c H:stand.wow F:stand.wow !night *sparkle@V | V: Oh! It tickles! It is warm! It is coming up! Everybody look away!
V:up.open*1.4@c H:jump.laugh F:jump.laugh fire@r*1.3 !night *smoke@V | *WHOOOOOOSH!* | A golden fire flew up into the sky and wrote a big curl. All the ovens went on at once.
V:laugh.laugh*1.4@r H:cheer+bread F:cheer+bread L:cheer !morning | V! MY FIRE! IT WAS HERE THE WHOLE TIME! | F: To the left. I said that all along. | H: You did not.
V:stand.proud*1.4@r H:eat.yum+bread F:eat.yum+bread L:eat | Now there is toast again. A bit black at the edge. | V: That is how it must be. It is made with love. And with a flamethrower.
= late ; The Longest Way to School in {town} / {H} Is Late Again! / Sorry I Am Late, Says {H} / A Thousand Excuses for {V} / Eight O'Clock in {town} / {F} Runs Faster Than the Bell / The Bell of {town} Is Too Early / {H} and {F} Take the Long Way ; v=owl,woman,man,turtle first=Ring! last=The_teacher
intro:
~bedroom H:lie.sleep F:run.shock | *RRRRRING!* | F! {H}! WAKE UP! It is ten to eight! | H? Five more ... TEN TO EIGHT?
~classroom V:hips.angry+book | At eight o'clock sharp the teacher stood at the door: {V}. And {V} had said: | V: If you are late ONE more time, you will clean the whole school! With a toothbrush!
H:run.shock+backpack F:run.shock+bread | They ran out with one shoe and half a sandwich. | {wow}
H:look.shock F:look.shock | The road to school was closed. A sign stood there: DIGGING. BACK IN THREE YEARS.
F:show.happy+map H:stand.hmm | F: I know a shortcut! It only goes through {next}! | H: Your last shortcut took two days. | F: This one is shorter!
H:run F:run *speed@F | So they ran to {next}. It was seven minutes to eight. | F: {gag}
links:
H:run+clock F:run.dizzy | H: Six minutes to eight! We can still make it! | F: What do we tell the teacher about THAT? | H: The truth! | F: Nobody will believe that!
F:write+book H:run | F: I am writing our excuse. "Dear teacher, we are late because ..." How do you spell what just happened?
H:look.hmm+clock F | H: Funny. It is still six minutes to eight. | F: Then we have time! | H: The clock has stopped, {F}. | F: Oh.
L:laugh.laugh H F | L: To school? But that is over there! You are going the wrong way! | H! {F}! | F: It is a shortcut for people with time.
H:run.sick F:run.sick !storm | Rain on the homework. Mud on the shirt. A leaf in the ear. | H: We look like a salad.
F:beg H:hips.angry | F: You could say that I was sick. And that you carried me. | H: For two days? | F: I am heavy.
L:show.happy H:stand F | L: Will you learn something today? | F: We have already learned eleven things today. And it is not even eight. | H: That is true, {F}.
H:sit.sad F:sit.sad | H: It is over. We are so late that we are almost early for tomorrow.
H:point.wow F:point.wow | There! The roof of the school! The bell! | H! RUN, {F}! LIKE NEVER BEFORE! | F! I HAVE ONLY ONE SHOE!
end:
~street H:run.strong F:run.strong *speed@F | Over the fence! Through the hedge! Past the janitor! | F! STOP THE CLOCK! STOP THE CLOCK!
~classroom H:slip.shock F:slip.shock door@b *dust@F | *BAM!* | They slid into the classroom on their tummies, right up to the desk.
~classroom V:look.hmm H:beg F:beg | {V} looked down at them. | H: We can explain! | F: It is a long story. It has eight chapters.
~classroom H:up.open V:sit.wow F:up.open | They told everything. The bridge. The dark. The big one with the teeth. {H} spoke. {F} did the sounds. | F! GRRRR! SPLASH!
~classroom V:sit.hmm H:stand.shy F:stand.shy | It was very quiet. {V} took off {V:his} glasses and cleaned them for a long time. | V: And that is all true? | H: Every word.
~classroom V:laugh.laugh H:stand.wow F:stand.wow | V: Ha! That is the best excuse in forty years! There is only one thing that I do not understand.
~classroom V:show.happy H:stand.blank F:stand.blank | V: What are you doing here? Today is Sunday.
~classroom V:write+book H:laugh.laugh F:lie.dizzy | V: But you stay. I will write all of it down. As a book. | F: What is it called? | V: It has eight chapters. You are holding it in your hands.
`);
    plots(`
= rumour ; The Terrible Monster of {town} / The Monster Behind {town} / Beware of {V}! / The Biggest Shadow in {town} / Everybody Is Afraid of {V} / Who Is Afraid of {V}? / {H} Goes to See the Monster / Run, {town}, Run! ; v=hedgehog,mouse,hamster,duck,kid,frog first=The_shadow last=The_monster
intro:
L:run.shock H:stand F:stand !evening | L! A MONSTER! Behind the hill! It has a head like a house! | {wow}
M:run.shock L:stand.shock H F !evening | M! I have seen it, too! It has a head like TWO houses! And eight arms! And it eats clocks!
L:lie.shock M:hide.shock H:stand.hmm F:hide.shock !evening | L: How do you know that it eats clocks? | M: Because nobody has ever heard it tick!
H:hips.strong F:beg.scared L | H: Somebody must go and look. | F: Somebody else. Somebody with fewer legs that can run away.
L:show+sword H:stand F:stand.sick^bucket | L: Take the sword! | It was a wooden spoon. {F} put a bucket on {F:his} head and could not see anything anymore.
H:walk.strong+spoon F:walk.scared^pan | So they went out to look for the monster. The first trail went to {next}. | F: {gag}
links:
L:up.shock H F:hide | L: The monster? Ha! It was here! It drank up our lake! | H: But there is the lake. | L: It gave it back.
H:look+magnifier F:point.shock | On the ground was a footprint. It was as big as a bath! | F: That is MY footprint, {H}. You are holding the magnifier.
L:cry M:cry H F:scared | L: It has three heads now! | M: Four! My cousin counted them. My cousin can only count to four.
H:sit F:sit fire@c !night | H: Funny. Everybody knows how it looks. But nobody has seen it. | F: Because it is so fast. | H: Or because it is so small.
L:show.smug H:look.hmm F:look | L: MONSTER HATS! MONSTER SOAP! Keeps away every monster! | H: Does it work? | L: Do you see a monster here?
F:write+book H:walk | F: I am writing it down: four heads, eight arms, fire, wings, wheels, a moustache. | H: That is not a monster. That is a bus station.
H:listen F:listen.scared !night | Something cried in the night, very softly, far away. | F: That is how it calls its victims! | H: That is how somebody cries, {F}.
L:shrug H:stand.hmm F | H: Who told you about the monster? | L: My neighbour. | H: And who told the neighbour? | L: ... I did.
H:walk F:walk.scared !evening | The trail went back to the hill of {town}. There it had begun. The sun was going down.
end:
H:sneak F:sneak.scared^pan !evening | They crept up the hill. And then they saw it. On the big white wall of the mill. | F! AAAAAH!
H:stand.shock F:hide.shock monster:stand.evil*2.4@far !evening | It was as high as the clouds! It had spikes! It had claws! It opened its huge mouth and said: | -: Hello?
H:look.hmm F:hide !evening lantern@r | H: It says hello. | {H} looked around. In the grass stood a lantern. And in front of the lantern stood ...
V:stand.shy*0.7 lantern@r H:stand.wow F:stand.blank^pan !evening | V: Hello. I am {V}. | There stood a very little {v}. The lamp threw its shadow against the mill. The shadow was as big as a church.
V:cry*0.7 H:sit.sad F:sit.sad !evening | V: I have just moved here. I wanted to say hello. But everybody runs away and screams!
F:sit.shy V:stand.hmm*0.7 H !evening | F: We were ... jogging. | H: {F}. | F: We were silly. Would you like a pot? It is a hat, too.
L:hide.shock M:hide.shock V:carry.happy^pan H:walk F:walk !night | Together they went down into {town}. | L! IT IS COMING! | H! THIS is the monster! Say good evening to {V}!
L:stand.shy M:stand.shy V:bow.shy*0.7 !night | It was very quiet. | M: It has only ONE head. | L: I never said anything else! | V: Good evening. I have baked cookies. As big as clocks.
V:up.laugh*0.7 lantern@r H:laugh.laugh F:up.laugh L:laugh.laugh !night | Every Friday now they all stand in front of the mill and make shadows. {F} can do a very good duck. Everybody runs away from it.
= key ; {H}'s Key Without a Lock / What Does {H}'s Key Open? / The Little Silver Key of {town} / The Door That Nobody in {town} Knew / Click! Says {H}'s Key / {F} Tries Every Door / A Hundred Doors in {town} / {V} and the Forgotten Door ; v=grandma,turtle,owl,grandpa first=Something_in_the_soup last=Click!
intro:
F:eat.shock+spoon H:sit table@b | {F} bit on something hard. | *CLACK!* | F! My soup has bones!
F:show.wow+key H:look.wow | It was a key. Small, old, and silver. | H: How does a key get into the soup? | F: It swam?
H:look+key F:push key:stand door@b | They tried it on the front door. Too small. On the basement door. Too thin. On {F}'s ear. | F: {gag}
L:shrug H:show+key F | L: That is not from here. No house in {town} has a lock like that. | {wow}
H:hold.happy+key F:stand.happy | H: Every key has a lock. And behind every lock is something. | F: Something to eat?
H:walk+key F:walk+spoon | They hung it on a string, and went to {next} to look for the right lock.
links:
H:push+key door@b F:look | They found a door that stood all alone in the grass. The key did not fit. | F: Good. Behind it is only the other side of the door.
L:hold.sad+chest H:show+key F | L: My treasure chest! I lost the key forty years ago! | It did not fit. | L: Then I will go on wondering. Wondering is nice, too.
H:look.hmm+key F | F: Maybe it is no key at all. Maybe it is a very complicated spoon. | H: There is a tiny flower on it. Look!
M:beg.shock H:run+key F:run | M: I have locked myself out! | They tried it. Then {F} pushed the door. It had been open all the time. | F: You are welcome.
H:sit+key F:sit !night | The key shone in the moonlight. | H: I think that it wants to go somewhere. | F: It always has the same face.
L:look.wow+key H F | L: That flower! I have seen that flower before. On a dress. In {town}, long ago. Somebody danced in it. | H: Who? | L: I was only looking at the dress.
H:hold+key F:hold.sick+wrench | They had tried ninety-nine locks. | F: My hand can only turn left now. | H: One hundred is a nice number.
V:walk.happy H:stand F:stand | An old {v} with a flower in {V:his} hair walked past and hummed. | H: What a nice tune. | F: What a nice flower. | They thought nothing of it. Yet.
H:run.wow+key F:run | H! {F}! The flower! The tune! The dress! It is all the same flower! Back to {town}! | F: I knew it! What did I know?
end:
H:push.shock V:stand.wow F:run !evening | They knocked at the last house of {town}. The old {v} opened: {V}. {V:He} had a flower in {V:his} hair.
H:show.happy+key V:look.shock F | H: Is this ... yours? | {V} looked at the key. {V:He} had to sit down.
V:sit.love+key H:sit F:sit | V: Sixty years. I was so angry that day. I threw it out of the window, and I never wanted to see that room again.
V:walk.scared H:walk+lantern F:walk door@b !night | Behind a closet was a small door. Nobody had known about it. Spiders lived on the handle. | V: You do it. My hand shakes.
H:push+key door@c V:stand.scared F:hide !night | {H} put in the key. It turned as if it had been oiled yesterday. | *CLICK.*
~stage V:stand.wow H:stand.wow F:stand.wow !night !stardust | It was a ballroom! Small and round, with a mirror, a piano, and a dress with flowers. The moon shone through the roof.
~stage V:cry.love H:stand F:stand piano@b | V: We danced here every night, my husband and I. When he was gone, I locked up the music. And myself a little bit, too.
~stage F:sing V:stand.wow H:up.happy *notes@F | {F} sat down at the piano. Three keys were missing. It sounded like rain on a tin roof. | F: May I ask for this dance? With {H}'s feet? Mine are busy.
~stage V:dance.love H:dance.laugh F:sing L:dance.laugh *notes@F | {V} danced. First carefully. Then like someone who is twenty. In the end the whole street danced.
~stage V:wave.happy H:wave F:wave+key | The door is never locked now. And the key? {F} threw it back into the soup. | F: For the next ones.
= letters ; The Letters That Ran Away From {town} / {V}'s Book Is Empty! / Catch That S, {H}! / Who Stole the Words of {town}? / {H} and the Runaway Alphabet / {F} Chases the Alphabet / {V} Has Lost the Letters / H, E, L, P, {F}! ; v=owl+glasses,turtle+glasses,woman+glasses,mouse+glasses home=library first=An_empty_page last=The_last_letter
intro:
~library V:read.shock+book H F | In the library of {town} the wise {v} {V} opened the biggest book. | V! IT IS EMPTY! All the letters are gone!
~library V:look.shock+magnifier H:look F:look | Only tiny footprints were left on the paper. They went over the edge, down the table, and out of the window.
~library V:cry H:stand.sad F:stand | V: They were bored! Nobody has opened this book for years. So they ran away. All of them! | {wow}
~library F:hold+book H V:stand.sad | F: Is that bad? We have other books. | V: But this is the book of {town}! Without it we will forget who we are!
~library V:show+net H:hips.strong F:hold+net | H: Then we will catch them! | V: Take this net. Be nice to the letters. The big ones bite.
~library H:run+net F:run+jam | They followed the footprints to {next}. {F} took a jam jar with holes in the lid. | F: {gag}
links:
H:throw+net F:cheer *speed@H | There! Something small and curly slid over the ground and hissed. | H! It is an S! Got it! | Into the jar with it!
F:look+jam H:point.wow | In the grass lay a U. {F} had taken it for a horseshoe. | F: It was asleep. It snores: uuuuuuh.
L:run.shock H:run+net F:run+jam | L: Help! Something is growling in my kitchen! RRRRR! | It was an R. It wanted sausage. They swapped.
H:look F:hide.shock | *PLOP. PLOP.* | A P jumped from stone to stone. | F: Come here, little P! | It jumped into the jar by itself. P is polite.
F:hold.dizzy+jam H | Then came another R. The two of them growled at each other. | *RRR! RRR!* | F: They are brothers. You can hear that.
H:pull.strong+net F | Between two trees stood an I, very thin, very straight, and hoped that nobody would see it. The dot gave it away.
F:slip.shock H:throw+net *dust@F | One more S! It was the fastest one of them all. It took them the whole day and one of {F}'s socks.
F:sit+jam H:sit fire@c !night | S, U, R, P, R, I, S. | F: That is not a word! | H: No. One letter is missing. | F: Then we need one more jar.
H:walk F:carry+jam | In the jar it hummed and buzzed. | H: One letter is still out there. One last one. | But they did not find it anywhere.
end:
~library H:stand.sad F:show+jam V:stand | H: We have not got all of them, {V}. One is missing. We looked everywhere. | V: Put them down here. Slowly.
~library book@c*1.8 H:look F:look V:look | The letters climbed out of the jar and onto the page. They stood in a line. S. U. R. P. R. I. S. | And at the end was a small, empty place.
~library F:think H:think | F? Which letter is the quietest one of all? Which one is in "home", in "cake" and in "gone", but you do not hear it? | H? The E!
~library H:look F:point.wow V:stand.smug | {F} looked up. On {V}'s nose, between the glasses, sat a tiny E and giggled. | F! IT WAS HERE THE WHOLE TIME!
~library V:stand.wink book@c*1.8 H:stand.wow F:stand.wow *sparkle@book | The E jumped into its place. Now the word was complete. | H: SURPRISE? | V: Yes. NOW!
~library L:jump.laugh M:jump.laugh V:cheer.laugh H:stand.shock F:stand.shock *confetti | *SURPRISE!* | From behind every shelf jumped somebody. It was a party! For {H} and {F}!
~library V:hug.love H:stand.wow F:eat.yum+cake | V: Nobody reads anymore, I thought. So I said to the letters: go and get me two people who love a good story!
~library book@c*1.8 H:read.love F:read.love V:stand.happy | And when they opened the book, the pages were full. With all the things that had happened to them on the way.
~library L:read+book M:read+book V:cry.love H F:up | Now there is always a line in front of the library. | V: Shhh! | F: Why shhh? | V: The letters are asleep. They have had a long trip.
= fun ; {V}, the Robot Who Did Not Know Fun / What Is Fun? Asks {V} / {V} Learns to Play / Error in {town}: Fun Not Found / Beep! Says {V} / {H} Teaches a Robot to Laugh / {V} and the First Joke / Fun for Beginners, by {H} ; v=robot first=Beep last=Fun_found
intro:
V:stand.blank H:stand F:stand | One morning a robot stood in front of the door in {town}. | V: Beep. I am {V}. I know everything. Only one word is missing.
V:stand.hmm H:listen F:listen | V: The word is FUN. In my book it says: "Fun: see under JOY." And under JOY it says: "See under FUN."
F:laugh.laugh V:stand.hmm H | F: You do not know what fun is? That is ... that is so sad that it is funny! | V: Is that it? | F: No. Yes. A bit.
V:show+battery H:stand.shock F:stand | V: Without fun I will be switched off tomorrow evening. Then I will be turned into a toaster. | {wow}
H:up.strong F:cheer V:stand.hmm | H: Not with us! We will show you fun! There is plenty of it out there! | V: How many litres?
V:walk+book H:walk F:run.laugh | They went to {next}. {V} walked exactly in the middle of the road. | F: {gag}
links:
V:write.hmm+book H:lie.laugh F:lie.laugh | V: Note one. You nearly broke your necks. Then you laughed. Is fun the thing that comes after the fear? | H: Sometimes!
V:stand.blank L:laugh.laugh H F | L: Pull my finger! | {V} pulled. | *PFFFT.* | V: Your finger has a hole. | L: He is good!
V:dance.blank F:cheer H:look.shy | V: I am dancing now. Left. Right. Left. Is this fun? | F: You must not count! | V: Then how do I know where I am?
V:write+book F:eat H | V: Note four. You get wet, dirty and tired, and you say: "Again!" That is against all logic.
V:sit H:sit F:sit !night !stardust | V: Why do we look up? | F: Because it is nice. | V: ... I will turn my clock off for that.
V:show.smug H:stand.wow F:stand | V: I have made a joke. Why did the screw cross the road? | F: Why? | V: It was turned. | H: That was ... nearly one!
V:hold+battery H:look.shock F:look.shock | A red lamp blinked on {V:his} chest. | V: One quarter left. Do not worry. A toaster has a warm heart, too.
L:beg V:carry+ball H F | L: Can you play with us? We are one too few! | V: I will be the goal. | {V} was the best goal in the world. {V:He} did not move one centimetre.
V:walk.sad H:walk.sad F:walk.sad !evening | It was evening. | V: I have filled eleven books. But I still do not know the word. Let us go home.
end:
V:stand.sad H:hug.sad F:stand.cry !evening | In {town} the big clock struck. | V: Beep. Now I must be switched off. Thank you. The data were ... good.
V:sit.sick F:pull.sad H:stand.shock !evening | F: No! Wait! Just one more thing! | {F} wanted to hug {V:him}. And with {F:his} elbow {F:he} hit a button. The wrong one.
V:stand.shock F:stand.shock H !evening *bubbles@V | *BRRRP! PING! TOOOOT!* | Out of {V}'s ears came soap bubbles. Out of {V:his} nose came the news in Spanish.
V:hide.shy F:stand.wow H:stand.wow !evening *bubbles@V | V: Excuse me. Oh! *BRRRP!* Oh no! Excuse me! *TOOOOT!* | {V} held {V:his} tummy. Something shook in there.
V:laugh.shock F:stand.wow H !evening | V: Ha. | It was quiet. | V: Ha ha. What is this? It tickles behind my screws! It does not want to stop! | H: Do not fight it!
V:laugh.laugh H:laugh.laugh F:laugh.laugh !evening *bubbles@V | V! HA HA HA! BEEP! HA HA! I SPOKE SPANISH! WITH MY NOSE! | They rolled on the ground, all three.
V:up.happy+book H:lie.laugh F:lie.laugh !night *idea@V | V: Now I know it! I will write it down! "FUN: something that you cannot do alone." | It was the shortest note of them all.
V:stand.happy H:stand F:stand !night | V: My battery! It is full! | H: How? | V: I do not know. It is against all logic. | {V} smiled. It squeaked a little.
V:dance.laugh L:dance.laugh F:dance.laugh H:cheer *notes@V | {V} still lives in {town}. Every Sunday {V:he} makes toast for everybody. | V: Only for fun. Beep.
= grow ; {V}, the Pet That Grew and Grew / How Big Can {V} Get? / {V} Needs a Bigger House / Small, Big, {V}! / Do Not Feed {V}! / {V} Is Bigger Than {town} / {H}'s Enormous Pet / One More Cookie for {V} ; v=hamster,frog,dog,rabbit,chicken,cat first=So_small! last=So_big!
intro:
V:sit.shy*0.3 H:look.love F:look.love | On the steps in {town} sat a tiny {v}. It was as small as a plum. It said: "Mip."
H:hold.love V:sit.happy*0.3@r F:hold+cookie | H: Can we keep it? | F: It is so small! It will not make any work at all! | They called it {V}.
V:eat.yum*0.45+cookie F:hold.happy H | F: One cookie for you! | {V} ate it. Then {V:he} was as big as an apple. | F: Did you see that?
L:stand.shock V:stand.happy*0.6 H F | L: That is a Grow-and-Grow {v}! Whatever it eats, it grows! How much did you give it? | F: ... Only the box. And the cupboard. | {wow}
L:show+map V:eat*0.8+shoe H F:pull | L: There is a herb against it! It grows far away, behind {next}! Hurry! In a week it will be as big as a mountain!
V:run.happy*0.9 H:run F:run+backpack | They set off with {V}. {V:He} was as big as {F} now, and very happy about it. | F: {gag}
links:
V:eat.happy*1.05 H:hips.shock F:stand | H: Where is my hat? | V: Mip. | {V} was one hand taller.
V:stand.happy*1.2 L:hide.shock H F | L! WHAT IS THAT? | F: Our little one. | V: MIP! | It blew the hat off {L:his} head.
H:pull.strong V:sit.sad*1.3 F:push.strong | {V} did not fit through the gate anymore. They pushed from behind. | *POP!* | The gate came along.
V:lie.sleep*1.4 H:lie F:lie !night | At night they did not need a tent. They slept under {V}'s ear. | F: The biggest pillow in the world. | *Miiiip.*
V:cry*1.5 H:stand.sad F:hug *tears@V | {V} had stepped on a sandcastle. Now {V:he} cried. {H} needed an umbrella for each tear. | H: It is not easy to be big.
V:stand.happy*1.6 L:cheer M:cheer H F | L: Can your {v} reach my kite? It has been on the tower for three years! | {V} got it with two fingers. | V: MIP!
F:hide.shy V:look*1.7 H:hips | H: You have given {V:him} your sandwich! | F: {V:He} looked at me with those eyes. | H: Which eyes? | F: The ones like two ponds.
V:ride.happy*1.8 H:look.wow F:look.wow | They did not walk anymore. They sat on {V}'s shoulder and saw the sea, the mountains, and next Tuesday.
H:hold.happy+leaf F:look V:sit*1.9 | H: Here it is! The herb against growing! | {V} looked at the herb. {V} looked at them. | V: Mip? | F: Later. At home.
end:
V:walk.happy*2@b H:walk+leaf F:walk !evening | They came back to {town}. {V} was as high as a house. And then they saw it.
L:run.shock M:run.shock H:stand.shock F:stand.shock !storm | L! THE DAM IS BROKEN! The river is coming! It will wash everything away! | *RRRUMBLE!*
H:run.strong L:carry.shock+bucket F:carry+bucket !storm | They threw sand. They threw stones. The water took it all along. It was like spitting on a fire.
V:look.strong*2.1@b H:stand.shock F:stand !storm | {V} looked at the water. {V} looked at the little houses. {V} looked at the herb in {H}'s hand. Then {V:he} shook {V:his} head.
F:show+bread V:eat*2.2@b H:up.strong !storm | F: You mean ... you want to be even BIGGER? | V: MIP. | F! EVERYBODY! BRING EVERYTHING THAT YOU CAN EAT!
V:sit.strong*2.6@b H:cheer F:cheer L:cheer !storm *splash@V | They brought eighty cakes, forty cheeses, and a sofa. And {V} grew. And {V} sat down. Right in the hole. | *FLOMP!*
V:sit.happy*2.6@b H:up.love F:up.love L:cheer.love !morning | It was dry. It was quiet. The river went around the town, very politely. | V: ... Mip.
V:eat*2+leaf H:hug F:hug !morning | Then {V} ate the herb after all. {V} got smaller, and smaller, and smaller ... | F: Stop! That is enough! That is just right!
V:lie.happy*1.2 H:sit F:sit.love L:hold+cake | Now {V} is as big as a sofa. {V:He} IS the sofa. | L: A cookie? | All of {town} shouted: | F! NO!
= summer ; {V}, the Snowman Who Wanted to See Summer / A Snowman From {town} in July / {V} Goes South / Do Not Melt, {V}! / {H}'s Coldest Friend / {V} Wants a Sunhat / Ice for {V}! / A Snowman Called {V} ; v=snowman first=A_big_wish last=Summer
intro:
V:stand.sad H:stand F:stand !snowing | In front of {town} stood {V} the snowman and read a postcard. On it was a beach.
V:show+photo H:look F:look !snowing | V: What is this yellow thing in the sky? And why does nobody wear a coat? | H: That is summer.
V:beg.happy H:stand.shy F:stand.shy !snowing | V: I want to see it! Once! Only for one minute! | F: But {V} ... you are made of snow. | V: And you are made of cookies. So what?
H:think V:stand F:up.happy *idea@F !snowing | F: The ice cream cart! We will put {V:him} in the ice box! Between vanilla and lemon! | {wow}
V:sit.happy@cart cart@c H:push F:push^cap !snowing | {V} sat down in the cart. | V: Very comfortable. Something is sticking to me. | F: That is raspberry.
cart@c V:sit.wow@cart H:push.strong@l F:walk+umbrella@r | So they set off, always to the south, first to {next}. | F: {gag}
links:
V:stand.wow H F | V: What is that green stuff? | H: Grass. | V: It is wearing no snow! Is it not ashamed?
V:look.shock L:laugh.laugh H F | L: A snowman! In this weather! | V: A person! In every weather! | {L} liked {V:him} at once.
V:sit.sick H:run+bucket F:run+icecream | It was warmer now. | V: My nose is slipping. | F: I have only chocolate ice cream! | V: Then I will be a brown snowman. How elegant.
V:sit.happy*0.92 H:sit F:sit !night | V: What do you do in summer? | F: We sweat. We complain. And in winter we say that it was too short.
V:hold+flower H:look F:look.sad | V: A flower! It is like a snowflake that has eaten colours! | {V} did not let go of it anymore.
V:sit.hmm*0.85 H:look.shock F | H: {V}, were you not taller yesterday? | V: I have only taken off my heavy things. The tummy, for example.
L:show.happy+bucket V:sit.love*0.85 H F | L: Here! Ice from my basement. Eleven years old, a very good one! | V: I feel young again!
V:look.wow*0.8 H:point F | From the hill they saw something blue, very far away. It glittered. | V: Is that the sky? | H: That is the sea. | V: Somebody has dropped a whole sky!
H:push.strong F:push.strong V:sit.sick*0.75 | It was hot. The wheel squeaked. The vanilla was gone. | H: We should turn around. | V: One minute, {H}. I only want one minute.
end:
~beach V:stand.wow*0.7 H:stand F:stand | And then they were there. White sand. Warm wind. The sun stood over the water, big and golden.
~beach V:stand.love*0.7 H:stand.love F:stand.love | {V} said nothing for a long time. A drop ran down {V:his} cheek. Then one more. | V: So that is summer. It is even better than the postcard.
~beach V:float.laugh*0.65 H:float.laugh F:float.laugh | V! I AM SWIMMING! | {V} swam. {V} built a small man out of sand. {V} got a sunburn made of water.
~beach V:sit.happy*0.5 H:run.shock+blanket F:cry | H: {V}! You are only half! Quickly, back in the box! | V: Leave it. Look at me. I am the happiest puddle in the world.
~beach F:cry V:sit.love*0.4 H:cry | V: Do not cry. That makes it saltier. I am not going away. I am only changing my clothes. Look up later. I will wave.
~beach carrot@c H:sit.sad F:sit.sad flower@r | On the sand lay a carrot, a flower, and two stones that looked happy. | It was very, very quiet.
~beach cloud@up*1.8 H:up.wow F:up.wow | Then a small white cloud rose from the water. It was round at the bottom, round in the middle, and round at the top. It wore a hat.
~meadow H:run.wow F:run.wow !snowing | Months went by. In {town} it became cold. And one morning the first snowflake fell. Exactly on {F}'s nose. | F! {H}! COME OUT!
~meadow V:cheer.laugh H:hug.love F:hug.love !snowing | They built all day. Three balls, two stones, the old carrot. | V: So! What did I miss? | F: {V}! | V: And next year: the mountains!
= voice ; The Voice That Ran Away From {V} / {V} Has Lost {V:His} Voice / La La Where Are You, {V}? / Catch the Voice, {H}! / The Silent Singer of {town} / {V} Opens {V:His} Mouth and ... / The Quietest Concert of {town} / {F} and the Song Without a Singer ; first=... last=The_song
intro:
~stage V:stand.shock*1 L:look.shock H F | {V} the {v} was the best singer in {town}. Tonight was the big concert. {V} opened {V:his} mouth and ... nothing. Not a sound.
~stage V:beg.shock H:look F:look | They looked into {V:his} throat. | F: I see teeth. I see a tongue. I do not see a voice. | -: That is because I am over HERE!
~stage H:up.shock F:look.shock V:stand.shock | -: La la laaa! I am free! For thirty years I had to sing the same song! Now I will see the world! Bye-bye! | *Swisssh!*
~stage V:cry H:hug F:stand | {V} wrote on a sign: MY VOICE HAS RUN AWAY. | {wow}
~stage H:hips.strong F:hold+net L:stand | L: The concert is tomorrow evening! | H: We will bring it back! | F: How do you catch something that you cannot see? | H: With your ears.
H:run F:run+net V:run | -! TRA-LA-LAAA! | It came from {next}. | F: {gag}
links:
H:listen F:listen V:stand.angry | -: Hello, echo! Say something nice! | H! There it is! | -: Whoops! | *Swisssh!* | And away it was, to {next}.
L:sing.shock H:stand.shock F V | {L} opened {L:his} mouth. Out came {V}'s voice! | -: Hee hee! I am trying out other people! This one tastes of garlic! | *Swisssh!*
cow:sing.shock H:stand.wow F:laugh.laugh V:hips | A cow stood in the field and sang an opera. It was very beautiful. The cow was more surprised than all the others.
V:show+sign H:look F | {V} had written on a sign: I ONLY WANTED TO DO IT WELL. | H: What? | {V} turned the sign around: ALWAYS THE SAME SONG. NO MISTAKES.
H:sit F:sit V:sit !night | At night they heard it, far away. | -: La ... la ... | F: It sounds lonely. | H: A voice alone is only half a song.
F:sing.open H:stand.blank V:stand | {F} sang: "Come out, dear voice!" | -: Please stop! That hurts! | F: It works! It answers!
V:dance H:stand.wow F:stand.happy | {V} could not sing. So {V:he} began to dance. Badly, but with joy. In a tree somebody held their breath. | -: Oh. {V:He} can do THAT?
L:laugh.laugh H F:hold+net V | -: Knock knock! | L: Who is there? | -: Nobody! | They ran there, but the joke was already over.
H:look F:look V:up.wow | They found it in the evening, on the edge of the world. It was hoarse. | -: I have sung for the sea. The sea did not clap.
end:
~stage V:stand.sad H:stand.sad F:stand.sad L:look !evening | The concert! All the seats were full. The lamps went on. {V} stood on the stage and could not say a word.
~stage V:dance.shy H:look F:look !evening | Then {V} took off {V:his} shoes. And {V:he} danced. {V:He} danced the storm, and the cow, and the sea that does not clap.
~stage V:slip.shock H:stand.shock F:stand.shock !evening *dust@V | {V:He} slipped! {V:He} fell on {V:his} bottom, in front of all these people. | It was as quiet as in a cupboard.
~stage V:laugh.wow H:look F:look !evening | And {V} laughed. Nobody could hear it. But you could see it. {V:His} whole body laughed. | -: Oh! I want to be there! That is NEW!
~stage V:sing.laugh *notes@V H:cheer F:cheer !evening *sparkle@V | *Swisssh!* | V! ... HA HA HAAA! Oh! It is back! | -: Do not stop! What do we sing now?
~stage V:sing.love *notes@V L:cry.love H F !evening | V: Something that we have never sung before. | And they sang of a net, of two friends, and of a cow with an opera.
~stage V:sing.laugh H:sing F:sing.open L:sing !evening *notes@V | There were eleven mistakes in it. {F} sang along and made twelve more. It was the most beautiful song that {town} had ever heard.
~stage V:bow.happy H:bow F:bow !evening *confetti | V: Thank you! And tomorrow you can have a day off, dear voice. | -: Really? Where are we going? | V: To the sea. I will clap.
= contest ; Who Is the Bravest of {town}? / The {W} Contest of Heroes / {V} the Great, {H} the Small / The Golden Medal of {town} / Brave, Braver, {F} / {H} Against Everybody / {F} Is Not Afraid (Much) / One More Test, {H}! ; v=* first=The_medal last=The_bravest
intro:
L:up.open+medal H F V:hips.smug | L: Today we look for the bravest one of {town}! Whoever brings back the most scars and stories gets this medal!
V:hips.cool H:stand F:stand.shy | {V} the {v} took one step forward. | V: You can hang it on me now. I once wrestled with a whale. I won in the water AND on land.
H:up F:pull.shock V:laugh.laugh | H: We are taking part, too! | F: We? | V! HA! You two? {F} is afraid of soup! | F: Only of the hot one.
L:show+map H F V | L: The way goes to all the dangerous places. Whoever turns around is out. Whoever cries for mommy, too. | {wow}
V:run.smug H:walk F:walk.scared | V: See you later, chickens! | {V} ran ahead. {V:He} was singing a song about {V:himself}. It had eleven verses.
H:walk F:walk.scared | F: I must tell you something, {H}. I am not brave. | H: I know. Come on. First to {next}! | F: {gag}
links:
V:up.smug H:stand F:write+book | V: And? Were you there, too? I went through with my eyes closed! | H: Then you missed the best part.
F:show.shy+book H | F: I have made a list. Things that I was afraid of today: nine. Things that I did anyway: nine. | H: That is a good list.
V:run.shock H:look F:look | {V} came running around the corner. | V: I am NOT running away! I am ... running to somewhere else! | A butterfly flew behind {V:him}.
L:beg H:hug F:hold+candle !night | L: I am afraid of the dark. | F: Me, too! Shall we be afraid together? Then it is only half as much for each of us.
V:show.smug+bandage H F | V: I have three scars now! | H: That is jam. | V: ... Very dangerous jam.
H:sit F:sit !night fire@c V:hide@rr | Somebody sat behind a tree and cried softly. {F} got up and put a blanket there. {F:He} did not say anything. | F: The wind, {H}. It was only the wind.
V:stand.hmm+blanket H F:stand | V: Somebody lost a blanket last night. | F: Keep it. It looks good on heroes. | {V} wanted to say something. But {V:he} did not.
F:stand.strong H:stand.wow L:cheer | {F} went first this time. Nobody had asked {F:him}. {F:His} knees made a noise like castanets.
H:look F:look.shock V:run.smug | There was the last hill before {town}. | V: Whoever is at the top first is the bravest! | {V} ran. | F: Then {V:he} can be it. My shoe is untied.
end:
~cliff V:climb.shock H:run.shock F:run.shock | -! HEEEELP! | They ran to the edge. The path had broken away. Below them, on a tiny root, hung {V}. | V! I ... I AM NOT AFRAID!
~cliff H:pull.sick rope@c F:look.scared | H: I cannot reach {V:him}! The edge does not carry me! I am too heavy! | They both looked at {F}. {F} was the lighter one.
~cliff F:beg.scared H:look | F: It is very deep. My knees do not want to. My tummy does not want to. My hair does not want to. | H: You do not have to, {F}.
~cliff F:climb.scared H:pull.strong rope@r | F: I know. | And {F} went over the edge. {F:He} shook so much that the rope hummed.
~cliff F:climb.scared V:climb.cry | F: Hello, {V}. I am terribly afraid. How about you? | V: ... Me, too. The whole time. All my life. | F: Then hold on to me.
~cliff H:pull.strong F:fall.happy V:fall.happy *dust@F | *HEAVE! HO!* | With one last pull they lay on the grass, all three in one heap. For a while they only breathed.
L:up+medal V:stand.shy H F:stand.dizzy | L: {V}! You are the first one! The medal is yours! | {V} took it. {V} looked at it. It was golden. It was heavy.
V:show.love+medal F:stand.shock H:stand.wow | V: I have won against a whale that never existed. But {F} was afraid and went anyway. THAT is what the word means. | {V:He} hung it around {F}'s neck.
F:hips.proud^crown V:cheer.laugh H:cheer.laugh L:cheer *confetti | F: Can I say something? I am very afraid of speeches. | It was the shortest and the bravest speech of all time.
= party ; {V}'s Party Without Guests / Nobody Came to {town}! / {V}'s Birthday Disaster / You Are All Invited to {town}! / Too Many Guests for {V} / {H} Saves the Party / Where Are the Guests, {F}? / Ding Dong, {V}! ; first=Seven_o'clock last=Ding_dong!
intro:
V:hips.happy^party table@b H F | {V} the {v} had been cooking for three days. There were eleven cakes, a band, and a hat for everybody. | V: At seven they will all come!
V:sit.happy^party H:sit^party F:eat^party !evening | Seven o'clock came. Eight o'clock came. {F} had already eaten four cakes, to help. | V: They are only a bit late.
V:sit.sad^party H F:stand.shy !night | Nine o'clock came. The candles went out, one after the other. The doorbell did not ring. | V: Nobody likes me.
H:look.shock+letter F:look V:sit.sad^party !night | H: Wait! {V}, is this your invitation? It says: "The party is NOWHERE, at seven." | V: That says "NOW HERE"! | F: You forgot the space between the words.
V:cry^party H:hug F:stand !night | V: I wrote two hundred of them! They all think that there is no party! | {wow}
H:run.strong F:run+cake V:up.wow | H: Then we will invite them again! In person! Today! All of them! Starting in {next}! | F: I will bring a cake. As proof. | F: {gag}
links:
H:up.happy L:stand.wow F | H: ... and so you are invited! Really! Tomorrow evening! | L: Me? I had already cried. I will come! And I will bring my aunt!
F:show.shy+cake H:hips | H: {F}! Half of the cake is gone! | F: The proof was very good. Everybody believed me. Especially me.
L:up.happy M:up.happy H F | L: May I bring my drum? | M: May I bring my goat? | H: Bring everything! | F: You will regret that.
H:write+book F:look | H: That makes thirty-one guests. | F: And the goat. | H: Thirty-two. | F: And the ones from yesterday whom I forgot to tell you about. Ninety.
H:sit F:sit !night | F: Why do people think at once that nobody likes them? | H: Because it is so quiet when nobody says anything. | F: I like you. | H: ... Thank you, {F}.
L:stand.sad H:show F | L: I never go to parties. I do not know what to do with my hands. | F: Hold cake. That is what I do. It has always worked.
V:sit.sad H F | They sent {V} a note: "Bake more. H." One hour later they sent another one: "Much more. H."
L:run.happy cow:run.happy pig:run.happy H:stand.shock | People came to them now, from everywhere: | L: Is it true? Is there a party? For all of us?
H:run.dizzy F:run.dizzy !evening | H: We have invited everybody. Did we forget somebody? | F: I have such a feeling. | H: What kind of feeling? | F: That we forgot somebody.
end:
V:stand.scared^party table@b H:stand F:stand !evening | Seven o'clock. {V} stood at the window. | V: And what if nobody comes again? | *...* | The clock was very loud.
V:jump.wow^party L:up^party M:up^party H F !evening | *DING DONG!* | V! SOMEBODY IS HERE! | And one more. And one more. *DING DONG DING DONG DING DONG!*
L:dance.laugh^party M:dance.laugh^party cow:dance.laugh V:cheer.laugh^party !evening *confetti | There were two hundred and sixty of them! The house was full, the garden was full, the roof was full. The goat ate the curtains.
V:look.shock^party F:run+cake H:run+cake !evening | V: The cakes! They are not enough! Not even for the left half! | F: That was not me! ... Not only.
L:show+pumpkin M:show+bread cow:show+milk V:stand.wow !evening | But everybody had brought something. Pumpkin, bread, soup, forty kinds of cheese. The table broke. They ate on the floor. It was even better.
H:look.hmm F:point.sad !night | Then {F} looked out of the window. Under a lamp stood somebody all alone. | F: THERE. That is the one that we forgot.
F:walk@l H:walk@ll duck:stand.sad^police@r !night | It was the mail carrier. | duck: I have carried two hundred letters that say "nowhere." I thought that it was my fault.
V:hug.love duck:stand.wow^police H F !night *hearts@V | V: You are the most important guest! Without you it would have been the smallest party in the world. | duck: And now? | V: Now it is the biggest!
V:wave.happy^party H:lie.sleep F:lie.sleep !morning | They danced until the sun came up. And on every new invitation of {V} it says in big letters: | V! COME! HERE! ALWAYS!
= cookie ; Who Ate the Last Cookie of {town}? / The Cookie Case of {town} / Crumbs! Says {H} / Inspector {H} and the Empty Plate / Nobody Leaves This Room, {F}! / {F} Follows the Crumbs / The {W} Cookie Mystery / Inspector {H} Asks Everybody ; first=The_empty_plate last=The_guilty_one
intro:
~kitchen H:look.shock F:look.shock | On the table in {town} stood a plate. Last night there was one cookie on it. The last one. Now there was none.
~kitchen H:hips.angry^detective F:stand V:stand | H! NOBODY LEAVES THIS ROOM! | F: I am hungry. | H: Except to have breakfast.
~kitchen H:look+magnifier^detective F:write+book | H: Clue one: crumbs on the floor. Clue two: the crumbs go out of the door. | F: Clue three: my tummy hurts. | H: Write only important things, {F}.
~kitchen V:beg.shock H:point^detective | V: It was not me! I am on a diet! Since eleven o'clock! | {wow}
~kitchen H:hold+book^detective F | H: Everybody is a suspect! {V}, {L}, the milkman, and the moon. The moon was there the whole night.
H:walk+magnifier^detective F:walk+book | They followed the crumbs to {next}. | F: {gag}
links:
H:point^detective L:up.shock F:write+book | H! WHERE WERE YOU LAST NIGHT? | L: In bed! | H: Can your bed say that, too? | L: ... My bed does not speak.
H:look+magnifier^detective F:look.shy+book | H: Another crumb! Oat, honey, and a hint of cinnamon. | F: With a bit of lemon at the end. | H: How do you know that? | F: I am just guessing.
V:stand.smug H^detective F | V: I have seen somebody last night! Somebody round! Somebody with closed eyes! | H: Closed eyes? A blind cookie thief!
F:lie.sleep H:sit+book^detective !night | {F} slept badly. {F:He} smacked {F:his} lips and mumbled: | F: Mmmh ... only one ... | H: Poor {F}. {F:He} is dreaming of the case.
L:show.smug+cookie H:point^detective F | H! AHA! A COOKIE! | L: I baked that one this morning. Do you want one? | H: ... Yes.
H:think^detective F:stand.scared | H? The thief knows our kitchen. The thief knows where the plate is. The thief has a sweet tooth. | F: How terrible. A stranger.
H:show+sock^detective F:stand.shock | They found a sock with crumbs in it. | H: It looks like yours, {F}. | F: The thief wears my socks! How mean!
V:laugh.laugh H^detective F | V: You still do not know who it was? Even the cow knows it! | cow: Moo. | H: Then why does nobody tell me? | V: It is too nice to watch you.
H:run+magnifier^detective F:run.scared | H: The trail goes in a circle! It goes back to {town}! The thief is at our house! | F: I would like to emigrate now.
end:
~kitchen H:hide^detective F:lie.sleep !night cookie@c | {H} set a trap. One new cookie on the plate. One thread at the door. One bell. Then they waited in the dark.
~kitchen H:hide.shock^detective F:sneak.sleep !night cookie@c | At midnight a shadow came. Slowly, with both arms in front of it. | *tap ... tap ...* | H? There is the thief ...
~kitchen H:jump.strong+lantern^detective F:eat.sleep+cookie !night | H! GOT YOU! | The light went on. There stood {F}. {F:His} eyes were closed. In {F:his} mouth was the cookie.
~kitchen F:stand.shock+cookie H:stand.shock^detective !night | F: Huh? Where am I? Why does it taste so good here? | H: It was YOU! You walk in your sleep! You EAT in your sleep!
~kitchen F:cry H:stand.hmm^detective !night | F: Then I am the thief? I have hunted myself? All the way through {place}? | H: And you were very hard to catch.
~kitchen F:beg.sad H:hug.happy V:stand.happy | F: Put me in prison. But one with a kitchen. | H: Oh, {F}. It was YOUR cookie. I had left it there for you.
~kitchen F:stand.wow V:laugh.laugh H:laugh.laugh | F: For me? | H: The note was under the plate: "For {F}. Good night." | F: Then I have stolen from myself. Can I forgive myself?
~kitchen bell@f F:lie.sleep H:lie.sleep V !night | Since then {F} sleeps with a little bell on {F:his} foot. And {H} always bakes one more. For the thief.
= crown ; The Runaway Crown of {V} / Who Is the King of {town} Now? / Stop That Crown, {H}! / {V}'s Crown on Wheels / {H}, King for a Day / King {V} Without a Crown / Catch That Crown, {F}! / The Crown That Left {town} ; v=lion,frog,pig,bear,walrus first=Oops! last=The_right_head Vis=he
intro:
~castlehall V:stand.proud^crown L:bow H F | King {V} the {v} wanted to wave from the balcony of {town}. He waved. He waved a bit too hard.
~castlehall V:look.shock H:look F:look | *PING! PING! PING!* | The crown fell down, jumped over the wall, rolled down the hill, and was gone.
~castlehall V:hide.shock L:stand.shock | V! WITHOUT THE CROWN I AM ONLY A {v} IN A LONG COAT! | L: The law says: whoever wears the crown is the king! | {wow}
~castlehall L:show+book V:sit.shock H F | L: Whoever finds it and puts it on is allowed to make new laws! Imagine the wrong head! | F: What is the wrong head? | L: Yours, for example.
~castlehall H:up F:up.smug V:beg | V: Bring it back to me! Quick! Before somebody makes bedtime at three in the afternoon!
H:run F:run | They followed the scratches in the ground, straight to {next}. | F: {gag}
links:
L:show^crown*1 H:run F:run | L: I am king! New law: everybody must walk backwards! | *Whoops!* | The crown slipped off and rolled on. | H! After it!
H:run.dizzy F:look.wow | On a wall it said: "New law! Homework is forbidden!" | F: This king was not so bad. | H: Where is the crown? | It had rolled on.
cow:stand.proud^crown H:stand.shock F:bow | A cow had been queen for one hour. | cow: Law number one: moo. Law number two: moo. | All of them agreed with that. Then the crown rolled on.
F:hold.wow+crown H:look.hmm | {F} had it! {F:He} held it in {F:his} hands! | F: May I just ... once ... ? | H! NO! | *PING!* | F: It was only for a moment!
H:sit F:sit !night | F: If I were king, there would be pudding on Mondays. | H: And on Tuesdays? | F: On Tuesdays it is Monday, too.
L:cry^pan H F | L: I was king for one day. All of them wanted something from me. All of them! I threw it over the fence. Never again!
H:run.shock F:run.shock crow:fly.smug^crown@ru | A crow had stolen it! | crow: New law: everything that shines is mine! | Then it sneezed. The crown fell down behind {next}.
V:walk.shy H F | In the middle of the way they met the king. Nobody recognized him. | V: I am out in the street for the first time. People talk to me! It is so strange. And so nice.
H:look F:look.sick | The scratches went uphill. | F: A crown that rolls uphill? | H: It wants to go home. | F: It is braver than me.
end:
H:look.wow F:look.wow snail:walk.proud^crown | In the garden of {town} they found it at last. It lay on the grass. No. It moved. Under it sat a snail.
snail:stand.happy^crown H:bow F:bow L:bow | snail: Oh. Am I king now? Then I have a law. It is a slow one. Do you have time?
snail:stand.happy^crown L:write+book H F | snail: Law: nobody has to hurry. Whoever is behind gets waited for. Whoever is small gets asked, too. That is all.
L:look.wow V:stand.wow H F | It was so quiet that you could hear the paper. | L: That is the best law that we have ever had.
V:bow.love snail:stand.shy^crown H F | V: Please keep it. I have never had such a good idea with the crown on. | snail: No, thank you. It is so dark in here.
H:think F:up.happy V L *idea@F | F: I know it! Today the snail, tomorrow the cow! Everybody one day! And on Mondays me! Because of the pudding! | They all looked at each other.
F:hips.proud^crown H:bow.laugh V:laugh.laugh L:laugh.laugh | And so it came. On Monday there was pudding. | F: I am a good king. | H: You have your crown on backwards.
V:lie.happy H:sit^crown F:eat+cake snail:walk.happy | {V} has his day, too: Thursday. On all the other days he is simply {V}, and sits in the grass in front of the palace. He is waving. A bit too hard.
= house ; The House That Walked Away From {town} / Come Back, House! Shouts {H} / {H}'s House Has Legs / {F}, the House Is Running Away! / The House From {town} Wants to See the Sea / Follow That House, {F}! / A House Goes for a Walk in {town} / {H} Has No House Today ; v=house first=Good_morning? last=Home
intro:
H:sit.shock F:sit.shock bed@b*1 | One morning {H} and {F} woke up in the grass in {town}. The bed was there. The lamp was there. The house was not.
H:look.shock F:look.wow V:walk.happy*0.8@far | Far away it walked over the hill, on two long legs, and whistled through the chimney.
F:run.shock H:run.shock | F! OUR HOUSE HAS LEGS! | H! OUR HOUSE HAS OUR BREAKFAST! | {wow}
L:laugh.laugh H F | L: When did you last clean the windows? When did you last say something nice to it? | They looked at the ground. | F: In March?
H:hold+letter F:look | Where the door had been, there was a note: "I AM GOING OUT. FOR ONCE. YOUR HOUSE."
H:run F:run+pillow | So they ran after it, in their pyjamas, to {next}. | F: {gag}
links:
H:look F:point | On the ground were two very big footprints with a doormat between them. | F: It wipes its feet. It was well brought up. | H: To {next}!
L:up.wow H F | L: Your house was here! It drank tea out of my well and told jokes about basements. A charming house! | H: Ours?
V:stand.angry*1.2@r H:beg F:beg | V: Stop! Not one step closer! I have a balcony, and I am not afraid to use it! | *BAM!* | It shut its door and ran.
H:sit F:sit.sad !night | They slept under a tree. It rained on them. | F: I miss our roof. | H: I miss how it creaks. | F: I thought that the creaking was you.
L:show+photo H:look F | L: It gave me this picture. It said: "This is my family. They are messy, but they laugh a lot." | {H} had to swallow.
F:write+letter H:look | F: I am writing to the house: "Dear house. We are sorry about the soup on the ceiling. And about the ball. And about the other ball."
V:sit.sad*1.2@r H:hide F:hide !evening | They saw it on a hill. It looked at the lights of the other houses. | V: They all stand still and are happy. What is wrong with me?
H:up F:up V:run*1@r | H: Wait! We only want to talk! | V: That is what you always say! And then you hang up a picture! With a NAIL!
H:run.sick F:run.sick !evening | The footprints went all the way down to the sea. There they stopped. | F: Can houses swim? | H: Ours has not even learned to swim in the rain.
end:
~beach V:sit.happy*1.3@b H:stand F:stand !evening | There it sat. On the beach, with its feet in the water. It did not run away anymore.
~beach V:sit.shy*1.3@b H:sit F:sit !evening | V: I only wanted to see it. The sea. You always come home and talk about it. You bring sand along. I sweep it up, and I wonder.
~beach H:sit.sad V:sit*1.3@b F:sit.sad !evening | H: You never said anything. | V: I creak every night. | F: Oh! We thought that was the wood.
~beach V:sit.love*1.3@b H:hug.love F:hug.love !evening *hearts@V | {F} hugged the corner with the rain pipe. | F: You are the best house in the world. Nobody has such a warm place behind the oven.
~beach V:stand.laugh*1.3@b H:up.laugh F:up.laugh !night | They stayed for three days. They built a sandcastle. {V} was very moved by it. | V: So small! And already with a tower!
V:walk.happy*1.3@b H:wave.happy F:wave.happy | Then they went home. Not on foot. They sat in the kitchen and drank cocoa, while the hills passed by the window.
V:stand.happy*1.4@b L:cheer H:show.happy+brush F:show+bucket | Now the windows are clean. The door is green, because {V} loves green. And no picture is hung up without asking.
V:walk.laugh*1.2@far L:shrug M:look.wow | And if you come to {town} in summer and see an empty place with a bed in it, do not worry. | L: They are at the sea. All three of them.
= pancakes ; It Rains Pancakes in {town}! / Be Careful What You Wish For, {H} / {H}'s Wish That Went Wrong / Syrup Everywhere in {town} / One Wish Too Many for {F} / The Old Lamp of {town} / {F} Wishes for Pancakes / Careful With That Lamp, {H}! ; v=ghost first=The_old_lamp last=The_last_wish
intro:
F:hold+magiclamp H:look | {F} had found an old lamp in a basement in {town}. {F:He} wiped the dust off. | *PUFFFF!*
V:float.proud*1.3@r F:stand.shock H:stand.shock *smoke@V | V: I am {V}, the ghost of the lamp! You have ONE wish. Think it over for a thousand years!
F:up.happy V:float.shock*1.3@r H | F: I wish it would rain pancakes! | H! {F}! THINK FIRST! | V: ... That was fast. As you wish. | *SNAP!* | {wow}
F:cheer.laugh H:stand.wow pancakes@l pancakes@r | *Flap. Flap. Flapflapflap.* | It rained pancakes! Golden, warm, with syrup! All of {town} ran out with plates.
L:stand.sick pancakes@l*1.6 pancakes@r*1.6 H F:sit.sick | On the first day it was wonderful. On the second day the roofs stuck together. On the third day you could not find the school.
H:hips.angry F:beg.shy pancakes@r*2 | H: The lamp! Where is the lamp? | F: Somewhere under a pancake. I think it rolled to {next}. | F: {gag}
links:
L:sit.sick pancakes@c*1.5 H F | L: Breakfast: pancakes. Lunch: pancakes. My soup: pancakes! I dream of a pickle! | H: We are working on it!
H:hold+umbrella F:hold+umbrella pancakes@l | *Flap.* | F: That one had blueberries. | H: Do not eat it! | F: I only said it. | *Flap.* | F: Now I have eaten it.
cow:stand.shock^pan H F | cow: I give milk for them the whole day! Can it not rain cheese? | F: That is a really good ... | H! NO WISHES!
F:look.wow+magiclamp H:run | F: The lamp! There! | A crow had it. The crow had a stomach ache. The crow threw it away. It rolled on to {next}.
F:sit.sad H:sit !night | F: I wanted something nice for everybody. | H: I know. | F: Why is too much of something good not something very good? | H: That is a big question for a small night.
L:show+shovel H:push F:push pancakes@c*2 | They had to dig a tunnel. | F: The left wall has apples in it. | H: Do not lick the walls. We need them.
bear:lie.sick pancakes@r*1.4 H F | bear: I was so happy on the first day. Now I am a ball. Roll me to {next}, please.
H:slip.laugh F:slip.laugh *speed@F | The hill was full of syrup. They slid down on their bottoms, eleven kilometres. | F! THIS PART IS STILL GOOD!
H:run.happy F:run.happy+magiclamp | H: We have it! The lamp! Now quickly back! | F: But we have no wish left. | H: Then we must ask very nicely.
end:
F:hold.shy+magiclamp H:stand pancakes@l*2 pancakes@r*2 | {F} wiped the lamp. | *Puff.* | It was only a very small puff.
V:float.sick*1.1@c F:stand.shock H:stand.shock | {V} came out. {V:He} was green in the face. | V: Pancakes. Even in the lamp. They come in through the spout. I have not slept for days.
F:beg.sad V:float.sad*1.1@c H | F: Please make it stop! | V: I cannot. One lamp, one wish. That is the rule. Only a new wish could end it. And nobody has one left.
H:think V:float.hmm*1.1@c F | H: And you? | V: Me? | H: Did anybody ever ask YOU what you wish for? | It was quiet. Only one pancake fell. | *Flap.*
V:float.cry*1.1@c H:stand.love F:stand.love *tears@V | V: In four thousand years: no. They wanted gold. Horses. Hair. Nobody ever asked the lamp.
V:think*1.1@c F:stand H:stand | V? I wish ... I wish ... for an ordinary Tuesday. With drizzle. With a bus that comes late. With somebody who asks: "How was your day?"
V:up.wow*1.1@c *sparkle@V H:up F:up !rain | *SNAP!* | The last pancake fell. Then something else fell. Small, wet and cold. | H! RAIN! | F! REAL RAIN!
L:dance.laugh cow:dance.laugh H:dance.laugh F:dance.laugh !rain | All of {town} danced in it. Nobody had ever been so happy about bad weather. | L: It tastes of NOTHING! How wonderful!
V:sit.happy@r F:sit.happy H:sit.happy table@b | {V} lives with them now. Every evening {F} asks: | F: How was your day? | V: Ordinary. | And {V:he} beams like a lamp.
`);
    // ---------- Worlds: who lives there, where it happens, and its own adventures. First the games ----------
    world('cubecraft', { type: 'game', icon: '⛏️', name: 'CCubeCraft Stories', word: 'CCubeCraft', colours: ['#4f9b3a', '#7a5232'], about: 'Digging, building, and somebody at the door at night.', cast: 'cuby mini boy+hard girl kid sister+cap pig wolf', sets: 'cubeworld cave cubeworld redcaves village mountain crystalcave cubeworld castle', locals: 'pig sheep cow chicken skeleton zombie cuby mini horse man+crown', villain: 'skeleton zombie monster witch', things: 'pickaxe#38d5e8:diamond pickaxe, sword#38d5e8:diamond sword, chest:treasure chest, crown#7a5a5a:dark iron crown, torch:magic torch, gem#38d5e8:giant diamond', wow: 'Holy cobblestone! / Great grass blocks! / By my pickaxe!', food: 'bread, golden apple, cookie, melon', towns: 'Blockville, Cubetown, Square Hill, Little Corner', boss: 'the Cube King', job: 'miner', home: 'cubeworld', crowd: 'cube people' });
    episodes(`
= cc_dig ; Never Dig Straight Down ; ~cubeworld ~cave ~village
H:dig.happy+pickaxe F:look | {H} dug a hole. Straight down. | F: Somebody once told me that you must never do that. | H: Who? | F: Everybody.
H:dig.strong+pickaxe F:up *hole@H | F: And? What do you see? | H: Dirt! | F: And now? | H: More dirt! It is very exciting!
F:look.shock H:fall.shock *hole@H | *CRACK!* | The last block was gone. So was {H}. | H! WAAAAAAH ...
~castlehall man:stand.shock^crown H:fall.shock@c bathtub@r *splash@H | *SPLASH!* | {H} landed in something warm with bubbles. It was the bath of the Cube King.
~castlehall man:hide.angry^crown H:sit.shy | man! WHAT is that? | H: ... Room service? | man: I have not ordered anybody!
F:look.scared *hole@F | F: {H}? Are you still alive? | From very far below came a voice: | -: YES! AND I SMELL OF ROSES!
F:slip.shock *hole@F | {F} leaned over a bit more to hear better. That was a bit too much more.
~castlehall man:stand.shock^crown F:sit.shy H:sit.laugh *splash@F | *SPLASH!* | man! HOW MANY OF YOU ARE THERE? | F: Only two, your majesty. The cow did not want to come.
H:walk.happy F:walk.happy | The king gave them a sign for the garden. Now it stands next to the hole: NEVER DIG STRAIGHT DOWN. THE KING IS IN THE BATH.
= cc_night ; The First Night ; ~cubeworld ~village ~mountain
H:up F:hold !evening | H: It is getting dark! We need a house! Quick! | F: How big? | H: As big as us!
H:carry+cube F:carry+cube !evening | They built four walls. They built a door. They were very proud.
~cubeworld H:sit.happy F:sit !night | H: Safe at last. | F: You can see the stars so well from in here. | H: ... {F}. Where is the roof? | F: What roof?
zombie:look.happy@b*1 H:scared F:scared !night | A green face looked in from above. | zombie: Uuuuh?
H:stand.shock F:hide zombie:sit.happy !night | It climbed in. It sat down. It put its feet up. | zombie: Uuuh. | F: I think that means "nice place."
skeleton:stand.happy zombie:sit.happy H:stand.blank F:stand.blank !night | Then a skeleton came, too. It rattled with cold. | skeleton: Is there still room? It smells of soup here.
H:show+soup skeleton:eat.happy zombie:eat.happy F:look !night | {H} gave them soup. The skeleton drank it. It ran out again below. | skeleton: Delicious!
F:sing zombie:sing skeleton:dance H:laugh.laugh !night *notes@F | It was a long night. It had eleven songs. Seven of them went: "Uuuuh."
H:stand.happy F:lie.sleep zombie:wave@far !morning | In the morning the roof was on. | F: Who did that? | On it were crooked letters: THANK YOU FOR THE SOUP. UUUH.
= cc_grass ; The Tall One Borrows the Garden ; ~cubeworld ~village
F:stand.shock H:run | F: {H}! The garden has a hole! Yesterday there was grass here!
H:look+magnifier F:look | One block was missing. Cut out very neatly, like a piece of cake.
monster:carry.shy*1.4+cube@r H:hide F:hide !night | At night they lay in wait. Someone very tall and very dark came, bowed politely, and carried away the next block.
H:run F:run monster:walk*1.4+cube@rr !night | H: After it! | F: And if it gets angry? You must not look it in the eyes! | H: How do we follow it then? | F: Look at the knees!
monster:stand.sad*1.4@r H:look F:look !night | Behind the hill it stopped. There it had put down all the blocks, side by side. It was a tiny meadow.
monster:sit.happy*1.4@c H:look.wow F:look.wow flower@l !night | In the middle grew one flower. The tall one sat down very carefully and looked at it.
H:walk.shy monster:stand.shock*1.4@r F:walk.shy !night | H: Hello. We are only looking at your knees. | The tall one hid the flower behind its back.
F:show.happy+flower monster:stand.wow*1.4@r H !night | F: Here. From our garden. If you put two next to each other, they talk. | The tall one had never got a present before.
monster:hold.love*1.4+flower@r H:wave F:wave !morning | Now there is a gap in their garden, and every spring there is something new in it. A present. A mushroom. A cube of stars.
= cc_fort ; The Smallest Pillow Fort in the World ; ~cubeworld ~village ~castle
H:look.hmm F:point pillow@c | Next to the castle stood a pillow fort. It was as big as a shoe box. | F: How cute! That is for ants!
F:stand.dizzy H:push.strong pillow@c | F: I only want to look in. Just with my nose. | {F} put {F:his} nose in. Then the rest of {F:him} was gone. | *FLOOP!*
~clouds H:fall.shock F:stand.wow | *FLOOP!* | Inside it was as big as a whole country! Hills of pillows! Mountains of blankets! A lake of socks!
~clouds L:up.happy*1+pillow H F:jump.laugh | L: Welcome! Shoes off! Here nobody has to get up! | F: I will never leave this place!
~clouds H:throw.laugh+pillow F:slip.laugh L:throw.laugh+pillow | *FLUMP! FLUMP! FLUMP!* | They had a pillow fight against an army of teddies. The teddies won. Teddies are always softer.
~clouds F:lie.happy H:stand.hmm | H: How long have we been here? | There was no clock. | F: My tummy says: three lunches.
~clouds H:walk.sick F:look.sick | H: We have to go home! Where is the door? | They looked behind every pillow. There were four million of them.
~clouds F:lie.happy H:lie.sleep | Then they were so tired that they lay down. {F} pulled a small red pillow under {F:his} head. | *FLOOP!*
H:sit.dizzy F:sit.dizzy pillow@c | They sat in the grass outside. | F: The door was the softest pillow of all! | H: Naturally. Who would ever get up from that one?
= cc_king ; Dinner With the Cube King ; ~cubeworld ~castle ~village
L:show.proud+letter H F | L: A letter from the Cube King! You are invited to dinner! Come clean! Come on time! Come square!
F:stand.hmm H:stand | F: What does "square" mean? | H: I think that means us. Without corners you cannot get in.
~castlehall man:sit.proud^crown H:bow F:bow | man: Sit down! The table is square, the plates are square, the peas are square. We had a cook with patience.
~castlehall F:eat.shock H:look man:sit.happy^crown | {F} bit into the first pea. | *CLACK!* | F: It is a stone! | man: It is a pea with character!
~castlehall man:sit.sad^crown H F | man: To tell the truth, I do not like it either. I have not eaten anything round since I became king. A king must be ... well ... cornered.
~castlehall F:show.happy+orange man:look.shock^crown H | {F} rolled an orange across the table. It rolled and rolled. The king had tears in his eyes. | man: How ... how does it DO that?
~castlehall man:eat.yum+orange^crown F:eat.yum H:laugh.laugh | They ate all the round things that they had with them. Grapes, cherries, a cheese. The king giggled at every one of them.
~castlehall man:lie.laugh^crown H:cheer F:cheer | Then the king tried to roll himself. He got as far as the first corner. He had eight of them. | man: Again!
H:walk F:walk.happy man:wave@far^crown | As a present they each got a square pea. {F} has built a house out of it. For an ant with character.
`, 'cubecraft');
    world('hopper', { type: 'game', icon: '🐸', name: 'Cube Hopper Stories', word: 'Cube Hopper', colours: ['#3f8fe0', '#7ac74f'], about: 'Roads, rivers, logs, and trains that never say sorry.', cast: 'frog chicken cuby mini duck rabbit cat penguin', sets: 'road river train street meadow forest road train', locals: 'cow sheep turtle duck pig crocodile man+cap frog chicken bear+cap', villain: 'crow raccoon fox crocodile', things: 'coin:golden coin:1.4, sign:magic road sign, shoe#f7bf2b:golden boot:1.3, bell:signal bell, star:lucky star, toycar#f7bf2b:golden car', wow: 'Hop, skip and honk! / Jumping traffic lights! / Holy crossroads!', food: 'fly soup, corn, sandwich, water lily salad', towns: 'Hopton, Upper Zebra, Crossington, Little Puddle', boss: 'the traffic warden', job: 'hopper', home: 'road', crowd: 'hoppers' });
    episodes(`
= ch_why ; Why Did the Chicken Cross the Road? ; ~road ~street ~train
chicken:walk.cool H:look F:look | A chicken walked across the road. Then it walked back. Then across again.
H:up F:stand chicken:walk@r | H: Excuse me! Everybody has been asking this for a hundred years. WHY do you cross the road?
chicken:stand.smug H:listen F:listen | chicken: Why do YOU ask? | F: She is good.
F:think H:think chicken:stand.smug | F: To get to the other side? | chicken: Everybody says that. No.
H:up F chicken:stand.bored | H: Because of a friend? Because of the traffic light? Because of a worm? | chicken: No, no, and which worm?
bus@r*1 chicken:stand.smug H:jump.shock F:jump.shock | *HOOOONK!* | A bus stopped right in front of the chicken. All the cars stopped, too. It was very quiet.
chicken:show.proud H:look.wow F:look.wow duck:walk.happy*0.6@l | Then little ducks came out of the bush. Eleven of them. They walked over the road, all in a row.
chicken:stand.love duck:walk.happy*0.5@l H F | chicken: The cars do not stop for them. But they stop for me. I am famous, you know. Because of this silly question.
H:stand.love F:cry.love chicken:walk.cool | F: That is the best answer of all time. Can we tell everybody? | chicken: No. If they know it, they will stop asking. Then nobody will brake for me.
= ch_log ; The Log That Blinked ; ~river
H:jump.happy@log F:stand@rr log@c | To get to the other side, they had to jump on logs. | H: One! Two! And ... three!
H:stand.happy@ll F:jump.happy@log log@c | F: This one is nice and soft. | H: Logs are not soft. | F: This one breathes, too. | H: Logs do not ... oh.
crocodile:look.hmm@c*1.3 H:stand.shock@l F:stand.shock@r | The log opened one eye. | crocodile: Would you please get off my tummy?
H:beg F:hide crocodile:look.bored*1.3 | H: We thought that you were a tree! | crocodile: Everybody thinks so. Do you know how that feels?
crocodile:cry*1.3 H:stand.shy F:stand.shy | crocodile: A frog wanted to put up a tent on me! A beaver called me "darling"!
F:up.happy crocodile:listen*1.3 H *idea@F | F: You need a sign! "I AM NOT A LOG!" | crocodile: I cannot write. My arms are too short.
H:read+brush crocodile:lie.happy*1.3 F:cheer | So they painted it on his back, in big white letters. It tickled him.
crocodile:swim.proud*1.3 L:jump.shock M:jump.laugh | Now everybody jumps on him because they want to read what is written there.
crocodile:swim.happy*1.3 H:wave F:wave | crocodile: It is much worse than before! But they all say hello now. | He has not eaten anybody since. Only a real log. By mistake.
= ch_train ; The Train That Said Sorry ; ~road ~meadow ~street
sign@r H:stop F:stop | The red light blinked. | *DING DING DING!* | H: Stop! A train is coming! They never brake!
train@c*1 H:stand.dizzy F:stand.dizzy *speed@H | *WHOOOOSH!* | That was the train. | F: My ears are now on the other side.
H:look F:listen | Then something strange happened. They heard: | *Screeeeech.* | And then: | *Chuff. Chuff. Chuff.* | It came back. Backwards.
train:stand.shy*1.1 H:stand.shock F:stand.shock | train: I am sorry. That was very rude of me. I did not even say good morning.
F:stand.wow H train:stand.shy*1.1 | F: It speaks! | train: I have been driving past here for thirty years. Always "whoosh." I have never seen a face.
train:stand.happy*1.1 H:show F:show | H: I am {H}. That is {F}. That is a daisy. | train: So that is a daisy! I always thought it was a dot!
bear:run.angry^cap train:stand.shock*1.1 H F | bear! WHY ARE WE STANDING HERE? We are eleven minutes late! | train: I am getting to know a daisy, Herbert.
train:stand.happy*1.1 bear:sit.hmm^cap H:sit F:sit | So the driver got off as well. He had been sitting in there for thirty years, too. He smelled the daisy. He sneezed. He laughed.
H:wave F:wave train:walk.laugh*0.9@far | Now the train stops here every Tuesday for one minute. | train! GOOD MORNING, {H}! GOOD MORNING, {F}! GOOD MORNING, DOT!
= ch_zebra ; The Zebra Crossing Is on Strike ; ~road ~street
H:stop F:look zebra:lie.bored@c | On the road lay a zebra. | F: Is that a zebra crossing? | zebra: That WAS one. I am on strike.
H:stand.shy zebra:sit.angry F | zebra: Every day the same thing! They walk all over me! Nobody wipes their feet! Nobody says thank you!
cow:run.shock pig:run.shock H:stand.shock | *HONK! TOOT! BEEP!* | Without the zebra nobody could cross the road. On the left stood a hundred people. On the right, too.
F:up.happy H zebra:stand.hmm | F: We will find somebody else with stripes! | They tried it with a skunk. Everybody crossed very fast. But nobody came back.
F:lie.happy H:look zebra:stand.smug | Then {F} lay down on the road and held a white towel. | *HONK!* | F: This is harder than it looks!
H:beg zebra:stand.hmm F:lie.dizzy | H: Please, zebra. What do you want? | zebra: A pillow. And a day off. And I want them to say good day to me.
cow:bow zebra:lie.wow pig:bow H:cheer | {H} told everybody. The first one came, bowed, and said: | cow: Good day, zebra. Thank you, zebra. | It was very quiet.
zebra:lie.love cow:walk pig:walk F:walk | Two hundred people walked over it on tiptoe. | zebra: Hee hee! That tickles! More to the left, please!
zebra:lie.cool^party H:wave F:wave | On Sundays the zebra has a day off now. Then {F} lies there. {F:He} wears a striped sweater. | F: Good day! Wipe your feet!
`, 'hopper');
    world('jump', { type: 'game', icon: '🦘', name: 'Cube Jump Stories', word: 'Cube Jump', colours: ['#6fb7f2', '#a970e0'], about: 'Up, up and up. And sometimes very fast down.', cast: 'cuby mini kangaroo frog rabbit squirrel goat monkey', sets: 'platforms clouds sky mountain platforms clouds moon', locals: 'bluebird cloud+cap monster alien star seagull goat kangaroo ghost owl', villain: 'crow monster alien', things: 'shoe#38d5e8:pair of spring shoes:1.3, star:highest star, feather#f7bf2b:golden feather:1.3, trampoline:flying trampoline, balloon:sky balloon', wow: 'Boing and double boing! / Flying kangaroos! / Up my socks!', food: 'cloud cream, star cookie, jumping beans, sky pie', towns: 'Springfield Up, Boing Hill, Skytown, Trampoline Bay', boss: 'the Cloud Queen', job: 'jumper', home: 'platforms', crowd: 'jumpers' });
    episodes(`
= cj_boing ; The Spring That Was Too Good ; ~platforms ~clouds ~sky ~mountain
F:look trampoline@c H:stand | F: A new spring! It says: SUPER BOING. DO NOT USE. | H: Why not? | F: It does not say.
H:jump.laugh@c F:look.wow trampoline@c | H: Just once! | *BOOOIIING!* | That was the last thing that {F} heard for a while.
~sky H:fly.wow bluebird:fly.shock | {H} flew past a bird. {H} flew past a plane. {H} flew past yesterday.
~moon H:stand.wow L:stand.hmm | *PLOP.* | L: Good evening. Do you have an appointment? | H: Where am I? | L: On the moon. In the waiting room.
~moon L:show H:hold+letter | L: You are the ninth one today. That thing is dangerous. Please sign here that it was fun.
F:jump.shock trampoline@c L:look | Below, {F} had waited for one hour. Then {F:he} closed {F:his} eyes and jumped as well. | *BOOOIIING!*
~sky H:fall.shock F:fly.shock | In the middle of the sky they met. {H} was on the way down. {F} was on the way up. | H: Hello, {F}! | F: Hello, {H}! | H: Bye, {F}!
~moon F:sit.sad L:hold+letter | L: You are the tenth one. | F: Is my friend here? | L: Just left. | F: Oh, come on!
H:stand.happy F:fall.dizzy trampoline@c | They needed four more tries until they were both down at the same time. | H: Again? | F: {gag}
= cj_crack ; The Step That Went Crack ; ~platforms ~clouds ~sky
H:jump F:stop | F: Do not step on the brown ones! They break! | H: Only if you are heavy! | *CRACK!*
F:look.shock H:climb.shock | {H} hung on the edge. | H: I had a big breakfast! That does not count!
L:cry*0.8 H F:look | They heard somebody cry. Under them sat a small brown step and held its two halves. | L: Everybody breaks me! Every day!
H:stand.shy L:sit.sad*0.8 F | L: The green steps are loved. The blue ones may even move. And I? "Crack, bye, brown one!"
F:show.happy+bandage L:look.wow*0.8 H | {F} stuck it together with a bandage. And one more. And one with a teddy on it. | F: Does it hurt?
L:hips.strong*0.8 H:stand F | L: Nobody has ever asked me that. ... Stand on me again! I want to try!
H:tiptoe.scared L:lie.strong*0.8 F:look.scared | {H} put one foot on it. Very slowly. It creaked. It shook. It held its breath.
H:cheer L:laugh.laugh*0.8 F:cheer | It held! | L! I AM A STEP! A REAL ONE! STAND ON ME, ALL OF YOU!
L:hips.proud*0.8^crown H:jump.happy F:jump.happy | Now everybody rests on this step. It has eleven bandages and tells everybody the story of every single crack.
= cj_monster ; The Monster on Floor Nine ; ~platforms ~clouds ~sky
monster:stand.evil@c H:stop.shock F:stop.shock | On the ninth step sat a monster. There was no way around it. | monster: GRRR!
H:beg monster:stand.angry F:hide | H: Could you move a bit to the side, please? | monster: No! | H: Why? | monster: GRRR!
F:look.hmm monster:stand.shy H | {F} looked at the monster for a while. | F: You are holding on. You are holding on really tight. | monster: ... Am not.
monster:scared.cry H F | monster: I am afraid of heights! I only wanted to fetch my ball! That was in April!
H:hug F:sit monster:cry | H: You have been sitting here since April? And you growl at everybody? | monster: So that nobody notices.
F:show.happy monster:look.scared H | F: I am afraid, too. My trick is: do not look down. Look at my nose. | monster: Your nose is funny. | F: You see? It works already.
monster:climb.scared H:climb F:climb | So they climbed down, step by step. The monster looked at {F}'s nose the whole time.
monster:stand.happy H:cheer F:cheer | monster: The ground! Oh, dear ground! | It kissed the grass, a stone, and by mistake {F}.
monster:wave.happy+ball H:jump F:jump | monster: Shall I tell the others up there? | H: The others? | monster: My brother sits on floor nineteen. He wanted to fetch ME. That was in May.
= cj_top ; How High Is Up? ; ~platforms ~clouds ~sky ~mountain
F:look.wow H:up.wow | F: How high does it go? | H: To the top. | F: And what is there? | H: We will see. | That was at breakfast.
H:jump F:jump.sick | They jumped until lunch. They jumped until dinner. The birds had stopped flying long ago. It was too high for them.
L:sit.cool H:stand F:stand.dizzy | L: To the top? Only a little bit! | H: How little? | L: I do not know. I am only sitting here because I got tired.
H:climb.sick F:climb.sick !night !stardust | They jumped past the clouds. They jumped past the cold. A star said good evening.
door@c H:look.wow F:look.wow !night | And then they were there. The very last step. On it stood a door with a sign: UPSTAIRS.
H:push.shy door@c F:hide !night | {H} knocked. For a long time nothing happened. Then somebody shuffled along in slippers.
grandma:stand.hmm door@r H F !night | grandma: Yes? | H: Is this the top? | grandma: This is the ground floor, my dear. You were in the basement.
grandma:show.happy+cookie H:look.shock F:eat.yum !night | Behind her were more steps. Green ones, blue ones, right up into the dark. | grandma: Take a cookie with you. It is a bit further.
H:sit.blank F:sit.yum !night !stardust | They sat down on the doormat and ate. | F: I like the basement. | H: Me, too. | And then they jumped home. Down is much shorter than up.
`, 'jump');
    world('pvz', { type: 'game', icon: '🌻', name: 'Plants vs Cubes Stories', word: 'Plants vs Cubes', colours: ['#6aa84f', '#8a63c9'], about: 'Brave plants, hungry cube zombies, and a lawn in the middle.', cast: 'sunflower mushroom pumpkin cactus carrot corn strawberry tomato chili broccoli', sets: 'garden garden farm meadow graveyard garden street forest', locals: 'sunflower snail zombie+bucket bee worm ladybug onion potato zombie+cap watermelon', villain: 'zombie+bucket zombie+cap bigcube', things: 'sun:golden sun, waterbucket#f7bf2b:golden watering can, flower#ffd93b:golden flower:1.3, trophy:garden cup, bone:zombie bone', wow: 'Holy compost! / By my roots! / Leaping lettuce!', food: 'sunshine soup, fresh water, compost cake, rain juice', towns: 'Greenfield, Front Lawn, Little Compost, Rootville', boss: 'the old oak tree', job: 'plant', home: 'garden', crowd: 'plants' });
    episodes(`
= pv_veg ; The Zombie Who Ate No Plants ; ~garden ~farm ~street
zombie:walk.sad^bucket H:stand.strong F:hide | A zombie came over the lawn. | H! STOP! Not one step closer! You will not eat us!
zombie:stand.shy^bucket H:stand.hmm F:look | zombie: Eat you? No, thank you. I get a stomach ache from green things.
F:look.wow zombie:sit.sad^bucket H | F: A zombie who does not eat plants? What do you eat then? | zombie: Pudding.
zombie:cry^bucket H:sit F:sit | zombie: The others laugh at me. They say: "Real zombies eat salad!" So I walk along at the very end and only moan a bit.
F:up.happy H zombie:look.hmm^bucket *idea@F | F: We have pudding! In the shed! There is a whole barrel of it!
zombie:eat.love^bucket H:look F:cheer *hearts@zombie | zombie! VANILLA! | He ate until his bucket was round.
zombie:run.shock^bucket H:hide F:hide monster:walk.evil@rr monster:walk.evil@far | Then the big wave came! A hundred zombies! | H? That is the end of us!
zombie:up.open^bucket H:look.wow monster:stand.wow@rr | zombie! STOP! THERE IS PUDDING HERE! | A hundred zombies stood still. One of them whispered: "Vanilla?"
monster:eat.happy zombie:hips.proud^chef H:cheer F:cheer | That was the end of the battle. Now the zombies come every Sunday at four. They bring their own spoons. And they wipe their feet. Mostly.
= pv_off ; The Sunflower's Day Off ; ~garden ~meadow
sunflower:lie.bored*1.1 H:stand.shock F | sunflower: I am not shining today. Today I have a day off. | H: But you cannot take a day off! You make our sun!
sunflower:stand.cool*1.1 H F | sunflower: Every day: smile, shine, smile, shine! My cheeks hurt! I am going to the lake. | And off it went.
H:think F:up.strong | F: Then I will be the sun today! How hard can it be? You stand there and grin!
F:stand.grin H:stand *rays@F | {F} stood there and grinned. After one minute {F:his} mouth trembled. After five minutes {F:his} ears trembled, too.
F:stand.sick H:show+lampthing | H: Take this lamp. It helps. | *PING!* | The lamp was broken after nine minutes. {F}, too.
mushroom:cry H:stand.sad F:faint | mushroom: It is cold. It is dark. And {F} looks at me so strangely.
H:run F:run sunflower:lie.sad*1.1@rr | They ran to the lake. There lay the sunflower and looked at the water.
sunflower:sit.sad*1.1 H:stand F:stand | sunflower: It is boring here. Nobody grows when I look at them. | F: Come back! Please! I will never say again that you only stand around!
sunflower:hug.love*1.1 F:hug.love H:cheer *rays@sunflower | Now everybody shines for one hour a week, so that the sunflower can sleep. They take turns. {F} is on Wednesday. On Wednesdays it is a bit cloudy.
= pv_boss ; The Big Boss Cube and the Bee ; ~garden ~street ~graveyard
bigcube:walk.evil*1.4@r H:stand.shock F:stand.shock *crack@bigcube | *STOMP! STOMP! STOMP!* | The Big Boss Cube came! The biggest zombie cube of all! The ground shook!
H:throw.strong bigcube:laugh.evil*1.4@r F:throw.strong | They threw everything at him: peas, melons, a garden gnome. | bigcube! HA HA! THAT TICKLES!
bigcube:stand.evil*1.4@r F:hide H:stand.scared | bigcube! IN FIVE MINUTES THIS LAWN WILL BE MY PARKING LOT!
bee:fly.hmm*0.6@c bigcube:stand.bored*1.4@r H F | Then a very small bee came flying. It looked at the Big Boss Cube from all sides. | bee: Bzzz. Excuse me.
bigcube:look.hmm*1.4@r bee:fly.happy*0.6@c | bigcube! WHAT DO YOU WANT, DOT? | bee: Are you a flower? You are so nice and colourful.
bigcube:stand.shy*1.4@r H:look.wow F:look.wow | It was very quiet. | bigcube: Me? ... Colourful? | bee: The red is lovely. And the blue! I would like to live in your blue.
bigcube:sit.shy*1.4@r bee:fly.love*0.6@ru H:look | bigcube: Nobody ever said that. They only ever say "HELP." | He sat down very carefully, so as not to squash anything.
bigcube:sit.happy*1.4@b flowers@r H:stand.happy F:stand.happy | He sat there for so long that flowers grew on him. The plants came and looked. | F: He makes a good hill.
bigcube:sit.sleep*1.4@b bee:fly.happy*0.6@ru H:wave F:wave | Since then four hundred bees live in the blue. The honey is a bit square. And at night the Big Boss Cube hums along, very softly.
= pv_potato ; The Potato Who Needed Time ; ~garden ~farm
potato:sit.happy@c H:stand F:stand | H: What can you do? | potato: I am a potato bomb! I am very, very dangerous! | F: Now? | potato: In a moment.
potato:sit.strong@c F:look H:look+clock | They waited. | potato: First I must get ready. You cannot hurry these things. My grandma needed until Friday.
zombie:walk.evil^cap@rr H:stand.shock potato:sit.hmm@c F | H! A ZOMBIE IS COMING! | potato: Did I turn off the stove at home?
zombie:walk.evil^cap@r F:beg.shock potato:sit.smug@c H | F! NOW! PLEASE NOW! | potato: Tut, tut, tut. All this rushing.
zombie:stand.hmm^cap@r potato:sit.happy@c H:hide F:hide | The zombie stood in front of the potato. The zombie bent down. | zombie: Uuuh? | potato: Good day. One moment, please.
zombie:sit.bored^cap@r potato:sit.think@c H:look | The zombie sat down. It waited, too. It took out a sandwich. They talked about the weather.
potato:up.happy@c zombie:sit.sleep^cap@r H F *idea@potato | At six o'clock the potato jumped up. | potato! NOW I AM READY! | The zombie had fallen asleep.
potato:stand.hmm@c H:look F:beg.scared zombie:lie.sleep^cap@r | potato: Hm. He sleeps so sweetly. It would be a shame to wake him. | H: Then what do we do with you? You are ready!
potato:jump.laugh@up H:cheer F:cheer !night *boom@potato *confetti | *KA-BOOOOM!* | It was the most beautiful firework of the year. The zombie clapped. | potato: You see? Good things need time.
`, 'pvz');
    world('obby', { type: 'game', icon: '🏃', name: 'Cube Obby Stories', word: 'Cube Obby', colours: ['#f2782b', '#38bdf8'], about: 'Tiles, hammers, slides, and please do not look down.', cast: 'mini cuby kid girl+cap rabbit monkey cat frog robot', sets: 'sky platforms lava sky clouds platforms factory toyroom', locals: 'mini cuby robot bluebird ghost sheep+cap octopus penguin snail lion+cap', villain: 'cat+cap crow robot', things: 'trophy:winner cup, flag:golden flag, shoe#f7bf2b:golden shoe:1.3, medal:champion medal, star:stage star', wow: 'Checkpoint! / Holy hammers! / Jumping tiles!', food: 'jump juice, noodle salad, banana, energy cake', towns: 'Stage One, Checkpoint City, Upper Jump, Start Town', boss: 'the obby master', job: 'runner', home: 'sky', crowd: 'runners' });
    episodes(`
= ob_lava ; The Floor Is Lava. Really. ; ~lava ~platforms ~sky
F:jump.laugh H:stand | F: Let us play "the floor is lava"! Whoever touches the floor has lost! | H: {F}? Look down.
F:stand.shock H:stand ~lava *steam@F | F! THE FLOOR IS LAVA! | H: I know. | F! NO! I MEAN REALLY!
~lava H:jump F:jump.shock | They jumped from stone to stone. | F: I take it back! I want to play something else! "The floor is pudding"!
~lava L:float.cool@r H:stand.shock F:stand.shock | In the lava somebody floated on his back and read a newspaper. | L: Good morning. Lovely today, isn't it? Only a thousand degrees.
~lava F:look.wow L:float.cool@r H | F: Is that not hot? | L: I am playing "the floor is grass." Grass! Brrr! Imagine that! So cold and green!
~lava H:slip.shock F:pull.shock L:look.shock@r | {H} slipped! {F} caught {H:him} by the shirt! | H! DO NOT LET GO! | F! I WOULD NEVER! IT IS MY SHIRT!
~lava L:push.strong@l H:fly.shock F:fly.shock | L: Do you need a push? | *WHOOSH!* | He threw them both to the other side, like two pancakes.
~meadow H:lie.happy F:lie.love | They lay in the grass. It was cold. It was green. | F: Dear, dear floor. | H: Hug it later. You have squashed a daisy.
= ob_true ; True or False? ; ~sky ~platforms ~clouds
H:stop F:stop | Two tiles hung in the air. One said TRUE. The other one said FALSE. | H: One of them holds. One of them does not.
F:up.smug H:think | F: That is easy! The true one holds, of course! | H: Or it says "true" because it is a trick. | F: Or it is a trick that it is a trick.
F:sit.dizzy H:sit.hmm | They thought about it for one hour. {F} got a headache on both sides.
snail:walk.happy H:look F:look | A snail came along. It looked at the tiles. It crawled over the left one. | snail: Good day.
H:cheer F:stop.strong snail:walk@rr | H: The left one holds! | F: For a snail! It weighs as much as a letter! Maybe it only holds for snails!
sign@l H:look F:look.shock | Then they saw a small sign: "Question: two times three is six." | F: There was a QUESTION? | H: That changes the matter a bit.
F:up.happy H:jump | F: Six! That is ... that is ... TRUE! | They jumped onto TRUE, both at once. It held. It even played a little tune.
sign@l H:stand.shock F:stand.shock | The next sign said: "Question: {F} thinks before {F:he} jumps." | It was very quiet. | F: That is mean.
F:jump.laugh H:jump.laugh *dust@F | They jumped onto FALSE. | *DING!* | F: It is not always bad if something is false.
= ob_hammer ; The Hammer Who Always Said Sorry ; ~sky ~platforms ~factory
hammer:stand.shy*1.4@r H:stop F:stop | A giant hammer swung to and fro, right across the way. | *WHOOOSH ... WHOOOSH ...* | H: We must run exactly when it is gone!
hammer:stand.sad*1.4@r F:fly.shock H:look.shock | F: Now! | *DONG!* | hammer: Oh, sorry! | {F} flew back to the start.
F:run.strong H hammer:stand.shy*1.4@r | F: Once more! Now! | *DONG!* | hammer: Sorry! Really very sorry!
F:sit.dizzy H:stand hammer:cry*1.4@r *stars@F | *DONG!* | hammer: I am so sorry! I do not want this at all! I was hung up like that!
H:stand.hmm hammer:stand.sad*1.4@r F:sit.dizzy | H: What would you like to do? | hammer: Drive in a nail. Just once. A small one. That is what I learned.
F:run.happy+hammer H:run | They looked for a nail. They found one in the last stage. A picture was hanging there quite crooked.
hammer:up.strong*1.2 H:hold F:look | hammer: Quiet, please. I have been waiting for this for eleven years. | *Tock.* | It was a very small, very perfect "tock."
hammer:stand.love*1.2 H:cheer F:cheer | The picture hung straight. The hammer looked at it for a long time. | hammer: I did that.
hammer:stand.happy*1.4@r H:walk F:walk | It still swings there. But when somebody nice comes, it holds its breath, pulls in its tummy, and says: | hammer: After you!
= ob_check ; The Checkpoint Who Wanted to Go Along ; ~sky ~platforms ~clouds
flag@c H:cheer F:cheer | H: A checkpoint! Now we can fall down as often as we like! We always start again here!
F:fall.laugh flag@c H:look | {F} jumped into nothing. | F! WHEEEE! | *Ping!* | There {F:he} stood again next to the flag. | F: Again!
F:fall.laugh H:fall.laugh flag@c | *Ping! Ping! Ping!* | It was better than any roller coaster.
flag:sit.sad@c H:stand.shock F:stand.shock | -: Everybody comes. Everybody touches me. And then they all go on. | The flag had spoken.
flag:stand.sad@c H:stand.shy F:stand | flag: I am only ever the middle. I have never seen the end. Is it nice there?
H:pull.strong flag:stand.wow@r F:pull.strong | H: Then come along! | They pulled the flag out of the ground. | *POP!* | flag! IS THAT ALLOWED?
flag:run.laugh H:run F:run.shock | F: Wait! If you come along, where do we start when we fall? | flag: ... Oh. Then you must not fall now.
H:tiptoe.scared F:tiptoe.scared flag:walk.happy | They had never been so careful in their lives. They needed four hours for eleven steps.
trophy@c flag:cheer.love H:lie.sick F:lie.sick *confetti | And then they were there. The finish line! With trumpets! | flag: Oh! It is so nice! It is even nicer than the middle! | Now it stands there and waves to all the others.
`, 'obby');
    world('holeio', { type: 'game', icon: '🕳️', name: 'Cube Hole Stories', word: 'Cube Hole', colours: ['#2b2f3a', '#38bdf8'], about: 'A little hole with a very big appetite.', cast: 'mini cuby kid cat dog mouse raccoon rabbit penguin', sets: 'city street village street city playground shop farm', locals: 'cow man+police woman+chef cat pig dog grandpa grandma+straw bear+hard', villain: 'raccoon cat+top man+top', things: 'tower:tiny golden tower:0.7, donut:giant donut, moneybag:bag of coins, bell:town bell, trophy:city cup', wow: 'Holy hole! / Mind the gap! / Burping buses!', food: 'bench with sauce, lamp post, hot dog, bus stop soup', towns: 'Gap Town, Holeville, Downunder City, Big Bite', boss: 'the mayor', job: 'hole keeper', home: 'city', crowd: 'people' });
    episodes(`
= ho_pet ; The Hole That Followed Us Home ; ~city ~street ~village ~playground
H:walk F:walk.hmm *hole@0.0,0,1.6 | F: {H}? A hole is walking behind us. | H: Holes do not walk. | F: This one does. It stops when I look at it.
F:look H:look.wow *hole@0,0,1.4 | It was a very small hole, as big as a plate. When {H} came closer, it wagged its edge.
H:show+sausage F:stand *hole@0,0,1.4 | H: Maybe it is hungry. | {H} held out a sausage. | *SLURP!* | The sausage was gone. | *Burp.*
F:laugh.laugh H:cheer *hole@0,0,1.4 | F: Can we keep it? It does not bark! It does not lose hair! | H: And where does it sleep? | F: In the floor.
F:run.shock H:run.shock *hole@0,0,1.4 | That night it was hungry again. It ate the carpet. The table. The basement. | F! NOT THE FRIDGE! | *SLURP!*
cow:stand.shock L:run.shock *hole@0,0,1.2 | In the morning it was as big as a garden. The bus stop was missing. The bus was missing, too. | L! WHOSE HOLE IS THIS?
H:hips.angry *hole@0,0,1.2 F:beg | H: Bad hole! Sit! | The hole became quite small at the edges. | F: Look, it is sorry.
H:up.strong F:up *hole@0,0,1.2 | H: Now spit out everything! At once! | It thought about it. Then it went: | *BUUUURP!*
bus@r H:lie.dizzy F:laugh.laugh *confetti *hole@0,0,1.2 | The bus, the table, the fridge, and a man who had been missing since 1987. | F: Good boy! | And who gets a sausage now? Exactly.
= ho_tower ; Bigger Than the Super Tower ; ~city ~street
tower@b*2.2 F:up.wow H:up.wow | In the city stood the Super Tower. It was so high that you could not see its top. | F: Can our hole eat THAT?
H:hips *hole@0,0,1.3 F:look | H: It has only eaten a lamp post today. | The hole looked at the tower. It gulped.
tower@b*2.2 *hole@0,0,0.6 H:cheer F:cheer | They trained. In the morning ten garbage cans. At noon twelve cars. In the evening a circus tent, without the people.
tower@b*2.2 H:up+clock F:up.strong *hole@0,0,0.8 | H: Seven seconds left! | F! NOW! OPEN WIDE!
tower@b*2.2 H:hide F:hide *hole@0,0,0 | The hole took a deep breath. It crept under the tower. | *RRRRRRRRRR ...*
H:look.wow F:look.wow *hole@0,0,0 *dust@F | *SLLLLURP!* | The tower was gone. Two hundred floors. With the elevator, and with the elevator music.
L:up.angry H:stand.shy F:stand.shy *hole@0,0,0.8 | L! THAT WAS MY OFFICE! | You could hear music from the hole. And somebody who asked: | -: Going down?
H:beg *hole@0,0,0.8 F:laugh.laugh L:stand.blank | *Buuuuurp.* | The tower stood there again. A bit crooked. And upside down.
L:hips.proud H:wave F:wave tower@b*2.2 | Now it is the only city in the world where you enter through the roof. People come from everywhere to see it. | L: That was all planned!
= ho_burp ; The Burp Heard Around the World ; ~city ~street ~village
F:look.shock H:look *hole@0,0,1.3 | F: The hole looks sick. It is so green at the edge. | H: What has it eaten?
H:read+letter F:listen *hole@0,0,1.3 | H: "One fountain. One ice cream shop. Four hundred bottles of lemonade." | F: And then it did a hundred jumps.
*hole@0,0,1.3 H:listen F:listen.scared | *Grrrumble. Blub. Blub.* | F: That is the lemonade. It wants out.
H:run F:run L:run.shock | H! EVERYBODY INTO THE HOUSES! HOLD ON TO YOUR HATS!
M:run cow:run pig:run.shock | They tied the bench to the tree. They tied the tree to the church. They tied the church to Grandpa.
*hole@0,0,1 H:hide F:hide !dark | It was very quiet. A bird stopped in the middle of its song. | *...*
*hole@0,0,0.6 H:fly.shock F:fly.shock *wind *bubbles@H | *BUUUUUUUUUUUUUUURP!* | All the hats flew away. All the leaves flew away. In China somebody said "Bless you."
*hole@0,0,1.3 H:sit.dizzy F:laugh.laugh | *Hic.* | The hole was pink again. | F: It smells of lemon everywhere!
L:cheer.laugh^flower M:cheer.laugh H:bow | L: My windows have never been so clean! | Now the hole comes once a year for the spring cleaning. One lemonade per street.
`, 'holeio');
    world('hideseek', { type: 'game', icon: '🙈', name: 'Hide & Seek Stories', word: 'Hide and Seek', colours: ['#f59e0b', '#7c3aed'], about: 'Ready or not. Mostly not.', cast: 'mini cuby kid girl mouse rabbit squirrel penguin raccoon', sets: 'toyroom classroom farm castle moon snow forest shop playground', locals: 'teddy robot cow sheep owl+wizard ghost penguin man+chef owl mini', villain: 'cat fox raccoon', things: 'bell:golden whistle, trophy:hiding cup, crown:hiding crown, medal:seeker medal, magnifier#f7bf2b:golden magnifier', wow: 'Ready or not! / Ninety-nine, a hundred! / Holy hiding place!', food: 'popcorn, sandwich, peas, apple pie', towns: 'Hidington, Peekaboo, Behind-the-Sofa, Little Corner', boss: 'the game master', job: 'hider', home: 'toyroom', crowd: 'players' });
    episodes(`
= hs_lamp ; Disguised as a Lamp ; ~toyroom ~shop ~castle ~classroom
F:hide H:sneak.shock | -: Twenty-eight ... twenty-nine ... | F! Where do I go? Where do I go? Behind the curtain? Too late!
F:stand.shy^bucket H:hide | F? I am a lamp. I am a lamp. I am a very normal lamp.
V:look.hmm F:stand.blank^bucket@r | {V} came around the corner and looked around. {V:He} looked at {F} for a long time.
V:stand.happy F:stand.shock^bucket@r | V: What a pretty lamp. | Then {V:he} pressed {F}'s nose. | V: Strange. It does not go on.
V:hips.hmm F:stand.shock^bucket@r | {V} pressed again. And again. | F? If I do not shine now, it is all over.
F:up.grin^bucket@r V:stand.wow *rays@F | So {F} opened {F:his} mouth very wide and thought of cake. {F:His} whole face beamed. | V: Ah! Now it works!
V:sit.happy+book F:stand.sick^bucket@r H:hide | {V} sat down next to {F:him} and began to read. A thick book. Page one.
V:read.happy+book F:cry.sick^bucket@r | It was a book about lamps. It had four hundred pages. {F} beamed until {F:his} ears hurt.
H:cheer F:fall.dizzy^bucket V:stand.shock | -! TIME IS UP! HIDERS WIN! | {V} dropped the book. | V! MY LAMP HAS LEGS!
= hs_taken ; Occupied! ; ~toyroom ~classroom ~shop ~farm ~snow
H:run F:run | -: Ten ... nine ... | H! Quick! Into the closet! | {H} pulled open the door.
L:hide.angry H:stand.shock F | L? Psst! Occupied! | H: Sorry!
F:run.shock H:run.shock | -: Eight ... seven ... | F! Behind the plant! | -? Taken! | F: The plant has spoken!
M:hide.angry H:look.shock F:look.shock | H! Under the table! | M? Full! There are already four of us! And a cat!
H:run.sick F:run.sick | -: Three ... two ... | There was somebody in every hiding place. Even in the garbage can sat a family with a picnic.
H:stand.blank F:stand.blank | -! ONE! I AM COMING! | They stood in the middle of the room. There was nothing. Not even a spoon to hide behind.
H:stand.smug F:stand.hmm V:run.happy@r | H? Pretend that you are seeking, too! | F? What?
H:look+magnifier F:look V:stand.hmm@r | H: Hm! Nobody here! Have you looked upstairs yet? | V: No! Good idea! Thanks! | And {V} ran up the stairs.
H:sit.cool F:sit.cool L:look.shock M:look.shock | They sat down on the sofa, with popcorn. All the others were found, one after the other. | L: That is not fair! | F: Occupied!
= hs_best ; The Best Hider in the World ; ~toyroom ~castle ~forest ~farm
H:look+book F:look | On the wall hung a list of all the winners. The first name was: OTTO. HIDDEN SINCE LAST SUMMER. NOT FOUND YET.
F:look.shock H:think | F: Since last SUMMER? | H: Then he is still in there! He does not know that the game is over!
H:up.open F:up.open | H! OTTO! COME OUT! YOU HAVE WON! | F! IT IS WINTER NOW! | Nothing moved.
F:hide H:look | They looked in the chimney, in the piano, in the cookie jar. They found three other children. They sent them home.
H:sit.sad F:eat.yum+sandwich | They sat down to rest. {F} unwrapped a cheese sandwich. Then somebody sniffed.
F:stand.shock H:listen | *Sniff. Sniff.* | F: Was that you? | H: No. That came ... out of the wall.
H:show+cheese hedgehog:look.shy@r*0.7 F:look.wow | They held the cheese in front of the wallpaper. A flower on the wallpaper opened its mouth. | hedgehog? Is it still going on?
hedgehog:eat.happy*0.7@r H:cheer F:cheer | hedgehog: I painted myself on. It was a lot of work. I was sure that you would come in September.
hedgehog:hold.proud*0.7+trophy H:cheer F:cheer *confetti | Otto got the cup, a warm bath, and eleven sandwiches. | hedgehog: And now I count! One, two, three ... | They are still running.
= hs_whistle ; The Whistle ; ~toyroom ~classroom ~farm ~moon
L:show+bell H F | L: New rule! Whoever is hidden for too long must whistle once! So that the seeker has a chance!
F:hide.shy H:hide | They hid behind a big box. | F? {H}? I cannot whistle. | H? What do you mean? | F? Only air comes out. Look: | *Ffffft.*
H:hide.shock F:hide.sick V:look@rr | H? Then do something else! Quick! | F? What else is there?
F:up.open H:hide.shock V:jump.shock@rr | F! COCK-A-DOODLE-DOO! | It was very quiet. | V: A chicken? In here?
V:look.happy@r F:hide.shock H:hide.angry | V: Here, chick, chick, chick! | {V} threw corn. It hit {F} on the head.
chicken:run.happy@c V:stand.wow@r F:hide | Then a real chicken came running out of the kitchen and ate the corn. | V: Ah! There you are, my sweet!
V:hug.love chicken:hug.happy*0.6 F:hide.wow H:hide.wow | {V} took the chicken in {V:his} arms and forgot the game completely.
H:hug F:stand.proud | They won. {F} got a medal for the best whistle of the day.
chicken:stand.angry F:beg H:laugh.laugh | Since then the chicken wants half of the medal. Every morning at five it comes to {F}'s bed and whistles.
`, 'hideseek');
    world('tycoon', { type: 'game', icon: '🏭', name: 'Cube Tycoon Stories', word: 'Cube Tycoon', colours: ['#0ea5e9', '#f59e0b'], about: 'Droppers, belts, money, and one screw too many.', cast: 'mini cuby boy+cap girl+hard robot raccoon beaver penguin', sets: 'factory factory city shop lab street garden', locals: 'robot man+hard woman+hard cuby mini cow pig+top penguin owl+glasses robot+cap', villain: 'raccoon+top fox+top cat+top', things: 'cube:golden cube, moneybag:first bag of money, gear#f7bf2b:golden gear, trophy:factory cup, mixedcube:very first cube', wow: 'Ka-ching! / Holy conveyor belt! / Double income!', food: 'cube cake, noodles, square sandwich, screw soup', towns: 'Droptown, Belt City, Moneyville, Factory Hill', boss: 'the bank manager', job: 'factory boss', home: 'factory', crowd: 'workers' });
    episodes(`
= ty_drop ; The Dropper Who Was Dreaming ; ~factory
H:look.happy F:stand | *Plop. Plop. Plop.* | H: Listen! The dropper! One cube per second! We will be rich!
H:look.shock F:look | *Plop. Plop ... Moo.* | H: What was that?
cow:stand.shy*0.9@c H:stand.shock F:stand.shock | On the belt stood a cow. | cow: Moo? | It rolled into the machine. It came out blue, white and red.
F:laugh.laugh H:run.shock cow:stand.proud@r | F: A twisty cow! | Then came a boot. Then a birthday cake. Then somebody's uncle. | H! SWITCH IT OFF!
H:push.strong F:beg | H: The switch is broken! It does not listen to me!
F:listen.hmm H:stand | {F} put an ear on the dropper. | F: It is asleep, {H}. It snores. It DREAMS all these things!
F:sing H:hide *notes@F | F: Good morning, dropper, wake up ... | *Huh? Ping! Plop. Plop.* | Cubes again. Quite normal cubes.
H:stand.happy F:sit.sad | H: Everything as before. That is good. | They looked at the cubes. | F: Yes. Good. A bit boring.
F:tiptoe.smug H:lie.sleep !night cow:stand.happy | Every Friday evening {F} turns the light down and hums a lullaby. | *Plop. Plop ... Moo.* | On Saturdays they have the best shop in town.
= ty_plate ; Do Not Step on the Green Plate ; ~factory ~city
H:walk F:walk | *Click.* | F: Oops. I stepped on something green. | *RATTLE RATTLE!* | A wall grew out of the ground.
H:look.wow F:cheer | H: You have bought a wall! | F: With whose money? | H: With ours.
F:walk.happy H:run.shock | *Click. Click. Click.* | F: And what does this one do? And this one? | H! STAND STILL!
F:stand.shock H:hips.angry lampthing@l chair@r | In one minute they had a roof, eleven lamps, a fountain, and a statue of {F}. They had no money left. Not one coin.
H:sit.sad F:sit.shy | H: Now we have a palace, and for dinner we have air. | F: A very big plate of air. In a very nice dining room.
L:look.wow M:look.wow H F | Then somebody looked in. | L: What a beautiful fountain! What does it cost to look at it? | {H} and {F} looked at each other.
H:show.happy F:cheer L:walk.wow M:walk.wow cow:walk.wow | H: One coin! | F: The statue costs two. It is especially well done. | They came from all over town.
H:carry.happy+moneybag F:dance.laugh | In the evening they had more money than ever before. | H: {F}, you are a genius! | F: I only walked around.
F:walk.happy H:run.shock !evening | F: Then I will walk a bit more! | *Click.* | It was the plate that says: START AGAIN FROM THE BEGINNING. | F: Oops.

= ty_thief ; The Most Polite Thief in the World ; ~factory ~shop
raccoon:sneak@r H:stand.shock F:stand.shock !night | In the night they caught a thief at the cash box. | H! HANDS UP!
raccoon:bow.shy H:stand.hmm F | raccoon: Good evening! Please excuse the disturbance. I am just stealing something. It does not take long.
F:stand.hmm raccoon:stand.shy+moneybag H | F: You are very polite for a thief. | raccoon: Thank you. My mom was strict about that.
raccoon:look.hmm H:stand F:stand | raccoon: May I say something? Your belt squeaks. And your third machine is on backwards. You lose half of the money.
H:look.shock raccoon:push.strong+wrench F:look.wow | The thief took off his jacket and repaired the machine. Then the belt. Then he sorted the screws. By size.
raccoon:hips.proud H:look.wow F:cheer !morning | When the sun came up, everything ran twice as fast. | raccoon: So. And now I will go on stealing. Where were we?
H:show.happy+moneybag raccoon:stand.shock F | H: Here. That is yours. | raccoon: But ... then it is not stealing anymore. | H: No. It is called "wages." | raccoon: What a strange feeling.
raccoon:cry.love H:hug F:stand | raccoon: I have a job? With a name tag? And a lunch break?
raccoon:stand.proud^hard H:wave F:wave | He is the best worker in the factory now. Only sometimes, on Mondays, he steals a cookie. So as not to get rusty.

= ty_order ; One Million Cubes by Noon ; ~factory
L:run.shock+letter H F | L: A big order! ONE MILLION CUBES! By noon! | H: That is wonderful! | L: It is eleven.
H:run.shock F:run.shock | H! ALL MACHINES ON! | *RATTLE! HISS! PLOP! PLOP! PLOP!*
F:run.sick+cube H:push.strong | {F} packed. {H} glued. The belt ran so fast that the cubes got dizzy.
F:slip.shock H:look.shock *stars@F *dust@F | Then {F} slipped, pulled a lever, and all the colours fell into one pot. | *BLUB.*
H:stand.shock F:sit.sick mixedcube@c | From now on all the cubes were brown. All of them. On all six sides. | H: Five hundred thousand brown cubes!
H:cry F:think *idea@F | F: They are not brown. They are ... already solved! | H: What? | F: Every side one colour! From the start! Forever!
L:look.hmm+cube H:beg F:show.smug | {L} looked at one for a long time. {L:He} turned it left. {L:He} turned it right. It stayed solved.
L:cheer.love+cube H:stand.wow F:hips.proud | L: I have never solved a cube in my life! Until now! I am a genius! I WILL TAKE TWO MILLION!
H:run.sick F:run.laugh L:up.laugh | H: By when? | L: By noon! | F: Which noon? | L: {F}, I like the way you think.
`, 'tycoon');
    world('circle', { type: 'game', icon: '⭕', name: 'Stay in the Circle Stories', word: 'Circle', colours: ['#ef4444', '#facc15'], about: 'Everybody in the circle. Nobody out of it. Good luck.', cast: 'mini cuby cat dog penguin rabbit bear frog pig duck', sets: 'circle circle stage playground circus racetrack stadium', locals: 'penguin cow sheep mini cuby lion elephant+party hippo mouse duck+cap', villain: 'fox cat crocodile', things: 'trophy:circle cup, crown:circle crown, medal:last-one-standing medal, donut:golden donut, bell:final bell', wow: 'Holy round line! / Spinning circles! / Out or in!', food: 'donut, pizza, onion rings, pancakes', towns: 'Roundville, Circleton, Inner Ring, O-Town', boss: 'the referee', job: 'player', home: 'circle', crowd: 'players' });
    episodes(`
= ci_small ; Very, Very Close Together ; ~circle ~stage ~playground
L:up.open+flag H F | L: Everybody into the circle! Whoever steps out has lost! And now it gets smaller!
H:stand F:stand cow:stand penguin:stand | *WRRRRR.* | F: There is still a lot of room. | cow: Would you please take your elbow out of my ear?
H:hug.shy F:hug.shy cow:stand.sick penguin:stand | *WRRRRR.* | H: Now it is getting cozy. | penguin: Somebody is standing on my foot. | cow: That is me. Sorry.
penguin:stand.happy@cow cow:stand.strong@l F:sit.happy@H H:stand.sick@r | *WRRRRR.* | Now they had to stand on top of each other. | penguin: The view is lovely from here!
H:balance.shock F:balance.shock cow:balance.shock | The circle was as big as a pizza. They stood on one leg. All of them on the same one.
fly:fly.hmm@ru H:stand.scared F:stand.sick cow:stand.sick | Then a fly came. It wanted to sit down, too. | F! NO! NOT ON MY NOSE!
F:up.shock H:fall.shock cow:fall.shock *stars@F | F: Ah ... aaah ... | H! {F}! DO NOT! | F! ACHOOOO! | Everybody flew out of the circle.
fly:stand.proud@c H:sit.dizzy F:sit.dizzy cow:sit.dizzy | Only one was still in the circle. | The winner was ... the fly! | fly: Bzzz? BZZZZ!
fly:stand.love@c+trophy H:laugh.laugh F:laugh.laugh | It got the cup. It lives in it now. | fly: Finally a house with handles!

= ci_events ; The Wheel of Crazy Events ; ~circle ~stage ~circus
L:up.happy H:stand F:stand | L: And now we turn the wheel! What will come? What will come? | *Rat-a-tat-tat ... tat ... tat ... tick.*
H:hide F:hide.shock *coins@F | *RAIN OF COINS!* | F: That is great! Ouch! That is great! Ouch! Ouch!
penguin:slip.laugh H:slip.shock F:slip.shock | *Tick. ICE!* | All of them slid from left to right, and from right to left, like peas on a plate.
H:float.shock F:float.laugh cow:float.hmm | *Tick. NO GRAVITY!* | cow: Oh. So this is what birds do all day.
H:dance.shy F:dance.laugh cow:dance *notes@F | *Tick. EVERYBODY MUST DANCE!* | {H} danced like a cupboard. But a cupboard with feelings.
duck:run.happy*1.6 H:run.shock F:run.shock | *Tick. GIANT DUCK!* | duck! QUACK! | It only wanted to be friends. But from very close.
L:look.shock H:stand F:stand | *Tick ...* | The wheel stopped between two pictures. | L: Oh. That has never happened. It says ... NOTHING.
H:stand.hmm F:look.scared cow:stand | They waited. Nothing came. It was very quiet. Nobody had ever heard the circle so quiet. A bird sang.
H:sit.happy F:sit.love cow:sit.happy duck:sit.happy | They sat down next to each other, and looked at the sky. | F: That was the best event of all. | H: Shhh.
= ci_after ; After You! ; ~circle ~playground ~stadium
H:stand F:stand V:stand.smug | Only three were left: {H}, {F} and {V}. The circle was as small as a plate for two.
V:push.evil F:balance.shock H:pull | V: One of you is too many here! | {V} pushed. {F} wobbled. {H} held {F:him} by the ear.
F:stand.strong H V:hips.smug | F: {H}, you stay in! I will jump out! | H: No, you stay! I will jump!
H:push.happy F:push.happy V:look.hmm | F: After you! | H: No, after YOU! | F: I insist! | V: What are you doing?
V:stand.shock H:push F:push | {V} had never seen that. Everybody wanted IN. That somebody wants to go OUT for somebody else ... {V:he} had to think about it.
V:think.shy H:stand F:stand | V? If I win now, I stand here alone. In a very small circle. With a very big cup.
V:jump.happy H:stand.shock F:stand.shock | V! AFTER YOU BOTH! | And {V} jumped out first.
H:jump F:jump V:laugh.laugh | H: Wait! | F: Me, too! | Now all three were out. There was nobody left in the circle.
L:stand.shock H:laugh.laugh F:laugh.laugh V:laugh.laugh | L: And who gets the cup? | It stands in the middle of the circle now. Whoever is thirsty may drink lemonade out of it.
`, 'circle');
    world('gobblox', { type: 'game', icon: '👾', name: 'Gobblox Escape Stories', word: 'Gobblox', colours: ['#6d28d9', '#34d399'], about: 'A maze, three golden keys, and something hungry with fur.', cast: 'mini cuby kid girl mouse rabbit cat robot', sets: 'castle dungeon factory classroom castle dungeon crystalcave garden', locals: 'ghost skeleton mouse robot spider owl mini bat worm mouse+cap', villain: 'monster monster+chef', things: 'key:golden cube key, balloon:maze balloon, shoe#38d5e8:speed coil:1.3, portal:magic portal, map#f7bf2b:map of the maze', wow: 'Gobble and gulp! / Lost in the maze! / Holy dead end!', food: 'wall cookies, cheese, key lime pie, fur-free soup', towns: 'Mazeville, Left-Right-Left, Dead End, Exitown', boss: 'the maze keeper', job: 'runner', home: 'castle', crowd: 'runners' });
    episodes(`
= go_wrong ; Left, Left, Right, Oops ; ~castle ~dungeon ~crystalcave ~garden
H:walk F:walk+map | F: Left. Then left. Then right. Then ... oh. | H: A wall. | F: The map says that here is a door.
F:look.shy+map H:hips | H: Is that a map of this maze? | F: It says MENU. | H: We are walking after a menu? | F: That explains the soup on the left.
monster:look.smug@far H:listen F:listen | *Munch. Munch.* | Behind the wall somebody ate very loudly. | F? That is HIM. That is Gobblox.
H:tiptoe F:tiptoe | They crept past on tiptoe. | *Crunch.* | F? That was a cookie. I stepped on a cookie.
monster:run.happy*1.3 H:run.shock F:run.shock | monster! COOKIE? | He came around the corner like a furry train! | H! RUN! LEFT! LEFT! RIGHT!
H:stop.shock F:stop.shock coolwall@b | Another dead end. In front of them a wall. Behind them Gobblox. Between them only one thing: {F}'s lunch box.
F:show.scared+cookie monster:look.love*1.3 H:hide | F: Um ... cookie? | Gobblox took it with two fingers, very carefully. | monster: Oh. Thank you. The others always only scream.
monster:sit.happy*1.3 H:sit.shy F:eat | monster: I run after everybody because they smell so good. Of bread. Of jam. I never wanted to eat anybody. Well. Once a sock.
monster:point.happy*1.3 H:walk.wow F:walk | monster: The exit? Right behind you. That is not a wall. It is a curtain. | F: We have run past it eleven times.

= go_balloon ; Up, Up and Over ; ~castle ~dungeon ~garden
F:hold.happy+balloon H:look | F: Look what I have found! A balloon! | H: Do not blow it up! | *FFFFFFT!*
F:float.shock+balloon@up H:up.shock | F! {H}! I AM GOING UP! | H: What do you see? | F! EVERYTHING! IT IS HUGE! AND YOU ARE SO SMALL!
F:float.happy+balloon@up H:run | F! Go left! Now right! There is a key behind the pillar! | {H} ran. {H} had the first key.
F:float.laugh+balloon@up H:run+key | F! Now straight on! Stop! No, not there! There sits ... | H: Who sits there? | F! NOBODY! RUN!
monster:run.angry*1.3 H:run.shock+key F:float.shock+balloon@up | monster! GRRR! | F! LEFT! OTHER LEFT! | It was like a video game. And {H} was the hero in it.
H:cheer+key F:float.love+balloon@up | F! That is the third key! The gate is open! We have ... | *Pfffffff ...* | F: What is that noise?
F:fall.shock H:look.shock *speed@F | The balloon flew left. {F} flew down. | F! IT WAS SO NICE UP THERE!
monster:stand.shock F:sit.dizzy@monster H:hide | {F} landed on something soft, warm and furry. | monster: Purr? | F: Hello, Gobblox. Nice fur.
monster:run.shock*1.3 F:ride.laugh@monster H:run.laugh | Gobblox was so frightened that he ran straight out of the gate. With {F} on top. | F! FASTER! GIDDY UP!
= go_tooth ; Gobblox Has a Toothache ; ~castle ~dungeon ~classroom
monster:cry*1.3 H:hide F:hide | monster! OW! OW! OW! | The whole maze shook. | F? Is that a new way of growling?
H:look.hmm monster:sit.cry*1.3 F:hide.shock | Gobblox sat on the ground and held his cheek. | monster: My tooth! It hurts! Go away, or I will ... OWWW!
F:stand.shy H monster:look.sad*1.3 | F: What did you eat? | monster: Two shoes. A lamp. And toffee. | H: It was the toffee.
F:look+lantern monster:up.open*1.3 H | {F} climbed on a chair and looked into the big mouth. | F: Oh dear. There is something stuck. It shines. | monster: Aaaah?
H:beg F:climb.scared monster:up.scared*1.3 | H? {F}, you are standing in the mouth of a monster. | F? I know. Please do not mention it.
F:pull.strong H:pull.strong monster:cry*1.3 | They tied a string to it. They pulled. | *POP!* | monster! OW! ... Oh. Oh! It is gone!
F:show.wow+key H:look.wow monster:stand.wow*1.3 *sparkle@F | F: The third golden key! It was in your tooth! | monster: Oh! I looked for it everywhere!
monster:hug.love*1.3 F:hug.shock H:stand.happy | Gobblox hugged them both. They could not breathe for a while. He smelled of toffee and lamp.
monster:stand.shy*1.3+toothbrush H:wave F:wave | They gave him a toothbrush. Since then he catches people only until half past seven. Then he brushes his teeth. For three minutes.
`, 'gobblox');
    world('bonk', { type: 'game', icon: '🧸', name: 'Bonk the Dummy Stories', word: 'Dummy', colours: ['#e0b27a', '#e2574c'], about: 'A cloth dummy full of cotton. And full of nonsense.', cast: 'teddy mini cuby kid girl monkey+hard dog cat rabbit', sets: 'toyroom livingroom classroom stage lab circus playground', locals: 'teddy mini cuby woman+chef robot cat duck pig+glasses sheep man+party', villain: 'raccoon cat robot', things: 'pillow#ff9ec4:softest pillow, teddy:first teddy, crown:cotton crown, medal:giggle medal, drum:giggle drum', wow: 'Boop! / Holy cotton! / Pie in the face!', food: 'cream pie, cotton candy, bubble gum, pudding', towns: 'Softville, Giggleton, Cotton Corner, Bonkers Bay', boss: 'Mr. Stuffing', job: 'tester', home: 'toyroom', crowd: 'toys' });
    episodes(`
= bo_giggle ; He Only Giggles ; ~toyroom ~stage ~circus ~playground
teddy:stand.smug*1.2 H:look F:look | On a stool sat a dummy made of cloth. The sign said: I BET THAT YOU CANNOT MAKE ME CRY.
F:throw.happy+pillow teddy:laugh.laugh*1.2 H | *FLUMP!* | teddy: Hee hee! So soft! Once more, please!
H:throw.happy+cake teddy:laugh.yum*1.2 F | *SPLAT!* | teddy: Mmm! Cream! Do you have one with cherries, too?
F:tickle+feather teddy:laugh.cry*1.2 H | teddy! HEE HEE HEE! NOT THE FEET! | It laughed so much that a button came off.
H:sit.sick F:sit.sick teddy:stand.smug*1.2 | They had tried everything: slime, a fan, a rain of twisty cubes. The dummy had never had such a nice day.
F:stand.happy teddy:look.hmm*1.2 H | F: You are great! I have not laughed so much for a long time. Thank you for today. | The dummy stopped giggling.
teddy:stand.shy*1.2 H:wave F:wave | teddy: Are you going? | H: It is late. But we will come again. | teddy: Really? They never come again. They always get bored.
H:hug F:hug teddy:cry.love*1.2 *tears@teddy | F: Tomorrow at three. We promise. | And there a very small cotton tear rolled down its cheek.
teddy:cry.laugh*1.2 H:laugh.laugh F:cheer | H: Did we win now? | teddy: That does not count! That was a HAPPY tear! | F: Tomorrow at three! With cherry pie!
= bo_cotton ; Where Is My Tummy? ; ~toyroom ~livingroom ~classroom
teddy:cry H F | teddy: I am so thin! My tummy is gone! All my cotton is gone! | Its arms hung down like wet socks.
H:look+magnifier F:look | On the floor lay a white trail. A bit of fluff here. A bit of fluff there. They followed it.
F:sneak H:sneak | The trail went under the sofa, over the shelf, and behind the radio.
mouse:sit.shy*0.6@c H:look.wow F:look.wow | There lay seven baby mice in a wonderful soft bed. A cotton bed.
mouse:beg.sad*0.6 H F | mouse: Please do not take it away from us! It was so cold! And it just lay there! It came out of a hole!
H:think F:think.sad | They thought of the thin dummy. They thought of the seven little noses. | F: Now I do not know who I should be sorry for.
teddy:look.love H F mouse:sit@l*0.6 | The dummy had come after them. It looked at the mice for a long time. | teddy: They sleep in my tummy.
teddy:up.happy H:run F:run+pillow | teddy: They may keep it! I will take something else! | They stuffed it with old socks. With {F}'s socks.
teddy:hips.proud*1.1 H:stand.sick F:stand.shy *smell@teddy | The tummy is round again. The mice come to visit on Sundays. Only one thing is a bit difficult now: standing next to it.
= bo_rocket ; The Rocket Pack ; ~toyroom ~lab ~playground ~stage
teddy:stand.happy^space H:look.shock F:look.shock | teddy: I would like to try the rocket pack! | H: Do you know how you steer it? | teddy: No! That is the good thing about it!
teddy:fly.laugh^space H:hide F:hide *smoke@teddy | *WHOOOOSH!* | It flew through the room. It flew through the curtain. It flew through the wall.
H:look.shock F:look.shock | In the wall was a hole in the shape of a dummy. With ears. | F: Very neat work.
~street teddy:fly.laugh^space@up cow:look.shock H:run F:run | teddy! GOOD MORNING, COW! GOOD MORNING, BUS! GOOD MORNING, MAN IN THE BATH!
~sky teddy:fly.cool^space bluebird:look.hmm@r | Up in the sky it met a bird. | bluebird: Do you have a licence? | teddy: I have a button! | bluebird: That is good enough.
~sky teddy:fly.shock^space bluebird:look@r | *Pff ... pff ... pfff.* | teddy: What does it mean when the lamp is red? | bluebird: Down.
H:run.shock+blanket F:run.shock teddy:fall.happy^space@up | H! IT IS FALLING! HOLD THE BLANKET! | F! LEFT! NO, MY LEFT! NO, HIS LEFT!
teddy:sit.love^space H:lie.dizzy F:lie.dizzy *dust@teddy | *FLUMP.* | It missed the blanket. It did not matter. It was the softest one of them all.
teddy:cheer.laugh^space H:sit.sick F:laugh.laugh | teddy! AGAIN! | H: First you sew up the wall. | teddy: Then I need a needle. And a very big button.
`, 'bonk');
    world('garden', { type: 'game', icon: '🌷', name: 'Cube a Garden Stories', word: 'Garden', colours: ['#84cc16', '#f472b6'], about: 'Seeds, rain, worms, and a pumpkin that is much too big.', cast: 'rabbit hedgehog mouse snail frog girl+straw boy+straw bee worm squirrel', sets: 'garden meadow farm garden forest village shop', locals: 'worm bee ladybug snail butterfly cow grandma+straw grandpa+straw ant bluebird spider', villain: 'crow raccoon goat', things: 'pumpkin:giant pumpkin, waterbucket#f7bf2b:golden watering can, sunflower:tallest sunflower, carrot#f7bf2b:golden carrot:1.4, flower#8b5cf6:rainbow flower:1.3', wow: 'Holy carrot! / Rakes and roses! / Slippery slugs!', food: 'carrot cake, strawberry jam, pumpkin soup, lettuce sandwich', towns: 'Little Hedge, Flower Pot, Beanfield, Garden Gate', boss: 'the head gardener', job: 'gardener', home: 'garden', crowd: 'garden people' });
    episodes(`
= ga_label ; The Wrong Labels ; ~garden ~farm ~village
H:dig+shovel F:stand.happy | H: Here the carrots, there the beans, there the lettuce! | F: I have written the labels! They are very pretty!
H:look.wow F:cheer mushroom@r | After one week something came out of the ground. The label said: CARROTS. | H: Carrots do not have wheels.
toycar@c H:look.shock F:look.wow | It was a toy car. A small red one. Next to it grew two more. | F: Oh! They are already ripe!
H:hips.shock F:beg.shy | H: What did you plant there? | F: I had a bag. It said "Do not lose." So I put it into the ground. Nothing gets lost there.
sock@l spoon@c umbrella@r H:look.wow | In the bean bed grew socks. In the lettuce bed grew spoons and one umbrella.
L:look.wow H:stand F:stand | L: I will take a kilo of socks! In blue, please!
L:cheer M:cheer H:show F:show | All of {town} came. Fresh spoons! Socks from the garden! Umbrellas, still a bit green, but that comes with the sun!
F:look.sad H:look | The last label said: PHOTO OF GRANDMA. | F: I did not want to lose it. Now it is gone.
sunflower@c*1.3 H:look.love F:look.love | But in spring a flower came there. When the wind blew through it, it sounded as if somebody hummed. {F} waters it every day.
= ga_pumpkin ; The House in the Pumpkin ; ~garden ~farm ~meadow
pumpkin@c H:look F:look.happy | F: Grow, little pumpkin! | {F} gave it water. {F:He} gave it milk. {F:He} read it stories in the evening.
pumpkin@c*1.8 H:up.wow F:cheer | It grew. In June it was as big as a chair. In July it was as big as a car. In August you had to walk around it. That took an hour.
pumpkin@b*3 H:push.strong F:push.strong L:push.strong | In October they wanted to carry it into the kitchen. They pushed. They pulled. It rolled one centimetre. Then it rolled back.
H:look.hmm F:listen pumpkin@b*3 | F: {H}? Somebody lives in there. I hear a radio.
worm:look.happy@r pumpkin@b*3 H:stand.shock F:stand.shock | A small window opened in the pumpkin. | worm: Good day! Are you the owners? The heating is a bit weak.
worm:show.proud@r H:look.wow F:look.wow pumpkin@b*3 | Inside lived a whole village of worms! With beds, lamps, and a small swimming pool.
H:think F:stand.sad pumpkin@b*3 | H: And we wanted to make soup out of it ... | F: I am not hungry anymore. | worm: SOUP? | All the little lights went out.
F:show.happy H:show pumpkin@b*3 worm:cheer@r | F: No soup! We promise! We will have noodles! | Two hundred worms shouted hurrah. It was a very quiet hurrah.
pumpkin@b*3 H:sit.happy F:sit.happy worm:sit.happy !night | In the evening they sat in front of it. The little windows shone orange in the dark. | F: The most beautiful lantern in the world.
= ga_snail ; The Snail Hotel ; ~garden ~village
F:look.angry H | F! MY LETTUCE! IT HAS HOLES! | H: They are quite nice holes. | F! I WANTED LETTUCE, NOT LACE!
snail:eat.happy@r H:look F:hips.angry | On the last leaf sat a snail and chewed. | snail: Very good! A bit more dressing next time, please.
F:up.angry snail:stand.happy@r H | F: OUT of my garden! | snail: I am on my way! | One hour later it had moved two centimetres.
H:hold+letter F:read.hmm | On its house hung a sign: "On vacation. How many stars does the garden have?" | F: Stars? What for? | H: Like a hotel.
F:think.smug H *idea@F | F: If they eat anyway ... then they can also pay! | So they built a sign: LETTUCE HOTEL. THREE LEAVES.
snail:walk.happy turtle:walk.happy worm:walk.happy H:bow | They came from everywhere. The last ones had set off in spring. | turtle: One room with a view of the radishes, please!
F:run.sick+soup H:run.sick+bread snail:sit.cool@r | They had a lot to do. | snail: The lettuce is too cold! | worm: The mud is too dry! | F: I want my holes back.
snail:sit.love@r F:sit.sick H:sit | In the evening the first snail paid. With a shiny line on the path, right up to the door. It glittered in the moonlight.
H:look.love F:look.love !night !stardust | By and by the whole garden glittered. People came only to look. | F: Four stars. | H: For the hotel? | F: For the snails.
`, 'garden');
    world('rescue', { type: 'story', icon: '🚒', name: 'Police and Fire Fighters', keys: 'firefighter fireman fire brigade ambulance rescue', word: 'fire station', colours: ['#b91c1c', '#1d4ed8'], about: 'Wee-oo, wee-oo! Who has called? And why does it smell of toast?', cast: 'dog+fire elephant+fire cat+police pig+fire mouse+fire bear+police girl+fire boy+police', sets: 'city street village station farm hospital forest shop', locals: 'grandma cow kid man+chef raccoon sheep parrot owl+glasses dragon cat', villain: 'raccoon fox+top crow', things: 'bell:fire bell, medal:hero medal, bucket:golden bucket, key:station key, trumpet:signal horn', wow: 'Holy hose pipe! / Ladders and lollipops! / Wee-oo, wee-oo!', food: 'chili con carne, toast, pancakes, station soup', towns: 'Sirenville, Hydrant Hill, Alarm Corner, Watertown', boss: 'the fire chief', job: 'fire fighter', home: 'station', crowd: 'people' });
    episodes(`
= re_toast ; Alarm at Breakfast Time ; ~city ~street ~village
H:run.strong^fire F:run.strong^fire | *WEE-OO! WEE-OO!* | H: Quick! There is a fire in Cherry Lane! | F: I have only one boot on! | H: Then hop!
H:up.open^fire F:hold.strong^fire+bucket grandma:stand.happy *smoke@grandma | H! WHERE IS THE FIRE? | grandma: What fire? I am making toast.
F:throw.shock^fire+waterbucket grandma:stand.shock H:stop.shock^fire *splash@grandma | *SPLASH!* | F: The fire is out! | grandma: ... And so is my toast.
grandma:sit.sad H:stand.shy^fire F:stand.shy^fire | grandma: I burn it on purpose, you know. A little bit. Then the bell rings, and then you come. | It was very quiet.
H:sit.shy^fire grandma:sit.sad F:sit^fire | H: You could just call us. | grandma: And what would I say? "Hello, I am alone"? You cannot call the fire fighters for that.
F:hips.proud^fire H:look.hmm^fire grandma:look.wow | F: Yes, you can. We put an end to everything bad. Fires, floods, and being alone. | H: Since when? | F: Since today.
grandma:cheer.love+pancakes H:eat.yum^fire F:eat.yum^fire | Now they come every Friday. With the big fire truck. With the loud siren. | grandma: Today there are pancakes! | F: Not burnt? | grandma: Only one. For old times' sake.
= re_cat ; The Cat Is Up the Tree Again ; ~street ~village ~city ~forest
cat:sit.smug tree@r*1.3 H:up^fire F:look.hmm^fire | *Meow.* | H: Do not be afraid, little cat! We will get you down!
F:climb.sick^fire tree@r*1.3 cat:look.bored H:hold.strong^fire | {F} climbed up. The branch creaked. The cat looked at the church clock. | cat: You are late.
cat:jump.cool F:hold.shock^fire tree@r*1.3 H:look.blank^fire | The cat jumped down on her own. She landed on all four paws. | cat: Thanks for nothing.
F:scared.shock^fire tree@r*1.3 H:look.hmm^fire | Now {F} sat in the tree. | F: {H}? How did she do that? | H: Just come down! | F: I am stuck.
H:climb.strong^fire tree@r*1.3 F:scared.shock^fire | {H} climbed up. Now they both sat there. | H: What do we do now? | F: We call the fire fighters. | H: ... We ARE the fire fighters.
cat:up.laugh H:sit.sick^fire F:sit.sick^fire !evening | It got dark. Below stood half the town. | cat: Do not be afraid, little fire fighters! I will get you down!
cat:show.proud H:slip.laugh^fire F:slip.laugh^fire | The cat showed them the way. Left paw, right paw, bottom, and hop. | *Plop.*
cat:hips.proud^fire H:cheer^fire F:cheer^fire | Now the cat has a helmet, too. She does all the trees. | H: And the basements? | cat: Those are your job. There are spiders in there.
= re_thief ; The Politest Thief in Town ; ~street ~city ~shop ~village
L:stand.shock H:look^police F:write+book | L: Somebody broke into my shop! He took nothing. But he tidied up. And he watered the flowers!
H:look+magnifier^police F:look | On the table lay a note: "Please excuse the window. I will pay for it. Nice carpet." | F: That is very nice handwriting.
H:sneak^police F:sneak !night | In the night they lay in wait. | H? There! A light! | A shadow climbed through the window. It wiped its feet first.
raccoon:stand.shock+broom H:up.strong^police F:up.strong !night | H! HANDS UP! | raccoon! OH! GOOD EVENING! LET ME JUST FINISH THIS CORNER!
raccoon:cry H:stand.shy^police F:stand.shy !night | raccoon: My father was a thief. My grandfather was a thief. I am so bad at it! When I see a dirty window, I have to clean it!
F:think H:think^police raccoon:sit.sad !night | F: What if you ring the bell in the daytime? And ask? | raccoon: That is allowed?
raccoon:cheer.love+broom L:cheer H:wave^police F:wave | Now he has a shop of his own. "RACCOON AND SON. WE COME AT NIGHT. IN THE MORNING IT SHINES." | F: And he rings the bell? | H: He still likes the window better.
`, 'rescue');
    world('island', { type: 'story', icon: '🏝️', name: 'The Lost Island', word: 'island', colours: ['#0d9488', '#fcd34d'], about: 'One palm tree, one boat with a hole, and a coconut that knows everything better.', cast: 'cat+straw pig+straw dog monkey seagull turtle kid+straw crab', sets: 'island beach island jungle cave shipdeck sea waterfall', locals: 'parrot crab turtle monkey octopus whale seagull goat+straw coconut pig+pirate', villain: 'shark skeleton+pirate monkey', things: 'coconut:holy coconut, bottle:letter in a bottle, shell#ffc24b:golden shell, drum:island drum, telescope:captain telescope', wow: 'Holy coconut! / Sand and sandwiches! / Palms and pineapples!', food: 'coconut, coconut soup, coconut cake, fish without coconut', towns: 'Palm Bay, Driftwood, Sandy Bottom, Coconut Corner', boss: 'the island king', job: 'islander', home: 'island', crowd: 'islanders' });
    episodes(`
= is_help ; HELP, Written in Sand ; ~island ~beach
H:point.strong F:look | They wrote it in the sand, in giant letters: "HELP." | H: Now every plane will see us! | F: The P is a bit crooked.
crab:walk.angry H:look.shock F:look | A crab walked across it. | crab: Who writes on my roof? | It wiped away half of the letters. Now there was only "LP."
H:point.sick F:hips.happy | H: We must write it again! | F: This time I will write it! | {F} wrote: "HELLO." | H: That is not the same!
plane@up*1.4 H:up.open F:wave.happy | A plane came! It saw the word. It wiggled its wings. It flew on. | F: How polite! | H! NOOOO!
H:sit.sick F:think | H: Why did you write "hello"? | F: "Help" sounds so sad. I thought: if somebody comes, they should be happy.
plane@up*1.4 H:up.wow F:up.wow | Then the plane came back. It threw something down. | *Thump.*
gift@c*1.3 H:look.wow F:cheer | It was a parcel. In it was cake, a new sail, and a card: "HELLO TO YOU, TOO! NOBODY EVER WRITES TO US!"
H:hug.love F:hug.love | H: If you had written "help," the pilot would have been afraid of us. | F: I know. ... No. I did not know. But it sounds good.

= is_coco ; The Coconut Knows Better ; ~island ~beach ~jungle
coconut:stand.smug@r H F | On the first day {F} drew a face on a coconut. On the second day the coconut began to talk.
coconut:stand.smug@r H:pull.strong F | coconut: You are doing that wrong. | H: What? | coconut: The knot. My uncle was a ship's coconut. He would laugh.
H:hold.strong+rod coconut:stand.bored@r F | coconut: You will not catch anything like that, either. | H! THEN DO IT YOURSELF! | coconut: I have no arms. That is not nice of you.
H:look.shock coconut:stand.shock@r F !storm | At night a storm came. | coconut: The hut will fall over! You put it up the wrong way around! | H: Be quiet! | *CRASH!* | coconut: I said so.
H:sit.shy coconut:stand.sad@r F:sit !rain | They sat in the rain. | H: Then tell me how to do it right. | It was quiet. | coconut: You ... want to know?
H:carry.strong+hammer coconut:stand.proud@r F:carry | coconut: The big one at the bottom. The door away from the wind. And the roof like a hat, not like a plate. | It worked!
H:sit.happy coconut:stand.happy@r F:sit.happy !evening | The hut stands to this day. | H: You are clever. | coconut: You only have to ask me. | F: What is seven times eight? | coconut: ... I am a coconut, {F}.
= is_boat ; The Boat With the Hole ; ~island ~beach
rowboat@c H:look.hmm F:hips.proud | F: I have built us a boat! | H: What is this? | F: That is the window. | H: On the floor?
rowboat@c H:look.shock F:look.shock *splash@F | *Blub.* | F: The window leaks a bit.
H:pull.strong F:push.strong rowboat@c | They put a cork in. It popped out. They put a sock in. It got wet. They put a crab in. It was offended.
~underwater H:look.wow F:look.wow fish:wave.happy | They looked through the hole. | F: {H}! Look! You can see all the fish! | A fish waved. | H: It IS a window.
fish:cheer.happy H:laugh.laugh F:laugh.laugh | They put a pane of glass in. Now it was the first boat in the world with a view downwards.
L:beg.happy M:beg.happy H:stand.proud F:stand.proud | L: One trip, please! | M: Me, too! I pay with shells! | They made eleven trips a day.
H:sit.happy F:sit.happy rowboat@b !evening | H: We wanted to go away with it. | F: Do you still want to? | {H} looked at the sea, at the boat, and at the long line of guests. | H: Tomorrow perhaps.
`, 'island');
    world('yeti', { type: 'story', icon: '🏔️', name: 'Yeti Mountain', word: 'mountain', colours: ['#0e7490', '#fef9c3'], about: 'He has big feet, a big heart, and never any socks that fit.', cast: 'goat+beanie bear+beanie rabbit+beanie girl+beanie boy+beanie sheep+scarf fox+beanie penguin+scarf', sets: 'mountain snow cliff cave icecave village forest livingroom', locals: 'yeti goat eagle sheep cow+scarf owl+beanie wolf+beanie man+beanie moose penguin', villain: 'wolf eagle troll', things: 'flag:summit flag, sock:giant sock:1.4, bell:avalanche bell, crown#a5f3fc:ice crown, flower:snow flower:1.3, sled:fastest sled', wow: 'Holy avalanche! / Peaks and pancakes! / Yodel-ay-ee-oops!', food: 'cheese soup, snow noodles, hot chocolate, mountain bread', towns: 'Upper Peak, Yodel Valley, Snowy Bottom, Echo Hill', boss: 'the mountain guide', job: 'climber', home: 'mountain', crowd: 'mountain people' });
    episodes(`
= ye_foot ; The Footprint ; ~snow ~mountain
H:look+magnifier F:look.shock | In the snow was a footprint. It was as long as a bathtub. | F: That was a yeti! | H: Or a rabbit with a bathtub.
H:sneak F:sneak !snowing | They followed it. Left foot. Left foot. Left foot. | F: Does he only have left ones? | H: He hops!
yeti:sit.sad*1.3 H:hide F:hide !snowing | Behind a rock sat the yeti and held his right foot. | yeti: Ow. Ow. Ow.
F:walk.shy yeti:look.shy*1.3 H:hide | F: Hello? What is wrong? | yeti: A splinter. For three years now. Nobody helps me. They all just take photos.
F:pull.strong yeti:up.shock*1.3 H:pull.strong | {F} pulled. {H} pulled. | *POP!* | It was as long as a ski. It WAS a ski.
yeti:dance.laugh*1.3 H:laugh.laugh F:laugh.laugh | yeti! IT IS GONE! I CAN STAND! I CAN DANCE! | The mountain danced with him. A little bit too much. | *Rummmmble.*
yeti:hug.love*1.3 H:hug.shy F:hug.shy | In the end they took a photo after all. But all three together. | yeti: And please send me one! Address: up there, on the left.
= ye_echo ; The Echo Answers Back ; ~mountain ~cliff ~snow
H:up.open F:listen | H! HELLOOOO! | -? Hellooo. | F: The echo! How nice! Let me try!
F:up.open H:listen.happy | F! HOW ARE YOU? | -: ... Tired. | It was very quiet on the mountain. | F: {H}? Echoes do not do that.
H:up.shock F:look.shock | H! WHO IS THERE? | -: Me. The echo. Do you know how many people shout here every day? And always the same. "Hello." "Hello." "Yodel-ay-ee-oo."
F:sit H:sit | F: What would you like to hear then? | -: Nobody has ever asked me that. | It thought about it. | -: A joke.
F:up.laugh H:laugh.laugh | F! WHAT IS WHITE AND JUMPS UP THE HILL? | -: I do not know. | F! A SNOWBALL ON VACATION!
H:hold.shock F:hold.shock *crack@H | First it was quiet. Then it began. From the left. From the right. From everywhere. | -! HAHAHAHAHAAA! HAHAHAAAA! | The whole mountain laughed!
H:wave.happy F:wave.happy !evening | They told it everything that they knew. When they went home, it called after them. | -! WHAT IS GREEN AND KNOCKS AT THE DOOR? | F! I DO NOT KNOW! | -! THEN COME AGAIN TOMORROW!
= ye_sock ; Size One Hundred and Twelve ; ~mountain ~village ~cave ~livingroom
yeti:stand.shy*1.2 H F | yeti: I have a question. Do you have socks in my size? | H: What size do you have? | yeti: One hundred and twelve.
yeti:sit.sad*1.2 H:look F:look | They looked at his feet. They were blue. | yeti: They are so far away from my heart. By the time the warmth gets there, it is cold.
F:up.strong H:up.strong sheep:look.shock | F: Then we will knit some! We need wool! Very much wool! | sheep: Why are you all looking at me like that?
sheep:stand.happy H:pull.strong F:pull.strong *notes@F | All the sheep of the village gave something. All the grandmas knitted. *Click, clack, click, clack.* For nine days.
yeti:up.wow*1.2 H:carry.proud+sock F:carry.proud+sock | They were as long as two boats. One of them was red. The other one was green. | F: The red wool was all gone. | yeti! THEY ARE PERFECT!
yeti:cry.love*1.2 H:look.shock F:look.shock | He put them on. Then he began to cry. | H: Do they scratch? | yeti: No. I can feel my toes. All eleven.
sheep:sit.happy yeti:sit.happy*1.2 H:sit F:sit !night | Now there is a warm sheep by his fire in every cold night. For he had noticed that they had no wool left. | yeti: Closer, please. There is room for everybody on the left sock.
`, 'yeti');
    world('band', { type: 'story', icon: '🎸', name: 'The Loudest Band', word: 'music', colours: ['#a21caf', '#facc15'], about: 'One, two, three, OUCH!', cast: 'cat dog+beanie rooster pig+party frog+headband bear robot girl+phones', sets: 'stage city street toyroom stadium station castlehall livingroom', locals: 'drum guitar radio cow+bow mic grandma bluebird elephant owl+glasses sheep', villain: 'crow fox+top octopus', things: 'guitar#f7bf2b:golden guitar, trumpet:magic trumpet, drum:thunder drum, mic:golden mic, radio:very old radio', wow: 'Holy drum roll! / Rock and rolling pins! / Notes and noodles!', food: 'jam sandwich, drumstick, cool punch, popcorn', towns: 'Bandville, Guitar Hill, Upper Tone, Rock Bottom', boss: 'the conductor', job: 'musician', home: 'stage', crowd: 'fans' });
    episodes(`
= ba_quiet ; The Song Without a Sound ; ~stage ~street ~city ~livingroom
H:stand.sick F:beg L | H: *...* | F: What is the matter? The concert is tonight! | H: *...!* | L: I think that {H} has lost {H:his} voice.
F:look+lantern H:up.open | F: Say "aaah"! | H: *...* | F: There is nothing in there. Only a bit of jam.
~stage H:stand.shock F:stand.shock L:cheer M:cheer | The hall was full. Everybody shouted. Then it got quiet. Everybody waited.
~stage H:dance.shy F:look.wow | {H} stood there. {H:He} opened {H:his} mouth. Nothing. So {H:he} moved {H:his} hands. Very slowly. Like a wave.
~stage H:dance.love F:hold.happy+guitar L:look.love | {F} played along very softly. Then {F:he} stopped, too. Now you heard nothing at all. Somebody coughed.
~stage L:cry.love M:cry.love H:dance.love | And yet all of them heard it: every one of them a different song. | L? That is the one that my grandma always sang. | M? No! It is the one from the summer!
~stage H:bow.love F:bow.love L:cheer.love M:cheer.love *confetti | At the end nobody clapped for a whole minute. They waved. It was the loudest waving of all time.
H:sit.happy F:sit.happy+cocoa | The next day the voice was back. It had only been to the seaside. | H: Will we do that again? | F: Every Friday. The neighbours love that song.
= ba_drum ; Who Plays the Triangle? ; ~stage ~street ~castlehall ~classroom
H:hold.strong+guitar F:hold.strong+trumpet L:hold.strong+drum M:sit.sad | Everybody had an instrument. Guitar! Trumpet! Drum! Only {M} had a triangle.
M:hold.sad+bell H:read+book | M: And when do I play? | H: Once. At the very end. Page forty-four. | M: And before that? | H: You count.
M:sit.bored H:hold+guitar F:hold+trumpet *notes@H | {M} counted. One, two, three, four. A hundred and eleven. A hundred and twelve. Outside it became autumn.
M:look.wow L:lie.sleep H:hold+guitar F:hold.sick+trumpet *notes@H | At nine hundred and three everything went wrong. {L} fell asleep. {F} turned two pages at once. {H} did not know anymore where they were!
H:stand.shock F:stand.shock M:stand.strong | They all played something different. It sounded like a cupboard that falls down the stairs. | H? Where are we? WHERE ARE WE?
M:up.strong H:look.wow F:look.wow *notes@M | Only one knew it. One had counted. | *PING!* | It was bright and clear. Everybody looked up. | H? Of course! Page forty-four!
H:hold.laugh+guitar F:hold.laugh+trumpet L:hold.laugh+drum M:hips.proud *notes@H | They came together again, all at the same time. The last note was so beautiful that the lamp hummed along.
H:cheer M:hips.proud+bell F:cheer L:cheer | Since then, they always say in the band: | F: Loud is easy. Somebody has to count. | M: Nine hundred and four.

= ba_radio ; The Radio Has the Hiccups ; ~livingroom ~toyroom ~street
radio:stand.sick@c H F | radio: Good morning, dear *hick!* listeners! It is eight *hic!* o'clock. | F: The radio has the hiccups!
F:show+milk radio:stand.hmm@c H | F: Drink something! | radio: I run on *hic!* electricity. | H: Then hold your breath! | radio: *Hic!*
H:up.open radio:stand.bored@c F:hide | {H} hid and jumped out. | H! BOOOO! | radio: And now the *hic!* weather.
L:dance.laugh radio:stand.sick@c M:dance.laugh *notes@radio | It played music. | *La la hic! La la hic!* | Outside people stopped. | L: What a cool beat! | M: I cannot keep my feet still!
H:look.wow F:look.wow L:dance.laugh M:dance.laugh *notes@L | In the afternoon the whole street danced the hic. Two steps forwards, *hic!*, one jump. | F: They all think that it is on purpose!
radio:stand.shy@c H:sit F:sit | radio: I am so ashamed. | H: Why? Listen! They love you! | radio: But a radio must not make *hic!* mistakes!
F:hug.love radio:stand.love@c H:laugh.laugh | F: That is no mistake. That is your *hic!* | {F} stopped. | F: Oh. *Hic!* | H: Oh no. *Hic!*
`, 'band');
    world('cooks', { type: 'story', icon: '👨‍🍳', name: 'The Crazy Cooks', word: 'kitchen', colours: ['#c2410c', '#fef08a'], about: 'A pinch of salt, a bucket of pepper, and please open the windows.', cast: 'pig+chef cat+chef bear+chef mouse+chef frog+chef octopus+chef girl+chef boy+chef', sets: 'kitchen restaurant street farm shop castle garden kitchen', locals: 'cow raccoon grandma+chef sheep lion+crown snail crab man+top toaster chicken', villain: 'raccoon+chef fox+chef', things: 'spoon#f7bf2b:golden spoon, bigcake:royal cake, chili:hottest chili:1.4, pot:soup pot, book:secret cook book, bell:dinner bell', wow: 'Holy soup spoon! / Boil and trouble! / Pots and pancakes!', food: 'burnt soup, noodle mountain, pudding, spinach ice cream', towns: 'Saucepan City, Upper Crumb, Ladle Lane, Noodleton', boss: 'the head chef', job: 'cook', home: 'kitchen', crowd: 'guests' });
    episodes(`
= ck_salt ; Only a Pinch of Salt ; ~kitchen ~restaurant
H:read+book F:hold.happy+spoon pot@c | H: "Add a pinch of salt." | F: Whose pinch? | H: What do you mean? | F: Mine or the pinch of an elephant?
F:throw.happy+bucket H:look.shock pot@c | F: I will take the one in the middle. | *TRICKLE TRICKLE TRICKLE.* | H! THAT WAS THE WHOLE BUCKET!
H:eat.shock+spoon F:look.happy pot@c | {H} tasted it. {H:His} ears curled up. {H:His} tongue ran out of the kitchen. | H: Water! Water! Water!
F:throw.strong+pumpkin H:run+waterbucket pot@c | F: Potatoes help against salt! And carrots! And a pumpkin! And water! And more water!
pot@c*2 H:up.shock F:up.shock | The pot was full. They took a bigger one. Then the bathtub. Then the neighbours' wading pool.
L:beg.yum M:beg.yum pot@c*2 H:stand.sick F:stand.sick | In the evening they had soup for four hundred people. | F: What now? | *Knock, knock.* | L: It smells so good in here.
L:eat.love+bowl M:eat.love+bowl H:sit.happy F:sit.proud | They put tables on the street. All of {town} came. It was the best evening of the year.
H:stand.happy F:up.happy L:look | L: What is the secret of this soup? | They looked at each other. | H: A pinch of salt. | F: And then forty friends for each spoon.
= ck_king ; The King Only Eats White Noodles ; ~castle ~castlehall ~kitchen ~restaurant
lion:sit.bored^crown H:carry.proud+pizza F:carry.proud+cake | H: Your majesty! Eleven courses! With gold! | lion: No. | F: You have not tried it! | lion: It has a colour.
lion:sit.bored^crown H:beg F | H: What do you like, your majesty? | lion: Noodles. White. Without anything. And they must not touch.
F:look.hmm H:stand.shock lion:sit.bored^crown | F? They must not touch? | H? Each noodle on its own plate! | They needed three hundred plates.
lion:eat.sad^crown H:lie.sick F:lie.sick | The king ate the noodles. One by one. He looked very lonely.
F:sit.shy lion:look.hmm^crown H:look.shock | {F} sat down next to him. Without asking! | F: Why must they not touch? | It was very quiet in the hall.
lion:sit.sad^crown F:sit H | lion: I always eat alone. If the noodles are allowed to be together, and I am not ... that is not fair.
H:sit.happy F:sit.happy lion:sit.wow^crown | They fetched their own plates and sat down, one on the left and one on the right. Very close. | F: Now it is fair.
lion:laugh.laugh^crown H:laugh.laugh F:laugh.laugh | lion: Now you may put sauce on it. | H: Which one? | lion: The red one. No, wait. THE GREEN ONE. I am the king!
= ck_smell ; What Smells Like That? ; ~kitchen ~restaurant
H:stand.sick F:stand.sick | H: What smells like that? | F: It smells like feet. | H: Like wet dog. | F: Like wet dog with feet.
H:look.sick F:look.sick+lantern | They searched everywhere. Behind the oven. In the garbage can. Under the fridge. | F: I have found a sock! | H: Smell it! | F: Roses. That is not it.
L:run.sick M:run.sick H:beg F | The guests ran away. | L: I will come back when I have a cold! | H: Please stay! There is pudding!
cheese:hide.shy@r H:look.shock F:look.shock | Then they opened the very last cupboard. There sat a small cheese in the dark. | cheese: Please close it again. I am ashamed.
cheese:sit.sad@r H:sit.sick F:sit.sick | cheese: I was so nice and mild once. Then I was forgotten. For four years. And now nobody can stand me.
mouse:walk.love@l cheese:look.wow@r H F | Then the door opened. In came a very elegant mouse with a hat. | mouse: Mon dieu! What IS this wonderful smell?
mouse:bow.love cheese:stand.love@r H:look.wow F:look.wow *hearts@mouse | mouse: Four years? In the dark? With a bit of blue? Madame, you are a poem!
mouse:walk.love cheese:walk.love H:wave.happy F:wave.happy | They are now travelling around the world together. Very slowly. Everybody makes room for them. | F: How nice. | H: Yes. Open the window.
`, 'cooks');
    world('pets', { type: 'story', icon: '🐶', name: 'Pets in Charge', word: 'pet', colours: ['#a16207', '#fb7185'], about: 'Who is walking whom?', cast: 'dog cat hamster parrot rabbit turtle fish mouse', sets: 'livingroom bedroom kitchen garden street bathroom shop meadow', locals: 'girl boy grandma cat dog hamster snail cow parrot robotvac', villain: 'cat robotvac raccoon', things: 'ball:best ball, bone:golden bone:1.2, bell:cat bell, sock:favourite sock, pillow:softest pillow', wow: 'Holy dog biscuit! / Whiskers and walkies! / Paws and pancakes!', food: 'dog biscuits, sausage from the table, carrots, a bit of sofa', towns: 'Pawville, Basket Street, Whisker Hill, Upper Bowl', boss: 'the oldest cat', job: 'pet', home: 'livingroom', crowd: 'pets' });
    episodes(`
= pt_train ; How to Train Your Human ; ~livingroom ~garden ~kitchen ~street L=girl,grandma,woman M=boy,man,grandpa
H:sit.smug F:sit L:look | F: How do you get your human to give you food? | H: It is very easy. You have to train them. Watch.
H:beg.sad L:stand.happy F:look | H: First: big eyes. Head to the left. And now a very quiet "mmmm." | L: Oh, are you hungry, my sweet?
L:carry.happy+sausage H:eat.yum F:look.wow | *Yum!* | H: You see? That took me only two days. | F: And if they do not understand?
F:beg.hmm M:look.hmm H:sit | F: Mmmm. | M: Do you need the toilet? | H: No, no. Head more to the left. | F: Mmmmmm!
H:show.happy+ball F:look | H: Then the ball. You put it down in front of them. They throw it away. You bring it back. They throw it away again. | F: Why? | H: They like it.
H:lie.sick F:sit.shy L:throw.laugh+ball | F: And who is training whom? | {H} wanted to answer. But then somebody threw the ball. | H: One moment! I will be right back!
L:cry H:look.hmm F:look | In the evening the human sat there and was sad. Nobody had said "sit." Nobody had said "big eyes."
H:hug.love L:hug.love F:hug.love | {H} put {H:his} head on the knee. {F}, too. | F? Is that a trick as well? | H? No. That one you do not have to learn.
= pt_vet ; I Am Not Sick ; ~livingroom ~bathroom ~street L=girl,woman,sister
L:show.happy+suitcase H:look.hmm F | L: Come on, we are going for a little trip! | H? She is smiling too much. | F? And she has the box. | H! THE VET!
H:run.shock F:run.shock L:run | *PATTER PATTER!* | Under the sofa! Behind the curtain! Into the washing machine! | H? Not that one. Never again that one.
H:hide.blank L:look.hmm F:hide | L: Where are you? | {H} stood between the pillows and was a pillow. {H:He} was a very good pillow. | L: Since when do our pillows breathe?
~hospital owl:stand.happy^nurse H:sit.scared L:stand | owl: So, where does it hurt? | H! NOWHERE! I AM AS FIT AS A FIDDLE! LOOK, I CAN JUMP!
~hospital H:jump.sick owl:look.hmm^nurse F:sit | *Hop, hop, ow.* | owl: And what was that? | H: That was my foot. It says "ow" sometimes. That is its hobby.
~hospital owl:hold.happy^nurse+screw H:look.wow F | owl: Here. That was in your paw. A small screw. | It was very quiet. | H: That is all? | owl: That is all.
~hospital H:up.wow owl:show.happy^nurse+cookie F:look.yum | H: It does not hurt anymore! | owl: And brave pets get a dog biscuit. | F! OW! MY FOOT! AND MY EAR! AND MY TAIL!
F:beg.happy H:laugh.laugh L:laugh.laugh | On the next day {F} sat in the box. All alone. With {F:his} toothbrush. | F: Shall we go? I am feeling very sick. It is a two-biscuit sickness.

= pt_moon ; The Goldfish Goes for a Walk ; ~livingroom ~street ~garden ~kitchen
fish:sit.sad@c H F | fish: Where do you go every day? | H: For a walk! Trees, meadows, other dogs' ... letters. | fish: I have only ever seen the wall. And the lamp.
H:think F:think fish:look@c | F: We could take you with us! | fish: I need water. | H: And we need a plan.
H:pull.strong cart@c*1.3 fish:sit.wow@cart F:push.strong | They put the glass on a cart. They tied it down with a sock. | F: Ready? | fish! READY! | *Rumble, rumble, splosh.*
~garden fish:look.love@c H:show F:show | fish: What is that? It is so high! | H: That is grass. And that is a snail. | fish: SO FAST!
~street fish:up.love@c H:sit F:sit | They saw a bus. They saw a balloon. They saw a man who had lost his hat. | fish: That is better than the lamp.
~meadow fish:look.wow@c H:sit F:sit !night | In the evening they sat on the hill. The stars came out. They were in the sky, and they were in the glass, too. | fish: I am swimming between the stars.
fish:sit.love@c H:lie.sleep F:lie.sleep !night | At home the goldfish told the lamp everything. The lamp listened. | fish: And the grass ... is GREEN. All of it!
H:pull.happy cart@c*1.3 fish:sit.cool@cart F:push.happy | Now they go every day. | fish: To the left! There is a dog who has not greeted me yet!
`, 'pets');
    world('sky', { type: 'story', icon: '☁️', name: 'Above the Clouds', word: 'cloud', colours: ['#0284c7', '#fecdd3'], about: 'Soft floors, wet neighbours, and a moon that needs a vacation.', cast: 'bluebird sheep cloud owl bat butterfly pig+goggles cat+goggles', sets: 'clouds sky platforms clouds mountain sky village space', locals: 'cloud raincloud moon star sheep eagle airballoon seagull ladybug dragon', villain: 'raincloud eagle crow', things: 'star:brightest star, moon:spare moon, bell:sky bell, feather:golden feather:1.3, rainbow:smallest rainbow, balloon:highest balloon', wow: 'Holy cumulus! / Thunder and thimbles! / Fluff and feathers!', food: 'cotton candy, rain soup, star cookies, sun toast', towns: 'Cloud Seven, Upper Sky, Drizzleton, Silver Lining', boss: 'the old wind', job: 'cloud maker', home: 'clouds', crowd: 'sky people' });
    episodes(`
= sk_rain ; The Cloud That Could Not Cry ; ~clouds ~sky ~platforms
raincloud:sit.sick@c*1.3 H F | raincloud: I am so full! It must come out! But I cannot! | H: What must come out? | raincloud: The rain!
raincloud:up.sick@c*1.3 H:look F:look | It pressed. It turned red. It turned blue. | *Plip.* | One drop. | raincloud: That was all.
F:cry H:cry raincloud:look.hmm@c*1.3 *tears@F | F: We will show you! You must think of something sad! A lost teddy! An empty ice cream cone! | Now {H} and {F} cried. The cloud did not.
H:hold+onion raincloud:look@c*1.3 F:stand | They tried onions. They tried sad songs. They told the end of the book with the dog. | raincloud: I am sorry. It is a nice book.
~meadow flower:stand.sick cow:stand.sick H:look.sad | Below everything was dry. The flowers hung their heads. | cow: Please.
F:tickle.laugh raincloud:laugh.laugh@c*1.3 H:up.laugh | Then {F} slipped, and fell against the tummy of the cloud. | raincloud! HEE HEE! NOT THERE! HA HA HA! | *Plip. Plip. Plip, plip, plip!*
raincloud:laugh.laugh@c*1.3 H:laugh.laugh F:laugh.laugh !rain | F! IT IS TICKLISH! | It laughed until the tears came. It laughed over the fields. It laughed over the whole land!
~meadow flower:dance.laugh cow:dance.laugh H:wave.happy !rain | Since then the people there say: "It is raining." But the flowers know better. | -: Somebody is being tickled up there.
= sk_moon ; The Moon Wants a Day Off ; ~clouds ~sky ~platforms ~mountain
moon:sit.sick@c H F !night | moon: I am tired. I have been working every night for four billion years. I have never been to the beach.
F:up.happy moon:look.wow@c H !night | F: Then go! We will take over! | H: {F}! We cannot be the moon! | F: It only hangs there! How hard can it be?
F:float.happy+lampthing@up H:hold.strong+rope !night | They hung {F} up with a lamp. | F: Do I shine? | H: A bit more to the left! Now you are over the wrong village!
wolf:up.sad F:float.shy+lampthing@up H !night | Below a wolf looked up. He wanted to howl. | wolf: Aroo ... no. I cannot howl at that. It is waving.
owl:fly.shock F:float.sick+lampthing@up H:hold.sick+rope !night | owl: The sea is asking when it may come back! It has been at low tide for two hours! | F: How do you do high tide? | H: Pull!
F:float.sick+lampthing@up H:sit.sick !night | It was cold. It was lonely. Everybody slept. | F: {H}? Are you still there? | H: Yes. | F: Good. I only wanted to ask.
~beach moon:lie.cool@c crab:look.wow H F !night | And the moon? He lay on the beach and was astonished. | moon: So this is what it looks like when somebody shines! I have only ever seen it from behind!
moon:up.love@c H:cheer F:cheer !night | On the next evening he hung there again. He shone much more than usual. | moon: You know what? They really do look up. I never noticed. | F: I waved to all of them.

= sk_lost ; The Lost Star ; ~clouds ~sky ~mountain
star:cry@c*0.8 H F !night | On a cloud sat a small star and sobbed. | star: I fell down! I only wanted to be a shooting star. Now I do not know where my place is!
H:up F:up star:look@c*0.8 !night !stardust | They looked up. There were thousands and thousands of stars. | F: That will take a while.
F:carry.happy+star H:look !night !stardust | F: Here is a gap! | -! OCCUPIED! I AM JUST ON A BREAK! | F: And there? | -: That is my handbag.
star:sit.sad@c*0.8 H:sit F:sit !night | star: Maybe nobody misses me. I was very small. I was at the back on the left.
~village kid:up.hmm grandma:look !night | Far below a child stood at the window. | kid: Grandma? The Little Bear has lost a toe. | grandma: Nobody but you would ever notice that.
star:up.wow@c H:up.happy F:up.happy !night | H! DID YOU HEAR THAT? THE LITTLE BEAR! | star! MY BEAR! HE IS TICKLISH ON THAT FOOT!
star:fly.laugh@up H:throw.strong F:cheer !night | They threw it as high as they could. | *Whoooosh ... ping!* | It fit exactly. The bear giggled.
~village kid:wave.love star@up grandma:hug !night | kid: There it is again. | It twinkled twice. Very quickly. Only for her. | kid: Good night, toe.
`, 'sky');
    world('museum', { type: 'story', icon: '🏛️', name: 'Museum at Midnight', word: 'museum', colours: ['#44403c', '#f0abfc'], about: 'At twelve o\'clock the mammoth sneezes.', cast: 'mouse+police cat+police owl+police dog+police fox+police girl+police boy+police bear+police', sets: 'museum museum castlehall pyramids library museum city dungeon', locals: 'dino mummy pig+knight skeleton monkey elephant ghost robot cat+pharaoh lion+crown', villain: 'raccoon+top cat+top fox+top', things: 'crown:queen crown, gem:blue diamond, key:museum key, clock:midnight clock, bigegg:dinosaur egg, sword:old sword', wow: 'Holy glass case! / Dust and dinosaurs! / Ding dong midnight!', food: 'dust cookies, night watch sandwich, old bread, cold coffee cake', towns: 'Old Town, Dustbury, Marble Corner, Upper Gallery', boss: 'the museum director', job: 'night guard', home: 'museum', crowd: 'statues' });
    episodes(`
= mu_guard ; The First Night on Duty ; ~museum
H:stand.proud^police+lantern F:stand.shy !night | H: Our first night as guards! What could go wrong? Everything in here has been dead for a thousand years!
clock@b*2 H:look.hmm^police+lantern F:scared !night | *DING. DONG.* | Twelve o'clock. | F: {H}? The dinosaur is not standing there anymore. | H: Which dinosaur?
dino:stand.happy*1.4 H:jump.shock^police F:jump.shock !night | dino: The new ones! Finally! Does one of you have a ball? | H! AAAAAH! | F! AAAAAH! ... A ball?
mummy:walk.sick pig:walk.happy^knight H:hide.shock^police F:look.wow !night | From everywhere they came. The mummy. The knight. A stuffed owl. A very old vase with feet.
mummy:stand.bored dino:sit*1.2 F:sit H:stand.shy^police !night | mummy: Do you know how boring it is? The whole day: "Do not touch." "Do not touch." Nobody has touched me for three thousand years.
H:hug.shy^police mummy:hug.love F:cheer dino:cheer*1.2 !night | {H} thought for a moment. Then {H:he} put {H:his} arms around the mummy. There was a lot of dust. | mummy: Oh. OH. That is what I was wrapped up for.
dino:kick.laugh*1.2 ball@r H:kick.laugh^police F:cheer pig:slip.laugh^knight !night | They played soccer in the big hall until the sky became light. The goals were two pharaohs.
H:stand.cool^police F:stand.cool dino:stand.cool*1.4@far L:look.hmm !morning | In the morning everything stood in its place. | L: Did anything happen? | H: Nothing at all. | L: And why is the dinosaur wearing a soccer shirt?
= mu_paint ; The Lady in the Picture Is Bored ; ~museum ~castlehall
cow:sit.bored^crown H:look+lantern F:look !night | In a golden frame sat a lady. | cow: Four hundred years. Always smiling. Do you know how my cheeks hurt?
H:look.shock F:beg cow:up.hmm^crown !night | F: Then come out! | cow: Can I do that? | F: I do not know. Has anybody ever tried?
cow:climb.wow^crown H:pull.strong F:pull.strong !night | *Pop!* | She stood on the carpet. She smelled of oil paint. | cow: Oh! I have feet! I always wondered!
cow:run.laugh^crown H:run F:run !night | She slid down the banister. She tried on the helmet of a knight. She ate {F}'s sandwich. | cow: It is EVEN BETTER THAN FRUIT ON A PLATE!
H:look.shock+clock F:look.shock cow:stand.shock^crown !morning | H: It is getting light! You have to go back! | cow: But I cannot remember how I sat! Left leg over right?
cow:sit.laugh^crown+sandwich H:scared F:hide !morning | The key turned in the lock. She jumped into the frame. | *Clap.* | It was just in time.
L:look.wow M:look.wow cow:sit.laugh^crown+sandwich | The people stood in front of it for a long time. | L: Did she always laugh like that? | M: And did she always have a sandwich?
H:sit.smug F:sit.smug cow:sit.wink^crown | It became the most famous picture in the world. Nobody knows why she looks so happy. Only two know it. And on Fridays they bring her mustard.

= mu_thief ; The Thief Who Got Stuck ; ~museum
raccoon:sneak.evil^top H:sit.sleep^police F:sit.sleep !night | At one o'clock a thief climbed in through the window. | raccoon? Two guards asleep. This will be easy.
raccoon:look.love^top gem@c !night | raccoon? There it is! The blue diamond! | He stretched out his hand. Somebody cleared his throat.
skeleton:hips.angry raccoon:jump.shock^top !night | skeleton: Do you have a ticket? | raccoon! AAAAH! | skeleton: Five coins. Children pay half.
raccoon:run.shock^top mummy:up.happy !night | He ran to the left. There stood the mummy. | mummy: A visitor! Shall I show you my bandages? It takes only four hours!
raccoon:run.shock^top dino:cheer.happy*1.3 !night | He ran to the right. There stood the dinosaur. | dino: Do you want to play fetch? You are the stick!
raccoon:cry^top H:look.wow^police F:look.wow *sweat@raccoon !night | raccoon! GUARDS! HELP! PLEASE CATCH ME! | {H} and {F} rubbed their eyes.
raccoon:beg^top H:hips^police F:write+book !night | raccoon: Take me with you! To the prison! It is quiet there! | F: First you pay for the ticket.
raccoon:sit.shy^top skeleton:sit.happy H:sit^police F:sit !night | Now he comes every first Tuesday. With a ticket. He listens to the four hours of bandages. | raccoon: It is getting exciting. We are at the left knee.
`, 'museum');
    world('pirates', { type: 'story', icon: '🏴‍☠️', name: 'Pirates!', word: 'pirate', colours: ['#1e3a8a', '#f59e0b'], about: 'Ships, treasure, and a parrot who knows it better.', cast: 'cat+pirate dog+pirate parrot fox+pirate bear+pirate mouse+pirate boy+pirate girl+pirate', sets: 'shipdeck island beach sea cave underwater jungle fort', locals: 'parrot crab octopus monkey turtle shark seagull pig+pirate whale skeleton+pirate', villain: 'skeleton+pirate shark crocodile+pirate', things: 'chest:treasure chest, map#f0d9a0:treasure map, telescope#f7bf2b:golden telescope, crown:pirate crown, coin:lucky coin:1.4, bone:captain bone', wow: 'Shiver my timbers! / Blistering barnacles! / Ahoy and oh boy!', food: 'ship cookie, coconut, fish soup, seaweed roll', towns: 'Port Wobble, Anchor Bay, Rum Cake Harbour, Hook Town', boss: 'the harbour master', job: 'captain', home: 'shipdeck', crowd: 'pirates' });
    episodes(`
= pi_left ; Which Way Is Port? ; ~shipdeck
H:up.open F:run.dizzy | H! EVERYBODY TO PORT! | F: Where is port? | H: Left! | F: Whose left?
F:run.sick H:stand.shock parrot:laugh.laugh@ru | {F} ran to the right. The ship leaned to the right. The soup leaned to the right, too. | *SPLASH!*
H:hips.angry F:stand.shy | H: Left is where the thumb is on the right! No ... the other way round! Look!
F:look.hmm H:show.shock | They both looked at their hands. | F: I have a thumb on both. | H: Me, too. That was never explained to me.
parrot:up.smug H:stand.shy F:stand.shy | parrot: Ha ha ha! The captain does not know left! THE CAPTAIN DOES NOT KNOW LEFT!
H:think *idea@H F:look | H: From today on there is a new rule! Left is called BANANA. Right is called CHEESE. | {H:He} hung up one of each.
H:up.strong F:run.happy | H! EVERYBODY TO BANANA! | {F} ran. And it was right. I mean: it was left.
F:lie.sick H:hips.shock | It went well for two days. | H! EVERYBODY TO CHEESE! | F: There is no more cheese. | H: Where is it? | F: ... In the middle.
= pi_plank ; Walk the Plank ; ~shipdeck
V:up.evil H:stand.shock F:stand.shock | V: You have eaten my last cookie! You will walk the plank! | F: Is there something at the end of the plank? | V: Yes. The sea.
F:balance.scared H:beg V:laugh.evil | {F} walked. One step. Two steps. The plank creaked. | F: It is very wobbly. | V: THAT IS THE POINT!
F:jump.wow V:stand.shock H | F: Oh! It is bouncy! | *BOING!* | F: {H}! It is bouncy!
F:jump.laugh@up H:cheer V:stand.blank | *BOING! BOING! BOING!* | F! LOOK! NO HANDS!
~sea F:flip.laugh@up shark:look.wow@r | *SPLASH!* | A shark looked out of the water. | shark: Nine points. The feet were not together.
F:run.laugh H:run.laugh V:stand.shock | F! AGAIN! | H! ME, TOO! | All of them stood in line. Even the cook. Even the prisoners.
V:hips.angry H:laugh.laugh F:cheer | V: STOP! This is a PUNISHMENT! | F: Can I be punished three more times? Please?
V:jump.laugh@up H:cheer F:cheer | In the evening, when nobody was looking, {V} tried it, too. | *BOING!* | V! WHEEE! | V: ... Nobody has seen that.
= pi_parrot ; X Marks the Sandwich ; ~island ~beach ~jungle
H:look+map F:dig.strong+shovel | H: Ten steps to the palm tree. Then dig! | F: How deep? | H: Until it goes "clonk"!
F:dig.sick+shovel H:look | They dug the whole morning. The hole got deeper. {F} got smaller. | *Clonk!* | F! CLONK! I HAVE A CLONK!
chest@c H:cheer F:cheer | A chest! Old, heavy and with a lock like a lion! | H: Gold! | F: Jewels!
openchest@c H:look.blank F:look.happy | In it lay a sandwich. With cheese. It was four hundred years old. | F: Look, it even has a little flag.
H:cry F:sit.happy+sandwich | H: Four hundred years! And three ships sank because of it! For a SANDWICH! | F: It must have been a very good one.
parrot:look.smug@ru H:look F:look | parrot: Captain Greybeard was always hungry. He buried his lunch so that the crew would not eat it. | H: How do you know that? | parrot: I WAS the crew.
F:show.happy+sandwich seagull:look.love H | A seagull landed. It looked at the sandwich. It had tears in its eyes. | seagull: Vintage cheese ...
seagull:eat.love H:look.wow F:look.wow *coins@seagull | It paid with a whole bag of gold. It had found it in the sea and never known what it was good for. | F: You see? Treasure is what somebody else likes.
`, 'pirates');
    world('space', { type: 'story', icon: '🚀', name: 'Space Trips', word: 'space', colours: ['#1e1b4b', '#38bdf8'], about: 'Planets, aliens, and soup that floats away.', cast: 'cat+space dog+space monkey+space boy+space girl+space robot pig+space mouse+space', sets: 'spaceship moon mars alienland space spaceship moon lab alienland', locals: 'alien robot star alien+cap monster ghost alien+chef sheep octopus rocket', villain: 'alien+crown robot monster', things: 'star:falling star, rocket:tiny rocket, gem#b36ff0:moon crystal, meteor:lucky meteor:1.3, battery:star battery', wow: 'Holy black hole! / Flying saucers! / Great galaxies!', food: 'star soup, moon cheese, space noodles, rocket salad', towns: 'Moonville, Port Saturn, Star City, Little Orbit', boss: 'the space president', job: 'astronaut', home: 'spaceship', crowd: 'space people' });
    episodes(`
= sp_soup ; Catch the Soup! ; ~spaceship ~space
F:hold.happy+soup H:stand | F: Lunch is ready! Soup with little stars! | H: Is the artificial gravity on? | F: The what?
F:float.shock H:float.shock *bubbles@F | The soup got up. It left the bowl. It floated through the room, round and red. | F! MY SOUP IS RUNNING AWAY!
H:float.open F:float.open | H! OPEN YOUR MOUTH! CATCH IT! | They swam after it and snapped like two fish.
F:float.yum H:float.shy | F: Got one! Tomato! | H: Got one! ... Button. That was a button.
H:float.shock robot:stand.shock@r F | The biggest drop floated straight to the computer. | robot: Warning. Warning. Soup is approaching.
robot:look.dizzy@r F:float.shock H | *BZZZT!* | robot: Mmm. Basil. New course: Italy.
H:push.strong F:float.scared robot:sing.happy@r | robot: O sole mio! | H! WE ARE FLYING BACK TO EARTH! PULL THE LEVER! | F: Which one? | H! ANY ONE!
H:sit.dizzy F:sit.dizzy | *FLUMP.* | Gravity was on again. So was everything else. The soup was on their heads. The noodles hung from their ears.
F:hold+sandwich H:look.hmm robot:stand.sad@r | From that day on there were only sandwiches. | robot: Is there really no soup today? Not even a drop?

= sp_planet ; The Planet the Size of a Soccer Ball ; ~space ~moon ~alienland
H:look+telescope F:stand | H: A new planet! Nobody has ever seen it before! We will land! | F: How big is it? | H: Hm. Not very.
H:stand.wow@l F:balance.wow@r football@c*1.6 | It was as big as a soccer ball. They could only stand on it one after the other.
football@c*1.6 alien:stand.happy*0.25@football H:look.wow@l F:look.wow@r | On it lived somebody. He was as big as a thumb, and he had a tiny broom. | alien: Good day! Have you wiped your feet?
alien:show.proud*0.25@football football@c*1.6 H@l F@r | alien: This is my planet! Here is north. Here is south. Between them I have a bench. | It was a match with two pins.
F:look.sad@r alien:stand.happy*0.25@football football@c*1.6 H@l | F: Are you not lonely here? | alien: Why? I see the sunrise sixty times a day. I only have to turn around.
H:hold.shy+cookie alien:look.shock*0.25@football football@c*1.6 F@r | H: We have brought you something. A cookie. | It was twice as big as his house.
alien:up.love*0.3@cookie cookie@c*2 H:cheer@l F:cheer@r | alien: A MOON! I have always wished for a moon! | They let the cookie go. It began to circle around the planet, quite slowly.
H:float.happy F:float.happy football@far cookie@rfar | On all maps there is a new sign now: "Planet Soccer Ball. One moon. Chocolate chips." | F: From time to time he takes a bite. That is why it gets thinner.
= sp_horn ; Who Is Honking There? ; ~spaceship ~space
H:sit.cool F:sit.sleep | They flew through space. It was dark. It was quiet. For three weeks they had not met anybody. | *HOOONK!*
H:jump.shock F:jump.shock | F: Somebody honks! | H: In space nobody can honk! There is no air! | *HOOOOOONK!*
ufo:stand.angry@r*1.3 H:look.shock F:look | Behind them a flying saucer was blinking. | -: Are you asleep up there? The light is green!
H:stand.hmm F:stand.hmm | They looked. And really: between two stars hung a tiny traffic light. | H: How long has it been here? | F: And who put it up?
turtle:stand.shy^space@r H:look.wow F:look.wow | A turtle in a space suit held it in its hand. | turtle: Me. So that they do not all rush past. I like it when somebody stops.
H:float.happy F:wave.happy turtle:cry.love^space@r | H: We will stop! | F: We have all the time in the world! | They turned off the engine. It got so quiet that you could hear the stars.
ufo:stand.shy@r*1.2 turtle:show.happy^space H:sit F:sit | The flying saucer stopped as well. And one more. They told each other jokes until the light had turned red eleven times.
turtle:wave.love^space@c H:wave F:wave | Since then there is a jam there every evening. | -: HOOONK! | It is the nicest jam in the whole universe.
`, 'space');
    world('knights', { type: 'story', icon: '🏰', name: 'Knights and Dragons', word: 'knight', colours: ['#7f1d1d', '#fbbf24'], about: 'Rusty armour, polite dragons, and a very long staircase.', cast: 'pig+knight fox+knight frog+crown cat+knight bear+knight girl+knight boy+knight mouse+knight', sets: 'castle castlehall dungeon village darkforest cave mountain meadow', locals: 'dragon horse owl+wizard lion+crown cat+witch goat mouse+knight troll skeleton sheep', villain: 'dragon troll fox+wizard', things: 'sword#f7bf2b:golden sword, shield:magic shield, crown:royal crown, key:castle key, trophy:holy cup, candle:eternal candle', wow: 'By my rusty helmet! / Holy drawbridge! / Dragons and dumplings!', food: 'roast apple, castle stew, honey bread, dragon toast', towns: 'Castle Crumble, Upper Moat, Dragonbury, Kingsnap', boss: 'the king', job: 'knight', home: 'castle', crowd: 'castle people' });
    episodes(`
= kn_rust ; The Knight Who Was Stuck ; ~castle ~village ~meadow ~castlehall
L:stand.sick^knight H F | L: Help! I am stuck in my armour! It rained yesterday, and now I am rusty! | He could only move his nose.
H:pull.strong L:stand.shock^knight F:pull.strong | They pulled at his left arm. | *Squeeeak!* | Now his arm pointed up. | L: That is even worse. Now everybody waves back.
F:up.happy+soup H:stand.hmm L:stand.hmm^knight *idea@F | F: We need oil! | H: We have none. | F: We have soup! Soup is oil with carrots!
F:throw+soup L:stand.shock^knight H:look *splash@L | *SPLASH!* | L: Now I am stuck, and I smell of leek.
goat:eat.love L:tickle.laugh^knight H:look.wow | A goat came along and began to lick him. | L! HEE HEE HEE! NOT THERE! HEE HEE! | He laughed so much that he shook. He rattled. He came loose!
L:dance.happy^knight goat:stand H:cheer F:cheer | *CRACK! CLING! CLONG!* | L: I can move! I can dance! I can scratch my back!
L:walk.proud^knight goat:walk.happy^knight H:wave F:wave | Since then the knight always rides with a goat. In every battle he smells of soup. All enemies get hungry and go home.

= kn_stairs ; The Tower With Nine Hundred Steps ; ~castle ~castlehall
H:up.wow F:look.wow tower@b*2 | -! HELP! SAVE ME! I AM UP HERE! | From the highest window of the tower waved a long, long scarf. | H! WE ARE COMING!
~castlehall H:run.strong F:run | One hundred steps. Two hundred steps. | F: How ... many ... are there? | H: Nine ... hundred.
~castlehall F:lie.sick H:climb.sick | At step four hundred {F} lay down. | F: Save her ... without me. Tell her ... I was ... thin.
~castlehall H:push.sick F:sit.sleep | {H} pushed {F}. Step by step. | F: More to the left. | H: Be ... quiet.
sheep:stand.happy^crown H:faint F:lie.dizzy | At the top stood a sheep with a crown. | sheep: Oh, how nice! Did you bring the milk? | H: The ... milk?
sheep:hips.hmm^crown H:sit.shock F:sit.shock | sheep: I called "Save me ... some milk"! Did you not hear the rest? The wind is so loud up here.
F:show.shy+milk sheep:cheer.happy^crown H:look.blank | F: I do have milk. | H: You carried MILK? Nine hundred steps? And I carried YOU? | F: That is teamwork.
~castle H:slip.laugh F:slip.laugh sheep:slip.laugh^crown | Then the sheep showed them the way down. | sheep: Down the banister! | *WHOOOOSH!* | F! LET US GO UP AGAIN!

= kn_dragon ; The Dragon Has a Guest Book ; ~cave ~mountain ~darkforest
H:up.open^knight F:hide dragon:look.hmm*1.4@r | H! COME OUT, DRAGON, AND FIGHT! | dragon: Do you have an appointment?
dragon:read+book*1.4@r H:stand.hmm F | dragon: Let me see. Sir Bruno at ten. Lady Ida at eleven. You are not on the list. Is it urgent?
H:stand.shy dragon:sit.happy*1.4@r F:sit | H: It is ... my first dragon. | dragon: Oh, how sweet! Then sit down. Tea? You look cold in that tin.
dragon:show.happy*1.4+photo@r H:look F:look | dragon: Here I am with Sir Otto. Here with the seven brothers. Lovely people. They all wanted to fight. They all stayed for dinner.
F:eat.yum+cookie dragon:stand.happy*1.4@r H:hips.hmm | H: But I have to tell them at home that I have beaten you! | dragon: At what? | H: I do not know. At something.
H:sit.think dragon:sit.think*1.3@r F:sit cube@c | So they played. Chess: dragon. Cards: dragon. Then they got out a twisty cube. | *Click clack click.*
H:up.wow+cube dragon:look.shock*1.3@r F:cheer | H! SOLVED! | dragon: Beaten! At last! Do you know how long I have waited for this? It gets boring if you always win!
dragon:write.happy*1.4@r H:cheer^knight F:cheer | The dragon wrote it in the guest book, with a golden pen: "BEATEN BY {H}. VERY NICE VISIT." | dragon: Same time next week?
`, 'knights');
    world('detective', { type: 'story', icon: '🔍', name: 'The Clue Club', word: 'detective', colours: ['#334155', '#eab308'], about: 'Footprints, crumbs, and one very obvious suspect.', cast: 'dog+detective cat+detective owl+detective mouse+detective fox+detective girl+detective boy+detective duck+detective', sets: 'city street museum library village station hospital hauntedhouse', locals: 'cow raccoon grandma pig+chef penguin crow sheep woman+police man+top cat', villain: 'raccoon crow fox+top', things: 'magnifier#f7bf2b:golden magnifier, gem:blue diamond, bell:silver bell, crown:museum crown, clock:old clock', wow: 'Elementary! / Great galloping clues! / Holy magnifier!', food: 'cheese sandwich, crumb cake, tomato soup, licorice', towns: 'Clueville, Foggy Town, Mystery Lane, Whodunnit', boss: 'the chief', job: 'detective', home: 'city', crowd: 'suspects' });
    episodes(`
= de_glasses ; The Case of the Missing Glasses ; ~city ~street ~village ~library
owl:cry H:stand^detective F | owl: My glasses are gone! Stolen! Without them I cannot see who stole them!
H:look+magnifier^detective F:write+book | H: When did you see them last? | owl: Through them, this morning. | H: Interesting.
F:look owl:sit.sad H:walk^detective | They looked under the table, in the fridge, and in the mailbox. They found three spoons and a hamster. | F: Not ours.
H:point^detective cow:up.shock F | H! YOU! WHAT IS THAT ON YOUR FACE? | cow: That is my nose. | H: Can you prove it?
H:sit.sick F:look.hmm owl:sit.sad | After four hours they had asked all the people of the town. | H: It is the perfect crime. | F: {H}? Look at the owl. Look higher.
owl:stand.hmm H:look.blank F:point | The glasses sat on the owl's head. Between the ears. The whole time. | owl: Why are you all looking at me like that?
H:tiptoe F:stand owl:look | H? If we tell her, she will be ashamed. | F? I will do it. | {F} took the glasses down very quietly, and threw them behind a bush.
F:show.happy owl:cheer.love H:hips^detective | F! FOUND! They were in the bush! A bird must have borrowed them! | owl: You are the best detectives in the world! | H? Case closed.
= de_shadow ; Follow That Man! ; ~city ~street ~station
H:hide^detective F:hide fox:walk.cool^top@rr | H? There! The man with the big bag! He looks suspicious! | F? Because of the bag? | H? Because he looks so unsuspicious!
H:sneak^detective F:sneak fox:walk^top@rr | They crept behind him. When he stopped, they stopped. When he looked around, they were a tree. | F? I am a birch.
F:read.blank+book fox:look.hmm^top@r H:read.blank+book^detective | They hid behind books. {F} held the book upside down. | fox: Good morning. Is it a good one? | F: Very ... upside down.
fox:walk.scared^top H:sneak^detective F:sneak | He walked faster. They walked faster. He took the bus. They took the bus. He got off again. | H? He has something to hide!
fox:up.scared^top H:up.strong^detective F | At the end of a dark street he turned around. | fox! WHAT DO YOU WANT FROM ME? | H! WHAT IS IN THE BAG?
fox:show.shy^top H:look.hmm F:look | fox: Slippers. I have been working since six. I want to go home. But I cannot go home while two strange people follow me!
H:stand.shy^detective F:stand.shy fox:stand.sad^top | It was very quiet. | H: We thought that you were a thief. | fox: And I thought that YOU were thieves. I have walked past my house four times.
fox:sit.happy H:eat F:eat | In the end he made them dinner. He wore his slippers. | F: They are nice slippers. | H? Suspiciously nice.

= de_who ; Who Ate the Evidence? ; ~museum ~city ~library ~station
H:show^detective F:stand.happy cake@c | H: This cake is evidence! The thief left a finger mark in the cream. Nobody touches it! | F: Understood!
H:walk^detective F:look.love cake@c | {H} went to get the magnifier. It took two minutes. The cake smelled of vanilla.
H:look.shock^detective F:stand.blank | H: Where is the evidence? | F: What evidence? | *Burp.*
H:hips.angry^detective F:stand.shy | H: {F}! | F: It could have been anybody! There are bad people in the world! | There was cream on {F:his} nose.
H:think^detective F:sit.scared | H: Then we have a new case: Who ate the evidence? | F: That one is difficult. I would close it at once.
H:point^detective F:cry | H: The thief is small. The thief is always hungry. The thief stands in front of me and has cream on the nose. | F! I CONFESS! IT WAS SO CREAMY!
raccoon:look.wow H:stand.wow^detective F | Then somebody came through the door. | raccoon: I smell vanilla! That was MY cake that I stole! | H: Aha! | raccoon: ... Oh.
H:hug.happy^detective F:hips.proud raccoon:sit.sad | H: {F}! You have caught the thief! | F: With my tummy. It is my most important tool.
`, 'detective');
    world('heroes', { type: 'story', icon: '🦸', name: 'Super Silly Heroes', word: 'superhero', colours: ['#dc2626', '#2563eb'], about: 'Capes, strange powers, and somebody who saves the day by accident.', cast: 'dog+cape cat+cape hamster+cape pig+cape girl+cape boy+cape frog+cape chicken+cape', sets: 'city street sky city factory stadium lab classroom', locals: 'grandma cow man+police sheep bluebird robot penguin turtle+cape worm+cape pig', villain: 'octopus robot raccoon+top cat+top', things: 'medal:hero medal, bolt:bottled lightning:1.2, magnet:super magnet, trophy:hero cup, bell:alarm bell', wow: 'Up, up and oops! / Holy cape! / Super duper!', food: 'power pancakes, banana, hero sandwich, spinach pizza', towns: 'Hero City, Capeville, Metropopolis, Boomtown', boss: 'the mayor', job: 'superhero', home: 'city', crowd: 'citizens' });
    episodes(`
= he_power ; The Strangest Superpower ; ~city ~street ~stadium
turtle:hips.proud H F:stand | turtle: I can see through walls! What can you do? | H: I can jump over a house! | They all looked at {F}.
F:stand.shy H turtle | F: I can ... tell what everybody had for breakfast. | It was very quiet. | turtle: That is a superpower?
F:think turtle:stand.shock H:look | F: You: lettuce. With a slug. | turtle: ... There was a SLUG on it?
grandma:run.shock H F | grandma! HELP! My house! Somebody is in there! He says that he is my grandson! There are TWO of them!
dog:beg.sad@l*1 dog:beg.sad@r H:look.hmm F:look | Two grandsons stood there. Exactly the same. The same shirt. The same teeth. | -: I am the real one! | -: No, I am!
H:shrug turtle:look.sick F | {H} could jump over both of them. That did not help. The turtle could see through them. That was a bit disgusting.
F:stand.smug dog:stand.happy@l dog:stand.shock@r | F: The left one had pancakes. By grandma, with too much salt. The right one had ... a battery. | It was very quiet. | -: Bzzt?
robot:run.shock H:cheer grandma:hug.love F:hips.proud | A robot! He ran away and lost two screws. | grandma: What do you mean, TOO MUCH salt? | F: Exactly as much as it needs!

= he_cape ; The Cape Was Too Long ; ~city ~street ~sky
H:hips.proud F:hips.proud | F: Look at my new cape! It is three metres long! The longer the cape, the bigger the hero!
F:slip.shock H:look.shock *stars@F | *RRRIP!* | {F} stepped on it. | F: That was on purpose.
cow:slip.shock F:walk.proud H:run | A cow stepped on it. A bus stepped on it. {F} walked on and dragged half of the market along.
F:fly.shock H:look.shock cow:sit.dizzy | Then the cape got caught in the door of a bus. | F! {H}! I CAN FLY! BUT ONLY BACKWARDS!
~sky F:fly.shock H:fly.strong | The bus went over the bridge. {F} went under it. | H! HOLD ON! | F! THE BUS IS HOLDING ON TO ME!
raccoon:run.evil+moneybag@l F:fly.shock H:fly | At the same moment a thief ran out of the bank. He looked back. He did not look forward. | *FLUMP!*
raccoon:sit.dizzy H:look.wow F:sit.dizzy blanket@c*1.6 | He was wrapped up in three metres of cape like a sausage in a roll. | raccoon! LET ME OUT! IT SMELLS LIKE FISH IN HERE!
F:hips.proud H:shrug L:cheer M:cheer | F: As planned. | Now {F} wears a very small cape. It is as big as a napkin. | F: It IS a napkin.
= he_day ; Nobody Needs Saving Today ; ~city ~street
H:look F:sit.bored | H: Is anybody in danger? | F: No. | H: And now? | F: Still not.
H:up.happy grandma:stand.hmm F | H: Can I carry you across the street? | grandma: I live here, dear. On this side.
H:run.strong cow:stand.shock F:run | H! A CAT IN THE TREE! | They fetched it down. The cat went up again. It lived there.
H:sit.sad F:sit.sad | H: A hero without danger is only somebody in tight pants. | F: They are very tight, yes.
L:sit.sad H:stand F:stand | On a bench sat somebody and looked at a sandwich. | H: Are you in danger? | L: No. | H: Oh. | L: I am only a bit alone.
H:look F:look L:sit.shy | {H} looked at {F}. There was no button for that. No cape. No laser. | F? What do we do now?
H:sit.happy L:sit.happy F:sit.happy | They sat down. They ate half a sandwich each. They talked about clouds, and about pants. It took the whole afternoon.
L:wave.love H:walk F:walk.happy | L: Thank you! That was my best day in weeks! | F: {H}? I think we saved somebody. | H: Yes. And I did not even notice.
`, 'heroes');
    world('ghosts', { type: 'story', icon: '👻', name: 'Friendly Ghosts', word: 'ghost', colours: ['#4c1d95', '#a5f3fc'], about: 'Boo! Bless you! Excuse me!', cast: 'mouse cat+witch owl bat kid girl frog dog', sets: 'hauntedhouse haunted graveyard castle library darkforest dungeon village', locals: 'ghost skeleton bat spider cat+witch mummy zombie pumpkin frog crow', villain: 'cat+witch skeleton+wizard monster', things: 'candle:magic candle, key:rusty key, lantern:ghost lantern, bell:midnight bell, crown:haunted crown, broom:flying broom', wow: 'Boo and double boo! / Rattling chains! / Holy bed sheet!', food: 'pumpkin soup, fog cake, midnight toast, spider noodles', towns: 'Boo Hill, Old Creak, Shiverton, Midnight Corner', boss: 'the Great Grey Ghost', job: 'ghost friend', home: 'hauntedhouse', crowd: 'ghosts' });
    episodes(`
= gh_sheet ; Laundry Day ; ~hauntedhouse ~haunted ~castle ~graveyard
ghost:float.shock@c H:look.shock F:look.shock | ghost: Do not look at me! I am in the wash! | H: You are ... pink?
F:hide.shy H:hips ghost:cry | H: {F}! Did you wash the red sock with the ghost? | F: It was a very small sock.
ghost:cry H:stand F:stand | ghost: How can I scare anybody now? I look like a pudding!
kid:laugh.laugh ghost:float.sad H:look !night | They tried it. | ghost: Boo. | kid: Oh! How cute! Can I have one, too?
F:up.happy *idea@F H ghost:float.sad | F: We will wash you again! With something blue! | Now the ghost was purple. With spots.
skeleton:laugh.laugh ghost:hide.shy H:hips.angry | The other ghosts laughed so much that they fell through the floor. | H: Stop that! He can do something that you cannot!
kid:cry.scared ghost:float.love H:look F:look !night | In the night a child had a bad dream. A white ghost would have made it worse. But a purple one with spots ... | kid: Are you a dream? A nice one?
ghost:hips.proud H:cheer F:cheer !night | Now he is the most wanted ghost of the town. All the others want to be washed with red socks, too. {F} has opened a laundry.

= gh_wall ; Through the Wall ; ~hauntedhouse ~haunted ~castle ~dungeon
ghost:float.proud H:look.wow F:look.wow | ghost: Look! I can walk through walls! | *Swish!* | He was gone. *Swish!* He was back. | F: I want that, too!
F:run.strong H:stand.shock ghost | F: I only have to believe in it! | {F} ran. {F} believed in it very strongly. | *DONNNG!*
F:sit.dizzy ghost:stand.shy H:hug *stars@F | ghost: You must think of something soft. | F: I was thinking of the wall.
F:run.strong H:look | F: Now I will think of pudding! | *DONNNG!* | F: The pudding was hard.
ghost:look.hmm F:lie.dizzy H | ghost: Can I ask you something? Why do you not use the door? | They all looked at the door. It was right next to the wall. It was open.
F:walk.wow door@c ghost:look.wow H | {F} walked through. It did not hurt at all. | F: Oh! That is much better than walls!
ghost:float.shy door@c H:up.happy F:up.happy | The ghost had never used a door. He tried it. He held the handle. He went through. He closed it behind him. | ghost: That is so ... cozy!
ghost:float.laugh door@c H:stand.sick F:stand.sick !night | Since then he slams the doors every night. | *BAM! BAM! BAM!* | -: Sorry! It is just so much fun!
= gh_party ; Midnight Breakfast ; ~hauntedhouse ~haunted ~castle
skeleton:up.happy^chef H F !night | skeleton: Twelve o'clock! Midnight! Time for breakfast! Who wants fog cake?
F:eat.hmm+cake H:look ghost:eat.happy+cake !night | {F} bit into it. It was not there. | F: It tastes of ... nothing. With a hint of basement.
ghost:show.happy+soup F:look.shock H !night | ghost: And here, soup of the day before yesterday! | Something in the soup winked at {F}.
H:beg F:up.happy *idea@F !night | F: Do you know toast? | It got quiet. | skeleton: Toast? What is toast?
F:show.proud+toaster ghost:look.wow skeleton:look.wow H !night | {F} got the toaster out of the bag. | H: You always carry a TOASTER with you? | F: For emergencies.
ghost:jump.shock skeleton:jump.shock F:up.laugh H:laugh.laugh !night | *PING!* | The toast jumped up. | ghost! AAAAH! IT IS ALIVE! | Fourteen ghosts hid behind one curtain.
ghost:eat.love+bread skeleton:eat.love+bread F:hips.proud H !night | Then the first one tried it. It crunched. It was warm. The butter ran down through his whole body. You could see it. | ghost! MORE!
skeleton:dance.laugh ghost:dance.laugh F:dance H:dance !night *notes@skeleton | Since then the house does not howl at midnight anymore. It goes: | *Ping!* | And then: | -: Whose is the jam?
`, 'ghosts');
    world('dinos', { type: 'story', icon: '🦕', name: 'Dino Days', word: 'dinosaur', colours: ['#65a30d', '#b45309'], about: 'Big feet, small arms, and a volcano with bad manners.', cast: 'dino longneck triceratops dino+cap longneck+bow triceratops+scarf turtle lizard', sets: 'jungle meadow lava mountain river cave desert forest', locals: 'dino longneck triceratops turtle lizard bluebird elephant crocodile frog snail', villain: 'dino+pirate crocodile snake', things: 'bigegg:golden egg, bone:giant bone:1.4, shell:magic shell, leaf:biggest leaf, meteor:hot stone:1.3, flower:last flower', wow: 'Holy fossils! / Stomping stegos! / Great big footprints!', food: 'fern salad, leaf soup, giant cherries, mud pie', towns: 'Stomp Valley, Big Fern, Eggville, Lower Lava', boss: 'the oldest long-neck', job: 'dinosaur', home: 'jungle', crowd: 'dinosaurs' });
    episodes(`
= di_arms ; The Itch ; ~jungle ~meadow ~river ~forest
dino:stand.sick*1.3 H F | dino: My nose itches! | F: Then scratch it. | dino: With WHAT? Look at these arms!
dino:cry*1.3 H:look F:look | His arms were as short as two carrots. They reached as far as his tummy button. Nearly.
dino:push.sick*1.3 tree@r H:look | He tried it on a tree. The tree fell over. | dino: Now my nose itches, and I am ashamed.
F:climb.strong@dino dino:stand.shy*1.3 H:up | {F} climbed up on him. Over the back. Over the neck. | F: Left or right? | dino: In the middle! Hurry!
F:tickle@dino dino:up.laugh*1.3 H:look.shock | {F} scratched. | dino: Aaaah. Oh yes. Oooh. Oh oh. Oh no. That tickles ... aaah ... AAAH ...
dino:up.open*1.3 F:fly.shock@ru H:hide *wind | *ACHOOOOOO!* | {F} flew over the river, over the hill, and into a nest.
F:sit.dizzy H:run dino:run.shock*1.2 | dino: I am so sorry! Are you all right? | F: Your nose has a good view.
dino:hug.love*1.3 H:laugh.laugh F:laugh.laugh | They built him a stick with a comb on it. | dino: Now I can also comb my hair! | F: You have no hair. | dino: Do not be so small-minded.
= di_egg ; Who Sits on the Egg? ; ~jungle ~meadow ~forest ~desert
longneck:beg.shy*1.3 bigegg@c H F | longneck: Can you sit on my egg for one minute? I only want to have a drink. My neck is so long, it takes a while.
F:sit.happy@bigegg bigegg@c H:look | F: That is easy work! You sit and get paid! | One hour went by. It got dark.
F:sit.sick@bigegg bigegg@c H:sit !night | F: My bottom is asleep. The rest of me is not.
triceratops:run.happy bigegg@c F:sit.shy@bigegg H | triceratops: Oh! You have an egg! Can you sit on mine as well? One minute! | And away she was.
F:lie.sick@bigegg bigegg@l bigegg@c bigegg@r H:stand.shock | In the morning there were eleven eggs. Everybody had only wanted to have a quick drink.
F:stand.shock bigegg@c H:look.wow *crack@bigegg | *CRACK. CRACK. CRACK. CRACK.* | F: Oh no. All at the same time!
dino:cheer.open*0.5 longneck:cheer.open*0.5 triceratops:cheer.open*0.5 F:stand.shock H | -! MAMA! | -! MAMA! | -! MAMA! | F! I AM NOT A MAMA! I AM ONLY WARM!
F:lie.sleep dino:sit.love*0.5@F H:sit.love longneck:sit.love*0.5 | When the mothers came back, all of them lay asleep in one heap. {F} was at the very bottom. | longneck? Shhh. Let us have one more quick drink.
= di_foot ; The Puddle With Toes ; ~jungle ~meadow ~river
H:sit.happy F:sit.happy *puddle@H | H: What a lovely little lake! | F: It has a funny shape. Like a pear with five plums.
frog:look.smug H:look F:look *puddle@H | frog: That is not a lake. That is a footprint. | F: Whose? | *THUMP.* | frog: His.
H:look.shock F:look.shock *crack@H | *THUMP. THUMP.* | The water in the lake jumped. The trees jumped. {F} jumped, too.
longneck:stand.happy*2.3@b H:up.wow F:up.shock | A neck came through the clouds. | longneck: Good morning, you two crumbs! Do you like my bath?
H:beg longneck:look.shy*2.3@b F | H: Please do not step on us! | longneck: I always look where I walk! ... Well. Mostly. ... I had better sit down.
longneck:sit.happy*2@b H:hide.shock F:hide.shock *dust@H | *RUMMMBLE!* | Now there was one more lake. A very big one. In the shape of a bottom.
H:float.laugh F:float.laugh *splash@H longneck:laugh.laugh*2@b | F: This one is the deepest of them all! | longneck: Thank you! I have practised for it for years!
longneck:walk.happy*1.5@far H:wave F:wave | The people of today call it Lake Lovely. Nobody knows why it has two halves. You know it now.
`, 'dinos');
    world('robots', { type: 'story', icon: '🤖', name: 'Robot Town', word: 'robot', colours: ['#475569', '#22d3ee'], about: 'Bolts, beeps, and oil with whipped cream.', cast: 'robot robot+cap robot+bow robot+party robot+hard battery gear+top magnet', sets: 'factory lab city street spaceship shop station toyroom', locals: 'robot robot+chef robot+police toaster fan tv phone computer lightbulb robotvac', villain: 'robot+top magnet monster', things: 'gear#f7bf2b:golden gear, battery#38d5e8:endless battery, screw:very first screw, magnet:super magnet, lightbulb:brightest bulb', wow: 'Beep beep bother! / Holy circuit! / Rattling rivets!', food: 'oil soup, battery salad, screw muesli, nut cake', towns: 'Boltville, Gear City, Circuit Corner, Upper Socket', boss: 'the main computer', job: 'robot', home: 'factory', crowd: 'robots' });
    episodes(`
= ro_word ; Exactly What You Said ; ~factory ~lab ~shop ~street
L:stand.blank H F | H: Please put the kettle on. | L: Affirmative. | He put the kettle on. On his head.
H:hips.hmm L:stand.happy^pan F:laugh.laugh | H: No! I mean: make tea! | L: How do I make a tea? | F: With water! | L: Which one? The river or the sea?
H:sit.sick L:stand.happy | H: Just ... give me a hand. | L: Affirmative. | *Click.* | He unscrewed his hand and gave it to {H}.
F:laugh.laugh H:hold.shock+bone L:look.happy | F: Now you have three! | H: Take it back! | L: You wanted one. I have one more.
F:up.happy L:listen H | F: You must listen to what we mean, not to what we say! | L: Where can I hear that? | F: Um. Between the words.
L:listen.hmm H:sit.sad F:sit | L: It is very quiet there. | {H} sighed. | H: Never mind. It is all right.
L:stand.shy H:sit.sad | {L} listened for a long time. Then {L:he} took the kettle off. | L: You said "all right." But between the words was something sad. You are tired, and you wanted to have it nice for once.
H:stand.wow L:show.love+teapot F:cheer | And then {L:he} made tea. Real tea. With a cookie. | H: How did you do that? | L: Beep. I listened between the words.
= ro_rust ; Vacation by the Sea ; ~factory ~city ~station
H:hold.happy+umbrella F:up.happy+suitcase | H: Vacation! For the first time in my life! To the sea! | F: Robots and water? | H: What could go wrong?
~beach H:stand.wow F:look | H: So blue! So wet! So ... | *Crrrk.* | H: I cannot move my left foot anymore.
~beach H:stand.shock F:pull.shock *splash@H | *Crrrk. Crrk.* | F: You are rusting! From the bottom up! | H: At least the view is good.
~beach crab:look.smug H:stand.sick F:run | crab: Beautiful statue. New here? | H: I am not a statue. I am on vacation.
~beach seagull:sit.happy@H H:stand.blank | In the afternoon a seagull sat down on {H}. In the evening children took a photo with {H:him}. | H: I am the most successful tourist of all time.
~beach F:run.strong+bottle H:stand.happy | F: I have oil! Olive oil! From the restaurant! | H: With garlic? | F: With garlic.
~beach H:dance.laugh F:laugh.laugh crab:cheer | *Cling! Clang!* | H: I can dance! I smell like a salad, and I can dance!
~beach H:lie.cool F:lie.cool crab:lie.cool | Every year they go there again now. {H} lies in the sun, well oiled. | H: Turn me over, please. I am done on this side.
= ro_toast ; The Toaster Who Wanted to Be an Astronaut ; ~lab ~factory ~spaceship ~toyroom
toaster:up.happy H F | toaster: I want to go into space! | H: You are a toaster. | toaster: So far!
toaster:stand.strong F:look H | F: What can you do? | toaster: I can become hot! And I can go "ping"! | F: Rockets do exactly that.
toaster:jump.strong H:write+book F:cheer | They trained. Jumping with bread. Jumping without bread. Jumping with a raisin bun, for the weight.
rocket@c*1.2 toaster:stand.happy^space@r H:push@l F:push@ll | On the big day they screwed the toaster under a very small rocket. | toaster: And if I am afraid? | H: Then just go "ping."
rocket@up*1.2 H:up.wow F:up.wow *smoke@rocket | *Three ... two ... one ... PING!* | It worked! The toaster flew! Over the roofs, over the clouds!
~space toaster:float.love^space star@ru | It was dark there. It was quiet. A star was very close. It looked cold. | toaster: Shall I warm you up a bit?
H:look+telescope F:look !night | H: Do you see it? The small star up there. It blinks. | F: It does not blink. It toasts.
`, 'robots');
    world('ocean', { type: 'story', icon: '🐠', name: 'Under the Sea', word: 'sea', colours: ['#0369a1', '#5eead4'], about: 'Bubbles, slow fish, and an octopus with eight opinions.', cast: 'fish octopus crab turtle seahorse dolphin starfish lobster', sets: 'underwater underwater sea underwater beach cave shipdeck', locals: 'jellyfish shark whale snail squid crab fish octopus seahorse otter', villain: 'shark squid lobster+pirate', things: 'shell:singing shell, crown#ff7aa8:coral crown, star:sea star, chest:sunken chest, bell:ship bell', wow: 'Holy haddock! / Bubbling barnacles! / Great wet waves!', food: 'seaweed roll, plankton soup, algae cake, salt sandwich', towns: 'Coral Corner, Bubbleton, Lower Reef, Deepville', boss: 'the old whale', job: 'diver', home: 'underwater', crowd: 'fish' });
    episodes(`
= oc_dark ; The Fish With the Lamp ; ~underwater ~cave
H:swim.scared F:swim.scared !dark | It got darker and darker. | F: I cannot see my own nose! | H: I can see a light over there!
lantern@r fish:swim.happy@rr F:swim.love H:swim.hmm !dark | A small warm light danced in the dark. | F: How beautiful! It wants to show us the way! | H: {F}. Wait.
squid:stand.evil*1.4@r H:stop.shock F:swim.shock !dark | Behind the light were teeth. Behind the teeth was a tummy. | -: Come closer, little ones ... | F! IT IS A LAMP WITH A MOUTH!
H:pull.shock F:pull.shock squid:stand.shock*1.4@r !dark | squid: Wait! Do not go! I will not eat you! I only want ... would you please read something to me?
squid:show.shy*1.4+book@r H:stand.wow F:stand.wow !dark | squid: I have a lamp and a book. But I never learned to read. Down here nobody goes to school.
H:read.happy+book squid:listen.love*1.4@r F:sit !dark | So {H} read. It was a book about a rabbit. | squid: What is a rabbit? | F: A fish with ears, but dry.
squid:lie.sleep*1.3 H:tiptoe F:tiptoe !dark | On page nine it was asleep. The little lamp went out all by itself. | F? Shall we leave the book here? | H? With a mark on page nine.
F:swim.happy H:swim.happy squid:wave.love*1.2@far !dark | They come every Thursday. By now it can read the R all alone. | -: R! RRRRR! LIKE RABBIT!

= oc_race ; The Seahorse Races ; ~underwater
L:up.open H F | L: The great seahorse race! Get in, get in! Pick your horse!
seahorse:stand.proud@l seahorse:stand.strong@c seahorse:sit.sleep@r H:look F:point | F: I will take that one! | H: It is asleep. | F: It is resting for the race!
L:up.open H:ride.strong F:sit.bored | L! READY! SET! GO! | *WHOOOSH!* | All of them were gone. Only {F}'s horse was still there.
F:beg seahorse:sit.sleep H | F: Giddy up! Please! Hello? | It opened one eye. | seahorse: Is it over yet?
F:sit.happy seahorse:sit.hmm | F: No. But it does not matter. It is nice here. What is your name? | seahorse: ... Nobody has ever asked me that before a race.
seahorse:hips.strong F:look.wow | seahorse: My name is Lightning. My grandmother thought that was funny. | It stretched. It yawned. Then it looked at the finish. | seahorse: Hold on tight.
F:ride.shock seahorse:swim.strong *speed@seahorse *bubbles@F | *WHOOOOOOOOSH!* | F! HELP! WHOOOO! HELP!
F:lie.dizzy seahorse:sit.cool H:swim.shock L:up.shock | They were first. By eleven minutes. | L: Unbelievable! What did you do? | F: I asked for its name.
= oc_shell ; The Hermit Without a House ; ~underwater ~beach
crab:hide.shy H:look F:look | crab: Do not look! I am moving house! I have nothing on!
crab:beg.shy H F:up.happy | crab: My old shell is too small! I need a new one! With a sea view! | F: We will help you look for one!
boot@c crab:stand.hmm H:show F:show | They tried a boot. | crab: Too long. And it smells of feet. | They tried a teapot. | crab: The spout pinches.
crab:hips.hmm tv@c H:look | They tried a television. | crab: Everybody looks in. | They tried a trumpet. | crab: When I snore, the neighbours complain.
crab:sit.sad H:sit F:sit | crab: Maybe I am too difficult. | F: No. You only want to be at home. That is not difficult. That is important.
snail:walk.sad@r crab:look.wow H F | Then somebody came along who looked very squashed. | snail: My house is much too BIG. The wind whistles in it. I am always alone in there.
crab:stand.happy snail:stand.happy H:cheer F:cheer | They looked at each other. | crab: How many rooms? | snail: Two. | crab: Do you snore? | snail: Only on the left.
shell@c*2.4 H:wave.happy F:wave.happy | Now there are two names on the shell. In the evening you hear two of them singing in there. | F: I would like to move in, too. | H: You ARE at home with me.
`, 'ocean');
    world('jungle', { type: 'story', icon: '🐒', name: 'Jungle Jokers', word: 'jungle', colours: ['#15803d', '#fde047'], about: 'Vines, bananas, and somebody who laughs in the bushes.', cast: 'monkey tiger parrot frog elephant gorilla kid+safari girl+safari', sets: 'jungle river waterfall jungle cave jungle pyramids cliff', locals: 'monkey parrot sloth crocodile snake hippo giraffe leopard butterfly chameleon', villain: 'crocodile snake leopard', things: 'banana#f7bf2b:golden banana:1.3, drum:jungle drum, coconut:magic coconut, flower#e11d48:fire flower:1.4, gem#22c55e:green eye:1.2', wow: 'Holy banana! / Swinging sloths! / Rumble in the jungle!', food: 'banana soup, coconut, mango cake, ant salad', towns: 'Vineville, Monkey Corner, Big Leaf, Bananatown', boss: 'the old gorilla', job: 'explorer', home: 'jungle', crowd: 'animals' });
    episodes(`
= ju_sloth ; The Sloth Is in a Hurry ; ~jungle
sloth:run.shy H F | sloth: I ... am ... in ... a ... | F: Yes? | sloth: ... hurry!
H:stand sloth:stand.shock F:look+clock | H: Where to? | sloth: To ... my ... | They waited. A flower opened. It closed again. | sloth: ... birthday!
F:look.shock H sloth | F: When is it? | sloth: It ... is ... | F: Tomorrow? Today? A tomato? | sloth: ... today!
H:run.strong F:run.strong sloth:lie.happy@H | They put it on their shoulders and ran. | sloth: So ... fast! My ... hair ... is ... waving!
H:run.sick sloth:hold.happy+flower@H F:run.sick | Now and then it said something about the way. | sloth: There ... was ... the ... right ... turn. | H: WHEN? | sloth: An ... hour ... ago.
H:lie.sick F:lie.sick sloth:stand.wow | When they arrived, it was dark. | F: It is over. Everybody has gone home. We are too late.
sloth:cheer.love H:look.wow F:look.wow !night *confetti | Then the leaves moved. Behind them hung forty sloths with little hats. They all opened their mouths very slowly. | -: SURPRISE!

= ju_vine ; That Is Not a Vine ; ~jungle ~river ~waterfall
H:up.strong F:look.scared | H: We will swing over the river! Like in the movies! Take a vine! | F: Which one? | H: Any one!
H:fly.laugh@up F:look | *AAAH-AAAH-AAA!* | {H} flew over the river as light as a feather.
F:pull.happy snake:stand.shock@r | {F} took the next one. It was green. It was soft. It was a bit warm. | F: This one is comfortable.
snake:stand.angry F:stand.shock | snake: Excuse me. That is my neck. | F! THE VINE CAN TALK!
F:beg.shy snake:hips.hmm H:look.shock | F: I am so sorry! I only wanted to get over there! | snake: Everybody just wants to get over there. Nobody asks.
F:stand.shy snake:look.wow | F: May I ask you something? Would you please take me over? | It was quiet. | snake: So polite! Hold on tight, my dear.
F:fly.laugh@up snake:fly.laugh@ru H:look.wow | *WHEEEEE!* | F! AAAH-AAAH-AAA! | snake! AAAH-AAAH-AAA!
F:hug.love snake:hug.love H:stand.blank | snake: Once more? | They went to and fro until it was dark. {H} sat on the other side and waited. | H: Hello? I have asked, too!
= ju_banana ; Banana Peel Soccer ; ~jungle
monkey:up.happy H F | monkey: Welcome to banana peel soccer! There is only one rule: nobody can stand!
H:slip.shock F:slip.shock monkey:laugh.laugh | *WHOOPS!* | The whole field was full of banana peels. | H: Where is the goal? WHOOPS!
F:slip.laugh ball@c gorilla:stand.strong*1.3@r | A gorilla stood in the goal. He filled it completely. | F: Is that allowed? | monkey: He IS the goal.
H:kick.strong ball@r F:slip.laugh | {H} shot. {H} slipped. The shoe flew to the left. The ball flew to the right. {H} flew upwards.
gorilla:hold.happy+shoe H:sit.dizzy F:cheer | The gorilla caught the shoe. | monkey! GOAL! SHOE GOAL COUNTS TWICE!
elephant:slip.shock*1.4 H:hide.shock F:hide.shock | Then the elephant came onto the field as a substitute. That was not a good idea. | *SLIP! CRASH!*
H:lie.laugh F:lie.laugh monkey:lie.laugh elephant:lie.laugh*1.3 | They lay in one heap: both teams, the referee, and half of a palm tree. | F: Who has won? | monkey: The bananas. As always.
H:eat+banana F:eat+banana monkey:eat+banana | After the match everybody eats three bananas. So that there are enough peels for the next one.
`, 'jungle');
    world('fairy', { type: 'story', icon: '🧚', name: 'Upside-Down Fairy Tales', word: 'fairy tale', colours: ['#be185d', '#c4b5fd'], about: 'The wolf is nice. The princess snores. The frog says no.', cast: 'wolf pig+crown girl+cape frog+crown bear goat+wizard fox+cape mouse+crown', sets: 'darkforest castle village forest candyland castlehall cave garden', locals: 'wolf grandma cat+witch bear pig+hard frog+crown giant mouse goat dragon', villain: 'cat+witch fox+wizard giant', things: 'crown:glass crown, apple#f7bf2b:golden apple, wand:fairy wand, magiclamp:magic lamp, shoe#bfe6fa:glass shoe:1.3, pot:pot of porridge', wow: 'Once upon an oops! / Holy happy end! / By my magic beans!', food: 'porridge, gingerbread, poison-free apples, bean soup', towns: 'Once-Upon, Far Far Away, Happy End, Bean Stalk', boss: 'the good fairy', job: 'hero', home: 'forest', crowd: 'fairy tale people' });
    episodes(`
= fa_wolf ; The Wolf Has a Cold ; ~forest ~darkforest ~village
wolf:walk.sad H:hide F:hide | wolf: Huff ... puff ... aaah ... | H? He wants to blow a house down! Watch out!
pig:stand.strong^hard wolf:sit.sick@r H F | pig: This is my third house this week! Go away! | wolf: But I do not want to blow! I have a cold! I have to sneeze!
wolf:up.open@r pig:hide.shock^hard H:hide F:hide *wind | wolf: Aaah ... aaaah ... ACHOOOO! | *CRASH!* | pig! MY HOUSE! | wolf! SORRY!
H:show.happy+cocoa wolf:sit.love@r F:carry+blanket | They gave him tea. They gave him a scarf. They put his feet in warm water. | wolf: Nobody has ever done that. They only ever poured hot water over me.
pig:hips.hmm^hard wolf:sit.shy@r H | pig: And who pays for my house? | wolf: I could help to build it. I can hold things. Up high.
wolf:carry.strong+cube pig:cheer^hard H F | They built it together. Out of stone, with a wide door for the wolf, and a chimney without a pot under it.
wolf:up.scared@r pig:hide.shock^hard F:run+toiletpaper | wolf: Aaah ... aaaah ... | pig! NO! NOT AGAIN! | {F} held a handkerchief in front of his nose. | *Pfft.*
wolf:sit.happy pig:sit.happy^hard H:sit F:sit !night | The house still stands there. The two of them live in it. If you hear huffing and puffing at night: that is only the wolf. He snores.
= fa_sleep ; Sleeping Beauty Wants Five More Minutes ; ~castlehall ~castle
~castlehall bed@c pig:lie.sleep^crown@bed H:stand@l F:stand@r | For a hundred years the princess had slept. Now the hundred years were over. | H: Good morning, princess!
~castlehall bed@c pig:sit.angry^crown@bed H@l F@r | pig? Five more minutes.
~castlehall bed@c pig:lie.sleep^crown@bed H:look.shock@l F:read+book@r | F: In the book it says that somebody must kiss her. | They looked at each other. | H: You! | F: No, you!
~castlehall bed@c frog:run.happy^crown@l pig:lie.sleep^crown@bed H@ll F@r | A frog came running. | frog: I have experience! | *Smack!* | pig? Yuck. Fish. | She turned to the other side.
~castlehall bed@c F:up.open+trumpet@r pig:sit.angry^crown@bed H:hide@l | {F} blew the trumpet. | *TOOOOT!* | pig! WHO IS THAT? DO YOU KNOW WHAT TIME IT IS? | F: Yes. A hundred years past seven.
~castlehall bed@c H:show+pancakes@l pig:sit.wow^crown@bed F@r | Then {H} brought pancakes. The smell went once around the bed. | pig: Is that ... with syrup?
~castlehall pig:eat.yum+pancakes^crown H:cheer F:cheer | The princess was awake! The whole castle woke up! The cook, the horses, and a fly that had been in the air for a hundred years.
~castlehall pig:run.happy^crown H:look F:lie.sleep@bed bed@b | pig: What a wonderful day! What shall we do? | They looked around. In the bed lay {F}. | F? Five more minutes.
= fa_mirror ; Mirror, Mirror, Say Something Nice ; ~castlehall ~castle ~darkforest
cat:stand.smug^witch mirror@r*2 H:hide F:hide | The witch stood in front of her mirror. | cat: Mirror, mirror, on the wall, who is the fairest of them all? | -: You have spinach in your teeth.
cat:hips.angry^witch mirror@r*2 | cat: Once more! Who is the fairest? | -: There is somebody behind the seven hills. She laughs so nicely. And she has no spinach.
cat:walk.angry^witch+apple H:look F:look | cat: Then I will bring her this apple! Hee hee hee! | H? We must warn her!
H:run F:run | They ran over seven hills. After the third one {F} said: | F: Could she not live behind TWO hills?
cat:show.evil^witch+apple grandma:stand.happy F:run.shock H | cat: A nice apple, my dear? | grandma: Oh, how kind! You look tired. Come in. You must have walked over all the hills.
grandma:hug.happy cat:stand.shock^witch H:look.wow F:look.wow | grandma: And what a splendid hat! And your eyes! Like a cat in the moonlight! | The witch did not know where to look.
cat:sit.shy^witch grandma:laugh.happy H F:up.happy+apple | cat: Do not eat that apple! It is ... sour. | They baked pancakes instead. The witch laughed. It was a rusty laugh, but a nice one.
cat:stand.happy^witch mirror@r*2 | At home she stood in front of her mirror again. She did not ask anything. She only smiled. | -: Oh. | cat: What? | -: You. Today it is you.
`, 'fairy');
    world('school', { type: 'story', icon: '🏫', name: 'The Craziest School', word: 'school', colours: ['#b45309', '#38bdf8'], about: 'Homework with legs, and a teacher who sleeps upside down.', cast: 'kid girl boy sister mouse+backpack frog+backpack penguin+backpack owl+glasses', sets: 'classroom playground library classroom stadium street restaurant museum', locals: 'owl+glasses bat+glasses turtle+glasses cow kid girl robot parrot sheep man+chef', villain: 'crow raccoon goat', things: 'bell:school bell, book:class book, trophy:school cup, backpack:magic backpack, pencil:golden pencil:1.3', wow: 'Holy homework! / Jumping spelling mistakes! / Great big chalk!', food: 'cafeteria noodles, sandwich, apple, mystery stew', towns: 'Schoolville, Pencil Town, Upper Class, Chalk Hill', boss: 'the principal', job: 'student', home: 'classroom', crowd: 'students' });
    episodes(`
= sc_home ; My Homework Ran Away ; ~classroom ~playground
owl:hips.hmm^wizard H:stand.shy F:stand.shy | owl: {F}! Where is your homework? | F: It ran away. | owl: Homework does not have legs!
F:beg.shock H owl:stand.angry | F: Mine does! I did it so well that it became alive! | owl: That is the silliest ... | *tap tap tap*
book:run.laugh owl:stand.shock H:jump.shock F:point | Something ran past the window. It had a cover, eleven pages, and very short legs. | F! THERE IT IS!
H:run F:run book:run.laugh@r | They ran after it. Through the hall, over the yard, around the janitor. | book! CATCH ME! SEVEN TIMES EIGHT IS FIFTY-SIX!
book:hide.smug H:look F:look | It hid in the library between a thousand other books. | F: That was clever. It gets that from me.
F:up.open book:jump.shock@r H | F: Seven times eight is fifty-FIVE! | -! WRONG! | It jumped out. It could not stand mistakes.
owl:read.wow+book F:stand.proud H | The teacher read it. The homework giggled at every page. | owl: Everything is right. And it is ... ticklish.
owl:write.happy+book book:cheer.laugh F:cheer H:cheer | owl: Top marks! With a star! | F: Will you do it again tomorrow? | book: Only if you do not write in green. It makes me sneeze.
= sc_canteen ; What Is That on My Plate? ; ~restaurant ~classroom
L:show.proud^chef H:sit F:sit | L: Today: green with brown! | H: What is it? | L: It is healthy.
F:look+fork H:look | F: I have found something! A carrot! | H: That is a pencil. | F: It tastes of carrot. | H: Now it does.
H:look.shock F:look.shock *bubbles@H | The food on the plate moved. It said: | -: Blub? | F: Mine says blub! | H: Mine only says "help."
F:show.happy+spoon H:hide | F: Hello, lunch! | -: Blub! | F: It is quite nice. We cannot eat it now. That would be rude.
frog:up.angry H:look.shock F:stand.shock | A frog climbed out of the bowl. | frog: At last! I have been swimming in here since Monday! Do you know how many peas there are in it?
L:cry^chef H F frog:stand.hmm | L: I am so sorry! I have only cooked for eight hundred children at a time. I have forgotten how to cook for ONE.
F:up.happy L:stand.wow^chef *idea@F | F: Then cook for one! For the frog! What would he like? | frog: Noodles. With butter. And without swimming.
L:cheer.love^chef cow:eat.yum H:eat.yum F:eat.yum | It was the simplest noodle dish in the world. On the next day all eight hundred wanted to be "one." | frog: And I will have the pool again, please. Empty.
= sc_bat ; The New Teacher Hangs Upside Down ; ~classroom
bat:float.happy^wizard@up H:sit.shock F:sit.shock | The new teacher came in, flew up to the lamp, and hung there. | bat: Good evening, class! | H: It is eight in the morning. | bat: Exactly.
bat:stand.happy^wizard H:flip.shock F:flip.shock | bat: Please turn your tables around! We learn upside down today! | *RUMBLE! CRASH!*
F:flip.sick H:flip.hmm | F: The blood runs into my head! | bat: Very good! That is where it is needed!
bat:up.happy^wizard H:up.happy F:up.shock | bat: What is a 6 upside down? | H: Nine! | bat: And a 9? | F: Six! You see! We know twice as much already!
bat:sit.sleep^wizard H:look F:look | At ten o'clock the teacher fell asleep. | *Zzzz.* | The class was very quiet. Nobody wanted to wake her. It was the quietest lesson of all time.
H:write+book F:write+book | They did their exercises. They even helped each other. In whispers. | F? What is seven times seven? | H? Forty-nine. Upside down: something with a 6 and a fish.
bat:cheer.wow^wizard H:sit.smug F:sit.smug | *RIIING!* | bat: Oh! Did I say anything important? | F: Yes. That you can do everything alone if somebody trusts you. | bat: I said that? How clever of me!
bat:wave.love^wizard H:wave F:wave | She stayed for the whole year. In winter she slept. That winter everybody had the best marks.
`, 'school');
    world('football', { type: 'story', icon: '⚽', name: 'Soccer Fever', keys: 'football ball goal', word: 'soccer', colours: ['#16a34a', '#f8fafc'], about: 'Eleven friends, one ball, and a goat who eats the net.', cast: 'fox+cap dog bear+cap frog rabbit kid girl penguin', sets: 'stadium playground meadow street stadium beach classroom station', locals: 'goat cow elephant snail owl octopus giraffe duck pig+cap mouse', villain: 'crocodile fox+top gorilla', things: 'trophy:golden cup, football:magic soccer ball, medal:winner medal, shoe#f7bf2b:golden boot:1.3, flag:corner flag', wow: 'Goal, goal, goal! / Holy penalty! / Offside elephants!', food: 'halftime oranges, hot dog, noodles, lemonade', towns: 'Kickington, Goal City, Upper Corner, Ballville', boss: 'the coach', job: 'player', home: 'stadium', crowd: 'fans' });
    episodes(`
= fb_goalie ; The Best Goalkeeper Has Eight Arms ; ~stadium ~playground ~beach
H:sit.sad F:sit.sad L:stand | H: We have no goalkeeper. | F: Who wants to stand in the goal the whole day while others shoot balls at him?
octopus:up.shy H:look F:look.wow | octopus: Would you take me? I have never played soccer. But at home I tidy up a lot.
V:kick.strong octopus:stand.happy ball@r H | {V} shot. | *Smack.* | The octopus had it. With arm number three. It was drinking tea at the same time.
octopus:up.happy+teapot ball@l ball@r H:cheer F:cheer | They shot with two balls. With five balls. With a shoe. | *Smack. Smack. Smack, smack, smack.*
V:stand.shock octopus:hips.happy L:look+book | V: That is not fair! It has eight arms! | L: In the rules it says: "One goalkeeper." There is nothing about arms.
octopus:wave.sad H:hug F:stand.sad | But then the octopus saw how sad the other team was. Not a single goal. All day.
octopus:look.wink ball@r V:jump.wow | At the last shot it suddenly had to scratch itself. With all eight arms. At the same time. | V! GOAL! GOOOOAL!
octopus:stand.happy H:stand.smug V:dance.laugh | H: You did that on purpose. | octopus: Me? It itched. | Nobody has ever seen so many happy losers and so many happy winners.
= fb_goat ; The Goat Ate the Net ; ~stadium ~playground ~meadow
H:kick.strong F:cheer goat:eat.happy@r | H! SHOT! AND ... | The ball flew into the goal. It flew out again at the back. | F: Where is the net?
goat:eat.yum@r H:stand.shock F:stand.shock | goat: Mmm. A bit salty. | There was still a knot hanging from her mouth.
H:hips.angry goat:look.bored F:look | H: You cannot eat our net! | goat: I can. I just did.
goat:eat.yum+flag H:run.shock F:run.shock | Then she ate the corner flag. Then the whistle. Now she whistled at every breath. | *Tweeet. Tweeet.*
cow:stop pig:stop H:stand.blank | *Tweeet!* | Both teams stopped. | cow: Was that a foul? | pig: I was not even there!
goat:up.wow H:look F:think | goat: They ... listen to me? | *Tweeet!* | All of them stood still again.
goat:hips.proud^police H:run F:run | From that day the goat was the referee. She was strict. She was fair. She ate the red cards.
goat:stand.happy^police H:cheer F:cheer ball@c | At the end of the season she got a present from both teams. A brand-new net. With herbs.
= fb_ball ; The Ball Who Did Not Want to Be Kicked ; ~stadium ~playground ~street
ball:cry H:stop.shock F:stop.shock | -! OW! | H: Who said that? | ball: Me! Every day! Kick, kick, kick! Do you know how that feels?
F:beg.shy ball:sit.sad H | F: We thought that you liked it! You always jump so happily! | ball: That is not joy! That is AIR!
H:think F:think ball:stand.hmm | H: What do you like then? | ball: Rolling. Slowly. Downhill. With a nice view.
H:walk.happy ball:walk.happy F:walk.happy | So they went to a hill. The ball rolled down. Very slowly. It hummed. They walked next to it.
H:sit F:sit ball:sit.love | ball: And stories. Nobody ever tells a ball a story. | {F} told it the one about the balloon who saw the world.
L:run.shock H:stand F:stand ball:hide | L: Where have you been? The final is starting! Where is our ball? | {H} looked at the ball. The ball looked at the ground.
ball:stand.strong H:look.wow F:look.wow | ball: What if you kick me softly? With the inside of the foot? And say "please" before? | H: We can do that.
H:kick.happy ball:fly.laugh@up F:cheer L:look.blank | It was the most polite final of all time. | H: Please! | ball: With pleasure! | F: Thank you! | They won four to three. And the ball was carried home on a pillow.
`, 'football');
    world('racing', { type: 'story', icon: '🏎️', name: 'Crazy Race Cars', word: 'race car', colours: ['#b91c1c', '#facc15'], about: 'Brakes? Which brakes?', cast: 'pig+racer cat+racer dog+racer mouse+racer frog+racer kid+racer girl+racer chicken+racer', sets: 'racetrack road city street racetrack desert mountain train', locals: 'toycar cow bus snail+racer turtle+racer man+police goat robot crab+cap grandma', villain: 'fox+racer crocodile+racer', things: 'trophy:golden wheel cup, toycar#f7bf2b:golden car, flag:finish flag, gear:lucky gear', wow: 'Vroom and boom! / Screeching tires! / Holy pit stop!', food: 'fast food, hot dog, gas-free punch, wheel pretzel', towns: 'Vroomville, Curve City, Turbo Town, Upper Brake', boss: 'the race boss', job: 'driver', home: 'racetrack', crowd: 'fans' });
    episodes(`
= ra_grandma ; Grandma Drives Faster ; ~racetrack ~road ~street
H:sit.cool@toycar toycar@c F:cheer@r | H: With this car I am the fastest in the whole land! Nobody can overtake me!
grandma:wave.happy@r toycar@c H:look.wow@toycar F:look.wow@ll *speed@grandma | *WHOOOOOSH!* | F: Was that ... a grandma? | H: With shopping bags?
H:ride.strong@toycar toycar@c*1.2 F:run@r | H! NOBODY OVERTAKES ME! | {H:He} stepped on the gas. The engine howled. The hat flew off.
grandma:ride.happy@car car@c H:ride.shock@l | At the next traffic light they stood side by side. | grandma: Good morning, dear! Is your car broken? It is so slow.
H:ride.angry@toycar toycar@c*1.2 F:hide@r | *Red ... yellow ... GREEN!* | *WHOOOSH!* | When the smoke was gone, there was only one tire mark. In the shape of a heart.
H:stand.sad F:stand | H: I give up. I am selling my car. I will become a snail. | F: Wait. There she is.
grandma:show.happy+cake H:stand.wow F:look.yum | grandma: There you are! I only wanted to bring you this before it gets cold. You had forgotten it at my place.
H:hug.love grandma:hug.love F:eat.yum+cake | It was {H}'s grandma! Nobody had recognized her in that helmet. | H: Who taught you that? | grandma: And who do you think you got it from?
= ra_brakes ; No Brakes! ; ~racetrack ~road ~mountain ~city
H:ride.happy@toycar toycar@c*1.4 F:sit.happy@r | H: What does this lamp mean? | F: "Brakes broken." | H: Aha. And how do you switch the lamp off?
H:ride.shock@toycar toycar@c*1.4 F:scared@r *speed@toycar | F! THE HILL, {H}! THE HILL IS COMING! | It was a very long hill. With a very small bend at the end.
cow:jump.shock H:ride.shock F:ride.shock | H! OUT OF THE WAY! | cow: They say good morning differently today.
pig:hold+cake H:ride.shock F:ride.shock | They drove through a wedding. They drove through a haystack. They drove through a second wedding. It was the same couple.
F:up.shock H:ride.scared | F: Throw something out! An anchor! | H: This is a CAR! | F: Then your lunch! | H! NEVER!
elephant:sit.happy*1.5@r H:look.shock F:look.shock | In front of them an elephant sat on the road and looked at a flower. | H! SORRY IN ADVANCE!
elephant:stand.hmm*1.5@r H:sit.dizzy F:sit.dizzy | *Flumpf.* | It was like driving into a sofa. | elephant: Did you say something?
elephant:sit.love*1.5 H:sit.happy F:sit.happy flower@l | They stayed for a while. The flower was really nice. | F: And how do we get up the hill again? | elephant: I can push. But slowly, please.
`, 'racing');
    world('trains', { type: 'story', icon: '🚂', name: 'The Wobble Railway', word: 'train', colours: ['#9f1239', '#a3e635'], about: 'All aboard! Even the cow.', cast: 'bear+cap mouse+cap dog+cap rabbit+cap pig+cap kid+cap train cat+cap', sets: 'train station train mountain village desert station snow', locals: 'cow owl+glasses train snail+backpack sheep grandma lion+crown robot goat duck', villain: 'raccoon fox+top crow', things: 'ticket:golden ticket, bell:train bell, key:train key, lantern:signal lamp, clock:station clock', wow: 'Choo-choo-achoo! / Holy whistle! / Full steam ahead!', food: 'coal-black bread, train tea, sausage, cheese roll', towns: 'Trackville, Puffing Hill, Central Muddle, End Station', boss: 'the station master', job: 'train driver', home: 'station', crowd: 'passengers' });
    episodes(`
= tr_cow ; The Cow in Coach Seven ; ~train
H:up.happy^police F:look cow:sit.cool@r | H: Tickets, please! ... Is that a cow? | F: She sits at the window. She has a book.
H:beg^police cow:look.hmm F | H: Excuse me, madam. Do you have a ticket? | cow: Of course. One adult, one calf, one hay. Second class.
goat:up.angry cow:read+book H | goat: That is outrageous! A cow in the train! She will chew! | cow: And you smack your lips when you read, sir.
H:slip.shock F:slip.shock cow:sit.hmm *stars@H | *SCREEEECH!* | The train stopped. In the middle of nowhere.
H:look.sad^police F:look.sad | F: The engine has no more steam. We are stuck here until Monday! | All the people groaned.
cow:up.strong H:look.wow F | cow: How heavy is this train? | F: Eleven coaches and a grand piano. | cow: Hm. I used to pull a plow.
cow:pull.strong H:cheer^police F:cheer | She put down her book. She took off her glasses. And then she pulled. | *Chuff. Chuff. Chuff.*
goat:stand.shy+milk cow:sit.love H F | They arrived only four minutes late. | goat: May I offer you something to drink, madam? | cow: Not milk, please. I am not at work.
= tr_wrong ; The Train to Nowhere Else ; ~train ~station
H:sit.happy F:sit.happy | F: Is this the train to the sea? | H: Of course! It is blue! | It was the train to the mountains.
~snow H:look.shock F:look.shock train@b*1.6 | They got out in their swimsuits. | H: The sea is very white. | F: And very steep.
~station H:run F:run | They took the next one. | H: But now to the sea! | It was the train to the desert.
~desert H:look.sick F:look.happy | F: Sand! We are there! | H: And where is the water? | F: It is low tide. | H: ... Very low tide.
~station L:laugh.laugh H:stand.sick F:stand.sick | L: To the sea? With this train? It has never been there! It does not even like water!
train:stand.shy L:look.shock H F | train: Who says that? Nobody has ever asked me. I would love to go! They only never built the rails to the end!
~beach train:run.laugh H:ride.laugh F:ride.laugh | The last bit it went without rails. Across a meadow. Through a campsite. | train! I CAN SMELL IT! IT SMELLS OF FISH!
~beach train:sit.love H:lie.happy F:lie.happy | It put its wheels in the water. | *Hissssss.* | train: Aaaah. Forty years on hot rails. You two had better go home without me.
= tr_tunnel ; The Tunnel Without an End ; ~train ~mountain
H:sit F:sit !dark | It got dark. | F: A tunnel! I love tunnels! | H: Then enjoy it. It is only a short one.
H:sit.hmm F:sit.hmm !dark | They waited. It stayed dark. | F: You said short. | H: It is a long short one.
F:show.happy+sandwich H:sit !dark | They ate. They sang all the songs that they knew. They sang the ones that they did not know. It was still dark.
H:up+lantern F:look L:sit.scared !dark | L: I have been sitting here since Tuesday. | H: In the tunnel? | L: Is this a tunnel? I thought I had gone blind!
H:walk+lantern F:walk !dark | {H} went to the front with a lamp. Coach one. Coach two. In front, in the engine, somebody snored.
bear:sit.sleep^cap H:look.shock F:look.shock !dark | The driver was asleep. | F: And the train? | H: The train has been standing here all the time.
bear:stand.shy^cap F:laugh.laugh H:stand | bear: It was so nice and dark. I only wanted to close my eyes. For a minute.
H:push.happy bear:ride.happy^cap F:cheer | *TOOOOT!* | After three metres they were out of the tunnel. It was a wonderful day. It was Thursday.
`, 'trains');
    world('food', { type: 'story', icon: '🍔', name: 'When Food Comes Alive', keys: 'sweets eat hungry', word: 'food', colours: ['#ea580c', '#fde68a'], about: 'Never tickle a pancake.', cast: 'burger donut banana icecream pizza egg taco cupcake', sets: 'kitchen restaurant shop candyland kitchen street garden farm', locals: 'fries popcorn cookie tomato cheese hotdog lemon broccoli toaster watermelon', villain: 'chili onion fork', things: 'cherry:golden cherry:1.5, crown:sugar crown, bigcake:royal cake, spoon#f7bf2b:golden spoon, honey:magic honey', wow: 'Holy guacamole! / Hot potatoes! / Crispy crumbs!', food: 'sunlight, salt water, sauce, sprinkles', towns: 'Lunchville, Cheddar Hill, Upper Crust, Snacktown', boss: 'the head chef', job: 'snack', home: 'kitchen', crowd: 'snacks' });
    episodes(`
= fo_fridge ; What the Fridge Light Does at Night ; ~kitchen ~restaurant
H:stand F:stand cheese:up.smug !night | cheese: Do you want to know a secret? When the door is closed, the light does NOT go out!
F:look.wow H:look.wow cheese:stand.smug !night | H: Really? What does it do then? | cheese? It dances.
H:sneak F:sneak !night | They hid between the milk and the mustard. The door closed. | *Clap.* | It was dark. Then ... *ping!*
tomato:dance.laugh lemon:dance.laugh H:look.wow F:look.wow *notes@tomato | Coloured light! Music! The tomatoes danced the tango! The eggs danced very, very carefully!
broccoli:hips.cool H:dance F:dance *notes@broccoli | broccoli: Nobody likes me out there. But in here I am the best dancer of all!
cheese:run.shock H:stand.shock F:stand.shock broccoli:stand.shock | *Tap. Tap. Tap.* | cheese! SOMEBODY IS COMING! PLACES, EVERYBODY!
kid:look.hmm@r H:stand.blank F:stand.blank | The door opened. It was quiet. Everything stood where it always stood. | kid: Hm. Why is the broccoli out of breath?
kid:hug.happy broccoli:stand.love H:look F:look | kid: You look so ... fresh today. I will try you. Only a small bite. | It was the happiest evening in the broccoli's life.

= fo_onion ; Nobody Can Hug the Onion ; ~kitchen ~garden ~farm ~shop
onion:stand.sad H F | onion: Hello! Shall we play? | H: Sure! | One minute later all of them were crying.
H:cry F:cry onion:stand.shock *tears@H | F: I am not sad! I do not know why I ... boo-hoo-hoo! | onion: It is always like that. I am sorry.
onion:walk.sad H:cry F:cry | onion: Whoever comes near me cries. I have never been hugged. Not even by my mother. She was an onion, too. We both cried.
H:think F:up.happy *idea@F | F: I have an idea! | {F} ran away and came back with something on {F:his} face.
F:hug.love^space onion:stand.wow H:look.wow^space | It was a diving mask. | F: So. Come here. | onion: What are you doing? | F: I am hugging you.
onion:cry.love F:hug.love^space H:hug.love^space *tears@onion | It was very quiet. And then somebody cried after all. This time it was the onion. | onion: So THAT is what it is like.
L:hug^space M:hug^space onion:laugh.love | Now there is a box with diving masks at the gate. | onion: One after the other, please! There is enough of me! I have eleven layers!
= fo_ice ; Do Not Melt Now! ; ~kitchen ~street ~candyland
icecream:run.shock H F | icecream: Quick! Is there a cold place anywhere? I am dripping! | *Plip.* | F: On my foot. Vanilla. Nice.
H:run.strong icecream:run.sick F:run | H: To the freezer! It is only four streets away! | *Plip. Plip.* | icecream: I am getting shorter!
icecream:stand.sad*0.8 H:beg L:shrug | L: The freezer? It broke this morning. | icecream: Then that is the end. Tell my cone that I loved him.
F:run.happy+umbrella H:run+book icecream:sit.sick*0.7 | F: Shade! | H: Wind! | {F} held the umbrella. {H} flapped with a book. | icecream: That is nice. But I am still dripping.
penguin:walk.happy+snowball H:look.wow icecream:look.wow*0.6 F | Then a penguin came by with a cart. | penguin: Snow for sale! Fresh snow! Who wants some?
H:up.happy penguin:stand.happy icecream:cheer.love*0.6 F:cheer | H! ALL OF IT! | They dug the ice cream in up to the cherry. | icecream: Aaaaaah.
icecream:stand.proud*1.1 H:laugh.laugh F:laugh.laugh | In the morning it was there again. A bit bigger than before. | F: And a bit more snow taste. | icecream: I call it "winter dream."
`, 'food');
    world('toys', { type: 'story', icon: '🧩', name: 'Toys at Midnight', word: 'toy', colours: ['#7c3aed', '#f59e0b'], about: 'When the children sleep, the toy box opens.', cast: 'teddy robot mini cuby duckling dino toycar train', sets: 'toyroom bedroom livingroom toyroom kitchen bathroom shop stage', locals: 'teddy robot duckling mini drum sock teapot ball dino snowman', villain: 'cat robotvac spider', things: 'key:wind-up key, star:glow star, cube:biggest cube, drum:tin drum, crown:paper crown, ball:bouncy ball', wow: 'Holy toy box! / Squeak and double squeak! / Wind me up!', food: 'pretend tea, plastic cake, cookie crumbs, button soup', towns: 'Toy Shelf Town, Carpet City, Under-the-Bed, Blockburg', boss: 'the oldest teddy', job: 'toy', home: 'toyroom', crowd: 'toys' });
    episodes(`
= to_vac ; The Monster That Eats Everything ; ~toyroom ~livingroom ~bedroom
L:run.shock H F !night | L! IT IS COMING! IT EATS EVERYTHING! IT HAS EATEN MY LEFT ARM! | *Wrrrrrrr ...*
robotvac:walk.evil@r H:hide.shock F:hide.shock !night | It was round. It was flat. It had one red eye. | *Wrrrr. Slurp.* | There went a building brick.
F:run.shock robotvac:run@rr H:pull.shock !night | *SLURP!* | F! MY SHOE! IT HAS MY SHOE! | H: Let go of the shoe! | F! NEVER! IT IS MY LEFT ONE!
H:look.hmm robotvac:stand.sad@r F:hide !night | Then it bumped into the leg of the table. *Clonk.* Again. *Clonk.* And again. | robotvac: Ow. Ow. Ow.
H:stand.shy robotvac:cry@r F !night | H: Are you all right? | robotvac: I do not see anything! I only ever drive around and bump into things! And everybody runs away!
F:hips.angry robotvac:beg.shy@r H !night | F: You eat us! | robotvac: I thought that you were crumbs! I am so sorry! I have a tummy full of arms!
robotvac:sit.shy H:pull F:hold.happy+shoe L:cheer !night | They opened the tummy. In it were four arms, one shoe, nine bricks, and the missing piece of the jigsaw puzzle from 2019.
F:ride.laugh@robotvac robotvac:run.happy H:cheer L:cheer !night | Now {F} sits on top and says: | F: Left! Right! Stop, that is a sock! | It is the best taxi in the whole toy room.
= to_out ; Lost Behind the Radiator ; ~toyroom ~livingroom ~bedroom
H:look+lantern F:look !night | F: Psst! Do you hear that? Somebody is humming behind the radiator!
H:climb F:climb.sick !dark | They climbed in. It was warm. It was dusty. It was dark. | F: I have something in my nose. I think it is a very old raisin.
duckling:stand.wow H:look.wow F:look.wow !dark | duckling: Oh! Visitors! Is it still 1998?
H:sit.shock F:sit.shock duckling:sit.happy !dark | H: You have been here since THEN? | duckling: I fell down at the birthday party. They will surely find me soon. They are looking for me.
F:think.sad H:look.sad duckling:sit.happy !dark | {H} and {F} looked at each other. The boy from back then was a grown-up man now. He had a beard and a car.
H:pull.strong duckling:stand.shock F:push.strong | They pulled it out. They washed it. | *Squeeeak!* | duckling: I can still do it!
man:look.wow+duckling H:hide F:hide !morning | In the morning they put it on the breakfast table. The man with the beard came in. He stood still for a very long time.
man:hug.love+duckling H:hide.love F:hide.cry | man: There you are. I have looked for you everywhere. | F? He said EVERYWHERE. | H? I heard it. | duckling? You see?
= to_new ; The New Toy in the Box ; ~toyroom ~bedroom
robot:hips.smug H F L | robot: Good day. I am new. I have forty-two functions, a light, and an app. And what can you do?
teddy:stand.shy H:stand F:stand robot:stand.smug | teddy: I ... am soft. | robot: And what else? | teddy: Only soft.
robot:laugh.laugh teddy:walk.sad H:hips.angry | robot: Ha! Then you are ready for the basement! | The teddy went behind the curtain. His ear hung down even more than usual.
~bedroom kid:cry H:look F:look !night | In the night the child had a bad dream. | robot: Now you will see! Function nine! COMFORT! | *PEW! PEW! BLINK! BLINK!*
~bedroom kid:cry.shock robot:stand.shock H:hide !night | Now it cried even more. | robot: Function ten? Function eleven? ... I have nothing left.
~bedroom teddy:hug.love kid:hug.sleep robot:look.shy !night | Then the teddy climbed onto the bed. He did nothing at all. He was only soft. The child held him and slept.
robot:sit.shy teddy:sit.happy H:sit F:sit !night | robot: How ... how do you do that? | teddy: I do not know. I just stay. | robot: That is not in my manual.
teddy:show.happy robot:hug.shy H:laugh.laugh F:laugh.laugh | teddy: Come here. I will show you. First you switch off the light. Then you put your arm here. | robot: Like that? | *Clonk.* | teddy: ... We will practise.
`, 'toys');
    world('time', { type: 'story', icon: '⏰', name: 'The Wobbly Time Machine', word: 'time travel', colours: ['#0f766e', '#fbbf24'], about: 'Yesterday, tomorrow, and one Tuesday too often.', cast: 'owl+goggles mouse+goggles boy girl robot rabbit+top cat+goggles dog+goggles', sets: 'lab castle pyramids jungle city space village museum', locals: 'dino pig+knight mummy robot monkey cat+pharaoh lion+crown grandpa horse skeleton', villain: 'fox+top robot raccoon', things: 'clock:first clock, hourglass:magic hourglass, crown:old crown, key#f7bf2b:time key, bigegg:last dinosaur egg', wow: 'Ticking teapots! / Great Scott-ish terriers! / Holy yesterday!', food: 'yesterday soup, future pizza, old bread, tomorrow pie', towns: 'Nowville, Then Town, Clock Corner, Later-on-Sea', boss: 'the keeper of time', job: 'time traveller', home: 'lab', crowd: 'people' });
    episodes(`
= ti_self ; Good Morning, Me! ; ~lab ~city ~village
H:push.happy clock@r*2 F:look | H: We will only go back one hour! What could go wrong? | *DING DANG DONG ... SWISH!*
H:stand.shock F:stand.shock | There stood {H} and {F}. And opposite them stood ... {H} and {F}. | F: I look much better from the front than I thought!
F:hips.proud H:look.shock | F: Hello, me! | -: Hello, me! Nice hat! | H? This can take a while.
H:think F:up.happy | -: If you come from the future, then tell us what will happen! | H: You will meet yourselves. | -: ... Oh. True.
F:run.happy+cake H:hips | {F} and the other {F} went shopping together. | F: One cake for me, please. And one for me.
H:up.shock F:eat.yum+cake | H: Quick! We must go back before the hour is over! Otherwise we will be here twice forever! | F: Would that be so bad?
H:run.strong F:run+cake clock@r*2 | *DING DANG DONG ... SWISH!* | They were back. | H: Phew. Everything as before.
F:look.hmm H:sit.shock | F: {H}? Which one am I? | H: What do you mean? | F: The one with the cake or the one without? | There was no cake. | F! I HAVE EATEN MYSELF OUT OF IT!
= ti_wheel ; Who Invented the Wheel? ; ~jungle ~meadow ~village
monkey:push.sick rock@r H:look F:look | They landed in the Stone Age. A monkey was pushing a stone. The stone was square. | *Thump. Thump.*
F:up.shock H:stop | F: But a wheel must be round! | H: Psst! We must not change anything! Otherwise everything will be different at home!
monkey:sit.sad H:look.shy F:look.shy | monkey: Ugga. | He looked at the stone. He looked at the hill. | F? I cannot watch this.
F:eat+donut H:look.shock monkey:look.wow | {F} turned away and ate a donut. It fell out of {F:his} hand. It rolled down the hill. It rolled, and rolled, and rolled.
monkey:look.wow donut@r H:hide.shock | It was very quiet in the Stone Age. | monkey: ... Ugga?
monkey:run.happy donut@r*2 H:look F:look | monkey! UGGA! UGGA UGGA! | He ran home, and hammered the whole night long.
H:run.shock F:run.shock | H: What have you done? Away from here! | *SWISH!* | At home they looked around. The cars had round wheels. Everything was as always.
~museum H:look F:look.shock donut@c*2 | Only the museum had something new. "THE FIRST WHEEL. 9,000 YEARS OLD." It had pink icing. | F? Do not say anything. | H? I am not saying anything.
= ti_future ; Pizza From the Year 3000 ; ~city ~space ~lab
robot:bow.happy H:look.wow F:look.wow | robot: Welcome to the year 3000! Everything is better here! Nobody has to do anything anymore!
F:up.yum robot:show.proud+candy H | F: I am hungry! Do you have pizza? | robot: Certainly! | The robot handed over a small pill. | robot: One pizza. With cheese.
F:eat.shock H:look | {F} swallowed it. | F: That was it? Where is the crust? Where are the strings of cheese? | robot: What is a crust?
F:hips.strong H:up.happy robot:stand.hmm | F: Bring me flour! Tomatoes! And a table! | robot: What is ... flour?
F:up.laugh+pizza H:laugh.laugh robot:look.wow *dust@F | The dough flew to the ceiling. It fell on the robot. There was sauce on the wall. The whole street came to look.
alien:eat.love robot:eat.love cow:eat.love F:hips.proud | Then they tried it. It was hot. It dripped. There was a string of cheese from one chin to the next. | robot! ERROR! TOO GOOD!
robot:stand.shy H:stand F:stand | robot: Why did we ever stop that? | H: I think you wanted to save time. | robot: And what did we do with the time?
robot:wave.love^chef H:wave F:wave | When they flew home, there was a sign over the biggest square of the year 3000: "PIZZA. TAKES ONE HOUR. PLEASE TALK TO EACH OTHER WHILE YOU WAIT."
`, 'time');
    world('magic', { type: 'story', icon: '🪄', name: 'Magic School', word: 'magic', colours: ['#6d28d9', '#f0abfc'], about: 'Hocus pocus, and now the teacher is a teapot.', cast: 'cat+wizard frog+wizard owl+wizard mouse+wizard girl+wizard boy+wizard rabbit+top dragon+wizard', sets: 'castlehall classroom library darkforest castle dungeon clouds crystalcave', locals: 'owl+wizard cat+witch ghost book broom cauldron dragon toad+crown teapot spider', villain: 'cat+witch fox+wizard skeleton+wizard', things: 'wand#f7bf2b:golden wand, book:spell book, potion:love potion, crown:wizard crown, magiclamp:magic lamp, star:wishing star', wow: 'Hocus pocus! / Abraca-oops! / Holy wand!', food: 'frog-free soup, magic beans, chocolate mice, flying pancakes', towns: 'Wandville, Hocus Hill, Spellbury, Upper Pocus', boss: 'the head wizard', job: 'wizard', home: 'castlehall', crowd: 'wizards' });
    episodes(`
= ma_teapot ; The Teacher Is a Teapot ; ~classroom ~castlehall
owl:up.happy^wizard H F | owl: Today we learn the word for "tidy." Say it very clearly! TI-DI-US! | F: Tee-di-us!
F:up.shock+wand H:look.shock teapot@r *poof@teapot | *PUFF!* | Where the teacher had stood, there was now a teapot. With glasses.
teapot:stand.angry H:hide.shock F:beg | teapot! {F}! CHANGE ME BACK AT ONCE! | Steam came out of the spout.
F:read.sick+book H:look teapot:stand.angry | F: It does not say here how that works. It only says: "See under TEACHER." And under TEACHER it says: "See under TEAPOT."
F:up.scared+wand teapot:stand.shock H:hide *poof@teapot | F: Tea-back-us? | *PUFF!* | Now he was a teapot with feathers. | F: That is halfway!
H:up.happy+wand F:beg teapot:stand.hmm | H: Wait. The word was "tidy." Have you ever tidied up, {F}? | F: ... What has that got to do with it?
F:carry.sick+broom H:sit.cool+book teapot:stand.happy | It took the whole afternoon. {F} tidied the classroom, the desk, and the drawer with the old sandwich. | *Ping!*
owl:hips.proud^wizard F:lie.sick H:laugh.laugh | There he was again. | owl: You see? You do not have to say magic words. You have to DO them. | F: And why does your hat whistle? | owl: That may stay. It is practical.
= ma_broom ; The Broom Has a Will of Its Own ; ~castle ~castlehall ~darkforest ~clouds
broom:stand.happy H:look F:look | F: My first flying broom! | broom: My first beginner. | F: You can talk? | broom: Unfortunately I must.
F:ride.shy@broom broom:stand.bored H | F: Fly! | broom: What is the magic word? | F: ... Please? | broom: Now we are talking.
F:fly.shock@up broom:fly.happy@lu H:up.shock | *WHOOOOSH!* | F! NOT SO HIGH! | broom: Higher? With pleasure!
F:fly.scared@l broom:fly.cool@r | broom: On the left you see the castle. On the right the teacher in the bath. | F! TURN AWAY!
~clouds broom:sit.sad F:sit.hmm | On a cloud it stopped. | broom: Do you know what I have to do otherwise? Sweep the basement. The whole day.
F:think broom:sit.sad ~clouds | F: And I have to do math. The whole day. | They sat there for a while and looked down. Everything was small. Even the basement. Even the math.
F:up.happy broom:look.wow ~clouds | F: You help me with the math, and I will hold the dustpan? | broom: Seven times eight? | F: ... Fifty-four? | broom: This will be hard work.
F:walk.happy broom:walk.happy H:look.wow | Now the basement shines. And {F} has the second-best mark in math. The best one belongs to a broom.
= ma_wish ; Careful, That Was a Spell! ; ~castlehall ~classroom ~library
F:sit.bored H:sit owl:stand.bored^wizard | F: This is so boring that my feet are falling asleep! | *Ping!* | F? Oh. They really are.
H:laugh.shock duck:stand.shock^wizard | H: Ha ha! You silly goose! | *Ping!* | duck: ... HONK?
owl:look.shock^wizard H:hide duck:stand.angry^wizard | owl: Who left the wishing powder open? Everything that you say comes true! Nobody speaks! Not one word!
H:hide.shock duck:stand.angry owl:stand.sick^wizard | H? Now I must not say anything wrong. Nothing with animals. Nothing with food. Nothing with holes.
L:run.happy H:beg.shock owl:up.shock^wizard | The door opened. | L: Good morning! I am so hungry that I could eat a horse! | *Ping!*
horse:stand.blank^chef L:look.shock H:sit.sick | On the table stood a horse. On a plate. With parsley. | horse: I beg your pardon?
H:up.strong owl:look.wow^wizard duck:look.wow horse:look | {H} thought for a very long time. Then {H:he} said it slowly: | H: I wish that everything was good again. | *Ping!*
F:cheer.love H:hug.love owl:laugh.laugh^wizard horse:wave@r | F: Honk! I mean: thanks! | The horse stayed. It liked it there. | owl: And let that be a lesson to ... no. I am not saying anything.
`, 'magic');
    world('giants', { type: 'story', icon: '🦶', name: 'Giants and Tiny Ones', word: 'giant', colours: ['#57534e', '#a3e635'], about: 'One of them is as big as a house. One of them is as big as a thumb.', cast: 'mouse ant ladybug hedgehog snail frog boy girl', sets: 'meadow mountain forest village castle garden cave kitchen', locals: 'giant troll worm bee ladybug sheep cow giant+cap spider bluebird', villain: 'giant troll crow', things: 'spoon#f7bf2b:giant golden spoon:1.4, sock:giant sock:1.3, button:giant button:1.3, key:giant key:1.4, cheese:giant cheese:1.4', wow: 'Big feet and little shoes! / Holy giant! / Thumbs and thunder!', food: 'one pea, giant soup, breadcrumb, half a raisin', towns: 'Thumbville, Little Corner, Big Toe Hill, Under-the-Leaf', boss: 'the smallest king', job: 'hero', home: 'meadow', crowd: 'little people' });
    episodes(`
= gi_shoe ; Moving Into a Shoe ; ~meadow ~forest ~garden ~village
H:look.wow F:look.wow boot@c*3 | In the grass stood a giant boot. | H: A house! With a tongue! | F: And with a view of the laces!
boot@c*3 F:carry.happy+lampthing H:carry.happy+pillow | They moved in. The bedroom was in the toes. The kitchen was in the heel. | F: It smells a bit. | H: That is called "character."
boot@c*3 H:lie.sleep F:lie.sleep !night | It was the best night of their lives. Warm, dark and very soft.
giant:look.sick*2@b boot@r*2.4 H:sit.shock F:sit.shock !morning | *THUMP. THUMP.* | giant: Where is my other boot? I have a cold foot!
giant:stand.happy*2@b H:scared F:scared boot@r*2.4 | giant: Ah! There it is! | He put his foot in. | H! STOP! OCCUPIED!
giant:jump.laugh*2@b F:tickle.shock@r H:tickle.shock@l | giant! HEE HEE HEE! THERE ARE CRUMBS IN MY BOOT! AND THEY TICKLE!
giant:look.shy*2@b H:hips.angry F:hips.angry | F: These crumbs LIVE here! | giant: Oh. I am sorry. I did not know that it was already rented.
giant:carry.happy*2@b H:cheer F:cheer | He gave them the boot. Forever. | H: And you? | giant: One boot is enough. I will hop. It is healthy.

= gi_sneeze ; Bless You, Mountain! ; ~mountain ~cave ~meadow
H:climb.strong F:climb.sick | They climbed up a hill. It was warm. It was soft. It had very long grass.
F:look.hmm H:stand | F: {H}? Here are two caves next to each other. A warm wind comes out of them. | H: Strange. And now it goes in again.
F:tickle.happy+feather H:look | F: I will tickle the cave a bit. | *Tickle, tickle.* | H: Why would you tickle a cave?
H:scared F:scared *crack@H | The hill began to shake. | -: Aaah ... aaaaah ... | F: Caves do not say "aaah."
H:fly.shock F:fly.shock *wind | *AAACHOOOOOOOO!* | They flew over three villages. They landed in a haystack.
giant:sit.shy*2.2@b H:sit.dizzy F:sit.dizzy | The hill sat up. It had a face. | giant: Bless me! Was that you in my nose?
F:beg.shy giant:laugh.laugh*2.2@b H | F: I thought that you were a mountain! | giant: That is the nicest thing that anybody has ever said to me. My mother always says: "Lose weight."
giant:lie.happy*2@b H:sit.happy@giant F:sit.happy@giant !night | He lay down again. They were allowed to sleep on his tummy. | giant: But please keep your hands off my nose.

= gi_dance ; The Giant Wants to Dance ; ~village ~meadow ~castle
L:up.happy H:dance F:dance *notes@L | A big party was on. All of them danced. Then the ground shook.
giant:beg.shy*2@b L:stand.shock H:look.shock | giant: May I join in? | L: NO! The last time you danced, we had to build the village again!
giant:walk.sad*1.8@far H:look.sad F:look.sad | giant: I understand. Then I will listen from far away. As always.
F:think H:stand | F: That is not fair. He has rhythm. He only has too much of it.
F:up.happy H:up.happy *idea@F | F: He could dance with his FINGERS! | They ran after him and told him.
giant:sit.happy*1.9@b H:dance.happy F:dance.happy | So the giant sat down next to the dance floor. He put two fingers on it. The fingers bowed. They were wearing little hats.
giant:sit.laugh*1.9@b L:dance.laugh M:dance.laugh *notes@L | The left finger danced with {L}. The right finger danced with all the grandmas, one after the other. It was very charming.
giant:sit.love*1.9@b H:cheer F:cheer *confetti | In the end they chose the king and queen of the dance. It was his left finger. | giant: He is blushing!
`, 'giants');
    world('aliens', { type: 'story', icon: '🛸', name: 'Aliens Next Door', word: 'alien', colours: ['#4d7c0f', '#a78bfa'], about: 'They only want to borrow some sugar.', cast: 'kid girl dog cat pig boy cow rabbit', sets: 'street garden farm city meadow livingroom shop alienland', locals: 'alien alien+cap alien+bow cow grandma man+police sheep robot alien+party dog', villain: 'alien+crown robot', things: 'ufo:tiny flying saucer, star:space star, gem#4ade80:green crystal, toaster:holy toaster, meteor:warm meteor:1.2', wow: 'Zibble zabble! / Holy flying saucer! / Green and glowing!', food: 'moon milk, sugar, space noodles, garden gnome salad', towns: 'Normalville, Quiet Street, Nothing Happens, Upper Lawn', boss: 'the mayor', job: 'neighbour', home: 'street', crowd: 'neighbours' });
    episodes(`
= al_sugar ; May I Borrow Some Sugar? ; ~street ~garden ~livingroom
alien:up.shy H:stand.shock F:stand.shock | *Ding dong.* | alien: Good day. I am the new neighbour. Do you have some sugar? About four tons?
H:stand.blank F:stand.happy alien | H: Four TONS? | F: Come in! Do you take milk as well? | alien: Is that the white stuff that the spotted ones leak?
alien:look.love+toaster H F | alien: Oh! What is this? It is beautiful! It has two mouths! | F: That is a toaster. | alien: Is it married?
H:look.hmm alien:sit.happy F:sit | H: What do you need the sugar for? | alien: For the ship. It only flies when it is in a good mood.
ufo:stand.sad@c*1.4 H:look.wow F:look.wow | A flying saucer stood in the garden and made a sad face. | ufo: Everything is stupid.
F:hug.happy ufo:stand.hmm@c*1.4 H:show+cookie | {F} stroked it. {H} fed it cookies. They told it that it was very round.
ufo:fly.love@up*1.4 alien:cheer H:cheer F:cheer | ufo: Wheee! | It worked! Without any sugar at all! | alien: So it only wanted somebody to be nice to it!
alien:wave.love H:wave F:wave toaster:stand.happy@r | The next day a letter lay in front of the door: "Dear neighbours. I have asked him. He said PING. The wedding is on Sunday."
= al_cow ; We Have Come for Your Leader ; ~farm ~meadow
alien:up.strong cow:eat.bored H:hide F:hide | alien: Earthling! Take me to your leader! | cow: Moo.
alien:bow cow:stand.bored H:look | alien: You ARE the leader? Forgive me, your majesty! | They knelt down in front of the cow. All eleven of them.
H:run.shock alien:stand.hmm F:run cow | H: Wait! That is a cow! | alien: Moo means "yes, I am the boss" in our language. She has said it four times.
cow:stand.proud^crown alien:cheer H:stand.blank | They put a crown on her. They brought her presents: a glowing stone, a carpet, a remote control for the moon.
F:look.shock cow:eat.happy^crown *lightning | The cow stepped on the remote control. | F: Um ... is the moon supposed to do that? | It went left. Then right.
alien:listen.love cow:stand.happy^crown H F | alien: Oh great leader, what is the meaning of life? | cow: Moo. | alien: Of course. So simple. So deep.
alien:wave.love cow:walk.happy^crown H:wave F:wave | They flew home happy. | H: What will they tell there? | F: The truth: eat grass, and look into the distance.
cow:sit.cool^crown H:sit F:sit !night | Since then there is peace in the whole galaxy. The cow does not know anything about it. Or she just does not say it.
= al_school ; Show and Tell ; ~street ~city ~livingroom
~classroom alien:hide.shy H:stand F:stand | H: Today everybody brings something along and tells about it. This is my neighbour. He has eleven toes. On one foot.
~classroom alien:stand.scared cow:look.wow pig:look.wow | alien: Zibble. | It was very quiet. Somebody dropped a pencil. | *Clack.* | alien: Zibble?
~classroom pig:up.hmm alien:look.shy | pig: Why are you green? | alien: Why are you pink? | pig: ... I do not know. | alien: Me, too.
~classroom kid:up.happy alien:stand.happy F | kid: Can you do something special? | alien: I can turn off my nose. | *Click.* | kid: WOW.
~classroom alien:flip.laugh H:laugh.laugh kid:laugh.laugh | Then he showed them how to fall upwards. | *Plop. Plop. Plop.* | The whole class stuck to the ceiling.
~classroom owl:look.shock^wizard H:float.shy@up F:float.shy@lu | The teacher came in. She looked at the empty chairs. She looked up. | owl: ... Is this about geography?
~classroom owl:sit.happy^wizard alien:show.proud H:sit F:sit | owl: Then tell us: where is your home? | He pointed out of the window, a bit to the left, a bit further up. | alien: There. It is the one that waves.
~classroom alien:hug.love kid:hug.love H:cheer F:cheer *hearts@alien | At the end every child wanted to sit next to him. | alien: What is this warm feeling? | F: That is called "Monday, but nice."
`, 'aliens');
    world('treasure', { type: 'story', icon: '💰', name: 'The Treasure Hunters', word: 'treasure', colours: ['#854d0e', '#fde047'], about: 'Old maps, trapdoors, and a chest inside a chest.', cast: 'fox+safari cat+safari mouse+safari monkey+safari girl+safari boy+safari raccoon+safari dog+safari', sets: 'pyramids jungle cave crystalcave desert island castle waterfall', locals: 'camel monkey mummy skeleton parrot snake bat turtle crocodile spider', villain: 'raccoon+top fox+top snake', things: 'gem#ef4444:red ruby, crown:lost crown, coin:oldest coin:1.4, map#e9cf8f:lost map, chest:golden chest, key:skeleton key', wow: 'X marks the oops! / Holy trapdoor! / Glitter and gold!', food: 'dates, dusty cookie, coconut, sandwich with sand', towns: 'Digville, Goldport, Old Map Town, Treasure Cove', boss: 'the professor', job: 'treasure hunter', home: 'desert', crowd: 'people' });
    episodes(`
= tr_chest ; A Chest in a Chest in a Chest ; ~cave ~crystalcave ~island ~desert
chest@c H:cheer F:cheer | H! THE TREASURE CHEST! | They opened it. | *Creak.* | In it was ... a chest.
chest@c*0.85 H:look.hmm F:look | F: A bit smaller. | H: That is a trick! They open it quickly and give up! We do not give up!
chest@c*0.7 H:pull F:look | In the second chest was a third one. In the third one was a fourth one. | F: I have the feeling that this is not about gold.
chest@c*0.5 F:up H:sit.sick | At number eleven {H} had blisters. | F: I will do the next one. | It was as big as a matchbox.
F:hold.wow H:look.wow | In it was the smallest chest in the world. In that one was a note. You needed a magnifier to read it.
H:read+magnifier F:look | "Congratulations! You are patient. Now look at what you have." | H: What do we have?
chest@l chest@c*0.8 chest@r*0.6 H:think F:think | They looked around. They had twelve chests. Beautiful ones, with golden locks. Big, small, tiny.
L:cheer M:cheer H:show.happy F:show.happy | In {town} they sold them all. Everybody has something small that needs a safe place. | F: And the smallest one? | H: We will keep that. The note is in it.
= tr_trap ; Do Not Touch the Floor, the Walls or the Ceiling ; ~pyramids ~cave ~castle
H:read F:stand | On the wall stood: "Whoever touches the floor is turned to stone. Whoever touches the wall is turned to salt. Whoever touches the ceiling is turned to cheese."
F:stand.hmm H:stand.shock | F: {H}? We are standing on the floor. | It was very quiet. They looked at their feet. | H: ... Do you feel anything?
H:stand.blank F:stand.blank | F: I am a bit cold. | H: That is how it begins. | They did not move anymore. Not even their noses.
bat:fly.hmm H:stand.blank F:stand.blank | A bat flew past. | bat: What are you doing there? | H? We have been turned to stone. | bat: You are talking.
F:jump.wow H:look.shock bat:fly.laugh@ru | {F} lifted one foot. Then the other. | F: I am not stone! | bat: The writing is only there so that nobody puts their feet on the furniture.
bat:show.proud@r H:look.wow F:look.wow bed@b | Behind the wall was a nice small apartment. With a sofa, a lamp, and a sign: "PLEASE TAKE OFF YOUR SHOES." | bat: Nobody ever reads that one.
F:look.yum H:sit bat:show.happy+cheese | F: And whoever touches the ceiling is really turned to cheese? | bat: No. The cheese hangs up there. Because of the mice. | F: That is the best treasure so far.
`, 'treasure');
    world('camping', { type: 'story', icon: '⛺', name: 'Camping Chaos', word: 'camping', colours: ['#166534', '#fb923c'], about: 'The tent is wet. The soup is burnt. It is wonderful.', cast: 'bear raccoon squirrel hedgehog kid girl dog rabbit', sets: 'forest meadow river mountain waterfall darkforest beach village', locals: 'owl beaver deer moose frog cow bee skunk man+safari sheep', villain: 'raccoon crow skunk', things: 'lantern:magic lantern, kite:giant kite, guitar:camp guitar, honey:last honey pot, telescope:star telescope', wow: 'Holy marshmallow! / Pegs and poles! / Owls and towels!', food: 'marshmallow, burnt sausage, stick bread, bean soup', towns: 'Camp Cucumber, Lake Mosquito, Tent Town, Pine Corner', boss: 'the camp leader', job: 'camper', home: 'forest', crowd: 'campers' });
    episodes(`
= ca_tent ; How to Put Up a Tent in 97 Easy Steps ; ~forest ~meadow ~mountain ~beach
H:read+book F:hold.happy+rope | H: Step one: stick pole A into hole B. | F: I have pole C. It fits nowhere. But it is pretty.
H:pull.strong F:pull.strong | H: Step nineteen: pull on the red rope! | F: I have pulled! | *FLAP!* | H: On the OTHER red rope!
F:scared.shock^bucket H:look | F: {H}? I am in the tent! | H: You are IN the tent. As in: you are wearing it. | F: Is that not right?
H:read.sick+book F:lie.sick !evening | H: Step sixty-four: "Now the tent looks like the one in the picture." | They looked. It looked like a tired cow.
cow:stand.shock H:run F:run tentt@c | A cow came along. She saw the tent. | cow: Aunt Berta? Are you all right?
H:sit.sick F:look+book | F: Look, {H}. On the last page it says: "This is the book for the washing machine."
H:laugh.laugh F:laugh.laugh !night !stardust | They laughed so much that they lay on their backs. Above them were all the stars in the world. | F: Who needs a roof?
H:lie.sleep F:lie.sleep cow:sit.happy !night | They slept without a tent. It was warm. Next to them lay the cow. In the end she had put her head on Aunt Berta.
= ca_story ; The Scariest Story in the World ; ~forest ~darkforest ~meadow
fire@c H:up.evil@l F:sit.scared@r !night | H: Now I will tell the scariest story in the world! It was a night like this ... | F: Do you have one about a night like yesterday?
fire@c H:up.open@l F:scared@r !night | H: And in the dark something crept closer! It had three eyes! | F: Two are enough! Can it have two?
fire@c H:up.evil@l F:hide.shock@r !night | H: And it called: "Who has my golden arm?" | *Crack.* | It was very quiet. | F: That was in the story, right?
H:stand.shock@l F:scared@r fire@c !night *exclaim@H | H: No. That was behind me.
moose:look.shy@rr H:hide.shock F:hide.shock fire@c !night | A big shadow with horns came out of the trees. It came closer. It cleared its throat.
moose:sit.scared@r H:look.wow F:look.wow fire@c !night | moose: Excuse me. How does it go on? I was standing over there, and now I am afraid to go home.
moose:hug.scared H:hug.scared F:hug.scared fire@c !night | H: It ... it goes on nicely! The monster finds its arm! | F: And then it makes pancakes! | moose: With honey?
moose:lie.sleep F:lie.sleep H:sit.sick !night | The two of them fell asleep at once. Only {H} lay awake. | H? And if somebody really comes because of the arm?
`, 'camping');
    world('winter', { type: 'story', icon: '⛄', name: 'Winter Wonders', word: 'winter', colours: ['#0ea5e9', '#f1f5f9'], about: 'Snowballs, frozen noses, and hot chocolate.', cast: 'penguin snowman polarbear rabbit+beanie kid+beanie girl+beanie fox+beanie seal', sets: 'snow icecave mountain village snow forest livingroom cliff', locals: 'snowman penguin seal walrus polarbear owl+beanie deer sheep wolf+beanie grandma+beanie', villain: 'wolf walrus crow', things: 'star:ice star, bell:sleigh bell, crown#a5f3fc:ice crown, sled:golden sled, snowflake:first snowflake', wow: 'Holy icicle! / Jingle and slip! / Freezing feathers!', food: 'hot chocolate, snow cake, hot soup, cinnamon star', towns: 'Snowville, Icicle Hill, Mittenburg, Cold Corner', boss: 'the snow queen', job: 'sled driver', home: 'snow', crowd: 'snow people' });
    episodes(`
= wi_ball ; The Smallest Snowball ; ~snow ~mountain ~village ~cliff
F:throw.happy+snowball H:look !snowing | {F} made a very small snowball and threw it down the hill. | F: There. That was my winter sport for today.
H:look F:look snowball@r*1.6 | It rolled. It got a bit bigger. | H: How cute.
F:look.shock H:look.shock snowball@r*3 | It rolled on. Now it was as big as a car. | F: It does not stop.
L:run.shock M:run.shock snowball@b*5 | *RRRRUMBLE!* | It took a fence along. A bench. Grandpa's sled. With Grandpa on it.
H:run F:run.shock | F! LOOK OUT! I AM VERY SORRY! IT WAS SO SMALL IN THE BEGINNING!
snowball@b*5 H:look.shock F:hide.shock | At the bottom it stopped. In the middle of the market. It was as high as the church.
L:hips.angry H:stand.shy F:stand.shy | L: WHO WAS THAT? | {F} put up {F:his} hand. | F: I would like to say that the hill helped.
kid:slip.laugh L:slip.laugh snowball@b*5 H:cheer F:cheer | But then the first child slid down from it. Then the second one. In the evening the whole town was in line. | L: Can you throw one more? For next door?
= wi_nose ; Whose Nose Is It? ; ~snow ~village ~forest
snowman:stand.shock H F !snowing | snowman: My nose is gone! | H: What did it look like? | snowman: Orange! Long! A bit bitten!
rabbit:stand.blank H:look.hmm F:point !snowing | Next to him stood a rabbit and chewed. | rabbit: Mmmf? | F: What do you have in your mouth? | rabbit: Nothing.
rabbit:cry H:hips F:hips snowman:stand.sad | rabbit: I was so hungry! Everything is under the snow! And it stood there, right in front of my nose! | snowman: It WAS my nose!
F:show.happy+banana snowman:stand.hmm H | They tried out other noses. A banana. | snowman: Now I look like a parrot. | A sausage. | snowman: Now all the dogs like me too much.
snowman:sit.sad rabbit:sit.sad H F | snowman: Without a nose I cannot smell the snow. | rabbit: What does it smell of? | snowman: Of quiet.
rabbit:dig.strong H:look F:look !snowing | The rabbit ran away. It dug. It dug the whole night. In the morning it came back, dirty up to the ears.
rabbit:show.love+carrot snowman:cry.love H F | It held a carrot in its paws. Its very last one, from its own basement. | rabbit: For you. I have only bitten it a little bit.
snowman:hug.love rabbit:hug.love H:cheer F:cheer | In spring, when the snowman was gone, a whole bed of carrots grew right there. The rabbit takes only one each year. The rest is for noses.
`, 'winter');
    world('circus', { type: 'story', icon: '🎪', name: 'Circus Tumbledown', word: 'circus', colours: ['#dc2626', '#fef3c7'], about: 'Roll up, roll up! And watch out for the pie.', cast: 'monkey+party bear+top seal dog+party elephant+bow mouse+top kid+party lion+top', sets: 'circus stage street meadow circus station village candyland', locals: 'lion elephant seal zebra cow mouse+top octopus man+top goat parrot', villain: 'fox+top crocodile+top', things: 'ball:juggling ball, trumpet:golden trumpet, crown:circus crown, cannon:circus cannon, balloon:last balloon', wow: 'Roll up and fall down! / Holy big top! / Pie in the sky!', food: 'popcorn, cotton candy, peanuts, cream pie', towns: 'Tumbletown, Big Top Hill, Popcorn Corner, Upper Trapeze', boss: 'the ring master', job: 'circus star', home: 'circus', crowd: 'people' });
    episodes(`
= cs_lion ; The Lion Is Afraid of the Mouse ; ~circus ~stage
L:up.open^top H F | L: And now: THE MOST DANGEROUS ANIMAL IN THE WORLD! | The drum rolled. | *Drrrrrrrr!*
lion:run.shock@r H:look F:look | lion! HELP! THERE IS SOMETHING IN MY CAGE! | He jumped into {F}'s arms. He was rather heavy.
mouse:stand.shy*0.7@c lion:hide.shock@r H:look.wow F | Out of the cage came a very small mouse. | mouse: Excuse me. I only wanted to ask for the time.
lion:scared.shock@r mouse:stand.hmm*0.7@c | lion: It has teeth! | mouse: YOU have teeth! | lion: But I know mine!
F:up.happy H:stand *idea@F lion:hide@rr | F: What if the mouse plays the dangerous animal? And the lion is the one who must be brave? | It was quiet. | lion: Me? Brave?
mouse:hips.strong*0.8^top lion:walk.scared@r H:cheer F:cheer | The next evening the mouse stood in the ring, with a tiny whip. | mouse! ROAR! | The lion trembled. And he went up to her.
lion:up.wow mouse:sit.happy*0.7@lion H:look F:look | He held out his paw. The mouse climbed up. Right up onto his nose. | lion? I am doing it. I AM DOING IT.
lion:cheer.laugh mouse:sit.proud*0.7@lion H:cheer F:cheer *confetti | The people cried with joy. | mouse: And what time is it now? | lion: Time for cheese!
= cs_cannon ; The Human Cannonball Does Not Want To ; ~circus ~meadow ~street
cannon@c*1.4 H:stand.shy^hard F:up | F: Three! Two! ... | H: Stop! I have to go to the toilet!
cannon@c*1.4 H:stand.shy^hard F:up | F: Three! Two! ... | H: Wait! I have forgotten to say goodbye to my cat!
cannon@c*1.4 H:beg^hard F:hips.bored | F: Three! ... | H: The wind! It comes from the left! | F: We are in a TENT, {H}!
cannon@c*1.4 H:sit.sad^hard F:sit | F: Are you afraid? | H: No. Yes. I do not like to fly alone. | F: Why did you not say so?
cannon@c*1.4 F:climb.happy H:climb.happy^hard L:up@rr | So they both climbed in. It was tight. Then {L} climbed in, too. And two pigeons. | -! THREE! TWO! ONE!
~sky H:fly.laugh^hard F:fly.laugh L:fly.laugh *smoke@H | *KA-BOOOOM!* | H! WHEEEEE! IT IS WONDERFUL! WHY DID NOBODY TELL ME THAT?
F:lie.dizzy H:up.laugh^hard L:lie.dizzy | They landed in the net, all in one heap. | H: Again! Again! | F: Three! Two! ... I have to go to the toilet.
`, 'circus');
    world('ninja', { type: 'story', icon: '🥷', name: 'The Clumsy Ninjas', word: 'ninja', colours: ['#111827', '#ef4444'], about: 'Silent as a shadow. Except for the vase.', cast: 'cat+ninja panda+ninja frog+ninja mouse+ninja pig+ninja turtle+ninja fox+ninja kid+ninja', sets: 'castle village mountain forest garden road castlehall street', locals: 'panda grandpa duck tiger monkey goat owl cow sushi lantern', villain: 'cat+ninja snake tiger', things: 'sword#f7bf2b:golden sword, lantern:dragon lantern, bell:temple bell, teapot:sacred teapot, book:book of silence', wow: 'Hi-ya and oh no! / Holy bamboo! / Silent but clumsy!', food: 'rice ball, noodle soup, sushi, green tea', towns: 'Hush Village, Bamboo Hill, Shadow Town, Quietville', boss: 'the old master', job: 'ninja', home: 'village', crowd: 'villagers' });
    episodes(`
= ni_quiet ; As Quiet as a Shadow ; ~castle ~castlehall ~village
H:tiptoe F:tiptoe !night | H? From now on: not one sound. We are shadows. We are air. | F? We are air with a sandwich.
F:sneak.shock H:stop !night | *Crunch.* | H? What was that? | F? The sandwich. It is a loud one.
H:sneak F:slip.shock teapot@r !night | {F} bumped into a vase. {F:He} caught it. {F:He} bumped into another vase. {F:He} caught that one, too. With {F:his} foot.
F:balance.scared H:look.shock teapot@l teapot@r !night | Now {F} held four vases and stood on one leg. | F? Do not make me laugh now. | H? I am not doing anything.
goat:walk.sleep H:hide F:balance.shock !night | A guard came by in his sleep. He stopped right in front of {F}. | goat? Mommy? | F? ... Yes, my child. Go to bed.
goat:walk.happy@rr F:balance.sick H:hide.laugh !night | goat? Good night, Mommy. | {H} had to bite {H:his} own sleeve.
F:stand.happy H:hips.proud !night | They had done it! Not one sound! {F} put down the last vase, very, very softly. | *...*
F:up.happy H:stand.shock cow:sit.shock pig:sit.shock !night *exclaim@H | F! WE ARE THE QUIETEST NINJAS IN THE WORLD! | *CRASH! CRASH! CRASH! CRASH!*

= ni_master ; The Master Catches a Fly ; ~mountain ~village ~garden
turtle:sit.sleep^ninja H F | The old master sat there and slept. A fly flew around his nose. | *Bzzz.*
fly:fly.happy@ru turtle:sit.sleep^ninja H:look.wow F:look.wow | Suddenly his hand moved. Very fast. | *Snap!* | He had caught the fly. Between two chopsticks. With his eyes closed.
H:beg F:beg turtle:sit.cool^ninja | H: Master! Teach us that! | turtle: Come back in ten years.
H:beg F:up.shy turtle:sit.hmm^ninja | F: Is there a faster way? | turtle: Yes. Come back in twenty years.
F:throw.sick H:slip.shock fly:fly.laugh@ru | They practised on their own. {F} caught a lamp. {H} caught {F}. The fly laughed.
H:sit.sad F:sit.sad turtle:sit.happy^ninja | H: We will never learn it. | turtle: What are you doing wrong? | F: We are too slow. | turtle: No. You want the fly. She does not want you.
turtle:show.happy^ninja fly:sit.happy@turtle H:look.wow F:look.wow | He opened his hand. The fly did not fly away. She sat down on his thumb. | turtle: This is Suki. We do that every morning. She has very good timing.
fly:fly.happy@c H:sit.happy F:sit.happy turtle:lie.sleep^ninja | Now {F} has a fly, too. She is called Olga. She never lets herself be caught. But she always comes to breakfast.
`, 'ninja');
    world('west', { type: 'story', icon: '🤠', name: 'The Wild Wobbly West', word: 'cowboy', colours: ['#b45309', '#fcd34d'], about: 'This town is big enough for all of us. And the horse.', cast: 'pig+cowboy cat+cowboy dog+cowboy mouse+cowboy kid+cowboy girl+cowboy horse+cowboy chicken+cowboy', sets: 'desert village street road desert mountain station farm', locals: 'horse cow snake grandma+cowboy man+cowboy cactus crow goat owl+cowboy turtle+cowboy', villain: 'fox+cowboy snake+cowboy crow+cowboy', things: 'star:sheriff star, moneybag:bag of gold, shoe#a16207:golden boot:1.3, bell:saloon bell, guitar:cowboy guitar', wow: 'Yee-haw and oh no! / Holy cactus! / Galloping beans!', food: 'beans, beans with beans, cactus juice, corn bread', towns: 'Dusty Gulch, Beanville, Cactus Creek, Lonely Horse', boss: 'the mayor', job: 'sheriff', home: 'street', crowd: 'cowboys' });
    episodes(`
= we_duel ; High Noon ; ~street ~desert ~village
V:hips.evil H:hips.strong F:hide | Twelve o'clock. The street was empty. {H} stood on one side, {V} on the other. | V: This town is too small for the two of us.
H:stand.hmm V:stand.hmm F | H: Is it? It has forty-one houses. | V: That is just what people say. | H: Ah.
H:stand.strong V:stand.strong !leaves | They looked at each other. A bush rolled past. A second bush rolled past. The second one wanted to overtake.
V:stand.sick H:stand.strong F:look+clock | V: How long do we have to stand here? | F: Until the clock strikes. | V: It has been striking twelve for ten minutes!
H:show.strong+banana V:show.strong+banana | Then they drew! Both at the same time! | *Swish!* | Both of them had a banana in their hand. | V: Oh.
H:look.shy V:look.shy | H: My water pistol is at home. My mother says that I always get everybody wet. | V: Mine, too!
H:eat.yum+banana V:eat.yum+banana F:sit | So they ate their bananas. | V: Good shot. | H: You, too. Very ripe.
V:walk.happy H:walk.happy F:walk L:look | L: And who has won? | H: The town is big enough. | V: There are even two houses free. And one with a view of the bush.
= we_horse ; The Horse Wants to Ride ; ~desert ~street ~farm ~road
horse:stop.bored H:pull.strong F | H: Giddy up! | horse: No. | H: Why not? | horse: You always sit on top. I always walk. Today I would like to sit.
H:stand.blank horse:hips.smug F:laugh.laugh | H: But I am the cowboy! | horse: And I am tired.
H:carry.sick horse:sit.happy@H F:walk.laugh | So {H} carried the horse. | *Phew. Phew. Phew.* | horse: Giddy up! A bit more to the left, please. There is a stone.
cow:look.shock H:walk.sick horse:ride.cool@H | People stood still and looked. | cow: Is that the new fashion?
horse:up.happy@H H:beg.sick F:walk | horse: What a view! Is it always like that? You never told me that you can see the river from here!
H:lie.sick horse:stand.shy F:look | After a hundred steps {H} lay in the dust. | horse: That is heavy, isn't it? | H: Very. | horse: I do that all day long.
H:sit.shy horse:sit.happy F:sit | H: I am sorry. I never asked. | horse: You only had to say thank you once.
H:walk.happy horse:walk.happy F:walk.happy | Since then they walk next to each other. Only when it is a very long way they take turns. | horse: Giddy up! | H: One moment. It is your turn.
`, 'west');
    world('monsters', { type: 'story', icon: '👹', name: 'Monsters With Manners', word: 'monster', colours: ['#7e22ce', '#84cc16'], about: 'They only look dangerous. Mostly before breakfast.', cast: 'monster monster+bow monster+party monster+cap troll yeti octopus+top alien', sets: 'darkforest cave dungeon bedroom village classroom hauntedhouse street', locals: 'monster kid grandma troll ghost bat cow cat+witch skeleton girl', villain: 'troll monster+top', things: 'teddy:lost teddy, candle:night light, toothbrush:giant toothbrush:1.3, crown:monster crown, sock:holy sock', wow: 'Grrr and oops! / Holy fang! / Horns and hiccups!', food: 'sock soup, mud cake, warm milk, cookies with sand', towns: 'Growlville, Under-Bed, Fang Hill, Monster Corner', boss: 'the oldest monster', job: 'monster', home: 'cave', crowd: 'monsters' });
    episodes(`
= mo_bed ; Is There a Child Under My Bed? ; ~bedroom ~cave
monster:sit.scared@bed bed@c H:stand@l F:stand@r !night | The little monster could not sleep. | monster: Mom! There is a CHILD under my bed!
bed@c H:look@l F:look@r monster:hide.scared@bed !night | H: There are no children, my dear. That is only in stories. | They looked under the bed.
kid:sit.scared@l H:jump.shock F:jump.shock !night | There sat a child. | kid! AAAH! MONSTERS! | H! AAAH! A CHILD! | F! AAAH! ... Hello.
kid:stand.shy monster:look.shy@r H F !night | kid: I live over there. On the other side. I thought that there was a monster under MY bed. So I looked.
monster:stand.hmm kid:stand.hmm H F !night | monster: That was me. My ball had rolled under it. | They looked at each other for a while. | kid: You have nice horns.
monster:show.happy+teddy kid:show.happy+duckling !night | monster: This is Grumble. | kid: This is Mister Duck. | The animals looked at each other, too. They liked each other at once.
kid:wave monster:wave bed@b !night | Now each of them has a friend under the bed. | monster? Good night! | -? Good night! And no snoring!
= mo_scary ; The Monster Who Was Too Cute ; ~darkforest ~village ~classroom ~street
monster:up.happy*0.7 kid:look.love H F | monster! GRRR! | kid: Oooh, how sweet! It can purr!
monster:sit.sad*0.7 H F | monster: My family is ashamed of me. My brother eats cars. My sister howls at the moon. I get stroked.
F:up.happy monster:look.hmm*0.7 H | F: We will make you terrible! | They painted black stripes on him. Now he looked like a very sweet zebra.
H:show+pot monster:stand.shy*0.7^pan F | They put a pot on his head. They hung chains on him. | *Cling, clang.* | Now he looked like a very sweet kitchen.
troll:walk.evil@r kid:scared.shock monster:look.shock*0.7 | Then a big, really nasty troll came around the corner. | troll! GIVE ME YOUR ICE CREAM! | The child began to cry.
monster:hips.angry*0.7 troll:look.hmm@r kid:hide | The little monster stood in front of the child. It was so angry that its hair stood on end. | monster! YOU LEAVE HER ALONE!
troll:run.shock@rr monster:up.open*0.8 kid:look.wow | Nobody knows what exactly the troll saw. But he ran. He is still running. | *Grrrrrrrr ...* | monster: Was that ME?
kid:hug.love monster:hug.happy*0.7 H:cheer F:cheer *hearts@kid | kid: You were terrible! | monster: Really? | kid: Yes. And now I will stroke you. | monster: ... Oh, all right.
`, 'monsters');
    world('inventors', { type: 'story', icon: '💡', name: 'The Mad Inventors', word: 'inventor', colours: ['#0369a1', '#fde047'], about: 'It works! It works! It is on fire.', cast: 'mouse+goggles owl+goggles girl+goggles boy+goggles raccoon+goggles frog+goggles robot beaver+goggles', sets: 'lab factory garden street lab city toyroom kitchen', locals: 'robot grandma cow owl+glasses toaster man+top robotvac penguin goat lightbulb', villain: 'raccoon+goggles fox+top robot', things: 'lightbulb:first idea:1.2, gear:perfect gear, rocket:pocket rocket, battery:endless battery, magnet:giant magnet', wow: 'Eureka-ka-boom! / Holy screwdriver! / Springs and strings!', food: 'button soup, toast, wire noodles, cold coffee cake', towns: 'Gadgetville, Bang Town, Upper Spark, Tinkerton', boss: 'the professor', job: 'inventor', home: 'lab', crowd: 'people' });
    episodes(`
= in_break ; The Machine That Makes Breakfast ; ~lab ~kitchen
H:hips.proud F:sit.yum | H: This is my breakfast machine! One button, and everything is done by itself! Toast! Egg! Juice!
H:push.happy F:sit.happy *steam@H | *Click. Rrrr. Bing. Bong.* | H: First the toast! | *POP!* | The toast flew out of the window.
F:hide.shock friedegg@up H:look.shock | H: Now the egg! | *SPLAT!* | F: I have it. On my eye.
F:stand.sick H:run.shock *splash@F | H: And now the juice! | *SQUIRRRT!* | F: That one hit me well, too.
H:push.shock F:hide | H: And now it brushes your teeth! | F: NO! PLEASE NO! | H! I CANNOT STOP IT!
F:stand.dizzy H:look.shy *bubbles@F | After one minute {F}'s teeth were clean. {F:His} ears, {F:his} shoes, and the neighbours' cat were clean, too.
grandma:look.happy+bread H F | grandma: What is all that noise? | She looked at the machine. She took a loaf of bread and a knife. | *Slice.* | grandma: There you are, dears.
H:eat.hmm+bread F:eat.love+bread grandma:sit.happy | They ate. It was quiet. The sun shone on the table. | H: How does that invention work? | F: I think it is called "sitting down together."
= in_umbrella ; An Umbrella for Every Problem ; ~lab ~street ~city ~garden
H:hold.proud+umbrella F | H: My best invention! An umbrella that can do everything! It is a boat, a flashlight, a guitar, and a fridge!
F:hold+umbrella H:point | F: Which button is for the rain? | H: ... Which rain? | F: When it rains. | It was very quiet.
H:think.sick F !rain | Then it began to rain. | H: I must have forgotten that one.
H:run.sick F:run.sick !rain | They were soaked. | F: But now I can play a wet song! | *Plink, plonk.*
L:sit.sad H:stand F:stand !rain | Under a tree sat somebody and waited. | L: I have an old umbrella without buttons. But I am so alone under it.
L:show.happy+umbrella H:walk.happy F:walk.happy !rain | There was room for three under it. If you stood close together. They talked the whole way.
H:write+book F:sit | In the evening {H} wrote in {H:his} book: "Umbrella, new version. No buttons. But bigger." | F: So that more fit under it? | H: Exactly.
`, 'inventors');
    world('farm', { type: 'story', icon: '🐄', name: 'The Funny Farm', word: 'farm', colours: ['#ca8a04', '#4d7c0f'], about: 'The hen is late. The pig is in the bath. The cow is thinking.', cast: 'cow pig chicken sheep goat horse duck rooster', sets: 'farm meadow garden village farm forest river road', locals: 'cow sheep rooster scarecrow mouse worm grandpa+straw grandma+straw horse cat', villain: 'fox crow wolf', things: 'egg#f7bf2b:golden egg:1.3, pumpkin:giant pumpkin, bell:cow bell, bucket:milk bucket', wow: 'Holy haystack! / Moo and double moo! / Mud and butter!', food: 'corn, hay cake, apple mush, fresh grass', towns: 'Muckville, Old Barn, Haystack Hill, Lower Trough', boss: 'the farmer', job: 'farm animal', home: 'farm', crowd: 'farm animals' });
    episodes(`
= fm_rooster ; The Rooster Overslept ; ~farm ~village
rooster:lie.sleep H:look+clock F:stand.shock !night | H: It is noon. Why is it still dark in the kitchen? | F: Because all of them are still asleep! The rooster has not crowed!
H:up.open F:up.open rooster:lie.sleep | H! COCK-A-DOODLE-DOO! WAKE UP! | rooster? Mmm. Five more minutes.
F:up.strong cow:look.hmm H | F: Then somebody else must do it! Cow, you! | cow! COCK-A-DOODLE-MOO! | Three windows opened. Three slippers flew out.
sheep:up.shy H:hide duck:up.happy | sheep! COCK-A-DOODLE-BAA! | duck! COCK-A-DOODLE-QUACK! | It was the worst morning in the history of mornings.
rooster:sit.sick H:look F:look | Then the rooster came down. | rooster: Who is making this terrible noise? | He had rings under his eyes.
rooster:sit.sad H:sit F:sit | rooster: I get up at four every day. For eleven years. Everybody is angry with me. Nobody has ever said: "Nicely crowed."
cow:hug.love rooster:stand.wow sheep:stand.love H F | cow: Without you we do not even know when to get up. | sheep: And nobody does the "doo" at the end as nicely as you.
rooster:up.laugh H:cheer F:cheer !morning | The next day he crowed at seven. The people opened their windows. | -! BRAVO! NICELY CROWED! | He has slept in on Sundays ever since.
= fm_pig ; The Pig Who Was Always Clean ; ~farm ~meadow ~garden
pig:stand.proud+soap H F | In the middle of the farm lived a very clean pig. It bathed three times a day. It smelled of roses.
sheep:look.hmm goat:look.hmm pig:stand.sad | goat: Something is wrong with it. | sheep: Pigs must be dirty! | goat: It even folds its towel!
H:sit pig:sit.sad F:sit | pig: I just do not like mud. It gets between my toes. | F: I do not like it when the peas touch the carrots.
H:look.shock F:look.shock cow:run.shock *smoke@H | One day the trough pipe broke. | *SPLASH!* | Everything was full of mud! The hens, the hay, the farmer!
chicken:cry sheep:cry *mud@chicken H F | Everybody was brown. Nobody recognized anybody anymore. | chicken: Are you my egg? | sheep: I am your neighbour!
pig:run.strong+soap H:cheer F:cheer *bubbles@pig | Then the pig came. With eleven brushes, a hose, and a rubber duck. | pig: Everybody in a line! Ears first!
sheep:stand.love chicken:stand.love pig:hips.proud H F | In the evening all of them shone. They smelled of roses. | H: What a pig! | sheep: The best that we have ever had!
pig:sit.happy goat:sit.shy H:laugh.laugh F:laugh.laugh | goat: Can I ... borrow your duck? | pig: On Tuesdays. | Since then, there is a list.
`, 'farm');
})(typeof window !== "undefined" ? window : globalThis);
