import { useState } from 'react';
import { Check, Copy, Download, MessageCircle, Printer, Share2, Smartphone, UserRound } from 'lucide-react';
import { useI18n } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { QrCode } from '../components/ui/QrCode';
import { useToast } from '../components/ui/Toast';
import { HERE_URL } from '../config/site';
import { qrCardPng } from '../lib/qr';
import { track } from '../lib/track';
import { whatsappLink } from '../lib/whatsapp';

/** Share the site: the link this copy is opened on, a QR code with the logo, and a printable card. */
export default function Share() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const url = `${HERE_URL()}/`;
  const logo = `${import.meta.env.BASE_URL}brand/icon-192.png`;
  const waText = t('share.waText', { url });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast(t('share.copied'), 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast(url, 'info');
    }
    track('share', { how: 'copy' });
  };
  const download = async () => {
    const blob = await qrCardPng({ url, logo, title: t('share.cardTitle'), caption: t('share.cardCaption'), rtl: lang === 'ar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mansoorah-qr.png';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    track('share', { how: 'download' });
  };
  const nativeShare = async () => {
    try {
      await navigator.share({ title: 'Mansoorah', text: waText.replace(url, '').trim(), url });
      track('share', { how: 'native' });
    } catch {
      /* closed */
    }
  };

  return (
    <>
      <Seo title={t('meta.share.title')} description={t('meta.share.description')} />
      <PageHero title={t('share.title')} sub={t('share.sub')} crumbs={[{ label: t('share.title') }]} />
      <section className="container-x py-10">
        <div className="mx-auto grid max-w-4xl items-center gap-8 md:grid-cols-[auto_1fr]">
          <div className="share-card" data-share-card>
            <img src={logo} alt="" width={56} height={56} className="rounded-2xl" />
            <b className="font-heading text-xl">Mansoorah · منصورة</b>
            <div className="rounded-3xl bg-white p-4">
              <QrCode value={url} size={240} label={t('share.scan')} logo={logo} />
            </div>
            <span className="text-sm text-white/85">{t('share.scan')}</span>
          </div>

          <div>
            <label className="field-label" htmlFor="share-url">
              {t('share.link')}
            </label>
            <div className="flex gap-2">
              <input
                id="share-url"
                className="input flex-1"
                dir="ltr"
                readOnly
                value={url}
                onFocus={(e) => e.currentTarget.select()}
              />
              <button type="button" className="btn btn-primary" onClick={() => void copy()} data-share-copy>
                {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
                {t('share.copy')}
              </button>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <a
                className="btn btn-secondary justify-center"
                href={whatsappLink(waText, '')}
                target="_blank"
                rel="noreferrer"
                onClick={() => track('share', { how: 'whatsapp' })}
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {t('share.whatsapp')}
              </a>
              <button
                type="button"
                className="btn btn-secondary justify-center"
                onClick={() => void download()}
                data-share-download
              >
                <Download className="size-4" aria-hidden="true" />
                {t('share.download')}
              </button>
              {'share' in navigator && (
                <button type="button" className="btn btn-secondary justify-center" onClick={() => void nativeShare()}>
                  <Share2 className="size-4" aria-hidden="true" />
                  {t('share.share')}
                </button>
              )}
              <button type="button" className="btn btn-secondary justify-center" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" />
                {t('share.print')}
              </button>
            </div>
            <ul className="mt-6 grid list-none gap-3 p-0 text-sm">
              <li className="flex items-start gap-2">
                <UserRound className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden="true" />
                {t('share.accounts')}
              </li>
              <li className="flex items-start gap-2">
                <Smartphone className="mt-0.5 size-4 shrink-0 text-brand-700" aria-hidden="true" />
                {t('share.app')}
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
