const MAX_RESPONSE = 2 * 1024 * 1024;
const flags = new Map(Object.entries({
    '🇬🇧': 'English', '🇺🇸': 'English', '🇮🇳': 'Hindi', '🇵🇰': 'Urdu',
    '🇰🇷': 'Korean', '🇯🇵': 'Japanese', '🇨🇳': 'Chinese', '🇫🇷': 'French',
    '🇪🇸': 'Spanish', '🇮🇹': 'Italian', '🇩🇪': 'German', '🇷🇺': 'Russian',
    '🇺🇦': 'Ukrainian', '🇳🇱': 'Dutch', '🇧🇷': 'Portuguese', '🇵🇹': 'Portuguese',
    '🇹🇷': 'Turkish', '🇹🇭': 'Thai', '🇵🇱': 'Polish', '🇮🇩': 'Indonesian',
}));

function catalogPath({ imdbId, type, season, episode }) {
    if (typeof imdbId !== 'string' || !/^tt\d{7,10}$/.test(imdbId)) throw new TypeError('Invalid IMDb ID');
    if (type === 'movie') return 'movie/' + imdbId;
    if (type !== 'tv' || !Number.isInteger(season) || season < 0 || season > 9999 ||
        !Number.isInteger(episode) || episode < 1 || episode > 99999) {
        throw new TypeError('Invalid episode');
    }
    return 'series/' + imdbId + ':' + season + ':' + episode;
}

async function fetchStreams(path) {
    const response = await fetch('https://torrentio.strem.fun/stream/' + path + '.json', {
        headers: { Accept: 'application/json' },
        redirect: 'error',
        signal: AbortSignal.timeout(6500),
    });
    if (!response.ok || !/^application\/json\b/i.test(response.headers.get('content-type') || '') ||
        Number(response.headers.get('content-length')) > MAX_RESPONSE) {
        await response.body?.cancel();
        throw new Error('Catalog unavailable');
    }
    // Check the decoded byte count as well. A compressed payload can be much larger on read.
    const chunks = [];
    let bytes = 0;
    for await (const part of response.body) {
        bytes += part.byteLength;
        if (bytes > MAX_RESPONSE) throw new Error('Oversized catalog');
        chunks.push(part);
    }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!Array.isArray(data?.streams)) throw new Error('Invalid catalog');
    return data.streams;
}

function quality(text) {
    if (/\b(?:2160p?|4\s?k)\b/i.test(text)) return '4K';
    const height = text.match(/\b(1080|720|480)p\b/i);
    if (height) return height[1] + 'p';
    return /\b(?:sd|240p|360p|400p|406p|540p|576p|dvdrip)\b/i.test(text) ? 'SD' : 'Unknown';
}

function codec(text) {
    if (/\bav1\b/i.test(text)) return 'AV1';
    if (/\b(?:hevc|[hx][. -]?265)\b/i.test(text)) return 'HEVC';
    if (/\b(?:avc|[hx][. -]?264)\b/i.test(text)) return 'H.264';
    if (/\bvp9\b/i.test(text)) return 'VP9';
    return 'Unknown';
}

function size(text) {
    const m = text.match(/💾\s*(\d+(?:[.,]\d+)?)\s*([KMGT])i?B\b/i);
    if (!m) return null;
    const bytes = Math.round(Number(m[1].replace(',', '.')) * 1024 ** ('KMGT'.indexOf(m[2].toUpperCase()) + 1));
    return bytes > 0 && Number.isSafeInteger(bytes) ? bytes : null;
}

