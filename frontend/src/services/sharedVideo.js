export function mediaRange(header, size) {
    const parts = /^bytes=(\d+)-(\d*)$/.exec(header || 'bytes=0-');
    if (!parts || !Number.isSafeInteger(size) || size < 1) return null;
    const start = Number(parts[1]);
    const end = Math.min(parts[2] ? Number(parts[2]) : size - 1, size - 1);
    if (start > end || !Number.isSafeInteger(start)) return null;
    return { start, end };
}

// Only the owner tab sees the share link. The service worker receives an opaque
// playback ID and pulls bounded chunks as the browser's media buffer drains.
export async function openSharedVideo(url, video, signal, fail) {
    if (!navigator.serviceWorker || !/^https:\/\/mega\.nz\/embed\/[\w-]{8}#[\w-]{43}$/.test(url)) throw Error();
    const [{ File }] = await Promise.all([import('megajs'), navigator.serviceWorker.register('/atlas-swarm.js')]);
    const file = File.fromURL(url.replace('/embed/', '/file/'));
    await file.loadAttributes();
    if (!/\.mp4$/i.test(file.name) || !Number.isSafeInteger(file.size) || file.size <= 0) throw Error();
    await navigator.serviceWorker.ready;
    if (signal.aborted) return;
    if (!navigator.serviceWorker.controller) throw Error();
    const src = location.origin + '/atlas-video/' + crypto.randomUUID();
    navigator.serviceWorker.addEventListener('message', event => {
        if (event.source !== navigator.serviceWorker.controller || event.data?.type !== 'atlas-video' ||
            event.data.url !== src || !event.ports[0]) return;
        const port = event.ports[0];
        const range = mediaRange(event.data.headers.range, file.size);
        if (!range) { port.postMessage(null); port.close(); return; }
        const { start, end } = range;
        let pos = start;
        let stopped = false;
        let stream;
        function close() {
            stopped = true;
            stream?.destroy();
            port.close();
            signal.removeEventListener('abort', close);
        }
        signal.addEventListener('abort', close);
        port.onmessage = async ({ data }) => {
            if (!data || pos > end) { port.postMessage(null); close(); return; }
            const last = Math.min(pos + (pos === 0 ? 512 : 2048) * 1024 - 1, end);
            try {
                const bytes = await new Promise((resolve, reject) => {
                    stream = file.download({ start: pos, end: Math.max(1, last), maxConnections: 1, forceHttps: true },
                        (err, buffer) => err ? reject(err) : resolve(buffer));
                });
                if (stopped) return;
                const chunk = new Uint8Array(bytes.subarray(0, last - pos + 1));
                if (chunk.length !== last - pos + 1) throw Error();
                pos = last + 1;
                port.postMessage(chunk, [chunk.buffer]);
            } catch {
                if (!stopped) { port.postMessage(null); close(); fail(); }
            }
        };
        port.postMessage({ body: 'STREAM', status: event.data.headers.range ? 206 : 200,
            headers: { 'Content-Type': 'video/mp4', 'X-Content-Type-Options': 'nosniff',
                'Accept-Ranges': 'bytes', 'Content-Length': String(end - start + 1),
                'Content-Range': 'bytes ' + start + '-' + end + '/' + file.size } });
    }, { signal });
    video.src = src;
}
