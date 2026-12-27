import React, { useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../App';
import { LogoA } from './Logos';

// Crisp inline SVG icons
const HomeIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
        <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
);
const SearchIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
    </svg>
);
const LibraryIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>
    </svg>
);
const GearIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
        <circle cx="12" cy="12" r="3"/>
    </svg>
);
const DiscoverIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>
    </svg>
);

const LogoutIcon = ({ className }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>
    </svg>
);

const Sidebar = () => {
    const location = useLocation();
    const isActive = (path) => location.pathname === path;

    // Auth context
    const auth = useContext(AuthContext);
    const user = auth?.user || null;
    const logout = auth?.logout || (() => {});

    const initial = user?.username?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?';

    return (
        <div
            className="atlas-sidebar fixed left-0 top-0 h-screen w-20 md:w-[88px] flex flex-col items-center py-6 z-50 border-r"
            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-subtle)' }}
        >
            {/* Logo */}
            <Link to="/" aria-label="Atlas home" className="mb-10 group mt-2">
                <div className="w-14 h-14 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                    <LogoA className="w-12 h-12" />
                </div>
            </Link>

            {/* Nav Items */}
            <nav aria-label="Main" className="flex flex-col gap-3 flex-1 w-full px-3">
                <NavItem to="/" icon={HomeIcon} label="Home" active={isActive('/')} />
                <NavItem to="/search" icon={SearchIcon} label="Search" active={isActive('/search')} />
                <NavItem to="/discover" icon={DiscoverIcon} label="Discover" active={isActive('/discover')} />
                <NavItem to="/library" icon={LibraryIcon} label="Library" active={isActive('/library')} />
            </nav>

            {/* Bottom: Settings + User */}
            <div className="mt-auto px-3 w-full flex flex-col gap-3 items-center">
                <NavItem to="/settings" icon={GearIcon} label="Settings" active={isActive('/settings')} />

                {/* Logout */}
                {user && (
                    <button
                        onClick={logout}
                        className="flex flex-col items-center gap-1 group relative p-3 rounded-xl transition-all duration-300 w-full hover:bg-white/5"
                        style={{ color: 'var(--text-secondary)' }}
                        title="Logout"
                    >
                        <LogoutIcon className="w-[22px] h-[22px] group-hover:text-red-400 transition-colors duration-300" />
                        <span className="text-[10px] font-medium opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 absolute -right-14 bg-black/90 px-3 py-1.5 rounded-lg border border-white/10 pointer-events-none transition-all duration-200 whitespace-nowrap shadow-xl backdrop-blur-md z-50 group-hover:translate-x-0 translate-x-1" style={{ color: 'var(--text-primary)' }}>
                            Logout
                        </span>
                    </button>
                )}

                {/* User Avatar — clickable → Profile */}
                {user && (
                    <Link to="/profile" className="relative group mb-1" aria-label="Profile" title="Profile">
                        {user.avatar_url ? (
                            <img
                                src={user.avatar_url}
                                alt={user.username}
                                className={`w-10 h-10 rounded-full object-cover ring-2 transition-all ${isActive('/profile') ? 'ring-purple-500 shadow-lg shadow-purple-500/20' : 'ring-white/10 group-hover:ring-white/25'}`}
                            />
                        ) : (
                            <div
                                className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ring-2 transition-all ${isActive('/profile') ? 'ring-purple-500 shadow-lg shadow-purple-500/20' : 'ring-white/10 group-hover:ring-white/25'}`}
                                style={{ background: 'linear-gradient(135deg, var(--accent-1), var(--accent-2))' }}
                            >
                                {initial}
                            </div>
                        )}
                        <span className="text-[10px] font-medium opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 absolute -right-20 top-1/2 -translate-y-1/2 bg-black/90 px-3 py-1.5 rounded-lg border border-white/10 pointer-events-none transition-all duration-200 whitespace-nowrap shadow-xl backdrop-blur-md z-50" style={{ color: 'var(--text-primary)' }}>
                            {user.username || user.email}
                        </span>
                    </Link>
                )}
            </div>
        </div>
    );
};

const NavItem = ({ to, icon: Icon, label, active }) => (
    <Link
        to={to}
        aria-current={active ? 'page' : undefined}
        aria-label={label}
        className="flex flex-col items-center gap-1 group relative p-3 rounded-xl transition-all duration-300"
        style={active ? {
            backgroundColor: 'rgba(255,255,255,0.08)',
            color: 'var(--text-primary)'
        } : {
            color: 'var(--text-secondary)'
        }}
    >
        <Icon className={`w-[22px] h-[22px] transition-colors duration-300 ${active ? '' : 'group-hover:text-white'}`} style={active ? { color: 'var(--accent-1)' } : {}} />

        {/* Tooltip */}
        <span className="text-[10px] font-medium opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 absolute -right-14 bg-black/90 px-3 py-1.5 rounded-lg border border-white/10 pointer-events-none transition-all duration-200 whitespace-nowrap shadow-xl backdrop-blur-md z-50 group-hover:translate-x-0 translate-x-1" style={{ color: 'var(--text-primary)' }}>
            {label}
        </span>

        {/* Active indicator */}
        {active && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-7 rounded-r-full" style={{ backgroundColor: 'var(--accent-1)' }} />}
    </Link>
);

export default Sidebar;
