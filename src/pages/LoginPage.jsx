import PoweredByCeybase from '@/components/common/PoweredByCeybase';
import React, { useState, useEffect, useRef, useContext } from 'react';
import LoginBackground from '@/components/common/LoginBackground';
import { ThemeContext } from '@/context/ThemeContext';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { motion, useMotionValue, useTransform, useSpring } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';
import { setToken as setAuthToken, clearToken, decodeUser, isAuthenticated, setStoredAvatar } from '@/lib/auth';
import * as authApi from '@/api/auth.api';
import { apiErrorMessage } from '@/api/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as dashboardApi from '@/api/dashboard.api';
import ScciLogo3D from '@/components/login/ScciLogo3D';
import SignInRing from '@/components/login/SignInRing';
import LoginWelcome from '@/components/login/LoginWelcome';
import { startHandoff } from '@/lib/loginHandoff';
import { getPublicChamber } from '@/api/settings.api';
import { chamberName } from '@/lib/chamber';
import { notify } from '@/components/common/AppDialog';
import { currentYear } from '@/lib/dates';

// Only show the developer token section when explicitly enabled via VITE_ENABLE_TOKEN_LOGIN=true.
// Never shown in normal dev or production unless the env var is set.
const TOKEN_LOGIN_ENABLED = import.meta.env.VITE_ENABLE_TOKEN_LOGIN === 'true';

// Sign-in sequence timings (ms after "Verified" appears). The whole thing is about 4.8 s.
const T_LEAVE = 300; // card + headline fade out, background blurs
const T_RING = 700; // the ring appears in the centre
const T_WELCOME = 1750; // ring has faded; the welcome flies in
const T_FINISH = 4200; // welcome has landed and shone: cross-fade to the dashboard
const T_REDUCED_WELCOME = 1000; // reduced motion: the welcome stays about 1 s, without motion

