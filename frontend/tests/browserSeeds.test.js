import test from 'node:test';
import assert from 'node:assert/strict';
import { browserSeeds } from '../src/services/browserSeeds.js';

test('browser seed check only scrapes valid hashes and never sums duplicate peers', async () => {
    const original = globalThis.WebSocket;
    const messages = [];
    const sockets = [];
    globalThis.WebSocket = class {
        constructor() {
            sockets.push(this);
            queueMicrotask(() => this.onopen());
        }
        send(raw) {
            const msg = JSON.parse(raw);
            messages.push(msg);
            const [a, b] = msg.info_hash;
            const files = { [a]: { complete: messages.length }, [b]: { complete: 0 } };
            this.onmessage({data: JSON.stringify({action:'scrape', files})});
        }
        close() { this.closed = true; }
    };
    try {
        const a = 'ff'.repeat(20), b = '00'.repeat(20);
        const result = await browserSeeds([a,b,a,'not a hash','aa'.repeat(20)].map(hash => ({hash})), new AbortController().signal);
        assert.deepEqual(result, {[a]:2,[b]:0});
        assert.equal(messages.length, 2);
        assert.ok(messages.every(msg => msg.action === 'scrape' && msg.info_hash.length === 3 && !msg.peer_id));
        assert.ok(sockets.every(s => s.closed));
        assert.deepEqual(await browserSeeds([{hash:a}], AbortSignal.abort()), {});
        assert.equal(sockets.length, 2);
    } finally {
        globalThis.WebSocket = original;
    }
});
