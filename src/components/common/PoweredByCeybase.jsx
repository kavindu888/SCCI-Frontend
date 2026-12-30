import { useState } from 'react';
import logo from '@/assets/brand/ceybase-logo-2x.webp';
import { cn } from '@/lib/utils';

// Release 1.1 final touch: the one "POWERED BY <Ceybase logo>" mark. The same file is used in light and dark mode.
// Variants keep the look identical everywhere:
//   topbar        logged-in pages, left of the top bar (label and divider hidden below 768px, logo only below 480px)
//   login         bottom-left of the login page, aligned with the headline (desktop)
//   mobile-login  centred below the sign-in card (narrow screens)
// If the image cannot be loaded the whole mark hides itself.
// The logo is 300x128; widths below follow the height so there is no layout shift.
const RATIO = 300 / 128;

const VARIANTS = {
  topbar: {
    root: 'gap-2.5 md:gap-3',
    label: 'hidden md:inline text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500 dark:text-slate-400',
    logo: 38,
    logoClass: 'max-md:!h-7 max-md:!w-[66px]', // below 768px the logo is 28px tall
    divider: 'hidden md:block h-[30px] w-px bg-slate-300/70 dark:bg-white/15',
    glow: 'drop-shadow(0 0 10px rgba(250,204,21,.40)) drop-shadow(0 1px 2px rgba(15,23,42,.18))',
    glowDark: 'drop-shadow(0 0 10px rgba(250,204,21,.45)) drop-shadow(0 1px 2px rgba(0,0,0,.35))',
  },
  login: {
    root: 'gap-[14px]',
    label: 'text-[11px] font-semibold uppercase tracking-[0.08em] text-[rgb(214,224,238)]',
    logo: 44,
    divider: 'ml-1 h-8 w-px bg-white/[0.28]',
    glow: 'drop-shadow(0 0 10px rgba(250,204,21,.45)) drop-shadow(0 1px 3px rgba(0,0,0,.45))',
  },
  'mobile-login': {
    root: 'gap-3 justify-center',
    label: 'text-[11px] font-semibold uppercase tracking-[0.08em] text-[rgb(214,224,238)]',
    logo: 36,
    divider: 'hidden min-[480px]:block h-7 w-px bg-white/[0.28]',
    glow: 'drop-shadow(0 0 10px rgba(250,204,21,.45)) drop-shadow(0 1px 3px rgba(0,0,0,.45))',
  },
};

const LABEL_SHADOW = '0 1px 3px rgba(0,0,0,.6)';

export default function PoweredByCeybase({ variant = 'topbar', className, dark = false, shine = false }) {
  const [failed, setFailed] = useState(false);
  const v = VARIANTS[variant] ?? VARIANTS.topbar;
  if (failed) return null;
  const onVideo = variant !== 'topbar';
  const size = (h) => ({ height: h, width: Math.round(h * RATIO) });
  const logoImg = (
    <img
      data-testid="ceybase-logo"
      src={logo}
      alt="Ceybase IT (Pvt) Ltd"
      {...size(v.logo)}
      loading="eager"
      decoding="sync"
      fetchpriority="high"
      draggable={false}
      onError={() => setFailed(true)}
      className={cn('block shrink-0 object-contain', v.logoClass)}
      style={{ filter: dark && v.glowDark ? v.glowDark : v.glow, maxWidth: 'none' }}
    />
  );
  return (
    <div data-testid="powered-by-ceybase" data-variant={variant} className={cn('flex items-center select-none', v.root, className)}>
      <span data-testid="powered-by-label" className={v.label} style={onVideo ? { textShadow: LABEL_SHADOW } : undefined}>Powered by</span>
      {shine && onVideo ? (
        // Login only: the same diagonal shine as the SCCI logo (shared timing variables in .login-fx), clipped to the logo's own alpha.
        <span className="fx-ceybase relative block shrink-0" style={{ ...size(v.logo), '--fx-mask': `url(${logo})` }}>
          {logoImg}
          <span aria-hidden="true" className="fx-layer fx-clip"><span className="fx-band fx-band-ceybase fx-anim" /></span>
        </span>
      ) : logoImg}
      <span data-testid="powered-by-divider" aria-hidden="true" className={v.divider} />
    </div>
  );
}
