import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaRange } from '../src/services/sharedVideo.js';
import { rankedSources } from '../src/services/playback.js';

test('MP4 requests support seeking, bounded ranges and EOF', () => {
    assert.deepEqual(mediaRange('bytes=0-1', 20), { start: 0, end: 1 });
    assert.deepEqual(mediaRange('bytes=7-', 20), { start: 7, end: 19 });
    assert.deepEqual(mediaRange('bytes=9-99', 20), { start: 9, end: 19 });
    for (const input of ['bytes=-4', 'bytes=4-3', 'bytes=20-', 'bytes=1-3,5-7', 'bytes=NaN-']) {
        assert.equal(mediaRange(input, 20), null);
    }
});

test('a direct episode retains the hardsub embed and respects a failure rating', () => {
    const tv = { media_type: 'tv', id: 223911, original_language: 'zh', genres: [{ id: 16 }] };
    const options = [{ id: 'sub-MEGA' }, { id: 'direct', shared: true }];
    const rank = ratings => rankedSources(tv, 1, 172, ratings, [], 'recommended', options);
    assert.equal(rank({})[0].id, 'direct');
    assert.equal(rank({})[0].width, 1920);
    assert.equal(rank({ direct: { rating: 'failed' } })[0].id, 'sub-MEGA');
});
