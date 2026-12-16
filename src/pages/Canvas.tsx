import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ExternalLink, Info, Maximize2, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { Mark } from '../components/ui/Logo';
import { CANVAS } from '../data/canvas';

const AREAS = `"kp ka vp cr cs" "kp kr vp ch cs" "cost cost cost rev rev"`;
/** Presentation order: start with the customer, then value, then how it is delivered and paid for. */
const ORDER = ['segments', 'value', 'channels', 'relationships', 'revenue', 'resources', 'activities', 'partners', 'costs'];

/** Business Model Canvas, with a presentation mode for the competition laptop (← → keys, Esc to exit). */
export default function Canvas() {
  const { t, loc } = useI18n();
  const [present, setPresent] = useState<number | null>(null);
  const boxes = ORDER.map((id) => CANVAS.find((b) => b.id === id)!);

  const step = useCallback(
    (d: number) => setPresent((p) => (p === null ? 0 : Math.min(boxes.length - 1, Math.max(0, p + d)))),
    [boxes.length],
  );
  useEffect(() => {
    if (present === null) return;
    const rtl = document.documentElement.dir === 'rtl';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresent(null);
      if (e.key === (rtl ? 'ArrowLeft' : 'ArrowRight') || e.key === ' ') step(1);
      if (e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [present, step]);

  const Box = ({ id, big = false }: { id: string; big?: boolean }) => {
    const b = CANVAS.find((x) => x.id === id)!;
    return (
      <article
        className={`card flex h-full flex-col ${big ? 'p-8' : 'p-4'} ${b.id === 'value' ? 'border-2 !border-gold' : ''}`}
        style={big ? undefined : { gridArea: b.area }}
        data-canvas-box={b.id}
      >
        <h2 className={`${big ? 'text-[2.25rem]' : 'text-base'} font-extrabold`}>{loc(b.title)}</h2>
        <ul className={`m-0 mt-3 list-none ${big ? 'space-y-3' : 'space-y-1.5'} p-0 ${big ? 'text-xl' : 'text-sm'}`}>
          {b.points.map((p) => (
            <li key={p.en} className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
              <span>{loc(p)}</span>
            </li>
          ))}
        </ul>
        {b.proof.length > 0 && (
          <div className={`mt-auto flex flex-wrap gap-1.5 pt-3 ${big ? 'text-base' : ''}`}>
            {b.proof.map((p) => (
              <Link
                key={p.to}
                to={p.to}
                className="chip !text-xs no-underline hover:!bg-brand-700 hover:!text-white"
                onClick={() => setPresent(null)}
              >
                <ExternalLink className="size-3" aria-hidden="true" />
                {loc(p.label)}
              </Link>
            ))}
          </div>
        )}
      </article>
    );
  };

  return (
    <>
      <Seo title={t('meta.canvas.title')} description={t('meta.canvas.description')} />
      <PageHero title={t('canvas.title')} sub={t('canvas.sub')} crumbs={[{ label: t('canvas.title') }]} compact>
        <button type="button" className="btn btn-white mt-6" onClick={() => setPresent(0)} data-present>
          <Maximize2 className="size-4" aria-hidden="true" />
          {t('canvas.present')}
        </button>
      </PageHero>
      <div className="container-x py-8">
        <p className="mb-4 flex items-start gap-2 rounded-xl bg-warning-bg p-3 text-sm font-medium text-warning">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {t('canvas.estimates')}
        </p>
        <div
          className="hidden gap-3 lg:grid"
          style={{ gridTemplateAreas: AREAS, gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}
        >
          {CANVAS.map((b) => (
            <Box key={b.id} id={b.id} />
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:hidden">
          {boxes.map((b) => (
            <div key={b.id} className={b.id === 'value' ? 'sm:col-span-2' : ''}>
              <Box id={b.id} big={false} />
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted">{t('canvas.footer')}</p>
      </div>

      {present !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('canvas.title')}
          className="fixed inset-0 z-[80] flex flex-col bg-bg"
          data-presenting
        >
          <header className="flex items-center gap-3 border-b border-line bg-surface px-5 py-3">
            <Mark size={32} />
            <p className="flex-1 font-heading font-bold">
              {t('canvas.title')} · {present + 1}/{boxes.length}
            </p>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setPresent(null)}
              aria-label={t('common.close')}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </header>
          <div className="container-x flex flex-1 items-center py-8">
            <div className="mx-auto w-full max-w-4xl">
              <Box id={boxes[present].id} big />
            </div>
          </div>
          <footer className="flex items-center justify-between gap-3 border-t border-line bg-surface px-5 py-3">
            <button type="button" className="btn btn-secondary" onClick={() => step(-1)} disabled={present === 0}>
              <ArrowLeft className="flip-rtl size-4" aria-hidden="true" />
              {t('canvas.prev')}
            </button>
            <div className="flex gap-1.5" aria-hidden="true">
              {boxes.map((b, i) => (
                <span
                  key={b.id}
                  className={`h-2 rounded-full transition-all ${i === present ? 'w-6 bg-brand-700' : 'w-2 bg-line'}`}
                />
              ))}
            </div>
            <button type="button" className="btn btn-primary" onClick={() => step(1)} disabled={present === boxes.length - 1}>
              {t('canvas.next')}
              <ArrowRight className="flip-rtl size-4" aria-hidden="true" />
            </button>
          </footer>
        </div>
      )}
    </>
  );
}
