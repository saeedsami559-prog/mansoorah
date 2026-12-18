import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarPlus, Mic, MessageCircle, RotateCcw, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { canBook, useViewer } from '../../lib/access';
import { useI18n } from '../../i18n';
import { Mansoor, useMansoorMood } from './Mansoor';
import { answer, parseCommand, type Action, type Command, type Strings } from '../../lib/assistant';
import { askOnline, onlineAvailable, probeOnline, type ChatTurn } from '../../lib/assistantApi';
import { getBookable, getService } from '../../data/services';
import { whatsappLink } from '../../lib/whatsapp';
import { track } from '../../lib/track';
import { canSpeak, hush, speak } from '../../lib/voice';
import { startTour } from '../../data/tour';
import { presentOnce } from '../../lib/guide';

interface Msg extends ChatTurn {
  id: number;
  actions?: Action[];
  note?: string;
}

const KEY = 'mansoorah.v1.assistant';
const STRING_KEYS = [
  'greeting',
  'thanks',
  'serviceLine',
  'serviceMore',
  'partsNote',
  'package',
  'prices',
  'book',
  'cancel',
  'payment',
  'vat',
  'warranty',
  'regions',
  'regionTechs',
  'technicians',
  'join',
  'partner',
  'contact',
  'hours',
  'greetingSalam',
  'howAreYou',
  'who',
  'abilities',
  'bye',
  'praise',
  'unknown',
] as const;

function load(): Msg[] {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as Msg[];
  } catch {
    return [];
  }
}

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechCtor = new () => SpeechRec;
const Speech: SpeechCtor | undefined =
  typeof window !== 'undefined'
    ? ((window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: SpeechCtor }).webkitSpeechRecognition)
    : undefined;

const PAGE_LABEL = {
  explore: 'nav.explore',
  technicians: 'nav.technicians',
  services: 'nav.services',
  bookings: 'nav.bookings',
  canvas: 'nav.canvas',
  howItWorks: 'nav.howItWorks',
  faq: 'assistant.aNav.faq',
  contact: 'assistant.aNav.contact',
} as const;

const VOICE_KEY = 'mansoorah.v1.assistantVoice';

