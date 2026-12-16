import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import { MansoorFace } from '../assistant/AssistantLauncher';
import { TOUR, setTourStep, tourStep } from '../../data/tour';
import { hush, speak } from '../../lib/voice';
import { track } from '../../lib/track';

const VOICE_KEY = 'mansoorah.v1.tourVoice';

/** The judges' tour card: Mansoor opens each page and explains it, line by line, read aloud when the voice is on. */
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

  useEffect(() => {
    const on = () => {
      setStep(tourStep());
      setLine(0);
      setPaused(false);
    };
    window.addEventListener('mansoorah-tour', on);
    return () => window.removeEventListener('mansoorah-tour', on);
  }, []);

  const cur = step == null ? null : TOUR[step];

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

  // say the current line, then move on
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!cur || paused || pathname !== cur.route) return;
    const text = loc(cur.lines[line]);
    let gone = false;
    const next = () => {
      if (!gone) timer.current = window.setTimeout(advance, 900);
    };
    const start = window.setTimeout(() => {
      if (voice) void speak(text, lang, next);
      else timer.current = window.setTimeout(advance, Math.max(4500, text.length * 65));
    }, 600);
    return () => {
      gone = true;
      window.clearTimeout(start);
      window.clearTimeout(timer.current);
      hush();
    };
  }, [cur, line, paused, voice, lang, loc, pathname, advance]);

  if (!cur || step == null) return null;
  const stop = () => {
    hush();
    track('tour_stop', { step: cur.id });
    setTourStep(null);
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
    'grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border border-line hover:bg-surface-2 disabled:opacity-40';

  return (
    <section
      role="region"
      aria-label={t('tour.label')}
      className="pop-in fixed start-3 bottom-[8.75rem] z-[58] w-[min(calc(100vw-1.5rem),520px)] rounded-[22px] border border-line bg-surface p-4 shadow-[var(--shadow-lg)] lg:start-6 lg:bottom-6"
      data-tour={cur.id}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#1C5AA6] to-[#0B2C6E]">
          <MansoorFace className="size-8" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-muted">
            {t('tour.step', { n: step + 1, total: TOUR.length })} · {t('tour.label')}
          </p>
          <h2 className="text-base font-bold">{loc(cur.title)}</h2>
          <p className="mt-1 text-sm" aria-live="polite" data-tour-line>
            {loc(cur.lines[line])}
          </p>
        </div>
        <button type="button" className={btn} onClick={stop} aria-label={t('tour.stop')} title={t('tour.stop')}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" role="presentation">
          <span
            className="block h-full rounded-full bg-brand-500 transition-all"
            style={{ width: `${((step + (line + 1) / cur.lines.length) / TOUR.length) * 100}%` }}
          />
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
          <ChevronRight className="flip-rtl size-4" aria-hidden="true" />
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
      </div>
    </section>
  );
}
