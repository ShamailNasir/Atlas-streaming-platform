import React, { useState, useEffect } from 'react';
import api, { endpoints } from '../services/api';
import MovieCard from '../components/MovieCard';
import { motion, AnimatePresence } from 'framer-motion';

const SearchIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
);
const FilmIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 3v18"/><path d="M3 7.5h4"/><path d="M3 12h18"/><path d="M3 16.5h4"/><path d="M17 3v18"/><path d="M17 7.5h4"/><path d="M17 16.5h4"/>
    </svg>
);
const TvIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect width="20" height="15" x="2" y="7" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/>
    </svg>
);

const SearchPage = () => {
    const [query, setQuery] = useState('');
    const [movies, setMovies] = useState([]);
    const [series, setSeries] = useState([]);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const [retry, setRetry] = useState(0);
    const term = query.trim();

    useEffect(() => {
        setFailed(false);
        setLoading(Boolean(term));
        setMovies([]);
        setSeries([]);
        if (!term) return;

        const controller = new AbortController();
        const handler = setTimeout(async () => {
            try {
                const { data } = await api.get(endpoints.search, { params: { q: term }, signal: controller.signal });
                if (controller.signal.aborted) return;
                setMovies(data.movies || data.results || []);
                setSeries(data.series || []);
            } catch {
                if (!controller.signal.aborted) setFailed(true);
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }, 350);
        return () => {
            clearTimeout(handler);
            controller.abort();
        };
    }, [term, retry]);

    const hasResults = movies.length > 0 || series.length > 0;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen pt-24 px-4 md:px-12 pb-12"
        >
            <h1 className="sr-only">Search Atlas</h1>
            {/* Search Input */}
            <div className="max-w-4xl mx-auto mb-12 relative group">
                <div className="absolute inset-y-0 left-5 flex items-center pointer-events-none">
                    <SearchIcon className="h-5 w-5 transition-colors" style={{ color: 'var(--text-secondary)' }} />
                </div>
                <input
                    type="text"
                    className="w-full pl-14 pr-4 py-4 rounded-2xl text-xl placeholder-gray-500 focus:outline-none transition-all shadow-xl border text-white"
                    style={{
                        backgroundColor: 'var(--bg-secondary)',
                        borderColor: 'var(--border-subtle)',
                    }}
                    aria-label="Search movies and series"
                    placeholder="Search movies and series"
                    aria-label="Search titles"
                    maxLength={150}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoFocus
                />
            </div>

            {loading ? (
                <div className="flex justify-center mt-20">
                    <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--accent-1)', borderTopColor: 'transparent' }}></div>
                </div>
            ) : failed ? (
                <div className="text-center mt-20" role="alert">
                    <p>Search is temporarily unavailable.</p>
                    <button className="mt-3 underline" onClick={() => setRetry(n => n + 1)}>Try again</button>
                </div>
            ) : hasResults ? (
                <AnimatePresence mode="wait">
                    <motion.div
                        key={term}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.4 }}
                        className="space-y-12"
                    >
                        {/* Movies */}
                        {movies.length > 0 && (
                            <section>
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border" style={{ backgroundColor: 'rgba(139,92,246,0.1)', borderColor: 'rgba(139,92,246,0.25)' }}>
                                        <FilmIcon className="w-4 h-4 text-purple-400" />
                                        <span className="text-sm font-bold text-purple-300 uppercase tracking-wider">Movies</span>
                                    </div>
                                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{movies.length} results</span>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-5 gap-y-8">
                                    {movies.map((movie, i) => (
                                        <MovieCard key={`m-${movie.id}`} movie={movie} index={i} />
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Series */}
                        {series.length > 0 && (
                            <section>
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border" style={{ backgroundColor: 'rgba(6,182,212,0.1)', borderColor: 'rgba(6,182,212,0.25)' }}>
                                        <TvIcon className="w-4 h-4 text-cyan-400" />
                                        <span className="text-sm font-bold text-cyan-300 uppercase tracking-wider">Series</span>
                                    </div>
                                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{series.length} results</span>
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-5 gap-y-8">
                                    {series.map((show, i) => (
                                        <MovieCard key={`s-${show.id}`} movie={show} index={i} />
                                    ))}
                                </div>
                            </section>
                        )}
                    </motion.div>
                </AnimatePresence>
            ) : (
                term && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center mt-20">
                        <p className="text-lg" style={{ color: 'var(--text-secondary)' }}>No results found for "{term}".</p>
                        <p className="text-sm mt-2 text-gray-600">Try "Inception", "Breaking Bad", or "Avengers".</p>
                    </motion.div>
                )
            )}
        </motion.div>
    );
};

export default SearchPage;
