import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { randomBytes } from 'node:crypto';
import { handleAuth } from '../server/auth.js';
import handler from '../api/auth/[action].js';

test('account lifecycle on the existing PostgreSQL schema', async t => {
    const db = new PGlite();
    t.after(() => db.close());
    await db.exec(`CREATE TABLE users (
        id text primary key, username text not null, email text unique not null,
        password_hash text not null, avatar_url text default '',
        liked_movie_ids text default '[]', preferences text default '{}',
        created_at timestamp default current_timestamp)`);
    const secret = randomBytes(32).toString('hex');
    let headers = {};
    const call = (method, action, body) =>
        handleAuth({ method, url: '/api/auth/' + action, headers, body }, db, secret);
    assert.equal((await call('GET','health')).status, 200);
    assert.equal((await call('GET','me')).status, 401);
    const account = { username: 'Sample', email: ' Test@Example.com ', password: 'test-password' };
    assert.equal((await call('POST','register',account)).status, 200);
    assert.equal((await call('POST','register',account)).status, 409);
    assert.equal((await call('POST','login',{ ...account, password:'incorrect' })).status, 401);
    const login = await call('POST','login',{ ...account, email:'test@example.com' });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.password_hash, undefined);
    headers = { authorization: 'Bearer ' + login.body.token };
    const preferences = { theme: 'abyss' };
    assert.equal((await call('PUT','me',{ preferences })).status, 200);
    assert.deepEqual((await call('GET','me')).body.preferences, preferences);
    const library = { liked_movie_ids: [{ id: 123 }] };
    assert.equal((await call('PUT','library',library)).status, 200);
    assert.deepEqual((await call('GET','library')).body, library);
});

test('missing configuration fails closed', async () => {
    const previous = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;
    try {
        const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; } };
        await handler({ method: 'GET', url: '/api/auth/health' }, res);
        assert.equal(res.code, 503);
        assert.doesNotMatch(res.body.detail, /SECRET|DATABASE/);
    } finally {
        if (previous) process.env.JWT_SECRET = previous;
    }
});
