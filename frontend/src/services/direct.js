const host = 'https://pub-15964aa99e424a18929f1fa0521c9cd6.r2.dev';

const episodeHost = import.meta.env?.VITE_EPISODE_MEDIA_ORIGIN || host;

async function playlist(base, tier, signal) {
    const url = base + '/' + tier + 'p/master.m3u8';
    const response = await fetch(url, { signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' });
    if (!response.ok) return null;
    const manifest = (await response.text()).trim();
    const variant = /^#EXT-X-STREAM-INF:.*RESOLUTION=(\d+)x(\d+)\b.*\r?\nindex\.m3u8$/m.exec(manifest);
    if (!manifest.startsWith('#EXTM3U') || !variant) return null;
    const width = Number(variant[1]), height = Number(variant[2]);
    // Scope films can omit the letterbox bars. Require full tier width
    // and cap the crop at 2.5:1 so short strips cannot pass as HD.
    const minWidth = tier === 2160 ? 3840 : 1920;
    if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) ||
        width < minWidth || height < width / 2.5) return null;
    return { id: 'direct', name: 'Atlas HD', benchmark: 'Direct video · ' + width + '×' + height,
        url, width, height };
}

export async function directSource(movie, signal, season, episode) {
    const valid = value => /^[1-9]\d{0,9}$/.test(value);
    if (!valid(movie.id)) return null;
    let base;
    if (movie.media_type === 'movie') base = host + '/movies/' + movie.id;
    else if (movie.media_type === 'tv' && valid(season) && valid(episode) &&
        /^https:\/\/[a-z0-9.-]+$/i.test(episodeHost)) {
        base = [episodeHost, 'tv', movie.id, season, episode].join('/');
    } else return null;
    const [uhd, hd] = await Promise.all([2160, 1080].map(tier => playlist(base, tier, signal).catch(() => null)));
    return uhd || hd;
}

export function withinStream(master, request) {
    const folder = new URL('.', master);
    const target = new URL(request, master);
    return [host, episodeHost].includes(target.origin) && target.href.startsWith(folder.href) &&
        /\.(m3u8|mp4|m4s|ts)$/i.test(target.pathname);
}
