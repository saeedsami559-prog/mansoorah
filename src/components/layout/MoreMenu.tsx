import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, LayoutGrid } from 'lucide-react';
import { useI18n, type TKey } from '../../i18n';
import { useAuth } from '../auth/AuthContext';
import { SITE_PAGES } from '../../data/sitePages';

/** Pages already in the main bar are left out of the menu. */
const IN_BAR = new Set(['/services', '/technicians', '/how-it-works', '/bookings', '/explore']);

function usePages() {
  const { user } = useAuth();
  return SITE_PAGES.map((g) => ({
    ...g,
    pages: g.pages.filter((p) => !IN_BAR.has(p.to) && (!p.role || user?.role === p.role)),
  })).filter((g) => g.pages.length);
}

/** Desktop "More" drop-down: opens on click, closes on Escape, outside click or navigation. */
export function MoreMenu() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const groups = usePages();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const active = pathname.startsWith('/more') || groups.some((g) => g.pages.some((p) => pathname.startsWith(p.to)));

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  const links = () => Array.from(root.current?.querySelectorAll<HTMLAnchorElement>('[data-more-item]') ?? []);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    if (!open) {
      setOpen(true);
      requestAnimationFrame(() => links()[0]?.focus());
      return;
    }
    const all = links();
    const i = all.indexOf(document.activeElement as HTMLAnchorElement);
    const n = e.key === 'ArrowDown' ? (i + 1) % all.length : (i - 1 + all.length) % all.length;
    all[n]?.focus();
  };

  let n = 0;
  return (
    <div ref={root} className="relative" onKeyDown={onKey}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={`more-trigger relative flex items-center gap-1 rounded-lg px-3 py-2 text-[0.95rem] font-semibold whitespace-nowrap transition-colors ${
          open || active ? 'text-brand-700 [:root[data-theme=dark]_&]:text-brand-900' : 'text-ink hover:text-brand-700'
        } ${open ? 'bg-brand-100' : ''}`}
        data-more-trigger
      >
        {t('more.nav')}
        <ChevronDown className={`size-4 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        {active && !open && <span className="absolute inset-x-3 -bottom-[3px] h-[3px] rounded-full bg-gold" aria-hidden="true" />}
      </button>
      {open && (
        <div
          id={id}
          className="more-panel absolute end-0 top-[calc(100%+10px)] z-50 w-[min(560px,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-3 shadow-[var(--shadow-lg)]"
          data-more-menu
        >
          <div className="grid gap-x-2 gap-y-3 sm:grid-cols-2">
            {groups.map((g) => (
              <div key={g.group}>
                <p
                  className="more-item px-3 pt-1 pb-1.5 text-xs font-bold tracking-wide text-muted uppercase"
                  style={{ '--i': n++ } as React.CSSProperties}
                >
                  {t(`more.groups.${g.group}` as TKey)}
                </p>
                <ul className="m-0 list-none p-0">
                  {g.pages.map((p) => (
                    <li key={p.id} className="more-item" style={{ '--i': n++ } as React.CSSProperties}>
                      <Link
                        to={p.to}
                        data-more-item
                        className={`group flex items-center gap-3 rounded-xl px-3 py-2 no-underline transition-colors hover:bg-brand-100 focus-visible:bg-brand-100 ${
                          pathname.startsWith(p.to) ? 'bg-brand-100' : ''
                        }`}
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-brand-700 transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-6 [:root[data-theme=dark]_&]:text-brand-900">
                          <p.icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="text-[0.93rem] font-semibold text-ink group-hover:text-brand-700">{t(p.label)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <Link
            to="/more"
            data-more-item
            className="more-item mt-3 flex items-center justify-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm font-bold text-brand-700 no-underline transition-colors hover:bg-brand-100 [:root[data-theme=dark]_&]:text-brand-900"
            style={{ '--i': n++ } as React.CSSProperties}
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
            {t('more.title')}
          </Link>
        </div>
      )}
    </div>
  );
}

/** Phone menu section: a "More" row that unfolds the same pages. */
export function MoreMenuMobile() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const groups = usePages();
  const id = useId();
  let n = 0;
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-xl px-4 py-3 font-semibold text-ink hover:bg-surface-2"
        data-more-mobile
      >
        {t('more.nav')}
        <ChevronDown className={`size-5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      <div id={id} className={`more-fold ${open ? 'is-open' : ''}`} hidden={!open}>
        <div className="grid grid-cols-2 gap-1 px-2 pb-2">
          {groups.flatMap((g) =>
            g.pages.map((p) => (
              <Link
                key={p.id}
                to={p.to}
                className="more-item flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink no-underline hover:bg-brand-100"
                style={{ '--i': n++ } as React.CSSProperties}
              >
                <p.icon className="size-4 shrink-0 text-brand-700 [:root[data-theme=dark]_&]:text-brand-900" aria-hidden="true" />
                {t(p.label)}
              </Link>
            )),
          )}
          <Link
            to="/more"
            className="more-item col-span-2 mt-1 flex items-center justify-center gap-2 rounded-xl border border-line px-3 py-2.5 text-sm font-bold text-brand-700 no-underline [:root[data-theme=dark]_&]:text-brand-900"
            style={{ '--i': n++ } as React.CSSProperties}
          >
            <LayoutGrid className="size-4" aria-hidden="true" />
            {t('more.title')}
          </Link>
        </div>
      </div>
    </div>
  );
}
