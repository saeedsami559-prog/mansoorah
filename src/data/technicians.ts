import type { L10n } from '../i18n/types';
import type { RegionId } from './regions';
import { availableSlots } from '../lib/slots';
import { relativeISO } from '../lib/dates';
import { canDo } from './services';
import { pausedTechnicians } from './availability';

/** Technician profile. Avatars are generated illustrations, never photos. */
export interface Technician {
  id: string;
  name: L10n;
  gender: 'm' | 'f';
  region: RegionId;
  wilayats: L10n[];
  skills: string[]; // service slugs
  rating: number;
  reviews: number;
  years: number;
  jobs: number;
  pro: boolean;
  languages: L10n;
  bio: L10n;
  /** Avatar palette index. */
  tone: number;
  /** Fictional partner shop (example profile). Team members have none. */
  shop?: L10n;
  /** Short CV, newest first. `period` uses Western digits. */
  cv?: { period: string; role: L10n }[];
  /** Training and certificates (examples, not real issued certificates). */
  certs?: L10n[];
}

/** True for the example partner-shop profiles (not real businesses). */
export const isPartner = (t: Technician) => Boolean(t.shop);

const AR_EN: L10n = { en: 'Arabic, English', ar: 'العربية، الإنجليزية' };
const AR_ONLY_PLUS: L10n = { en: 'Arabic, basic English', ar: 'العربية، إنجليزية أساسية' };

/**
 * Demo technician profiles of the Mansoorah team members (UTAS UNEP2109), shown with their agreement.
 * Ratings, review counts and job counts are sample figures for the prototype.
 */
