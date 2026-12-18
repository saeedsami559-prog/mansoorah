import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import { TOUR, setTourStep, tourStep } from '../../data/tour';
import { hush, preloadVoice } from '../../lib/voice';
import { track } from '../../lib/track';
import {
  bringIntoView,
  cancelPresent,
  findTarget,
  guideHome,
  guideState,
  flyAndSay,
  guideTo,
  guideSay,
  subscribeGuide,
} from '../../lib/guide';

const VOICE_KEY = 'mansoorah.v1.tourVoice';
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** The green spotlight around what Mansoor is explaining; the rest of the page dims a little. */
export function GuideSpot() {
  const g = useSyncExternalStore(subscribeGuide, guideState, guideState);
  const [box, setBox] = useState<{ l: number; t: number; w: number; h: number } | null>(null);
  useEffect(() => {
    const el = g.active ? g.target : null;
    if (!el) {
      setBox(null);
      return;
    }
    let raf = 0;
    const place = () => {
      if (!el.isConnected) return setBox(null);
      const r = el.getBoundingClientRect();
      const pad = 10;
      setBox({ l: r.left - pad, t: r.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 });
    };
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(place);
    };
    place();
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', on);
      window.removeEventListener('resize', on);
    };
  }, [g.active, g.target]);
  if (!box) return null;
  return (
    <div
      className="guide-spot"
      style={{ left: box.l, top: box.t, width: box.w, height: box.h }}
      aria-hidden="true"
      data-guide-spot
    />
  );
}

/**
 * The judges' tour (like the Smart Plant Pot's): a small bar at the top (title, n/N, progress, back, pause, next,
 * voice, stop). Mansoor himself (the chat button) flies to each part, points, and says the line; at the end he
 * says goodbye and flies home. The step survives a reload; Escape stops it.
 */
