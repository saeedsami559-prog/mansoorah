// Mansoorah web push (Supabase Edge Function, Deno).
// GET  → { publicKey } so the site can subscribe without a build setting.
// POST { booking_id, stage } with the caller's login token → sends an alert to the customer's devices.
// Only the admin or the technician assigned to that booking may send.
// Secrets (Supabase dashboard → Edge Functions → Secrets): VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto:...).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically; they never reach the website.
// Deploy: supabase functions deploy push --no-verify-jwt
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = [
  'https://saeedsami559-prog.github.io',
  'https://mansoorah.pages.dev',
  'http://localhost:5173',
  'http://localhost:4173',
];
const TEXT: Record<string, string> = {
  confirmed: 'Your booking is confirmed · تم تأكيد حجزك',
  on_the_way: 'Your technician is on the way · الفني في الطريق إليك',
  done: 'Your visit is complete – rate it · اكتملت الزيارة – قيّمها',
};

Deno.serve(async (req) => {
  const origin = req.headers.get('origin') ?? '';
  const cors = {
    'access-control-allow-origin': ORIGINS.includes(origin) ? origin : ORIGINS[0],
    'access-control-allow-headers': 'authorization, apikey, content-type',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    vary: 'origin',
  };
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  const pub = Deno.env.get('VAPID_PUBLIC_KEY');
  const priv = Deno.env.get('VAPID_PRIVATE_KEY');
  if (!pub || !priv) return json(503, { error: 'not_configured' });
  if (req.method === 'GET') return json(200, { publicKey: pub });
  if (req.method !== 'POST') return json(405, { error: 'method' });

  const url = Deno.env.get('SUPABASE_URL')!;
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(url, service, { auth: { persistSession: false } });

  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: who } = await admin.auth.getUser(token);
  if (!who?.user) return json(401, { error: 'signed_out' });

  let body: { booking_id?: unknown; stage?: unknown };
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'bad_json' });
  }
  const id = typeof body.booking_id === 'string' ? body.booking_id.slice(0, 40) : '';
  const stage = typeof body.stage === 'string' && TEXT[body.stage] ? body.stage : '';
  if (!id || !stage) return json(400, { error: 'bad_request' });

  const [{ data: me }, { data: booking }] = await Promise.all([
    admin.from('profiles').select('role, tech_id').eq('id', who.user.id).maybeSingle(),
    admin.from('bookings').select('id, user_id, tech_id').eq('id', id).maybeSingle(),
  ]);
  if (!booking) return json(404, { error: 'no_booking' });
  const allowed = me?.role === 'admin' || (me?.role === 'technician' && me.tech_id && me.tech_id === booking.tech_id);
  if (!allowed) return json(403, { error: 'not_allowed' });

  const { data: subs } = await admin.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', booking.user_id);
  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com', pub, priv);
  const path = stage === 'on_the_way' ? `track/${booking.id}` : stage === 'done' ? `rate/${booking.id}` : 'bookings';
  const payload = JSON.stringify({ title: 'Mansoorah · منصورة', body: TEXT[stage], path, tag: `mansoorah-${booking.id}` });

  let sent = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600 });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await admin.from('push_subscriptions').delete().eq('endpoint', s.endpoint);
    }
  }
  return json(200, { sent });
});
