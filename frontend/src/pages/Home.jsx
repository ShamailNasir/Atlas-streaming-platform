import React, { useEffect, useState, useCallback, useRef } from 'react';
import api, { endpoints } from '../services/api';
import MovieCard from '../components/MovieCard';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

const FlameIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>);
const TrendIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>);
const SparkIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>);
const TvIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="15" x="2" y="7" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/></svg>);
const FilmIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/></svg>);
const PlayIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>);
const RefreshIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>);
const StarIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>);

const VIEW_KEY = 'atlas_view_mode';

const HomeSkeleton = () => (
    <div className="min-h-screen animate-pulse">
        <div className="relative w-full h-[85vh] md:h-[80vh] overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-primary)] via-transparent to-transparent" />
            <div className="absolute bottom-20 left-0 right-0 md:left-16 max-w-2xl px-4 space-y-4">
                <div className="h-4 w-48 rounded-lg" style={{ backgroundColor: 'var(--bg-card)' }} />
                <div className="h-16 w-96 rounded-xl" style={{ backgroundColor: 'var(--bg-card)' }} />
                <div className="h-4 w-80 rounded-lg" style={{ backgroundColor: 'var(--bg-card)' }} />
                <div className="h-12 w-36 rounded-xl mt-6" style={{ backgroundColor: 'var(--bg-card)' }} />
            </div>
        </div>
        <div className="px-3 md:px-16 -mt-5 relative z-20 mb-10">
            <div className="flex items-center justify-between">
                <div className="h-12 w-64 rounded-2xl" style={{ backgroundColor: 'var(--bg-card)' }} />
                <div className="h-12 w-36 rounded-2xl" style={{ backgroundColor: 'var(--bg-card)' }} />
            </div>
        </div>
        <div className="px-3 md:px-16 space-y-14">
            {[1, 2].map(s => (
                <div key={s}>
                    <div className="h-6 w-48 rounded-lg mb-6" style={{ backgroundColor: 'var(--bg-card)' }} />
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-5">
                        {Array.from({ length: 10 }).map((_, i) => (<div key={i} className="rounded-xl" style={{ aspectRatio: '2/3', backgroundColor: 'var(--bg-card)' }} />))}
                    </div>
                </div>
            ))}
        </div>
    </div>
);

// ── View Style Icons ──
const GridStyleIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></svg>);
const DetailedStyleIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="2" width="7" height="10" rx="1"/><rect x="14" y="2" width="7" height="10" rx="1"/><line x1="3" y1="14" x2="10" y2="14"/><line x1="3" y1="16.5" x2="8" y2="16.5"/><line x1="14" y1="14" x2="21" y2="14"/><line x1="14" y1="16.5" x2="19" y2="16.5"/><rect x="3" y="19" width="7" height="3" rx="0.5" opacity="0.3"/><rect x="14" y="19" width="7" height="3" rx="0.5" opacity="0.3"/></svg>);
const CompactStyleIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="2" y="2" width="6" height="9" rx="0.5"/><rect x="9" y="2" width="6" height="9" rx="0.5"/><rect x="16" y="2" width="6" height="9" rx="0.5"/><line x1="2" y1="12.5" x2="8" y2="12.5"/><line x1="9" y1="12.5" x2="15" y2="12.5"/><line x1="16" y1="12.5" x2="22" y2="12.5"/><rect x="2" y="15" width="6" height="9" rx="0.5"/><rect x="9" y="15" width="6" height="9" rx="0.5"/><rect x="16" y="15" width="6" height="9" rx="0.5"/></svg>);
const MinusIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/></svg>);
const PlusIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>);

const VIEW_STYLES = [
    { id: 'grid',     label: 'Poster Grid',   icon: GridStyleIcon,     cardMode: 'grid' },
    { id: 'detailed', label: 'Detailed View',  icon: DetailedStyleIcon,  cardMode: 'detailed' },
    { id: 'compact',  label: 'Compact View',   icon: CompactStyleIcon,   cardMode: 'compact' },
];

const GRID_KEY = 'atlas_grid_cols';

