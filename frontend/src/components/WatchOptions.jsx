import React, { useState } from 'react';

const modes = { flatrate: 'Subscription', free: 'Free', ads: 'With ads', rent: 'Rent', buy: 'Buy' };

export default function WatchOptions({ movie, season, episode, seasonData }) {
    const [country, setCountry] = useState(() => localStorage.getItem('atlas_region') ||
        new Intl.Locale(navigator.language).region || 'US');
    const regions = new Intl.DisplayNames(['en'], { type: 'region' });
    const seasonReady = seasonData?.season_number === season;
    const providers = seasonReady ? seasonData.providers : movie.providers;
    const offers = providers?.[country];
    const episodeTitle = seasonReady && seasonData.episodes.find(item => item.episode_number === episode)?.name;
    const countries = [...new Set([country, 'PK', 'US', 'GB', 'IN', ...Object.keys(providers || {})])]
        .filter(code => /^[A-Z]{2}$/.test(code)).sort((a,b) => regions.of(a).localeCompare(regions.of(b)));
    const [previewIndex, setPreviewIndex] = useState(0);
    const previews = movie.previews || [];
    const preview = previews[previewIndex];
    const video = movie.fullFilm || preview?.key || movie.trailer;
    const languages = new Intl.DisplayNames(['en'], { type: 'language' });
    const label = item => item.type + (/^[a-z]{2}$/.test(item.language) ? ' · ' + languages.of(item.language) : '');
    const videoTitle = movie.fullFilm ? 'Full film' : preview ? label(preview) : 'Trailer';
    const tv = movie.media_type === 'tv';
    const link = 'https://www.themoviedb.org/' + (tv ? 'tv/' : 'movie/') + movie.id + '/watch?locale=' + country;
    const groups = Object.keys(modes).filter(key => offers?.[key]?.length);
    return (
        <section id="watch-options" className="mb-14 scroll-mt-8 max-w-5xl">
            <div className="flex flex-wrap gap-4 items-center justify-between mb-5">
                <h2 className="text-xl font-semibold">{movie.fullFilm ? 'Full film · Blender Studio' : 'Where to watch'}</h2>
                {!movie.fullFilm && <select aria-label="Viewing country" value={country} className="rounded-xl bg-neutral-900 px-4 py-2 border border-white/20"
                    onChange={e => { setCountry(e.target.value); localStorage.setItem('atlas_region', e.target.value); }}>
                    {countries.map(code => <option key={code} value={code}>{regions.of(code)}</option>)}
                </select>}
            </div>
            {!movie.fullFilm && <div className="rounded-2xl border border-white/10 bg-white/5 p-6 mb-6">
                {tv && <p className="text-sm mb-4">Season {season} &middot; Episode {episode}{episodeTitle && ' · ' + episodeTitle}
                    <span className="block text-xs text-gray-400 mt-2">
                        {seasonReady ? 'Listings for this season' : 'Series listings'} &middot; Individual episodes may vary.
                    </span>
                </p>}
                {groups.length ? groups.map(key => (
                    <div className="flex flex-wrap items-center gap-3 mb-4" key={key}>
                        <span className="text-sm text-gray-300 w-28">{modes[key]}</span>
                        {offers[key].map(p => <span key={p.provider_id} className="inline-flex items-center gap-2 text-sm">
                            {p.logo_path && <img alt="" src={'https://image.tmdb.org/t/p/w92' + p.logo_path} className="w-8 h-8 rounded-lg" />}
                            {p.provider_name}
                        </span>)}
                    </div>
                )) : <p className="mb-4 text-gray-300">No confirmed listings for {regions.of(country)}. Check the provider page or select another country.</p>}
                <a href={link} target="_blank" rel="noopener noreferrer" className="inline-block bg-white text-black px-5 py-3 rounded-full font-semibold">Check availability on TMDB ↗</a>
                <p className="mt-4 text-xs text-gray-400">Availability by JustWatch. HD quality depends on the provider, plan and device.</p>
            </div>}
            {video && <>
                {!movie.fullFilm && <div className="flex flex-wrap items-center gap-4 justify-between mb-3">
                    <h3 className="font-semibold">{videoTitle}</h3>
                    {previews.length > 1 && <select aria-label="Choose another preview" value={previewIndex}
                        className="rounded-lg bg-neutral-900 px-3 py-2 border border-white/20 text-sm"
                        onChange={event => setPreviewIndex(Number(event.target.value))}>
                        {previews.map((item, i) => <option value={i} key={item.key}>{i + 1}. {label(item)}</option>)}
                    </select>}
                </div>}
                <iframe key={video} title={movie.title + ' ' + videoTitle} loading="lazy"
                    src={'https://www.youtube-nocookie.com/embed/' + video + '?rel=0'}
                    referrerPolicy="strict-origin-when-cross-origin" allowFullScreen
                    allow="encrypted-media; picture-in-picture; fullscreen"
                    className="aspect-video w-full rounded-2xl bg-black" />
                <a className="inline-block py-4 underline underline-offset-4" target="_blank" rel="noopener noreferrer"
                    href={'https://www.youtube.com/watch?v=' + video}>Open {movie.fullFilm ? 'full film' : 'preview'} on YouTube ↗</a>
            </>}
            <p className="text-xs text-gray-400">This product uses the TMDB API but is not endorsed or certified by TMDB.</p>
        </section>
    );
}
