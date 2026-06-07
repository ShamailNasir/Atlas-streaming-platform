import React, { useState, useEffect } from 'react';
import { Search, Bell, User, Menu } from 'lucide-react';
import { Link } from 'react-router-dom';

const Navbar = () => {
    const [isScrolled, setIsScrolled] = useState(false);

    // Effect to handle scroll transparency
    useEffect(() => {
        const handleScroll = () => {
            if (window.scrollY > 0) {
                setIsScrolled(true);
            } else {
                setIsScrolled(false);
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <nav className={`fixed top-0 w-full z-50 transition-all duration-300 ${isScrolled ? 'bg-nova-bg/90 backdrop-blur-md shadow-2xl border-b border-white/5' : 'bg-transparent'}`}>
            <div className="flex items-center justify-between px-6 md:px-16 py-4">
                {/* Left Side: Logo & Links */}
                <div className="flex items-center gap-10">
                    <Link to="/" className="text-transparent bg-clip-text bg-gradient-to-r from-nova-primary to-nova-secondary text-3xl font-extrabold tracking-tight cursor-pointer hover:scale-105 transition-transform">
                        NOVA
                    </Link>
                    <ul className="hidden md:flex gap-6 text-sm text-gray-300">
                        <li className="hover:text-white cursor-pointer transition">Home</li>
                        <li className="hover:text-white cursor-pointer transition">Series</li>
                        <li className="hover:text-white cursor-pointer transition">Movies</li>
                        <li className="hover:text-white cursor-pointer transition">New & Popular</li>
                    </ul>
                </div>

                {/* Right Side: Icons */}
                <div className="flex items-center gap-6 text-white">
                    <Link to="/search">
                        <Search className="w-5 h-5 cursor-pointer hover:text-gray-300 transition" />
                    </Link>
                    <Bell className="w-5 h-5 cursor-pointer hover:text-gray-300 transition" />

                    <Link to="/settings" className="flex items-center gap-2 cursor-pointer group">
                        <div className="w-8 h-8 rounded bg-blue-600 flex items-center justify-center group-hover:bg-blue-500 transition">
                            <User className="w-5 h-5" />
                        </div>
                    </Link>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
