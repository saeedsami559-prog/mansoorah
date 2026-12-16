/**
 * Mansoorah Assistant – built-in answers (works with no server and no AI key).
 * Every fact comes from the site's own data (services, package, regions, technicians, rules), so it can never
 * quote a wrong price. When the online AI is connected (supabase/functions/ask) this is the fallback.
 * Pure functions, tested in assistant.test.ts.
 */
import { SERVICES, STARTER_PACKAGE, durationLabel, visibleServices, type Service } from '../data/services';
import { REGIONS, type Region } from '../data/regions';
import { TECHNICIANS, activeTechnicians } from '../data/technicians';
import { RULES, WORKING_HOURS } from '../config/site';
import type { Lang } from '../i18n/types';
import { formatOMR } from './format';

export type Intent =
  | 'greeting'
  | 'thanks'
  | 'service'
  | 'package'
  | 'prices'
  | 'book'
  | 'cancel'
  | 'payment'
  | 'vat'
  | 'warranty'
  | 'regions'
  | 'technicians'
  | 'join'
  | 'partner'
  | 'contact'
  | 'hours'
  | 'howAreYou'
  | 'who'
  | 'abilities'
  | 'bye'
  | 'praise'
  | 'unknown';

export type Action =
  | { kind: 'service'; slug: string }
  | { kind: 'book'; slug: string }
  | {
      kind: 'page';
      to: string;
      label: 'services' | 'technicians' | 'join' | 'partners' | 'contact' | 'cancellation' | 'faq' | 'bookings';
    }
  | { kind: 'whatsapp' };

export interface Reply {
  intent: Intent;
  text: string;
  actions: Action[];
  /** Follow-up questions to offer as chips. */
  suggestions: string[];
}

