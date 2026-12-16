import { useEffect, useState } from 'react';
import { BellRing, Copy, KeyRound } from 'lucide-react';
import { useI18n } from '../i18n';
import { useToast } from '../components/ui/Toast';
import { BACKEND_ENABLED, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config/site';
import { makeVapidKeys } from '../lib/push';

const SECRETS_URL = 'https://supabase.com/dashboard/project/qdyjlniciknsfbvydewt/functions/secrets';

/** Admin helper for web push: shows whether the push function is ready and makes the VAPID keys in the browser. */
export default function AdminPush() {
  const { t } = useI18n();
  const toast = useToast();
  const [ready, setReady] = useState<boolean | null>(null);
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string } | null>(null);

  useEffect(() => {
    if (!BACKEND_ENABLED) return setReady(false);
    fetch(`${SUPABASE_URL}/functions/v1/push`, { headers: { apikey: SUPABASE_ANON_KEY }, signal: AbortSignal.timeout(8000) })
      .then((r) => setReady(r.ok))
      .catch(() => setReady(false));
  }, []);

  const copy = (v: string) => void navigator.clipboard?.writeText(v).then(() => toast(t('push.copied')));

  return (
    <section className="space-y-3 border-t border-line p-4 sm:p-6" data-admin-push>
      <h2 className="flex items-center gap-2 font-heading text-lg font-extrabold text-heading">
        <BellRing className="size-5 text-brand-700" aria-hidden="true" />
        {t('push.title')}
      </h2>
      <p className="text-sm">{ready === null ? t('push.checking') : ready ? t('push.ready') : t('push.notReady')}</p>
      {!ready && (
        <>
          <ol className="list-decimal space-y-1 ps-5 text-sm text-muted">
            <li>{t('push.step1')}</li>
            <li>
              {t('push.step2')}{' '}
              <a href={SECRETS_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline">
                {t('push.secretsLink')}
              </a>
            </li>
            <li>{t('push.step3')}</li>
          </ol>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void makeVapidKeys().then(setKeys)}>
            <KeyRound className="size-4" aria-hidden="true" />
            {t('push.make')}
          </button>
          {keys && (
            <dl className="grid gap-2 text-sm">
              {(
                [
                  ['VAPID_PUBLIC_KEY', keys.publicKey],
                  ['VAPID_PRIVATE_KEY', keys.privateKey],
                  ['VAPID_SUBJECT', 'mailto:saeedsami559@gmail.com'],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-surface-2 p-3">
                  <dt className="flex items-center justify-between gap-2 text-xs font-bold">
                    <span dir="ltr">{k}</span>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => copy(v)} aria-label={t('push.copy')}>
                      <Copy className="size-4" aria-hidden="true" />
                    </button>
                  </dt>
                  <dd className="mt-1 font-mono text-xs break-all" dir="ltr">
                    {v}
                  </dd>
                </div>
              ))}
              <p className="text-xs text-muted">{t('push.privateNote')}</p>
            </dl>
          )}
        </>
      )}
    </section>
  );
}
