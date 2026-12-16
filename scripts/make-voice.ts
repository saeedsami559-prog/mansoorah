// Records Mansoor's fixed lines once, like the Smart Plant Pot: a cheerful child's voice (Google Gemini TTS,
// voice "Leda"), saved as small MP3s in public/voice plus public/voice/index.json ("lang|text" -> file).
// The page plays these at once, with no server and no waiting; only new, free-form answers use the live voice.
//   GEMINI_API_KEY=... npx vite-node scripts/make-voice.ts      (GitHub Actions: the "Voice" workflow)
// The key is read from the environment only (a GitHub secret) and never written anywhere.
// Lines already recorded are skipped, so each run only records what is new; a full quota stops the run cleanly
// and the next run carries on. Old files whose text no longer exists are removed.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { voiceLines } from './voice-lines';

const DIR = 'public/voice';
const VOICE = process.env.TTS_VOICE || 'Leda';
const STYLE = {
  ar: 'Read the following Arabic text aloud as a cheerful, curious 11-year-old child: a young, light, high voice, smiling and playful, never like an adult. Clear, correct Modern Standard Arabic pronunciation with full vowels, smooth and natural pace. Say only the text:',
  en: 'Read the following text aloud as a cheerful, curious 11-year-old child: a young, light, high voice, smiling and playful, never like an adult. Clear, correct English pronunciation, smooth and natural pace. Say only the text:',
};
const API = 'https://generativelanguage.googleapis.com/v1beta';

const fileFor = (lang: string, text: string) => `${createHash('sha1').update(`${lang}|${text}`).digest('hex').slice(0, 16)}.mp3`;

function wav(pcm: Buffer, rate: number): Buffer {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

async function models(key: string): Promise<string[]> {
  if (process.env.TTS_MODEL) return [process.env.TTS_MODEL];
  const r = await fetch(`${API}/models?pageSize=1000`, { headers: { 'x-goog-api-key': key } });
  if (!r.ok) throw new Error(`model list: HTTP ${r.status}`);
  const j = (await r.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
  return (j.models ?? [])
    .filter((m) => /tts/i.test(m.name) && (m.supportedGenerationMethods ?? []).includes('generateContent'))
    .map((m) => m.name.replace(/^models\//, ''))
    .sort((a, b) => Number(/pro/i.test(b)) - Number(/pro/i.test(a))); // pro first: the best take for a one-off recording
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const key = process.env.GEMINI_API_KEY;
  mkdirSync(DIR, { recursive: true });
  const lines = voiceLines((m) => console.warn(`warning: ${m}`));
  const indexPath = join(DIR, 'index.json');
  const old: Record<string, string> = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : {};
  const index: Record<string, string> = {};
  const todo = lines.filter(({ lang, text }) => {
    const f = fileFor(lang, text);
    if (existsSync(join(DIR, f))) index[`${lang}|${text}`] = f;
    return !index[`${lang}|${text}`];
  });
  console.log(`${lines.length} lines, ${lines.length - todo.length} already recorded, ${todo.length} to record`);

  if (todo.length && !key) console.log('No GEMINI_API_KEY: nothing new recorded (add it as a repository secret).');
  if (todo.length && key) {
    const list = await models(key);
    console.log(`TTS models: ${list.join(', ') || 'none'}`);
    const tired = new Set<string>();
    let made = 0;
    for (const { lang, text } of todo) {
      let ok = false;
      for (const model of list.filter((m) => !tired.has(m))) {
        for (let attempt = 0; attempt < 3 && !ok; attempt++) {
          const r = await fetch(`${API}/models/${encodeURIComponent(model)}:generateContent`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
            body: JSON.stringify({
              contents: [{ parts: [{ text: `${STYLE[lang]}\n${text}` }] }],
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
              },
            }),
          }).catch(() => null);
          if (!r) continue;
          if (r.status === 429) {
            const body = await r.text();
            if (/per.?day|daily|PerDay/i.test(body) || attempt === 2) {
              tired.add(model); // this model's quota is used up for today
              break;
            }
            await sleep(25_000); // per-minute limit: wait and try again
            continue;
          }
          if (!r.ok) break;
          const j = (await r.json()) as {
            candidates?: { content?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] } }[];
          };
          const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
          if (!part?.data) continue;
          const rate = Number(/rate=(\d+)/.exec(part.mimeType || '')?.[1]) || 24000;
          const pcm = Buffer.from(part.data, 'base64');
          if (pcm.length / 2 / rate > 3 + text.length / 6) continue; // it read the style note too: take it again
          const tmp = join(tmpdir(), `mansoor-${process.pid}.wav`);
          writeFileSync(tmp, wav(pcm, rate));
          const f = fileFor(lang, text);
          // trim the silence at both ends, mono MP3 (small and plays everywhere)
          execFileSync('ffmpeg', [
            '-y',
            '-loglevel',
            'error',
            '-i',
            tmp,
            '-af',
            'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
            '-ac',
            '1',
            '-codec:a',
            'libmp3lame',
            '-b:a',
            '48k',
            join(DIR, f),
          ]);
          rmSync(tmp, { force: true });
          index[`${lang}|${text}`] = f;
          ok = true;
          made++;
          console.log(`✓ ${model} ${lang} ${text.slice(0, 60)}`);
          await sleep(Number(process.env.TTS_GAP_MS ?? 21_000)); // stay under the free per-minute limit
        }
        if (ok) break;
      }
      if (!ok && list.every((m) => tired.has(m))) {
        console.log('The daily voice quota is used up; the next run records the rest.');
        break;
      }
      if (!ok) console.warn(`✗ could not record: ${lang} ${text.slice(0, 60)}`);
    }
    console.log(`${made} new recordings`);
  }

  // keep the order of the lines, drop files for text that no longer exists
  const ordered = Object.fromEntries(
    lines.filter((l) => index[`${l.lang}|${l.text}`]).map((l) => [`${l.lang}|${l.text}`, index[`${l.lang}|${l.text}`]]),
  );
  const keep = new Set(Object.values(ordered));
  for (const f of readdirSync(DIR)) if (f.endsWith('.mp3') && !keep.has(f)) rmSync(join(DIR, f));
  const json = `${JSON.stringify(ordered, null, 1)}\n`;
  if (json !== `${JSON.stringify(old, null, 1)}\n` || !existsSync(indexPath)) writeFileSync(indexPath, json);
  console.log(`${Object.keys(ordered).length}/${lines.length} lines recorded`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
