import { motion } from 'framer-motion';

// The sign-in ring (the owner's design: rollers, dashed circles, spokes, arcs), shown in the centre of the screen
// only during the sign-in sequence. The one change: the middle ball is a 3D blue sphere.
function Ball3D() {
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" className="absolute pointer-events-none" aria-hidden="true" data-testid="ring-ball">
      <defs>
        <radialGradient id="scciBall3d" cx="32%" cy="28%" r="78%">
          <stop offset="0" stopColor="#3C8CF0" />
          <stop offset="0.55" stopColor="#1E55C8" />
          <stop offset="1" stopColor="#0C3796" />
        </radialGradient>
        <radialGradient id="scciBallSpot" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#8EC1FF" stopOpacity="0.95" />
          <stop offset="1" stopColor="#8EC1FF" stopOpacity="0" />
        </radialGradient>
        <filter id="scciBallShadow" x="-50%" y="-100%" width="200%" height="300%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
      </defs>
      <ellipse cx="28" cy="41.5" rx="10" ry="2.6" fill="#020B24" opacity="0.5" filter="url(#scciBallShadow)" />
      <circle cx="28" cy="27" r="11" fill="url(#scciBall3d)" />
      <ellipse cx="24" cy="22.5" rx="4.4" ry="3" fill="url(#scciBallSpot)" />
    </svg>
  );
}

export default function SignInRing() {
  return (
    <motion.div
      data-testid="signin-ring"
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: [0, 1, 1, 0], scale: [0.8, 1, 1, 1] }}
      transition={{ duration: 1.05, times: [0, 0.18, 0.82, 1], ease: 'easeOut' }}
      className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center"
    >
      <div className="relative flex items-center justify-center w-56 h-56 scale-[1.05]">
        {/* Outer ring track */}
        <div className="absolute inset-0 rounded-full border-[1.5px] border-[#1BA3C6]/55 shadow-[0_0_16px_rgba(27,163,198,0.3)] animate-chamber-spin-cw" style={{ animationDuration: '0.9s' }} />

        {/* 12 rollers along the perimeter */}
        <div className="absolute inset-0 rounded-full animate-chamber-spin-cw" style={{ animationDuration: '0.9s' }}>
          {Array.from({ length: 12 }).map((_, idx) => {
            const angle = (idx * 360) / 12;
            return (
              <div
                key={idx}
                className="absolute w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#1BA3C6] via-[#2563EB] to-[#1B3E9C] border border-white/50"
                style={{ top: '50%', left: '50%', transform: `rotate(${angle}deg) translate(100px) translate(-50%, -50%)` }}
              />
            );
          })}
        </div>

        {/* Counter-spinning circles and spokes (the middle ball is drawn separately below) */}
        <svg width="170" height="170" viewBox="0 0 100 100" className="animate-chamber-spin-ccw drop-shadow-[0_0_6px_rgba(27,163,198,0.5)]" style={{ animationDuration: '1.3s' }}>
          <circle cx="50" cy="50" r="42" fill="none" stroke="#1BA3C6" strokeWidth="2.5" strokeDasharray="6 3" opacity="0.85" />
          <circle cx="50" cy="50" r="32" fill="none" stroke="#2563EB" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="50" y1="8" x2="50" y2="92" stroke="#1BA3C6" strokeWidth="1.5" strokeOpacity="0.7" />
          <line x1="8" y1="50" x2="92" y2="50" stroke="#1BA3C6" strokeWidth="1.5" strokeOpacity="0.7" />
          <line x1="20" y1="20" x2="80" y2="80" stroke="#2563EB" strokeWidth="1.5" strokeOpacity="0.7" />
          <line x1="20" y1="80" x2="80" y2="20" stroke="#2563EB" strokeWidth="1.5" strokeOpacity="0.7" />
          <circle cx="50" cy="50" r="14" fill="#0F121B" stroke="#1BA3C6" strokeWidth="2.5" />
        </svg>

        {/* Inner fast arc */}
        <div className="absolute inset-8 rounded-full border-t-2 border-r-2 border-[#b8ecff]/90 animate-chamber-spin-cw shadow-[0_0_8px_rgba(150,225,255,0.45)]" style={{ animationDuration: '0.6s' }} />

        <Ball3D />
      </div>
    </motion.div>
  );
}
