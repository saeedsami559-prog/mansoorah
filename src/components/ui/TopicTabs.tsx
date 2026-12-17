import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { useI18n } from '../../i18n';

export interface Topic {
  id: string;
  label: string;
  icon?: LucideIcon;
  count?: number;
}

/** The chosen topic, kept in the URL hash so links like /faq#pricing open that topic. */
export function useHashTab(ids: string[], fallback = ids[0]) {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const panel = useRef<HTMLDivElement>(null);
  const key = ids.join(',');
  const pick = (h: string) => (ids.includes(h) ? h : null);
  const [tab, setTab] = useState(() => pick(hash.slice(1)) ?? fallback);

  useEffect(() => {
    const h = pick(hash.slice(1));
    if (h) setTab(h);
  }, [hash, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onHash = () => {
      const h = pick(window.location.hash.slice(1));
      if (h) setTab(h);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (id: string) => {
    setTab(id);
    navigate({ hash: id }, { replace: true });
    const top = panel.current?.getBoundingClientRect().top ?? 0;
    if (top < 80) panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  // Keep the chosen id valid if the list changes.
  const current = ids.includes(tab) ? tab : fallback;
  return { tab: current, choose, panel: panel as RefObject<HTMLDivElement> };
}

/** Side box on desktop, swipeable row on phones. Clicking a topic swaps the panel. */
export function TopicTabs({
  items,
  active,
  onChange,
  label,
  heading,
  panelId,
}: {
  items: Topic[];
  active: string;
  onChange: (id: string) => void;
  label: string;
  heading?: string;
  panelId: string;
}) {
  const { t } = useI18n();
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    refs.current[active]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [active]);

  const onKey = (e: KeyboardEvent) => {
    const i = items.findIndex((x) => x.id === active);
    const rtl = document.documentElement.dir === 'rtl';
    let n = -1;
    if (e.key === 'ArrowDown' || e.key === (rtl ? 'ArrowLeft' : 'ArrowRight')) n = (i + 1) % items.length;
    else if (e.key === 'ArrowUp' || e.key === (rtl ? 'ArrowRight' : 'ArrowLeft')) n = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = items.length - 1;
    if (n < 0) return;
    e.preventDefault();
    onChange(items[n].id);
    refs.current[items[n].id]?.focus();
  };

  return (
    <nav className="card p-3 lg:sticky lg:top-28 lg:p-4" aria-label={label}>
      <p className="mb-2 hidden px-2 text-sm font-bold tracking-wide text-muted uppercase lg:block">
        {heading ?? t('common.onThisPage')}
      </p>
      <div
        role="tablist"
        onKeyDown={onKey}
        className="how-tabs -mx-1 flex gap-1 relative overflow-x-auto px-1 pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
        data-topic-tabs
      >
        {items.map((x) => {
          const on = x.id === active;
          return (
            <button
              key={x.id}
              ref={(el) => {
                refs.current[x.id] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${x.id}`}
              aria-selected={on}
              aria-controls={panelId}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(x.id)}
              data-topic-tab={x.id}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-[0.95rem] font-semibold whitespace-nowrap transition-colors lg:whitespace-normal ${
                on ? 'bg-brand-700 text-white' : 'text-ink hover:bg-brand-100 hover:text-brand-700'
              }`}
            >
              {x.icon && <x.icon className="size-[18px] shrink-0" aria-hidden="true" />}
              <span className="flex-1">{x.label}</span>
              {x.count !== undefined && (
                <span
                  className={`rounded-full px-2 text-xs font-bold ${on ? 'bg-white/20 text-white' : 'bg-surface-2 text-muted'}`}
                >
                  {x.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
