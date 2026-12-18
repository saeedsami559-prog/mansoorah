import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BACKEND_ENABLED, HERE_URL } from '../../config/site';
import { getSupabase } from '../../lib/supabase';
import { readJSON, removeKey, writeJSON } from '../../lib/storage';
import { sha256 } from '../../lib/auth';

export type Role = 'customer' | 'technician' | 'shop' | 'admin';

/** Where each kind of account starts: every role has its own home. */
export const ROLE_HOME: Record<Role, string> = { customer: '/', technician: '/tech', shop: '/shop', admin: '/admin' };

export interface Account {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: Role;
  /** Technician profile this account is linked to by the admin (technicians only). */
  techId?: string;
  /** Technician profiles that work for this shop (shops only). */
  shopTechs?: string[];
}

/** Error codes mapped to translated messages in the UI. */
export type AuthError =
  | 'invalid'
  | 'exists'
  | 'phoneTaken'
  | 'notConfirmed'
  | 'weak'
  | 'rateLimit'
  | 'emailSend'
  | 'database'
  | 'generic';
type Result = { ok: true; needsConfirmation?: boolean; role?: Role } | { ok: false; error: AuthError; detail?: string };

interface AuthState {
  live: boolean;
  loading: boolean;
  user: Account | null;
  signIn: (email: string, password: string) => Promise<Result>;
  signUp: (input: {
    email: string;
    password: string;
    name: string;
    phone: string;
    role: 'customer' | 'technician' | 'shop';
  }) => Promise<Result>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<Result>;
  updatePassword: (password: string) => Promise<Result>;
  resendConfirmation: (email: string) => Promise<Result>;
}

const Ctx = createContext<AuthState | null>(null);
const DEMO_KEY = 'auth';

