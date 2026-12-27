import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

// ── WebGL Shader (SLOW) ──
const vertexSource = `attribute vec4 a_position; void main() { gl_Position = a_position; }`;
const fragmentSource = `
precision mediump float;
uniform vec2 iResolution; uniform float iTime; uniform vec2 iMouse; uniform vec3 u_color;
void mainImage(out vec4 fragColor, in vec2 fragCoord){
    vec2 p = (2.0 * fragCoord - iResolution.xy) / min(iResolution.x, iResolution.y);
    float time = iTime * 0.15;
    for(float i = 1.0; i < 5.0; i++) {
        p.x += 0.6 / i * cos(i * 2.5 * p.y + time);
        p.y += 0.6 / i * cos(i * 1.5 * p.x + time);
    }
    float glow = smoothstep(0.8, 0.2, abs(sin(p.x + p.y)));
    vec3 shift1 = vec3(0.0, 0.5, 0.8); 
    vec3 shift2 = vec3(0.8, 0.1, 0.5); 
    vec3 finalColor = mix(u_color, shift1, sin(time * 0.8 + p.x) * 0.3 + 0.3);
    finalColor = mix(finalColor, shift2, cos(time * 0.6 + p.y) * 0.3 + 0.3);
    fragColor = vec4(finalColor * glow * 1.2, 1.0);
}
void main() { mainImage(gl_FragColor, gl_FragCoord.xy); }`;

const UserIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>);
const MailIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>);
const LockIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>);
const EyeIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/></svg>);
const EyeOffIcon = ({ size = 16 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/></svg>);
const CheckIcon = ({ size = 10 }) => (<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>);

function SmokeyBackground({ color = "#3730A3" }) {
    const canvasRef = useRef(null); const mouseRef = useRef({ x: 0, y: 0 }); const hoveringRef = useRef(false);
    useEffect(() => {
        const canvas = canvasRef.current; if (!canvas) return;
        const gl = canvas.getContext("webgl"); if (!gl) return;
        const compile = (t,s) => { const sh = gl.createShader(t); gl.shaderSource(sh,s); gl.compileShader(sh); if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){gl.deleteShader(sh);return null;} return sh; };
        const vs = compile(gl.VERTEX_SHADER, vertexSource), fs = compile(gl.FRAGMENT_SHADER, fragmentSource);
        if (!vs||!fs) return;
        const prog = gl.createProgram(); gl.attachShader(prog,vs); gl.attachShader(prog,fs); gl.linkProgram(prog);
        if(!gl.getProgramParameter(prog,gl.LINK_STATUS)) return; gl.useProgram(prog);
        const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
        const pos = gl.getAttribLocation(prog,"a_position"); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
        const uRes=gl.getUniformLocation(prog,"iResolution"),uTime=gl.getUniformLocation(prog,"iTime"),uMouse=gl.getUniformLocation(prog,"iMouse"),uColor=gl.getUniformLocation(prog,"u_color");
        const hex = h => [parseInt(h.substring(1,3),16)/255, parseInt(h.substring(3,5),16)/255, parseInt(h.substring(5,7),16)/255];
        const start=Date.now(); const [r,g,b]=hex(color); gl.uniform3f(uColor,r,g,b);
        let id;
        const render = () => { const w=canvas.clientWidth,h=canvas.clientHeight; canvas.width=w; canvas.height=h; gl.viewport(0,0,w,h); gl.uniform2f(uRes,w,h); gl.uniform1f(uTime,(Date.now()-start)/1000); gl.uniform2f(uMouse,hoveringRef.current?mouseRef.current.x:w/2,hoveringRef.current?h-mouseRef.current.y:h/2); gl.drawArrays(gl.TRIANGLES,0,6); id=requestAnimationFrame(render); };
        const onMove = e => { const r = canvas.getBoundingClientRect(); mouseRef.current = { x:e.clientX-r.left, y:e.clientY-r.top }; };
        canvas.addEventListener("mousemove",onMove); canvas.addEventListener("mouseenter",()=>{hoveringRef.current=true;}); canvas.addEventListener("mouseleave",()=>{hoveringRef.current=false;});
        render(); return () => cancelAnimationFrame(id);
    }, [color]);
    return (<div className="absolute inset-0 w-full h-full overflow-hidden"><canvas ref={canvasRef} className="w-full h-full" /><div className="absolute inset-0 backdrop-blur-[2px]" /></div>);
}

