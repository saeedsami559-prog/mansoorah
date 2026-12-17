/**
 * Admin-edited site content (Supabase tables `catalog` and `site_content`).
 * The built-in data in src/data is the default; edits made in /admin are applied on top of it in place,
 * so every page, the booking flow and the assistant show the same values. A copy is cached in the
 * browser so returning visitors see the edited content immediately.
 */
import { SERVICES, STARTER_PACKAGE } from '../data/services';
import { TECHNICIANS } from '../data/technicians';
import { inactiveServices, pausedTechnicians } from '../data/availability';
import type { L10n } from '../i18n/types';
import { getSupabase } from './supabase';
import { readJSON, writeJSON } from './storage';

export interface CatalogRow {
  slug: string;
  price: number | string;
  active: boolean;
  title: L10n | null;
  short: L10n | null;
}
export interface TechOverride {
  bio?: L10n;
  paused?: boolean;
}
export interface Announcement {
  enabled: boolean;
  en: string;
  ar: string;
}
export interface SiteContent {
  catalog: CatalogRow[];
  technicians: Record<string, TechOverride>;
  announcement: Announcement | null;
}

// Pristine copies of the built-in values, so removing an override restores the default.
const DEFAULTS = {
  services: Object.fromEntries(SERVICES.map((s) => [s.slug, { price: s.price, title: { ...s.title }, short: { ...s.short } }])),
  packagePrice: STARTER_PACKAGE.price,
  techs: Object.fromEntries(TECHNICIANS.map((t) => [t.id, { bio: { ...t.bio } }])),
};

let announcement: Announcement | null = null;

const validText = (v: unknown): v is L10n =>
  !!v &&
  typeof v === 'object' &&
  typeof (v as L10n).en === 'string' &&
  typeof (v as L10n).ar === 'string' &&
  !!(v as L10n).en.trim() &&
  !!(v as L10n).ar.trim();

export function applyContent(c: SiteContent): void {
  inactiveServices.clear();
  pausedTechnicians.clear();
  for (const s of SERVICES) {
    const d = DEFAULTS.services[s.slug];
    const row = c.catalog.find((r) => r.slug === s.slug);
    const price = row ? Number(row.price) : d.price;
    s.price = Number.isFinite(price) && price >= 0 ? price : d.price;
    s.title = row && validText(row.title) ? row.title : { ...d.title };
    s.short = row && validText(row.short) ? row.short : { ...d.short };
    if (row && !row.active) inactiveServices.add(s.slug);
  }
  const pkg = c.catalog.find((r) => r.slug === STARTER_PACKAGE.slug);
  const pkgPrice = pkg ? Number(pkg.price) : DEFAULTS.packagePrice;
  STARTER_PACKAGE.price = Number.isFinite(pkgPrice) && pkgPrice >= 0 ? pkgPrice : DEFAULTS.packagePrice;
  STARTER_PACKAGE.separatePrice = STARTER_PACKAGE.components.reduce(
    (n, slug) => n + (SERVICES.find((s) => s.slug === slug)?.price ?? 0),
    0,
  );
  if (pkg && !pkg.active) inactiveServices.add(STARTER_PACKAGE.slug);

  for (const t of TECHNICIANS) {
    const o = c.technicians[t.id];
    t.bio = o && validText(o.bio) ? o.bio : { ...DEFAULTS.techs[t.id].bio };
    if (o?.paused) pausedTechnicians.add(t.id);
  }
  announcement =
    c.announcement && c.announcement.enabled && (c.announcement.en.trim() || c.announcement.ar.trim()) ? c.announcement : null;
}

export const getAnnouncement = () => announcement;

const CACHE = 'siteContent';

/** Fetch the admin's edits (with a short timeout) and apply them. Safe to call in demo mode (does nothing). */
export async function loadContent(timeoutMs = 1200): Promise<void> {
  const cached = readJSON<SiteContent | null>(CACHE, null);
  if (cached) applyContent(cached);
  const sb = await getSupabase();
  if (!sb) return;
  const fetchAll = (async () => {
    const [cat, sc] = await Promise.all([
      sb.from('catalog').select('slug, price, active, title, short'),
      sb.from('site_content').select('key, value'),
    ]);
    if (cat.error || sc.error) return;
    const rows = (sc.data ?? []) as { key: string; value: unknown }[];
    const content: SiteContent = {
      catalog: (cat.data ?? []) as CatalogRow[],
      technicians: (rows.find((r) => r.key === 'technicians')?.value as Record<string, TechOverride>) ?? {},
      announcement: (rows.find((r) => r.key === 'announcement')?.value as Announcement) ?? null,
    };
    applyContent(content);
    writeJSON(CACHE, content);
  })();
  // A returning visitor already has the content: show the site now and refresh it in the background.
  if (cached) {
    void fetchAll.catch(() => undefined);
    return;
  }
  await Promise.race([fetchAll.catch(() => undefined), new Promise((r) => setTimeout(r, timeoutMs))]);
}

/** Current values, as the admin editor shows them. */
export function currentContent(): SiteContent {
  return {
    catalog: [
      ...SERVICES.map((s) => ({
        slug: s.slug,
        price: s.price,
        active: !inactiveServices.has(s.slug),
        title: s.title,
        short: s.short,
      })),
      {
        slug: STARTER_PACKAGE.slug,
        price: STARTER_PACKAGE.price,
        active: !inactiveServices.has(STARTER_PACKAGE.slug),
        title: null,
        short: null,
      },
    ],
    technicians: Object.fromEntries(TECHNICIANS.map((t) => [t.id, { bio: t.bio, paused: pausedTechnicians.has(t.id) }])),
    announcement,
  };
}
