import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, AnimatePresence } from 'framer-motion';
import { LogoA } from '../components/Logos';
import { AuthForm } from '../components/AuthForm';

// ── Cinematic Screen Lamp Effect (Merged A & C) ──
const LampContainerMerged = ({ children, isAuthMode, isLightsOff }) => {
    const flickerOpacity = [0.8, 1, 0.3, 1, 0.1, 0.9, 1, 0.2, 0.8, 1];
    const flickerTimes = [0, 0.1, 0.2, 0.5, 0.52, 0.54, 0.56, 0.8, 0.85, 1];

    // Colors swap during the blackout (isLightsOff), so when lights come back they're already the new color
    const coneColor = isAuthMode ? '#7C3AED' : 'rgba(255,255,255,0.4)';
    const tubeColor = isAuthMode ? '#A78BFA' : 'rgba(255,255,255,0.7)';
    const tubeShadow = isAuthMode ? '0 0 20px 2px #A78BFA' : '0 0 15px 1px rgba(255,255,255,0.4)';
    const glowBg = isAuthMode ? '#8B5CF6' : '#ffffff';
    const ambientOpacity = isAuthMode ? 0.5 : 0.15;
    const bgColor = isAuthMode ? '#020617' : '#000000';

    return (
        <div className="relative w-full h-screen overflow-hidden font-outfit" style={{ backgroundColor: bgColor }}>
            {/* Logo - ALWAYS visible, never fades */}
            <div className="absolute top-8 left-8 z-[100] flex items-center gap-4">
                <LogoA className="w-10 h-10" />
                <span className="text-white font-medium text-lg tracking-widest font-outfit">ATLAS</span>
            </div>

            {/* ── Light rig — ABSOLUTELY positioned so it NEVER moves ── */}
            <div
                className="absolute left-0 right-0 flex items-center justify-center isolate z-0 pointer-events-none"
                style={{ top: '0', bottom: '30%', transform: 'scaleY(1.25)' }}
            >
                {/* Conic gradients + glow — THESE fade during blackout */}
                <motion.div
                    animate={{ opacity: isLightsOff ? 0 : 1 }}
                    transition={{ duration: isLightsOff ? 0.4 : 0.8 }}
                    className="absolute inset-0 flex items-center justify-center"
                >
                    {/* Left conic gradient */}
                    <motion.div
                        initial={{ width: '0rem', opacity: 0 }}
                        animate={{ width: '30rem', opacity: flickerOpacity }}
                        transition={{ opacity: { duration: 5, repeat: Infinity, times: flickerTimes, ease: 'linear' }, width: { duration: 1.2, ease: 'easeInOut' } }}
                        className="absolute inset-auto right-1/2 h-56 overflow-visible"
                        style={{ backgroundImage: `conic-gradient(from 70deg at center top, ${coneColor}, transparent, transparent)` }}
                    >
                        <div className="absolute w-full left-0 h-40 bottom-0 z-20" style={{ backgroundColor: bgColor, maskImage: 'linear-gradient(to top, white, transparent)', WebkitMaskImage: 'linear-gradient(to top, white, transparent)' }} />
                        <div className="absolute w-40 h-full left-0 bottom-0 z-20" style={{ backgroundColor: bgColor, maskImage: 'linear-gradient(to right, white, transparent)', WebkitMaskImage: 'linear-gradient(to right, white, transparent)' }} />
                    </motion.div>

                    {/* Right conic gradient */}
                    <motion.div
                        initial={{ width: '0rem', opacity: 0 }}
                        animate={{ width: '30rem', opacity: flickerOpacity }}
                        transition={{ opacity: { duration: 5, repeat: Infinity, times: flickerTimes, ease: 'linear' }, width: { duration: 1.2, ease: 'easeInOut' } }}
                        className="absolute inset-auto left-1/2 h-56 overflow-visible"
                        style={{ backgroundImage: `conic-gradient(from 290deg at center top, transparent, transparent, ${coneColor})` }}
                    >
                        <div className="absolute w-40 h-full right-0 bottom-0 z-20" style={{ backgroundColor: bgColor, maskImage: 'linear-gradient(to left, white, transparent)', WebkitMaskImage: 'linear-gradient(to left, white, transparent)' }} />
                        <div className="absolute w-full right-0 h-40 bottom-0 z-20" style={{ backgroundColor: bgColor, maskImage: 'linear-gradient(to top, white, transparent)', WebkitMaskImage: 'linear-gradient(to top, white, transparent)' }} />
                    </motion.div>

                    <div className="absolute top-1/2 h-48 w-full blur-2xl" style={{ backgroundColor: bgColor, transform: 'translateY(3rem) scaleX(1.5)' }} />
                    <div className="absolute top-1/2 z-50 h-48 w-full bg-transparent opacity-10 backdrop-blur-md" />

                    {/* Ambient glow blob */}
                    <div className="absolute inset-auto z-50 h-36 w-[28rem] rounded-full blur-3xl pointer-events-none" style={{ backgroundColor: glowBg, opacity: ambientOpacity, transform: 'translateY(-50%)' }} />

                    {/* Inner flickering glow */}
                    <motion.div
                        initial={{ width: '8rem', opacity: 0 }}
                        animate={{ width: '16rem', opacity: flickerOpacity }}
                        transition={{ opacity: { duration: 5, repeat: Infinity, times: flickerTimes, ease: 'linear' }, width: { delay: 0.3, duration: 1.2, ease: 'easeInOut' } }}
                        className="absolute inset-auto z-30 h-36 rounded-full blur-2xl pointer-events-none"
                        style={{ backgroundColor: glowBg, transform: 'translateY(-6rem)' }}
                    />
                </motion.div>

                {/* Horizontal tube bar — ALWAYS visible, just transitions color */}
                <motion.div
                    initial={{ width: '15rem' }}
                    animate={{ width: '30rem', backgroundColor: tubeColor, boxShadow: tubeShadow }}
                    transition={{ width: { delay: 0.3, duration: 1.2, ease: 'easeInOut' }, backgroundColor: { duration: 0.8 }, boxShadow: { duration: 0.8 } }}
                    className="absolute z-[60] h-0.5 pointer-events-none"
                    style={{ left: '50%', transform: 'translateX(-50%) translateY(-7rem)' }}
                />

                {/* Block above tube */}
                <div className="absolute inset-auto z-40 h-44 w-full" style={{ backgroundColor: bgColor, transform: 'translateY(-12.5rem)' }} />
            </div>

            {/* Content — sits below the light, never affects light position */}
            <div className="absolute left-0 right-0 bottom-0 z-50 flex flex-col items-center px-5 pointer-events-none" style={{ top: '38%' }}>
                <div className="pointer-events-auto w-full flex flex-col items-center">
                    {children}
                </div>
            </div>
        </div>
    );
};

