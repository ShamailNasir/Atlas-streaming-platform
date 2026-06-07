import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { LogoA } from '../components/Logos';

// ── Lamp Effect with Realistic Flicker ──
const LampContainer = ({ children }) => {
    const flickerOpacity = [1, 1, 0.9, 1, 0.4, 0.8, 1, 1, 0.7, 1];
    const flickerTimes = [0, 0.1, 0.2, 0.5, 0.52, 0.54, 0.56, 0.8, 0.85, 1];

    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden w-full z-0" style={{ backgroundColor: '#020617' }}>
            <div className="absolute top-6 left-6 z-[100] flex items-center gap-3">
                <LogoA className="w-10 h-10" />
                <span className="text-white font-bold text-xl tracking-wide">ATLAS <span className="text-gray-500 text-sm ml-2">Variant A: Deep Void</span></span>
            </div>

            <div className="relative flex w-full flex-1 items-center justify-center isolate z-0" style={{ transform: 'scaleY(1.25)' }}>
                {/* Left conic gradient */}
                <motion.div animate={{ opacity: flickerOpacity, width: '30rem' }} transition={{ opacity: { duration: 5, repeat: Infinity, times: flickerTimes, ease: 'linear' }, width: { duration: 1.2, ease: 'easeInOut' } }} className="absolute inset-auto right-1/2 h-56 overflow-visible" style={{ backgroundImage: 'conic-gradient(from 70deg at center top, #7C3AED, transparent, transparent)' }}>
                    <div className="absolute w-full left-0 h-40 bottom-0 z-20" style={{ backgroundColor: '#020617', maskImage: 'linear-gradient(to top, white, transparent)', WebkitMaskImage: 'linear-gradient(to top, white, transparent)' }} />
                    <div className="absolute w-40 h-full left-0 bottom-0 z-20" style={{ backgroundColor: '#020617', maskImage: 'linear-gradient(to right, white, transparent)', WebkitMaskImage: 'linear-gradient(to right, white, transparent)' }} />
                </motion.div>

                {/* Right conic gradient */}
                <motion.div animate={{ opacity: flickerOpacity, width: '30rem' }} transition={{ opacity: { duration: 5, repeat: Infinity, times: flickerTimes, ease: 'linear' }, width: { duration: 1.2, ease: 'easeInOut' } }} className="absolute inset-auto left-1/2 h-56 overflow-visible" style={{ backgroundImage: 'conic-gradient(from 290deg at center top, transparent, transparent, #7C3AED)' }}>
                    <div className="absolute w-40 h-full right-0 bottom-0 z-20" style={{ backgroundColor: '#020617', maskImage: 'linear-gradient(to left, white, transparent)', WebkitMaskImage: 'linear-gradient(to left, white, transparent)' }} />
                    <div className="absolute w-full right-0 h-40 bottom-0 z-20" style={{ backgroundColor: '#020617', maskImage: 'linear-gradient(to top, white, transparent)', WebkitMaskImage: 'linear-gradient(to top, white, transparent)' }} />
                </motion.div>

                <div className="absolute top-1/2 h-48 w-full blur-2xl" style={{ transform: 'translateY(3rem) scaleX(1.5)', backgroundColor: '#020617' }} />
                <div className="absolute top-1/2 z-50 h-48 w-full bg-transparent opacity-10 backdrop-blur-md" />
                <div className="absolute inset-auto z-50 h-36 w-[28rem] rounded-full opacity-50 blur-3xl" style={{ backgroundColor: '#7C3AED', transform: 'translateY(-50%)' }} />

                <motion.div initial={{ width: '8rem', opacity: 0 }} animate={{ width: '16rem', opacity: flickerOpacity }} transition={{ opacity: { duration: 5, repeat: Infinity, times: flickerTimes, ease: 'linear' }, width: { delay: 0.3, duration: 1.2, ease: 'easeInOut' } }} className="absolute inset-auto z-30 h-36 rounded-full blur-2xl" style={{ backgroundColor: '#8B5CF6', transform: 'translateY(-6rem)' }} />
                <motion.div initial={{ width: '15rem' }} animate={{ width: '30rem' }} transition={{ delay: 0.3, duration: 1.2, ease: 'easeInOut' }} className="absolute inset-auto z-50 h-0.5" style={{ backgroundColor: '#A78BFA', transform: 'translateY(-7rem)', boxShadow: '0 0 20px 2px #A78BFA' }} />
                <div className="absolute inset-auto z-40 h-44 w-full" style={{ backgroundColor: '#020617', transform: 'translateY(-12.5rem)' }} />
            </div>

            <div className="relative z-50 flex flex-col items-center px-5 w-full" style={{ transform: 'translateY(-15rem)' }}>
                {children}
            </div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 1 }} className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
                <span className="text-[10px] uppercase tracking-[0.4em] text-gray-500 font-bold">Scroll</span>
                <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }} className="w-5 h-8 rounded-full border-2 border-gray-700 flex justify-center p-1">
                    <div className="w-1 h-2 bg-purple-500 rounded-full" />
                </motion.div>
            </motion.div>
        </div>
    );
};

