import type { TKey } from '../../i18n';
import type { AuthError } from '../../components/auth/AuthContext';

export const AUTH_ERROR_KEY: Record<AuthError, TKey> = {
  invalid: 'auth.errInvalid',
  exists: 'auth.errExists',
  phoneTaken: 'auth.errPhoneTaken',
  notConfirmed: 'auth.errNotConfirmed',
  weak: 'auth.errWeak',
  rateLimit: 'auth.errRateLimit',
  emailSend: 'auth.errEmailSend',
  database: 'auth.errDatabase',
  generic: 'auth.errGeneric',
};

/** The error text, with the server's own words added when we could not name the problem. */
export const authErrorText = (t: (k: TKey) => string, res: { error: AuthError; detail?: string }) =>
  t(AUTH_ERROR_KEY[res.error]) + (res.error === 'generic' && res.detail ? ` (${res.detail})` : '');

/** Only allow same-site paths as a post-login destination. */
export function safeNext(raw: string | null, fallback: string): string {
  // Same-site paths only: no "//host", no backslashes or control characters that browsers turn into "//".
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return fallback;
  if (raw.includes('\\') || [...raw].some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)) return fallback;
  return raw;
}
