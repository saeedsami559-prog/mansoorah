import { lazy, Suspense, useState } from 'react';
import { X } from 'lucide-react';
import { useI18n } from '../../i18n';

// The chat window loads only when opened, so it never slows the first page.
const AssistantPanel = lazy(() => import('./AssistantPanel'));

export function AssistantLauncher() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      {open && (
        <Suspense fallback={null}>
          <AssistantPanel onClose={() => setOpen(false)} />
        </Suspense>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? t('assistant.close') : t('assistant.open')}
        className={`fixed end-4 bottom-[4.75rem] z-[56] ${open ? 'max-lg:hidden' : ''} grid size-14 cursor-pointer place-items-center rounded-full bg-gradient-to-br from-[#1C5AA6] to-[#0B2C6E] text-white shadow-[var(--shadow-lg)] ring-4 ring-white/70 transition-transform hover:scale-105 lg:bottom-6 [:root[data-theme=dark]_&]:ring-[#0f1d36]`}
        data-testid="assistant-launcher"
      >
        {open ? <X className="size-6" aria-hidden="true" /> : <MansoorFace />}
        {!open && (
          <span className="absolute -top-0.5 -end-0.5 size-3.5 rounded-full bg-[#D4A84B] ring-2 ring-white" aria-hidden="true" />
        )}
      </button>
    </>
  );
}

/**
 * "Mansoor", the assistant's mascot: a little house with a screen face – the same idea as the
 * Smart Plant Pot's OLED face and the VEX drone guide. It blinks now and then.
 */
export function MansoorFace({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M6 22 L24 8 L42 22" fill="none" stroke="#D4A84B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="11" y="20" width="26" height="20" rx="6" fill="#0E1A33" />
      <g className="mansoor-eyes">
        <circle cx="19" cy="28" r="2.6" fill="#6FB3FF" />
        <circle cx="29" cy="28" r="2.6" fill="#6FB3FF" />
      </g>
      <path d="M19 34 q5 4 10 0" stroke="#6FB3FF" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