/** Lower-case, strip Arabic diacritics/tatweel and unify alef/yaa/taa-marbuta so spelling variants match. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SERVICE_WORDS: Record<string, string[]> = {
  'smart-door-lock': ['lock', 'door lock', 'fingerprint', 'keypad', 'قفل', 'اقفال', 'بصمه'],
  'security-cameras': ['camera', 'cameras', 'cctv', 'surveillance', 'كاميرا', 'كاميرات', 'مراقبه'],
  'video-doorbell': ['doorbell', 'door bell', 'intercom', 'جرس', 'انتركم'],
  'smart-lighting': [
    'light',
    'lights',
    'lighting',
    'bulb',
    'bulbs',
    'switch',
    'led',
    'اضاءه',
    'انارة',
    'اناره',
    'لمبه',
    'لمبات',
    'مفتاح',
    'ليتات',
  ],
  'iot-hub': [
    'hub',
    'iot',
    'home controller',
    'automation',
    'alexa',
    'google home',
    'matter',
    'zigbee',
    'وحده تحكم',
    'وحده التحكم',
    'تحكم منزلي',
    'التحكم المنزلي',
    'اتمته',
    'منزل ذكي',
    'بيت ذكي',
  ],
  'wifi-network': [
    'wifi',
    'wi fi',
    'internet',
    'router',
    'mesh',
    'network',
    'signal',
    'واي فاي',
    'وايفاي',
    'انترنت',
    'راوتر',
    'شبكه',
    'اشاره',
  ],
  'smart-ac-controller': ['ac', 'air conditioner', 'aircon', 'air con', 'مكيف', 'مكيفات', 'تكييف'],
  'tech-repair': [
    'repair',
    'fix',
    'broken',
    'not working',
    'tv',
    'printer',
    'speaker',
    'gadget',
    'اصلاح',
    'تصليح',
    'عطل',
    'خربان',
    'ما يشتغل',
    'تلفزيون',
    'طابعه',
    'سماعه',
  ],
};

const INTENT_WORDS: [Intent, string[]][] = [
  ['package', ['package', 'starter', 'bundle', 'new home', 'باقه', 'باقات', 'منزل جديد', 'بيت جديد']],
  [
    'cancel',
    ['cancel', 'cancellation', 'reschedule', 'refund', 'change time', 'الغاء', 'الغي', 'تغيير الموعد', 'استرداد', 'استرجاع'],
  ],
  ['vat', ['vat', 'tax', 'ضريبه', 'القيمه المضافه']],
  ['payment', ['pay', 'payment', 'cash', 'card', 'thawani', 'omannet', 'دفع', 'ادفع', 'نقد', 'كاش', 'بطاقه', 'ثواني']],
  ['warranty', ['warranty', 'guarantee', 'come back', 'ضمان', 'كفاله']],
  [
    'join',
    [
      'join',
      'become a technician',
      'work with you',
      'apply',
      'job',
      'pro plan',
      'انضم',
      'انضمام',
      'اشتغل معكم',
      'وظيفه',
      'اسجل كفني',
    ],
  ],
  [
    'partner',
    [
      'partner',
      'store',
      'shop',
      'retailer',
      'landlord',
      'property',
      'building',
      'شريك',
      'شراكه',
      'متجر',
      'محل',
      'عقار',
      'مبنى',
      'ملاك',
    ],
  ],
  [
    'hours',
    [
      'hours',
      'open',
      'opening',
      'working time',
      'friday',
      'when are you',
      'ساعات',
      'دوام',
      'متى تفتحون',
      'الجمعه',
      'اوقات العمل',
    ],
  ],
  [
    'contact',
    [
      'contact',
      'whatsapp',
      'phone',
      'call',
      'email',
      'human',
      'agent',
      'talk to',
      'تواصل',
      'واتساب',
      'رقم',
      'اتصل',
      'ايميل',
      'بريد',
      'موظف',
      'شخص',
    ],
  ],
  [
    'technicians',
    [
      'technician',
      'technicians',
      'verified',
      'trust',
      'safe',
      'background',
      'female',
      'فني',
      'فنيين',
      'الفنيين',
      'موثق',
      'موثوق',
      'امان',
      'فنيه',
    ],
  ],
  [
    'regions',
    ['area', 'areas', 'region', 'cover', 'where', 'location', 'منطقه', 'مناطق', 'تغطون', 'وين', 'اين', 'محافظه', 'ولايه'],
  ],
  ['book', ['book', 'booking', 'appointment', 'schedule', 'reserve', 'احجز', 'حجز', 'موعد', 'اطلب']],
  ['prices', ['price', 'prices', 'cost', 'how much', 'fee', 'cheap', 'سعر', 'اسعار', 'كم', 'بكم', 'تكلفه', 'رسوم', 'قيمه']],
  [
    'howAreYou',
    [
      'how are you',
      'how r u',
      'how is it going',
      'كيف الحال',
      'كيف حالك',
      'كيفك',
      'شلونك',
      'شخبارك',
      'علومك',
      'اخبارك',
      'عساك بخير',
    ],
  ],
  ['who', ['who are you', 'your name', 'are you a bot', 'are you human', 'من انت', 'منو انت', 'مين انت', 'اسمك', 'انت روبوت']],
  [
    'abilities',
    [
      'what can you do',
      'help me',
      'what do you do',
      'ماذا تستطيع',
      'ماذا تفعل',
      'وش تقدر',
      'شو تقدر',
      'ايش تسوي',
      'وش تسوي',
      'ساعدني',
      'كيف تساعدني',
    ],
  ],
  ['bye', ['bye', 'goodbye', 'see you', 'مع السلامه', 'باي', 'الى اللقاء', 'في امان الله', 'اشوفك']],
  ['praise', ['nice', 'great', 'awesome', 'cool', 'good job', 'رائع', 'ممتاز', 'حلو', 'جميل', 'كفو', 'احسنت', 'شي حلو']],
  ['thanks', ['thanks', 'thank you', 'thx', 'شكرا', 'مشكور', 'يعطيك العافيه', 'تسلم']],
  ['greeting', ['hi', 'hello', 'hey', 'salam', 'السلام عليكم', 'السلام', 'مرحبا', 'هلا', 'اهلا', 'صباح الخير', 'مساء الخير']],
];

function hasWord(text: string, word: string): boolean {
  const w = normalize(word);
  if (!w) return false;
  // Short words must match whole words ("ac" must not match "contact", «كم» not «معكم»).
  // Arabic words may carry a prefix: «ال», «و», «ب», «بال», «لل»…
  if (w.length <= 3) return new RegExp(`(^| )(ال|وال|بال|فال|لل|و|ب|ل|ف|ك)?${w}( |$)`).test(text);
  return text.includes(w);
}

/** Services mentioned in the text, best match (most keyword hits) first. */
export function matchServices(text: string): Service[] {
  const t = normalize(text);
  return visibleServices()
    .map((s) => ({ s, hits: (SERVICE_WORDS[s.slug] ?? []).filter((w) => hasWord(t, w)).length }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .map((x) => x.s);
}

export function matchRegion(text: string): Region | undefined {
  const t = normalize(text);
  return REGIONS.find(
    (r) =>
      hasWord(t, r.name.en) || hasWord(t, r.name.ar) || r.wilayats.some((w) => hasWord(t, w.name.en) || hasWord(t, w.name.ar)),
  );
}

export function detectIntent(text: string): Intent {
  const t = normalize(text);
  if (!t) return 'unknown';
  // Specific policy questions win over a service mention ("can I cancel my lock booking?").
  for (const [intent, words] of INTENT_WORDS.slice(0, 9)) if (words.some((w) => hasWord(t, w))) return intent;
  if (matchServices(text).length) return 'service';
  // "Do you have technicians in Salalah?" is answered with that region's technicians.
  if (matchRegion(text)) return 'regions';
  for (const [intent, words] of INTENT_WORDS.slice(9)) if (words.some((w) => hasWord(t, w))) return intent;
  return 'unknown';
}

/** Translated sentence templates, passed in from the i18n dictionary (assistant.*). */
export type Strings = Record<
  | 'greeting'
  | 'thanks'
  | 'serviceLine'
  | 'serviceMore'
  | 'partsNote'
  | 'package'
  | 'prices'
  | 'book'
  | 'cancel'
  | 'payment'
  | 'vat'
  | 'warranty'
  | 'regions'
  | 'regionTechs'
  | 'technicians'
  | 'join'
  | 'partner'
  | 'contact'
  | 'hours'
  | 'greetingSalam'
  | 'howAreYou'
  | 'who'
  | 'abilities'
  | 'bye'
  | 'praise'
  | 'unknown',
  string
> & { suggestions: string[] };

const fill = (s: string, vars: Record<string, string | number>) =>
  Object.entries(vars).reduce((acc, [k, v]) => acc.split(`{${k}}`).join(String(v)), s);

export function answer(question: string, lang: Lang, s: Strings): Reply {
  const intent = detectIntent(question);
  const omr = (n: number) => formatOMR(n, lang);
  const list = (items: string[]) => items.join(lang === 'ar' ? '، ' : ', ');
  const services = matchServices(question);
  const base = { intent, actions: [] as Action[], suggestions: s.suggestions.slice(0, 3) };

  switch (intent) {
    case 'greeting':
      return {
        ...base,
        text: /سلام|salam/.test(normalize(question)) ? s.greetingSalam : s.greeting,
        suggestions: s.suggestions,
      };
    case 'howAreYou':
      return { ...base, text: s.howAreYou, suggestions: s.suggestions };
    case 'who':
      return { ...base, text: s.who, suggestions: s.suggestions };
    case 'abilities':
      return { ...base, text: s.abilities, suggestions: s.suggestions };
    case 'bye':
      return { ...base, text: s.bye, actions: [{ kind: 'whatsapp' }] };
    case 'praise':
      return { ...base, text: s.praise };
    case 'thanks':
      return { ...base, text: s.thanks };
    case 'service': {
      const lines = services.slice(0, 3).map(
        (svc) =>
          fill(s.serviceLine, {
            service: svc.title[lang],
            price: omr(svc.price),
            duration: durationLabel(svc, lang),
            warranty: svc.warranty[lang],
          }) + (svc.priceNote ? ` ${s.partsNote}` : ''),
      );
      const first = services[0];
      return {
        ...base,
        text: `${lines.join('\n')}\n${s.serviceMore}`,
        actions: [
          { kind: 'book', slug: first.slug },
          { kind: 'service', slug: first.slug },
        ],
      };
    }
    case 'package':
      return {
        ...base,
        text: fill(s.package, {
          name: STARTER_PACKAGE.title[lang],
          price: omr(STARTER_PACKAGE.price),
          separate: omr(STARTER_PACKAGE.separatePrice),
        }),
        actions: [{ kind: 'book', slug: STARTER_PACKAGE.slug }],
      };
    case 'prices': {
      const cheapest = [...visibleServices()].sort((a, b) => a.price - b.price);
      const lines = cheapest.map((svc) => `• ${svc.title[lang]}: ${omr(svc.price)}`).join('\n');
      return { ...base, text: `${s.prices}\n${lines}`, actions: [{ kind: 'page', to: '/services', label: 'services' }] };
    }
    case 'book':
      return {
        ...base,
        text: s.book,
        actions: services[0]
          ? [{ kind: 'book', slug: services[0].slug }]
          : [{ kind: 'page', to: '/services', label: 'services' }],
      };
    case 'cancel':
      return {
        ...base,
        text: fill(s.cancel, { hours: RULES.freeCancellationHours }),
        actions: [
          { kind: 'page', to: '/bookings', label: 'bookings' },
          { kind: 'page', to: '/cancellation-refund', label: 'cancellation' },
        ],
      };
    case 'payment':
      return { ...base, text: s.payment };
    case 'vat':
      return { ...base, text: s.vat };
    case 'warranty':
      return { ...base, text: s.warranty };
    case 'regions': {
      const region = matchRegion(question);
      if (region) {
        const techs = activeTechnicians()
          .filter((x) => x.region === region.id)
          .map((x) => x.name[lang]);
        return {
          ...base,
          text: fill(s.regionTechs, { region: region.name[lang], count: techs.length, names: list(techs) }),
          actions: [{ kind: 'page', to: `/technicians?region=${region.id}`, label: 'technicians' }],
        };
      }
      return {
        ...base,
        text: fill(s.regions, { regions: list(REGIONS.map((r) => r.name[lang])) }),
        actions: [{ kind: 'page', to: '/technicians', label: 'technicians' }],
      };
    }
    case 'technicians':
      return { ...base, text: s.technicians, actions: [{ kind: 'page', to: '/technicians', label: 'technicians' }] };
    case 'join':
      return {
        ...base,
        text: fill(s.join, { min: RULES.commissionMin, max: RULES.commissionMax, pro: omr(RULES.proPlanPrice) }),
        actions: [{ kind: 'page', to: '/join', label: 'join' }],
      };
    case 'partner':
      return { ...base, text: s.partner, actions: [{ kind: 'page', to: '/partners', label: 'partners' }] };
    case 'contact':
      return { ...base, text: s.contact, actions: [{ kind: 'whatsapp' }, { kind: 'page', to: '/contact', label: 'contact' }] };
    case 'hours':
      return { ...base, text: fill(s.hours, { open: WORKING_HOURS.open, close: WORKING_HOURS.close }) };
    default:
      return {
        ...base,
        text: s.unknown,
        actions: [{ kind: 'whatsapp' }, { kind: 'page', to: '/faq', label: 'faq' }],
        suggestions: s.suggestions,
      };
  }
}

/** Short, factual summary of the catalogue for the online AI's system prompt (keeps it grounded). */
export function siteFacts(lang: Lang): string {
  const svc = SERVICES.map(
    (x) =>
      `- ${x.slug}: ${x.title[lang]} – ${x.price} OMR, ${durationLabel(x, lang)}, warranty ${x.warranty[lang]}${x.priceNote ? ` (${x.priceNote[lang]})` : ''}`,
  ).join('\n');
  const regions = REGIONS.map(
    (r) =>
      `- ${r.name[lang]}: ${TECHNICIANS.filter((t) => t.region === r.id)
        .map((t) => t.name[lang])
        .join(', ')}`,
  ).join('\n');
  return [
    `Services (fixed prices, same for every technician; device supplied by the customer):\n${svc}`,
    `Package ${STARTER_PACKAGE.slug}: ${STARTER_PACKAGE.title[lang]} – ${STARTER_PACKAGE.price} OMR instead of ${STARTER_PACKAGE.separatePrice} OMR.`,
    `Regions and technicians:\n${regions}`,
    `Rules: no VAT added (below the registration threshold); free cancellation up to ${RULES.freeCancellationHours} hours before; 7-day warranty on the work; payment by OmanNet, credit card, Thawani or cash on completion (online payments are a demo); technicians keep 80–85% (commission ${RULES.commissionMin}–${RULES.commissionMax}%), Pro plan ${RULES.proPlanPrice} OMR/month; hours ${WORKING_HOURS.days} ${WORKING_HOURS.open}–${WORKING_HOURS.close}, Friday limited.`,
  ]
    .join('\n\n')
    .replace(/[\u2066-\u2069]/g, ''); // drop the RTL isolates used for on-screen ranges
}

/**
 * Things the assistant can DO on the site, like VEX does: open a page, start a booking, or add a device to the
 * Smart Home Explorer plan. Plain commands in Arabic and English, understood without the AI. Only what the visitor
 * could do with a click; nothing is sent anywhere.
 */
export type PageCmd = 'explore' | 'technicians' | 'services' | 'bookings' | 'canvas' | 'howItWorks' | 'faq' | 'contact';
export type Command =
  | { kind: 'go'; page: PageCmd; to: string }
  | { kind: 'book'; slug: string }
  | { kind: 'plan'; slug: string }
  | { kind: 'tour' };

const OPEN_WORDS = [
  'open',
  'go to',
  'show me',
  'take me',
  'افتح',
  'افتحي',
  'اذهب',
  'روح',
  'وديني',
  'ودني',
  'خذني',
  'اعرض',
  'ورني',
  'وريني',
];
const BOOK_WORDS = ['book', 'احجز', 'احجزلي', 'ابي احجز', 'ابغى احجز', 'اريد حجز', 'ابي حجز'];
const PLAN_WORDS = ['add', 'my plan', 'اضف', 'ضيف', 'خطتي', 'للخطه', 'الخطه'];
const PAGE_WORDS: [PageCmd, string, string[]][] = [
  ['explore', '/explore', ['explorer', 'smart home explorer', 'المستكشف', 'مستكشف']],
  ['canvas', '/canvas', ['canvas', 'business model', 'كانفا', 'نموذج العمل']],
  ['bookings', '/bookings', ['my bookings', 'bookings', 'حجوزاتي']],
  ['technicians', '/technicians', ['technicians', 'الفنيين', 'فنيين']],
  ['howItWorks', '/how-it-works', ['how it works', 'كيف نعمل']],
  ['faq', '/faq', ['faq', 'الاسئله الشائعه']],
  ['contact', '/contact', ['contact page', 'صفحه التواصل', 'تواصل معنا']],
  ['services', '/services', ['services', 'الخدمات']],
];

export function parseCommand(text: string): Command | null {
  const t = normalize(text);
  if (!t) return null;
  const svc = matchServices(text);
  if (
    ['judges tour', 'judge tour', 'site tour', 'جوله الحكام', 'جوله الموقع', 'جوله الحكم'].some((w) => t.includes(normalize(w)))
  )
    return { kind: 'tour' };
  const has = (ws: string[]) => ws.some((w) => hasWord(t, w));
  if (svc.length === 1 && has(PLAN_WORDS) && !has(BOOK_WORDS)) return { kind: 'plan', slug: svc[0].slug };
  if (svc.length === 1 && has(BOOK_WORDS)) return { kind: 'book', slug: svc[0].slug };
  if (has(OPEN_WORDS)) {
    const p = PAGE_WORDS.find(([, , ws]) => has(ws));
    if (p) return { kind: 'go', page: p[0], to: p[1] };
  }
  return null;
}
