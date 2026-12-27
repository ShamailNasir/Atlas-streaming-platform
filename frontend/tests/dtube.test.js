import test from 'node:test';
import assert from 'node:assert/strict';
import { embeds } from '../api/donghua.js';

const dtube = 'https://play.d.tube?v=3ryQrTrR74NcrpmvK5csT';
const ok = '//ok.ru/videoembed/9766906694196?nochat=1';
function option(label, url) {
    const encoded = Buffer.from('<iframe src="' + url + '"></iframe>').toString('base64');
    return '<option value="' + encoded + '">' + label + '</option>';
}

test('English DTube hardsubs use the official embed and report the sampled quality', () => {
    const entry = option('\n  Dtube Eng AX    ', dtube);
    const sources = embeds(option('Dtube Indo AX', dtube) + entry + entry);
    assert.equal(sources.length, 1);
    const [source] = sources;
    assert.equal(source.id, 'sub-DTube');
    assert.equal(source.url, dtube);
    assert.deepEqual([source.width, source.height], [1694, 720]);
    assert.match(source.benchmark, /720p/);
});

test('DTube rejects other providers, extra parameters and unrelated labels', () => {
    for (const url of [ok, dtube + '&other=1', dtube + '#fragment', dtube.replace('.tube', '.tube.example'), dtube.replace('3ry', '0ry')]) {
        assert.deepEqual(embeds(option('Dtube Eng AX', url)), []);
    }
    assert.deepEqual(embeds(option('Dtube Indo AX', dtube)), []);
});

test('only the verified OK.ru English embed is upgraded to HTTPS', () => {
    const [source] = embeds(option('Hardsub English Ok.ru AX', ok));
    assert.equal(source.url, 'https:' + ok);
    assert.equal(source.id, 'sub-OK.ru');
    assert.deepEqual(embeds(option('Hardsub English Ok.ru', ok.replace('9766','1234'))), []);
    assert.deepEqual(embeds(option('Hardsub Indonesia Ok.ru', ok)), []);
});
