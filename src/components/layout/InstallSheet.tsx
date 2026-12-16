import { useEffect, useRef, useState } from 'react';
import { BellRing, CheckCircle2, Copy, Download, Smartphone, Share, X, Zap } from 'lucide-react';
import { useI18n, type TKey } from '../../i18n';
import { closeInstall, install, isPhone, promptInstall, useInstall } from '../../lib/install';
import { readJSON, writeJSON } from '../../lib/storage';
import { useToast } from '../ui/Toast';
import { track } from '../../lib/track';

/** A step text with the Share icon where it says {i} (as in the Smart Plant Pot's install sheet). */
export function StepText({ text }: { text: string }) {
  const [a, b] = text.split('{i}');
  return (
    <span>
      {a}
      {b !== undefined && (
        <>
          <span className="install-ic" aria-label="Share">
            <Share className="size-3.5" aria-hidden="true" />
          </span>
          {b}
        </>
      )}
    </span>
  );
}

export function Steps({ items }: { items: string[] }) {
  return (
    <ol className="install-steps">
      {items.map((s, i) => (
        <li key={s}>
          <b>{i + 1}</b>
          <StepText text={s} />
        </li>
      ))}
    </ol>
  );
}

/** The install sheet: every [Get the app] button opens it; one tap installs where the browser can. */
export function InstallSheet() {
  const { t } = useI18n();
  const toast = useToast();
  const { open, way } = useInstall();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    const done = () => toast(t('install.done'), 'success');
    window.addEventListener('mansoorah-installed', done);
    return () => window.removeEventListener('mansoorah-installed', done);
  }, [t, toast]);

  const k = (key: string) => t(`install.${key}` as TKey);
  const copy = () => {
    const url = location.origin + import.meta.env.BASE_URL;
    void navigator.clipboard?.writeText(url).then(
      () => toast(k('copied'), 'success'),
      () => toast(url, 'info'),
    );
  };

  return (
    <dialog
      ref={ref}
      onClose={closeInstall}
      onCancel={closeInstall}
      aria-labelledby="install-title"
      className="install-sheet m-auto w-[min(92vw,440px)] rounded-[24px] border border-line bg-surface p-0 text-ink shadow-[var(--shadow-lg)] backdrop:bg-[#0b2c6e]/45 backdrop:backdrop-blur-sm"
      data-install-sheet
    >
      <div className="relative p-6">
        <button
          type="button"
          onClick={closeInstall}
          className="btn btn-ghost btn-sm absolute end-3 top-3 !px-2"
          aria-label={t('common.close')}
        >
          <X className="size-5" aria-hidden="true" />
        </button>
        <div className="mb-4 flex items-center gap-3.5 pe-8">
          <img
            src={`${import.meta.env.BASE_URL}brand/icon-192.png`}
            alt=""
            width={64}
            height={64}
            className="rounded-[18px] shadow-[0_8px_22px_rgb(28_90_166/.35)]"
          />
          <div>
            <h2 id="install-title" className="text-xl font-extrabold">
              {k('title')}
            </h2>
            <p className="mt-1 text-sm text-muted">{k('sub')}</p>
          </div>
        </div>
        <ul className="install-why">
          <li>
            <span>
              <Smartphone className="size-4" aria-hidden="true" />
            </span>
            {k('why1')}
          </li>
          <li>
            <span>
              <BellRing className="size-4" aria-hidden="true" />
            </span>
            {k('why2')}
          </li>
          <li>
            <span>
              <Zap className="size-4" aria-hidden="true" />
            </span>
            {k('why3')}
          </li>
        </ul>
        <div className="mt-4" data-install-how={way}>
          {way === 'prompt' && (
            <button
              type="button"
              className="btn btn-primary w-full justify-center"
              onClick={() => {
                track('pwa_install', { from: 'sheet' });
                void promptInstall();
              }}
            >
              <Download className="size-4" aria-hidden="true" />
              {k('now')}
            </button>
          )}
          {way === 'iosSafari' && <Steps items={[k('ios1'), k('ios2'), k('ios3')]} />}
          {way === 'iosOther' && <Steps items={[k('iosOther'), k('ios3')]} />}
          {way === 'android' && <Steps items={[k('android'), k('ios3')]} />}
          {way === 'desktop' && <Steps items={[k('desktop')]} />}
          {way === 'firefox' && <p className="install-warn">{k('firefox')}</p>}
          {way === 'installed' && (
            <p className="install-ok">
              <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
              {k('installed')}
            </p>
          )}
          {way === 'inApp' && (
            <>
              <p className="install-warn">{k('inApp')}</p>
              <button type="button" className="btn btn-primary w-full justify-center" onClick={copy}>
                <Copy className="size-4" aria-hidden="true" />
                {k('copy')}
              </button>
            </>
          )}
        </div>
        <p className="mt-4 text-center text-xs text-muted">{k('note')}</p>
      </div>
    </dialog>
  );
}

/** On phones, from the second visit, a small card suggests the app (dismissed for 14 days with "Not now"). */
export function InstallNudge() {
  const { t } = useI18n();
  const { installed } = useInstall();
  const [show, setShow] = useState(false);
  const [out, setOut] = useState(false);
  useEffect(() => {
    try {
      if (!sessionStorage.getItem('mansoorah.v1.visit')) {
        sessionStorage.setItem('mansoorah.v1.visit', '1');
        writeJSON('visits', readJSON<number>('visits', 0) + 1);
      }
    } catch {
      /* ignore */
    }
    const id = window.setTimeout(() => {
      const later = readJSON<number>('installLater', 0);
      const touring = document.body.classList.contains('touring');
      if (isPhone && !touring && readJSON<number>('visits', 0) >= 2 && Date.now() - later > 14 * 86_400_000) setShow(true);
    }, 15_000);
    return () => window.clearTimeout(id);
  }, []);
  if (!show || installed) return null;
  const hide = () => {
    writeJSON('installLater', Date.now());
    setOut(true);
    window.setTimeout(() => setShow(false), 300);
  };
  return (
    <div className={`install-nudge ${out ? 'out' : ''}`} role="region" aria-label={t('install.nudge')} data-install-nudge>
      <img src={`${import.meta.env.BASE_URL}brand/icon-192.png`} alt="" width={44} height={44} />
      <div className="min-w-0 flex-1">
        <b className="block text-sm">{t('install.nudge')}</b>
        <small className="block text-xs text-muted">{t('install.nudgeSub')}</small>
      </div>
      <button
        type="button"
        className="btn btn-primary btn-sm"
        onClick={() => {
          hide();
          void install();
        }}
      >
        {t('install.short')}
      </button>
      <button type="button" className="btn btn-ghost btn-sm !px-2" onClick={hide} aria-label={t('install.later')}>
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}
