import assert from 'node:assert/strict';
import test from 'node:test';
import { torrentCatalog } from '../server/torrents.js';

const movie = { type: 'movie', imdbId: 'tt1234567' };
const tv = { type: 'tv', imdbId: 'tt7654321', season: 2, episode: 3 };
const hash = 'abcdef0123456789abcd'.repeat(2);
const entry = {
    fileIdx: 4, infoHash: hash.toUpperCase(),
    name: 'Torrentio\n4K HDR',
    title: 'Sample & Co. S02E03 x265\n👤 13 💾 1.5 GB ⚙️ TestSource\n🇬🇧 / 🇯🇵',
    behaviorHints: { filename: 'sample/Sample.S02E03.mkv' },
};

function fixture(t, streams) {
    return t.mock.method(globalThis, 'fetch', async () => Response.json({ streams }));
}

test('series metadata uses an exact episode path and clean magnet fields', async t => {
    const call = fixture(t, [{ ...entry, url: 'https://ignored.invalid', sources: ['tracker:ignored'] }]);
    const { items, providers } = await torrentCatalog(tv);
    const [url, options] = call.mock.calls[0].arguments;
    assert.equal(url, 'https://torrentio.strem.fun/stream/series/tt7654321:2:3.json');
    assert.equal(options.redirect, 'error');
    assert.ok(options.signal instanceof AbortSignal);
    assert.deepEqual(providers, [{ name: 'Torrentio', count: 1, status: 'ok' }]);
    assert.deepEqual(items, [{
        hash, fileIdx: 4, title: 'Sample & Co. S02E03 x265', quality: '4K', codec: 'HEVC',
        filename: 'Sample.S02E03.mkv', language: 'English / Japanese', source: 'Torrentio · TestSource',
        sizeBytes: 1.5 * 1024 ** 3, seeds: 13,
        magnet: 'magnet:?xt=urn:btih:' + hash + '&dn=Sample%20%26%20Co.%20S02E03%20x265',
    }]);
});

test('only valid identifiers and numeric TV coordinates can trigger I/O', async t => {
    const call = fixture(t, []);
    for (const request of [
        { ...movie, imdbId: 'tt1234567/../other' }, { ...movie, imdbId: ['tt1234567'] },
        { ...movie, type: 'series' }, { ...tv, episode: 0 }, { ...tv, episode: '3' },
        { ...tv, season: -1 }, { ...tv, season: undefined },
    ]) await assert.rejects(torrentCatalog(request), TypeError);
    assert.equal(call.mock.callCount(), 0);
    await torrentCatalog({ ...tv, season: 0 });
    assert.match(call.mock.calls[0].arguments[0], /tt7654321:0:3\.json$/);
});

test('movie results retain zero and distinguish missing metadata; duplicate hashes keep the higher seed count', async t => {
    const call = fixture(t, [
        { infoHash: hash, title: 'Sample 1080p' },
        { infoHash: hash.toUpperCase(), title: 'Sample 1080p H.264\n👤 0 💾 200 MB' },
        { infoHash: 'b'.repeat(40), title: 'Alternate' },
    ]);
    const { items } = await torrentCatalog(movie);
    assert.equal(call.mock.calls[0].arguments[0], 'https://torrentio.strem.fun/stream/movie/tt1234567.json');
    assert.equal(items.length, 2);
    assert.equal(items[0].seeds, 0);
    assert.equal(items[0].sizeBytes, 200 * 1024 ** 2);
    assert.equal(items[0].quality, '1080p');
    assert.equal(items[0].codec, 'H.264');
    assert.equal(items[1].seeds, null);
    assert.equal(items[1].sizeBytes, null);
    assert.equal(items[1].quality, 'Unknown');
});

test('invalid hashes, injected links, non-video files and contradictory episode markers are omitted', async t => {
    fixture(t, [
        null, { ...entry, infoHash: '0'.repeat(40) }, { ...entry, infoHash: hash + '&tr=evil' },
        { ...entry, title: 'https://untrusted.invalid/' },
        { ...entry, behaviorHints: { filename: 'sample.mp4.exe' } },
        { ...entry, behaviorHints: { filename: 'sample.s02e04.mp4' } },
        { ...entry, behaviorHints: { filename: 'sample.1x03.avi' } },
        { infoHash: hash, title: 'Sample S02 Complete' },
        { infoHash: hash, title: 'Sample S03E03' },
        { infoHash: hash, title: 'Sample Season 2 Episode 4' },
    ]);
    const { items, providers } = await torrentCatalog(tv);
    assert.deepEqual(items, []);
    assert.equal(providers[0].status, 'empty');
});

test('network, bad status, HTML challenge, oversized or malformed data do not produce fake results', async t => {
    const cases = [
        () => { throw new DOMException('timeout', 'TimeoutError'); },
        () => new Response('', { status: 429 }),
        () => new Response('challenge', { headers: { 'Content-Type': 'text/html' } }),
        () => Response.json({ streams: [] }, { headers: { 'Content-Length': '9000000' } }),
        () => Response.json({ streams: [], ignored: 'x'.repeat(2100000) }),
        () => Response.json({ streams: 'invalid' }),
    ];
    const mock = t.mock.method(globalThis, 'fetch', cases[0]);
    for (const provider of cases) {
        mock.mock.mockImplementation(provider);
        assert.deepEqual(await torrentCatalog(movie), {
            items: [], providers: [{ name: 'Torrentio', status: 'unavailable', count: 0 }],
        });
    }
});
