import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../i18n';
import { Mansoor, useMansoorMood, type MansoorPoint } from './Mansoor';
import { guideState, reducedMotion, subscribeGuide } from '../../lib/guide';

// The chat window loads only when opened, so it never slows the first page.
const AssistantPanel = lazy(() => import('./AssistantPanel'));

const SIZE = 56;
const landed = () => window.dispatchEvent(new Event('mansoor-landed'));
const GAP = 14;

interface Spot {
  x: number;
  y: number;
  dir: MansoorPoint;
}

/** Where Mansoor stands next to the target, and which way he points (the Smart Plant Pot's rules). */
function spotFor(el: Element | null, home: { x: number; y: number }): Spot {
  if (!el) return { x: home.x, y: home.y, dir: null };
  const r = el.getBoundingClientRect();
  const W = window.innerWidth;
  const H = window.innerHeight;
  const lim = W < 640 ? 128 : 140; // under the tour bar
  const clampX = (x: number) => Math.min(W - SIZE - 8, Math.max(8, x));
  const clampY = (y: number) => Math.min(H - SIZE - (W < 1024 ? 72 : 12), Math.max(lim, y));
  // a phone has no room beside the content: Mansoor waits at his corner and points up at it
  if (W < 640) return { x: home.x, y: home.y, dir: 'up' };
  const top = Math.max(r.top, lim);
  const midY = (top + Math.min(Math.min(r.bottom, H - 10), top + 220)) / 2 - SIZE / 2;
  if (W - r.right >= SIZE + GAP * 2) return { x: clampX(r.right + GAP), y: clampY(midY), dir: 'left' };
  if (r.left >= SIZE + GAP * 2) return { x: clampX(r.left - SIZE - GAP), y: clampY(midY), dir: 'right' };
  if (top - SIZE - GAP > lim) return { x: clampX(r.left + r.width * 0.62 - SIZE / 2), y: clampY(top - SIZE - 6), dir: 'down' };
  if (H - r.bottom > SIZE + GAP + 80)
    return { x: clampX(r.left + r.width * 0.62 - SIZE / 2), y: clampY(r.bottom + GAP), dir: 'up' };
  return { x: clampX(r.right - SIZE - 10), y: clampY(top + 10), dir: 'left' };
}

/**
 * The one and only Mansoor. At rest he is the chat button in the corner; while guiding (the judges' tour, or after
 * the chat opens a page) the same button flies next to what is being explained, says it in a bubble, and flies home.
 */
