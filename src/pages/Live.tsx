import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, CalendarCheck, CheckCircle2, Handshake, Star, UserPlus, UsersRound } from 'lucide-react';
import { useI18n, type TKey } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { ServiceIcon } from '../components/service/ServiceIcon';
import { getSupabase } from '../lib/supabase';
import { getBookable } from '../data/services';

interface Stats {
  bookings: number;
  completed: number;
  upcoming: number;
  cancelled: number;
  customers: number;
  ratings: number;
  avg_rating: number | null;
  applications: number;
  partners: number;
  by_region: Record<string, number>;
  by_service: Record<string, number>;
  days: number[];
}

/** Clearly fictional numbers for the demo / when the database cannot be reached. */
const DEMO: Stats = {
  bookings: 48,
  completed: 31,
  upcoming: 12,
  cancelled: 5,
  customers: 37,
  ratings: 26,
  avg_rating: 4.7,
  applications: 9,
  partners: 4,
  by_region: { muscat: 29, 'batinah-north': 9, 'batinah-south': 6, dhofar: 4 },
  by_service: {
    'wifi-network': 11,
    'security-cameras': 9,
    'smart-door-lock': 8,
    'tech-repair': 7,
    'video-doorbell': 5,
    'smart-lighting': 4,
    'new-home-smart-starter': 4,
  },
  days: [1, 2, 1, 3, 2, 4, 3, 2, 5, 4, 3, 6, 5, 7],
};

/** Oman's governorates as a tile map (column, row). Only the four served regions carry bookings. */
const TILES: { id: string; c: number; r: number; served?: boolean }[] = [
  { id: 'musandam', c: 2, r: 0 },
  { id: 'buraimi', c: 1, r: 1 },
  { id: 'batinah-north', c: 2, r: 1, served: true },
  { id: 'dhahirah', c: 1, r: 2 },
  { id: 'batinah-south', c: 2, r: 2, served: true },
  { id: 'muscat', c: 3, r: 2, served: true },
  { id: 'dakhiliyah', c: 2, r: 3 },
  { id: 'sharqiyah-north', c: 3, r: 3 },
  { id: 'sharqiyah-south', c: 4, r: 3 },
  { id: 'wusta', c: 2, r: 4 },
  { id: 'dhofar', c: 1, r: 5, served: true },
];
// Sequential ramp (one hue, light → dark) for bookings per region.
const RAMP = ['#dbe7f7', '#a9c6ec', '#6e9fdc', '#3a76c4', '#1c5aa6', '#0b3a7a'];