// Frame of the (blurred) background, so the dashboard cross-fade starts from exactly what is on screen.
function snapshotBackground() {
  try {
    const layer = document.querySelector('[data-testid="login-video-layer"]');
    const src = layer?.querySelector('video') ?? layer?.querySelector('img');
    if (!src) return null;
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    canvas.getContext('2d').drawImage(src, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return null;
  }
}

export default function LoginPage({ onLogin, setToken }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname ?? '/';
  // P5-6: chamber name and login text from the Chamber settings (public, read before sign-in).
  const { data: publicChamber } = useQuery({ queryKey: ['public-chamber'], queryFn: getPublicChamber, retry: false, staleTime: 300_000 });

  // The app shell's light-theme rules (labels, inputs) are scoped to body.shell-canvas, which stays on <body> after a sign-out.
  // The login page is always dark, so it must not inherit them: drop the class here (the shell adds it again when it mounts).
  useEffect(() => {
    document.body.classList.remove('shell-canvas');
  }, []);

  // P7b-5: the login page follows the saved light / dark theme (ThemeProvider sets the html class).
  // The login page always uses the dark look; the light / dark choice applies to the Dashboard and the pages inside only.
  useContext(ThemeContext);
  const isDark = true;
  const ink = isDark ? 'text-white' : 'text-[#0F1B3D]';
  const softShadow = isDark ? { textShadow: '0 1px 3px rgba(0,0,0,0.85)' } : undefined;
  const field = isDark
    ? 'bg-white/[0.07] hover:bg-white/[0.1] border-white/20'
    : 'bg-white/80 hover:bg-white border-[#1B3E9C]/20';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  // idle -> signing (request sent) -> verified -> leaving (card gone, background blurred) -> ring -> welcome -> (dashboard)
  const [phase, setPhase] = useState('idle');
  const submitting = useRef(false);
  const timers = useRef([]);
  const finished = useRef(false);
  const pendingLogin = useRef(null);
  const isLoading = phase === 'signing';
  const isMorphing = phase !== 'idle' && phase !== 'signing';
  const leaving = phase === 'leaving' || phase === 'ring' || phase === 'welcome';

  const [error, setError] = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [tokenInput, setTokenInput] = useState('');
  const [tokenError, setTokenError] = useState('');
  const passwordRef = useRef(null);

  // Smooth 3D Mouse Parallax Tilt
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const springY = useSpring(mouseY, { stiffness: 150, damping: 20 });

  const rotateX = useTransform(springY, [-0.5, 0.5], ['8deg', '-8deg']);
  const rotateY = useTransform(springX, [-0.5, 0.5], ['-8deg', '8deg']);

  const handleMouseMove = (e) => {
    if (phase !== 'idle') return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // Hand over to the app: tell the shell about the user and open the dashboard (or the forced password change).
  const finish = (withFade) => {
    if (finished.current || !pendingLogin.current) return;
    finished.current = true;
    timers.current.forEach(clearTimeout);
    const { token, user } = pendingLogin.current;
    if (withFade) startHandoff(snapshotBackground());
    if (typeof setToken === 'function') setToken(token);
    if (typeof onLogin === 'function') onLogin({ token, user });
    navigate(redirectTo, { replace: true });
  };

  // A click anywhere, Enter or Escape skips the rest of the sequence.
  useEffect(() => {
    if (phase !== 'ring' && phase !== 'welcome') return undefined;
    const skip = () => finish(false);
    const onKey = (e) => {
      if (!e.repeat && (e.key === 'Enter' || e.key === 'Escape')) skip();
    };
    window.addEventListener('click', skip);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', skip);
      window.removeEventListener('keydown', onKey);
    };
  });

  // The token is already stored. The sequence: "Verified", then card/headline out + blur, ring, welcome, dashboard.
  const runSignedInSequence = (token) => {
    const user = decodeUser(token);
    pendingLogin.current = { token, user };
    mouseX.set(0);
    mouseY.set(0);
    // The dashboard's first data loads while the sequence plays (best effort; the dashboard asks again if it fails).
    queryClient.prefetchQuery({ queryKey: ['dashboard', 'analytics', {}], queryFn: () => dashboardApi.getDashboardAnalytics({}) }).catch(() => {});

    // Password change due: no welcome, straight to the forced password change screen.
    if (user?.mustChangePassword) {
      setPhase('verified');
      finish(false);
      return;
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPhase('verified'); // button: check mark + "Verified"
    if (reduced) {
      later(() => setPhase('leaving'), 150);
      later(() => setPhase('welcome'), 250);
      later(() => finish(false), 250 + T_REDUCED_WELCOME);
      return;
    }
    later(() => setPhase('leaving'), T_LEAVE);
    later(() => setPhase('ring'), T_RING);
    later(() => setPhase('welcome'), T_WELCOME);
    later(() => finish(true), T_FINISH);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (submitting.current || phase !== 'idle') return;

    let hasErrors = false;
    if (!username.trim()) {
      setUsernameError('Username is required');
      hasErrors = true;
    } else {
      setUsernameError('');
    }

    if (!password) {
      setPasswordError('Password is required');
      hasErrors = true;
    } else {
      setPasswordError('');
    }

    if (hasErrors) return;

    submitting.current = true; // one request only, even on a double click
    setPhase('signing');
    setError('');

    try {
      const data = await authApi.login({ username: username.trim(), password });
      const token = data.token || data.accessToken || data.jwt;

      if (!token) {
        throw new Error('No authentication token received');
      }

      setAuthToken(token);
      if (data.user?.avatarUrl) {
        setStoredAvatar(data.user.avatarUrl);
      } else {
        setStoredAvatar(null);
      }
      // SEC-R1: the token is kept under ONE key (setAuthToken above). It used to be copied to six more keys.
      runSignedInSequence(token);
    } catch (err) {
      const msg = apiErrorMessage(err) || err.message || 'Invalid username or password';
      setError(msg);
      setPhase('idle');
      submitting.current = false;
    }
  };

  const handleTokenSubmit = (e) => {
    e.preventDefault();
    const tok = tokenInput.trim();
    if (!tok || submitting.current) return;

    setAuthToken(tok);
    if (!decodeUser(tok)) {
      clearToken();
      setTokenError('That token is invalid or expired.');
      return;
    }
    submitting.current = true;
    runSignedInSequence(tok);
  };

  if (isAuthenticated() && phase === 'idle' && !submitting.current) {
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <div className={`relative min-h-screen w-full overflow-hidden select-none font-sans ${isDark ? 'bg-[#0F121B]' : 'bg-[#EEF3FB]'}`} data-theme-login={isDark ? 'dark' : 'light'}>

      {/* 1. Background video (bottom layer, z-0). It keeps playing; during the sign-in sequence it is blurred and dimmed. */}
      <LoginBackground data-testid="login-video-layer" variant="login" blurred={leaving} />
      <div className="login-in-overlay pointer-events-none absolute inset-0 z-[1]" aria-hidden="true" />

      <div className="relative z-[2] min-h-screen w-full flex flex-col items-center justify-center gap-6 px-4 py-8 lg:block lg:p-0">

        {/* 2. Left headline (desktop); a smaller one above the card on tablets; hidden on phones */}
        <div className="hidden sm:block w-full max-w-[700px] lg:absolute lg:inset-y-0 lg:left-[7%] lg:flex lg:items-center lg:w-auto">
          <div className="login-leave w-full text-center lg:text-left" data-leaving={leaving} data-testid="login-headline">
            <p className="login-in-label flex items-center justify-center lg:justify-start gap-3 text-[11px] sm:text-xs lg:text-[13px] font-medium uppercase tracking-[0.05em] text-[#a5e3cf]">
              <span aria-hidden="true" className="hidden sm:block h-[2px] w-10 rounded-full bg-[#3DD17F]" />
              <span>Sabaragamuwa Chamber of Commerce &amp; Industry</span>
            </p>
            <h2 className="mt-5 leading-[1.05] tracking-tight text-white" style={{ textShadow: '0 2px 16px rgba(0,0,0,0.45)' }}>
              <span className="login-in-h1 block font-light text-[#e6eef8] text-[clamp(1.9rem,4.3vw,4rem)]">Connecting the</span>
              <span className="login-in-h2 block font-bold text-[clamp(1.9rem,4.1vw,3.8rem)]">Businesses of</span>
              <span
                className="login-in-h3 block font-extrabold text-[clamp(2.4rem,5.6vw,5.4rem)] leading-[1.2] pb-[0.12em] bg-gradient-to-r from-[#62B4FF] via-[#43D3CC] to-[#38E08C] bg-clip-text text-transparent"
                style={{ filter: 'drop-shadow(0 4px 14px rgba(0,0,0,0.4))' }}
              >
                Sabaragamuwa
              </span>
            </h2>
            <span className="login-in-rule mt-7 block h-[4px] w-[min(260px,60%)] rounded-full bg-gradient-to-r from-[#62B4FF] to-[#38E08C] mx-auto lg:mx-0" />
            <p className="login-in-tag mt-5 flex items-center justify-center lg:justify-start gap-3 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.06em] text-white">
              <span>Connect</span><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#3DD17F]" />
              <span>Support</span><span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#3DD17F]" />
              <span>Grow</span>
            </p>
          </div>
        </div>

        {/* 3. Login card: right side on desktop, centred below 1024px */}
        <div className="relative z-10 w-full max-w-[430px] lg:absolute lg:inset-y-0 lg:right-[9%] lg:flex lg:items-center lg:w-[430px] min-[1700px]:w-[490px] min-[1700px]:max-w-[490px]">
          <div
            style={{ perspective: 1300 }}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            className="login-in-card relative w-full px-0 py-2 flex items-center justify-center lg:px-5 lg:py-8"
          >
            <motion.div
              style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
              className="relative w-full flex items-center justify-center"
            >
              {/* Glass login container */}
              <div className="login-leave relative z-20 w-full" data-leaving={leaving}>
          <motion.div
            className={`relative z-20 w-full rounded-[26px] px-8 py-9 overflow-hidden ${isDark ? 'bg-[#0F121B]/50 backdrop-blur-md border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.25)]' : 'bg-white/75 backdrop-blur-xl border border-[#1B3E9C]/15 shadow-[0_24px_60px_-20px_rgba(27,62,156,0.35),inset_0_1px_1px_rgba(255,255,255,0.9)]'}`}
            data-testid="login-card"
          >
            {/* Specular Frosted Glass Top Sheen */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-black/10 pointer-events-none z-10" />

            {/* Dual Neon Tracer Beams tracing the card outline — masked so no line cuts through the center */}
            <div
              className="absolute inset-0 rounded-[26px] p-[2px] pointer-events-none z-20 overflow-hidden"
              style={{
                WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
              }}
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 3.5, ease: 'linear', repeat: Infinity }}
                className="absolute -inset-[150%] pointer-events-none opacity-70"
                style={{
                  background:
                    'conic-gradient(from 0deg at 50% 50%, transparent 0deg, transparent 50deg, #1BA3C6 85deg, #2563EB 115deg, transparent 116deg, transparent 230deg, #D9A021 265deg, #2563EB 295deg, transparent 296deg, transparent 360deg)',
                }}
              />
            </div>

            <div className="relative z-40 text-center mb-6">
              {/* Short 3D SCCI logo (S mark + SCCI) */}
              <div className="mb-4 flex justify-center">
                <ScciLogo3D alt={chamberName(publicChamber)} width={172} />
              </div>
              <h1 className={`text-2xl sm:text-[26px] font-extrabold tracking-wider uppercase ${ink}`}
                style={{ fontFamily: 'var(--font-heading)', ...softShadow }}>
                Enterprise Portal
              </h1>
              <p className={`text-xs sm:text-[13px] font-medium mt-1.5 tracking-wide ${isDark ? 'text-slate-200' : 'text-slate-600'}`}
                style={softShadow}>
                Sign in with your username and password.
              </p>
            </div>

            {error && (
              <div
                data-testid="login-error"
                role="alert"
                className={`relative z-40 mb-4 p-3 rounded-xl border border-[#C2362F]/45 bg-[#C2362F]/15 text-xs text-center font-medium backdrop-blur-md ${isDark ? 'text-[#ffb4ae]' : 'text-[#9b2620]'}`}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} noValidate className="relative z-40 space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className={`block text-xs font-bold uppercase tracking-[0.16em] mb-2 ml-1 select-none cursor-pointer ${ink}`}
                  style={softShadow}
                >
                  Username
                </label>
                <div className={`relative flex items-center rounded-xl backdrop-blur-md border focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/30 transition-all ${field}`}>
                  <svg
                    className="w-4 h-4 text-[#1BA3C6] absolute left-3.5 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                  </svg>
                  <input
                    id="username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (usernameError) setUsernameError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (!username.trim()) {
                          setUsernameError('Username is required');
                        } else {
                          setUsernameError('');
                          passwordRef.current?.focus();
                        }
                      }
                    }}
                    placeholder="Enter your username"
                    autoComplete="username"
                    className={`w-full pl-10 pr-4 py-3 bg-transparent font-semibold text-[15px] outline-none tracking-wide ${isDark ? 'text-white placeholder:text-slate-300/70' : 'text-[#0F1B3D] placeholder:text-slate-400'}`}
                  />
                </div>
                {usernameError && (
                  <p role="alert" className={`text-xs mt-1 ml-0.5 font-medium ${isDark ? 'text-[#ff9b94]' : 'text-[#C2362F]'}`}>
                    {usernameError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="password"
                  className={`block text-xs font-bold uppercase tracking-[0.16em] mb-2 ml-1 select-none cursor-pointer ${ink}`}
                  style={softShadow}
                >
                  Password
                </label>
                <div className={`relative flex items-center rounded-xl backdrop-blur-md border focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/30 transition-all ${field}`}>
                  <svg
                    className="w-4 h-4 text-[#1BA3C6] absolute left-3.5 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                  <input
                    id="password"
                    ref={passwordRef}
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleLogin(e);
                      }
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className={`w-full pl-10 pr-10 py-3 bg-transparent font-semibold text-[15px] outline-none tracking-wide ${isDark ? 'text-white placeholder:text-slate-300/70' : 'text-[#0F1B3D] placeholder:text-slate-400'}`}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 text-[#1BA3C6] hover:text-[#2563EB] transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      {showPassword ? (
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      ) : (
                        <>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </>
                      )}
                    </svg>
                  </button>
                </div>
                {passwordError && (
                  <p role="alert" className={`text-xs mt-1 ml-0.5 font-medium ${isDark ? 'text-[#ff9b94]' : 'text-[#C2362F]'}`}>
                    {passwordError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between text-xs pt-1 px-0.5 font-medium">
                <label className={`flex items-center gap-2 cursor-pointer select-none font-semibold ${ink}`} style={softShadow}>
                  <input
                    type="checkbox"
                    defaultChecked
                    className="w-4 h-4 rounded accent-[#2563EB] focus:ring-0 focus:ring-offset-0 cursor-pointer"
                  />
                  <span className="hover:text-[#1BA3C6] transition-colors">Remember me</span>
                </label>
                <span
                  title="Contact system administrator to reset credentials"
                  onClick={() => notify(publicChamber?.email?.trim()
                    ? `Please contact the System Administrator (${publicChamber.email.trim()}) to reset your account credentials.`
                    : 'Please contact the System Administrator to reset your account credentials.')}
                  className={`cursor-pointer transition-colors font-semibold hover:underline ${isDark ? 'text-[#5fd0ec] hover:text-white' : 'text-[#2563EB] hover:text-[#1B3E9C]'}`}
                  style={softShadow}
                >
                  Forgot password?
                </span>
              </div>

              <button
                type="submit"
                disabled={phase !== 'idle'}
                data-phase={phase}
                className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1B3E9C] hover:brightness-110 text-white font-bold text-sm tracking-wide shadow-[0_12px_24px_-10px_rgba(37,99,235,0.8),inset_0_1px_1px_rgba(255,255,255,0.35)] transition-all duration-200 active:scale-[0.99] disabled:opacity-100 disabled:cursor-default flex items-center justify-center gap-2"
              >
                {phase === 'idle' && (
                  <>
                    <span>Sign in</span>
                    <span aria-hidden="true" className="text-base leading-none">→</span>
                  </>
                )}
                {phase === 'signing' && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Signing in…</span>
                  </>
                )}
                {isMorphing && (
                  <>
                    <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    <span>Verified</span>
                  </>
                )}
              </button>
            </form>

            {/* Developer Access Token Bypass (Visible when VITE_ENABLE_TOKEN_LOGIN=true or in DEV) */}
            {TOKEN_LOGIN_ENABLED && (
              <div className="relative z-40 mt-5 pt-4 border-t border-[color:var(--glass-border)]">
                <form onSubmit={handleTokenSubmit} className="space-y-2.5">
                  <p className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Developer: sign in with an access token</p>
                  <div className="space-y-1">
                    <label htmlFor="token" className={`block text-[11px] font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      Access token
                    </label>
                    <textarea
                      id="token"
                      rows={2}
                      value={tokenInput}
                      onChange={(e) => {
                        setTokenInput(e.target.value);
                        setTokenError('');
                      }}
                      placeholder="eyJhbGciOi..."
                      className={`w-full px-3 py-2 rounded-lg backdrop-blur-md border focus:border-[#2563EB] focus:outline-none text-xs font-mono placeholder:text-slate-400 resize-none ${isDark ? 'bg-black/35 border-white/20 text-white' : 'bg-white/80 border-[#1B3E9C]/20 text-[#0F1B3D]'}`}
                    />
                    {tokenError && (
                      <p role="alert" className="text-xs text-[#C2362F]">
                        {tokenError}
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!tokenInput.trim()}
                    className="w-full py-2 px-3 rounded-lg border border-[#2563EB]/50 bg-[#2563EB]/10 hover:bg-[#2563EB]/20 text-[#2563EB] dark:text-[#8fb0ff] text-xs font-medium transition-all disabled:opacity-40"
                  >
                    Use token
                  </button>
                </form>
              </div>
            )}

            <div className={`relative z-40 mt-6 pt-4 border-t border-[color:var(--glass-border)] text-center text-xs font-semibold tracking-wide ${isDark ? 'text-slate-200' : 'text-slate-600'}`}
              style={softShadow}>
              <span data-testid="login-chamber-name">{chamberName(publicChamber)}</span> &copy; {currentYear()}
              {publicChamber?.loginText?.trim() && (
                <div data-testid="login-text" className="mt-1 font-normal">{publicChamber.loginText}</div>
              )}
            </div>
          </motion.div>
              </div>
            </motion.div>
          </div>
        </div>

        {/* 4. POWERED BY <Ceybase logo>: desktop = bottom-left under the headline (same left edge); narrow = centred below the card.
            It fades out with the card and headline when the sign-in sequence starts. */}
        <div className="login-leave order-last mt-2 w-full lg:hidden" data-leaving={leaving} data-testid="login-powered-mobile">
          <PoweredByCeybase variant="mobile-login" />
        </div>
        <div className="login-leave hidden lg:absolute lg:bottom-[60px] lg:left-[7%] lg:block" data-leaving={leaving} data-testid="login-powered-desktop">
          <PoweredByCeybase variant="login" />
        </div>
      </div>

      {/* Sign-in sequence: the ring (owner's design, 3D blue ball), then the welcome */}
      {phase === 'ring' && <SignInRing />}
      {phase === 'welcome' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
          <LoginWelcome alt={chamberName(publicChamber)} />
        </div>
      )}
    </div>
  );
}
