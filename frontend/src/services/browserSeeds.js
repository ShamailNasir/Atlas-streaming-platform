export const trackers = ['wss://tracker.openwebtorrent.com', 'wss://tracker.webtorrent.dev'];

// Scrape counts only. No announce, peer connection or file transfer until Play.
function scrape(url, keys, signal) {
    return new Promise(resolve => {
        let socket;
        const stop = (result = {}) => {
            clearTimeout(timer);
            signal.removeEventListener('abort', cancel);
            socket?.close();
            resolve(result);
        };
        const cancel = () => stop();
        const timer = setTimeout(cancel, 6500);
        if (signal.aborted) return cancel();
        signal.addEventListener('abort', cancel, { once: true });
        try {
            socket = new WebSocket(url);
            socket.onopen = () => socket.send(JSON.stringify({ action: 'scrape', info_hash: keys }));
            socket.onclose = socket.onerror = cancel;
            socket.onmessage = event => {
                try {
                    if (typeof event.data !== 'string' || event.data.length > 200000) return cancel();
                    const data = JSON.parse(event.data);
                    stop(data.action === 'scrape' && data.files || {});
                } catch { cancel(); }
            };
        } catch { cancel(); }
    });
}

export async function browserSeeds(items, signal) {
    const hashes = [...new Set(items.map(item => item.hash).filter(h => /^[a-f0-9]{40}$/.test(h)))].slice(0, 50);
    const keys = hashes.map(hash => String.fromCharCode(...hash.match(/../g).map(pair => parseInt(pair, 16))));
    if (!keys.length) return {};
    const results = await Promise.all(trackers.map(url => scrape(url, keys, signal)));
    const counts = {};
    keys.forEach((key, i) => {
        const reports = results.map(r => r[key]?.complete).filter(n => Number.isSafeInteger(n) && n >= 0);
        if (reports.length) counts[hashes[i]] = Math.max(...reports);
    });
    return counts;
}
