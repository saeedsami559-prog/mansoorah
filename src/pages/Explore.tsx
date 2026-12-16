import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarPlus,
  Check,
  CircleAlert,
  Clock,
  Gauge,
  MessageCircle,
  Minus,
  Moon,
  Plus,
  ShoppingBasket,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { ServiceIcon } from '../components/service/ServiceIcon';
import { ButtonLink, ExternalButton } from '../components/ui/primitives';
import { STARTER_PACKAGE, durationLabel, getService, visibleServices } from '../data/services';
import { isNight, omanHour, rgb, skyAt, skyBody } from '../lib/sky';
import { whatsappLink } from '../lib/whatsapp';
import { track } from '../lib/track';
import { SCENARIOS, nextBest, smartScore } from '../data/scenarios';

/** Where each device sits in the villa scene (SVG viewBox 1000×600). */
function ScoreRing({ value, label }: { value: number; label: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 100 100" className="size-28 shrink-0" role="img" aria-label={label} data-score={value}>
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line)" strokeWidth="10" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={value >= 75 ? '#1F9D61' : value >= 40 ? '#1C5AA6' : '#D4A84B'}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${(c * value) / 100} ${c}`}
        transform="rotate(-90 50 50)"
        style={{ transition: 'stroke-dasharray .5s ease' }}
      />
      <text x="50" y="57" textAnchor="middle" className="fill-heading font-heading" fontSize="24" fontWeight="800">
        {value}
      </text>
    </svg>
  );
}

const SPOTS: Record<string, { x: number; y: number }> = {
  'security-cameras': { x: 226, y: 250 },
  'video-doorbell': { x: 410, y: 420 },
  'smart-door-lock': { x: 366, y: 466 },
  'smart-lighting': { x: 700, y: 268 },
  'smart-ac-controller': { x: 778, y: 240 },
  'wifi-network': { x: 636, y: 398 },
  'iot-hub': { x: 716, y: 452 },
  'tech-repair': { x: 790, y: 372 },
};

