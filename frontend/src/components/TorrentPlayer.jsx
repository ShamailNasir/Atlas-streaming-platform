import VideoTools from './VideoTools';
import React, { useState, useEffect, useRef } from 'react';
import { browserClient, desktopUrl, selectFile } from '../services/swarm';

const button = 'rounded-lg bg-white/10 hover:bg-white/20 px-4 py-2 text-sm font-semibold';

export default function TorrentPlayer({ item, close }) {
    const [mode, setMode] = useState('');
    const [error, setError] = useState('');
    const [stats, setStats] = useState('');
    const video = useRef(null);
    const panel = useRef(null);
    const desktop = desktopUrl(item);
    useEffect(() => { panel.current.scrollIntoView({ behavior: 'auto', block: 'center' }); }, []);
    useEffect(() => {
        if (!mode) return;
        const player = video.current;
        let client, interval, ended = false;
        function fail(message) {
            if (ended) return;
            setError(message);
            setMode('');
        }
        const timer = setTimeout(() => fail(mode === 'browser'
            ? 'No playable WebRTC stream after 45 seconds. Try Stremio Service or a different release.'
            : 'No response from Stremio Service. Check that it is running and local access is permitted.'), 45000);
        player.onplaying = () => clearTimeout(timer);
        player.onerror = () => fail(mode === 'desktop'
            ? 'Check Stremio Service and local network access, or try an H.264 MP4 release.'
            : 'The browser could not play this file. Try an H.264 MP4 or another release.');
        if (mode === 'desktop') {
            player.src = desktop;
        } else {
            browserClient().then(instance => {
                if (ended) return instance.destroy();
                client = instance;
                client.on('error', () => fail('Torrent connection failed. Try another release.'));
                const torrent = client.add(item.magnet, {
                    announce: ['wss://tracker.openwebtorrent.com', 'wss://tracker.webtorrent.dev'],
                    deselect: true, destroyStoreOnDestroy: true,
                }, ready => {
                    if (ended) return;
                    const file = selectFile(ready.files, item);
                    if (!file) return fail('Could not identify the requested video in this release.');
                    file.streamTo(player);
                });
                interval = setInterval(() => {
                    if (!ended) setStats(torrent.numPeers + ' WebRTC peers · ' +
                        (torrent.downloadSpeed / 1048576).toFixed(2) + ' MiB/s');
                }, 1000);
            }).catch(() => fail('Browser streaming failed to initialize. Try Stremio Service.'));
        }
        return () => {
            ended = true;
            clearInterval(interval);
            clearTimeout(timer);
            player.onerror = player.onplaying = null;
            player.pause();
            player.removeAttribute('src');
            player.load();
            if (client && !client.destroyed) client.destroy();
        };
    }, [item, mode]);

    return <div ref={panel} className="mb-5 rounded-xl border border-white/15 bg-white/5 p-4">
        <div className="flex items-center gap-3">
            <strong className="flex-1 min-w-0 break-all text-sm">{item.filename || item.title}</strong>
            <button type="button" className={button} onClick={close}>Close</button>
        </div>
        {mode ? <>
            <video aria-label={item.title} className="my-3 w-full aspect-video max-h-[65vh] bg-black" ref={video} controls playsInline autoPlay />
            <VideoTools video={video} />
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm">{mode === 'browser' ? stats || 'Looking for peers…' : 'Stremio Service'}</span>
                <button className={button} onClick={() => setMode('')}>Stop player</button>
            </div>
        </> : <>
            {error && <p role="alert" className="my-3 text-sm text-amber-200">{error}</p>}
            <p className="my-3 text-sm text-white/80">Starting a torrent shares your IP with peers, may upload pieces and uses temporary storage. Only stream files you have permission to access.</p>
            <div className="flex flex-wrap gap-3">
                {desktop && <button className={button} onClick={() => { setError(''); setMode('desktop'); }}>Play with Stremio Service</button>}
                <button className={button} onClick={() => { setError(''); setStats(''); setMode('browser'); }}>Play in browser</button>
            </div>
            <p className="mt-3 text-xs text-white/70">For standard peers, run <a className="underline" href="https://www.stremio.com/download-service" target="_blank" rel="noreferrer">Stremio Service</a> on this computer. Browser mode needs WebRTC peers. The listed seed count includes peers your browser may not reach. H.264 MP4 has the widest compatibility.</p>
        </>}
    </div>;
}
