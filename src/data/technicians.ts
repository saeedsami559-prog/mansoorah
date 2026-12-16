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
}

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
