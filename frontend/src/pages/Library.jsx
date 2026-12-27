import React, { useState, useEffect } from 'react';
import MovieCard from '../components/MovieCard';
import api, { endpoints } from '../services/api';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const HeartIcon = ({ className, filled }) => (
    <svg className={className} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
    </svg>
);
const TrashIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
    </svg>
);

// ── View Style Icons (same as Home) ──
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

const VIEW_KEY = 'atlas_lib_view_mode';
const GRID_KEY = 'atlas_lib_grid_cols';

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

const Library = () => {
    const [likedMovies, setLikedMovies] = useState([]);
    const [reloading, setReloading] = useState(false);
    const [viewMode, setViewMode] = useState(() => localStorage.getItem(VIEW_KEY) || 'grid');
    const [gridCols, setGridCols] = useState(() => {
        const saved = localStorage.getItem(GRID_KEY);
        return saved ? parseInt(saved) : 5;
    });

    useEffect(() => {
        const repairLibrary = async () => {
            const stored = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
            const staleItems = stored.filter(m => m.poster_path === undefined && !m.repaired);

            if (staleItems.length > 0) {
                setReloading(true);
                const repaired = [...stored];
                let changesMade = false;

                await Promise.all(staleItems.map(async (item) => {
                    try {
                        const res = await api.get(endpoints.details(item.id, item.media_type));
                        const fullDetails = res.data;
                        const idx = repaired.findIndex(r => r === item);
                        if (idx !== -1) {
                            repaired[idx] = {
                                id: fullDetails.id,
                                media_type: fullDetails.media_type,
                                title: fullDetails.title,
                                poster_path: fullDetails.poster_path,
                                poster_url: fullDetails.poster_path ? `https://image.tmdb.org/t/p/w500${fullDetails.poster_path}` : null,
                                release_date: fullDetails.release_date,
                                vote_average: fullDetails.vote_average,
                                repaired: true
                            };
                            changesMade = true;
                        }
                    } catch (err) {
                        console.error(`Failed to repair movie ${item.id}`, err);
                    }
                }));

                if (changesMade) {
                    setLikedMovies(repaired);
                    localStorage.setItem('nova_liked_movies', JSON.stringify(repaired));
                } else {
                    setLikedMovies(stored);
                }
                setReloading(false);
            } else {
                setLikedMovies(stored);
            }
        };
        repairLibrary();
    }, []);

    const removeMovie = (movie) => {
        const updated = likedMovies.filter(m => m !== movie);
        setLikedMovies(updated);
        localStorage.setItem('nova_liked_movies', JSON.stringify(updated));
        window.dispatchEvent(new Event('libraryUpdated'));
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

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-screen pt-20 px-4 md:px-12 pb-12"
            style={{ backgroundColor: 'var(--bg-primary)' }}
        >
            {/* Header + Toolbar */}
            <div className="flex items-center justify-between flex-wrap gap-4 mb-8 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
                <div className="flex flex-wrap items-center gap-4">
                    <div className="p-3 rounded-xl" style={{ backgroundColor: 'rgba(139,92,246,0.15)' }}>
                        <HeartIcon className="w-7 h-7 text-purple-400" filled />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-white tracking-tight">Your Library</h1>
                        <p className="mt-0.5 text-sm" style={{ color: 'var(--text-secondary)' }}>{likedMovies.length} titles saved</p>
                    </div>
                </div>

                {/* View Style + Grid Size Controls */}
                {likedMovies.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-2xl sm:rounded-full px-2.5 py-1.5 border backdrop-blur-xl shadow-2xl" style={{ backgroundColor: 'rgba(255,255,255,0.04)', borderColor: 'var(--border-subtle)' }}>
                        {/* View Style Buttons */}
                        {VIEW_STYLES.map((vs) => (
                            <button
                                key={vs.id}
                                onClick={() => switchViewMode(vs.id)}
                                className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-200 active:scale-90 ${viewMode === vs.id ? '' : 'hover:bg-white/10'}`}
                                style={viewMode === vs.id ? { background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', color: 'var(--accent-fg)' } : { color: 'var(--text-secondary)' }}
                                title={vs.label}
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
                )}
            </div>

            {/* Grid */}
            {likedMovies.length > 0 ? (
                <motion.div 
                    key={`lib-${viewMode}-${gridCols}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className={`grid ${gridClass} ${gridGap}`}
                >
                    {likedMovies.map((movie, i) => (
                        <div key={(movie.media_type || 'movie') + movie.id} className="relative group">
                            <MovieCard movie={movie} index={i} viewMode={currentStyle.cardMode} />
                            <button
                                onClick={(e) => { e.preventDefault(); removeMovie(movie); }}
                                className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-red-600/80 rounded-lg text-white opacity-0 group-hover:opacity-100 transition-all duration-200 z-20 backdrop-blur-sm"
                                title="Remove from Library"
                            >
                                <TrashIcon className="w-4 h-4" />
                            </button>
                        </div>
                    ))}
                </motion.div>
            ) : (
                <div className="flex flex-col items-center justify-center py-24 text-center">
                    <div className="p-6 rounded-2xl mb-6" style={{ backgroundColor: 'var(--bg-card)' }}>
                        <HeartIcon className="w-14 h-14 text-gray-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Your library is empty</h2>
                    <p className="max-w-md mb-8" style={{ color: 'var(--text-secondary)' }}>
                        Movies and series you like will appear here. Go explore and build your personal collection!
                    </p>
                    <Link
                        to="/"
                        className="px-8 py-3 rounded-xl font-bold transition-all active:scale-95"
                        style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', color: 'var(--accent-fg)' }}
                    >
                        Browse Content
                    </Link>
                </div>
            )}
        </motion.div>
    );
};

export default Library;
