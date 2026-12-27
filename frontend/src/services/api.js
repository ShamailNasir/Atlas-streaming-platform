import axios from 'axios';

// Catalog and account functions share the production origin.
const api = axios.create({ baseURL: '/api', timeout: 15000 });

// Keep account tokens on the account service, even when the catalog is offline.
export const accountApi = axios.create({
    baseURL: import.meta.env.VITE_AUTH_API_URL || (import.meta.env.PROD ? '/api' : import.meta.env.VITE_API_URL || 'http://localhost:8000'),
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
    home: '/catalog?action=home',
    search: '/catalog?action=search',
    details: (id, type, weights) => '/catalog?' + new URLSearchParams({
        action: 'details', id, media_type: type || 'movie', ...weights,
    }),
    tvSeason: (id, season) => '/catalog?' + new URLSearchParams({ action: 'season', id, season }),
    discover: '/catalog?action=discover',
    genres: '/catalog?action=genres',
};

export default api;
