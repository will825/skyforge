import { useId } from "react";

export default function MoonDisk({
  illuminationPct,
  waxing,
  size = 220,
}: {
  illuminationPct: number; // 0..100
  waxing: boolean;
  size?: number;
}) {
  // Unique prefix so SVG gradient/clip IDs don't collide when multiple instances render
  const uid = useId().replace(/:/g, "");

  // Clamp illumination
  const illum = Math.max(0, Math.min(100, illuminationPct)) / 100;

  const r = size / 2;

  // k: 1 at new moon, 0 at quarter, -1 at full moon
  // shift: how far the shadow ellipse slides across the disk (0.9r keeps it within bounds)
  const k = 1 - 2 * illum;
  const dir = waxing ? 1 : -1;
  const shift = dir * k * (r * 0.9);

  const cx = r + shift;
  const cy = r;

  return (
    <div
      className="rounded-full border border-white/10 bg-black/40 shadow-inner"
      style={{ width: size, height: size }}
      aria-label="Moon phase visualization"
      title="Moon phase visualization"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <defs>
          <radialGradient id={`${uid}lit`} cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
            <stop offset="65%" stopColor="rgba(230,232,242,0.92)" />
            <stop offset="100%" stopColor="rgba(200,205,225,0.88)" />
          </radialGradient>

          <pattern id={`${uid}craters`} width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="6" r="1.2" fill="rgba(0,0,0,0.10)" />
            <circle cx="12" cy="10" r="1.6" fill="rgba(0,0,0,0.10)" />
            <circle cx="9" cy="3" r="0.9" fill="rgba(0,0,0,0.08)" />
          </pattern>

          <clipPath id={`${uid}clip`}>
            <circle cx={r} cy={r} r={r} />
          </clipPath>

          <radialGradient id={`${uid}v`} cx="50%" cy="50%" r="65%">
            <stop offset="60%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.35)" />
          </radialGradient>
        </defs>

        <g clipPath={`url(#${uid}clip)`}>
          <circle cx={r} cy={r} r={r} fill={`url(#${uid}lit)`} />
          <rect x="0" y="0" width={size} height={size} fill={`url(#${uid}craters)`} opacity={0.35} />
          <circle cx={r} cy={r} r={r} fill="rgba(0,0,0,0.62)" />
          <ellipse
            cx={cx}
            cy={cy}
            rx={r}
            ry={r}
            fill="rgba(0,0,0,0.62)"
            style={{ mixBlendMode: "multiply" }}
          />
          <circle cx={r} cy={r} r={r} fill={`url(#${uid}v)`} />
        </g>
      </svg>
    </div>
  );
}
