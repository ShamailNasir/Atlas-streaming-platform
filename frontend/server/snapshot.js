import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const rows = JSON.parse(gunzipSync(readFileSync(new URL('./catalog.json.gz', import.meta.url))));
const index = new Map(rows.map(row => [row.media_type + row.id, row]));
const card = ({ content, collab, genres, ...item }) => item;
const genreNames = row => (row.genres || '').split(',').map(g => g.trim()).filter(Boolean);
const bound = (x, fallback) => Number.isFinite(+x) ? Math.max(0, Math.min(1, Number(x))) : fallback;

export function rank(type, ids, alpha, beta) {
    const scores = new Map();
    const seen = new Set(ids);
    for (const id of seen) {
        const seed = index.get(type + id);
        if (!seed) continue;
        const blend = (list, weight) => list?.forEach((pos, i) => {
            const other = rows[pos];
            if (weight && !seen.has(other.id) && other.poster_path) {
                scores.set(other.id, (scores.get(other.id) || 0) + weight / (5 + i));
            }
        });
        blend(seed.content, seed.collab?.length ? bound(alpha, 0.3) : 1);
        blend(seed.collab, bound(beta, 0.7));
    }
    return [...scores].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([id]) => card(index.get(type + id)));
}

export function snapshot(action, type, q) {
    const items = rows.filter(row => row.media_type === type);
    const popular = list => list.sort((a, b) => b.popularity - a.popularity);
    if (action === 'details') {
        const row = index.get(type + q.id);
        if (!row) return null;
        return { ...card(row), genres: genreNames(row).map(name => ({ id: name, name })) };
    }
    if (action === 'search') {
        const term = q.q.trim().toLowerCase();
        const hits = popular(rows.filter(row => row.title?.toLowerCase().includes(term)));
        const matches = kind => hits.filter(row => row.media_type === kind).slice(0, 30).map(card);
        return { movies: matches('movie'), series: matches('tv') };
    }
    if (action === 'home') {
        const top = popular(items.filter(row => row.backdrop_path && row.poster_path));
        return { hero_section: card(top[0]), carousels: [
            { title: 'Popular picks', items: top.slice(0, 20).map(card) },
            { title: 'Top rated', items: top.filter(row => row.vote_count > 300)
                .sort((a,b) => b.vote_average - a.vote_average).slice(0, 20).map(card) },
        ] };
    }
    if (action === 'genres') {
        return { genres: [...new Set(items.flatMap(genreNames))].sort().map(name => ({ id: name, name })) };
    }
    if (action === 'discover') {
        const hits = items.filter(row => (!q.genre || genreNames(row).includes(({16: 'Animation', 18: 'Drama'})[q.genre] || q.genre)) &&
            (!q.language || row.original_language === q.language) &&
            (!q.year || row.release_date?.startsWith(q.year)) &&
            (!q.keywords || genreNames(row).includes('Animation')) &&
            row.vote_average >= Number(q.rating_min || 0) && row.vote_average <= Number(q.rating_max || 10) &&
            row.vote_count >= Number(q.vote_count_min || 0));
        const [field, dir] = (q.sort_by || 'popularity.desc').split('.');
        const value = row => field === 'primary_release_date' ? Date.parse(row.release_date) || 0 :
            ['vote_count','vote_average'].includes(field) ? row[field] : row.popularity;
        hits.sort((a,b) => (value(a) - value(b)) * (dir === 'asc' ? 1 : -1));
        const start = (Number(q.page || 1) - 1) * 20;
        return { results: hits.slice(start, start + 20).map(card), total_results: hits.length, total_pages: Math.ceil(hits.length / 20) };
    }
    return null;
}
