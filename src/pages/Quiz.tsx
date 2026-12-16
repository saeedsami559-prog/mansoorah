import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, RotateCcw, Sparkles } from 'lucide-react';
import { useI18n, type TKey } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { ButtonLink } from '../components/ui/primitives';
import { ServiceArt } from '../components/service/ServiceArt';
import { getBookable, getService, STARTER_PACKAGE } from '../data/services';
import { track } from '../lib/track';

const QUESTIONS = ['home', 'goal', 'devices', 'wifi', 'people'] as const;
type Q = (typeof QUESTIONS)[number];

/** Points each answer gives to each service (index = answer position). */
const WEIGHTS: Record<Q, Record<string, number>[]> = {
  home: [
    { 'wifi-network': 1, 'smart-door-lock': 1 },
    { 'security-cameras': 2, 'wifi-network': 2, 'smart-lighting': 1 },
    { package: 4 },
  ],
  goal: [
    { 'smart-door-lock': 3, 'security-cameras': 3, 'video-doorbell': 2 },
    { 'smart-lighting': 3, 'smart-ac-controller': 3 },
    { 'wifi-network': 4 },
    { 'tech-repair': 5 },
  ],
  devices: [{ 'smart-door-lock': 1 }, { 'iot-hub': 1 }, { 'iot-hub': 4 }],
  wifi: [{ 'wifi-network': 3 }, {}, { 'wifi-network': 1 }],
  people: [
    { 'video-doorbell': 2, 'security-cameras': 1, 'smart-door-lock': 2 },
    { 'security-cameras': 2, 'smart-ac-controller': 2 },
    { 'smart-lighting': 1 },
  ],
};

export function recommend(answers: number[]): { slugs: string[]; pkg: boolean } {
  const score: Record<string, number> = {};
  QUESTIONS.forEach((q, i) => {
    const w = WEIGHTS[q][answers[i]] ?? {};
    for (const [k, v] of Object.entries(w)) score[k] = (score[k] ?? 0) + v;
  });
  const pkg = (score.package ?? 0) > 0;
  delete score.package;
  const slugs = Object.entries(score)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k)
    .filter((s) => getService(s))
    .slice(0, 3);
  return { slugs, pkg };
}

/** "What does your home need?" – five questions and a short plan of services. */
export default function Quiz() {
  const { t, tl, loc, omr } = useI18n();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const done = step >= QUESTIONS.length;
  const result = useMemo(() => (done ? recommend(answers) : null), [done, answers]);

  const choose = (i: number) => {
    const next = [...answers];
    next[step] = i;
    setAnswers(next);
    if (step === QUESTIONS.length - 1) track('quiz_done', { answers: next.join('') });
    window.setTimeout(() => setStep((s) => s + 1), 180);
  };

  return (
    <>
      <Seo title={t('meta.quiz.title')} description={t('meta.quiz.description')} />
      <PageHero title={t('quiz.title')} sub={t('quiz.sub')} crumbs={[{ label: t('quiz.nav') }]} compact />
      <section className="container-x py-10">
        {!done ? (
          <div className="card mx-auto max-w-2xl p-6 sm:p-8" data-quiz>
            <p className="text-sm font-semibold text-muted">{t('quiz.progress', { n: step + 1, total: QUESTIONS.length })}</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
              <div
                className="h-full rounded-full bg-brand-500 transition-all"
                style={{ width: `${(step / QUESTIONS.length) * 100}%` }}
              />
            </div>
            <h2 className="mt-6 font-heading text-2xl font-extrabold text-heading" id="quiz-q">
              {t(`quiz.${QUESTIONS[step]}.q` as TKey)}
            </h2>
            <ul className="m-0 mt-5 grid list-none gap-3 p-0" role="radiogroup" aria-labelledby="quiz-q">
              {tl(`quiz.${QUESTIONS[step]}.a` as TKey).map((a, i) => {
                const on = answers[step] === i;
                return (
                  <li key={a}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={`quiz-opt ${on ? 'is-on' : ''}`}
                      onClick={() => choose(i)}
                      data-quiz-opt={i}
                    >
                      <span className="quiz-tick" aria-hidden="true">
                        {on && <Check className="size-3.5" />}
                      </span>
                      {a}
                    </button>
                  </li>
                );
              })}
            </ul>
            {step > 0 && (
              <button type="button" className="btn btn-ghost btn-sm mt-5" onClick={() => setStep((s) => s - 1)}>
                <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
                {t('quiz.back')}
              </button>
            )}
          </div>
        ) : (
          <div className="mx-auto max-w-4xl" data-quiz-result>
            <div className="flex items-center gap-3">
              <span className="grid size-11 place-items-center rounded-2xl bg-gold/15 text-gold-ink">
                <Sparkles className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-2xl font-extrabold text-heading">{t('quiz.resultTitle')}</h2>
                <p className="text-muted">{t('quiz.resultSub')}</p>
              </div>
            </div>
            {result?.pkg && (
              <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 border-gold/40 p-5" data-quiz-package>
                <p className="font-semibold">{t('quiz.packageTitle')}</p>
                <ButtonLink to={`/book/${STARTER_PACKAGE.slug}`} size="sm">
                  {loc(STARTER_PACKAGE.title)} · {omr(getBookable(STARTER_PACKAGE.slug)?.price ?? STARTER_PACKAGE.price)}
                </ButtonLink>
              </div>
            )}
            <ul className="m-0 mt-6 grid list-none gap-4 p-0 md:grid-cols-3">
              {result?.slugs.map((slug) => {
                const s = getService(slug)!;
                return (
                  <li key={slug} className="card flex flex-col overflow-hidden" data-quiz-pick={slug}>
                    <ServiceArt slug={slug} className="h-32 w-full object-cover" />
                    <div className="flex flex-1 flex-col p-4">
                      <h3 className="font-bold">{loc(s.title)}</h3>
                      <p className="mt-1 flex-1 text-sm text-muted">{t(`quiz.reasons.${slug}` as TKey)}</p>
                      <p className="mt-3 font-heading text-xl font-extrabold text-heading">{omr(s.price)}</p>
                      <div className="mt-3 flex gap-2">
                        <ButtonLink to={`/book/${slug}`} size="sm">
                          {t('quiz.book')}
                          <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                        </ButtonLink>
                        <ButtonLink to={`/services/${slug}`} variant="secondary" size="sm">
                          {t('quiz.details')}
                        </ButtonLink>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              className="btn btn-ghost btn-sm mt-6"
              onClick={() => {
                setAnswers([]);
                setStep(0);
              }}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              {t('quiz.again')}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
