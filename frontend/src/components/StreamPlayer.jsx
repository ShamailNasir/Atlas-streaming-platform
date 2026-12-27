import DirectPlayer from './DirectPlayer';
import React, { useEffect, useRef, useState } from 'react';
import {
    Check, Clapperboard, Loader2, Maximize2, Minimize2, Play, RotateCw,
    ShieldCheck, SkipForward, Square, ThumbsDown, ThumbsUp,
} from 'lucide-react';
import { playbackEvent, nextSource } from '../services/playback';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300';
const action = `${focus} inline-flex min-h-[40px] items-center justify-center gap-2 px-3 rounded-lg text-xs font-semibold text-white/80 hover:bg-white/10 hover:text-white disabled:opacity-40 disabled:pointer-events-none`;
const qualities = ['4K', '1080p', '720p', 'SD'];

function externalPlayer({ url }) {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'https:' && parsed.origin !== window.location.origin &&
            !parsed.username && !parsed.password;
    } catch {
        return false;
    }
}

function sourceInfo(source) {
    if (source.rating === 'failed') return 'Marked broken';
    if (source.rating === 'works') return 'Worked for you';
    if (source.status === 'failed') return 'Provider offline';
    return source.benchmark || 'Untested';
}

function GuardedPlayer({ strict, cancel, ...props }) {
    const [allowed, setAllowed] = useState(false);
    const p2p = props.id === 'sub-DTube';
    if (allowed || (!strict && !p2p)) return <EmbeddedPlayer {...props} />;
    return <div className="absolute inset-0 flex flex-col items-center justify-center overflow-auto bg-zinc-950 p-3 text-center">
        <ShieldCheck size={28} className="mb-2 hidden text-emerald-300 sm:block" />
        <h3 className="text-sm font-semibold sm:text-lg">{props.name} is paused for privacy</h3>
        <p className="my-2 max-w-md text-xs text-white/75 sm:text-sm">
            Popups are blocked. This external player may show ads or mature images inside the video area.
            {p2p && ' DTube may also share your IP address with video peers.'}
        </p>
        <div className="flex gap-2">
            <button type="button" className={action} onClick={cancel}>Cancel</button>
            <button type="button" className={action + ' bg-white/15'} onClick={() => setAllowed(true)}>Load once</button>
        </div>
    </div>;
}

function EmbeddedPlayer({ id, url, name, title, onPlayback, recover }) {
    const frame = useRef(null);
    const lastEvent = useRef(null);
    const [state, setState] = useState('opening');

    useEffect(() => {
        if (state !== 'opening' && state !== 'loaded') return;
        // A blocked cross-origin frame can still emit load. Never interrupt
        // playback just because a provider doesn't publish progress events.
        const check = window.setInterval(() => {
            const node = frame.current;
            if (!node) return;
            const style = getComputedStyle(node);
            if (!node.isConnected || !node.offsetWidth || !node.offsetHeight ||
                style.visibility === 'hidden' || style.opacity === '0') setState('error');
        }, 1000);
        // A publisher embed does not emit the VidSrc progress protocol.
        // Keep controls outside the picture instead of covering working video.
        const timer = window.setTimeout(() => setState(id === 'publisher' ? 'dismissed' : 'slow'), 10000);
        return () => { window.clearTimeout(timer); window.clearInterval(check); };
    }, [state, id]);

    useEffect(() => {
        const origin = new URL(url).origin;
        function receive(event) {
            if (!frame.current || event.source !== frame.current.contentWindow || event.origin !== origin) return;
            const result = playbackEvent(id, event.data);
            if (!result) return;
            if (lastEvent.current && (!result.quality || result.quality === lastEvent.current.quality)) return;
            lastEvent.current = result;
            setState('playing');
            onPlayback?.(id, result);
        }
        window.addEventListener('message', receive);
        return () => window.removeEventListener('message', receive);
    }, [id, url, onPlayback]);

    useEffect(() => {
        if (state !== 'slow') return;
        const timeout = window.setTimeout(() => setState('dismissed'), 8000);
        return () => window.clearTimeout(timeout);
    }, [state]);

    return <>
        <iframe
            ref={frame}
            title={`${title} on ${name}`}
            src={url}
            sandbox="allow-scripts allow-same-origin allow-presentation"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture; camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'; payment 'none'"
            allowFullScreen
            className="absolute inset-0 w-full h-full border-0"
            onLoad={() => setState(previous => previous === 'opening' ? 'loaded' : previous)}
            onError={() => setState('error')}
        />
        {state === 'opening' && <span role="status" className="pointer-events-none absolute top-4 left-4 rounded-lg bg-black/85 p-2 text-sm">Opening {name}…</span>}
        {['error', 'slow'].includes(state) && (
            <div className="absolute top-2 inset-x-2 mx-auto flex w-fit max-w-full flex-wrap items-center justify-center rounded-xl bg-black/90 px-3 text-sm">
                <span role="status">{state === 'error' ? 'Player unavailable.' : 'Blank player?'}</span>
                {['star', 'milkyway'].includes(id) && <span className="px-2 text-xs text-white/75">
                    Star and Milky Way use the same player.
                </span>}
                {recover}
                <button type="button" className={action} onClick={() => setState('dismissed')}>Dismiss</button>
            </div>
        )}
    </>;
}

