import { rank, snapshot } from '../server/snapshot.js';

import films from '../server/films.json' with { type: 'json' };

const normalize = (item, type) => ({
    ...item, media_type: type, title: item.title || item.name,
    release_date: item.release_date || item.first_air_date,
});
const cards = (result, type) => result.results.filter(item => !item.adult).map(item => normalize(item, type));

async function tmdb(path, params = {}) {
    const token = process.env.TMDB_API_KEY?.trim();
    if (!token) throw new Error('No catalog credential');
    const url = new URL('https://api.themoviedb.org/3/' + path);
    const headers = {};
    if (token.includes('.')) headers.Authorization = 'Bearer ' + token;
    else url.searchParams.set('api_key', token);
    for (const [name, value] of Object.entries(params)) {
        if (value) url.searchParams.set(name, value);
    }
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(6500) });
    if (!response.ok) throw new Error('Catalog request failed');
    return response.json();
}

async function live(action, type, q) {
    if (action === 'home') {
        const lists = await Promise.allSettled(['trending/' + type + '/week', type + '/top_rated',
            type + (type === 'tv' ? '/on_the_air' : '/now_playing')].map(path => tmdb(path)));
        const labels = ['Trending this week', 'Top rated', type === 'tv' ? 'On the air' : 'Now playing'];
        const carousels = lists.flatMap((result, i) => result.status === 'fulfilled'
            ? [{ title: labels[i], items: cards(result.value, type) }] : []);
        if (!carousels[0]?.items.length) throw new Error('No titles');
        return { hero_section: carousels[0].items.find(item => item.backdrop_path) || carousels[0].items[0], carousels };
    }
    if (action === 'search') {
        const [movies, series] = await Promise.all(['movie','tv'].map(kind => tmdb('search/' + kind, { query: q.q })));
        return { movies: cards(movies, 'movie'), series: cards(series, 'tv') };
    }
    if (action === 'genres') return tmdb('genre/' + type + '/list');
    if (action === 'discover') {
        const sort = type === 'tv' ? q.sort_by?.replace('primary_release_date','first_air_date').replace('revenue','popularity') : q.sort_by;
        const result = await tmdb('discover/' + type, {
            page: q.page, sort_by: sort, with_genres: q.genre, with_keywords: q.keywords,
            with_original_language: q.language, 'vote_average.gte': q.rating_min,
            'vote_average.lte': q.rating_max, 'vote_count.gte': q.vote_count_min,
            [type === 'tv' ? 'first_air_date_year' : 'primary_release_year']: q.year,
        });
        return { results: cards(result, type), total_results: result.total_results, total_pages: result.total_pages };
    }
    if (action === 'season') return tmdb('tv/' + q.id + '/season/' + q.season);
    const data = await tmdb(type + '/' + q.id, { append_to_response: 'credits,videos,recommendations,watch/providers' });
    const providers = data['watch/providers']?.results || {};
    const trailer = data.videos?.results?.filter(v => v.site === 'YouTube' && v.type === 'Trailer' && /^[\w-]{11}$/.test(v.key))
        .sort((a,b) => Number(b.official) - Number(a.official) || b.size - a.size)[0];
    return {
        ...normalize(data, type), 'watch/providers': undefined, videos: undefined,
        credits: { cast: data.credits?.cast?.slice(0, 12) || [] },
        recommendations: { results: cards(data.recommendations || { results: [] }, type) },
        providers, trailer: trailer?.key,
    };
}

export default async function handler(req, res) {
    const q = Object.fromEntries(new URL(req.url, 'https://localhost').searchParams);
    const { action } = q;
    const body = req.body || {};
    const type = (body.media_type || q.media_type) === 'tv' ? 'tv' : 'movie';
    if (!['home','search','discover','genres','details','season'].includes(action) ||
        (['details','season'].includes(action) && !/^[1-9]\d{0,9}$/.test(q.id)) ||
        (action === 'season' && !/^\d{1,4}$/.test(q.season)) ||
        (action === 'search' && (!q.q?.trim() || q.q.length > 150))) {
        return res.status(400).json({ detail: 'Invalid catalog request' });
    }
    const film = type === 'movie' && films.find(item => item.id === Number(q.id));
    let data;
    try {
        data = await live(action, type, q);
        data.source = 'TMDB';
    } catch {
        data = action === 'details' && film ? { ...film } : snapshot(action, type, q);
        if (!data) return res.status(503).json({ detail: 'Title information unavailable' });
        data.source = 'Atlas snapshot';
    }
    if (action === 'details') {
        if (film) data.fullFilm = film.fullFilm;
        const ranked = rank(type, [Number(q.id)], q.alpha, q.beta);
        if (ranked.length) {
            data.recommendations = { results: ranked };
            data.ranked = true;
        }
    }
    if (action === 'home') {
        if (type === 'movie') {
            const items = films;
            if (items.length) data.carousels.unshift({ title: 'Watch free · Blender Studio', items });
        }
        const liked = Array.isArray(body.liked_movie_ids) ? body.liked_movie_ids.slice(-30) : [];
        const items = rank(type, liked, body.alpha, body.beta);
        if (items.length) data.carousels.unshift({ title: 'For you', items });
    }
    res.setHeader('Cache-Control', action === 'home' || data.source !== 'TMDB' ? 'private, no-store' :
        'public, s-maxage=900, stale-while-revalidate=3600');
    return res.status(200).json(data);
}