export function AssistantLauncher() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const guide = useSyncExternalStore(subscribeGuide, guideState, guideState);
  const [mood, poke] = useMansoorMood();
  const btn = useRef<HTMLButtonElement>(null);
  const [spot, setSpot] = useState<Spot | null>(null);
  const [flying, setFlying] = useState(false);
  const pos = useRef({ dx: 0, dy: 0 });

  // other parts of the site can open the chat (the sign-in page's "Ask Mansoor")
  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener('mansoor-open-chat', on);
    return () => window.removeEventListener('mansoor-open-chat', on);
  }, []);

  // the chat closes when a guide starts
  useEffect(() => {
    if (guide.active) setOpen(false);
  }, [guide.active]);

  // where to stand (follows the page while it scrolls)
  useEffect(() => {
    if (!guide.active) {
      setSpot(null);
      return;
    }
    let raf = 0;
    const place = (fresh = false) => {
      const b = btn.current;
      if (!b) return;
      const next = spotFor(guide.target, { x: b.offsetLeft, y: b.offsetTop });
      setSpot((p) => (!fresh && p && Math.abs(p.x - next.x) < 1 && Math.abs(p.y - next.y) < 1 && p.dir === next.dir ? p : next));
    };
    const onMove = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => place());
    };
    place(true);
    window.addEventListener('scroll', onMove, { passive: true });
    window.addEventListener('resize', onMove);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onMove);
      window.removeEventListener('resize', onMove);
    };
  }, [guide.active, guide.target]);

  // fly: a curved path (lifted in the middle, a little lean) when the jump is long, a glide when it is short
  useLayoutEffect(() => {
    const b = btn.current;
    if (!b) return;
    const dx = spot ? spot.x - b.offsetLeft : 0;
    const dy = spot ? spot.y - b.offsetTop : 0;
    const from = pos.current;
    pos.current = { dx, dy };
    const to = `translate(${dx}px, ${dy}px)`;
    const dist = Math.hypot(dx - from.dx, dy - from.dy);
    if (dist < 2) {
      b.style.transform = to;
      landed();
      return;
    }
    if (reducedMotion()) {
      b.style.transform = to;
      landed();
      return;
    }
    // while the page scrolls under him he simply follows, no new flight
    if (dist < 90 && spot && b.dataset.landed === '1') {
      b.style.transition = 'transform .25s ease-out';
      b.style.transform = to;
      landed();
      return;
    }
    b.style.transition = '';
    const lean = Math.max(-14, Math.min(14, (dx - from.dx) / 25));
    const lift = Math.min(110, 30 + dist * 0.18);
    const mx = (from.dx + dx) / 2;
    const my = (from.dy + dy) / 2 - lift;
    const ms = Math.min(1300, 650 + dist * 0.6);
    setFlying(true);
    b.dataset.landed = '0';
    const anim = b.animate(
      [
        { transform: `translate(${from.dx}px, ${from.dy}px) rotate(0deg) scale(1)` },
        { transform: `translate(${from.dx}px, ${from.dy - 10}px) rotate(${-lean / 2}deg) scale(1.06)`, offset: 0.12 },
        { transform: `translate(${mx}px, ${my}px) rotate(${lean}deg) scale(1.12)`, offset: 0.55 },
        { transform: `translate(${dx}px, ${dy + 6}px) rotate(${-lean / 3}deg) scale(0.96, 1.04)`, offset: 0.88 },
        { transform: `${to} rotate(0deg) scale(1)` },
      ],
      { duration: ms, easing: 'cubic-bezier(.45,.05,.3,1)' },
    );
    b.style.transform = to;
    anim.onfinish = () => {
      setFlying(false);
      landed();
      if (spot) b.dataset.landed = '1';
    };
    return () => {
      anim.onfinish = null;
      anim.cancel();
      setFlying(false);
    };
  }, [spot]);

  const guiding = guide.active && spot != null;
  const talkMood = flying ? 'happy' : mood;
  const bubbleLeft = spot ? spot.x + SIZE / 2 > window.innerWidth / 2 : true;
  const bubbleBelow = spot ? spot.y < 230 : false;

  return (
    <>
      {open && (
        <Suspense fallback={null}>
          <AssistantPanel onClose={() => setOpen(false)} />
        </Suspense>
      )}
      <button
        ref={btn}
        type="button"
        onClick={() => {
          poke();
          if (!guiding) setOpen((o) => !o);
        }}
        aria-expanded={open}
        aria-label={open ? t('assistant.close') : t('assistant.open')}
        className={`mansoor-launcher fixed end-4 bottom-[4.75rem] ${guiding ? 'z-[62]' : 'z-[56]'} ${open ? 'max-lg:hidden' : ''} grid size-14 cursor-pointer place-items-center rounded-full bg-gradient-to-br from-[#1C5AA6] to-[#0B2C6E] text-white shadow-[var(--shadow-lg)] ring-4 ring-white/70 lg:bottom-6 [:root[data-theme=dark]_&]:ring-[#0f1d36] ${flying ? 'is-flying' : ''} ${guiding ? 'is-guiding' : ''}`}
        data-testid="assistant-launcher"
        data-guiding={guiding ? 'true' : undefined}
        data-point={guiding && !flying ? (spot?.dir ?? undefined) : undefined}
      >
        {open ? (
          <X className="size-6" aria-hidden="true" />
        ) : (
          <Mansoor
            mood={talkMood}
            className="size-10"
            point={guiding && !flying ? (spot?.dir ?? null) : null}
            follow={!guiding}
          />
        )}
        {!open && !guiding && (
          <span className="absolute -top-0.5 -end-0.5 size-3.5 rounded-full bg-[#D4A84B] ring-2 ring-white" aria-hidden="true" />
        )}
        {guiding && !flying && guide.text && (
          <span
            className={`mansoor-say ${bubbleLeft ? 'say-left' : 'say-right'} ${bubbleBelow ? 'say-below' : 'say-above'}`}
            role="status"
            aria-live="polite"
            data-guide-say
            dir="auto"
          >
            {guide.text}
          </span>
        )}
      </button>
    </>
  );
}
