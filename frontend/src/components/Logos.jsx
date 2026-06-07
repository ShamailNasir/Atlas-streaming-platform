import React from 'react';

// Variant A: Sharp, geometric, minimalist
export const LogoA = ({ className = "w-12 h-12" }) => (
    <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M50 15L15 85H35L50 55L65 85H85L50 15Z" fill="url(#gradientA)" />
        <path d="M35 85L50 55L65 85H35Z" fill="rgba(255,255,255,0.1)" />
        <defs>
            <linearGradient id="gradientA" x1="15" y1="15" x2="85" y2="85" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ffffff" />
                <stop offset="1" stopColor="#6b7280" />
            </linearGradient>
        </defs>
    </svg>
);

// Variant B: Cinematic, thick, glowing (Gradient Purple)
export const LogoB = ({ className = "w-12 h-12" }) => (
    <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ filter: 'drop-shadow(0px 0px 10px rgba(124, 58, 237, 0.6))' }}>
        <path d="M42 20H58L85 80H65L60 68H40L35 80H15L42 20Z" fill="url(#gradientB)" />
        <path d="M45 53H55L50 40L45 53Z" fill="#020617" />
        <defs>
            <linearGradient id="gradientB" x1="15" y1="20" x2="85" y2="80" gradientUnits="userSpaceOnUse">
                <stop stopColor="#c084fc" />
                <stop offset="0.5" stopColor="#7c3aed" />
                <stop offset="1" stopColor="#4338ca" />
            </linearGradient>
        </defs>
    </svg>
);

// Variant C: Futuristic, overlapping neon lines
export const LogoC = ({ className = "w-12 h-12" }) => (
    <svg className={className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Outer offset */}
        <path d="M50 10L10 90H25L50 40L75 90H90L50 10Z" stroke="#7c3aed" strokeWidth="4" strokeLinejoin="round" />
        {/* Inner core */}
        <path d="M50 25L25 75H40L50 55L60 75H75L50 25Z" stroke="#e879f9" strokeWidth="4" strokeLinejoin="round" style={{ filter: 'drop-shadow(0px 0px 8px #e879f9)' }} />
    </svg>
);