function mapError(message: string | undefined): AuthError {
  const m = (message ?? '').toLowerCase();
  if (m.includes('invalid login')) return 'invalid';
  if (m.includes('already registered') || m.includes('already exists')) return 'exists';
  if (m.includes('phone_taken')) return 'phoneTaken';
  if (m.includes('not confirmed')) return 'notConfirmed';
  if (m.includes('rate limit') || m.includes('too many') || m.includes('security purposes')) return 'rateLimit';
  if (m.includes('sending') && m.includes('email')) return 'emailSend';
  if (m.includes('database error')) return 'database';
  if (m.includes('password')) return 'weak';
  return 'generic';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(() => (BACKEND_ENABLED ? null : readJSON<Account | null>(DEMO_KEY, null)));
  const [loading, setLoading] = useState(BACKEND_ENABLED);

  const loadProfile = useCallback(async (id: string, email: string, meta: Record<string, unknown>) => {
    const sb = await getSupabase();
    if (!sb) return;
    let { data } = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
    if (!data) {
      // The sign-up trigger did not create the profile: create it now (never as admin).
      const row = {
        id,
        email,
        full_name: (meta.full_name as string) || '',
        phone: (meta.phone as string) || '',
        role: meta.role === 'technician' || meta.role === 'shop' ? meta.role : 'customer',
      };
      const ins = await sb.from('profiles').insert(row).select('*').maybeSingle();
      data = ins.data ?? row;
    }
    const acc: Account = {
      id,
      email,
      name: (data?.full_name as string) || (meta.full_name as string) || email.split('@')[0],
      phone: (data?.phone as string) || (meta.phone as string) || '',
      role: ((data?.role as Role) ?? 'customer') as Role,
      techId: (data?.tech_id as string | null) ?? undefined,
      shopTechs: (data?.shop_techs as string[] | null) ?? undefined,
    };
    // Keep the same object when nothing changed, so a token refresh does not re-render the whole app.
    setUser((prev) => (prev && JSON.stringify(prev) === JSON.stringify(acc) ? prev : acc));
    return acc;
  }, []);

  useEffect(() => {
    if (!BACKEND_ENABLED) return;
    let unsub: (() => void) | undefined;
    getSupabase().then(async (sb) => {
      if (!sb) return setLoading(false);
      const { data } = await sb.auth.getSession();
      const s = data.session;
      if (s) await loadProfile(s.user.id, s.user.email ?? '', s.user.user_metadata ?? {});
      setLoading(false);
      let lastId = s?.user.id;
      const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
        if (!session) {
          lastId = undefined;
          setUser(null);
          return;
        }
        // Token refreshes and tab focus fire this too: only reload the profile for a new sign-in or a profile change.
        if (session.user.id === lastId && event !== 'USER_UPDATED') return;
        lastId = session.user.id;
        // Run outside the auth callback: Supabase calls made inside it can stall other requests.
        const u = session.user;
        window.setTimeout(() => void loadProfile(u.id, u.email ?? '', u.user_metadata ?? {}), 0);
      });
      unsub = () => sub.subscription.unsubscribe();
    });
    return () => unsub?.();
  }, [loadProfile]);

  const signIn = useCallback<AuthState['signIn']>(
    async (email, password) => {
      const sb = await getSupabase();
      if (!sb) {
        // Demo mode: no password is stored, only a hash of the e-mail as the account id.
        const id = await sha256(email);
        const prev = readJSON<Account | null>(`account.${id}`, null);
        const acc: Account = prev ?? { id, email: '', name: email.split('@')[0], phone: '', role: 'customer' };
        writeJSON(DEMO_KEY, acc);
        setUser(acc);
        return { ok: true, role: acc.role };
      }
      const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.user) return { ok: false, error: mapError(error?.message), detail: error?.message };
      const acc = await loadProfile(data.user.id, data.user.email ?? '', data.user.user_metadata ?? {});
      return { ok: true, role: acc?.role };
    },
    [loadProfile],
  );

  const signUp = useCallback<AuthState['signUp']>(
    async ({ email, password, name, phone, role }) => {
      const sb = await getSupabase();
      if (!sb) {
        const id = await sha256(email);
        const acc: Account = { id, email: '', name, phone, role };
        writeJSON(`account.${id}`, acc);
        writeJSON(DEMO_KEY, acc);
        setUser(acc);
        return { ok: true };
      }
      // One phone number per account: ask the database first (it also refuses on its own).
      const free = await sb.rpc('phone_available', { p: phone });
      if (!free.error && free.data === false) return { ok: false, error: 'phoneTaken' };
      const { data, error } = await sb.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: name, phone, role }, emailRedirectTo: `${HERE_URL()}/login` },
      });
      if (error) return { ok: false, error: mapError(error.message), detail: error.message };
      // Supabase returns a user with no identities when the e-mail is already registered.
      if (data.user && data.user.identities && data.user.identities.length === 0) return { ok: false, error: 'exists' };
      if (!data.session) return { ok: true, needsConfirmation: true };
      await loadProfile(data.user!.id, data.user!.email ?? '', data.user!.user_metadata ?? {});
      return { ok: true };
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    const sb = await getSupabase();
    if (sb) await sb.auth.signOut();
    else removeKey(DEMO_KEY);
    setUser(null);
  }, []);

  // Shared devices (a demo laptop, a judge's tablet): an admin who walks away is signed out after 20 idle minutes.
  useEffect(() => {
    if (user?.role !== 'admin') return;
    const IDLE_MS = 20 * 60 * 1000;
    let timer = window.setTimeout(() => void signOut(), IDLE_MS);
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void signOut(), IDLE_MS);
    };
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const;
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [user?.role, signOut]);

  const resetPassword = useCallback<AuthState['resetPassword']>(async (email) => {
    const sb = await getSupabase();
    if (!sb) return { ok: true };
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${HERE_URL()}/reset-password` });
    return error ? { ok: false, error: mapError(error.message) } : { ok: true };
  }, []);

  const updatePassword = useCallback<AuthState['updatePassword']>(async (password) => {
    const sb = await getSupabase();
    if (!sb) return { ok: false, error: 'generic' };
    const { error } = await sb.auth.updateUser({ password });
    return error ? { ok: false, error: mapError(error.message) } : { ok: true };
  }, []);

  const resendConfirmation = useCallback<AuthState['resendConfirmation']>(async (email) => {
    const sb = await getSupabase();
    if (!sb) return { ok: true };
    const { error } = await sb.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: `${HERE_URL()}/login` },
    });
    return error ? { ok: false, error: mapError(error.message), detail: error.message } : { ok: true };
  }, []);

  const value = useMemo(
    () => ({ live: BACKEND_ENABLED, loading, user, signIn, signUp, signOut, resetPassword, updatePassword, resendConfirmation }),
    [loading, user, signIn, signUp, signOut, resetPassword, updatePassword, resendConfirmation],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth must be used inside AuthProvider');
  return c;
}
