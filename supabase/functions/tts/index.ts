// Mansoorah Assistant's natural voice: Google Gemini text to speech (Supabase Edge Function, Deno).
// Same design as the team's VEX voice (/api/tts): the GEMINI_API_KEY secret, every TTS model the key can use
// tried in turn (each has its own free quota), PCM wrapped as WAV, long cache per sentence.
// GET /functions/v1/tts?lang=ar&text=...  ->  audio/wav   (503 "off" when no key: the site then uses the browser voice)
// Deploy: supabase functions deploy tts --no-verify-jwt      Secret: supabase secrets set GEMINI_API_KEY=...
// Optional: TTS_VOICE (default "Leda", a young, light voice, the same as VEX), TTS_MODEL (force one model).

const VOICE = Deno.env.get('TTS_VOICE') || 'Leda'; // a youthful prebuilt voice (VEX and the Smart Plant Pot)
const STYLE = {
  ar: 'Read the following Arabic text aloud as a cheerful, curious 11-year-old child: a young, light, high voice, smiling and playful, never like an adult. Clear, correct Modern Standard Arabic pronunciation with full vowels, smooth and natural pace. Say only the text:',
  en: 'Read the following text aloud as a cheerful, curious 11-year-old child: a young, light, high voice, smiling and playful, never like an adult. Clear, correct English pronunciation, smooth and natural pace. Say only the text:',
};

const fail = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' },
  });

let cached: string[] | null = null;
const resting = new Map<string, number>();
const hits = new Map<string, number[]>();

async function models(key: string): Promise<string[]> {
  const forced = Deno.env.get('TTS_MODEL');
  if (forced) return [forced];
  if (cached) return cached;
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', {
    headers: { 'x-goog-api-key': key },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) return [];
  const j = await r.json();
  const names: string[] = (j.models ?? [])
    .filter((m: { name: string; supportedGenerationMethods?: string[] }) =>
      /tts/i.test(m.name) && (m.supportedGenerationMethods ?? []).includes('generateContent'),
    )
    .map((m: { name: string }) => m.name.replace(/^models\//, ''));
  cached = names.sort((a, b) => Number(/pro/i.test(a)) - Number(/pro/i.test(b))); // flash first
  return cached;
}

function wav(pcm: Uint8Array, rate: number): Uint8Array {
  const out = new Uint8Array(44 + pcm.length);
  const v = new DataView(out.buffer);
  const s = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF');
  v.setUint32(4, 36 + pcm.length, true);
  s(8, 'WAVE');
  s(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  s(36, 'data');
  v.setUint32(40, pcm.length, true);
  out.set(pcm, 44);
  return out;
}

Deno.serve(async (req) => {
  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return fail(503, 'off');
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 30) return fail(429, 'rate_limited');
  hits.set(ip, [...recent, now]);

  const q = new URL(req.url).searchParams;
  const lang = q.get('lang') === 'ar' ? 'ar' : 'en';
  const text = (q.get('text') || '').replace(/\s+/g, ' ').trim().slice(0, 400);
  if (!text) return fail(400, 'missing');
  try {
    let busy = false;
    for (const model of await models(key)) {
      const rest = resting.get(model);
      if (rest && now - rest < 10 * 60_000) {
        busy = true;
        continue;
      }
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        signal: AbortSignal.timeout(25000),
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${STYLE[lang]}\n${text}` }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
          },
        }),
      });
      if (r.status === 429) {
        resting.set(model, now);
        busy = true;
        continue;
      }
      if (!r.ok) continue;
      const j = await r.json();
      const part = j.candidates?.[0]?.content?.parts?.find((p: { inlineData?: { data?: string } }) => p.inlineData?.data);
      if (!part) continue;
      const rate = Number(/rate=(\d+)/.exec(part.inlineData.mimeType || '')?.[1]) || 24000;
      const pcm = Uint8Array.from(atob(part.inlineData.data), (c) => c.charCodeAt(0));
      // a take far longer than the text needs means the model read the style note too: skip it
      if (pcm.length / 2 / rate > 3 + text.length / 6) continue;
      return new Response(wav(pcm, rate), {
        headers: {
          'content-type': 'audio/wav',
          'access-control-allow-origin': '*',
          'cache-control': 'public, max-age=604800, immutable',
          'x-tts-model': model,
        },
      });
    }
    return fail(busy ? 429 : 502, busy ? 'busy' : 'no_audio');
  } catch {
    return fail(502, 'network');
  }
});