function useCountUp(target: number, ms = 1100) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return setV(target);
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - p, 3);
      setV(a + (target - a) * e);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Counter({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const v = useCountUp(value);
  return <>{v.toFixed(decimals)}</>;
}

/** Live business dashboard for judges and partners: real totals from the database, never personal data. */
export default function Live() {
  const { t, loc, lang } = useI18n();
  const [stats, setStats] = useState<Stats>(DEMO);
  const [demo, setDemo] = useState(true);
  const [at, setAt] = useState<Date | null>(null);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    const load = async () => {
      const sb = await getSupabase();
      if (!sb) return;
      const { data, error } = await sb.rpc('public_stats');
      if (stop) return;
      if (!error && data && typeof data === 'object' && typeof (data as Stats).bookings === 'number') {
        const d = data as Stats;
        setStats({ ...d, by_region: d.by_region ?? {}, by_service: d.by_service ?? {}, days: d.days ?? [] });
        setDemo(false);
        setAt(new Date());
      }
    };
    void load();
    const id = window.setInterval(() => void load(), 30_000);
    return () => {
      stop = true;
      window.clearInterval(id);
    };
  }, []);

  const tiles = [
    { icon: CalendarCheck, label: 'live.bookings', value: stats.bookings },
    { icon: CheckCircle2, label: 'live.completed', value: stats.completed },
    { icon: UsersRound, label: 'live.customers', value: stats.customers },
    {
      icon: Star,
      label: 'live.rating',
      value: stats.avg_rating ?? 0,
      decimals: 1,
      sub: t('live.ratingCount', { n: stats.ratings }),
    },
    { icon: UserPlus, label: 'live.applications', value: stats.applications },
    { icon: Handshake, label: 'live.partners', value: stats.partners },
  ] as const;

  const maxRegion = Math.max(1, ...Object.values(stats.by_region));
  const services = useMemo(
    () =>
      Object.entries(stats.by_service)
        .filter(([s]) => getBookable(s))
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7),
    [stats.by_service],
  );
  const maxService = Math.max(1, ...services.map(([, n]) => n));
  const maxDay = Math.max(1, ...stats.days);
  const dayLabel = (i: number) => {
    const d = new Date();
    d.setDate(d.getDate() - (stats.days.length - 1 - i));
    return d.toLocaleDateString(lang === 'ar' ? 'ar-OM' : 'en-GB', { day: 'numeric', month: 'short' });
  };

  return (
    <>
      <Seo title={t('meta.live.title')} description={t('meta.live.description')} />
      <PageHero title={t('live.title')} sub={t('live.sub')} crumbs={[{ label: t('live.title') }]} compact />
      <section className="container-x space-y-6 py-10" data-live>
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${demo ? 'bg-gold/20 text-heading' : 'bg-success-bg text-success'}`}
            data-live-mode={demo ? 'demo' : 'live'}
          >
            <span className={`size-2 rounded-full ${demo ? 'bg-gold' : 'live-dot bg-success'}`} aria-hidden="true" />
            {demo ? t('live.demoBadge') : t('live.liveBadge')}
          </span>
          <span className="text-sm text-muted">
            {demo
              ? t('live.demoNote')
              : t('live.updated', { time: at?.toLocaleTimeString(lang === 'ar' ? 'ar-OM' : 'en-GB') ?? '' })}
          </span>
        </div>

        <ul className="grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-3 lg:grid-cols-6">
          {tiles.map((s) => (
            <li key={s.label} className="card p-4">
              <s.icon className="size-5 text-brand-700" aria-hidden="true" />
              <p className="mt-2 font-heading text-3xl font-extrabold text-heading tabular-nums" dir="ltr">
                <Counter value={s.value} decimals={'decimals' in s ? s.decimals : 0} />
              </p>
              <p className="text-sm text-muted">{t(s.label as TKey)}</p>
              {'sub' in s && <p className="text-xs text-muted">{s.sub}</p>}
            </li>
          ))}
        </ul>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
          <div className="card p-5">
            <h2 className="font-heading text-lg font-extrabold text-heading">{t('live.mapTitle')}</h2>
            <p className="text-sm text-muted">{t('live.mapSub')}</p>
            <div className="relative mx-auto mt-4 grid w-full max-w-sm grid-cols-5 gap-1.5" role="list" data-live-map>
              {TILES.map((g) => {
                const n = stats.by_region[g.id] ?? 0;
                const step = g.served ? Math.min(RAMP.length - 1, Math.ceil((n / maxRegion) * (RAMP.length - 1))) : -1;
                const name = t(`live.gov.${g.id}` as TKey);
                return (
                  <div
                    key={g.id}
                    role="listitem"
                    className={`live-tile grid aspect-square place-items-center rounded-xl p-1 text-center text-[10px] leading-tight font-bold sm:text-xs ${g.served ? 'is-served' : ''}`}
                    style={{
                      gridColumn: g.c + 1,
                      gridRow: g.r + 1,
                      background: g.served ? RAMP[step] : undefined,
                      color: g.served && step >= 3 ? '#fff' : undefined,
                    }}
                    tabIndex={0}
                    onMouseEnter={() => setHover(g.id)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(g.id)}
                    onBlur={() => setHover(null)}
                    aria-label={g.served ? t('live.tileServed', { name, n }) : t('live.tileLater', { name })}
                  >
                    <span>
                      {name}
                      {g.served && (
                        <span className="block text-sm tabular-nums" dir="ltr">
                          {n}
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="mt-3 min-h-5 text-center text-sm" aria-live="polite">
              {hover &&
                (TILES.find((g) => g.id === hover)?.served
                  ? t('live.tileServed', { name: t(`live.gov.${hover}` as TKey), n: stats.by_region[hover] ?? 0 })
                  : t('live.tileLater', { name: t(`live.gov.${hover}` as TKey) }))}
            </p>
            <div className="mt-2 flex items-center justify-center gap-2 text-xs text-muted">
              <span>{t('live.fewer')}</span>
              {RAMP.map((c) => (
                <span key={c} className="h-2.5 w-5 rounded-sm" style={{ background: c }} aria-hidden="true" />
              ))}
              <span>{t('live.more')}</span>
              <span className="ms-3 h-2.5 w-5 rounded-sm bg-surface-2 ring-1 ring-line" aria-hidden="true" />
              <span>{t('live.later')}</span>
            </div>
          </div>

          <div className="space-y-6">
            <div className="card p-5">
              <h2 className="font-heading text-lg font-extrabold text-heading">{t('live.servicesTitle')}</h2>
              <ul className="m-0 mt-3 list-none space-y-2.5 p-0">
                {services.map(([slug, n]) => {
                  const s = getBookable(slug)!;
                  return (
                    <li
                      key={slug}
                      className="grid grid-cols-[minmax(0,11rem)_1fr_2rem] items-center gap-3 text-sm"
                      title={`${loc(s.title)}: ${n}`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <ServiceIcon slug={slug} className="size-4 shrink-0 text-brand-700" />
                        <span className="truncate">{loc(s.title)}</span>
                      </span>
                      <span className="h-3 rounded-e-full bg-surface-2">
                        <span
                          className="live-bar block h-full rounded-e-full bg-brand-500"
                          style={{ width: `${(n / maxService) * 100}%` }}
                        />
                      </span>
                      <span className="text-end font-semibold tabular-nums" dir="ltr">
                        {n}
                      </span>
                    </li>
                  );
                })}
                {services.length === 0 && <li className="text-sm text-muted">{t('live.noData')}</li>}
              </ul>
            </div>
            <div className="card p-5">
              <h2 className="flex items-center gap-2 font-heading text-lg font-extrabold text-heading">
                <Activity className="size-5 text-brand-700" aria-hidden="true" />
                {t('live.daysTitle')}
              </h2>
              <div
                className="mt-4 flex h-32 items-end gap-1"
                dir="ltr"
                role="img"
                aria-label={t('live.daysAria', { list: stats.days.join(', ') })}
              >
                {stats.days.map((n, i) => (
                  <div key={i} className="group relative flex h-full flex-1 items-end">
                    <span
                      className="live-col block w-full rounded-t-[4px] bg-brand-500 group-hover:bg-brand-700"
                      style={{ height: `${Math.max(2, (n / maxDay) * 100)}%`, animationDelay: `${i * 40}ms` }}
                    />
                    <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 rounded-md bg-ink px-1.5 py-0.5 text-[11px] whitespace-nowrap text-white group-hover:block">
                      {dayLabel(i)}: {n}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-1 flex justify-between text-xs text-muted" dir="ltr">
                <span>{dayLabel(0)}</span>
                <span>{dayLabel(stats.days.length - 1)}</span>
              </div>
            </div>
          </div>
        </div>
        <p className="text-xs text-muted">{t('live.privacy')}</p>
      </section>
    </>
  );
}
