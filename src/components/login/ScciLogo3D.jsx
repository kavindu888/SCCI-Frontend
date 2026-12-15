// Short SCCI logo (the S mark + "SCCI"), raised from the glass like a button:
// a light top-to-bottom shade over the artwork, a soft top edge highlight and a drop shadow underneath.
const SRC = '/brand/scci-logo-short.png?v=1';
const ASPECT = 607 / 275;

export default function ScciLogo3D({ alt, width = 170, className = '', shine = false, style, ...rest }) {
  return (
    <span
      className={`login-logo3d ${shine ? 'login-logo-shine' : ''} ${className}`}
      style={{ width, aspectRatio: String(ASPECT), '--logo-url': `url(${SRC})`, ...style }}
      {...rest}
    >
      <img src={SRC} alt={alt} width={607} height={275} draggable={false} />
    </span>
  );
}
