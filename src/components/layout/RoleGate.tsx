import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROLE_HOME, useAuth } from '../auth/AuthContext';
import { useI18n } from '../../i18n';
import { useToast } from '../ui/Toast';
import { canOpen } from '../../lib/access';

/** Each kind of account keeps to its own pages: a page that is not for this account sends it to its own home. */
export function RoleGate() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useI18n();
  useEffect(() => {
    if (loading || !user || canOpen(pathname, user.role)) return;
    if (pathname !== '/')
      toast(t(`roles.blocked.${user.role === 'customer' ? 'customer' : user.role === 'shop' ? 'shop' : 'technician'}`), 'info');
    navigate(ROLE_HOME[user.role], { replace: true });
  }, [loading, user, pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
