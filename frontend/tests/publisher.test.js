import test from 'node:test';
import assert from 'node:assert/strict';
import episodes from '../src/services/publisherEpisodes.json' with { type: 'json' };
import { rankedSources, nextSource } from '../src/services/playback.js';

test('publisher choices are episode-specific and preserve both shared-host players', () => {
    const seen = new Set();
    for (const [path, [video, name, height]] of Object.entries(episodes)) {
        const [media_type, id, season, number] = path.split('/');
        const movie = { media_type, id };
        const rows = rankedSources(movie, season, number, {}, [], 'quality');
        const source = rows.find(row => row.id === 'publisher');
        assert.equal(source.url, 'https://www.youtube-nocookie.com/embed/' + video + '?rel=0&autoplay=1');
        assert.equal(source.name, name);
        assert.equal(source.height, height);
        assert.ok(!seen.has(video));
        seen.add(video);
        if (height >= 1080) assert.equal(rows[0].id, 'publisher');
        for (const pin of ['star', 'milkyway']) assert.ok(rows.some(row => row.id === pin));
        assert.ok(!rankedSources(movie, 99, number).some(row => row.id === 'publisher'));
        assert.ok(!rankedSources({...movie, media_type: 'movie'}, season, number).some(row => row.id === 'publisher'));
        assert.equal(rankedSources(movie, season, number, {publisher: {rating:'failed'}}).at(-1).id,'publisher');
    }
});

test('recovery leaves the shared host first and avoids cycling between two sources', () => {
    const list = rankedSources({ media_type: 'tv', id: 87687 }, 1, 1);
    let active = list.find(row => row.id === 'star');
    let tried = [active.id];
    assert.equal(nextSource(list, active, tried).source.id, 'publisher');
    while (tried.length < list.length) {
        const next = nextSource(list, active, tried);
        assert.ok(!tried.includes(next.source.id));
        active = next.source;
        tried = [...next.tried, active.id];
    }
    assert.equal(new Set(tried).size, list.length);
    assert.notEqual(nextSource(list, active, tried).source.id, active.id);
});

test('Star and Milky Way have a same-provider retry without changing episode or sandbox origin', () => {
    const movie = { media_type: 'tv', id: 127532, imdb_id: 'tt21209876' };
    const all = rankedSources(movie, 1, 2);
    for (const id of ['star','milkyway']) {
        const item = all.find(s => s.id === id);
        assert.equal(item.url, 'https://embed.vidsrc.pk/tv/127532/1/2?p=' + id);
        assert.equal(item.alternate, 'https://embed.vidsrc.pk/tv/tt21209876/1/2?p=' + id);
    }
    assert.ok(!rankedSources({...movie, imdb_id:'tt21209876/2'}, 1, 2).some(item => item.alternate));
});

test('TO BE HERO X can switch away from the shared host without changing episodes', () => {
    const show = { media_type: 'tv', id: 272059, original_language: 'zh', genres: [{ id: 16 }] };
    const rows = rankedSources(show, 1, 1);
    assert.equal(rows[0].name, 'Crunchyroll');
    for (const id of ['star', 'milkyway', 'nova']) {
        const current = rows.find(row => row.id === id);
        assert.equal(nextSource(rows, current, [id]).source.id, 'publisher');
    }
    const other = rankedSources(show, 1, 3);
    assert.ok(!other.some(row => row.id === 'publisher'));
    assert.equal(other.find(row => row.id === 'nova').benchmark, 'Untested');
});
