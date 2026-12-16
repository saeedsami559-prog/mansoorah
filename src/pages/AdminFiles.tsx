import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Eye, FileText, Presentation, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { useI18n } from '../i18n';
import { useToast } from '../components/ui/Toast';
import { EmptyState } from '../components/ui/primitives';
import { getSupabase } from '../lib/supabase';
import { formatDate } from '../lib/format';

const BUCKET = 'admin-files';
const MAX = 50 * 1024 * 1024;
const ACCEPT = '.pdf,.pptx,.ppt,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation';

interface FileRow {
  name: string;
  size: number;
  at: string;
}

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const isPdf = (name: string) => /\.pdf$/i.test(name);

/** Admin "Presentation" tab: the pitch deck lives in a private bucket only the admin account can read. */
export default function AdminFiles() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<FileRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [view, setView] = useState<{ name: string; url: string } | null>(null);

  const load = useCallback(async () => {
    const sb = await getSupabase();
    if (!sb) return setOffline(true);
    setBusy(true);
    const { data, error } = await sb.storage.from(BUCKET).list('', { sortBy: { column: 'created_at', order: 'desc' } });
    setBusy(false);
    if (error) return toast(t('files.loadError'), 'info');
    setFiles(
      (data ?? [])
        .filter((f) => f.name && !f.name.startsWith('.'))
        .map((f) => ({
          name: f.name,
          size: Number((f.metadata as { size?: number } | null)?.size ?? 0),
          at: String(f.created_at ?? f.updated_at ?? ''),
        })),
    );
  }, [t, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const upload = async (list: FileList | null) => {
    const file = list?.[0];
    if (!file) return;
    if (!/\.(pdf|pptx?)$/i.test(file.name)) return toast(t('files.badType'), 'info');
    if (file.size > MAX) return toast(t('files.tooBig'), 'info');
    const sb = await getSupabase();
    if (!sb) return;
    setBusy(true);
    const safe = file.name.replace(/[^\w.\- ]+/g, '_');
    const { error } = await sb.storage.from(BUCKET).upload(safe, file, { upsert: true, contentType: file.type || undefined });
    setBusy(false);
    if (input.current) input.current.value = '';
    if (error) return toast(t('files.uploadError', { reason: error.message }), 'info');
    toast(t('files.uploaded'));
    void load();
  };

  const signed = async (name: string, download = false) => {
    const sb = await getSupabase();
    if (!sb) return null;
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(name, 600, download ? { download: name } : undefined);
    if (error || !data) {
      toast(t('files.loadError'), 'info');
      return null;
    }
    return data.signedUrl;
  };

  const open = async (name: string) => {
    const url = await signed(name);
    if (url) setView({ name, url });
  };
  const save = async (name: string) => {
    const url = await signed(name, true);
    if (url) window.location.assign(url);
  };
  const remove = async (name: string) => {
    if (!window.confirm(t('files.confirmDelete', { name }))) return;
    const sb = await getSupabase();
    if (!sb) return;
    const { error } = await sb.storage.from(BUCKET).remove([name]);
    if (error) return toast(t('files.loadError'), 'info');
    if (view?.name === name) setView(null);
    toast(t('admin.updated'));
    void load();
  };

  return (
    <div className="space-y-5 p-4 sm:p-6" data-admin-files>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <h2 className="flex items-center gap-2 font-heading text-xl font-extrabold text-heading">
            <Presentation className="size-5 text-brand-700" aria-hidden="true" />
            {t('files.title')}
          </h2>
          <p className="mt-1 text-sm text-muted">{t('files.intro')}</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => void load()} disabled={busy || offline}>
            <RefreshCw className={`size-4 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
            {t('common.refresh')}
          </button>
          <label className={`btn btn-primary btn-sm ${offline ? 'pointer-events-none opacity-50' : 'cursor-pointer'}`}>
            <Upload className="size-4" aria-hidden="true" />
            {t('files.upload')}
            <input
              ref={input}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              disabled={offline || busy}
              onChange={(e) => void upload(e.target.files)}
            />
          </label>
        </div>
      </div>

      {offline ? (
        <p className="rounded-xl bg-surface-2 p-3 text-sm text-muted">{t('files.offline')}</p>
      ) : files.length === 0 ? (
        <EmptyState icon={<FileText className="size-6" aria-hidden="true" />} title={t('files.empty')} />
      ) : (
        <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
          {files.map((f) => (
            <li key={f.name} className="flex items-center gap-3 rounded-2xl border border-line p-3" data-admin-file>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-700">
                {isPdf(f.name) ? (
                  <FileText className="size-5" aria-hidden="true" />
                ) : (
                  <Presentation className="size-5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-heading" dir="ltr">
                  {f.name}
                </p>
                <p className="text-xs text-muted">
                  {kb(f.size)}
                  {f.at && ` · ${formatDate(f.at.slice(0, 10), lang, { weekday: undefined })}`}
                </p>
              </div>
              {isPdf(f.name) && (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => void open(f.name)}>
                  <Eye className="size-4" aria-hidden="true" />
                  <span className="sr-only sm:not-sr-only">{t('files.view')}</span>
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void save(f.name)}
                aria-label={t('files.download')}
              >
                <Download className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm text-danger"
                onClick={() => void remove(f.name)}
                aria-label={t('files.delete')}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted">{t('files.privacy')}</p>

      {view && (
        <section className="overflow-hidden rounded-2xl border border-line" aria-label={view.name}>
          <div className="flex items-center justify-between gap-2 bg-surface-2 px-3 py-2">
            <p className="truncate text-sm font-semibold" dir="ltr">
              {view.name}
            </p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setView(null)} aria-label={t('files.close')}>
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <iframe title={view.name} src={view.url} className="block h-[75vh] w-full bg-white" />
        </section>
      )}
    </div>
  );
}
