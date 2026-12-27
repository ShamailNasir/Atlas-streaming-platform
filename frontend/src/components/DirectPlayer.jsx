import { openSharedVideo } from '../services/sharedVideo';
import React, { useEffect, useRef, useState } from 'react';
import { withinStream } from '../services/direct';

export default function DirectPlayer({ url, title, onPlayback }) {
    const ref = useRef(null);
    const reported = useRef(false);
    const [size, setSize] = useState('');
    const [status, setStatus] = useState('Opening Atlas HD…');
    useEffect(() => {
        let disposed = false;
        let engine;
        const abort = new AbortController();
        const video = ref.current;
        const fail = () => {
            if (!disposed) setStatus('Direct video unavailable. Reload or choose another source below.');
        };
        const timer = setTimeout(() => {
            if (!video.readyState) setStatus('Still waiting for video. Try another source below.');
        }, 12000);
        async function start() {
            if (url.startsWith('https://mega.nz/')) {
                return openSharedVideo(url, video, abort.signal, fail);
            }
            if (video.canPlayType('application/vnd.apple.mpegurl')) {
                video.src = url;
                return;
            }
            const { default: Hls } = await import('hls.js');
            if (disposed) return;
            if (!Hls.isSupported()) return fail();
            engine = new Hls({
                maxBufferLength: 25,
                xhrSetup(xhr, request) {
                    if (!withinStream(url, request)) throw new Error('Unexpected media location');
                    xhr.withCredentials = false;
                },
            });
            engine.on(Hls.Events.ERROR, (_, error) => {
                if (error.fatal) fail();
            });
            engine.loadSource(url);
            engine.attachMedia(video);
        }
        video.addEventListener('error', fail);
        start().catch(fail);
        return () => {
            disposed = true;
            abort.abort();
            clearTimeout(timer);
            video.removeEventListener('error', fail);
            engine?.destroy();
            video.removeAttribute('src');
            video.load();
        };
    }, [url]);

    return <>
        <video ref={ref} controls playsInline autoPlay aria-label={title}
            className="absolute inset-0 w-full h-full"
            onResize={e => {
                const v = e.currentTarget;
                if (v.videoWidth) setSize(v.videoWidth + ' × ' + v.videoHeight);
            }}
            onCanPlay={() => setStatus('')}
            onWaiting={() => setStatus('Buffering…')}
            onPlaying={() => setStatus('')}
            onTimeUpdate={e => {
                const v = e.currentTarget;
                if (reported.current || v.paused || v.seeking || v.currentTime < 2 || !(v.duration > 60)) return;
                reported.current = true;
                const quality = v.videoWidth >= 3840 || v.videoHeight >= 2160 ? '4K' :
                    v.videoWidth >= 1920 || v.videoHeight >= 1080 ? '1080p' : v.videoHeight >= 720 ? '720p' : 'SD';
                onPlayback?.('direct', { quality });
            }} />
        {status && <div role="status" className="pointer-events-none absolute inset-x-0 top-4 text-center">
            <span className="inline-block rounded-lg bg-black/85 px-4 py-2 text-sm">{status}</span>
        </div>}
        {size && !status && <span className="pointer-events-none absolute top-3 right-3 rounded bg-black/75 px-2 py-1 text-xs opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">{size}</span>}
    </>;
}
