import { useEffect, useState } from 'react';
import { Camera, CircleAlert, ListChecks, Loader2, MessageCircle, Sparkles, Stethoscope } from 'lucide-react';
import { useI18n, type TKey } from '../i18n';
import { Seo } from '../components/layout/Seo';
import { PageHero } from '../components/layout/PageHero';
import { Mansoor } from '../components/assistant/Mansoor';
import { ButtonLink, ExternalButton } from '../components/ui/primitives';
import { askPhoto, onlineAvailable, photoToBase64, probeOnline } from '../lib/assistantApi';
import type { Action } from '../lib/assistant';
import { getBookable } from '../data/services';
import { whatsappLink } from '../lib/whatsapp';
import { track } from '../lib/track';

const DEVICES = ['router', 'camera', 'doorbell', 'lock', 'lights', 'ac', 'computer'] as const;
const SYMPTOMS = ['power', 'offline', 'slow', 'error', 'damage'] as const;
type Device = (typeof DEVICES)[number];
type Symptom = (typeof SYMPTOMS)[number];
const SERVICE: Record<Device, string> = {
  router: 'wifi-network',
  camera: 'security-cameras',
  doorbell: 'video-doorbell',
  lock: 'smart-door-lock',
  lights: 'smart-lighting',
  ac: 'smart-ac-controller',
  computer: 'tech-repair',
};

