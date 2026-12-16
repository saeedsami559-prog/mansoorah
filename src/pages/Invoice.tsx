import { useParams } from 'react-router-dom';
import { FileText, Printer } from 'lucide-react';
import { useI18n } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { Badge, ButtonLink, EmptyState } from '../components/ui/primitives';
import { useBooking } from '../components/booking/BookingContext';
import { sampleBookings } from '../lib/bookings';
import { getBookable } from '../data/services';
import { getTechnician } from '../data/technicians';
import { getRegion, getWilayat } from '../data/regions';
import { formatDate, formatOmaniPhone, formatSlot } from '../lib/format';
import { PAYMENT_METHODS } from './BookConfirm';
import { PHONE_NUMBER, SUPPORT_EMAIL } from '../config/site';
import { track } from '../lib/track';

/** A printable invoice for one booking; "Save as PDF" comes from the browser's print dialog. */
export default function Invoice() {
  const { id } = useParams();
  const { t, loc, lang, omr } = useI18n();
  const { getBooking } = useBooking();
  const b = id === 'sample' ? sampleBookings()[1] : getBooking(id);
  const item = b && getBookable(b.slug);
  const tech = b && getTechnician(b.techId);
  const seo = <Seo title={t('meta.invoice.title')} description={t('meta.invoice.description')} noindex />;

  if (!b || !item || !tech) {
    return (
      <>
        {seo}
        <div className="container-x py-16">
          <EmptyState
            icon={<FileText className="size-7" />}
            title={t('invoice.notFound')}
            action={<ButtonLink to="/bookings">{t('invoice.back')}</ButtonLink>}
          />
        </div>
      </>
    );
  }

  const region = getRegion(b.customer.governorate);
  const wilayat = getWilayat(b.customer.governorate, b.customer.wilayat);
  const sep = lang === 'ar' ? '، ' : ', ';
  const address = [b.customer.house, b.customer.street, b.customer.area, wilayat && loc(wilayat.name), region && loc(region.name)]
    .filter(Boolean)
    .join(sep);
  const pay = PAYMENT_METHODS.find((p) => p.id === b.payment)!;
  const no = `INV-${b.id.replace(/^MNS-/, '')}`;
  const row = 'flex justify-between gap-4 py-1.5';

  return (
    <>
      {seo}
      <section className="container-x py-8 sm:py-12">
        <div className="no-print mx-auto mb-4 flex max-w-3xl flex-wrap justify-end gap-2">
          <ButtonLink to="/bookings" variant="ghost" size="sm">
            {t('invoice.back')}
          </ButtonLink>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              track('invoice_print', { id: b.id });
              window.print();
            }}
            data-invoice-print
          >
            <Printer className="size-4" aria-hidden="true" />
            {t('invoice.print')}
          </button>
        </div>

        <article className="invoice card mx-auto max-w-3xl p-6 sm:p-10" data-invoice={b.id}>
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
            <div className="flex items-center gap-3">
              <img src={`${import.meta.env.BASE_URL}brand/icon-192.png`} alt="" width={52} height={52} className="rounded-2xl" />
              <div>
                <p className="font-heading text-xl font-extrabold text-heading">Mansoorah · منصورة</p>
                <p className="text-sm text-muted">{t('invoice.from')}</p>
              </div>
            </div>
            <div className="text-end">
              <h1 className="font-heading text-3xl font-extrabold text-heading">{t('invoice.title')}</h1>
              <p className="text-sm text-muted">
                {t('invoice.no')}: <b dir="ltr">{no}</b>
              </p>
              <p className="text-sm text-muted">
                {t('invoice.issued')}: {formatDate(b.createdAt, lang)}
              </p>
              {b.sample && <Badge tone="neutral">{t('invoice.sample')}</Badge>}
            </div>
          </header>

          <div className="grid gap-6 border-b border-line py-6 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold tracking-wide text-muted uppercase">{t('invoice.billedTo')}</p>
              <p className="mt-1 font-semibold">{b.customer.name}</p>
              <p className="text-sm" dir="ltr">
                {formatOmaniPhone(b.customer.phone)}
              </p>
              <p className="text-sm text-muted">{address}</p>
            </div>
            <div className="text-sm">
              <div className={row}>
                <span className="text-muted">{t('invoice.technician')}</span>
                <span className="font-semibold">{loc(tech.name)}</span>
              </div>
              <div className={row}>
                <span className="text-muted">{t('invoice.visit')}</span>
                <span>
                  {formatDate(b.date, lang)} · <span dir="ltr">{formatSlot(b.slot, lang)}</span>
                </span>
              </div>
              <div className={row}>
                <span className="text-muted">{t('invoice.payment')}</span>
                <span>
                  {t(pay.key)} · {pay.online ? t('invoice.paid') : t('invoice.due')}
                </span>
              </div>
              <div className={row}>
                <span className="text-muted">ID</span>
                <span dir="ltr">{b.id}</span>
              </div>
            </div>
          </div>

          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-line text-start text-xs text-muted uppercase">
                <th className="py-3 text-start">{t('invoice.item')}</th>
                <th className="py-3 text-center">{t('invoice.qty')}</th>
                <th className="py-3 text-end">{t('invoice.price')}</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-line">
                <td className="py-4 font-semibold">{loc(item.title)}</td>
                <td className="py-4 text-center">1</td>
                <td className="py-4 text-end">{omr(b.total)}</td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2} className="pt-4 text-end font-bold">
                  {t('invoice.total')}
                </td>
                <td className="pt-4 text-end font-heading text-2xl font-extrabold text-heading" data-invoice-total>
                  {omr(b.total)}
                </td>
              </tr>
            </tfoot>
          </table>

          <p className="mt-8 rounded-xl bg-surface-2 p-3 text-xs text-muted">{t('invoice.note')}</p>
          <p className="mt-3 text-center text-xs text-muted" dir="ltr">
            {SUPPORT_EMAIL} · {PHONE_NUMBER}
          </p>
        </article>
      </section>
    </>
  );
}
