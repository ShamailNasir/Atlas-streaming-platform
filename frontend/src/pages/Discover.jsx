import React, { useEffect, useState } from 'react';
import api, { endpoints } from '../services/api';
import MovieCard from '../components/MovieCard';
import { motion, AnimatePresence } from 'framer-motion';

const FilmIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/></svg>);
const TvIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="15" x="2" y="7" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/></svg>);
const FilterIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>);
const StarIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>);
const ChevronLeftIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>);
const ChevronRightIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>);
const GridIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>);
const MinusIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/></svg>);
const PlusIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 12h14"/><path d="M12 5v14"/></svg>);
const XIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>);
const CompassIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>);
const GlobeIcon = ({ className }) => (<svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>);

const SORT_OPTIONS = [
    { value: 'popularity.desc', label: 'Most Popular' },
    { value: 'vote_average.desc', label: 'Highest Rated' },
    { value: 'primary_release_date.desc', label: 'Newest First' },
    { value: 'primary_release_date.asc', label: 'Oldest First' },
    { value: 'revenue.desc', label: 'Highest Revenue' },
    { value: 'vote_count.desc', label: 'Most Voted' },
];

const RATING_PRESETS = [
    { label: 'All', min: null, max: null },
    { label: '9+', min: 9, max: null },
    { label: '8+', min: 8, max: null },
    { label: '7+', min: 7, max: null },
    { label: '6+', min: 6, max: null },
    { label: '5+', min: 5, max: null },
];

const LANGUAGE_OPTIONS = [
    { value: '', label: 'All Languages' },
    { value: 'en', label: 'English' },
    { value: 'ko', label: 'Korean' },
    { value: 'ja', label: 'Japanese' },
    { value: 'es', label: 'Spanish' },
    { value: 'fr', label: 'French' },
    { value: 'hi', label: 'Hindi' },
    { value: 'de', label: 'German' },
    { value: 'it', label: 'Italian' },
    { value: 'zh', label: 'Chinese' },
    { value: 'tr', label: 'Turkish' },
];

const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 30 }, (_, i) => currentYear - i);
const DISCOVER_GRID_KEY = 'atlas_discover_grid';
const CATEGORIES = {
    movie: { mediaType: 'movie', language: 'en', genre: null, votes: 300 },
    tv: { mediaType: 'tv', language: 'en', genre: null, votes: 300 },
    anime: { mediaType: 'tv', language: 'ja', genre: '16', votes: 50 },
    donghua: { mediaType: 'tv', language: 'zh', genre: '16', votes: 1 },
    kdrama: { mediaType: 'tv', language: 'ko', genre: '18', votes: 50 },
};

