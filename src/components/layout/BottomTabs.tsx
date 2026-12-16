import { NavLink } from 'react-router-dom';
import { CalendarCheck, Compass, Ellipsis, Home, LayoutGrid, UsersRound, type LucideIcon } from 'lucide-react';
import { useInstall } from '../../lib/install';
import { useI18n, type TKey } from '../../i18n';

const TABS: { to: string; key: TKey; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', key: 'nav.home', icon: Home, end: true },
  { to: '/services', key: 'nav.services', icon: LayoutGrid },
  { to: '/technicians', key: 'nav.technicians', icon: UsersRound },
  { to: '/bookings', key: 'nav.bookings', icon: CalendarCheck },
  { to: '/more', key: 'more.nav', icon: Ellipsis },
];
/** In the installed app the Explorer joins the bar. */
const APP_TABS = [...TABS.slice(0, 2), { to: '/explore', key: 'nav.exploreShort' as TKey, icon: Compass }, ...TABS.slice(2)];

/** App-style tab bar on phones (as in the team's Smart Plant Pot app); respects the iPhone home indicator. */
export function BottomTabs() {
  const { t } = useI18n();
  const { app } = useInstall();
  const tabs = app ? APP_TABS : TABS;
  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md xl:hidden"
      data-bottom-tabs
    >
      <ul className={`mx-auto m-0 grid max-w-3xl list-none p-0 ${app ? 'grid-cols-6' : 'grid-cols-5'}`}>
        {tabs.map(({ to, key, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-semibold no-underline ${
                  isActive ? 'text-brand-700 [:root[data-theme=dark]_&]:text-brand-900' : 'text-muted'
                }`
              }
            >
              <span className="tab-ic">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="tab-label">{t(key)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
