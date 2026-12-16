import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CircleDollarSign,
  HeartHandshake,
  Lock,
  MessageCircle,
  Search,
  SearchX,
  ShieldCheck,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { Accordion } from '../components/ui/Accordion';
import { TopicTabs, useHashTab } from '../components/ui/TopicTabs';
import { EmptyState, ExternalButton } from '../components/ui/primitives';
import { FAQ_GROUPS, ALL_FAQS } from '../data/faqs';
import { whatsappLink } from '../lib/whatsapp';

const ICONS: Record<string, LucideIcon> = {
  booking: CalendarCheck,
  pricing: CircleDollarSign,
  safety: ShieldCheck,
  warranty: HeartHandshake,
  technicians: Wrench,
  privacy: Lock,
};

export default function Faq() {
  const { t, loc } = useI18n();
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return FAQ_GROUPS;
    return FAQ_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter((f) => `${loc(f.q)} ${loc(f.a)}`.toLowerCase().includes(needle)),
    })).filter((g) => g.items.length);
  }, [q, loc]);
  const { tab, choose, panel } = useHashTab(FAQ_GROUPS.map((g) => g.id));
  const searching = q.trim().length > 0;
  const shown = searching ? groups : FAQ_GROUPS.filter((g) => g.id === tab);
  const idx = FAQ_GROUPS.findIndex((g) => g.id === tab);
  const next = FAQ_GROUPS[(idx + 1) % FAQ_GROUPS.length];
  const found = groups.reduce((n, g) => n + g.items.length, 0);
  const counts = new Map(groups.map((g) => [g.id, g.items.length]));
  return (
    <>
      <Seo
        title={t('meta.faq.title')}
        description={t('meta.faq.description')}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: ALL_FAQS.map((f) => ({
            '@type': 'Question',
            name: loc(f.q),
            acceptedAnswer: { '@type': 'Answer', text: loc(f.a) },
          })),
        }}
      />
      <PageHero title={t('faq.title')} sub={t('faq.sub')} crumbs={[{ label: t('faq.title') }]}>
        <div className="relative mt-8 max-w-xl">
          <label htmlFor="faq-search" className="sr-only">
            {t('faq.searchLabel')}
          </label>
          <Search
            className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id="faq-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('faq.searchPh')}
            className="input !min-h-14 !rounded-2xl !border-transparent !ps-12 shadow-lg"
          />
        </div>
      </PageHero>
      <div className="container-x grid gap-8 py-10 lg:grid-cols-[260px_1fr] lg:gap-10 lg:py-12">
        <div className="min-w-0">
          <TopicTabs
            items={FAQ_GROUPS.map((g) => ({
              id: g.id,
              label: loc(g.title),
              icon: ICONS[g.id],
              count: searching ? (counts.get(g.id) ?? 0) : g.items.length,
            }))}
            active={searching ? '' : tab}
            onChange={(id) => {
              setQ('');
              choose(id);
            }}
            label={t('common.topics')}
            panelId="faq-panel"
          />
        </div>
        <div
          ref={panel}
          id="faq-panel"
          role="tabpanel"
          aria-labelledby={searching ? undefined : `tab-${tab}`}
          className="how-panel min-w-0 scroll-mt-28 space-y-10"
          aria-live="polite"
          key={searching ? 'search' : tab}
          data-faq-panel={searching ? 'search' : tab}
        >
          {searching && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold">{t('faq.results', { n: found })}</p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setQ('')}>
                <X className="size-4" aria-hidden="true" />
                {t('faq.clear')}
              </button>
            </div>
          )}
          {shown.length === 0 && <EmptyState icon={<SearchX className="size-7" />} title={t('faq.empty')} />}
          {shown.map((g) => {
            const Icon = ICONS[g.id] ?? MessageCircle;
            return (
              <section key={g.id} id={`faq-${g.id}`} className="scroll-mt-28" aria-labelledby={`faq-${g.id}-h`}>
                <h2 id={`faq-${g.id}-h`} className="mb-4 flex items-center gap-3 text-2xl font-extrabold">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700 [:root[data-theme=dark]_&]:text-brand-900">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  {loc(g.title)}
                </h2>
                <Accordion items={g.items.map((f) => ({ q: loc(f.q), a: <p>{loc(f.a)}</p> }))} />
              </section>
            );
          })}
          {!searching && (
            <button type="button" className="btn btn-ghost" onClick={() => choose(next.id)} data-topic-next>
              {t('common.nextTopic', { topic: loc(next.title) })}
              <span aria-hidden="true" className="flip-rtl inline-block">
                →
              </span>
            </button>
          )}
          <div className="card flex flex-col items-start gap-4 p-6 md:flex-row md:items-center">
            <div className="flex-1">
              <h2 className="text-lg font-bold">{t('faq.still')}</h2>
              <p className="text-muted">{t('faq.stillText')}</p>
            </div>
            <ExternalButton href={whatsappLink(t('faq.waMessage'))}>
              <MessageCircle className="size-5" aria-hidden="true" />
              {t('common.chatWhatsapp')}
            </ExternalButton>
          </div>
        </div>
      </div>
    </>
  );
}
