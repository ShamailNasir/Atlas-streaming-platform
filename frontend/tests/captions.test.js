import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCaptions } from '../src/services/captions.js';

test('SRT and VTT cue parsing preserves multiline text and skips invalid cues', () => {
    const srt = '\uFEFF1\r\n00:00:01,123 --> 00:00:03,400\r\nFirst\r\nSecond\r\n\r\n2\r\n00:00:02,000 --> 00:00:00,001\r\nInvalid';
    assert.deepEqual(parseCaptions(srt), [{start:1.123, end:3.4, text:'First\nSecond'}]);
    assert.deepEqual(parseCaptions('WEBVTT\n\nNOTE ignore\n\n00:00.000 --> 00:04.000 align:start\nHi'),
        [{start:0,end:4,text:'Hi'}]);
    assert.throws(() => parseCaptions('01:60.000 --> 03:07.000\nHello'), /No valid/);
});