function Session({ movie, season, episode, sources = [], loading, probing, onFeedback, onPlayback }) {
    // Choosing a source is already an explicit action. Confirmation is optional
    // for standard embeds. The iframe sandbox applies in both modes.
    const [strict, setStrict] = useState(() => {
        try { return localStorage.getItem('atlas.askBeforeEmbeds') === 'true'; } catch { return false; }
    });
    const [selection, setSelection] = useState(null);
    const [cinema, setCinema] = useState(false);
    const stage = useRef(null);
    const panel = useRef(null);
    const cinemaButton = useRef(null);
    const [hideLow, setHideLow] = useState(() => {
        try { return localStorage.getItem('atlas.hideLow') === 'true'; } catch { return false; }
    });
    const available = sources.filter(externalPlayer);
    const low = source => source.quality ? ['SD', '720p'].includes(source.quality) :
        source.height < 1080 && source.width < 1920 && source.benchmark !== 'Other source' && source.benchmark !== 'Untested';
    const list = available.filter(source => !hideLow || !low(source) || source.id === selection?.id);
    const nova = available.find(item => item.id === 'nova' && item.observed);
    const talesPremiere = movie.media_type === 'tv' && String(movie.id) === '76806' && Number(season) === 1 && Number(episode) === 1;
    const active = list.find(item => item.id === selection?.id);
    const preferred = list.filter(item => item.rating === 'works' ||
        (item.rating !== 'failed' && item.status !== 'failed'));
    const direct = list.find(item => item.id === 'direct');
    const independent = active && preferred.find(item => item.id !== active.id &&
        (item.id === 'direct' || new URL(item.url).origin !== new URL(active.url).origin));
    const recovery = independent || (active && preferred.find(item => item.id !== active.id && item.id === 'nova'));
    const first = probing ? null : (preferred.includes(direct) ? direct : preferred[0] || list[0]);
    const title = movie.title || movie.name;
    const label = movie.media_type === 'tv' ? `${title} · S${season} E${episode}` : title;

    // Keep a single iframe mounted across source ranking changes and cinema mode.
    useEffect(() => {
        if (!cinema) return;
        const original = document.body.style.overflow;
        const element = panel.current;
        // The details page and sidebar create separate stacking contexts. Put the
        // same element in the browser's top layer, so playback stays mounted.
        if (element.showPopover) {
            element.setAttribute('popover', 'manual');
            element.showPopover();
        }
        // Keep background links out of the keyboard order while in cinema mode.
        const background = [];
        for (let node = element; node?.parentElement && node !== document.body; node = node.parentElement) {
            for (const sibling of node.parentElement.children) {
                if (sibling !== node && !sibling.inert && sibling instanceof HTMLElement) {
                    sibling.inert = true;
                    background.push(sibling);
                }
            }
        }
        const escape = event => {
            if (event.key === 'Escape' && !document.fullscreenElement) setCinema(false);
        };
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', escape);
        cinemaButton.current?.focus({ preventScroll: true });
        return () => {
            for (const sibling of background) sibling.inert = false;
            element.removeAttribute('popover');
            cinemaButton.current?.focus({ preventScroll: true });
            document.body.style.overflow = original;
            document.removeEventListener('keydown', escape);
        };
    }, [cinema]);

    function choose(source, tried = [], alternate = false) {
        if (!source) return;
        setSelection(previous => ({ id: source.id, alternate, tried: [...tried, source.id], attempt: (previous?.attempt || 0) + 1 }));
        if (!cinema) stage.current?.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    }

    function next() {
        const result = nextSource(list, active, selection.tried);
        choose(result.source, result.tried);
    }

    function rate(value) {
        onFeedback?.(active.id, active.rating === value ? 'clear' : value);
    }

    return (
        <section aria-label={`Watch ${label}`} className="mb-12 scroll-mt-5 w-full min-w-0">
            <div ref={panel} className={cinema ? 'fixed inset-0 z-[100] m-0 h-full w-full max-h-none max-w-none overflow-y-auto border-0 bg-black px-3 py-4 text-white sm:px-8' : ''}>
                <div className={`mx-auto w-full ${cinema ? 'max-w-[1680px]' : 'max-w-6xl'}`}>
                    <header className="flex items-center justify-between gap-2 pb-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <Clapperboard size={19} className="shrink-0 text-white/70" />
                            <h2 className="truncate text-base font-semibold" title={label}>{label}</h2>
                        </div>
                        <button type="button" ref={cinemaButton} className={action + ' shrink-0'}
                            aria-pressed={cinema} onClick={() => setCinema(value => !value)}>
                            {cinema ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                            {cinema ? 'Exit cinema' : 'Cinema'}
                        </button>
                    </header>
                    <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/75">
                        <span className="inline-flex items-center gap-2 text-emerald-300"><ShieldCheck size={16} /> Popup protection on</span>
                        <label className="inline-flex cursor-pointer items-center gap-2">
                            <input type="checkbox" checked={strict} className="h-4 w-4 accent-emerald-300" onChange={e => {
                                const value = e.target.checked;
                                setStrict(value);
                                if (value && active?.id !== 'direct') setSelection(null);
                                try { localStorage.setItem('atlas.askBeforeEmbeds', String(value)); } catch { /* Session only */ }
                            }} />
                            Confirm each external player
                        </label>
                        {direct && <span className="sm:ml-auto">Atlas HD skips external player scripts</span>}
                    </div>
                    {talesPremiere && nova && <p className="mb-3 text-xs text-white/75">
                        Star and Milky Way returned no stream in testing. Nova Anime ran 5m 13s. The catalog lists 8m.
                        {!list.includes(nova) && <button type="button" className={action} onClick={() => choose(nova)}>Try Nova Anime at 720p</button>}
                    </p>}
                    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#090b10] shadow-2xl">
                        <div ref={stage} className="group relative aspect-video w-full overflow-hidden bg-black"
                            style={cinema ? { maxHeight: 'calc(100dvh - 10rem)' } : undefined}>
                            {active?.id === 'direct' ? (
                                <DirectPlayer key={selection.attempt} url={active.url} title={label} onPlayback={onPlayback} />
                            ) : active ? (
                                <GuardedPlayer key={selection.attempt} strict={strict} cancel={() => setSelection(null)} id={active.id}
                                    url={selection.alternate && active.alternate ? active.alternate : active.url}
                                    name={active.name} title={label} onPlayback={onPlayback}
                                    recover={recovery ? <button className={action} onClick={() => choose(recovery)}>Try {recovery.name}</button> :
                                        <button className={action} onClick={next}>Try next source</button>} />
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                                    {movie.backdrop_path && <img alt="" src={`https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`}
                                        className="absolute inset-0 h-full w-full object-cover opacity-45" />}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/20" />
                                    {first ? (
                                        <button type="button" onClick={() => choose(first)}
                                            className={`${focus} relative flex items-center gap-3 rounded-full bg-white px-6 py-3 text-sm font-semibold text-black shadow-xl transition-transform hover:scale-105`}>
                                            <Play size={17} fill="currentColor" />
                                            {preferred.length ? 'Play' : 'Try'} {first.name}
                                        </button>
                                    ) : (
                                        <span role="status" className="relative flex items-center gap-2 text-sm text-center">
                                            {loading && <Loader2 size={16} className="animate-spin" />}
                                            {loading ? 'Checking sources…' : 'No playable sources listed for this title.'}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                        {active && (
                            <div className="flex flex-wrap items-center gap-1 border-t border-white/10 p-2 sm:px-4">
                                <span aria-live="polite" className="mr-auto px-2 text-sm font-semibold">{active.name}</span>
                                {active.alternate && <button type="button" className={action}
                                    onClick={() => choose(active, selection.tried.slice(0, -1), !selection.alternate)}>
                                    {selection.alternate ? 'Retry with TMDB' : 'Retry with IMDb'}
                                </button>}
                                {active.id === 'publisher' && active.height === 2160 &&
                                    <span className="px-2 text-xs text-white/80">For 4K, select Settings → Quality → 2160p in the player.</span>}
                                {direct && active !== direct && <button type="button" className={action} onClick={() => choose(direct)}>Play Atlas HD</button>}
                                {!direct && recovery && ['publisher', 'nova'].includes(recovery.id) &&
                                    <button type="button" className={action} onClick={() => choose(recovery)}>Try {recovery.name}</button>}
                                <button type="button" className={action} disabled={list.length < 2} onClick={next}>
                                    <SkipForward size={15} /> Next source
                                </button>
                                <button type="button" className={action} aria-label={`Reload ${active.name}`}
                                    title="Reload player" onClick={() => choose(active, selection.tried.slice(0, -1), selection.alternate)}><RotateCw size={15} /></button>
                                <button type="button" className={action} aria-label="Stop playback" title="Stop playback"
                                    onClick={() => setSelection(null)}><Square size={14} fill="currentColor" /></button>
                            </div>
                        )}
                    </div>
                    {active && onFeedback && (
                        <div className="mt-3 flex flex-wrap items-center gap-1 text-xs">
                            <span className="mr-2 text-white/70">How is {active.name}?</span>
                            <button type="button" aria-pressed={active.rating === 'works'} onClick={() => rate('works')}
                                className={action + ' aria-pressed:bg-emerald-400/15 aria-pressed:text-emerald-300'}>
                                <ThumbsUp size={14} /> Works
                            </button>
                            <button type="button" aria-pressed={active.rating === 'failed'} onClick={() => rate('failed')}
                                className={action + ' aria-pressed:bg-rose-400/15 aria-pressed:text-rose-300'}>
                                <ThumbsDown size={14} /> Broken
                            </button>
                            <label className="inline-flex items-center gap-2 pl-2 text-white/70 sm:ml-auto">
                                Observed quality
                                <select className={focus + ' rounded-lg border border-white/15 bg-neutral-900 p-2 text-white'}
                                    value={qualities.includes(active.quality) ? active.quality : ''}
                                    onChange={event => onFeedback(active.id, 'works', event.target.value || null)}>
                                    <option value="">Unknown</option>
                                    {qualities.map(value => <option key={value} value={value}>{value}</option>)}
                                </select>
                            </label>
                        </div>
                    )}
                    {list.length > 0 && (
                        <div className="mt-6">
                            <div className="mb-3 flex flex-wrap items-center gap-3">
                                <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">Sources</h3>
                                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-white/80">
                                    <input type="checkbox" checked={hideLow} className="h-4 w-4 accent-sky-400"
                                        onChange={e => {
                                            setHideLow(e.target.checked);
                                            try { localStorage.setItem('atlas.hideLow', String(e.target.checked)); } catch { /* Session only */ }
                                        }} />
                                    Hide lower resolutions
                                </label>
                                {loading && <span role="status" className="inline-flex items-center gap-2 text-xs text-white/60">
                                    <Loader2 size={13} className="animate-spin" /> Checking
                                </span>}
                            </div>
                            <ol className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 185px), 1fr))' }}>
                                {list.map((source, index) => {
                                    const selected = active?.id === source.id;
                                    return (
                                        <li key={source.id}>
                                            <button type="button" onClick={() => { if (!selected) choose(source); }}
                                                aria-pressed={selected} className={`${focus} flex w-full items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors ${selected ? 'border-white/50 bg-white/15' : 'border-white/10 bg-black/40 hover:border-white/30 hover:bg-white/10'}`}>
                                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-xs tabular-nums"
                                                    style={selected ? { background: 'var(--accent-1)', color: 'var(--accent-fg)' } : undefined}>
                                                    {selected ? <Check size={15} /> : String(index + 1).padStart(2, '0')}
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block text-sm font-semibold">{source.name}</span>
                                                    <span className="mt-0.5 block text-xs text-white/65">
                                                        {sourceInfo(source)}{source.quality && ` · ${source.quality}`}
                                                    </span>
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ol>
                            <p className="mt-3 text-xs leading-relaxed text-white/60">
                                Tested sizes are from this title or episode. Samples are from another title in the category.
                                Times estimate startup. The filter keeps 1920-wide films, 1080-line video, unmeasured sources and the current player.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

export default function StreamPlayer(props) {
    const { movie, season, episode } = props;
    return <Session key={`${movie.media_type}:${movie.id}:${season}:${episode}`} {...props} />;
}
