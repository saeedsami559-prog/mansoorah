import { useEffect, useState, type MouseEvent } from 'react';
import { useI18n } from '../../i18n';

export function Toc({ items }: { items: { id: string; label: string }[] }) {
  const { t } = useI18n();
  const [active, setActive] = useState(items[0]?.id);

  const ids = items.map((it) => it.id).join(',');
  // Highlight the section that is on screen.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        const first = items.find((it) => seen.get(it.id));
        if (first) setActive(first.id);
      },
      { rootMargin: '-120px 0px -55% 0px' },
    );
    for (const it of items) {
      const el = document.getElementById(it.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [ids]); // eslint-disable-line react-hooks/exhaustive-deps

  const go = (e: MouseEvent, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(history.state, '', `#${id}`);
    setActive(id);
  };

  return (
    <nav aria-label={t('common.onThisPage')} className="card p-5 lg:sticky lg:top-28" data-toc>
      <p className="mb-3 text-sm font-bold tracking-wide text-muted uppercase">{t('common.onThisPage')}</p>
      <ol className="m-0 list-none space-y-1 p-0">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              onClick={(e) => go(e, it.id)}
              aria-current={active === it.id ? 'location' : undefined}
              className={`block rounded-lg px-3 py-2 text-[0.95rem] font-semibold no-underline transition-colors ${
                active === it.id
                  ? 'bg-brand-100 text-brand-700 [:root[data-theme=dark]_&]:text-brand-900'
                  : 'text-ink hover:bg-brand-100 hover:text-brand-700'
              }`}
            >
              {it.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
