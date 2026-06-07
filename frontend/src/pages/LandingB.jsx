import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { LogoB } from '../components/Logos';

// ── Neon Pulse Lamp Effect ──
const LampContainerB = ({ children }) => {
    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden w-full z-0 bg-[#050510]">
            {/* Grid Background */}
            <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,#000_20%,transparent_100%)] pointer-events-none"></div>

            <div className="absolute top-6 left-6 z-[100] flex items-center gap-3">
                <LogoB className="w-12 h-12" />
                <span className="text-white font-bold text-xl tracking-wide font-outfit text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-cyan-400">ATLAS <span className="text-gray-500 text-sm ml-2 font-inter">Variant B: Neon Pulse</span></span>
            </div>

            <div className="relative flex w-full flex-1 items-center justify-center isolate z-0" style={{ transform: 'scaleY(1.25)' }}>
                {/* Aggressive Cyan/Purple Glows */}
                <motion.div animate={{ opacity: [0.8, 1, 0.8] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }} className="absolute inset-auto right-1/2 h-56 overflow-visible" style={{ backgroundImage: 'conic-gradient(from 70deg at center top, #c084fc, transparent, transparent)' }}>
                    <div className="absolute w-full left-0 h-40 bottom-0 z-20 bg-[#050510] [mask-image:linear-gradient(to_top,white,transparent)]" />
                    <div className="absolute w-40 h-full left-0 bottom-0 z-20 bg-[#050510] [mask-image:linear-gradient(to_right,white,transparent)]" />
                </motion.div>

                <motion.div animate={{ opacity: [0.8, 1, 0.8] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }} className="absolute inset-auto left-1/2 h-56 overflow-visible" style={{ backgroundImage: 'conic-gradient(from 290deg at center top, transparent, transparent, #2dd4bf)' }}>
                    <div className="absolute w-40 h-full right-0 bottom-0 z-20 bg-[#050510] [mask-image:linear-gradient(to_left,white,transparent)]" />
                    <div className="absolute w-full right-0 h-40 bottom-0 z-20 bg-[#050510] [mask-image:linear-gradient(to_top,white,transparent)]" />
                </motion.div>

                <div className="absolute top-1/2 h-48 w-full blur-2xl bg-[#050510]" style={{ transform: 'translateY(3rem) scaleX(1.5)' }} />
                <div className="absolute inset-auto z-50 h-36 w-[28rem] rounded-full opacity-60 blur-3xl bg-gradient-to-r from-purple-600 to-cyan-500" style={{ transform: 'translateY(-50%)' }} />

                <motion.div animate={{ width: ['12rem', '18rem', '12rem'] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }} className="absolute inset-auto z-30 h-36 rounded-full blur-2xl bg-cyan-400" style={{ transform: 'translateY(-6rem)' }} />
                <div className="absolute inset-auto z-50 h-[3px] w-[35rem] bg-gradient-to-r from-purple-500 via-cyan-300 to-purple-500" style={{ transform: 'translateY(-7rem)', boxShadow: '0 0 30px 5px rgba(45, 212, 191, 0.8)' }} />
                <div className="absolute inset-auto z-40 h-44 w-full bg-[#050510]" style={{ transform: 'translateY(-12.5rem)' }} />
            </div>

            <div className="relative z-50 flex flex-col items-center px-5 w-full" style={{ transform: 'translateY(-15rem)' }}>
                {children}
            </div>
        </div>
    );
};

const PricingCard = ({ title, price, subtitle, features, popular, scrollYProgress, index }) => {
    const y = useTransform(scrollYProgress, [0, 0.4, 1], [100 + index * 30, 0, 0]);
    const rotateY = useTransform(scrollYProgress, [0, 0.5, 1], [15 - index * 15, 0, 0]);
    const opacity = useTransform(scrollYProgress, [0, 0.3, 0.8], [0, 1, 1]);

    return (
        <motion.div style={{ y, opacity, rotateY, transformStyle: "preserve-3d" }} className={`relative p-8 rounded-2xl border flex flex-col transition-all duration-300 ${popular ? 'bg-gradient-to-b from-[#1c1132] to-[#0a0f1c] border-cyan-400/50 shadow-[0_0_40px_-10px_rgba(45,212,191,0.5)]' : 'bg-[#0f111a] border-white/10 hover:border-cyan-500/30 hover:shadow-[0_0_20px_-5px_rgba(45,212,191,0.2)]'}`}>
            {popular && <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-500 to-cyan-500 text-black text-xs font-black uppercase tracking-widest px-6 py-2 rounded-full shadow-[0_0_20px_rgba(45,212,191,0.5)]">Most Popular</div>}
            <div className="mb-6"><h3 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 mb-2">{title}</h3><p className="text-sm text-cyan-100/60 font-medium h-10">{subtitle}</p></div>
            <div className="flex items-baseline gap-1 mb-8"><span className="text-5xl font-black text-white">{price}</span>{price !== 'Free' && <span className="text-sm text-gray-500 font-bold">/mo</span>}</div>
            <ul className="space-y-4 mb-10 w-full flex-1">
                {features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3 text-[15px] font-medium text-gray-300 leading-snug">
                        <svg className="w-5 h-5 text-cyan-400 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        {feature}
                    </li>
                ))}
            </ul>
            <Link to="/signup" className={`mt-auto w-full py-4 rounded-lg text-[15px] font-black tracking-widest uppercase flex justify-center items-center gap-2 transition-all active:scale-95 ${popular ? 'bg-cyan-400 text-black hover:bg-cyan-300 shadow-[0_0_20px_rgba(45,212,191,0.4)]' : 'bg-transparent text-cyan-400 hover:bg-cyan-400/10 border border-cyan-400/30'}`}>
                Access Now
            </Link>
        </motion.div>
    );
};

