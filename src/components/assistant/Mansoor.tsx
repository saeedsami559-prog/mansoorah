import { useEffect, useRef, useState } from 'react';

/**
 * Mansoor, alive (like the team's VEX drone and the Smart Plant Pot's screen face): a little house with a screen
 * face. It bobs while idle, blinks, looks toward the pointer, moves its mouth while it speaks, shows "thinking"
 * dots, falls asleep ("Zzz") when nobody moves for a while, and hops when tapped. prefers-reduced-motion keeps it
 * still. Speech start/end comes from lib/voice through the `mansoor-talk` event.
 */
export type MansoorMood = 'idle' | 'talk' | 'think' | 'listen' | 'happy' | 'sleep';
/** Which way Mansoor points while guiding (screen directions). */
export type MansoorPoint = 'left' | 'right' | 'up' | 'down' | null;

const SLEEP_AFTER = 30_000;

/** Global mood signals: speaking (from the voice), thinking/listening (from the chat). */
export function useMansoorMood(base: MansoorMood = 'idle'): [MansoorMood, () => void] {
  const [talking, setTalking] = useState(false);
  const [sleeping, setSleeping] = useState(false);
  const [hop, setHop] = useState(false);
  useEffect(() => {
    const onTalk = (e: Event) => setTalking(Boolean((e as CustomEvent<boolean>).detail));
    let timer = window.setTimeout(() => setSleeping(true), SLEEP_AFTER);
    const wake = () => {
      setSleeping(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setSleeping(true), SLEEP_AFTER);
    };
    window.addEventListener('mansoor-talk', onTalk);
    for (const ev of ['pointermove', 'keydown', 'scroll', 'touchstart'] as const)
      window.addEventListener(ev, wake, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('mansoor-talk', onTalk);
      for (const ev of ['pointermove', 'keydown', 'scroll', 'touchstart'] as const) window.removeEventListener(ev, wake);
    };
  }, []);
  const poke = () => {
    setHop(true);
    window.setTimeout(() => setHop(false), 600);
  };
  const mood: MansoorMood = talking ? 'talk' : hop ? 'happy' : base !== 'idle' ? base : sleeping ? 'sleep' : 'idle';
  return [mood, poke];
}

// arm angles (degrees, around each shoulder): the arm on the pointing side reaches toward the target
const POINT_ANGLE: Record<Exclude<MansoorPoint, null>, { side: 'l' | 'r'; deg: number }> = {
  left: { side: 'l', deg: 80 },
  right: { side: 'r', deg: -80 },
  up: { side: 'r', deg: -150 },
  down: { side: 'r', deg: -20 },
};

