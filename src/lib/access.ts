import { useAuth, type Role } from '../components/auth/AuthContext';

/** Who is looking: an account role, or a visitor who has not signed in. */
export type Viewer = Role | 'guest';

/** Pages for people who book: customers (and visitors, who are customers-to-be). */
const CUSTOMER = /^\/(book|booking|bookings|rate|quiz|designer|ar|diagnose|explore|track|invoice)(\/|$)/;
/** Pages that belong to one kind of account. Visitors may open the dashboards as a sample preview. */
const OWNED: [RegExp, Viewer[]][] = [
  [/^\/tech(\/|$)/, ['technician', 'guest']],
  [/^\/shop(\/|$)/, ['shop', 'guest']],
  [/^\/admin(\/|$)/, ['admin', 'guest']],
  // Applying as a technician or partner is for people who are not one yet.
  // A technician account applies through /join; a shop account through /partners.
  [/^\/join(\/|$)/, ['guest', 'customer', 'technician']],
  [/^\/partners(\/|$)/, ['guest', 'customer', 'shop']],
];

/** The current viewer. */
export function useViewer(): Viewer {
  return useAuth().user?.role ?? 'guest';
}

/** Only customers, visitors and the admin (who checks the customer side) can book. */
export const canBook = (v: Viewer) => v === 'guest' || v === 'customer' || v === 'admin';

/** Whether this viewer may open the page. The admin sees everything; technicians and shops start on their own page. */
export function canOpen(path: string, v: Viewer): boolean {
  if (v === 'admin') return true;
  if (path === '/' || path === '') return v !== 'technician' && v !== 'shop';
  if (CUSTOMER.test(path)) return canBook(v);
  for (const [re, who] of OWNED) if (re.test(path)) return who.includes(v);
  return true;
}
