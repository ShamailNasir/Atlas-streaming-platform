import React, { createContext, useState, useEffect, useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Sidebar from './components/Sidebar';

import Home from './pages/Home';
import SearchPage from './pages/SearchPage';
import Details from './pages/Details';
import Settings from './pages/Settings';
import Library from './pages/Library';
import Discover from './pages/Discover';
import Landing from "./pages/Landing";
import LandingA from "./pages/LandingA";
import LandingB from "./pages/LandingB";
import LandingC from "./pages/LandingC";
import Profile from "./pages/Profile";
import Background from './components/Background';
import authService from './services/auth';

// ── Theme Context ──
export const ThemeContext = createContext();

const THEMES = ['abyss', 'obsidian', 'eclipse', 'midnight-blue', 'neon', 'void', 'ocean', 'frost', 'volcano', 'matrix', 'synthwave', 'dracula', 'nord', 'monochrome', 'mocha'];

export const useTheme = () => useContext(ThemeContext);

// ── Auth Context ──
export const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

// ── Protected Route ──
function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    const location = useLocation();

    if (loading) return null; // Still checking auth state
    if (!user) return <Navigate to="/landing" state={{ from: location }} replace />;
    return children;
}

// ── App Layout (with sidebar) ──
function AppLayout() {
    return (
        <>
            <Background />
            <div className="flex min-h-screen text-gray-100 font-sans selection:bg-purple-500 selection:text-white" style={{ backgroundColor: 'transparent' }}>
                <Sidebar />
                <div className="flex-1 ml-20 md:ml-24">
                    <AnimatePresence mode="wait">
                        <Routes>
                            <Route path="/" element={<Home />} />
                            <Route path="/search" element={<SearchPage />} />
                            <Route path="/watch/:id" element={<Details />} />
                            <Route path="/settings" element={<Settings />} />
                            <Route path="/library" element={<Library />} />
                            <Route path="/landing" element={<Landing />} />
                            <Route path="/landing-a" element={<LandingA />} />
                            <Route path="/landing-b" element={<LandingB />} />
                            <Route path="/landing-c" element={<LandingC />} />
                            <Route path="/discover" element={<Discover />} />
                            <Route path="/profile" element={<Profile />} />
                        </Routes>
                    </AnimatePresence>
                </div>
            </div>
        </>
    );
}

function App() {
    const [theme, setTheme] = useState(() => {
        return localStorage.getItem('atlas_theme') || 'abyss';
    });

    // ── Auth State ──
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);

    useEffect(() => {
        // Check if user is already logged in on mount
        const checkAuth = async () => {
            if (authService.isAuthenticated()) {
                try {
                    const profile = await authService.getProfile();
                    setUser(profile);
                    // Sync library from server
                    try { await authService.fetchLibraryFromServer(); } catch (e) { /* non-fatal */ }
                } catch (err) {
                    // Token invalid — clear it
                    authService.logout();
                    setUser(null);
                }
            }
            setAuthLoading(false);
        };
        checkAuth();
    }, []);

    const handleAuthSuccess = (userData) => {
        setUser(userData);
    };

    const handleLogout = () => {
        // Sync library to server before logging out
        authService.syncLibraryToServer().catch(() => { });
        authService.logout();
        setUser(null);
    };

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('atlas_theme', theme);

        // Load custom UI preferences
        try {
            const prefs = JSON.parse(localStorage.getItem('atlas_ui_prefs') || '{}');
            if (prefs.blur) document.documentElement.style.setProperty('--card-blur', prefs.blur);
            if (prefs.opacity) document.documentElement.style.setProperty('--card-bg-opacity', prefs.opacity);
            if (prefs.radius) document.documentElement.style.setProperty('--border-radius', prefs.radius);
        } catch (e) { }
    }, [theme]);

    // Auto-sync library periodically (every 5 mins if authenticated)
    useEffect(() => {
        if (!user) return;
        const syncInterval = setInterval(() => {
            authService.syncLibraryToServer().catch(() => { });
        }, 5 * 60 * 1000);
        return () => clearInterval(syncInterval);
    }, [user]);

    // Sync library on libraryUpdated event
    useEffect(() => {
        if (!user) return;
        const handleLibraryUpdate = () => {
            // Debounce: wait 2 seconds after last update before syncing
            clearTimeout(window._librarySyncTimeout);
            window._librarySyncTimeout = setTimeout(() => {
                authService.syncLibraryToServer().catch(() => { });
            }, 2000);
        };
        window.addEventListener('libraryUpdated', handleLibraryUpdate);
        return () => window.removeEventListener('libraryUpdated', handleLibraryUpdate);
    }, [user]);

    return (
        <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>
            <AuthContext.Provider value={{ user, setUser, loading: authLoading, logout: handleLogout }}>
                <Router>
                    <Routes>
                        {/* Landing pages — allowed even if logged in for testing/showcasing */}
                        <Route path="/landing" element={<Landing />} />
                        <Route path="/landing-a" element={<LandingA />} />
                        <Route path="/landing-b" element={<LandingB />} />
                        <Route path="/landing-c" element={<LandingC />} />
                        {/* Protected app routes — with sidebar */}
                        <Route path="/*" element={
                            <ProtectedRoute>
                                <AppLayout />
                            </ProtectedRoute>
                        } />
                    </Routes>
                </Router>
            </AuthContext.Provider>
        </ThemeContext.Provider>
    );
}

export default App;
