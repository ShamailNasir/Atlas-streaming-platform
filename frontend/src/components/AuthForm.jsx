import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// ── WebGL Shader (SLOWER speed) ──
const vertexSource = `attribute vec4 a_position; void main() { gl_Position = a_position; }`;
const fragmentSource = `
precision mediump float;
uniform vec2 iResolution; uniform float iTime; uniform vec2 iMouse; uniform vec3 u_color;
void mainImage(out vec4 fragColor, in vec2 fragCoord){
    vec2 p = (2.0 * fragCoord - iResolution.xy) / min(iResolution.x, iResolution.y);
    float time = iTime * 0.15;
    
    // Smooth, organic fluid distortion
    for(float i = 1.0; i < 5.0; i++) {
        p.x += 0.6 / i * cos(i * 2.5 * p.y + time);
        p.y += 0.6 / i * cos(i * 1.5 * p.x + time);
    }
    
    float glow = smoothstep(0.8, 0.2, abs(sin(p.x + p.y)));
    
    // Sexy color shifting between base, cyan, and deep pink
    vec3 shift1 = vec3(0.0, 0.5, 0.8); 
    vec3 shift2 = vec3(0.8, 0.1, 0.5); 
    
    vec3 finalColor = mix(u_color, shift1, sin(time * 0.8 + p.x) * 0.3 + 0.3);
    finalColor = mix(finalColor, shift2, cos(time * 0.6 + p.y) * 0.3 + 0.3);
    
    fragColor = vec4(finalColor * glow * 1.2, 1.0);
}
void main() { mainImage(gl_FragColor, gl_FragCoord.xy); }`;

// ── Icons ──
const MailIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>);
const LockIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>);
const UserIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>);
const EyeIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>);
const EyeOffIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>);
const ArrowIcon = () => (<svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>);

// ── SmokeyBackground (SLOWER) ──
export function SmokeyBackground({ color = "#6D28D9", opacity = 1 }) {
    const canvasRef = useRef(null);
    const mouseRef = useRef({ x: 0, y: 0 });
    const hoveringRef = useRef(false);
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const gl = canvas.getContext("webgl");
        if (!gl) return;
        const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; } return s; };
        const vs = compile(gl.VERTEX_SHADER, vertexSource), fs = compile(gl.FRAGMENT_SHADER, fragmentSource);
        if (!vs || !fs) return;
        const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
        gl.useProgram(prog);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
        const pos = gl.getAttribLocation(prog, "a_position"); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
        const uRes = gl.getUniformLocation(prog, "iResolution"), uTime = gl.getUniformLocation(prog, "iTime"), uMouse = gl.getUniformLocation(prog, "iMouse"), uColor = gl.getUniformLocation(prog, "u_color");
        const hex = (h) => [parseInt(h.substring(1,3),16)/255, parseInt(h.substring(3,5),16)/255, parseInt(h.substring(5,7),16)/255];
        const start = Date.now(); const [r,g,b] = hex(color); gl.uniform3f(uColor, r, g, b);
        let id;
        const render = () => {
            const w = canvas.clientWidth, h = canvas.clientHeight; canvas.width = w; canvas.height = h;
            gl.viewport(0,0,w,h); gl.uniform2f(uRes,w,h); gl.uniform1f(uTime,(Date.now()-start)/1000);
            gl.uniform2f(uMouse, hoveringRef.current ? mouseRef.current.x : w/2, hoveringRef.current ? h-mouseRef.current.y : h/2);
            gl.drawArrays(gl.TRIANGLES,0,6); id = requestAnimationFrame(render);
        };
        const onMove = (e) => { const r = canvas.getBoundingClientRect(); mouseRef.current = { x: e.clientX-r.left, y: e.clientY-r.top }; };
        canvas.addEventListener("mousemove", onMove);
        canvas.addEventListener("mouseenter", () => { hoveringRef.current = true; });
        canvas.addEventListener("mouseleave", () => { hoveringRef.current = false; });
        render();
        return () => cancelAnimationFrame(id);
    }, [color]);
    
    return (
        <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity }} 
            transition={{ duration: 1.5, ease: "easeInOut" }}
            className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none"
        >
            <canvas ref={canvasRef} className="w-full h-full" />
            <div className="absolute inset-0 backdrop-blur-[4px]" />
            <div className="absolute inset-0 bg-black/40" />
        </motion.div>
    );
}

