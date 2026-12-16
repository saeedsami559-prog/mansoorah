import type { L10n } from '../i18n/types';

/** Business Model Canvas of Mansoorah (UNEP2109, Group 20). Every figure is a hypothetical planning estimate. */
export interface CanvasBox {
  id: string;
  /** Grid area name used by the classic canvas layout. */
  area: 'kp' | 'ka' | 'kr' | 'vp' | 'cr' | 'ch' | 'cs' | 'cost' | 'rev';
  title: L10n;
  points: L10n[];
  /** Where on the website this box can be seen working. */
  proof: { to: string; label: L10n }[];
}

export const CANVAS: CanvasBox[] = [
  {
    id: 'partners',
    area: 'kp',
    title: { en: 'Key Partners', ar: 'الشركاء الرئيسيون' },
    points: [
      { en: 'Certified freelance Omani technicians', ar: 'فنيون عُمانيون مستقلون ومعتمدون' },
      { en: 'Smart-device retailers (QR referrals)', ar: 'متاجر الأجهزة الذكية (إحالات QR)' },
      { en: 'Hardware suppliers', ar: 'موردو الأجهزة' },
      { en: 'Omani payment gateways (Thawani, OmanNet)', ar: 'بوابات الدفع العُمانية (ثواني، OmanNet)' },
    ],
    proof: [
      { to: '/partners', label: { en: 'Partners page', ar: 'صفحة الشركاء' } },
      { to: '/join', label: { en: 'Join as a technician', ar: 'انضم كفنّي' } },
    ],
  },
  {
    id: 'activities',
    area: 'ka',
    title: { en: 'Key Activities', ar: 'الأنشطة الرئيسية' },
    points: [
      { en: 'Vetting and onboarding technicians', ar: 'التحقق من الفنيين وتأهيلهم' },
      { en: 'Running the matching and booking platform', ar: 'تشغيل منصة المطابقة والحجز' },
      { en: 'Scheduling home visits', ar: 'جدولة الزيارات المنزلية' },
      { en: 'Quality checklists and follow-up', ar: 'قوائم الجودة والمتابعة' },
    ],
    proof: [
      { to: '/how-it-works', label: { en: 'Verification process', ar: 'مراحل التوثيق' } },
      { to: '/admin', label: { en: 'Admin dashboard', ar: 'لوحة الإدارة' } },
    ],
  },
  {
    id: 'resources',
    area: 'kr',
    title: { en: 'Key Resources', ar: 'الموارد الرئيسية' },
    points: [
      { en: 'Bilingual web platform and database', ar: 'منصة إلكترونية ثنائية اللغة وقاعدة بيانات' },
      { en: 'Verified technician network', ar: 'شبكة فنيين موثَّقين' },
      { en: 'Lean founding team of six', ar: 'فريق تأسيس من ستة أعضاء' },
      { en: 'Rating system and WhatsApp support', ar: 'نظام التقييم والدعم عبر واتساب' },
    ],
    proof: [
      { to: '/technicians', label: { en: 'Technician directory', ar: 'دليل الفنيين' } },
      { to: '/about', label: { en: 'The team', ar: 'الفريق' } },
    ],
  },
  {
    id: 'value',
    area: 'vp',
    title: { en: 'Value Propositions', ar: 'القيمة المقدّمة' },
    points: [
      { en: 'Verified, background-checked Omani technicians', ar: 'فنيون عُمانيون موثَّقون ومفحوصو السجل' },
      { en: 'One fixed OMR price per service – no hidden fees', ar: 'سعر ثابت واحد بالريال لكل خدمة – بلا رسوم خفية' },
      { en: 'Transparent ratings from completed bookings', ar: 'تقييمات شفافة من حجوزات مكتملة' },
      { en: 'Book in minutes on the web – no app needed', ar: 'احجز خلال دقائق من المتصفح – دون تطبيق' },
      { en: 'Installation stores don’t offer, plus a 7-day warranty', ar: 'تركيب لا تقدّمه المتاجر، مع ضمان 7 أيام' },
    ],
    proof: [
      { to: '/services', label: { en: 'Fixed-price services', ar: 'خدمات بأسعار ثابتة' } },
      { to: '/explore', label: { en: 'Smart Home Explorer', ar: 'مستكشف المنزل الذكي' } },
      { to: '/book/smart-door-lock', label: { en: 'Try a booking', ar: 'جرّب الحجز' } },
    ],
  },
  {
    id: 'relationships',
    area: 'cr',
    title: { en: 'Customer Relationships', ar: 'العلاقة مع العملاء' },
    points: [
      { en: 'Self-service booking', ar: 'حجز ذاتي' },
      { en: 'Trust through profiles and ratings', ar: 'ثقة عبر الملفات والتقييمات' },
      { en: 'Human support on WhatsApp and phone', ar: 'دعم بشري عبر واتساب والهاتف' },
      { en: 'Follow-up and rating after every visit', ar: 'متابعة وتقييم بعد كل زيارة' },
    ],
    proof: [
      { to: '/bookings', label: { en: 'My Bookings tracker', ar: 'متابعة حجوزاتي' } },
      { to: '/contact', label: { en: 'Contact', ar: 'التواصل' } },
    ],
  },
  {
    id: 'channels',
    area: 'ch',
    title: { en: 'Channels', ar: 'القنوات' },
    points: [
      { en: 'Web booking platform (installable app)', ar: 'منصة الحجز الإلكترونية (قابلة للتثبيت كتطبيق)' },
      { en: 'Home visits', ar: 'الزيارات المنزلية' },
      { en: 'Instagram, X, TikTok, Snapchat', ar: 'إنستغرام وX وتيك توك وسناب شات' },
      { en: 'Retail-store referrals and WhatsApp Business', ar: 'إحالات المتاجر وواتساب للأعمال' },
    ],
    proof: [
      { to: '/', label: { en: 'Website', ar: 'الموقع' } },
      { to: '/partners', label: { en: 'Store QR card', ar: 'بطاقة QR للمتاجر' } },
    ],
  },
  {
    id: 'segments',
    area: 'cs',
    title: { en: 'Customer Segments', ar: 'شرائح العملاء' },
    points: [
      {
        en: 'Modern Omani homeowners and families in new areas',
        ar: 'أصحاب المنازل العُمانية الحديثة والعائلات في المناطق الجديدة',
      },
      { en: 'Apartment renters and busy professionals', ar: 'مستأجرو الشقق والموظفون المشغولون' },
      { en: 'Launch: Muscat, Al Batinah, Dhofar', ar: 'الإطلاق: مسقط والباطنة وظفار' },
      { en: 'Also: technicians, landlords, retailers', ar: 'وأيضًا: الفنيون والملّاك والمتاجر' },
    ],
    proof: [{ to: '/technicians', label: { en: 'Coverage by region', ar: 'التغطية حسب المنطقة' } }],
  },
  {
    id: 'costs',
    area: 'cost',
    title: { en: 'Cost Structure', ar: 'هيكل التكاليف' },
    points: [
      {
        en: 'About 35% fixed: hosting, platform maintenance, technician checks',
        ar: 'نحو 35% ثابتة: الاستضافة وصيانة المنصة وفحص الفنيين',
      },
      {
        en: 'About 65% variable: digital marketing, support, transaction fees',
        ar: 'نحو 65% متغيرة: التسويق الرقمي والدعم ورسوم المعاملات',
      },
      { en: 'Year 1 expenses ≈ 4,300 OMR (estimate)', ar: 'مصروفات السنة الأولى ≈ 4,300 ر.ع. (تقدير)' },
      { en: 'Starting capital 1,500 OMR (6 × 250, no loan)', ar: 'رأس المال الابتدائي 1,500 ر.ع. (6 × 250، دون قرض)' },
    ],
    proof: [],
  },
  {
    id: 'revenue',
    area: 'rev',
    title: { en: 'Revenue Streams', ar: 'مصادر الإيرادات' },
    points: [
      { en: '15–20% commission per completed booking', ar: 'عمولة 15–20% من كل حجز مكتمل' },
      {
        en: 'Pro technician plan 5 OMR/month and featured listings',
        ar: 'الباقة الاحترافية للفنيين 5 ر.ع. شهريًا والظهور المميز',
      },
      { en: 'B2B referral commissions from retailers', ar: 'عمولات إحالة من المتاجر' },
      {
        en: 'Year 1 ≈ 1,570 bookings → ≈ 7,000 OMR revenue (estimate)',
        ar: 'السنة الأولى ≈ 1,570 حجزًا ← ≈ 7,000 ر.ع. إيرادات (تقدير)',
      },
    ],
    proof: [{ to: '/join', label: { en: 'Free vs Pro plan', ar: 'المجانية مقابل الاحترافية' } }],
  },
];
