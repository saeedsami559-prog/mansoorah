import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useI18n } from '../../i18n';

/** Shown when the connection drops (the saved app shell keeps working offline). */
export function OfflineNotice() {
  const { t } = useI18n();
  const [offline, setOffline] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (!offline) return null;
  return (
    <div role="status" className="bg-warning-bg text-warning">
      <p className="container-x flex items-center justify-center gap-2 py-2 text-sm font-semibold">
        <WifiOff className="size-4" aria-hidden="true" />
        {t('common.offline')}
      </p>
    </div>
  );
}