export const AuthForm = ({ onAuthSuccess, onCancel }) => {
    const [isLogin, setIsLogin] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(''); setLoading(true);
        try {
            const { default: authService } = await import('../services/auth');
            let user;
            if (isLogin) {
                const res = await authService.login(email, password);
                user = res.user;
            } else {
                const res = await authService.register(name, email, password);
                user = res.user;
            }
            try { await authService.mergeAndSyncLibraryOnLogin(); } catch (err) {}
            window.dispatchEvent(new Event('libraryUpdated'));
            
            if (onAuthSuccess) onAuthSuccess(user);
            else window.location.href = '/';
            
        } catch (err) {
            setError(typeof err.response?.data?.detail === 'string'
                ? err.response.data.detail
                : 'Account service unavailable. Please try again shortly.');
        } finally { setLoading(false); }
    };

    const inputClass = "w-full pl-11 pr-4 py-4 text-sm font-light tracking-wide text-white rounded-2xl border outline-none transition-all duration-300 focus:ring-1 focus:ring-purple-400/30 focus:border-purple-400/30 placeholder:text-gray-600 placeholder:font-light placeholder:tracking-wide font-outfit";
    const inputStyle = { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.07)' };

    return (
        <motion.div 
            initial={{ opacity: 0, y: 30, scale: 0.95 }} 
            animate={{ opacity: 1, y: 0, scale: 1 }} 
            exit={{ opacity: 0, y: -30, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} 
            className="w-full max-w-[420px] relative z-50 pointer-events-auto font-outfit"
        >
            <div className="p-10 space-y-7 rounded-3xl border relative overflow-hidden" style={{ backgroundColor: 'rgba(8,8,18,0.75)', backdropFilter: 'blur(40px)', WebkitBackdropFilter: 'blur(40px)', borderColor: 'rgba(255,255,255,0.06)', boxShadow: '0 40px 120px rgba(76, 29, 149, 0.15), 0 0 0 1px rgba(255,255,255,0.03) inset' }}>
                
                {/* Close Button */}
                {onCancel && (
                    <button onClick={onCancel} className="absolute top-5 right-5 p-2 text-gray-600 hover:text-white transition-all duration-300 rounded-full hover:bg-white/5">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                )}

                {/* Title — matches Atlas's font-light tracking-widest style */}
                <div className="text-center mb-2">
                    <h2 className="text-2xl font-light tracking-[0.15em] text-white uppercase">
                        {isLogin ? 'Welcome Back' : 'Create Account'}
                    </h2>
                    <p className="mt-3 text-xs text-gray-500 font-light tracking-[0.15em] uppercase">
                        {isLogin ? 'Sign in to continue to Atlas' : 'Join the cinematic experience'}
                    </p>
                </div>

                {/* Error */}
                <AnimatePresence>
                    {error && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-xs font-light text-red-400 bg-red-500/5 border border-red-500/10 rounded-2xl px-4 py-3 text-center tracking-wide">
                            {error}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <AnimatePresence>
                        {!isLogin && (
                            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="relative group">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-purple-400 transition-colors duration-300"><UserIcon /></div>
                                <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Full Name" required={!isLogin} className={inputClass} style={inputStyle} />
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className="relative group">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-purple-400 transition-colors duration-300"><MailIcon /></div>
                        <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email address" required className={inputClass} style={inputStyle} />
                    </div>
                    <div className="relative group">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-purple-400 transition-colors duration-300"><LockIcon /></div>
                        <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required className={`${inputClass} !pr-12`} style={inputStyle} />
                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400 transition-colors duration-300">
                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                        </button>
                    </div>
                    
                    <div className="pt-2">
                        <motion.button type="submit" disabled={loading} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} className="w-full flex items-center justify-center gap-3 py-4 rounded-full text-white text-xs font-light tracking-[0.2em] uppercase transition-all duration-300 disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #7C3AED, #6D28D9)', boxShadow: '0 8px 40px rgba(124, 58, 237, 0.2)' }}>
                            {loading ? <div className="w-4 h-4 border border-white/30 border-t-white rounded-full animate-spin" /> : <><span>{isLogin ? 'Sign In' : 'Sign Up'}</span><ArrowIcon /></>}
                        </motion.button>
                    </div>
                </form>

                {/* Divider */}
                <div className="flex items-center gap-4">
                    <div className="flex-1 h-px" style={{ backgroundColor: 'rgba(255,255,255,0.05)' }} />
                    <span className="text-[9px] uppercase tracking-[0.25em] font-light" style={{ color: '#4b5563' }}>or</span>
                    <div className="flex-1 h-px" style={{ backgroundColor: 'rgba(255,255,255,0.05)' }} />
                </div>

                {/* Google */}
                <button className="w-full flex items-center justify-center gap-3 py-3.5 rounded-full border text-xs font-light tracking-[0.15em] uppercase transition-all duration-300 hover:bg-white/[0.03] active:scale-[0.99]" style={{ color: '#9ca3af', borderColor: 'rgba(255,255,255,0.06)' }}>
                    <svg className="w-4 h-4" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039L38.802 8.841C34.553 4.806 29.613 2.5 24 2.5 11.983 2.5 2.5 11.983 2.5 24s9.483 21.5 21.5 21.5S45.5 36.017 45.5 24c0-1.538-.135-3.022-.389-4.417z"/><path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12.5 24 12.5c3.059 0 5.842 1.154 7.961 3.039l5.839-5.841C34.553 4.806 29.613 2.5 24 2.5 16.318 2.5 9.642 6.723 6.306 14.691z"/><path fill="#4CAF50" d="M24 45.5c5.613 0 10.553-2.306 14.802-6.341l-5.839-5.841C30.842 35.846 27.059 38 24 38c-5.039 0-9.345-2.608-11.124-6.481l-6.571 4.819C9.642 41.277 16.318 45.5 24 45.5z"/><path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l5.839 5.841C44.196 35.123 45.5 29.837 45.5 24c0-1.538-.135-3.022-.389-4.417z"/></svg>
                    Continue with Google
                </button>

                {/* Footer */}
                <p className="text-center text-xs font-light tracking-wide" style={{ color: '#6b7280' }}>
                    {isLogin ? "Don't have an account? " : "Already have an account? "}
                    <button type="button" onClick={() => { setIsLogin(!isLogin); setError(''); }} className="font-normal text-purple-400 hover:text-purple-300 transition-colors duration-300 tracking-wide">
                        {isLogin ? 'Sign Up' : 'Sign In'}
                    </button>
                </p>
            </div>
        </motion.div>
    );
};
