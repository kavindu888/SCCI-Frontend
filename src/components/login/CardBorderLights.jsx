import { useLayoutEffect, useRef, useState } from 'react';

// Login page only: two thin light streaks that start at the TOP CENTER of the sign-in card and slide along its
// rounded-rectangle border (two clockwise, two counter-clockwise) and keep circling it continuously: they never fade out or restart.
// The geometry is measured from the card's real size (ResizeObserver, only when the size changes); the motion is pure CSS
// (stroke-dashoffset + opacity, see .fx-streak in index.css). Each half path is normalised with pathLength=100.
const PAD = 8; // room around the card for the soft glow (the svg overflows the card by this much on every side)

// [dash length (of the half perimeter, 100 = the whole half), stroke width, peak opacity, colour]
// Tail = a few stacked dashes of decreasing length (brightest at the head); the soft glow is two wide faint dashes.
const LAYERS = [
  [10, 5, 0.1, '#5aa2ff'],
  [4.5, 5, 0.16, '#5aa2ff'],
  [11, 1.4, 0.2, '#cfe2ff'],
  [8.5, 1.4, 0.2, '#cfe2ff'],
  [6, 1.4, 0.2, '#cfe2ff'],
  [3.5, 1.4, 0.25, '#e6f0ff'],
  [1.5, 1.5, 0.95, '#ffffff'],
];

// Full closed outline starting at the top centre. cw = clockwise, ccw = counter-clockwise.
// Each streak laps the card forever (the dash pattern repeats every 100 = one lap), so nothing fades out or restarts.
function loopPath(w, h, r, dir) {
  const x0 = PAD + 0.5;
  const x1 = PAD + w - 0.5;
  const y0 = PAD + 0.5;
  const y1 = PAD + h - 0.5;
  const cx = PAD + w / 2;
  const rr = Math.max(0, Math.min(r - 0.5, (w - 1) / 2, (h - 1) / 2));
  if (dir === 'cw') {
    return `M${cx} ${y0}H${x1 - rr}A${rr} ${rr} 0 0 1 ${x1} ${y0 + rr}V${y1 - rr}A${rr} ${rr} 0 0 1 ${x1 - rr} ${y1}H${x0 + rr}A${rr} ${rr} 0 0 1 ${x0} ${y1 - rr}V${y0 + rr}A${rr} ${rr} 0 0 1 ${x0 + rr} ${y0}Z`;
  }
  return `M${cx} ${y0}H${x0 + rr}A${rr} ${rr} 0 0 0 ${x0} ${y0 + rr}V${y1 - rr}A${rr} ${rr} 0 0 0 ${x0 + rr} ${y1}H${x1 - rr}A${rr} ${rr} 0 0 0 ${x1} ${y1 - rr}V${y0 + rr}A${rr} ${rr} 0 0 0 ${x1 - rr} ${y0}Z`;
}

export default function CardBorderLights({ radius = 26 }) {
  const ref = useRef(null);
  const [size, setSize] = useState(null);

  useLayoutEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return undefined;
    const measure = () => setSize((s) => (s && s.w === host.offsetWidth && s.h === host.offsetHeight ? s : { w: host.offsetWidth, h: host.offsetHeight }));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(host);
    return () => ro.disconnect();
  }, []);

  return (
    <svg
      ref={ref}
      data-testid="login-border-lights"
      aria-hidden="true"
      className="fx-layer pointer-events-none absolute z-30 overflow-visible"
      style={{ left: -PAD, top: -PAD, width: size ? size.w + PAD * 2 : 0, height: size ? size.h + PAD * 2 : 0 }}
      viewBox={size ? `0 0 ${size.w + PAD * 2} ${size.h + PAD * 2}` : undefined}
    >
      {size && [['cw', 0], ['cw', 1], ['ccw', 0], ['ccw', 1]].map(([dir, lap]) => {
        const d = loopPath(size.w, size.h, radius, dir);
        return (
          <g key={`${dir}-${lap}`} style={{ '--lap': lap }}>
            {LAYERS.map(([len, sw, op, color], i) => (
              <path
                key={i}
                d={d}
                pathLength="100"
                className="fx-streak"
                strokeWidth={sw}
                style={{ '--len': len, '--op': op, stroke: color }}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}
