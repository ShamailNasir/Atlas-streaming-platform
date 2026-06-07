import api from './api';

const TOKEN_KEY = 'atlas_auth_token';
const USER_KEY = 'atlas_auth_user';

const authService = {
    /**
     * Register a new user account.
     */
    async register(username, email, password) {
        const response = await api.post('/auth/register', { username, email, password });
        const { token, user } = response.data;
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        return { token, user };
    },

    /**
     * Login with email and password.
     */
    async login(email, password) {
        const response = await api.post('/auth/login', { email, password });
        const { token, user } = response.data;
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        return { token, user };
    },

    /**
     * Fetch the current user's profile from the server.
     */
    async getProfile() {
        const response = await api.get('/auth/me');
        return response.data;
    },

    /**
     * Update user profile (username, avatar, preferences).
     */
    async updateProfile(data) {
        const response = await api.put('/auth/me', data);
        // Update local cache
        const cached = this.getCachedUser();
        if (cached) {
            const updated = { ...cached, ...data };
            localStorage.setItem(USER_KEY, JSON.stringify(updated));
        }
        return response.data;
    },

    /**
     * Sync the local library to the server.
     */
    async syncLibraryToServer() {
        const library = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
        await api.put('/auth/library', { liked_movie_ids: library });
    },

    /**
     * Fetch the library from the server and merge into local storage.
     */
    async fetchLibraryFromServer() {
        const response = await api.get('/auth/library');
        const serverLibrary = response.data.liked_movie_ids || [];
        if (serverLibrary.length > 0) {
            const localLibrary = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
            // Merge: server wins for existing, keep local additions
            const merged = new Map();
            serverLibrary.forEach(m => merged.set(m.id, m));
            localLibrary.forEach(m => { if (!merged.has(m.id)) merged.set(m.id, m); });
            const finalLibrary = Array.from(merged.values());
            localStorage.setItem('nova_liked_movies', JSON.stringify(finalLibrary));
        }
        return serverLibrary;
    },

    /**
     * Logout — clear all auth data.
     */
    logout() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
    },

    /**
     * Get the stored JWT token.
     */
    getToken() {
        return localStorage.getItem(TOKEN_KEY);
    },

    /**
     * Get the cached user object from localStorage.
     */
    getCachedUser() {
        try {
            const raw = localStorage.getItem(USER_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    },

    /**
     * Check if the user is currently authenticated.
     */
    isAuthenticated() {
        const token = this.getToken();
        if (!token) return false;
        // Basic JWT expiration check (decode payload without verification)
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.exp * 1000 > Date.now();
        } catch {
            return false;
        }
    }
};

export default authService;
