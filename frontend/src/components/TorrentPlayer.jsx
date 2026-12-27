import VideoTools from './VideoTools';
import React, { useState, useEffect, useRef } from 'react';
import { browserClient, desktopUrl, selectFile } from '../services/swarm';

const button = 'rounded-lg bg-white/10 hover:bg-white/20 px-4 py-2 text-sm font-semibold';

export default function TorrentPlayer({ item, close }) {
    const [mode, setMode] = useState('');
    const [error, setError] = useState('');
    const [stats, setStats] = useState('');
    const [notice, setNotice] = useState('');
    const video = useRef(null);
    const panel = useRef(null);
    const desktop = desktopUrl(item);
    useEffect(() => { panel.current.scrollIntoView({ behavior: 'auto', block: 'center' }); }, []);
    useEffect(() => {
        if (!mode) return;
        const player = video.current;
        const local = mode === 'auto' || mode === 'desktop';
        let client, interval, ended = false, playing = false;
        function fail(message) {
            if (ended) return;
            ended = true;
            if (mode === 'auto' && !playing) {
                setNotice(message + ' Trying WebRTC peers instead.');
                setMode('browser');
                return;
            }
            setError(message);
            setMode('');
        }
        const timer = setTimeout(() => fail(local
            ? 'Stremio did not start playback. Check local network permission and seed availability.'
            : 'No playable WebRTC stream. Try Stremio Service or a different release.'), 45000);
        player.oncanplay = () => {
            if (!player.paused) return;
            clearTimeout(timer);
            setNotice('Ready. Press play to start video.');
        };
        player.onplaying = () => {
            playing = true;
            clearTimeout(timer);
            setNotice('');
            if (local) setStats('Stremio Service · standard torrent peers');
        };
        player.onerror = () => fail(local
            ? 'Stremio could not play this file. Check local access and codec support.'
            : 'The browser could not play this file. Try an H.264 MP4 or another release.');
        if (local) {
            setStats('Connecting to Stremio Service on this device…');
            player.onloadedmetadata = () => setStats('Stremio Service · buffering video…');
            player.src = desktop;
        } else {
            setStats('Looking for WebRTC peers…');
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
                    try {
                        file.streamTo(player);
                    } catch {
                        fail('Could not open the video stream. Try another release.');
                    }
                });
                let emptySeconds = 0;
                interval = setInterval(() => {
                    if (ended) return;
                    if (!playing && !player.readyState && !torrent.numPeers && !torrent.downloaded) {
                        emptySeconds++;
                        if (emptySeconds >= 18) return fail('No WebRTC peers connected. Standard seeders need Stremio Service. You can retry or choose another release.');
                    } else emptySeconds = 0;
                    setStats(torrent.numPeers + ' WebRTC peers · ' +
                        (torrent.downloadSpeed / 1048576).toFixed(2) + ' MiB/s');
                }, 1000);
            }).catch(() => fail('Browser streaming failed to initialize. Try Stremio Service.'));
        }
        return () => {
            ended = true;
            clearInterval(interval);
            clearTimeout(timer);
            player.onerror = player.onplaying = player.oncanplay = player.onloadedmetadata = null;
            player.pause();
            player.removeAttribute('src');
            player.load();
            if (client && !client.destroyed) client.destroy();
        };
    }, [item, mode]);

    function start(next) {
        setError('');
        setNotice('');
        setStats('');
        setMode(next);
    }

    return <div ref={panel} className="mb-5 rounded-xl border border-white/15 bg-white/5 p-4">
        <div className="flex items-center gap-3">
            <strong className="flex-1 min-w-0 break-all text-sm">{item.filename || item.title}</strong>
            <button type="button" className={button} onClick={close}>Close</button>
        </div>
        {mode ? <>
            {notice && <p role="status" className="mt-3 text-sm text-amber-200">{notice}</p>}
            <video key={mode} aria-label={item.title} className="my-3 w-full aspect-video max-h-[65vh] bg-black" ref={video} controls playsInline autoPlay />
            <VideoTools key={'tools-' + mode} video={video} />
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm">{stats}</span>
                {desktop && mode === 'browser' && <button className={button} onClick={() => start('desktop')}>Try Stremio Service</button>}
                {mode !== 'browser' && <button className={button} onClick={() => start('browser')}>Try WebRTC</button>}
                <button className={button} onClick={() => setMode('')}>Stop player</button>
            </div>
        </> : <>
            {error && <p role="alert" className="my-3 text-sm text-amber-200">{error}</p>}
            <p className="my-3 text-sm text-white/80">Starting a torrent shares your IP with peers, may upload pieces and uses temporary storage. Only stream files you have permission to access.</p>
            <div className="flex flex-wrap gap-3">
                <button className="rounded-lg bg-sky-300 px-4 py-2 text-sm font-semibold text-black hover:bg-sky-200" onClick={() => start(desktop ? 'auto' : 'browser')}>Play in browser</button>
                {desktop && <button className={button} onClick={() => start('desktop')}>Stremio only</button>}
                {desktop && <button className={button} onClick={() => start('browser')}>WebRTC only</button>}
            </div>
            <p className="mt-3 text-xs text-white/70">{desktop ? 'Play in browser tries Stremio on this device first, then WebRTC if startup fails. Allow local network access when prompted. ' : 'This release has no exact file index. Only WebRTC can select it here. '}For standard peers, run <a className="underline" href="https://www.stremio.com/download-service" target="_blank" rel="noreferrer">Stremio Service</a> on this computer. Only WebRTC peers work without it. Some MKV audio tracks and video codecs require a desktop player.</p>
        </>}
    </div>;
}