// ── Device Cluster Section ──
const DeviceClusterSection = () => {
    const videoUrl = import.meta.env.VITE_LANDING_VIDEO_URL || "/clip.mp4";
    return (
        <section className="w-full py-24 bg-black relative z-10 flex flex-col items-center font-outfit overflow-hidden">
            <div className="text-center mb-20 z-20 flex flex-col items-center w-full">
                <h2 className="text-4xl md:text-5xl font-light text-white tracking-wide text-center">Watch Everywhere</h2>
                <p className="text-gray-400 mt-4 text-lg text-center max-w-xl px-4">Stream seamlessly on your TV, laptop, tablet, or phone.</p>
            </div>

            <div className="relative w-full max-w-6xl flex items-end justify-center gap-6 md:gap-12 scale-75 md:scale-100 pb-10">
                {/* ─ Laptop (MacBook Pro Style) ─ */}
                <motion.div
                    initial={{ opacity: 0, x: -30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 1 }}
                    className="relative flex flex-col items-center z-30 mb-[2px]"
                >
                    {/* Lid */}
                    <div className="relative w-[220px] md:w-[340px] rounded-t-2xl overflow-hidden bg-black p-[4px] md:p-[6px] border border-[#222] shadow-[0_-5px_30px_rgba(0,0,0,0.8),inset_0_0_0_1px_rgba(255,255,255,0.05)]">
                        <div className="relative w-full h-full rounded-t-[14px] overflow-hidden bg-[#050505]" style={{ aspectRatio: '16/10' }}>
                            <video src={videoUrl} autoPlay loop muted playsInline className="w-full h-full object-cover" style={{ filter: 'brightness(1.05) saturate(0.95)', objectPosition: 'center 25%' }} ref={(el) => { if (el) el.playbackRate = 0.6; }} />
                            {/* Webcam notch / dot */}
                            <div className="absolute top-1 md:top-1.5 left-1/2 -translate-x-1/2 w-1.5 md:w-2 h-1.5 md:h-2 bg-[#111] rounded-full border border-black shadow-[inset_0_0_2px_rgba(255,255,255,0.1)] flex items-center justify-center">
                                <div className="w-[1px] h-[1px] bg-blue-500/50 rounded-full" />
                            </div>
                        </div>
                    </div>
                    {/* Base */}
                    <div className="relative w-[260px] md:w-[400px] h-[12px] md:h-[18px] bg-gradient-to-b from-[#e5e5e5] via-[#a3a3a3] to-[#4a4a4a] rounded-b-[16px] md:rounded-b-[24px] border-t-[2px] border-white/80 shadow-[0_20px_50px_rgba(0,0,0,1)] flex justify-center">
                        {/* Trackpad lip */}
                        <div className="w-[50px] md:w-[70px] h-[4px] md:h-[6px] bg-[#666] mt-0 rounded-b-md shadow-[inset_0_2px_5px_rgba(0,0,0,0.6)]" />
                    </div>
                </motion.div>

                {/* ─ Smart TV (OLED Gallery Edition) ─ */}
                <motion.div
                    initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 1 }}
                    className="relative flex flex-col items-center z-40"
                >
                    {/* Screen panel */}
                    <div className="relative w-[360px] md:w-[600px] rounded-lg overflow-hidden bg-black p-[2px] md:p-[2px] border border-[#333] shadow-[0_0_0_1px_#111,0_0_100px_rgba(0,0,0,1)]">
                        <div className="relative w-full h-full bg-[#050505] rounded-md overflow-hidden" style={{ aspectRatio: '16/9' }}>
                            <video src={videoUrl} autoPlay loop muted playsInline className="w-full h-full object-cover" style={{ filter: 'brightness(1.05) saturate(0.95)', objectPosition: 'center 20%' }} ref={(el) => { if (el) el.playbackRate = 0.6; }} />
                        </div>
                        {/* Micro chin */}
                        <div className="w-full h-[6px] md:h-[8px] bg-gradient-to-r from-[#0a0a0a] via-[#222] to-[#0a0a0a] flex items-center justify-center">
                            <div className="w-1.5 h-[1.5px] bg-white/30 rounded-full" />
                        </div>
                    </div>
                    {/* Solid Metal Stand */}
                    <div className="w-[100px] md:w-[150px] h-[15px] md:h-[20px] bg-gradient-to-b from-[#1a1a1a] to-[#000]" />
                    <div className="w-[180px] md:w-[280px] h-[4px] md:h-[5px] bg-gradient-to-r from-[#777] via-[#eee] to-[#777] rounded-full shadow-[0_15px_30px_rgba(0,0,0,1)]" />
                </motion.div>

                {/* ─ Phone (iPhone 15 Pro Titanium) ─ */}
                <motion.div
                    initial={{ opacity: 0, x: 30 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 1 }}
                    className="relative z-30"
                >
                    {/* Titanium Outer Frame */}
                    <div className="relative w-[85px] md:w-[120px] rounded-[2rem] md:rounded-[2.8rem] bg-[#2a2a2c] p-[2px] md:p-[3px] shadow-[0_0_0_1px_#000,0_25px_50px_rgba(0,0,0,0.9),inset_0_0_0_1px_rgba(255,255,255,0.2)] border border-[#555]">
                        {/* Inner Black Glass Bezel */}
                        <div className="relative w-full h-full bg-black rounded-[1.8rem] md:rounded-[2.6rem] p-[4px] md:p-[6px]">
                            {/* Actual Screen */}
                            <div className="relative w-full h-full rounded-[1.5rem] md:rounded-[2.2rem] overflow-hidden bg-[#050505]" style={{ aspectRatio: '9/19.5' }}>
                                <video src={videoUrl} autoPlay loop muted playsInline className="w-full h-full object-cover" style={{ filter: 'brightness(1.05) saturate(0.95)', objectPosition: 'center 25%' }} ref={(el) => { if (el) el.playbackRate = 0.6; }} />
                                {/* Dynamic Island */}
                                <div className="absolute top-[8px] md:top-[12px] left-1/2 -translate-x-1/2 w-[28px] md:w-[40px] h-[8px] md:h-[12px] bg-black rounded-full flex items-center justify-end px-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.05)]">
                                    <div className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-[#111] shadow-[inset_0_0_2px_rgba(255,255,255,0.2)] flex items-center justify-center">
                                        <div className="w-[1px] h-[1px] bg-blue-500/30 rounded-full" />
                                    </div>
                                </div>
                                {/* Home Bar */}
                                <div className="absolute bottom-[4px] md:bottom-[6px] left-1/2 -translate-x-1/2 w-[35px] md:w-[45px] h-[3px] md:h-[4px] bg-white/40 rounded-full" />
                            </div>
                        </div>

                        {/* Physical Buttons & Antenna Bands */}
                        {/* Left side: Action Button, Vol Up, Vol Down */}
                        <div className="absolute top-[30px] md:top-[45px] -left-[1.5px] w-[1.5px] h-[8px] md:h-[12px] bg-gradient-to-r from-[#666] to-[#444] rounded-l-sm" />
                        <div className="absolute top-[45px] md:top-[70px] -left-[1.5px] w-[1.5px] h-[16px] md:h-[24px] bg-gradient-to-r from-[#666] to-[#444] rounded-l-sm" />
                        <div className="absolute top-[65px] md:top-[100px] -left-[1.5px] w-[1.5px] h-[16px] md:h-[24px] bg-gradient-to-r from-[#666] to-[#444] rounded-l-sm" />
                        {/* Right side: Power */}
                        <div className="absolute top-[55px] md:top-[85px] -right-[1.5px] w-[1.5px] h-[20px] md:h-[30px] bg-gradient-to-l from-[#666] to-[#444] rounded-r-sm" />

                        {/* Antenna Bands (Top/Bottom corners) */}
                        <div className="absolute top-[15px] md:top-[25px] left-0 w-[3px] h-[1px] bg-black/40" />
                        <div className="absolute top-[15px] md:top-[25px] right-0 w-[3px] h-[1px] bg-black/40" />
                        <div className="absolute bottom-[15px] md:bottom-[25px] left-0 w-[3px] h-[1px] bg-black/40" />
                        <div className="absolute bottom-[15px] md:bottom-[25px] right-0 w-[3px] h-[1px] bg-black/40" />
                    </div>
                </motion.div>
            </div>

            {/* Ambient floor glow for devices */}
            <div className="absolute bottom-5 md:bottom-10 left-1/2 -translate-x-1/2 w-[120%] md:w-full h-24 bg-white/5 blur-[100px] rounded-[100%] pointer-events-none" />
        </section>
    );
};

