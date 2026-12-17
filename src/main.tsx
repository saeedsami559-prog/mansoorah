import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import './styles/index.css';
import App from './App';
import { I18nProvider, detectLang, loadLang } from './i18n';
import { loadContent } from './lib/content';
import { ThemeProvider } from './components/layout/theme';
import { ToastProvider } from './components/ui/Toast';
import { BookingProvider } from './components/booking/BookingContext';
import { AuthProvider } from './components/auth/AuthContext';

// GitHub Pages SPA fallback: 404.html stores the requested path, we restore it before routing.
try {
  const redirect = sessionStorage.getItem('mansoorah.redirect');
  if (redirect) {
    sessionStorage.removeItem('mansoorah.redirect');
    window.history.replaceState(null, '', redirect);
  }
} catch {
  /* ignore */
}

// After a new deploy, an open tab can ask for page files that no longer exist. Reload once to get the new ones.
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (sessionStorage.getItem('mansoorah.reloaded')) return;
    sessionStorage.setItem('mansoorah.reloaded', '1');
  } catch {
    return;
  }
  e.preventDefault();
  window.location.reload();
});
window.setTimeout(() => {
  try {
    sessionStorage.removeItem('mansoorah.reloaded');
  } catch {
    /* ignore */
  }
}, 10000);

// After the first page has loaded, fetch the other pages quietly so moving between them is instant.
window.addEventListener('load', () => {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  const idle = (cb: () => void) =>
    'requestIdleCallback' in window ? window.requestIdleCallback(cb, { timeout: 4000 }) : globalThis.setTimeout(cb, 2500);
  window.setTimeout(
    () =>
      idle(() => {
        const pages = import.meta.glob(['./pages/*.tsx', '!./pages/Admin*.tsx']);
        void Object.values(pages).reduce<Promise<unknown>>(
          (p, load) => p.then(() => load().catch(() => undefined)),
          Promise.resolve(),
        );
      }),
    1500,
  );
});

// After a new deploy, an open tab may ask for page files that no longer exist: reload once to get the new version.
window.addEventListener('vite:preloadError', (e) => {
  try {
    const k = 'mansoorah.v1.reloaded';
    const last = Number(sessionStorage.getItem(k) || 0);
    if (Date.now() - last < 30_000) return;
    sessionStorage.setItem(k, String(Date.now()));
    e.preventDefault();
    location.reload();
  } catch {
    /* storage blocked: let the error page show */
  }
});

const initialLang = detectLang();
Promise.all([loadLang(initialLang), loadContent().catch(() => undefined)]).finally(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter
        basename={import.meta.env.BASE_URL.replace(/\/$/, '')}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <ThemeProvider>
          <I18nProvider initial={initialLang}>
            <ToastProvider>
              <AuthProvider>
                <BookingProvider>
                  <App />
                </BookingProvider>
              </AuthProvider>
            </ToastProvider>
          </I18nProvider>
        </ThemeProvider>
      </BrowserRouter>
    </StrictMode>,
  ),
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    import('virtual:pwa-register')
      .then(({ registerSW }) =>
        registerSW({
          immediate: true,
          // Look for a new version whenever the tab comes back and every 30 minutes,
          // so a fresh deploy reaches people without a hard refresh.
          onRegisteredSW(_url, reg) {
            if (!reg) return;
            const check = () => void reg.update().catch(() => {});
            setInterval(check, 30 * 60 * 1000);
            document.addEventListener('visibilitychange', () => {
              if (document.visibilityState === 'visible') check();
            });
          },
        }),
      )
      .catch(() => {});
  });
}