/** "Show Mansoor a photo": AI first look when the online assistant is set up, otherwise a guided check. */
export default function Diagnose() {
  const { t, tl, loc, lang, omr } = useI18n();
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>('router');
  const [symptom, setSymptom] = useState<Symptom>('offline');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(onlineAvailable());
  const [result, setResult] = useState<{ ai: boolean; text?: string; actions: Action[] } | null>(null);

  useEffect(() => {
    void probeOnline().then(setOnline);
  }, []);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const pick = (f: File | undefined) => {
    if (!f || !f.type.startsWith('image/')) return;
    setPhoto(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
  };

  const run = async () => {
    setBusy(true);
    setResult(null);
    const context = `${t(`diagnose.devices.${device}` as TKey)} – ${t(`diagnose.symptoms.${symptom}` as TKey)}. ${note}`.trim();
    let ai: Awaited<ReturnType<typeof askPhoto>> = null;
    if (photo && online) {
      try {
        ai = await askPhoto(context, lang, await photoToBase64(photo));
      } catch {
        ai = null;
      }
    }
    setBusy(false);
    track('diagnose', { device, symptom, ai: !!ai });
    if (ai) setResult({ ai: true, text: ai.text, actions: ai.actions });
    else {
      setOnline(onlineAvailable());
      setResult({ ai: false, actions: [{ kind: 'book', slug: SERVICE[device] }] });
    }
  };

  const svc = getBookable(SERVICE[device]);
  const steps = [...tl(`diagnose.tips.${device}` as TKey), ...tl(`diagnose.symptomTips.${symptom}` as TKey)].slice(0, 5);

  return (
    <>
      <Seo title={t('meta.diagnose.title')} description={t('meta.diagnose.description')} />
      <PageHero title={t('diagnose.title')} sub={t('diagnose.sub')} crumbs={[{ label: t('diagnose.title') }]} compact />
      <section className="container-x grid gap-6 py-10 lg:grid-cols-[1fr_1fr]">
        <div className="card space-y-5 p-5">
          <label
            className="grid aspect-[4/3] cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-line bg-surface-2 text-center hover:border-brand-500"
            data-diagnose-photo
          >
            {preview ? (
              <img src={preview} alt={t('diagnose.yourPhoto')} className="size-full object-cover" />
            ) : (
              <span className="grid gap-2 p-6 text-sm text-muted">
                <Camera className="mx-auto size-8 text-brand-700" aria-hidden="true" />
                {t('diagnose.addPhoto')}
              </span>
            )}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              onChange={(e) => pick(e.target.files?.[0])}
            />
          </label>

          <fieldset>
            <legend className="mb-2 text-sm font-bold">{t('diagnose.whatDevice')}</legend>
            <div className="flex flex-wrap gap-2">
              {DEVICES.map((d) => (
                <button
                  key={d}
                  type="button"
                  aria-pressed={device === d}
                  className={`btn btn-sm ${device === d ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setDevice(d)}
                >
                  {t(`diagnose.devices.${d}` as TKey)}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">{t('diagnose.whatWrong')}</legend>
            <div className="flex flex-wrap gap-2">
              {SYMPTOMS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={symptom === s}
                  className={`btn btn-sm ${symptom === s ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setSymptom(s)}
                >
                  {t(`diagnose.symptoms.${s}` as TKey)}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="dg-note" className="mb-1 block text-sm font-bold">
              {t('diagnose.note')}
            </label>
            <textarea
              id="dg-note"
              className="input min-h-20"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('diagnose.notePh')}
            />
          </div>
          <button type="button" className="btn btn-primary w-full" onClick={() => void run()} disabled={busy} data-diagnose-run>
            {busy ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Stethoscope className="size-4" aria-hidden="true" />
            )}
            {busy ? t('diagnose.looking') : t('diagnose.run')}
          </button>
          <p className="text-xs text-muted">{online ? t('diagnose.modeAi') : t('diagnose.modeGuided')}</p>
        </div>

        <div className="space-y-4" aria-live="polite">
          <div className="card flex items-start gap-3 p-5">
            <Mansoor mood={busy ? 'think' : result ? 'happy' : 'idle'} className="size-16 shrink-0" />
            <div className="min-w-0">
              <p className="font-heading text-lg font-extrabold text-heading">
                {result ? (result.ai ? t('diagnose.aiTitle') : t('diagnose.guidedTitle')) : t('diagnose.waiting')}
              </p>
              {!result && <p className="mt-1 text-sm text-muted">{t('diagnose.waitingSub')}</p>}
              {result?.ai && (
                <p className="mt-2 text-sm whitespace-pre-line" data-diagnose-ai>
                  {result.text}
                </p>
              )}
              {result && (
                <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">
                  {result.ai ? (
                    <Sparkles className="size-3.5" aria-hidden="true" />
                  ) : (
                    <ListChecks className="size-3.5" aria-hidden="true" />
                  )}
                  {result.ai ? t('diagnose.badgeAi') : t('diagnose.badgeGuided')}
                </span>
              )}
            </div>
          </div>

          {result && !result.ai && (
            <div className="card p-5" data-diagnose-guided>
              <h2 className="font-heading font-extrabold text-heading">{t('diagnose.tryFirst')}</h2>
              <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm">
                {steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
          )}

          {result && (
            <div className="card p-5">
              <p className="flex items-start gap-2 text-sm text-muted">
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                {t('diagnose.safety')}
              </p>
              {svc && (
                <p className="mt-3 text-sm">
                  {t('diagnose.suggest')} <strong>{loc(svc.title)}</strong> · {omr(svc.price)}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {svc && (
                  <ButtonLink to={`/book/${svc.slug}`} size="sm">
                    {t('diagnose.book')}
                  </ButtonLink>
                )}
                {result.actions
                  .filter((a) => (a.kind === 'book' || a.kind === 'service') && a.slug !== svc?.slug)
                  .slice(0, 2)
                  .map((a) => {
                    const b = 'slug' in a ? getBookable(a.slug) : undefined;
                    return b ? (
                      <ButtonLink key={b.slug} to={`/services/${b.slug}`} variant="secondary" size="sm">
                        {loc(b.title)}
                      </ButtonLink>
                    ) : null;
                  })}
                <ExternalButton
                  href={whatsappLink(
                    t('diagnose.waMessage', {
                      device: t(`diagnose.devices.${device}` as TKey),
                      problem: t(`diagnose.symptoms.${symptom}` as TKey),
                    }),
                  )}
                  variant="secondary"
                  size="sm"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  {t('diagnose.whatsapp')}
                </ExternalButton>
              </div>
            </div>
          )}
          <p className="text-xs text-muted">{t('diagnose.privacy')}</p>
        </div>
      </section>
    </>
  );
}
