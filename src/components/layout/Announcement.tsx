import { useState } from 'react';
import { Megaphone, X } from 'lucide-react';
import { useI18n } from '../../i18n';
import { getAnnouncement } from '../../lib/content';

/** Site-wide message the admin can switch on from /admin (e.g. an offer or holiday hours). */
export function Announcement() {
  const { t, lang } = useI18n();
  const a = getAnnouncement();
  const text = a ? (lang === 'ar' ? a.ar || a.en : a.en || a.ar) : '';
  const [hidden, setHidden] = useState(() => {
    try {
      return sessionStorage.getItem('mansoorah.v1.announcement') === text;
    } catch {
      return false;
    }
  });
  if (!a || !text || hidden) return null;
  return (
    <div className="bg-[#0B2C6E] text-white" role="note" data-announcement>
      <div className="container-x flex min-h-10 items-center justify-center gap-3 py-1.5 text-center text-sm font-medium">
        <Megaphone className="size-4 shrink-0 text-[#D4A84B]" aria-hidden="true" />
        <p>{text}</p>
        <button
          type="button"
          onClick={() => {
            setHidden(true);
            try {
              sessionStorage.setItem('mansoorah.v1.announcement', text);
            } catch {
              /* ignore */
            }
          }}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg text-white/80 hover:bg-white/10"
          aria-label={t('banner.dismiss')}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
