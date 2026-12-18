import {
  createContext,
  lazy,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { safeNext } from '../../pages/auth/shared';
import { X } from 'lucide-react';
import { useI18n } from '../../i18n';
import { Logo } from '../ui/Logo';
import { ROLE_HOME, useAuth } from './AuthContext';

export type AuthMode = 'login' | 'signup' | 'forgot';

interface AuthModalState {
  mode: AuthMode | null;
  /** Open the sign-in window over the current page. `next`: where to go once signed in (default: stay here). */
  open: (mode: AuthMode, next?: string) => void;
  setMode: (mode: AuthMode) => void;
  close: () => void;
}

const Ctx = createContext<AuthModalState | null>(null);

const Login = lazy(() => import('../../pages/auth/Login'));
const Signup = lazy(() => import('../../pages/auth/Signup'));
const Forgot = lazy(() => import('../../pages/auth/ForgotPassword'));

/** Sign-in lives in one window over the page (as in the team's Smart Plant Pot), never on a page with menus. */
export function AuthModalProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<AuthMode | null>(null);
  const [next, setNext] = useState<string | undefined>();
  const open = useCallback((m: AuthMode, n?: string) => {
    setNext(n);
    setModeState(m);
  }, []);
  const close = useCallback(() => setModeState(null), []);
  const value = useMemo(() => ({ mode, open, setMode: setModeState, close }), [mode, open, close]);
  // Every sign-in link on the site (/login, /signup, /forgot-password) opens this window instead of leaving the page.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || a.origin !== location.origin) return;
      const base = import.meta.env.BASE_URL.replace(/\/$/, '');
      const path = a.pathname.startsWith(base) ? a.pathname.slice(base.length) : a.pathname;
      const m = ({ '/login': 'login', '/signup': 'signup', '/forgot-password': 'forgot' } as const)[path];
      if (!m) return;
      e.preventDefault();
      const n = new URLSearchParams(a.search).get('next');
      open(m, n ? safeNext(n, '/') : undefined);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [open]);
  return (
    <Ctx.Provider value={value}>
      {children}
      {mode && <AuthWindow mode={mode} next={next} />}
    </Ctx.Provider>
  );
}

export function useAuthModal() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuthModal outside AuthModalProvider');
  return v;
}

function AuthWindow({ mode, next }: { mode: AuthMode; next?: string }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const { setMode, close } = useAuthModal();
  const navigate = useNavigate();
  const card = useRef<HTMLDivElement>(null);
  const back = useRef<Element | null>(null);

  // Signed in: close, then go where asked; technicians, shops and the admin start on their own dashboards.
  useEffect(() => {
    if (!user) return;
    close();
    if (next) navigate(next, { replace: true });
    else if (user.role !== 'customer') navigate(ROLE_HOME[user.role], { replace: true });
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the page behind still, Escape closes, and focus comes back to where it was.
  useEffect(() => {
    back.current = document.activeElement;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab' || !card.current) return;
      const f = [...card.current.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea')].filter(
        (x) => !x.hasAttribute('disabled') && x.offsetParent !== null,
      );
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      html.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
      (back.current as HTMLElement | null)?.focus?.();
    };
  }, [close]);

  // Put the cursor in the first field whenever the window opens or switches.
  useEffect(() => {
    const id = window.setTimeout(() => card.current?.querySelector<HTMLInputElement>('input:not([type=checkbox])')?.focus(), 120);
    return () => window.clearTimeout(id);
  }, [mode]);

  const tab = (m: 'login' | 'signup', label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => setMode(m)}
      className={`flex-1 cursor-pointer rounded-xl px-3 py-2 text-sm font-bold transition-colors ${mode === m ? 'bg-surface text-heading shadow-sm' : 'text-muted hover:text-ink'}`}
    >
      {label}
    </button>
  );

  return (
    <div
      className="auth-backdrop fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[#030712]/60 p-4 backdrop-blur-md"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      data-auth-window={mode}
    >
      <div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="auth-card card relative my-6 w-full max-w-[460px] p-6 sm:p-8"
      >
        <button
          type="button"
          onClick={close}
          className="btn btn-ghost btn-sm absolute end-3 top-3 !px-2"
          aria-label={t('common.close')}
          data-auth-close
        >
          <X className="size-5" aria-hidden="true" />
        </button>
        <div className="mb-5 flex justify-center">
          <Logo to={null} />
        </div>
        {mode !== 'forgot' && (
          <div role="tablist" className="mb-6 flex gap-1 rounded-2xl bg-surface-2 p-1">
            {tab('login', t('auth.loginTitle'))}
            {tab('signup', t('auth.tabSignup'))}
          </div>
        )}
        <Suspense fallback={<div className="min-h-64" role="status" aria-label={t('common.loading')} />}>
          {mode === 'login' ? <Login /> : mode === 'signup' ? <Signup /> : <Forgot />}
        </Suspense>
      </div>
    </div>
  );
}

/**
 * Old links (/login, /signup, /forgot-password, email links, "next" redirects) still work:
 * they land on the page they point to and the sign-in window opens over it.
 */
export function AuthEntry({ mode }: { mode: AuthMode }) {
  const { user, loading } = useAuth();
  const { open } = useAuthModal();
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    // Wait until a sign-in carried in an email link (in the address) has been read.
    if (loading) return;
    const asked = params.get('next');
    const dest = safeNext(asked, '/');
    if (user) {
      navigate(asked ? dest : ROLE_HOME[user.role], { replace: true });
      return;
    }
    navigate(dest + (hash && !hash.includes('access_token') ? hash : ''), { replace: true });
    open(mode, asked ? dest : undefined);
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="min-h-[60dvh]" aria-hidden="true" />;
}
