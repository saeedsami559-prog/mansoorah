import { BACKEND_ENABLED, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config/site';
import { getSupabase } from './supabase';

const FN = `${SUPABASE_URL}/functions/v1/push`;

// Asked once per visit: is the push function deployed? (Until it is, nothing calls it, so the console stays clean.)
let key: Promise<string | null> | null = null;
const publicKey = () =>
  (key ??= fetch(FN, { headers: { apikey: SUPABASE_ANON_KEY }, signal: AbortSignal.timeout(8000) })
    .then(async (r) => (r.ok ? (((await r.json()) as { publicKey?: string }).publicKey ?? null) : null))
    .catch(() => {
      key = null; // offline: ask again next time
      return null;
    }));

const b64 = (buf: ArrayBuffer | null) =>
  buf
    ? btoa(String.fromCharCode(...new Uint8Array(buf)))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
    : '';
function fromB64url(s: string): Uint8Array {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/**
 * Registers this device for server push (alerts arrive even when the site is closed).
 * Best effort: returns false when push is not supported, the user is signed out or the push function is not set up.
 */
export async function subscribePush(): Promise<boolean> {
  if (!BACKEND_ENABLED || !('serviceWorker' in navigator) || !('PushManager' in window)) return false;
  try {
    const sb = await getSupabase();
    const { data } = (await sb?.auth.getUser()) ?? { data: { user: null } };
    if (!sb || !data.user) return false;
    const vapid = await publicKey();
    if (!vapid) return false;
    const reg = await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64url(vapid) as BufferSource }));
    const { error } = await sb.from('push_subscriptions').upsert({
      endpoint: sub.endpoint,
      user_id: data.user.id,
      p256dh: b64(sub.getKey('p256dh')),
      auth: b64(sub.getKey('auth')),
    });
    return !error;
  } catch {
    return false;
  }
}

/** Asks the server to alert the customer that their booking moved to `stage` (admin or assigned technician only). */
export async function sendPush(bookingId: string, stage: string): Promise<void> {
  if (!BACKEND_ENABLED) return;
  try {
    if (!(await publicKey())) return;
    const sb = await getSupabase();
    const token = (await sb?.auth.getSession())?.data.session?.access_token;
    if (!token) return;
    await fetch(FN, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${token}` },
      body: JSON.stringify({ booking_id: bookingId, stage }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    /* alerts are a bonus: never block the stage change */
  }
}

/** Makes a VAPID key pair in the browser (P-256), so the admin can paste it into Supabase secrets. */
export async function makeVapidKeys(): Promise<{ publicKey: string; privateKey: string }> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const raw = await crypto.subtle.exportKey('raw', pair.publicKey);
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  return { publicKey: b64(raw), privateKey: jwk.d ?? '' };
}
