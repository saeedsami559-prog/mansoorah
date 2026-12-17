import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const KEY = 'mansoorah.perf';

function enabled(): boolean {
  try {
    const q = new URLSearchParams(location.search).get('perf');
    if (q === '1') sessionStorage.setItem(KEY, '1');
    if (q === '0') sessionStorage.removeItem(KEY);
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Speed meter for checking a real device: open any page with ?perf=1 (and ?perf=0 to hide it).
 * Shows how long the last page change took from tap to drawn page, and the longest freeze in the last few seconds.
 */
export function PerfMeter() {
  const [on] = useState(enabled);
  const { pathname } = useLocation();
  const tap = useRef(0);
  const [nav, setNav] = useState<number[]>([]);
  const [freeze, setFreeze] = useState(0);
  const [fps, setFps] = useState(0);

  useEffect(() => {
    if (!on) return;
    const down = () => (tap.current = performance.now());
    window.addEventListener('pointerdown', down, true);
    let worst = 0;
    let obs: PerformanceObserver | undefined;
    try {
      obs = new PerformanceObserver((l) => l.getEntries().forEach((e) => (worst = Math.max(worst, e.duration))));
      obs.observe({ type: 'longtask', buffered: false });
    } catch {
      /* Safari has no long-task timing */
    }
    let frames = 0;
    let raf = 0;
    const loop = () => {
      frames++;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const tick = window.setInterval(() => {
      setFreeze(Math.round(worst));
      setFps(frames / 2);
      worst = 0;
      frames = 0;
    }, 2000);
    return () => {
      window.removeEventListener('pointerdown', down, true);
      obs?.disconnect();
      cancelAnimationFrame(raf);
      window.clearInterval(tick);
    };
  }, [on]);

  useEffect(() => {
    if (!on || !tap.current) return;
    const t = tap.current;
    tap.current = 0;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setNav((n) => [Math.round(performance.now() - t), ...n].slice(0, 5))),
    );
  }, [pathname, on]);

  if (!on) return null;
  return (
    <div
      dir="ltr"
      aria-hidden="true"
      className="pointer-events-none fixed left-2 top-20 z-[100] rounded-lg bg-black/80 px-2 py-1 font-mono text-[11px] leading-tight text-white"
    >
      <div>⚡ {nav.length ? nav.map((n) => `${n}ms`).join(' · ') : '—'}</div>
      <div>
        🎞 {fps}fps · ⏸ {freeze}ms
      </div>
    </div>
  );
}
