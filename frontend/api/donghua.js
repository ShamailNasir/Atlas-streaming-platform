const shows = new Map([
    ['223911/1', 'renegade-immortal'], ['228429/1', 'soul-land-2-the-peerless-tang-clan'],
    ['124003/1', 'perfect-world-wanmei-shijie'], ['198182/1', 'throne-of-seal'],
    ['224839/1', 'shrounding-the-heavens'], ['236534/1', 'tales-of-herding-gods'],
    ['226045/1', 'the-great-ruler-3d'], ['79481/5', 'btth-season-5'],
    ['110181/1', 'martial-master'], ['235643/1', 'against-the-gods'], ['281233/1', 'beyond-times-gaze'],
]);
const origin = 'https://animexin.dev/';
const series = new Map();

async function page(slug) {
    const res = await fetch(origin + slug + '/', { redirect: 'error', signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error('Source unavailable');
    const chunks = [];
    let size = 0;
    for await (const chunk of res.body) {
        size += chunk.length;
        if (size > 2500000) throw new Error('Page too large');
        chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString();
}

export function episodes(html) {
    const paths = new Map();
    const list = html.match(/class=["']eplister[^"']*["'][^>]*>([\s\S]*?)<\/ul>/i)?.[1] || '';
    for (const [, slug, number] of list.matchAll(/href=["']https:\/\/animexin\.dev\/([a-z0-9-]+-episode-(\d+)(?:-[a-z][a-z0-9-]*)?)\/["']/gi)) {
        paths.set(Number(number), slug);
    }
    return paths;
}

export function embeds(html) {
    const sources = new Map();
    for (const [, encoded, label] of html.matchAll(/<option\b[^>]*?\bvalue=["']([A-Za-z0-9+/=]{10,4096})["'][^>]*>([^<]{1,100})<\/option>/gi)) {
        const dtube = /^\s*dtube\s+eng(?:lish)?(?:\s+ax)?\s*$/i.test(label);
        if (!dtube && !/hardsub\s+english\b/i.test(label)) continue;
        const frame = Buffer.from(encoded, 'base64').toString();
        const url = frame.match(/<iframe\b[^>]*?\ssrc=["']([^"']+)["']/i)?.[1];
        if (!url) continue;
        // DTube streams are restricted to its player. Keep the original embed.
        if (dtube) {
            if (/^https:\/\/play\.d\.tube\?v=[1-9A-HJ-NP-Za-km-z]{21,22}$/.test(url)) {
                sources.set('DTube', { id: 'sub-DTube', name: 'DTube \u00b7 English', url,
                    width: 1694, height: 720, benchmark: 'English hardsub \u00b7 720p' });
            }
            continue;
        }
        // The verified English EP88 upload uses a protocol-relative embed.
        if (/^(?:https:)?\/\/ok\.ru\/videoembed\/9766906694196\?nochat=1$/.test(url)) {
            sources.set('OK.ru', { id: 'sub-OK.ru', name: 'OK.ru \u00b7 English',
                url: new URL(url, origin).href, width: 852, height: 362, benchmark: 'English hardsub' });
            continue;
        }
        let host;
        if (/^https:\/\/mega\.nz\/embed\/[\w-]{8}#[\w-]{43}$/.test(url)) host = 'MEGA';
        if (/^https:\/\/geo\.dailymotion\.com\/player\/[a-z0-9]+\.html\?video=[a-z0-9]+$/i.test(url)) host = 'Dailymotion';
        if (/^https:\/\/odysee\.com\/(?:%24|\$)\/embed\/[\w.%~-]+(?:\?r=[\w-]*&signature=[a-f0-9]+&signature_ts=\d+)?$/.test(url)) host = 'Odysee';
        if (host) sources.set(host, { id: 'sub-' + host, name: host + ' \u00b7 English', url, benchmark: 'English hardsub' });
    }
    return [...sources.values()];
}

export default async function handler(req, res) {
    const { id, season, episode } = Object.fromEntries(new URL(req.url, 'http://localhost').searchParams);
    if (req.method !== 'GET') return res.status(405).json({});
    if (![id, season, episode].every(v => /^[1-9]\d{0,8}$/.test(v))) return res.status(400).json({});
    const slug = shows.get(id + '/' + season);
    if (!slug) return res.status(200).json({ sources: [] });
    try {
        if (!(series.get(slug)?.until > Date.now())) {
            const paths = episodes(await page(slug));
            if (!paths.size) throw new Error('Missing episode list');
            series.set(slug, { paths, until: Date.now() + 1800000 });
        }
        const path = series.get(slug).paths.get(Number(episode));
        let sources = path ? embeds(await page(path)) : [];
        if (id !== '223911' || episode !== '88') sources = sources.filter(s => s.id !== 'sub-OK.ru');
        // The original EP88 upload was removed. Dailymotion EP171 and EP172 ran several minutes short.
        if (id === '223911') {
            if (episode === '88') sources = sources.filter(s => s.id !== 'sub-MEGA');
            if (['171', '172'].includes(episode)) sources = sources.filter(s => s.id !== 'sub-Dailymotion');
        }
        res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
        return res.status(200).json({ sources });
    } catch {
        return res.status(503).json({ sources: [] });
    }
}
