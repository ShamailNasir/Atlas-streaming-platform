import test from 'node:test';
import assert from 'node:assert/strict';
import { playbackEvent, rankedSources } from '../src/services/playback.js';
import torrents from '../api/torrents.js';

test('movie and episode rankings distinguish speed, pixels and failed sources', () => {
    const movie = { media_type: 'movie', id: 27205 };
    const speed = rankedSources(movie, 1, 1, {}, [], 'speed');
    const quality = rankedSources(movie, 1, 1, {}, [], 'quality');
    assert.equal(speed[0].seconds, Math.min(...speed.map(r => r.seconds || Infinity)));
    assert.equal(quality[0].pixels, Math.max(...quality.map(r => r.pixels || 0)));
    const id = quality[0].id;
    assert.equal(rankedSources(movie, 1, 1, { [id]: { rating: 'failed' } }).at(-1).id, id);
    assert.equal(rankedSources(movie, 1, 1, {}, [id]).at(-1).id, id);
    for (const language of ['ja','ko','en']) {
        const rows = rankedSources({ media_type:'tv', id:1399, original_language:language, genres:[{id:16}] },2,3);
        assert.ok(rows.length >= 3);
        assert.ok(rows.every(r => new URL(r.url).pathname === '/tv/1399/2/3'));
        assert.equal(rows.some(r => r.id === 'nova'), language === 'ja');
    }
    assert.deepEqual(rankedSources({id:'../'}, 1, 1), []);
});

test('player feedback requires actual time updates', () => {
    const event = {type:'PLAYER_EVENT',data:{event:'timeupdate',duration:1200,currentTime:5,quality:'720p'}};
    assert.equal(playbackEvent('castle', JSON.stringify(event)).quality,'720p');
    assert.equal(playbackEvent('other',event),null);
    assert.equal(playbackEvent('castle',{}),null);
    event.data.currentTime = '5';
    assert.equal(playbackEvent('castle',event),null);
});

test('invalid torrent requests fail before upstream fetch', async () => {
    const res = {status(n){this.code=n;return this;},json(){}};
    for (const query of ['type=movie&id=../','type=tv&id=1','type=tv&id=99&season=1&episode=0','type=foo&id=2']) {
        await torrents({url:'/api/torrents?'+query,method:'GET'},res);
        assert.equal(res.code,400);
    }
});

test('title observations outrank other sources and failed pins are excluded', () => {
    const rows = rankedSources({id:962571,media_type:'movie'},1,1,{},[],'quality');
    assert.equal(rows[0].id,'milkyway');
    assert.equal(rows[0].height,1080);
    assert.ok(rows[0].benchmark.startsWith('Tested '));
    assert.ok(!rows.some(row => ['star','moon','venus'].includes(row.id)));
    assert.ok(rows.some(row => row.id === 'auto'));
    const untested = rankedSources({id:999999,media_type:'movie'},1,1);
    assert.ok(untested.every(row => !row.observed));
    const korean = rankedSources({id:293670,media_type:'movie'},1,1,{},[],'quality');
    assert.equal(korean[0].height,800);
    assert.ok(!korean[0].benchmark.includes('1080'));
});

test('Tales prefers measured episodes and preserves other players', () => {
    const show = { media_type: 'tv', id: 76806, original_language: 'zh', genres: [{ id: 16 }] };
    const first = rankedSources(show, 1, 1);
    assert.equal(first[0].id, 'nova');
    assert.equal(first[0].height, 720);
    for (const id of ['star', 'milkyway', 'auto']) assert.ok(first.some(s => s.id === id));
    assert.equal(rankedSources(show, 1, 20)[0].height, 1080);
    assert.equal(rankedSources(show, 1, 6).find(s => s.id === 'nova').benchmark, 'Untested');
    assert.ok(!rankedSources(show, 2, 1).some(s => s.id === 'nova' && s.observed));
});

test('Weak Hero S2E1 ranks the two measured 1080p players without leaking to other episodes', () => {
    const show = { media_type: 'tv', id: 200709, original_language: 'ko' };
    const measured = episode => rankedSources(show, 2, episode, {}, [], 'quality').filter(s => s.observed);
    assert.deepEqual(measured(1).map(s => [s.id, s.height]), [['star', 1080], ['milkyway', 1080]]);
    assert.deepEqual(measured(2), []);
});
