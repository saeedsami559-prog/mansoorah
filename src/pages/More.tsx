import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SearchX } from 'lucide-react';
import { useI18n, type TKey } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { EmptyState } from '../components/ui/primitives';
import { useAuth } from '../components/auth/AuthContext';
import { SITE_PAGES } from '../data/sitePages';
import { tabPaths } from '../components/layout/BottomTabs';
import { canOpen } from '../lib/access';
import { useInstall } from '../lib/install';

export default function More() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { app } = useInstall();
  const inTabs = tabPaths(user?.role, app);
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const groups = SITE_PAGES.map((g) => ({
    ...g,
    pages: g.pages.filter(
      (p) =>
        (!p.role || user?.role === p.role) &&
        !inTabs.has(p.to) &&
        canOpen(p.to, user?.role ?? 'guest') &&
        (!needle || `${t(p.label)} ${t(`more.d.${p.id}` as TKey)}`.toLowerCase().includes(needle)),
    ),
  })).filter((g) => g.pages.length);

  return (
    <>
      <Seo title={t('meta.more.title')} description={t('meta.more.description')} />
      <PageHero title={t('more.title')} sub={t('more.sub')} crumbs={[{ label: t('more.title') }]}>
        <div className="relative mt-8 max-w-xl">
          <label htmlFor="more-search" className="sr-only">
            {t('more.search')}
          </label>
          <Search
            className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id="more-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('more.search')}
            className="input !min-h-14 !rounded-2xl !border-transparent !ps-12 shadow-lg"
          />
        </div>
      </PageHero>
      <div className="container-x space-y-10 py-10 lg:py-12" data-more aria-live="polite">
        {groups.length === 0 && <EmptyState icon={<SearchX className="size-7" />} title={t('more.empty')} />}
        {groups.map((g) => (
          <section key={g.group} aria-labelledby={`more-${g.group}`}>
            <h2 id={`more-${g.group}`} className="mb-4 text-xl font-extrabold">
              {t(`more.groups.${g.group}` as TKey)}
            </h2>
            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
              {g.pages.map((p) => (
                <li key={p.id}>
                  <Link
                    to={p.to}
                    className="card flex h-full items-start gap-4 p-4 no-underline transition-colors hover:border-brand-500"
                    data-more-link={p.id}
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700 [:root[data-theme=dark]_&]:text-brand-900">
                      <p.icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-bold text-heading">{t(p.label)}</span>
                      <span className="mt-0.5 block text-sm text-muted">{t(`more.d.${p.id}` as TKey)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
