import { rank, snapshot } from '../server/snapshot.js';

import films from '../server/films.json' with { type: 'json' };

const normalize = (item, type) => ({
    ...item, media_type: type, title: item.title || item.name,
    release_date: item.release_date || item.first_air_date,
});
const cards = (result, type) => result.results.filter(item => !item.adult).map(item => normalize(item, type));

async function tmdb(path, params = {}, timeout = 6500) {
    const token = process.env.TMDB_API_KEY?.trim();
    if (!token) throw new Error('No catalog credential');
    const url = new URL('https://api.themoviedb.org/3/' + path);
    const headers = {};
    if (token.includes('.')) headers.Authorization = 'Bearer ' + token;
    else url.searchParams.set('api_key', token);
    for (const [name, value] of Object.entries(params)) {
        if (value) url.searchParams.set(name, value);
    }
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(timeout) });
    if (!response.ok) throw new Error('Catalog request failed');
    return response.json();
}

export function selectPreviews(videos, originalLanguage) {
    const seen = new Set();
    const priority = v => (v.type === 'Trailer' ? 16 : 0) + (v.official ? 8 : 0) +
        (v.iso_639_1 === 'en' ? 4 : v.iso_639_1 === originalLanguage ? 2 : 0);
    return videos.filter(v => v.site === 'YouTube' && /^[\w-]{11}$/.test(v.key) &&
        ['Trailer', 'Teaser'].includes(v.type))
        .sort((a, b) => priority(b) - priority(a) || b.size - a.size ||
            String(b.published_at).localeCompare(String(a.published_at)))
        .filter(v => {
            if (seen.has(v.key)) return false;
            seen.add(v.key);
            return true;
        })
        .slice(0, 4)
        .map(({ key, type, iso_639_1 }) => ({ key, type, language: iso_639_1 }));
}

// oEmbed catches removed and non-embeddable videos. Playback can still vary by region.
export async function checkPreviews(items, request = fetch) {
    const checked = await Promise.all(items.map(async item => {
        const url = new URL('https://www.youtube.com/oembed');
        url.searchParams.set('url', 'https://www.youtube.com/watch?v=' + item.key);
        url.searchParams.set('format', 'json');
        try {
            const result = await request(url, { signal: AbortSignal.timeout(2200) });
            if ([400, 401, 403, 404, 410].includes(result.status)) return null;
            if (result.ok && (await result.json()).type === 'video') return { item, confirmed: true };
        } catch {
            // A failed metadata request alone does not establish that the player is broken.
        }
        return { item, confirmed: false };
    }));
    const candidates = checked.filter(Boolean);
    const confirmed = candidates.filter(entry => entry.confirmed);
    return (confirmed.length ? confirmed : candidates).map(entry => entry.item);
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
    if (action === 'season') {
        const season = await tmdb('tv/' + q.id + '/season/' + q.season, { append_to_response: 'watch/providers' });
        return {
            season_number: season.season_number,
            episodes: season.episodes.map(({ guest_stars, crew, ...episode }) => episode),
            providers: season['watch/providers']?.results || {},
        };
    }
    const data = await tmdb(type + '/' + q.id, {
        append_to_response: 'credits,videos,recommendations,watch/providers',
    });
    const providers = data['watch/providers']?.results || {};
    let previews = selectPreviews(data.videos?.results || [], data.original_language);
    if (!previews.some(item => item.type === 'Trailer')) {
        try {
            const videos = await tmdb(type + '/' + q.id + '/videos', {
                include_video_language: [...new Set(['en', data.original_language, 'de','es','fr','ja','ko','pt','null'])].join(','),
            }, 2800);
            previews = selectPreviews([...(data.videos?.results || []), ...videos.results], data.original_language);
        } catch {
            // Optional previews must not make an otherwise live title fail.
        }
    }
    previews = await checkPreviews(previews);
    return {
        ...normalize(data, type), 'watch/providers': undefined, videos: undefined,
        credits: { cast: data.credits?.cast?.slice(0, 12) || [] },
        recommendations: { results: cards(data.recommendations || { results: [] }, type) },
        providers, previews, trailer: previews.find(item => item.type === 'Trailer')?.key,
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
