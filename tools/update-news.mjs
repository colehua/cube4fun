// Looks for new cubing news and writes it into a JSON file: node tools/update-news.mjs <news-feed.json>
// The job .github/workflows/cubing-news.yml runs it all day long. Old stories stay when a source does not answer.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const News = createRequire(import.meta.url)('../news-feed.js'), file = process.argv[2] || 'news-feed.json';
let old = { items: [], records: null };
try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* the first run */ }
const load = async (url, kind) => {
    try {
        const r = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'cubing-news-reader/1.0' } });
        if (!r.ok) throw new Error('status ' + r.status);
        return await r[kind]();
    } catch (e) { console.log('no answer:', url, e.message); return null; }
};
const [records, comps, posts] = await Promise.all([load(News.urls.records, 'json'), load(News.urls.competitions, 'json'), load(News.urls.posts, 'text')]);
const now = records ? News.pickRecords(records) : null;
const feed = { items: News.merge(old.items || [], News.recordNews(old.records, now, new Date().toISOString()), News.competitionNews(comps), News.postNews(posts)), records: now || old.records };
const known = new Set((old.items || []).map((i) => i.id)), fresh = feed.items.filter((i) => !known.has(i.id));
fs.writeFileSync(file, JSON.stringify(feed, null, 1) + '\n');
console.log(`${feed.items.length} stories, ${fresh.length} new`, fresh.slice(0, 5).map((i) => i.title));
if (!records && !comps && !posts) process.exitCode = 1;
