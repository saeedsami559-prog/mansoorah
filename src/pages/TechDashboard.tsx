import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  Star,
  Wallet,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { Badge, EmptyState } from '../components/ui/primitives';
import { Avatar } from '../components/technician/Avatar';
import { useToast } from '../components/ui/Toast';
import { useAuth } from '../components/auth/AuthContext';
import { fromRow } from '../components/booking/BookingContext';
import { getSupabase } from '../lib/supabase';
import { relativeISO, toISODate } from '../lib/dates';
import { stageOf, type Booking, type BookingStage } from '../lib/bookings';
import { getBookable } from '../data/services';
import { getTechnician, TECHNICIANS } from '../data/technicians';
import { getRegion, getWilayat } from '../data/regions';
import { formatDate, formatSlot } from '../lib/format';
import { whatsappLink } from '../lib/whatsapp';
import { track } from '../lib/track';
import { sendPush } from '../lib/push';

const FIRST = [
  { en: 'Ahmed', ar: 'أحمد' },
  { en: 'Fatma', ar: 'فاطمة' },
  { en: 'Khalid', ar: 'خالد' },
  { en: 'Maryam', ar: 'مريم' },
];
const NEXT: Partial<Record<BookingStage, BookingStage>> = { requested: 'confirmed', confirmed: 'on_the_way', on_the_way: 'done' };
const TONE = { requested: 'neutral', confirmed: 'brand', on_the_way: 'gold', done: 'success' } as const;

/** Sample jobs for the preview, generated from the technician's own skills and areas. */
function sampleJobs(techId: string, lang: 'en' | 'ar'): Booking[] {
  const tech = getTechnician(techId)!;
  const plan: [number, string, BookingStage][] = [
    [0, '10:00', 'requested'],
    [0, '16:00', 'confirmed'],
    [1, '11:00', 'requested'],
    [-2, '09:00', 'done'],
  ];
  return plan.map(([day, slot, stage], i) => {
    const slug = tech.skills[i % tech.skills.length];
    return {
      id: `DEMO-${techId.slice(0, 3).toUpperCase()}-${i + 1}`,
      slug,
      techId,
      date: relativeISO(day),
      slot,
      status: stage === 'done' ? 'completed' : 'upcoming',
      stage,
      total: getBookable(slug)?.price ?? 0,
      payment: i % 2 ? 'cash' : 'omannet',
      customer: {
        name: `${FIRST[i % FIRST.length][lang]} (${lang === 'ar' ? 'تجريبي' : 'sample'})`,
        phone: '91234567',
        governorate: tech.region,
        wilayat: '',
        area: tech.wilayats[i % tech.wilayats.length][lang],
        street: `Way ${2400 + i * 37}`,
        house: String(12 + i * 5),
        landmark: '',
        notes: '',
        device: 'own',
      },
      createdAt: relativeISO(day - 2),
      sample: true,
    } satisfies Booking;
  });
}

