import { trackers } from '../services/browserSeeds';
import VideoTools from './VideoTools';
import React, { useState, useEffect, useRef } from 'react';
import { browserClient, relayUrl, selectFile } from '../services/swarm';

const button = 'rounded-lg bg-white/10 hover:bg-white/20 px-4 py-2 text-sm font-semibold';

export default function TorrentPlayer({ item, close, onStream, browserCount, onFailure, alternate, choose }) {
    const [mode, setMode] = useState('');
    const [error, setError] = useState('');
    const [stats, setStats] = useState('');
    const [notice, setNotice] = useState('');
    const relay = relayUrl(item);
    const video = useRef(null);
    const panel = useRef(null);
    useEffect(() => { panel.current.scrollIntoView({ behavior: 'auto', block: 'center' }); }, []);
    useEffect(() => {
        if (!mode) return;
        const player = video.current;
        if (mode === 'relay' && relay) {
            setStats('Connecting to standard torrent peers…');
            const failRelay = () => {
                setError('The server could not stream this release. Try browser peers or another file.');
                setMode('');
            };
            const timeout = setTimeout(failRelay, 65000);
            player.onerror = failRelay;
            player.oncanplay = () => {
                clearTimeout(timeout);
                setStats('Atlas · standard torrent peers');
            };
            player.src = relay;
            return () => {
                clearTimeout(timeout);
                player.onerror = player.oncanplay = null;
                player.pause();
                player.removeAttribute('src');
                player.load();
            };
        }
        let client, interval, ended = false, playing = false;
        function fail(message) {
            if (ended) return;
            ended = true;
            setError(message);
            setMode('');
        }
        const timer = setTimeout(() => fail('Playback did not start. Try another release with browser seeds.'), 60000);
        player.oncanplay = () => {
            if (!player.paused) return;
            clearTimeout(timer);
            setNotice('Ready. Press play to start video.');
        };
        player.onplaying = () => {
            playing = true;
            clearTimeout(timer);
            setNotice('');
        };
        player.onerror = () => fail('The browser could not decode this file. Try H.264 MP4 or WebM.');
        setStats('Looking for WebRTC peers…');
        browserClient().then(instance => {
            if (ended) return instance.destroy();
            client = instance;
            client.on('error', () => fail('Torrent connection failed. Try another release.'));
            const torrent = client.add(item.magnet, {
                announce: trackers,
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
                    if (emptySeconds >= 30) return fail('No WebRTC peers connected. Check browser seeds and choose another release.');
                } else emptySeconds = 0;
                setStats(torrent.numPeers + ' WebRTC peers · ' +
                    (torrent.downloadSpeed / 1048576).toFixed(2) + ' MiB/s');
            }, 1000);
        }).catch(() => fail('Browser streaming failed to initialize. Use a browser with WebRTC and site storage enabled.'));
        return () => {
            ended = true;
            clearInterval(interval);
            clearTimeout(timer);
            player.onerror = player.onplaying = player.oncanplay = null;
            player.pause();
            player.removeAttribute('src');
            player.load();
            if (client && !client.destroyed) client.destroy();
        };
    }, [item, mode, relay]);

    useEffect(() => {
        if (error) onFailure(item.hash);
    }, [error, item.hash, onFailure]);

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
            <video key={mode} crossOrigin={mode === 'relay' ? 'anonymous' : undefined} aria-label={item.title} className="my-3 w-full aspect-video max-h-[65vh] bg-black" ref={video} controls playsInline autoPlay />
            <VideoTools key={'tools-' + mode} video={video} />
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm">{stats}</span>
                <button className={button} onClick={() => setMode('')}>Stop player</button>
            </div>
        </> : <>
            {error && <p role="alert" className="my-3 text-sm text-amber-200">{error}</p>}
            {!relay && <p className="my-3 text-sm text-white/80">
                {browserCount === undefined ? 'The listed seeder count includes desktop clients. Check browser seeds above before playing.' :
                    browserCount === 0 ? 'No browser seeds reported. Desktop-only peers cannot connect here.' :
                        browserCount + (browserCount === 1 ? ' browser seed' : ' browser seeds') + ' reported. A connection is still required.'}
            </p>}
            <p className="my-3 text-sm text-white/80">Direct WebRTC playback shares your IP with peers, may upload pieces and uses temporary storage. Only stream files you have permission to access.</p>
            <button className="rounded-lg bg-sky-300 px-4 py-2 text-sm font-semibold text-black hover:bg-sky-200" onClick={() => start(relay ? 'relay' : 'browser')}>Play in browser</button>
            {relay && <button className={button + ' ml-2'} onClick={() => start('browser')}>Use WebRTC instead</button>}
        </>}
        {(!mode || mode === 'browser') &&
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-white/75">
                {alternate && <button type="button" className={button} onClick={choose}>
                    Select {alternate.quality} torrent with reported browser seeds
                </button>}
                <button type="button" className={button} onClick={onStream}>Try streaming instead</button>
                <span>Switch to a non-torrent source for the same selection.</span>
            </div>}
    </div>;
}
