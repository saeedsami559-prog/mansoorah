import {
  BadgeCheck,
  CalendarClock,
  CircleDollarSign,
  ClipboardCheck,
  CreditCard,
  GraduationCap,
  HandCoins,
  HeartHandshake,
  IdCard,
  MousePointerClick,
  ReceiptText,
  RotateCcw,
  Star,
  UserCheck,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { TopicTabs, useHashTab } from '../components/ui/TopicTabs';
import { ChevronDown, CircleCheck } from 'lucide-react';
import { useI18n, type TKey } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { ButtonLink } from '../components/ui/primitives';
import { SITE_URL } from '../config/site';
import { canBook, useViewer } from '../lib/access';

const C_ICONS: LucideIcon[] = [MousePointerClick, UserCheck, ReceiptText, CalendarClock];
const T_ICONS: LucideIcon[] = [BadgeCheck, CalendarClock, Wrench, HandCoins];
const V_ICONS: LucideIcon[] = [IdCard, ClipboardCheck, Wrench, GraduationCap, Star];

function Steps({ items, icons }: { items: { title: string; text: string }[]; icons: LucideIcon[] }) {
  return (
    <ol className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
      {items.map((s, i) => {
        const Icon = icons[i];
        return (
          <li key={s.title} className="card flex gap-4 p-5">
            <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700 [:root[data-theme=dark]_&]:text-brand-900">
              <Icon className="size-6" aria-hidden="true" />
              <span className="absolute -end-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-gold text-xs font-bold text-[#0B2C6E]">
                {i + 1}
              </span>
            </span>
            <div>
              <h3 className="font-bold">{s.title}</h3>
              <p className="mt-1 text-muted">{s.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

type TabId = 'customers' | 'technicians' | 'verification' | 'guarantee' | 'price' | 'cancellation' | 'payment';
const TABS: { id: TabId; title: TKey; icon: LucideIcon }[] = [
  { id: 'customers', title: 'how.customersTitle', icon: MousePointerClick },
  { id: 'technicians', title: 'how.techsTitle', icon: Wrench },
  { id: 'verification', title: 'how.verifyTitle', icon: BadgeCheck },
  { id: 'guarantee', title: 'how.guaranteeTitle', icon: HeartHandshake },
  { id: 'price', title: 'how.priceTitle', icon: CircleDollarSign },
  { id: 'cancellation', title: 'how.cancelTitle', icon: RotateCcw },
  { id: 'payment', title: 'how.paymentTitle', icon: CreditCard },
];

function Verify() {
  const { ta } = useI18n();
  return (
    <ol className="relative m-0 list-none space-y-5 p-0">
      <span className="absolute start-6 top-3 bottom-3 w-0.5 bg-line" aria-hidden="true" />
      {ta('how.verify').map((s, i) => {
        const Icon = V_ICONS[i];
        return (
          <li key={s.title} className="relative flex gap-4">
            <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-brand-700 text-white ring-4 ring-bg">
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <div className="card flex-1 p-4">
              <h3 className="font-bold">{s.title}</h3>
              <p className="text-muted">{s.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export default function HowItWorks() {
  const viewer = useViewer();
  const { t, tl, ta } = useI18n();
  const { tab: chosen, choose: pick, panel } = useHashTab(TABS.map((x) => x.id));
  const tab = chosen as TabId;
  const choose = (id: TabId) => pick(id);

  const customers = ta('how.customers');
  const links: Partial<Record<TabId, { to: string; label: string }>> = {
    customers: { to: '/quiz', label: t('quiz.nav') },
    technicians: { to: '/join', label: t('join.cta') },
    price: { to: '/services', label: t('nav.services') },
    cancellation: { to: '/cancellation-refund', label: t('legal.cancellationTitle') },
    payment: { to: '/privacy', label: t('legal.privacyTitle') },
  };
  const top: Record<TabId, ReactNode> = {
    customers: <Steps items={customers} icons={C_ICONS} />,
    technicians: <Steps items={ta('how.techs')} icons={T_ICONS} />,
    verification: <Verify />,
    guarantee: <p className="card p-5 text-muted">{t('how.guaranteeText')}</p>,
    price: <p className="card p-5 text-muted">{t('how.priceText')}</p>,
    cancellation: <p className="card p-5 text-muted">{t('how.cancelText')}</p>,
    payment: <p className="card p-5 text-muted">{t('how.paymentText')}</p>,
  };
  const current = TABS.find((x) => x.id === tab)!;
  const idx = TABS.indexOf(current);
  const nextTab = TABS[(idx + 1) % TABS.length];
  const points = tl(`how.tab.${tab}.points` as TKey);
  const faq = ta<{ q: string; a: string }>(`how.tab.${tab}.faq` as TKey);
  const link = links[tab];

  return (
    <>
      <Seo
        title={t('meta.howItWorks.title')}
        description={t('meta.howItWorks.description')}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: t('how.customersTitle'),
          url: `${SITE_URL}/how-it-works`,
          step: customers.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.title, text: s.text })),
        }}
      />
      <PageHero title={t('how.title')} sub={t('how.sub')} crumbs={[{ label: t('nav.howItWorks') }]} />
      <div className="container-x grid gap-8 py-10 lg:grid-cols-[260px_1fr] lg:gap-10 lg:py-12">
        <div className="min-w-0">
          <TopicTabs
            items={TABS.map((x) => ({ id: x.id, label: t(x.title), icon: x.icon }))}
            active={tab}
            onChange={(id) => choose(id as TabId)}
            label={t('how.tabsLabel')}
            panelId="how-panel"
          />
        </div>
        <div
          ref={panel}
          id="how-panel"
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          tabIndex={-1}
          className="how-panel min-w-0 scroll-mt-28 space-y-8 outline-none"
          data-how-panel={tab}
          key={tab}
        >
          <header className="flex items-start gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700 [:root[data-theme=dark]_&]:text-brand-900">
              <current.icon className="size-7" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-muted">
                <bdi dir="ltr">
                  {idx + 1} / {TABS.length}
                </bdi>
              </p>
              <h2 className="text-2xl font-extrabold md:text-3xl">{t(current.title)}</h2>
              <p className="mt-2 max-w-2xl text-lg text-muted">{t(`how.tab.${tab}.lead` as TKey)}</p>
            </div>
          </header>

          {top[tab]}

          <section aria-labelledby="how-points">
            <h3 id="how-points" className="mb-4 text-xl font-bold">
              {t('how.pointsTitle')}
            </h3>
            <ul className="card m-0 grid list-none gap-0 divide-y divide-line p-0" data-how-points>
              {points.map((pt) => (
                <li key={pt} className="flex gap-3 p-4">
                  <CircleCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </section>

          {faq.length > 0 && (
            <section aria-labelledby="how-faq">
              <h3 id="how-faq" className="mb-4 text-xl font-bold">
                {t('how.faqTitle')}
              </h3>
              <div className="space-y-3">
                {faq.map((f) => (
                  <details key={f.q} className="card group p-0" data-how-faq>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
                      {f.q}
                      <ChevronDown
                        className="size-5 shrink-0 text-muted transition-transform group-open:rotate-180"
                        aria-hidden="true"
                      />
                    </summary>
                    <p className="m-0 px-4 pb-4 text-muted">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          <div className="flex flex-wrap items-center gap-3">
            {link && (
              <ButtonLink to={link.to} variant="secondary">
                {link.label}
              </ButtonLink>
            )}
            <button type="button" className="btn btn-ghost" onClick={() => choose(nextTab.id)} data-how-next>
              {t('how.next', { topic: t(nextTab.title) })}
              <span aria-hidden="true" className="flip-rtl inline-block">
                →
              </span>
            </button>
          </div>

          <div className="card flex flex-col items-start gap-4 bg-gradient-to-br from-brand-100 to-surface p-7 md:flex-row md:items-center">
            <p className="flex-1 font-heading text-xl font-bold text-heading">{t('home.cta.title')}</p>
            {canBook(viewer) && (
              <ButtonLink to="/services" size="lg">
                {t('nav.book')}
              </ButtonLink>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
