import axios from 'axios';

// Create an Axios instance pointing to our FastAPI backend
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000', // Matches your uvicorn address during development
    headers: {
        'Content-Type': 'application/json',
    },
});

// ── JWT Interceptor ──
// Automatically attach the auth token to every outgoing request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('atlas_auth_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// ── Response Interceptor ──
// If we get a 401, the token is expired — clear auth state
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Only clear if we actually had a token (avoid clearing during login attempts)
            const hadToken = localStorage.getItem('atlas_auth_token');
            if (hadToken && !error.config.url?.includes('/auth/login')) {
                localStorage.removeItem('atlas_auth_token');
                localStorage.removeItem('atlas_auth_user');
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export const endpoints = {
    home: '/catalog/home', // Now accepts POST
    search: '/catalog/search',
    hybridRecommendation: '/recommend/hybrid',
    details: (tmdbId, type) => type ? `/catalog/details/${tmdbId}?media_type=${type}` : `/catalog/details/${tmdbId}`,
    streams: (imdbId) => `/streams/${imdbId}`,
    torrentStreams: (imdbId) => `/streams/torrentio/movie/${imdbId}`,
    torrentStreamsTv: (imdbId, season, episode) => `/streams/torrentio/tv/${imdbId}/${season}/${episode}`,
    tvSeason: (tmdbId, seasonNum) => `/catalog/tv/${tmdbId}/season/${seasonNum}`,
    discover: '/catalog/discover',
    genres: '/catalog/genres',
};

export default api;
