import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthContext } from '../App';
import authService from '../services/auth';

// ── Avatar Templates using DiceBear API ──
const AVATAR_CATEGORIES = [
    {
        name: 'Classic', // The original avataaars style
        style: 'avataaars',
        seeds: [
            'Felix', 'Aneka', 'Peanut', 'Bandit', 'Maggie', 'Simba', 'Loki', 'Garfield', 'Cleo', 'Boots', 'Oreo', 'Gizmo',
            'Jack', 'Lily', 'Leo', 'Emma', 'Oliver', 'Sophie', 'Chen', 'Mei', 'Raj', 'Maya', 'Carlos', 'Maria',
            'Marcus', 'Priya', 'Jamal', 'Aisha', 'Tariq', 'Zoe', 'Neo', 'Clark', 'Lara', 'Tony', 'Bruce', 'Diana',
            'Liam', 'Noah', 'Elijah', 'William', 'James', 'Benjamin', 'Lucas', 'Henry', 'Alexander', 'Mason', 'Ethan', 'Daniel'
        ]
    },
    {
        name: 'Modern',
        style: 'micah',
        seeds: [
            'Felix', 'Oliver', 'James', 'William', 'Benjamin', 'Lucas', 'Henry', 'Mason', 'Michael', 'Ethan', 'Daniel', 'Jacob',
            'Sophia', 'Isabella', 'Mia', 'Evelyn', 'Harper', 'Luna', 'Camila', 'Gianna', 'Elizabeth', 'Eleanor', 'Ella', 'Abigail'
        ]
    },
    {
        name: 'Adventurers',
        style: 'adventurer',
        seeds: [
            'Destiny', 'Midnight', 'Shadow', 'Blaze', 'Frost', 'Storm', 'Raven', 'Echo', 'Justice', 'Hunter', 'Blade', 'Phantom',
            'Geralt', 'Arthur', 'Link', 'Zelda', 'Cloud', 'Tifa', 'Kratos', 'Aloy', 'Ezio', 'Leon', 'Jill', 'Dante'
        ]
    },
    {
        name: 'Robots',
        style: 'bottts',
        seeds: [
            'Titan', 'Circuit', 'Spark', 'Chrome', 'Nexus', 'Volt', 'Pixel', 'Binary', 'Quantum', 'Cortex', 'Cyber', 'Mech',
            'R2', 'C3', 'WallE', 'Eve', 'Optimus', 'Megatron', 'Bumblebee', 'Ultron', 'Vision', 'Data', 'Bender', 'Glados'
        ]
    },
    {
        name: 'Retro',
        style: 'pixel-art',
        seeds: [
            'Hero', 'Warrior', 'Mage', 'Archer', 'Knight', 'Ninja', 'Samurai', 'Viking', 'Pirate', 'Dragon', 'Phoenix', 'Wolf',
            'Mario', 'Luigi', 'Sonic', 'Tails', 'Mega', 'Ryu', 'Ken', 'Chun', 'Pac', 'Kong', 'Bowser', 'Toad'
        ]
    },
    {
        name: 'Stylized',
        style: 'lorelei',
        seeds: [
            'Alex', 'Jordan', 'Taylor', 'Casey', 'Riley', 'Morgan', 'Cameron', 'Quinn', 'Avery', 'Skyler', 'Drew', 'Jesse',
            'Sam', 'Charlie', 'Jamie', 'Frankie', 'Dakota', 'Reese', 'Rowan', 'Hayden', 'Emerson', 'Finley', 'River', 'Parker'
        ]
    }
];

const getAvatarUrl = (style, seed) => {
    let url = `https://api.dicebear.com/9.x/${style}/svg?size=128`;
    
    if (typeof seed === 'object') {
        url += `&seed=${seed.id}&${seed.qs}`;
    } else {
        url += `&seed=${seed}`;
    }
    
    // Some styles like micah have a nice premium background
    if (style === 'micah' || style === 'lorelei') {
        url += '&backgroundColor=transparent';
    }
    
    return url;
};

