import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { CalendarPlus, Download, LayoutDashboard, LogIn, LogOut, Menu, Moon, Sun, X, Languages } from 'lucide-react';
import { useI18n, type TKey } from '../../i18n';
import { Logo } from '../ui/Logo';
import { useAuth } from '../auth/AuthContext';
import { initials } from '../../lib/format';
import { useToast } from '../ui/Toast';
import { useTheme } from './theme';
import { install, useInstall } from '../../lib/install';
import { track } from '../../lib/track';
import { MoreMenu, MoreMenuMobile } from './MoreMenu';

const NAV: { to: string; key: TKey; end?: boolean }[] = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/services', key: 'nav.services' },
  { to: '/technicians', key: 'nav.technicians' },
  { to: '/how-it-works', key: 'nav.howItWorks' },
  { to: '/bookings', key: 'nav.bookings' },
  { to: '/explore', key: 'nav.exploreShort' },
];

export function Header() {
  const { t, toggle, lang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { app, installed } = useInstall();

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
      className={`sticky top-0 z-40 border-b transition-shadow ${scrolled ? 'border-line shadow-[var(--shadow-md)]' : 'border-transparent'} bg-surface/90 backdrop-blur-md`}
    >
      <div className="container-x app-bar flex h-[72px] items-center gap-3">
        <Logo />
        <nav aria-label={t('nav.main')} className="ms-4 hidden xl:block">
          <ul className="m-0 flex list-none items-center gap-0.5 p-0">
            {NAV.map((n) => (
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

        <div className="ms-auto flex items-center gap-1.5">
          {!installed && (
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
            className="btn btn-ghost btn-sm hidden !px-2.5 sm:inline-flex"
            aria-label={t(theme === 'dark' ? 'nav.themeToLight' : 'nav.themeToDark')}
            title={t(theme === 'dark' ? 'nav.themeToLight' : 'nav.themeToDark')}
          >
            <ThemeIcon className="size-[18px]" aria-hidden="true" />
          </button>
          {user ? (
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
            <Link to="/login" className="btn btn-secondary btn-sm hidden md:inline-flex">
              <LogIn className="flip-rtl size-4" aria-hidden="true" />
              {t('nav.login')}
            </Link>
          )}
          <Link to="/services" className={`btn btn-primary btn-sm hidden ${app ? '' : 'sm:inline-flex'}`}>
            <CalendarPlus className="size-4" aria-hidden="true" />
            {t('nav.book')}
          </Link>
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
        </div>
      </div>

      {open && (
        <div id="mobile-menu" className="border-t border-line bg-surface xl:hidden">
          <nav aria-label={t('nav.main')} className="container-x py-3">
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {NAV.map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    end={n.end}
                    className={({ isActive }) =>
                      `block rounded-xl px-4 py-3 font-semibold no-underline ${isActive ? 'bg-brand-100 text-brand-700 [:root[data-theme=dark]_&]:text-brand-900' : 'text-ink hover:bg-surface-2'}`
                    }
                  >
                    {t(n.key)}
                  </NavLink>
                </li>
              ))}
              <li>
                <MoreMenuMobile />
              </li>
            </ul>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3">
              {!installed && (
                <Link to="/app" className="btn btn-secondary install-btn col-span-2">
                  <Download className="size-4" aria-hidden="true" />
                  {t('install.button')}
                </Link>
              )}
              {user?.role === 'technician' && (
                <Link to="/tech" className="btn btn-secondary col-span-2">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  {t('techDash.nav')}
                </Link>
              )}
              {user?.role === 'shop' && (
                <Link to="/shop" className="btn btn-secondary col-span-2">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  {t('roles.myShop')}
                </Link>
              )}
              {user?.role === 'admin' && (
                <Link to="/admin" className="btn btn-secondary col-span-2">
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  {t('nav.admin')}
                </Link>
              )}
              {user ? (
                <button type="button" onClick={logout} className="btn btn-secondary">
                  <LogOut className="flip-rtl size-4" aria-hidden="true" />
                  {t('nav.logout')}
                </button>
              ) : (
                <Link to="/login" className="btn btn-secondary">
                  <LogIn className="flip-rtl size-4" aria-hidden="true" />
                  {t('nav.login')}
                </Link>
              )}
              <button type="button" onClick={toggleTheme} className="btn btn-secondary">
                <ThemeIcon className="size-4" aria-hidden="true" />
                {t(theme === 'dark' ? 'nav.themeToLight' : 'nav.themeToDark')}
              </button>
              <Link to="/services" className="btn btn-primary col-span-2">
                <CalendarPlus className="size-4" aria-hidden="true" />
                {t('nav.book')}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
