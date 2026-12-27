import AccessibilitySettings from '../components/Accessibility';
import React, { useState, useEffect, useContext } from 'react';
import { ThemeContext } from '../App';
import { motion } from 'framer-motion';
import authService from '../services/auth';

const THEME_META = {
    abyss:         { label: 'Abyss',         colors: ['#6d28d9', '#0284c7', '#be123c'], desc: 'Deep violet & deep sky blue' },
    obsidian:      { label: 'Obsidian',      colors: ['#000000', '#64748b', '#94a3b8'], desc: 'OLED black & silver minimalist' },
    eclipse:       { label: 'Eclipse',       colors: ['#0a0a0a', '#9f1239', '#b45309'], desc: 'Dark gray & glowing crimson' },
    'midnight-blue':{ label: 'Midnight Blue',colors: ['#020617', '#0ea5e9', '#3b82f6'], desc: 'Deepest navy & electric cyan' },
    neon:          { label: 'Neon',          colors: ['#059669', '#0284c7', '#be185d'], desc: 'Dark emerald & ocean' },
    void:          { label: 'Void',          colors: ['#030005', '#a855f7', '#c084fc'], desc: 'Pitch black & deep violet' },
    ocean:         { label: 'Ocean',         colors: ['#01131c', '#0ea5e9', '#14b8a6'], desc: 'Deep abyss teal & seafoam' },
    frost:         { label: 'Frost',         colors: ['#0a0e14', '#38bdf8', '#7dd3fc'], desc: 'Dark frosted glass & ice' },
    volcano:       { label: 'Volcano',       colors: ['#0a0101', '#ef4444', '#f97316'], desc: 'Charcoal & magma red' },
    matrix:        { label: 'Matrix',        colors: ['#000000', '#22c55e', '#16a34a'], desc: 'Terminal black & hacker green' },
    synthwave:     { label: 'Synthwave',     colors: ['#17002b', '#d946ef', '#8b5cf6'], desc: 'Retrowave dark purple & pink neon' },
    dracula:       { label: 'Dracula',       colors: ['#282a36', '#ff79c6', '#bd93f9'], desc: 'Classic dark slate & pink' },
    nord:          { label: 'Nord',          colors: ['#2e3440', '#88c0d0', '#81a1c1'], desc: 'Arctic night & frost blue' },
    monochrome:    { label: 'Monochrome',    colors: ['#000000', '#ffffff', '#a3a3a3'], desc: 'Pure black & stark white' },
    mocha:         { label: 'Mocha',         colors: ['#1e1e2e', '#f38ba8', '#cba6f7'], desc: 'Dark warm espresso & rose' },
};

