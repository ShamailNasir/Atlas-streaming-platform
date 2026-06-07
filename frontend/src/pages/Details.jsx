import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import api, { endpoints } from '../services/api';
import MovieCard from '../components/MovieCard';
import { ArrowLeft, Plus, Check, ChevronLeft, ChevronRight, Play, Lightbulb, Tv, Film, Calendar, Clock, Star } from 'lucide-react';

/* ───────────────────── Stream Player (Enhanced) ───────────────────── */
const StreamPlayer = ({ imdbId, tmdbId, mediaType, season, episode, isAnime, isKdrama }) => {
    const streamType = isAnime ? 'anime' : isKdrama ? 'kdrama' : 'general';
    
    const [server, setServer] = useState(() => localStorage.getItem(`atlas_preferred_server_${streamType}`) || 'vidlink');
    const [loading, setLoading] = useState(true);
    const [lightsOff, setLightsOff] = useState(() => localStorage.getItem('atlas_lights_off') === 'true');
    const [audioMode, setAudioMode] = useState(() => localStorage.getItem(`atlas_audio_mode_${streamType}`) || 'sub');
    const [serverTab, setServerTab] = useState('all');
    const [torrents, setTorrents] = useState([]);
    const [torrentsLoading, setTorrentsLoading] = useState(false);

    // Persist preferences to localStorage per stream type
    const updateServer = (s) => { setServer(s); localStorage.setItem(`atlas_preferred_server_${streamType}`, s); setLoading(true); };
    const updateAudioMode = (m) => { setAudioMode(m); localStorage.setItem(`atlas_audio_mode_${streamType}`, m); };
    const toggleLights = () => { setLightsOff(prev => { const next = !prev; localStorage.setItem('atlas_lights_off', next); return next; }); };

    const isTv = mediaType === 'tv';
    const s = season || 1;
    const e = episode || 1;

    // Fetch torrents when tab selected
    useEffect(() => {
        if (serverTab === 'torrent' && imdbId) {
            setTorrentsLoading(true);
            const url = isTv
                ? endpoints.torrentStreamsTv(imdbId, s, e)
                : endpoints.torrentStreams(imdbId);
            api.get(url).then(res => {
                setTorrents(res.data.streams || []);
            }).catch(() => setTorrents([])).finally(() => setTorrentsLoading(false));
        }
    }, [serverTab, imdbId, isTv, s, e]);

    if (!imdbId && !tmdbId) return null;
    const generalServers = isTv ? [
        { id: 'vidlink', name: 'VidLink HD', cat: 'general', url: `https://vidlink.pro/tv/${tmdbId}/${s}/${e}?primaryColor=8b5cf6&secondaryColor=0f0f0f&autoplay=true&title=false` },
        { id: 'vidsrc', name: 'VidSrc', cat: 'general', url: `https://vidsrc.vip/embed/tv/${tmdbId}/${s}/${e}` },
        { id: 'embedsu', name: 'Embedsu', cat: 'general', url: `https://embed.su/embed/tv/${tmdbId}/${s}/${e}` },
        { id: 'autoembed', name: 'AutoEmbed', cat: 'general', url: `https://autoembed.co/tv/tmdb/${tmdbId}?s=${s}&e=${e}` },
        { id: 'multiembed', name: 'MultiEmbed', cat: 'general', url: `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1&s=${s}&e=${e}` },
        { id: 'smashystream', name: 'SmashyStream', cat: 'general', url: `https://player.smashy.stream/tv/${tmdbId}?s=${s}&e=${e}` },
        { id: '2embed', name: '2Embed', cat: 'general', url: `https://www.2embed.cc/embedtv/${tmdbId}&s=${s}&e=${e}` },
        { id: 'moviesapi', name: 'MoviesAPI', cat: 'general', url: `https://moviesapi.club/tv/${tmdbId}-${s}-${e}` },
        { id: 'nontongo', name: 'NontonGo', cat: 'asian', url: `https://www.nontongo.win/embed/tv/${tmdbId}/${s}/${e}` },
    ] : [
        { id: 'vidlink', name: 'VidLink HD', cat: 'general', url: `https://vidlink.pro/movie/${tmdbId}?primaryColor=8b5cf6&secondaryColor=0f0f0f&autoplay=true&title=false` },
        { id: 'vidsrc', name: 'VidSrc', cat: 'general', url: `https://vidsrc.vip/embed/movie/${tmdbId}` },
        { id: 'embedsu', name: 'Embedsu', cat: 'general', url: `https://embed.su/embed/movie/${tmdbId}` },
        { id: 'autoembed', name: 'AutoEmbed', cat: 'general', url: `https://autoembed.co/movie/tmdb/${tmdbId}` },
        { id: 'multiembed', name: 'MultiEmbed', cat: 'general', url: `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1` },
        { id: 'smashystream', name: 'SmashyStream', cat: 'general', url: `https://player.smashy.stream/movie/${tmdbId}` },
        { id: '2embed', name: '2Embed', cat: 'general', url: `https://www.2embed.cc/embed/${tmdbId}` },
        { id: 'moviesapi', name: 'MoviesAPI', cat: 'general', url: `https://moviesapi.club/movie/${tmdbId}` },
        { id: 'nontongo', name: 'NontonGo', cat: 'asian', url: `https://www.nontongo.win/embed/movie/${tmdbId}` },
    ];

    // Anime servers with sub/dub support
    const animeServers = isTv ? [
        { id: '2anime-sub', name: '2Anime (Sub)', cat: 'anime', url: `https://2anime.xyz/embed/${tmdbId}-sub/${s}/${e}` },
        { id: '2anime-dub', name: '2Anime (Dub)', cat: 'anime', url: `https://2anime.xyz/embed/${tmdbId}-dub/${s}/${e}` },
    ] : [];

    const allServers = [...generalServers, ...animeServers];
    const filteredServers = serverTab === 'anime' ? allServers.filter(sv => sv.cat === 'anime' || sv.cat === 'asian')
        : serverTab === 'all' ? allServers.filter(sv => sv.cat !== 'anime' || isAnime)
        : allServers;
    
    // Fallback if saved server is invalid for current media
    const activeServer = allServers.some(sv => sv.id === server) ? server : allServers[0]?.id;
    const activeUrl = allServers.find(sv => sv.id === activeServer)?.url;

    const tabStyle = (active) => ({
        backgroundColor: active ? 'rgba(255,255,255,0.1)' : 'transparent',
        color: active ? 'var(--accent-1)' : 'var(--text-secondary)',
        borderColor: active ? 'var(--accent-1)' : 'transparent'
    });

    return (
        <>
            <div className={`fixed inset-0 bg-black transition-all duration-1000 z-40 ${lightsOff ? 'opacity-95 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} onClick={() => setLightsOff(false)} />
            <div className={`mb-20 w-full max-w-6xl mx-auto transition-all duration-500 ${lightsOff ? 'relative z-50 scale-105' : 'relative z-0'}`}>
                <div className="flex flex-col items-center gap-4 mb-6">
                    <div className="flex items-center gap-6">
                        <h3 className="uppercase tracking-widest text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)', opacity: 0.8 }}>
                            <Play className="w-4 h-4 fill-current" style={{ color: 'var(--accent-1)' }} />
                            {isTv ? `S${s} · E${e}` : 'Now Streaming'}
                            {isAnime && <span className="text-pink-400 ml-2">🎌 Anime</span>}
                            {isKdrama && <span className="text-blue-400 ml-2">🇰🇷 K-Drama</span>}
                        </h3>
                        <button onClick={toggleLights} className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider transition-colors ${lightsOff ? 'text-yellow-400' : 'hover:text-white'}`} style={!lightsOff ? { color: 'var(--text-secondary)' } : {}}>
                            <Lightbulb className={`w-4 h-4 ${lightsOff ? 'fill-current' : ''}`} />
                            {lightsOff ? 'Lights On' : 'Lights Off'}
                        </button>
                    </div>

                    {/* Sub/Dub Toggle for Anime */}
                    {isAnime && isTv && (
                        <div className="flex items-center gap-1 rounded-full p-1 border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-card)' }}>
                            {['sub', 'dub'].map(mode => (
                                <button key={mode} onClick={() => { updateAudioMode(mode); updateServer(mode === 'sub' ? '2anime-sub' : '2anime-dub'); }}
                                    className="px-5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all"
                                    style={audioMode === mode ? { background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', color: '#fff' } : { color: 'var(--text-secondary)' }}>
                                    {mode === 'sub' ? '🇯🇵 Sub' : '🇬🇧 Dub'}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Server Category Tabs */}
                    <div className="flex gap-1 rounded-xl p-1 border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-secondary)' }}>
                        {['all', ...(isAnime ? ['anime'] : []), 'torrent'].map(tab => (
                            <button key={tab} onClick={() => setServerTab(tab)}
                                className="px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border-b-2"
                                style={tabStyle(serverTab === tab)}>
                                {tab === 'all' ? '📺 Servers' : tab === 'anime' ? '🎌 Anime' : '🧲 Torrents'}
                            </button>
                        ))}
                    </div>

                    {/* Server Buttons */}
                    {serverTab !== 'torrent' && (
                        <div className="flex flex-wrap justify-center gap-2">
                            {filteredServers.map(sv => (
                                <button key={sv.id} onClick={() => updateServer(sv.id)}
                                    className="flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all duration-300 transform hover:scale-105 border"
                                    style={activeServer === sv.id ? {
                                        background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))',
                                        color: '#fff',
                                        borderColor: 'transparent',
                                        boxShadow: `0 0 15px var(--glow-color)`
                                    } : {
                                        backgroundColor: 'color-mix(in srgb, var(--bg-card) 90%, transparent)',
                                        color: 'var(--text-secondary)',
                                        borderColor: 'var(--border-subtle)'
                                    }}>
                                    <Play className="w-3 h-3" style={{ fill: activeServer === sv.id ? '#fff' : 'currentColor' }} />
                                    {sv.name}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Video Player or Torrent List */}
                {serverTab === 'torrent' ? (
                    <div className="rounded-xl border p-6 max-h-[500px] overflow-y-auto" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}>
                        <h4 className="text-white font-bold uppercase tracking-wider text-sm mb-4 flex items-center gap-2">🧲 Torrent Streams {torrents.length > 0 && <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-card)', color: 'var(--text-secondary)' }}>{torrents.length}</span>}</h4>
                        {torrentsLoading ? (
                            <div className="flex items-center justify-center py-12"><div className="w-8 h-8 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: 'var(--accent-1)', borderTopColor: 'transparent' }} /></div>
                        ) : torrents.length > 0 ? (
                            <div className="space-y-2">
                                {torrents.map((t, i) => (
                                    <a key={i} href={t.magnet || t.url || '#'} target="_blank" rel="noopener noreferrer"
                                        className="flex items-center justify-between p-3 rounded-lg border transition-all hover:bg-white/5 group" style={{ borderColor: 'var(--border-subtle)' }}>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm text-white font-medium truncate">{t.title}</p>
                                            <div className="flex items-center gap-3 mt-1">
                                                {t.quality && t.quality !== 'Unknown' && <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ backgroundColor: t.quality.includes('2160') || t.quality.includes('4K') ? 'rgba(168,85,247,0.3)' : t.quality.includes('1080') ? 'rgba(34,197,94,0.3)' : 'rgba(234,179,8,0.3)', color: t.quality.includes('2160') || t.quality.includes('4K') ? '#c084fc' : t.quality.includes('1080') ? '#4ade80' : '#facc15' }}>{t.quality}</span>}
                                                {t.size && <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>💾 {t.size}</span>}
                                                {t.seeds > 0 && <span className="text-[10px] text-green-400">👤 {t.seeds}</span>}
                                            </div>
                                        </div>
                                        <span className="text-xs font-bold px-3 py-1.5 rounded-lg transition-all group-hover:scale-105" style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', color: '#fff' }}>🧲 Open</span>
                                    </a>
                                ))}
                            </div>
                        ) : (
                            <p className="text-center py-8" style={{ color: 'var(--text-secondary)' }}>No torrent streams found. Try a different title.</p>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border shadow-2xl shadow-black/50" style={{ borderColor: 'var(--border-subtle)' }}>
                            {loading && (<div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 z-0"><div className="w-12 h-12 border-4 border-green-500/30 border-t-green-500 rounded-full animate-spin mb-4" /><p className="text-gray-500 text-xs uppercase tracking-widest animate-pulse">Connecting to Server...</p></div>)}
                            <iframe key={`${server}-${s}-${e}`} src={activeUrl} title="Player" className="w-full h-full relative z-10" frameBorder="0" allowFullScreen allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" onLoad={() => setLoading(false)} />
                        </div>
                        <p className={`text-xs text-gray-600 mt-4 text-center transition-opacity ${lightsOff ? 'opacity-0' : 'opacity-100'}`}>* If the player fails, try switching servers. Use an AdBlocker for best experience.</p>
                    </>
                )}
            </div>
        </>
    );
};

/* ───────────────────── Episode Card ───────────────────── */
const EpisodeCard = ({ ep, isActive, onClick }) => {
    const still = ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : null;
    return (
        <button
            onClick={onClick}
            className={`w-full flex gap-4 p-4 rounded-xl text-left transition-all duration-300 group border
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
            <div className="relative flex-shrink-0 w-40 aspect-video rounded-lg overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)' }}>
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
            <div className="flex-1 min-w-0 py-1">
                <div className="flex items-center gap-2 mb-1">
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
const SeasonEpisodePicker = ({ tmdbId, seasons, onEpisodeSelect, activeSeason, activeEpisode }) => {
    const [selectedSeason, setSelectedSeason] = useState(activeSeason || 1);
    const [episodes, setEpisodes] = useState([]);
    const [loadingEps, setLoadingEps] = useState(false);
    const seasonRef = useRef(null);

    // Filter out "Specials" (season 0) unless it's the only season
    const displaySeasons = seasons?.filter(s => s.season_number > 0) || [];
    if (displaySeasons.length === 0 && seasons?.length > 0) {
        displaySeasons.push(seasons[0]);
    }

    useEffect(() => {
        const fetchEpisodes = async () => {
            setLoadingEps(true);
            try {
                const res = await api.get(endpoints.tvSeason(tmdbId, selectedSeason));
                setEpisodes(res.data.episodes || []);
            } catch (err) {
                console.error('Failed to fetch season', err);
                setEpisodes([]);
            } finally {
                setLoadingEps(false);
            }
        };
        if (tmdbId && selectedSeason >= 0) {
            fetchEpisodes();
        }
    }, [tmdbId, selectedSeason]);

    const handleSeasonClick = (num) => {
        setSelectedSeason(num);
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
                            ep={ep}
                            isActive={activeSeason === selectedSeason && activeEpisode === ep.episode_number}
                            onClick={() => handleEpisodeClick(ep)}
                        />
                    ))}
                    {episodes.length === 0 && (
                        <p className="text-sm text-center py-8" style={{ color: 'var(--text-secondary)' }}>No episodes found for this season.</p>
                    )}
                </div>
            )}
        </div>
    );
};

/* ───────────────────── Details Page ───────────────────── */
const Details = () => {
    const { id } = useParams();
    const location = useLocation();
    const queryParams = new URLSearchParams(location.search);
    const mediaTypeParam = queryParams.get('type');

    const [movie, setMovie] = useState(null);
    const [recommendations, setRecommendations] = useState([]);
    const [recSource, setRecSource] = useState('');
    const [loading, setLoading] = useState(true);
    const [liked, setLiked] = useState(false);

    // TV Episode state
    const [activeSeason, setActiveSeason] = useState(1);
    const [activeEpisode, setActiveEpisode] = useState(1);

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
        const fetchDetails = async () => {
            setLoading(true);
            setActiveSeason(1);
            setActiveEpisode(1);
            try {
                const detailsRes = await api.get(endpoints.details(id, mediaTypeParam));
                const detailsData = detailsRes.data;
                setMovie(detailsData);

                if (detailsData.hybrid_available) {
                    try {
                        const { alpha, beta } = getWeights();
                        const requestBody = {
                            title: detailsData.title,
                            tmdb_id: detailsData.id,
                            limit: 20,
                            alpha,
                            beta,
                            movie_details: {
                                title: detailsData.title,
                                overview: detailsData.overview,
                                genres: detailsData.genres,
                                release_date: detailsData.release_date,
                                cast: detailsData.credits?.cast?.slice(0, 5).map(c => c.name).join(' '),
                                keywords: detailsData.keywords ? detailsData.keywords.results?.map(k => k.name).join(' ') : '',
                                original_language: detailsData.original_language
                            }
                        };
                        const recRes = await api.post(endpoints.hybridRecommendation, requestBody);
                        setRecommendations(recRes.data.results);
                        setRecSource(`Hybrid (α=${alpha}, β=${beta})`);
                    } catch (recErr) {
                        setRecommendations(detailsData.recommendations?.results || []);
                        setRecSource('TMDB (Hybrid Error)');
                    }
                } else {
                    setRecommendations(detailsData.recommendations?.results || []);
                    setRecSource('TMDB (Standard)');
                }
            } catch (err) {
                console.error("Failed to load details", err);
            } finally {
                setLoading(false);
            }
        };
        fetchDetails();
    }, [id, mediaTypeParam]);

    useEffect(() => {
        const checkLiked = () => {
            const likedMovies = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
            if (movie) {
                setLiked(likedMovies.some(m => m.id === movie.id));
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
            newLikes = likedMovies.filter(m => m.id !== movie.id);
        } else {
            newLikes = [...likedMovies, {
                id: movie.id,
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
            rowRef.current.scrollBy({ left: offset, behavior: 'smooth' });
        }
    };

    const handleEpisodeSelect = (season, episode) => {
        setActiveSeason(season);
        setActiveEpisode(episode);
        // Scroll to player
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    if (loading) return (
        <div className="h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <div className="flex flex-col items-center gap-4">
                <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--accent-1)', borderTopColor: 'transparent' }}></div>
                <p className="text-sm uppercase tracking-widest animate-pulse" style={{ color: 'var(--text-secondary)' }}>Loading...</p>
            </div>
        </div>
    );

    if (!movie) return <div className="h-screen bg-black text-white font-sans flex items-center justify-center">Movie not found</div>;

    const isTv = movie.media_type === 'tv';
    const genreIds = movie.genres?.map(g => g.id) || [];
    const isAnime = movie.original_language === 'ja' && (genreIds.includes(16) || movie.genres?.some(g => g.name === 'Animation'));
    const isKdrama = movie.original_language === 'ko' && isTv;
    const backdropUrl = movie.backdrop_path ? `https://image.tmdb.org/t/p/original${movie.backdrop_path}` : '';
    const releaseYear = movie.release_date ? new Date(movie.release_date).getFullYear() : 'N/A';
    const runtimeStr = movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : '';

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="relative w-screen max-w-[100vw] min-h-screen text-white font-sans overflow-x-hidden" style={{ backgroundColor: 'var(--bg-primary)' }}>
            {/* BACKDROP */}
            <div className="fixed inset-0 z-0">
                <img src={backdropUrl} alt={movie.title} className="w-full h-full object-cover opacity-60" onError={(e) => { e.target.style.display = 'none'; }} />
                <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 h-full bg-gradient-to-t from-black via-transparent to-transparent" />
            </div>

            {/* NAVIGATION */}
            <div className="absolute top-8 left-32 z-50">
                <Link to="/" className="text-white/60 hover:text-white uppercase tracking-[0.2em] text-xs font-bold transition-all hover:tracking-[0.3em] flex items-center gap-2">
                    <ArrowLeft className="w-4 h-4" /> Back to Home
                </Link>
            </div>

            {/* SCROLLABLE CONTENT */}
            <div className="relative z-10 flex flex-col pt-[15vh] px-10 md:px-32 pb-24 max-w-[100vw]">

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

                    <h1 className="text-6xl md:text-8xl font-thin tracking-tighter text-white drop-shadow-2xl leading-none mb-4">
                        {movie.title}
                    </h1>

                    <div className="flex flex-wrap items-center gap-4 text-sm uppercase tracking-widest text-gray-300 font-medium h-8">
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

                    <div className="flex items-center gap-6 mb-10">
                        <button
                            onClick={toggleLike}
                            className={`h-14 px-8 rounded-full border flex items-center gap-3 transition-all uppercase tracking-widest text-sm font-bold backdrop-blur-md shadow-lg ${liked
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

                {/* STREAM PLAYER */}
                <StreamPlayer
                    imdbId={movie.imdb_id || movie.external_ids?.imdb_id}
                    tmdbId={movie.id}
                    mediaType={movie.media_type || 'movie'}
                    season={activeSeason}
                    episode={activeEpisode}
                    isAnime={isAnime}
                    isKdrama={isKdrama}
                    poster={movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : null}
                />

                {/* SEASON / EPISODE PICKER (TV only) */}
                {isTv && movie.seasons && movie.seasons.length > 0 && (
                    <SeasonEpisodePicker
                        tmdbId={movie.id}
                        seasons={movie.seasons}
                        onEpisodeSelect={handleEpisodeSelect}
                        activeSeason={activeSeason}
                        activeEpisode={activeEpisode}
                    />
                )}

                {/* RECOMMENDATIONS */}
                <div className="w-full">
                    <div className="flex items-center gap-4 mb-6 opacity-80">
                        <span className="uppercase tracking-[0.15em] text-xs font-bold text-gray-300">Related Content</span>
                        <span className="text-xs text-gray-400 uppercase border border-gray-700 px-3 py-1 rounded bg-black/50 backdrop-blur-sm">
                            {recSource}
                        </span>
                    </div>

                    <div className="relative -ml-4">
                        <button onClick={() => slide(-500)} className="absolute left-0 top-0 bottom-0 z-40 w-12 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-black/80 transition-all rounded-r-xl backdrop-blur-sm border-r border-white/10">
                            <ChevronLeft className="w-8 h-8 text-white drop-shadow-lg" />
                        </button>
                        <button onClick={() => slide(500)} className="absolute right-0 top-0 bottom-0 z-40 w-12 bg-black/30 flex items-center justify-center opacity-100 hover:bg-black/80 transition-all rounded-l-xl backdrop-blur-sm border-l border-white/10">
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
