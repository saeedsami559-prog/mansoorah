import { useState } from 'react';
import {
  RotateCcw,
  Bell,
  BellRing,
  CalendarClock,
  CalendarX2,
  CheckCircle2,
  ClipboardList,
  FileText,
  MessageCircle,
  Navigation,
  Star,
  XCircle,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { Tabs } from '../components/ui/Tabs';
import { Modal } from '../components/ui/Modal';
import { Badge, Button, ButtonLink, EmptyState, ExternalButton } from '../components/ui/primitives';
import { Avatar } from '../components/technician/Avatar';
import { ServiceArt } from '../components/service/ServiceArt';
import { useBooking } from '../components/booking/BookingContext';
import { StageTracker } from '../components/booking/StageTracker';
import { useAuth } from '../components/auth/AuthContext';
import { useToast } from '../components/ui/Toast';
import { byStatus, type Booking, type BookingStatus } from '../lib/bookings';
import { getBookable } from '../data/services';
import { getTechnician } from '../data/technicians';
import { formatDate, formatSlot } from '../lib/format';
import { canCancelFree } from '../lib/slots';
import { whatsappLink } from '../lib/whatsapp';
import { toISODate } from '../lib/dates';
import { RULES } from '../config/site';
import { track } from '../lib/track';
import { CalendarButtons } from '../components/booking/CalendarButtons';
import { enableNotify, notify, useNotifyState } from '../lib/notify';

/** Turn booking alerts on for this device. */
function AlertsCard() {
  const { t } = useI18n();
  const state = useNotifyState();
  return (
    <div className="card mb-6 flex flex-wrap items-center gap-4 p-4" data-alerts={state}>
      <span className="grid size-10 place-items-center rounded-xl bg-brand-100 text-brand-700">
        {state === 'on' ? <BellRing className="size-5" aria-hidden="true" /> : <Bell className="size-5" aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-bold">{t('notify.title')}</p>
        <p className="text-sm text-muted">
          {state === 'unsupported'
            ? t('notify.unsupported')
            : state === 'denied'
              ? t('notify.denied')
              : state === 'on'
                ? t('notify.note')
                : t('notify.sub')}
        </p>
      </div>
      {state === 'off' && (
        <Button
          size="sm"
          onClick={() =>
            void enableNotify().then((s) => {
              if (s === 'on') void notify('Mansoorah', t('notify.testBody'));
            })
          }
          data-alerts-on
        >
          <Bell className="size-4" aria-hidden="true" />
          {t('notify.on')}
        </Button>
      )}
      {state === 'on' && (
        <Button variant="secondary" size="sm" onClick={() => void notify('Mansoorah', t('notify.testBody'))}>
          <BellRing className="size-4" aria-hidden="true" />
          {t('notify.test')}
        </Button>
      )}
    </div>
  );
}

const STATUS_TONE = { upcoming: 'brand', completed: 'success', cancelled: 'danger' } as const;
const STATUS_ICON = { upcoming: CalendarClock, completed: CheckCircle2, cancelled: XCircle } as const;

function BookingCard({
  b,
  onCancel,
  onComplete,
}: {
  b: Booking;
  onCancel: (b: Booking) => void;
  onComplete?: (b: Booking) => void;
}) {
  const { t, loc, lang, omr } = useI18n();
  const item = getBookable(b.slug);
  const tech = getTechnician(b.techId);
  if (!item || !tech) return null;
  const Icon = STATUS_ICON[b.status];
  return (
    <article className="card flex flex-col gap-4 p-4 sm:flex-row sm:p-5" data-booking={b.id}>
      <ServiceArt
        slug={item.isPackage ? 'package' : item.slug}
        className="h-28 w-full shrink-0 rounded-xl object-cover sm:h-24 sm:w-36"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={STATUS_TONE[b.status]}>
            <Icon className="size-3.5" aria-hidden="true" />
            {t(`bookings.status.${b.status}`)}
          </Badge>
          <span className="text-xs font-semibold text-muted" dir="ltr">
            {b.id}
          </span>
          {b.sample && <Badge tone="neutral">{t('bookings.sampleNote')}</Badge>}
        </div>
        <h3 className="mt-2 text-lg font-bold">{loc(item.title)}</h3>
        <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <span className="flex items-center gap-2">
            <Avatar name={loc(tech.name)} tone={tech.tone} gender={tech.gender} size={26} />
            {loc(tech.name)}
          </span>
          <span className="flex items-center gap-1.5 text-muted">
            <CalendarClock className="size-4" aria-hidden="true" />
            {formatDate(b.date, lang)} · <span dir="ltr">{formatSlot(b.slot, lang)}</span>
          </span>
          <span className="font-semibold">
            {t('bookings.total')}: {omr(b.total)}
          </span>
        </div>
        {b.status !== 'cancelled' && <StageTracker booking={b} />}
        {b.rating && (
          <p className="mt-2 flex items-center gap-1 text-sm font-semibold text-gold-ink">
            <Star className="size-4 text-gold" fill="currentColor" strokeWidth={0} aria-hidden="true" />
            {t('bookings.rated', { n: b.rating.stars })}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {b.status === 'upcoming' && (
            <>
              <ButtonLink to={`/track/${b.id}`} size="sm" data-track-link>
                <Navigation className="size-4" aria-hidden="true" />
                {t('track.button')}
              </ButtonLink>
              <ButtonLink to={`/book/${b.slug}?reschedule=${b.id}`} variant="secondary" size="sm">
                <CalendarClock className="size-4" aria-hidden="true" />
                {t('bookings.reschedule')}
              </ButtonLink>
              <Button variant="danger" size="sm" onClick={() => onCancel(b)}>
                <CalendarX2 className="size-4" aria-hidden="true" />
                {t('bookings.cancel')}
              </Button>
              {onComplete && (
                <Button variant="ghost" size="sm" onClick={() => onComplete(b)}>
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  {t('bookings.simulate')}
                </Button>
              )}
            </>
          )}
          {b.status !== 'upcoming' && (
            <ButtonLink to={`/book/${b.slug}?tech=${b.techId}`} variant="secondary" size="sm" data-book-again>
              <RotateCcw className="size-4" aria-hidden="true" />
              {t('bookings.bookAgain')}
            </ButtonLink>
          )}
          {b.status === 'completed' && !b.rating && (
            <ButtonLink to={`/rate/${b.id}`} size="sm">
              <Star className="size-4" aria-hidden="true" />
              {t('bookings.rate')}
            </ButtonLink>
          )}
          {b.status !== 'cancelled' && (
            <ButtonLink to={`/invoice/${b.id}`} variant="secondary" size="sm" data-invoice-link>
              <FileText className="size-4" aria-hidden="true" />
              {t('invoice.button')}
            </ButtonLink>
          )}
          <ExternalButton
            href={whatsappLink(t('bookings.waMessage', { id: b.id, service: loc(item.title) }))}
            variant="secondary"
            size="sm"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            {t('bookings.support')}
          </ExternalButton>
        </div>
        {b.status === 'upcoming' && (
          <div className="mt-2">
            <CalendarButtons booking={b} />
          </div>
        )}
      </div>
    </article>
  );
}

export default function MyBookings() {
  const { t } = useI18n();
  const { bookings, updateBooking, syncing } = useBooking();
  const { live, user, loading } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<BookingStatus>('upcoming');
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const list = byStatus(bookings, tab);

  const tabs = (['upcoming', 'completed', 'cancelled'] as const).map((id) => ({
    id,
    label: t(`bookings.tabs.${id}`),
    count: byStatus(bookings, id).length,
  }));
  const free = cancelling ? canCancelFree(cancelling.date, cancelling.slot, RULES.freeCancellationHours) : true;

  return (
    <>
      <Seo title={t('meta.bookings.title')} description={t('meta.bookings.description')} noindex />
      <PageHero
        title={t('bookings.title')}
        sub={live ? t('bookings.subLive') : t('bookings.sub')}
        crumbs={[{ label: t('nav.bookings') }]}
        compact
      />
      <section className="container-x py-10">
        <AlertsCard />
        <Tabs tabs={tabs} value={tab} onChange={setTab} label={t('bookings.title')} idBase="bk" />
        <div id="bk-panel" role="tabpanel" aria-labelledby={`bk-tab-${tab}`} className="mt-6">
          {live && !loading && !user ? (
            <EmptyState
              icon={<ClipboardList className="size-7" />}
              title={t('bookings.loginTitle')}
              text={t('bookings.loginText')}
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <ButtonLink to="/login?next=%2Fbookings">{t('nav.login')}</ButtonLink>
                  <ButtonLink to="/signup?next=%2Fbookings" variant="secondary">
                    {t('auth.signupLink')}
                  </ButtonLink>
                </div>
              }
            />
          ) : live && (loading || syncing) ? (
            <p className="py-10 text-center text-muted" role="status">
              {t('common.loading')}
            </p>
          ) : list.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="size-7" />}
              title={t(`bookings.empty.${tab}`)}
              action={<ButtonLink to="/services">{t('bookings.emptyCta')}</ButtonLink>}
            />
          ) : (
            <ul className="m-0 grid list-none gap-4 p-0">
              {list.map((b) => (
                <li key={b.id}>
                  <BookingCard
                    b={b}
                    onCancel={setCancelling}
                    onComplete={
                      live
                        ? undefined
                        : (x) => {
                            void updateBooking(x.id, { status: 'completed', completedAt: toISODate(new Date()) });
                            toast(t('bookings.completedToast', { id: x.id }));
                            track('booking_completed_demo', { id: x.id });
                            setTab('completed');
                          }
                    }
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <Modal open={!!cancelling} onClose={() => setCancelling(null)} title={t('bookings.cancelTitle')}>
        <p className={`rounded-xl p-3 text-sm ${free ? 'bg-success-bg text-success-ink' : 'bg-warning-bg text-warning'}`}>
          {free ? t('bookings.cancelFree') : t('bookings.cancelLate')}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setCancelling(null)}>
            {t('bookings.keep')}
          </Button>
          <Button
            variant="danger"
            onClick={async () => {
              if (!cancelling) return;
              if (!(await updateBooking(cancelling.id, { status: 'cancelled' }))) {
                toast(t('bookings.updateError'), 'info');
                setCancelling(null);
                return;
              }
              toast(t('bookings.cancelled', { id: cancelling.id }), 'info');
              track('booking_cancelled', { id: cancelling.id, free });
              setCancelling(null);
            }}
          >
            {t('bookings.cancelConfirm')}
          </Button>
        </div>
      </Modal>
    </>
  );
}
