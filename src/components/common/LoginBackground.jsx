import React, { useEffect, useRef, useState } from 'react';

const POSTER = '/login-bg-poster.jpg?v=1';
const MP4 = '/login-bg.mp4?v=1';

// The scenes play a little calmer than the file (the file itself is untouched).
export const LOGIN_VIDEO_RATE = 0.75;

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

  const applyRate = () => {
    const video = ref.current;
    if (video && video.playbackRate !== LOGIN_VIDEO_RATE) video.playbackRate = LOGIN_VIDEO_RATE;
  };

  useEffect(() => {
    const video = ref.current;
    // React does not set the muted attribute, and browsers only autoplay muted video.
    video.muted = true;
    video.defaultMuted = true;
    applyRate();
    video.play()?.catch(() => {});
  }, []);

  return (
    <video
      ref={ref}
      src={MP4}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      poster={POSTER}
      data-playback-rate={LOGIN_VIDEO_RATE}
      // The rate is set again after the metadata loads, when playing starts and after each loop (browsers may reset it).
      onLoadedMetadata={applyRate}
      onPlay={applyRate}
      onSeeked={applyRate}
      onPlaying={() => {
        applyRate();
        setPlaying(true);
      }}
      className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${playing ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}

// Full-screen background of the sign-in and change-password screens.
// `blurred`: the sign-in sequence blurs and dims the picture. `variant="login"`: left-to-right shade for the headline on the left.
export default function LoginBackground({ blurred = false, variant = 'card', ...props }) {
  const videoAllowed = useVideoAllowed();
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-0" aria-hidden="true" {...props}>
      <div className="login-bg-blur absolute inset-0" data-testid="login-bg-media" data-blurred={blurred ? 'true' : 'false'}>
        <img src={POSTER} alt="" className="absolute inset-0 w-full h-full object-cover" />
        {videoAllowed && <BackgroundVideo />}
      </div>
      {variant === 'login' ? (
        // Darker on the left so the headline reads on every scene; a light overall shade keeps the card legible on the right.
        <div
          data-testid="login-scrim"
          className="absolute inset-0 bg-[linear-gradient(rgba(8,12,24,0.42),rgba(8,12,24,0.42))] lg:bg-[linear-gradient(90deg,rgba(8,12,24,0.74)_0%,rgba(8,12,24,0.56)_32%,rgba(8,12,24,0.2)_62%,rgba(8,12,24,0.06)_100%)]"
        />
      ) : (
        // Soft shade behind the card only, so its white text reads over the bright scenes and the edges stay bright.
        <div
          data-testid="login-scrim"
          className="absolute inset-0 bg-[radial-gradient(ellipse_720px_720px_at_center,rgba(8,12,24,0.62)_0%,rgba(8,12,24,0.52)_42%,rgba(8,12,24,0)_100%)]"
        />
      )}
    </div>
  );
}
