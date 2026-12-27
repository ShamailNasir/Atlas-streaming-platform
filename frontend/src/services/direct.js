const host = 'https://pub-15964aa99e424a18929f1fa0521c9cd6.r2.dev';

export async function directSource(movie, signal) {
    if (movie.media_type !== 'movie' || !/^[1-9]\d{0,9}$/.test(movie.id)) return null;
    const url = host + '/movies/' + movie.id + '/1080p/master.m3u8';
    const response = await fetch(url, { signal, credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer' });
    if (!response.ok) return null;
    const manifest = (await response.text()).trim();
    if (!manifest.startsWith('#EXTM3U') || !/^#EXT-X-STREAM-INF:.*RESOLUTION=\d+x1080\b.*\r?\nindex\.m3u8$/m.test(manifest)) return null;
    return { id: 'direct', name: 'Atlas HD', benchmark: 'Direct video', url, width: 1920, height: 1080 };
}

export function withinStream(master, request) {
    const folder = new URL('.', master);
    const target = new URL(request, master);
    return target.origin === host && target.href.startsWith(folder.href) &&
        /\.(m3u8|mp4|m4s|ts)$/i.test(target.pathname);
}
