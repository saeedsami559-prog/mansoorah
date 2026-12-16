import { useId, useMemo, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useI18n } from '../../i18n';
import { matchServices, normalize } from '../../lib/assistant';
import { visibleServices } from '../../data/services';
import { ServiceIcon } from '../service/ServiceIcon';

/** Instant service search with suggestions (accessible combobox), like the search bar of a delivery app. */
export function HeroSearch() {
  const { t, loc, omr } = useI18n();
  const navigate = useNavigate();
  const id = useId();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const needle = normalize(q);
    if (!needle) return [];
    const byWord = matchServices(q);
    const byTitle = visibleServices().filter((s) => normalize(`${s.title.en} ${s.title.ar}`).includes(needle));
    return [...new Map([...byWord, ...byTitle].map((s) => [s.slug, s])).values()].slice(0, 5);
  }, [q]);
  const items = [
    ...results.map((s) => ({ to: `/services/${s.slug}`, s })),
    ...(q.trim() ? [{ to: `/services?q=${encodeURIComponent(q.trim())}`, s: null }] : []),
  ];

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(items.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault();
      go(items[active].to);
    } else if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div className="relative mt-7 max-w-xl" data-hero-search>
      <label htmlFor={`${id}-q`} className="mb-2 block text-sm font-semibold text-white/90">
        {t('home.search.label')}
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-[#5B6B85]"
          aria-hidden="true"
        />
        <input
          id={`${id}-q`}
          type="search"
          role="combobox"
          aria-expanded={open && items.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && items[active] ? `${id}-o${active}` : undefined}
          className="input !min-h-14 !rounded-2xl !border-transparent !bg-white !ps-12 !text-base !text-[#0E1A33] shadow-lg"
          placeholder={t('home.search.placeholder')}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKey}
          autoComplete="off"
        />
      </div>
      {open && items.length > 0 && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-2 list-none overflow-hidden rounded-2xl border border-line bg-surface p-1 text-ink shadow-[var(--shadow-lg)]"
        >
          {items.map((it, i) => (
            <li
              key={it.to}
              id={`${id}-o${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                go(it.to);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${i === active ? 'bg-brand-100' : ''}`}
            >
              {it.s ? (
                <>
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700">
                    <ServiceIcon slug={it.s.slug} />
                  </span>
                  <span className="flex-1 font-semibold">{loc(it.s.title)}</span>
                  <span className="text-xs font-bold text-brand-700 [:root[data-theme=dark]_&]:text-brand-900">
                    {t('home.search.from', { price: omr(it.s.price) })}
                  </span>
                </>
              ) : (
                <span className="flex items-center gap-2 text-muted">
                  <Search className="size-4" aria-hidden="true" />
                  {t('home.search.noMatch', { q: q.trim() })}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
