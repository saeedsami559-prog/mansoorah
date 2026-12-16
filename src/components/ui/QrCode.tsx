import { useMemo } from 'react';
import { qrMatrix } from '../../lib/qr';

/** Real, scannable QR code rendered as SVG (no network). With `logo`, the brand icon sits in the middle. */
export function QrCode({ value, size = 168, label, logo }: { value: string; size?: number; label: string; logo?: string }) {
  const { d, n } = useMemo(() => {
    const m = qrMatrix(value, Boolean(logo));
    let path = '';
    m.forEach((row, r) => row.forEach((on, c) => on && (path += `M${c} ${r}h1v1h-1z`)));
    return { d: path, n: m.length };
  }, [value, logo]);
  const s = n * 0.22;
  return (
    <svg
      viewBox={`-2 -2 ${n + 4} ${n + 4}`}
      width={size}
      height={size}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      data-qr={value}
    >
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#0B2C6E" />
      {logo && (
        <>
          <rect x={n / 2 - s / 2 - 0.6} y={n / 2 - s / 2 - 0.6} width={s + 1.2} height={s + 1.2} rx={1.2} fill="#fff" />
          <image href={logo} x={n / 2 - s / 2} y={n / 2 - s / 2} width={s} height={s} />
        </>
      )}
    </svg>
  );
}
