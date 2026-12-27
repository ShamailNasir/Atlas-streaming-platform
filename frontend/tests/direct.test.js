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

test('series are scoped to exact episodes and prioritize real 4K variants', async t => {
    const tv = { id: 123, media_type: 'tv' };
    const request = t.mock.method(globalThis, 'fetch', async url => {
        assert.match(url, /\/tv\/123\/2\/13\/(1080|2160)p\/master\.m3u8$/);
        return new Response(url.includes('2160p') ? manifest.replace('1920x1080', '3840x2160') : manifest);
    });
    const best = await directSource(tv, undefined, 2, 13);
    assert.equal(best.width, 3840);
    assert.equal(best.height, 2160);
    request.mock.mockImplementation(async () => new Response(manifest));
    assert.match((await directSource(tv, undefined, 2, 13)).url, /1080p/);
    assert.equal(await directSource(tv, undefined, 2, '../1'), null);
    assert.equal(request.mock.callCount(), 4);
});

test('scope films retain their real dimensions and outrank saved embed feedback', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(manifest.replace('1920x1080', '1920x834')));
    const film = { media_type: 'movie', id: 1003596 };
    const source = await directSource(film);
    assert.match(source.url, /1003596\/1080p\/master.m3u8$/);
    assert.equal(source.height, 834);
    assert.match(source.benchmark, /1920×834/);
    assert.equal(rankedSources(film, 1, 1, {venus:{rating:'works'}}, [], 'quality', [source])[0].id, 'direct');
    fetch.mock.mockImplementation(async () => new Response(manifest.replace('1920x1080', '3840x1600')));
    assert.match((await directSource(film)).url, /2160p/);
    fetch.mock.mockImplementation(async () => new Response(manifest.replace('1920x1080', '1280x834')));
    assert.equal(await directSource(film), null);
});
