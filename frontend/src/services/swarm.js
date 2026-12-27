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
