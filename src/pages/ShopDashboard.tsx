import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, CheckCircle2, Info, MessageCircle, Store, UsersRound, Wallet } from 'lucide-react';
import { useI18n } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { Badge, EmptyState, ExternalButton } from '../components/ui/primitives';
import { Avatar } from '../components/technician/Avatar';
import { useAuth } from '../components/auth/AuthContext';
import { fromRow } from '../components/booking/BookingContext';
import { getSupabase } from '../lib/supabase';
import { relativeISO } from '../lib/dates';
import { stageOf, type Booking } from '../lib/bookings';
import { getBookable } from '../data/services';
import { getTechnician, TECHNICIANS } from '../data/technicians';
import { formatDate, formatSlot } from '../lib/format';
import { whatsappLink } from '../lib/whatsapp';

const TONE = { requested: 'neutral', confirmed: 'brand', on_the_way: 'gold', done: 'success' } as const;

/** Fictional jobs so a new shop (or a visitor) can see how the page works. */
function sampleJobs(techIds: string[]): Booking[] {
  const plan: [number, string, Booking['status']][] = [
    [0, '10:00', 'upcoming'],
    [1, '16:00', 'upcoming'],
    [-1, '11:00', 'completed'],
    [-3, '09:00', 'completed'],
  ];
  return plan.map(([day, slot, status], i) => {
    const tech = getTechnician(techIds[i % techIds.length])!;
    const slug = tech.skills[i % tech.skills.length];
    return {
      id: `DEMO-SHOP-${i + 1}`,
      slug,
      techId: tech.id,
      date: relativeISO(day),
      slot,
      status,
      stage: status === 'completed' ? 'done' : i === 0 ? 'confirmed' : 'requested',
      total: getBookable(slug)?.price ?? 0,
      payment: 'cash',
      customer: {
        name: 'Sample',
        phone: '91234567',
        governorate: tech.region,
        wilayat: '',
        area: '',
        street: '',
        house: '',
        landmark: '',
        notes: '',
        device: 'own',
      },
      createdAt: relativeISO(day - 2),
      completedAt: status === 'completed' ? relativeISO(day) : undefined,
      sample: true,
    } satisfies Booking;
  });
}

/** The partner shop's side of Mansoorah: its technicians, the jobs Mansoorah sends them, and the totals. */
export default function ShopDashboard() {
  const { t, loc, lang, omr } = useI18n();
  const { live, user } = useAuth();
  const isShop = user?.role === 'shop';
  const linked = useMemo(() => (live && isShop ? (user?.shopTechs ?? []) : []), [live, isShop, user?.shopTechs]);
  const preview = linked.length === 0;
  const techIds = preview ? TECHNICIANS.slice(0, 2).map((x) => x.id) : linked;
  const [jobs, setJobs] = useState<Booking[]>(() => sampleJobs(techIds));

  useEffect(() => {
    if (preview) return setJobs(sampleJobs(techIds));
    getSupabase().then(async (sb) => {
      if (!sb) return;
      const { data } = await sb.from('bookings').select('*').in('tech_id', linked).neq('status', 'cancelled').order('date');
      setJobs(((data as Parameters<typeof fromRow>[0][] | null) ?? []).map(fromRow));
    });
    // techIds follows `linked`; listing it would refetch on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview, linked]);

  const open = jobs.filter((j) => j.status === 'upcoming');
  const done = jobs.filter((j) => j.status === 'completed');
  const stats = [
    { icon: UsersRound, label: t('shop.statTechs'), value: String(techIds.length) },
    { icon: Briefcase, label: t('shop.statUpcoming'), value: String(open.length) },
    { icon: CheckCircle2, label: t('shop.statDone'), value: String(done.length) },
    { icon: Wallet, label: t('shop.statValue'), value: omr(done.reduce((n, j) => n + j.total, 0)) },
  ];
  const sorted = [...open, ...done.reverse()];

  return (
    <>
      <Seo title={t('shop.title')} description={t('shop.sub')} noindex />
      <PageHero title={t('shop.title')} sub={t('shop.sub')} crumbs={[{ label: t('shop.title') }]} compact />
      <div className="container-x space-y-6 py-10" data-shop-dashboard>
        {(!isShop || preview) && (
          <p className="flex items-start gap-2 rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm" role="status">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              {isShop ? t('shop.noTechs') : t('shop.previewNote')}{' '}
              {!isShop && (
                <Link to="/signup" className="font-semibold">
                  {t('shop.signupLink')}
                </Link>
              )}
            </span>
          </p>
        )}

        <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0 md:grid-cols-4">
          {stats.map((s) => (
            <li key={s.label} className="card p-4">
              <s.icon className="size-5 text-brand-700 [:root[data-theme=dark]_&]:text-brand-900" aria-hidden="true" />
              <p className="mt-2 font-heading text-2xl font-extrabold text-heading">{s.value}</p>
              <p className="text-sm text-muted">{s.label}</p>
            </li>
          ))}
        </ul>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Store className="size-5" aria-hidden="true" />
              {t('shop.techs')}
            </h2>
            <ul className="m-0 mt-4 list-none space-y-3 p-0">
              {techIds.map((id) => {
                const tech = getTechnician(id);
                if (!tech) return null;
                return (
                  <li key={id} className="flex items-center gap-3">
                    <Avatar name={loc(tech.name)} tone={tech.tone} gender={tech.gender} size={44} />
                    <div className="min-w-0">
                      <Link to={`/technicians/${id}`} className="font-semibold">
                        {loc(tech.name)}
                      </Link>
                      <p className="text-xs text-muted">
                        {tech.skills.length} {t('shop.skills')}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
            <h3 className="mt-6 font-bold">{t('shop.howTitle')}</h3>
            <ol className="mt-2 space-y-1 ps-5 text-sm text-muted">
              <li>{t('shop.how1')}</li>
              <li>{t('shop.how2')}</li>
              <li>{t('shop.how3')}</li>
            </ol>
            <ExternalButton
              href={whatsappLink(t('shop.waMessage', { name: user?.name ?? '' }))}
              variant="secondary"
              className="mt-4 w-full"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              {t('shop.contact')}
            </ExternalButton>
          </section>

          <section className="card min-w-0 p-5">
            <h2 className="text-lg font-bold">{t('shop.jobs')}</h2>
            {sorted.length === 0 ? (
              <EmptyState icon={<Briefcase className="size-7" />} title={t('shop.empty')} />
            ) : (
              <ul className="m-0 mt-4 list-none space-y-3 p-0">
                {sorted.map((j) => {
                  const svc = getBookable(j.slug);
                  const tech = getTechnician(j.techId);
                  const st = stageOf(j);
                  return (
                    <li key={j.id} className="rounded-xl border border-line p-3" data-shop-job>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold">{svc ? loc(svc.title) : j.slug}</p>
                        <Badge tone={TONE[st]}>{t(`bookings.stages.${st}`)}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-muted">
                        {formatDate(j.date, lang)} · {formatSlot(j.slot, lang)} · {tech ? loc(tech.name) : ''}
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {omr(j.total)} {j.sample && <span className="text-xs font-normal text-muted">({t('shop.sample')})</span>}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