function PasswordStrength({ password }) {
    const checks = [{ label: '6+ chars', ok: password.length >= 6 }, { label: 'Uppercase', ok: /[A-Z]/.test(password) }, { label: 'Number', ok: /\d/.test(password) }];
    if (!password) return null;
    return (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex gap-3 mt-2 px-1">
            {checks.map((c, i) => (<span key={i} className={`text-[10px] flex items-center gap-1 transition-colors ${c.ok ? 'text-emerald-400' : 'text-gray-700'}`}>{c.ok && <CheckIcon />} {c.label}</span>))}
        </motion.div>
    );
}

const Signup = ({ onAuthSuccess }) => {
    const navigate = useNavigate();
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault(); setError('');
        if (password !== confirmPassword) { setError('Passwords do not match'); return; }
        if (password.length < 6) { setError('Password must be at least 6 characters'); return; }
        setLoading(true);
        try {
            const { default: authService } = await import('../services/auth');
            const { token, user } = await authService.register(username, email, password);
            try { await authService.mergeAndSyncLibraryOnLogin(); } catch (e) {}
            window.dispatchEvent(new Event('libraryUpdated'));
            if (onAuthSuccess) onAuthSuccess(user);
            navigate('/');
        } catch (err) { setError(typeof err.response?.data?.detail === 'string'
                ? err.response.data.detail
                : 'Account service unavailable. Please try again shortly.'); }
        finally { setLoading(false); }
    };

    const inputClass = "w-full pl-11 pr-4 py-3.5 text-sm text-white rounded-xl border outline-none transition-all duration-300 focus:ring-2 focus:ring-indigo-500/40 placeholder:text-gray-600";
    const inputStyle = { backgroundColor: 'rgba(255,255,255,0.04)', borderColor: 'rgba(255,255,255,0.08)' };

    return (
        <main className="relative w-screen h-screen overflow-hidden" style={{ backgroundColor: '#0a0a0f' }}>
            <SmokeyBackground color="#312E81" />
            <div className="relative z-10 flex items-center justify-center w-full h-full p-4">
                <motion.div initial={{ opacity: 0, y: 30, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }} className="w-full max-w-[400px]">
                    <div className="p-8 space-y-5 rounded-3xl border shadow-2xl" style={{ backgroundColor: 'rgba(10,10,20,0.7)', backdropFilter: 'blur(40px)', WebkitBackdropFilter: 'blur(40px)', borderColor: 'rgba(255,255,255,0.06)', boxShadow: '0 32px 100px rgba(49, 46, 129, 0.2), 0 0 0 1px rgba(255,255,255,0.03) inset' }}>

                        {/* Title */}
                        <div className="text-center mb-6">
                            <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-gray-400 tracking-tight">Create Account</h2>
                            <p className="mt-2 text-sm text-gray-500 font-medium">Join Atlas and start streaming</p>
                        </div>

                        <AnimatePresence>
                            {error && (<motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-sm text-red-400 bg-red-500/10 border border-red-500/15 rounded-xl px-4 py-3 text-center">{error}</motion.div>)}
                        </AnimatePresence>

                        <form onSubmit={handleSubmit} className="space-y-3.5">
                            <div className="relative group">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-400 transition-colors"><UserIcon /></div>
                                <input type="text" value={username} onChange={e => setUsername(e.target.value)} placeholder="Username" required minLength={2} className={inputClass} style={inputStyle} />
                            </div>
                            <div className="relative group">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-400 transition-colors"><MailIcon /></div>
                                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email address" required className={inputClass} style={inputStyle} />
                            </div>
                            <div>
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-400 transition-colors"><LockIcon /></div>
                                    <input type={showPassword?'text':'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" required minLength={6} className={`${inputClass} !pr-12`} style={inputStyle} />
                                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400 transition-colors">{showPassword ? <EyeOffIcon /> : <EyeIcon />}</button>
                                </div>
                                <PasswordStrength password={password} />
                            </div>
                            <div className="relative group">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-600 group-focus-within:text-indigo-400 transition-colors"><LockIcon /></div>
                                <input type={showPassword?'text':'password'} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm password" required className={inputClass} style={inputStyle} />
                            </div>
                            <motion.button type="submit" disabled={loading} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="w-full flex items-center justify-center py-3.5 rounded-xl text-white font-bold text-sm transition-all disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #4F46E5, #7C3AED)', boxShadow: '0 8px 30px rgba(79, 70, 229, 0.25)' }}>
                                {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Create Account'}
                            </motion.button>
                        </form>

                        <p className="text-center text-xs" style={{ color: '#6b7280' }}>
                            Already have an account?{' '}
                            <Link to="/login" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">Sign In</Link>
                        </p>
                    </div>
                </motion.div>
            </div>
        </main>
    );
};

export default Signup;
