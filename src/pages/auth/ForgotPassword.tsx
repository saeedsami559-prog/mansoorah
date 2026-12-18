import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Mail, Send } from 'lucide-react';
import { useI18n, type TKey } from '../../i18n';
import { Field, describedBy } from '../../components/ui/Field';
import { useAuth } from '../../components/auth/AuthContext';
import { useAuthModal } from '../../components/auth/AuthModal';

const schema = z.object({ email: z.string().trim().email('auth.errEmail') });
type Values = z.infer<typeof schema>;

export default function ForgotPassword() {
  const { t } = useI18n();
  const [sent, setSent] = useState<string | null>(null);
  const { resetPassword, live } = useAuth();
  const { setMode } = useAuthModal();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });
  const err = (k?: string) => (k ? t(k as TKey) : undefined);
  return (
    <>
      <h1 id="auth-title" className="text-center text-2xl font-extrabold">
        {t('auth.forgotTitle')}
      </h1>
      <p className="mt-1 text-muted">{t('auth.forgotText')}</p>
      <div aria-live="polite">
        {sent && (
          <p className="mt-6 flex items-start gap-2 rounded-xl bg-success-bg p-4 text-sm font-medium text-success-ink">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            {t(live ? 'auth.resetSentLive' : 'auth.resetSent', { email: sent })}
          </p>
        )}
      </div>
      <form
        className="mt-6 space-y-4"
        onSubmit={handleSubmit(async (v) => {
          await resetPassword(v.email);
          setSent(v.email);
        })}
        noValidate
      >
        <Field id="f-email" label={t('auth.email')} error={err(errors.email?.message)}>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              id="f-email"
              type="email"
              dir="ltr"
              autoComplete="email"
              placeholder={t('auth.emailPh')}
              className="input !ps-11"
              aria-invalid={!!errors.email}
              aria-describedby={describedBy('f-email', errors.email?.message)}
              {...register('email')}
            />
          </div>
        </Field>
        <button type="submit" className="btn btn-primary btn-lg w-full">
          <Send className="flip-rtl size-5" aria-hidden="true" />
          {t('auth.submitForgot')}
        </button>
      </form>
      <p className="mt-6 text-center text-sm">
        <button
          type="button"
          onClick={() => setMode('login')}
          className="inline-flex items-center gap-1 cursor-pointer border-0 bg-transparent p-0 font-semibold text-brand-700 hover:underline [:root[data-theme=dark]_&]:text-[#8FC3FF]"
        >
          <ArrowLeft className="flip-rtl size-4" aria-hidden="true" />
          {t('auth.backToLogin')}
        </button>
      </p>
      <p className="mt-4 text-center text-sm">
        {t('auth.noAccount')}{' '}
        <button
          type="button"
          onClick={() => setMode('signup')}
          className="cursor-pointer border-0 bg-transparent p-0 font-semibold text-brand-700 hover:underline [:root[data-theme=dark]_&]:text-[#8FC3FF]"
        >
          {t('auth.signupLink')}
        </button>
      </p>
    </>
  );
}
