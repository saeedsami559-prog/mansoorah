import { useEffect, useState } from 'react';
import { MailCheck } from 'lucide-react';
import { useI18n } from '../../i18n';
import { useAuth } from '../../components/auth/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { authErrorText } from './shared';

/** Sends the sign-up confirmation e-mail again, at most once a minute. */
export function ResendConfirm({ email }: { email: string }) {
  const { t } = useI18n();
  const { resendConfirmation } = useAuth();
  const toast = useToast();
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (wait <= 0) return;
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(id);
  }, [wait]);
  const send = async () => {
    if (!email || busy || wait > 0) return;
    setBusy(true);
    const res = await resendConfirmation(email);
    setBusy(false);
    setWait(60);
    toast(res.ok ? t('auth.resent') : authErrorText(t, res));
  };
  return (
    <div className="mt-3 space-y-2">
      <p className="text-sm">{t('auth.checkSpam')}</p>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => void send()}
        disabled={busy || wait > 0 || !email}
        data-resend-confirm
      >
        <MailCheck className="size-4" aria-hidden="true" />
        {wait > 0 ? t('auth.resendWait', { s: wait }) : t('auth.resend')}
      </button>
    </div>
  );
}
