import test from 'node:test';
import assert from 'node:assert/strict';
import { directSource, withinStream } from '../src/services/direct.js';
import { rankedSources } from '../src/services/playback.js';

const movie = { id: 969681, media_type: 'movie' };
const manifest = '#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=4500000,RESOLUTION=1920x1080\nindex.m3u8\n';

test('direct playback requires a matching HD playlist and keeps every embed', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response(manifest));
    const direct = await directSource(movie);
    const get = ratings => rankedSources(movie, 1, 1, ratings, [], 'quality', [direct]);
    assert.equal(get({})[0].id, 'direct');
    assert.deepEqual(get({}).slice(1), rankedSources(movie, 1, 1, {}, [], 'quality'));
    assert.notEqual(get({direct: {rating:'failed'}})[0].id, 'direct');
    assert.equal(withinStream(direct.url, 'seg_1.m4s'), true);
    for (const request of ['../other/index.m3u8','https://example.org/init.mp4','data:text/html,foo','script.js']) {
        assert.equal(withinStream(direct.url, request), false);
    }
});

test('unavailable or unrelated media cannot become a direct option', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response('<html>Denied</html>'));
    assert.equal(await directSource({...movie, media_type:'tv'}), null);
    assert.equal(await directSource({...movie, id:'../1'}), null);
    assert.equal(fetch.mock.callCount(), 0);
    assert.equal(await directSource(movie), null);
    fetch.mock.mockImplementation(async () => new Response(manifest.replace('1080','720')));
    assert.equal(await directSource(movie), null);
});
