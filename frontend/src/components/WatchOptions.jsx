import { directSource } from '../services/direct';
import React, { useEffect, useState } from 'react';
import StreamPlayer from './StreamPlayer';
import TorrentCatalog from './TorrentCatalog';
import { donghua, rankedSources } from '../services/playback';

function Streams({ movie, season, episode, order, offline }) {
    const key = ['atlas.sources', movie.media_type, movie.id, season, episode].join('.');
    const [probing, setProbing] = useState(true);
    const [direct, setDirect] = useState(null);
    useEffect(() => {
        const controller = new AbortController();
        let mounted = true;
        const timer = setTimeout(() => controller.abort(), 4000);
        directSource(movie, controller.signal, season, episode).then(source => {
            if (source && !controller.signal.aborted) setDirect(source);
        }).catch(() => {}).finally(() => {
            clearTimeout(timer);
            if (mounted) setProbing(false);
        });
        return () => {
            mounted = false;
            clearTimeout(timer);
            controller.abort();
        };
    }, [movie.id, movie.media_type, season, episode]);
    const [extras, setExtras] = useState([]);
    const [checking, setChecking] = useState(false);
    useEffect(() => {
        if (!donghua(movie)) return;
        const controller = new AbortController();
        setChecking(true);
        const query = new URLSearchParams({ id: movie.id, season, episode });
        fetch('/api/donghua?' + query, { signal: controller.signal })
            .then(res => res.json()).then(data => {
                if (!controller.signal.aborted && Array.isArray(data.sources)) {
                    const shared = data.sources.find(item => item.id === 'sub-MEGA');
                    if (shared && navigator.serviceWorker) {
                        setDirect(current => current || { id: 'direct', name: 'Atlas HD', url: shared.url, benchmark: 'MEGA · English', shared: true });
                    }
                    setExtras(data.sources);
                }
            }).catch(() => {}).finally(() => { if (!controller.signal.aborted) setChecking(false); });
        return () => controller.abort();
    }, [movie, season, episode]);
    const [ratings, setRatings] = useState(() => {
        try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
    });
    function feedback(id, rating, quality) {
        const next = { ...ratings };
        if (rating === 'clear') delete next[id];
        else next[id] = { rating, quality: quality === undefined ? ratings[id]?.quality : quality };
        setRatings(next);
        try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* Session only */ }
    }
    return <StreamPlayer movie={movie} season={season} episode={episode}
        sources={rankedSources(movie, season, episode, ratings, offline, order, direct ? [direct, ...extras] : extras)} loading={checking || probing} probing={probing || checking}
        onFeedback={feedback} onPlayback={(id, result) => {
            if (!ratings[id]?.rating) feedback(id, 'works', result.quality);
        }} />;
}

export default function WatchOptions({ movie, season, episode, seasonData, hideSpoilers }) {
    const [torrents, setTorrents] = useState(false);
    const [offline, setOffline] = useState([]);
    const [order, setOrder] = useState(donghua(movie) ? 'recommended' : 'quality');
    useEffect(() => {
        const controller = new AbortController();
        fetch('/api/sources', { signal: controller.signal }).then(r => r.json()).then(data => {
            if (Array.isArray(data.offline)) setOffline(data.offline);
        }).catch(() => {});
        return () => controller.abort();
    }, []);
    const name = !hideSpoilers && seasonData?.episodes?.find(e => e.episode_number === episode)?.name;
    return <div className="mb-10">
        <div className="flex flex-wrap gap-3 items-center mb-4">
            {['Streaming', 'Torrents'].map((label, i) => (
                <button key={label} type="button" aria-pressed={torrents === Boolean(i)}
                    onClick={() => setTorrents(Boolean(i))}
                    className="rounded-full px-5 py-3 font-semibold text-sm bg-white/10 hover:bg-white/20 aria-pressed:bg-white aria-pressed:text-black">
                    {label}
                </button>
            ))}
            {!torrents && <select aria-label="Rank streaming sources" value={order} onChange={e => setOrder(e.target.value)}
                className="sm:ml-auto rounded-lg bg-zinc-900 text-white border border-white/20 px-3 py-2 text-sm">
                <option value="recommended">Recommended</option>
                <option value="quality">Best quality</option>
                <option value="speed">Fastest start</option>
            </select>}
        </div>
        {name && <p className="mb-3 text-sm text-white/70">S{season} E{episode} · {name}</p>}
        {torrents ? <TorrentCatalog movie={movie} season={season} episode={episode} /> :
            <Streams key={[movie.media_type, movie.id, season, episode].join('.')} {...{ movie, season, episode, order, offline }} />}
    </div>;
}