const FAQItem = ({ question, answer }) => {
    const [isOpen, setIsOpen] = useState(false);
    return (
        <div className="border-b border-white/10 py-6">
            <button onClick={() => setIsOpen(!isOpen)} className="flex w-full items-center justify-between text-left focus:outline-none group">
                <span className="text-xl font-medium text-gray-200 group-hover:text-white transition-colors">{question}</span>
                <span className="ml-6 flex-shrink-0 text-gray-400 group-hover:text-white transition-colors">
                    <svg className={`w-6 h-6 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                </span>
            </button>
            <AnimatePresence>
                {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <p className="pt-4 text-gray-400 leading-relaxed text-lg">{answer}</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

const FAQSection = () => {
    return (
        <section className="w-full py-32 px-6 bg-black relative z-10 flex flex-col items-center font-outfit">
            <div className="max-w-3xl w-full">
                <h2 className="text-4xl font-light text-white mb-12">Frequently Asked Questions</h2>
                <div className="divide-y divide-white/5">
                    <FAQItem question="What is Atlas?" answer="Atlas is a premium, cinematic streaming platform designed to provide unmatched video quality and a frictionless viewing experience across all your devices." />
                    <FAQItem question="Are there any ads on the Free plan?" answer="Yes, the Basic tier is ad-supported to keep it free. Upgrading to Pro or Ultra removes all advertisements entirely." />
                    <FAQItem question="Can I cancel my subscription anytime?" answer="Absolutely. There are no commitments or hidden fees. You can cancel or pause your subscription at any time from your account settings." />
                    <FAQItem question="What devices are supported?" answer="Atlas is available via our Web Player on Windows, macOS, and Linux. Mobile and TV apps are coming soon. The Pro and Ultra plans include browser extensions for an enhanced desktop experience." />
                </div>
            </div>
        </section>
    )
}

const PricingCard = ({ title, price, subtitle, features, popular }) => {
    return (
        <div className={`relative p-10 rounded-3xl flex flex-col transition-all duration-500 font-outfit ${popular ? 'bg-white/5 border border-white/20 backdrop-blur-xl shadow-2xl' : 'bg-transparent border border-white/5 hover:border-white/10'}`}>
            {popular && <div className="absolute top-0 right-10 -translate-y-1/2 bg-white text-black text-xs font-bold uppercase tracking-widest px-4 py-1 rounded-full">Recommended</div>}
            <div className="mb-8">
                <h3 className="text-2xl font-light text-white mb-2 tracking-wide">{title}</h3>
                <p className="text-sm text-gray-500">{subtitle}</p>
            </div>
            <div className="flex items-baseline gap-1 mb-10 border-b border-white/10 pb-8">
                <span className="text-5xl font-medium text-white">{price}</span>
                {price !== 'Free' && <span className="text-sm text-gray-500">/mo</span>}
            </div>
            <ul className="space-y-5 w-full flex-1 mb-12">
                {features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-4 text-gray-300">
                        <svg className="w-4 h-4 text-gray-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        {feature}
                    </li>
                ))}
            </ul>
            <Link to="/signup" className={`mt-auto w-full py-4 rounded-full text-sm font-medium tracking-widest uppercase flex justify-center items-center transition-colors ${popular ? 'bg-white text-black hover:bg-gray-200' : 'bg-white/5 text-white hover:bg-white/10'}`}>
                Select Plan
            </Link>
        </div>
    );
};

const LandingMerged = () => {
    const [isAuthMode, setIsAuthMode] = useState(false);
    const [isLightsOff, setIsLightsOff] = useState(false);

    const handleBeginExploring = () => {
        setIsLightsOff(true);
        setTimeout(() => {
            setIsAuthMode(true);
            setTimeout(() => {
                setIsLightsOff(false);
            }, 100);
        }, 1200); // Wait 1.2s for the dark transition
    };

    const handleCancelAuth = () => {
        setIsLightsOff(true);
        setTimeout(() => {
            setIsAuthMode(false);
            setTimeout(() => setIsLightsOff(false), 100);
        }, 1200);
    };

    return (
        <main className="relative w-full bg-black text-white selection:bg-white selection:text-black antialiased font-outfit font-light min-h-screen" style={{ scrollbarGutter: 'stable' }}>
            <section className="relative min-h-screen w-full flex flex-col items-center justify-center">
                <LampContainerMerged isAuthMode={isAuthMode} isLightsOff={isLightsOff}>
                    <AnimatePresence mode="wait">
                        {!isAuthMode && !isLightsOff && (
                            <motion.div key="hero" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -30, scale: 0.95 }} transition={{ duration: 0.5 }} className="flex flex-col items-center pointer-events-auto">
                                <motion.h1 initial={{ opacity: 0, filter: 'blur(10px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ delay: 0.5, duration: 1.5 }} className="text-center text-7xl md:text-8xl font-light tracking-widest text-white mb-8">
                                    ATLAS
                                </motion.h1>
                                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 1 }} className="text-center text-xl md:text-2xl font-light max-w-2xl text-gray-400 leading-relaxed">
                                    Stream like never before.<br />
                                    <span className="text-white">An uninterrupted, personalized cinematic experience tailored entirely to your taste. All in one place.</span>
                                </motion.p>
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 1 }} className="mt-16">
                                    <button onClick={handleBeginExploring} className="px-10 py-4 rounded-full border border-white/20 hover:border-white/60 hover:bg-white/5 transition-all text-sm tracking-[0.2em] uppercase backdrop-blur-md">
                                        Begin Exploring
                                    </button>
                                </motion.div>
                            </motion.div>
                        )}
                        {isAuthMode && !isLightsOff && (
                            <AuthForm key="auth" onCancel={handleCancelAuth} />
                        )}
                    </AnimatePresence>
                </LampContainerMerged>
            </section>

            {/* Rest of the page fades out when in Auth Mode or Lights Off */}
            <AnimatePresence>
                {!isAuthMode && !isLightsOff && (
                    <motion.div key="rest" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
                        <DeviceClusterSection />

                        <section className="relative w-full py-32 px-6 bg-black flex justify-center">
                            <div className="max-w-6xl w-full">
                                <div className="text-center mb-20">
                                    <h2 className="text-4xl font-light text-white mb-4">Simple, transparent pricing.</h2>
                                    <p className="text-gray-500">No hidden fees. Cancel at any time.</p>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <PricingCard
                                        title="Basic"
                                        subtitle="Essential streaming for casual viewers."
                                        price="Free"
                                        features={['Personalized Recommendations', '1080p HD Streaming', 'Standard Catalog Access', 'Ad-supported Experience', '1 Active Device']}
                                    />
                                    <PricingCard
                                        title="Pro"
                                        subtitle="The ultimate balance of quality and speed."
                                        price="$2.99"
                                        popular={true}
                                        features={['1080p Higher Bitrate', 'Faster Dedicated Servers', 'Zero Advertisements', 'Extensions Available', 'Up to 3 Devices']}
                                    />
                                    <PricingCard
                                        title="Family"
                                        subtitle="Share the magic. One subscription for the whole house."
                                        price="$4.99"
                                        features={['4K Ultra HD & HDR', 'Early Access to Premieres', 'Premium Extensions Available', 'Unlimited Active Devices', 'Family Sharing Included']}
                                    />
                                </div>
                            </div>
                        </section>

                        <FAQSection />

                        <footer className="w-full py-20 px-6 border-t border-white/5 flex flex-col items-center text-gray-600 bg-black">
                            <LogoA className="w-10 h-10 mb-8 grayscale opacity-30" />
                            <p className="tracking-widest uppercase text-xs mb-4">Atlas Cinematic</p>
                            <div className="flex gap-6 text-sm">
                                <a href="#" className="hover:text-white transition-colors">Privacy</a>
                                <a href="#" className="hover:text-white transition-colors">Terms</a>
                                <a href="#" className="hover:text-white transition-colors">Support</a>
                            </div>
                        </footer>
                    </motion.div>
                )}
            </AnimatePresence>
        </main>
    );
};

export default LandingMerged;
