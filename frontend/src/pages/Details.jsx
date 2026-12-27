import { useAccessibility } from '../components/Accessibility';
import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import api, { endpoints } from '../services/api';
import MovieCard from '../components/MovieCard';
import { ArrowLeft, Plus, Check, ChevronLeft, ChevronRight, Play, Tv, Film, Calendar, Clock, Star } from 'lucide-react';

import WatchOptions from '../components/WatchOptions';

function showPlayer() {
    const player = document.getElementById('watch-options');
    if (!player) return;
    const reduceMotion = document.documentElement.classList.contains('atlas-reduce');
    player.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth', block: 'start' });
    player.querySelector('iframe, button:not([disabled])')?.focus({ preventScroll: true });
}

const EpisodeCard = ({ ep, isActive, onClick }) => {
    const still = ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : null;
    return (
        <button
            onClick={onClick}
            aria-pressed={isActive}
            className={`w-full flex flex-col sm:flex-row gap-3 p-3 rounded-xl text-left transition-all duration-300 group border
                ${isActive
                    ? 'backdrop-blur-md'
                    : 'hover:border-white/15 backdrop-blur-sm'
                }`}
            style={isActive ? {
                backgroundColor: 'color-mix(in srgb, var(--accent-1) 15%, var(--bg-card))',
                borderColor: 'color-mix(in srgb, var(--accent-1) 50%, transparent)',
                boxShadow: '0 4px 20px color-mix(in srgb, var(--accent-1) 20%, transparent), inset 0 1px 0 color-mix(in srgb, var(--accent-1) 10%, transparent)'
            } : {
                backgroundColor: 'color-mix(in srgb, var(--bg-card) 70%, transparent)',
                borderColor: 'var(--border-subtle)'
            }}
        >
            {/* Thumbnail */}
            <div className="relative flex-shrink-0 w-20 sm:w-40 self-center aspect-video rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                {still ? (
                    <img src={still} alt={ep.name} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center" style={{ color: 'var(--text-secondary)' }}>
                        <Film className="w-6 h-6" />
                    </div>
                )}
                <div className={`absolute inset-0 flex items-center justify-center bg-black/40 transition-opacity ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                    <Play className="w-8 h-8" style={isActive ? { color: 'var(--accent-1)', fill: 'var(--accent-1)' } : { color: '#fff', fill: '#fff' }} />
                </div>
                {isActive && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 rounded-b-lg" style={{ background: `linear-gradient(90deg, var(--accent-1), var(--accent-2))` }} />
                )}
            </div>
            {/* Info */}
            <div className="flex-1 min-w-0 max-w-full py-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: isActive ? 'var(--accent-1)' : 'var(--text-secondary)' }}>
                        E{ep.episode_number}
                    </span>
                    {ep.runtime && (
                        <span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                            <Clock className="w-3 h-3" /> {ep.runtime}m
                        </span>
                    )}
                    {ep.vote_average > 0 && (
                        <span className="text-xs text-yellow-500 flex items-center gap-1">
                            <Star className="w-3 h-3 fill-current" /> {ep.vote_average.toFixed(1)}
                        </span>
                    )}
                </div>
                <h4 className="text-sm font-semibold truncate" style={{ color: isActive ? 'var(--text-primary)' : 'var(--text-primary)' }}>
                    {ep.name}
                </h4>
                {ep.air_date && (
                    <p className="text-[10px] mt-0.5 flex items-center gap-1" style={{ color: 'var(--text-secondary)' }}>
                        <Calendar className="w-3 h-3" /> {ep.air_date}
                    </p>
                )}
                {ep.overview && (
                    <p className="text-xs mt-1.5 line-clamp-2 leading-relaxed" style={{ color: 'color-mix(in srgb, var(--text-secondary) 80%, var(--text-primary))' }}>{ep.overview}</p>
                )}
            </div>
        </button>
    );
};

/* ───────────────────── Season / Episode Picker ───────────────────── */
const SeasonEpisodePicker = ({ tmdbId, seasons, onEpisodeSelect, activeSeason, activeEpisode, onSeasonLoaded, hideSpoilers }) => {
    const selectedSeason = activeSeason;
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    const [episodes, setEpisodes] = useState([]);
    const [loadingEps, setLoadingEps] = useState(false);
    const seasonRef = useRef(null);

    // Filter out "Specials" (season 0) unless it's the only season
    const displaySeasons = seasons?.filter(s => s.season_number > 0) || [];
    if (displaySeasons.length === 0 && seasons?.length > 0) {
        displaySeasons.push(seasons[0]);
    }

    useEffect(() => {
        const controller = new AbortController();
        setLoadingEps(true);
        setFailed(false);
        setEpisodes([]);
        api.get(endpoints.tvSeason(tmdbId, selectedSeason), { signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return;
                setEpisodes(data.episodes || []);
                onSeasonLoaded(data);
            })
            .catch(() => { if (!controller.signal.aborted) setFailed(true); })
            .finally(() => { if (!controller.signal.aborted) setLoadingEps(false); });
        return () => controller.abort();
    }, [tmdbId, selectedSeason, attempt, onSeasonLoaded]);

    const handleSeasonClick = (num) => {
        if (num !== selectedSeason) onEpisodeSelect(num, 1, false);
    };

    const handleEpisodeClick = (ep) => {
        onEpisodeSelect(selectedSeason, ep.episode_number);
    };

    return (
        <div className="mb-20 w-full">
            <div className="flex items-center gap-3 mb-6">
                <Tv className="w-5 h-5" style={{ color: 'var(--accent-1)' }} />
                <h3 className="uppercase tracking-widest text-sm font-bold" style={{ color: 'var(--text-primary)', opacity: 0.8 }}>Seasons & Episodes</h3>
                <div className="flex-1 h-px ml-2" style={{ background: `linear-gradient(90deg, var(--accent-1), transparent)`, opacity: 0.3 }} />
            </div>

            {/* Season Tabs */}
            <div className="relative mb-6">
                <div ref={seasonRef} className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                    {displaySeasons.map(s => (
                        <button
                            key={s.season_number}
                            onClick={() => handleSeasonClick(s.season_number)}
                            aria-pressed={selectedSeason === s.season_number}
                            className="flex-shrink-0 px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all duration-300 border"
                            style={selectedSeason === s.season_number ? {
                                background: `linear-gradient(135deg, var(--accent-1), var(--accent-2))`,
                                color: '#fff',
                                borderColor: 'transparent',
                                boxShadow: `0 4px 15px color-mix(in srgb, var(--accent-1) 30%, transparent)`
                            } : {
                                backgroundColor: 'color-mix(in srgb, var(--bg-card) 80%, transparent)',
                                color: 'var(--text-secondary)',
                                borderColor: 'var(--border-subtle)'
                            }}
                        >
                            {s.name || `Season ${s.season_number}`}
                            <span className="ml-2 text-[10px] opacity-60">({s.episode_count})</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Episode List */}
            {loadingEps ? (
                <div className="flex items-center justify-center py-16">
                    <div className="w-8 h-8 border-3 rounded-full animate-spin" style={{ borderColor: 'color-mix(in srgb, var(--accent-1) 30%, transparent)', borderTopColor: 'var(--accent-1)' }} />
                </div>
            ) : (
                <div className="flex flex-col gap-2 max-h-[600px] overflow-y-auto pr-2">
                    {episodes.map(ep => (
                        <EpisodeCard
                            key={ep.episode_number}
                            ep={hideSpoilers ? { ...ep, name: 'Episode ' + ep.episode_number, still_path: null, overview: '' } : ep}
                            isActive={activeSeason === selectedSeason && activeEpisode === ep.episode_number}
                            onClick={() => handleEpisodeClick(ep)}
                        />
                    ))}
                    {failed && <button className="py-6 underline" onClick={() => setAttempt(n => n + 1)}>
                        Couldn’t load this season. Try again
                    </button>}
                    {!failed && episodes.length === 0 && (
                        <p className="text-sm text-center py-8" style={{ color: 'var(--text-secondary)' }}>No episodes found for this season.</p>
                    )}
                </div>
            )}
        </div>
    );
};

/* ───────────────────── Details Page ───────────────────── */
function EpisodeTools({ movie, season, episode, episodes, onSelect }) {
    const [status, setStatus] = useState('');
    const index = episodes.findIndex(ep => ep.episode_number === episode);
    const button = 'min-h-10 rounded-lg border border-white/20 px-3 py-2 hover:bg-white/10 disabled:opacity-40';
    const url = new URL('/watch/' + movie.id, window.location.origin);
    url.search = new URLSearchParams({ type: 'tv', season, episode });
    url.hash = 'watch-options';
    useEffect(() => { setStatus(''); }, [episode, season]);
    useEffect(() => {
        if (status !== 'copied') return;
        const timer = setTimeout(() => setStatus(''), 2500);
        return () => clearTimeout(timer);
    }, [status]);
    return <>
        {[-1, 1].map(step => {
            const target = index < 0 ? null : episodes[index + step];
            return <button type="button" key={step} disabled={!target} className={button}
                onClick={() => onSelect(season, target.episode_number, false)}>
                {step < 0 ? 'Previous episode' : 'Next episode'}
            </button>;
        })}
        <button type="button" className={button} aria-live="polite" onClick={async () => {
            try { await navigator.clipboard.writeText(url.href); setStatus('copied'); }
            catch { setStatus('manual'); }
        }}>{status === 'copied' ? 'Copied' : 'Copy episode link'}</button>
        <span className="sr-only" role="status">Season {season}, episode {episode}</span>
        {status === 'manual' && <input aria-label="Episode link" readOnly className="w-full bg-black p-2"
            value={url.href} onFocus={event => event.target.select()} />}
    </>;
}

const Details = () => {
    const { id } = useParams();
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const mediaTypeParam = queryParams.get('type');
    const { prefs } = useAccessibility();
    const [revealed, setRevealed] = useState(false);
    const hideSpoilers = prefs.spoilers && !revealed;
    const requestedSeason = Number(queryParams.get('season'));
    const requestedEpisode = Number(queryParams.get('episode'));

    const [movie, setMovie] = useState(null);
    const [recommendations, setRecommendations] = useState([]);
    const [recSource, setRecSource] = useState('');
    const [loading, setLoading] = useState(true);
    const [liked, setLiked] = useState(false);

    // TV Episode state
    const [activeSeason, setActiveSeason] = useState(1);
    const [activeEpisode, setActiveEpisode] = useState(1);
    const [seasonData, setSeasonData] = useState(null);

    const rowRef = useRef(null);

    const getWeights = () => {
        const savedAlpha = localStorage.getItem('recsys_alpha');
        const savedBeta = localStorage.getItem('recsys_beta');
        return {
            alpha: savedAlpha ? parseFloat(savedAlpha) : 0.3,
            beta: savedBeta ? parseFloat(savedBeta) : 0.7
        };
    };

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true);
        setMovie(null);
        setRevealed(false);
        setSeasonData(null);
        setRecommendations([]);
        setActiveSeason(1);
        setActiveEpisode(1);
        api.get(endpoints.details(id, mediaTypeParam, getWeights()), { signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return;
                const first = data.seasons?.find(season => season.season_number > 0) || data.seasons?.[0];
                const target = data.seasons?.find(s => requestedSeason > 0 && s.season_number === requestedSeason) || first;
                setActiveSeason(target?.season_number ?? 1);
                if (Number.isInteger(requestedEpisode) && requestedEpisode > 0 && requestedEpisode <= target?.episode_count)
                    setActiveEpisode(requestedEpisode);
                setMovie(data);
                setRecommendations(data.recommendations?.results || []);
                setRecSource(data.ranked ? 'Atlas recommendations' : data.source);
            })
            .catch(() => {})
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [id, mediaTypeParam, requestedSeason, requestedEpisode]);

    useEffect(() => {
        if (!movie || loading || location.hash !== '#watch-options') return;
        const request = requestAnimationFrame(showPlayer);
        return () => cancelAnimationFrame(request);
    }, [movie, loading, location.hash]);

    useEffect(() => {
        if (seasonData?.season_number !== activeSeason || !seasonData.episodes?.length) return;
        if (!seasonData.episodes.some(ep => ep.episode_number === activeEpisode)) {
            setActiveEpisode(seasonData.episodes[0].episode_number);
        }
    }, [seasonData, activeSeason, activeEpisode]);

    useEffect(() => {
        const checkLiked = () => {
            const likedMovies = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
            if (movie) {
                setLiked(likedMovies.some(m => m.id === movie.id && (m.media_type || 'movie') === (movie.media_type || 'movie')));
            }
        };
        checkLiked();
        window.addEventListener('libraryUpdated', checkLiked);
        return () => window.removeEventListener('libraryUpdated', checkLiked);
    }, [movie]);

    const toggleLike = () => {
        const likedMovies = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
        let newLikes;
        if (liked) {
            newLikes = likedMovies.filter(m => m.id !== movie.id || (m.media_type || 'movie') !== (movie.media_type || 'movie'));
        } else {
            newLikes = [...likedMovies, {
                id: movie.id,
                media_type: movie.media_type,
                title: movie.title,
                poster_path: movie.poster_path,
                poster_url: movie.poster_url,
                release_date: movie.release_date,
                vote_average: movie.vote_average
            }];
        }
        localStorage.setItem('nova_liked_movies', JSON.stringify(newLikes));
        setLiked(!liked);
        window.dispatchEvent(new Event('libraryUpdated'));
    };

    const slide = (offset) => {
        if (rowRef.current) {
            rowRef.current.scrollBy({ left: offset, behavior: 'auto' });
        }
    };

    const handleEpisodeSelect = (season, episode, scroll = true) => {
        if (season !== activeSeason) setSeasonData(null);
        setActiveSeason(season);
        setActiveEpisode(episode);
        if (scroll) requestAnimationFrame(showPlayer);
    };

    if (loading) return (
        <div className="h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <div className="flex flex-col items-center gap-4">
                <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--accent-1)', borderTopColor: 'transparent' }}></div>
                <p className="text-sm uppercase tracking-widest animate-pulse" style={{ color: 'var(--text-secondary)' }}>Loading...</p>
            </div>
        </div>
    );

    if (!movie) return <div className="h-screen flex flex-col gap-4 items-center justify-center">
        <p>Title information is unavailable.</p>
        <Link to="/search" className="underline">Search for another title</Link>
    </div>;

    const isTv = movie.media_type === 'tv';
    const genreIds = movie.genres?.map(g => g.id) || [];
    const isAnime = movie.original_language === 'ja' && (genreIds.includes(16) || movie.genres?.some(g => g.name === 'Animation'));
    const isKdrama = movie.original_language === 'ko' && isTv;
    const backdropUrl = movie.backdrop_path ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}` : '';
    const releaseYear = movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A';
    const runtimeStr = movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : '';

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="relative w-full min-h-screen text-white font-sans overflow-x-hidden" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* BACKDROP */}
            <div className="fixed inset-0 z-0">
                <img src={backdropUrl} alt={movie.title} className="w-full h-full object-cover opacity-60" onError={(e) => { e.target.style.display = 'none'; }} />
                <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 h-full bg-gradient-to-t from-black via-transparent to-transparent" />
            </div>

            {/* NAVIGATION */}
            <div className="absolute top-8 left-4 sm:left-10 lg:left-24 z-50">
                <Link to="/" className="text-white/60 hover:text-white uppercase tracking-[0.2em] text-xs font-bold transition-all hover:tracking-[0.3em] flex items-center gap-2">
                    <ArrowLeft className="w-4 h-4" /> Back to Home
                </Link>
            </div>

            {/* SCROLLABLE CONTENT */}
            <div className="relative z-10 flex flex-col pt-[max(6rem,12vh)] px-4 sm:px-10 lg:px-24 pb-24">

                {/* TITLE & META */}
                <div className="max-w-4xl mb-12">
                    {/* Media Type Badge */}
                    {(isTv || isAnime || isKdrama) && (
                        <div className="flex items-center gap-2 mb-4 flex-wrap">
                            {isTv && <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest" style={{ backgroundColor: 'color-mix(in srgb, var(--accent-1) 20%, transparent)', borderColor: 'color-mix(in srgb, var(--accent-1) 40%, transparent)', border: '1px solid', color: 'color-mix(in srgb, var(--accent-1) 80%, white)' }}><Tv className="w-3 h-3" /> TV Series</span>}
                            {isAnime && <span className="flex items-center gap-1.5 px-3 py-1 bg-pink-600/30 border border-pink-500/40 rounded-full text-[10px] font-bold uppercase tracking-widest text-pink-300">🎌 Anime</span>}
                            {isKdrama && <span className="flex items-center gap-1.5 px-3 py-1 bg-sky-600/30 border border-sky-500/40 rounded-full text-[10px] font-bold uppercase tracking-widest text-sky-300">🇰🇷 K-Drama</span>}
                            {movie.number_of_seasons && (
                                <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                    {movie.number_of_seasons} Season{movie.number_of_seasons > 1 ? 's' : ''} · {movie.number_of_episodes} Episodes
                                </span>
                            )}
                        </div>
                    )}

                    <h1 className="text-4xl sm:text-6xl lg:text-8xl break-words font-thin tracking-tighter text-white drop-shadow-2xl leading-none mb-4">
                        {movie.title}
                    </h1>

                    <div className="flex flex-wrap items-center gap-4 text-sm uppercase tracking-widest text-gray-300 font-medium min-h-8">
                        <span className="text-green-400 font-bold">{movie.vote_average?.toFixed(1)} Rating</span>
                        <span className="text-gray-600">|</span>
                        <span>{releaseYear}</span>
                        {runtimeStr && (
                            <>
                                <span className="text-gray-600">|</span>
                                <span>{runtimeStr}{isTv ? '/ep' : ''}</span>
                            </>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mt-6 mb-12">
                        {movie.genres?.slice(0, 4).map((genre) => (
                            <span key={genre.id} className="px-3 py-1 bg-white/10 rounded-md text-[10px] md:text-xs uppercase tracking-[0.1em] text-gray-200 backdrop-blur-sm">
                                {genre.name}
                            </span>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mb-8">
                        <button
                            type="button"
                            onClick={showPlayer}
                            aria-controls="watch-options"
                            className="min-h-14 px-3 sm:px-8 rounded-full flex items-center gap-3 uppercase tracking-widest text-sm font-bold bg-white text-black transition-colors hover:bg-gray-200 focus-visible:outline-offset-4"
                        >
                            <Play size={18} fill="currentColor" />
                            {isTv ? `Play S${activeSeason} E${activeEpisode}` : 'Play'}
                        </button>
                        <button
                            onClick={toggleLike}
                            className={`min-h-14 px-3 sm:px-8 rounded-full border flex items-center gap-3 transition-all uppercase tracking-widest text-sm font-bold backdrop-blur-md shadow-lg ${liked
                                ? 'bg-white text-black border-white shadow-[0_0_20px_rgba(255,255,255,0.4)]'
                                : 'bg-white/10 text-white border-white/30 hover:bg-white/20 hover:border-white'
                                }`}
                        >
                            {liked ? <Check className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
                            {liked ? 'In Library' : 'Add to Library'}
                        </button>
                    </div>

                    <p className="text-xl font-light text-gray-300 leading-relaxed drop-shadow-lg opacity-90 max-w-4xl">
                        {movie.overview}
                    </p>
                </div>

                <div id="watch-options" className="scroll-mt-20">
                {/* STREAM PLAYER */}
                {isTv && seasonData?.episodes?.length > 0 && (
                    <div className="mb-4 flex flex-wrap gap-2 items-center text-sm">
                        <label htmlFor="episode-jump" className="text-white/75">Jump to episode</label>
                        <select id="episode-jump" className="min-w-0 max-w-full rounded-lg border border-white/20 bg-zinc-900 p-2 text-white"
                            value={activeEpisode} onChange={e => handleEpisodeSelect(activeSeason, Number(e.target.value), false)}>
                            {seasonData.episodes.map(ep => <option key={ep.episode_number} value={ep.episode_number}>
                                {hideSpoilers ? 'Episode ' + ep.episode_number : ep.episode_number + ' - ' + ep.name}
                            </option>)}
                        </select>
                        <EpisodeTools movie={movie} season={activeSeason} episode={activeEpisode}
                            episodes={seasonData.episodes} onSelect={handleEpisodeSelect} />
                        {prefs.spoilers && <button type="button" className="px-3 py-2 underline"
                            onClick={() => setRevealed(value => !value)}>
                            {revealed ? 'Hide spoilers' : 'Reveal episode details'}
                        </button>}
                    </div>
                )}
                <WatchOptions hideSpoilers={hideSpoilers} key={movie.media_type + movie.id} movie={movie} season={activeSeason} episode={activeEpisode} seasonData={seasonData} />
                </div>

                {/* SEASON / EPISODE PICKER (TV only) */}
                {isTv && movie.seasons && movie.seasons.length > 0 && (
                    <SeasonEpisodePicker
                        key={movie.id}
                        tmdbId={movie.id}
                        seasons={movie.seasons}
                        onEpisodeSelect={handleEpisodeSelect}
                        hideSpoilers={hideSpoilers}
                        onSeasonLoaded={setSeasonData}
                        activeSeason={activeSeason}
                        activeEpisode={activeEpisode}
                    />
                )}

                {/* CAST */}
                {movie.credits?.cast?.length > 0 && (
                    <div className="mb-20">
                        <h3 className="text-white/80 uppercase tracking-widest text-sm font-bold mb-6">Top Cast</h3>
                        <div className="flex gap-6 overflow-x-auto pb-4 scrollbar-hide">
                            {movie.credits.cast.slice(0, 10).map((person) => (
                                <div key={person.id} className="flex-shrink-0 w-32 text-center group/actor">
                                    <div className="w-24 h-24 mx-auto rounded-full overflow-hidden mb-3 border-2 border-white/10 group-hover/actor:border-white transition-colors">
                                        {person.profile_path ? (
                                            <img src={`https://image.tmdb.org/t/p/w185${person.profile_path}`} alt={person.name} className="w-full h-full object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-gray-800 flex items-center justify-center text-xs text-gray-500">N/A</div>
                                        )}
                                    </div>
                                    <p className="text-white text-sm font-medium leading-tight mb-1">{person.name}</p>
                                    <p className="text-gray-500 text-xs italic">{person.character}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* RECOMMENDATIONS */}
                <div className="w-full">
                    <div className="flex flex-wrap items-center gap-4 mb-6 opacity-80">
                        <span className="uppercase tracking-[0.15em] text-xs font-bold text-gray-300">Related Content</span>
                        <span className="text-xs text-gray-400 uppercase border border-gray-700 px-3 py-1 rounded bg-black/50 backdrop-blur-sm">
                            {recSource}
                        </span>
                    </div>

                    <div className="relative -ml-4">
                        <button aria-label="Previous recommendations" onClick={() => slide(-500)} className="absolute left-0 top-0 bottom-0 z-40 w-12 bg-black/30 flex items-center justify-center opacity-0 focus-visible:opacity-100 group-hover:opacity-100 hover:bg-black/80 transition-all rounded-r-xl backdrop-blur-sm border-r border-white/10">
                            <ChevronLeft className="w-8 h-8 text-white drop-shadow-lg" />
                        </button>
                        <button aria-label="More recommendations" onClick={() => slide(500)} className="absolute right-0 top-0 bottom-0 z-40 w-12 bg-black/30 flex items-center justify-center opacity-100 hover:bg-black/80 transition-all rounded-l-xl backdrop-blur-sm border-l border-white/10">
                            <ChevronRight className="w-8 h-8 text-white drop-shadow-lg" />
                        </button>

                        <div ref={rowRef} className="flex gap-5 overflow-x-auto scroll-smooth pb-8 pl-4 max-w-full">
                            {recommendations.length > 0 ? recommendations.map(rec => (
                                <div key={rec.id} className="flex-shrink-0 w-[200px]">
                                    <MovieCard movie={rec} />
                                </div>
                            )) : (
                                <p className="text-gray-500 text-sm">No recommendations available</p>
                            )}
                            <div className="w-24 flex-shrink-0"></div>
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default Details;
