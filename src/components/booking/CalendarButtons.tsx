import { CalendarPlus } from 'lucide-react';
import { useI18n } from '../../i18n';
import { buildIcs, downloadFile, googleCalendarUrl, type IcsEvent } from '../../lib/ics';
import type { Booking } from '../../lib/bookings';
import { getBookable } from '../../data/services';
import { getTechnician } from '../../data/technicians';
import { getRegion, getWilayat } from '../../data/regions';
import { track } from '../../lib/track';

/** The calendar event for a booked visit, with a reminder the day before and an hour before. */
export function visitEvent(b: Booking): IcsEvent | null {
  const item = getBookable(b.slug);
  const tech = getTechnician(b.techId);
  if (!item || !tech) return null;
  const region = getRegion(b.customer.governorate);
  const wilayat = getWilayat(b.customer.governorate, b.customer.wilayat);
  return {
    uid: b.id,
    title: `Mansoorah – ${item.title.en}`,
    description: `${b.id} · ${tech.name.en} · ${b.total} OMR`,
    location: [b.customer.house, b.customer.street, b.customer.area, wilayat?.name.en, region?.name.en, 'Oman']
      .filter(Boolean)
      .join(', '),
    date: b.date,
    slot: b.slot,
    durationMinutes: item.duration.max,
  };
}

/** "Add to calendar": an .ics file (iPhone, Outlook) and a Google Calendar link. */
export function CalendarButtons({ booking }: { booking: Booking }) {
  const { t } = useI18n();
  const e = visitEvent(booking);
  if (!e) return null;
  return (
    <div className="flex flex-wrap gap-2" data-calendar>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => {
          downloadFile(`${booking.id}.ics`, buildIcs(e));
          track('add_to_calendar', { id: booking.id, how: 'ics' });
        }}
      >
        <CalendarPlus className="size-4" aria-hidden="true" />
        {t('cal.add')} · {t('cal.ics')}
      </button>
      <a
        className="btn btn-secondary btn-sm"
        href={googleCalendarUrl(e)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track('add_to_calendar', { id: booking.id, how: 'google' })}
      >
        <CalendarPlus className="size-4" aria-hidden="true" />
        {t('cal.google')}
      </a>
    </div>
  );
}
