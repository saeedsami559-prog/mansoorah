import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';

type VTDocument = Document & { startViewTransition?: (cb: () => Promise<void> | void) => { finished: Promise<void> } };

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Resolves once the lazy page has replaced the loading placeholder (or after `max` ms). */
function pageReady(max = 350): Promise<void> {
  const start = performance.now();
  return new Promise((resolve) => {
    const tick = () => {
      if (!document.querySelector('[data-page-fallback]') || performance.now() - start > max) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/**
 * Cinematic page changes: internal link clicks run inside the browser's View Transitions API, so the old
 * page fades back while the new one rises in. Browsers without the API, reduced motion, new-tab clicks,
 * downloads and same-page hash links keep the normal behaviour.
 */
export function PageTransitions() {
  const navigate = useNavigate();
  useEffect(() => {
    const doc = document as VTDocument;
    if (!doc.startViewTransition) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      // Phones and the installed app keep instant page changes (the app has its own light page animation).
      if (document.documentElement.classList.contains('is-app') || window.matchMedia('(pointer: coarse)').matches) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download') || a.dataset.noTransition != null) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (!url.pathname.startsWith(BASE + '/') && url.pathname !== BASE)) return;
      if (url.pathname === location.pathname) return; // same page (hash or query): leave it to the router
      e.preventDefault();
      const to = url.pathname.slice(BASE.length) + url.search + url.hash;
      doc.startViewTransition!(async () => {
        flushSync(() => navigate(to));
        await pageReady();
      });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [navigate]);
  return null;
}
