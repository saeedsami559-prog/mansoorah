import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthModal } from '../auth/AuthModal';
import { useAuth } from '../auth/AuthContext';
import { tourStep } from '../../data/tour';

const SEEN = 'mansoorah.v1.entry';
// Pages that open directly (sign-in itself, password links and the legal pages).
const OPEN = /^\/(login|signup|forgot-password|reset-password|privacy|terms|cancellation-refund|credits)(\/|$)/;

/**
 * Each visit (website, phone or iPad app) opens the sign-in window over the page, with a button to continue without an account.
 * Shown once per visit; signed-in people, the judges' tour and automated checks go straight in.
 */
export function EntryGate() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const { open } = useAuthModal();
  useEffect(() => {
    if (loading) return;
    let seen = false;
    try {
      // A saved sign-in on this device counts as signed in, even while the session is still being refreshed.
      if (localStorage.getItem('mansoorah.v1.session')) return;
      seen = sessionStorage.getItem(SEEN) === '1';
      sessionStorage.setItem(SEEN, '1');
    } catch {
      return;
    }
    if (seen || user || navigator.webdriver || tourStep() != null || OPEN.test(pathname)) return;
    // The sign-in window opens over the page the visitor came to; closing it keeps them there.
    open('login');
  }, [loading]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
