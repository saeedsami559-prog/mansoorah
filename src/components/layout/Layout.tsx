import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { useI18n } from '../../i18n';
import { InstallNudge, InstallSheet } from './InstallSheet';
import { useInstall } from '../../lib/install';
import { track } from '../../lib/track';
import { ErrorBoundary } from './ErrorBoundary';
import { BottomTabs } from './BottomTabs';
import { OfflineNotice } from './OfflineNotice';
import { Announcement } from './Announcement';
import { AssistantLauncher } from '../assistant/AssistantLauncher';
import { JudgeTour } from '../tour/JudgeTour';
import { Link } from 'react-router-dom';
import { EntryGate } from './EntryGate';
import { RoleGate } from './RoleGate';
import { PerfMeter } from './PerfMeter';
import { AuthModalProvider } from '../auth/AuthModal';

function PageFallback() {
  const { t } = useI18n();
  return (
    <div className="container-x min-h-[100dvh] py-24 text-center text-muted" role="status" data-page-fallback>
      {t('common.loading')}
    </div>
  );
}

export function Layout() {
  const { t } = useI18n();
  const { pathname, hash } = useLocation();
  const { app } = useInstall();
  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    track('page_view', { path: pathname });
  }, [pathname, hash]);
  // Setting a new password from an email link is a focused page: no menus, tabs or footer around it.
  const focused = pathname === '/reset-password';
  return (
    <AuthModalProvider>
      <div className="app-shell flex min-h-dvh flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] xl:pb-0">
        <a
          href="#main"
          className="skip-link"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('main')?.focus();
          }}
        >
          {t('common.skip')}
        </a>
        <EntryGate />
        <RoleGate />
        <PerfMeter />
        <OfflineNotice />
        {!app && !focused && <Announcement />}
        <Header minimal={focused} />
        <main id="main" tabIndex={-1} className="flex-1 outline-none" data-app-page={app || undefined}>
          <ErrorBoundary
            resetKey={pathname}
            fallback={
              <div className="container-x py-24 text-center">
                <p className="text-lg font-semibold">{t('notFound.title')}</p>
                <Link to="/" className="btn btn-primary mt-6">
                  {t('notFound.home')}
                </Link>
              </div>
            }
          >
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
        {!app && !focused && <Footer />}
        <InstallNudge />
        <InstallSheet />
        {!focused && <AssistantLauncher />}
        <JudgeTour />
        {!focused && <BottomTabs />}
      </div>
    </AuthModalProvider>
  );
}
