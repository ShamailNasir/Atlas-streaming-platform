import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const ok = body => ({ status: 200, body });
const error = (status, detail) => ({ status, body: { detail } });
const unauthorized = () => error(401, 'Invalid or expired session');
const fields = 'id, username, email, avatar_url, preferences, created_at';
const profile = ({ id, username, email, avatar_url, preferences, created_at }) =>
    ({ id, username, email, avatar_url, preferences: JSON.parse(preferences || '{}'), created_at });

export async function handleAuth(req, db, secret) {
    const route = req.method + ' ' + new URL(req.url, 'https://localhost').pathname;
    const body = req.body || {};
    if (route === 'GET /api/auth/health') {
        await db.query('SELECT ' + fields + ', liked_movie_ids, password_hash FROM public.users LIMIT 0');
        return ok({ status: 'ready' });
    }
    if (route === 'POST /api/auth/login' || route === 'POST /api/auth/register') {
        const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
        const { password, username } = body;
        if (!email.includes('@') || typeof password !== 'string' || !password || bcrypt.truncates(password)) {
            return error(400, 'Enter an email and a password of up to 72 bytes.');
        }
        let user;
        if (route.endsWith('/register')) {
            if (typeof username !== 'string' || username.trim().length < 2 || password.length < 6) {
                return error(400, 'Use at least 2 characters for your name and 6 for your password.');
            }
            const hash = await bcrypt.hash(password, 12);
            const result = await db.query(
                'INSERT INTO public.users (id, username, email, password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING RETURNING ' + fields,
                [randomUUID(), username.trim(), email, hash]);
            user = result.rows[0];
            if (!user) return error(409, 'Email already registered');
        } else {
            const result = await db.query('SELECT ' + fields + ', password_hash FROM public.users WHERE email=$1', [email]);
            user = result.rows[0];
            if (!user || !await bcrypt.compare(password, user.password_hash)) {
                return error(401, 'Invalid email or password');
            }
        }
        const token = jwt.sign({ sub: user.id, email }, secret, { algorithm: 'HS256', expiresIn: '72h' });
        return ok({ token, user: profile(user) });
    }

    let id;
    try {
        const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
        id = jwt.verify(token, secret, { algorithms: ['HS256'] }).sub;
        if (typeof id !== 'string' || !id) return unauthorized();
    } catch {
        return unauthorized();
    }
    if (route === 'GET /api/auth/me') {
        const { rows } = await db.query('SELECT ' + fields + ' FROM public.users WHERE id=$1', [id]);
        return rows.length ? ok(profile(rows[0])) : unauthorized();
    }
    if (route === 'PUT /api/auth/me') {
        const { username, avatar_url, preferences } = body;
        if ((username != null && typeof username !== 'string') ||
            (avatar_url != null && typeof avatar_url !== 'string') ||
            (preferences != null && (typeof preferences !== 'object' || Array.isArray(preferences)))) {
            return error(400, 'Invalid profile');
        }
        const { rows } = await db.query(
            'UPDATE public.users SET username=COALESCE($1,username), avatar_url=COALESCE($2,avatar_url), preferences=COALESCE($3,preferences) WHERE id=$4 RETURNING id',
            [username ?? null, avatar_url ?? null, preferences == null ? null : JSON.stringify(preferences), id]);
        return rows.length ? ok({ message: 'Profile updated successfully' }) : unauthorized();
    }
    if (route === 'GET /api/auth/library') {
        const { rows } = await db.query('SELECT liked_movie_ids FROM public.users WHERE id=$1', [id]);
        return rows.length ? ok({ liked_movie_ids: JSON.parse(rows[0].liked_movie_ids || '[]') }) : unauthorized();
    }
    if (route === 'PUT /api/auth/library') {
        const items = body.liked_movie_ids;
        if (!Array.isArray(items) || items.some(item => !item || typeof item !== 'object' || Array.isArray(item))) {
            return error(400, 'Invalid library');
        }
        const { rows } = await db.query('UPDATE public.users SET liked_movie_ids=$1 WHERE id=$2 RETURNING id', [JSON.stringify(items), id]);
        return rows.length ? ok({ message: 'Library synced', count: items.length }) : unauthorized();
    }
    return error(404, 'Unknown account endpoint');
}
