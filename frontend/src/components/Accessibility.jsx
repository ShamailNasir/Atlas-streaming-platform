import React, { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Accessibility } from 'lucide-react';

const key = 'atlas.accessibility.v1';
const defaults = { size: 100, contrast: false, reduce: false, spoilers: false };
const Preferences = createContext(null);

function load() {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return {
            size: [100, 112, 125].includes(value?.size) ? value.size : 100,
            contrast: value?.contrast === true,
            reduce: value?.reduce === true,
            spoilers: value?.spoilers === true,
        };
    } catch { return defaults; }
}

export function AccessibilityProvider({ children }) {
    const [prefs, setPrefs] = useState(load);
    const [system, setSystem] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
    const reduced = prefs.reduce || system;
    useEffect(() => {
        const media = matchMedia('(prefers-reduced-motion: reduce)');
        const update = () => setSystem(media.matches);
        media.addEventListener('change', update);
        return () => media.removeEventListener('change', update);
    }, []);
    useLayoutEffect(() => {
        const root = document.documentElement;
        root.style.fontSize = prefs.size + '%';
        root.classList.toggle('atlas-contrast', prefs.contrast);
        root.classList.toggle('atlas-reduce', reduced);
        try { localStorage.setItem(key, JSON.stringify(prefs)); } catch { /* Device storage disabled */ }
    }, [prefs, reduced]);
    return <Preferences.Provider value={{ prefs, setPrefs, system }}>
        <MotionConfig reducedMotion={reduced ? 'always' : 'never'} transition={reduced ? { duration: 0 } : undefined}>
            {children}
        </MotionConfig>
    </Preferences.Provider>;
}

export const useAccessibility = () => useContext(Preferences);

export default function AccessibilitySettings() {
    const { prefs, setPrefs, system } = useAccessibility();
    const update = (name, value) => setPrefs(p => ({ ...p, [name]: value }));
    return <section aria-labelledby="access-title" className="rounded-2xl border p-4 sm:p-6"
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}>
        <h2 id="access-title" className="flex items-center gap-3 text-lg font-bold text-white">
            <Accessibility size={22} aria-hidden /> Accessibility and viewing
        </h2>
        <p className="mb-3 mt-1 text-sm text-white/75">Changes apply immediately on this device.</p>
        <label className="flex flex-wrap items-center justify-between gap-3 py-3 font-medium">
            Text size
            <select className="rounded-lg border border-white/25 bg-zinc-900 px-3 py-2 text-sm text-white"
                value={prefs.size} onChange={e => update('size', Number(e.target.value))}>
                <option value={100}>Default</option>
                <option value={112}>Large (112%)</option>
                <option value={125}>Larger (125%)</option>
            </select>
        </label>
        {[
            ['contrast', 'Higher contrast', 'Brighten secondary text and strengthen control borders.'],
            ['reduce', 'Reduce motion', system ? 'Enabled by your system settings.' : 'Limit animations and smooth scrolling.'],
            ['spoilers', 'Hide episode spoilers', 'Hide episode names, images and summaries until you reveal them.'],
        ].map(([name, title, description]) => (
            <label key={name} className="flex cursor-pointer items-center justify-between gap-4 border-t border-white/10 py-4">
                <span><strong className="block">{title}</strong>
                    <span className="mt-1 block text-sm text-white/75">{description}</span></span>
                <input type="checkbox" role="switch" aria-label={title} className="h-6 w-6 shrink-0 accent-sky-400"
                    disabled={name === 'reduce' && system}
                    checked={prefs[name] || (name === 'reduce' && system)}
                    onChange={e => update(name, e.target.checked)} />
            </label>
        ))}
        <button className="rounded-lg border border-white/25 px-4 py-2 text-sm hover:bg-white/10"
            onClick={() => setPrefs(defaults)}>Reset viewing preferences</button>
    </section>;
}
