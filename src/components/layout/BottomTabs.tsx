import { NavLink } from 'react-router-dom';
import { CalendarCheck, Home, LayoutGrid, UsersRound, type LucideIcon } from 'lucide-react';
import { useI18n, type TKey } from '../../i18n';

const TABS: { to: string; key: TKey; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', key: 'nav.home', icon: Home, end: true },
  { to: '/services', key: 'nav.services', icon: LayoutGrid },
  { to: '/technicians', key: 'nav.technicians', icon: UsersRound },
  { to: '/bookings', key: 'nav.bookings', icon: CalendarCheck },
];

/** App-style tab bar on phones (as in the team's Smart Plant Pot app); respects the iPhone home indicator. */
export function BottomTabs() {
  const { t } = useI18n();
  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      data-bottom-tabs
    >
      <ul className="m-0 grid list-none grid-cols-4 p-0">
        {TABS.map(({ to, key, icon: Icon, end }) => (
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
              <Icon className="size-5" aria-hidden="true" />
              {t(key)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
