// Short SCCI logo (the S mark + "SCCI"), raised from the glass like a button:
// a light top-to-bottom shade over the artwork, a soft top edge highlight and a drop shadow underneath.
//
// fx (login card only): a 3D shine every 4 s, built from separate layers so each part reacts on its own:
//   glow (blue, behind) / face + extrusion + rim (all clipped to the logo's own alpha) / sparkle.
// The layer images are /brand/scci-logo-ext.png (the darker side faces) and scci-logo-rim.png (the top-left edges),
// both cut from the same artwork. CSS only, see "Login light effects" in index.css.
const SRC = '/brand/scci-logo-short.png?v=2';
const ASPECT = 1231 / 568;
// fx (login card): the new stacked logo (S mark above, SCCI below) and its layer images.
const FX_SRC = '/brand/scci-logo-stack.png?v=1';
const FX_ASPECT = 642 / 699;

export default function ScciLogo3D({ alt, width = 170, className = '', shine = false, fx = false, stacked = false, style, ...rest }) {
  return (
    <span
      className={`login-logo3d ${shine ? 'login-logo-shine' : ''} ${fx ? 'scci-fx' : ''} ${className}`}
      style={fx
        ? { width, aspectRatio: String(FX_ASPECT), '--logo-url': `url(${FX_SRC})`, '--ext-url': 'url(/brand/scci-logo-stack-ext.png)', '--rim-url': 'url(/brand/scci-logo-stack-rim.png)', ...style }
        : stacked
          ? { width, aspectRatio: String(FX_ASPECT), '--logo-url': `url(${FX_SRC})`, ...style }
          : { width, aspectRatio: String(ASPECT), '--logo-url': `url(${SRC})`, ...style }}
      {...rest}
    >
      {fx ? (
        <>
          <span aria-hidden="true" className="fx-layer fx-glow" />
          <span className="fx-stack">
            <img src={FX_SRC} alt={alt} width={642} height={699} draggable={false} />
            <span aria-hidden="true" className="fx-layer fx-ext"><span className="fx-band fx-band-ext fx-anim" /></span>
            <span aria-hidden="true" className="fx-layer fx-face">
              <span className="fx-band fx-band-main fx-anim" />
              <span className="fx-band fx-band-glint fx-anim" />
            </span>
            <span aria-hidden="true" className="fx-layer fx-rim" />
            <span aria-hidden="true" className="fx-layer fx-spark"><span /></span>
          </span>
        </>
      ) : stacked ? (
        <img src={FX_SRC} alt={alt} width={642} height={699} draggable={false} />
      ) : (
        <img src={SRC} alt={alt} width={1231} height={568} draggable={false} />
      )}
    </span>
  );
}