function Villa({
  hour,
  on,
  selected,
  onPick,
  label,
}: {
  hour: number;
  on: Set<string>;
  selected: string;
  onPick: (s: string) => void;
  label: (s: string) => string;
}) {
  const sky = skyAt(hour);
  const night = isNight(hour);
  const body = skyBody(hour);
  const lit = on.has('smart-lighting');
  const glow = night || lit ? (lit ? '#FFD98A' : '#3A4C72') : '#BFD7F2';
  const stars = useMemo(
    () => Array.from({ length: 40 }, (_, i) => ({ x: (i * 97) % 1000, y: (i * 53) % 190, r: (i % 3) * 0.5 + 0.8 })),
    [],
  );
  return (
    <svg viewBox="0 0 1000 600" className="h-auto w-full" role="img" aria-label={label('scene')} data-villa>
      <defs>
        <linearGradient id="ex-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={rgb(sky.top)} />
          <stop offset="1" stopColor={rgb(sky.horizon)} />
        </linearGradient>
        <radialGradient id="ex-lamp" cx="0.5" cy="0" r="0.9">
          <stop offset="0" stopColor="#FFE7A8" stopOpacity="0.85" />
          <stop offset="1" stopColor="#FFE7A8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1000" height="600" fill="url(#ex-sky)" />
      {night && stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity="0.7" />)}
      <circle
        cx={body.x * 1000}
        cy={40 + body.y * 170}
        r={body.sun ? 30 : 22}
        fill={body.sun ? '#FFD15C' : '#E9EEF8'}
        opacity="0.95"
      />
      {!body.sun && <circle cx={body.x * 1000 + 10} cy={40 + body.y * 170 - 6} r="18" fill={rgb(sky.top)} />}
      {/* distant mountains (Hajar) */}
      <path
        d="M0 470 L120 380 L220 440 L330 360 L460 450 L560 390 L700 455 L820 370 L1000 450 L1000 520 L0 520 Z"
        fill={night ? '#1d2747' : '#9FB4CF'}
        opacity="0.6"
      />
      <rect y="500" width="1000" height="100" fill={night ? '#3b3326' : '#E3CFA6'} />
      {/* villa body */}
      <rect x="170" y="210" width="660" height="300" fill={night ? '#cfc6b4' : '#F4EBDD'} stroke="#B9A98C" strokeWidth="2" />
      <path
        d={`M162 210 ${Array.from({ length: 34 }, () => 'h10 v-14 h10 v14').join(' ')}`}
        fill="none"
        stroke="#B9A98C"
        strokeWidth="3"
      />
      <rect x="162" y="205" width="676" height="10" fill="#E3D6C1" />
      {/* cut-away living room */}
      <rect x="590" y="230" width="226" height="270" fill={night ? (lit ? '#5a4a2c' : '#2a3350') : '#FFF9F0'} stroke="#B9A98C" />
      {lit && <rect x="590" y="230" width="226" height="270" fill="url(#ex-lamp)" />}
      <rect x="590" y="470" width="226" height="30" fill={night ? '#6b5a3d' : '#D9C19A'} />
      {/* windows */}
      {[200, 470].map((x) => (
        <path
          key={x}
          d={`M${x} 360 V300 Q${x} 270 ${x + 30} 262 Q${x + 60} 270 ${x + 60} 300 V360 Z`}
          fill={glow}
          stroke="#8F7E62"
          strokeWidth="3"
        />
      ))}
      {/* door + arch */}
      <path d="M300 500 V420 Q300 380 340 372 Q380 380 380 420 V500 Z" fill="#7A4E2D" stroke="#5B3A21" strokeWidth="3" />
      <circle cx="366" cy="466" r="6" fill={on.has('smart-door-lock') ? '#1F9D61' : '#D4A84B'} />
      {/* doorbell */}
      <rect x="402" y="410" width="16" height="26" rx="5" fill="#0B2C6E" />
      <circle cx="410" cy="418" r="3.5" fill={on.has('video-doorbell') ? '#6FB3FF' : '#5B6B85'} />
      {/* camera */}
      <g transform="translate(206 238)">
        <rect width="42" height="18" rx="9" fill="#fff" stroke="#0B2C6E" strokeWidth="2" />
        <circle cx="34" cy="9" r="5" fill="#0B2C6E" />
        {on.has('security-cameras') && <circle className="animate-pulse" cx="8" cy="9" r="3" fill="#C53030" />}
      </g>
      {/* ceiling lamp */}
      <path d="M700 230 V250" stroke="#5B6B85" strokeWidth="2" />
      <path d="M684 252 h32 l-6 14 h-20 z" fill={lit ? '#FFD15C' : '#9AA7BC'} />
      {/* AC unit */}
      <rect x="742" y="236" width="70" height="20" rx="5" fill="#fff" stroke="#9AA7BC" />
      {on.has('smart-ac-controller') && (
        <g stroke="#6FB3FF" strokeWidth="2" strokeLinecap="round" opacity="0.9">
          <path d="M752 262 q4 8 0 16" />
          <path d="M777 262 q4 8 0 16" />
          <path d="M802 262 q4 8 0 16" />
        </g>
      )}
      {/* TV */}
      <rect x="752" y="340" width="56" height="34" rx="3" fill="#0E1A33" />
      <rect x="756" y="344" width="48" height="26" fill={on.has('tech-repair') ? '#1C5AA6' : '#22365A'} />
      {/* router shelf */}
      <rect x="606" y="404" width="64" height="6" fill="#B9A98C" />
      <rect x="616" y="388" width="40" height="16" rx="3" fill="#0B2C6E" />
      {on.has('wifi-network') && (
        <g fill="none" stroke="#6FB3FF" strokeWidth="3" strokeLinecap="round">
          <path d="M624 380 a16 16 0 0 1 24 0" />
          <path d="M616 372 a28 28 0 0 1 40 0" />
        </g>
      )}
      {/* table + hub + sofa */}
      <rect x="690" y="460" width="70" height="8" fill="#8F6B45" />
      <circle cx="716" cy="452" r="9" fill={on.has('iot-hub') ? '#D4A84B' : '#9AA7BC'} />
      <rect x="600" y="440" width="70" height="30" rx="8" fill={night ? '#3d4c74' : '#1C5AA6'} />
      {/* the villa's "face" screen, like the pot's OLED face */}
      <g transform="translate(470 230)">
        <rect width="60" height="40" rx="8" fill="#0E1A33" />
        <circle cx="20" cy="17" r="4" fill="#6FB3FF" />
        <circle cx="40" cy="17" r="4" fill="#6FB3FF" />
        <path
          d={on.size >= 3 ? 'M18 27 q12 10 24 0' : on.size === 0 ? 'M20 30 h20' : 'M20 29 q10 5 20 0'}
          stroke="#6FB3FF"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      </g>
      {/* hotspots */}
      {Object.entries(SPOTS).map(([slug, p]) => {
        if (!getService(slug) || !visibleServices().some((s) => s.slug === slug)) return null;
        const sel = slug === selected;
        const has = on.has(slug);
        return (
          <g
            key={slug}
            transform={`translate(${p.x} ${p.y})`}
            onClick={() => onPick(slug)}
            className="cursor-pointer"
            aria-hidden="true"
          >
            <circle
              r={sel ? 20 : 16}
              fill={has ? '#1F9D61' : '#1C5AA6'}
              opacity="0.25"
              className={sel ? '' : 'animate-ping [animation-duration:2.4s]'}
            />
            <circle r="11" fill={has ? '#1F9D61' : sel ? '#D4A84B' : '#1C5AA6'} stroke="#fff" strokeWidth="3" />
            {has && <path d="M-5 0 l3.5 3.5 l6 -7" stroke="#fff" strokeWidth="2.5" fill="none" />}
          </g>
        );
      })}
    </svg>
  );
}

