import type { L10n } from '../i18n/types';

/**
 * The judges' tour (idea from the team's VEX project): one button, about three minutes. Mansoor walks through the
 * site page by page and explains each one, reading it aloud when the voice is on. Figures are the site's own
 * fixed prices; business figures are marked as estimates.
 */
export interface TourStep {
  id: string;
  route: string;
  title: L10n;
  lines: L10n[];
  /** CSS selector Mansoor flies to for each line (first visible match; '' = he speaks from his corner). */
  targets: string[];
}

export const TOUR: TourStep[] = [
  {
    id: 'intro',
    targets: ['#hero-title', '[data-tour-start]'],
    route: '/',
    title: { en: 'What is Mansoorah?', ar: 'ما هي منصورة؟' },
    lines: [
      {
        en: 'Mansoorah is an Omani platform that books verified Omani technicians to install smart-home devices and fix home tech, at one fixed price.',
        ar: 'منصورة منصة عُمانية لحجز فنيين عُمانيين موثَّقين لتركيب أجهزة المنزل الذكي وصيانة الأجهزة، بسعر ثابت واحد.',
      },
      {
        en: 'The problem: people buy smart locks and cameras, but stores do not install them, and finding a trusted technician at a clear price is hard.',
        ar: 'المشكلة: الناس يشترون الأقفال والكاميرات الذكية، لكن المتاجر لا تركّبها، وإيجاد فني موثوق بسعر واضح أمر صعب.',
      },
    ],
  },
  {
    id: 'services',
    targets: ['[data-service]'],
    route: '/services',
    title: { en: 'Fixed-price services', ar: 'خدمات بأسعار ثابتة' },
    lines: [
      {
        en: 'Eight services and one starter package. Every price is fixed and the same in every governorate, so there is no haggling at the door.',
        ar: 'ثماني خدمات وباقة تأسيس واحدة. كل سعر ثابت ونفسه في كل محافظة، فلا مساومة عند الباب.',
      },
    ],
  },
  {
    id: 'explore',
    targets: ['[data-villa]', '[data-scenarios]'],
    route: '/explore',
    title: { en: 'Smart Home Explorer', ar: 'مستكشف المنزل الذكي' },
    lines: [
      {
        en: 'Customers plan their smart home on an Omani villa. The sky follows the real time in Oman, and every device shows its price.',
        ar: 'يخطط العميل لبيته الذكي على فيلا عُمانية. السماء تتبع الوقت الحقيقي في عُمان، وكل جهاز يظهر بسعره.',
      },
      {
        en: 'The smart home score and the day scenarios show what each device does, like travelling in Eid or the summer heat, then the plan goes to booking or WhatsApp.',
        ar: 'نقاط البيت الذكي والمواقف اليومية توضّح فائدة كل جهاز، مثل السفر في العيد أو حرّ الصيف، ثم تذهب الخطة إلى الحجز أو الواتساب.',
      },
    ],
  },
  {
    id: 'technicians',
    targets: ['[data-tech]', '[data-shop]'],
    route: '/technicians',
    title: { en: 'Verified technicians', ar: 'فنيون موثَّقون' },
    lines: [
      {
        en: 'Every technician passes ID, skills and background checks. Customers filter by service, region and rating, and see the next free slot.',
        ar: 'كل فني يجتاز التحقق من الهوية والمهارات والسجل. يفلتر العميل حسب الخدمة والمنطقة والتقييم، ويرى أقرب موعد متاح.',
      },
      {
        en: 'Here you see our team as technicians, plus example partner shops. They are clearly marked as examples, not real businesses.',
        ar: 'هنا يظهر فريقنا كفنيين، ومعهم محلات شريكة كأمثلة، وهي معلَّمة بوضوح أنها أمثلة وليست محلات حقيقية.',
      },
    ],
  },
  {
    id: 'profile',
    targets: ['[data-cv]'],
    route: '/technicians/maryam-alkindi',
    title: { en: 'A technician profile', ar: 'ملف الفني' },
    lines: [
      {
        en: 'Each profile shows experience, a short CV, certificates, areas served and reviews, so the customer knows who is coming to the house.',
        ar: 'كل ملف يعرض الخبرة وسيرة مختصرة والشهادات والمناطق والتقييمات، فيعرف العميل من سيأتي إلى بيته.',
      },
    ],
  },
  {
    id: 'book',
    targets: ['[data-tech-option]'],
    route: '/book/smart-door-lock',
    title: { en: 'Booking in about two minutes', ar: 'الحجز في دقيقتين تقريبًا' },
    lines: [
      {
        en: 'Choose a technician, a date and a time, add the address and confirm. No app to download, it works in any browser and installs like an app.',
        ar: 'تختار الفني والتاريخ والوقت، وتضيف العنوان وتؤكد. لا حاجة لتنزيل تطبيق، يعمل من أي متصفح ويُثبَّت كتطبيق.',
      },
    ],
  },
  {
    id: 'bookings',
    targets: ['main h1'],
    route: '/bookings',
    title: { en: 'Track every visit', ar: 'متابعة كل زيارة' },
    lines: [
      {
        en: 'Like a delivery app, the customer follows each booking: requested, confirmed, on the way and done, then rates the technician.',
        ar: 'مثل تطبيقات التوصيل، يتابع العميل كل حجز: تم الطلب، تم التأكيد، في الطريق، تم الإنجاز، ثم يقيّم الفني.',
      },
    ],
  },
  {
    id: 'canvas',
    targets: ['[data-canvas-box]', 'main h1'],
    route: '/canvas',
    title: { en: 'Business model', ar: 'نموذج العمل' },
    lines: [
      {
        en: 'We earn a 15 to 20 percent commission on each completed booking, plus an optional Pro plan for technicians and referrals from stores.',
        ar: 'نربح عمولة من 15 إلى 20 بالمئة من كل حجز مكتمل، مع باقة مميزة اختيارية للفنيين وإحالات من المتاجر.',
      },
      {
        en: 'Starting capital is 1,500 rials from the six founders, with no loan. All yearly figures here are estimates.',
        ar: 'رأس المال الابتدائي 1,500 ريال من المؤسسين الستة دون قرض. وكل الأرقام السنوية هنا تقديرات.',
      },
    ],
  },
  {
    id: 'end',
    targets: ['', ''], // at his own corner: "I am Mansoor", then goodbye and home
    route: '/',
    title: { en: 'Ask Mansoor', ar: 'اسأل منصور' },
    lines: [
      {
        en: 'Finally, I am Mansoor, the site assistant. Ask me about prices, or say: book me security cameras, and I open the booking for you.',
        ar: 'وأخيرًا، أنا منصور مساعد الموقع. اسألني عن الأسعار، أو قل: احجز لي كاميرات مراقبة، وأفتح لك الحجز مباشرة.',
      },
      {
        en: 'Thank you for joining the Mansoorah tour. Smart living, trusted local hands.',
        ar: 'شكرًا لمرافقتكم جولة منصورة. حياة ذكية، بأيادٍ محلية موثوقة.',
      },
    ],
  },
];

const KEY = 'mansoorah.v1.tour';

/** The running step (survives page changes), or null when no tour is running. */
export function tourStep(): number | null {
  try {
    const v = sessionStorage.getItem(KEY);
    return v == null ? null : Math.max(0, Math.min(TOUR.length - 1, Number(v) || 0));
  } catch {
    return null;
  }
}

export function setTourStep(i: number | null) {
  try {
    if (i == null) sessionStorage.removeItem(KEY);
    else sessionStorage.setItem(KEY, String(i));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event('mansoorah-tour'));
}

export const startTour = () => setTourStep(0);
