import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { motion, useMotionValue, useTransform, useSpring, AnimatePresence } from 'framer-motion';
import { setToken as setAuthToken, clearToken, decodeUser, isAuthenticated, setStoredAvatar } from '@/lib/auth';
import * as authApi from '@/api/auth.api';
import { apiErrorMessage } from '@/api/client';
import { useQuery } from '@tanstack/react-query';
import { getPublicChamber } from '@/api/settings.api';
import { chamberName, chamberShortName } from '@/lib/chamber';

// Only show the developer token section when explicitly enabled via VITE_ENABLE_TOKEN_LOGIN=true.
// Never shown in normal dev or production unless the env var is set.
const TOKEN_LOGIN_ENABLED = import.meta.env.VITE_ENABLE_TOKEN_LOGIN === 'true';

export default function LoginPage({ onLogin, setToken }) {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname ?? '/';
  // P5-6: chamber name and login text from the Chamber settings (public, read before sign-in).
  const { data: publicChamber } = useQuery({ queryKey: ['public-chamber'], queryFn: getPublicChamber, retry: false, staleTime: 300_000 });

  const videoRef = useRef(null);

  // Guarantee smooth video autoplay across all modern browsers (Chrome/Edge/Safari)
  useEffect(() => {
    const vid = videoRef.current;
    if (vid) {
      vid.muted = true;
      vid.defaultMuted = true;
      const playPromise = vid.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Fallback if browser policies require user interaction or re-muting
          vid.muted = true;
          vid.play().catch(() => {});
        });
      }
    }
  }, []);

  // The login portal must strictly remain in its original dark glassmorphic theme at all times
  useEffect(() => {
    document.documentElement.classList.add('dark');
    document.documentElement.classList.remove('light');
  }, []);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isMorphing, setIsMorphing] = useState(false);
  const [showChamberReveal, setShowChamberReveal] = useState(false);
  const [isVideoDimmed, setIsVideoDimmed] = useState(false);

  const handleVideoTimeUpdate = () => {
    if (videoRef.current) {
      const t = videoRef.current.currentTime;
      // Between ~5.8s and the end of the video (~15.04s), the map displays an intensely bright flare.
      // Smoothly dim the video brightness during this phase so text remains crystal-clear.
      const shouldDim = t >= 5.8;
      setIsVideoDimmed((prev) => (prev !== shouldDim ? shouldDim : prev));
    }
  };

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
    if (isMorphing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    mouseX.set((e.clientX - rect.left) / rect.width - 0.5);
    mouseY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (isLoading || isMorphing) return;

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

    setIsLoading(true);
    setError('');

    try {
      const data = await authApi.login({ username: username.trim(), password });
      const token = data.token || data.accessToken || data.jwt;

      if (!token) {
        throw new Error('No authentication token received');
      }

      // Reset tilt and activate the Chamber Wheel spin and morph transition
      mouseX.set(0);
      mouseY.set(0);
      setIsMorphing(true);

      // At 750ms, trigger the grand cinematic "Chamber of Commerce" reveal
      setTimeout(() => {
        setShowChamberReveal(true);
      }, 750);

      // At 2250ms, complete the transition and smoothly navigate to dashboard
      setTimeout(() => {
        setAuthToken(token);
        if (data.user?.avatarUrl) {
          setStoredAvatar(data.user.avatarUrl);
        } else {
          setStoredAvatar(null);
        }
        localStorage.setItem('scci_membership_token', token);
        localStorage.setItem('token', token);
        localStorage.setItem('authToken', token);
        localStorage.setItem('access_token', token);
        localStorage.setItem('accessToken', token);
        localStorage.setItem('scci_token', token);
        sessionStorage.setItem('token', token);

        if (typeof setToken === 'function') setToken(token);
        if (typeof onLogin === 'function') onLogin({ token, user: decodeUser(token) });
        navigate(redirectTo, { replace: true });
      }, 2250);
    } catch (err) {
      const msg = apiErrorMessage(err) || err.message || 'Invalid username or password';
      setError(msg);
      setIsLoading(false);
    }
  };

  const handleTokenSubmit = (e) => {
    e.preventDefault();
    const tok = tokenInput.trim();
    if (!tok) return;

    setAuthToken(tok);
    if (!decodeUser(tok)) {
      clearToken();
      setTokenError('That token is invalid or expired.');
      return;
    }

    mouseX.set(0);
    mouseY.set(0);
    setIsMorphing(true);

    setTimeout(() => {
      setShowChamberReveal(true);
    }, 750);

    setTimeout(() => {
      localStorage.setItem('scci_membership_token', tok);
      localStorage.setItem('token', tok);
      localStorage.setItem('authToken', tok);
      localStorage.setItem('access_token', tok);
      localStorage.setItem('accessToken', tok);
      localStorage.setItem('scci_token', tok);
      sessionStorage.setItem('token', tok);

      if (typeof setToken === 'function') setToken(tok);
      if (typeof onLogin === 'function') onLogin({ token: tok, user: decodeUser(tok) });
      navigate(redirectTo, { replace: true });
    }, 2250);
  };

  if (isAuthenticated() && !isMorphing) {
    return <Navigate to={redirectTo} replace />;
  }

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-[#050811] overflow-hidden select-none font-sans">

      {/* 1. Full-Resolution Video Background (Unobstructed Sri Lanka Map) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <video
          ref={videoRef}
          src="/bg-video.mp4?v=c9bc4565"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          onTimeUpdate={handleVideoTimeUpdate}
          onSeeked={handleVideoTimeUpdate}
          className="absolute inset-0 w-full h-full object-cover z-0 opacity-100 pointer-events-none"
          style={{
            filter: isVideoDimmed ? 'brightness(0.68) contrast(1.06)' : 'brightness(1) contrast(1)',
            transition: 'filter 1000ms ease-in-out',
          }}
        >
          <source src="/bg-video.mp4?v=c9bc4565" type="video/mp4" />
        </video>
        {/* Dynamic dimming overlay that smoothly fades in during high-brightness flare (6s until video loops) */}
        <div
          className="absolute inset-0 pointer-events-none bg-black/25 transition-opacity duration-1000 ease-in-out z-[1]"
          style={{ opacity: isVideoDimmed ? 1 : 0 }}
        />
        {/* Subtle screen edge vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/25 pointer-events-none z-[2]" />
      </div>

      {/* 2. Interactive 3D Stage (Dead Center) */}
      <div
        style={{ perspective: 1300 }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative z-10 w-full max-w-[430px] px-5 py-8 flex items-center justify-center"
      >
        <motion.div
          style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
          className="relative w-full flex items-center justify-center"
        >

          {/* Ambient Planetary Chamber-Wheel Orbital Assembly */}
          {!isMorphing && (
            <div className="pointer-events-none absolute -inset-6 sm:-inset-8 z-0 flex items-center justify-center">
              {/* Outer Orbiting Chamber Ring */}
              <div className="absolute inset-0 rounded-[38px] border-[1.5px] border-dashed border-cyan-400/35 animate-chamber-wheel">
                {/* 4 Satellite Planetary Cog Nodes at cardinal points */}
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-cyan-300 shadow-[0_0_14px_#00f5d4] border border-white" />
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-cyan-300 shadow-[0_0_14px_#00f5d4] border border-white" />
                <div className="absolute top-1/2 -left-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-blue-400 shadow-[0_0_14px_#38bdf8] border border-white" />
                <div className="absolute top-1/2 -right-2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-blue-400 shadow-[0_0_14px_#38bdf8] border border-white" />
              </div>

              {/* Counter-Rotating Glowing Gear Arc */}
              <div className="absolute inset-2 rounded-[34px] border-[2px] border-transparent border-t-cyan-400/50 border-r-blue-500/40 opacity-70 animate-chamber-wheel-reverse" />
            </div>
          )}

          {/* 3. FOUR SLEEK CYBER CORNER BRACKETS */}
          <div className="pointer-events-none absolute -top-2.5 -left-2.5 w-7 h-7 border-t-2 border-l-2 border-cyan-400/70 rounded-tl-lg shadow-[-2px_-2px_10px_rgba(0,245,212,0.4)] z-30" />
          <div className="pointer-events-none absolute -top-2.5 -right-2.5 w-7 h-7 border-t-2 border-r-2 border-cyan-400/70 rounded-tr-lg shadow-[2px_-2px_10px_rgba(0,245,212,0.4)] z-30" />
          <div className="pointer-events-none absolute -bottom-2.5 -right-2.5 w-7 h-7 border-b-2 border-r-2 border-cyan-400/70 rounded-br-lg shadow-[2px_2px_10px_rgba(0,245,212,0.4)] z-30" />
          <div className="pointer-events-none absolute -bottom-2.5 -left-2.5 w-7 h-7 border-b-2 border-l-2 border-cyan-400/70 rounded-bl-lg shadow-[-2px_2px_10px_rgba(0,245,212,0.4)] z-30" />

          {/* 4. ROTATING CHAIN-WHEEL / CHAMBER SPINNING LOADER */}
          <AnimatePresence>
            {isMorphing && (
              <motion.div
                initial={{ opacity: 0, scale: 0.25, rotate: -60 }}
                animate={{
                  opacity: [0, 1, 1, 0.95, 0],
                  scale: [0.25, 1.05, 1, 1.25, 3.8],
                  rotate: [-60, 0, 360, 540, 720],
                }}
                transition={{
                  duration: 1.35,
                  times: [0, 0.22, 0.65, 0.85, 1],
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="pointer-events-none absolute z-30 flex items-center justify-center w-56 h-56"
              >
                {/* Glowing Outer Chain-Ring Track */}
                <div className="absolute inset-0 rounded-full border-[3px] border-cyan-400/70 shadow-[0_0_40px_rgba(0,245,212,0.7),inset_0_0_25px_rgba(0,245,212,0.4)] animate-chamber-spin-cw" />

                {/* 12 Bicycle-Chain Rollers along the perimeter */}
                <div className="absolute inset-0 rounded-full animate-chamber-spin-cw">
                  {Array.from({ length: 12 }).map((_, idx) => {
                    const angle = (idx * 360) / 12;
                    return (
                      <div
                        key={idx}
                        className="absolute w-4 h-4 rounded-full bg-gradient-to-br from-cyan-200 via-cyan-400 to-blue-600 border border-white shadow-[0_0_10px_#00f5d4]"
                        style={{
                          top: '50%',
                          left: '50%',
                          transform: `rotate(${angle}deg) translate(100px) translate(-50%, -50%)`,
                        }}
                      />
                    );
                  })}
                </div>

                {/* Concentric Counter-Spinning Cogs & Chamber Spokes */}
                <svg
                  width="170"
                  height="170"
                  viewBox="0 0 100 100"
                  className="animate-chamber-spin-ccw drop-shadow-[0_0_15px_rgba(0,245,212,0.9)]"
                >
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#00f5d4" strokeWidth="2.5" strokeDasharray="6 3" opacity="0.85" />
                  <circle cx="50" cy="50" r="32" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 4" />
                  <line x1="50" y1="8" x2="50" y2="92" stroke="#00f5d4" strokeWidth="1.5" strokeOpacity="0.7" />
                  <line x1="8" y1="50" x2="92" y2="50" stroke="#00f5d4" strokeWidth="1.5" strokeOpacity="0.7" />
                  <line x1="20" y1="20" x2="80" y2="80" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.7" />
                  <line x1="20" y1="80" x2="80" y2="20" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.7" />
                  <circle cx="50" cy="50" r="14" fill="#061226" stroke="#00f5d4" strokeWidth="2.5" />
                  <circle cx="50" cy="50" r="6" fill="#38bdf8" />
                </svg>

                {/* Internal High-Speed Laser Spin */}
                <div className="absolute inset-8 rounded-full border-t-2 border-r-2 border-white opacity-90 animate-chamber-spin-cw shadow-[0_0_20px_#fff]" />

                {/* Pulsing Core Flare */}
                <div className="absolute w-20 h-20 rounded-full bg-cyan-400/50 blur-xl animate-pulse" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* 5. Central Ultra-Clear Frosted Glass Login Container */}
          <motion.div
            animate={
              isMorphing
                ? { scale: [1, 0.9, 0.3, 0], opacity: [1, 0.9, 0.2, 0], rotate: [0, -5, -20, -35] }
                : { scale: 1, opacity: 1, rotate: 0 }
            }
            transition={
              isMorphing
                ? { duration: 0.55, times: [0, 0.2, 0.7, 1], ease: [0.22, 1, 0.36, 1] }
                : { duration: 0.35 }
            }
            className="relative z-20 w-full rounded-[26px] px-8 py-9 bg-[#040814]/15 backdrop-blur-[2px] border border-cyan-400/35 shadow-[0_20px_50px_rgba(0,0,0,0.45),0_0_25px_rgba(0,245,212,0.12),inset_0_1px_2px_rgba(255,255,255,0.4),inset_0_-1px_1px_rgba(255,255,255,0.1)] overflow-hidden"
          >
            {/* Specular Frosted Glass Top Sheen */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-black/20 pointer-events-none z-10" />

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
                className="absolute -inset-[150%] pointer-events-none opacity-80"
                style={{
                  background:
                    'conic-gradient(from 0deg at 50% 50%, transparent 0deg, transparent 50deg, #00f5d4 85deg, #ffffff 115deg, transparent 116deg, transparent 230deg, #00f5d4 265deg, #ffffff 295deg, transparent 296deg, transparent 360deg)',
                }}
              />
            </div>

            <div className="relative z-40 text-center mb-6">
              {/* Official SCCI Dark Logo with Glowing Backlit Aura & High Contrast */}
              <div className="relative inline-flex justify-center items-center mb-4">
                {/* Luminous Ambient Halo behind the logo */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500/35 via-cyan-400/45 to-emerald-400/35 blur-2xl rounded-full scale-125 pointer-events-none -z-10 animate-pulse" />
                
                {/* Frosted luminous glass pod providing a high-contrast illuminated backdrop */}
                <div className="relative px-5 py-2.5 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/20 shadow-[0_4px_30px_rgba(0,245,212,0.3),inset_0_1px_2px_rgba(255,255,255,0.45)]">
                  <img
                    src="/scci-full-dark.png"
                    alt={chamberName(publicChamber)}
                    className="h-24 sm:h-28 w-auto max-w-[280px] object-contain drop-shadow-[0_0_16px_rgba(255,255,255,0.75)] drop-shadow-[0_0_30px_rgba(0,245,212,0.6)] drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] transition-transform duration-300 hover:scale-105 filter brightness-110 contrast-125"
                  />
                </div>
              </div>
              <h1 className="text-2xl sm:text-[26px] font-black text-white tracking-wider uppercase drop-shadow-[0_0_20px_rgba(255,255,255,1)] drop-shadow-[0_0_35px_rgba(0,245,212,0.85)] drop-shadow-[0_3px_12px_rgba(0,0,0,1)] font-sans">
                Enterprise Portal
              </h1>
              <p className="text-xs sm:text-[13px] font-bold text-white mt-1.5 tracking-wide drop-shadow-[0_0_12px_rgba(255,255,255,0.95)] drop-shadow-[0_2px_8px_rgba(0,0,0,1)]">
                Sign in with your username and password.
              </p>
            </div>

            {error && (
              <div
                data-testid="login-error"
                role="alert"
                className="relative z-40 mb-4 p-3 rounded-xl bg-red-500/20 border border-red-400/50 text-red-200 text-xs text-center font-medium backdrop-blur-md shadow-[0_2px_12px_rgba(239,68,68,0.2)]"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} noValidate className="relative z-40 space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className="block text-sm font-black uppercase tracking-[0.16em] text-white mb-2 ml-1 select-none cursor-pointer"
                  style={{
                    textShadow: '0 0 2px #ffffff, 0 0 8px rgba(255,255,255,0.9), 0 1px 3px #000000, 0 2px 6px #000000',
                  }}
                >
                  Username
                </label>
                <div className="relative flex items-center rounded-xl bg-white/[0.08] hover:bg-white/[0.12] backdrop-blur-md border border-cyan-400/40 focus-within:border-cyan-300 focus-within:ring-2 focus-within:ring-cyan-400/30 shadow-[inset_0_1px_2px_rgba(255,255,255,0.4),0_0_15px_rgba(0,245,212,0.12)] transition-all">
                  <svg
                    className="w-4 h-4 text-cyan-300 absolute left-3.5 pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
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
                    className="w-full pl-10 pr-4 py-3 bg-transparent text-white font-black text-[15px] placeholder:text-slate-300/80 outline-none tracking-wide"
                    style={{ textShadow: '0 1px 3px #000, 0 0 6px #000, 0 0 10px #000' }}
                  />
                </div>
                {usernameError && (
                  <p role="alert" className="text-xs text-red-400 mt-1 ml-0.5 font-medium drop-shadow">
                    {usernameError}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-black uppercase tracking-[0.16em] text-white mb-2 ml-1 select-none cursor-pointer"
                  style={{
                    textShadow: '0 0 2px #ffffff, 0 0 8px rgba(255,255,255,0.9), 0 1px 3px #000000, 0 2px 6px #000000',
                  }}
                >
                  Password
                </label>
                <div className="relative flex items-center rounded-xl bg-white/[0.08] hover:bg-white/[0.12] backdrop-blur-md border border-cyan-400/40 focus-within:border-cyan-300 focus-within:ring-2 focus-within:ring-cyan-400/30 shadow-[inset_0_1px_2px_rgba(255,255,255,0.4),0_0_15px_rgba(0,245,212,0.12)] transition-all">
                  <svg
                    className="w-4 h-4 text-cyan-300 absolute left-3.5 pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]"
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
                    className="w-full pl-10 pr-10 py-3 bg-transparent text-white font-black text-[15px] placeholder:text-slate-300/80 outline-none tracking-wide"
                    style={{ textShadow: '0 1px 3px #000, 0 0 6px #000, 0 0 10px #000' }}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 text-cyan-300 hover:text-white transition-colors drop-shadow"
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
                  <p role="alert" className="text-xs text-red-400 mt-1 ml-0.5 font-medium drop-shadow">
                    {passwordError}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between text-xs pt-1 px-0.5 font-medium">
                <label className="flex items-center gap-2 cursor-pointer select-none text-white font-black drop-shadow-[0_0_10px_rgba(255,255,255,0.9)] drop-shadow-[0_2px_4px_rgba(0,0,0,1)]">
                  <input
                    type="checkbox"
                    defaultChecked
                    className="w-4 h-4 rounded border-cyan-400 bg-cyan-950/80 text-cyan-400 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                  />
                  <span className="hover:text-cyan-300 transition-colors">Remember me</span>
                </label>
                <span
                  title="Contact system administrator to reset credentials"
                  onClick={() => alert('Please contact the SCCI System Administrator (admin@saborachamber.lk) to reset your account credentials.')}
                  className="text-cyan-300 hover:text-white cursor-pointer transition-colors font-black drop-shadow-[0_0_10px_rgba(0,245,212,0.8)] drop-shadow-[0_1px_4px_rgba(0,0,0,1)] hover:underline"
                >
                  Forgot password?
                </span>
              </div>

              <button
                type="submit"
                aria-label="Sign in"
                disabled={isLoading || isMorphing}
                className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-[#2563eb] via-[#0ea5e9] to-[#00e5ff] hover:brightness-110 text-white font-bold text-sm tracking-wide shadow-[0_0_25px_rgba(14,165,233,0.5),inset_0_1px_1px_rgba(255,255,255,0.45)] drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)] transition-all duration-200 active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{isLoading ? 'Signing in...' : 'Sign in'}</span>
                <span aria-hidden="true" className="text-base leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">→</span>
              </button>
            </form>

            {/* Developer Access Token Bypass (Visible when VITE_ENABLE_TOKEN_LOGIN=true or in DEV) */}
            {TOKEN_LOGIN_ENABLED && (
              <div className="relative z-40 mt-5 pt-4 border-t border-white/[0.08]">
                <form onSubmit={handleTokenSubmit} className="space-y-2.5">
                  <p className="text-xs font-medium text-slate-300">Developer: sign in with an access token</p>
                  <div className="space-y-1">
                    <label htmlFor="token" className="block text-[11px] font-medium text-slate-300">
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
                      className="w-full px-3 py-2 rounded-lg bg-black/35 backdrop-blur-md border border-white/20 focus:border-cyan-400 focus:outline-none text-white text-xs font-mono placeholder:text-slate-400 resize-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)]"
                    />
                    {tokenError && (
                      <p role="alert" className="text-xs text-red-400">
                        {tokenError}
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!tokenInput.trim()}
                    className="w-full py-2 px-3 rounded-lg border border-cyan-400/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 text-xs font-medium transition-all disabled:opacity-40"
                  >
                    Use token
                  </button>
                </form>
              </div>
            )}

            <div className="relative z-40 mt-6 pt-4 border-t border-white/10 text-center text-xs font-semibold text-slate-200 drop-shadow-[0_1px_3px_rgba(0,0,0,1)] tracking-wide">
              <span data-testid="login-chamber-name">{chamberName(publicChamber)}</span> &copy; {new Date().getFullYear()}
              {publicChamber?.loginText?.trim() && (
                <div data-testid="login-text" className="mt-1 font-normal">{publicChamber.loginText}</div>
              )}
            </div>
          </motion.div>

          {/* 6. CINEMATIC CHAMBER OF COMMERCE FIRST-IMPRESSION REVEAL */}
          <AnimatePresence>
            {showChamberReveal && (
              <motion.div
                initial={{ opacity: 0, scale: 0.65, filter: 'blur(16px)' }}
                animate={{
                  opacity: [0, 1, 1, 1],
                  scale: [0.65, 1.04, 1, 1.02],
                  filter: ['blur(16px)', 'blur(0px)', 'blur(0px)', 'blur(0px)'],
                }}
                exit={{ opacity: 0, scale: 1.15, filter: 'blur(12px)' }}
                transition={{ duration: 1.45, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute z-40 flex flex-col items-center justify-center text-center px-4"
              >
                {/* Radiant Orbital Aura Flare */}
                <div className="absolute w-[450px] h-[450px] rounded-full bg-gradient-to-tr from-cyan-400/40 via-blue-500/30 to-teal-300/35 blur-[75px] animate-pulse pointer-events-none" />

                {/* High-Contrast Frosted Glass Presentation Pod */}
                <div className="relative px-8 py-8 sm:px-14 sm:py-10 rounded-3xl bg-black/80 backdrop-blur-2xl border-2 border-cyan-400 shadow-[0_0_80px_rgba(0,245,212,0.65),inset_0_1px_3px_rgba(255,255,255,0.6)] flex flex-col items-center">
                  {/* SCCI Official Icon Badge with Glow */}
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ duration: 0.7, ease: [0.34, 1.56, 0.64, 1] }}
                    className="relative flex items-center justify-center mb-3"
                  >
                    <img
                      src="/scci-icon-dark.png"
                      alt="SCCI"
                      className="h-24 w-24 sm:h-28 sm:w-28 object-contain drop-shadow-[0_0_35px_#00f5d4] drop-shadow-[0_0_15px_#ffffff]"
                    />
                  </motion.div>

                  {/* Main Prestigious Typography — Pure Brilliant White with Neon Cyan Glow */}
                  <motion.h1
                    initial={{ y: 22, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.15, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className="text-3xl sm:text-5xl font-black uppercase tracking-[0.24em] text-white drop-shadow-[0_0_25px_#00f5d4] drop-shadow-[0_0_40px_rgba(56,189,248,0.9)] drop-shadow-[0_4px_16px_rgba(0,0,0,1)] font-sans mt-2"
                  >
                    CHAMBER OF COMMERCE
                  </motion.h1>

                  <motion.p
                    initial={{ y: 15, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.28, duration: 0.6 }}
                    className="text-sm sm:text-base font-extrabold tracking-[0.28em] uppercase text-cyan-300 mt-2.5 drop-shadow-[0_0_15px_#00f5d4] drop-shadow-[0_2px_8px_rgba(0,0,0,1)]"
                  >
                    {chamberShortName(publicChamber)} Enterprise System
                  </motion.p>

                  {/* Status Indicator Pill */}
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.38, duration: 0.5 }}
                    className="mt-6 flex items-center gap-2.5 px-5 py-2 rounded-full bg-cyan-950/90 border border-cyan-300 shadow-[0_0_25px_rgba(0,245,212,0.5)] backdrop-blur-md"
                  >
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
                    </span>
                    <span className="text-xs font-mono font-bold tracking-widest text-cyan-200">
                      AUTHENTICATED · ENTERING PORTAL
                    </span>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </motion.div>
      </div>

      {/* Full-screen expansion bloom when transitioning smoothly into dashboard */}
      <AnimatePresence>
        {isMorphing && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0, 0.9, 0] }}
            transition={{ duration: 2.25, times: [0, 0.72, 0.92, 1], ease: 'easeInOut' }}
            className="pointer-events-none fixed inset-0 z-50 bg-gradient-to-t from-cyan-950/40 via-cyan-400/20 to-transparent backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