const Discover = () => {
    const [activeTab, setActiveTab] = useState('movie');
    const category = CATEGORIES[activeTab];
    const { mediaType } = category;
    const [sortBy, setSortBy] = useState('popularity.desc');
    const [selectedGenre, setSelectedGenre] = useState(category.genre);
    const [ratingMin, setRatingMin] = useState(null);
    const [ratingMax, setRatingMax] = useState(null);
    const [selectedYear, setSelectedYear] = useState(null);
    const [voteCountMin, setVoteCountMin] = useState(category.votes);
    const [language, setLanguage] = useState(category.language);
    const [page, setPage] = useState(1);
    const [results, setResults] = useState([]);
    const [totalPages, setTotalPages] = useState(1);
    const [totalResults, setTotalResults] = useState(0);
    const [loading, setLoading] = useState(true);
    const [genres, setGenres] = useState([]);
    const [showFilters, setShowFilters] = useState(true);
    const [failed, setFailed] = useState(false);
    const [retry, setRetry] = useState(0);
    const [gridCols, setGridCols] = useState(() => {
        const saved = localStorage.getItem(DISCOVER_GRID_KEY);
        return saved ? parseInt(saved) : 6;
    });

    useEffect(() => {
        const controller = new AbortController();
        setGenres([]);
        api.get(endpoints.genres, { params: { media_type: mediaType }, signal: controller.signal })
            .then(({ data }) => { if (!controller.signal.aborted) setGenres(data.genres || []); })
            .catch(err => { if (!controller.signal.aborted) console.error('Failed to fetch genres', err); });
        return () => controller.abort();
    }, [mediaType]);

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setFailed(false);
        const params = { media_type: mediaType, sort_by: sortBy, page };
        if (selectedGenre) params.genre = selectedGenre;
        if (ratingMin !== null) params.rating_min = ratingMin;
        if (ratingMax !== null) params.rating_max = ratingMax;
        if (selectedYear) params.year = selectedYear;
        if (voteCountMin > 0) params.vote_count_min = voteCountMin;
        if (language) params.language = language;
        if (activeTab === 'anime') params.keywords = '210024';

        api.get(endpoints.discover, { params, signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return;
                setResults(data.results || []);
                setTotalPages(Math.min(data.total_pages || 1, 500));
                setTotalResults(data.total_results || 0);
            })
            .catch(() => {
                if (controller.signal.aborted) return;
                setFailed(true);
                setResults([]);
                setTotalResults(0);
                setTotalPages(1);
            })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [mediaType, sortBy, page, selectedGenre, ratingMin, ratingMax, selectedYear, voteCountMin, language, activeTab, retry]);

    const updateFilter = (setter) => (val) => { setter(val); setPage(1); };

    const handleSortChange = (newSort) => {
        setSortBy(newSort);
        setPage(1);
    };

    const changeGrid = (delta) => {
        const v = Math.max(4, Math.min(10, gridCols + delta));
        setGridCols(v); localStorage.setItem(DISCOVER_GRID_KEY, v);
    };

    const gridClass = { 4:'grid-cols-2 md:grid-cols-3 lg:grid-cols-4', 5:'grid-cols-3 md:grid-cols-4 lg:grid-cols-5', 6:'grid-cols-3 md:grid-cols-5 lg:grid-cols-6', 7:'grid-cols-4 md:grid-cols-5 lg:grid-cols-7', 8:'grid-cols-4 md:grid-cols-6 lg:grid-cols-8', 9:'grid-cols-4 md:grid-cols-7 lg:grid-cols-9', 10:'grid-cols-5 md:grid-cols-8 lg:grid-cols-10' }[gridCols] || 'grid-cols-3 md:grid-cols-5 lg:grid-cols-6';

    const getPageNumbers = () => {
        const pages = [];
        if (totalPages <= 7) { for (let i = 1; i <= totalPages; i++) pages.push(i); }
        else { pages.push(1); if (page > 3) pages.push('...'); for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i); if (page < totalPages - 2) pages.push('...'); pages.push(totalPages); }
        return pages;
    };

    const selectCategory = tab => {
        const preset = CATEGORIES[tab];
        setActiveTab(tab);
        setSelectedGenre(preset.genre);
        setLanguage(preset.language);
        setVoteCountMin(preset.votes);
        if (preset.mediaType === 'tv' && sortBy === 'revenue.desc') setSortBy('popularity.desc');
        setPage(1);
    };
    const clearFilters = () => {
        selectCategory(activeTab);
        setSortBy('popularity.desc');
        setRatingMin(null);
        setRatingMax(null);
        setSelectedYear(null);
    };
    const hasActiveFilters = selectedGenre !== category.genre || ratingMin !== null || selectedYear ||
        sortBy !== 'popularity.desc' || voteCountMin !== category.votes || language !== category.language;

    const selectStyle = { backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' };
    const chipActive = { background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', color: 'var(--accent-fg)', borderColor: 'transparent' };
    const chipInactive = { backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-h-screen pt-6 pb-20 px-4 md:px-10">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex flex-wrap items-center gap-3">
                    <CompassIcon className="w-7 h-7" style={{ color: 'var(--accent-1)' }} />
                    <h1 className="text-3xl font-bold text-white tracking-tight">Discover</h1>
                    <span className="text-xs px-2.5 py-1 rounded-full font-semibold" style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-card)' }}>{totalResults.toLocaleString()} titles</span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 rounded-xl px-3 py-2 border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}>
                        <GridIcon className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
                        <button aria-label="Fewer columns" onClick={() => changeGrid(-1)} className="w-6 h-6 flex items-center justify-center rounded-md bg-white/5 hover:bg-white/15 text-gray-300 transition-all active:scale-90"><MinusIcon className="w-3 h-3" /></button>
                        <span className="text-[10px] font-bold w-3 text-center" style={{ color: 'var(--text-primary)' }}>{gridCols}</span>
                        <button aria-label="More columns" onClick={() => changeGrid(1)} className="w-6 h-6 flex items-center justify-center rounded-md bg-white/5 hover:bg-white/15 text-gray-300 transition-all active:scale-90"><PlusIcon className="w-3 h-3" /></button>
                    </div>
                    <button aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all" style={{ backgroundColor: showFilters ? 'rgba(255,255,255,0.08)' : 'var(--bg-secondary)', borderColor: 'var(--border-subtle)', color: showFilters ? 'var(--accent-1)' : 'var(--text-secondary)' }}>
                        <FilterIcon className="w-4 h-4" /> Filters
                    </button>
                </div>
            </div>

            {/* Filters */}
            <AnimatePresence>
                {showFilters && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden mb-8">
                        <div className="rounded-2xl p-2 sm:p-5 border space-y-5" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}>
                            <div className="flex flex-wrap gap-4">
                                {/* Media Type */}
                                <div className="max-w-full">
                                    <label className="text-[10px] uppercase tracking-widest font-bold block mb-2" style={{ color: 'var(--text-secondary)' }}>Type</label>
                                    <div className="flex flex-wrap items-center gap-1 rounded-xl p-1 border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card)' }}>
                                        <button aria-pressed={activeTab === 'movie'} onClick={() => selectCategory('movie')} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all" style={activeTab === 'movie' ? chipActive : { color: 'var(--text-secondary)' }}><FilmIcon className="w-3.5 h-3.5" /> Movies</button>
                                        <button aria-pressed={activeTab === 'tv'} onClick={() => selectCategory('tv')} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all" style={activeTab === 'tv' ? chipActive : { color: 'var(--text-secondary)' }}><TvIcon className="w-3.5 h-3.5" /> Series</button>
                                        <button aria-pressed={activeTab === 'anime'} onClick={() => selectCategory('anime')} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold tracking-wider transition-all" style={activeTab === 'anime' ? { background: 'linear-gradient(135deg, #db2777, #7c3aed)', color: '#fff', borderColor: 'transparent' } : { color: 'var(--text-secondary)' }}>🎌 Anime</button>
                                        <button aria-pressed={activeTab === 'kdrama'} onClick={() => selectCategory('kdrama')} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold tracking-wider transition-all" style={activeTab === 'kdrama' ? { background: 'linear-gradient(135deg, #0ea5e9, #6366f1)', color: '#fff', borderColor: 'transparent' } : { color: 'var(--text-secondary)' }}>🇰🇷 K-Drama</button>
                                        <button aria-pressed={activeTab === 'donghua'} onClick={() => selectCategory('donghua')} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold tracking-wider transition-all" style={activeTab === 'donghua' ? { background: 'linear-gradient(135deg, #e11d48, #b45309)', color: '#fff', borderColor: 'transparent' } : { color: 'var(--text-secondary)' }}>🇨🇳 Donghua</button>
                                    </div>
                                </div>
                                {/* Sort */}
                                <div className="min-w-0 w-full sm:flex-1 sm:min-w-[200px]">
                                    <label className="text-[10px] uppercase tracking-widest font-bold block mb-2" style={{ color: 'var(--text-secondary)' }}>Sort By</label>
                                    <select aria-label="Sort by" value={sortBy} onChange={(e) => handleSortChange(e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium border focus:outline-none appearance-none cursor-pointer" style={selectStyle}>
                                        {SORT_OPTIONS.filter(opt => mediaType === 'movie' || opt.value !== 'revenue.desc').map(opt => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
                                    </select>
                                </div>
                                {/* Language */}
                                <div className="max-w-full min-w-[130px]">
                                    <label className="text-[10px] uppercase tracking-widest font-bold block mb-2" style={{ color: 'var(--text-secondary)' }}>Language</label>
                                    <select aria-label="Language" value={language} onChange={(e) => updateFilter(setLanguage)(e.target.value)} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium border focus:outline-none appearance-none cursor-pointer" style={selectStyle}>
                                        {LANGUAGE_OPTIONS.map(l => (<option key={l.value} value={l.value}>{l.label}</option>))}
                                    </select>
                                </div>
                                {/* Year */}
                                <div className="max-w-full min-w-[110px]">
                                    <label className="text-[10px] uppercase tracking-widest font-bold block mb-2" style={{ color: 'var(--text-secondary)' }}>Year</label>
                                    <select aria-label="Release year" value={selectedYear || ''} onChange={(e) => updateFilter(setSelectedYear)(e.target.value ? parseInt(e.target.value) : null)} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium border focus:outline-none appearance-none cursor-pointer" style={selectStyle}>
                                        <option value="">All Years</option>
                                        {YEAR_OPTIONS.map(y => (<option key={y} value={y}>{y}</option>))}
                                    </select>
                                </div>
                                {/* Min Votes */}
                                <div className="max-w-full min-w-[110px]">
                                    <label className="text-[10px] uppercase tracking-widest font-bold block mb-2" style={{ color: 'var(--text-secondary)' }}>Min Votes</label>
                                    <select aria-label="Minimum votes" value={voteCountMin} onChange={(e) => updateFilter(setVoteCountMin)(parseInt(e.target.value))} className="w-full px-4 py-2.5 rounded-xl text-sm font-medium border focus:outline-none appearance-none cursor-pointer" style={selectStyle}>
                                        <option value={0}>Any</option>
                                        {[50, 100, 300, 500, 1000, 5000, 10000].map(v => (<option key={v} value={v}>{v}+</option>))}
                                    </select>
                                </div>
                            </div>
                            {/* Rating */}
                            <div>
                                <label className="text-[10px] uppercase tracking-widest font-bold block mb-2" style={{ color: 'var(--text-secondary)' }}>Rating</label>
                                <div className="flex flex-wrap gap-2">
                                    {RATING_PRESETS.map(p => {
                                        const active = ratingMin === p.min && ratingMax === p.max;
                                        return (<button key={p.label} onClick={() => { updateFilter(setRatingMin)(p.min); setRatingMax(p.max); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all" style={active ? chipActive : chipInactive}>{p.min && <StarIcon className="w-3 h-3 text-yellow-400" />}{p.label}</button>);
                                    })}
                                </div>
                            </div>
                            {/* Genres */}
                            <div>
                                <label className="text-[10px] uppercase tracking-widest font-bold block mb-2" style={{ color: 'var(--text-secondary)' }}>Genre</label>
                                <div className="flex flex-wrap gap-2">
                                    <button onClick={() => updateFilter(setSelectedGenre)(null)} className="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all" style={!selectedGenre ? chipActive : chipInactive}>All</button>
                                    {genres.map(g => (<button key={g.id} onClick={() => updateFilter(setSelectedGenre)(String(g.id))} className="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all" style={selectedGenre === String(g.id) ? chipActive : chipInactive}>{g.name}</button>))}
                                </div>
                            </div>
                            {hasActiveFilters && (<button onClick={clearFilters} className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-all hover:opacity-80" style={{ color: 'var(--accent-3)' }}><XIcon className="w-3.5 h-3.5" /> Clear All Filters</button>)}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Results */}
            <AnimatePresence mode="wait">
                {loading ? (
                    <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="py-20">
                        <div className={`grid ${gridClass} gap-4`}>{Array.from({ length: 20 }).map((_, i) => (<div key={i} className="rounded-xl animate-pulse" style={{ aspectRatio: '2/3', backgroundColor: 'var(--bg-card)' }} />))}</div>
                    </motion.div>
                ) : failed ? (
                    <motion.div key="failed" className="text-center py-24" role="alert">
                        <p>Could not load titles.</p>
                        <button className="mt-3 underline" onClick={() => setRetry(n => n + 1)}>Try again</button>
                    </motion.div>
                ) : results.length > 0 ? (
                    <motion.div key={`r-${page}-${sortBy}-${selectedGenre}-${language}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                        <div className={`grid ${gridClass} gap-4`}>{results.map((item, i) => (<MovieCard key={`${item.id}-${i}`} movie={item} index={i} />))}</div>
                    </motion.div>
                ) : (
                    <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-24">
                        <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>No results found. Try adjusting filters.</p>
                        <button onClick={clearFilters} className="mt-4 px-6 py-2 rounded-xl text-sm font-bold" style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', color: 'var(--accent-fg)' }}>Reset Filters</button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Pagination */}
            {totalPages > 1 && !loading && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-center gap-2 mt-12 flex-wrap">
                    <button aria-label="Previous page" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-9 h-9 flex items-center justify-center rounded-lg border transition-all disabled:opacity-30 hover:bg-white/5 active:scale-90" style={{ borderColor: 'var(--border-subtle)' }}><ChevronLeftIcon className="w-4 h-4 text-white" /></button>
                    {getPageNumbers().map((p, i) => p === '...' ? (<span key={`e-${i}`} className="w-9 h-9 flex items-center justify-center text-xs" style={{ color: 'var(--text-secondary)' }}>…</span>) : (<button key={p} onClick={() => setPage(p)} className="w-9 h-9 flex items-center justify-center rounded-lg text-xs font-bold border transition-all active:scale-90" style={page === p ? chipActive : { borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>{p}</button>))}
                    <button aria-label="Next page" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-9 h-9 flex items-center justify-center rounded-lg border transition-all disabled:opacity-30 hover:bg-white/5 active:scale-90" style={{ borderColor: 'var(--border-subtle)' }}><ChevronRightIcon className="w-4 h-4 text-white" /></button>
                    <span className="ml-4 text-xs" style={{ color: 'var(--text-secondary)' }}>Page {page} of {totalPages.toLocaleString()}</span>
                </motion.div>
            )}
        </motion.div>
    );
};

export default Discover;
