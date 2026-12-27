export default async function sources(req, res) {
    if (req.method !== 'GET') return res.status(405).json({});
    try {
        const response = await fetch('https://embed.vidsrc.pk/api/providers', {
            signal: AbortSignal.timeout(3500), redirect: 'error',
        });
        if (!response.ok) throw new Error();
        const { providers } = await response.json();
        const offline = providers.filter(p => p.healthy === false && /^[a-z]{2,20}$/.test(p.id)).map(p => p.id);
        res.setHeader('Cache-Control', 'public, s-maxage=180, stale-while-revalidate=300');
        return res.status(200).json({ offline });
    } catch {
        return res.status(503).json({ offline: [] });
    }
}
