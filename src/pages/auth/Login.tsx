import { startTour } from '../../data/tour';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowRight, LogIn, Mail } from 'lucide-react';
import { useI18n, type TKey } from '../../i18n';
import { Seo } from '../../components/layout/Seo';
import { Field, describedBy } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { AuthLayout } from './AuthLayout';
import { ROLE_HOME, useAuth, type Role } from '../../components/auth/AuthContext';
import { ResendConfirm } from './ResendConfirm';
import { authErrorText, safeNext } from './shared';
import { PasswordInput } from './PasswordInput';
import { track } from '../../lib/track';

const schema = z.object({
  email: z.string().trim().email('auth.errEmail'),
  password: z.string().min(8, 'auth.errPassword'),
  remember: z.boolean().optional(),
});
type Values = z.infer<typeof schema>;

export default function Login() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const toast = useToast();
  const { signIn, live, user, loading } = useAuth();
  const [params] = useSearchParams();
  const explicitNext = params.get('next');
  const next = safeNext(explicitNext, params.get('welcome') ? '/' : '/bookings');
  const [formError, setFormError] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });
  const err = (k?: string) => (k ? t(k as TKey) : undefined);

  // Where a signed-in person belongs: technicians, shops and the admin start on their own dashboards.
  const target = (role?: Role) => {
    const home = role && role !== 'customer' ? ROLE_HOME[role] : null;
    return home && (!explicitNext || next === '/') ? home : next;
  };
  // Already signed in (old link, back button, a new tab): never show the form again.
  useEffect(() => {
    if (!loading && user) navigate(target(user.role), { replace: true });
  }, [loading, user]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = async (v: Values) => {
    setFormError(null);
    setUnconfirmed(null);
    const res = await signIn(v.email, v.password);
    if (!res.ok) {
      setFormError(authErrorText(t, res));
      if (res.error === 'notConfirmed') setUnconfirmed(v.email.trim());
      return;
    }
    track('login', { live });
    toast(t('auth.welcomeBackName', { name: v.email.split('@')[0] }));
    navigate(target(res.role), { replace: true });
  };

  return (
    <>
      <Seo title={t('meta.login.title')} description={t('meta.login.description')} noindex />
      <AuthLayout title={t('auth.welcomeBack')} text={t('auth.welcomeText')} crumb={t('auth.loginTitle')} extras>
        <h1 className="text-[1.75rem] font-extrabold">{t('auth.loginTitle')}</h1>
        <p className="mt-1 text-muted">{t('auth.welcomeText')}</p>
        {/* judges and visitors can see the whole site without an account (like the Smart Plant Pot's landing) */}
        <button
          type="button"
          className="btn btn-secondary mt-4 w-full cursor-pointer border-[#22b573]/60"
          data-tour-start
          onClick={() => {
            track('tour_start', { from: 'login' });
            startTour();
          }}
        >
          🎬 {t('tour.start')}
        </button>
        <button
          type="button"
          className="btn btn-ghost mt-2 w-full cursor-pointer"
          data-guest
          onClick={() => {
            track('guest_enter');
            navigate(safeNext(params.get('next'), '/'), { replace: true });
          }}
        >
          {t('auth.guest')}
          <ArrowRight className="flip-rtl size-4" aria-hidden="true" />
        </button>
        <div aria-live="assertive">
          {formError && (
            <p
              role="alert"
              className="mt-5 flex items-center gap-2 rounded-xl border border-danger/40 bg-danger-bg p-3 text-sm font-semibold text-danger"
            >
              <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
              {formError}
            </p>
          )}
          {unconfirmed && <ResendConfirm email={unconfirmed} />}
        </div>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Field id="l-email" label={t('auth.email')} error={err(errors.email?.message)}>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute start-3.5 top-1/2 size-5 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="l-email"
                type="email"
                dir="ltr"
                autoComplete="email"
                placeholder={t('auth.emailPh')}
                className="input !ps-11"
                aria-invalid={!!errors.email}
                aria-describedby={describedBy('l-email', errors.email?.message)}
                {...register('email')}
              />
            </div>
          </Field>
          <Field id="l-password" label={t('auth.password')} error={err(errors.password?.message)}>
            <PasswordInput
              id="l-password"
              autoComplete="current-password"
              placeholder={t('auth.passwordPh')}
              aria-invalid={!!errors.password}
              aria-describedby={describedBy('l-password', errors.password?.message)}
              {...register('password')}
            />
          </Field>
          <div className="flex items-center justify-between gap-3 text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" className="check" {...register('remember')} />
              {t('auth.remember')}
            </label>
            <Link to="/forgot-password" className="font-semibold">
              {t('auth.forgot')}
            </Link>
          </div>
          <button type="submit" className="btn btn-primary btn-lg w-full" disabled={isSubmitting}>
            <LogIn className="flip-rtl size-5" aria-hidden="true" />
            {t('auth.submitLogin')}
          </button>
        </form>
        <p className="mt-6 text-center text-sm">
          {t('auth.noAccount')}{' '}
          <Link to={`/signup${params.get('next') ? `?next=${encodeURIComponent(next)}` : ''}`} className="font-semibold">
            {t('auth.signupLink')}
          </Link>
        </p>
        <p className="mt-4 rounded-xl bg-surface-2 p-3 text-xs text-muted">{live ? t('auth.liveNote') : t('auth.demoNote')}</p>
      </AuthLayout>
    </>
  );
}
