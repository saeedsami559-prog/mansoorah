// Every fixed sentence Mansoor can say aloud, in both languages, in the order they are recorded:
// the judges' tour first (so it is complete even if the daily quota runs out), then the chat's written answers
// and the chat commands. scripts/make-voice.ts records them; src/lib/voice.ts finds them again by their text.
import en from '../src/i18n/en.json';
import ar from '../src/i18n/ar.json';
import { TOUR } from '../src/data/tour';
import { SERVICES, STARTER_PACKAGE } from '../src/data/services';
import { REGIONS } from '../src/data/regions';
import { answer, detectIntent, type Strings } from '../src/lib/assistant';
import { speechText } from '../src/lib/voiceText';

type Lang = 'en' | 'ar';
const DICT = { en, ar } as const;

function tr(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const v = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], DICT[lang]);
  let s = typeof v === 'string' ? v : key;
  if (vars) for (const [k, x] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(x));
  return s;
}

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
];
const strings = (lang: Lang) =>
  ({
    ...Object.fromEntries(STRING_KEYS.map((k) => [k, tr(lang, `assistant.${k}`)])),
    suggestions: DICT[lang].assistant.suggestions,
  }) as unknown as Strings;

/** One question per written answer (checked against the intent it must reach). */
const PROBES: Record<Lang, [string, string][]> = {
  en: [
    ['hello', 'greeting'],
    ['salam', 'greeting'],
    ['how are you', 'howAreYou'],
    ['who are you', 'who'],
    ['what can you do', 'abilities'],
    ['bye', 'bye'],
    ['you are great', 'praise'],
    ['thanks', 'thanks'],
    ['starter package', 'package'],
    ['prices', 'prices'],
    ['how do i book', 'book'],
    ['cancel', 'cancel'],
    ['payment', 'payment'],
    ['vat', 'vat'],
    ['warranty', 'warranty'],
    ['which areas do you cover', 'regions'],
    ['technicians', 'technicians'],
    ['join as a technician', 'join'],
    ['partner shop', 'partner'],
    ['contact', 'contact'],
    ['working hours', 'hours'],
    ['qwerty', 'unknown'],
  ],
  ar: [
    ['مرحبا', 'greeting'],
    ['السلام عليكم', 'greeting'],
    ['كيف حالك', 'howAreYou'],
    ['من انت', 'who'],
    ['ماذا تستطيع ان تفعل', 'abilities'],
    ['مع السلامة', 'bye'],
    ['انت رائع', 'praise'],
    ['شكرا', 'thanks'],
    ['باقة التأسيس', 'package'],
    ['الأسعار', 'prices'],
    ['كيف احجز', 'book'],
    ['الغاء', 'cancel'],
    ['الدفع', 'payment'],
    ['الضريبة', 'vat'],
    ['الضمان', 'warranty'],
    ['المناطق', 'regions'],
    ['الفنيين', 'technicians'],
    ['انضم كفني', 'join'],
    ['شريك', 'partner'],
    ['تواصل', 'contact'],
    ['ساعات العمل', 'hours'],
    ['qwerty', 'unknown'],
  ],
};

const PAGES = [
  'nav.explore',
  'nav.technicians',
  'nav.services',
  'nav.bookings',
  'nav.canvas',
  'nav.howItWorks',
  'assistant.aNav.faq',
  'assistant.aNav.contact',
];

export function voiceLines(warn: (m: string) => void = () => undefined): { lang: Lang; text: string }[] {
  const out: { lang: Lang; text: string }[] = [];
  const seen = new Set<string>();
  const add = (lang: Lang, raw: string) => {
    const text = speechText(raw);
    if (text && !seen.has(`${lang}|${text}`)) {
      seen.add(`${lang}|${text}`);
      out.push({ lang, text });
    }
  };
  const langs: Lang[] = ['ar', 'en'];
  // 1. the judges' tour
  for (const step of TOUR) for (const line of step.lines) for (const l of langs) add(l, line[l]);
  for (const l of langs) {
    add(l, tr(l, 'tour.start'));
    add(l, tr(l, 'assistant.intro'));
  }
  // 2. the chat's written answers
  for (const l of langs) {
    const s = strings(l);
    for (const [q, want] of PROBES[l]) {
      const got = detectIntent(q);
      if (got !== want) warn(`probe "${q}" (${l}) reached ${got}, not ${want}`);
      add(l, answer(q, l, s).text);
    }
    for (const svc of [...SERVICES, STARTER_PACKAGE]) add(l, answer(svc.title[l], l, s).text);
    for (const r of REGIONS) add(l, answer(`${l === 'ar' ? 'المناطق' : 'areas'} ${r.name[l]}`, l, s).text);
  }
  // 3. what he says after a chat command
  for (const l of langs) {
    for (const p of PAGES) add(l, tr(l, 'assistant.here', { page: tr(l, p) }));
    for (const svc of SERVICES) {
      add(l, tr(l, 'assistant.doingBook', { name: svc.title[l] }));
      add(l, tr(l, 'assistant.doingPlan', { name: svc.title[l] }));
    }
  }
  return out;
}
