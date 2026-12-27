import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, BookmarkCheck } from 'lucide-react';

const MovieCard = ({ movie, index = 0, viewMode = 'grid' }) => {
    const [imgError, setImgError] = useState(false);
    const [imgLoaded, setImgLoaded] = useState(false);
    const [saved, setSaved] = useState(false);

    const rawPath = movie.poster_path || movie.poster_url;

    let imageUrl = null;
    if (rawPath) {
        if (rawPath.startsWith('http')) {
            imageUrl = rawPath;
        } else {
            imageUrl = `https://image.tmdb.org/t/p/w500${rawPath}`;
        }
    }

    const typeQuery = movie.media_type ? `?type=${movie.media_type}` : '';
    const year = (movie.release_date || movie.first_air_date || '').substring(0, 4);
    const rating = movie.vote_average > 0 ? Number(movie.vote_average).toFixed(1) : null;

    useEffect(() => {
        const checkSaved = () => {
            const list = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
            setSaved(list.some(m => m.id === movie.id && (m.media_type || 'movie') === (movie.media_type || 'movie')));
        };
        checkSaved();
        
        window.addEventListener('libraryUpdated', checkSaved);
        return () => window.removeEventListener('libraryUpdated', checkSaved);
    }, [movie.id]);

    const toggleWatchlist = (e) => {
        e.preventDefault();
        const list = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
        if (saved) {
            const newList = list.filter(m => m.id !== movie.id || (m.media_type || 'movie') !== (movie.media_type || 'movie'));
            localStorage.setItem('nova_liked_movies', JSON.stringify(newList));
            setSaved(false);
        } else {
            list.push({ ...movie, addedAt: Date.now() });
            localStorage.setItem('nova_liked_movies', JSON.stringify(list));
            setSaved(true);
        }
        window.dispatchEvent(new Event('libraryUpdated'));
    };

    // ── DETAILED VIEW — poster + info strip below ──
    if (viewMode === 'detailed') {
        return (
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(index * 0.025, 0.15), ease: "easeOut" }}
                className="rounded-xl overflow-hidden hover:-translate-y-1 transition-transform duration-300 shadow-md"
                style={{ backgroundColor: 'var(--bg-card)' }}
            >
                <Link to={`/watch/${movie.id}${typeQuery}`} className="block cursor-pointer relative group h-full">
                    {/* Poster */}
                    <div className="relative w-full overflow-hidden" style={{ aspectRatio: '2/3' }}>
                        {imageUrl && !imgError ? (
                            <>
                                {!imgLoaded && <div className="absolute inset-0 bg-zinc-800 animate-pulse" />}
                                <img
                                    src={imageUrl}
                                    alt={movie.title}
                                    className={`w-full h-full object-cover transition-opacity duration-500 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                                    loading="lazy"
                                    onError={() => setImgError(true)}
                                    onLoad={() => setImgLoaded(true)}
                                />
                            </>
                        ) : (
                            <div className="w-full h-full bg-gradient-to-b from-zinc-800 to-zinc-900 flex items-center justify-center p-3">
                                <p className="text-gray-500 text-[10px] text-center">{movie.title}</p>
                            </div>
                        )}

                        {/* Match Score */}
                        {movie.match_score && movie.match_score < 0.99 && (
                            <div className="absolute top-2 right-2 bg-black/70 backdrop-blur-md text-emerald-400 text-[9px] font-bold px-2 py-0.5 rounded-full">
                                {Math.round(movie.match_score * 100)}%
                            </div>
                        )}

                        {/* Hover bookmark */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            <button
                                onClick={toggleWatchlist}
                                className={`absolute top-2.5 right-2.5 p-1.5 rounded-full backdrop-blur-md transition-all ${saved ? 'bg-emerald-500 text-white' : 'bg-black/50 text-white hover:bg-white/20'}`}
                            >
                                {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                            </button>
                        </div>
                    </div>

                    {/* Info Strip */}
                    <div className="px-2.5 py-2">
                        <p className="text-xs font-semibold text-white truncate leading-tight">{movie.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                            {rating && (
                                <span className="flex items-center gap-0.5 text-[10px] font-bold text-yellow-400">
                                    <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                                    {rating}
                                </span>
                            )}
                            {year && <span className="text-[10px] text-gray-500">{year}</span>}
                            {movie.media_type && <span className="text-[9px] uppercase tracking-wider text-gray-600">{movie.media_type}</span>}
                        </div>
                    </div>
                </Link>
            </motion.div>
        );
    }

    // ── COMPACT VIEW — smaller poster + minimal info ──
    if (viewMode === 'compact') {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2, delay: Math.min(index * 0.015, 0.1), ease: "easeOut" }}
                className="rounded-lg overflow-hidden hover:-translate-y-0.5 transition-transform duration-300"
                style={{ backgroundColor: 'var(--bg-card)' }}
            >
                <Link to={`/watch/${movie.id}${typeQuery}`} className="block cursor-pointer relative group h-full">
                    <div className="relative w-full overflow-hidden" style={{ aspectRatio: '2/3' }}>
                        {imageUrl && !imgError ? (
                            <img
                                src={imageUrl}
                                alt={movie.title}
                                className="w-full h-full object-cover"
                                loading="lazy"
                                onError={() => setImgError(true)}
                            />
                        ) : (
                            <div className="w-full h-full bg-zinc-800 flex items-center justify-center p-2">
                                <p className="text-gray-500 text-[8px] text-center">{movie.title}</p>
                            </div>
                        )}
                        {/* Compact hover */}
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                            <button onClick={toggleWatchlist} className={`p-1.5 rounded-full ${saved ? 'bg-emerald-500 text-white' : 'bg-black/50 text-white'}`}>
                                {saved ? <BookmarkCheck size={12} /> : <Bookmark size={12} />}
                            </button>
                        </div>
                    </div>
                    {/* Mini info */}
                    <div className="px-1.5 py-1">
                        <p className="text-[10px] font-medium text-gray-300 truncate">{movie.title}</p>
                        <div className="flex items-center gap-1 mt-0.5">
                            {rating && <span className="text-[9px] text-yellow-400 font-medium">★ {rating}</span>}
                            {year && <span className="text-[9px] text-gray-600">{year}</span>}
                        </div>
                    </div>
                </Link>
            </motion.div>
        );
    }

    // ── STANDARD GRID VIEW (default — poster only, clean) ──
    return (
        <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.2), ease: "easeOut" }}
            className="bg-[var(--bg-card)] rounded-xl overflow-hidden hover:-translate-y-1 transition-transform duration-300 shadow-md"
        >
            <Link to={`/watch/${movie.id}${typeQuery}`} className="block cursor-pointer relative group h-full">
                <div className="relative w-full overflow-hidden" style={{ aspectRatio: '2/3' }}>
                    {imageUrl && !imgError ? (
                        <>
                            {!imgLoaded && <div className="absolute inset-0 bg-zinc-800 animate-pulse" />}
                            <img
                                src={imageUrl}
                                alt={movie.title}
                                className={`w-full h-full object-cover transition-opacity duration-500 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
                                loading="lazy"
                                onError={() => setImgError(true)}
                                onLoad={() => setImgLoaded(true)}
                            />
                        </>
                    ) : (
                        <div className="w-full h-full bg-gradient-to-b from-zinc-800 to-zinc-900 flex items-end justify-center p-4">
                            <p className="text-gray-400 text-xs text-center font-medium leading-tight">{movie.title}</p>
                        </div>
                    )}

                    {movie.match_score && movie.match_score < 0.99 && (
                        <div className="absolute top-2.5 right-2.5 bg-[var(--bg-card)]/90 backdrop-blur-md border border-[var(--border-subtle)] text-[var(--text-primary)] text-[10px] font-bold px-2.5 py-1 rounded-full shadow-lg">
                            {Math.round(movie.match_score * 100)}% Match
                        </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                        <button 
                            onClick={toggleWatchlist}
                            className={`absolute top-3 right-3 p-2 rounded-full backdrop-blur-md transition-all duration-300 ${saved ? 'bg-emerald-500 text-white' : 'bg-black/50 text-white hover:bg-white/20'}`}
                        >
                            {saved ? <BookmarkCheck size={16} /> : <Bookmark size={16} />}
                        </button>
                        <div>
                            <p className="text-white text-sm font-bold leading-tight mb-1">{movie.title}</p>
                            {rating && <p className="text-yellow-400 text-[11px] font-semibold">★ {rating}</p>}
                        </div>
                    </div>
                </div>
            </Link>
        </motion.div>
    );
};

export default MovieCard;