/** The technician's side of Mansoorah: accept a job, start the trip, mark it completed. */
export default function TechDashboard() {
  const { t, tl, loc, lang, omr } = useI18n();
  const toast = useToast();
  const { live, user } = useAuth();
  const linked = live && user?.role === 'technician' && user.techId ? user.techId : undefined;
  const [pick, setPick] = useState(TECHNICIANS[0].id);
  // A new technician account the team has not linked yet: show how to get activated, never other technicians' boards.
  const pending = live && user?.role === 'technician' && !user.techId;
  const techId = linked ?? pick;
  const tech = getTechnician(techId)!;
  const [jobs, setJobs] = useState<Booking[]>(() => sampleJobs(techId, lang));

  useEffect(() => {
    if (!linked) return setJobs(sampleJobs(pick, lang));
    getSupabase().then(async (sb) => {
      if (!sb) return;
      const { data } = await sb.from('bookings').select('*').eq('tech_id', linked).neq('status', 'cancelled').order('date');
      setJobs(((data as Parameters<typeof fromRow>[0][] | null) ?? []).map(fromRow));
    });
  }, [linked, pick, lang]);

  const advance = async (b: Booking) => {
    const next = NEXT[stageOf(b)];
    if (!next) return;
    const patch: Partial<Booking> =
      next === 'done' ? { stage: 'done', status: 'completed', completedAt: toISODate(new Date()) } : { stage: next };
    if (linked) {
      const sb = await getSupabase();
      if (!sb) return;
      const row: Record<string, unknown> = { stage: next };
      if (next === 'done') Object.assign(row, { status: 'completed', completed_at: patch.completedAt });
      const { error } = await sb.from('bookings').update(row).eq('id', b.id);
      if (error) return toast(t('bookings.updateError'), 'info');
      void sendPush(b.id, next);
    }
    setJobs((l) => l.map((j) => (j.id === b.id ? { ...j, ...patch } : j)));
    toast(
      t(next === 'confirmed' ? 'techDash.accepted' : next === 'on_the_way' ? 'techDash.started' : 'techDash.completed'),
      'success',
    );
    track('tech_advance', { stage: next, live: Boolean(linked) });
  };

  const stats = useMemo(() => {
    const today = toISODate(new Date());
    const weekAgo = relativeISO(-7);
    const open = jobs.filter((j) => j.status === 'upcoming');
    const earned = jobs
      .filter((j) => j.status === 'completed' && (j.completedAt ?? j.date) >= weekAgo)
      .reduce((n, j) => n + j.total, 0);
    return [
      { icon: CalendarClock, label: t('techDash.today'), value: String(open.filter((j) => j.date === today).length) },
      { icon: Briefcase, label: t('techDash.upcoming'), value: String(open.length) },
      { icon: Wallet, label: linked ? t('techDash.earningsLive') : t('techDash.earnings'), value: omr(earned) },
      { icon: Star, label: t('techDash.rating'), value: pending ? '—' : String(tech.rating) },
    ];
  }, [jobs, linked, omr, t, tech.rating, pending]);

  const sorted = [...jobs].sort((a, b) =>
    a.status === b.status ? (a.date + a.slot < b.date + b.slot ? -1 : 1) : a.status === 'upcoming' ? -1 : 1,
  );

  return (
    <>
      <Seo title={t('meta.tech.title')} description={t('meta.tech.description')} noindex />
      <PageHero title={t('techDash.title')} sub={t('techDash.sub')} crumbs={[{ label: t('techDash.title') }]} compact />
      <section className="container-x space-y-6 py-10" data-tech-dash>
        {pending && (
          <div className="card border-gold/50 p-5" data-tech-pending>
            <h2 className="text-lg font-extrabold">{t('techDash.pendingTitle')}</h2>
            <ol className="mt-3 grid gap-2 p-0">
              {tl('techDash.pendingSteps').map((step, i) => (
                <li key={step} className="flex items-start gap-2 text-sm">
                  <span
                    className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${i === 0 ? 'bg-success text-white' : 'bg-surface-2 text-muted'}`}
                    aria-hidden="true"
                  >
                    {i === 0 ? <CheckCircle2 className="size-4" /> : i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/join" className="btn btn-primary btn-sm">
                {t('techDash.pendingJoin')}
              </Link>
              <a
                href={whatsappLink(t('techDash.pendingWaText', { name: user?.name ?? '' }))}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-sm"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {t('techDash.pendingWa')}
              </a>
            </div>
            <p className="mt-4 text-sm text-muted">{t('techDash.pendingPreview')}</p>
          </div>
        )}
        {!linked && !pending && (
          <div className="card flex flex-wrap items-center gap-4 p-4">
            <p className="flex-1 text-sm text-muted">{t('techDash.preview')}</p>
            <label className="flex items-center gap-2 text-sm font-semibold">
              {t('techDash.pick')}
              <select
                className="input !min-h-10 !w-auto !py-1.5 text-sm"
                value={pick}
                onChange={(e) => setPick(e.target.value)}
                data-tech-pick
              >
                {TECHNICIANS.map((x) => (
                  <option key={x.id} value={x.id}>
                    {loc(x.name)}
                  </option>
                ))}
              </select>
            </label>
            {!user && (
              <Link to="/login?next=%2Ftech" className="text-sm font-semibold">
                {t('techDash.loginHint')}
              </Link>
            )}
          </div>
        )}

        <div className="flex items-center gap-4">
          <Avatar name={pending ? (user?.name ?? '') : loc(tech.name)} tone={tech.tone} gender={tech.gender} size={56} />
          <div>
            <p className="flex items-center gap-1.5 font-heading text-xl font-extrabold text-heading">
              {pending ? user?.name : loc(tech.name)}
              {!pending && <BadgeCheck className="size-5 text-success" aria-hidden="true" />}
            </p>
            {!pending && (
              <p className="text-sm text-muted">{tech.wilayats.map((w) => loc(w)).join(lang === 'ar' ? '، ' : ', ')}</p>
            )}
          </div>
        </div>

        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-4" data-tech-stats>
          {stats.map((s) => (
            <li key={s.label} className="card p-4">
              <s.icon className="size-5 text-brand-700 [:root[data-theme=dark]_&]:text-brand-900" aria-hidden="true" />
              <p className="mt-2 font-heading text-2xl font-extrabold text-heading">{s.value}</p>
              <p className="text-sm text-muted">{s.label}</p>
            </li>
          ))}
        </ul>

        <h2 className="font-heading text-xl font-extrabold text-heading">{t('techDash.jobs')}</h2>
        {sorted.length === 0 ? (
          <EmptyState icon={<Briefcase className="size-7" />} title={t('techDash.empty')} />
        ) : (
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
            {sorted.map((b) => {
              const item = getBookable(b.slug);
              const st = stageOf(b);
              const region = getRegion(b.customer.governorate);
              const wil = getWilayat(b.customer.governorate, b.customer.wilayat);
              const area = [b.customer.area, wil && loc(wil.name), region && loc(region.name)]
                .filter(Boolean)
                .join(lang === 'ar' ? '، ' : ', ');
              return (
                <li key={b.id} className="card flex flex-col gap-3 p-4" data-tech-job={b.id} data-job-stage={st}>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={TONE[st]}>{t(`bookings.stages.${st}`)}</Badge>
                    <span className="text-xs font-semibold text-muted" dir="ltr">
                      {b.id}
                    </span>
                    <span className="ms-auto font-bold">{omr(b.total)}</span>
                  </div>
                  <h3 className="text-lg font-bold">{item ? loc(item.title) : b.slug}</h3>
                  <p className="flex items-center gap-1.5 text-sm text-muted">
                    <CalendarClock className="size-4" aria-hidden="true" />
                    {formatDate(b.date, lang)} · <span dir="ltr">{formatSlot(b.slot, lang)}</span>
                  </p>
                  <p className="flex items-start gap-1.5 text-sm">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
                    <span>
                      <b>{b.customer.name}</b> · {area}
                    </span>
                  </p>
                  <div className="mt-auto flex flex-wrap gap-2">
                    {st === 'requested' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => void advance(b)} data-job-advance>
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        {t('techDash.accept')}
                      </button>
                    )}
                    {st === 'confirmed' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => void advance(b)} data-job-advance>
                        <Navigation className="size-4" aria-hidden="true" />
                        {t('techDash.start')}
                      </button>
                    )}
                    {st === 'on_the_way' && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => void advance(b)} data-job-advance>
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                        {t('techDash.complete')}
                      </button>
                    )}
                    {st === 'done' && b.rating && (
                      <span className="flex items-center gap-1 text-sm font-semibold text-gold-ink">
                        <Star className="size-4 text-gold" fill="currentColor" strokeWidth={0} aria-hidden="true" />
                        {t('admin.rated', { n: b.rating.stars })}
                      </span>
                    )}
                    {b.status === 'upcoming' && (
                      <a
                        href={whatsappLink('', `968${b.customer.phone}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-secondary btn-sm"
                      >
                        <MessageCircle className="size-4" aria-hidden="true" />
                        {t('techDash.whatsapp')}
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
