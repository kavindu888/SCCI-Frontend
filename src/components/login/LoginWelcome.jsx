import ScciLogo3D from '@/components/login/ScciLogo3D';

// Welcome shown after sign-in: short 3D logo, three 3D lines that fly in from the front, one light shine, a green rule.
// `settled` = the finished picture with no motion (used for the hand-off to the dashboard and for reduced motion).
export const WELCOME_SHINE_AT = 1.45; // s after the welcome starts: all three lines have landed
export const WELCOME_SHINE_MS = 900;

const LINES = [
  { text: 'Welcome to the', cls: 'w3d-white w3d-l1', delay: 0.3 },
  { text: 'Sabaragamuwa Chamber of Commerce', cls: 'w3d-white w3d-l2', delay: 0.45 },
  { text: '& Industry Portal', cls: 'w3d-blue w3d-l3', delay: 0.6 },
];

export default function LoginWelcome({ settled = false, alt = 'SCCI' }) {
  return (
    <div data-testid="login-welcome" className="flex flex-col items-center text-center px-4 w-full">
      <div className={settled ? '' : 'login-welcome-logo'}>
        <ScciLogo3D alt={alt} width="clamp(190px, 26vw, 300px)" shine={!settled} style={{ '--shine-d': `${WELCOME_SHINE_AT}s` }} />
      </div>
      <div className="mt-8 sm:mt-10 flex flex-col items-center gap-1.5">
        {LINES.map((l) => (
          <span
            key={l.text}
            data-text={l.text}
            className={`w3d ${l.cls} ${settled ? 'w3d-settled' : ''}`}
            style={{ '--d': `${l.delay}s`, '--shine-d': `${WELCOME_SHINE_AT}s` }}
          >
            {l.text}
          </span>
        ))}
      </div>
      <span className={`mt-5 block h-[3px] w-24 rounded-full bg-[#2FA84F] ${settled ? '' : 'login-welcome-rule'}`} />
    </div>
  );
}
