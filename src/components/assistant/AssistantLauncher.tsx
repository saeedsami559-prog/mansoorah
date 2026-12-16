import { lazy, Suspense, useState } from 'react';
import { MessageSquareText, X } from 'lucide-react';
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
        {open ? <X className="size-6" aria-hidden="true" /> : <MessageSquareText className="size-6" aria-hidden="true" />}
        {!open && (
          <span className="absolute -top-0.5 -end-0.5 size-3.5 rounded-full bg-[#D4A84B] ring-2 ring-white" aria-hidden="true" />
        )}
      </button>
    </>
  );
}