const particles = Array.from({ length: 30 }, (_, i) => ({ id: i, x: Math.random() * 100, y: Math.random() * 100, size: Math.random() * 3 + 1, duration: Math.random() * 8 + 6, delay: Math.random() * 4 }));

const PricingCard = ({ title, price, subtitle, features, popular, scrollYProgress, index }) => {
    const y = useTransform(scrollYProgress, [0, 0.4, 1], [150 + index * 40, 0, 0]);
    const opacity = useTransform(scrollYProgress, [0, 0.3, 0.8], [0, 1, 1]);
    const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], [30, 0, 0]);

    return (
        <motion.div style={{ y, opacity, rotateX, transformStyle: "preserve-3d" }} className={`relative p-8 rounded-[2rem] border flex flex-col transition-all duration-300 hover:-translate-y-2 ${popular ? 'bg-gradient-to-b from-[#1a1432] to-[#0f0b24] border-purple-500/50 shadow-[0_0_50px_-12px_rgba(124,58,237,0.4)]' : 'bg-[#0f111a] border-white/10 hover:border-white/20'}`}>
            {popular && <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-[11px] font-bold uppercase tracking-[0.2em] px-5 py-1.5 rounded-full shadow-lg">Most Popular</div>}
            <div className="mb-6"><h3 className="text-xl font-bold text-white mb-2">{title}</h3><p className="text-sm text-gray-400 font-medium h-10">{subtitle}</p></div>
            <div className="flex items-baseline gap-1 mb-8"><span className="text-5xl font-black text-white">{price}</span>{price !== 'Free' && <span className="text-sm text-gray-400 font-medium">/mo</span>}</div>
            <ul className="space-y-4 mb-10 w-full flex-1">
                {features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3 text-[15px] font-medium text-gray-300 leading-snug">
                        <svg className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                        {feature}
                    </li>
                ))}
            </ul>
            <Link to="/signup" className={`mt-auto w-full py-4 rounded-xl text-[15px] font-bold tracking-wide flex justify-center items-center gap-2 transition-all active:scale-95 ${popular ? 'bg-white text-black hover:bg-gray-200 shadow-xl' : 'bg-white/5 text-white hover:bg-white/10 border border-white/10'}`}>
                Get Started
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </Link>
        </motion.div>
    );
};

const FeatureBento = () => {
    return (
        <section className="w-full py-24 px-6 bg-[#020617] relative z-10 flex flex-col items-center">
            <div className="max-w-7xl w-full">
                <div className="mb-16">
                    <h2 className="text-4xl md:text-5xl font-black text-white mb-4">Everything you need.</h2>
                    <p className="text-gray-400 text-lg max-w-2xl">Atlas provides a seamless, immersive ecosystem tailored for true cinephiles.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 auto-rows-[250px]">
                    <div className="md:col-span-2 rounded-[2rem] bg-gradient-to-br from-[#0f111a] to-[#0a0c14] border border-white/5 p-8 flex flex-col justify-end relative overflow-hidden group">
                        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1000')] bg-cover bg-center opacity-20 mix-blend-overlay group-hover:scale-105 transition-transform duration-700"></div>
                        <h3 className="text-2xl font-bold text-white relative z-10">4K HDR Streaming</h3>
                        <p className="text-gray-400 relative z-10 mt-2">Crystal clear visuals with Dolby Atmos spatial audio support on Ultra plans.</p>
                    </div>
                    <div className="rounded-[2rem] bg-gradient-to-br from-[#1a1432] to-[#0f0b24] border border-purple-500/20 p-8 flex flex-col justify-end relative">
                        <h3 className="text-xl font-bold text-white">Ad-Free</h3>
                        <p className="text-gray-400 mt-2 text-sm">Zero interruptions. Pure cinema.</p>
                    </div>
                    <div className="rounded-[2rem] bg-[#0f111a] border border-white/5 p-8 flex flex-col justify-end relative">
                        <h3 className="text-xl font-bold text-white">Cross-Platform Sync</h3>
                        <p className="text-gray-400 mt-2 text-sm">Start on your TV, finish on your phone.</p>
                    </div>
                    <div className="md:col-span-2 rounded-[2rem] bg-[#0f111a] border border-white/5 p-8 flex flex-col justify-end relative">
                        <h3 className="text-2xl font-bold text-white">Smart Recommendations</h3>
                        <p className="text-gray-400 mt-2">Our AI learns your taste to deliver the perfect Picked For You catalog.</p>
                    </div>
                </div>
            </div>
        </section>
    )
}