const Settings = () => {
    const { theme, setTheme, themes } = useContext(ThemeContext);
    const [alpha, setAlpha] = useState(0.3);
    const [beta, setBeta] = useState(0.7);
    const [saved, setSaved] = useState(false);
    const [hoverTheme, setHoverTheme] = useState(null);
    
    useEffect(() => {
        const loadSettings = () => {
            const savedAlpha = localStorage.getItem('recsys_alpha');
            const savedBeta = localStorage.getItem('recsys_beta');
            if (savedAlpha) setAlpha(parseFloat(savedAlpha));
            if (savedBeta) setBeta(parseFloat(savedBeta));
        };
        
        loadSettings();
        
        window.addEventListener('preferencesUpdated', loadSettings);
        return () => window.removeEventListener('preferencesUpdated', loadSettings);
    }, []);

    // Live preview on hover
    useEffect(() => {
        if (hoverTheme) {
            document.documentElement.setAttribute('data-theme', hoverTheme);
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }
    }, [hoverTheme, theme]);

    const handleSliderChange = (e) => {
        const val = parseFloat(e.target.value);
        setAlpha(val);
        setBeta(parseFloat((1 - val).toFixed(2)));
        setSaved(false);
    };

    const saveSettings = async () => {
        localStorage.setItem('recsys_alpha', alpha);
        localStorage.setItem('recsys_beta', beta);
        
        try {
            if (authService.isAuthenticated()) {
                await authService.syncPreferencesToServer();
            }
            setSaved(true);
        } catch (err) {
            console.error('Failed to sync settings:', err);
        }
        setTimeout(() => setSaved(false), 2000);
    };

    const resetSettings = () => { 
        setAlpha(0.3); setBeta(0.7); 
        setSaved(false); 
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="min-h-screen pt-16 px-4 md:px-12 pb-20 flex flex-col items-center"
        >
            <div className="max-w-3xl w-full space-y-10">
                {/* ── Header ── */}
                <div>
                    <h1 className="text-3xl font-bold mb-2 text-white tracking-tight">Settings</h1>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Customize your Atlas experience.</p>
                </div>

                <AccessibilitySettings />

                {/* ── Theme Picker ── */}
                <section className="rounded-2xl p-3 sm:p-6 border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}>
                    <div className="flex flex-wrap items-center gap-3 mb-6">
                        <svg className="w-5 h-5" style={{ color: 'var(--accent-1)' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="13.5" cy="6.5" r="0.5" fill="currentColor"/><circle cx="17.5" cy="10.5" r="0.5" fill="currentColor"/><circle cx="8.5" cy="7.5" r="0.5" fill="currentColor"/><circle cx="6.5" cy="12.5" r="0.5" fill="currentColor"/>
                            <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>
                        </svg>
                        <h2 className="break-words max-w-full text-lg font-bold text-white uppercase tracking-wider">Theme</h2>
                        <span className="text-xs px-2.5 py-0.5 rounded-full" style={{ color: 'var(--text-secondary)', backgroundColor: 'var(--bg-card)' }}>{themes.length} themes</span>
                    </div>

                    <div className="grid grid-cols-1 min-[470px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                        {themes.map((t, idx) => {
                            const meta = THEME_META[t];
                            if (!meta) return null;
                            const active = theme === t;
                            return (
                                <motion.button
                                    key={t}
                                    aria-pressed={active}
                                    onClick={() => setTheme(t)}
                                    onMouseEnter={() => setHoverTheme(t)}
                                    onMouseLeave={() => setHoverTheme(null)}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.03 }}
                                    className="relative p-4 rounded-xl border text-left transition-all duration-300 group hover:scale-[1.03] active:scale-[0.98]"
                                    style={{
                                        backgroundColor: active ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)',
                                        borderColor: active ? meta.colors[0] + '60' : 'var(--border-subtle)',
                                        boxShadow: active ? `0 0 20px ${meta.colors[0]}20` : 'none',
                                    }}
                                >
                                    {/* Gradient preview bar */}
                                    <div className="h-1.5 w-full rounded-full mb-3 overflow-hidden"
                                        style={{ background: `linear-gradient(90deg, ${meta.colors[0]}, ${meta.colors[1]}, ${meta.colors[2]})` }}
                                    />
                                    {/* Color dots */}
                                    <div className="flex gap-1.5 mb-2">
                                        {meta.colors.map((c, i) => (
                                            <div key={i} className="w-4 h-4 rounded-full shadow-inner transition-shadow duration-300" style={{ backgroundColor: c, boxShadow: active ? `0 0 8px ${c}80` : 'none' }} />
                                        ))}
                                    </div>
                                    <p className="font-bold text-sm text-white mb-0.5">{meta.label}</p>
                                    <p className="text-[10px] leading-snug" style={{ color: 'var(--text-secondary)' }}>{meta.desc}</p>

                                    {/* Active check */}
                                    {active && (
                                        <div className="absolute top-3 right-3 w-5 h-5 rounded-full flex items-center justify-center animate-scale-in" style={{ backgroundColor: meta.colors[0] }}>
                                            <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                                        </div>
                                    )}
                                </motion.button>
                            );
                        })}
                    </div>
                </section>

                {/* ── Algorithm Settings ── */}
                <section className="rounded-2xl p-3 sm:p-6 border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}>
                    <div className="flex flex-wrap items-center gap-3 mb-6">
                        <svg className="w-5 h-5" style={{ color: 'var(--accent-2)' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>
                        </svg>
                        <h2 className="break-words max-w-full text-lg font-bold text-white uppercase tracking-wider">Algorithm</h2>
                    </div>

                    <div className="p-4 rounded-xl mb-6 border-l-4" style={{ backgroundColor: 'var(--bg-card)', borderLeftColor: 'var(--accent-1)' }}>
                        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                            Adjust how the Hybrid Recommendation Engine balances content-based vs. collaborative signals.
                        </p>
                    </div>

                    {/* Slider */}
                    <div className="mb-8">
                        <div className="flex flex-wrap justify-between mb-3 font-bold text-sm">
                            <span className="text-blue-400">Content (Metadata)</span>
                            <span className="text-emerald-400">Collaboration (Users)</span>
                        </div>
                        <input
                            type="range" aria-label="Content weight" min="0" max="1" step="0.1"
                            value={alpha}
                            onChange={handleSliderChange}
                            className="w-full h-1.5 rounded-lg appearance-none cursor-pointer"
                            style={{ accentColor: 'var(--accent-1)', backgroundColor: 'var(--bg-card)' }}
                        />
                        <div className="flex flex-wrap justify-between mt-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
                            <span>Weight: {alpha}</span>
                            <span>Weight: {beta}</span>
                        </div>
                    </div>

                    {/* Viz */}
                    <div className="grid grid-cols-1 min-[470px]:grid-cols-2 gap-4 mb-8">
                        <div className="p-4 rounded-xl text-center" style={{ backgroundColor: 'rgba(59,130,246,0.1)' }}>
                            <h4 className="font-bold text-blue-300 text-2xl">{Math.round(alpha * 100)}%</h4>
                            <p className="text-[11px] mt-1" style={{ color: 'var(--text-secondary)' }}>Plot, Genres, Cast</p>
                        </div>
                        <div className="p-4 rounded-xl text-center" style={{ backgroundColor: 'rgba(16,185,129,0.1)' }}>
                            <h4 className="font-bold text-emerald-300 text-2xl">{Math.round(beta * 100)}%</h4>
                            <p className="text-[11px] mt-1" style={{ color: 'var(--text-secondary)' }}>Community Ratings</p>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-3">
                        <button
                            onClick={saveSettings}
                            className="flex-1 py-3 rounded-xl font-bold transition-all active:scale-[0.98] flex justify-center items-center gap-2"
                            style={{ background: `linear-gradient(135deg, var(--accent-1), var(--accent-2))`, color: 'var(--accent-fg)' }}
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/></svg>
                            {saved ? 'Saved ✓' : 'Save Preferences'}
                        </button>
                        <button
                            onClick={resetSettings}
                            className="px-4 py-3 rounded-xl border transition-all hover:bg-white/5 active:scale-[0.98]"
                            style={{ borderColor: 'var(--border-subtle)' }}
                        >
                            <svg className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>
                        </button>
                    </div>
                </section>
            </div>
        </motion.div>
    );
};

export default Settings;
