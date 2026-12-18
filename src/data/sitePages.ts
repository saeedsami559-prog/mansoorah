import {
  BadgeCheck,
  Activity,
  Stethoscope,
  Scan,
  Box,
  Building2,
  CalendarCheck,
  CircleHelp,
  Compass,
  Download,
  FileCheck2,
  Info,
  LayoutDashboard,
  LayoutGrid,
  Lock,
  MapPin,
  MessageCircle,
  ReceiptText,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Table2,
  UsersRound,
  Wrench,
  Copyright,
  type LucideIcon,
} from 'lucide-react';
import type { TKey } from '../i18n';

export interface SitePage {
  id: string;
  to: string;
  label: TKey;
  icon: LucideIcon;
  role?: 'admin' | 'technician';
}

/** Every page a visitor can open, grouped. Used by the "All pages" page so nothing is hidden in the footer. */
export const SITE_PAGES: { group: 'book' | 'mine' | 'learn' | 'company'; pages: SitePage[] }[] = [
  {
    group: 'book',
    pages: [
      { id: 'services', to: '/services', label: 'nav.services', icon: LayoutGrid },
      { id: 'technicians', to: '/technicians', label: 'nav.technicians', icon: UsersRound },
      { id: 'quiz', to: '/quiz', label: 'quiz.nav', icon: Sparkles },
      { id: 'designer', to: '/designer', label: 'designer.nav', icon: Box },
      { id: 'ar', to: '/ar', label: 'ar.nav', icon: Scan },
      { id: 'diagnose', to: '/diagnose', label: 'diagnose.nav', icon: Stethoscope },
      { id: 'live', to: '/live', label: 'live.nav', icon: Activity },
      { id: 'explore', to: '/explore', label: 'nav.explore', icon: Compass },
      { id: 'canvas', to: '/canvas', label: 'nav.canvas', icon: Table2 },
    ],
  },
  {
    group: 'mine',
    pages: [
      { id: 'bookings', to: '/bookings', label: 'nav.bookings', icon: CalendarCheck },
      { id: 'track', to: '/track/sample', label: 'track.title', icon: MapPin },
      { id: 'invoice', to: '/invoice/sample', label: 'invoice.title', icon: ReceiptText },
      { id: 'tech', to: '/tech', label: 'techDash.nav', icon: Wrench, role: 'technician' },
      { id: 'admin', to: '/admin', label: 'nav.admin', icon: LayoutDashboard, role: 'admin' },
    ],
  },
  {
    group: 'learn',
    pages: [
      { id: 'how', to: '/how-it-works', label: 'nav.howItWorks', icon: ShieldCheck },
      { id: 'faq', to: '/faq', label: 'faq.title', icon: CircleHelp },
      { id: 'privacy', to: '/privacy', label: 'legal.privacyTitle', icon: Lock },
      { id: 'terms', to: '/terms', label: 'legal.termsTitle', icon: FileCheck2 },
      { id: 'cancellation', to: '/cancellation-refund', label: 'legal.cancellationTitle', icon: RotateCcw },
    ],
  },
  {
    group: 'company',
    pages: [
      { id: 'about', to: '/about', label: 'about.title', icon: Info },
      { id: 'join', to: '/join', label: 'home.callouts.techCta', icon: BadgeCheck },
      { id: 'partners', to: '/partners', label: 'home.callouts.partnerCta', icon: Building2 },
      { id: 'contact', to: '/contact', label: 'contact.title', icon: MessageCircle },
      { id: 'app', to: '/app', label: 'install.button', icon: Download },
      { id: 'share', to: '/share', label: 'share.title', icon: Share2 },
      { id: 'credits', to: '/credits', label: 'legal.creditsTitle', icon: Copyright },
    ],
  },
];
