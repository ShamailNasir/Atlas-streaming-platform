import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react(), {
        name: 'local-atlas-catalog',
        async configureServer(server) {
            process.env.TMDB_API_KEY ||= loadEnv(server.config.mode, '../backend', 'TMDB_').TMDB_API_KEY;
            const routes = new Map([
                ['/api/catalog', (await import('./api/catalog.js')).default],
                ['/api/torrents', (await import('./api/torrents.js')).default],
                ['/api/donghua', (await import('./api/donghua.js')).default],
                ['/api/sources', (await import('./api/sources.js')).default],
            ]);
            server.middlewares.use(async (req, res, next) => {
                const handler = routes.get(req.url.split('?')[0]);
                if (!handler) return next();
                try {
                    let raw = '';
                    for await (const chunk of req) {
                        raw += chunk;
                        if (raw.length > 65536) throw new Error('Oversized request');
                    }
                    req.body = raw ? JSON.parse(raw) : {};
                    res.status = code => { res.statusCode = code; return res; };
                    res.json = data => {
                        res.setHeader('Content-Type', 'application/json');
                        res.end(JSON.stringify(data));
                    };
                    await handler(req, res);
                } catch {
                    res.statusCode = 400;
                    res.end('Invalid catalog request');
                }
            });
        },
    }],
});
