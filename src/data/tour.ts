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
  /** Where Mansoor goes when a line's part is not on the page (e.g. an account with no bookings yet). */
  fallback?: string;
}

// One page at a time, top to bottom: the first line names the page, then each line points at one part of it.
// Between pages a short card says where we go next (JudgeTour), then Mansoor appears there.
type Part = [target: string, en: string, ar: string];
const step = (id: string, route: string, title: L10n, parts: Part[], fallback?: string): TourStep => ({
  id,
  fallback,
  route,
  title,
  targets: parts.map((p) => p[0]),
  lines: parts.map(([, en, ar]) => ({ en, ar })),
});

export const TOUR: TourStep[] = [
  step('intro', '/', { en: 'What is Mansoorah?', ar: 'ما هي منصورة؟' }, [
    [
      '#hero-title',
      'Welcome to Mansoorah, an Omani platform that books verified Omani technicians to install smart-home devices and fix home tech, at one fixed price.',
      'أهلًا بكم في منصورة، منصة عُمانية لحجز فنيين عُمانيين موثَّقين لتركيب أجهزة المنزل الذكي وصيانة الأجهزة، بسعر ثابت واحد.',
    ],
    [
      '[data-hero-sub]',
      'The problem: people buy smart locks and cameras, but stores do not install them, and finding a trusted technician at a clear price is hard.',
      'المشكلة: الناس يشترون الأقفال والكاميرات الذكية، لكن المتاجر لا تركّبها، وإيجاد فني موثوق بسعر واضح أمر صعب.',
    ],
    [
      '[data-hero-search]',
      'So the customer starts right here: type lock, Wi-Fi or AC, in Arabic or English, and go straight to the service.',
      'لذلك يبدأ العميل من هنا: يكتب قفل أو واي فاي أو مكيّف، بالعربي أو الإنجليزي، ويصل للخدمة مباشرة.',
    ],
  ]),
  step('services', '/services', { en: 'Fixed-price services', ar: 'خدمات بأسعار ثابتة' }, [
    [
      'main h1',
      'This is the services page: eight services and one starter package.',
      'هذه صفحة الخدمات: ثماني خدمات وباقة تأسيس واحدة.',
    ],
    [
      '[data-tour-cats]',
      'Customers switch between smart home installation and tech maintenance, or search by name.',
      'يختار العميل بين تركيب المنزل الذكي وصيانة الأجهزة، أو يبحث بالاسم.',
    ],
    [
      '[data-service]',
      'Each card shows the fixed price, the time it takes and the warranty. The price is the same in every governorate, so there is no haggling at the door.',
      'كل بطاقة تعرض السعر الثابت والمدة والضمان. والسعر نفسه في كل محافظة، فلا مساومة عند الباب.',
    ],
    [
      '[data-package]',
      'And the starter package: a smart lock, a hub and smart bulbs in one visit for 55 rials instead of 65.',
      'وباقة التأسيس: قفل ذكي ووحدة تحكم ولمبات ذكية في زيارة واحدة بـ 55 ريالًا بدلًا من 65.',
    ],
    [
      '[data-quiz-banner]',
      'Not sure what you need? A one-minute quiz of five questions suggests the right services for your home.',
      'ولمن لا يعرف ماذا يحتاج، اختبار من خمسة أسئلة في دقيقة يقترح الخدمات المناسبة لبيته.',
    ],
  ]),
  step('explore', '/explore', { en: 'Smart Home Explorer', ar: 'مستكشف المنزل الذكي' }, [
    [
      '[data-villa]',
      'This is the Smart Home Explorer: an Omani villa where the customer taps a room and sees the devices that fit it. The sky follows the real time in Oman.',
      'هذا مستكشف المنزل الذكي: فيلا عُمانية يضغط العميل على أي غرفة فيها ويرى الأجهزة المناسبة لها، والسماء تتبع الوقت الحقيقي في عُمان.',
    ],
    [
      '[data-basket]',
      'Every device added goes into the plan with its fixed price, and the total updates at once.',
      'كل جهاز يضيفه يدخل في الخطة بسعره الثابت، والمجموع يتحدّث مباشرة.',
    ],
    [
      '[data-score-card]',
      'The smart home score shows how complete the home is and suggests the next best device.',
      'ونقاط البيت الذكي توضّح مدى اكتمال البيت، وتقترح أفضل جهاز تالٍ.',
    ],
    [
      '[data-scenarios]',
      'The day scenarios, like travelling in Eid or the summer heat, show what each device is for. Then the plan goes to booking or WhatsApp.',
      'والمواقف اليومية، مثل السفر في العيد أو حرّ الصيف، توضّح فائدة كل جهاز، ثم تذهب الخطة إلى الحجز أو الواتساب.',
    ],
  ]),
  step('designer', '/designer', { en: '3D smart-home designer', ar: 'مصمم البيت الذكي ثلاثي الأبعاد' }, [
    [
      '[data-designer-stage]',
      'Here the customer turns a 3D villa with a finger, taps a room and adds the devices they want.',
      'هنا يلفّ العميل فيلا ثلاثية الأبعاد بإصبعه، ويضغط على غرفة ويضيف الأجهزة التي يريدها.',
    ],
    [
      '[data-designer-plan]',
      'The plan adds up at the fixed prices, and when it covers the starter package Mansoorah shows the saving.',
      'وتُحسب الخطة بالأسعار الثابتة، وإذا شملت باقة التأسيس تعرض منصورة مقدار التوفير.',
    ],
  ]),
  step('ar', '/ar', { en: 'See it on your wall', ar: 'شاهده على جدارك' }, [
    [
      '[data-ar-stage]',
      'With the camera or a photo, the customer places a doorbell, lock or camera on their own wall before booking.',
      'بالكاميرا أو بصورة، يضع العميل جرس الباب أو القفل أو الكاميرا على جداره قبل أن يحجز.',
    ],
  ]),
  step('technicians', '/technicians', { en: 'Verified technicians', ar: 'فنيون موثَّقون' }, [
    [
      'main h1',
      'This is the technicians page. Every technician passes ID, skills and background checks before going live.',
      'هذه صفحة الفنيين. كل فني يجتاز التحقق من الهوية والمهارات والسجل قبل تفعيل حسابه.',
    ],
    [
      '[data-tour-filters]',
      'Customers filter by service, region and rating, and sort by the earliest free slot.',
      'يفلتر العميل حسب الخدمة والمنطقة والتقييم، ويرتّب حسب أقرب موعد متاح.',
    ],
    [
      '[data-tech]',
      'Each card shows the rating, the areas served and the next free slot. These technicians are our own team.',
      'كل بطاقة تعرض التقييم والمناطق وأقرب موعد. وهؤلاء الفنيون هم فريقنا.',
    ],
    [
      '[data-shop]',
      'Partner shops appear too. They are clearly marked as examples, not real businesses.',
      'وتظهر المحلات الشريكة أيضًا، وهي معلَّمة بوضوح أنها أمثلة وليست محلات حقيقية.',
    ],
  ]),
  step('profile', '/technicians/maryam-alkindi', { en: 'A technician profile', ar: 'ملف الفني' }, [
    [
      '[data-tour-id]',
      'Open any technician to see the profile: photo, rating, areas, verification and a book button.',
      'عند فتح أي فني يظهر ملفه: الصورة والتقييم والمناطق والتحقق وزر الحجز.',
    ],
    [
      '[data-cv]',
      'A short CV with experience and certificates, so the customer knows who is coming to the house.',
      'وسيرة مختصرة بالخبرة والشهادات، فيعرف العميل من سيأتي إلى بيته.',
    ],
    [
      '[data-live-reviews]',
      'Reviews come from real completed bookings only: after the visit, the customer rates the technician and it appears here as a verified booking. Sample reviews below are clearly marked.',
      'والتقييمات تأتي من حجوزات مكتملة فعلًا: بعد الزيارة يقيّم العميل الفني فيظهر تقييمه هنا كحجز موثَّق، والتقييمات التجريبية تحتها معلَّمة بوضوح.',
    ],
  ]),
  step('book', '/book/smart-door-lock', { en: 'Booking in about two minutes', ar: 'الحجز في دقيقتين تقريبًا' }, [
    [
      'main h1',
      'Now booking, for a smart door lock for example. It takes about two minutes.',
      'الآن الحجز، لقفل باب ذكي مثلًا. يستغرق دقيقتين تقريبًا.',
    ],
    [
      '[data-tech-option]',
      'Choose a technician, then a date and a time from the free slots.',
      'تختار الفني، ثم التاريخ والوقت من المواعيد المتاحة.',
    ],
    [
      '[data-tour-summary]',
      'The summary keeps the fixed total in view. Add the address, pay by card, Thawani or cash, and confirm.',
      'والملخص يُبقي المجموع الثابت أمامك. تضيف العنوان، وتدفع بالبطاقة أو ثواني أو نقدًا، ثم تؤكد.',
    ],
  ]),
  step(
    'bookings',
    '/bookings',
    { en: 'Track every visit', ar: 'متابعة كل زيارة' },
    [
      ['main h1', 'After booking, everything is in My Bookings.', 'بعد الحجز، كل شيء في صفحة حجوزاتي.'],
      [
        '[data-stage]',
        'Like a delivery app, each visit shows its stage: requested, confirmed, on the way and done.',
        'مثل تطبيقات التوصيل، تظهر مرحلة كل زيارة: تم الطلب، تم التأكيد، في الطريق، تم الإنجاز.',
      ],
      [
        '[data-booking]',
        'From here the customer reschedules or cancels free up to 3 hours before, and rates the technician afterwards.',
        'ومن هنا يغيّر العميل الموعد أو يلغي مجانًا حتى 3 ساعات قبل الزيارة، ثم يقيّم الفني بعدها.',
      ],
      [
        '[data-invoice-link]',
        'Each booking also has a PDF invoice and an add-to-calendar button with a reminder the day before.',
        'ولكل حجز فاتورة PDF، وزر يضيف الموعد للتقويم مع تذكير قبلها بيوم.',
      ],
      [
        '[data-alerts]',
        'And the customer can turn on alerts, so the phone tells them when the technician confirms, sets off and finishes.',
        'ويستطيع العميل تفعيل التنبيهات، فيخبره هاتفه عندما يؤكد الفني ويتحرك وينهي العمل.',
      ],
    ],
    '[data-alerts], main [role=tablist], main h1',
  ),
  step('track', '/track/sample', { en: 'Live tracking', ar: 'التتبّع المباشر' }, [
    [
      '[data-track-map]',
      'When the technician sets off, the customer follows them on a real map of Muscat, just like a delivery app. On the prototype the route is simulated.',
      'عندما ينطلق الفني، يتابعه العميل على خريطة حقيقية لمسقط مثل تطبيقات التوصيل تمامًا. وفي النموذج الأولي المسار محاكى.',
    ],
    [
      '[data-track-panel]',
      'The arrival time counts down, and the customer can message support at any moment.',
      'ووقت الوصول يتناقص أمامه، ويستطيع مراسلة الدعم في أي لحظة.',
    ],
  ]),
  step('diagnose', '/diagnose', { en: 'Photo diagnosis', ar: 'التشخيص بالصورة' }, [
    [
      '[data-diagnose-photo]',
      'Something broken? The customer shows me a photo, and I take a first look and suggest safe steps and the right service.',
      'جهاز معطّل؟ يريني العميل صورة، فألقي نظرة أولى وأقترح خطوات آمنة والخدمة المناسبة.',
    ],
  ]),
  step('tech', '/tech', { en: 'The technician side', ar: 'جهة الفني' }, [
    [
      '[data-tech-stats]',
      'This is the technician dashboard: today’s jobs, open jobs, earnings and rating. The jobs here are samples.',
      'وهذه لوحة الفني: طلبات اليوم والطلبات المفتوحة والأرباح والتقييم. والطلبات هنا تجريبية.',
    ],
    [
      '[data-tech-job]',
      'The technician accepts a job, starts the trip and marks it completed, and the customer sees every step at once.',
      'الفني يقبل الطلب ويبدأ الرحلة ثم يعلن الإنجاز، والعميل يرى كل خطوة فورًا.',
    ],
  ]),
  step('live', '/live', { en: 'Live dashboard', ar: 'لوحة الأرقام المباشرة' }, [
    [
      '[data-live-mode]',
      'This dashboard reads its totals straight from the database. When it is not connected, it says clearly that the numbers are demo numbers.',
      'هذه اللوحة تقرأ أرقامها من قاعدة البيانات مباشرة، وعندما لا تكون متصلة تقول بوضوح إنها أرقام تجريبية.',
    ],
    [
      '[data-live-map]',
      'The map shows where bookings come from across the four regions Mansoorah serves today.',
      'والخريطة تبيّن من أين تأتي الحجوزات في المناطق الأربع التي تخدمها منصورة اليوم.',
    ],
  ]),
  step('canvas', '/canvas', { en: 'Business model', ar: 'نموذج العمل' }, [
    ['main h1', 'Finally, the business model on one page.', 'وأخيرًا، نموذج العمل التجاري في صفحة واحدة.'],
    [
      '[data-canvas-box="revenue"]',
      'We earn a 15 to 20 percent commission on each completed booking, plus an optional Pro plan for technicians and referrals from stores.',
      'نربح عمولة من 15 إلى 20 بالمئة من كل حجز مكتمل، مع باقة مميزة اختيارية للفنيين وإحالات من المتاجر.',
    ],
    [
      '[data-canvas-box="costs"]',
      'Starting capital is 1,500 rials from the six founders, with no loan. All yearly figures here are estimates.',
      'رأس المال الابتدائي 1,500 ريال من المؤسسين الستة دون قرض. وكل الأرقام السنوية هنا تقديرات.',
    ],
  ]),
  step('end', '/', { en: 'Ask Mansoor', ar: 'اسأل منصور' }, [
    [
      'header [data-install]',
      'Mansoorah also installs as an app on iPhone, iPad, Android and computers, straight from the site.',
      'ومنصورة تُثبَّت أيضًا كتطبيق على الآيفون والآيباد وأندرويد والحاسوب، مباشرة من الموقع.',
    ],
    [
      '',
      'And I am Mansoor, the site assistant. Ask me about prices, or say: book me security cameras, and I open the booking for you.',
      'وأنا منصور مساعد الموقع. اسألني عن الأسعار، أو قل: احجز لي كاميرات مراقبة، وأفتح لك الحجز مباشرة.',
    ],
    [
      '',
      'Thank you for joining the Mansoorah tour. Smart living, trusted local hands.',
      'شكرًا لمرافقتكم جولة منصورة. حياة ذكية، بأيادٍ محلية موثوقة.',
    ],
  ]),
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

/** Presentation mode: full screen (where allowed) and the judges' tour from the start. */
export const startPresentation = () => {
  try {
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
  } catch {
    /* full screen is optional */
  }
  setTourStep(0);
};
