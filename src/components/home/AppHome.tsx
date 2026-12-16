import { Link } from 'react-router-dom';
import { CalendarClock, ChevronRight, Clapperboard, Compass, LayoutGrid, MessageCircle, Sparkles, Star } from 'lucide-react';
import { useI18n } from '../../i18n';
import { HeroSearch } from './HeroSearch';
import { ServiceArt } from '../service/ServiceArt';
import { PackageBanner } from '../service/PackageBanner';
import { Avatar } from '../technician/Avatar';
import { visibleServices, getBookable } from '../../data/services';
import { activeTechnicians, getTechnician, rankTechnicians } from '../../data/technicians';
import { useBooking } from '../booking/BookingContext';
import { useAuth } from '../auth/AuthContext';
import { startTour } from '../../data/tour';
import { formatDate, formatSlot } from '../../lib/format';
import { whatsappLink } from '../../lib/whatsapp';

/** Hour of the day in Oman, for the greeting. */
const omanHour = () =>
  Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Muscat' }).format(new Date()));

/**
 * The home screen of the installed app (as in the Smart Plant Pot app): a greeting, search, quick services, the
 * next visit, tools, top technicians and help — no marketing sections, everything one tap away.
 */
export function AppHome() {
  const { t, loc, omr, lang } = useI18n();
  const { bookings } = useBooking();
  const { user } = useAuth();
  const h = omanHour();
  const greet = t(h < 12 ? 'install.home.morning' : h < 17 ? 'install.home.afternoon' : 'install.home.evening');
  const next = bookings
    .filter((b) => b.status === 'upcoming')
    .sort((a, b) => `${a.date}${a.slot}`.localeCompare(`${b.date}${b.slot}`))[0];
  const nextItem = next && getBookable(next.slug);
  const nextTech = next && getTechnician(next.techId);
  const techs = rankTechnicians(activeTechnicians()).slice(0, 6);
  const Arrow = () => <ChevronRight className="flip-rtl size-4 shrink-0 text-muted" aria-hidden="true" />;

  return (
    <div className="app-home container-x pt-4 pb-6" data-app-home>
      <header className="mb-4">
        <p className="text-sm font-semibold text-muted">
          {greet}
          {user ? `${lang === 'ar' ? '، ' : ', '}${user.name.split(' ')[0]}` : ''} 👋
        </p>
        <h1 id="hero-title" className="mt-1 text-[1.65rem] leading-tight font-extrabold">
          {t('install.home.hello')}
        </h1>
      </header>
      <div className="app-search" data-hero-sub>
        <HeroSearch />
      </div>

      <section className="mt-6" aria-labelledby="app-quick">
        <div className="app-row-head">
          <h2 id="app-quick">{t('install.home.quick')}</h2>
          <Link to="/services">{t('install.home.all')}</Link>
        </div>
        <ul className="app-quick">
          {visibleServices().map((s) => (
            <li key={s.slug}>
              <Link to={`/services/${s.slug}`} data-service={s.slug}>
                <ServiceArt slug={s.slug} className="app-quick-art" />
                <span className="app-quick-name">{loc(s.title)}</span>
                <span className="app-quick-price">{omr(s.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6" aria-labelledby="app-next">
        <h2 id="app-next" className="app-h2">
          {t('install.home.next')}
        </h2>
        {next && nextItem && nextTech ? (
          <Link to="/bookings" className="app-card flex items-center gap-3">
            <span className="app-ic bg-brand-100 text-brand-700">
              <CalendarClock className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block truncate">{loc(nextItem.title)}</b>
              <small className="block text-muted">
                {formatDate(next.date, lang, { weekday: 'short', day: 'numeric', month: 'short' })} ·{' '}
                {formatSlot(next.slot, lang)} · {loc(nextTech.name)}
              </small>
            </span>
            <Arrow />
          </Link>
        ) : (
          <Link to="/services" className="app-card flex items-center gap-3">
            <span className="app-ic bg-brand-100 text-brand-700">
              <LayoutGrid className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block">{t('install.home.noNext')}</b>
              <small className="block text-muted">{t('install.home.noNextSub')}</small>
            </span>
            <Arrow />
          </Link>
        )}
      </section>

      <div className="mt-6">
        <PackageBanner compact />
      </div>

      <section className="mt-6" aria-labelledby="app-tools">
        <h2 id="app-tools" className="app-h2">
          {t('install.home.tools')}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Link to="/explore" className="app-tile" data-explore-start>
            <Compass className="size-6 text-brand-700" aria-hidden="true" />
            <b>{t('nav.exploreShort')}</b>
          </Link>
          <button type="button" className="app-tile" onClick={startTour} data-tour-start>
            <Clapperboard className="size-6 text-[#22b573]" aria-hidden="true" />
            <b>{t('tour.start')}</b>
          </button>
          <Link to="/canvas" className="app-tile col-span-2 sm:col-span-1">
            <Sparkles className="size-6 text-gold" aria-hidden="true" />
            <b>{t('nav.canvas')}</b>
          </Link>
        </div>
      </section>

      <section className="mt-6" aria-labelledby="app-techs">
        <div className="app-row-head">
          <h2 id="app-techs">{t('install.home.techs')}</h2>
          <Link to="/technicians">{t('common.seeAll')}</Link>
        </div>
        <ul className="app-techs">
          {techs.map((x) => (
            <li key={x.id}>
              <Link to={`/technicians/${x.id}`} data-tech={x.id}>
                <Avatar name={loc(x.name)} tone={x.tone} gender={x.gender} size={56} />
                <b>{loc(x.name).split(' ')[0]}</b>
                <small>
                  <Star className="size-3 fill-gold text-gold" aria-hidden="true" /> {x.rating}
                </small>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="app-card mt-6" aria-labelledby="app-help">
        <h2 id="app-help" className="font-bold">
          {t('install.home.help')}
        </h2>
        <p className="mt-1 text-sm text-muted">{t('install.home.helpSub')}</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn btn-primary btn-sm justify-center"
            onClick={() => window.dispatchEvent(new CustomEvent('mansoor-open-chat'))}
          >
            <Sparkles className="size-4" aria-hidden="true" />
            {t('install.home.ask')}
          </button>
          <a
            className="btn btn-secondary btn-sm justify-center"
            href={whatsappLink(t('install.home.hello'))}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            WhatsApp
          </a>
        </div>
      </section>
    </div>
  );
}
