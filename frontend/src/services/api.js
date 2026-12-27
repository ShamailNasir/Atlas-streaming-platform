import axios from 'axios';

// Create an Axios instance pointing to our FastAPI backend
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000', // Matches your uvicorn address during development
    headers: {
        'Content-Type': 'application/json',
    },
});

// Keep account tokens on the account service, even when the catalog is offline.
export const accountApi = axios.create({
    baseURL: import.meta.env.VITE_AUTH_API_URL || (import.meta.env.PROD ? '/api' : api.defaults.baseURL),
    timeout: 15000,
});

accountApi.interceptors.request.use((config) => {
    const token = localStorage.getItem('atlas_auth_token');
    if (token && !['/auth/login', '/auth/register'].includes(config.url)) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

accountApi.interceptors.response.use(
    response => {
        if (!response.data || typeof response.data !== 'object') {
            return Promise.reject(new Error('Invalid account service response'));
        }
        return response;
    },
    error => {
        const token = localStorage.getItem('atlas_auth_token');
        if (error.response?.status === 401 && token &&
            error.config?.headers?.Authorization === `Bearer ${token}`) {
            localStorage.removeItem('atlas_auth_token');
            localStorage.removeItem('atlas_auth_user');
            window.location.href = '/login';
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