export function Mansoor({
  mood = 'idle',
  className = 'size-9',
  follow = true,
  point = null,
}: {
  mood?: MansoorMood;
  className?: string;
  follow?: boolean;
  point?: MansoorPoint;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [eye, setEye] = useState({ x: 0, y: 0 });
  useEffect(() => {
    if (!follow || !window.matchMedia('(pointer: fine)').matches) return;
    let raf = 0;
    const on = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, d / 300) * 2.2;
        setEye({ x: (dx / d) * k, y: (dy / d) * k });
      });
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', on);
    };
  }, [follow]);
  // while pointing he looks where he points
  const look = point
    ? { x: point === 'left' ? -2 : point === 'right' ? 2 : 0, y: point === 'up' ? -2 : point === 'down' ? 2 : 0 }
    : eye;
  const e = mood === 'sleep' || mood === 'think' ? { x: 0, y: 0 } : look;
  const p = point ? POINT_ANGLE[point] : null;
  const armL = p?.side === 'l' ? p.deg : 0;
  const armR = p?.side === 'r' ? p.deg : 0;
  const big = mood === 'happy' || mood === 'listen' || mood === 'talk';
  return (
    <svg
      ref={ref}
      viewBox="0 0 48 48"
      className={`${className} mansoor mansoor-${mood} ${point ? 'mansoor-pointing' : ''}`}
      aria-hidden="true"
      data-mood={mood}
      data-point={point ?? undefined}
      overflow="visible"
    >
      <g className="mansoor-body">
        {/* arms (behind the body): wave while talking, one reaches out to point */}
        <g stroke="#D4A84B" strokeWidth="3" strokeLinecap="round" fill="none">
          <g
            className={`mansoor-arm mansoor-arm-l ${p?.side === 'l' ? 'is-point' : ''}`}
            style={{ transform: `rotate(${armL}deg)` }}
          >
            <path d="M12 30 L6 35" />
          </g>
          <g
            className={`mansoor-arm mansoor-arm-r ${p?.side === 'r' ? 'is-point' : ''}`}
            style={{ transform: `rotate(${armR}deg)` }}
          >
            <path d="M36 30 L42 35" />
          </g>
        </g>
        {/* roof with a little antenna light */}
        <path d="M6 22 L24 8 L42 22" fill="none" stroke="#D4A84B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="24" y1="8" x2="24" y2="3.5" stroke="#D4A84B" strokeWidth="2" strokeLinecap="round" />
        <circle
          className="mansoor-led"
          cx="24"
          cy="3"
          r="2"
          fill={mood === 'talk' ? '#7CF0B0' : mood === 'think' ? '#FFD36E' : '#6FB3FF'}
        />
        <rect x="11" y="20" width="26" height="20" rx="6" fill="#0E1A33" />
        <rect x="11" y="20" width="26" height="20" rx="6" fill="none" stroke="#6FB3FF" strokeOpacity=".35" strokeWidth="1" />
        {mood === 'sleep' ? (
          <g stroke="#6FB3FF" strokeWidth="2.2" strokeLinecap="round" fill="none">
            <path d="M16.5 28 q2.5 2 5 0" />
            <path d="M26.5 28 q2.5 2 5 0" />
          </g>
        ) : (
          <g className="mansoor-eyes" transform={`translate(${e.x} ${e.y})`}>
            <circle cx="19" cy="28" r={big ? 3 : 2.6} fill="#6FB3FF" />
            <circle cx="29" cy="28" r={big ? 3 : 2.6} fill="#6FB3FF" />
            <circle cx="20" cy="27" r=".9" fill="#fff" />
            <circle cx="30" cy="27" r=".9" fill="#fff" />
          </g>
        )}
        {(mood === 'happy' || mood === 'talk') && (
          <g fill="#FF8FA3" opacity=".55">
            <ellipse cx="15" cy="33" rx="2" ry="1.2" />
            <ellipse cx="33" cy="33" rx="2" ry="1.2" />
          </g>
        )}
        {mood === 'talk' ? (
          <ellipse className="mansoor-mouth-talk" cx="24" cy="34.5" rx="3.4" ry="2.3" fill="#6FB3FF" />
        ) : mood === 'think' ? (
          <g fill="#6FB3FF">
            <circle className="mansoor-dot" cx="19" cy="35" r="1.4" />
            <circle className="mansoor-dot [animation-delay:.15s]" cx="24" cy="35" r="1.4" />
            <circle className="mansoor-dot [animation-delay:.3s]" cx="29" cy="35" r="1.4" />
          </g>
        ) : mood === 'sleep' ? (
          <path d="M21 35 h6" stroke="#6FB3FF" strokeWidth="2" strokeLinecap="round" />
        ) : (
          <path
            d={mood === 'happy' ? 'M18 33 q6 6 12 0' : 'M19 34 q5 4 10 0'}
            stroke="#6FB3FF"
            strokeWidth="2.2"
            fill="none"
            strokeLinecap="round"
          />
        )}
      </g>
      {mood === 'sleep' && (
        <text className="mansoor-zzz" x="38" y="12" fontSize="9" fontWeight="800" fill="#D4A84B">
          z
        </text>
      )}
    </svg>
  );
}
