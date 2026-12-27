import samples from './samples.json' with { type: 'json' };

const names = {
    castle: 'Earth', star: 'Star', milkyway: 'Milky Way', jupiter: 'Jupiter', moon: 'Moon',
    venus: 'Venus', nova: 'Nova Anime', moonflix: 'Moonflix', flystream: 'Flystream', mars: 'Mars',
};
const qualityPixels = { '4K': 8294400, '1080p': 2073600, '720p': 921600, SD: 409920 };

export function playbackEvent(id, message) {
    if (!Object.hasOwn(names, id) && id !== 'auto') return null;
    if (typeof message === 'string') {
        if (message.length > 2048) return null;
        try { message = JSON.parse(message); } catch { return null; }
    }
    const d = message?.data;
    if (message?.type !== 'PLAYER_EVENT' || d?.event !== 'timeupdate' ||
        !Number.isFinite(d.currentTime) || !Number.isFinite(d.duration) ||
        d.duration <= 60 || d.currentTime < 2 || d.currentTime > d.duration) return null;
    return { quality: Object.hasOwn(qualityPixels, d.quality) ? d.quality : null };
}

export function donghua(movie) {
    return movie.media_type === 'tv' && ['zh', 'cn'].includes(movie.original_language) &&
        movie.genres?.some(g => g.id === 16 || g.name === 'Animation');
}

export function rankedSources(movie, season, episode, ratings = {}, offline = [], order = 'recommended', extras = []) {
    const tv = movie.media_type === 'tv';
    const anime = movie.original_language === 'ja' && movie.genres?.some(g => g.id === 16 || g.name === 'Animation');
    const group = !tv ? 'movie' : donghua(movie) ? 'donghua' : anime ? 'anime' : movie.original_language === 'ko' ? 'drama' : 'series';
    if (!/^[1-9]\d*$/.test(movie.id) || (tv && (!/^\d+$/.test(season) || !/^[1-9]\d*$/.test(episode)))) return [];
    const path = (tv ? ['tv', movie.id, season, episode].join('/') : 'movies/' + movie.id);
    const base = 'https://embed.vidsrc.pk/' + path;
    const exact = samples.exact[path];
    // Prefer a title-specific observation. Keep other untested choices as fallbacks
    // without copying their category benchmark onto this title.
    const sources = [];
    for (const [id, sample] of Object.entries({ ...samples[group], ...exact })) {
        if (sample === null && ratings?.[id]?.rating !== 'works') continue;
        const observed = Boolean(exact?.[id]);
        const [width, height, seconds] = sample || [0, 0, 30];
        const benchmark = (observed ? 'Tested ' : 'Sample ') + width + '\u00d7' + height + ' \u00b7 ~' + seconds + 's';
        sources.push({ id, name: names[id], url: base + '?p=' + id, observed,
            width, height, pixels: width * height, seconds, benchmark: exact && !observed ? 'Other source' : benchmark });
    }
    for (const source of extras) {
        const result = samples.hardsubs?.[path]?.[source.shared ? 'sub-MEGA' : source.id];
        const [width, height, seconds] = result || [source.width, source.height];
        sources.push({ ...source, observed: Boolean(result), width, height,
            pixels: width * height || 0, seconds,
            benchmark: source.shared ? source.benchmark : result ? 'Tested ' + width + '\u00d7' + height + ' \u00b7 ~' + seconds + 's' : source.benchmark });
    }
    sources.push({ id: 'auto', name: 'Auto', url: base, benchmark: 'Automatic fallback' });
    if (!tv && /^[\w-]{11}$/.test(movie.fullFilm || '')) {
        sources.push({ id: 'studio', name: 'Studio', benchmark: 'Official upload',
            url: 'https://www.youtube-nocookie.com/embed/' + movie.fullFilm });
    }
    return sources.map(source => {
        const { rating, quality } = ratings?.[source.id] || {};
        const failed = offline.includes(source.id);
        const pixels = qualityPixels[quality] || source.pixels || 0;
        const seconds = source.seconds || 30;
        const score = order === 'recommended' && source.id.startsWith('sub-') ? (source.id === 'sub-MEGA' ? 18 : 15) : order === 'speed' ? -seconds : order === 'quality' ? pixels / 100000 :
            (source.id === 'auto' && !quality ? 1 : Math.sqrt(pixels) / 100 - seconds * 0.72);
        const weight = rating === 'failed' ? -500 : failed ? -350 :
            source.id === 'direct' && order !== 'speed' && quality !== '720p' && quality !== 'SD' ? 120 :
            rating === 'works' && order === 'recommended' ? 200 :
            source.observed || rating === 'works' ? 100 : 0;
        return { ...source, rating, quality, status: failed ? 'failed' : 'unknown', score: weight + score };
    }).sort((a, b) => b.score - a.score || (a.seconds || 30) - (b.seconds || 30));
}
