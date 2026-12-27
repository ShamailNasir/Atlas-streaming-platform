import pg from 'pg';
import { readFileSync } from 'node:fs';
import { handleAuth } from '../../server/auth.js';

let pool;
function database() {
    if (!process.env.DATABASE_URL) throw new Error('Missing database configuration');
    if (!pool) {
        pool = new pg.Pool({
            connectionString: process.env.DATABASE_URL,
            ssl: {
                rejectUnauthorized: true,
                ca: readFileSync(new URL('../../server/supabase-ca.crt', import.meta.url), 'utf8'),
            },
            max: 3,
            connectionTimeoutMillis: 5000,
            idleTimeoutMillis: 10000,
            query_timeout: 8000,
        });
        pool.on('error', err => console.error('Idle database connection closed', err.code));
    }
    return pool;
}

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'private, no-store');
    try {
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32) throw new Error('Missing signing configuration');
        const result = await handleAuth(req, database(), secret);
        return res.status(result.status).json(result.body);
    } catch (err) {
        console.error('Account service unavailable', err.code || err.name);
        return res.status(503).json({ detail: 'Account service temporarily unavailable. Please try again.' });
    }
}
