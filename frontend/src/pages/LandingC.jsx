import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { LogoC } from '../components/Logos';

// ── Minimalist Glass Lamp Effect ──
const LampContainerC = ({ children }) => {
    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden w-full z-0 bg-black">
            <div className="absolute top-8 left-8 z-[100] flex items-center gap-4">
                <LogoC className="w-10 h-10" />
                <span className="text-white font-medium text-lg tracking-widest font-outfit">ATLAS <span className="text-gray-600 text-xs ml-2 tracking-normal uppercase">Variant C: Frosted Glass</span></span>
            </div>

            <div className="relative flex w-full flex-1 items-center justify-center isolate z-0" style={{ transform: 'scaleY(1.25)' }}>
                {/* Extremely soft, diffuse white/purple glow */}
                <motion.div initial={{ opacity: 0.2 }} animate={{ opacity: 0.4 }} transition={{ duration: 4, repeat: Infinity, repeatType: "mirror", ease: 'easeInOut' }} className="absolute inset-auto right-1/2 h-56 overflow-visible" style={{ backgroundImage: 'conic-gradient(from 70deg at center top, #e2e8f0, transparent, transparent)' }}>
                    <div className="absolute w-full left-0 h-40 bottom-0 z-20 bg-black [mask-image:linear-gradient(to_top,white,transparent)]" />
                    <div className="absolute w-40 h-full left-0 bottom-0 z-20 bg-black [mask-image:linear-gradient(to_right,white,transparent)]" />
                </motion.div>

                <motion.div initial={{ opacity: 0.2 }} animate={{ opacity: 0.4 }} transition={{ duration: 4, repeat: Infinity, repeatType: "mirror", ease: 'easeInOut' }} className="absolute inset-auto left-1/2 h-56 overflow-visible" style={{ backgroundImage: 'conic-gradient(from 290deg at center top, transparent, transparent, #c084fc)' }}>
                    <div className="absolute w-40 h-full right-0 bottom-0 z-20 bg-black [mask-image:linear-gradient(to_left,white,transparent)]" />
                    <div className="absolute w-full right-0 h-40 bottom-0 z-20 bg-black [mask-image:linear-gradient(to_top,white,transparent)]" />
                </motion.div>

                <div className="absolute top-1/2 h-48 w-full blur-3xl bg-black" style={{ transform: 'translateY(3rem) scaleX(1.5)' }} />
                
                {/* Frosted Glass Plate */}
                <div className="absolute inset-auto z-40 h-64 w-full md:w-[800px] rounded-full border border-white/5 bg-white/[0.02] backdrop-blur-3xl shadow-[0_0_100px_rgba(255,255,255,0.02)]" style={{ transform: 'translateY(-2rem)' }} />
                
                <div className="absolute inset-auto z-50 h-[1px] w-[30rem] bg-gradient-to-r from-transparent via-white/50 to-transparent" style={{ transform: 'translateY(-7rem)' }} />
                <div className="absolute inset-auto z-40 h-44 w-full bg-black" style={{ transform: 'translateY(-12.5rem)' }} />
            </div>

            <div className="relative z-50 flex flex-col items-center px-5 w-full" style={{ transform: 'translateY(-15rem)' }}>
                {children}
            </div>
        </div>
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
        <section className="w-full py-32 px-6 bg-black relative z-10 flex flex-col items-center">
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

const PricingCard = ({ title, price, subtitle, features, popular, index }) => {
    return (
        <div className={`relative p-10 rounded-3xl flex flex-col transition-all duration-500 ${popular ? 'bg-white/5 border border-white/20 backdrop-blur-xl shadow-2xl' : 'bg-transparent border border-white/5 hover:border-white/10'}`}>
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

const LandingC = () => {
    return (
        <main className="relative w-full bg-black text-white selection:bg-white selection:text-black antialiased font-outfit font-light">
            <section className="relative h-screen w-full flex flex-col items-center justify-center">
                <LampContainerC>
                    <motion.h1 initial={{ opacity: 0, filter: 'blur(10px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ delay: 0.5, duration: 1.5 }} className="text-center text-7xl md:text-8xl font-light tracking-widest text-white mb-8">
                        ATLAS
                    </motion.h1>
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1, duration: 1 }} className="text-center text-xl md:text-2xl font-light max-w-2xl text-gray-400 leading-relaxed">
                        Unmatched Quality. Unbeatable Price.<br/>
                        <span className="text-white">Experience cinema better than ever before. Focus on what matters—flawless, easy streaming.</span>
                    </motion.p>
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5, duration: 1 }} className="mt-16">
                        <Link to="/login" className="px-10 py-4 rounded-full border border-white/20 hover:border-white/60 hover:bg-white/5 transition-all text-sm tracking-[0.2em] uppercase backdrop-blur-md">
                            Begin Exploring
                        </Link>
                    </motion.div>
                </LampContainerC>
            </section>

            <section className="relative w-full py-32 px-6 bg-black flex justify-center">
                <div className="max-w-6xl w-full">
                    <div className="text-center mb-20">
                        <h2 className="text-4xl font-light text-white mb-4">Simple, transparent pricing.</h2>
                        <p className="text-gray-500">No hidden fees. Cancel at any time.</p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <PricingCard title="Basic" subtitle="Essential streaming for casual viewers." price="Free" features={['1080p HD Streaming', 'Standard Catalog Access', 'Ad-supported Experience', '1 Active Device', 'Web Player Only']} index={0} />
                        <PricingCard title="Pro" subtitle="The ultimate balance of quality and speed." price="$9.99" popular={true} features={['1080p Higher Bitrate', 'Fast Dedicated Servers', 'Zero Advertisements', 'Browser Extensions Available', 'Up to 3 Devices']} index={1} />
                        <PricingCard title="Ultra" subtitle="Cinematic perfection without compromise." price="$14.99" features={['4K Ultra HD & HDR', 'Early Access to Premieres', 'Premium Extensions Available', 'Unlimited Active Devices', 'Family Sharing Included']} index={2} />
                    </div>
                </div>
            </section>

            <FAQSection />

            <footer className="w-full py-20 px-6 border-t border-white/5 flex flex-col items-center text-gray-600 bg-black">
                <LogoC className="w-10 h-10 mb-8 grayscale opacity-30" />
                <p className="tracking-widest uppercase text-xs mb-4">Atlas Cinematic</p>
                <div className="flex gap-6 text-sm"><a href="#" className="hover:text-white transition-colors">Privacy</a><a href="#" className="hover:text-white transition-colors">Terms</a><a href="#" className="hover:text-white transition-colors">Support</a></div>
            </footer>
        </main>
    );
};

export default LandingC;
