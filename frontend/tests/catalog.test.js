import assert from 'node:assert/strict';
import test from 'node:test';
import handler, { selectPreviews, checkPreviews } from '../api/catalog.js';
import films from '../server/films.json' with { type: 'json' };

async function request(query, body = {}) {
    const response = { setHeader() {}, status(n) { this.code = n; return this; }, json(data) { return data; } };
    const result = await handler({ url: '/api/catalog?action=' + query, body }, response);
    return { code: response.code, ...result };
}

test('local recommendations, typed links and fallback catalog', async () => {
    const original = process.env.TMDB_API_KEY;
    delete process.env.TMDB_API_KEY;
    try {
        for (const type of ['movie', 'tv']) {
            const home = await request('home', { media_type: type });
            assert.equal(home.hero_section.media_type, type);
            assert.equal(home.source, 'Atlas snapshot');
            const details = await request('details&id=' + home.hero_section.id + '&media_type=' + type);
            assert.equal(details.media_type, type);
            assert.ok(details.recommendations.results.length);
            assert.ok(details.recommendations.results.every(r => r.id !== details.id && r.media_type === type));
        }
        for (const film of films) {
            const details = await request('details&id=' + film.id);
            assert.equal(details.fullFilm, film.fullFilm);
        }
        assert.equal((await request('details&id=../')).code, 400);
        assert.equal((await request('season&id=1399&season=2')).code, 503);
        assert.ok((await request('search&q=inception')).movies.some(m => m.id === 27205));
    } finally {
        if (original) process.env.TMDB_API_KEY = original;
    }
});

test('live catalog contract', { skip: !process.env.TMDB_API_KEY }, async () => {
    const urls = ['home','home&media_type=tv','search&q=Inception','details&id=27205',
        'details&id=1399&media_type=tv','season&id=1399&season=1','genres','discover&genre=28'];
    const results = await Promise.all(urls.map(url => request(url)));
    for (const [i,data] of results.entries()) assert.equal(data.source, 'TMDB', urls[i]);
    assert.ok(results[2].movies.some(item => item.id === 27205));
    assert.ok(results[3].providers.US.link);
    assert.ok(results[3].trailer);
    assert.ok(results[4].seasons.length);
    assert.equal(results[5].season_number, 1);
    assert.ok(results[5].providers.US.link);
    assert.ok(results[5].episodes.length);
    assert.ok(results[6].genres.length && results[7].results.length);
});

test('previews prioritize official trailers and filter invalid links and repeats', () => {
    const first = { type: 'Trailer', site: 'YouTube', key: 'abcdefghijk', official: true, iso_639_1: 'en', size: 1080 };
    const choices = selectPreviews([
        { ...first, key: 'invalid/link' },
        { ...first, key: '01234567890', iso_639_1: 'de' },
        { ...first, key: 'abcdefghijz', type: 'Teaser' },
        first, first,
    ], 'de');
    assert.deepEqual(choices.map(p => p.key), ['abcdefghijk', '01234567890', 'abcdefghijz']);
});

test('blocked previews are replaced by a working alternative', async () => {
    const items = ['blocked', 'missing', 'ok'].map(key => ({ key }));
    const mock = async url => {
        const key = new URL(url.searchParams.get('url')).searchParams.get('v');
        if (key === 'ok') return Response.json({ type: 'video' });
        return new Response(null, { status: key === 'blocked' ? 403 : 404 });
    };
    assert.deepEqual(await checkPreviews(items, mock), [items[2]]);
    assert.deepEqual(await checkPreviews(items.slice(0, 2), mock), []);
});
