import { NavLink } from 'react-router-dom';
import {
  Activity,
  Briefcase,
  CalendarCheck,
  Compass,
  Ellipsis,
  Home,
  LayoutGrid,
  IdCard,
  ShieldCheck,
  Store,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import { useAuth, type Role } from '../auth/AuthContext';
import { useInstall } from '../../lib/install';
import { useI18n, type TKey } from '../../i18n';

type Tab = { to: string; key: TKey; icon: LucideIcon; end?: boolean };
const TABS: Tab[] = [
  { to: '/', key: 'nav.home', icon: Home, end: true },
  { to: '/services', key: 'nav.services', icon: LayoutGrid },
  { to: '/technicians', key: 'nav.technicians', icon: UsersRound },
  { to: '/bookings', key: 'nav.bookings', icon: CalendarCheck },
  { to: '/more', key: 'more.nav', icon: Ellipsis },
];
/** Each kind of account gets the tabs it needs most; customers keep the shopping tabs. */
const HOME: Tab = { to: '/', key: 'nav.home', icon: Home, end: true };
const SERVICES: Tab = { to: '/services', key: 'nav.services', icon: LayoutGrid };
const TECHS: Tab = { to: '/technicians', key: 'nav.technicians', icon: UsersRound };
const MORE: Tab = { to: '/more', key: 'more.nav', icon: Ellipsis };
/** Replaced by the technician's own profile link when the account is linked to one. */
const PROFILE: Tab = { to: '/technicians', key: 'roles.myProfile', icon: IdCard };
const ROLE_TABS: Partial<Record<Role, Tab[]>> = {
  technician: [{ to: '/tech', key: 'roles.myJobs', icon: Briefcase }, PROFILE, { ...SERVICES, key: 'roles.prices' }, TECHS, MORE],
  shop: [{ to: '/shop', key: 'roles.myShop', icon: Store }, TECHS, { ...SERVICES, key: 'roles.prices' }, MORE],
  admin: [
    HOME,
    { to: '/admin', key: 'roles.adminDash', icon: ShieldCheck },
    { to: '/live', key: 'roles.live', icon: Activity },
    SERVICES,
    MORE,
  ],
};
/** In the installed app the Explorer joins the bar. */
const APP_TABS = [...TABS.slice(0, 2), { to: '/explore', key: 'nav.exploreShort' as TKey, icon: Compass }, ...TABS.slice(2)];

/** The pages already in the phone tab bar for this visitor; other menus leave them out. */
export function tabPaths(role: Role | undefined, app: boolean): Set<string> {
  const tabs = (role && ROLE_TABS[role]) ?? (app ? APP_TABS : TABS);
  return new Set(tabs.map((x) => x.to));
}

/** App-style tab bar on phones (as in the team's Smart Plant Pot app); respects the iPhone home indicator. */
export function BottomTabs() {
  const { t } = useI18n();
  const { app } = useInstall();
  const { user } = useAuth();
  const roleTabs = user
    ? ROLE_TABS[user.role]?.map((x) => (x === PROFILE && user.techId ? { ...x, to: `/technicians/${user.techId}` } : x))
    : undefined;
  const tabs = roleTabs ?? (app ? APP_TABS : TABS);
  return (
    <nav
      aria-label={t('nav.main')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] xl:hidden"
      data-bottom-tabs
    >
      <ul className={`mx-auto m-0 grid max-w-3xl list-none p-0 ${tabs.length === 6 ? 'grid-cols-6' : 'grid-cols-5'}`}>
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
