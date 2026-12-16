import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useI18n } from '../../i18n';
import { RatingStars } from '../ui/primitives';
import { useAuth } from '../auth/AuthContext';
import { useBooking } from '../booking/BookingContext';
import { getSupabase } from '../../lib/supabase';
import { getService } from '../../data/services';
import { formatDate } from '../../lib/format';

interface LiveReview {
  stars: number;
  text: string;
  at: string;
  name: string;
  slug: string;
}

/** Ratings that customers left on completed Mansoorah bookings (first name only). */
export function LiveReviews({ techId }: { techId: string }) {
  const { t, loc, lang } = useI18n();
  const { live } = useAuth();
  const { bookings } = useBooking();
  const [remote, setRemote] = useState<LiveReview[] | null>(null);

  useEffect(() => {
    if (!live) return;
    getSupabase().then(async (sb) => {
      if (!sb) return;
      const { data, error } = await sb.rpc('public_reviews', { p_tech: techId });
      setRemote(error || !Array.isArray(data) ? [] : (data as LiveReview[]));
    });
  }, [live, techId]);

  const list: LiveReview[] = live
    ? (remote ?? [])
    : bookings
        .filter((b) => b.techId === techId && b.rating?.stars)
        .map((b) => ({
          stars: b.rating!.stars,
          text: b.rating!.text ?? '',
          at: b.rating!.at ?? '',
          name: (b.customer?.name ?? '').split(' ')[0],
          slug: b.slug,
        }));

  return (
    <section aria-labelledby="lr-h" data-live-reviews>
      <h2 id="lr-h" className="flex items-center gap-2 text-lg font-bold">
        <ShieldCheck className="size-5 text-success" aria-hidden="true" />
        {t('reviewsLive.title')}
      </h2>
      <p className="mb-4 text-sm text-muted">{t('reviewsLive.sub')}</p>
      {list.length === 0 ? (
        <p className="card p-5 text-sm text-muted">{t('reviewsLive.empty')}</p>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0">
          {list.map((r, i) => (
            <li key={i} className="card border-success/30 p-5" data-live-review>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{t('reviewsLive.by', { name: r.name || '—' })}</span>
                <span className="text-sm text-muted">{r.at ? formatDate(String(r.at).slice(0, 10), lang) : ''}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                <RatingStars value={r.stars} size={14} label={t('common.outOf5', { n: r.stars })} />
                {getService(r.slug) ? loc(getService(r.slug)!.title) : ''}
              </div>
              {r.text && <p className="mt-3">{String(r.text)}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
