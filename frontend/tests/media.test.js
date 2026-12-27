import test from 'node:test';
import assert from 'node:assert/strict';
import { desktopUrl, selectFile } from '../src/services/swarm.js';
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

test('torrent playback uses exact files and a fixed loopback service', () => {
    const hash = 'a'.repeat(40);
    assert.equal(desktopUrl({hash,fileIdx:0}),'http://127.0.0.1:11470/' + hash + '/0');
    assert.equal(desktopUrl({hash,fileIdx:-1}),null);
    assert.equal(desktopUrl({hash,fileIdx:null}),null);
    assert.equal(desktopUrl({hash,fileIdx:null,movie:true}),'http://127.0.0.1:11470/' + hash + '/-1');
    assert.equal(desktopUrl({hash:'../',fileIdx:0}),null);
    const files = [{name:'1.webm'},{name:'2.mp4'},{name:'program.exe'}];
    assert.equal(selectFile(files,{fileIdx:1}),files[1]);
    assert.equal(selectFile(files,{filename:'2.mp4'}),files[1]);
    assert.equal(selectFile(files,{fileIdx:2}),null);
    assert.equal(selectFile(files,{}),null);
});
