import { BACKEND_ENABLED, SUPABASE_URL } from '../config/site';

/**
 * The assistant's voice, like VEX: a natural Google Gemini voice through the Supabase Edge Function `tts`
 * when it is deployed with a key, otherwise the browser's own speech engine. Nothing is recorded.
 * Each sentence is cached in memory so the judges' tour does not ask twice.
 */
type Lang = 'en' | 'ar';
let natural = BACKEND_ENABLED; // turned off after the function answers "off"/fails
const cache = new Map<string, string>();
let audio: HTMLAudioElement | null = null;
let token = 0;

export const canSpeak = () => typeof window !== 'undefined' && ('speechSynthesis' in window || typeof Audio !== 'undefined');

const clean = (t: string) =>
  t
    .replace(/[⁦-⁩]/g, '')
    .replace(/[•*_#]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 400);

const talking = (on: boolean) => window.dispatchEvent(new CustomEvent('mansoor-talk', { detail: on }));

export function hush() {
  token++;
  if (typeof window !== 'undefined') talking(false);
  audio?.pause();
  audio = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}

function browserVoice(text: string, lang: Lang, done?: () => void) {
  if (!('speechSynthesis' in window)) return done?.();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'ar' ? 'ar-SA' : 'en-GB';
  const all = window.speechSynthesis.getVoices().filter((x) => x.lang.toLowerCase().startsWith(lang));
  // prefer a light/female voice (it sounds closer to a child when raised)
  const v = all.find((x) => /female|child|kid|zira|samantha|hoda|laila|salma|google/i.test(x.name)) ?? all[0];
  if (v) u.voice = v;
  // a child's voice, like VEX and the Smart Plant Pot: higher and a little quicker
  // (not too high: a very high pitch sounds robotic on most Arabic system voices)
  u.pitch = lang === 'ar' ? 1.3 : 1.45;
  u.rate = 1;
  u.onstart = () => talking(true);
  u.onend = () => {
    talking(false);
    done?.();
  };
  u.onerror = () => {
    talking(false);
    done?.();
  };
  window.speechSynthesis.speak(u);
}

async function naturalUrl(text: string, lang: Lang): Promise<string | null> {
  const k = `${lang}|${text}`;
  const hit = cache.get(k);
  if (hit) return hit;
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
  }
}

/** Speak `text`; `done` runs when it finishes (or fails), so a tour can move on. */
export async function speak(text: string, lang: Lang, done?: () => void) {
  if (typeof window === 'undefined') return done?.();
  hush();
  const my = token;
  const t = clean(text);
  if (!t) return done?.();
  const url = natural ? await naturalUrl(t, lang) : null;
  if (my !== token) return; // stopped or replaced meanwhile
  if (url) {
    audio = new Audio(url);
    audio.onplay = () => talking(true);
    audio.onended = () => {
      talking(false);
      if (my === token) done?.();
    };
    audio.onerror = () => my === token && browserVoice(t, lang, done);
    audio.play().catch(() => my === token && browserVoice(t, lang, done));
    return;
  }
  browserVoice(t, lang, done);
}
