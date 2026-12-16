import { Check } from 'lucide-react';
import { useI18n } from '../../i18n';
import { STAGES, stageOf, type Booking } from '../../lib/bookings';

/** Order-tracker style progress for a booking (requested → confirmed → on the way → completed). */
export function StageTracker({ booking }: { booking: Pick<Booking, 'status' | 'stage'> }) {
  const { t } = useI18n();
  const current = STAGES.indexOf(stageOf(booking));
  return (
    <div className="mt-3" data-stage={STAGES[current]}>
      <p className="sr-only">{t('bookings.track')}</p>
      <ol className="m-0 flex list-none items-center gap-1 p-0" aria-label={t('bookings.track')}>
        {STAGES.map((st, i) => {
          const done = i <= current;
          return (
            <li key={st} className="flex flex-1 items-center gap-1" aria-current={i === current ? 'step' : undefined}>
              <span
                className={`grid size-5 shrink-0 place-items-center rounded-full text-[0.6rem] font-bold ${done ? 'bg-success text-white' : 'border-2 border-line bg-surface text-muted'}`}
              >
                {done ? <Check className="size-3" aria-hidden="true" /> : i + 1}
              </span>
              <span
                className={`hidden text-[0.7rem] font-semibold whitespace-nowrap sm:inline ${done ? 'text-ink' : 'text-muted'}`}
              >
                {t(`bookings.stages.${st}`)}
              </span>
              <span className="sr-only sm:hidden">{t(`bookings.stages.${st}`)}</span>
              {i < STAGES.length - 1 && (
                <span className={`h-0.5 flex-1 rounded-full ${i < current ? 'bg-success' : 'bg-line'}`} aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-1.5 text-xs text-muted">{t(`bookings.stageHint.${STAGES[current]}`)}</p>
    </div>
  );
}
