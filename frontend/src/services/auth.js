import { accountApi as api } from './api';

const TOKEN_KEY = 'atlas_auth_token';
const USER_KEY = 'atlas_auth_user';

const authService = {
    /**
     * Register a new user account.
     */
    async register(username, email, password) {
        const response = await api.post('/auth/register', { username, email: email.trim(), password });
        const { token, user } = response.data;
        if (!token || !user?.id) throw new Error('Invalid sign-in response');
        localStorage.setItem(TOKEN_KEY, token);
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        return { token, user };
    },

    /**
     * Login with email and password.
     */
    async login(email, password) {
        const response = await api.post('/auth/login', { email: email.trim(), password });
        const { token, user } = response.data;
        if (!token || !user?.id) throw new Error('Invalid sign-in response');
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
     * Gather local preferences (theme, algorithm weights) and push them to /auth/me.
     * Optionally takes a specific theme override.
     */
    async syncPreferencesToServer(themeOverride) {
        if (!this.isAuthenticated()) return;
        const theme = themeOverride || localStorage.getItem('atlas_theme') || 'abyss';
        const alpha = parseFloat(localStorage.getItem('recsys_alpha') || '0.3');
        const beta = parseFloat(localStorage.getItem('recsys_beta') || '0.7');
        
        let uiPrefs = {};
        try {
            uiPrefs = JSON.parse(localStorage.getItem('atlas_ui_prefs') || '{}');
        } catch (e) {
            // Ignore
        }

        const preferences = {
            theme,
            recsys_alpha: alpha,
            recsys_beta: beta,
            ui_prefs: uiPrefs
        };

        return await this.updateProfile({ preferences });
    },

    /**
     * Apply the user's saved preferences (theme, algorithm weights) to localStorage and DOM.
     */
    applyPreferences(user) {
        if (!user || !user.preferences) return;
        const prefs = user.preferences;
        
        if (prefs.theme) {
            localStorage.setItem('atlas_theme', prefs.theme);
            document.documentElement.setAttribute('data-theme', prefs.theme);
        }
        if (prefs.recsys_alpha !== undefined) {
            localStorage.setItem('recsys_alpha', prefs.recsys_alpha);
        }
        if (prefs.recsys_beta !== undefined) {
            localStorage.setItem('recsys_beta', prefs.recsys_beta);
        }
        if (prefs.ui_prefs) {
            localStorage.setItem('atlas_ui_prefs', JSON.stringify(prefs.ui_prefs));
            const uiPrefs = prefs.ui_prefs;
            if (uiPrefs.blur) document.documentElement.style.setProperty('--card-blur', uiPrefs.blur);
            if (uiPrefs.opacity) document.documentElement.style.setProperty('--card-bg-opacity', uiPrefs.opacity);
            if (uiPrefs.radius) document.documentElement.style.setProperty('--border-radius', uiPrefs.radius);
        }

        // Emit an event so that components (like Settings) know they should reload local settings
        window.dispatchEvent(new Event('preferencesUpdated'));
    },

    /**
     * Sync the local library to the server.
     */
    async syncLibraryToServer() {
        const library = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
        await api.put('/auth/library', { liked_movie_ids: library });
    },

    /**
     * Fetch the library from the server and overwrite local storage.
     */
    async fetchLibraryFromServer() {
        const response = await api.get('/auth/library');
        const serverLibrary = response.data.liked_movie_ids || [];
        localStorage.setItem('nova_liked_movies', JSON.stringify(serverLibrary));
        return serverLibrary;
    },

    /**
     * Merge the guest library with the server library on login/register.
     */
    async mergeAndSyncLibraryOnLogin() {
        try {
            const response = await api.get('/auth/library');
            const serverLibrary = response.data.liked_movie_ids || [];
            const localLibrary = JSON.parse(localStorage.getItem('nova_liked_movies') || '[]');
            
            // Merge: server wins for existing, keep local additions
            const merged = new Map();
            const identity = m => (m.media_type || 'movie') + ':' + m.id;
            serverLibrary.forEach(m => merged.set(identity(m), m));
            localLibrary.forEach(m => { if (!merged.has(identity(m))) merged.set(identity(m), m); });
            const finalLibrary = Array.from(merged.values());
            
            // Save locally and sync to server
            localStorage.setItem('nova_liked_movies', JSON.stringify(finalLibrary));
            await api.put('/auth/library', { liked_movie_ids: finalLibrary });
            return finalLibrary;
        } catch (e) {
            console.error('Failed to merge library on login:', e);
            throw e;
        }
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
            const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
            return payload.exp * 1000 > Date.now();
        } catch {
            return false;
        }
    }
};

export default authService;