export const TECHNICIANS: Technician[] = [
  {
    id: 'said-albalushi',
    name: { en: 'Said Albalushi', ar: 'سعيد البلوشي' },
    gender: 'm',
    region: 'muscat',
    wilayats: [
      { en: 'Seeb', ar: 'السيب' },
      { en: 'Bawshar', ar: 'بوشر' },
    ],
    skills: ['smart-door-lock', 'security-cameras', 'video-doorbell', 'iot-hub'],
    rating: 4.9,
    reviews: 128,
    years: 5,
    jobs: 310,
    pro: true,
    languages: AR_EN,
    bio: {
      en: 'Team leader and technical lead. Sets up smart locks, cameras and smart-home hubs for villas in Seeb and Bawshar, and makes sure every app is working before he leaves.',
      ar: 'قائد الفريق والمسؤول التقني. يركّب الأقفال الذكية والكاميرات ووحدات التحكم المنزلية للفلل في السيب وبوشر، ولا يغادر قبل التأكد من أن كل تطبيق يعمل.',
    },
    tone: 0,
  },
  {
    id: 'omar-albalushi',
    name: { en: 'Omar Albalushi', ar: 'عمر البلوشي' },
    gender: 'm',
    region: 'muscat',
    wilayats: [
      { en: 'Muscat', ar: 'مسقط' },
      { en: 'Muttrah', ar: 'مطرح' },
      { en: 'Al Amerat', ar: 'العامرات' },
    ],
    skills: ['wifi-network', 'tech-repair', 'smart-ac-controller', 'smart-door-lock'],
    rating: 4.8,
    reviews: 96,
    years: 4,
    jobs: 240,
    pro: true,
    languages: AR_EN,
    bio: {
      en: 'Operations and quality lead. Fixes Wi-Fi dead zones and gadget faults, and follows the quality checklist on every visit.',
      ar: 'مسؤول العمليات والجودة. يعالج ضعف الواي فاي وأعطال الأجهزة، ويطبّق قائمة الجودة في كل زيارة.',
    },
    tone: 1,
  },
  {
    id: 'younis-alrusheidi',
    name: { en: 'Younis Alrusheidi', ar: 'يونس الرشيدي' },
    gender: 'm',
    region: 'batinah-south',
    wilayats: [
      { en: 'Rustaq', ar: 'الرستاق' },
      { en: 'Barka', ar: 'بركاء' },
    ],
    skills: ['security-cameras', 'video-doorbell', 'smart-lighting'],
    rating: 4.8,
    reviews: 74,
    years: 3,
    jobs: 180,
    pro: false,
    languages: AR_EN,
    bio: {
      en: 'Covers Rustaq and Barka for cameras, video doorbells and lighting scenes, including farms and homes with long gate distances.',
      ar: 'يغطي الرستاق وبركاء في الكاميرات وأجراس الفيديو ومشاهد الإضاءة، بما في ذلك المزارع والمنازل ذات البوابات البعيدة.',
    },
    tone: 3,
  },
  {
    id: 'musab-alwardi',
    name: { en: 'Musab Alwardi', ar: 'مصعب الوردي' },
    gender: 'm',
    region: 'batinah-north',
    wilayats: [
      { en: 'Sohar', ar: 'صحار' },
      { en: 'Saham', ar: 'صحم' },
    ],
    skills: ['wifi-network', 'smart-ac-controller', 'tech-repair', 'smart-lighting'],
    rating: 4.7,
    reviews: 63,
    years: 3,
    jobs: 150,
    pro: false,
    languages: AR_ONLY_PLUS,
    bio: {
      en: 'Sohar and Saham. Sets up Wi-Fi, AC controllers and lighting, and gives a clear parts quote before any repair.',
      ar: 'صحار وصحم. يُعدّ الواي فاي ووحدات تحكم المكيّف والإضاءة، ويقدّم سعرًا واضحًا للقطع قبل أي إصلاح.',
    },
    tone: 5,
  },
  {
    id: 'ali-almasoudi',
    name: { en: 'Ali Almasoudi', ar: 'علي المسعودي' },
    gender: 'm',
    region: 'dhofar',
    wilayats: [
      { en: 'Salalah', ar: 'صلالة' },
      { en: 'Taqah', ar: 'طاقة' },
    ],
    skills: ['smart-door-lock', 'security-cameras', 'iot-hub', 'wifi-network'],
    rating: 4.8,
    reviews: 81,
    years: 4,
    jobs: 205,
    pro: true,
    languages: AR_EN,
    bio: {
      en: 'Salalah-based. Locks, cameras, hubs and Wi-Fi, with outdoor devices sealed properly for the khareef humidity.',
      ar: 'من صلالة. أقفال وكاميرات ووحدات تحكم وواي فاي، مع إحكام عزل الأجهزة الخارجية لتتحمّل رطوبة الخريف.',
    },
    tone: 7,
  },
  {
    id: 'abdulrahman-alghammari',
    name: { en: 'Abdulrahman Alghammari', ar: 'عبدالرحمن الغماري' },
    gender: 'm',
    region: 'batinah-north',
    wilayats: [
      { en: 'Sohar', ar: 'صحار' },
      { en: 'Liwa', ar: 'لوى' },
    ],
    skills: ['smart-lighting', 'iot-hub', 'smart-ac-controller', 'video-doorbell', 'tech-repair'],
    rating: 4.9,
    reviews: 58,
    years: 3,
    jobs: 140,
    pro: false,
    languages: AR_EN,
    bio: {
      en: 'Smart lighting, hubs and AC automations in Sohar and Liwa. Patient with first-time smart-home owners and explains the app step by step.',
      ar: 'الإضاءة الذكية ووحدات التحكم وأتمتة المكيّفات في صحار ولوى. صبور مع من يقتنون أجهزة ذكية لأول مرة ويشرح التطبيق خطوة بخطوة.',
    },
    tone: 9,
  },
];

/**
 * Example partner-shop profiles. The shops and people are FICTIONAL, made up to show how
 * partner workshops would appear on Mansoorah. They are not real businesses and are labelled
 * as examples on every page. Ratings, reviews, jobs, CVs and certificates are sample data.
 */