const GRID_CLASS_MAP = {
    3: 'grid-cols-2 md:grid-cols-3',
    4: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
    5: 'grid-cols-2 md:grid-cols-4 lg:grid-cols-5',
    6: 'grid-cols-3 md:grid-cols-4 lg:grid-cols-6',
    7: 'grid-cols-3 md:grid-cols-5 lg:grid-cols-7',
    8: 'grid-cols-4 md:grid-cols-6 lg:grid-cols-8',
    9: 'grid-cols-4 md:grid-cols-6 lg:grid-cols-9',
    10: 'grid-cols-4 md:grid-cols-7 lg:grid-cols-10',
};

const Home = () => {
    const [data, setData] = useState({ hero_section: null, carousels: [] });
    const [initialLoading, setInitialLoading] = useState(true);
    const [switching, setSwitching] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState(null);
    const [mediaType, setMediaType] = useState('movie');
    const [viewMode, setViewMode] = useState(() => localStorage.getItem(VIEW_KEY) || 'grid');
    const [gridCols, setGridCols] = useState(() => {
        const saved = localStorage.getItem(GRID_KEY);
        return saved ? parseInt(saved) : 5;
    });

    const pendingRequest = useRef(null);
    const fetchData = useCallback(async (isRefresh = false) => {
        pendingRequest.current?.abort();
        const controller = new AbortController();
        pendingRequest.current = controller;
        setSwitching(!isRefresh);
        setRefreshing(isRefresh);
        try {
            const likedMovies = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
            const likedIds = likedMovies.filter(m => (m.media_type || 'movie') === mediaType).map(m => m.id);
            const response = await api.post(endpoints.home, {
                alpha: Number(localStorage.getItem('recsys_alpha') ?? 0.3),
                beta: Number(localStorage.getItem('recsys_beta') ?? 0.7),
                liked_movie_ids: likedIds,
                media_type: mediaType,
                refresh: isRefresh
            }, { signal: controller.signal });
            if (controller.signal.aborted) return;
            if (!Array.isArray(response.data?.carousels)) throw new Error('Catalog unavailable');
            setError(null);
            setData(response.data);
        } catch (err) {
            if (controller.signal.aborted) return;
            console.error("Failed to fetch home data", err);
            setError("The catalog is temporarily unavailable.");
        } finally {
            if (pendingRequest.current === controller && !controller.signal.aborted) {
                pendingRequest.current = null;
                setInitialLoading(false);
                setSwitching(false);
                setRefreshing(false);
            }
        }
    }, [mediaType]);

    useEffect(() => {
        fetchData();
        return () => pendingRequest.current?.abort();
    }, [fetchData]);

    const handleRefresh = () => {
        if (refreshing || switching) return;
        fetchData(true);
    };

    const switchViewMode = (mode) => {
        setViewMode(mode);
        localStorage.setItem(VIEW_KEY, mode);
    };

    const changeGrid = (delta) => {
        const newVal = Math.max(3, Math.min(10, gridCols + delta));
        setGridCols(newVal);
        localStorage.setItem(GRID_KEY, newVal);
    };

    const currentStyle = VIEW_STYLES.find(s => s.id === viewMode) || VIEW_STYLES[0];
    const gridClass = GRID_CLASS_MAP[gridCols] || GRID_CLASS_MAP[5];
    const gridGap = gridCols >= 8 ? 'gap-2' : gridCols >= 6 ? 'gap-3' : 'gap-5';

    if (error) return (
        <div className="min-h-screen flex flex-col gap-5 items-center justify-center px-6 text-center">
            <h1 className="text-2xl font-semibold">{error}</h1>
            <p className="text-gray-400">You’re signed in. Your library and profile are still available.</p>
            <div className="flex gap-4">
                <Link className="rounded-full bg-white text-black px-5 py-3" to="/library">Open library</Link>
                <button className="rounded-full border border-white/30 px-5 py-3" onClick={handleRefresh} disabled={refreshing}>
                    {refreshing ? 'Checking…' : 'Try again'}
                </button>
            </div>
        </div>
    );

    if (initialLoading) return (<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}><HomeSkeleton /></motion.div>);

    const { hero_section, carousels } = data;
    const heroImage = hero_section?.backdrop_path ? `https://image.tmdb.org/t/p/original${hero_section.backdrop_path}` : null;
    const heroTitle = hero_section?.title || hero_section?.name || '';

    const sectionIcons = {
        'Trending Now': <TrendIcon className="w-5 h-5 text-cyan-400" />,
        'Trending Series': <TrendIcon className="w-5 h-5 text-cyan-400" />,
        'Picked for You': <SparkIcon className="w-5 h-5 text-purple-400" />,
        'New Releases': <FlameIcon className="w-5 h-5 text-orange-400" />,
        'Currently Airing': <TvIcon className="w-5 h-5 text-emerald-400" />,
        'Popular Series': <FlameIcon className="w-5 h-5 text-rose-400" />,
        'Popular Picks': <FlameIcon className="w-5 h-5 text-rose-400" />,
        'Top Rated': <StarIcon className="w-5 h-5 text-yellow-400" />,
        'Top Rated Series': <StarIcon className="w-5 h-5 text-yellow-400" />,
        'Top Rated Movies': <StarIcon className="w-5 h-5 text-yellow-400" />,
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-screen pb-20">
            {/* HERO */}
            <AnimatePresence mode="wait">
                {hero_section && (
                    <motion.div key={hero_section.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="relative w-full h-[85vh] md:h-[80vh] overflow-hidden">
                        {heroImage ? (<img src={heroImage} alt={heroTitle} className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none'; }} />) : (<div className="w-full h-full bg-gradient-to-br from-purple-900/40 to-black" />)}
                        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-primary)] via-transparent to-transparent" />
                        <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-primary)] via-[var(--bg-primary)]/30 to-transparent" />
                        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }} className="absolute bottom-20 left-0 right-0 md:left-16 max-w-2xl px-4">
                            <div className="flex items-center gap-2 mb-4 tracking-wider text-xs font-bold uppercase" style={{ color: 'var(--accent-1)' }}>
                                <FlameIcon className="w-4 h-4" /> {data.source === 'Atlas snapshot' ? 'Atlas picks · Offline catalog' : hero_section.media_type === 'tv' ? 'Trending series' : 'Trending this week'}
                            </div>
                            <h1 className="break-words text-3xl md:text-7xl font-black text-white mb-4 leading-none tracking-tight">{heroTitle}</h1>
                            {hero_section.vote_average > 0 && (
                                <div className="flex items-center gap-2 mb-4">
                                    <StarIcon className="w-4 h-4 text-yellow-400" />
                                    <span className="text-yellow-400 font-bold text-sm">{hero_section.vote_average?.toFixed(1)}</span>
                                    <span className="text-gray-400 text-xs">/ 10</span>
                                </div>
                            )}
                            <p className="text-gray-300 text-lg md:text-xl mb-8 line-clamp-3 leading-relaxed">{hero_section.overview}</p>
                            <Link to={`/watch/${hero_section.id}?type=${hero_section.media_type}#watch-options`} className="group relative inline-flex flex-wrap items-center gap-3 overflow-hidden rounded-xl transition-all duration-300 active:scale-95">
                                <span className="absolute inset-0 rounded-xl" style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))' }} />
                                <span className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" style={{ background: 'linear-gradient(135deg, var(--accent-2), var(--accent-1))' }} />
                                <span className="relative flex items-center gap-2 px-3 sm:px-8 py-3.5 font-semibold" style={{ color: 'var(--accent-fg)' }}>
                                    <PlayIcon className="w-4 h-4" />
                                    <span>Watch now</span>
                                </span>
                            </Link>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* TOOLBAR */}
            <div className="px-3 md:px-16 -mt-5 relative z-20 mb-10">
                <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                        {/* Segmented Toggle — Glass Pill Style */}
                        <div className="relative flex items-center rounded-full p-1 border backdrop-blur-xl shadow-2xl" style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderColor: 'var(--border-subtle)' }}>
                            {/* Sliding indicator */}
                            <div className="absolute top-1 bottom-1 rounded-full transition-all duration-300 ease-out" style={{ width: 'calc(50% - 4px)', left: mediaType === 'movie' ? '4px' : 'calc(50%)', background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', boxShadow: '0 2px 12px var(--glow-color)' }} />
                            <button aria-pressed={mediaType === 'movie'} onClick={() => setMediaType('movie')} className="relative z-10 flex items-center gap-1 px-2 sm:px-6 py-2.5 rounded-full text-sm font-bold transition-colors duration-200" style={{ color: mediaType === 'movie' ? 'var(--accent-fg)' : 'var(--text-secondary)' }}>
                                <FilmIcon className="w-4 h-4" /> Movies
                            </button>
                            <button aria-pressed={mediaType === 'tv'} onClick={() => setMediaType('tv')} className="relative z-10 flex items-center gap-1 px-2 sm:px-6 py-2.5 rounded-full text-sm font-bold transition-colors duration-200" style={{ color: mediaType === 'tv' ? 'var(--accent-fg)' : 'var(--text-secondary)' }}>
                                <TvIcon className="w-4 h-4" /> Series
                            </button>
                        </div>
                        {/* Refresh */}
                        <button onClick={handleRefresh} disabled={refreshing || switching} className="flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-bold border backdrop-blur-xl shadow-2xl transition-all hover:bg-white/5 active:scale-95 disabled:opacity-50" style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }} title="Shuffle catalog">
                            <RefreshIcon className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                            <span className="hidden md:inline">{refreshing ? 'Shuffling...' : 'Shuffle'}</span>
                        </button>
                    </div>
                    {/* View Style + Grid Size Controls */}
                    <div className="flex flex-wrap items-center gap-1.5 rounded-2xl sm:rounded-full px-2.5 py-1.5 border backdrop-blur-xl shadow-2xl" style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderColor: 'var(--border-subtle)' }}>
                        {/* View Style Buttons */}
                        {VIEW_STYLES.map((vs) => (
                            <button
                                key={vs.id}
                                onClick={() => switchViewMode(vs.id)}
                                className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-200 active:scale-90 ${viewMode === vs.id ? '' : 'hover:bg-white/10'}`}
                                style={viewMode === vs.id ? { background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', color: 'var(--accent-fg)' } : { color: 'var(--text-secondary)' }}
                                aria-pressed={viewMode === vs.id} title={vs.label}
                            >
                                <vs.icon className="w-4 h-4" />
                            </button>
                        ))}
                        {/* Separator */}
                        <div className="w-px h-5 mx-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
                        {/* Column Count Control */}
                        <button onClick={() => changeGrid(-1)} className="w-7 h-7 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/15 text-gray-300 transition-all active:scale-90" title="Fewer columns"><MinusIcon className="w-3.5 h-3.5" /></button>
                        <span className="text-xs font-bold w-5 text-center tabular-nums" style={{ color: 'var(--text-primary)' }}>{gridCols}</span>
                        <button onClick={() => changeGrid(1)} className="w-7 h-7 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/15 text-gray-300 transition-all active:scale-90" title="More columns"><PlusIcon className="w-3.5 h-3.5" /></button>
                    </div>
                </div>
            </div>

            {/* Switching */}
            {switching && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center justify-center py-16 gap-3">
                    <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--accent-1)', borderTopColor: 'transparent' }}></div>
                    <p className="text-xs uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>Loading {mediaType === 'tv' ? 'Series' : 'Movies'}...</p>
                </motion.div>
            )}

            {/* CONTENT */}
            {!switching && (
                <motion.div key={`content-${mediaType}-${data.hero_section?.id}-${viewMode}-${gridCols}`} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="px-3 md:px-16 relative z-10 space-y-14">
                    {carousels.map((carousel, idx) => (
                        <motion.section 
                            key={`${carousel.title}-${idx}`}
                            initial={{ opacity: 0, y: 50 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: "-100px" }}
                            transition={{ duration: 0.7, ease: "easeOut" }}
                        >
                            <div className="flex flex-wrap items-center gap-3 mb-6">
                                {sectionIcons[carousel.title] || <FlameIcon className="w-5 h-5 text-gray-400" />}
                                <h2 className="text-2xl font-bold text-white tracking-tight">{carousel.title}</h2>
                                <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full" style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-card)' }}>{carousel.items?.length || 0}</span>
                            </div>
                            <div className={`grid ${gridClass} ${gridGap}`}>
                                {carousel.items?.map((movie, mIdx) => (<MovieCard key={movie.id} movie={movie} index={mIdx} viewMode={currentStyle.cardMode} />))}
                            </div>
                        </motion.section>
                    ))}
                </motion.div>
            )}
        </motion.div>
    );
};

export default Home;