const DeviceShowcase = () => {
    return (
        <section className="w-full py-32 px-6 bg-[#050510] relative z-10 flex flex-col items-center overflow-hidden">
            <div className="max-w-7xl w-full text-center">
                <h2 className="text-4xl md:text-5xl font-black text-white mb-6">Available Everywhere.</h2>
                <p className="text-gray-400 text-lg max-w-2xl mx-auto mb-20">Seamlessly switch between your phone, tablet, laptop, and TV without missing a beat.</p>
                
                <div className="relative w-full h-[400px] flex justify-center items-center perspective-[1000px]">
                    {/* Mock 3D devices */}
                    <motion.div initial={{ rotateY: -20, x: -100, opacity: 0 }} whileInView={{ rotateY: 15, x: -150, opacity: 1 }} transition={{ duration: 1 }} className="absolute w-48 h-80 bg-gray-900 border-[6px] border-gray-800 rounded-3xl shadow-2xl z-10 flex items-center justify-center">
                        <span className="text-cyan-500 font-bold">Mobile</span>
                    </motion.div>
                    <motion.div initial={{ y: 50, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} transition={{ duration: 0.8 }} className="absolute w-[600px] h-[350px] bg-[#0a0f1c] border-8 border-gray-800 rounded-xl shadow-[0_0_50px_rgba(124,58,237,0.3)] z-20 flex items-center justify-center">
                        <span className="text-purple-500 font-bold text-2xl">Desktop & Web</span>
                    </motion.div>
                    <motion.div initial={{ rotateY: 20, x: 100, opacity: 0 }} whileInView={{ rotateY: -15, x: 150, opacity: 1 }} transition={{ duration: 1 }} className="absolute w-64 h-48 bg-gray-900 border-[6px] border-gray-800 rounded-xl shadow-2xl z-10 flex items-center justify-center mt-20">
                        <span className="text-pink-500 font-bold">Tablet</span>
                    </motion.div>
                </div>
            </div>
        </section>
    );
}

const LandingB = () => {
    const containerRef = useRef(null);
    const { scrollYProgress } = useScroll({ target: containerRef, offset: ["start end", "end end"] });

    return (
        <main className="relative w-full bg-[#050510] text-white selection:bg-cyan-500 selection:text-black antialiased overflow-x-hidden font-outfit">
            <section className="relative h-screen w-full flex flex-col items-center justify-center">
                <LampContainerB>
                    <motion.h1 initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5, duration: 1, ease: "easeOut" }} className="text-center text-7xl md:text-[8rem] font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white via-white to-gray-600 leading-none">
                        ATLAS
                    </motion.h1>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8, duration: 1 }} className="mt-8 text-center text-xl md:text-2xl font-medium max-w-2xl text-gray-400">
                        Unmatched Quality. Unbeatable Price.<br/>
                        <span className="text-cyan-400 font-semibold drop-shadow-[0_0_10px_rgba(45,212,191,0.5)]">Experience cinema better than ever before.</span>
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 1 }} className="mt-14 flex flex-col sm:flex-row items-center gap-6">
                        <Link to="/login" className="group relative inline-flex items-center justify-center">
                            <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-purple-500 rounded-full blur opacity-70 group-hover:opacity-100 animate-pulse"></div>
                            <div className="relative flex items-center gap-3 px-12 py-4 bg-black rounded-full text-white font-black text-lg tracking-widest uppercase transition-transform active:scale-95 border border-white/20">
                                Enter Atlas
                            </div>
                        </Link>
                    </motion.div>
                </LampContainerB>
            </section>

            <DeviceShowcase />

            <section ref={containerRef} className="relative w-full flex flex-col items-center justify-center py-32 px-6 bg-[#050510]">
                <div className="max-w-7xl w-full z-10">
                    <div className="text-center mb-24">
                        <h2 className="text-5xl md:text-6xl font-black text-white mb-6 tracking-tight">Choose Your Universe</h2>
                        <p className="text-xl text-gray-400 font-medium">Flexible plans. No commitments. Cancel anytime.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <PricingCard title="Basic" subtitle="Essential streaming for casual viewers." price="Free" features={['1080p HD Streaming', 'Standard Catalog Access', 'Ad-supported Experience', '1 Active Device', 'Web Player Only']} index={0} scrollYProgress={scrollYProgress} />
                        <PricingCard title="Pro" subtitle="The ultimate balance of quality and speed." price="$9.99" popular={true} features={['1080p Higher Bitrate', 'Fast Dedicated Servers', 'Zero Advertisements', 'Browser Extensions Available', 'Up to 3 Devices']} index={1} scrollYProgress={scrollYProgress} />
                        <PricingCard title="Ultra" subtitle="Cinematic perfection without compromise." price="$14.99" features={['4K Ultra HD & HDR', 'Early Access to Premieres', 'Premium Extensions Available', 'Unlimited Active Devices', 'Family Sharing Included']} index={2} scrollYProgress={scrollYProgress} />
                    </div>
                </div>
            </section>
        </main>
    );
};

export default LandingB;