// Trust the provider's episode-specific mapping for absolute-numbered anime.
// Reject conflicting episode markers and never return an unscoped season pack.
function matchesEpisode(text, filename, { season, episode }) {
    const marker = /(?:^|[^a-z0-9])(?:s(\d{1,4})[ ._-]*e(\d{1,5})|(\d{1,3})x(\d{1,4}))(?!\d)/i;
    const match = filename?.match(marker) || text.match(marker);
    if (match) return Number(match[1] ?? match[3]) === season && Number(match[2] ?? match[4]) === episode;
    const pack = text.match(/\b(?:season[ ._-]*|s)(\d{1,4})\b/i);
    if (pack && Number(pack[1]) !== season) return false;
    const explicit = (filename || '').match(/\b(?:ep(?:isode)?|e)[ ._-]*(\d{1,5})\b/i)
        || text.match(/\b(?:ep(?:isode)?|e)[ ._-]*(\d{1,5})\b/i);
    if (explicit) return Number(explicit[1]) === episode;
    if (!filename && (pack || /\bcomplete\b/i.test(text))) return false;
    return true;
}

function parseStream(stream, request) {
    const hash = stream?.infoHash;
    if (typeof hash !== 'string' || !/^[a-f0-9]{40}$/i.test(hash) || /^0+$/.test(hash)) return null;
    const raw = typeof stream.title === 'string' ? stream.title.slice(0, 4096) : '';
    const name = typeof stream.name === 'string' ? stream.name.slice(0, 100) : '';
    const hint = stream.behaviorHints?.filename;
    if (hint != null && typeof hint !== 'string') return null;
    if (hint && hint.length > 1024) return null;
    const filename = hint?.split(/[\\/]/).pop()?.trim() || null;
    const lines = raw.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    const title = lines.find(line => !/^(?:👤|💾|⚙|Torrentio\b)/i.test(line)) || filename;
    if (!title || /(?:[a-z]+:\/\/|magnet:|javascript:|[<>\u0000-\u001f\u202a-\u202e\u2066-\u2069])/i.test(title + (hint || ''))) return null;
    if (filename && !/\.(?:mp4|mkv|avi|mov|webm|m4v|ts|m2ts|mpg|mpeg|wmv|flv|ogm)$/i.test(filename)) return null;
    if (request.type === 'tv' && !matchesEpisode(raw, filename, request)) return null;

    const seeds = raw.match(/👤\s*(\d{1,9})\b/)?.[1];
    const indexer = raw.match(/⚙\uFE0F?\s*([a-z\d][a-z\d_-]{0,29})(?=\s|$)/i)?.[1];
    const labels = (name + ' ' + raw + ' ' + (filename || '')).replaceAll('_', ' ');
    const languages = new Set();
    for (const [flag, language] of flags) {
        if (raw.includes(flag)) languages.add(language);
    }
    for (const language of ['English', 'Hindi', 'Urdu', 'Korean', 'Japanese', 'Tamil', 'Telugu', 'Bengali', 'Malayalam']) {
        if (new RegExp('\\b' + language + '\\b', 'i').test(labels)) languages.add(language);
    }
    const display = title.slice(0, 240).toWellFormed();
    const id = hash.toLowerCase();
    return {
        hash: id,
        fileIdx: Number.isInteger(stream.fileIdx) && stream.fileIdx >= 0 && stream.fileIdx <= 65535 ? stream.fileIdx : null,
        title: display,
        quality: quality(labels),
        seeds: seeds === undefined ? null : Number(seeds),
        sizeBytes: size(raw),
        language: [...languages].join(' / ') || 'Unknown',
        codec: codec(labels),
        source: indexer ? 'Torrentio · ' + indexer : 'Torrentio',
        magnet: 'magnet:?xt=urn:btih:' + id + '&dn=' + encodeURIComponent(display),
        filename,
    };
}

export async function torrentCatalog(request) {
    const path = catalogPath(request);
    const unique = new Map();
    try {
        const streams = await fetchStreams(path);
        for (const stream of streams) {
            const item = parseStream(stream, request);
            if (!item) continue;
            const prior = unique.get(item.hash);
            if (!prior || (item.seeds ?? -1) > (prior.seeds ?? -1)) unique.set(item.hash, item);
        }
    } catch {
        return { items: [], providers: [{ name: 'Torrentio', status: 'unavailable', count: 0 }] };
    }
    const items = [...unique.values()];
    return { items, providers: [{ name: 'Torrentio', status: items.length ? 'ok' : 'empty', count: items.length }] };
}
