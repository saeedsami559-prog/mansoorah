import { BarChart3, CheckCircle2, Star } from 'lucide-react';
import { useI18n } from '../i18n';
import { EmptyState } from '../components/ui/primitives';
import type { Booking } from '../lib/bookings';
import { getBookable } from '../data/services';
import { REGIONS } from '../data/regions';
import { relativeISO } from '../lib/dates';
import { formatDate } from '../lib/format';

/** One-series horizontal bars: the value is printed at each bar's end, so the chart is also its own table. */
function Bars({ title, rows }: { title: string; rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <figure className="card m-0 p-5" data-chart>
      <figcaption className="mb-4 font-bold">{title}</figcaption>
      <ul className="m-0 grid list-none gap-2.5 p-0">
        {rows.map((r) => (
          <li
            key={r.label}
            className="grid grid-cols-[minmax(6rem,11rem)_1fr_2.5rem] items-center gap-3 text-sm"
            title={`${r.label}: ${r.value}`}
          >
            <span className="truncate text-muted">{r.label}</span>
            <span
              className="h-3 rounded-e-[4px] bg-brand-500"
              style={{ width: `${(r.value / max) * 100}%`, minWidth: r.value ? 4 : 0 }}
            />
            <span className="text-end font-semibold tabular-nums">{r.value}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Admin insights from the real bookings in the database (nothing is invented). */
export default function AdminInsights({ bookings }: { bookings: Booking[] }) {
  const { t, loc, lang } = useI18n();
  if (bookings.length === 0) return <EmptyState icon={<BarChart3 className="size-7" />} title={t('adminCharts.empty')} />;

  const count = (key: (b: Booking) => string) => {
    const m = new Map<string, number>();
    bookings.forEach((b) => m.set(key(b), (m.get(key(b)) ?? 0) + 1));
    return m;
  };
  const bySvc = count((b) => b.slug);
  const services = [...bySvc.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([slug, value]) => ({ label: getBookable(slug) ? loc(getBookable(slug)!.title) : slug, value }));
  const byReg = count((b) => b.customer.governorate);
  const regions = REGIONS.map((r) => ({ label: loc(r.name), value: byReg.get(r.id) ?? 0 }));

  const days = Array.from({ length: 14 }, (_, i) => relativeISO(i - 13));
  const byDay = count((b) => b.createdAt);
  const series = days.map((d) => ({ d, n: byDay.get(d) ?? 0 }));
  const peak = Math.max(1, ...series.map((s) => s.n));

  const live = bookings.filter((b) => b.status !== 'cancelled');
  const done = bookings.filter((b) => b.status === 'completed');
  const rated = bookings.filter((b) => b.rating);
  const avg = rated.length ? rated.reduce((n, b) => n + b.rating!.stars, 0) / rated.length : 0;
  const tiles = [
    { icon: Star, label: t('adminCharts.avgRating'), value: rated.length ? avg.toFixed(1) : '—' },
    {
      icon: CheckCircle2,
      label: t('adminCharts.completion'),
      value: live.length ? `${Math.round((done.length / live.length) * 100)}%` : '—',
    },
    { icon: Star, label: t('adminCharts.rated'), value: String(rated.length) },
  ];

  return (
    <div className="space-y-4 p-4" data-admin-insights>
      <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-3">
        {tiles.map((s) => (
          <li key={s.label} className="card p-4">
            <p className="font-heading text-2xl font-extrabold text-heading">{s.value}</p>
            <p className="text-sm text-muted">{s.label}</p>
          </li>
        ))}
      </ul>
      <figure className="card m-0 p-5" data-chart>
        <figcaption className="mb-4 font-bold">{t('adminCharts.days')}</figcaption>
        <div className="flex h-36 items-end gap-1.5 border-b border-line" role="img" aria-label={t('adminCharts.days')}>
          {series.map((s) => (
            <div key={s.d} className="group relative flex h-full flex-1 items-end" title={`${formatDate(s.d, lang)}: ${s.n}`}>
              <div
                className="w-full rounded-t-[4px] bg-brand-500 group-hover:bg-brand-700"
                style={{ height: `${(s.n / peak) * 100}%`, minHeight: s.n ? 4 : 0 }}
              />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-muted">
          <span>{formatDate(days[0], lang, { weekday: undefined })}</span>
          <span>{formatDate(days[13], lang, { weekday: undefined })}</span>
        </div>
        <table className="sr-only">
          <tbody>
            {series.map((s) => (
              <tr key={s.d}>
                <td>{s.d}</td>
                <td>{s.n}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
      <div className="grid gap-4 lg:grid-cols-2">
        <Bars title={t('adminCharts.byService')} rows={services} />
        <Bars title={t('adminCharts.byRegion')} rows={regions} />
      </div>
    </div>
  );
}
