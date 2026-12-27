import { relayUrl } from '../services/swarm';
import { browserSeeds } from '../services/browserSeeds';
import TorrentPlayer from './TorrentPlayer';
import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Loader2, Magnet, RotateCw, Users } from 'lucide-react';

const button = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300';
const secondary = button + ' border border-white/15 bg-white/5 hover:bg-white/10';
const initialFilters = { search: '', quality: '', language: '', seeds: '', size: '' };
const gib = 1024 ** 3;

function text(value) {
    return typeof value === 'string' ? value.trim() : '';
}

function number(value) {
    return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function normalize(item) {
    const magnet = text(item?.magnet);
    const hash = text(item?.hash).toLowerCase();
    if (!/^magnet:\?/i.test(magnet) || !/^[a-f0-9]{40}$/.test(hash)) return null;
    const uri = new URL(magnet);
    const targets = [...uri.searchParams].filter(([key]) => key.toLowerCase() === 'xt');
    if (targets.length !== 1 || targets[0][1].toLowerCase() !== 'urn:btih:' + hash) return null;
    // Never forward untrusted tracker, peer or web seed parameters to the client.
    const displayName = text(uri.searchParams.get('dn'));
    const safeMagnet = 'magnet:?xt=urn:btih:' + hash + (displayName ? '&dn=' + encodeURIComponent(displayName) : '');
    const quality = text(item.quality) || 'Unknown';
    const resolution = /4k|2160/i.test(quality) ? 2160 : Number(quality.match(/\d{3,4}/)?.[0] || 0);
    const language = text(item.language) || 'Unknown';
    return {
        hash, quality, resolution, fileIdx: number(item.fileIdx), magnet: safeMagnet,
        title: text(item.title) || text(item.filename) || hash,
        filename: text(item.filename),
        language, languages: language.split('/').map(text).filter(Boolean),
        source: text(item.source),
        codec: text(item.codec),
        seeds: number(item.seeds),
        size: number(item.sizeBytes) || null,
    };
}

function formatSize(bytes) {
    if (bytes === null) return 'Size unknown';
    return bytes >= gib ? (bytes / gib).toFixed(2) + ' GiB' : Math.ceil(bytes / 1024 ** 2) + ' MiB';
}

function MagnetActions({ item, play }) {
    const [status, setStatus] = useState('');
    useEffect(() => {
        if (status !== 'copied') return;
        const timeout = setTimeout(() => setStatus(''), 2500);
        return () => clearTimeout(timeout);
    }, [status]);

    async function copy() {
        try {
            await navigator.clipboard.writeText(item.magnet);
            setStatus('copied');
        } catch {
            setStatus('manual');
        }
    }

    return <div className="flex flex-wrap gap-2 sm:justify-end sm:max-w-[17rem]">
        <button type="button" className={button + ' bg-sky-300 text-black hover:bg-sky-200'} onClick={play}>Stream</button>
        <button type="button" className={secondary} onClick={copy} aria-live="polite">
            {status === 'copied' ? <><Check size={15} /> Copied</> : <><Copy size={15} /> Copy</>}
        </button>
        <a className={button + ' bg-white text-black hover:bg-slate-200'} href={item.magnet} rel="noreferrer noopener">
            Open magnet <ExternalLink size={14} />
        </a>
        {status === 'manual' && <label className="w-full text-xs text-white/80">
            Copy the link manually
            <input className="mt-1 w-full rounded bg-black/70 p-2 font-mono" value={item.magnet} readOnly
                onFocus={event => event.target.select()} />
        </label>}
    </div>;
}

function Filter({ label, value, onChange, children }) {
    return <label className="min-w-0 text-xs text-white/70">
        {label}
        <select className="mt-1 block min-h-10 w-full rounded-lg border border-white/15 bg-[#11141c] px-2 text-sm text-white focus-visible:outline-sky-300"
            value={value} onChange={event => onChange(event.target.value)}>
            {children}
        </select>
    </label>;
}

function Results({ items, onStream }) {
    const [current, setCurrent] = useState(null);
    const [failed, setFailed] = useState([]);
    const markFailed = React.useCallback(hash => {
        setFailed(prev => prev.includes(hash) ? prev : [...prev, hash]);
    }, []);
    const [counts, setCounts] = useState({});
    const [checking, setChecking] = useState(false);
    const [summary, setSummary] = useState('');
    const check = React.useRef(null);
    useEffect(() => () => check.current?.abort(), [items]);
    async function inspect() {
        check.current?.abort();
        const controller = new AbortController();
        check.current = controller;
        setChecking(true);
        setSummary('');
        const batch = visible.slice(0, 50);
        const result = await browserSeeds(batch, controller.signal);
        if (controller.signal.aborted) return;
        setChecking(false);
        setCounts(result);
        const found = batch.filter(item => result[item.hash] > 0);
        setSummary(found.length ? found.length + ' releases with reported browser seeds listed first. Connectivity can vary.' :
            Object.keys(result).length ? 'No browser seeds reported for these results. Try again later.' :
                'No tracker response. Browser availability is unknown.');
    }
    const [filters, setFilters] = useState(initialFilters);
    const [limit, setLimit] = useState(25);
    const [sort, setSort] = useState('hd');
    useEffect(() => setLimit(25), [filters, sort]);
    const change = field => value => setFilters(previous => ({ ...previous, [field]: value }));
    const qualities = [...new Set([...items].sort((a, b) => b.resolution - a.resolution).map(item => item.quality))];
    const languages = [...new Set(items.flatMap(item => item.languages))].sort();
    const words = filters.search.toLowerCase().trim().split(/\s+/);
    const visible = items.filter(item =>
        words.every(word => [item.title, item.filename, item.codec, item.source].join(' ').toLowerCase().includes(word)) &&
        (!filters.quality || filters.quality === item.quality) &&
        (!filters.language || item.languages.includes(filters.language)) &&
        (!filters.seeds || (item.seeds !== null && item.seeds >= Number(filters.seeds))) &&
        (!filters.size || (item.size !== null && item.size <= Number(filters.size) * gib)));
    // Prefer seeded HD releases. Within each tier, more peers improve startup odds.
    const tier = item => (item.seeds > 0 ? 4 : 0) + (item.resolution >= 1080 ? 2 : 0) +
        (item.fileIdx !== null || item.movie ? 1 : 0);
    visible.sort((a, b) => {
        const serverOrder = Number(Boolean(relayUrl(b))) - Number(Boolean(relayUrl(a)));
        if (serverOrder) return serverOrder;
        const browserOrder = Number(counts[b.hash] > 0) - Number(counts[a.hash] > 0);
        if (browserOrder) return browserOrder;
        if (sort === 'hd' && tier(a) !== tier(b)) return tier(b) - tier(a);
        const seedOrder = (b.seeds ?? -1) - (a.seeds ?? -1);
        const qualityOrder = b.resolution - a.resolution;
        if (sort === 'quality') return qualityOrder || seedOrder;
        if (sort === 'language') return a.language.localeCompare(b.language) || seedOrder;
        if (sort === 'small') return (a.size ?? Infinity) - (b.size ?? Infinity) || seedOrder;
        if (sort === 'large') return (b.size ?? 0) - (a.size ?? 0) || seedOrder;
        return seedOrder || qualityOrder;
    });

    const alternate = current && visible.find(item =>
        item.hash !== current.hash && counts[item.hash] > 0 && !failed.includes(item.hash));

    return <>
        <div className="mb-4 flex flex-wrap items-center gap-3 text-xs text-white/75">
            <button className={secondary} type="button" disabled={checking || !visible.length} onClick={inspect}>
                {checking ? 'Checking trackers…' : 'Check browser seeds'}
            </button>
            <span role="status">{summary || 'Checks up to 50 release IDs with public trackers without joining the torrents.'}</span>
        </div>
        {current && <TorrentPlayer key={current.hash} item={current} close={() => setCurrent(null)}
            onStream={onStream} browserCount={counts[current.hash]}
            onFailure={markFailed}
            alternate={alternate} choose={() => setCurrent(alternate)} />}
        <div className="mb-3 flex flex-wrap gap-2">
            {['1080p', '4K'].map(q => <button key={q} type="button" className={secondary + ' aria-pressed:bg-sky-800'}
                aria-pressed={filters.quality === q} onClick={() => change('quality')(filters.quality === q ? '' : q)}>
                {q} ({items.filter(item => item.quality === q).length})
            </button>)}
        </div>
        <input type="search" placeholder="Search releases, codecs or indexers" aria-label="Search releases"
            className="mb-4 w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2 text-sm text-white"
            value={filters.search} onChange={e => change('search')(e.target.value)} />
        <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Filter label="Quality" value={filters.quality} onChange={change('quality')}>
                <option value="">All qualities</option>
                {qualities.map(q => <option key={q}>{q}</option>)}
            </Filter>
            <Filter label="Language" value={filters.language} onChange={change('language')}>
                <option value="">All languages</option>
                {languages.map(lang => <option key={lang}>{lang}</option>)}
            </Filter>
            <Filter label="Minimum seeders" value={filters.seeds} onChange={change('seeds')}>
                <option value="">Any</option>
                {[1, 5, 10, 25, 50, 100].map(n => <option value={n} key={n}>{n}+</option>)}
            </Filter>
            <Filter label="Maximum size" value={filters.size} onChange={change('size')}>
                <option value="">Any size</option>
                {[1, 2, 5, 10, 20, 50].map(n => <option value={n} key={n}>{n} GiB</option>)}
            </Filter>
            <Filter label="Sort by" value={sort} onChange={setSort}>
                <option value="hd">HD with seeders</option>
                <option value="seeds">Most seeders</option>
                <option value="quality">Highest resolution</option>
                <option value="language">Language</option>
                <option value="small">Smallest file</option>
                <option value="large">Largest file</option>
            </Filter>
        </div>
        <div className="my-3 flex min-h-10 flex-wrap items-center justify-between gap-2">
            <span role="status" className="text-sm text-white/75">{visible.length} of {items.length} results</span>
            {Object.values(filters).some(Boolean) &&
                <button type="button" className={secondary} onClick={() => setFilters(initialFilters)}>Clear filters</button>}
        </div>
        {!visible.length && <p className="py-6 text-center text-sm">No results match these filters.</p>}
        <ul key={JSON.stringify([sort, filters])} className="max-h-[65vh] space-y-2 overflow-y-auto p-1">
            {visible.slice(0, limit).map(item => (
                <li key={item.hash} className="flex flex-col gap-4 rounded-xl border border-white/10 bg-white/[.035] p-4 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                            <span className="rounded-md bg-sky-400/10 px-2 py-1 font-semibold text-sky-200">{item.quality}</span>
                            <span className={'inline-flex items-center gap-1 ' + (item.seeds > 0 ? 'text-emerald-300' : 'text-white/65')}>
                                <Users size={14} /> {item.seeds === null ? 'Seeders unknown' : item.seeds + ' total seeders'}
                            </span>
                            {relayUrl(item) && <span className="text-sky-300">Atlas server</span>}
                            {counts[item.hash] !== undefined && <span className={counts[item.hash] ? 'text-sky-300' : 'text-white/60'}>
                                {counts[item.hash]} browser {counts[item.hash] === 1 ? 'seed' : 'seeds'} reported
                            </span>}
                            <span>{formatSize(item.size)}</span>
                        </div>
                        <h3 className="break-words text-sm font-semibold" dir="auto">{item.title}</h3>
                        {item.filename && item.filename !== item.title && <p className="mt-1 break-all text-xs text-white/65" dir="auto">{item.filename}</p>}
                        <p className="mt-2 break-words text-xs text-white/70">{[item.language, item.codec, item.source].filter(Boolean).join(' · ')}</p>
                    </div>
                    <MagnetActions item={item} play={() => setCurrent(item)} />
                </li>
            ))}
            {limit < visible.length && <li className="text-center">
                <button className={secondary} type="button" onClick={() => setLimit(limit + 25)}>
                    Show more ({visible.length - limit} remaining)
                </button>
            </li>}
        </ul>
    </>;
}

function Catalog({ query, label, onStream }) {
    const [data, setData] = useState(null);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        const timer = setTimeout(() => controller.abort(), 20000);
        async function load() {
            try {
                const response = await fetch('/api/torrents?' + query, { signal: controller.signal });
                const payload = await response.json();
                if (!Array.isArray(payload?.items)) throw new Error('Missing torrent results');
                const items = payload.items.map(normalize).filter(Boolean)
                    .map(item => ({ ...item, movie: query.startsWith('type=movie&') }));
                if (active) setData({
                    items, providers: Array.isArray(payload.providers) ? payload.providers.filter(p => text(p?.name)) : [],
                    unavailable: !response.ok || payload.status === 'unavailable',
                    detail: text(payload.detail),
                });
            } catch {
                if (active) setData({ unavailable: true, providers: [], items: [] });
            } finally {
                clearTimeout(timer);
            }
        }
        load();
        return () => {
            active = false;
            clearTimeout(timer);
            controller.abort();
        };
    }, [query, attempt]);

    const unavailable = data?.unavailable || (data?.providers.length > 0 && data.providers.every(p => p.status === 'unavailable'));
    return <section aria-label="Torrent catalog" className="mx-auto mb-12 max-w-6xl rounded-2xl border border-white/10 bg-[#090b10] p-4 text-white sm:p-6">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="inline-flex min-w-0 items-center gap-3 text-base font-semibold">
                <Magnet size={19} className="shrink-0 text-sky-300" /><span className="break-words">{label}</span>
            </h2>
            {data && <button type="button" className={secondary}
                onClick={() => { setData(null); setAttempt(n => n + 1); }}>
                <RotateCw size={14} /> {data.items.length ? 'Refresh' : 'Try again'}
            </button>}
        </header>
        {!data ? (
            <p role="status" className="flex items-center justify-center gap-3 py-12 text-sm">
                <Loader2 size={18} className="animate-spin" /> Checking torrent sources…
            </p>
        ) : <>
            <div className="mb-4 flex flex-wrap gap-2 text-xs text-white/75">
                {data.providers.map((provider, i) => (
                    <span key={i} className="rounded-lg bg-white/5 px-2 py-1.5">
                        {text(provider.name)} · {provider.status === 'unavailable' ? 'Unavailable' : number(provider.count) ?? 0}
                    </span>
                ))}
            </div>
            {data.items.length ? <>
                <p className="mb-4 text-xs text-white/70">In-browser streaming uses WebRTC. A release can have many total seeders and no browser peers. Check browser seeds first, then choose Stream.</p>
                <Results onStream={onStream} items={data.items} />
            </> : (
                <p role="status" className="py-10 text-center text-sm text-white/75">
                    {data.detail || (unavailable ? 'Torrent sources are temporarily unavailable.' : 'No torrents found for this selection.')}
                </p>
            )}
        </>}
    </section>;
}

export default function TorrentCatalog({ movie, season, episode, onStream }) {
    const tv = movie.media_type === 'tv';
    const query = new URLSearchParams({ type: tv ? 'tv' : 'movie', id: movie.id });
    if (tv) {
        query.set('season', season);
        query.set('episode', episode);
    }
    const label = (movie.title || movie.name) + (tv ? ` · S${season} E${episode}` : '');
    return <Catalog onStream={onStream} key={query.toString()} query={query.toString()} label={label} />;
}