const PARTNERS: Technician[] = [
  {
    id: 'hamed-alhinai',
    name: { en: 'Hamed Al Hinai', ar: 'حامد الهنائي' },
    gender: 'm',
    region: 'muscat',
    wilayats: [
      { en: 'Bawshar', ar: 'بوشر' },
      { en: 'Qurayyat', ar: 'قريات' },
    ],
    skills: ['smart-door-lock', 'video-doorbell', 'iot-hub', 'smart-lighting'],
    rating: 4.8,
    reviews: 142,
    years: 9,
    jobs: 520,
    pro: true,
    languages: AR_EN,
    shop: { en: 'Bayt Al Dhaki Tech (example shop)', ar: 'بيت الذكي للتقنية (محل مثال)' },
    bio: {
      en: 'Owner and senior installer at a small smart-home workshop. Specialises in full villa set-ups: locks, doorbells, hubs and lighting scenes working together in one app.',
      ar: 'صاحب ورشة صغيرة للمنازل الذكية وكبير الفنيين فيها. متخصص في تجهيز الفلل بالكامل: أقفال وأجراس وإضاءة ووحدة تحكم تعمل معًا في تطبيق واحد.',
    },
    cv: [
      { period: '2021 – now', role: { en: 'Founder, Bayt Al Dhaki Tech', ar: 'مؤسس، بيت الذكي للتقنية' } },
      { period: '2017 – 2021', role: { en: 'Low-current installer, contracting company', ar: 'فني تيار خفيف، شركة مقاولات' } },
      { period: '2015 – 2017', role: { en: 'Electrical diploma and apprenticeship', ar: 'دبلوم كهرباء وتدريب مهني' } },
    ],
    certs: [
      { en: 'Electrical installation diploma', ar: 'دبلوم التمديدات الكهربائية' },
      { en: 'Smart lock brand installer training', ar: 'تدريب تركيب الأقفال الذكية من الوكيل' },
    ],
    tone: 2,
  },
  {
    id: 'khalid-alshukaili',
    name: { en: 'Khalid Al Shukaili', ar: 'خالد الشكيلي' },
    gender: 'm',
    region: 'muscat',
    wilayats: [
      { en: 'Seeb', ar: 'السيب' },
      { en: 'Al Amerat', ar: 'العامرات' },
    ],
    skills: ['security-cameras', 'video-doorbell', 'smart-door-lock', 'wifi-network'],
    rating: 4.7,
    reviews: 109,
    years: 7,
    jobs: 390,
    pro: true,
    languages: AR_EN,
    shop: { en: 'Seeb Secure Systems (example shop)', ar: 'السيب للأنظمة الأمنية (محل مثال)' },
    bio: {
      en: 'Security-camera specialist. Plans camera angles so there are no blind spots, sets up night vision and phone alerts, and hides cables neatly.',
      ar: 'متخصص في كاميرات المراقبة. يخطط زوايا الكاميرات حتى لا تبقى مناطق عمياء، ويضبط الرؤية الليلية وتنبيهات الهاتف، ويخفي الأسلاك بشكل مرتب.',
    },
    cv: [
      { period: '2020 – now', role: { en: 'Lead technician, Seeb Secure Systems', ar: 'كبير الفنيين، السيب للأنظمة الأمنية' } },
      { period: '2017 – 2020', role: { en: 'CCTV installer, security supplier', ar: 'فني تركيب كاميرات، مورد أنظمة أمنية' } },
    ],
    certs: [
      { en: 'CCTV and IP camera installation course', ar: 'دورة تركيب كاميرات المراقبة وكاميرات IP' },
      { en: 'Network basics certificate', ar: 'شهادة أساسيات الشبكات' },
    ],
    tone: 4,
  },
  {
    id: 'maryam-alkindi',
    name: { en: 'Maryam Al Kindi', ar: 'مريم الكندية' },
    gender: 'f',
    region: 'muscat',
    wilayats: [
      { en: 'Muscat', ar: 'مسقط' },
      { en: 'Muttrah', ar: 'مطرح' },
      { en: 'Bawshar', ar: 'بوشر' },
    ],
    skills: ['tech-repair', 'wifi-network', 'iot-hub', 'smart-lighting'],
    rating: 4.9,
    reviews: 87,
    years: 6,
    jobs: 300,
    pro: true,
    languages: AR_EN,
    shop: { en: 'Qurum Fix Lab (example shop)', ar: 'مختبر القرم للصيانة (محل مثال)' },
    bio: {
      en: 'Repairs phones, laptops and smart devices, and sets up home Wi-Fi. A good choice for households that prefer a female technician.',
      ar: 'تصلح الهواتف والحواسيب والأجهزة الذكية، وتُعدّ شبكات الواي فاي المنزلية. خيار مناسب للأسر التي تفضّل فنية.',
    },
    cv: [
      { period: '2022 – now', role: { en: 'Co-founder, Qurum Fix Lab', ar: 'شريكة مؤسسة، مختبر القرم للصيانة' } },
      {
        period: '2019 – 2022',
        role: { en: 'Device repair technician, electronics store', ar: 'فنية صيانة أجهزة، متجر إلكترونيات' },
      },
      { period: '2015 – 2019', role: { en: 'BSc in Computer Engineering', ar: 'بكالوريوس هندسة الحاسوب' } },
    ],
    certs: [
      { en: 'Device repair and soldering course', ar: 'دورة صيانة الأجهزة واللحام الدقيق' },
      { en: 'Home networking certificate', ar: 'شهادة الشبكات المنزلية' },
    ],
    tone: 6,
  },
  {
    id: 'saif-almaamari',
    name: { en: 'Saif Al Maamari', ar: 'سيف المعمري' },
    gender: 'm',
    region: 'batinah-north',
    wilayats: [
      { en: 'Sohar', ar: 'صحار' },
      { en: 'Shinas', ar: 'شناص' },
      { en: 'Al Khaburah', ar: 'الخابورة' },
    ],
    skills: ['smart-ac-controller', 'smart-lighting', 'iot-hub', 'tech-repair'],
    rating: 4.6,
    reviews: 71,
    years: 8,
    jobs: 410,
    pro: false,
    languages: AR_ONLY_PLUS,
    shop: { en: 'Shams Al Batinah Home Tech (example shop)', ar: 'شمس الباطنة لتقنيات المنزل (محل مثال)' },
    bio: {
      en: 'Came from air-conditioning maintenance, now automates ACs and lighting to cut electricity bills in the summer.',
      ar: 'جاء من مجال صيانة المكيّفات، ويعمل الآن على أتمتة المكيّفات والإضاءة لتقليل فاتورة الكهرباء في الصيف.',
    },
    cv: [
      { period: '2020 – now', role: { en: 'Owner, Shams Al Batinah Home Tech', ar: 'صاحب محل، شمس الباطنة لتقنيات المنزل' } },
      { period: '2016 – 2020', role: { en: 'AC maintenance technician', ar: 'فني صيانة مكيّفات' } },
    ],
    certs: [
      { en: 'HVAC maintenance certificate', ar: 'شهادة صيانة أنظمة التكييف' },
      { en: 'Smart thermostat installer training', ar: 'تدريب تركيب منظمات الحرارة الذكية' },
    ],
    tone: 8,
  },
  {
    id: 'yousuf-alabri',
    name: { en: 'Yousuf Al Abri', ar: 'يوسف العبري' },
    gender: 'm',
    region: 'batinah-south',
    wilayats: [
      { en: 'Nakhal', ar: 'نخل' },
      { en: 'Al Awabi', ar: 'العوابي' },
      { en: 'Al Musannah', ar: 'المصنعة' },
    ],
    skills: ['wifi-network', 'security-cameras', 'smart-door-lock'],
    rating: 4.7,
    reviews: 58,
    years: 5,
    jobs: 230,
    pro: false,
    languages: AR_EN,
    shop: { en: 'Nakhal Link Networks (example shop)', ar: 'نخل لينك للشبكات (محل مثال)' },
    bio: {
      en: 'Networks for large homes and farms: mesh Wi-Fi, long cable runs and outdoor access points, plus cameras on the same network.',
      ar: 'شبكات للمنازل الكبيرة والمزارع: واي فاي شبكي وتمديدات طويلة ونقاط وصول خارجية، مع كاميرات على نفس الشبكة.',
    },
    cv: [
      { period: '2021 – now', role: { en: 'Network technician, Nakhal Link Networks', ar: 'فني شبكات، نخل لينك للشبكات' } },
      {
        period: '2019 – 2021',
        role: { en: 'Field technician, internet provider contractor', ar: 'فني ميداني، مقاول لمزود إنترنت' },
      },
    ],
    certs: [
      { en: 'Network installation certificate', ar: 'شهادة تمديد الشبكات' },
      { en: 'Fibre and Wi-Fi field training', ar: 'تدريب ميداني على الألياف والواي فاي' },
    ],
    tone: 1,
  },
  {
    id: 'ahmed-alshanfari',
    name: { en: 'Ahmed Al Shanfari', ar: 'أحمد الشنفري' },
    gender: 'm',
    region: 'dhofar',
    wilayats: [
      { en: 'Salalah', ar: 'صلالة' },
      { en: 'Mirbat', ar: 'مرباط' },
    ],
    skills: ['security-cameras', 'smart-lighting', 'smart-ac-controller', 'video-doorbell'],
    rating: 4.8,
    reviews: 66,
    years: 6,
    jobs: 270,
    pro: true,
    languages: AR_EN,
    shop: { en: 'Khareef Smart Solutions (example shop)', ar: 'حلول الخريف الذكية (محل مثال)' },
    bio: {
      en: 'Outdoor devices that survive the khareef: weather-sealed cameras and doorbells, and lighting that runs on schedules for holiday homes.',
      ar: 'أجهزة خارجية تتحمّل موسم الخريف: كاميرات وأجراس معزولة ضد الرطوبة، وإضاءة تعمل بجداول زمنية لبيوت العطلات.',
    },
    cv: [
      { period: '2021 – now', role: { en: 'Founder, Khareef Smart Solutions', ar: 'مؤسس، حلول الخريف الذكية' } },
      { period: '2018 – 2021', role: { en: 'Electrician, hotel maintenance team', ar: 'كهربائي، فريق صيانة فندق' } },
    ],
    certs: [
      { en: 'Electrical safety certificate', ar: 'شهادة السلامة الكهربائية' },
      { en: 'Outdoor camera sealing workshop', ar: 'ورشة عزل الكاميرات الخارجية' },
    ],
    tone: 3,
  },
];

