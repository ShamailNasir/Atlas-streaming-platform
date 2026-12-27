import test from 'node:test';
import assert from 'node:assert/strict';
import { selectFile } from '../src/services/swarm.js';
import { episodes, embeds } from '../api/donghua.js';
import { rankedSources } from '../src/services/playback.js';

test('episode mapping ignores other domains, mixed episodes and site navigation', () => {
    const a = slug => '<a href="https://animexin.dev/' + slug + '/">ep</a>';
    const map = episodes(a('other-episode-4') + '<div class="eplister"><ul>' +
        a('show-episode-42-english') + a('show-episode-4-5') + '</ul></div>');
    assert.deepEqual([...map], [[42,'show-episode-42-english']]);
});

test('only English hardsub embeds with allowed hosts and paths are accepted', () => {
    const option = (url, label = 'Hardsub English') => '<option value="' +
        Buffer.from('<iframe src="' + url + '"></iframe>').toString('base64') + '">' + label + '</option>';
    const dm = 'https://geo.dailymotion.com/player/test.html?video=abc123';
    const mega = 'https://mega.nz/embed/12345678#' + 'x'.repeat(43);
    const data = embeds(option(dm) + option(mega) + option(mega.replace('.nz','.nz.invalid')) +
        option('javascript:alert(1)') + option(dm + '3','Hardsub Indonesia'));
    assert.deepEqual(data.map(d => d.url),[dm,mega]);
    const movie = {media_type:'tv', id:223911, original_language:'zh', genres:[{id:16}]};
    assert.equal(rankedSources(movie,1,172,{},[],'recommended',data)[0].id,'sub-MEGA');
});

test('torrent playback selects exact files', () => {
    const files = [{name:'1.webm'},{name:'2.mp4'},{name:'program.exe'}];
    assert.equal(selectFile(files,{fileIdx:1}),files[1]);
    assert.equal(selectFile(files,{filename:'2.mp4'}),files[1]);
    assert.equal(selectFile(files,{fileIdx:2}),null);
    assert.equal(selectFile(files,{}),null);
});

test('hosted transport only accepts the exact configured HTTPS release and index', async () => {
    const { relayUrl } = await import('../src/services/swarm.js');
    const item = { hash: 'a'.repeat(40), fileIdx: 0 };
    const env = { VITE_ATLAS_RELAY: 'https://media.example.org', VITE_ATLAS_FILES: item.hash + '/0' };
    assert.equal(relayUrl(item, env), env.VITE_ATLAS_RELAY + '/video/' + item.hash + '/0');
    assert.equal(relayUrl(item, {}), null);
    assert.equal(relayUrl({...item, fileIdx: 1}, env), null);
    assert.equal(relayUrl({...item, fileIdx: null}, env), null);
    assert.equal(relayUrl(item, {...env, VITE_ATLAS_RELAY: 'http://localhost'}), null);
});
