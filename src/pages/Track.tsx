import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Home as HomeIcon, Map as MapIcon, MapPin, MessageCircle, Navigation, PenLine, Play, RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { Badge, ButtonLink, EmptyState, ExternalButton } from '../components/ui/primitives';
import { Avatar } from '../components/technician/Avatar';
import { StageTracker } from '../components/booking/StageTracker';
import { useBooking } from '../components/booking/BookingContext';
import { sampleBookings, stageOf, type Booking } from '../lib/bookings';
import { getBookable } from '../data/services';
import { getTechnician } from '../data/technicians';
import { formatDate, formatSlot } from '../lib/format';
import { whatsappLink } from '../lib/whatsapp';
import { notify } from '../lib/notify';
import { track } from '../lib/track';

const RealMap = lazy(() => import('../components/booking/RealMap'));

/** A simulated trip: the whole route takes this long on screen, standing for an ~18 minute drive. */
const SIM_MS = 40_000;
const TRIP_MIN = 18;
const TRIP_KM = 12.4;
// Stylised route through town streets (viewBox 400×260).
const ROUTE = 'M40 214 L40 170 L120 170 L120 120 L205 120 L205 150 L285 150 L285 92 L352 92 L352 60';

/** Live tracking of the technician's trip, like a delivery app (simulated for the prototype). */
export default function Track() {
  const { id } = useParams();
  const { t, loc, lang } = useI18n();
  const { getBooking } = useBooking();
  const sample = id === 'sample';
  const booking: Booking | undefined = sample ? sampleBookings()[0] : getBooking(id);
  const [progress, setProgress] = useState(0);
  const [running, setRunning] = useState(false);
  const pathRef = useRef<SVGPathElement>(null);
  const [dot, setDot] = useState({ x: 40, y: 214 });
  const [mode, setMode] = useState<'real' | 'drawn'>(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'drawn' : 'real',
  );
  const stage = booking ? stageOf(booking) : 'requested';
  const onWay = stage === 'on_the_way' || running || progress > 0;

  const start = () => {
    setProgress(0);
    setRunning(true);
    track('track_simulate', { id: booking?.id ?? '' });
  };

  // The sample (used in the judges' tour) and real "on the way" visits start moving on their own.
  useEffect(() => {
    if (!booking) return;
    if (sample || booking.stage === 'on_the_way') setRunning(true);
  }, [booking?.id, booking?.stage, sample]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!running) return;
    const begin = performance.now() - progress * SIM_MS;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - begin) / SIM_MS);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        setRunning(false);
        void notify('Mansoorah', t('notify.arrived'), booking ? `track/${booking.id}` : 'bookings');
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = pathRef.current;
    if (!el || mode !== 'drawn') return;
    const pt = el.getPointAtLength(el.getTotalLength() * progress);
    setDot({ x: pt.x, y: pt.y });
  }, [progress, mode]);

  const seo = <Seo title={t('meta.track.title')} description={t('meta.track.description')} noindex />;
  const item = booking && getBookable(booking.slug);
  const tech = booking && getTechnician(booking.techId);
  if (!booking || !item || !tech) {
    return (
      <>
        {seo}
        <PageHero
          title={t('track.title')}
          crumbs={[{ label: t('nav.bookings'), to: '/bookings' }, { label: t('track.title') }]}
          compact
        />
        <div className="container-x py-12">
          <EmptyState
            icon={<MapPin className="size-7" />}
            title={t('track.notFound')}
            action={<ButtonLink to="/bookings">{t('track.back')}</ButtonLink>}
          />
        </div>
      </>
    );
  }

  const arrived = progress >= 1;
  const mins = Math.max(1, Math.ceil((1 - progress) * TRIP_MIN));
  const km = ((1 - progress) * TRIP_KM).toFixed(1);
  const status =
    booking.status === 'cancelled'
      ? t('track.cancelled')
      : booking.status === 'completed'
        ? t('track.done')
        : arrived
          ? t('track.arrived')
          : onWay
            ? t('track.eta', { n: mins })
            : t('track.waiting');

  return (
    <>
      {seo}
      <PageHero
        title={t('track.title')}
        sub={t('track.sub')}
        crumbs={[{ label: t('nav.bookings'), to: '/bookings' }, { label: t('track.title') }]}
        compact
      />
      <section className="container-x grid gap-6 py-10 lg:grid-cols-[1.4fr_1fr]">
        <div className="card overflow-hidden" data-track-map>
          <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
            <div className="flex gap-1" role="group" aria-label={t('track.mapMode')}>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'real' ? 'btn-primary' : 'btn-ghost'}`}
                aria-pressed={mode === 'real'}
                onClick={() => setMode('real')}
                data-map-real
              >
                <MapIcon className="size-4" aria-hidden="true" />
                {t('track.mapReal')}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${mode === 'drawn' ? 'btn-primary' : 'btn-ghost'}`}
                aria-pressed={mode === 'drawn'}
                onClick={() => setMode('drawn')}
                data-map-drawn
              >
                <PenLine className="size-4" aria-hidden="true" />
                {t('track.mapDrawn')}
              </button>
            </div>
            {mode === 'real' && <span className="text-xs text-muted">{t('track.mapArea')}</span>}
          </div>
          {mode === 'real' ? (
            <Suspense fallback={<div className="h-[320px] bg-surface-2 sm:h-[380px]" />}>
              <RealMap progress={progress} label={t('track.map')} onFail={() => setMode('drawn')} />
            </Suspense>
          ) : (
            <svg viewBox="0 0 400 260" className="track-map block h-auto w-full" role="img" aria-label={t('track.map')}>
              <rect width="400" height="260" className="tm-land" />
              <path d="M0 0 H400 V34 C330 52 270 22 200 40 C130 58 70 30 0 48 Z" className="tm-sea" />
              {[70, 120, 170, 220].map((y) => (
                <line key={`h${y}`} x1="0" x2="400" y1={y} y2={y} className="tm-street" />
              ))}
              {[40, 120, 205, 285, 352].map((x) => (
                <line key={`v${x}`} x1={x} x2={x} y1="40" y2="260" className="tm-street" />
              ))}
              <rect x="140" y="182" width="48" height="30" rx="6" className="tm-block" />
              <rect x="300" y="170" width="70" height="40" rx="6" className="tm-block" />
              <rect x="60" y="80" width="44" height="28" rx="6" className="tm-block" />
              <circle cx="245" cy="200" r="22" className="tm-park" />
              <path ref={pathRef} d={ROUTE} className="tm-route" />
              <path d={ROUTE} className="tm-route-done" pathLength={1} strokeDasharray={`${progress} 1`} />
              <g transform="translate(352 60)">
                <circle r="15" className="tm-home-ring" />
                <circle r="10" className="tm-home" />
              </g>
              <g transform={`translate(${dot.x} ${dot.y})`} data-track-dot>
                {running && <circle r="16" className="tm-pulse" />}
                <circle r="9" className="tm-tech" />
              </g>
            </svg>
          )}
          <div className="flex flex-wrap items-center gap-4 border-t border-line px-4 py-3 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-full bg-brand-500" aria-hidden="true" /> {t('track.tech')}
            </span>
            <span className="flex items-center gap-1.5">
              <HomeIcon className="size-3.5 text-gold" aria-hidden="true" /> {t('track.home')}
            </span>
            <span className="ms-auto">{t('track.simNote')}</span>
          </div>
        </div>

        <div className="card space-y-4 p-5" data-track-panel>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={arrived ? 'success' : onWay ? 'gold' : 'brand'}>
              <Navigation className="size-3.5" aria-hidden="true" />
              {arrived ? t('track.arrived') : onWay ? t('track.onWay') : t(`bookings.stages.${stage}`)}
            </Badge>
            <span className="text-xs font-semibold text-muted" dir="ltr">
              {booking.id}
            </span>
            {booking.sample && <Badge tone="neutral">{t('bookings.sampleNote')}</Badge>}
          </div>
          <p className="font-heading text-2xl font-extrabold text-heading" aria-live="polite" data-track-status>
            {status}
          </p>
          {onWay && !arrived && <p className="text-sm text-muted">{t('track.distance', { km })}</p>}
          <div className="flex items-center gap-3 rounded-xl bg-surface-2 p-3">
            <Avatar name={loc(tech.name)} tone={tech.tone} gender={tech.gender} size={44} />
            <div className="min-w-0">
              <p className="font-bold">{loc(tech.name)}</p>
              <p className="text-sm text-muted">{loc(item.title)}</p>
              <p className="text-xs text-muted">
                {formatDate(booking.date, lang)} · <span dir="ltr">{formatSlot(booking.slot, lang)}</span>
              </p>
            </div>
          </div>
          {booking.status !== 'cancelled' && (
            <StageTracker booking={running || arrived ? { ...booking, stage: 'on_the_way' } : booking} />
          )}
          <div className="flex flex-wrap gap-2">
            {booking.status === 'upcoming' && (
              <button type="button" className="btn btn-primary btn-sm" onClick={start} disabled={running} data-track-start>
                {progress > 0 ? (
                  <RotateCcw className="size-4" aria-hidden="true" />
                ) : (
                  <Play className="size-4" aria-hidden="true" />
                )}
                {progress > 0 ? t('track.replay') : t('track.start')}
              </button>
            )}
            <ExternalButton
              href={whatsappLink(t('bookings.waMessage', { id: booking.id, service: loc(item.title) }))}
              variant="secondary"
              size="sm"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              {t('track.support')}
            </ExternalButton>
            <ButtonLink to="/bookings" variant="ghost" size="sm">
              {t('track.back')}
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
