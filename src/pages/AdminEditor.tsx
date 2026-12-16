import { useState } from 'react';
import { Megaphone, Save, UsersRound, Wrench } from 'lucide-react';
import { useI18n } from '../i18n';
import { useToast } from '../components/ui/Toast';
import { Badge } from '../components/ui/primitives';
import { getSupabase } from '../lib/supabase';
import {
  applyContent,
  currentContent,
  type Announcement,
  type CatalogRow,
  type SiteContent,
  type TechOverride,
} from '../lib/content';
import { writeJSON } from '../lib/storage';
import { getService, STARTER_PACKAGE } from '../data/services';
import { TECHNICIANS } from '../data/technicians';
import type { L10n } from '../i18n/types';

/** Admin "Site editor": prices, service texts, technician availability/bios and the announcement banner. */
export default function AdminEditor() {
  const { t, loc } = useI18n();
  const toast = useToast();
  const [content, setContent] = useState<SiteContent>(() => currentContent());
  const [saving, setSaving] = useState<string | null>(null);

  const commit = (next: SiteContent) => {
    applyContent(next);
    writeJSON('siteContent', next);
    setContent(currentContent());
    toast(t('admin.updated'));
  };

  const saveService = async (row: CatalogRow) => {
    const price = Number(row.price);
    if (!Number.isFinite(price) || price < 0 || price > 1000) return toast(t('admin.editorBadPrice'), 'info');
    const sb = await getSupabase();
    if (!sb) return;
    setSaving(row.slug);
    const { error } = await sb.from('catalog').upsert({
      slug: row.slug,
      price,
      active: row.active,
      title: row.title,
      short: row.short,
      updated_at: new Date().toISOString(),
    });
    setSaving(null);
    if (error) return toast(t('bookings.updateError'), 'info');
    commit({ ...content, catalog: content.catalog.map((r) => (r.slug === row.slug ? { ...row, price } : r)) });
  };

  const saveTechs = async (techs: Record<string, TechOverride>) => {
    const sb = await getSupabase();
    if (!sb) return;
    setSaving('techs');
    const { error } = await sb
      .from('site_content')
      .upsert({ key: 'technicians', value: techs, updated_at: new Date().toISOString() });
    setSaving(null);
    if (error) return toast(t('bookings.updateError'), 'info');
    commit({ ...content, technicians: techs });
  };

  const saveAnnouncement = async (a: Announcement) => {
    const sb = await getSupabase();
    if (!sb) return;
    setSaving('ann');
    const { error } = await sb
      .from('site_content')
      .upsert({ key: 'announcement', value: a, updated_at: new Date().toISOString() });
    setSaving(null);
    if (error) return toast(t('bookings.updateError'), 'info');
    commit({ ...content, announcement: a });
  };

  const setRow = (slug: string, patch: Partial<CatalogRow>) =>
    setContent((c) => ({ ...c, catalog: c.catalog.map((r) => (r.slug === slug ? { ...r, ...patch } : r)) }));
  const setText = (slug: string, field: 'title' | 'short', lang: 'en' | 'ar', value: string) =>
    setContent((c) => ({
      ...c,
      catalog: c.catalog.map((r) =>
        r.slug === slug ? { ...r, [field]: { ...((r[field] as L10n) ?? { en: '', ar: '' }), [lang]: value } } : r,
      ),
    }));
  const setTech = (id: string, patch: TechOverride) =>
    setContent((c) => ({ ...c, technicians: { ...c.technicians, [id]: { ...c.technicians[id], ...patch } } }));
  const ann: Announcement = content.announcement ?? { enabled: false, en: '', ar: '' };

  return (
    <div className="space-y-8 p-4 md:p-6" data-admin-editor>
      <p className="rounded-xl bg-brand-100 p-3 text-sm text-ink">{t('admin.editorIntro')}</p>

      <section aria-labelledby="ed-ann">
        <h3 id="ed-ann" className="mb-3 flex items-center gap-2 text-lg font-bold">
          <Megaphone className="size-5 text-brand-700" aria-hidden="true" />
          {t('admin.editorAnnouncement')}
        </h3>
        <div className="grid gap-3 rounded-2xl border border-line p-4 md:grid-cols-[auto_1fr_1fr_auto] md:items-end">
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              className="check"
              checked={ann.enabled}
              onChange={(e) => setContent((c) => ({ ...c, announcement: { ...ann, enabled: e.target.checked } }))}
            />
            {t('admin.editorShow')}
          </label>
          <label className="text-sm">
            <span className="field-label">English</span>
            <input
              className="input"
              dir="ltr"
              value={ann.en}
              maxLength={160}
              onChange={(e) => setContent((c) => ({ ...c, announcement: { ...ann, en: e.target.value } }))}
            />
          </label>
          <label className="text-sm">
            <span className="field-label">العربية</span>
            <input
              className="input"
              dir="rtl"
              value={ann.ar}
              maxLength={160}
              onChange={(e) => setContent((c) => ({ ...c, announcement: { ...ann, ar: e.target.value } }))}
            />
          </label>
          <button
            type="button"
            className="btn btn-primary"
            disabled={saving === 'ann'}
            onClick={() => void saveAnnouncement(ann)}
          >
            <Save className="size-4" aria-hidden="true" />
            {t('common.save')}
          </button>
        </div>
      </section>

      <section aria-labelledby="ed-svc">
        <h3 id="ed-svc" className="mb-1 flex items-center gap-2 text-lg font-bold">
          <Wrench className="size-5 text-brand-700" aria-hidden="true" />
          {t('admin.editorServices')}
        </h3>
        <p className="mb-3 text-sm text-muted">{t('admin.editorServicesHint')}</p>
        <ul className="m-0 grid list-none gap-3 p-0">
          {content.catalog.map((row) => {
            const svc = getService(row.slug);
            const name = svc ? loc(svc.title) : loc(STARTER_PACKAGE.title);
            return (
              <li key={row.slug} className="rounded-2xl border border-line p-4" data-editor-service={row.slug}>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="flex-1 font-bold">{name}</p>
                  {!row.active && <Badge tone="danger">{t('admin.editorHidden')}</Badge>}
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      className="check"
                      checked={row.active}
                      onChange={(e) => setRow(row.slug, { active: e.target.checked })}
                    />
                    {t('admin.editorActive')}
                  </label>
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    {t('admin.editorPrice')}
                    <input
                      type="number"
                      min={0}
                      max={1000}
                      step={0.5}
                      dir="ltr"
                      className="input !min-h-10 !w-24"
                      value={row.price}
                      onChange={(e) => setRow(row.slug, { price: e.target.value })}
                      aria-label={`${t('admin.editorPrice')} – ${name}`}
                    />
                    OMR
                  </label>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={saving === row.slug}
                    onClick={() => void saveService(row)}
                  >
                    <Save className="size-4" aria-hidden="true" />
                    {t('common.save')}
                  </button>
                </div>
                {svc && (
                  <details className="mt-3">
                    <summary className="cursor-pointer text-sm font-semibold text-brand-700">{t('admin.editorTexts')}</summary>
                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                      {(['en', 'ar'] as const).map((l) => (
                        <div key={l} className="space-y-2">
                          <label className="block text-sm">
                            <span className="field-label">
                              {t('admin.editorTitle')} ({l === 'en' ? 'English' : 'العربية'})
                            </span>
                            <input
                              className="input"
                              dir={l === 'ar' ? 'rtl' : 'ltr'}
                              maxLength={90}
                              value={row.title?.[l] ?? ''}
                              onChange={(e) => setText(row.slug, 'title', l, e.target.value)}
                            />
                          </label>
                          <label className="block text-sm">
                            <span className="field-label">
                              {t('admin.editorShort')} ({l === 'en' ? 'English' : 'العربية'})
                            </span>
                            <textarea
                              className="input !min-h-20"
                              dir={l === 'ar' ? 'rtl' : 'ltr'}
                              maxLength={240}
                              value={row.short?.[l] ?? ''}
                              onChange={(e) => setText(row.slug, 'short', l, e.target.value)}
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="ed-tech">
        <h3 id="ed-tech" className="mb-1 flex items-center gap-2 text-lg font-bold">
          <UsersRound className="size-5 text-brand-700" aria-hidden="true" />
          {t('admin.editorTechs')}
        </h3>
        <p className="mb-3 text-sm text-muted">{t('admin.editorTechsHint')}</p>
        <ul className="m-0 grid list-none gap-3 p-0">
          {TECHNICIANS.map((tech) => {
            const o = content.technicians[tech.id] ?? {};
            return (
              <li key={tech.id} className="rounded-2xl border border-line p-4" data-editor-tech={tech.id}>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="flex-1 font-bold">{loc(tech.name)}</p>
                  <label className="flex items-center gap-2 text-sm font-semibold">
                    <input
                      type="checkbox"
                      className="check"
                      checked={!o.paused}
                      onChange={(e) => setTech(tech.id, { paused: !e.target.checked })}
                    />
                    {t('admin.editorTakingJobs')}
                  </label>
                </div>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {(['en', 'ar'] as const).map((l) => (
                    <label key={l} className="block text-sm">
                      <span className="field-label">
                        {t('techs.about')} ({l === 'en' ? 'English' : 'العربية'})
                      </span>
                      <textarea
                        className="input !min-h-20"
                        dir={l === 'ar' ? 'rtl' : 'ltr'}
                        maxLength={400}
                        value={o.bio?.[l] ?? tech.bio[l]}
                        onChange={(e) => setTech(tech.id, { bio: { ...(o.bio ?? tech.bio), [l]: e.target.value } })}
                      />
                    </label>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          className="btn btn-primary mt-3"
          disabled={saving === 'techs'}
          onClick={() => void saveTechs(content.technicians)}
        >
          <Save className="size-4" aria-hidden="true" />
          {t('admin.editorSaveTechs')}
        </button>
      </section>
    </div>
  );
}
