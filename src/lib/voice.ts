import { BACKEND_ENABLED, SUPABASE_URL } from '../config/site';
import { speechText } from './voiceText';

/**
 * Mansoor's voice, like the Smart Plant Pot and VEX: a cheerful child's voice (Google Gemini, voice "Leda").
 * 1. Recorded lines: the judges' tour and the chat's written answers are recorded once (public/voice, made by
 *    scripts/make-voice.ts in GitHub Actions) and play at once, also offline.
 * 2. Any other line: the Supabase Edge Function `tts`, when it is deployed with a key.
 * 3. Otherwise the browser's own speech engine.
 */
type Lang = 'en' | 'ar';
let natural = BACKEND_ENABLED; // turned off after the function answers "off"/fails
const cache = new Map<string, string>();
let audio: HTMLAudioElement | null = null;
let token = 0;

export const canSpeak = () => typeof window !== 'undefined' && ('speechSynthesis' in window || typeof Audio !== 'undefined');

const clean = speechText;

// ---- recorded lines (public/voice/index.json maps "lang|text" to a small MP3) ----
let index: Promise<Record<string, string>> | null = null;
const recordedIndex = () =>
  (index ??= fetch(`${import.meta.env.BASE_URL}voice/index.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : ({} as Record<string, string>)))
    .catch(() => {
      index = null;
      return {} as Record<string, string>;
    }));
async function recordedUrl(text: string, lang: Lang): Promise<string | null> {
  const f = (await recordedIndex())[`${lang}|${text}`];
  return f ? `${import.meta.env.BASE_URL}voice/${f}` : null;
}

const talking = (on: boolean) => window.dispatchEvent(new CustomEvent('mansoor-talk', { detail: on }));

export function hush() {
  token++;
  if (typeof window !== 'undefined') talking(false);
  audio?.pause();
  audio = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

type Progress = (share: number) => void;

/** The best system voice: a natural/online one first (Edge "Natural", Google), then any for the language. */
function pickVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  const all = window.speechSynthesis.getVoices().filter((x) => x.lang.toLowerCase().startsWith(lang));
  const score = (v: SpeechSynthesisVoice) =>
    (/natural|online|neural/i.test(v.name) ? 4 : 0) +
    (/google/i.test(v.name) ? 3 : 0) +
    (/female|zariyah|fatima|aysha|amany|salma|laila|hoda|jenny|aria|sonia|libby|samantha/i.test(v.name) ? 2 : 0) +
    (/-om|_om/i.test(v.lang) ? 1 : 0);
  return all.sort((a, b) => score(b) - score(a))[0];
}

function browserVoice(text: string, lang: Lang, done?: () => void, progress?: Progress) {
  if (!('speechSynthesis' in window)) {
    progress?.(1);
    return done?.();
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'ar' ? 'ar-OM' : 'en-GB';
  const v = pickVoice(lang);
  if (v) {
    u.voice = v;
    u.lang = v.lang;
  }
  // a young, light voice: only a little higher than normal, so it stays clear and natural
  u.pitch = 1.2;
  u.rate = lang === 'ar' ? 0.95 : 1;
  u.onstart = () => {
    talking(true);
    progress?.(0.02);
  };
  // the bubble follows the words as they are spoken
  u.onboundary = (e) => progress?.(Math.min(1, (e.charIndex + (e.charLength || 1)) / text.length));
  const end = () => {
    talking(false);
    progress?.(1);
    done?.();
  };
  u.onend = end;
  u.onerror = end;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

async function naturalUrl(text: string, lang: Lang): Promise<string | null> {
  const k = `${lang}|${text}`;
  const hit = cache.get(k);
  if (hit) return hit;
  const going = pending.get(k);
  if (going) return going;
  const job = (async () => {
    try {
      const r = await fetch(`${SUPABASE_URL}/functions/v1/tts?lang=${lang}&text=${encodeURIComponent(text)}`, {
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok || !(r.headers.get('content-type') ?? '').includes('audio')) {
        if (r.status !== 429) natural = false; // not deployed / no key: use the browser voice from now on
        return null;
      }
      const url = URL.createObjectURL(await r.blob());
      cache.set(k, url);
      return url;
    } catch {
      return null;
    } finally {
      pending.delete(k);
    }
  })();
  pending.set(k, job);
  return job;
}
const pending = new Map<string, Promise<string | null>>();

/** Fetch a sentence's natural voice ahead of time (the tour does this during the flight). */
export async function preloadVoice(text: string, lang: Lang): Promise<unknown> {
  const t = clean(text);
  if (!t) return;
  const rec = await recordedUrl(t, lang);
  if (rec) {
    if (!cache.has(`rec|${rec}`)) {
      cache.set(`rec|${rec}`, rec);
      await fetch(rec).catch(() => undefined); // warm the browser cache
    }
    return;
  }
  return natural ? naturalUrl(t, lang) : undefined;
}

/**
 * Speak `text`; `done` runs when it finishes (or fails), so a tour can move on. `progress` (0..1) follows the
 * speech, so the words on screen appear together with the voice.
 */
export async function speak(text: string, lang: Lang, done?: () => void, progress?: Progress) {
  if (typeof window === 'undefined') return done?.();
  hush();
  const my = token;
  const t = clean(text);
  if (!t) return done?.();
  const rec = await recordedUrl(t, lang);
  const url = rec ?? (natural ? await naturalUrl(t, lang) : null);
  if (my !== token) return; // stopped or replaced meanwhile
  if (url) {
    const a = new Audio(url);
    // a touch younger, like VEX and the Smart Plant Pot: 7 % faster with the pitch following
    a.playbackRate = 1.07;
    a.preservesPitch = false;
    audio = a;
    a.onplay = () => talking(true);
    a.ontimeupdate = () => a.duration && progress?.(a.currentTime / a.duration);
    a.onended = () => {
      talking(false);
      progress?.(1);
      if (my === token) done?.();
    };
    a.onerror = () => my === token && browserVoice(t, lang, done, progress);
    a.play().catch(() => my === token && browserVoice(t, lang, done, progress));
    return;
  }
  browserVoice(t, lang, done, progress);
}

/** The words of `text` up to `share` of it (never cutting a word). */
export function upto(text: string, share: number) {
  if (share >= 0.98) return text;
  const n = Math.max(1, Math.round(text.length * share));
  const cut = text.indexOf(' ', n);
  return cut < 0 ? text : text.slice(0, cut);
}