const LandingA = () => {
    const containerRef = useRef(null);
    const { scrollYProgress } = useScroll({ target: containerRef, offset: ["start end", "end end"] });

    return (
        <main className="relative w-full bg-[#020617] text-white selection:bg-purple-500 antialiased overflow-x-hidden">
            <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
                {particles.map(p => (
                    <motion.div key={p.id} className="absolute rounded-full" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, height: p.size, backgroundColor: 'rgba(139, 92, 246, 0.25)', boxShadow: '0 0 10px rgba(139, 92, 246, 0.5)' }} animate={{ y: [0, -60, 0], opacity: [0, 0.8, 0] }} transition={{ duration: p.duration, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }} />
                ))}
            </div>

            <section className="relative h-screen w-full flex flex-col items-center justify-center">
                <LampContainer>
                    <motion.h1 initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 1.2, ease: [0.16, 1, 0.3, 1] }} className="text-center text-7xl md:text-9xl font-black tracking-tighter" style={{ background: 'linear-gradient(to bottom, #ffffff, #a1a1aa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', lineHeight: 1.05 }}>
                        Atlas
                    </motion.h1>
                    <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 1, ease: [0.16, 1, 0.3, 1] }} className="mt-6 text-center text-xl md:text-2xl font-medium max-w-2xl text-gray-300 leading-relaxed">
                        Unmatched Quality. Unbeatable Price.<br/>
                        <span className="text-purple-400 font-semibold">Experience cinema better than ever before. Focus on what matters—flawless, easy streaming.</span>
                    </motion.p>
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1, duration: 1, ease: [0.16, 1, 0.3, 1] }} className="mt-12 flex flex-col sm:flex-row items-center gap-6">
                        <Link to="/login" className="group relative inline-flex items-center justify-center">
                            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-indigo-500 to-purple-600 rounded-full blur-md opacity-75 group-hover:opacity-100 animate-gradient transition-opacity duration-500"></div>
                            <div className="relative flex items-center gap-3 px-10 py-4 bg-[#0a0a0f] rounded-full text-white font-bold text-lg tracking-wide transition-all group-active:scale-95 border border-white/10 group-hover:border-purple-500/50 group-hover:shadow-[inset_0_0_20px_rgba(124,58,237,0.3)]">
                                <span>Enter Atlas</span>
                                <svg className="w-5 h-5 group-hover:translate-x-1.5 transition-transform duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                            </div>
                        </Link>
                        <Link to="/signup" className="group relative flex items-center justify-center px-8 py-4">
                            <span className="relative z-10 text-gray-300 font-bold text-lg transition-colors group-hover:text-white tracking-wide">Create Account</span>
                            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 w-0 h-[2px] bg-purple-500 transition-all duration-300 group-hover:w-[60%]"></span>
                        </Link>
                    </motion.div>
                </LampContainer>
            </section>

            <FeatureBento />

            <section ref={containerRef} className="relative w-full flex flex-col items-center justify-center py-32 px-6" style={{ perspective: '1500px' }}>
                <div className="max-w-7xl w-full z-10">
                    <div className="text-center mb-24">
                        <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-500 mb-6 tracking-tight">Choose Your Universe</motion.h2>
                        <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-xl text-gray-400 font-medium">Flexible plans. No commitments. Cancel anytime.</motion.p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
                        <PricingCard title="Basic" subtitle="Essential streaming for casual viewers." price="Free" features={['1080p HD Streaming', 'Standard Catalog Access', 'Ad-supported Experience', '1 Active Device', 'Web Player Only']} index={0} scrollYProgress={scrollYProgress} />
                        <PricingCard title="Pro" subtitle="The ultimate balance of quality and speed." price="$9.99" popular={true} features={['1080p Higher Bitrate', 'Fast Dedicated Servers', 'Zero Advertisements', 'Browser Extensions Available', 'Up to 3 Devices']} index={1} scrollYProgress={scrollYProgress} />
                        <PricingCard title="Ultra" subtitle="Cinematic perfection without compromise." price="$14.99" features={['4K Ultra HD & HDR', 'Early Access to Premieres', 'Premium Extensions Available', 'Unlimited Active Devices', 'Family Sharing Included']} index={2} scrollYProgress={scrollYProgress} />
                    </div>
                </div>
            </section>

            <footer className="w-full py-12 px-6 border-t border-white/5 bg-[#020617] flex justify-between items-center text-sm text-gray-500">
                <div className="flex items-center gap-2"><LogoA className="w-6 h-6 grayscale opacity-50" /> <span>&copy; 2026 Atlas Cinematic.</span></div>
                <div className="flex gap-6"><a href="#" className="hover:text-white">Privacy</a><a href="#" className="hover:text-white">Terms</a></div>
            </footer>
        </main>
    );
};

export default LandingA;
