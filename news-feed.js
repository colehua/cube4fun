// Turns official World Cube Association data into short news stories.
// The news page uses it in the browser, tools/update-news.mjs uses it in the robot job.
(function (root) {
    const WCA = 'https://www.worldcubeassociation.org', KEEP = 60;
    const EVENTS = { 333: '3x3', 222: '2x2', 444: '4x4', 555: '5x5', 666: '6x6', 777: '7x7', '333bf': '3x3 Blindfolded', '333fm': '3x3 Fewest Moves', '333oh': '3x3 One-Handed', clock: 'Clock', minx: 'Megaminx', pyram: 'Pyraminx', skewb: 'Skewb', sq1: 'Square-1', '444bf': '4x4 Blindfolded', '555bf': '5x5 Blindfolded', '333mbf': '3x3 Multi-Blind', fto: 'Face-Turning Octahedron' };
    // Staff matters and sad matters are not for a site for kids
    const NOT_FOR_KIDS = /integrity|disciplin|ethic|suspen|\bban(ned|s)?\b|harass|abuse|death|passing|memor|financ|audit|expression of interest|motion|lawsuit/i;
    const plain = (s) => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')
        .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, c) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' })[c.toLowerCase()] ?? (c[0] === '#' ? String.fromCodePoint(Math.min(0x10ffff, (c[1] === 'x' || c[1] === 'X' ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10)) || 32)) : ' '))
        .replace(/\s+/g, ' ').trim();
    const short = (s, n = 420) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)) + ' …');
    const wcaLink = (url) => (String(url || '').startsWith(WCA + '/') && !/[\s"'<>]/.test(url) ? url : WCA + '/');
    const day = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

    // 251 → 2.51, 11859 → 1:58.59; Fewest Moves count moves; Multi-Blind packs three numbers in one
    function result(event, type, v) {
        if (event === '333fm') return type === 'single' ? `${v} moves` : `${(v / 100).toFixed(2)} moves`;
        if (event === '333mbf') { const s = String(v).padStart(10, '0'), missed = +s.slice(8), solved = 99 - +s.slice(1, 3) + missed, sec = +s.slice(3, 8); return `${solved}/${solved + missed} cubes in ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }
        const m = Math.floor(v / 6000), rest = ((v % 6000) / 100).toFixed(2);
        return m ? `${m}:${rest.padStart(5, '0')}` : `${rest} seconds`;
    }
    const pickRecords = (api) => ({ world: api.world_records || {}, canada: (api.national_records || {}).Canada || {} });

    // News when a record is better than the one we knew
    function recordNews(before, now, iso) {
        if (!before || !now) return [];
        const list = [], done = new Set();
        for (const [area, badge, name] of [['world', 'NEW WORLD RECORD', 'world record'], ['canada', 'NEW CANADIAN RECORD', 'Canadian record']]) for (const event of Object.keys(EVENTS)) for (const type of ['single', 'average']) {
            const a = ((before[area] || {})[event] || {})[type], b = ((now[area] || {})[event] || {})[type];
            if (!(b > 0) || !(a > 0) || b >= a || done.has(event + type + b)) continue;
            done.add(event + type + b); // a world record of a Canadian is told once
            const what = `${EVENTS[event]} ${type}`;
            list.push({ id: `wr-${area}-${event}-${type}-${b}`, iso, title: `🚨 New ${what} ${name}: ${result(event, type, b)}!`, category: 'records', badge, author: 'World Cube Association',
                text: `The official ${what} ${name} is now ${result(event, type, b)}. The old one was ${result(event, type, a)}. Wow! Press the button to see who did it.`, url: `${WCA}/results/records`, link: 'See the records' });
        }
        return list;
    }

    // News when a competition in Canada is announced
    function competitionNews(comps) {
        return (Array.isArray(comps) ? comps : []).filter((c) => c && c.id && c.name && c.announced_at && !c.cancelled_at && c.country_iso2 === 'CA').map((c) => {
            const bc = /british columbia/i.test(c.city || ''), events = (c.event_ids || []).map((e) => EVENTS[e]).filter(Boolean), opens = c.registration_open;
            return { id: 'comp-' + String(c.id).replace(/\W/g, ''), iso: c.announced_at, until: c.end_date || c.start_date || '', title: `${bc ? '⭐ In BC: ' : '📍 '}${plain(c.name)} is coming!`, category: 'community', badge: bc ? 'NEW COMPETITION IN BC' : 'NEW COMPETITION IN CANADA', author: 'World Cube Association',
                text: `A new official competition: ${plain(c.name)} in ${plain(c.city)}, ${plain(c.date_range || c.start_date)}.${events.length ? ` Events: ${events.join(', ')}.` : ''}${c.competitor_limit ? ` Places: ${c.competitor_limit}.` : ''}${opens ? ` Sign-up opens on ${day(opens)}.` : ''}`, url: wcaLink(`${WCA}/competitions/${String(c.id).replace(/\W/g, '')}`), link: 'See the competition' };
        });
    }

    // Posts of the World Cube Association (RSS)
    function postNews(xml) {
        const get = (item, tag) => (item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`)) || [])[1] || '';
        return [...String(xml || '').matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
            const title = plain(get(item, 'title')), date = new Date(get(item, 'pubDate')), url = wcaLink(plain(get(item, 'link')));
            if (!title || isNaN(date) || NOT_FOR_KIDS.test(title)) return null;
            const records = /record/i.test(title);
            return { id: 'post-' + url.split('/').pop().replace(/[^\w-]/g, '').slice(0, 90), iso: date.toISOString(), title: `${records ? '🏆' : '📰'} ${title}`, category: records ? 'records' : 'community', badge: 'OFFICIAL WCA NEWS', author: plain(get(item, 'dc:creator')) || 'World Cube Association',
                text: short(plain(get(item, 'description')).replace(/^Dear [^,]{3,40}, ?/, '')), url, link: 'Read the whole story' };
        }).filter(Boolean);
    }

    // Newest first, each story once
    function merge(...lists) {
        const byId = new Map();
        for (const it of lists.flat()) if (it && it.id && it.title && !isNaN(new Date(it.iso))) byId.set(it.id, { ...byId.get(it.id), ...it });
        return [...byId.values()].sort((a, b) => new Date(b.iso) - new Date(a.iso)).slice(0, KEEP);
    }

    const api = { WCA, result, pickRecords, recordNews, competitionNews, postNews, merge, day,
        urls: { records: `${WCA}/api/v0/records`, competitions: `${WCA}/api/v0/competitions?country_iso2=CA&sort=-announced_at&per_page=20`, posts: `${WCA}/rss` } };
    if (typeof module === 'object' && module.exports) module.exports = api; else root.CubeNews = api;
})(typeof window === 'undefined' ? globalThis : window);