export default function AssistantPanel({ onClose }: { onClose: () => void }) {
  // Technician and shop accounts do not book: Mansoor shows them the service page instead.
  const booker = canBook(useViewer());
  const { t, tl, lang, loc } = useI18n();
  const navigate = useNavigate();
  const [msgs, setMsgs] = useState<Msg[]>(load);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<SpeechRec | null>(null);
  const [online, setOnline] = useState(onlineAvailable);
  useEffect(() => {
    void probeOnline().then(setOnline);
  }, []);
  const [baseMood] = useMansoorMood(busy ? 'think' : listening ? 'listen' : 'idle');
  const panelMood = baseMood;
  const [voiceOut, setVoiceOut] = useState(() => {
    try {
      return localStorage.getItem(VOICE_KEY) === 'on';
    } catch {
      return false;
    }
  });
  const toggleVoiceOut = () => {
    const on = !voiceOut;
    setVoiceOut(on);
    if (!on) hush();
    try {
      localStorage.setItem(VOICE_KEY, on ? 'on' : 'off');
    } catch {
      /* ignore */
    }
  };
  useEffect(() => () => hush(), []);

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(msgs.slice(-30)));
    } catch {
      /* ignore */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [msgs]);
  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const strings = {
    ...Object.fromEntries(STRING_KEYS.map((k) => [k, t(`assistant.${k}`)])),
    suggestions: tl('assistant.suggestions'),
  } as Strings;

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || busy) return;
    setText('');
    const history = msgs.map(({ role, text: tx }) => ({ role, text: tx }));
    setMsgs((m) => [...m, { id: Date.now(), role: 'user', text: question }]);
    const cmd = parseCommand(question);
    if (cmd?.kind === 'tour') {
      track('tour_start', { from: 'assistant' });
      onClose();
      startTour();
      return;
    }
    if (cmd) {
      const say = commandText(cmd);
      setMsgs((m) => [...m, { id: Date.now() + 1, role: 'assistant', text: say }]);
      track('assistant_command', { kind: cmd.kind });
      // like the tour: the chat closes, the page opens, and Mansoor himself flies to it and says what he did
      window.setTimeout(() => {
        go(commandTarget(cmd));
        void presentOnce(
          commandFocus(cmd),
          cmd.kind === 'go' ? t('assistant.here', { page: t(PAGE_LABEL[cmd.page]) }) : say,
          lang,
          voiceOut,
          commandTarget(cmd).split('?')[0],
        );
      }, 500);
      return;
    }
    setBusy(true);
    track('assistant_question', { online });
    const ai = online ? await askOnline(question, lang, history) : null;
    const reply = ai ?? answer(question, lang, strings);
    setMsgs((m) => [
      ...m,
      {
        id: Date.now() + 1,
        role: 'assistant',
        text: reply.text,
        actions: reply.actions,
        note: online && !ai && onlineAvailable() ? t('assistant.aiError') : undefined,
      },
    ]);
    if (voiceOut) void speak(reply.text, lang);
    setOnline(onlineAvailable());
    setBusy(false);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(text);
  };

  const toggleVoice = () => {
    if (!Speech) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const rec = new Speech();
    rec.lang = lang === 'ar' ? 'ar-OM' : 'en-US';
    rec.interimResults = false;
    rec.onresult = (e) => {
      const said = e.results[0]?.[0]?.transcript ?? '';
      if (said) void ask(said);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const commandTarget = (c: Command) =>
    c.kind === 'go'
      ? c.to
      : c.kind === 'book' || c.kind === 'plan'
        ? booker
          ? c.kind === 'book'
            ? `/book/${c.slug}`
            : `/explore?add=${c.slug}`
          : `/services/${c.slug}`
        : '/';
  const commandFocus = (c: Command) =>
    c.kind === 'book' ? '[data-tech-option], main h1' : c.kind === 'plan' ? '[data-score-card], [data-villa]' : 'main h1';
  function commandText(c: Command) {
    if (c.kind === 'tour') return t('tour.start');
    if (c.kind === 'go') return t('assistant.doing', { page: t(PAGE_LABEL[c.page]) });
    const name = loc(getService(c.slug)!.title);
    if (!booker) return t('assistant.doing', { page: name });
    return c.kind === 'book' ? t('assistant.doingBook', { name }) : t('assistant.doingPlan', { name });
  }

  const go = (to: string) => {
    onClose();
    navigate(to);
  };

  const actionButton = (a: Action, i: number, question: string) => {
    const cls = 'btn btn-sm ' + (i === 0 ? 'btn-primary' : 'btn-secondary');
    if (a.kind === 'whatsapp') {
      return (
        <a
          key={i}
          className="btn btn-whatsapp btn-sm"
          href={whatsappLink(t('assistant.waMessage', { q: question }))}
          target="_blank"
          rel="noopener noreferrer"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          {t('assistant.aNav.whatsapp')}
        </a>
      );
    }
    if (a.kind === 'book' && booker) {
      const item = getBookable(a.slug);
      return (
        <button key={i} type="button" className={cls} onClick={() => go(`/book/${a.slug}`)}>
          <CalendarPlus className="size-4" aria-hidden="true" />
          {t('assistant.aNav.book')}
          {item && <span className="sr-only"> – {loc(item.title)}</span>}
        </button>
      );
    }
    if (a.kind === 'service' || a.kind === 'book') {
      return (
        <button key={i} type="button" className={cls} onClick={() => go(`/services/${a.slug}`)}>
          {t('assistant.aNav.service')}
        </button>
      );
    }
    return (
      <button key={i} type="button" className={cls} onClick={() => go(a.to)}>
        {t(`assistant.aNav.${a.label}`)}
        <ArrowRight className="flip-rtl size-4" aria-hidden="true" />
      </button>
    );
  };

  const lastUser = (idx: number) => [...msgs.slice(0, idx)].reverse().find((m) => m.role === 'user')?.text ?? '';

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="assistant-title"
      className="pop-in fixed end-3 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-[57] flex h-[min(78dvh,600px)] w-[min(calc(100vw-1.5rem),390px)] flex-col overflow-hidden rounded-[22px] border border-line bg-surface shadow-[var(--shadow-lg)] xl:bottom-24"
      data-assistant
    >
      <header className="flex items-center gap-3 bg-gradient-to-br from-[#0B2C6E] to-[#1C5AA6] px-4 py-3 text-white">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10">
          <Mansoor mood={panelMood} className="size-9" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="assistant-title" className="text-base font-bold text-white">
            {t('assistant.title')}
          </h2>
          <p className="flex items-center gap-1 text-xs text-white/80">
            <span className={`size-2 rounded-full ${online ? 'bg-[#3ccf8a]' : 'bg-[#D4A84B]'}`} aria-hidden="true" />
            {online ? t('assistant.online') : t('assistant.offline')}
          </p>
        </div>
        {canSpeak() && (
          <button
            type="button"
            onClick={toggleVoiceOut}
            className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-white/10"
            aria-label={voiceOut ? t('assistant.speakOff') : t('assistant.speakOn')}
            title={voiceOut ? t('assistant.speakOff') : t('assistant.speakOn')}
            aria-pressed={voiceOut}
            data-voice-out
          >
            {voiceOut ? <Volume2 className="size-4" aria-hidden="true" /> : <VolumeX className="size-4" aria-hidden="true" />}
          </button>
        )}
        {msgs.length > 0 && (
          <button
            type="button"
            onClick={() => setMsgs([])}
            className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-white/10"
            aria-label={t('assistant.clear')}
            title={t('assistant.clear')}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-white/10"
          aria-label={t('assistant.close')}
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-bg px-3 py-4" aria-live="polite" aria-busy={busy}>
        <div className="max-w-[88%] rounded-2xl rounded-ss-sm bg-surface p-3 text-sm shadow-sm">
          <p className="flex items-start gap-1.5">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
            {t('assistant.intro')}
          </p>
        </div>
        {msgs.map((m, i) =>
          m.role === 'user' ? (
            <div
              key={m.id}
              className="ms-auto max-w-[85%] rounded-2xl rounded-se-sm bg-brand-700 p-3 text-sm whitespace-pre-line text-on-brand"
              data-msg="user"
            >
              <span className="sr-only">{t('assistant.you')}: </span>
              {m.text}
            </div>
          ) : (
            <div
              key={m.id}
              className="max-w-[92%] rounded-2xl rounded-ss-sm bg-surface p-3 text-sm shadow-sm"
              data-msg="assistant"
            >
              {m.note && <p className="mb-1 text-xs text-muted">{m.note}</p>}
              <p className="whitespace-pre-line">{m.text}</p>
              {m.actions && m.actions.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">{m.actions.map((a, j) => actionButton(a, j, lastUser(i)))}</div>
              )}
            </div>
          ),
        )}
        {busy && (
          <p className="text-xs text-muted" role="status">
            {t('assistant.thinking')}
          </p>
        )}
        {msgs.length === 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {tl('assistant.suggestions').map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void ask(s)}
                className="chip cursor-pointer border border-line !bg-surface hover:!bg-brand-100"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-line bg-surface p-2.5">
        <label htmlFor="assistant-input" className="sr-only">
          {t('assistant.placeholder')}
        </label>
        <input
          ref={inputRef}
          id="assistant-input"
          className="input !min-h-11 flex-1 !rounded-xl text-sm"
          placeholder={listening ? t('assistant.listening') : t('assistant.placeholder')}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={500}
          autoComplete="off"
        />
        {Speech && (
          <button
            type="button"
            onClick={toggleVoice}
            className={`grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl border border-line ${listening ? 'bg-danger-bg text-danger' : 'text-muted hover:text-ink'}`}
            aria-label={t('assistant.voice')}
            aria-pressed={listening}
          >
            <Mic className="size-5" aria-hidden="true" />
          </button>
        )}
        <button
          type="submit"
          className="btn btn-primary !min-h-11 !px-3"
          disabled={busy || !text.trim()}
          aria-label={t('assistant.send')}
        >
          <Send className="flip-rtl size-5" aria-hidden="true" />
        </button>
      </form>
      <p className="bg-surface px-3 pb-2 text-[0.7rem] text-muted">{t('assistant.disclaimer')}</p>
    </section>
  );
}
