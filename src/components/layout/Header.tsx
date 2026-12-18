import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CalendarPlus, Download, LayoutDashboard, LogIn, LogOut, Menu, Moon, Sun, X, Languages } from 'lucide-react';
import { useI18n, type TKey } from '../../i18n';
import { Logo } from '../ui/Logo';
import { ROLE_HOME, useAuth } from '../auth/AuthContext';
import { initials } from '../../lib/format';
import { useToast } from '../ui/Toast';
import { useTheme } from './theme';
import { install, useInstall } from '../../lib/install';
import { track } from '../../lib/track';
import { MoreMenu } from './MoreMenu';
import { canBook, canOpen, useViewer } from '../../lib/access';
import { useAuthModal } from '../auth/AuthModal';

const NAV: { to: string; key: TKey; end?: boolean }[] = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/services', key: 'nav.services' },
  { to: '/technicians', key: 'nav.technicians' },
  { to: '/how-it-works', key: 'nav.howItWorks' },
  { to: '/bookings', key: 'nav.bookings' },
  { to: '/explore', key: 'nav.exploreShort' },
];

/** `minimal`: logo, language and theme only (the focused set-a-new-password page). */
export function Header({ minimal = false }: { minimal?: boolean }) {
  const { t, toggle, lang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, signOut } = useAuth();
  const viewer = useViewer();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { app, installed } = useInstall();
  const auth = useAuthModal();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const logout = async () => {
    await signOut();
    toast(t('auth.loggedOut'), 'info');
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `relative rounded-lg px-3 py-2 whitespace-nowrap text-[0.95rem] font-semibold no-underline transition-colors ${
      isActive ? 'text-brand-700 [:root[data-theme=dark]_&]:text-brand-900' : 'text-ink hover:text-brand-700'
    }`;

  const ThemeIcon = theme === 'dark' ? Sun : Moon;

  return (
    <header
      data-site-header
      className={`sticky top-0 z-40 border-b transition-shadow ${scrolled ? 'border-line shadow-[var(--shadow-md)]' : 'border-transparent'} bg-surface`}
    >
      <div className="container-x app-bar flex h-[72px] items-center gap-3">
        <Logo to={user ? ROLE_HOME[user.role] : '/'} />
        {!minimal && (
          <nav aria-label={t('nav.main')} className="ms-4 hidden xl:block">
            <ul className="m-0 flex list-none items-center gap-0.5 p-0">
              {NAV.filter((n) => canOpen(n.to, viewer)).map((n) => (
                <li key={n.to}>
                  <NavLink to={n.to} end={n.end} className={navLinkClass}>
                    {({ isActive }) => (
                      <>
                        {t(n.key)}
                        {isActive && (
                          <span className="absolute inset-x-3 -bottom-[3px] h-[3px] rounded-full bg-gold" aria-hidden="true" />
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
              <li>
                <MoreMenu />
              </li>
            </ul>
          </nav>
        )}

        <div className="ms-auto flex items-center gap-1.5">
          {!installed && !minimal && (
            <button
              type="button"
              className="btn btn-sm install-btn !size-9 shrink-0 !rounded-full !p-0"
              data-install
              onClick={() => {
                track('pwa_install', { from: 'header' });
                void install();
              }}
              aria-label={t('install.button')}
              title={t('install.button')}
            >
              <Download className="size-[18px]" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={toggle}
            className="btn btn-ghost btn-sm !px-2.5"
            aria-label={t('nav.switchLangLabel')}
            lang={lang === 'en' ? 'ar' : 'en'}
          >
            <Languages className="size-4" aria-hidden="true" />
            <span>{t('nav.switchLang')}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className={`btn btn-ghost btn-sm !px-2.5 ${minimal ? '' : 'hidden sm:inline-flex'}`}
            aria-label={t(theme === 'dark' ? 'nav.themeToLight' : 'nav.themeToDark')}
            title={t(theme === 'dark' ? 'nav.themeToLight' : 'nav.themeToDark')}
          >
            <ThemeIcon className="size-[18px]" aria-hidden="true" />
          </button>
          {minimal ? null : user ? (
            <div className="hidden items-center gap-1 md:flex">
              {user.role === 'technician' && (
                <Link to="/tech" className="btn btn-secondary btn-sm">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  {t('techDash.nav')}
                </Link>
              )}
              {user.role === 'shop' && (
                <Link to="/shop" className="btn btn-secondary btn-sm">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  {t('roles.myShop')}
                </Link>
              )}
              {user.role === 'admin' && (
                <Link to="/admin" className="btn btn-secondary btn-sm" data-testid="admin-link">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  {t('nav.admin')}
                </Link>
              )}
              <span
                className="grid size-9 place-items-center rounded-full bg-brand-700 text-sm font-bold text-on-brand"
                title={t('nav.signedInAs', { name: user.name })}
                aria-label={t('nav.signedInAs', { name: user.name })}
                role="img"
                data-testid="user-initials"
              >
                {initials(user.name)}
              </span>
              <button
                type="button"
                onClick={logout}
                className="btn btn-ghost btn-sm !px-2"
                aria-label={t('nav.logout')}
                title={t('nav.logout')}
              >
                <LogOut className="flip-rtl size-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => auth.open('login')}
              className="btn btn-secondary btn-sm hidden md:inline-flex"
              data-open-auth
            >
              <LogIn className="flip-rtl size-4" aria-hidden="true" />
              {t('nav.login')}
            </button>
          )}
          {!minimal && canBook(viewer) && (
            <Link to="/services" className={`btn btn-primary btn-sm hidden ${app ? '' : 'sm:inline-flex'}`}>
              <CalendarPlus className="size-4" aria-hidden="true" />
              {t('nav.book')}
            </Link>
          )}
          {!minimal && (
            <button
              type="button"
              className="btn btn-ghost btn-sm !px-2 xl:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t('nav.closeMenu') : t('nav.openMenu')}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
            </button>
          )}
        </div>
      </div>

      {open && !minimal && (
        <div id="mobile-menu" className="border-t border-line bg-surface xl:hidden">
          <div className="container-x py-3">
            <div className="grid grid-cols-2 gap-2">
              {!installed && (
                <Link to="/app" className="btn btn-secondary install-btn col-span-2">
                  <Download className="size-4" aria-hidden="true" />
                  {t('install.button')}
                </Link>
              )}
              {user ? (
                <button type="button" onClick={logout} className="btn btn-secondary">
                  <LogOut className="flip-rtl size-4" aria-hidden="true" />
                  {t('nav.logout')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    auth.open('login');
                  }}
                  className="btn btn-secondary"
                  data-open-auth
                >
                  <LogIn className="flip-rtl size-4" aria-hidden="true" />
                  {t('nav.login')}
                </button>
              )}
              <button type="button" onClick={toggleTheme} className="btn btn-secondary">
                <ThemeIcon className="size-4" aria-hidden="true" />
                {t(theme === 'dark' ? 'nav.themeToLight' : 'nav.themeToDark')}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