export function JudgeTour() {
  const { t, loc, lang } = useI18n();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [step, setStep] = useState<number | null>(tourStep);
  const [line, setLine] = useState(0);
  const [paused, setPaused] = useState(false);
  const [voice, setVoice] = useState(() => {
    try {
      return localStorage.getItem(VOICE_KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const timer = useRef<number>();
  // between pages: a short card says where we go next, then Mansoor appears there (the Smart Plant Pot's order)
  const [card, setCard] = useState(false);
  useEffect(() => {
    if (step == null || step === 0) return;
    setCard(true);
    guideSay(null);
    const id = window.setTimeout(() => setCard(false), 1400);
    return () => window.clearTimeout(id);
  }, [step]);
  useEffect(() => {
    document.body.classList.toggle('tour-moving', card);
  }, [card]);

  useEffect(() => {
    const on = () => {
      const s = tourStep();
      setStep(s);
      setLine(0);
      setPaused(false);
      if (s == null) {
        hush();
        guideHome(); // fly home
      }
    };
    window.addEventListener('mansoorah-tour', on);
    return () => window.removeEventListener('mansoorah-tour', on);
  }, []);

  const cur = step == null ? null : TOUR[step];

  useEffect(() => {
    document.body.classList.toggle('touring', cur != null);
  }, [cur]);

  // open the step's page
  useEffect(() => {
    if (cur && pathname !== cur.route) navigate(cur.route);
  }, [cur, pathname, navigate]);

  const advance = useCallback(() => {
    if (step == null) return;
    const s = TOUR[step];
    if (line + 1 < s.lines.length) setLine(line + 1);
    else if (step + 1 < TOUR.length) setTourStep(step + 1);
    else {
      track('tour_done');
      setTourStep(null);
    }
  }, [step, line]);

  // like the Smart Plant Pot: when the tour starts, fetch every line's voice in the background (one at a time)
  useEffect(() => {
    if (step !== 0 || !voice) return;
    let stop = false;
    void (async () => {
      for (const st of TOUR) for (const l of st.lines) if (!stop) await preloadVoice(loc(l), lang);
    })();
    return () => {
      stop = true;
    };
  }, [step, voice, lang, loc]);

  // each line: find the part, bring it into view, fly there, then speak; move on when the line has been said
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!cur || pathname !== cur.route || card) return;
    const text = loc(cur.lines[line]);
    const sel = cur.targets[Math.min(line, cur.targets.length - 1)];
    let gone = false;
    void (async () => {
      cancelPresent(false); // a chat presentation never overlaps the tour (Mansoor stays out between lines)
      // start the voice now, while Mansoor looks for the part, so he speaks the moment he lands
      if (voice) void preloadVoice(text, lang);
      await wait(line === 0 ? 350 : 150);
      const el = await findTarget(sel, 20, cur.fallback ?? 'main h1');
      if (gone) return;
      if (el) await bringIntoView(el);
      if (gone) return;
      if (paused) {
        guideTo(el, text);
        return;
      }
      await flyAndSay(el, text, lang, voice, () => !gone);
      if (!gone) timer.current = window.setTimeout(advance, 600);
    })();
    return () => {
      gone = true;
      window.clearTimeout(timer.current);
      hush();
    };
  }, [cur, line, paused, voice, lang, loc, pathname, advance, card]);

  const [full, setFull] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);
  useEffect(() => {
    const on = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  // Escape stops the tour; presenter keys: → / PageDown next, ← / PageUp back, Space pause, F full screen
  useEffect(() => {
    if (!cur) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        track('tour_stop', { step: cur.id, by: 'escape' });
        setTourStep(null);
        return;
      }
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      const rtl = document.documentElement.dir === 'rtl';
      const fwd = e.key === 'PageDown' || e.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
      const back = e.key === 'PageUp' || e.key === (rtl ? 'ArrowRight' : 'ArrowLeft');
      if (fwd) {
        e.preventDefault();
        advance();
      } else if (back && step != null && step > 0) {
        e.preventDefault();
        setTourStep(step - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
        else void document.documentElement.requestFullscreen?.().catch(() => undefined);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cur, advance, step]);

  if (!cur || step == null) return <GuideSpot />;
  const stop = () => {
    track('tour_stop', { step: cur.id });
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    setTourStep(null);
  };
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };
  const toggleVoice = () => {
    const v = !voice;
    setVoice(v);
    if (!v) hush();
    try {
      localStorage.setItem(VOICE_KEY, v ? 'on' : 'off');
    } catch {
      /* ignore */
    }
  };
  const btn =
    'grid size-8 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-surface-2 disabled:cursor-default disabled:opacity-35';
  const pct = ((step + (line + 1) / cur.lines.length) / TOUR.length) * 100;

  return (
    <>
      <GuideSpot />
      {card && (
        <div className="tour-card" role="status" data-tour-card>
          <small>
            {t('tour.nextPage')} · {step + 1}/{TOUR.length}
          </small>
          <b>{loc(cur.title)}</b>
        </div>
      )}
      <section role="region" aria-label={t('tour.label')} className="judge-bar" data-tour={cur.id}>
        <span className="jt-title">🎬 {loc(cur.title)}</span>
        <span className="jt-n">
          {step + 1}/{TOUR.length}
        </span>
        <span className="jt-bar" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
          <i style={{ width: `${pct}%` }} />
        </span>
        <span className="sr-only" data-tour-line>
          {loc(cur.lines[line])}
        </span>
        <button
          type="button"
          className={btn}
          onClick={() => setTourStep(step - 1)}
          disabled={step === 0}
          aria-label={t('tour.prev')}
          title={t('tour.prev')}
        >
          <ChevronLeft className="flip-rtl size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={btn}
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? t('tour.play') : t('tour.pause')}
          title={paused ? t('tour.play') : t('tour.pause')}
          data-tour-pause
        >
          {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
        </button>
        <button type="button" className={btn} onClick={advance} aria-label={t('tour.next')} title={t('tour.next')} data-tour-next>
          {line + 1 < cur.lines.length ? (
            <ChevronRight className="flip-rtl size-4" aria-hidden="true" />
          ) : (
            <SkipForward className="flip-rtl size-4" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className={btn}
          onClick={toggleVoice}
          aria-pressed={voice}
          aria-label={voice ? t('tour.voiceOff') : t('tour.voiceOn')}
          title={voice ? t('tour.voiceOff') : t('tour.voiceOn')}
        >
          {voice ? <Volume2 className="size-4" aria-hidden="true" /> : <VolumeX className="size-4" aria-hidden="true" />}
        </button>
        {document.fullscreenEnabled && (
          <button
            type="button"
            className={btn}
            onClick={toggleFull}
            aria-pressed={full}
            aria-label={t('tour.fullscreen')}
            title={t('tour.fullscreen')}
            data-tour-full
          >
            {full ? <Minimize2 className="size-4" aria-hidden="true" /> : <Maximize2 className="size-4" aria-hidden="true" />}
          </button>
        )}
        <button type="button" className={btn} onClick={stop} aria-label={t('tour.stop')} title={t('tour.stop')}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </section>
    </>
  );
}
