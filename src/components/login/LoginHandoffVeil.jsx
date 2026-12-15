import { useEffect, useState } from 'react';
import LoginWelcome from '@/components/login/LoginWelcome';
import { endHandoff, useHandoff } from '@/lib/loginHandoff';

export const HANDOFF_MS = 600;

// Full-screen copy of the finished welcome (blurred background frame + words) that fades out over the dashboard.
export default function LoginHandoffVeil() {
  const handoff = useHandoff();
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!handoff) return undefined;
    setFading(false);
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setFading(true)));
    const done = setTimeout(endHandoff, HANDOFF_MS + 100);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(done);
    };
  }, [handoff]);

  if (!handoff) return null;
  return (
    <div
      data-testid="login-handoff"
      aria-hidden="true"
      className="fixed inset-0 z-[200] flex items-center justify-center overflow-hidden bg-[#0F121B] pointer-events-none"
      style={{ opacity: fading ? 0 : 1, transition: `opacity ${HANDOFF_MS}ms ease` }}
    >
      {handoff.snapshot && (
        <img src={handoff.snapshot} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ filter: 'blur(18px) brightness(0.6)', transform: 'scale(1.08)' }} />
      )}
      <div className="relative">
        <LoginWelcome settled />
      </div>
    </div>
  );
}