TECHNICIANS.push(...PARTNERS);

/** Technicians taking bookings (the admin can pause one in /admin). */
export function activeTechnicians(): Technician[] {
  return TECHNICIANS.filter((t) => !pausedTechnicians.has(t.id));
}

export function getTechnician(id: string | undefined): Technician | undefined {
  return TECHNICIANS.find((t) => t.id === id);
}

export function techniciansFor(slug: string): Technician[] {
  return activeTechnicians().filter((t) => canDo(t.skills, slug));
}

export type Availability = 'today' | 'tomorrow' | 'later';

/** Availability is derived from the same slot model as the booking picker, so labels never disagree. */
export function availability(techId: string, now = new Date()): Availability {
  if (availableSlots(techId, relativeISO(0, now), now).length > 0) return 'today';
  if (availableSlots(techId, relativeISO(1, now), now).length > 0) return 'tomorrow';
  return 'later';
}

/** Best match = highest rating, then most reviews, then availability. */
export function rankTechnicians(list: Technician[], now = new Date()): Technician[] {
  const order: Record<Availability, number> = { today: 0, tomorrow: 1, later: 2 };
  return [...list].sort(
    (a, b) => b.rating - a.rating || order[availability(a.id, now)] - order[availability(b.id, now)] || b.reviews - a.reviews,
  );
}

/** Rating distribution (5★…1★ as percentages) derived from the average, for the profile bars. */
export function ratingBreakdown(t: Technician): number[] {
  const five = Math.round((t.rating - 4) * 85 + 5);
  const four = Math.max(4, 100 - five - 6);
  const three = 4;
  const two = 1;
  const one = Math.max(0, 100 - five - four - three - two);
  return [five, four, three, two, one];
}
