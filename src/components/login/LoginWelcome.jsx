import { useLayoutEffect, useRef } from 'react';
import ScciLogo3D from '@/components/login/ScciLogo3D';

// Welcome shown after sign-in: stacked 3D logo, three 3D lines that fly in from the front, one light shine, a green rule.
// `settled` = the finished picture with no motion (used for the hand-off to the dashboard and for reduced motion).
export const WELCOME_SHINE_AT = 1.4; // s after the welcome starts: all three lines have landed
export const SHINE_BAND_PX = 520;

const LINES = [
  { text: 'Welcome to the', cls: 'w3d-white w3d-l1', delay: 0.3 },
  { text: 'Sabaragamuwa Chamber of Commerce', cls: 'w3d-white w3d-l2', delay: 0.45 },
  { text: '& Industry Portal', cls: 'w3d-blue w3d-l3', delay: 0.6 },
];

export default function LoginWelcome({ settled = false, alt = 'SCCI' }) {
  const group = useRef(null);

  // ONE light band glides left to right across the logo and all three lines together. Each piece is centred, so its
  // left offset inside the widest piece is (widest - own width) / 2; the band position is that offset taken off a shared sweep value.
  useLayoutEffect(() => {
    const root = group.current;
    if (!root || settled) return;
    const pieces = [...root.querySelectorAll('[data-sweep]')];
    const widest = Math.max(...pieces.map((el) => el.offsetWidth));
    // Layout position (ignores the fly-in transforms): the band leans 15deg, so a piece lower than the logo's middle is reached later.
    const pageY = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
    const mid = (el) => pageY(el) + el.offsetHeight / 2;
    const logoMid = mid(pieces[0]);
    let maxLean = 0;
    pieces.forEach((el) => {
      const lean = Math.tan((15 * Math.PI) / 180) * (mid(el) - logoMid);
      maxLean = Math.max(maxLean, lean);
      el.style.setProperty('--lx', `${(widest - el.offsetWidth) / 2}px`);
      el.style.setProperty('--ly', `${lean}px`);
    });
    root.style.setProperty('--sweep-end', `${widest + SHINE_BAND_PX + maxLean}px`);
  }, [settled]);

  return (
    <div ref={group} data-testid="login-welcome" className={`flex flex-col items-center text-center px-4 w-full ${settled ? '' : 'w3d-group'}`} style={{ '--shine-d': `${WELCOME_SHINE_AT}s` }}>
      <div className={settled ? '' : 'login-welcome-logo'}>
        <ScciLogo3D alt={alt} width="clamp(150px, 18vw, 215px)" stacked shine={!settled} data-sweep="" />
      </div>
      <div className="mt-8 sm:mt-10 flex flex-col items-center gap-1.5">
        {LINES.map((l) => (
          <span
            key={l.text}
            data-text={l.text}
            data-sweep=""
            className={`w3d ${l.cls} ${settled ? 'w3d-settled' : ''}`}
            style={{ '--d': `${l.delay}s` }}
          >
            {l.text}
          </span>
        ))}
      </div>
      <span className={`mt-5 block h-1 w-[140px] rounded-full bg-gradient-to-r from-[#2878F0] to-[#28C850] ${settled ? '' : 'login-welcome-rule'}`} />
    </div>
  );
}
