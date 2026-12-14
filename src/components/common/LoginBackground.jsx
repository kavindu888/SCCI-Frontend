import React, { useEffect, useRef, useState } from 'react';

const POSTER = '/login-bg-poster.webp?v=de178c6d';
const WEBM = '/login-bg.webm?v=83056236';
const MP4 = '/login-bg.mp4?v=25d0370b';

// Phones (under 768px) and reduced motion get the still picture only, and never download the video.
const VIDEO_QUERY = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';

function useVideoAllowed() {
  const [allowed, setAllowed] = useState(() => window.matchMedia(VIDEO_QUERY).matches);
  useEffect(() => {
    const media = window.matchMedia(VIDEO_QUERY);
    const update = () => setAllowed(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return allowed;
}

// The video fades in over the poster once it really plays, so a slow or failed load leaves the poster on screen.
function BackgroundVideo() {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    // React does not set the muted attribute, and browsers only autoplay muted video.
    video.muted = true;
    video.defaultMuted = true;
    video.play()?.catch(() => {});
  }, []);

  return (
    <video
      ref={ref}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster={POSTER}
      onPlaying={() => setPlaying(true)}
      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${playing ? 'opacity-100' : 'opacity-0'}`}
    >
      <source src={WEBM} type="video/webm" />
      <source src={MP4} type="video/mp4" />
    </video>
  );
}

// Full-screen background of the sign-in and change-password screens.
export default function LoginBackground(props) {
  const videoAllowed = useVideoAllowed();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true" {...props}>
      <img src={POSTER} alt="" className="absolute inset-0 w-full h-full object-cover" />
      {videoAllowed && <BackgroundVideo />}
      {/* Soft shade behind the card only, so its white text reads over the bright scenes and the edges stay bright. */}
      <div
        data-testid="login-scrim"
        className="absolute inset-0 bg-[radial-gradient(ellipse_720px_720px_at_center,rgba(8,12,24,0.62)_0%,rgba(8,12,24,0.52)_42%,rgba(8,12,24,0)_100%)]"
      />
    </div>
  );
}
