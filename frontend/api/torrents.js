import { tmdb } from '../server/tmdb.js';
import { torrentCatalog } from '../server/torrents.js';

export default async function handler(req, res) {
    if (req.method !== 'GET') return res.status(405).json({});
    const params = new URL(req.url, 'http://localhost').searchParams;
    const { type, id, season, episode } = Object.fromEntries(params);
    if (!['movie', 'tv'].includes(type) || !/^[1-9]\d{0,9}$/.test(id) ||
        (type === 'tv' && (!/^\d{1,4}$/.test(season) || !/^[1-9]\d{0,4}$/.test(episode)))) {
        return res.status(400).json({ detail: 'Invalid selection' });
    }
    try {
        const { imdb_id: imdbId } = await tmdb(type + '/' + id + '/external_ids');
        if (!imdbId) return res.status(200).json({ items: [], providers: [] });
        const data = await torrentCatalog({ imdbId, type, season: Number(season), episode: Number(episode) });
        if (data.providers.every(p => p.status === 'unavailable')) return res.status(503).json(data);
        res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
        return res.status(200).json(data);
    } catch {
        return res.status(503).json({ status: 'unavailable', items: [], providers: [] });
    }
}
