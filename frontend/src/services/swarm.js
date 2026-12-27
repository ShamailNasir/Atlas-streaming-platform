// Only server-approved files may use the optional hosted transport.
export function relayUrl({ hash, fileIdx }, env = import.meta.env) {
    const base = env?.VITE_ATLAS_RELAY;
    if (!/^https:\/\/[a-z0-9.-]+$/i.test(base) || !/^[a-f0-9]{40}$/.test(hash) ||
        !Number.isInteger(fileIdx) || fileIdx < 0 || fileIdx > 65535) return null;
    const key = hash + '/' + fileIdx;
    return env.VITE_ATLAS_FILES?.split(',').includes(key) ? base + '/video/' + key : null;
}

export function selectFile(files, item) {
    const media = files.filter(file => /\.(mp4|m4v|webm|mkv|mov)$/i.test(file.name));
    if (item.filename) {
        const match = media.find(file => file.name === item.filename);
        if (match) return match;
    }
    const indexed = files[item.fileIdx];
    if (indexed && media.includes(indexed)) return indexed;
    return media.length === 1 ? media[0] : null;
}

export async function browserClient() {
    if (!navigator.serviceWorker || !window.RTCPeerConnection || !navigator.storage?.getDirectory) {
        throw new Error('Use a browser with WebRTC and temporary file storage.');
    }
    const [module] = await Promise.all([
        import('webtorrent/dist/webtorrent.min.js'),
        navigator.serviceWorker.register('/atlas-swarm.js'),
    ]);
    const controller = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
        await new Promise((resolve, reject) => {
            const ready = () => { clearTimeout(timer); resolve(); };
            const timer = setTimeout(() => {
                navigator.serviceWorker.removeEventListener('controllerchange', ready);
                reject(new Error('Worker unavailable'));
            }, 5000);
            navigator.serviceWorker.addEventListener('controllerchange', ready, { once: true });
        });
    }
    const client = new module.default({ webSeeds: false, dht: false, lsd: false, natUpnp: false, natPmp: false, maxConns: 24 });
    client.createServer({ controller });
    return client;
}
