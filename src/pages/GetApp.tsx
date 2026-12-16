import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Download, Laptop, LayoutPanelTop, QrCode, Smartphone, Tablet, type LucideIcon } from 'lucide-react';
import { useI18n, type TKey } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { Steps } from '../components/layout/InstallSheet';
import { device as thisDevice, install, useInstall, type Device } from '../lib/install';
import { track } from '../lib/track';

const DEVICES: { id: Device; icon: LucideIcon }[] = [
  { id: 'iphone', icon: Smartphone },
  { id: 'ipad', icon: Tablet },
  { id: 'android', icon: Smartphone },
  { id: 'desktop', icon: Laptop },
];

/** "Get the app" (as in the Smart Plant Pot): one web app for every device, installed from the site. */
export default function GetApp() {
  const { t, tl, lang } = useI18n();
  const { installed, app } = useInstall();
  const [pick, setPick] = useState<Device>(thisDevice);
  const shot = (name: string) => `${import.meta.env.BASE_URL}brand/screens/${name}-${lang}.png`;
  const k = (key: string) => t(`install.page.${key}` as TKey);
  const HereIcon = DEVICES.find((d) => d.id === thisDevice)!.icon;

  return (
    <>
      <Seo title={t('meta.app.title')} description={t('meta.app.description')} />
      <section className="hero-band overflow-hidden" aria-labelledby="app-title">
        <div className="container-x grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_.95fr] lg:py-16">
          <div>
            <p className="text-sm font-bold tracking-wide text-gold">{k('kicker')}</p>
            <h1 id="app-title" className="mt-2 text-white text-[clamp(2rem,4.6vw,3.2rem)] leading-tight font-extrabold">
              {k('title')}
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">{k('sub')}</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {installed ? (
                <p className="install-ok" data-app-installed>
                  <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                  {t('install.installed')}
                </p>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  data-install
                  onClick={() => {
                    track('pwa_install', { from: 'app-page' });
                    void install();
                  }}
                >
                  <Download className="size-5" aria-hidden="true" />
                  {t('install.button')}
                </button>
              )}
              <Link to="/share" className="btn btn-secondary btn-lg">
                <QrCode className="size-5" aria-hidden="true" />
                {t('share.title')}
              </Link>
              <span className="chip">
                <HereIcon className="size-4" aria-hidden="true" />
                {k('thisDevice')}: {k(thisDevice)}
              </span>
            </div>
            <p className="mt-4 text-sm text-white/75">{k('same')}</p>
          </div>

          <div className="app-mockups" aria-hidden="true">
            <div className="mock-tablet">
              <img src={shot('tablet')} alt="" width={1180} height={820} loading="lazy" />
            </div>
            <div className="mock-phone">
              <span className="mock-notch" />
              <img src={shot('phone')} alt="" width={390} height={844} />
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="how-title">
        <div className="container-x grid gap-8 lg:grid-cols-2">
          <div className="card p-6">
            <h2 id="how-title" className="text-xl font-bold">
              {k('pick')}
            </h2>
            <div className="mt-4 grid grid-cols-4 gap-2" role="tablist" aria-label={k('pick')}>
              {DEVICES.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={pick === id}
                  className={`device-tab ${pick === id ? 'on' : ''}`}
                  onClick={() => setPick(id)}
                  data-device={id}
                >
                  <Icon className="size-6" aria-hidden="true" />
                  <span>{k(id)}</span>
                  {id === thisDevice && <i className="device-dot" title={k('thisDevice')} />}
                </button>
              ))}
            </div>
            <div className="mt-5" role="tabpanel">
              <Steps items={tl(`install.page.${pick}How` as TKey)} />
              {pick === thisDevice && !installed && (
                <button type="button" className="btn btn-primary mt-4 w-full justify-center" onClick={() => void install()}>
                  <Download className="size-4" aria-hidden="true" />
                  {k('open')}
                </button>
              )}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <LayoutPanelTop className="size-5 text-brand-700" aria-hidden="true" />
              {k('features')}
            </h2>
            <ul className="mt-4 grid list-none gap-3 p-0">
              {(['f1', 'f2', 'f3', 'f4'] as const).map((f) => (
                <li key={f} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#22b573]" aria-hidden="true" />
                  <span>{k(f)}</span>
                </li>
              ))}
            </ul>
            {app && <p className="install-ok mt-5">{t('install.installed')}</p>}
            <p className="mt-5 text-xs text-muted">{t('install.note')}</p>
          </div>
        </div>
      </section>
    </>
  );
}
