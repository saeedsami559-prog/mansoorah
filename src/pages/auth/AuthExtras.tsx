import { Link } from 'react-router-dom';
import { CheckCircle2, Clapperboard, Home, MessageCircle } from 'lucide-react';
import { useI18n } from '../../i18n';
import { startTour } from '../../data/tour';
import { visibleServices } from '../../data/services';
import { REGIONS } from '../../data/regions';
import { track } from '../../lib/track';

/**
 * Under the sign-in card (like the Smart Plant Pot's landing): what a visitor can try without an account, why an
 * account helps, and a few honest numbers taken from the site's own data.
 */
export function AuthExtras() {
  const { t } = useI18n();
  const tile =
    'card card-hover flex h-full cursor-pointer items-start gap-4 p-5 text-start text-ink no-underline transition-transform hover:-translate-y-0.5';
  const icon = 'grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700';
  const stats = [
    { n: visibleServices().length, label: t('auth.extra.s1') },
    { n: REGIONS.length, label: t('auth.extra.s2') },
    { n: '✓', label: t('auth.extra.s3') },
  ];
  return (
    <section className="mt-10" aria-labelledby="auth-extra-title" data-auth-extras>
      <p className="text-sm font-semibold text-[#B8892F]">— {t('auth.extra.eyebrow')}</p>
      <h2 id="auth-extra-title" className="mt-1 text-2xl font-extrabold">
        {t('auth.extra.title')}
      </h2>
      <p className="mt-1 max-w-2xl text-muted">{t('auth.extra.sub')}</p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <button
          type="button"
          className={tile}
          onClick={() => {
            track('tour_start', { from: 'login-extras' });
            startTour();
          }}
        >
          <span className={icon} aria-hidden="true">
            <Clapperboard className="size-6" />
          </span>
          <span>
            <span className="block font-bold">🎬 {t('auth.extra.tourT')}</span>
            <span className="mt-1 block text-sm text-muted">{t('auth.extra.tourD')}</span>
          </span>
        </button>
        <Link to="/explore" className={tile}>
          <span className={icon} aria-hidden="true">
            <Home className="size-6" />
          </span>
          <span>
            <span className="block font-bold">{t('auth.extra.exploreT')}</span>
            <span className="mt-1 block text-sm text-muted">{t('auth.extra.exploreD')}</span>
          </span>
        </Link>
        <button type="button" className={tile} onClick={() => window.dispatchEvent(new Event('mansoor-open-chat'))}>
          <span className={icon} aria-hidden="true">
            <MessageCircle className="size-6" />
          </span>
          <span>
            <span className="block font-bold">{t('auth.extra.askT')}</span>
            <span className="mt-1 block text-sm text-muted">{t('auth.extra.askD')}</span>
          </span>
        </button>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-6">
          <h3 className="text-lg font-bold">{t('auth.extra.why')}</h3>
          <ul className="mt-3 grid list-none gap-3 p-0 sm:grid-cols-2">
            {(['w1', 'w2', 'w3', 'w4'] as const).map((k) => (
              <li key={k} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                {t(`auth.extra.${k}`)}
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-6">
          <h3 className="text-lg font-bold">{t('auth.extra.stats')}</h3>
          <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl bg-surface-2 p-3">
                <dt className="sr-only">{s.label}</dt>
                <dd className="m-0 text-2xl font-extrabold text-brand-700 [:root[data-theme=dark]_&]:text-[#8FC3FF]">{s.n}</dd>
                <dd className="m-0 mt-1 text-xs text-muted">{s.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <p className="mt-4 text-xs text-muted">{t('auth.extra.demo')}</p>
    </section>
  );
}
