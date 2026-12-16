import { BACKEND_ENABLED, SUPABASE_ANON_KEY, SUPABASE_URL } from '../config/site';
import { getBookable } from '../data/services';
import type { Lang } from '../i18n/types';
import type { Action } from './assistant';

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

let disabled = !BACKEND_ENABLED;

/** True while the online AI may be used (backend connected and it has not reported "not configured"). */
export const onlineAvailable = () => !disabled;

let probed: Promise<boolean> | null = null;
/** Checks once whether the `ask` function is deployed (a 404 means it is not), so the chat shows the right status. */
export function probeOnline(): Promise<boolean> {
  if (disabled) return Promise.resolve(false);
  probed ??= fetch(`${SUPABASE_URL}/functions/v1/ask`, { method: 'OPTIONS', signal: AbortSignal.timeout(6000) })
    .then((r) => {
      if (r.status === 404) disabled = true;
      return !disabled;
    })
    .catch(() => !disabled);
  return probed;
}

const PAGES = new Set([
  '/services',
  '/technicians',
  '/join',
  '/partners',
  '/contact',
  '/cancellation-refund',
  '/faq',
  '/bookings',
]);

/** Keep only actions that point at real services/pages – the AI can never send a visitor somewhere invented. */
export function cleanActions(raw: unknown): Action[] {
  if (!Array.isArray(raw)) return [];
  const out: Action[] = [];
  for (const a of raw.slice(0, 3)) {
    if (!a || typeof a !== 'object') continue;
    const { kind, slug, to } = a as Record<string, unknown>;
    if ((kind === 'book' || kind === 'service') && typeof slug === 'string' && getBookable(slug)) {
      if (kind === 'service' && slug === 'new-home-smart-starter') out.push({ kind: 'book', slug });
      else out.push({ kind, slug });
    } else if (kind === 'whatsapp') out.push({ kind: 'whatsapp' });
    else if (kind === 'page' && typeof to === 'string' && PAGES.has(to)) {
      const label = (
        {
          '/services': 'services',
          '/technicians': 'technicians',
          '/join': 'join',
          '/partners': 'partners',
          '/contact': 'contact',
          '/cancellation-refund': 'cancellation',
          '/faq': 'faq',
          '/bookings': 'bookings',
        } as const
      )[to as '/services'];
      out.push({ kind: 'page', to, label });
    }
  }
  return out;
}

/**
 * Asks the online assistant (Supabase Edge Function `ask`). Resolves to null when it is not configured,
 * busy or unreachable, so the caller falls back to the built-in answers.
 */
export async function askOnline(
  question: string,
  lang: Lang,
  history: ChatTurn[],
): Promise<{ text: string; actions: Action[] } | null> {
  if (disabled) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/ask`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify({
        question: question.slice(0, 500),
        lang,
        history: history.slice(-8).map((h) => ({ role: h.role, text: h.text.slice(0, 800) })),
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (res.status === 503 || res.status === 404) {
      disabled = true; // function not deployed or no AI key set
      return null;
    }
    if (!res.ok) return null;
    const data = (await res.json()) as { answer?: unknown; actions?: unknown };
    if (typeof data.answer !== 'string' || !data.answer.trim()) return null;
    return { text: data.answer.trim().slice(0, 1500), actions: cleanActions(data.actions) };
  } catch {
    return null;
  }
}