export default function Explore() {
  const { t, loc, omr, lang } = useI18n();
  const [now, setNow] = useState(() => omanHour());
  const [hour, setHour] = useState<number | null>(null);
  const [selected, setSelected] = useState('smart-door-lock');
  const [params, setParams] = useSearchParams();
  const [basket, setBasket] = useState<Set<string>>(() => new Set());
  // ?add=<service> (from the assistant): put that device in the plan and show it.
  useEffect(() => {
    const add = params.get('add');
    if (!add || !getService(add) || !SPOTS[add]) return;
    setBasket((b) => new Set(b).add(add));
    setSelected(add);
    params.delete('add');
    setParams(params, { replace: true });
  }, [params, setParams]);
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0].id);
  useEffect(() => {
    const id = setInterval(() => setNow(omanHour()), 60_000);
    return () => clearInterval(id);
  }, []);
  const h = hour ?? now;
  const services = visibleServices().filter((s) => SPOTS[s.slug]);
  const svc = getService(selected) ?? services[0];

  const toggle = (slug: string) =>
    setBasket((b) => {
      const n = new Set(b);
      if (n.has(slug)) n.delete(slug);
      else n.add(slug);
      track('explore_toggle', { slug, on: n.has(slug) });
      return n;
    });

  const items = services.filter((s) => basket.has(s.slug));
  const slugs = services.map((s) => s.slug);
  const { score, pillars } = smartScore(basket);
  const best = nextBest(basket, slugs);
  const scenario = SCENARIOS.find((x) => x.id === scenarioId) ?? SCENARIOS[0];
  const steps = scenario.steps.filter((st) => slugs.includes(st.device));
  const shortName = (slug: string) => loc(getService(slug)!.title).replace(/\s*\(.*\)$/, '');
  const pickScenario = (id: string) => {
    const sc = SCENARIOS.find((x) => x.id === id)!;
    setScenarioId(id);
    setHour(sc.hour);
    if (sc.steps[0]) setSelected(sc.steps[0].device);
    track('explore_scenario', { id });
  };
  const total = items.reduce((n, s) => n + s.price, 0);
  const pkgParts = STARTER_PACKAGE.components;
  const packageFits = pkgParts.every((c) => basket.has(c));
  const withPackage = packageFits
    ? STARTER_PACKAGE.price +
      items.filter((s) => !(pkgParts as readonly string[]).includes(s.slug)).reduce((n, s) => n + s.price, 0)
    : total;
  const hh = Math.floor(h);
  const mm = String(Math.round((h - hh) * 60)).padStart(2, '0');
  const plan = t('explore.waPlan', {
    items: items.map((s) => `• ${loc(s.title)} – ${omr(s.price)}`).join('\n'),
    total: omr(packageFits ? withPackage : total),
  });

  return (
    <>
      <Seo title={t('meta.explore.title')} description={t('meta.explore.description')} />
      <PageHero title={t('explore.title')} sub={t('explore.sub')} crumbs={[{ label: t('explore.title') }]} compact />
      <div className="container-x grid gap-6 py-8 lg:grid-cols-[1.6fr_1fr]">
        <section className="min-w-0 space-y-4" aria-labelledby="ex-scene">
          <h2 id="ex-scene" className="sr-only">
            {t('explore.title')}
          </h2>
          <div className="overflow-hidden rounded-[22px] border border-line shadow-[var(--shadow-md)]">
            <Villa hour={h} on={basket} selected={selected} onPick={setSelected} label={() => t('explore.sceneLabel')} />
          </div>
          <div className="card flex flex-wrap items-center gap-3 p-4">
            {isNight(h) ? (
              <Moon className="size-5 text-brand-700" aria-hidden="true" />
            ) : (
              <Sun className="size-5 text-gold" aria-hidden="true" />
            )}
            <label htmlFor="ex-hour" className="text-sm font-semibold">
              {t('explore.time')} <span dir="ltr">{`${String(hh).padStart(2, '0')}:${mm}`}</span>
            </label>
            <input
              id="ex-hour"
              type="range"
              min={0}
              max={23.75}
              step={0.25}
              value={h}
              onChange={(e) => setHour(Number(e.target.value))}
              className="min-w-40 flex-1 accent-[#1C5AA6]"
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setHour(null)} disabled={hour === null}>
              <Clock className="size-4" aria-hidden="true" />
              {t('explore.now')}
            </button>
            <p className="w-full text-xs text-muted">{t('explore.timeHint')}</p>
          </div>
          <div role="group" aria-label={t('explore.devices')} className="flex flex-wrap gap-2">
            {services.map((s) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => setSelected(s.slug)}
                aria-pressed={s.slug === selected}
                className={`chip cursor-pointer border ${s.slug === selected ? '!bg-brand-700 !text-on-brand border-transparent' : 'border-line !bg-surface'}`}
                data-device={s.slug}
              >
                <ServiceIcon slug={s.slug} className="size-4" />
                {loc(s.title).replace(/\s*\(.*\)$/, '')}
                {basket.has(s.slug) && <Check className="size-3.5" aria-hidden="true" />}
              </button>
            ))}
          </div>

          <section className="card p-5" aria-labelledby="ex-scn" data-scenarios>
            <h2 id="ex-scn" className="text-lg font-bold">
              {t('explore.scenarios')}
            </h2>
            <p className="mt-1 text-sm text-muted">{t('explore.scenariosSub')}</p>
            <div role="group" aria-label={t('explore.scenarios')} className="mt-3 flex flex-wrap gap-2">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => pickScenario(sc.id)}
                  aria-pressed={sc.id === scenario.id}
                  className={`btn btn-sm ${sc.id === scenario.id ? 'btn-primary' : 'btn-secondary'}`}
                  data-scenario={sc.id}
                >
                  {loc(sc.name)}
                </button>
              ))}
            </div>
            <p className="mt-4 text-sm font-semibold" aria-live="polite">
              {t('explore.covered', { n: steps.filter((st) => basket.has(st.device)).length, total: steps.length })}
            </p>
            <ol className="m-0 mt-3 list-none space-y-3 border-s-2 border-line p-0 ps-4">
              {steps.map((st) => {
                const has = basket.has(st.device);
                return (
                  <li key={st.device + st.time} className="relative" data-step={st.device} data-has={has}>
                    <span
                      className={`absolute -start-[1.45rem] top-1 grid size-4 place-items-center rounded-full ${has ? 'bg-success' : 'bg-gold'}`}
                      aria-hidden="true"
                    />
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span dir="ltr" className="font-mono text-muted">
                        {st.time}
                      </span>
                      <ServiceIcon slug={st.device} className="size-4 text-brand-700" />
                      <span className="font-semibold">{shortName(st.device)}</span>
                      <span className={`text-xs font-semibold ${has ? 'text-success-ink' : 'text-muted'}`}>
                        {has ? t('explore.withIt') : t('explore.withoutIt')}
                      </span>
                    </div>
                    <p className="mt-1 flex items-start gap-1.5 text-sm">
                      {has ? (
                        <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                      ) : (
                        <CircleAlert className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                      )}
                      {loc(has ? st.with : st.without)}
                    </p>
                    {!has && (
                      <button type="button" className="btn btn-ghost btn-sm mt-1 !px-2" onClick={() => toggle(st.device)}>
                        <Plus className="size-4" aria-hidden="true" />
                        {t('explore.addThis')}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        </section>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="card p-5" aria-labelledby="ex-score" data-score-card>
            <h2 id="ex-score" className="flex items-center gap-2 text-lg font-bold">
              <Gauge className="size-5 text-brand-700" aria-hidden="true" />
              {t('explore.scoreTitle')}
            </h2>
            <div className="mt-3 flex items-center gap-4">
              <ScoreRing value={score} label={t('explore.scoreOf', { n: score })} />
              <ul className="m-0 min-w-0 flex-1 list-none space-y-2 p-0">
                {pillars.map((p) => (
                  <li key={p.id} className="text-xs">
                    <span className="flex justify-between gap-2 font-semibold">
                      <span>{loc(p.name)}</span>
                      <span dir="ltr">{Math.round(p.fill * 100)}%</span>
                    </span>
                    <span className="mt-1 block h-2 overflow-hidden rounded-full bg-surface-2" role="presentation">
                      <span
                        className="block h-full rounded-full bg-brand-500 transition-all"
                        style={{ width: `${p.fill * 100}%` }}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            {best ? (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-100/60 p-3 text-sm">
                <span className="font-semibold">{t('explore.nextBest', { name: shortName(best) })}</span>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => toggle(best)} data-next-best={best}>
                  <Plus className="size-4" aria-hidden="true" />
                  {t('explore.addThis')}
                </button>
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-success-bg p-3 text-sm font-semibold text-success-ink">
                {t('explore.nextBestNone')}
              </p>
            )}
            <p className="mt-3 text-xs text-muted">{t('explore.scoreNote')}</p>
          </section>
          {svc && (
            <section className="card p-5" aria-live="polite" aria-labelledby="ex-dev">
              <div className="flex items-start gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-700">
                  <ServiceIcon slug={svc.slug} className="size-6" />
                </span>
                <div>
                  <h2 id="ex-dev" className="text-lg font-bold">
                    {loc(svc.title)}
                  </h2>
                  <p className="text-sm text-muted">
                    {omr(svc.price)} · {durationLabel(svc, lang)}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm">{loc(svc.short)}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  className={`btn btn-sm ${basket.has(svc.slug) ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={() => toggle(svc.slug)}
                  data-toggle-basket
                >
                  {basket.has(svc.slug) ? (
                    <Minus className="size-4" aria-hidden="true" />
                  ) : (
                    <Plus className="size-4" aria-hidden="true" />
                  )}
                  {basket.has(svc.slug) ? t('explore.remove') : t('explore.add')}
                </button>
                <Link to={`/services/${svc.slug}`} className="btn btn-ghost btn-sm">
                  {t('common.viewDetails')}
                </Link>
              </div>
            </section>
          )}

          <section className="card p-5" aria-labelledby="ex-basket" data-basket>
            <h2 id="ex-basket" className="flex items-center gap-2 text-lg font-bold">
              <ShoppingBasket className="size-5 text-brand-700" aria-hidden="true" />
              {t('explore.basket')}
            </h2>
            {items.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{t('explore.empty')}</p>
            ) : (
              <>
                <ul className="mt-3 list-none space-y-2 p-0 text-sm">
                  {items.map((s) => (
                    <li key={s.slug} className="flex justify-between gap-3">
                      <span>{loc(s.title)}</span>
                      <span className="font-semibold">{omr(s.price)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex justify-between border-t border-line pt-3 text-base">
                  <span className="font-bold">{t('book.total')}</span>
                  <span
                    className={`font-heading text-xl font-extrabold ${packageFits ? 'text-muted line-through' : 'text-brand-700'}`}
                    data-basket-total
                  >
                    {omr(total)}
                  </span>
                </p>
                {packageFits && (
                  <p className="mt-2 rounded-xl bg-success-bg p-3 text-sm font-semibold text-success-ink" data-package-tip>
                    <Sparkles className="me-1 inline size-4" aria-hidden="true" />
                    {t('explore.packageTip', {
                      name: loc(STARTER_PACKAGE.title),
                      total: omr(withPackage),
                      save: omr(total - withPackage),
                    })}
                  </p>
                )}
                {!packageFits && pkgParts.some((c) => basket.has(c)) && (
                  <p className="mt-2 text-xs text-muted">{t('explore.packageHint', { name: loc(STARTER_PACKAGE.title) })}</p>
                )}
                <p className="mt-2 text-xs text-muted">{t('explore.oneAtATime')}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <ButtonLink to={`/book/${packageFits ? STARTER_PACKAGE.slug : items[0].slug}`} size="sm">
                    <CalendarPlus className="size-4" aria-hidden="true" />
                    {packageFits
                      ? t('home.package.cta')
                      : t('explore.bookFirst', { name: loc(items[0].title).replace(/\s*\(.*\)$/, '') })}
                  </ButtonLink>
                  <ExternalButton href={whatsappLink(plan)} size="sm">
                    <MessageCircle className="size-4" aria-hidden="true" />
                    {t('explore.sendPlan')}
                  </ExternalButton>
                </div>
              </>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
