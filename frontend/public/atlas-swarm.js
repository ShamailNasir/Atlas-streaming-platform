// Only handle media ranges from the tab that owns playback. Never serve documents.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
    const request = event.request;
    const url = new URL(request.url);
    if (url.origin === self.location.origin && /^\/atlas-video\/[a-f0-9-]{36}$/.test(url.pathname)) {
        event.respondWith(request.destination === 'video' && request.method === 'GET'
            ? media(event, 'atlas-video') : new Response(null, { status: 403 }));
        return;
    }
    if (url.origin !== self.location.origin || !url.pathname.startsWith('/webtorrent/')) return;
    if (url.pathname === '/webtorrent/cancel/' || url.pathname === '/webtorrent/keepalive/') {
        event.respondWith(new Response());
        return;
    }
    if (request.destination !== 'video' || request.method !== 'GET' ||
        !/^\/webtorrent\/[a-f0-9]{40}\/.+/.test(url.pathname)) {
        event.respondWith(new Response(null, { status: 403 }));
        return;
    }
    event.respondWith(media(event));
});

async function media({ clientId, request }, type = 'webtorrent') {
    const owner = await self.clients.get(clientId);
    if (!owner) return new Response(null, { status: 410 });
    const { port1: port, port2 } = new MessageChannel();
    let timer;
    function release() {
        clearTimeout(timer);
        port.postMessage(false);
        port.close();
    }
    const data = await new Promise(resolve => {
        timer = setTimeout(() => resolve(null), 15000);
        port.onmessage = e => resolve(e.data);
        owner.postMessage({ type, url: request.url, method: 'GET',
            headers: Object.fromEntries(request.headers), destination: 'video' }, [port2]);
    });
    clearTimeout(timer);
    if (data?.body !== 'STREAM') {
        release();
        return new Response(null, { status: 404 });
    }
    const body = new ReadableStream({
        pull(controller) {
            return new Promise(resolve => {
                timer = setTimeout(() => { release(); controller.error(new Error('Peer timeout')); resolve(); }, 60000);
                port.onmessage = e => {
                    clearTimeout(timer);
                    if (e.data) controller.enqueue(e.data);
                    else { controller.close(); release(); }
                    resolve();
                };
                port.postMessage(true);
            });
        },
        cancel: release,
    });
    return new Response(body, { status: data.status, headers: { ...data.headers, 'Cache-Control': 'no-store' } });
}
