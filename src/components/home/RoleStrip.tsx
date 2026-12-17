import { Link } from 'react-router-dom';
import { ArrowRight, LayoutDashboard } from 'lucide-react';
import { useI18n } from '../../i18n';
import { ROLE_HOME, useAuth } from '../auth/AuthContext';

/** Technicians, shops and the admin see a shortcut to their own dashboard at the top of the home page. */
export function RoleStrip() {
  const { t } = useI18n();
  const { user } = useAuth();
  if (!user || user.role === 'customer') return null;
  const role = user.role;
  return (
    <div className="border-b border-line bg-brand-100/60" data-role-strip={role}>
      <div className="container-x flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
        <p className="m-0 flex items-center gap-2 font-semibold">
          <LayoutDashboard className="size-4" aria-hidden="true" />
          {t(`roles.welcome.${role}`)}
        </p>
        <Link to={ROLE_HOME[role]} className="btn btn-primary btn-sm">
          {t(`roles.open.${role}`)}
          <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
