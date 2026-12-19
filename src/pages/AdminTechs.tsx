import { useMemo } from 'react';
import { Copy, Download, Mail, Wrench } from 'lucide-react';
import { useI18n } from '../i18n';
import { Badge, EmptyState } from '../components/ui/primitives';
import { useToast } from '../components/ui/Toast';
import { getTechnician, TECHNICIANS } from '../data/technicians';
import { formatDate, formatOmaniPhone } from '../lib/format';

interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: string;
  tech_id?: string | null;
  created_at: string;
}
interface Req {
  id: number;
  kind: string;
  payload: Record<string, unknown>;
  user_id?: string | null;
  status: 'new' | 'done';
  created_at: string;
}
interface Row {
  key: string;
  name: string;
  email: string;
  phone: string;
  account: boolean;
  applied: boolean;
  techId?: string | null;
  date: string;
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Admin: every technician email in one place — technician accounts plus "Join as a technician" applicants. */
export function AdminTechs({
  profiles,
  requests,
  needle,
  onLink,
}: {
  profiles: Profile[];
  requests: Req[];
  needle: string;
  /** Link a technician account to its public profile, right from this list. */
  onLink: (id: string, techId: string) => void;
}) {
  const { t, loc, lang } = useI18n();
  const toast = useToast();
  const byId = useMemo(() => new Map(profiles.map((p) => [p.id, p])), [profiles]);

  const rows = useMemo(() => {
    const map = new Map<string, Row>();
    for (const p of profiles.filter((x) => x.role === 'technician')) {
      map.set(p.id, {
        key: p.id,
        name: p.full_name,
        email: p.email,
        phone: p.phone,
        account: true,
        applied: false,
        techId: p.tech_id,
        date: p.created_at,
      });
    }
    for (const r of requests.filter((x) => x.kind === 'technician')) {
      const owner = r.user_id ? byId.get(r.user_id) : undefined;
      const k = owner?.id ?? `req-${r.id}`;
      const prev = map.get(k);
      map.set(k, {
        key: k,
        name: prev?.name || str(r.payload.name) || owner?.full_name || '',
        email: prev?.email || owner?.email || str(r.payload.email),
        phone: prev?.phone || str(r.payload.phone) || owner?.phone || '',
        account: prev?.account ?? false,
        applied: true,
        techId: prev?.techId,
        date: prev?.date ?? r.created_at,
      });
    }
    return [...map.values()]
      .filter((x) => !needle || `${x.name} ${x.email} ${x.phone}`.toLowerCase().includes(needle))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [profiles, requests, byId, needle]);

  const emails = [...new Set(rows.map((r) => r.email).filter(Boolean))];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      toast(t('adminTechs.copied', { n: String(emails.length) }));
    } catch {
      toast(t('adminTechs.copyFail'), 'info');
    }
  };
  const csv = () => {
    const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const lines = [
      ['name', 'email', 'phone', 'account', 'applied', 'joined'].join(','),
      ...rows.map((r) =>
        [r.name, r.email, r.phone, r.account ? 'yes' : 'no', r.applied ? 'yes' : 'no', r.date.slice(0, 10)].map(esc).join(','),
      ),
    ];
    const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'mansoorah-technicians.csv' });
    a.click();
    URL.revokeObjectURL(url);
  };

  if (rows.length === 0) return <EmptyState icon={<Wrench className="size-7" />} title={t('adminTechs.empty')} />;

  const th = 'px-3 py-3 text-start text-xs font-bold text-muted';
  const td = 'px-3 py-3 align-top';
  return (
    <div data-admin-techs>
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-3">
        <p className="me-auto text-sm text-muted">{t('adminTechs.count', { n: String(emails.length) })}</p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => void copy()} disabled={!emails.length}>
          <Copy className="size-4" aria-hidden="true" />
          {t('adminTechs.copyAll')}
        </button>
        <a
          className={`btn btn-secondary btn-sm ${emails.length ? '' : 'pointer-events-none opacity-50'}`}
          href={`mailto:?bcc=${encodeURIComponent(emails.join(','))}`}
        >
          <Mail className="size-4" aria-hidden="true" />
          {t('adminTechs.mailAll')}
        </a>
        <button type="button" className="btn btn-secondary btn-sm" onClick={csv}>
          <Download className="size-4" aria-hidden="true" />
          {t('adminTechs.csv')}
        </button>
      </div>
      <table className="w-full min-w-[720px] border-collapse text-sm">
        <thead className="bg-surface-2">
          <tr>
            <th className={th}>{t('admin.colName')}</th>
            <th className={th}>{t('admin.colEmail')}</th>
            <th className={th}>{t('admin.colPhone')}</th>
            <th className={th}>{t('adminTechs.colSource')}</th>
            <th className={th}>{t('admin.colJoined')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const linked = r.techId ? getTechnician(r.techId) : undefined;
            return (
              <tr key={r.key} className="border-t border-line">
                <td className={`${td} font-semibold`}>
                  {r.name || '—'}
                  {r.account && !linked && (
                    <Badge tone="warning" className="ms-2">
                      {t('adminTechs.pending')}
                    </Badge>
                  )}
                  {r.account && (
                    <label className="mt-2 block max-w-56 text-xs font-normal">
                      <span className="sr-only">{t('adminCharts.linkTech')}</span>
                      <select
                        className="input !min-h-9 !py-1 text-xs"
                        value={r.techId ?? ''}
                        onChange={(e) => onLink(r.key, e.target.value)}
                        data-link-tech
                      >
                        <option value="">{t('adminCharts.none')}</option>
                        {TECHNICIANS.map((x) => (
                          <option key={x.id} value={x.id}>
                            {loc(x.name)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </td>
                <td className={td} dir="ltr">
                  {r.email ? (
                    <a href={`mailto:${r.email}`}>{r.email}</a>
                  ) : (
                    <span className="text-muted">{t('adminTechs.noEmail')}</span>
                  )}
                </td>
                <td className={td} dir="ltr">
                  {r.phone ? formatOmaniPhone(r.phone) : '—'}
                </td>
                <td className={`${td} space-x-1 rtl:space-x-reverse`}>
                  {r.account && <Badge tone="success">{t('adminTechs.account')}</Badge>}
                  {r.applied && <Badge tone="brand">{t('adminTechs.applied')}</Badge>}
                </td>
                <td className={td}>{formatDate(r.date.slice(0, 10), lang, { weekday: undefined })}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