// ── Icons ──
const BackIcon = () => (<svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>);
const SaveIcon = () => (<svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>);
const UserIcon = () => (<svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>);
const PaletteIcon = () => (<svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="13.5" cy="6.5" r="0.5" fill="currentColor"/><circle cx="17.5" cy="10.5" r="0.5" fill="currentColor"/><circle cx="8.5" cy="7.5" r="0.5" fill="currentColor"/><circle cx="6.5" cy="12" r="0.5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>);
const ShieldIcon = () => (<svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>);

const Profile = () => {
    const navigate = useNavigate();
    const auth = useContext(AuthContext);
    const user = auth?.user;
    const setUser = auth?.setUser;

    const [activeTab, setActiveTab] = useState('avatar');
    const [selectedAvatar, setSelectedAvatar] = useState(user?.avatar_url || '');
    const [username, setUsername] = useState(user?.username || '');
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [activeCategory, setActiveCategory] = useState(0);

    useEffect(() => {
        if (user) {
            setSelectedAvatar(user.avatar_url || '');
            setUsername(user.username || '');
        }
    }, [user]);

    const handleSave = async () => {
        setSaving(true);
        try {
            await authService.updateProfile({
                username: username,
                avatar_url: selectedAvatar,
            });
            // Update local state
            if (setUser) {
                setUser(prev => ({ ...prev, username, avatar_url: selectedAvatar }));
            }
            // Update local cache
            const cached = authService.getCachedUser();
            if (cached) {
                localStorage.setItem('atlas_auth_user', JSON.stringify({ ...cached, username, avatar_url: selectedAvatar }));
            }
            setSaved(true);
            setTimeout(() => setSaved(false), 2000);
        } catch (err) {
            console.error('Failed to save profile:', err);
        } finally {
            setSaving(false);
        }
    };

    const currentInitial = username?.charAt(0)?.toUpperCase() || '?';

    const tabs = [
        { id: 'avatar', label: 'Avatar', icon: <PaletteIcon /> },
        { id: 'account', label: 'Account', icon: <UserIcon /> },
        { id: 'security', label: 'Security', icon: <ShieldIcon /> },
    ];

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="min-h-screen px-6 md:px-16 py-10"
        >
            {/* Header */}
            <div className="flex items-center gap-4 mb-10">
                <button onClick={() => navigate(-1)} className="p-2 rounded-xl hover:bg-white/5 transition-colors" style={{ color: 'var(--text-secondary)' }}>
                    <BackIcon />
                </button>
                <h1 className="text-3xl font-bold text-white tracking-tight">Profile</h1>
            </div>

            <div className="flex flex-col lg:flex-row gap-8 max-w-5xl">
                {/* Left: Current Profile Card */}
                <div className="lg:w-72 flex-shrink-0">
                    <div className="rounded-2xl border p-6 text-center" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                        {/* Avatar Preview */}
                        <div className="relative inline-block mb-4">
                            {selectedAvatar ? (
                                <img src={selectedAvatar} alt="Avatar" className="w-24 h-24 rounded-full ring-4 ring-purple-500/20 shadow-xl" />
                            ) : (
                                <div className="w-24 h-24 rounded-full flex items-center justify-center text-3xl font-black text-white ring-4 ring-purple-500/20 shadow-xl" style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))' }}>
                                    {currentInitial}
                                </div>
                            )}
                            <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 border-4 flex items-center justify-center" style={{ borderColor: 'var(--bg-card)' }}>
                                <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6 9 17l-5-5"/></svg>
                            </div>
                        </div>

                        <h3 className="text-lg font-bold text-white">{username || 'User'}</h3>
                        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{user?.email}</p>

                        <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                            <p className="text-[10px] uppercase tracking-widest font-medium" style={{ color: 'var(--text-secondary)' }}>Member since</p>
                            <p className="text-xs text-white mt-1">{user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : 'Recently'}</p>
                        </div>

                        {/* Save Button */}
                        <motion.button
                            onClick={handleSave}
                            disabled={saving}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className="mt-6 w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-50"
                            style={{ 
                                background: saved ? 'linear-gradient(135deg, #059669, #10b981)' : 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', 
                                color: saved ? '#ffffff' : 'var(--accent-fg)',
                                boxShadow: '0 4px 20px rgba(124, 58, 237, 0.2)' 
                            }}
                        >
                            {saving ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : saved ? <><SaveIcon /> Saved!</> : 'Save Changes'}
                        </motion.button>
                    </div>
                </div>

                {/* Right: Settings Panels */}
                <div className="flex-1">
                    {/* Tab Bar */}
                    <div className="flex gap-1 p-1 rounded-xl border mb-6" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all flex-1 justify-center"
                                style={activeTab === tab.id ? { backgroundColor: 'var(--accent-1)', color: 'var(--accent-fg)' } : { color: 'var(--text-secondary)' }}
                            >
                                {tab.icon} {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Avatar Tab */}
                    <AnimatePresence mode="wait">
                        {activeTab === 'avatar' && (
                            <motion.div key="avatar" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                                {/* Category Tabs */}
                                <div className="flex gap-2 flex-wrap">
                                    {AVATAR_CATEGORIES.map((cat, i) => (
                                        <button
                                            key={cat.name}
                                            onClick={() => setActiveCategory(i)}
                                            className="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all hover:bg-white/5"
                                            style={activeCategory === i ? { background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))', color: 'var(--accent-fg)' } : { color: 'var(--text-secondary)', border: '1px solid var(--border-subtle)' }}
                                        >
                                            {cat.name}
                                        </button>
                                    ))}
                                </div>

                                {/* Avatar Grid */}
                                <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                                    {AVATAR_CATEGORIES[activeCategory].seeds.map(seedObj => {
                                        const seedId = typeof seedObj === 'object' ? seedObj.id : seedObj;
                                        const url = getAvatarUrl(AVATAR_CATEGORIES[activeCategory].style, seedObj);
                                        const isSelected = selectedAvatar === url;
                                        return (
                                            <motion.button
                                                key={seedId}
                                                whileHover={{ scale: 1.08 }}
                                                whileTap={{ scale: 0.95 }}
                                                onClick={() => setSelectedAvatar(url)}
                                                className={`relative rounded-xl overflow-hidden aspect-square transition-all duration-200 border-2 ${isSelected ? 'border-purple-500 ring-2 ring-purple-500/30' : 'border-transparent hover:border-white/10'}`}
                                                style={{ backgroundColor: 'var(--bg-card)' }}
                                            >
                                                <img src={url} alt={seedId} className="w-full h-full object-cover p-2" loading="lazy" />
                                                {isSelected && (
                                                    <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center">
                                                        <svg width={10} height={10} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6 9 17l-5-5"/></svg>
                                                    </div>
                                                )}
                                                <span className="absolute bottom-0 inset-x-0 text-[8px] font-medium text-center py-0.5 bg-black/40 text-gray-300">{seedId}</span>
                                            </motion.button>
                                        );
                                    })}
                                </div>

                                {/* Clear avatar */}
                                <button onClick={() => setSelectedAvatar('')} className="text-xs font-medium hover:underline transition-all" style={{ color: 'var(--text-secondary)' }}>
                                    Reset to default initial
                                </button>
                            </motion.div>
                        )}

                        {/* Account Tab */}
                        {activeTab === 'account' && (
                            <motion.div key="account" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                                <div className="rounded-2xl border p-6 space-y-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                                    <div>
                                        <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--text-secondary)' }}>Display Name</label>
                                        <input
                                            type="text" value={username} onChange={e => setUsername(e.target.value)}
                                            className="w-full px-4 py-3 text-sm text-white rounded-xl border outline-none transition-all focus:ring-2 focus:ring-purple-500/30"
                                            style={{ backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'var(--border-subtle)' }}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold uppercase tracking-wider mb-2 block" style={{ color: 'var(--text-secondary)' }}>Email</label>
                                        <input type="email" value={user?.email || ''} disabled className="w-full px-4 py-3 text-sm rounded-xl border outline-none opacity-50 cursor-not-allowed" style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }} />
                                        <p className="text-[10px] mt-1.5" style={{ color: 'var(--text-secondary)' }}>Email cannot be changed</p>
                                    </div>
                                </div>

                                <div className="rounded-2xl border p-6" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                                    <h3 className="text-sm font-bold text-white mb-4">Library Stats</h3>
                                    <div className="grid grid-cols-2 gap-4">
                                        {[
                                            { label: 'Saved Movies', value: JSON.parse(localStorage.getItem('nova_liked_movies') || '[]').length },
                                            { label: 'Account Type', value: 'Standard' },
                                        ].map((stat, i) => (
                                            <div key={i} className="rounded-xl p-4 text-center" style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                                                <p className="text-2xl font-black text-white">{stat.value}</p>
                                                <p className="text-[10px] uppercase tracking-wider mt-1" style={{ color: 'var(--text-secondary)' }}>{stat.label}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {/* Security Tab */}
                        {activeTab === 'security' && (
                            <motion.div key="security" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-6">
                                <div className="rounded-2xl border p-6 space-y-5" style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}>
                                    <h3 className="text-sm font-bold text-white">Password</h3>
                                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Password management will be available in a future update.</p>
                                    <button disabled className="px-4 py-2.5 rounded-xl text-xs font-medium border opacity-40 cursor-not-allowed" style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}>Change Password</button>
                                </div>

                                <div className="rounded-2xl border p-6" style={{ backgroundColor: 'rgba(239, 68, 68, 0.03)', borderColor: 'rgba(239, 68, 68, 0.15)' }}>
                                    <h3 className="text-sm font-bold text-red-400 mb-2">Danger Zone</h3>
                                    <p className="text-xs text-gray-500 mb-4">Logging out will sync your library to the server first.</p>
                                    <button onClick={() => { if (auth?.logout) auth.logout(); navigate('/'); }} className="px-4 py-2.5 rounded-xl text-xs font-bold bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all">
                                        Logout
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </motion.div>
    );
};

export default Profile;
